import "server-only";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "node:crypto";

export { FUNDING_LIMITS } from "@/lib/constants";

export class WalletError extends Error {
  constructor(
    public code: "NOT_FOUND" | "ALREADY_OWNED" | "INSUFFICIENT_FUNDS" | "ALREADY_REFUNDED" | "ALREADY_REVIEWED",
    message: string,
  ) {
    super(message);
  }
}

/**
 * Buy an article with wallet funds. Debits the wallet, writes the ledger
 * entry and adds the article to the library — all or nothing.
 */
export async function buyArticle(userId: string, articleId: string) {
  return prisma.$transaction(async (tx) => {
    const article = await tx.article.findFirst({
      where: { id: articleId, status: "PUBLISHED" },
      select: { id: true, title: true, price: true, currency: true },
    });
    if (!article) throw new WalletError("NOT_FOUND", "Article not found.");

    const existing = await tx.purchase.findUnique({
      where: { userId_articleId: { userId, articleId } },
      select: { id: true, refunded: true },
    });
    if (existing && !existing.refunded) throw new WalletError("ALREADY_OWNED", "You already own this article.");

    // Buying again after a refund: claim the old row first so two parallel
    // requests can't both charge. Rolled back if the debit below fails.
    if (existing) {
      const claimed = await tx.purchase.updateMany({
        where: { id: existing.id, refunded: true },
        data: { refunded: false, refundedAt: null },
      });
      if (claimed.count === 0) throw new WalletError("ALREADY_OWNED", "You already own this article.");
    }

    const savePurchase = (data: { pricePaid: number; transactionId: string | null }) =>
      existing
        ? tx.purchase.update({
            where: { id: existing.id },
            data: { ...data, currency: article.currency, createdAt: new Date() },
          })
        : tx.purchase.create({ data: { userId, articleId, currency: article.currency, ...data } });

    // Free article: straight into the library, no money moves.
    if (article.price === 0) {
      return savePurchase({ pricePaid: 0, transactionId: null });
    }

    // Atomic debit: only succeeds if the balance covers the price.
    const debited = await tx.wallet.updateMany({
      where: { userId, balance: { gte: article.price } },
      data: { balance: { decrement: article.price } },
    });
    if (debited.count === 0) {
      throw new WalletError("INSUFFICIENT_FUNDS", "Fund your wallet to buy this article.");
    }

    const wallet = await tx.wallet.findUniqueOrThrow({
      where: { userId },
      select: { id: true, balance: true },
    });

    const transaction = await tx.walletTransaction.create({
      data: {
        reference: `PUR-${randomUUID()}`,
        type: "DEBIT",
        reason: "PURCHASE",
        status: "SUCCESS",
        amount: article.price,
        balanceBefore: wallet.balance + article.price,
        balanceAfter: wallet.balance,
        description: `Bought: ${article.title}`,
        walletId: wallet.id,
      },
    });

    return savePurchase({ pricePaid: article.price, transactionId: transaction.id });
  });
}


// ---------------------------------------------------------------------------
// Admin money operations — every change writes a ledger entry with who did it
// ---------------------------------------------------------------------------

/** Refund a purchase to the buyer's wallet and remove it from their library. */
export async function refundPurchase(purchaseId: string, adminId: string, note?: string) {
  return prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.findUnique({
      where: { id: purchaseId },
      select: { id: true, userId: true, pricePaid: true, refunded: true, article: { select: { title: true } } },
    });
    if (!purchase) throw new WalletError("NOT_FOUND", "Purchase not found.");

    // Claim it so a double-click can't refund twice.
    const claimed = await tx.purchase.updateMany({
      where: { id: purchaseId, refunded: false },
      data: { refunded: true, refundedAt: new Date() },
    });
    if (claimed.count === 0) throw new WalletError("ALREADY_REFUNDED", "This purchase was already refunded.");

    if (purchase.pricePaid === 0) return null; // free article: nothing to give back

    const wallet = await tx.wallet.upsert({
      where: { userId: purchase.userId },
      create: { userId: purchase.userId, balance: purchase.pricePaid },
      update: { balance: { increment: purchase.pricePaid } },
      select: { id: true, balance: true },
    });

    return tx.walletTransaction.create({
      data: {
        reference: `RFD-${randomUUID()}`,
        type: "CREDIT",
        reason: "REFUND",
        status: "SUCCESS",
        amount: purchase.pricePaid,
        balanceBefore: wallet.balance - purchase.pricePaid,
        balanceAfter: wallet.balance,
        description: `Refund: ${purchase.article.title}`,
        walletId: wallet.id,
        metadata: { by: adminId, purchaseId, note: note ?? null },
      },
    });
  });
}

/** Manual balance correction. Debits never take a wallet below zero. */
export async function adjustWallet(input: {
  userId: string;
  adminId: string;
  direction: "CREDIT" | "DEBIT";
  amount: number; // kobo, > 0
  note: string;
}) {
  return prisma.$transaction(async (tx) => {
    const wallet = await tx.wallet.upsert({
      where: { userId: input.userId },
      create: { userId: input.userId },
      update: {},
      select: { id: true },
    });

    if (input.direction === "DEBIT") {
      const debited = await tx.wallet.updateMany({
        where: { id: wallet.id, balance: { gte: input.amount } },
        data: { balance: { decrement: input.amount } },
      });
      if (debited.count === 0) {
        throw new WalletError("INSUFFICIENT_FUNDS", "The wallet balance is lower than that amount.");
      }
    } else {
      await tx.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: input.amount } } });
    }

    const { balance } = await tx.wallet.findUniqueOrThrow({ where: { id: wallet.id }, select: { balance: true } });
    const before = input.direction === "CREDIT" ? balance - input.amount : balance + input.amount;

    return tx.walletTransaction.create({
      data: {
        reference: `ADJ-${randomUUID()}`,
        type: input.direction,
        reason: "ADJUSTMENT",
        status: "SUCCESS",
        amount: input.amount,
        balanceBefore: before,
        balanceAfter: balance,
        description: `Adjustment: ${input.note}`,
        walletId: wallet.id,
        metadata: { by: input.adminId, note: input.note },
      },
    });
  });
}

// ---------------------------------------------------------------------------
// Manual deposits — reviewed by an admin
// ---------------------------------------------------------------------------

/**
 * Confirm a deposit and credit the wallet with what actually arrived.
 * `amount` may differ from what the user claimed (e.g. bank charges).
 */
export async function approveDeposit(input: { transactionId: string; adminId: string; amount: number; note?: string }) {
  return prisma.$transaction(async (tx) => {
    const deposit = await tx.walletTransaction.findUnique({
      where: { id: input.transactionId },
      select: { id: true, reason: true, status: true, walletId: true },
    });
    if (!deposit || deposit.reason !== "FUNDING") throw new WalletError("NOT_FOUND", "Deposit not found.");

    // Claim it so two admins (or a double-click) can't credit it twice.
    const claimed = await tx.walletTransaction.updateMany({
      where: { id: deposit.id, status: "PENDING" },
      data: { status: "SUCCESS" },
    });
    if (claimed.count === 0) throw new WalletError("ALREADY_REVIEWED", "This deposit was already reviewed.");

    const wallet = await tx.wallet.update({
      where: { id: deposit.walletId },
      data: { balance: { increment: input.amount } },
      select: { balance: true },
    });

    return tx.walletTransaction.update({
      where: { id: deposit.id },
      data: {
        amount: input.amount,
        balanceBefore: wallet.balance - input.amount,
        balanceAfter: wallet.balance,
        reviewedById: input.adminId,
        reviewedAt: new Date(),
        reviewNote: input.note || null,
      },
      select: { amount: true, balanceAfter: true, wallet: { select: { user: { select: { email: true, name: true } } } } },
    });
  });
}

/** Reject a deposit that can't be matched to a real transfer. No money moves. */
export async function rejectDeposit(input: { transactionId: string; adminId: string; reason: string }) {
  const claimed = await prisma.walletTransaction.updateMany({
    where: { id: input.transactionId, reason: "FUNDING", status: "PENDING" },
    data: { status: "REJECTED", reviewedById: input.adminId, reviewedAt: new Date(), reviewNote: input.reason },
  });
  if (claimed.count === 0) throw new WalletError("ALREADY_REVIEWED", "This deposit was already reviewed.");

  return prisma.walletTransaction.findUniqueOrThrow({
    where: { id: input.transactionId },
    select: { claimedAmount: true, amount: true, wallet: { select: { user: { select: { email: true, name: true } } } } },
  });
}


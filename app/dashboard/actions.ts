"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireAgreedUser } from "@/lib/session";
import { FUNDING_LIMITS } from "@/lib/constants";
import { getWallet } from "@/lib/dashboard";
import { createReceiptUploadSignature, isOurReceipt, receiptUrl } from "@/lib/cloudinary";
import { MAX_PENDING_DEPOSITS, countPendingDeposits, getDepositCode, newDepositReference } from "@/lib/deposits";
import { notifyNewDeposit } from "@/lib/telegram";
import { formatNaira } from "@/lib/format";

const appUrl = () => process.env.APP_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export type FormState = { error?: string; ok?: string; fieldErrors?: Record<string, string> };

/** Short-lived signature so the deposit form can upload a receipt privately to Cloudinary. */
export async function getReceiptUploadSignature(): Promise<
  { ok: true; upload: ReturnType<typeof createReceiptUploadSignature> } | { ok: false; error: string }
> {
  const session = await requireAgreedUser("/dashboard/deposit");
  if ((await countPendingDeposits(session.user.id)) >= MAX_PENDING_DEPOSITS) {
    return { ok: false, error: `You already have ${MAX_PENDING_DEPOSITS} deposits waiting. We'll confirm them soon.` };
  }
  return { ok: true, upload: createReceiptUploadSignature(session.user.id) };
}

/**
 * Records a manual deposit as PENDING and alerts the admins on Telegram.
 * Nothing is credited until an admin confirms it in Admin → Deposits.
 */
export async function submitDeposit(_prev: FormState, fd: FormData): Promise<FormState> {
  const session = await requireAgreedUser("/dashboard/deposit");
  const userId = session.user.id;

  const naira = Number(String(fd.get("amount") ?? "").replace(/,/g, ""));
  const senderName = String(fd.get("senderName") ?? "").trim();
  const receiptPublicId = String(fd.get("receiptPublicId") ?? "");
  const receiptFormat = String(fd.get("receiptFormat") ?? "").toLowerCase();

  const fe: Record<string, string> = {};
  if (!Number.isInteger(naira) || naira < FUNDING_LIMITS.min || naira > FUNDING_LIMITS.max) {
    fe.amount = `Enter a whole amount between ₦${FUNDING_LIMITS.min.toLocaleString()} and ₦${FUNDING_LIMITS.max.toLocaleString()}.`;
  }
  if (senderName.length < 2 || senderName.length > 80) fe.senderName = "Enter the name on the account you sent from.";
  if (!receiptPublicId || !isOurReceipt(receiptPublicId, receiptFormat, userId)) fe.receipt = "Upload your transfer receipt.";
  if (Object.keys(fe).length) return { fieldErrors: fe, error: "Check the highlighted fields." };

  if ((await countPendingDeposits(userId)) >= MAX_PENDING_DEPOSITS) {
    return { error: `You already have ${MAX_PENDING_DEPOSITS} deposits waiting. We'll confirm them soon.` };
  }

  const amount = naira * 100; // kobo
  const [wallet, depositCode] = await Promise.all([getWallet(userId), getDepositCode(userId)]);

  let reference = newDepositReference();
  for (let attempt = 0; ; attempt++) {
    try {
      await prisma.walletTransaction.create({
        data: {
          reference,
          type: "CREDIT",
          reason: "FUNDING",
          status: "PENDING",
          amount,
          claimedAmount: amount,
          senderName,
          receiptPublicId,
          receiptFormat,
          description: "Bank deposit",
          walletId: wallet.id,
        },
      });
      break;
    } catch (err) {
      if ((err as { code?: string })?.code !== "P2002" || attempt >= 3) throw err;
      reference = newDepositReference(); // reference collision: try again
    }
  }

  // Alert the admins. Never blocks or fails the user's submission.
  void notifyNewDeposit({
    amount: formatNaira(amount),
    userName: session.user.name,
    userEmail: session.user.email,
    senderName,
    depositCode,
    reference,
    reviewUrl: `${appUrl()}/admin/deposits#${reference}`,
    receipt: { url: receiptUrl(receiptPublicId, receiptFormat), isPdf: receiptFormat === "pdf" },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/deposit");
  return { ok: reference };
}

/** Profile → delete account. The account is purged within 30 days (privacy §06). */
export async function requestAccountDeletion(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await requireAgreedUser("/dashboard/profile");
  if (formData.get("confirm") !== "on") {
    return { error: "Tick the box to confirm you want your account deleted." };
  }
  await prisma.user.update({
    where: { id: session.user.id },
    data: { deletionRequestedAt: new Date() },
  });
  revalidatePath("/dashboard/profile");
  return { ok: "Deletion requested." };
}

export async function cancelAccountDeletion(): Promise<void> {
  const session = await requireAgreedUser("/dashboard/profile");
  await prisma.user.update({
    where: { id: session.user.id },
    data: { deletionRequestedAt: null },
  });
  revalidatePath("/dashboard/profile");
}

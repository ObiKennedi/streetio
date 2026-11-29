import "server-only";
import type { ArticleStatus, ContactStatus, Prisma, TransactionReason, TransactionStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const ADMIN_PAGE_SIZE = 25;
const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

export async function getOverview() {
  const since = daysAgo(30);
  const ok = { status: "SUCCESS" as const, createdAt: { gte: since } };

  const [funding, sales, refunds, held, users, newUsers, published, drafts, unread, top, recent, pendingDeposits] = await Promise.all([
    prisma.walletTransaction.aggregate({ where: { reason: "FUNDING", ...ok }, _sum: { amount: true }, _count: true }),
    prisma.walletTransaction.aggregate({ where: { reason: "PURCHASE", ...ok }, _sum: { amount: true }, _count: true }),
    prisma.walletTransaction.aggregate({ where: { reason: "REFUND", ...ok }, _sum: { amount: true } }),
    prisma.wallet.aggregate({ _sum: { balance: true } }),
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.article.count({ where: { status: "PUBLISHED" } }),
    prisma.article.count({ where: { status: "DRAFT" } }),
    prisma.contactMessage.count({ where: { status: "NEW" } }),
    prisma.purchase.groupBy({
      by: ["articleId"],
      where: { refunded: false },
      _count: { _all: true },
      _sum: { pricePaid: true },
      orderBy: { _sum: { pricePaid: "desc" } },
      take: 5,
    }),
    prisma.walletTransaction.findMany({
      where: { status: { not: "PENDING" } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: transactionRowSelect,
    }),
    prisma.walletTransaction.aggregate({ where: { reason: "FUNDING", status: "PENDING" }, _sum: { claimedAmount: true }, _count: true }),
  ]);

  const titles = await prisma.article.findMany({
    where: { id: { in: top.map((t) => t.articleId) } },
    select: { id: true, title: true },
  });
  const titleOf = new Map(titles.map((t) => [t.id, t.title]));

  return {
    funding: { amount: funding._sum.amount ?? 0, count: funding._count },
    sales: { amount: sales._sum.amount ?? 0, count: sales._count },
    refunds: refunds._sum.amount ?? 0,
    held: held._sum.balance ?? 0,
    users,
    newUsers,
    published,
    drafts,
    unread,
    pendingDeposits: { count: pendingDeposits._count, amount: pendingDeposits._sum.claimedAmount ?? 0 },
    topArticles: top.map((t) => ({
      id: t.articleId,
      title: titleOf.get(t.articleId) ?? "Deleted article",
      sales: t._count._all,
      revenue: t._sum.pricePaid ?? 0,
    })),
    recent,
  };
}

export const countUnreadMessages = () => prisma.contactMessage.count({ where: { status: "NEW" } });
export const countPendingDepositsAll = () =>
  prisma.walletTransaction.count({ where: { reason: "FUNDING", status: "PENDING" } });

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

export async function listArticles({ q, status }: { q?: string; status?: ArticleStatus }) {
  const articles = await prisma.article.findMany({
    where: {
      ...(status && { status }),
      ...(q && { title: { contains: q, mode: "insensitive" } }),
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      price: true,
      featured: true,
      updatedAt: true,
      category: { select: { name: true } },
    },
  });

  const stats = await prisma.purchase.groupBy({
    by: ["articleId"],
    where: { refunded: false, articleId: { in: articles.map((a) => a.id) } },
    _count: { _all: true },
    _sum: { pricePaid: true },
  });
  const statOf = new Map(stats.map((s) => [s.articleId, { sales: s._count._all, revenue: s._sum.pricePaid ?? 0 }]));

  return articles.map((a) => ({ ...a, ...(statOf.get(a.id) ?? { sales: 0, revenue: 0 }) }));
}

export function getArticleForEdit(id: string) {
  return prisma.article.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      description: true,
      content: true,
      coverImage: true,
      coverAlt: true,
      coverPublicId: true,
      price: true,
      status: true,
      featured: true,
      publishedAt: true,
      seoTitle: true,
      seoDescription: true,
      categoryId: true,
      tools: { orderBy: { sortOrder: "asc" }, select: { name: true, url: true, description: true } },
      _count: { select: { purchases: true } },
    },
  });
}

export type ArticleForEdit = NonNullable<Awaited<ReturnType<typeof getArticleForEdit>>>;

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export const listCategoriesAdmin = () =>
  prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      sortOrder: true,
      _count: { select: { articles: true } },
    },
  });

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------

export async function listUsers({ q, page = 1, filter }: { q?: string; page?: number; filter?: "suspended" | "admins" }) {
  const where: Prisma.UserWhereInput = {
    ...(q && {
      OR: [
        { email: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
      ],
    }),
    ...(filter === "suspended" && { suspendedAt: { not: null } }),
    ...(filter === "admins" && { role: "ADMIN" }),
  };
  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: ADMIN_PAGE_SIZE,
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        createdAt: true,
        suspendedAt: true,
        deletionRequestedAt: true,
        wallet: { select: { balance: true } },
        _count: { select: { purchases: { where: { refunded: false } } } },
      },
    }),
  ]);
  return { total, users };
}

export function getUserDetail(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      image: true,
      role: true,
      createdAt: true,
      suspendedAt: true,
      suspendedReason: true,
      deletionRequestedAt: true,
      accounts: { select: { providerId: true } },
      policyAcceptances: {
        orderBy: { acceptedAt: "desc" },
        select: { id: true, version: true, method: true, acceptedAt: true, ipAddress: true },
      },
      wallet: {
        select: {
          balance: true,
          transactions: { orderBy: { createdAt: "desc" }, take: 50, select: transactionRowSelect },
        },
      },
      purchases: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          pricePaid: true,
          refunded: true,
          refundedAt: true,
          createdAt: true,
          article: { select: { title: true, slug: true } },
        },
      },
      _count: { select: { sessions: true } },
    },
  });
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export const transactionRowSelect = {
  id: true,
  reference: true,
  type: true,
  reason: true,
  status: true,
  amount: true,
  description: true,
  reviewNote: true,
  createdAt: true,
  wallet: { select: { user: { select: { id: true, name: true, email: true } } } },
} satisfies Prisma.WalletTransactionSelect;

export type TransactionRow = Prisma.WalletTransactionGetPayload<{ select: typeof transactionRowSelect }>;

export async function listTransactions({
  q,
  reason,
  status,
  page = 1,
}: {
  q?: string;
  reason?: TransactionReason;
  status?: TransactionStatus;
  page?: number;
}) {
  const where: Prisma.WalletTransactionWhereInput = {
    ...(reason && { reason }),
    ...(status && { status }),
    ...(q && {
      OR: [
        { reference: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { wallet: { user: { email: { contains: q, mode: "insensitive" } } } },
      ],
    }),
  };
  const [total, rows, sum] = await Promise.all([
    prisma.walletTransaction.count({ where }),
    prisma.walletTransaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: ADMIN_PAGE_SIZE,
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      select: transactionRowSelect,
    }),
    prisma.walletTransaction.aggregate({ where: { ...where, status: "SUCCESS" }, _sum: { amount: true } }),
  ]);
  return { total, rows, successTotal: sum._sum.amount ?? 0 };
}

// ---------------------------------------------------------------------------
// Inbox
// ---------------------------------------------------------------------------

export async function listMessages({ status, page = 1 }: { status?: ContactStatus; page?: number }) {
  const where: Prisma.ContactMessageWhereInput = status ? { status } : { status: { not: "ARCHIVED" } };
  const [total, messages] = await Promise.all([
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: ADMIN_PAGE_SIZE,
      skip: (page - 1) * ADMIN_PAGE_SIZE,
    }),
  ]);
  return { total, messages };
}

// ---------------------------------------------------------------------------
// Deposits
// ---------------------------------------------------------------------------

export type DepositFilter = "PENDING" | "SUCCESS" | "REJECTED";

export async function listDeposits({ status = "PENDING", page = 1 }: { status?: DepositFilter; page?: number }) {
  const where: Prisma.WalletTransactionWhereInput = { reason: "FUNDING", status };
  const [total, deposits] = await Promise.all([
    prisma.walletTransaction.count({ where }),
    prisma.walletTransaction.findMany({
      where,
      // Pending: oldest first (first in, first out). Reviewed: newest first.
      orderBy: { createdAt: status === "PENDING" ? "asc" : "desc" },
      take: ADMIN_PAGE_SIZE,
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      select: {
        id: true,
        reference: true,
        status: true,
        amount: true,
        claimedAmount: true,
        senderName: true,
        receiptPublicId: true,
        receiptFormat: true,
        reviewNote: true,
        reviewedAt: true,
        createdAt: true,
        reviewedBy: { select: { name: true } },
        wallet: {
          select: {
            balance: true,
            user: { select: { id: true, name: true, email: true, depositCode: true, suspendedAt: true } },
          },
        },
      },
    }),
  ]);
  return { total, deposits };
}

export const listBankAccounts = () =>
  prisma.bankAccount.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] });

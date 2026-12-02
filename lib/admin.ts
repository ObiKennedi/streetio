import "server-only";
import { cache } from "react";
import type { ArticleStatus, ContactStatus, Prisma, TransactionReason, TransactionStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const ADMIN_PAGE_SIZE = 25;
const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

// ---------------------------------------------------------------------------
// Overview & sidebar counts
// ---------------------------------------------------------------------------

/** Sidebar badge counts in a single query, deduped per request across layout & page. */
export const getAdminNavCounts = cache(async () => {
  const [row] = await prisma.$queryRaw<Array<{ unread: number; pendingDeposits: number }>>`
    SELECT
      (SELECT COUNT(*)::int FROM "contact_message" WHERE "status" = 'NEW') AS "unread",
      (SELECT COUNT(*)::int FROM "wallet_transaction" WHERE "reason" = 'FUNDING' AND "status" = 'PENDING') AS "pendingDeposits"
  `;
  return {
    unread: Number(row?.unread ?? 0),
    pendingDeposits: Number(row?.pendingDeposits ?? 0),
  };
});

export const countUnreadMessages = async () => (await getAdminNavCounts()).unread;
export const countPendingDepositsAll = async () => (await getAdminNavCounts()).pendingDeposits;

type OverviewStatsRow = {
  fundingAmount: bigint | number;
  fundingCount: number;
  salesAmount: bigint | number;
  salesCount: number;
  refunds: bigint | number;
  pendingAmount: bigint | number;
  pendingCount: number;
  held: bigint | number;
  users: number;
  newUsers: number;
  published: number;
  drafts: number;
};

type TopArticleRow = {
  id: string;
  title: string;
  sales: number;
  revenue: bigint | number;
};

export async function getOverview() {
  const since = daysAgo(30);

  const [statsRows, topRows, recent, navCounts] = await Promise.all([
    prisma.$queryRaw<OverviewStatsRow[]>`
      WITH tx AS (
        SELECT
          COALESCE(SUM("amount") FILTER (WHERE "reason" = 'FUNDING' AND "status" = 'SUCCESS' AND "createdAt" >= ${since}), 0)::bigint AS "fundingAmount",
          COUNT(*) FILTER (WHERE "reason" = 'FUNDING' AND "status" = 'SUCCESS' AND "createdAt" >= ${since})::int AS "fundingCount",
          COALESCE(SUM("amount") FILTER (WHERE "reason" = 'PURCHASE' AND "status" = 'SUCCESS' AND "createdAt" >= ${since}), 0)::bigint AS "salesAmount",
          COUNT(*) FILTER (WHERE "reason" = 'PURCHASE' AND "status" = 'SUCCESS' AND "createdAt" >= ${since})::int AS "salesCount",
          COALESCE(SUM("amount") FILTER (WHERE "reason" = 'REFUND' AND "status" = 'SUCCESS' AND "createdAt" >= ${since}), 0)::bigint AS "refunds",
          COALESCE(SUM("claimedAmount") FILTER (WHERE "reason" = 'FUNDING' AND "status" = 'PENDING'), 0)::bigint AS "pendingAmount",
          COUNT(*) FILTER (WHERE "reason" = 'FUNDING' AND "status" = 'PENDING')::int AS "pendingCount"
        FROM "wallet_transaction"
        WHERE ("status" = 'SUCCESS' AND "createdAt" >= ${since})
           OR ("reason" = 'FUNDING' AND "status" = 'PENDING')
      ),
      w AS (
        SELECT COALESCE(SUM("balance"), 0)::bigint AS "held" FROM "wallet"
      ),
      u AS (
        SELECT
          COUNT(*)::int AS "users",
          COUNT(*) FILTER (WHERE "createdAt" >= ${since})::int AS "newUsers"
        FROM "user"
      ),
      a AS (
        SELECT
          COUNT(*) FILTER (WHERE "status" = 'PUBLISHED')::int AS "published",
          COUNT(*) FILTER (WHERE "status" = 'DRAFT')::int AS "drafts"
        FROM "article"
      )
      SELECT
        tx."fundingAmount", tx."fundingCount", tx."salesAmount", tx."salesCount",
        tx."refunds", tx."pendingAmount", tx."pendingCount",
        w."held", u."users", u."newUsers", a."published", a."drafts"
      FROM tx, w, u, a
    `,
    prisma.$queryRaw<TopArticleRow[]>`
      SELECT
        p."articleId" AS "id",
        COALESCE(a."title", 'Deleted article') AS "title",
        COUNT(*)::int AS "sales",
        COALESCE(SUM(p."pricePaid"), 0)::bigint AS "revenue"
      FROM "purchase" p
      LEFT JOIN "article" a ON a."id" = p."articleId"
      WHERE p."refunded" = false
      GROUP BY p."articleId", a."title"
      ORDER BY "revenue" DESC
      LIMIT 5
    `,
    prisma.walletTransaction.findMany({
      where: { status: { not: "PENDING" } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: transactionRowSelect,
    }),
    getAdminNavCounts(),
  ]);

  const s = statsRows[0];

  return {
    funding: { amount: Number(s?.fundingAmount ?? 0), count: Number(s?.fundingCount ?? 0) },
    sales: { amount: Number(s?.salesAmount ?? 0), count: Number(s?.salesCount ?? 0) },
    refunds: Number(s?.refunds ?? 0),
    held: Number(s?.held ?? 0),
    users: Number(s?.users ?? 0),
    newUsers: Number(s?.newUsers ?? 0),
    published: Number(s?.published ?? 0),
    drafts: Number(s?.drafts ?? 0),
    unread: navCounts.unread,
    pendingDeposits: { count: Number(s?.pendingCount ?? 0), amount: Number(s?.pendingAmount ?? 0) },
    topArticles: topRows.map((t) => ({
      id: t.id,
      title: t.title,
      sales: Number(t.sales),
      revenue: Number(t.revenue),
    })),
    recent,
  };
}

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

  if (articles.length === 0) return [];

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

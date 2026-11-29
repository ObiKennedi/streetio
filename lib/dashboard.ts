import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

// ---------------------------------------------------------------------------
// Wallet
// ---------------------------------------------------------------------------

export function getWallet(userId: string) {
  return prisma.wallet.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: { id: true, balance: true, currency: true },
  });
}

export type TransactionFilter = "all" | "funding" | "purchase";

const transactionSelect = {
  id: true,
  reference: true,
  type: true,
  reason: true,
  status: true,
  amount: true,
  description: true,
  reviewNote: true,
  createdAt: true,
  purchase: { select: { article: { select: { slug: true } } } },
} satisfies Prisma.WalletTransactionSelect;

export type TransactionItem = Prisma.WalletTransactionGetPayload<{ select: typeof transactionSelect }>;

/** Newest first. Pending deposits stay visible until an admin reviews them. */
export async function getTransactions(
  walletId: string,
  { take = 20, skip = 0, filter = "all" as TransactionFilter } = {},
) {
  const rows = await prisma.walletTransaction.findMany({
    where: {
      walletId,
      ...(filter === "funding" && { reason: "FUNDING" }),
      ...(filter === "purchase" && { reason: "PURCHASE" }),
    },
    orderBy: { createdAt: "desc" },
    take: take + 1,
    skip,
    select: transactionSelect,
  });
  return { items: rows.slice(0, take), hasMore: rows.length > take };
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const storeArticleSelect = {
  id: true,
  slug: true,
  title: true,
  summary: true,
  coverImage: true,
  coverAlt: true,
  price: true,
  readingTime: true,
  publishedAt: true,
  category: { select: { name: true, slug: true } },
  _count: { select: { tools: true } },
} satisfies Prisma.ArticleSelect;

export type StoreArticle = Prisma.ArticleGetPayload<{ select: typeof storeArticleSelect }>;

async function ownedIds(userId: string, articleIds: string[]) {
  if (articleIds.length === 0) return new Set<string>();
  const rows = await prisma.purchase.findMany({
    where: { userId, refunded: false, articleId: { in: articleIds } },
    select: { articleId: true },
  });
  return new Set(rows.map((r) => r.articleId));
}

export async function getLatestArticles(userId: string, take = 30) {
  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    take,
    select: storeArticleSelect,
  });
  return { articles, owned: await ownedIds(userId, articles.map((a) => a.id)) };
}

export function getCategories() {
  return prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { articles: { where: { status: "PUBLISHED" } } } },
    },
  });
}

export const SEARCH_PAGE_SIZE = 24;

export async function searchArticles(
  userId: string,
  { q, category, page = 1 }: { q?: string; category?: string; page?: number },
) {
  const query = q?.trim().slice(0, 100);
  const where: Prisma.ArticleWhereInput = {
    status: "PUBLISHED",
    ...(category && { category: { slug: category } }),
    ...(query && {
      OR: [
        { title: { contains: query, mode: "insensitive" } },
        { summary: { contains: query, mode: "insensitive" } },
        { category: { name: { contains: query, mode: "insensitive" } } },
      ],
    }),
  };

  const [total, articles] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      take: SEARCH_PAGE_SIZE,
      skip: (page - 1) * SEARCH_PAGE_SIZE,
      select: storeArticleSelect,
    }),
  ]);

  return { total, articles, owned: await ownedIds(userId, articles.map((a) => a.id)) };
}

// ---------------------------------------------------------------------------
// Library
// ---------------------------------------------------------------------------

export function getLibrary(userId: string) {
  return prisma.purchase.findMany({
    where: { userId, refunded: false },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      createdAt: true,
      article: {
        select: {
          slug: true,
          title: true,
          coverImage: true,
          coverAlt: true,
          readingTime: true,
          category: { select: { name: true } },
          _count: { select: { tools: true } },
          readingProgress: { where: { userId }, select: { percent: true, completedAt: true } },
        },
      },
    },
  });
}

export const countLibrary = (userId: string) =>
  prisma.purchase.count({ where: { userId, refunded: false } });

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

export function getProfile(userId: string) {
  return prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      image: true,
      createdAt: true,
      deletionRequestedAt: true,
      accounts: { select: { providerId: true } },
      policyAcceptances: {
        orderBy: { acceptedAt: "desc" },
        take: 1,
        select: { version: true, acceptedAt: true },
      },
    },
  });
}

import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { storeArticleSelect } from "@/lib/dashboard";

/** Everything safe to show before purchase. Never includes `content` or tools. */
export const getPublicArticle = cache((slug: string) =>
  prisma.article.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      description: true,
      coverImage: true,
      coverAlt: true,
      readingTime: true,
      price: true,
      status: true,
      publishedAt: true,
      seoTitle: true,
      seoDescription: true,
      categoryId: true,
      category: { select: { name: true, slug: true } },
      _count: { select: { tools: true } },
    },
  }),
);

export type PublicArticle = NonNullable<Awaited<ReturnType<typeof getPublicArticle>>>;

export async function isOwned(userId: string, articleId: string) {
  const row = await prisma.purchase.findUnique({
    where: { userId_articleId: { userId, articleId } },
    select: { refunded: true },
  });
  return Boolean(row && !row.refunded);
}

/** Only call after checking the reader is entitled (owner or admin). */
export function getLockedContent(articleId: string) {
  return prisma.article.findUniqueOrThrow({
    where: { id: articleId },
    select: {
      content: true,
      tools: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, url: true, description: true },
      },
    },
  });
}

export function getRelated(categoryId: string | null, excludeId: string, take = 2) {
  if (!categoryId) return Promise.resolve([]);
  return prisma.article.findMany({
    where: { status: "PUBLISHED", categoryId, id: { not: excludeId } },
    orderBy: { publishedAt: "desc" },
    take,
    select: storeArticleSelect,
  });
}

/** Landing page: featured first, then newest. */
export function getLandingArticles(take = 6) {
  return prisma.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
    take,
    select: storeArticleSelect,
  });
}

export async function getOwnedSet(userId: string | undefined, articleIds: string[]) {
  if (!userId || articleIds.length === 0) return new Set<string>();
  const rows = await prisma.purchase.findMany({
    where: { userId, refunded: false, articleId: { in: articleIds } },
    select: { articleId: true },
  });
  return new Set(rows.map((r) => r.articleId));
}

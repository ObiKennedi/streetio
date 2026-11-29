"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession, requireAgreedUser } from "@/lib/session";
import { buyArticle, WalletError } from "@/lib/wallet";

export type BuyState = { ok?: boolean; error?: string; code?: WalletError["code"] };

export async function buyArticleAction(_prev: BuyState, formData: FormData): Promise<BuyState> {
  const articleId = String(formData.get("articleId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const session = await requireAgreedUser(`/articles/${slug}`);

  try {
    await buyArticle(session.user.id, articleId);
  } catch (err) {
    if (err instanceof WalletError) {
      if (err.code !== "ALREADY_OWNED") return { error: err.message, code: err.code };
    } else if ((err as { code?: string })?.code !== "P2002") {
      // P2002 = a double-tap bought it in a parallel request; anything else is a real failure.
      console.error("buyArticle failed", err);
      return { error: "Something went wrong. You haven't been charged — try again." };
    }
  }

  revalidatePath(`/articles/${slug}`);
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/** Called by the reader as you scroll. Only ever moves forward. */
export async function saveReadingProgress(articleId: string, percent: number) {
  const session = await getSession();
  if (!session) return;

  const value = Math.max(0, Math.min(100, Math.round(percent)));
  const userId = session.user.id;

  const owned = await prisma.purchase.findUnique({
    where: { userId_articleId: { userId, articleId } },
    select: { refunded: true },
  });
  if (!owned || owned.refunded) return;

  const current = await prisma.readingProgress.findUnique({
    where: { userId_articleId: { userId, articleId } },
    select: { percent: true, completedAt: true },
  });
  if (current && current.percent >= value) return;

  const completedAt = value >= 95 ? (current?.completedAt ?? new Date()) : current?.completedAt;
  await prisma.readingProgress.upsert({
    where: { userId_articleId: { userId, articleId } },
    create: { userId, articleId, percent: value, completedAt },
    update: { percent: value, completedAt },
  });
}

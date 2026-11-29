"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ArticleStatus, ContactStatus } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { createUploadSignature, destroyImage, isOurCover } from "@/lib/cloudinary";
import {
  adjustWallet as adjustWalletOp,
  approveDeposit as approveDepositOp,
  refundPurchase as refundPurchaseOp,
  rejectDeposit as rejectDepositOp,
  WalletError,
} from "@/lib/wallet";
import { formatNaira, slugify } from "@/lib/format";
import { sendDepositApprovedEmail, sendDepositRejectedEmail } from "@/lib/email";
import { sendTelegram, telegramConfigured } from "@/lib/telegram";

export type ActionState = { ok?: string; error?: string; fieldErrors?: Record<string, string> };

const isPrismaCode = (err: unknown, code: string) => (err as { code?: string })?.code === code;
const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const toKobo = (naira: string) => Math.round(Number.parseFloat(naira || "0") * 100);

// ---------------------------------------------------------------------------
// Cloudinary
// ---------------------------------------------------------------------------

/** Short-lived signature so the editor can upload a cover straight to Cloudinary. */
export async function getCoverUploadSignature() {
  await requireAdmin();
  return createUploadSignature();
}

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

type ToolInput = { name: string; url: string; description?: string };
const STATUSES: ArticleStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

export async function saveArticle(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireAdmin();
  const id = str(fd, "id") || null;

  const title = str(fd, "title");
  const slug = slugify(str(fd, "slug") || title);
  const summary = str(fd, "summary");
  const description = str(fd, "description");
  const content = String(fd.get("content") ?? "");
  const priceNaira = str(fd, "price");
  const price = toKobo(priceNaira);
  const categoryId = str(fd, "categoryId") || null;
  const status = (STATUSES.includes(str(fd, "status") as ArticleStatus) ? str(fd, "status") : "DRAFT") as ArticleStatus;
  const featured = fd.get("featured") === "on";
  const coverImage = str(fd, "coverImage") || null;
  const coverPublicId = str(fd, "coverPublicId") || null;
  const coverAlt = str(fd, "coverAlt") || null;
  const seoTitle = str(fd, "seoTitle") || null;
  const seoDescription = str(fd, "seoDescription") || null;

  let tools: ToolInput[] = [];
  try {
    tools = (JSON.parse(String(fd.get("tools") ?? "[]")) as ToolInput[])
      .map((t) => ({ name: String(t.name ?? "").trim(), url: String(t.url ?? "").trim(), description: String(t.description ?? "").trim() }))
      .filter((t) => t.name || t.url);
  } catch {
    return { error: "The tools list couldn't be read. Reload the page and try again." };
  }

  // ---- Validation
  const fe: Record<string, string> = {};
  if (title.length < 3 || title.length > 160) fe.title = "Title must be 3–160 characters.";
  if (!slug) fe.slug = "Add a URL slug.";
  if (summary.length < 10 || summary.length > 200) fe.summary = "Summary must be 10–200 characters.";
  if (description.length < 20) fe.description = "Tell buyers what they're getting (at least 20 characters).";
  if (!Number.isFinite(price) || price < 0 || price > 100_000_000) fe.price = "Enter a price between ₦0 and ₦1,000,000.";
  if (status === "PUBLISHED" && content.trim().length < 50) fe.content = "Write the article before publishing (at least 50 characters).";
  if (coverImage && (!coverPublicId || !isOurCover(coverImage, coverPublicId))) fe.coverImage = "Upload the cover again.";
  if (coverImage && !coverAlt) fe.coverAlt = "Describe the cover image for screen readers.";
  if (seoTitle && seoTitle.length > 70) fe.seoTitle = "Keep it under 70 characters.";
  if (seoDescription && seoDescription.length > 160) fe.seoDescription = "Keep it under 160 characters.";
  if (tools.length > 30) fe.tools = "Up to 30 tools per article.";
  tools.forEach((t, i) => {
    if (!t.name) fe.tools = `Tool ${i + 1} needs a name.`;
    else if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(t.url)) fe.tools = `Tool ${i + 1} needs a full link starting with https://`;
    else if ((t.description?.length ?? 0) > 280) fe.tools = `Tool ${i + 1}'s note is too long (280 max).`;
  });
  if (Object.keys(fe).length) return { fieldErrors: fe, error: "Fix the highlighted fields." };

  if (categoryId && !(await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } }))) {
    return { fieldErrors: { categoryId: "That category no longer exists." } };
  }

  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const readingTime = Math.max(1, Math.round(words / 200));

  const existing = id
    ? await prisma.article.findUnique({ where: { id }, select: { publishedAt: true, coverPublicId: true } })
    : null;
  if (id && !existing) return { error: "This article was deleted." };

  const data = {
    title,
    slug,
    summary,
    description,
    content,
    price,
    categoryId,
    status,
    featured,
    coverImage,
    coverPublicId,
    coverAlt,
    seoTitle,
    seoDescription,
    readingTime,
    publishedAt: status === "PUBLISHED" ? (existing?.publishedAt ?? new Date()) : (existing?.publishedAt ?? null),
  };
  const toolRows = tools.map((t, i) => ({ name: t.name, url: t.url, description: t.description || null, sortOrder: i }));

  let savedId: string;
  try {
    if (id) {
      await prisma.$transaction([
        prisma.article.update({ where: { id }, data }),
        prisma.articleTool.deleteMany({ where: { articleId: id } }),
        prisma.articleTool.createMany({ data: toolRows.map((t) => ({ ...t, articleId: id })) }),
      ]);
      savedId = id;
    } else {
      const created = await prisma.article.create({
        data: { ...data, createdById: session.user.id, tools: { create: toolRows } },
        select: { id: true },
      });
      savedId = created.id;
    }
  } catch (err) {
    if (isPrismaCode(err, "P2002")) return { fieldErrors: { slug: "Another article already uses this slug." } };
    throw err;
  }

  // Old cover replaced or removed: delete it from Cloudinary.
  if (existing?.coverPublicId && existing.coverPublicId !== coverPublicId) {
    void destroyImage(existing.coverPublicId);
  }

  revalidatePath("/admin/articles");
  revalidatePath(`/articles/${slug}`);
  revalidatePath("/", "layout");

  if (!id) redirect(`/admin/articles/${savedId}?created=1`);
  return { ok: status === "PUBLISHED" ? "Saved and published." : "Saved." };
}

export async function setArticleStatus(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const status = str(fd, "status") as ArticleStatus;
  if (!STATUSES.includes(status)) return;

  const article = await prisma.article.findUnique({ where: { id }, select: { content: true, publishedAt: true, slug: true } });
  if (!article) return;
  if (status === "PUBLISHED" && article.content.trim().length < 50) return; // editor shows why

  await prisma.article.update({
    where: { id },
    data: { status, publishedAt: status === "PUBLISHED" ? (article.publishedAt ?? new Date()) : article.publishedAt },
  });
  revalidatePath("/admin/articles");
  revalidatePath(`/admin/articles/${id}`);
  revalidatePath(`/articles/${article.slug}`);
  revalidatePath("/", "layout");
}

/** Hard delete only when nobody has bought it; otherwise archive instead. */
export async function deleteArticle(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id");
  const article = await prisma.article.findUnique({
    where: { id },
    select: { coverPublicId: true, _count: { select: { purchases: true } } },
  });
  if (!article) redirect("/admin/articles");
  if (article._count.purchases > 0) {
    return { error: "People have bought this article, so it can't be deleted. Archive it instead — buyers keep access." };
  }
  await prisma.article.delete({ where: { id } });
  if (article.coverPublicId) void destroyImage(article.coverPublicId);
  revalidatePath("/admin/articles");
  revalidatePath("/", "layout");
  redirect("/admin/articles?deleted=1");
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function saveCategory(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = str(fd, "id") || null;
  const name = str(fd, "name");
  const slug = slugify(str(fd, "slug") || name);
  const description = str(fd, "description") || null;
  const sortOrder = Number.parseInt(str(fd, "sortOrder") || "0", 10) || 0;

  if (name.length < 2 || name.length > 60) return { fieldErrors: { name: "Name must be 2–60 characters." } };
  if (description && description.length > 280) return { fieldErrors: { description: "Keep it under 280 characters." } };

  try {
    if (id) await prisma.category.update({ where: { id }, data: { name, slug, description, sortOrder } });
    else await prisma.category.create({ data: { name, slug, description, sortOrder } });
  } catch (err) {
    if (isPrismaCode(err, "P2002")) return { fieldErrors: { name: "A category with this name or slug already exists." } };
    throw err;
  }
  revalidatePath("/admin/categories");
  revalidatePath("/dashboard/categories");
  return { ok: id ? "Category updated." : "Category added." };
}

/** Articles in a deleted category become uncategorised (they stay in the store). */
export async function deleteCategory(fd: FormData) {
  await requireAdmin();
  await prisma.category.delete({ where: { id: str(fd, "id") } }).catch(() => null);
  revalidatePath("/admin/categories");
  revalidatePath("/dashboard/categories");
}

// ---------------------------------------------------------------------------
// Users & money
// ---------------------------------------------------------------------------

export async function refundPurchase(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireAdmin();
  const userId = str(fd, "userId");
  try {
    await refundPurchaseOp(str(fd, "purchaseId"), session.user.id, str(fd, "note") || undefined);
  } catch (err) {
    if (err instanceof WalletError) return { error: err.message };
    throw err;
  }
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/transactions");
  return { ok: "Refunded to the user's wallet." };
}

export async function adjustWallet(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireAdmin();
  const userId = str(fd, "userId");
  const direction = str(fd, "direction") === "DEBIT" ? "DEBIT" : "CREDIT";
  const amount = toKobo(str(fd, "amount"));
  const note = str(fd, "note");

  const fe: Record<string, string> = {};
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) fe.amount = "Enter an amount between ₦0.01 and ₦1,000,000.";
  if (note.length < 5 || note.length > 140) fe.note = "Give a reason (5–140 characters). The user sees it in their history.";
  if (Object.keys(fe).length) return { fieldErrors: fe };

  try {
    await adjustWalletOp({ userId, adminId: session.user.id, direction, amount, note });
  } catch (err) {
    if (err instanceof WalletError) return { error: err.message };
    throw err;
  }
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/transactions");
  return { ok: direction === "CREDIT" ? "Wallet credited." : "Wallet debited." };
}

export async function setSuspension(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireAdmin();
  const userId = str(fd, "userId");
  const suspend = str(fd, "action") === "suspend";
  const reason = str(fd, "reason");

  if (userId === session.user.id) return { error: "You can't suspend your own account." };
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target) return { error: "User not found." };
  if (suspend && target.role === "ADMIN") return { error: "Remove admin access before suspending this account." };
  if (suspend && (reason.length < 5 || reason.length > 280)) {
    return { fieldErrors: { reason: "Give a reason (5–280 characters) for the record." } };
  }

  if (suspend) {
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { suspendedAt: new Date(), suspendedReason: reason } }),
      prisma.session.deleteMany({ where: { userId } }), // sign them out everywhere
    ]);
  } else {
    await prisma.user.update({ where: { id: userId }, data: { suspendedAt: null, suspendedReason: null } });
  }
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  return { ok: suspend ? "Account suspended and signed out everywhere." : "Account restored." };
}

// ---------------------------------------------------------------------------
// Inbox
// ---------------------------------------------------------------------------

const MESSAGE_STATUSES: ContactStatus[] = ["NEW", "READ", "REPLIED", "ARCHIVED"];

export async function setMessageStatus(fd: FormData) {
  await requireAdmin();
  const status = str(fd, "status") as ContactStatus;
  if (!MESSAGE_STATUSES.includes(status)) return;
  await prisma.contactMessage.update({ where: { id: str(fd, "id") }, data: { status } }).catch(() => null);
  revalidatePath("/admin/inbox");
  revalidatePath("/admin", "layout");
}

// ---------------------------------------------------------------------------
// Deposits
// ---------------------------------------------------------------------------

export async function approveDeposit(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireAdmin("/admin/deposits");
  const amount = toKobo(str(fd, "amount"));
  const note = str(fd, "note");

  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
    return { fieldErrors: { amount: "Enter the amount that actually arrived." } };
  }
  if (note.length > 200) return { fieldErrors: { note: "Keep the note under 200 characters." } };

  try {
    const done = await approveDepositOp({ transactionId: str(fd, "id"), adminId: session.user.id, amount, note });
    const user = done.wallet.user;
    void sendDepositApprovedEmail({
      to: user.email,
      name: user.name,
      amount: formatNaira(done.amount),
      balance: formatNaira(done.balanceAfter ?? 0),
      note: note || null,
    }).catch((err) => console.error("Deposit approved email failed", err));
  } catch (err) {
    if (err instanceof WalletError) return { error: err.message };
    throw err;
  }

  revalidatePath("/admin/deposits");
  revalidatePath("/admin", "layout");
  return { ok: `Approved — ${formatNaira(amount)} credited.` };
}

export async function rejectDeposit(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireAdmin("/admin/deposits");
  const reason = str(fd, "reason");
  if (reason.length < 5 || reason.length > 200) {
    return { fieldErrors: { reason: "Tell the user why (5–200 characters). They'll see this." } };
  }

  try {
    const done = await rejectDepositOp({ transactionId: str(fd, "id"), adminId: session.user.id, reason });
    const user = done.wallet.user;
    void sendDepositRejectedEmail({
      to: user.email,
      name: user.name,
      amount: formatNaira(done.claimedAmount ?? done.amount),
      reason,
    }).catch((err) => console.error("Deposit rejected email failed", err));
  } catch (err) {
    if (err instanceof WalletError) return { error: err.message };
    throw err;
  }

  revalidatePath("/admin/deposits");
  revalidatePath("/admin", "layout");
  return { ok: "Rejected. The user has been emailed." };
}

// ---------------------------------------------------------------------------
// Settings: bank accounts + Telegram
// ---------------------------------------------------------------------------

export async function saveBankAccount(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin("/admin/settings");
  const id = str(fd, "id") || null;
  const bankName = str(fd, "bankName");
  const accountName = str(fd, "accountName");
  const accountNumber = str(fd, "accountNumber").replace(/\s/g, "");
  const active = fd.get("active") === "on";
  const sortOrder = Number.parseInt(str(fd, "sortOrder") || "0", 10) || 0;

  const fe: Record<string, string> = {};
  if (bankName.length < 2 || bankName.length > 60) fe.bankName = "Enter the bank name.";
  if (accountName.length < 2 || accountName.length > 100) fe.accountName = "Enter the account name exactly as the bank shows it.";
  if (!/^\d{10}$/.test(accountNumber)) fe.accountNumber = "Nigerian account numbers (NUBAN) are 10 digits.";
  if (Object.keys(fe).length) return { fieldErrors: fe };

  const data = { bankName, accountName, accountNumber, active, sortOrder };
  if (id) await prisma.bankAccount.update({ where: { id }, data });
  else await prisma.bankAccount.create({ data });

  revalidatePath("/admin/settings");
  revalidatePath("/dashboard/deposit");
  return { ok: id ? "Account updated." : "Account added." };
}

export async function deleteBankAccount(fd: FormData) {
  await requireAdmin("/admin/settings");
  await prisma.bankAccount.delete({ where: { id: str(fd, "id") } }).catch(() => null);
  revalidatePath("/admin/settings");
  revalidatePath("/dashboard/deposit");
}

export async function sendTelegramTest(_prev: ActionState): Promise<ActionState> {
  const session = await requireAdmin("/admin/settings");
  if (!telegramConfigured()) return { error: "Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID to your environment first." };
  const res = await sendTelegram(`<b>Street IO</b>\nTest alert sent by ${session.user.name.replace(/[<>&]/g, "")}. Deposit alerts will arrive here.`);
  return res.ok ? { ok: "Test message sent. Check Telegram." } : { error: `Telegram said: ${res.description ?? "unknown error"}` };
}

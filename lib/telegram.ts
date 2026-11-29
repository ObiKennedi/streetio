import "server-only";

/**
 * Admin alerts via a Telegram bot.
 *
 * Setup: message @BotFather → /newbot → copy the token into TELEGRAM_BOT_TOKEN.
 * Then message your bot (or add it to an admin group), open
 * https://api.telegram.org/bot<token>/getUpdates and copy chat.id into
 * TELEGRAM_CHAT_ID. Group chat ids start with "-".
 */

const API = "https://api.telegram.org";

const getChatId = () => process.env.TELEGRAM_CHAT_ID || process.env.TELEGRAM_ADMIN_CHAT_ID;

export const telegramConfigured = () => Boolean(process.env.TELEGRAM_BOT_TOKEN && getChatId());

/** Telegram HTML mode: <, > and & outside tags must be entities. */
export const tgEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type Button = { text: string; url: string };

async function call(method: string, payload: Record<string, unknown>) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = getChatId();
  if (!token || !chatId) return { ok: false, description: "Telegram is not configured" };

  const res = await fetch(`${API}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, ...payload }),
    cache: "no-store",
  });
  return (await res.json().catch(() => ({ ok: false, description: `HTTP ${res.status}` }))) as {
    ok: boolean;
    description?: string;
  };
}

/** Telegram only accepts public https links on buttons (no localhost). */
const usableButton = (b?: Button) => (b && /^https:\/\/(?!localhost|127\.)/i.test(b.url) ? b : undefined);

export async function sendTelegram(html: string, button?: Button) {
  const btn = usableButton(button);
  return call("sendMessage", {
    text: btn || !button ? html : `${html}\n\n${tgEscape(button.url)}`,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(btn && { reply_markup: { inline_keyboard: [[{ text: btn.text, url: btn.url }]] } }),
  });
}

/**
 * New deposit alert. Sends the summary first, then tries to attach the receipt
 * itself (Telegram fetches it from a short-lived private link). Never throws.
 */
export async function notifyNewDeposit(d: {
  amount: string;
  userName: string;
  userEmail: string;
  senderName: string;
  depositCode: string;
  reference: string;
  reviewUrl: string;
  receipt?: { url: string; isPdf: boolean };
}) {
  if (!telegramConfigured()) return;
  try {
    const text = [
      `<b>New deposit to confirm: ${tgEscape(d.amount)}</b>`,
      "",
      `From: ${tgEscape(d.userName)} (${tgEscape(d.userEmail)})`,
      `Sender account name: ${tgEscape(d.senderName)}`,
      `Narration code: <code>${tgEscape(d.depositCode)}</code>`,
      `Reference: <code>${tgEscape(d.reference)}</code>`,
    ].join("\n");

    const sent = await sendTelegram(text, { text: "Review deposit", url: d.reviewUrl });
    if (!sent.ok) console.error("Telegram alert failed:", sent.description);

    if (d.receipt) {
      const attached = await call(d.receipt.isPdf ? "sendDocument" : "sendPhoto", {
        [d.receipt.isPdf ? "document" : "photo"]: d.receipt.url,
        caption: `Receipt · ${d.reference}`,
      });
      if (!attached.ok) console.warn("Telegram receipt attach failed:", attached.description);
    }
  } catch (err) {
    console.error("Telegram alert failed", err);
  }
}

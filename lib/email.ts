import "server-only";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.EMAIL_FROM ?? "Street IO <no-reply@streetio.com>";

type Mail = { to: string; name: string; url: string };

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(heading: string, body: string, cta: string, url: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f6;font-family:Helvetica,Arial,sans-serif;color:#253238">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
    <table role="presentation" width="100%" style="max-width:520px;background:#ffffff;padding:32px">
      <tr><td style="font-size:22px;font-weight:800;letter-spacing:-0.04em;padding-bottom:24px">
        <span style="color:#b9b9c3">street</span><span style="color:#253238">io</span></td></tr>
      <tr><td style="font-size:20px;font-weight:700;padding-bottom:12px">${heading}</td></tr>
      <tr><td style="font-size:15px;line-height:22px;color:#5b6670;padding-bottom:24px">${body}</td></tr>
      <tr><td><a href="${url}" style="display:inline-block;background:#253238;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 24px;border-radius:2px">${cta}</a></td></tr>
      <tr><td style="font-size:12px;line-height:18px;color:#5b6670;padding-top:24px">If the button doesn't work, paste this link into your browser:<br>${url}</td></tr>
      <tr><td style="font-size:12px;line-height:18px;color:#5b6670;padding-top:24px;border-top:1px solid #e3e3e8;margin-top:24px">Street IO teaches how scams work so you can spot and stop them. We will never ask for your password or card details by email.</td></tr>
    </table>
  </td></tr></table></body></html>`;
}

export async function sendVerificationEmail({ to, name, url }: Mail) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: "Confirm your Street IO email",
    html: layout(
      "Confirm your email",
      `Hi ${escape(name)}, confirm this email address to finish creating your Street IO account. The link expires in 1 hour.`,
      "Confirm email",
      url,
    ),
  });
}

export async function sendPasswordResetEmail({ to, name, url }: Mail) {
  await resend.emails.send({
    from: FROM,
    to,
    subject: "Reset your Street IO password",
    html: layout(
      "Reset your password",
      `Hi ${escape(name)}, we got a request to reset your password. If it wasn't you, ignore this email and your password stays the same.`,
      "Reset password",
      url,
    ),
  });
}

/** Notifies the team inbox about a new contact form message (CONTACT_INBOX). */
export async function sendContactNotification(msg: { name: string; email: string; subject: string; message: string }) {
  const to = process.env.CONTACT_INBOX;
  if (!to) return;
  await resend.emails.send({
    from: FROM,
    to,
    replyTo: msg.email,
    subject: `[Contact] ${msg.subject} — ${msg.name}`,
    text: `From: ${msg.name} <${msg.email}>\nTopic: ${msg.subject}\n\n${msg.message}`,
  });
}

const APP_URL = () => process.env.APP_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export async function sendDepositApprovedEmail(d: { to: string; name: string; amount: string; balance: string; note?: string | null }) {
  await resend.emails.send({
    from: FROM,
    to: d.to,
    subject: `${d.amount} added to your Street IO wallet`,
    html: layout(
      `${escape(d.amount)} added to your wallet`,
      `Hi ${escape(d.name)}, we've confirmed your deposit. Your balance is now <strong>${escape(d.balance)}</strong>.${
        d.note ? `<br><br>Note from our team: ${escape(d.note)}` : ""
      }`,
      "Browse articles",
      `${APP_URL()}/dashboard/new`,
    ),
  });
}

export async function sendDepositRejectedEmail(d: { to: string; name: string; amount: string; reason: string }) {
  await resend.emails.send({
    from: FROM,
    to: d.to,
    subject: "We couldn't confirm your Street IO deposit",
    html: layout(
      "We couldn't confirm your deposit",
      `Hi ${escape(d.name)}, we couldn't match your ${escape(d.amount)} deposit to a transfer in our account.<br><br>Reason: ${escape(
        d.reason,
      )}<br><br>If you did send the money, reply to this email or contact support with your receipt and we'll look again.`,
      "Contact support",
      `${APP_URL()}/contact?topic=Payment%20or%20wallet`,
    ),
  });
}

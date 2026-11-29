"use server";

import { prisma } from "@/lib/prisma";
import { sendContactNotification } from "@/lib/email";
import { CONTACT_TOPICS } from "@/lib/constants";

export type ContactState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "message", string>>;
};

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // Honeypot: real people never fill this hidden field.
  if (formData.get("company")) return { ok: true };

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const topic = String(formData.get("topic") ?? "");
  const message = String(formData.get("message") ?? "").trim();

  const fieldErrors: ContactState["fieldErrors"] = {};
  if (name.length < 2 || name.length > 80) fieldErrors.name = "Enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) fieldErrors.email = "Enter a valid email.";
  if (message.length < 10) fieldErrors.message = "Tell us a bit more (at least 10 characters).";
  if (message.length > 5000) fieldErrors.message = "Keep it under 5,000 characters.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  // Basic flood protection: 3 messages per email per 10 minutes.
  const recent = await prisma.contactMessage.count({
    where: { email, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
  });
  if (recent >= 3) return { error: "You've sent a few messages already. We'll get back to you soon." };

  const subject = (CONTACT_TOPICS as readonly string[]).includes(topic) ? topic : "General question";
  await prisma.contactMessage.create({ data: { name, email, subject, message } });
  void sendContactNotification({ name, email, subject, message }).catch(() => {});

  return { ok: true };
}

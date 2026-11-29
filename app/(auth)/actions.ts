"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { ANTI_SCAM_POLICY, POLICY_COOKIE, safeNext } from "@/lib/policy";

/**
 * Call right before authClient.signIn.social({ provider: "google" }) on the
 * sign-up page, once the box is ticked. The Google callback reads this
 * cookie and records the agreement when the account is created.
 */
export async function prepareGoogleSignUp() {
  (await cookies()).set(POLICY_COOKIE, ANTI_SCAM_POLICY.version, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // sent on Google's redirect back to /api/auth/callback/google
    path: "/api/auth",
    maxAge: 60 * 10,
  });
}

export type AcceptPolicyState = { error?: string };

/** /accept-policy form. */
export async function acceptAntiScamPolicy(
  _prev: AcceptPolicyState,
  formData: FormData,
): Promise<AcceptPolicyState> {
  const next = safeNext(formData.get("next")?.toString());
  const session = await requireUser(next);

  if (formData.get("agree") !== "on") {
    return { error: "Tick the box to confirm you agree to the Anti-Scam Policy." };
  }

  const h = await headers();
  await prisma.policyAcceptance.upsert({
    where: {
      userId_policy_version: {
        userId: session.user.id,
        policy: ANTI_SCAM_POLICY.slug,
        version: ANTI_SCAM_POLICY.version,
      },
    },
    create: {
      userId: session.user.id,
      policy: ANTI_SCAM_POLICY.slug,
      version: ANTI_SCAM_POLICY.version,
      method: "PROMPT",
      ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: h.get("user-agent"),
    },
    update: {},
  });

  redirect(next);
}

import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ANTI_SCAM_POLICY } from "@/lib/policy";

/** The current session, or null. Deduped per request. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/**
 * Live account state from the database (not the 5-minute session cookie
 * cache), so suspensions and role changes apply on the next request.
 */
export const getAccountState = cache(async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: true,
      suspendedAt: true,
      policyAcceptances: {
        where: { policy: ANTI_SCAM_POLICY.slug, version: ANTI_SCAM_POLICY.version },
        select: { id: true },
        take: 1,
      },
    },
  });
  return {
    exists: Boolean(user),
    role: user?.role ?? "USER",
    suspended: Boolean(user?.suspendedAt),
    agreed: (user?.policyAcceptances.length ?? 0) > 0,
  };
});

export const hasAcceptedPolicy = cache(async (userId: string) => (await getAccountState(userId)).agreed);

/** Signed in and not suspended, or redirected. */
export async function requireUser(next = "/dashboard") {
  const session = await getSession();
  if (!session) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  const state = await getAccountState(session.user.id);
  if (!state.exists) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  if (state.suspended) redirect("/suspended");
  return session;
}

/**
 * Signed in, not suspended, AND agreed to the current Anti-Scam Policy.
 * Use on the dashboard, wallet, library, reader and every purchase action.
 */
export async function requireAgreedUser(next = "/dashboard") {
  const session = await requireUser(next);
  if (!(await getAccountState(session.user.id)).agreed) {
    redirect(`/accept-policy?next=${encodeURIComponent(next)}`);
  }
  return session;
}

/** Admin pages and admin server actions. Role is read from the database. */
export async function requireAdmin(next = "/admin") {
  const session = await requireAgreedUser(next);
  if ((await getAccountState(session.user.id)).role !== "ADMIN") redirect("/dashboard");
  return session;
}

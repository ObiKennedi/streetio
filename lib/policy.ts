/**
 * Anti-Scam Policy — shared by server and client (no server-only imports).
 * Bump `version` whenever the policy text changes: every user is sent to
 * /accept-policy on their next visit to a protected page.
 */
export const ANTI_SCAM_POLICY = {
  slug: "anti-scam",
  version: "2026-11-28",
  href: "/anti-scam-policy",
} as const;

/** Sent with the email/password sign-up request. */
export const POLICY_HEADER = "x-streetio-policy";

/** httpOnly cookie set by a server action right before "Continue with Google". */
export const POLICY_COOKIE = "sio_policy_ack";

/** Reads the policy cookie out of a raw Cookie header. */
export function readPolicyCookie(cookieHeader: string | null | undefined): boolean {
  if (!cookieHeader) return false;
  return cookieHeader
    .split(";")
    .some((part) => part.trim() === `${POLICY_COOKIE}=${ANTI_SCAM_POLICY.version}`);
}

/** Only allow same-site relative redirects (`/dashboard`, not `//evil.com`). */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

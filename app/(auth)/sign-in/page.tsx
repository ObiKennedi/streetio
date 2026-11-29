import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SignInForm from "@/component/auth/sign-in-form";
import { getSession } from "@/lib/session";
import { safeNext } from "@/lib/policy";

export const metadata: Metadata = { title: "Sign in · Street IO", robots: { index: false } };

const NOTICES: Record<string, string> = {
  reset: "Your password has been changed. Sign in with your new password.",
  invalid_token: "That link has expired or was already used. Sign in to get a new one.",
  token_expired: "That link has expired. Sign in to get a new one.",
  account_suspended: "This account has been suspended. Contact support@streetio.com if you think this is a mistake.",
};
const GENERIC_ERROR = "We couldn't sign you in. Try again.";

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const sp = await searchParams;
  const target = safeNext(typeof sp.next === "string" ? sp.next : undefined);
  if (await getSession()) redirect(target);

  const key = typeof sp.reset === "string" ? "reset" : typeof sp.error === "string" ? sp.error.toLowerCase() : null;

  return (
    <main id="main-content" className="auth-page">
      <SignInForm next={target} notice={key ? (NOTICES[key] ?? GENERIC_ERROR) : null} />
    </main>
  );
}

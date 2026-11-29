import type { Metadata } from "next";
import { redirect } from "next/navigation";
import SignUpForm from "@/component/auth/sign-up-form";
import { getSession } from "@/lib/session";
import { safeNext } from "@/lib/policy";

export const metadata: Metadata = {
  title: "Create account · Street IO",
  robots: { index: false },
};

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const { next } = await searchParams;
  const target = safeNext(typeof next === "string" ? next : undefined);

  if (await getSession()) redirect(target);

  return (
    <main id="main-content" className="auth-page">
      <SignUpForm next={target} />
    </main>
  );
}

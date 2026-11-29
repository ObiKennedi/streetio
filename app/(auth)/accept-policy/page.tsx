import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AcceptPolicyForm from "@/component/auth/accept-policy-form";
import { hasAcceptedPolicy, requireUser } from "@/lib/session";
import { safeNext } from "@/lib/policy";

export const metadata: Metadata = {
  title: "Anti-Scam Policy · Street IO",
  robots: { index: false },
};

export default async function AcceptPolicyPage({ searchParams }: PageProps<"/accept-policy">) {
  const { next } = await searchParams;
  const target = safeNext(typeof next === "string" ? next : undefined);

  const session = await requireUser(target);
  if (await hasAcceptedPolicy(session.user.id)) redirect(target);

  return (
    <main id="main-content" className="auth-page">
      <AcceptPolicyForm next={target} name={session.user.name} />
    </main>
  );
}

import type { Metadata } from "next";
import ResetPasswordForm from "@/component/auth/reset-password-form";

export const metadata: Metadata = { title: "Reset password · Street IO", robots: { index: false } };

// Better Auth redirects here as /reset-password?token=… (or ?error=INVALID_TOKEN)
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token, error } = await searchParams;
  const valid = typeof token === "string" && token.length > 0 && !error;

  return (
    <main id="main-content" className="auth-page">
      <ResetPasswordForm token={valid ? (token as string) : null} />
    </main>
  );
}

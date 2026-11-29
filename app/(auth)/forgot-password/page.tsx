import type { Metadata } from "next";
import ForgotPasswordForm from "@/component/auth/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password · Street IO", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <main id="main-content" className="auth-page">
      <ForgotPasswordForm />
    </main>
  );
}

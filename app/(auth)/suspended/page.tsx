import type { Metadata } from "next";
import Link from "next/link";
import { Ban } from "lucide-react";
import SignOutLink from "@/component/auth/sign-out-link";

export const metadata: Metadata = { title: "Account suspended · Street IO", robots: { index: false } };

export default function SuspendedPage() {
  return (
    <main id="main-content" className="auth-page">
      <section className="status-page" role="alert">
        <Ban className="status-page__icon" aria-hidden="true" />
        <h1 className="status-page__title">Account suspended</h1>
        <p className="status-page__text">
          This account was suspended for breaking our <Link href="/anti-scam-policy">Anti-Scam Policy</Link> or{" "}
          <Link href="/terms">Terms of Use</Link>. If you think this is a mistake, email{" "}
          <a href="mailto:support@streetio.com">support@streetio.com</a>.
        </p>
        <div className="status-page__actions">
          <SignOutLink />
        </div>
      </section>
    </main>
  );
}

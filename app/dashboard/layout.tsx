import Link from "next/link";
import BottomNav from "@/component/dashboard/bottom-nav";
import { requireAgreedUser } from "@/lib/session";
import "@/component/shared.scss";
import "@/component/dashboard/dashboard.scss";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  await requireAgreedUser("/dashboard");

  return (
    <div className="app-shell">
      <header className="app-shell__top">
        <Link href="/dashboard" className="app-shell__logo" aria-label="Street IO wallet">
          {/* Files from the brand kit's Logos group, saved to /public */}
          <img src="/streetio-logo.png" alt="" className="app-shell__logo-img app-shell__logo-img--light" />
          <img src="/streetio-logo-reversed.png" alt="" className="app-shell__logo-img app-shell__logo-img--dark" />
        </Link>
      </header>

      <main id="main-content" className="app-shell__main">
        {children}
      </main>

      <BottomNav />
    </div>
  );
}

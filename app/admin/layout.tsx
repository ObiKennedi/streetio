import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, LayoutDashboard } from "lucide-react";
import AdminNav from "@/component/admin/admin-nav";
import { requireAdmin } from "@/lib/session";
import { countPendingDepositsAll, countUnreadMessages } from "@/lib/admin";
import "@/component/shared.scss";
import "@/component/admin/admin.scss";

export const metadata: Metadata = { title: "Admin · Street IO", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const { user } = await requireAdmin("/admin");
  const [unread, pendingDeposits] = await Promise.all([countUnreadMessages(), countPendingDepositsAll()]);

  return (
    <div className="admin">
      <aside className="admin__side">
        <div className="admin__brand">
          <Link href="/admin" className="admin__logo" aria-label="Street IO admin">
            <img src="/streetio-logo.png" alt="" className="logo-light" />
            <img src="/streetio-logo-reversed.png" alt="" className="logo-dark" />
          </Link>
          <span className="admin__tag">Admin</span>
        </div>

        <AdminNav unread={unread} pendingDeposits={pendingDeposits} />

        <div className="admin__side-foot">
          <Link href="/" className="admin__side-link"><ExternalLink aria-hidden="true" size={16} />View site</Link>
          <Link href="/dashboard" className="admin__side-link"><LayoutDashboard aria-hidden="true" size={16} />My dashboard</Link>
          <p className="admin__whoami">Signed in as <strong>{user.name}</strong></p>
        </div>
      </aside>

      <main id="main-content" className="admin__main">{children}</main>
    </div>
  );
}

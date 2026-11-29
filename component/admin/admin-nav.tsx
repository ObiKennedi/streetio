"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, FileText, Gauge, Inbox, Landmark, Settings, Tags, Users, type LucideIcon } from "lucide-react";

const ITEMS: { href: string; label: string; icon: LucideIcon; exact?: boolean }[] = [
  { href: "/admin", label: "Overview", icon: Gauge, exact: true },
  { href: "/admin/deposits", label: "Deposits", icon: Landmark },
  { href: "/admin/articles", label: "Articles", icon: FileText },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/admin/inbox", label: "Inbox", icon: Inbox },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminNav({ unread, pendingDeposits }: { unread: number; pendingDeposits: number }) {
  const pathname = usePathname();

  return (
    <nav className="admin-nav" aria-label="Admin">
      <ul className="admin-nav__list">
        {ITEMS.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                className={`admin-nav__link${active ? " admin-nav__link--active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon aria-hidden="true" size={18} />
                <span>{label}</span>
                {href === "/admin/inbox" && unread > 0 && (
                  <span className="admin-nav__count" aria-label={`${unread} unread`}>{unread}</span>
                )}
                {href === "/admin/deposits" && pendingDeposits > 0 && (
                  <span className="admin-nav__count" aria-label={`${pendingDeposits} to review`}>{pendingDeposits}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, LibraryBig, Sparkles, UserRound, Wallet, type LucideIcon } from "lucide-react";

type Item = { href: string; label: string; icon: LucideIcon; match: (path: string) => boolean };

const ITEMS: Item[] = [
  {
    href: "/dashboard",
    label: "Wallet",
    icon: Wallet,
    match: (p) => p === "/dashboard" || p.startsWith("/dashboard/transactions") || p.startsWith("/dashboard/deposit"),
  },
  { href: "/dashboard/library", label: "Library", icon: LibraryBig, match: (p) => p.startsWith("/dashboard/library") },
  { href: "/dashboard/new", label: "New", icon: Sparkles, match: (p) => p.startsWith("/dashboard/new") },
  { href: "/dashboard/categories", label: "Categories", icon: LayoutGrid, match: (p) => p.startsWith("/dashboard/categories") },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound, match: (p) => p.startsWith("/dashboard/profile") },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="bottom-nav" aria-label="Dashboard">
      <ul className="bottom-nav__list">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href} className="bottom-nav__item">
              <Link
                href={href}
                className={`bottom-nav__link${active ? " bottom-nav__link--active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="bottom-nav__icon" aria-hidden="true" strokeWidth={active ? 2.25 : 1.75} />
                <span className="bottom-nav__label">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import TransactionList from "@/component/dashboard/transaction-list";
import { requireAgreedUser } from "@/lib/session";
import { getTransactions, getWallet, type TransactionFilter } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Transactions · Street IO" };

const FILTERS: { value: TransactionFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "funding", label: "Top-ups" },
  { value: "purchase", label: "Purchases" },
];
const PAGE_SIZE = 30;

export default async function TransactionsPage({ searchParams }: PageProps<"/dashboard/transactions">) {
  const { user } = await requireAgreedUser("/dashboard/transactions");
  const sp = await searchParams;

  const filter = FILTERS.some((f) => f.value === sp.type) ? (sp.type as TransactionFilter) : "all";
  const page = Math.max(1, Number(sp.page) || 1);

  const wallet = await getWallet(user.id);
  const { items, hasMore } = await getTransactions(wallet.id, {
    take: PAGE_SIZE,
    skip: (page - 1) * PAGE_SIZE,
    filter,
  });

  const href = (p: number, f = filter) => {
    const params = new URLSearchParams();
    if (f !== "all") params.set("type", f);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return `/dashboard/transactions${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <header className="page-head">
        <Link href="/dashboard" className="page-head__back">
          <ChevronLeft aria-hidden="true" size={18} />
          Wallet
        </Link>
        <h1 className="page-head__title">Transactions</h1>
      </header>

      <nav className="chips" aria-label="Filter transactions">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={href(1, f.value)}
            className={`chips__chip${filter === f.value ? " chips__chip--active" : ""}`}
            aria-current={filter === f.value ? "page" : undefined}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      <TransactionList items={items} />

      {(page > 1 || hasMore) && (
        <nav className="pager" aria-label="Pages">
          {page > 1 ? (
            <Link href={href(page - 1)} className="btn btn--quiet">Newer</Link>
          ) : (
            <span />
          )}
          {hasMore && (
            <Link href={href(page + 1)} className="btn btn--quiet">Older</Link>
          )}
        </nav>
      )}
    </>
  );
}

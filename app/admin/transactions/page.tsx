import Link from "next/link";
import { Search } from "lucide-react";
import type { TransactionReason, TransactionStatus } from "@/generated/prisma/client";
import { PageHeader, Pager, TransactionTable } from "@/component/admin/ui";
import { ADMIN_PAGE_SIZE, listTransactions } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";
import { formatNaira } from "@/lib/format";

const REASONS: { value?: TransactionReason; label: string }[] = [
  { label: "All" },
  { value: "FUNDING", label: "Deposits" },
  { value: "PURCHASE", label: "Purchases" },
  { value: "REFUND", label: "Refunds" },
  { value: "ADJUSTMENT", label: "Adjustments" },
];
const STATUSES: TransactionStatus[] = ["SUCCESS", "PENDING", "REJECTED", "REVERSED"];

export default async function AdminTransactionsPage({ searchParams }: PageProps<"/admin/transactions">) {
  await requireAdmin("/admin/transactions");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const reason = REASONS.find((r) => r.value === sp.reason)?.value;
  const status = STATUSES.find((s) => s === sp.status);
  const page = Math.max(1, Number(sp.page) || 1);

  const { total, rows, successTotal } = await listTransactions({ q: q || undefined, reason, status, page });

  const href = (opts: { reason?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (opts.reason) p.set("reason", opts.reason);
    if (status) p.set("status", status);
    if (opts.page && opts.page > 1) p.set("page", String(opts.page));
    const qs = p.toString();
    return `/admin/transactions${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Transactions"
        description={`${total.toLocaleString()} matching · ${formatNaira(successTotal)} successful`}
      />

      <div className="a-toolbar">
        <nav className="a-tabs" aria-label="Filter by type">
          {REASONS.map((r) => (
            <Link
              key={r.label}
              href={href({ reason: r.value })}
              className={`a-tabs__tab${reason === r.value ? " a-tabs__tab--active" : ""}`}
              aria-current={reason === r.value ? "page" : undefined}
            >
              {r.label}
            </Link>
          ))}
        </nav>
        <form className="a-search a-search--wide" role="search">
          {reason && <input type="hidden" name="reason" value={reason} />}
          <Search aria-hidden="true" size={16} />
          <label htmlFor="t-q" className="visually-hidden">Search transactions</label>
          <input id="t-q" name="q" type="search" defaultValue={q} placeholder="Reference, email or description" />
          <label htmlFor="t-status" className="visually-hidden">Status</label>
          <select id="t-status" name="status" defaultValue={status ?? ""} className="a-search__select">
            <option value="">Any status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
          <button type="submit" className="btn btn--quiet a-btn--sm">Filter</button>
        </form>
      </div>

      <TransactionTable rows={rows} />
      <Pager page={page} total={total} pageSize={ADMIN_PAGE_SIZE} href={(p) => href({ reason, page: p })} />
    </>
  );
}

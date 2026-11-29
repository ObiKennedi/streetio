import Link from "next/link";
import type { TransactionRow } from "@/lib/admin";
import { formatDateTime, formatNaira } from "@/lib/format";

/** Status pill. Tone is derived from the value. */
export function StatusBadge({ value }: { value: string }) {
  const tone =
    {
      PUBLISHED: "ok",
      SUCCESS: "ok",
      REPLIED: "ok",
      DRAFT: "muted",
      READ: "muted",
      ARCHIVED: "muted",
      PENDING: "warn",
      NEW: "warn",
      REJECTED: "bad",
      REVERSED: "bad",
      SUSPENDED: "bad",
      ADMIN: "strong",
    }[value] ?? "muted";
  const label = value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ");
  return <span className={`a-badge a-badge--${tone}`}>{label}</span>;
}

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="a-head">
      <div className="a-head__text">
        {back && (
          <Link href={back.href} className="a-head__back">← {back.label}</Link>
        )}
        <h1 className="a-head__title">{title}</h1>
        {description && <p className="a-head__desc">{description}</p>}
      </div>
      {actions && <div className="a-head__actions">{actions}</div>}
    </header>
  );
}

export function Notice({ tone = "ok", children }: { tone?: "ok" | "bad"; children: React.ReactNode }) {
  return (
    <p className={tone === "ok" ? "form-ok" : "form-error"} role={tone === "ok" ? "status" : "alert"}>
      {children}
    </p>
  );
}

export function Pager({ page, total, pageSize, href }: { page: number; total: number; pageSize: number; href: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav className="a-pager" aria-label="Pages">
      {page > 1 ? <Link href={href(page - 1)} className="btn btn--quiet">Previous</Link> : <span />}
      <span className="a-pager__label">Page {page} of {pages} · {total.toLocaleString()} total</span>
      {page < pages ? <Link href={href(page + 1)} className="btn btn--quiet">Next</Link> : <span />}
    </nav>
  );
}

export function TransactionTable({ rows, showUser = true }: { rows: TransactionRow[]; showUser?: boolean }) {
  if (rows.length === 0) return <p className="a-empty">No transactions.</p>;
  return (
    <div className="a-table-wrap">
      <table className="a-table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            {showUser && <th scope="col">User</th>}
            <th scope="col">Description</th>
            <th scope="col">Reference</th>
            <th scope="col">Status</th>
            <th scope="col" className="a-table__num">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((tx) => {
            const credit = tx.type === "CREDIT";
            const user = tx.wallet.user;
            return (
              <tr key={tx.id}>
                <td className="a-table__nowrap">{formatDateTime(tx.createdAt)}</td>
                {showUser && (
                  <td>
                    <Link href={`/admin/users/${user.id}`} className="a-table__link">{user.name}</Link>
                    <span className="a-table__sub">{user.email}</span>
                  </td>
                )}
                <td>
                  {tx.description}
                  {tx.reviewNote && <span className="a-table__sub">{tx.reviewNote}</span>}
                </td>
                <td><code className="a-code">{tx.reference}</code></td>
                <td><StatusBadge value={tx.status} /></td>
                <td className={`a-table__num a-table__amount${credit ? " a-table__amount--credit" : ""}`}>
                  {credit ? "+" : "−"}{formatNaira(tx.amount)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

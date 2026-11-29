import Link from "next/link";
import { PageHeader, TransactionTable } from "@/component/admin/ui";
import { getOverview } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";
import { formatNaira } from "@/lib/format";

export default async function AdminOverviewPage() {
  await requireAdmin("/admin");
  const o = await getOverview();

  const tiles = [
    { label: "Deposits confirmed", value: formatNaira(o.funding.amount), sub: `${o.funding.count} deposits · 30 days` },
    { label: "Article sales", value: formatNaira(o.sales.amount), sub: `${o.sales.count} sold · 30 days` },
    { label: "Refunded", value: formatNaira(o.refunds), sub: "30 days" },
    { label: "Held in wallets", value: formatNaira(o.held), sub: "Users' unspent balance", note: true },
    { label: "Users", value: o.users.toLocaleString(), sub: `+${o.newUsers} in 30 days`, href: "/admin/users" },
    { label: "Articles", value: o.published.toLocaleString(), sub: `${o.drafts} drafts`, href: "/admin/articles" },
  ];

  return (
    <>
      <PageHeader
        title="Overview"
        description="The last 30 days on Street IO."
        actions={<Link href="/admin/articles/new" className="btn btn--primary">New article</Link>}
      />

      {o.pendingDeposits.count > 0 && (
        <Link href="/admin/deposits" className="a-alert">
          {o.pendingDeposits.count} {o.pendingDeposits.count === 1 ? "deposit" : "deposits"} ({formatNaira(o.pendingDeposits.amount)})
          waiting for you to confirm →
        </Link>
      )}
      {o.unread > 0 && (
        <Link href="/admin/inbox?status=NEW" className="a-alert">
          You have {o.unread} unread {o.unread === 1 ? "message" : "messages"} in the inbox →
        </Link>
      )}

      <section className="a-tiles" aria-label="Key numbers">
        {tiles.map((t) => {
          const body = (
            <>
              <p className="a-tile__label">{t.label}</p>
              <p className="a-tile__value">{t.value}</p>
              <p className="a-tile__sub">{t.sub}</p>
            </>
          );
          return t.href ? (
            <Link key={t.label} href={t.href} className="a-tile a-tile--link">{body}</Link>
          ) : (
            <div key={t.label} className={`a-tile${t.note ? " a-tile--note" : ""}`}>{body}</div>
          );
        })}
      </section>
      <p className="a-footnote">
        &ldquo;Held in wallets&rdquo; is money users have paid in but not spent yet. Keep at least this much available.
      </p>

      <div className="a-split">
        <section className="a-card" aria-labelledby="top-title">
          <div className="a-card__head">
            <h2 id="top-title" className="a-card__title">Top articles</h2>
            <Link href="/admin/articles" className="a-card__link">All articles</Link>
          </div>
          {o.topArticles.length === 0 ? (
            <p className="a-empty">No sales yet.</p>
          ) : (
            <ol className="a-rank">
              {o.topArticles.map((a, i) => (
                <li key={a.id} className="a-rank__item">
                  <span className="a-rank__num">{i + 1}</span>
                  <Link href={`/admin/articles/${a.id}`} className="a-rank__title">{a.title}</Link>
                  <span className="a-rank__meta">{a.sales} sold</span>
                  <span className="a-rank__value">{formatNaira(a.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="a-card a-card--wide" aria-labelledby="recent-title">
          <div className="a-card__head">
            <h2 id="recent-title" className="a-card__title">Recent transactions</h2>
            <Link href="/admin/transactions" className="a-card__link">All transactions</Link>
          </div>
          <TransactionTable rows={o.recent} />
        </section>
      </div>
    </>
  );
}

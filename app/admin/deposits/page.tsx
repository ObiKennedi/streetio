import Link from "next/link";
import { ExternalLink, FileText } from "lucide-react";
import { DepositReview } from "@/component/admin/forms";
import { PageHeader, Pager, StatusBadge } from "@/component/admin/ui";
import { ADMIN_PAGE_SIZE, listDeposits, type DepositFilter } from "@/lib/admin";
import { receiptUrl } from "@/lib/cloudinary";
import { requireAdmin } from "@/lib/session";
import { formatDateTime, formatNaira } from "@/lib/format";

const TABS: { value: DepositFilter; label: string }[] = [
  { value: "PENDING", label: "To review" },
  { value: "SUCCESS", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

export default async function AdminDepositsPage({ searchParams }: PageProps<"/admin/deposits">) {
  await requireAdmin("/admin/deposits");
  const sp = await searchParams;
  const status = TABS.find((t) => t.value === sp.status)?.value ?? "PENDING";
  const page = Math.max(1, Number(sp.page) || 1);
  const { total, deposits } = await listDeposits({ status, page });

  const href = (opts: { status?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (opts.status && opts.status !== "PENDING") p.set("status", opts.status);
    if (opts.page && opts.page > 1) p.set("page", String(opts.page));
    const qs = p.toString();
    return `/admin/deposits${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Deposits"
        description="Check each transfer in your bank app before approving. Match the amount, the sender name and the narration code."
      />

      <nav className="a-tabs" aria-label="Filter deposits">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={href({ status: t.value })}
            className={`a-tabs__tab${status === t.value ? " a-tabs__tab--active" : ""}`}
            aria-current={status === t.value ? "page" : undefined}
          >
            {t.label}
            {t.value === "PENDING" && status === "PENDING" && total > 0 && ` (${total})`}
          </Link>
        ))}
      </nav>

      {deposits.length === 0 ? (
        <p className="a-empty">{status === "PENDING" ? "No deposits waiting. You're all caught up." : "Nothing here yet."}</p>
      ) : (
        <ul className="dep-list">
          {deposits.map((d) => {
            const user = d.wallet.user;
            const claimed = d.claimedAmount ?? d.amount;
            const url = d.receiptPublicId && d.receiptFormat ? receiptUrl(d.receiptPublicId, d.receiptFormat) : null;
            const isPdf = d.receiptFormat === "pdf";

            return (
              <li key={d.id} id={d.reference} className="dep-card">
                <div className="dep-card__receipt">
                  {!url ? (
                    <p className="a-field__hint">No receipt</p>
                  ) : isPdf ? (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="dep-card__pdf">
                      <FileText aria-hidden="true" />
                      Open PDF receipt
                    </a>
                  ) : (
                    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open receipt for ${d.reference} full size`}>
                      <img src={url} alt={`Receipt uploaded by ${user.name}`} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                    </a>
                  )}
                  {url && (
                    <a href={url} target="_blank" rel="noopener noreferrer" className="dep-card__open">
                      Open full size <ExternalLink aria-hidden="true" size={14} />
                    </a>
                  )}
                </div>

                <div className="dep-card__body">
                  <div className="dep-card__head">
                    <p className="dep-card__amount">{formatNaira(claimed)}</p>
                    <StatusBadge value={d.status} />
                  </div>

                  <dl className="a-dl dep-card__facts">
                    <div><dt>User</dt><dd><Link href={`/admin/users/${user.id}`} className="a-table__link">{user.name}</Link><span className="a-table__sub">{user.email}</span></dd></div>
                    <div><dt>Sender account name</dt><dd>{d.senderName ?? "—"}</dd></div>
                    <div><dt>Narration code</dt><dd><code className="dep-card__code">{user.depositCode ?? "—"}</code></dd></div>
                    <div><dt>Reference</dt><dd><code className="a-code">{d.reference}</code></dd></div>
                    <div><dt>Submitted</dt><dd>{formatDateTime(d.createdAt)}</dd></div>
                    <div><dt>Current balance</dt><dd>{formatNaira(d.wallet.balance)}</dd></div>
                  </dl>

                  {user.suspendedAt && <p className="a-alert a-alert--bad">This account is suspended.</p>}

                  {d.status === "PENDING" ? (
                    <DepositReview id={d.id} claimedNaira={String(claimed / 100)} claimedLabel={formatNaira(claimed)} />
                  ) : (
                    <p className="dep-card__outcome">
                      {d.status === "SUCCESS" ? `Credited ${formatNaira(d.amount)}` : "Rejected"}
                      {d.reviewedBy && <> by {d.reviewedBy.name}</>}
                      {d.reviewedAt && <> · {formatDateTime(d.reviewedAt)}</>}
                      {d.reviewNote && <span className="a-table__sub">&ldquo;{d.reviewNote}&rdquo;</span>}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Pager page={page} total={total} pageSize={ADMIN_PAGE_SIZE} href={(p) => href({ status, page: p })} />
    </>
  );
}

import Link from "next/link";
import type { ContactStatus } from "@/generated/prisma/client";
import { setMessageStatus } from "@/app/admin/actions";
import { PageHeader, Pager, StatusBadge } from "@/component/admin/ui";
import { ADMIN_PAGE_SIZE, listMessages } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";
import { formatDateTime } from "@/lib/format";

const TABS: { value?: ContactStatus; label: string }[] = [
  { label: "Open" },
  { value: "NEW", label: "New" },
  { value: "READ", label: "Read" },
  { value: "REPLIED", label: "Replied" },
  { value: "ARCHIVED", label: "Archived" },
];

export default async function AdminInboxPage({ searchParams }: PageProps<"/admin/inbox">) {
  await requireAdmin("/admin/inbox");
  const sp = await searchParams;
  const status = TABS.find((t) => t.value === sp.status)?.value;
  const page = Math.max(1, Number(sp.page) || 1);
  const { total, messages } = await listMessages({ status, page });

  const href = (opts: { status?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (opts.status) p.set("status", opts.status);
    if (opts.page && opts.page > 1) p.set("page", String(opts.page));
    const qs = p.toString();
    return `/admin/inbox${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <PageHeader title="Inbox" description="Messages from the contact form, including scam and misuse reports." />

      <nav className="a-tabs" aria-label="Filter messages">
        {TABS.map((t) => (
          <Link
            key={t.label}
            href={href({ status: t.value })}
            className={`a-tabs__tab${status === t.value ? " a-tabs__tab--active" : ""}`}
            aria-current={status === t.value ? "page" : undefined}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {messages.length === 0 ? (
        <p className="a-empty">Nothing here.</p>
      ) : (
        <ul className="a-inbox">
          {messages.map((m) => {
            const urgent = m.subject === "Report misuse" || m.subject === "Report a scam";
            return (
              <li key={m.id} className={`a-inbox__item${m.status === "NEW" ? " a-inbox__item--new" : ""}`}>
                <details>
                  <summary className="a-inbox__summary">
                    <span className="a-inbox__from">
                      <strong>{m.name}</strong>
                      <span className="a-table__sub">{m.email}</span>
                    </span>
                    <span className="a-inbox__subject">
                      {urgent && <span className="a-badge a-badge--bad">Report</span>} {m.subject ?? "General question"}
                    </span>
                    <span className="a-inbox__meta">
                      <StatusBadge value={m.status} />
                      <span className="a-table__sub">{formatDateTime(m.createdAt)}</span>
                    </span>
                  </summary>

                  <div className="a-inbox__body">
                    <p className="a-inbox__message">{m.message}</p>
                    <div className="a-inbox__actions">
                      <a
                        href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject ?? "Your message to Street IO"}`)}`}
                        className="btn btn--primary a-btn--sm"
                      >
                        Reply by email
                      </a>
                      {(["READ", "REPLIED", "ARCHIVED"] as const)
                        .filter((s) => s !== m.status)
                        .map((s) => (
                          <form key={s} action={setMessageStatus}>
                            <input type="hidden" name="id" value={m.id} />
                            <input type="hidden" name="status" value={s} />
                            <button type="submit" className="btn btn--quiet a-btn--sm">
                              Mark {s === "READ" ? "read" : s === "REPLIED" ? "replied" : "archived"}
                            </button>
                          </form>
                        ))}
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}

      <Pager page={page} total={total} pageSize={ADMIN_PAGE_SIZE} href={(p) => href({ status, page: p })} />
    </>
  );
}

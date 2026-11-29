import Link from "next/link";
import { Search, Star } from "lucide-react";
import type { ArticleStatus } from "@/generated/prisma/client";
import { Notice, PageHeader, StatusBadge } from "@/component/admin/ui";
import { listArticles } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";
import { formatDate, formatNaira } from "@/lib/format";

const TABS: { value?: ArticleStatus; label: string }[] = [
  { label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Drafts" },
  { value: "ARCHIVED", label: "Archived" },
];

export default async function AdminArticlesPage({ searchParams }: PageProps<"/admin/articles">) {
  await requireAdmin("/admin/articles");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status = TABS.find((t) => t.value === sp.status)?.value;
  const articles = await listArticles({ q: q || undefined, status });

  const href = (s?: ArticleStatus) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (s) p.set("status", s);
    const qs = p.toString();
    return `/admin/articles${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Articles"
        description="Everything in the store. Archived articles stay readable for people who bought them."
        actions={<Link href="/admin/articles/new" className="btn btn--primary">New article</Link>}
      />

      {sp.deleted && <Notice>Article deleted.</Notice>}

      <div className="a-toolbar">
        <nav className="a-tabs" aria-label="Filter by status">
          {TABS.map((t) => (
            <Link
              key={t.label}
              href={href(t.value)}
              className={`a-tabs__tab${status === t.value ? " a-tabs__tab--active" : ""}`}
              aria-current={status === t.value ? "page" : undefined}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <form className="a-search" role="search">
          {status && <input type="hidden" name="status" value={status} />}
          <Search aria-hidden="true" size={16} />
          <label htmlFor="a-q" className="visually-hidden">Search articles</label>
          <input id="a-q" name="q" type="search" defaultValue={q} placeholder="Search by title" />
        </form>
      </div>

      {articles.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state__title">{q ? "No articles match" : "No articles yet"}</p>
          <p className="empty-state__text">{q ? "Try a different search." : "Write your first one."}</p>
          {!q && <Link href="/admin/articles/new" className="btn btn--primary">New article</Link>}
        </div>
      ) : (
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr>
                <th scope="col">Article</th>
                <th scope="col">Status</th>
                <th scope="col" className="a-table__num">Price</th>
                <th scope="col" className="a-table__num">Sales</th>
                <th scope="col" className="a-table__num">Revenue</th>
                <th scope="col">Updated</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link href={`/admin/articles/${a.id}`} className="a-table__link">
                      {a.featured && <Star aria-label="Featured" size={14} className="a-table__star" />}
                      {a.title}
                    </Link>
                    <span className="a-table__sub">{a.category?.name ?? "Uncategorised"} · /{a.slug}</span>
                  </td>
                  <td><StatusBadge value={a.status} /></td>
                  <td className="a-table__num">{a.price === 0 ? "Free" : formatNaira(a.price)}</td>
                  <td className="a-table__num">{a.sales}</td>
                  <td className="a-table__num">{formatNaira(a.revenue)}</td>
                  <td className="a-table__nowrap">{formatDate(a.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

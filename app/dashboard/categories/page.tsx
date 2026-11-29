import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import ArticleCard from "@/component/dashboard/article-card";
import SearchBar from "@/component/dashboard/search-bar";
import { requireAgreedUser } from "@/lib/session";
import { SEARCH_PAGE_SIZE, getCategories, searchArticles } from "@/lib/dashboard";

export const metadata: Metadata = { title: "Categories · Street IO" };

export default async function CategoriesPage({ searchParams }: PageProps<"/dashboard/categories">) {
  const { user } = await requireAgreedUser("/dashboard/categories");
  const sp = await searchParams;

  const q = typeof sp.q === "string" ? sp.q : "";
  const category = typeof sp.category === "string" ? sp.category : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const [categories, { total, articles, owned }] = await Promise.all([
    getCategories(),
    searchArticles(user.id, { q, category, page }),
  ]);
  const active = categories.find((c) => c.slug === category);
  const pages = Math.ceil(total / SEARCH_PAGE_SIZE);

  const href = (opts: { category?: string; page?: number }) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (opts.category) params.set("category", opts.category);
    if (opts.page && opts.page > 1) params.set("page", String(opts.page));
    const qs = params.toString();
    return `/dashboard/categories${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <header className="page-head">
        <h1 className="page-head__title">Categories</h1>
      </header>

      <SearchBar defaultQuery={q} category={category} />

      <nav className="chips chips--scroll" aria-label="Categories">
        <Link
          href={href({})}
          className={`chips__chip${!category ? " chips__chip--active" : ""}`}
          aria-current={!category ? "page" : undefined}
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={href({ category: c.slug })}
            className={`chips__chip${category === c.slug ? " chips__chip--active" : ""}`}
            aria-current={category === c.slug ? "page" : undefined}
          >
            {c.name}
            <span className="chips__count">{c._count.articles}</span>
          </Link>
        ))}
      </nav>

      <p className="results-count" aria-live="polite">
        {total === 1 ? "1 article" : `${total} articles`}
        {active && <> in {active.name}</>}
        {q && <> for &ldquo;{q}&rdquo;</>}
      </p>

      {articles.length === 0 ? (
        <div className="empty-state">
          <SearchX className="empty-state__icon" aria-hidden="true" />
          <p className="empty-state__title">No articles found</p>
          <p className="empty-state__text">Try another word or pick a different category.</p>
        </div>
      ) : (
        <div className="article-grid">
          {articles.map((a) => (
            <ArticleCard key={a.id} article={a} owned={owned.has(a.id)} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav className="pager" aria-label="Pages">
          {page > 1 ? <Link href={href({ category, page: page - 1 })} className="btn btn--quiet">Previous</Link> : <span />}
          <span className="pager__label">Page {page} of {pages}</span>
          {page < pages ? <Link href={href({ category, page: page + 1 })} className="btn btn--quiet">Next</Link> : <span />}
        </nav>
      )}
    </>
  );
}

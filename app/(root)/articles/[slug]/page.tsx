import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, ExternalLink, Infinity as InfinityIcon, ShieldAlert, Wrench } from "lucide-react";

import ArticleCard from "@/component/dashboard/article-card";
import BuyPanel from "@/component/article/buy-panel";
import Markdown from "@/component/article/markdown";
import ProgressTracker from "@/component/article/progress-tracker";
import { getLockedContent, getOwnedSet, getPublicArticle, getRelated, isOwned } from "@/lib/articles";
import { getWallet } from "@/lib/dashboard";
import { getSession, hasAcceptedPolicy } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { formatDate, formatNaira } from "@/lib/format";
import { ANTI_SCAM_POLICY } from "@/lib/policy";
import "@/component/shared.scss";
import "@/component/article/article.scss";

export async function generateMetadata({ params }: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = await getPublicArticle(slug);
  if (!a || a.status === "DRAFT") return { title: "Article not found · Street IO" };
  return {
    title: `${a.seoTitle ?? a.title} · Street IO`,
    description: a.seoDescription ?? a.summary,
    alternates: { canonical: `/articles/${a.slug}` },
    openGraph: {
      type: "article",
      title: a.title,
      description: a.summary,
      images: a.coverImage ? [a.coverImage] : undefined,
    },
    robots: a.status === "PUBLISHED" ? undefined : { index: false },
  };
}

const isHttpUrl = (url: string) => /^https?:\/\//i.test(url);

export default async function ArticlePage({ params }: PageProps<"/articles/[slug]">) {
  const { slug } = await params;
  const article = await getPublicArticle(slug);
  if (!article) notFound();

  const session = await getSession();
  const userId = session?.user.id;
  const isAdmin = session?.user.role === "ADMIN";
  const owned = userId ? await isOwned(userId, article.id) : false;

  // Drafts are admin-only; archived articles stay readable for people who bought them.
  if (article.status !== "PUBLISHED" && !owned && !isAdmin) notFound();

  const canRead = owned || isAdmin;
  const [locked, wallet, agreed, progress, related] = await Promise.all([
    canRead ? getLockedContent(article.id) : null,
    userId && !canRead ? getWallet(userId) : null,
    userId ? hasAcceptedPolicy(userId) : false,
    userId && owned
      ? prisma.readingProgress.findUnique({
          where: { userId_articleId: { userId, articleId: article.id } },
          select: { percent: true },
        })
      : null,
    getRelated(article.categoryId, article.id),
  ]);
  const relatedOwned = await getOwnedSet(userId, related.map((r) => r.id));
  const next = `/articles/${article.slug}`;
  const tools = locked?.tools.filter((t) => isHttpUrl(t.url)) ?? [];

  return (
    <main id="main-content" className="article-page">
      <div className="article-page__container">
        {/* ---- Header (always public) ---- */}
        <header className="article-page__header">
          <nav className="article-page__crumbs" aria-label="Breadcrumb">
            <Link href="/#articles">Articles</Link>
            {article.category && (
              <>
                <span aria-hidden="true">/</span>
                <Link href={`/dashboard/categories?category=${article.category.slug}`}>{article.category.name}</Link>
              </>
            )}
          </nav>

          <h1 className="article-page__title">{article.title}</h1>
          <p className="article-page__summary">{article.summary}</p>

          <ul className="article-page__meta">
            <li><Clock aria-hidden="true" size={14} />{article.readingTime} min read</li>
            {article._count.tools > 0 && (
              <li><Wrench aria-hidden="true" size={14} />{article._count.tools} {article._count.tools === 1 ? "tool" : "tools"}</li>
            )}
            {article.publishedAt && (
              <li><CalendarDays aria-hidden="true" size={14} />{formatDate(article.publishedAt)}</li>
            )}
            {owned && <li className="article-page__owned">In your library</li>}
            {isAdmin && !owned && <li className="article-page__owned">Admin view</li>}
          </ul>
        </header>

        {article.coverImage && (
          <figure className="article-page__cover">
            <img src={article.coverImage} alt={article.coverAlt ?? ""} />
          </figure>
        )}

        {canRead && locked ? (
          /* ---- Reader ---- */
          <div className="article-page__reader">
            <aside className="article-page__notice" aria-label="Educational use">
              <ShieldAlert aria-hidden="true" size={18} />
              <p>
                For education and prevention only. Using any of this to deceive or defraud anyone breaks our{" "}
                <Link href={ANTI_SCAM_POLICY.href}>Anti-Scam Policy</Link> and the law.
              </p>
            </aside>

            {owned ? (
              <ProgressTracker articleId={article.id} initial={progress?.percent ?? 0}>
                <Markdown>{locked.content}</Markdown>
              </ProgressTracker>
            ) : (
              <Markdown>{locked.content}</Markdown>
            )}

            {tools.length > 0 && (
              <section className="tools" aria-labelledby="tools-title">
                <h2 id="tools-title" className="tools__title">Tools for this article</h2>
                <p className="tools__intro">
                  Third-party tools referenced above. Street IO doesn&rsquo;t run or control them; use them only on
                  accounts and systems you own or are allowed to test.
                </p>
                <ul className="tools__list">
                  {tools.map((tool) => (
                    <li key={tool.id}>
                      <a href={tool.url} target="_blank" rel="noopener noreferrer nofollow" className="tools__item">
                        <span className="tools__body">
                          <span className="tools__name">{tool.name}</span>
                          {tool.description && <span className="tools__desc">{tool.description}</span>}
                          <span className="tools__host">{new URL(tool.url).hostname.replace(/^www\./, "")}</span>
                        </span>
                        <ExternalLink aria-hidden="true" size={18} className="tools__icon" />
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        ) : (
          /* ---- Store view ---- */
          <div className="article-page__store">
            <section className="article-page__about" aria-labelledby="about-title">
              <h2 id="about-title" className="article-page__section-title">What you&rsquo;re buying</h2>
              <Markdown>{article.description}</Markdown>

              <div className="locked-preview" aria-hidden="true">
                <i /><i /><i /><i /><i />
              </div>
            </section>

            <aside className="article-page__aside" aria-label="Buy this article">
              <ul className="included">
                <li><Clock aria-hidden="true" size={16} />{article.readingTime}-minute read</li>
                <li>
                  <Wrench aria-hidden="true" size={16} />
                  {article._count.tools > 0
                    ? `${article._count.tools} tool ${article._count.tools === 1 ? "link" : "links"}`
                    : "No extra tools needed"}
                </li>
                <li><InfinityIcon aria-hidden="true" size={16} />Saved to your library for good</li>
              </ul>

              {!session ? (
                <div className="buy-panel">
                  <p className="buy-panel__price">{article.price === 0 ? "Free" : formatNaira(article.price)}</p>
                  <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="btn btn--primary btn--block">
                    Create account to buy
                  </Link>
                  <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className="btn btn--quiet btn--block">
                    Sign in
                  </Link>
                </div>
              ) : !agreed ? (
                <div className="buy-panel">
                  <p className="buy-panel__short">Agree to the Anti-Scam Policy before buying.</p>
                  <Link href={`/accept-policy?next=${encodeURIComponent(next)}`} className="btn btn--primary btn--block">
                    Review policy
                  </Link>
                </div>
              ) : article.status !== "PUBLISHED" ? (
                <p className="buy-panel__short">This article is no longer for sale.</p>
              ) : (
                <BuyPanel articleId={article.id} slug={article.slug} price={article.price} balance={wallet?.balance ?? 0} />
              )}
            </aside>
          </div>
        )}

        {related.length > 0 && (
          <section className="article-page__related" aria-labelledby="related-title">
            <h2 id="related-title" className="article-page__section-title">More in {article.category?.name}</h2>
            <div className="article-grid">
              {related.map((r) => (
                <ArticleCard key={r.id} article={r} owned={relatedOwned.has(r.id)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

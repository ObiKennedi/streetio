import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Clock, LibraryBig, Wrench } from "lucide-react";
import { requireAgreedUser } from "@/lib/session";
import { getLibrary } from "@/lib/dashboard";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Library · Street IO" };

export default async function LibraryPage() {
  const { user } = await requireAgreedUser("/dashboard/library");
  const items = await getLibrary(user.id);

  return (
    <>
      <header className="page-head">
        <p className="page-head__eyebrow">{items.length === 1 ? "1 article" : `${items.length} articles`}</p>
        <h1 className="page-head__title">Library</h1>
      </header>

      {items.length === 0 ? (
        <div className="empty-state">
          <LibraryBig className="empty-state__icon" aria-hidden="true" />
          <p className="empty-state__title">Your library is empty</p>
          <p className="empty-state__text">Articles you buy are saved here for good, with their tools.</p>
          <Link href="/dashboard/new" className="btn btn--primary">Browse new articles</Link>
        </div>
      ) : (
        <ul className="library-list">
          {items.map(({ id, createdAt, article }) => {
            const progress = article.readingProgress[0];
            const percent = progress?.percent ?? 0;
            const cta = progress?.completedAt ? "Read again" : percent > 0 ? "Continue" : "Start reading";

            return (
              <li key={id}>
                <Link href={`/articles/${article.slug}`} className="library-item">
                  <div className="library-item__cover">
                    {article.coverImage ? (
                      <img src={article.coverImage} alt={article.coverAlt ?? ""} loading="lazy" />
                    ) : (
                      <BookOpen aria-hidden="true" />
                    )}
                  </div>

                  <div className="library-item__body">
                    {article.category && <p className="library-item__category">{article.category.name}</p>}
                    <h2 className="library-item__title">{article.title}</h2>
                    <p className="library-item__meta">
                      <Clock aria-hidden="true" size={13} /> {article.readingTime} min
                      {article._count.tools > 0 && (
                        <>
                          <Wrench aria-hidden="true" size={13} /> {article._count.tools}{" "}
                          {article._count.tools === 1 ? "tool" : "tools"}
                        </>
                      )}
                      <span>· Bought {formatDate(createdAt)}</span>
                    </p>

                    <div className="library-item__progress">
                      <div
                        className="progress"
                        role="progressbar"
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${percent}% read`}
                      >
                        <span className="progress__bar" style={{ width: `${percent}%` }} />
                      </div>
                      <span className="library-item__cta">{cta}</span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

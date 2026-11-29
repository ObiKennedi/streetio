import Link from "next/link";
import { Check, Clock, Wrench } from "lucide-react";
import type { StoreArticle } from "@/lib/dashboard";
import { formatNaira } from "@/lib/format";

export default function ArticleCard({ article, owned }: { article: StoreArticle; owned: boolean }) {
  return (
    <article className="article-card">
      <Link href={`/articles/${article.slug}`} className="article-card__link">
        <div className="article-card__cover">
          {article.coverImage ? (
            <img src={article.coverImage} alt={article.coverAlt ?? ""} loading="lazy" />
          ) : (
            // Brand fallback: redaction bars instead of a stock photo
            <span className="article-card__redact" aria-hidden="true">
              <i /><i /><i />
            </span>
          )}
        </div>

        <div className="article-card__body">
          {article.category && <p className="article-card__category">{article.category.name}</p>}
          <h3 className="article-card__title">{article.title}</h3>
          <p className="article-card__summary">{article.summary}</p>

          <div className="article-card__foot">
            <span className="article-card__meta">
              <Clock aria-hidden="true" size={14} />
              {article.readingTime} min
              {article._count.tools > 0 && (
                <>
                  <Wrench aria-hidden="true" size={14} />
                  {article._count.tools} {article._count.tools === 1 ? "tool" : "tools"}
                </>
              )}
            </span>

            {owned ? (
              <span className="badge badge--owned">
                <Check aria-hidden="true" size={14} />
                In library
              </span>
            ) : article.price === 0 ? (
              <span className="badge badge--free">Free</span>
            ) : (
              <span className="article-card__price">{formatNaira(article.price)}</span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}

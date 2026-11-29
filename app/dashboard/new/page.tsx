import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import ArticleCard from "@/component/dashboard/article-card";
import { requireAgreedUser } from "@/lib/session";
import { getLatestArticles } from "@/lib/dashboard";

export const metadata: Metadata = { title: "New articles · Street IO" };

export default async function NewArticlesPage() {
  const { user } = await requireAgreedUser("/dashboard/new");
  const { articles, owned } = await getLatestArticles(user.id);

  return (
    <>
      <header className="page-head">
        <p className="page-head__eyebrow">Fresh from the playbook</p>
        <h1 className="page-head__title">New articles</h1>
      </header>

      {articles.length === 0 ? (
        <div className="empty-state">
          <Sparkles className="empty-state__icon" aria-hidden="true" />
          <p className="empty-state__title">Nothing new yet</p>
          <p className="empty-state__text">New articles land here as soon as they&rsquo;re published.</p>
        </div>
      ) : (
        <div className="article-grid">
          {articles.map((a) => (
            <ArticleCard key={a.id} article={a} owned={owned.has(a.id)} />
          ))}
        </div>
      )}

      {articles.length > 0 && (
        <p className="page-foot">
          Looking for something specific? <Link href="/dashboard/categories">Search by category</Link>
        </p>
      )}
    </>
  );
}

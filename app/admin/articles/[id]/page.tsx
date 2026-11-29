import { notFound } from "next/navigation";
import ArticleEditor from "@/component/admin/article-editor";
import { DeleteArticleForm } from "@/component/admin/forms";
import { Notice, PageHeader, StatusBadge } from "@/component/admin/ui";
import { getArticleForEdit, listCategoriesAdmin } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";
import "@/component/article/article.scss";

export default async function EditArticlePage({ params, searchParams }: PageProps<"/admin/articles/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/articles/${id}`);
  const [article, categories, sp] = await Promise.all([getArticleForEdit(id), listCategoriesAdmin(), searchParams]);
  if (!article) notFound();

  return (
    <>
      <PageHeader
        title={article.title}
        back={{ href: "/admin/articles", label: "Articles" }}
        description={
          <>
            <StatusBadge value={article.status} /> · {article._count.purchases}{" "}
            {article._count.purchases === 1 ? "purchase" : "purchases"}
          </>
        }
      />

      {sp.created && <Notice>Article created. Keep editing, or publish when it&rsquo;s ready.</Notice>}

      <ArticleEditor article={article} categories={categories} />

      <section className="a-card a-card--danger" aria-labelledby="danger-title">
        <h2 id="danger-title" className="a-card__title">Delete article</h2>
        {article._count.purchases > 0 ? (
          <p className="a-field__hint">
            {article._count.purchases} {article._count.purchases === 1 ? "person has" : "people have"} bought this, so
            it can&rsquo;t be deleted. Set the status to Archived to remove it from the store — buyers keep access.
          </p>
        ) : (
          <DeleteArticleForm id={article.id} />
        )}
      </section>
    </>
  );
}

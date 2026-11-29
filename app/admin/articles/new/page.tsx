import ArticleEditor from "@/component/admin/article-editor";
import { PageHeader } from "@/component/admin/ui";
import { listCategoriesAdmin } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";
import "@/component/article/article.scss";

export default async function NewArticlePage() {
  await requireAdmin("/admin/articles/new");
  const categories = await listCategoriesAdmin();

  return (
    <>
      <PageHeader title="New article" back={{ href: "/admin/articles", label: "Articles" }} />
      <ArticleEditor article={null} categories={categories} />
    </>
  );
}

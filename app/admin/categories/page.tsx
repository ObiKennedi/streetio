import { CategoryForm, DeleteCategoryButton } from "@/component/admin/forms";
import { PageHeader } from "@/component/admin/ui";
import { listCategoriesAdmin } from "@/lib/admin";
import { requireAdmin } from "@/lib/session";

export default async function AdminCategoriesPage() {
  await requireAdmin("/admin/categories");
  const categories = await listCategoriesAdmin();

  return (
    <>
      <PageHeader
        title="Categories"
        description="Group articles so readers can browse and filter. Lower order numbers show first."
      />

      <section className="a-card" aria-labelledby="new-cat">
        <h2 id="new-cat" className="a-card__title">Add a category</h2>
        <CategoryForm />
      </section>

      <section className="a-card" aria-labelledby="all-cats">
        <h2 id="all-cats" className="a-card__title">All categories ({categories.length})</h2>
        {categories.length === 0 ? (
          <p className="a-empty">No categories yet.</p>
        ) : (
          <ul className="a-cat-list">
            {categories.map((c) => (
              <li key={c.id} className="a-cat-list__item">
                <div className="a-cat-list__head">
                  <p className="a-cat-list__name">{c.name}</p>
                  <span className="a-table__sub">
                    {c._count.articles} {c._count.articles === 1 ? "article" : "articles"}
                  </span>
                  <DeleteCategoryButton id={c.id} name={c.name} count={c._count.articles} />
                </div>
                <CategoryForm category={c} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

"use client";

import { startTransition, useActionState, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { saveArticle, type ActionState } from "@/app/admin/actions";
import type { ArticleForEdit } from "@/lib/admin";
import Markdown from "@/component/article/markdown";
import CoverUpload from "./cover-upload";
import ToolsEditor from "./tools-editor";
import { slugify } from "@/lib/format";

type Category = { id: string; name: string };

export default function ArticleEditor({ article, categories }: { article: ArticleForEdit | null; categories: Category[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveArticle, {});
  const fe = state.fieldErrors ?? {};

  const [title, setTitle] = useState(article?.title ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(article));
  const [status, setStatus] = useState(article?.status ?? "DRAFT");

  const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

  return (
    <form
      className="editor"
      noValidate
      // Submit via a transition instead of <form action> so React doesn't reset
      // the fields — a validation error must not wipe the admin's edits.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      {article && <input type="hidden" name="id" value={article.id} />}

      <div className="editor__main">
        <Field label="Title" error={fe.title}>
          <input
            name="title"
            className="a-field__input a-field__input--title"
            value={title}
            maxLength={160}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            placeholder="How the fake bank alert scam works"
            aria-invalid={!!fe.title}
          />
        </Field>

        <Field label="URL" error={fe.slug} hint={`streetio.com/articles/${slug || "…"}`}>
          <input
            name="slug"
            className="a-field__input a-field__input--mono"
            value={slug}
            maxLength={120}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value));
            }}
            aria-invalid={!!fe.slug}
          />
        </Field>

        <Field label="Summary" error={fe.summary} hint="One line for article cards and search results. 10–200 characters.">
          <textarea name="summary" rows={2} maxLength={200} className="a-field__input" defaultValue={article?.summary} aria-invalid={!!fe.summary} />
        </Field>

        <MarkdownField
          name="description"
          label="What you're buying"
          hint="Public. Shown before purchase: what it teaches, what's inside, who it's for. Markdown supported."
          rows={8}
          defaultValue={article?.description ?? ""}
          error={fe.description}
        />

        <MarkdownField
          name="content"
          label="Article"
          hint="Locked. Only buyers see this. Markdown: ## headings, **bold**, - lists, [links](https://…)."
          rows={24}
          defaultValue={article?.content ?? ""}
          error={fe.content}
          counter={(text) => `${words(text).toLocaleString()} words · ~${Math.max(1, Math.round(words(text) / 200))} min read`}
        />

        <fieldset className="a-fieldset">
          <legend className="a-fieldset__legend">Tools</legend>
          <p className="a-field__hint">Locked with the article. Buyers get these links after purchase.</p>
          <ToolsEditor
            initial={article?.tools.map((t) => ({ name: t.name, url: t.url, description: t.description ?? "" })) ?? []}
            error={fe.tools}
          />
        </fieldset>
      </div>

      <aside className="editor__side">
        <section className="a-card">
          <h2 className="a-card__title">Publish</h2>
          <Field label="Status">
            <select name="status" className="a-field__input" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="DRAFT">Draft — only admins can see it</option>
              <option value="PUBLISHED">Published — in the store</option>
              <option value="ARCHIVED">Archived — hidden, buyers keep access</option>
            </select>
          </Field>
          <label className="a-check">
            <input type="checkbox" name="featured" defaultChecked={article?.featured} />
            <span>Feature on the landing page</span>
          </label>

          {state.error && <p className="form-error" role="alert">{state.error}</p>}
          {state.ok && <p className="form-ok" role="status">{state.ok}</p>}

          <button type="submit" className="btn btn--primary btn--block" disabled={pending}>
            {pending ? "Saving…" : article ? "Save changes" : status === "PUBLISHED" ? "Publish article" : "Save draft"}
          </button>
          {article && article.status !== "DRAFT" && (
            <Link href={`/articles/${article.slug}`} target="_blank" className="btn btn--quiet btn--block">
              View in store <ExternalLink aria-hidden="true" size={16} />
            </Link>
          )}
        </section>

        <section className="a-card">
          <h2 className="a-card__title">Price &amp; category</h2>
          <Field label="Price (₦)" error={fe.price} hint="0 makes it free.">
            <input
              name="price"
              type="number"
              inputMode="decimal"
              min={0}
              max={1000000}
              step="0.01"
              className="a-field__input"
              defaultValue={article ? article.price / 100 : ""}
              placeholder="1500"
              aria-invalid={!!fe.price}
            />
          </Field>
          {article && article._count.purchases > 0 && (
            <p className="a-field__hint">{article._count.purchases} people bought this. Price changes only affect new buyers.</p>
          )}
          <Field label="Category" error={fe.categoryId}>
            <select name="categoryId" className="a-field__input" defaultValue={article?.categoryId ?? ""}>
              <option value="">Uncategorised</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          {categories.length === 0 && (
            <p className="a-field__hint"><Link href="/admin/categories">Add categories</Link> first to group articles.</p>
          )}
        </section>

        <section className="a-card">
          <h2 className="a-card__title">Cover image</h2>
          <CoverUpload
            defaultUrl={article?.coverImage ?? null}
            defaultPublicId={article?.coverPublicId ?? null}
            defaultAlt={article?.coverAlt ?? null}
            errors={{ coverImage: fe.coverImage, coverAlt: fe.coverAlt }}
          />
        </section>

        <details className="a-card a-card--details" open={!!(fe.seoTitle || fe.seoDescription)}>
          <summary className="a-card__title">Search engines (optional)</summary>
          <Field label="SEO title" error={fe.seoTitle} hint="Defaults to the title. Up to 70 characters.">
            <input name="seoTitle" maxLength={70} className="a-field__input" defaultValue={article?.seoTitle ?? ""} />
          </Field>
          <Field label="SEO description" error={fe.seoDescription} hint="Defaults to the summary. Up to 160 characters.">
            <textarea name="seoDescription" rows={3} maxLength={160} className="a-field__input" defaultValue={article?.seoDescription ?? ""} />
          </Field>
        </details>
      </aside>
    </form>
  );
}

function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="a-field">
      <span className="a-field__label">{label}</span>
      {children}
      {error ? <span className="a-field__err">{error}</span> : hint ? <span className="a-field__hint">{hint}</span> : null}
    </label>
  );
}

function MarkdownField({
  name,
  label,
  hint,
  rows,
  defaultValue,
  error,
  counter,
}: {
  name: string;
  label: string;
  hint: string;
  rows: number;
  defaultValue: string;
  error?: string;
  counter?: (text: string) => string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const id = `md-${name}`;

  return (
    <div className="a-field md-field">
      <div className="md-field__head">
        <label htmlFor={id} className="a-field__label">{label}</label>
        <div className="md-field__tabs" role="tablist" aria-label={`${label} view`}>
          {(["write", "preview"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={`md-field__tab${tab === t ? " md-field__tab--active" : ""}`}
              onClick={() => setTab(t)}
            >
              {t === "write" ? "Write" : "Preview"}
            </button>
          ))}
        </div>
      </div>

      {/* Textarea stays mounted (hidden in preview) so its value is always submitted */}
      <textarea
        id={id}
        name={name}
        rows={rows}
        className="a-field__input a-field__input--mono"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        hidden={tab === "preview"}
        aria-invalid={!!error}
      />
      {tab === "preview" && (
        <div className="md-field__preview">
          {value.trim() ? <Markdown>{value}</Markdown> : <p className="a-field__hint">Nothing to preview yet.</p>}
        </div>
      )}

      <div className="md-field__foot">
        {error ? <span className="a-field__err">{error}</span> : <span className="a-field__hint">{hint}</span>}
        {counter && <span className="a-field__hint">{counter(value)}</span>}
      </div>
    </div>
  );
}

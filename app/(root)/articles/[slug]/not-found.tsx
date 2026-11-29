import Link from "next/link";
import { FileQuestion } from "lucide-react";
import "@/component/shared.scss";

export default function ArticleNotFound() {
  return (
    <main id="main-content" className="status-page">
      <FileQuestion className="status-page__icon" aria-hidden="true" />
      <h1 className="status-page__title">Article not found</h1>
      <p className="status-page__text">It may have been removed or the link is wrong.</p>
      <div className="status-page__actions">
        <Link href="/dashboard/new" className="btn btn--primary">Browse articles</Link>
        <Link href="/" className="btn btn--quiet">Home</Link>
      </div>
    </main>
  );
}

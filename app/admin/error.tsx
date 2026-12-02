"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="status-page" role="alert">
      <TriangleAlert className="status-page__icon" aria-hidden="true" />
      <h1 className="status-page__title">Page couldn&rsquo;t load</h1>
      <p className="status-page__text">
        The database request timed out or failed. Nothing was changed — try loading the page again.
        {error.digest && (
          <>
            <br />
            Reference: <code>{error.digest}</code>
          </>
        )}
      </p>
      <div className="status-page__actions">
        <button type="button" className="btn btn--primary" onClick={reset}>
          Try again
        </button>
        <Link href="/admin" className="btn btn--quiet">
          Back to overview
        </Link>
      </div>
    </section>
  );
}

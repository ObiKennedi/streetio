"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="status-page" role="alert">
      <TriangleAlert className="status-page__icon" aria-hidden="true" />
      <h1 className="status-page__title">Something went wrong</h1>
      <p className="status-page__text">
        This page didn&rsquo;t load. Your wallet and library are safe — try again.
        {error.digest && <><br />Reference: <code>{error.digest}</code></>}
      </p>
      <div className="status-page__actions">
        <button type="button" className="btn btn--primary" onClick={reset}>Try again</button>
        <Link href="/contact?topic=Account" className="btn btn--quiet">Contact support</Link>
      </div>
    </section>
  );
}

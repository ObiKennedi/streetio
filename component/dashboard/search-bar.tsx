"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

/** Updates ?q= on /dashboard/categories as you type (debounced), keeping ?category=. */
export default function SearchBar({ defaultQuery, category }: { defaultQuery: string; category?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(defaultQuery);
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    if (value.trim() === defaultQuery.trim()) return; // URL already matches
    const id = setTimeout(() => {
      const params = new URLSearchParams();
      if (value.trim()) params.set("q", value.trim());
      if (category) params.set("category", category);
      const qs = params.toString();
      startTransition(() => router.replace(`/dashboard/categories${qs ? `?${qs}` : ""}`, { scroll: false }));
    }, 300);
    return () => clearTimeout(id);
  }, [value, defaultQuery, category, router]);

  return (
    <form role="search" className="search-bar" onSubmit={(e) => e.preventDefault()}>
      <label htmlFor="article-search" className="visually-hidden">
        Search articles
      </label>
      {pending ? (
        <Loader2 className="search-bar__icon search-bar__icon--spin" aria-hidden="true" size={18} />
      ) : (
        <Search className="search-bar__icon" aria-hidden="true" size={18} />
      )}
      <input
        id="article-search"
        type="search"
        className="search-bar__input"
        placeholder="Search articles, topics, scams…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={100}
      />
      {value && (
        <button type="button" className="search-bar__clear" onClick={() => setValue("")} aria-label="Clear search">
          <X aria-hidden="true" size={16} />
        </button>
      )}
    </form>
  );
}

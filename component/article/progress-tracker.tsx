"use client";

import { useEffect, useRef } from "react";
import { saveReadingProgress } from "@/app/(root)/articles/actions";

/**
 * Wrap the article body. Saves how far you've read (only forwards, at most
 * every 2s and in 5% steps) so the library can offer "Continue".
 */
export default function ProgressTracker({
  articleId,
  initial,
  children,
}: {
  articleId: string;
  initial: number;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const saved = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const read = Math.min(Math.max(window.innerHeight - rect.top, 0), rect.height);
      const percent = rect.height > 0 ? Math.round((read / rect.height) * 100) : 0;

      if (percent >= saved.current + 5 || (percent >= 95 && saved.current < 95)) {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          saved.current = Math.max(saved.current, percent);
          void saveReadingProgress(articleId, percent);
        }, 2000);
      }
    };

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [articleId]);

  return <div ref={ref}>{children}</div>;
}

"use client";

import { useMemo } from "react";
import { useTracker } from "@/features/tracker/store";

/** Share of a collection marked read in the tracker. */
export function BookProgress({ slug, total, template, locale }: { slug: string; total: number; template: string; locale: string }) {
  const { entries, ready } = useTracker();
  const read = useMemo(() => {
    const prefix = `hadith|${slug}:`;
    let n = 0;
    for (const k in entries) if (k.startsWith(prefix)) n++;
    return n;
  }, [entries, slug]);
  if (!ready || read === 0) return null;
  const nf = new Intl.NumberFormat(locale);
  return (
    <span className="book-progress">
      <span>{template.replace("{n}", nf.format(read)).replace("{total}", nf.format(total))}</span>
      <span className="meter" aria-hidden="true">
        <span style={{ inlineSize: `${Math.max(1, (read / total) * 100)}%` }} />
      </span>
    </span>
  );
}

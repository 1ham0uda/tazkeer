"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { matches } from "@/lib/search-fold";

/** `id` is the URL segment: a chapter number, or "morning"/"evening". */
export type IndexEntry = { id: string; ar: string; en: string; count: string };

/** All chapters with a title filter. */
export function AdhkarIndex({ entries, locale, labels }: { entries: IndexEntry[]; locale: string; labels: { filterLabel: string; filterPlaceholder: string; noMatch: string } }) {
  const [query, setQuery] = useState("");
  const shown = entries.filter((e) => matches(e.ar, query) || matches(e.en, query));
  return (
    <>
      <label className="search-field">
        <Icon name="search" size={18} />
        <span className="visually-hidden">{labels.filterLabel}</span>
        <input type="search" value={query} placeholder={labels.filterPlaceholder} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
      </label>
      {shown.length === 0 ? (
        <p className="muted">{labels.noMatch}</p>
      ) : (
        <ol className="chapter-list">
          {shown.map((e) => (
            <li key={e.id}>
              <Link href={`/${locale}/adhkar/${e.id}`}>
                <span className="chapter-title">
                  <span lang="ar" dir="rtl">
                    {e.ar}
                  </span>
                  {locale === "en" && <span className="chapter-en">{e.en}</span>}
                </span>
                <span className="chapter-count">{e.count}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

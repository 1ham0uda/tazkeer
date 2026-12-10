"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { nameFilter } from "@tazkeer/core/audio/find";
import { Icon } from "@/components/Icon";

type Reciter = { id: string; name: string; names: string[]; style: string; total: string | null };
type Surah = { n: number; name: string; names: string[] };
type Labels = { reciters: string; surahs: string; searchLabel: string; searchPlaceholder: string; searchNone: string };

/** Reciters and surahs on the listening page, with one search box for both (shared filter in packages/core). */
export function ListenBrowser({ locale, reciters, surahs, labels }: { locale: string; reciters: Reciter[]; surahs: Surah[]; labels: Labels }) {
  const [query, setQuery] = useState("");
  const num = new Intl.NumberFormat(locale);
  const match = useMemo(() => nameFilter(query), [query]);
  const shownReciters = match ? reciters.filter((r) => match(r.names)) : reciters;
  const shownSurahs = match ? surahs.filter((s) => match(s.names, s.n)) : surahs;

  return (
    <>
      <label className="search-field">
        <Icon name="search" size={18} />
        <span className="visually-hidden">{labels.searchLabel}</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={labels.searchPlaceholder} autoComplete="off" />
      </label>
      {match && shownReciters.length === 0 && shownSurahs.length === 0 && (
        <p className="muted" role="status">
          {labels.searchNone}
        </p>
      )}

      {shownReciters.length > 0 && (
        <>
          <h2>{labels.reciters}</h2>
          <ul className="reciter-grid">
            {shownReciters.map((r) => (
              <li key={r.id}>
                <Link className="reciter-card" href={`/${locale}/listen/reciter/${r.id}`}>
                  <strong>{r.name}</strong>
                  <span className="muted">{r.style}</span>
                  {r.total && <span className="muted">{r.total}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {shownSurahs.length > 0 && (
        <>
          <h2>{labels.surahs}</h2>
          <ul className="listen-surah-grid">
            {shownSurahs.map((s) => (
              <li key={s.n}>
                <Link href={`/${locale}/listen/surah/${s.n}`}>
                  <span className="listen-num">{num.format(s.n)}</span>
                  <span className={locale === "ar" ? "surah-name" : undefined}>{s.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

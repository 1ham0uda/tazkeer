"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon";
import type { Dictionary } from "@/i18n/dictionaries";
import type { SiteResult } from "@/server/site-search";
import { handOff } from "./handoff";

type T = Dictionary["siteSearch"];
type Status = "idle" | "loading" | "done" | "error" | "rate" | "short";
type Snip = { text: string; hl: [number, number] | null; cutStart: boolean; cutEnd: boolean };
const arNum = new Intl.NumberFormat("ar-EG", { useGrouping: false });

type Props = {
  locale: string;
  t: T;
  sections: { quran: string; hadith: string; adhkar: string; names: string };
  surahs: string[];
  books: Record<string, string>;
  ayahRef: string;
};

/** One search across the site's sections; the query goes in a POST body and stays in this page's memory only. */
export function SiteSearch({ locale, t, sections, surahs, books, ayahRef }: Props) {
  const id = useId();
  const nf = new Intl.NumberFormat(locale);
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<SiteResult | null>(null);

  async function run(query: string) {
    if (query.replace(/\s/g, "").length < 2) return setStatus("short");
    setStatus("loading");
    try {
      const res = await fetch("/api/search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: query, lang: locale }) });
      if (res.status === 429) return setStatus("rate");
      if (!res.ok) throw new Error(String(res.status));
      setResult((await res.json()) as SiteResult);
      setAsked(query);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  const empty = !!result && [result.quran, result.hadith, result.adhkar, result.names].every((s) => !s || s.total === 0);
  const count = (n: number) => t.count.replace("{n}", nf.format(n));
  const rest = (total: number, shown: number) => (total > shown ? t.moreHere.replace("{n}", nf.format(total - shown)) : undefined);

  return (
    <div className="hadith-search site-search">
      <form
        className="search-form"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void run(q);
        }}
      >
        <label className="search-field" htmlFor={id}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">{t.label}</span>
          <input id={id} type="search" value={q} placeholder={t.placeholder} onChange={(e) => setQ(e.target.value)} autoComplete="off" maxLength={200} />
        </label>
        <button type="submit" className="button button-primary" disabled={status === "loading"}>
          {t.submit}
        </button>
      </form>
      <p className="fine-print">{t.note}</p>

      <div aria-live="polite">
        {status === "short" && <p className="muted">{t.tooShort}</p>}
        {status === "error" && <p className="form-hint">{t.error}</p>}
        {status === "rate" && <p className="form-hint">{t.rate}</p>}
        {status === "loading" && <p className="muted">{t.loading}</p>}
        {status === "done" && empty && <p className="search-total">{t.noneAll}</p>}
      </div>

      {status === "done" && result && !empty && (
        <>
          {result.quran && result.quran.total > 0 && (
            <Group title={sections.quran} count={count(result.quran.total)} seeAll={result.quran.total > result.quran.hits.length ? { label: t.seeAll, href: `/${locale}/quran/search`, onClick: () => handOff(asked) } : undefined}>
              {result.quran.hits.map((h) => (
                <li key={`${h.s}:${h.a}`}>
                  <Link href={`/${locale}/quran/page/${h.p}#a${h.s}-${h.a}`}>
                    <span className="search-hit-head">
                      <span>{ayahRef.replace("{surah}", surahs[h.s - 1] ?? "").replace("{ayah}", nf.format(h.a))}</span>
                      {h.lang === "en" && <span className="muted">{t.inTranslation}</span>}
                    </span>
                    <span className="quran-text search-ayah" lang="ar" dir="rtl">
                      {h.text} <span className="ayah-num">{`﴿${arNum.format(h.a)}﴾`}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </Group>
          )}
          {result.hadith && result.hadith.total > 0 && (
            <Group title={sections.hadith} count={count(result.hadith.total)} seeAll={result.hadith.total > result.hadith.hits.length ? { label: t.seeAll, href: `/${locale}/hadith/search`, onClick: () => handOff(asked) } : undefined}>
              {result.hadith.hits.map((h) => (
                <li key={`${h.book}:${h.n}`}>
                  <Link href={`/${locale}/hadith/${h.book}/${h.chapter}${h.part > 1 ? `/${h.part}` : ""}#h${h.n}`}>
                    <span className="search-hit-head">
                      <span>
                        {books[h.book]} · {nf.format(h.n)}
                      </span>
                      {h.lang === "en" && <span className="muted">{t.inTranslation}</span>}
                    </span>
                    <Snippet snip={h} lang={h.lang} />
                  </Link>
                </li>
              ))}
            </Group>
          )}
          {result.adhkar && result.adhkar.total > 0 && (
            <Group title={sections.adhkar} count={count(result.adhkar.total)} note={rest(result.adhkar.total, result.adhkar.hits.length)}>
              {result.adhkar.hits.map((h, i) => (
                <li key={`${h.chapter}:${h.dhikr ?? "c"}:${i}`}>
                  <Link href={`/${locale}/adhkar/${h.href}`}>
                    <span className="search-hit-head">
                      <span>
                        {h.dhikr === null && <span className="badge">{t.chapterMatch}</span>} {h.title}
                      </span>
                      {h.lang === "en" && h.snip && <span className="muted">{t.inTranslation}</span>}
                    </span>
                    {h.snip && <Snippet snip={h.snip} lang={h.lang} />}
                  </Link>
                </li>
              ))}
            </Group>
          )}
          {result.names && result.names.total > 0 && (
            <Group title={sections.names} count={count(result.names.total)} note={rest(result.names.total, result.names.hits.length)}>
              {result.names.hits.map((h) => (
                <li key={h.id}>
                  <Link href={`/${locale}/names/${h.id}`}>
                    <span className="search-hit-head">
                      <span className="name-hit" lang="ar" dir="rtl">
                        {h.ar}
                      </span>
                    </span>
                    {h.meaning && <Snippet snip={h.meaning} lang="ar" />}
                  </Link>
                </li>
              ))}
            </Group>
          )}
        </>
      )}
    </div>
  );
}

function Group({ title, count, seeAll, note, children }: { title: string; count: string; seeAll?: { label: string; href: string; onClick: () => void }; note?: string; children: ReactNode }) {
  return (
    <section className="site-search-group">
      <h2>
        {title} <span className="muted">· {count}</span>
      </h2>
      <ol className="search-results">{children}</ol>
      {note && <p className="muted">{note}</p>}
      {seeAll && (
        <p>
          <Link className="button" href={seeAll.href} onClick={seeAll.onClick}>
            {seeAll.label} <Icon name="arrow-end" size={16} />
          </Link>
        </p>
      )}
    </section>
  );
}

function Snippet({ snip, lang }: { snip: Snip; lang: "ar" | "en" }) {
  return (
    <span className="search-hit-text" lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      {snip.cutStart && "… "}
      {snip.hl ? (
        <>
          {snip.text.slice(0, snip.hl[0])}
          <mark>{snip.text.slice(snip.hl[0], snip.hl[1])}</mark>
          {snip.text.slice(snip.hl[1])}
        </>
      ) : (
        snip.text
      )}
      {snip.cutEnd && " …"}
    </span>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { takeHandoff } from "@/features/search/handoff";
import { Icon } from "@/components/Icon";
import type { Dictionary } from "@/i18n/dictionaries";
import type { SearchHit, SearchResult } from "./search";

type T = Dictionary["hadith"];
type State = { status: "idle" | "loading" | "done" | "error" | "rate" | "short"; total: number; hits: SearchHit[]; page: number };

/** Search form; the query is sent in a POST body and kept only in this page's memory. */
export function HadithSearch({ locale, t, books }: { locale: string; t: T; books: { slug: string; title: string }[] }) {
  const s = t.search;
  const id = useId();
  const nf = new Intl.NumberFormat(locale);
  const [q, setQ] = useState("");
  const [book, setBook] = useState("");
  const [state, setState] = useState<State>({ status: "idle", total: 0, hits: [], page: 0 });

  // A query handed over from the site search ("all results in this section").
  useEffect(() => {
    const h = takeHandoff();
    if (!h) return;
    /* eslint-disable react-hooks/set-state-in-effect -- one-time handover after hydration */
    setQ(h);
    setAsked({ q: h, book: "" });
    /* eslint-enable react-hooks/set-state-in-effect */
    void run(h, "", 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [asked, setAsked] = useState({ q: "", book: "" });
  const titles = Object.fromEntries(books.map((b) => [b.slug, b.title]));

  async function run(query: string, inBook: string, page: number) {
    if (query.replace(/\s/g, "").length < 2) return setState({ status: "short", total: 0, hits: [], page: 0 });
    setState((prev) => ({ ...prev, status: "loading" }));
    try {
      const res = await fetch("/api/hadith/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ q: query, book: inBook || undefined, page, lang: locale }),
      });
      if (res.status === 429) return setState((prev) => ({ ...prev, status: "rate" }));
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as SearchResult;
      setState((prev) => ({ status: "done", total: data.total, hits: page === 0 ? data.hits : [...prev.hits, ...data.hits], page }));
    } catch {
      setState((prev) => ({ ...prev, status: "error" }));
    }
  }

  return (
    <div className="hadith-search">
      <form
        className="search-form"
        onSubmit={(e) => {
          e.preventDefault();
          setAsked({ q, book });
          void run(q, book, 0);
        }}
      >
        <label className="search-field" htmlFor={id}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">{s.label}</span>
          <input id={id} type="search" value={q} placeholder={s.placeholder} onChange={(e) => setQ(e.target.value)} autoComplete="off" maxLength={200} />
        </label>
        <label className="select-inline">
          <span className="visually-hidden">{s.bookLabel}</span>
          <select value={book} onChange={(e) => setBook(e.target.value)}>
            <option value="">{s.allBooks}</option>
            {books.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.title}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button button-primary" disabled={state.status === "loading"}>
          {s.submit}
        </button>
      </form>
      <p className="fine-print">{s.note}</p>

      <div aria-live="polite">
        {state.status === "short" && <p className="muted">{s.tooShort}</p>}
        {state.status === "error" && <p className="form-hint">{s.error}</p>}
        {state.status === "rate" && <p className="form-hint">{s.rate}</p>}
        {state.status === "loading" && state.hits.length === 0 && <p className="muted">{s.loading}</p>}
        {(state.status === "done" || (state.status === "loading" && state.hits.length > 0)) && (
          <p className="search-total">{state.total === 0 ? s.none : s.total.replace("{n}", nf.format(state.total))}</p>
        )}
      </div>

      {state.hits.length > 0 && (
        <ol className="search-results">
          {state.hits.map((h) => (
            <li key={`${h.book}:${h.n}`}>
              <Link href={`/${locale}/hadith/${h.book}/${h.chapter}${h.part > 1 ? `/${h.part}` : ""}#h${h.n}`}>
                <span className="search-hit-head">
                  <span>{titles[h.book]}</span>
                  <span className="muted">
                    {t.copyNumber.replace("{n}", nf.format(h.n))}
                    {h.lang === "en" ? ` · ${s.inEnglish}` : ""}
                  </span>
                </span>
                <span className={h.lang === "ar" ? "search-hit-text is-ar" : "search-hit-text"} lang={h.lang} dir={h.lang === "ar" ? "rtl" : "ltr"}>
                  {h.cutStart && "… "}
                  {h.hl ? (
                    <>
                      {h.text.slice(0, h.hl[0])}
                      <mark>{h.text.slice(h.hl[0], h.hl[1])}</mark>
                      {h.text.slice(h.hl[1])}
                    </>
                  ) : (
                    h.text
                  )}
                  {h.cutEnd && " …"}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      {state.hits.length > 0 && state.hits.length < state.total && (
        <button type="button" className="button" disabled={state.status === "loading"} onClick={() => run(asked.q, asked.book, state.page + 1)}>
          {state.status === "loading" ? s.loading : s.more}
        </button>
      )}
    </div>
  );
}

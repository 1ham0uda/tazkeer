"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { takeHandoff } from "@/features/search/handoff";
import { Icon } from "@/components/Icon";
import type { Dictionary } from "@/i18n/dictionaries";
import type { QuranHit, QuranResult } from "./search";

type T = Dictionary["quran"]["search"];
type State = { status: "idle" | "loading" | "done" | "error" | "rate" | "short"; total: number; hits: QuranHit[]; page: number };
// Ayah numbers are display annotations, kept outside the text (as in the reader).
const arNum = new Intl.NumberFormat("ar-EG", { useGrouping: false });

/** Quran search form; the query goes in a POST body and stays in this page's memory only. */
export function QuranSearch({ locale, t, surahs }: { locale: string; t: T; surahs: string[] }) {
  const id = useId();
  const nf = new Intl.NumberFormat(locale);
  const [q, setQ] = useState("");
  const [surah, setSurah] = useState("");
  const [asked, setAsked] = useState({ q: "", surah: "" });
  const [state, setState] = useState<State>({ status: "idle", total: 0, hits: [], page: 0 });

  // A query handed over from the site search ("all results in this section").
  useEffect(() => {
    const h = takeHandoff();
    if (!h) return;
    /* eslint-disable react-hooks/set-state-in-effect -- one-time handover after hydration */
    setQ(h);
    setAsked({ q: h, surah: "" });
    /* eslint-enable react-hooks/set-state-in-effect */
    void run(h, "", 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(query: string, inSurah: string, page: number) {
    if (query.replace(/\s/g, "").length < 2) return setState({ status: "short", total: 0, hits: [], page: 0 });
    setState((prev) => ({ ...prev, status: "loading" }));
    try {
      const res = await fetch("/api/quran/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ q: query, page, lang: locale, surah: inSurah ? Number(inSurah) : undefined }),
      });
      if (res.status === 429) return setState((prev) => ({ ...prev, status: "rate" }));
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as QuranResult;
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
          setAsked({ q, surah });
          void run(q, surah, 0);
        }}
      >
        <label className="search-field" htmlFor={id}>
          <Icon name="search" size={18} />
          <span className="visually-hidden">{t.label}</span>
          <input id={id} type="search" value={q} placeholder={t.placeholder} onChange={(e) => setQ(e.target.value)} autoComplete="off" maxLength={200} />
        </label>
        <label className="select-inline">
          <span className="visually-hidden">{t.surahLabel}</span>
          <select value={surah} onChange={(e) => setSurah(e.target.value)}>
            <option value="">{t.allSurahs}</option>
            {surahs.map((name, i) => (
              <option key={i} value={i + 1}>
                {nf.format(i + 1)}. {name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button button-primary" disabled={state.status === "loading"}>
          {t.submit}
        </button>
      </form>
      <p className="fine-print">{t.note}</p>

      <div aria-live="polite">
        {state.status === "short" && <p className="muted">{t.tooShort}</p>}
        {state.status === "error" && <p className="form-hint">{t.error}</p>}
        {state.status === "rate" && <p className="form-hint">{t.rate}</p>}
        {state.status === "loading" && state.hits.length === 0 && <p className="muted">{t.loading}</p>}
        {(state.status === "done" || (state.status === "loading" && state.hits.length > 0)) && (
          <p className="search-total">{state.total === 0 ? t.none : t.total.replace("{n}", nf.format(state.total))}</p>
        )}
      </div>

      {state.hits.length > 0 && (
        <ol className="search-results">
          {state.hits.map((h) => (
            <li key={`${h.s}:${h.a}`}>
              <Link href={`/${locale}/quran/page/${h.p}#a${h.s}-${h.a}`}>
                <span className="search-hit-head">
                  <span>{t.ayahRef.replace("{surah}", surahs[h.s - 1]).replace("{ayah}", nf.format(h.a))}</span>
                  {h.lang === "en" && <span className="muted">{t.inTranslation}</span>}
                </span>
                <span className="quran-text search-ayah" lang="ar" dir="rtl">
                  {h.text} <span className="ayah-num">{`﴿${arNum.format(h.a)}﴾`}</span>
                </span>
                {h.en && (
                  <span className="search-hit-text" lang="en" dir="ltr">
                    {h.en.cutStart && "… "}
                    {h.en.hl ? (
                      <>
                        {h.en.text.slice(0, h.en.hl[0])}
                        <mark>{h.en.text.slice(h.en.hl[0], h.en.hl[1])}</mark>
                        {h.en.text.slice(h.en.hl[1])}
                      </>
                    ) : (
                      h.en.text
                    )}
                    {h.en.cutEnd && " …"}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ol>
      )}
      {state.hits.length > 0 && state.hits.length < state.total && (
        <button type="button" className="button" disabled={state.status === "loading"} onClick={() => run(asked.q, asked.surah, state.page + 1)}>
          {state.status === "loading" ? t.loading : t.more}
        </button>
      )}
    </div>
  );
}

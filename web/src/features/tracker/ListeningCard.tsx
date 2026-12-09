"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { clearListening, durationParts, summarizeListening, useListening } from "@/features/audio/listening";
import { loadReciters, type ReciterInfo } from "@/features/audio/player";
import type { Dictionary } from "@/i18n/dictionaries";
import { addDaysTo } from "./definitions";

type T = Dictionary["tracker"];
type Range = "all" | "month" | "week" | "today";
const RANGES: Range[] = ["all", "month", "week", "today"];
const TOP = 8;

/** Wall-clock listening time, as "2 hours and 5 minutes" in the page language. */
export function useDuration(locale: string, and: string) {
  return useMemo(() => {
    const f = (unit: string) => new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" });
    const h = f("hour"), m = f("minute"), s = f("second");
    return (seconds: number) => {
      const p = durationParts(seconds);
      if (p.h) return p.m ? `${h.format(p.h)}${and}${m.format(p.m)}` : h.format(p.h);
      if (p.m) return m.format(p.m);
      return s.format(p.s);
    };
  }, [locale, and]);
}

/** Listening time by reciter and by surah, from this browser's record (listening.ts). */
export function ListeningCard({ t, locale, today, surahNames }: { t: T; locale: string; today: string; surahNames: string[] }) {
  const l = t.listening;
  const data = useListening();
  const [range, setRange] = useState<Range>("all");
  const [reciters, setReciters] = useState<ReciterInfo[]>([]);
  const [allReciters, setAllReciters] = useState(false);
  const [allSurahs, setAllSurahs] = useState(false);
  const [armed, setArmed] = useState(false);
  const fmt = useDuration(locale, l.and);
  const num = new Intl.NumberFormat(locale);

  useEffect(() => {
    loadReciters().then(setReciters, () => {});
  }, []);

  const summary = useMemo(() => {
    if (!data) return null;
    const r =
      range === "all"
        ? undefined
        : range === "today"
          ? { from: today, to: today }
          : range === "week"
            ? { from: addDaysTo(today, -6), to: today }
            : { from: today.slice(0, 8) + "01", to: today };
    return summarizeListening(data, r);
  }, [data, range, today]);

  if (!summary) return null;
  const name = (id: string) => {
    const r = reciters.find((x) => x.id === id);
    return r ? (locale === "ar" ? r.nameAr : r.nameEn) : id;
  };
  const surahName = (n: number) => surahNames[n - 1] ?? num.format(n);
  const max = (xs: { seconds: number }[]) => Math.max(1, ...xs.map((x) => x.seconds));
  const rMax = max(summary.reciters);
  const sMax = max(summary.surahs);
  const shownReciters = allReciters ? summary.reciters : summary.reciters.slice(0, TOP);
  const shownSurahs = allSurahs ? summary.surahs : summary.surahs.slice(0, TOP);

  return (
    <section className="panel listening-card" aria-labelledby="tr-listen">
      <div className="tracker-day-head">
        <h3 id="tr-listen" className="panel-title">
          {l.title}
        </h3>
        <div className="segmented" role="group" aria-label={l.title}>
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>
              {l.ranges[r]}
            </button>
          ))}
        </div>
      </div>

      <p className="listening-total">
        <span className="stat-label">{l.total}</span>
        <strong className="stat-value">{fmt(summary.total)}</strong>
      </p>

      {summary.total === 0 ? (
        <p className="muted">
          {l.empty} <Link href={`/${locale}/listen`}>{l.listenLink}</Link>
        </p>
      ) : (
        <div className="listening-columns">
          <div>
            <h4>{l.byReciter}</h4>
            <ul className="book-bars listening-bars">
              {shownReciters.map((r) => (
                <li key={r.id}>
                  <details>
                    <summary>
                      <span className="book-bar-head">
                        <span>{name(r.id)}</span>
                        <span className="muted">{fmt(r.seconds)}</span>
                      </span>
                      <span className="meter" aria-hidden="true">
                        <span style={{ inlineSize: `${Math.max(1.5, (r.seconds / rMax) * 100)}%` }} />
                      </span>
                      <span className="fine-print">{l.surahsCount.replace("{n}", num.format(r.surahs.length))}</span>
                    </summary>
                    <ul className="listening-sub">
                      {r.surahs.map((s) => (
                        <li key={s.surah}>
                          <Link className="surah-name-inline" href={`/${locale}/listen/reciter/${r.id}/${s.surah}`}>
                            {surahName(s.surah)}
                          </Link>
                          <span className="muted">{fmt(s.seconds)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
            {summary.reciters.length > TOP && (
              <button type="button" className="link-button" onClick={() => setAllReciters(!allReciters)}>
                {allReciters ? l.showLess : l.showAll.replace("{n}", num.format(summary.reciters.length))}
              </button>
            )}
          </div>

          <div>
            <h4>{l.bySurah}</h4>
            <ul className="book-bars listening-bars">
              {shownSurahs.map((s) => (
                <li key={s.surah}>
                  <details>
                    <summary>
                      <span className="book-bar-head">
                        <span className="surah-name-inline">{surahName(s.surah)}</span>
                        <span className="muted">{fmt(s.seconds)}</span>
                      </span>
                      <span className="meter" aria-hidden="true">
                        <span style={{ inlineSize: `${Math.max(1.5, (s.seconds / sMax) * 100)}%` }} />
                      </span>
                      <span className="fine-print">{l.recitersCount.replace("{n}", num.format(s.reciters.length))}</span>
                    </summary>
                    <ul className="listening-sub">
                      {s.reciters.map((r) => (
                        <li key={r.id}>
                          <Link href={`/${locale}/listen/reciter/${r.id}/${s.surah}`}>{name(r.id)}</Link>
                          <span className="muted">{fmt(r.seconds)}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ))}
            </ul>
            {summary.surahs.length > TOP && (
              <button type="button" className="link-button" onClick={() => setAllSurahs(!allSurahs)}>
                {allSurahs ? l.showLess : l.showAll.replace("{n}", num.format(summary.surahs.length))}
              </button>
            )}
          </div>
        </div>
      )}

      <p className="fine-print">{l.localNote}</p>
      {data && (Object.keys(data.days).length > 0 || Object.keys(data.old).length > 0) && (
        <p className="fine-print">
          <button
            type="button"
            className="link-button"
            onClick={() => {
              if (!armed) return setArmed(true);
              void clearListening();
              setArmed(false);
            }}
            onBlur={() => setArmed(false)}
          >
            {armed ? l.clearConfirm : l.clear}
          </button>
        </p>
      )}
    </section>
  );
}

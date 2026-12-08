"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { localDate } from "@/features/tracker/definitions";
import { isDone, mark, useTracker } from "@/features/tracker/store";
import { TrackCheck } from "@/features/tracker/TrackCheck";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Dhikr } from "./content";
import { repeatLabel } from "./labels";
import { countKey, defaultSession, resetKeys, tap, useAdhkarProgress, type Session } from "./progress";

type T = Dictionary["adhkar"];

/**
 * The adhkar of one chapter with a tap counter on each item. In the morning
 * and evening chapter the reader picks the session; completing every item
 * records that session for today in the tracker.
 */
export function AdhkarList({
  category,
  items,
  morningEvening,
  locale,
  t,
  sessionNames,
}: {
  category: number;
  items: Dhikr[];
  morningEvening: boolean;
  locale: string;
  t: T;
  sessionNames: { morning: string; evening: string };
}) {
  const nf = new Intl.NumberFormat(locale);
  const { counts, ready } = useAdhkarProgress();
  const tracker = useTracker();
  const [chosen, setChosen] = useState<Exclude<Session, ""> | null>(null);
  const session: Session = morningEvening ? (chosen ?? (ready ? defaultSession(new Date().getHours()) : "morning")) : "";
  const keyOf = (d: Dhikr) => countKey(category, session, d.id);
  const countOf = (d: Dhikr) => (ready ? Math.min(counts[keyOf(d)] ?? 0, d.repeat) : 0);
  const doneCount = items.filter((d) => countOf(d) >= d.repeat).length;
  const allDone = ready && doneCount === items.length;
  const today = localDate();
  const trackEntry = session ? ({ kind: "adhkar", ref: session, period: today, on: today } as const) : null;

  function onTap(d: Dhikr) {
    // Read the counts the store returns, not this render's: taps can arrive faster than renders.
    const now = tap(keyOf(d), d.repeat);
    const finishing = items.every((x) => (now[keyOf(x)] ?? 0) >= x.repeat);
    if (finishing && trackEntry && !isDone(tracker.entries, trackEntry)) mark(trackEntry, true);
  }

  return (
    <div className="adhkar">
      <div className="adhkar-bar">
        {morningEvening && (
          <div className="segmented" role="group" aria-label={t.sessionLabel}>
            {(["morning", "evening"] as const).map((s) => (
              <button key={s} type="button" aria-pressed={session === s} onClick={() => setChosen(s)}>
                <Icon name={s === "morning" ? "sun" : "moon"} size={17} />
                {t[s]}
              </button>
            ))}
          </div>
        )}
        <div className="adhkar-progress" aria-live="polite">
          <span>{t.progress.replace("{done}", nf.format(doneCount)).replace("{total}", nf.format(items.length))}</span>
          <span className="meter" aria-hidden="true">
            <span style={{ inlineSize: `${(doneCount / items.length) * 100}%` }} />
          </span>
        </div>
        <button type="button" className="button button-quiet" disabled={!ready || !items.some((d) => countOf(d) > 0)} onClick={() => resetKeys(items.map(keyOf))}>
          <Icon name="reset" size={16} />
          {t.resetAll}
        </button>
      </div>

      <ol className="dhikr-list">
        {items.map((d, i) => {
          const count = countOf(d);
          const done = count >= d.repeat;
          return (
            <li key={d.id} className={`dhikr${done ? " is-done" : ""}`}>
              <div className="dhikr-head">
                <span className="dhikr-num">{nf.format(i + 1)}</span>
                <span className="dhikr-repeat">{repeatLabel(t, d.repeat, nf)}</span>
              </div>
              <p className="dhikr-text" lang="ar" dir="rtl">
                {d.ar}
              </p>
              {locale === "en" && d.en && (
                <div className="dhikr-translation" lang="en" dir="ltr">
                  <p className="dhikr-label">
                    {t.translation} <span>({t.translatorUnknown})</span>
                  </p>
                  <p>{d.en}</p>
                  {d.tl && (
                    <details>
                      <summary>{t.transliteration}</summary>
                      <p className="dhikr-tl">{d.tl}</p>
                    </details>
                  )}
                </div>
              )}
              <div className="dhikr-actions">
                {count > 0 && (
                  <button type="button" className="icon-button" aria-label={t.resetItem} title={t.resetItem} onClick={() => resetKeys([keyOf(d)])}>
                    <Icon name="reset" size={17} />
                  </button>
                )}
                <button
                  type="button"
                  className="counter"
                  disabled={!ready || done}
                  aria-label={t.tapLabel.replace("{n}", nf.format(i + 1)).replace("{count}", nf.format(count)).replace("{total}", nf.format(d.repeat))}
                  onClick={() => onTap(d)}
                >
                  {done ? (
                    <>
                      <Icon name="check" size={20} />
                      <span>{t.done}</span>
                    </>
                  ) : (
                    <>
                      <span className="counter-n">
                        {nf.format(count)}
                        <small> / {nf.format(d.repeat)}</small>
                      </span>
                      <span className="counter-hint">{t.tap}</span>
                    </>
                  )}
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      {allDone && (
        <p className="adhkar-done" role="status">
          {trackEntry ? t.allDoneTracked.replace("{session}", sessionNames[session as "morning" | "evening"]) : t.allDone}
        </p>
      )}

      {trackEntry && (
        <div className="adhkar-track">
          <TrackCheck entry={trackEntry} label={t.markTracker.replace("{session}", sessionNames[trackEntry.ref])} showLabel />
          <Link href={`/${locale}/tracker`}>{t.trackerLink}</Link>
        </div>
      )}
      <p className="fine-print">{t.countsNote}</p>
    </div>
  );
}

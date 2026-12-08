"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { useState } from "react";
import { PRAYERS, localDate, type AdhkarRef } from "@/features/tracker/definitions";
import { isDone, mark, useTracker } from "@/features/tracker/store";
import { TrackCheck } from "@/features/tracker/TrackCheck";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Dhikr } from "./content";
import { repeatLabel } from "./labels";
import { countKey, resetKeys, tap, useAdhkarProgress, type Session } from "./progress";

type T = Dictionary["adhkar"];

/**
 * The adhkar of one chapter with a tap counter on each item. Chapters tied to
 * a time of day record their completion in the tracker (ADR 0008):
 * `track` is the tracker ref for the page (morning, evening, waking, sleep),
 * or `prayerPicker` lets the reader choose the prayer for the after-prayer
 * chapter, which is counted and recorded per prayer.
 */
export function AdhkarList({
  category,
  items,
  session: fixedSession,
  track,
  prayerPicker,
  locale,
  t,
  trackNames,
}: {
  category: number;
  items: Dhikr[];
  session?: string;
  track?: AdhkarRef;
  prayerPicker?: { label: string; names: Record<string, string> };
  locale: string;
  t: T;
  trackNames: Record<AdhkarRef, string>;
}) {
  const nf = new Intl.NumberFormat(locale);
  const { counts, ready } = useAdhkarProgress();
  const tracker = useTracker();
  const today = localDate();
  const [chosen, setChosen] = useState<(typeof PRAYERS)[number] | null>(null);
  // After-prayer: by default the first prayer whose adhkar are not yet recorded today.
  const prayer = prayerPicker ? (chosen ?? (ready ? PRAYERS.find((p) => !isDone(tracker.entries, { kind: "adhkar", ref: `after_${p}`, period: today })) : undefined) ?? "fajr") : null;
  const session: Session = prayer ?? fixedSession ?? "";
  const ref: AdhkarRef | undefined = prayer ? (`after_${prayer}` as AdhkarRef) : track;
  const keyOf = (d: Dhikr) => countKey(category, session, d.id);
  const countOf = (d: Dhikr) => (ready ? Math.min(counts[keyOf(d)] ?? 0, d.repeat) : 0);
  const doneCount = items.filter((d) => countOf(d) >= d.repeat).length;
  const allDone = ready && doneCount === items.length;
  const trackEntry = ref ? ({ kind: "adhkar", ref, period: today, on: today } as const) : null;

  function onTap(d: Dhikr) {
    // Read the counts the store returns, not this render's: taps can arrive faster than renders.
    const now = tap(keyOf(d), d.repeat);
    const finishing = items.every((x) => (now[keyOf(x)] ?? 0) >= x.repeat);
    // Stay on this prayer once it is recorded, rather than moving to the next unrecorded one.
    if (finishing && prayer && !chosen) setChosen(prayer);
    if (finishing && trackEntry && !isDone(tracker.entries, trackEntry)) mark(trackEntry, true);
  }

  return (
    <div className="adhkar">
      {prayerPicker && (
        <div className="segmented prayer-picker" role="group" aria-label={prayerPicker.label}>
          {PRAYERS.map((p) => (
            <button key={p} type="button" aria-pressed={prayer === p} onClick={() => setChosen(p)}>
              {isDone(tracker.entries, { kind: "adhkar", ref: `after_${p}`, period: today }) && <Icon name="check" size={14} />}
              {prayerPicker.names[p]}
            </button>
          ))}
        </div>
      )}
      <div className="adhkar-bar">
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
            <li key={d.id} id={`d${d.id}`} className={`dhikr${done ? " is-done" : ""}`}>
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
          {trackEntry ? t.allDoneTracked.replace("{session}", trackNames[trackEntry.ref]) : t.allDone}
        </p>
      )}

      {trackEntry && (
        <div className="adhkar-track">
          <TrackCheck entry={trackEntry} label={t.markTracker.replace("{session}", trackNames[trackEntry.ref])} showLabel />
          <Link href={`/${locale}/tracker`}>{t.trackerLink}</Link>
        </div>
      )}
      <p className="fine-print">{t.countsNote}</p>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { localDate } from "@/features/tracker/definitions";
import type { Dictionary } from "@/i18n/dictionaries";
import { epochDayToDate, hijriMonth, shiftHijriMonth, toHijri } from "./hijri";
import { useHijriOffset } from "./useHijriOffset";

type H = Dictionary["hijri"];
const DAY_MS = 86_400_000;

/** One Umm al-Qura month as a grid; today is this browser's local date. */
export function HijriCalendar({ h, locale }: { h: H; locale: string }) {
  const t = h.page;
  const [today, setToday] = useState<number | null>(null);
  const [shown, setShown] = useState<{ year: number; month: number } | null>(null);
  const [current, setCurrent] = useState<{ year: number; month: number } | null>(null);
  const offset = useHijriOffset();

  useEffect(() => {
    const d = localDate();
    const [y, m, day] = d.split("-").map(Number);
    const hd = toHijri({ year: y, month: m, day });
    /* eslint-disable react-hooks/set-state-in-effect -- browser-only date after hydration */
    setToday(Math.floor(Date.UTC(y, m - 1, day) / DAY_MS));
    if (hd) {
      setShown({ year: hd.year, month: hd.month });
      setCurrent({ year: hd.year, month: hd.month });
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [offset]);

  if (!shown || today === null) return <p className="muted">…</p>;
  const info = hijriMonth(shown.year, shown.month);
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  const greg = new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: "UTC" });
  const gregMonth = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const gregSpan = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const fullDate = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  // Short Arabic weekday names (by getUTCDay) fit narrow columns.
  const AR_DAYS = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
  const weekStart = locale === "ar" ? 6 : 0; // Saturday in Arabic, Sunday in English
  const title = `${h.months[shown.month - 1]} ${nf.format(shown.year)}`;
  const isCurrent = current && shown.year === current.year && shown.month === current.month;
  const prev = shiftHijriMonth(shown.year, shown.month, -1);
  const next = shiftHijriMonth(shown.year, shown.month, 1);

  return (
    <div className="hijri-cal">
      <div className="hijri-head">
        <button type="button" className="icon-button" onClick={() => setShown(prev)} disabled={!hijriMonth(prev.year, prev.month)} aria-label={t.prev} title={t.prev}>
          <Icon name="chevron-start" />
        </button>
        <div className="hijri-title">
          <h2 aria-live="polite">{title}</h2>
          {info && (
            <p className="muted">
              {gregSpan.format(epochDayToDate(info.startEpochDay))}
              {gregSpan.format(epochDayToDate(info.startEpochDay)) !== gregSpan.format(epochDayToDate(info.startEpochDay + info.length - 1)) && ` – ${gregSpan.format(epochDayToDate(info.startEpochDay + info.length - 1))}`}
              {" · "}
              {t.days.replace("{n}", nf.format(info.length))}
            </p>
          )}
        </div>
        <button type="button" className="icon-button" onClick={() => setShown(next)} disabled={!hijriMonth(next.year, next.month)} aria-label={t.next} title={t.next}>
          <Icon name="chevron-end" />
        </button>
      </div>
      {!isCurrent && current && (
        <p className="hijri-back">
          <button type="button" className="link-button" onClick={() => setShown(current)}>
            {t.backToday}
          </button>
        </p>
      )}
      {!info ? (
        <p className="muted">{t.outOfRange}</p>
      ) : (
        <ol className="hijri-grid" aria-label={title}>
          {Array.from({ length: 7 }, (_, i) => (
            <li key={`w${i}`} className="hijri-wd" aria-hidden="true">
              {/* epoch day 0 was a Thursday (weekday 4) */}
              {locale === "ar" ? AR_DAYS[(weekStart + i) % 7] : weekday.format(epochDayToDate((weekStart + i - 4 + 14) % 7))}
            </li>
          ))}
          {Array.from({ length: (epochDayToDate(info.startEpochDay).getUTCDay() - weekStart + 7) % 7 }, (_, i) => (
            <li key={`pad${i}`} className="hijri-pad" aria-hidden="true" />
          ))}
          {Array.from({ length: info.length }, (_, i) => {
            const ed = info.startEpochDay + i;
            const date = epochDayToDate(ed);
            const isToday = ed === today;
            return (
              <li key={ed} className={`hijri-day${isToday ? " is-today" : ""}`} aria-current={isToday ? "date" : undefined}>
                <span className="visually-hidden">
                  {`${nf.format(i + 1)} ${h.months[shown.month - 1]} — ${fullDate.format(date)}${isToday ? ` (${t.today})` : ""}`}
                </span>
                <span className="hijri-d" aria-hidden="true">
                  {nf.format(i + 1)}
                </span>
                <span className="hijri-g" aria-hidden="true">
                  {greg.format(date)} {date.getUTCDate() === 1 || i === 0 ? gregMonth.format(date) : ""}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

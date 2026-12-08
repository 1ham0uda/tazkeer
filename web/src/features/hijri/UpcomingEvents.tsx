"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { localDate } from "@/features/tracker/definitions";
import type { Dictionary } from "@/i18n/dictionaries";
import { upcomingEvents, type Upcoming } from "./events";
import { epochDayToDate } from "./hijri";
import { useHijriOffset } from "./useHijriOffset";

type H = Dictionary["hijri"];

/** Countdown to the next seasonal dates, from this browser's local date. */
export function UpcomingEvents({ h, locale, limit, link = false }: { h: H; locale: string; limit?: number; link?: boolean }) {
  const t = h.events;
  const [events, setEvents] = useState<Upcoming[] | null>(null);
  const offset = useHijriOffset();
  useEffect(() => {
    const [y, m, d] = localDate().split("-").map(Number);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only date after hydration
    setEvents(upcomingEvents(Math.floor(Date.UTC(y, m - 1, d) / 86_400_000)));
  }, [offset]);
  if (!events) return null;
  const nf = new Intl.NumberFormat(locale);
  const year = new Intl.NumberFormat(locale, { useGrouping: false });
  const date = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const when = (e: Upcoming) =>
    e.ongoing ? (e.startEpochDay === e.endEpochDay ? t.today : t.ongoing.replace("{n}", nf.format(e.dayOf))) : e.daysLeft === 1 ? t.oneDay : e.daysLeft === 2 ? t.twoDays : t.daysLeft.replace("{n}", nf.format(e.daysLeft));
  return (
    <section className="upcoming" aria-labelledby="upcoming-title">
      <h2 id="upcoming-title">{t.title}</h2>
      <ol className="upcoming-list">
        {events.slice(0, limit).map((e) => (
          <li key={e.key} className={e.ongoing ? "is-ongoing" : undefined}>
            <span className="upcoming-days">
              {e.ongoing || e.daysLeft <= 2 ? (
                <strong className="upcoming-word">{when(e)}</strong>
              ) : (
                <>
                  <strong>{nf.format(e.daysLeft)}</strong>
                  <small>{t.daysUnit}</small>
                </>
              )}
            </span>
            <span className="upcoming-name">
              <span>{t.names[e.key]}</span>
              <small className="muted">
                {`${h.months[e.month - 1]} ${year.format(e.hijriYear)}`} · {date.format(epochDayToDate(e.startEpochDay))}
              </small>
            </span>
          </li>
        ))}
      </ol>
      <p className="fine-print">
        {t.note}
        {link && (
          <>
            {" "}
            <Link href={`/${locale}/hijri`}>{t.all}</Link>
          </>
        )}
      </p>
    </section>
  );
}

"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { useEffect, useMemo, useState } from "react";
import { hasAuthHint } from "@/features/account/client";
import { readLastPlace, type LastPlace } from "@/features/quran/lastPlace";
import type { Dictionary } from "@/i18n/dictionaries";
import { ADHKAR, PRAYERS, QURAN_PAGES, addDaysTo, localDate } from "./definitions";
import { khatma, monthRange, nextUnreadPage, prayersByDay, rollingRanges, shiftMonth, summarize, toList, type Summary } from "./stats";
import { TrackCheck } from "./TrackCheck";
import { clearLocal, disableSync, enableSync, mark, pull, useTracker } from "./store";

type T = Dictionary["tracker"];
type Props = { locale: string; t: T; prayerNames: Record<string, string>; surahNames: string[] };

export function TrackerDashboard({ locale, t, prayerNames, surahNames }: Props) {
  const tracker = useTracker();
  const { entries, ready } = tracker;
  const [signedIn, setSignedIn] = useState(false);
  const [today, setToday] = useState("");
  const [day, setDay] = useState("");
  const [last, setLast] = useState<LastPlace | null>(null);
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [month, setMonth] = useState({ year: 2026, month: 1 });

  useEffect(() => {
    const d = localDate();
    /* eslint-disable react-hooks/set-state-in-effect -- browser-only values after hydration */
    setToday(d);
    setDay(d);
    setMonth({ year: Number(d.slice(0, 4)), month: Number(d.slice(5, 7)) });
    setSignedIn(hasAuthHint());
    setLast(readLastPlace());
    /* eslint-enable react-hooks/set-state-in-effect */
    void pull();
  }, []);

  const list = useMemo(() => toList(entries), [entries]);
  const k = useMemo(() => khatma(list), [list]);
  const num = new Intl.NumberFormat(locale);
  const pct = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  if (!ready || !today) return <p className="muted">{t.loading}</p>;

  const dayLabel = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(day + "T00:00:00Z"));
  const continuePage = nextUnreadPage(k);

  // Period comparison
  let current: Summary, previous: Summary, periodTitle: string;
  if (period === "week") {
    const r = rollingRanges(today, 7);
    current = summarize(list, r.current.from, r.current.to);
    previous = summarize(list, r.previous.from, r.previous.to);
    periodTitle = t.last7;
  } else {
    const r = monthRange(month.year, month.month);
    const p = shiftMonth(month.year, month.month, -1);
    const pr = monthRange(p.year, p.month);
    current = summarize(list, r.from, r.to);
    previous = summarize(list, pr.from, pr.to);
    periodTitle = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(r.from + "T00:00:00Z"));
  }
  const thisMonth = month.year === Number(today.slice(0, 4)) && month.month === Number(today.slice(5, 7));

  const rows: { label: string; value: number; of?: number; prev: number }[] = [
    { label: t.stats.prayers, value: current.prayers, of: period === "month" && thisMonth ? undefined : current.prayersPossible, prev: previous.prayers },
    { label: t.stats.fullDays, value: current.daysWithAll5, prev: previous.daysWithAll5 },
    { label: t.stats.adhkar, value: current.adhkar, prev: previous.adhkar },
    { label: t.stats.quranPages, value: current.quranPages, prev: previous.quranPages },
    { label: t.stats.hadith, value: current.hadith, prev: previous.hadith },
  ];

  return (
    <div className="tracker">
      <SyncPanel t={t} locale={locale} signedIn={signedIn} sync={tracker.sync} syncing={tracker.syncing} syncError={tracker.syncError} pending={tracker.pending.length} />

      {/* Day: prayers and adhkar */}
      <section className="panel" aria-labelledby="tr-day">
        <div className="tracker-day-head">
          <h2 id="tr-day">{day === today ? t.today : dayLabel}</h2>
          <div className="day-nav">
            <button type="button" className="icon-button" onClick={() => setDay(addDaysTo(day, -1))} aria-label={t.prevDay} title={t.prevDay}>
              <Icon name="chevron-start" />
            </button>
            <button type="button" className="icon-button" onClick={() => setDay(addDaysTo(day, 1))} disabled={day >= today} aria-label={t.nextDay} title={t.nextDay}>
              <Icon name="chevron-end" />
            </button>
          </div>
        </div>
        {day === today && <p className="fine-print">{dayLabel}</p>}
        <h3 className="tracker-sub">{t.prayersTitle}</h3>
        <ul className="check-grid">
          {PRAYERS.map((p) => (
            <li key={p}>
              <TrackCheck entry={{ kind: "prayer", ref: p, period: day, on: day }} label={prayerNames[p]} showLabel />
            </li>
          ))}
        </ul>
        <h3 className="tracker-sub">{t.adhkarTitle}</h3>
        <ul className="check-grid">
          {ADHKAR.map((a) => (
            <li key={a}>
              <TrackCheck entry={{ kind: "adhkar", ref: a, period: day, on: day }} label={t.adhkar[a]} showLabel />
            </li>
          ))}
        </ul>
        <p className="fine-print">
          <Link href={`/${locale}/adhkar/27`}>{t.openAdhkar}</Link>
        </p>
        <p className="fine-print">
          {t.prayerHint}{" "}
          <Link href={`/${locale}/prayer-times`}>{t.prayerTimesLink}</Link>
        </p>
      </section>

      {/* Quran */}
      <section className="panel" aria-labelledby="tr-quran">
        <h2 id="tr-quran">{t.quranTitle}</h2>
        <p className="khatma-line">
          {t.khatmaN.replace("{n}", num.format(k.current))}
          {k.completed > 0 && <span className="badge">{t.completedKhatmas.replace("{n}", num.format(k.completed))}</span>}
        </p>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={QURAN_PAGES} aria-valuenow={k.pagesRead} aria-label={t.quranTitle}>
          <span style={{ inlineSize: `${(k.pagesRead / QURAN_PAGES) * 100}%` }} />
        </div>
        <p>
          <strong>{pct.format(k.percent)}%</strong> · {t.pagesOf.replace("{n}", num.format(k.pagesRead)).replace("{total}", num.format(QURAN_PAGES))}
        </p>
        {last && (
          <p className="muted">
            {t.lastPlace
              .replace("{surah}", surahNames[last.surah - 1] ?? num.format(last.surah))
              .replace("{ayah}", num.format(last.ayah))
              .replace("{page}", num.format(last.page))}
          </p>
        )}
        <div className="form-actions">
          {last && (
            <Link className="button button-primary" href={`/${locale}/quran/page/${last.page}#a${last.surah}-${last.ayah}`}>
              {t.continueLast}
            </Link>
          )}
          {continuePage && (
            <Link className="button" href={`/${locale}/quran/page/${continuePage}`}>
              {t.firstUnread.replace("{n}", num.format(continuePage))}
            </Link>
          )}
        </div>
        <p className="fine-print">{t.quranHint}</p>
        {k.pagesRead > 0 && <NewKhatma t={t} onConfirm={() => mark({ kind: "khatma", ref: "start", period: `k${k.current + 1}`, on: today }, true)} />}
      </section>

      {/* Hadith */}
      <section className="panel" aria-labelledby="tr-hadith">
        <h2 id="tr-hadith">{t.hadithTitle}</h2>
        <p>{t.hadithCount.replace("{n}", num.format(list.filter((e) => e.kind === "hadith").length))}</p>
        <p className="fine-print">{t.hadithSoon}</p>
      </section>

      {/* Progress over time */}
      <section className="panel" aria-labelledby="tr-period">
        <div className="tracker-day-head">
          <h2 id="tr-period">{t.overTime}</h2>
          <div className="segmented" role="group" aria-label={t.overTime}>
            <button type="button" aria-pressed={period === "week"} onClick={() => setPeriod("week")}>
              {t.week}
            </button>
            <button type="button" aria-pressed={period === "month"} onClick={() => setPeriod("month")}>
              {t.month}
            </button>
          </div>
        </div>
        {period === "month" ? (
          <div className="day-nav month-nav">
            <button type="button" className="icon-button" onClick={() => setMonth(shiftMonth(month.year, month.month, -1))} aria-label={t.prevMonth} title={t.prevMonth}>
              <Icon name="chevron-start" />
            </button>
            <p className="date-label">{periodTitle}</p>
            <button type="button" className="icon-button" onClick={() => setMonth(shiftMonth(month.year, month.month, 1))} disabled={thisMonth} aria-label={t.nextMonth} title={t.nextMonth}>
              <Icon name="chevron-end" />
            </button>
          </div>
        ) : (
          <p className="date-label">{periodTitle}</p>
        )}
        <table className="stats-table">
          <thead>
            <tr>
              <th scope="col" />
              <th scope="col">{period === "week" ? t.thisPeriod : t.thisMonth}</th>
              <th scope="col">{period === "week" ? t.prevPeriod : t.prevMonthCol}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                <td>
                  <strong>{num.format(r.value)}</strong>
                  {r.of !== undefined && <span className="muted"> / {num.format(r.of)}</span>}
                </td>
                <td className="muted">{num.format(r.prev)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {period === "month" && thisMonth && <p className="fine-print">{t.monthInProgress}</p>}
        {period === "month" && <PrayerCalendar list={list} year={month.year} month={month.month} today={today} locale={locale} t={t} />}
        <p className="fine-print">{t.gentle}</p>
      </section>

      {!tracker.sync && Object.keys(entries).length > 0 && <ClearLocal t={t} />}
    </div>
  );
}

function PrayerCalendar({ list, year, month, today, locale, t }: { list: ReturnType<typeof toList>; year: number; month: number; today: string; locale: string; t: T }) {
  const { from, to } = monthRange(year, month);
  const byDay = prayersByDay(list, from, to);
  const days = Number(to.slice(8));
  const num = new Intl.NumberFormat(locale);
  return (
    <div className="prayer-cal" aria-label={t.calendarLabel}>
      {Array.from({ length: days }, (_, i) => {
        const d = `${from.slice(0, 8)}${String(i + 1).padStart(2, "0")}`;
        const n = byDay.get(d)?.size ?? 0;
        return (
          <div key={d} className={`cal-day${d > today ? " is-future" : ""}`} data-level={n} title={t.calendarDay.replace("{day}", num.format(i + 1)).replace("{n}", num.format(n))}>
            <span className="cal-num">{num.format(i + 1)}</span>
            <span className="cal-dots" aria-hidden="true">
              {PRAYERS.map((p, j) => (
                <i key={p} className={j < n ? "on" : undefined} />
              ))}
            </span>
            <span className="visually-hidden">{t.calendarDay.replace("{day}", num.format(i + 1)).replace("{n}", num.format(n))}</span>
          </div>
        );
      })}
    </div>
  );
}

function NewKhatma({ t, onConfirm }: { t: T; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <button type="button" className="link-button" onClick={() => setAsking(true)}>
        {t.newKhatma}
      </button>
    );
  return (
    <div className="confirm-box" role="group">
      <p>{t.newKhatmaConfirm}</p>
      <div className="form-actions">
        <button type="button" className="button button-primary" onClick={() => (onConfirm(), setAsking(false))}>
          {t.newKhatma}
        </button>
        <button type="button" className="button" onClick={() => setAsking(false)}>
          {t.cancel}
        </button>
      </div>
    </div>
  );
}

function ClearLocal({ t }: { t: T }) {
  const [asking, setAsking] = useState(false);
  return asking ? (
    <div className="confirm-box">
      <p>{t.clearConfirm}</p>
      <div className="form-actions">
        <button type="button" className="button button-danger" onClick={() => (clearLocal(), setAsking(false))}>
          {t.clear}
        </button>
        <button type="button" className="button" onClick={() => setAsking(false)}>
          {t.cancel}
        </button>
      </div>
    </div>
  ) : (
    <button type="button" className="link-button tracker-clear" onClick={() => setAsking(true)}>
      {t.clear}
    </button>
  );
}

function SyncPanel({ t, locale, signedIn, sync, syncing, syncError, pending }: { t: T; locale: string; signedIn: boolean; sync: boolean; syncing: boolean; syncError: boolean; pending: number }) {
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<"on" | "off" | null>(null);
  const [failed, setFailed] = useState(false);

  if (!sync)
    return (
      <aside className="callout sync-panel">
        <p className="callout-title">{t.localOnlyTitle}</p>
        <p>{t.localOnly}</p>
        {signedIn ? (
          asking === "on" ? (
            <>
              <p>{t.syncExplain}</p>
              <div className="form-actions">
                <button
                  type="button"
                  className="button button-primary"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setFailed(!(await enableSync()));
                    setBusy(false);
                    setAsking(null);
                  }}
                >
                  {t.syncOn}
                </button>
                <button type="button" className="button" onClick={() => setAsking(null)}>
                  {t.cancel}
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="button" onClick={() => setAsking("on")}>
              {t.syncAsk}
            </button>
          )
        ) : (
          <p className="fine-print">
            {t.syncNeedsAccount} <Link href={`/${locale}/account/signup`}>{t.createAccount}</Link>
          </p>
        )}
        {failed && <p className="field-error">{t.syncFailed}</p>}
      </aside>
    );

  return (
    <aside className="callout sync-panel">
      <p className="callout-title">{t.syncedTitle}</p>
      <p>{syncing ? t.syncing : syncError || pending ? t.syncPending : t.synced}</p>
      {asking === "off" ? (
        <div className="form-actions">
          <button type="button" className="button button-danger" disabled={busy} onClick={async () => (setBusy(true), setFailed(!(await disableSync(true))), setBusy(false), setAsking(null))}>
            {t.syncOffDelete}
          </button>
          <button type="button" className="button" disabled={busy} onClick={async () => (setBusy(true), await disableSync(false), setBusy(false), setAsking(null))}>
            {t.syncOffKeep}
          </button>
          <button type="button" className="button" onClick={() => setAsking(null)}>
            {t.cancel}
          </button>
        </div>
      ) : (
        <button type="button" className="link-button" onClick={() => setAsking("off")}>
          {t.syncOff}
        </button>
      )}
      {failed && <p className="field-error">{t.syncFailed}</p>}
    </aside>
  );
}

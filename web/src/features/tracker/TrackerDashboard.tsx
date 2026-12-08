"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { useEffect, useMemo, useRef, useState } from "react";
import { hasAuthHint } from "@/features/account/client";
import { readLastPlace, type LastPlace } from "@/features/quran/lastPlace";
import type { Dictionary } from "@/i18n/dictionaries";
import { ADHKAR, PRAYERS, QURAN_PAGES, addDaysTo, localDate, type Entry } from "./definitions";
import { dailyCounts, exportFile, hadithByBook, khatma, monthRange, nextUnreadPage, parseExportFile, prayersByDay, rollingRanges, shiftMonth, summarize, toList, type Summary } from "./stats";
import { TrackCheck } from "./TrackCheck";
import { clearLocal, disableSync, enableSync, importEntries, isDone, mark, pull, useTracker } from "./store";

type T = Dictionary["tracker"];
export type BookTotal = { slug: string; title: string; count: number };
type Props = { locale: string; t: T; prayerNames: Record<string, string>; surahNames: string[]; books: BookTotal[] };

export function TrackerDashboard({ locale, t, prayerNames, surahNames, books }: Props) {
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
  const byBook = useMemo(() => hadithByBook(list), [list]);
  const num = new Intl.NumberFormat(locale);
  const pct = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  if (!ready || !today) return <p className="muted">{t.loading}</p>;

  const dayLabel = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(day + "T00:00:00Z"));
  const continuePage = nextUnreadPage(k);
  const prayersOnDay = PRAYERS.filter((p) => isDone(entries, { kind: "prayer", ref: p, period: day })).length;
  const pagesOnDay = list.filter((e) => e.kind === "quran_page" && e.on === day).length;
  const hadithOnDay = list.filter((e) => e.kind === "hadith" && e.on === day).length;
  const hadithTotal = list.filter((e) => e.kind === "hadith").length;

  // Period comparison
  let range: { from: string; to: string }, current: Summary, previous: Summary, periodTitle: string;
  if (period === "week") {
    const r = rollingRanges(today, 7);
    range = r.current;
    current = summarize(list, r.current.from, r.current.to);
    previous = summarize(list, r.previous.from, r.previous.to);
    periodTitle = t.last7;
  } else {
    range = monthRange(month.year, month.month);
    const p = shiftMonth(month.year, month.month, -1);
    const pr = monthRange(p.year, p.month);
    current = summarize(list, range.from, range.to);
    previous = summarize(list, pr.from, pr.to);
    periodTitle = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(range.from + "T00:00:00Z"));
  }
  const thisMonth = month.year === Number(today.slice(0, 4)) && month.month === Number(today.slice(5, 7));
  const tiles: { label: string; value: number; prev: number }[] = [
    { label: t.stats.prayers, value: current.prayers, prev: previous.prayers },
    { label: t.stats.fullDays, value: current.daysWithAll5, prev: previous.daysWithAll5 },
    { label: t.stats.adhkar, value: current.adhkar, prev: previous.adhkar },
    { label: t.stats.quranPages, value: current.quranPages, prev: previous.quranPages },
    { label: t.stats.hadith, value: current.hadith, prev: previous.hadith },
  ];
  // Prayers are counted on the day they belong to (period), as in the calendar.
  const days = dailyCounts(
    list.filter((e) => e.kind === "prayer").map((e) => ({ ...e, on: e.period })),
    "prayer",
    range.from,
    range.to > today ? today : range.to,
  );

  return (
    <div className="tracker">
      <SyncPanel t={t} locale={locale} signedIn={signedIn} sync={tracker.sync} syncing={tracker.syncing} syncError={tracker.syncError} pending={tracker.pending.length} />

      {/* Day */}
      <section className="panel tracker-today" aria-labelledby="tr-day">
        <div className="tracker-day-head">
          <div className="day-title">
            <Ring value={prayersOnDay} max={PRAYERS.length} size={64} label={t.todayPrayers.replace("{n}", num.format(prayersOnDay))}>
              <strong>{num.format(prayersOnDay)}</strong>
              <span>/ {num.format(PRAYERS.length)}</span>
            </Ring>
            <div>
              <h2 id="tr-day">{day === today ? t.today : dayLabel}</h2>
              {day === today && <p className="fine-print">{dayLabel}</p>}
            </div>
          </div>
          <div className="day-nav">
            <button type="button" className="icon-button" onClick={() => setDay(addDaysTo(day, -1))} aria-label={t.prevDay} title={t.prevDay}>
              <Icon name="chevron-start" />
            </button>
            <button type="button" className="icon-button" onClick={() => setDay(addDaysTo(day, 1))} disabled={day >= today} aria-label={t.nextDay} title={t.nextDay}>
              <Icon name="chevron-end" />
            </button>
          </div>
        </div>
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
        <div className="today-chips">
          <span className="chip-stat">
            <strong>{num.format(pagesOnDay)}</strong> {t.todayPages}
          </span>
          <span className="chip-stat">
            <strong>{num.format(hadithOnDay)}</strong> {t.todayHadith}
          </span>
        </div>
        <p className="fine-print tracker-links">
          {ADHKAR.map((a) => (
            <Link key={a} href={`/${locale}/adhkar/${a}`}>
              {t.openSession[a]}
            </Link>
          ))}
          <span>
            {t.prayerHint} <Link href={`/${locale}/prayer-times`}>{t.prayerTimesLink}</Link>
          </span>
        </p>
      </section>

      {/* Progress */}
      <h2 className="tracker-heading">{t.progressTitle}</h2>
      <div className="tracker-cards">
        <section className="panel" aria-labelledby="tr-quran">
          <h3 id="tr-quran" className="panel-title">{t.quranTitle}</h3>
          <div className="quran-progress">
            <Ring value={k.pagesRead} max={QURAN_PAGES} size={132} label={`${pct.format(k.percent)}% ${t.quranRing}`}>
              <strong>{pct.format(k.percent)}%</strong>
              <span>{t.quranRing}</span>
            </Ring>
            <div>
              <p className="khatma-line">
                {t.khatmaN.replace("{n}", num.format(k.current))}
                {k.completed > 0 && <span className="badge">{t.completedKhatmas.replace("{n}", num.format(k.completed))}</span>}
              </p>
              <p>{t.pagesOf.replace("{n}", num.format(k.pagesRead)).replace("{total}", num.format(QURAN_PAGES))}</p>
              {last && (
                <p className="muted">
                  {t.lastPlace
                    .replace("{surah}", surahNames[last.surah - 1] ?? num.format(last.surah))
                    .replace("{ayah}", num.format(last.ayah))
                    .replace("{page}", num.format(last.page))}
                </p>
              )}
            </div>
          </div>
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

        <section className="panel" aria-labelledby="tr-hadith">
          <h3 id="tr-hadith" className="panel-title">{t.hadithTitle}</h3>
          <p>{t.hadithCount.replace("{n}", num.format(hadithTotal))}</p>
          {books.length > 0 && (
            <ul className="book-bars" aria-label={t.hadithBooks}>
              {books.map((b) => {
                const n = byBook.get(b.slug) ?? 0;
                return (
                  <li key={b.slug}>
                    <Link href={`/${locale}/hadith/${b.slug}`}>
                      <span className="book-bar-head">
                        <span>{b.title}</span>
                        <span className="muted">{t.bookRead.replace("{n}", num.format(n)).replace("{total}", num.format(b.count))}</span>
                      </span>
                      <span className="meter" aria-hidden="true">
                        <span style={{ inlineSize: n ? `${Math.max(1.5, (n / b.count) * 100)}%` : 0 }} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {hadithTotal === 0 && <p className="fine-print">{t.hadithNone}</p>}
          {books.length > 0 && (
            <p className="fine-print">
              <Link href={`/${locale}/hadith`}>{t.hadithOpen}</Link>
            </p>
          )}
        </section>
      </div>

      {/* Over time */}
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
        <ul className="stat-tiles">
          {tiles.map((s) => (
            <li key={s.label}>
              <span className="stat-label">{s.label}</span>
              <strong className="stat-value">{num.format(s.value)}</strong>
              <span className="stat-prev">{t.before.replace("{n}", num.format(s.prev))}</span>
            </li>
          ))}
        </ul>
        <p className="fine-print">{period === "week" ? `${t.thisPeriod} · ${t.prevPeriod}` : `${t.thisMonth} · ${t.prevMonthCol}`}</p>
        {period === "month" && thisMonth && <p className="fine-print">{t.monthInProgress}</p>}
        <h3 className="tracker-sub">{t.chartPrayers}</h3>
        {period === "week" ? <DayBars days={days} locale={locale} t={t} /> : <PrayerCalendar list={list} year={month.year} month={month.month} today={today} locale={locale} t={t} />}
        <p className="fine-print">{t.gentle}</p>
      </section>

      <DataPanel t={t} list={list} sync={tracker.sync} hasEntries={Object.keys(entries).length > 0} />
    </div>
  );
}

/** A progress ring (one series, brand accent). The label carries the value for screen readers. */
function Ring({ value, max, size = 96, label, children }: { value: number; max: number; size?: number; label: string; children: React.ReactNode }) {
  const stroke = size < 80 ? 6 : 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = max ? Math.min(1, value / max) : 0;
  return (
    <div className="ring" style={{ inlineSize: size, blockSize: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} fill="none" />
        {frac > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            className="ring-value"
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(frac * c, 0.01)} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      <span className="ring-text" aria-hidden="true">
        {children}
      </span>
    </div>
  );
}

/** Prayers recorded per day for the last seven days: one series, 0–5, with a hover title per bar. */
function DayBars({ days, locale, t }: { days: { date: string; n: number }[]; locale: string; t: T }) {
  const num = new Intl.NumberFormat(locale);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const W = 44;
  const H = 120;
  const width = days.length * W;
  return (
    <figure className="day-bars">
      <svg viewBox={`0 -20 ${width} ${H + 48}`} role="img" aria-label={t.chartPrayers}>
        {[1, 2, 3, 4, 5].map((g) => (
          <line key={g} x1={0} x2={width} y1={H - (g / 5) * H} y2={H - (g / 5) * H} className="grid-line" />
        ))}
        <line x1={0} x2={width} y1={H} y2={H} className="base-line" />
        {days.map((d, i) => {
          // Time runs in the reading direction: right to left in Arabic.
          const slot = locale === "ar" ? days.length - 1 - i : i;
          const h = (d.n / 5) * H;
          const x = slot * W + 12;
          const date = new Date(d.date + "T00:00:00Z");
          const tip = t.chartDay.replace("{day}", long.format(date)).replace("{n}", num.format(d.n));
          return (
            <g key={d.date} className="bar-group">
              <title>{tip}</title>
              <rect x={slot * W} y={0} width={W} height={H + 28} className="bar-hit" />
              {d.n > 0 && <path className="bar" d={`M${x},${H} V${H - h + 4} q0,-4 4,-4 h12 q4,0 4,4 V${H} Z`} />}
              {d.n > 0 && (
                <text x={x + 10} y={H - h - 6} className="bar-value" textAnchor="middle">
                  {num.format(d.n)}
                </text>
              )}
              <text x={x + 10} y={H + 18} className="bar-label" textAnchor="middle">
                {weekday.format(date)}
              </text>
            </g>
          );
        })}
      </svg>
      <table className="visually-hidden">
        <caption>{t.chartPrayers}</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th scope="row">{long.format(new Date(d.date + "T00:00:00Z"))}</th>
              <td>{num.format(d.n)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function DataPanel({ t, list, sync, hasEntries }: { t: T; list: Entry[]; sync: boolean; hasEntries: boolean }) {
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const num = new Intl.NumberFormat();

  function download() {
    const blob = new Blob([exportFile(list, new Date())], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tazkeer-tracker-${localDate()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function restore(file: File) {
    const parsed = file.size <= 10_000_000 ? parseExportFile(await file.text()) : null;
    if (!parsed) return setMessage(t.importBad);
    const { added } = importEntries(parsed.entries);
    setMessage([added ? t.importDone.replace("{n}", num.format(added)) : t.importNone, parsed.skipped ? t.importSkipped.replace("{n}", num.format(parsed.skipped)) : ""].filter(Boolean).join(" "));
  }

  return (
    <section className="panel" aria-labelledby="tr-data">
      <h2 id="tr-data">{t.dataTitle}</h2>
      <p className="muted">{t.dataLead}</p>
      <div className="form-actions">
        <button type="button" className="button" onClick={download} disabled={!hasEntries}>
          {t.export}
        </button>
        <button type="button" className="button" onClick={() => fileRef.current?.click()}>
          {t.import}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void restore(f);
          }}
        />
      </div>
      {message && (
        <p className="fine-print" role="status">
          {message}
        </p>
      )}
      {!sync && hasEntries && <ClearLocal t={t} />}
    </section>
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

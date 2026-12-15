"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { LocationChooser, countryName, fill } from "@/features/location/LocationChooser";
import { usePrayerPrefs, type Moved } from "@/features/location/usePrayerPrefs";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatHijri, getHijriOffset, toHijri } from "@/features/hijri/hijri";
import { addDays, computeDay, dateInZone, formatTime, nextPrayer, type YMD } from "./calc";
import { countryDefault } from "./defaults";
import { highLatitudeKeys, methodKeys, prayerKeys, type HighLatitudeKey, type MadhabKey, type MethodKey } from "./methods";
import type { Phrase } from "@tazkeer/core/alerts/phrases";
import { markUsed } from "@/features/guide/store";
import type { PrayerPrefs } from "./storage";
import { Countdown } from "./Countdown";
import { SkyBackdrop } from "./SkyBackdrop";
import { AccountInvite } from "@/features/account/AccountInvite";
import { Icon } from "@/components/Icon";
import { TrackCheck } from "@/features/tracker/TrackCheck";
import { PRAYERS } from "@/features/tracker/definitions";

type T = Dictionary["prayer"];
type H = Dictionary["hijri"];


function formatDuration(ms: number, locale: Locale): string {
  const total = Math.max(0, Math.round(ms / 60_000));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const DurationFormat = (Intl as unknown as { DurationFormat?: new (l: string, o: object) => { format(d: object): string } }).DurationFormat;
  if (DurationFormat) {
    const parts: Record<string, number> = {};
    if (hours) parts.hours = hours;
    if (minutes || !hours) parts.minutes = minutes;
    return new DurationFormat(locale, { style: "long" }).format(parts);
  }
  return `${hours}:${String(minutes).padStart(2, "0")}`;
}

function formatDate(instant: Date, timeZone: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone, calendar: "gregory" }).format(instant);
}

type TrackLabels = { markPrayed: string; notYet: string };

/** `afterTimes` is shown under the prayer list (links to related pages). */
export function PrayerTimesTool({ t, h, locale, track, afterTimes, phrases }: { t: T; h: H; locale: Locale; track: TrackLabels; afterTimes?: React.ReactNode; phrases: Phrase[] }) {
  const { ready, prefs, update, now, refresh, moved, dismissMoved } = usePrayerPrefs();
  const [dayOffset, setDayOffset] = useState(0);

  if (!ready) return <p className="muted">{t.loadingTool}</p>;
  if (!prefs.location)
    return <LocationChooser t={t} locale={locale} onChoose={(location) => update({ ...prefs, location })} />;

  return (
    <TimesView
      t={t}
      h={h}
      track={track}
      afterTimes={afterTimes}
      phrases={phrases}
      locale={locale}
      prefs={prefs}
      now={now}
      refresh={refresh}
      dayOffset={dayOffset}
      setDayOffset={setDayOffset}
      onChange={update}
      moved={moved}
      dismissMoved={dismissMoved}
    />
  );
}

type ViewProps = {
  t: T;
  h: H;
  track: TrackLabels;
  afterTimes?: React.ReactNode;
  phrases: Phrase[];
  locale: Locale;
  prefs: PrayerPrefs;
  now: Date;
  refresh: () => void;
  dayOffset: number;
  setDayOffset: (n: number) => void;
  onChange: (p: PrayerPrefs) => void;
  moved: Moved | null;
  dismissMoved: () => void;
};

function TimesView({ t, h, track, afterTimes, phrases, locale, prefs, now, refresh, dayOffset, setDayOffset, onChange, moved, dismissMoved }: ViewProps) {
  const loc = prefs.location!;
  const defaults = countryDefault(loc.countryCode);
  const method: MethodKey = prefs.method ?? defaults.method;
  const madhab: MadhabKey = prefs.madhab ?? defaults.madhab;
  const settings = useMemo(() => ({ method, madhab, highLatitude: prefs.highLatitude }), [method, madhab, prefs.highLatitude]);

  const todayYmd: YMD = dateInZone(now, loc.timeZone);
  const ymd = addDays(todayYmd, dayOffset);
  const ymdKey = `${ymd.year}-${ymd.month}-${ymd.day}`;
  const times = useMemo(() => computeDay(loc.lat, loc.lon, ymd, settings), [loc.lat, loc.lon, ymdKey, settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const tomorrow = useMemo(() => computeDay(loc.lat, loc.lon, addDays(ymd, 1), settings), [loc.lat, loc.lon, ymdKey, settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = dayOffset === 0 ? nextPrayer(now, times, tomorrow) : null;
  const phrase = next && phrases.find((x) => x.prayer === next.key);
  const country = countryName(loc.countryCode, locale);
  const anyMissing = prayerKeys.some((k) => times[k] === null);
  const dateInstant = times.dhuhr ?? new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day, 12));
  const hijri = toHijri(ymd);
  const dayStr = `${ymd.year}-${String(ymd.month).padStart(2, "0")}-${String(ymd.day).padStart(2, "0")}`;

  return (
    <div className="prayer-view">
      {moved && (
        <p className="moved-note" role="status">
          <span dir="auto">{fill(t.moved, { from: moved.from, to: moved.to })}</span>
          <button type="button" className="link-button" onClick={dismissMoved}>
            {t.dismiss}
          </button>
        </p>
      )}
      <section className="panel prayer-head" aria-label={loc.name}>
        <div>
          <p className="place">
            <span dir="auto">{loc.source === "gps" ? fill(t.nearLabel, { city: loc.name }) : loc.name}</span>
            <span className="muted">{locale === "ar" ? "، " : ", "}{country}</span>
          </p>
          <div className="day-nav">
            <button type="button" className="icon-button" onClick={() => setDayOffset(dayOffset - 1)} aria-label={t.prevDay} title={t.prevDay}>
              <Icon name="chevron-start" />
            </button>
            <p className="date-label">
              {dayOffset === 0 && <span className="badge">{t.today}</span>} {formatDate(dateInstant, loc.timeZone, locale)}
            </p>
            <button type="button" className="icon-button" onClick={() => setDayOffset(dayOffset + 1)} aria-label={t.nextDay} title={t.nextDay}>
              <Icon name="chevron-end" />
            </button>
            {/* Any day: the browser's own date picker (as the app's calendar). */}
            <label className="icon-button day-pick" title={t.pickDay}>
              <Icon name="calendar" />
              <span className="visually-hidden">{t.pickDay}</span>
              <input
                type="date"
                value={dayStr}
                onClick={(e) => {
                  try {
                    e.currentTarget.showPicker();
                  } catch {
                    // older browsers open it themselves
                  }
                }}
                onChange={(e) => {
                  const [y, m, d] = e.target.value.split("-").map(Number);
                  if (!y || !m || !d) return;
                  setDayOffset(Math.round((Date.UTC(y, m - 1, d) - Date.UTC(todayYmd.year, todayYmd.month - 1, todayYmd.day)) / 86_400_000));
                }}
              />
            </label>
          </div>
          {hijri && (
            <p className="hijri-label">
              <Link href={`/${locale}/hijri`}>{formatHijri(hijri, h.months, h.format, locale)}</Link> <span className="muted">
                · {h.calendar}
                {getHijriOffset() !== 0 && ` (${h.adjust.active})`}
              </span>
            </p>
          )}
          {dayOffset !== 0 && (
            <button type="button" className="link-button" onClick={() => setDayOffset(0)}>
              {t.backToToday}
            </button>
          )}
        </div>
        <button type="button" className="button" onClick={() => onChange({ ...prefs, location: null })}>
          {t.change}
        </button>
      </section>

      {next && (
        <section className="next-prayer" aria-live="polite">
          <SkyBackdrop today={times} />
          <p className="next-label">{t.next}</p>
          <p className="next-name">{t.names[next.key]}</p>
          <Countdown target={next.at} locale={locale} labels={t.countdown} onElapsed={refresh} />
          <p className="next-time">
            {formatTime(next.at, loc.timeZone, locale)} · {fill(t.inTime, { duration: formatDuration(next.at.getTime() - now.getTime(), locale) })}
          </p>
        </section>
      )}

      {phrase && (
        <figure className="prayer-phrase">
          <blockquote lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
            {phrase[locale]}
          </blockquote>
          <figcaption>
            <Link href={`/${locale}/hadith/${phrase.book}/n/${phrase.n}`}>{locale === "ar" ? phrase.bookAr : phrase.bookEn}</Link>
          </figcaption>
        </figure>
      )}

      <ol className="times-list">
        {prayerKeys.map((key) => {
          const at = times[key];
          const isNext = next && next.at === at;
          return (
            <li key={key} className={key === "sunrise" ? "is-sunrise" : undefined} data-next={isNext ? "true" : undefined}>
              <span className="time-name">{t.names[key]}</span>
              <span className="time-value">{at ? formatTime(at, loc.timeZone, locale) : t.unavailableTime}</span>
              {(PRAYERS as readonly string[]).includes(key) && (
                <TrackCheck
                  entry={{ kind: "prayer", ref: key, period: dayStr, on: dayStr }}
                  label={fill(track.markPrayed, { prayer: t.names[key] })}
                  // Only once the prayer's time has begun.
                  disabled={dayOffset > 0 || (dayOffset === 0 && (!at || at.getTime() > now.getTime()))}
                  disabledHint={track.notYet}
                />
              )}
            </li>
          );
        })}
      </ol>
      {anyMissing && <p className="muted">{t.polarNote}</p>}
      {afterTimes}
      <AccountInvite v={t.invite} locale={locale} />

      <details className="panel settings">
        <summary>{t.settings}</summary>
        <div className="settings-grid">
          <SelectField
            label={t.method}
            value={prefs.method ?? ""}
            onChange={(v) => {
              markUsed("prayer.mosque");
              onChange({ ...prefs, method: v ? (v as MethodKey) : null });
            }}
            options={[
              { value: "", label: fill(t.countryDefault, { country, method: t.methods[defaults.method] }) },
              ...methodKeys.map((k) => ({ value: k, label: t.methods[k] })),
            ]}
          />
          <SelectField
            label={t.madhab}
            value={prefs.madhab ?? ""}
            onChange={(v) => onChange({ ...prefs, madhab: v ? (v as MadhabKey) : null })}
            options={[
              { value: "", label: `${t.madhabs.default}: ${t.madhabs[defaults.madhab]}` },
              { value: "shafi", label: t.madhabs.shafi },
              { value: "hanafi", label: t.madhabs.hanafi },
            ]}
          />
          <SelectField
            label={t.highLatitude}
            value={prefs.highLatitude}
            onChange={(v) => onChange({ ...prefs, highLatitude: v as HighLatitudeKey })}
            options={highLatitudeKeys.map((k) => ({ value: k, label: t.highLatitudes[k] }))}
          />
        </div>
        {loc.source === "gps" && (
          <label className="check-row">
            <input type="checkbox" checked={prefs.autoLocation} onChange={(e) => onChange({ ...prefs, autoLocation: e.target.checked })} />
            <span>
              {t.autoLocation}
              <span className="hint">{t.autoLocationHint}</span>
            </span>
          </label>
        )}
        <button type="button" className="link-button" onClick={() => onChange({ ...prefs, method: null, madhab: null, highLatitude: "auto" })}>
          {t.reset}
        </button>
      </details>

      <p className="fine-print">
        {fill(t.timeZone, { tz: loc.timeZone })}
        <br />
        {h.note}
        <br />
        {t.credit}
      </p>
    </div>
  );
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { addDays, computeDay, dateInZone, formatTime, nextPrayer, type YMD } from "./calc";
import { loadCities, nearestCity, searchCities, type City, type CityData } from "./cities";
import { countryDefault } from "./defaults";
import { highLatitudeKeys, methodKeys, prayerKeys, type HighLatitudeKey, type MadhabKey, type MethodKey } from "./methods";
import { PRAYER_STORAGE_KEY, emptyPrefs, parsePrefs, type PrayerPrefs, type SavedLocation } from "./storage";

type T = Dictionary["prayer"];

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");

function countryName(code: string, locale: Locale): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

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

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function PrayerTimesTool({ t, locale }: { t: T; locale: Locale }) {
  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<PrayerPrefs>(emptyPrefs);
  const [now, setNow] = useState(() => new Date());
  const [dayOffset, setDayOffset] = useState(0);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(PRAYER_STORAGE_KEY);
    } catch {
      // Storage unavailable: start empty.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read saved choice after hydration
    setPrefs(parsePrefs(stored));
    setReady(true);
    const tick = () => setNow(new Date());
    const timer = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const update = useCallback((next: PrayerPrefs) => {
    setPrefs(next);
    try {
      window.localStorage.setItem(PRAYER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Not saved; still used for this visit.
    }
  }, []);

  if (!ready) return <p className="muted">{t.loadingTool}</p>;
  if (!prefs.location)
    return <LocationChooser t={t} locale={locale} onChoose={(location) => update({ ...prefs, location })} />;

  return (
    <TimesView
      t={t}
      locale={locale}
      prefs={prefs}
      now={now}
      dayOffset={dayOffset}
      setDayOffset={setDayOffset}
      onChange={update}
    />
  );
}

function LocationChooser({ t, locale, onChoose }: { t: T; locale: Locale; onChoose: (l: SavedLocation) => void }) {
  const [query, setQuery] = useState("");
  const [data, setData] = useState<CityData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const inputId = useId();
  const hintId = useId();

  const ensureCities = useCallback(async () => {
    try {
      const d = await loadCities();
      setData(d);
      setError(null);
      return d;
    } catch {
      setError(t.errors.cities);
      return null;
    }
  }, [t.errors.cities]);

  const results = useMemo(() => (data ? searchCities(data, query) : []), [data, query]);

  function chooseCity(city: City) {
    onChoose({ source: "city", name: city.name, countryCode: city.countryCode, lat: city.lat, lon: city.lon, timeZone: city.timeZone });
  }

  function useGps() {
    if (!("geolocation" in navigator)) {
      setError(t.errors.unsupported);
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const d = await ensureCities();
        setLocating(false);
        if (!d) return;
        const lat = round3(pos.coords.latitude);
        const lon = round3(pos.coords.longitude);
        const near = nearestCity(d, lat, lon);
        if (!near) return;
        onChoose({
          source: "gps",
          name: near.city.name,
          countryCode: near.city.countryCode,
          lat,
          lon,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || near.city.timeZone,
        });
      },
      (err) => {
        setLocating(false);
        setError(err.code === err.PERMISSION_DENIED ? t.errors.denied : t.errors.unavailable);
      },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 600_000 },
    );
  }

  return (
    <section className="panel" aria-labelledby="choose-heading">
      <h2 id="choose-heading">{t.chooseHeading}</h2>
      <p className="muted">{t.privacy}</p>
      <button type="button" className="button button-primary" onClick={useGps} disabled={locating}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          <circle cx="12" cy="12" r="7.5" />
        </svg>
        {locating ? t.locating : t.useLocation}
      </button>
      <div className="field">
        <label htmlFor={inputId}>{t.searchLabel}</label>
        <input
          id={inputId}
          type="search"
          autoComplete="off"
          placeholder={t.searchPlaceholder}
          aria-describedby={hintId}
          value={query}
          onFocus={() => void ensureCities()}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!data) void ensureCities();
          }}
        />
        <p id={hintId} className="hint">
          {t.searchHint}
        </p>
      </div>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {query.trim().length >= 2 && (
        <div aria-live="polite">
          {!data && !error && <p className="muted">{t.loadingCities}</p>}
          {data && results.length === 0 && <p className="muted">{t.noResults}</p>}
          {results.length > 0 && (
            <ul className="city-results">
              {results.map((c) => (
                <li key={`${c.name}-${c.lat}-${c.lon}`}>
                  <button type="button" onClick={() => chooseCity(c)}>
                    <span dir="auto">{c.name}</span>
                    <span className="muted">{countryName(c.countryCode, locale)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

type ViewProps = {
  t: T;
  locale: Locale;
  prefs: PrayerPrefs;
  now: Date;
  dayOffset: number;
  setDayOffset: (n: number) => void;
  onChange: (p: PrayerPrefs) => void;
};

function TimesView({ t, locale, prefs, now, dayOffset, setDayOffset, onChange }: ViewProps) {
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
  const country = countryName(loc.countryCode, locale);
  const anyMissing = prayerKeys.some((k) => times[k] === null);
  const dateInstant = times.dhuhr ?? new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day, 12));

  return (
    <div className="prayer-view">
      <section className="panel prayer-head" aria-label={loc.name}>
        <div>
          <p className="place">
            <span dir="auto">{loc.source === "gps" ? fill(t.nearLabel, { city: loc.name }) : loc.name}</span>
            <span className="muted">{locale === "ar" ? "، " : ", "}{country}</span>
          </p>
          <div className="day-nav">
            <button type="button" className="icon-button" onClick={() => setDayOffset(dayOffset - 1)} aria-label={t.prevDay} title={t.prevDay}>
              <Chevron back />
            </button>
            <p className="date-label">
              {dayOffset === 0 && <span className="badge">{t.today}</span>} {formatDate(dateInstant, loc.timeZone, locale)}
            </p>
            <button type="button" className="icon-button" onClick={() => setDayOffset(dayOffset + 1)} aria-label={t.nextDay} title={t.nextDay}>
              <Chevron />
            </button>
          </div>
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
          <p className="next-label">{t.next}</p>
          <p className="next-name">{t.names[next.key]}</p>
          <p className="next-time">
            {formatTime(next.at, loc.timeZone, locale)} · {fill(t.inTime, { duration: formatDuration(next.at.getTime() - now.getTime(), locale) })}
          </p>
        </section>
      )}

      <ol className="times-list">
        {prayerKeys.map((key) => {
          const at = times[key];
          const isNext = next && next.at === at;
          return (
            <li key={key} className={key === "sunrise" ? "is-sunrise" : undefined} data-next={isNext ? "true" : undefined}>
              <span className="time-name">{t.names[key]}</span>
              <span className="time-value">{at ? formatTime(at, loc.timeZone, locale) : t.unavailableTime}</span>
            </li>
          );
        })}
      </ol>
      {anyMissing && <p className="muted">{t.polarNote}</p>}

      <aside className="callout" aria-labelledby="estimate-title">
        <p id="estimate-title" className="callout-title">
          {t.estimateTitle}
        </p>
        <p>{fill(t.estimate, { method: t.methods[method], country })}</p>
      </aside>

      <details className="panel settings">
        <summary>{t.settings}</summary>
        <div className="settings-grid">
          <SelectField
            label={t.method}
            value={prefs.method ?? ""}
            onChange={(v) => onChange({ ...prefs, method: v ? (v as MethodKey) : null })}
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
        <button type="button" className="link-button" onClick={() => onChange({ ...prefs, method: null, madhab: null, highLatitude: "auto" })}>
          {t.reset}
        </button>
      </details>

      <p className="fine-print">
        {fill(t.timeZone, { tz: loc.timeZone })}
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

/** Points to the inline end (mirrors automatically in RTL via CSS). */
function Chevron({ back = false }: { back?: boolean }) {
  return (
    <svg className={back ? "chevron chevron-back" : "chevron"} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

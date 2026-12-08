"use client";

import { useCallback, useId, useMemo, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { loadCities, nearestCity, searchCities, type City, type CityData } from "@/features/prayer/cities";
import type { SavedLocation } from "@/features/prayer/storage";

type T = Dictionary["prayer"];

export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");

export function countryName(code: string, locale: Locale): string {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function LocationChooser({ t, locale, onChoose }: { t: T; locale: Locale; onChoose: (l: SavedLocation) => void }) {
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


"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { usePrayerPrefs } from "@/features/location/usePrayerPrefs";
import { addDays, computeDay, dateInZone, formatTime, nextPrayer } from "@/features/prayer/calc";
import { Countdown } from "@/features/prayer/Countdown";
import { countryDefault } from "@/features/prayer/defaults";
import { SkyBackdrop } from "@/features/prayer/SkyBackdrop";
import { distanceToKaabaKm, qiblaBearing } from "@/features/qibla/qibla";
import { readLastPlace } from "@/features/quran/lastPlace";
import { formatHijri, hijriMonth, toHijri } from "@/features/hijri/hijri";
import { useHijriOffset } from "@/features/hijri/useHijriOffset";
import { localDate } from "@/features/tracker/definitions";
import type { Dictionary } from "@/i18n/dictionaries";

type FeatureKey = "prayer" | "qibla" | "quran" | "adhkar" | "hadith" | "names" | "hijri";

/** Only the strings the widgets show, so the page does not carry the whole dictionary. */
export type HomeLabels = {
  w: Dictionary["home"]["widgets"];
  open: string;
  titles: Record<FeatureKey, string>;
  prayerNames: Dictionary["prayer"]["names"];
  countdown: Dictionary["prayer"]["countdown"];
  cardinals: string[];
  repeat: { once: string; twice: string; many: string };
  months: string[];
  hijriFormat: string;
};
type T = HomeLabels;
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

/** True after hydration: browser-only values (saved place, date, hour) wait for it. */
function useMounted() {
  const [m, setM] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only values after hydration
  useEffect(() => setM(true), []);
  return m;
}

/** Days since 1970 in this browser's local date. */
function localEpochDay() {
  const [y, m, d] = localDate().split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

function Head({ title, href, open }: { title: string; href: string; open: string }) {
  return (
    <div className="widget-head">
      <h3>{title}</h3>
      <Link className="widget-open" href={href} aria-label={`${open}: ${title}`}>
        {open} <Icon name="arrow-end" size={16} />
      </Link>
    </div>
  );
}

/* ------------------------------------------------------------------ Prayer */

export function PrayerWidget({ t, locale }: { t: T; locale: string }) {
  const { ready, prefs, now, refresh } = usePrayerPrefs();
  const w = t.w;
  const loc = prefs.location;
  const data = useMemo(() => {
    if (!loc) return null;
    const d = countryDefault(loc.countryCode);
    const settings = { method: prefs.method ?? d.method, madhab: prefs.madhab ?? d.madhab, highLatitude: prefs.highLatitude };
    const ymd = dateInZone(now, loc.timeZone);
    const today = computeDay(loc.lat, loc.lon, ymd, settings);
    const next = nextPrayer(now, today, computeDay(loc.lat, loc.lon, addDays(ymd, 1), settings));
    return { today, next };
  }, [loc, prefs.method, prefs.madhab, prefs.highLatitude, now]);

  return (
    <li className="widget widget-prayer">
      <Head title={t.titles.prayer} href={`/${locale}/prayer-times`} open={t.open} />
      <div className="widget-sky">
        {data && <SkyBackdrop today={data.today} />}
        {!ready ? (
          <p className="widget-wait" aria-hidden="true" />
        ) : data?.next && loc ? (
          <>
            <p className="next-label">
              {w.prayerNext} · <span dir="auto">{loc.name}</span>
            </p>
            <p className="next-name">{t.prayerNames[data.next.key]}</p>
            <Countdown target={data.next.at} locale={locale} labels={t.countdown} onElapsed={refresh} />
            <p className="next-time">{formatTime(data.next.at, loc.timeZone, locale)}</p>
          </>
        ) : (
          <Link className="widget-empty" href={`/${locale}/prayer-times`}>
            <Icon name="sun" size={28} />
            <span>{w.prayerChoose}</span>
          </Link>
        )}
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------- Qibla */

export function QiblaWidget({ t, locale }: { t: T; locale: string }) {
  const { ready, prefs } = usePrayerPrefs();
  const w = t.w;
  const loc = ready ? prefs.location : null;
  const bearing = loc ? qiblaBearing(loc.lat, loc.lon) : null;
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);
  return (
    <li className="widget widget-qibla">
      <Head title={t.titles.qibla} href={`/${locale}/qibla`} open={t.open} />
      <div className="hw-qibla-mini">
        <svg viewBox="-50 -50 100 100" className="hw-qibla-dial" aria-hidden="true">
          <circle r="47" className="hw-dial-ring" />
          {ticks.map((a) => (
            <line key={a} y1={-47} y2={a % 90 === 0 ? -40 : -43.5} transform={`rotate(${a})`} className={a % 90 === 0 ? "hw-dial-tick major" : "hw-dial-tick"} />
          ))}
          {(["n", "e", "s", "w"] as const).map((k, i) => (
            <text key={k} x={0} y={-31} transform={`rotate(${i * 90})`} className="hw-dial-letter">
              {t.cardinals[i] ?? k.toUpperCase()}
            </text>
          ))}
          <g className={bearing === null ? "hw-qibla-needle is-seeking" : "hw-qibla-needle"} style={bearing === null ? undefined : { transform: `rotate(${bearing}deg)` }}>
            <path d="M0 -36 L5 0 L0 6 L-5 0 Z" className="hw-needle-head" />
            <path d="M0 6 L4 0 L0 26 L-4 0 Z" className="hw-needle-tail" />
            <rect x={-3.2} y={-44} width={6.4} height={6.4} rx={0.8} className="hw-needle-kaaba" />
          </g>
          <circle r="2.6" className="hw-dial-hub" />
        </svg>
        <div className="hw-qibla-mini-text">
          {loc && bearing !== null ? (
            <>
              <p className="hw-qibla-deg" dir="ltr">
                {nf.format(bearing)}°
              </p>
              <p className="muted">
                <span dir="auto">{fill(w.qiblaFrom, { city: loc.name })}</span>
              </p>
              <p className="muted">{fill(w.qiblaDistance, { km: nf.format(distanceToKaabaKm(loc.lat, loc.lon)) })}</p>
            </>
          ) : (
            <p className="muted">{w.qiblaAny}</p>
          )}
        </div>
      </div>
    </li>
  );
}

/* ---------------------------------------------------------------- Marquee */

/** A strip that drifts sideways; pauses on hover or focus; still when motion is reduced (then it scrolls by hand). */
function Marquee({ children, reverse = false, seconds = 60, label }: { children: React.ReactNode; reverse?: boolean; seconds?: number; label?: string }) {
  return (
    <div className="marquee" aria-label={label} role={label ? "group" : undefined}>
      <div className={reverse ? "marquee-track is-reverse" : "marquee-track"} style={{ animationDuration: `${seconds}s` }}>
        <div className="marquee-set">{children}</div>
        <div className="marquee-set" aria-hidden="true" inert>
          {children}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- Quran */

export type SurahChip = { n: number; ar: string; en: string };

export function QuranWidget({ t, locale, surahs }: { t: T; locale: string; surahs: SurahChip[] }) {
  const w = t.w;
  const mounted = useMounted();
  const last = mounted ? readLastPlace() : null;
  const nf = new Intl.NumberFormat(locale);
  const half = Math.ceil(surahs.length / 2);
  const chip = (s: SurahChip) => (
    <Link key={s.n} className="hw-chip-surah" href={`/${locale}/quran/${s.n}`}>
      <span className="hw-chip-num">{nf.format(s.n)}</span>
      <span lang="ar" dir="rtl" className="hw-chip-ar">
        {s.ar}
      </span>
      {locale !== "ar" && <span className="hw-chip-en">{s.en}</span>}
    </Link>
  );
  return (
    <li className="widget widget-quran widget-wide">
      <Head title={t.titles.quran} href={`/${locale}/quran`} open={t.open} />
      <p className="widget-sub muted">{fill(w.quranCount, { pages: nf.format(604), surahs: nf.format(surahs.length) })}</p>
      <Marquee seconds={140}>{surahs.slice(0, half).map(chip)}</Marquee>
      <Marquee seconds={150} reverse>
        {surahs.slice(half).map(chip)}
      </Marquee>
      {last && (
        <Link className="button button-primary widget-cta" href={`/${locale}/quran/page/${last.page}`}>
          {fill(w.quranContinue, { p: nf.format(last.page) })}
        </Link>
      )}
    </li>
  );
}

/* ------------------------------------------------------------------ Adhkar */

export type DhikrCard = { id: number; ar: string; repeat: number };

export function AdhkarWidget({ t, locale, chapter, items }: { t: T; locale: string; chapter: string; items: DhikrCard[] }) {
  const mounted = useMounted();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const evening = mounted && new Date().getHours() >= 12;
  useEffect(() => {
    if (!mounted || items.length < 2) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start at a different item each visit
    setI(Math.floor(Math.random() * items.length));
  }, [mounted, items.length]);
  useEffect(() => {
    if (paused || items.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % items.length), 8000);
    return () => window.clearInterval(id);
  }, [paused, items.length]);
  if (!items.length) return null;
  const d = items[i];
  const nf = new Intl.NumberFormat(locale);
  const repeat = d.repeat === 1 ? t.repeat.once : d.repeat === 2 ? t.repeat.twice : t.repeat.many.replace("{n}", nf.format(d.repeat));
  const session = evening ? "evening" : "morning";
  return (
    <li className="widget widget-adhkar" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <Head title={t.titles.adhkar} href={`/${locale}/adhkar/${session}`} open={t.open} />
      <p className="widget-sub muted" lang="ar" dir="rtl">
        {chapter}
      </p>
      <div className="rotator">
        <p key={d.id} className="rotator-text dhikr-text" lang="ar" dir="rtl">
          {d.ar}
        </p>
      </div>
      <div className="rotator-foot">
        <span className="badge">{repeat}</span>
        <span className="rotator-dots" aria-hidden="true">
          {items.map((x, k) => (
            <span key={x.id} className={k === i ? "is-on" : undefined} />
          ))}
        </span>
        <button type="button" className="icon-button" onClick={() => setI((x) => (x + 1) % items.length)} aria-label={t.w.next} title={t.w.next}>
          <Icon name="chevron-end" />
        </button>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------------ Hadith */

export type HadithCard = { n: number; ar: string; en?: string; nr?: string };

export function HadithWidget({ t, locale, book, pool }: { t: T; locale: string; book: string; pool: HadithCard[] }) {
  const mounted = useMounted();
  if (!pool.length) return null;
  const h = mounted ? pool[localEpochDay() % pool.length] : null;
  const showEn = locale !== "ar" && !!h?.en;
  return (
    <li className="widget widget-hadith widget-full">
      <Head title={t.titles.hadith} href={`/${locale}/hadith`} open={t.open} />
      <p className="widget-sub muted">{fill(t.w.hadithToday, { book })}</p>
      <figure className="hadith-day">
        {h ? (
          showEn ? (
            <blockquote dir="ltr" lang="en">
              {h.nr && <strong>{h.nr} </strong>}
              {h.en}
            </blockquote>
          ) : (
            <blockquote className="hadith-text" lang="ar" dir="rtl">
              {h.ar}
            </blockquote>
          )
        ) : (
          <p className="widget-wait" aria-hidden="true" />
        )}
      </figure>
      {h && (
        <Link className="widget-cta button" href={`/${locale}/hadith/bukhari/n/${h.n}`}>
          {t.w.readHadith}
        </Link>
      )}
    </li>
  );
}

/* ------------------------------------------------------------------- Names */

export type NameChip = { id: number; ar: string };

export function NamesWidget({ t, locale, names }: { t: T; locale: string; names: NameChip[] }) {
  const nf = new Intl.NumberFormat(locale);
  const half = Math.ceil(names.length / 2);
  const chip = (n: NameChip) => (
    <Link key={n.id} className="hw-chip-name" href={`/${locale}/names/${n.id}`} lang="ar" dir="rtl">
      {n.ar}
    </Link>
  );
  return (
    <li className="widget widget-names widget-full">
      <Head title={t.titles.names} href={`/${locale}/names`} open={t.open} />
      <p className="widget-sub muted">{fill(t.w.namesCount, { n: nf.format(names.length) })}</p>
      <Marquee seconds={110}>{names.slice(0, half).map(chip)}</Marquee>
      <Marquee seconds={120} reverse>
        {names.slice(half).map(chip)}
      </Marquee>
    </li>
  );
}

/* ------------------------------------------------------------------- Hijri */

export function HijriWidget({ t, locale }: { t: T; locale: string }) {
  const mounted = useMounted();
  const offset = useHijriOffset();
  const info = useMemo(() => {
    if (!mounted) return null;
    const [year, month, day] = localDate().split("-").map(Number);
    const h = toHijri({ year, month, day });
    if (!h) return null;
    const m = hijriMonth(h.year, h.month);
    return { h, len: m?.length ?? 30 };
  }, [mounted, offset]); // eslint-disable-line react-hooks/exhaustive-deps
  const nf = new Intl.NumberFormat(locale);
  return (
    <li className="widget widget-hijri">
      <Head title={t.titles.hijri} href={`/${locale}/hijri`} open={t.open} />
      {info ? (
        <div className="hw-hijri-mini">
          <p className="hw-hijri-day">{nf.format(info.h.day)}</p>
          <p className="hw-hijri-month">{formatHijri(info.h, t.months, t.hijriFormat.replace("{day}", "").trim(), locale)}</p>
          <div className="hw-hijri-bar" role="img" aria-label={fill(t.w.hijriDay, { d: nf.format(info.h.day), len: nf.format(info.len) })}>
            <span style={{ inlineSize: `${(info.h.day / info.len) * 100}%` }} />
          </div>
          <p className="muted fine">{fill(t.w.hijriDay, { d: nf.format(info.h.day), len: nf.format(info.len) })}</p>
        </div>
      ) : (
        <p className="widget-wait" aria-hidden="true" />
      )}
    </li>
  );
}

/* ------------------------------------------------------------------- Stats */

export type Stat = { value: number; label: string };

/** Numbers that count up once when they come into view (at once when motion is reduced). */
export function StatsStrip({ stats, locale }: { stats: Stat[]; locale: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setP(1); // eslint-disable-line react-hooks/set-state-in-effect -- no animation
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const x = Math.min(1, (now - start) / 1400);
          setP(1 - Math.pow(1 - x, 3));
          if (x < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
  const nf = new Intl.NumberFormat(locale);
  return (
    <ul className="stats-strip" ref={ref}>
      {stats.map((s) => (
        <li key={s.label}>
          <strong aria-hidden="true">{nf.format(Math.round(s.value * p))}</strong>
          <span className="visually-hidden">{nf.format(s.value)} </span>
          <span>{s.label}</span>
        </li>
      ))}
    </ul>
  );
}

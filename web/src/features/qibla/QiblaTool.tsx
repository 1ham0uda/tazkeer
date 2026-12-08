"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LocationChooser, countryName, fill } from "@/features/location/LocationChooser";
import { usePrayerPrefs } from "@/features/location/usePrayerPrefs";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { angleDelta, compassPoint, distanceToKaabaKm, qiblaBearing } from "./qibla";

type Q = Dictionary["qibla"];
type P = Dictionary["prayer"];
type CompassState = "detecting" | "needs-permission" | "starting" | "on" | "no-compass" | "unavailable" | "denied";

type OrientationEventWithCompass = DeviceOrientationEvent & { webkitCompassHeading?: number };
type OrientationCtor = { requestPermission?: () => Promise<"granted" | "denied"> };

const FACING_TOLERANCE = 5;

export function QiblaTool({ q, p, locale }: { q: Q; p: P; locale: Locale }) {
  const { ready, prefs, update } = usePrayerPrefs();
  if (!ready) return <p className="muted">{p.loadingTool}</p>;
  if (!prefs.location) return <LocationChooser t={p} locale={locale} onChoose={(location) => update({ ...prefs, location })} />;

  const loc = prefs.location;
  return (
    <QiblaView
      key={`${loc.lat},${loc.lon}`}
      q={q}
      p={p}
      locale={locale}
      lat={loc.lat}
      lon={loc.lon}
      place={loc.source === "gps" ? fill(p.nearLabel, { city: loc.name }) : loc.name}
      country={countryName(loc.countryCode, locale)}
      onChange={() => update({ ...prefs, location: null })}
    />
  );
}

type ViewProps = { q: Q; p: P; locale: Locale; lat: number; lon: number; place: string; country: string; onChange: () => void };

function QiblaView({ q, p, locale, lat, lon, place, country, onChange }: ViewProps) {
  const bearing = qiblaBearing(lat, lon);
  const km = distanceToKaabaKm(lat, lon);
  const deg = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  // "detecting" until we know the device; a dial is never drawn in this state.
  const [state, setState] = useState<CompassState>("detecting");
  const [heading, setHeading] = useState<number | null>(null);
  const stopRef = useRef<() => void>(() => {});

  const listen = useCallback(() => {
    setState("starting");
    let got = false;
    const onEvent = (e: Event) => {
      const ev = e as OrientationEventWithCompass;
      let h: number | null = null;
      if (typeof ev.webkitCompassHeading === "number") h = ev.webkitCompassHeading;
      else if (ev.absolute && typeof ev.alpha === "number") h = 360 - ev.alpha;
      if (h === null) return;
      const screenAngle = window.screen.orientation?.angle ?? 0;
      got = true;
      setHeading((((h + screenAngle) % 360) + 360) % 360);
      setState("on");
    };
    window.addEventListener("deviceorientationabsolute", onEvent);
    window.addEventListener("deviceorientation", onEvent);
    const stop = () => {
      window.removeEventListener("deviceorientationabsolute", onEvent);
      window.removeEventListener("deviceorientation", onEvent);
    };
    stopRef.current = stop;
    window.setTimeout(() => {
      if (!got) {
        stop();
        setState("unavailable");
      }
    }, 4000);
  }, []);

  useEffect(() => {
    const mobile = "DeviceOrientationEvent" in window && window.matchMedia("(pointer: coarse)").matches;
    const ctor = mobile ? (window.DeviceOrientationEvent as unknown as OrientationCtor) : null;
    if (!mobile) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- device detection after hydration
      setState("no-compass");
    } else if (typeof ctor?.requestPermission === "function") {
      // Try without a tap first: Chrome grants this immediately. Safari on iOS
      // rejects it unless it comes from a tap, so then ask for one.
      ctor
        .requestPermission()
        .then((result) => (result === "granted" ? listen() : setState("needs-permission")))
        .catch(() => setState("needs-permission"));
    } else {
      // No permission step (most Android browsers): start straight away.
      listen();
    }
    return () => stopRef.current();
  }, [listen]);

  async function requestAndListen() {
    const ctor = window.DeviceOrientationEvent as unknown as OrientationCtor;
    try {
      if ((await ctor.requestPermission?.()) !== "granted") {
        setState("denied");
        return;
      }
    } catch {
      setState("denied");
      return;
    }
    listen();
  }

  const live = state === "on" && heading !== null;
  const isStatic = state === "no-compass" || state === "unavailable" || state === "denied";
  const delta = live ? angleDelta(bearing, heading) : 0;
  const facing = live && Math.abs(delta) <= FACING_TOLERANCE;
  const dialLabel = fill(q.dialLabel, { deg: deg.format(bearing) });

  return (
    <div className="prayer-view">
      <section className="panel prayer-head" aria-label={place}>
        <p className="place">
          <span dir="auto">{place}</span>
          <span className="muted">
            {locale === "ar" ? "، " : ", "}
            {country}
          </span>
        </p>
        <button type="button" className="button" onClick={onChange}>
          {p.change}
        </button>
      </section>

      <section className={`panel qibla-card${facing ? " is-facing" : ""}`}>
        {state === "needs-permission" && (
          <div className="compass-gate">
            <CompassIcon />
            <p>{q.needPermission}</p>
            <button type="button" className="button button-primary" onClick={requestAndListen}>
              {q.compassActivate}
            </button>
          </div>
        )}

        {(state === "detecting" || state === "starting") && (
          <div className="compass-gate" aria-live="polite">
            <CompassIcon spinning />
            <p>{q.starting}</p>
          </div>
        )}

        {live && (
          <>
            <p className="dial-caption live">{q.liveCaption}</p>
            <Dial bearing={bearing} heading={heading} labels={q.cardinals} label={dialLabel} />
            <div aria-live="polite" className="compass-status">
              {facing ? <p className="facing">{q.facing}</p> : <p>{fill(q.turn, { deg: whole.format(Math.abs(delta)), dir: delta > 0 ? q.right : q.left })}</p>}
            </div>
            <p className="hint">{q.compassHint}</p>
          </>
        )}

        {isStatic && (
          <>
            {state === "unavailable" && <p className="alert">{q.compassUnavailable}</p>}
            {state === "denied" && <p className="alert">{q.compassDenied}</p>}
            <p className="dial-caption static">{q.staticCaption}</p>
            <Dial bearing={bearing} heading={0} labels={q.cardinals} label={dialLabel} isStatic />
          </>
        )}

        {(live || isStatic) && (
          <>
            <p className="qibla-bearing">{fill(q.bearing, { deg: deg.format(bearing) })}</p>
            <p className="muted">{fill(q.direction, { point: q.points[compassPoint(bearing)] })}</p>
          </>
        )}
      </section>

      {isStatic && <p className="panel">{fill(q.manual, { deg: deg.format(bearing) })}</p>}
      <p className="muted">{fill(q.distance, { km: whole.format(km) })}</p>

      <p className="fine-print">
        {q.accuracy}
        <br />
        {q.method}
      </p>
    </div>
  );
}

function CompassIcon({ spinning = false }: { spinning?: boolean }) {
  return (
    <svg className={spinning ? "compass-icon spinning" : "compass-icon"} width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z" />
    </svg>
  );
}

/** North-up dial; with a live compass the dial turns so it matches the phone. */
function Dial({ bearing, heading, labels, label, isStatic = false }: { bearing: number; heading: number; labels: string[]; label: string; isStatic?: boolean }) {
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);
  return (
    <svg className={isStatic ? "qibla-dial is-static" : "qibla-dial"} viewBox="-120 -120 240 240" role="img" aria-label={label}>
      <g style={{ transform: `rotate(${-heading}deg)`, transition: "transform 0.2s linear" }}>
        <circle r="108" className="dial-ring" />
        {ticks.map((a) => (
          <line key={a} y1={-108} y2={a % 90 === 0 ? -94 : -101} transform={`rotate(${a})`} className={a % 90 === 0 ? "dial-tick major" : "dial-tick"} />
        ))}
        {labels.map((l, i) => {
          const a = (i * 90 * Math.PI) / 180;
          const x = Math.sin(a) * 80;
          const y = -Math.cos(a) * 80;
          // Counter-rotate so letters stay upright while the dial turns.
          return (
            <text key={l} x={x} y={y} transform={`rotate(${heading} ${x} ${y})`} className={i === 0 ? "dial-letter north" : "dial-letter"} textAnchor="middle" dominantBaseline="central">
              {l}
            </text>
          );
        })}
        <g transform={`rotate(${bearing})`}>
          <line y1={0} y2={-70} className="dial-needle" />
          <path d="M0 -92 L-9 -72 L9 -72 Z" className="dial-head" />
          <rect x={-7} y={-106} width={14} height={14} rx={2} className="dial-kaaba" />
        </g>
        <circle r="5" className="dial-hub" />
      </g>
      {!isStatic && <path d="M0 -119 L-6 -110 L6 -110 Z" className="dial-top" />}
    </svg>
  );
}

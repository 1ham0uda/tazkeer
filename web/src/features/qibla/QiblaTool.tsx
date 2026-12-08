"use client";

import { useEffect, useRef, useState } from "react";
import { LocationChooser, countryName, fill } from "@/features/location/LocationChooser";
import { usePrayerPrefs } from "@/features/location/usePrayerPrefs";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { angleDelta, compassPoint, distanceToKaabaKm, qiblaBearing } from "./qibla";

type Q = Dictionary["qibla"];
type P = Dictionary["prayer"];
type CompassState = "off" | "starting" | "on" | "unavailable" | "denied";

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
  const [state, setState] = useState<CompassState>("off");
  const [heading, setHeading] = useState<number | null>(null);
  const [canCompass, setCanCompass] = useState(false);
  const stopRef = useRef<() => void>(() => {});

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection after hydration
    setCanCompass("DeviceOrientationEvent" in window && window.matchMedia("(pointer: coarse)").matches);
    return () => stopRef.current();
  }, []);

  async function start() {
    setState("starting");
    const ctor = window.DeviceOrientationEvent as unknown as OrientationCtor;
    if (typeof ctor.requestPermission === "function") {
      try {
        if ((await ctor.requestPermission()) !== "granted") {
          setState("denied");
          return;
        }
      } catch {
        setState("denied");
        return;
      }
    }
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
  }

  function stopCompass() {
    stopRef.current();
    setHeading(null);
    setState("off");
  }

  const live = state === "on" && heading !== null;
  const delta = live ? angleDelta(bearing, heading) : 0;
  const facing = live && Math.abs(delta) <= FACING_TOLERANCE;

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
        <Dial bearing={bearing} heading={live ? heading : 0} labels={q.cardinals} label={fill(q.dialLabel, { deg: deg.format(bearing) })} />
        <p className="qibla-bearing">
          {fill(q.bearing, { deg: deg.format(bearing) })}
        </p>
        <p className="muted">{fill(q.direction, { point: q.points[compassPoint(bearing)] })}</p>

        <div aria-live="polite" className="compass-status">
          {live && (facing ? <p className="facing">{q.facing}</p> : <p>{fill(q.turn, { deg: whole.format(Math.abs(delta)), dir: delta > 0 ? q.right : q.left })}</p>)}
          {state === "unavailable" && <p className="alert">{q.compassUnavailable}</p>}
          {state === "denied" && <p className="alert">{q.compassDenied}</p>}
        </div>

        {canCompass &&
          (state === "on" ? (
            <button type="button" className="button" onClick={stopCompass}>
              {q.compassStop}
            </button>
          ) : (
            <button type="button" className="button button-primary" onClick={start} disabled={state === "starting"}>
              {q.compassStart}
            </button>
          ))}
        {(canCompass || live) && <p className="hint">{q.compassHint}</p>}
      </section>

      <p className="panel">{fill(q.manual, { deg: deg.format(bearing) })}</p>
      <p className="muted">{fill(q.distance, { km: whole.format(km) })}</p>

      <p className="fine-print">
        {q.accuracy}
        <br />
        {q.method}
      </p>
    </div>
  );
}

/** North-up dial; with a live compass the dial turns so it matches the phone. */
function Dial({ bearing, heading, labels, label }: { bearing: number; heading: number; labels: string[]; label: string }) {
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);
  return (
    <svg className="qibla-dial" viewBox="-120 -120 240 240" role="img" aria-label={label}>
      <g style={{ transform: `rotate(${-heading}deg)`, transition: "transform 0.2s linear" }}>
        <circle r="108" className="dial-ring" />
        {ticks.map((a) => (
          <line key={a} y1={-108} y2={a % 90 === 0 ? -94 : -101} transform={`rotate(${a})`} className={a % 90 === 0 ? "dial-tick major" : "dial-tick"} />
        ))}
        {labels.map((l, i) => {
          const a = (i * 90 * Math.PI) / 180;
          return (
            <text key={l} x={Math.sin(a) * 80} y={-Math.cos(a) * 80} className={i === 0 ? "dial-letter north" : "dial-letter"} textAnchor="middle" dominantBaseline="central">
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
      <path d="M0 -119 L-6 -110 L6 -110 Z" className="dial-top" />
    </svg>
  );
}

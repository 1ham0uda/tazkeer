"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon";
import type { Dictionary } from "@/i18n/dictionaries";
import { AYAH_COUNTS } from "./model";
import {
  RATES,
  getServerState,
  getState,
  loadReciters,
  nextAyah,
  play,
  previous,
  setMetaLabels,
  setRate,
  setReciter,
  setSettings,
  setContinuous,
  stop,
  subscribe,
  toggle,
} from "./player";

type Labels = Dictionary["audio"];
const REPEATS = [1, 2, 3, 5, 10, 0];
const FOLLOW = "tazkeer.audio.follow";

export const usePlayer = () => useSyncExternalStore(subscribe, getState, getServerState);

/**
 * The recitation player bar, shown at the bottom of every page once playback
 * starts. It highlights the ayah being recited when it is on screen and, if
 * the reader allows it, turns the Mushaf page or surah to follow it.
 */
export function AudioDock({ locale, t, surahNames }: { locale: string; t: Labels; surahNames: string[] }) {
  const s = usePlayer();
  const [open, setOpen] = useState(false);
  // Read on first render: the dock renders nothing until playback starts, so this cannot mismatch hydration.
  const [follow, setFollow] = useState(() => {
    try {
      return typeof window === "undefined" || localStorage.getItem(FOLLOW) !== "0";
    } catch {
      return true;
    }
  });
  const panelId = useId();
  const router = useRouter();
  const pathname = usePathname();
  const lastOnPage = useRef<string | null>(null);
  const num = new Intl.NumberFormat(locale, { useGrouping: false });

  useEffect(() => {
    setMetaLabels((pos, r) => ({
      title: (pos.basmala ? t.basmala : t.nowPlaying).replace("{surah}", surahNames[pos.surah - 1] ?? String(pos.surah)).replace("{n}", num.format(pos.ayah)),
      artist: r ? (locale === "ar" ? r.nameAr : r.nameEn) : "",
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, t, surahNames]);

  useEffect(() => {
    document.body.classList.toggle("has-audio-dock", s.active);
    return () => document.body.classList.remove("has-audio-dock");
  }, [s.active]);

  // Highlight the ayah being recited and keep it in view; turn the page when it moves on.
  useEffect(() => {
    document.querySelectorAll(".ayah.is-playing, .basmala.is-playing").forEach((el) => el.classList.remove("is-playing"));
    const pos = s.pos;
    if (!pos || !s.active) return;
    const el = document.getElementById(`a${pos.surah}-${pos.ayah}`);
    if (el) {
      // During the basmala, mark the basmala line that precedes the surah's first ayah.
      const basmala = el.closest(".quran-text")?.previousElementSibling;
      if (!pos.basmala) el.classList.add("is-playing");
      else if (basmala?.classList.contains("basmala")) basmala.classList.add("is-playing");
      lastOnPage.current = pathname;
      if (follow && !pos.basmala) {
        const r = el.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight - 120) el.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      return;
    }
    if (!follow || lastOnPage.current !== pathname) return;
    const page = /^\/(ar|en)\/quran\/page\/(\d+)$/.exec(pathname);
    if (page && Number(page[2]) < 604) {
      router.push(`/${page[1]}/quran/page/${Number(page[2]) + 1}`);
      return;
    }
    const surah = /^\/(ar|en)\/(quran|listen\/reciter\/[a-z0-9-]+)\/(\d+)$/.exec(pathname);
    if (surah && Number(surah[3]) !== pos.surah) router.push(`/${surah[1]}/${surah[2]}/${pos.surah}`);
  }, [s.pos, s.active, follow, pathname, router]);

  if (!s.active) return null;

  const reciter = s.reciters?.find((r) => r.id === s.reciter);
  const pos = s.pos;
  const title = pos
    ? (pos.basmala ? t.basmala : t.nowPlaying).replace("{surah}", surahNames[pos.surah - 1] ?? String(pos.surah)).replace("{n}", num.format(pos.ayah))
    : "";
  const name = (r: { nameAr: string; nameEn: string }) => (locale === "ar" ? r.nameAr : r.nameEn);

  return (
    <section className="audio-dock" aria-label={t.player}>
      {open && (
        <div className="audio-panel container" id={panelId}>
          <div className="audio-fields">
            <label className="field">
              <span>{t.reciter}</span>
              <select value={s.reciter ?? ""} onChange={(e) => setReciter(e.target.value)}>
                {s.reciters?.map((r) => (
                  <option key={r.id} value={r.id}>
                    {name(r)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t.speed}</span>
              <select value={s.rate} onChange={(e) => setRate(Number(e.target.value))}>
                {RATES.map((r) => (
                  <option key={r} value={r}>
                    {new Intl.NumberFormat(locale).format(r)}×
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>{t.repeat}</span>
              <select value={s.settings.repeatEach} onChange={(e) => setSettings({ repeatEach: Number(e.target.value) })}>
                {REPEATS.map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? t.endless : t.times.replace("{n}", num.format(n))}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="check">
            <input type="checkbox" checked={s.settings.continueNext} onChange={(e) => setSettings({ continueNext: e.target.checked })} />
            <span>{t.continueNext}</span>
          </label>
          <label className="check">
            <input type="checkbox" checked={s.continuous} onChange={(e) => setContinuous(e.target.checked)} />
            <span>
              {t.continuous}
              <small className="muted"> {t.continuousHint}</small>
            </span>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={follow}
              onChange={(e) => {
                setFollow(e.target.checked);
                try {
                  localStorage.setItem(FOLLOW, e.target.checked ? "1" : "0");
                } catch {}
              }}
            />
            <span>{t.follow}</span>
          </label>
          {pos && <RangeForm key={`${pos.surah}-${s.settings.range ? 1 : 0}`} surah={pos.surah} ayah={pos.ayah} t={t} num={num} />}
          <p className="muted small">{t.privacy}</p>
        </div>
      )}
      <div className="audio-bar container">
        <div className="audio-controls" dir="ltr">
          <button type="button" className="icon-button" onClick={previous} aria-label={t.prev} disabled={!pos}>
            <Icon name="skip-prev" />
          </button>
          <button type="button" className="icon-button audio-play" onClick={toggle} aria-label={s.playing ? t.pause : t.play} disabled={!pos}>
            <Icon name={s.playing ? "pause" : "play"} size={22} />
          </button>
          <button type="button" className="icon-button" onClick={nextAyah} aria-label={t.next} disabled={!pos}>
            <Icon name="skip-next" />
          </button>
        </div>
        <div className="audio-now" aria-live="polite">
          {s.error ? (
            <p className="field-error">{s.error === "load" ? t.errorLoad : t.unavailable}</p>
          ) : (
            <>
              <p className="audio-title">
                {title}
                {s.loading && <span className="audio-loading" aria-hidden="true" />}
              </p>
              <p className="audio-sub">
                {reciter && name(reciter)}
                {s.settings.range && ` · ${t.rangeActive.replace("{from}", num.format(s.settings.range.from)).replace("{to}", num.format(s.settings.range.to))}`}
              </p>
              {s.skipped > 0 && <p className="audio-sub">{t.skipped.replace("{n}", num.format(s.skipped))}</p>}
            </>
          )}
        </div>
        <div className="audio-controls">
          <button type="button" className="icon-button" onClick={() => {
              if (!open) void loadReciters({ fresh: true });
              setOpen(!open);
            }} aria-expanded={open} aria-controls={panelId} aria-label={t.settings}>
            <Icon name="sliders" />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => {
              setOpen(false);
              stop();
            }}
            aria-label={t.close}
          >
            <Icon name="close" />
          </button>
        </div>
      </div>
    </section>
  );
}

function RangeForm({ surah, ayah, t, num }: { surah: number; ayah: number; t: Labels; num: Intl.NumberFormat }) {
  const s = usePlayer();
  const max = AYAH_COUNTS[surah - 1];
  const active = s.settings.range;
  const [from, setFrom] = useState(active?.from ?? ayah);
  const [to, setTo] = useState(active?.to ?? Math.min(max, ayah + 4));
  const [loops, setLoops] = useState(active?.loops ?? 3);
  const clamp = (v: number) => Math.min(max, Math.max(1, Math.round(v) || 1));

  return (
    <fieldset className="audio-range">
      <legend>{t.range}</legend>
      <p className="muted small">{t.rangeHint}</p>
      <div className="audio-fields">
        <label className="field">
          <span>{t.from}</span>
          <input type="number" inputMode="numeric" min={1} max={max} value={from} onChange={(e) => setFrom(clamp(Number(e.target.value)))} />
        </label>
        <label className="field">
          <span>{t.to}</span>
          <input type="number" inputMode="numeric" min={1} max={max} value={to} onChange={(e) => setTo(clamp(Number(e.target.value)))} />
        </label>
        <label className="field">
          <span>{t.loops}</span>
          <select value={loops} onChange={(e) => setLoops(Number(e.target.value))}>
            {REPEATS.map((n) => (
              <option key={n} value={n}>
                {n === 0 ? t.endless : t.times.replace("{n}", num.format(n))}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="form-actions">
        <button
          type="button"
          className="button button-primary"
          onClick={() => {
            const a = Math.min(from, to), b = Math.max(from, to);
            void play({ surah, ayah: a, settings: { range: { surah, from: a, to: b, loops } } });
          }}
        >
          {t.applyRange}
        </button>
        {active && (
          <button type="button" className="button" onClick={() => setSettings({ range: null })}>
            {t.clearRange}
          </button>
        )}
      </div>
    </fieldset>
  );
}

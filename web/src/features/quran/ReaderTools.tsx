"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, hasAuthHint, type Bookmark, type Place } from "@/features/account/client";
import type { Dictionary } from "@/i18n/dictionaries";
import { RangeForm } from "@/features/audio/AudioDock";
import { useHasReciters } from "@/features/audio/ListenButton";
import { play } from "@/features/audio/player";
import { markUsed } from "@/features/guide/store";
import { saveLastPlace } from "./lastPlace";

export type ReaderLabels = {
  selected: string;
  bookmark: string;
  unbookmark: string;
  bookmarked: string;
  loginToSave: string;
  close: string;
  saveFailed: string;
  tafsir: string;
  listen: string;
  listenOnly: string;
  memorise: string;
};

const key = (p: { surah: number; ayah: number }) => `${p.surah}:${p.ayah}`;

function placeOf(el: Element): Place | null {
  const s = Number(el.getAttribute("data-s")), a = Number(el.getAttribute("data-a")), p = Number(el.getAttribute("data-p"));
  return s && a && p ? { surah: s, ayah: a, page: p } : null;
}

/**
 * Bookmarks and the last reading place for signed-in readers. Reads the ayah
 * buttons rendered by AyahRun; never touches the Quran text itself.
 */
export function ReaderTools({ locale, labels, audio, surahNames, reciter }: { locale: string; labels: ReaderLabels; audio: Dictionary["audio"]; surahNames: Record<number, string>; reciter?: string }) {
  const [signedIn, setSignedIn] = useState(false);
  const [marks, setMarks] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Place | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [memorise, setMemorise] = useState(false);
  const lastSaved = useRef("");
  const hasAudio = useHasReciters();

  // Load bookmarks once if a session is likely.
  useEffect(() => {
    if (!hasAuthHint()) return;
    api<{ bookmarks: Bookmark[] }>("/api/quran/bookmarks").then((r) => {
      if (!r.ok) return;
      setSignedIn(true);
      setMarks(new Set(r.data.bookmarks.map(key)));
    });
  }, []);

  // Reflect bookmarks on the ayah number buttons.
  useEffect(() => {
    document.querySelectorAll<HTMLElement>(".ayah-num").forEach((b) => {
      const p = placeOf(b);
      const on = !!p && marks.has(key(p));
      b.classList.toggle("is-bookmarked", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }, [marks]);

  // Pressing an ayah, or its number, opens the bar.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element | null)?.closest?.(".ayah, .ayah-num");
      if (!btn) return;
      // Text being selected to copy is left alone.
      if (window.getSelection()?.toString()) return;
      const p = placeOf(btn);
      if (p) {
        setSelected(p);
        setFailed(false);
        setMemorise(false);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    document.querySelectorAll(".ayah.is-selected").forEach((el) => el.classList.remove("is-selected"));
    if (selected) document.getElementById(`a${selected.surah}-${selected.ayah}`)?.classList.add("is-selected");
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  // Save the last ayah read: the first one in view, a few seconds after scrolling stops.
  // Always in this browser; also to the account when signed in.
  useEffect(() => {
    const visible = new Map<Element, boolean>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      const first = [...document.querySelectorAll(".ayah")].find((el) => visible.get(el));
      const p = first && placeOf(first);
      if (!p || key(p) === lastSaved.current) return;
      lastSaved.current = key(p);
      saveLastPlace(p);
      if (signedIn) void api("/api/quran/position", { method: "PUT", body: p });
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target, e.isIntersecting);
        clearTimeout(timer);
        timer = setTimeout(save, 3000);
      },
      { rootMargin: "-15% 0px -35% 0px" },
    );
    document.querySelectorAll(".ayah").forEach((el) => io.observe(el));
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [signedIn]);

  if (!selected) return null;
  const isMarked = marks.has(key(selected));
  const num = new Intl.NumberFormat(locale);
  const title = labels.selected.replace("{surah}", surahNames[selected.surah] ?? String(selected.surah)).replace("{n}", num.format(selected.ayah));

  async function toggle() {
    if (!selected) return;
    setBusy(true);
    setFailed(false);
    const r = await api("/api/quran/bookmarks", { method: isMarked ? "DELETE" : "POST", body: selected });
    setBusy(false);
    if (!r.ok) {
      setFailed(true);
      if (r.status === 401) setSignedIn(false);
      return;
    }
    const next = new Set(marks);
    if (isMarked) next.delete(key(selected));
    else {
      next.add(key(selected));
      markUsed("reader.bookmark");
    }
    setMarks(next);
  }

  const here = typeof window === "undefined" ? "" : window.location.pathname;
  return (
    <div className="reader-bar" role="dialog" aria-label={title}>
      <p className="reader-bar-title">
        {title}
        {isMarked && <span className="badge badge-live">{labels.bookmarked}</span>}
      </p>
      <div className="reader-bar-actions">
        {signedIn ? (
          <button type="button" className="button button-primary" onClick={toggle} disabled={busy}>
            {isMarked ? labels.unbookmark : labels.bookmark}
          </button>
        ) : (
          <Link className="button button-primary" href={`/${locale}/account/login?next=${encodeURIComponent(here)}`}>
            {labels.loginToSave}
          </Link>
        )}
        {hasAudio && (
          <button
            type="button"
            className="button"
            onClick={() => {
              void play({ surah: selected.surah, ayah: selected.ayah, reciter });
              setSelected(null);
            }}
          >
            {labels.listen}
          </button>
        )}
        {hasAudio && (
          <button
            type="button"
            className="button"
            onClick={() => {
              markUsed("reader.one");
              // Only this ayah, once (the basmala first at the top of a surah).
              void play({ surah: selected.surah, ayah: selected.ayah, reciter, settings: { range: { surah: selected.surah, from: selected.ayah, to: selected.ayah, loops: 1 } } });
              setSelected(null);
            }}
          >
            {labels.listenOnly}
          </button>
        )}
        {hasAudio && (
          <button type="button" className="button" aria-expanded={memorise} onClick={() => setMemorise(!memorise)}>
            {labels.memorise}
          </button>
        )}
        <Link className="button" onClick={() => markUsed("reader.tafsir")} href={`/${locale}/quran/${selected.surah}/tafsir#t${selected.surah}-${selected.ayah}`}>
          {labels.tafsir}
        </Link>
        <button type="button" className="button" onClick={() => setSelected(null)}>
          {labels.close}
        </button>
      </div>
      {memorise && <RangeForm key={key(selected)} surah={selected.surah} ayah={selected.ayah} fresh reciter={reciter} t={audio} num={new Intl.NumberFormat(locale, { useGrouping: false })} onDone={() => setSelected(null)} />}
      {failed && (
        <p className="field-error" role="alert">
          {labels.saveFailed}
        </p>
      )}
    </div>
  );
}

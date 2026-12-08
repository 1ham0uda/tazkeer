"use client";

import type { Entry } from "./definitions";
import { isDone, mark, useTracker } from "./store";

/**
 * A done/not-done toggle for one tracker entry. Reusable on any page
 * (prayer times, Quran pages, and later hadith and adhkar pages).
 */
export function TrackCheck({ entry, label, disabled = false, disabledHint, showLabel = false }: { entry: Entry; label: string; disabled?: boolean; disabledHint?: string; showLabel?: boolean }) {
  const { entries, ready } = useTracker();
  const done = ready && isDone(entries, entry);
  const off = !ready || (disabled && !done);
  return (
    <button
      type="button"
      className={`track-check${done ? " is-done" : ""}${showLabel ? " with-label" : ""}`}
      aria-pressed={done}
      aria-label={showLabel ? undefined : label}
      title={off && disabledHint ? disabledHint : label}
      disabled={off}
      onClick={() => mark(entry, !done)}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
      {showLabel && <span>{label}</span>}
    </button>
  );
}

"use client";

import { useId } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { setHijriOffset } from "./hijri";
import { useHijriOffset } from "./useHijriOffset";

type A = Dictionary["hijri"]["adjust"];

/** Lets the reader shift every Hijri date on the site by up to two days. */
export function HijriAdjust({ t }: { t: A }) {
  const offset = useHijriOffset();
  const id = useId();
  const hint = useId();
  const options: [number, string][] = [
    [0, t.none],
    [-1, t.behind1],
    [-2, t.behind2],
    [1, t.ahead1],
    [2, t.ahead2],
  ];
  return (
    <div className="field hijri-adjust">
      <label htmlFor={id}>{t.label}</label>
      <select id={id} aria-describedby={hint} value={offset} onChange={(e) => setHijriOffset(Number(e.target.value))}>
        {options.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
      <p id={hint} className="hint">
        {t.hint}
      </p>
    </div>
  );
}

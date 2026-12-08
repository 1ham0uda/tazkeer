"use client";

import { useEffect, useState } from "react";

const KEY = "tazkeer-quran-size";
const SIZES = [1.5, 1.75, 2, 2.4, 2.8] as const;

/** Reading size control; sets a CSS variable on the reader. */
export function QuranTextSize({ smaller, larger, label }: { smaller: string; larger: string; label: string }) {
  const [index, setIndex] = useState(2);

  useEffect(() => {
    const saved = Number(window.localStorage.getItem(KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved size after hydration
    if (Number.isInteger(saved) && saved >= 0 && saved < SIZES.length) setIndex(saved);
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--quran-size", `${SIZES[index]}rem`);
    try {
      window.localStorage.setItem(KEY, String(index));
    } catch {
      // ignore
    }
  }, [index]);

  return (
    <div className="size-control" role="group" aria-label={label}>
      <button type="button" className="icon-button" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} aria-label={smaller} title={smaller}>
        <span aria-hidden="true">أ−</span>
      </button>
      <button type="button" className="icon-button" onClick={() => setIndex(Math.min(SIZES.length - 1, index + 1))} disabled={index === SIZES.length - 1} aria-label={larger} title={larger}>
        <span aria-hidden="true">أ+</span>
      </button>
    </div>
  );
}

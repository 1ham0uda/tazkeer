"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { setSetting, useSetting } from "@/features/sync/settingsStore";

// rem sizes, smallest first. 2rem was the old default; phones now start smaller.
const SIZES = [1.05, 1.2, 1.35, 1.5, 1.65, 1.8, 2, 2.25, 2.5, 2.8, 3.2] as const;
const DEFAULT_WIDE = SIZES.indexOf(2);
const DEFAULT_NARROW = SIZES.indexOf(1.5);

/** Reading size control; sets a CSS variable on the reader. Follows the account (ADR 0015). */
export function QuranTextSize({ smaller, larger, label }: { smaller: string; larger: string; label: string }) {
  const savedSize = useSetting("quranSize", 0);
  const [fallback, setFallback] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the screen width is only known in the browser
    setFallback(window.matchMedia("(max-width: 40rem)").matches ? DEFAULT_NARROW : DEFAULT_WIDE);
  }, []);
  const saved = SIZES.indexOf(savedSize as (typeof SIZES)[number]);
  const index = saved >= 0 ? saved : fallback;

  useEffect(() => {
    if (index === null) return;
    document.documentElement.style.setProperty("--quran-size", `${SIZES[index]}rem`);
  }, [index]);

  const choose = (i: number) => setSetting("quranSize", SIZES[i]);

  const i = index ?? DEFAULT_WIDE;
  return (
    <div className="size-control" role="group" aria-label={label}>
      <button type="button" className="icon-button" onClick={() => choose(Math.max(0, i - 1))} disabled={i === 0} aria-label={smaller} title={smaller}>
        <Icon name="text-smaller" size={20} />
      </button>
      <button type="button" className="icon-button" onClick={() => choose(Math.min(SIZES.length - 1, i + 1))} disabled={i === SIZES.length - 1} aria-label={larger} title={larger}>
        <Icon name="text-larger" size={22} />
      </button>
    </div>
  );
}

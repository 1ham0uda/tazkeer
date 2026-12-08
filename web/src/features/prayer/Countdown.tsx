"use client";

import { useEffect, useState } from "react";

type Labels = { hours: string; minutes: string; seconds: string };

/** Live hours:minutes:seconds until `target`. Ticks on its own each second. */
export function Countdown({ target, locale, labels, onElapsed }: { target: Date; locale: string; labels: Labels; onElapsed: () => void }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let fired = false;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (!fired && t >= target.getTime()) {
        fired = true;
        onElapsed();
      }
    };
    // Align ticks to the start of each second so the display changes evenly.
    let timer: number | undefined;
    const align = window.setTimeout(() => {
      tick();
      timer = window.setInterval(tick, 1000);
    }, 1000 - (Date.now() % 1000));
    return () => {
      window.clearTimeout(align);
      window.clearInterval(timer);
    };
  }, [target, onElapsed]);

  const left = Math.max(0, Math.floor((target.getTime() - now) / 1000));
  const two = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, useGrouping: false });
  const parts = [
    [Math.floor(left / 3600), labels.hours],
    [Math.floor((left % 3600) / 60), labels.minutes],
    [left % 60, labels.seconds],
  ] as const;

  return (
    // Hidden from screen readers: the sentence above it carries the same time without announcing every second.
    <div className="countdown" dir="ltr" aria-hidden="true">
      {parts.map(([value, label], i) => (
        <span key={label} className="countdown-part">
          {i > 0 && <span className="countdown-sep">:</span>}
          <span className="countdown-unit">
            <span className="countdown-value">{two.format(value)}</span>
            <span className="countdown-label">{label}</span>
          </span>
        </span>
      ))}
    </div>
  );
}

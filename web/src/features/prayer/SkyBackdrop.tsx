"use client";

import { useEffect, useState } from "react";
import type { DayTimes } from "@tazkeer/core/prayer/calc";
import { skyAt } from "@tazkeer/core/prayer/sky";

// Fixed places for the night's stars, in % of the card.
const STARS = [
  [8, 18], [17, 42], [26, 12], [38, 30], [52, 10], [63, 36], [74, 16], [86, 34], [92, 12], [45, 52], [12, 62], [82, 58],
] as const;

/**
 * A faint sky behind the next-prayer countdown that follows the place's own
 * day: dawn, sunrise, the sun crossing, golden afternoon, sunset, dusk and
 * night. Decorative only (hidden from screen readers); still when the reader
 * asks for less motion.
 */
export function SkyBackdrop({ today }: { today: DayTimes }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const sky = skyAt(now, today);
  if (!sky) return null;
  // The sun's arc: rises at one side, highest at midday, sets at the other.
  const sun = sky.sun ?? 0;
  const style = {
    "--sun-x": `${8 + sun * 84}%`,
    "--sun-y": `${88 - Math.sin(sun * Math.PI) * 68}%`,
  } as React.CSSProperties;
  return (
    <div className="sky" data-phase={sky.phase} style={style} aria-hidden="true">
      <div className="sky-glow" />
      {sky.sun !== null && <div className="sky-sun" />}
      {(sky.phase === "night" || sky.phase === "dusk") && (
        <>
          <div className="sky-moon" />
          {STARS.map(([x, y], i) => (
            <span key={i} className="sky-star" style={{ insetInlineStart: `${x}%`, top: `${y}%`, animationDelay: `${(i % 5) * 0.9}s` }} />
          ))}
        </>
      )}
    </div>
  );
}

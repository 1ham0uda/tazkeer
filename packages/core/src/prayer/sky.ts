import type { DayTimes } from "./calc";

/**
 * The look of the sky behind the next-prayer countdown, from today's own
 * times at the chosen place: purely decorative, never shown as data.
 */
export type SkyPhase = "night" | "dawn" | "sunrise" | "day" | "afternoon" | "sunset" | "dusk";

export type Sky = {
  phase: SkyPhase;
  /** Where the sun is on its arc, 0 at sunrise to 1 at sunset; null while it is down. */
  sun: number | null;
};

const MIN = 60_000;
/** How long after sunrise the sky still looks like a sunrise. */
const SUNRISE_GLOW = 45 * MIN;
/** How long before sunset the sky turns to sunset colours. */
const SUNSET_GLOW = 40 * MIN;
/** Used when a place has no Isha time (far north in summer). */
const DUSK_FALLBACK = 90 * MIN;

export function skyAt(now: Date, today: DayTimes): Sky | null {
  const { fajr, sunrise, asr, maghrib, isha } = today;
  if (!sunrise || !maghrib) return null;
  const t = now.getTime();
  const rise = sunrise.getTime();
  const set = maghrib.getTime();
  const dawn = fajr?.getTime() ?? rise - DUSK_FALLBACK;
  const night = isha?.getTime() ?? set + DUSK_FALLBACK;
  const late = asr?.getTime() ?? (rise + set) / 2;

  if (t < dawn || t >= night) return { phase: "night", sun: null };
  if (t < rise) return { phase: "dawn", sun: null };
  if (t >= set) return { phase: "dusk", sun: null };
  const sun = Math.min(1, Math.max(0, (t - rise) / (set - rise)));
  if (t < rise + SUNRISE_GLOW) return { phase: "sunrise", sun };
  if (t >= set - SUNSET_GLOW) return { phase: "sunset", sun };
  if (t >= late) return { phase: "afternoon", sun };
  return { phase: "day", sun };
}

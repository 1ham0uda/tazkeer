// Prayer notifications planned on the phone (ADR 0018, stage M2). Pure logic:
// the app schedules what this returns with the operating system, which may
// still delay or drop notifications (AGENTS.md section 8: never promise delivery).
import { addDays, computeDay, dateInZone, type CalcSettings } from "../prayer/calc";
import type { PrayerKey } from "../prayer/methods";
import { DEFAULT_MUEZZIN, isMuezzin, type MuezzinId } from "./adhan";

export const alertPrayers = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const satisfies readonly PrayerKey[];
export type AlertPrayer = (typeof alertPrayers)[number];

export const beforeChoices = [0, 5, 10, 15, 20, 30] as const;
export type BeforeMinutes = (typeof beforeChoices)[number];

export type AlertPrefs = {
  /** Which prayers notify at their time. */
  on: Record<AlertPrayer, boolean>;
  /** Extra reminder this many minutes before (0 = none). */
  before: BeforeMinutes;
  /**
   * "adhan" plays the opening of the chosen adhan at the prayer time (reminders
   * before it use the phone's sound); "sound" plays the phone's notification
   * sound; "silent" shows it quietly.
   */
  sound: "adhan" | "sound" | "silent";
  /** Whose adhan, when sound is "adhan". */
  muezzin: MuezzinId;
  /**
   * "alarm" rings the whole adhan as a full-screen alarm at the prayer time
   * (iOS 26+ AlarmKit, where the phone has it); "notification" is a banner.
   * Reminders before the prayer are always notifications.
   */
  style: "notification" | "alarm";
  /** A short hadith with the prayer's notification (ADR 0027). */
  phrases: boolean;
};

export const ALERTS_STORAGE_KEY = "tazkeer-alerts-v1";

export const defaultAlertPrefs: AlertPrefs = {
  on: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false },
  before: 0,
  sound: "adhan",
  muezzin: DEFAULT_MUEZZIN,
  style: "notification",
  phrases: true,
};

export function parseAlertPrefs(value: unknown): AlertPrefs {
  if (!value || typeof value !== "object") return defaultAlertPrefs;
  const v = value as Record<string, unknown>;
  const on = (v.on && typeof v.on === "object" ? v.on : {}) as Record<string, unknown>;
  return {
    on: Object.fromEntries(alertPrayers.map((k) => [k, on[k] === true])) as Record<AlertPrayer, boolean>,
    before: (beforeChoices as readonly unknown[]).includes(v.before) ? (v.before as BeforeMinutes) : 0,
    // Saved before the adhan existed: "sound" stays the phone's sound.
    sound: v.sound === "silent" || v.sound === "sound" ? v.sound : "adhan",
    muezzin: isMuezzin(v.muezzin) ? v.muezzin : DEFAULT_MUEZZIN,
    style: v.style === "alarm" ? "alarm" : "notification",
    phrases: v.phrases !== false,
  };
}

export const anyAlertOn = (p: AlertPrefs) => alertPrayers.some((k) => p.on[k]);

/** iOS keeps at most 64 waiting local notifications per app; leave room for others. */
export const MAX_SCHEDULED = 60;
/** Never plan further ahead than this, so a changed setting is not stuck for weeks. */
export const MAX_DAYS = 14;

export type PlannedAlert = {
  /** Stable id: same prayer, day and kind always gives the same id. */
  id: string;
  prayer: AlertPrayer;
  kind: "time" | "before";
  /** The prayer time (also for "before" reminders). */
  prayerAt: Date;
  /** When the notification fires. */
  fireAt: Date;
  /** Local calendar day of the prayer, YYYY-MM-DD. */
  day: string;
};

const ymdKey = (y: { year: number; month: number; day: number }) => `${y.year}-${String(y.month).padStart(2, "0")}-${String(y.day).padStart(2, "0")}`;

/**
 * The next alerts after `now`, earliest first, up to `limit`.
 * Prayers with no time that day (extreme latitudes) are skipped.
 */
export function planAlerts(
  now: Date,
  place: { lat: number; lon: number; timeZone: string },
  settings: CalcSettings,
  prefs: AlertPrefs,
  limit = MAX_SCHEDULED,
): PlannedAlert[] {
  if (!anyAlertOn(prefs) || limit <= 0) return [];
  const out: PlannedAlert[] = [];
  const today = dateInZone(now, place.timeZone);
  for (let d = 0; d < MAX_DAYS && out.length < limit; d++) {
    const ymd = addDays(today, d);
    const times = computeDay(place.lat, place.lon, ymd, settings);
    const day = ymdKey(ymd);
    const dayAlerts: PlannedAlert[] = [];
    for (const prayer of alertPrayers) {
      const at = times[prayer];
      if (!prefs.on[prayer] || !at) continue;
      if (prefs.before > 0) {
        const fireAt = new Date(at.getTime() - prefs.before * 60_000);
        dayAlerts.push({ id: `${day}:${prayer}:before`, prayer, kind: "before", prayerAt: at, fireAt, day });
      }
      dayAlerts.push({ id: `${day}:${prayer}:time`, prayer, kind: "time", prayerAt: at, fireAt: at, day });
    }
    for (const a of dayAlerts.sort((x, y) => x.fireAt.getTime() - y.fireAt.getTime())) {
      if (a.fireAt.getTime() <= now.getTime()) continue;
      if (out.length >= limit) break;
      out.push(a);
    }
  }
  return out;
}

/** The last day fully covered by a plan, so the app can say "scheduled until ...". */
export function coveredUntil(plan: PlannedAlert[]): string | null {
  return plan.length ? plan[plan.length - 1].day : null;
}

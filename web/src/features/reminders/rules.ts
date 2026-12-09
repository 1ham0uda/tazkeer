/**
 * Reminder emails (ADR 0017). Pure rules, so they can be tested without a
 * database or a clock. The server gathers the facts for one account and asks
 * which reminder, if any, is due. At most one email is chosen, and none is
 * chosen while an earlier reminder is still recent: the emails are meant to be
 * an occasional, gentle nudge, never a stream.
 */
import { addDaysTo, QURAN_PAGES } from "@/features/tracker/definitions";

export type ReminderKind = "khatma_missed" | "prayer_gap";
export const REMINDER_KINDS: readonly ReminderKind[] = ["khatma_missed", "prayer_gap"];

/** Only send between these local hours (inclusive start, exclusive end). */
export const SEND_HOURS = { from: 10, to: 21 } as const;
/** No reminder of any kind within this many days of the previous one. */
export const QUIET_DAYS = 2;
/** A prayer reminder needs at least this many days without a record... */
export const PRAYER_GAP_MIN = 3;
/** ...and is not sent once the gap is longer than this (people who stopped using the tracker are left alone). */
export const PRAYER_GAP_MAX = 14;
/** Someone "used to record prayers" if they did on at least this many days in the 30 days before the gap. */
export const PRAYER_HABIT_DAYS = 5;
/** Days between two khatma reminders. */
export const KHATMA_EVERY_DAYS = 3;

export type ReminderFacts = {
  /** The user's local date (YYYY-MM-DD) and hour (0–23). */
  today: string;
  hour: number;
  /** Distinct dates with at least one prayer recorded (any order). */
  prayerDays: string[];
  /** The current khatma and its reading plan, if a plan is set. */
  khatma: { current: number; pagesRead: number; planDays: number; planSetOn: string; readDays: string[] } | null;
  /** Reminders already sent: kind and the local date they were sent. */
  sent: { kind: ReminderKind; ref: string; on: string }[];
};

export type Reminder =
  | { kind: "khatma_missed"; ref: string; todayTarget: number; daysLeft: number; pagesLeft: number }
  | { kind: "prayer_gap"; ref: string; days: number };

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function pickReminder(f: ReminderFacts): Reminder | null {
  if (f.hour < SEND_HOURS.from || f.hour >= SEND_HOURS.to) return null;
  if (f.sent.some((s) => daysBetween(s.on, f.today) < QUIET_DAYS)) return null;
  return khatmaMissed(f) ?? prayerGap(f);
}

/**
 * The plan's portion was not read yesterday, and nothing has been read today
 * yet. The plan already spreads the rest over the days left, so the email
 * gives today's new portion rather than a "debt".
 */
function khatmaMissed(f: ReminderFacts): Reminder | null {
  const k = f.khatma;
  if (!k || k.pagesRead >= QURAN_PAGES) return null;
  const yesterday = addDaysTo(f.today, -1);
  const endOn = addDaysTo(k.planSetOn, k.planDays - 1);
  if (yesterday < k.planSetOn || f.today > endOn) return null;
  const read = new Set(k.readDays);
  if (read.has(yesterday) || read.has(f.today)) return null;
  const ref = `k${k.current}:${yesterday}`;
  if (f.sent.some((s) => s.kind === "khatma_missed" && (s.ref === ref || daysBetween(s.on, f.today) < KHATMA_EVERY_DAYS))) return null;
  const daysLeft = daysBetween(f.today, endOn) + 1;
  const pagesLeft = QURAN_PAGES - k.pagesRead;
  return { kind: "khatma_missed", ref, todayTarget: Math.ceil(pagesLeft / daysLeft), daysLeft, pagesLeft };
}

/** Someone who used to record prayers has not recorded any for a few days. Sent once per gap. */
function prayerGap(f: ReminderFacts): Reminder | null {
  const past = f.prayerDays.filter((d) => d <= f.today).sort();
  const last = past.at(-1);
  if (!last) return null;
  const gap = daysBetween(last, f.today);
  if (gap < PRAYER_GAP_MIN || gap > PRAYER_GAP_MAX) return null;
  const since = addDaysTo(last, -29);
  if (past.filter((d) => d >= since).length < PRAYER_HABIT_DAYS) return null;
  const ref = last;
  if (f.sent.some((s) => s.kind === "prayer_gap" && s.ref === ref)) return null;
  return { kind: "prayer_gap", ref, days: gap };
}

/** The user's local date and hour in a time zone (falls back to UTC for an unknown zone). */
export function localNow(now: Date, timeZone: string | null): { today: string; hour: number } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-CA", { timeZone: timeZone ?? "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now);
  }
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { today: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) % 24 };
}

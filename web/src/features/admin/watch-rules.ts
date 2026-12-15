/** When the owner gets an e-mail (ADR 0026). Pure, so it can be tested without a server. */

const REMIND_MS = 24 * 60 * 60_000;

export type Notice = { key: string; notifiedAt: number };

/** New faults, faults still there a day after the last e-mail, and reported ones that are over. */
export function planNotices(found: string[], known: Notice[], now: number): { fresh: string[]; remind: string[]; fixed: string[] } {
  const by = new Map(known.map((n) => [n.key, n.notifiedAt]));
  return {
    fresh: found.filter((k) => !by.has(k)),
    remind: found.filter((k) => by.has(k) && now - (by.get(k) ?? 0) >= REMIND_MS),
    fixed: known.map((n) => n.key).filter((k) => !found.includes(k)),
  };
}

/** The Cairo date of a Sunday from 9 in the morning on, when the weekly report is due; null at any other time. */
export function weeklyDue(now: Date): string | null {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return get("weekday") === "Sun" && Number(get("hour")) >= 9 ? `${get("year")}-${get("month")}-${get("day")}` : null;
}

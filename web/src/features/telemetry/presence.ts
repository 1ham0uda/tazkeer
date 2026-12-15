import { featureOf } from "./reports";

/** Pure rules for "how many people are here now" (ADR 0025); the map itself lives in server/telemetry.ts. */

/** How often an open, visible tab says it is still there. */
export const BEAT_MS = 45_000;
/** A tab that has been quiet this long has left. */
export const PRESENCE_TTL_MS = 100_000;

export type Client = "web" | "app";
export type Presence = { at: number; path: string; client: Client };

/** Open tabs right now, and how many are in each part of the site. */
export function countPresence(tabs: Iterable<Presence>, now: number): { online: number; inApp: number; where: { feature: string; n: number }[] } {
  const by = new Map<string, number>();
  let online = 0;
  let inApp = 0;
  for (const tab of tabs) {
    if (now - tab.at > PRESENCE_TTL_MS) continue;
    online += 1;
    if (tab.client === "app") inApp += 1;
    const f = featureOf(tab.path);
    by.set(f, (by.get(f) ?? 0) + 1);
  }
  return { online, inApp, where: [...by].map(([feature, n]) => ({ feature, n })).sort((a, b) => b.n - a.n) };
}

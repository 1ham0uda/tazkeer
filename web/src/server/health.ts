import "server-only";
import { flagForPath } from "@/features/admin/flags";
import { listReciters } from "./audio";
import { db } from "./db";
import { getFlags } from "./flags";

/**
 * "What is not working right now": opens one real page of every part of the
 * site on this same server, plus the database and one recitation file.
 * `off` means an administrator switched the feature off, not a fault.
 */
export type HealthRow = { id: string; state: "ok" | "slow" | "down" | "off"; ms: number; detail: string | null };
export type Health = { at: number; rows: HealthRow[] };

const PAGES: [id: string, path: string][] = [
  ["home", "/ar"],
  ["prayer", "/ar/prayer-times"],
  ["qibla", "/ar/qibla"],
  ["quran", "/ar/quran/page/2"],
  ["tafsir", "/ar/quran/2/tafsir"],
  ["quranSearch", "/ar/quran/search"],
  ["listen", "/ar/listen"],
  ["adhkar", "/ar/adhkar/morning"],
  ["hadith", "/ar/hadith/bukhari/1"],
  ["names", "/ar/names/1"],
  ["hijri", "/ar/hijri"],
  ["tasbih", "/ar/tasbih"],
  ["tracker", "/ar/tracker"],
  ["account", "/ar/account/login"],
  ["contact", "/ar/contact"],
];
const SLOW_MS = 2_000;
const TIMEOUT_MS = 8_000;
const CACHE_MS = 60_000;

let cache: Health | null = null;
let running: Promise<Health> | null = null;

async function timed(id: string, run: () => Promise<string | null>): Promise<HealthRow> {
  const t0 = Date.now();
  let detail: string | null;
  try {
    detail = await run();
  } catch (err) {
    detail = (err as Error).name === "TimeoutError" ? "timeout" : (err as Error).message.slice(0, 120);
  }
  const ms = Date.now() - t0;
  return { id, ms, detail, state: detail !== null ? "down" : ms > SLOW_MS ? "slow" : "ok" };
}

async function open(path: string): Promise<string | null> {
  const res = await fetch(`http://127.0.0.1:${process.env.PORT ?? 3000}${path}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
    redirect: "manual",
    headers: { range: "bytes=0-0" },
  });
  await res.arrayBuffer();
  return res.ok ? null : `HTTP ${res.status}`;
}

async function check(): Promise<Health> {
  const flags = await getFlags();
  const rows: HealthRow[] = [];
  const queue: [string, string, (() => Promise<string | null>)?][] = [...PAGES.map(([id, path]): [string, string] => [id, path])];
  const reciter = listReciters()[0];
  if (reciter) queue.push(["audio", `/api/audio/${reciter.id}/1.mp3`]);
  const work = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const [id, path] = item;
      const flag = flagForPath(path);
      if (flags.maintenance || (flag && !flags[flag])) rows.push({ id, state: "off", ms: 0, detail: null });
      else rows.push(await timed(id, () => open(path)));
    }
  };
  await Promise.all([work(), work(), work()]);
  if (!reciter) rows.push({ id: "audio", state: "down", ms: 0, detail: "no recitations" });
  rows.push(await timed("database", async () => {
      await (await db()).query("select 1");
      return null;
    }));
  const order = [...PAGES.map(([id]) => id), "audio", "database"];
  rows.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return { at: Date.now(), rows };
}

/** The last result for up to a minute; `fresh` runs the checks again. */
export async function health(fresh = false): Promise<Health> {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache;
  running ??= check().finally(() => (running = null));
  return (cache = await running);
}

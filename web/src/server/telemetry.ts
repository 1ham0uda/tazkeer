import "server-only";
import { db } from "./db";
import { dayKey, hourBucket, normalizeApiRoute, normalizePath } from "@/features/telemetry/paths";

/**
 * In-memory usage counters flushed to PostgreSQL (ADR 0025). Counts only: no
 * IP address, no user agent, no identifiers, nothing per person. Rows are
 * hourly (or daily for errors) aggregates, so one request never writes a row.
 *
 * The buffers live in this process: they reset on restart after a final flush,
 * which is enough for a single `next start` instance.
 */

/** Off in development, on in production; TAZKEER_TELEMETRY=on|off overrides (like TAZKEER_REMINDERS). */
const enabled =
  process.env.TAZKEER_TELEMETRY === "on" || (process.env.NODE_ENV === "production" && process.env.TAZKEER_TELEMETRY !== "off");

const FLUSH_MS = 10_000;
const PURGE_MS = 6 * 3_600_000;
const WINDOW_MS = 5 * 60_000;
const ERROR_WINDOW_MS = 15 * 60_000;
/** A guard against unbounded buffers if the database is unreachable for a long time. */
const MAX_KEYS = 20_000;

type ApiAgg = { calls: number; ms: number };

const pages = new Map<string, number>();
const apis = new Map<string, ApiAgg>();
const errors = new Map<string, number>();
/** Timestamps of recent page views and API calls: "active in the last 5 minutes". */
const hits: number[] = [];
const errorHits: number[] = [];

let timers: { flush: ReturnType<typeof setInterval>; purge: ReturnType<typeof setInterval> } | null = null;

/** Counters only start their flush loop once something is recorded. */
function startTimers(): void {
  if (timers) return;
  const flushTimer = setInterval(() => void flush(), FLUSH_MS);
  const purgeTimer = setInterval(() => void purge(), PURGE_MS);
  flushTimer.unref?.();
  purgeTimer.unref?.();
  setTimeout(() => void purge(), 5 * 60_000).unref?.();
  timers = { flush: flushTimer, purge: purgeTimer };
}

function touch(list: number[], windowMs: number, now = Date.now()): void {
  list.push(now);
  let first = 0;
  while (first < list.length && now - (list[first] as number) > windowMs) first++;
  if (first > 0) list.splice(0, first);
  if (list.length > 100_000) list.splice(0, list.length - 100_000);
}

/** A page view from the browser beacon. */
export function recordPageView(input: unknown, locale?: unknown): void {
  if (!enabled) return;
  const page = normalizePath(input, locale);
  if (!page) return;
  const key = `${hourBucket(Date.now())}|${page.path}|${page.locale}`;
  pages.set(key, (pages.get(key) ?? 0) + 1);
  if (pages.size > MAX_KEYS) pages.clear();
  touch(hits, WINDOW_MS);
  startTimers();
}

/** One API response: route, status and how long the handler took. */
export function recordApi(input: unknown, status: number, ms: number): void {
  if (!enabled) return;
  const route = normalizeApiRoute(input);
  const key = `${hourBucket(Date.now())}|${route}|${status}`;
  const agg = apis.get(key) ?? { calls: 0, ms: 0 };
  agg.calls += 1;
  agg.ms += Math.max(0, Math.round(ms));
  apis.set(key, agg);
  if (apis.size > MAX_KEYS) apis.clear();
  touch(hits, WINDOW_MS);
  startTimers();
}

/** A server or browser error, de-duplicated per day, path and message. */
export function recordError(kind: "server" | "client", input: unknown, message: unknown): void {
  if (!enabled) return;
  const page = normalizePath(input);
  const text = typeof message === "string" ? message.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 300) : "unknown error";
  if (!text) return;
  const key = `${dayKey(Date.now())}|${kind}|${page?.path ?? "/unknown"}|${text}`;
  errors.set(key, (errors.get(key) ?? 0) + 1);
  if (errors.size > MAX_KEYS) errors.clear();
  touch(errorHits, ERROR_WINDOW_MS);
  startTimers();
}

/** The live half of the admin status panel: counters over the sliding windows. */
export function liveStats(): { active5m: number; requests5m: number; errors15m: number } {
  const now = Date.now();
  const count = (list: number[], windowMs: number) => list.filter((t) => now - t <= windowMs).length;
  return { active5m: count(hits, WINDOW_MS), requests5m: hits.length, errors15m: count(errorHits, ERROR_WINDOW_MS) };
}

/** Writes the buffers as aggregate upserts; on failure the data goes back into the buffers. */
export async function flush(): Promise<void> {
  if (!enabled || !process.env.DATABASE_URL || (pages.size === 0 && apis.size === 0 && errors.size === 0)) return;
  const p = [...pages];
  const a = [...apis];
  const e = [...errors];
  pages.clear();
  apis.clear();
  errors.clear();
  try {
    const pool = await db();
    if (p.length) {
      const buckets: number[] = [];
      const paths: string[] = [];
      const locales: string[] = [];
      const views: number[] = [];
      for (const [k, v] of p) {
        const i = k.indexOf("|");
        const j = k.lastIndexOf("|");
        buckets.push(Number(k.slice(0, i)));
        paths.push(k.slice(i + 1, j));
        locales.push(k.slice(j + 1));
        views.push(v);
      }
      await pool.query(
        `insert into page_views (bucket, path, locale, views)
         select to_timestamp(t.b / 1000.0), t.p, t.l, t.v
           from unnest($1::double precision[], $2::text[], $3::text[], $4::int[]) as t(b, p, l, v)
         on conflict (bucket, path, locale) do update set views = page_views.views + excluded.views`,
        [buckets, paths, locales, views],
      );
    }
    if (a.length) {
      const buckets: number[] = [];
      const routes: string[] = [];
      const statuses: number[] = [];
      const calls: number[] = [];
      const totalMs: number[] = [];
      for (const [k, v] of a) {
        const i = k.indexOf("|");
        const j = k.lastIndexOf("|");
        buckets.push(Number(k.slice(0, i)));
        routes.push(k.slice(i + 1, j));
        statuses.push(Number(k.slice(j + 1)));
        calls.push(v.calls);
        totalMs.push(v.ms);
      }
      await pool.query(
        `insert into api_stats (bucket, route, status, calls, total_ms)
         select to_timestamp(t.b / 1000.0), t.r, t.s, t.c, t.m
           from unnest($1::double precision[], $2::text[], $3::int[], $4::int[], $5::int[]) as t(b, r, s, c, m)
         on conflict (bucket, route, status) do update
           set calls = api_stats.calls + excluded.calls, total_ms = api_stats.total_ms + excluded.total_ms`,
        [buckets, routes, statuses, calls, totalMs],
      );
    }
    if (e.length) {
      const days: string[] = [];
      const kinds: string[] = [];
      const paths: string[] = [];
      const messages: string[] = [];
      const counts: number[] = [];
      for (const [k, v] of e) {
        const parts = k.split("|");
        days.push(parts[0] as string);
        kinds.push(parts[1] as string);
        paths.push(parts[2] as string);
        messages.push(parts.slice(3).join("|"));
        counts.push(v);
      }
      await pool.query(
        `insert into error_events (day, path, kind, message, count)
         select t.d::date, t.p, t.k, t.m, t.n
           from unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::int[]) as t(d, p, k, m, n)
         on conflict (day, path, kind, message) do update
           set count = error_events.count + excluded.count, last_at = now()`,
        [days, paths, kinds, messages, counts],
      );
    }
  } catch (err) {
    console.error("telemetry flush failed", (err as Error).message);
    for (const [k, v] of p) pages.set(k, (pages.get(k) ?? 0) + v);
    for (const [k, v] of a) {
      const agg = apis.get(k) ?? { calls: 0, ms: 0 };
      agg.calls += v.calls;
      agg.ms += v.ms;
      apis.set(k, agg);
    }
    for (const [k, v] of e) errors.set(k, (errors.get(k) ?? 0) + v);
  }
}

/** Rolls hourly page views older than 90 days into daily rows and drops the rest (ADR 0025). */
export async function purge(): Promise<void> {
  if (!enabled || !process.env.DATABASE_URL) return;
  const pool = await db();
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query(
      `insert into page_views_daily (day, path, locale, views)
       select (bucket at time zone 'utc')::date, path, locale, sum(views)
         from page_views where bucket < now() - interval '90 days' group by 1, 2, 3
       on conflict (day, path, locale) do update set views = page_views_daily.views + excluded.views`,
    );
    await client.query("delete from page_views where bucket < now() - interval '90 days'");
    await client.query("delete from api_stats where bucket < now() - interval '90 days'");
    await client.query("delete from error_events where day < current_date - 90");
    await client.query("commit");
  } catch (err) {
    await client.query("rollback").catch(() => {});
    console.error("telemetry purge failed", (err as Error).message);
  } finally {
    client.release();
  }
}

/**
 * Times an API route that has no guard wrapper of its own (audio files, packs,
 * unsubscribe links): same counters, same failure handling.
 */
export function withTrack<Ctx extends unknown[]>(
  handler: (request: Request, ...ctx: Ctx) => Response | Promise<Response>,
): (request: Request, ...ctx: Ctx) => Promise<Response> {
  return async (request, ...ctx) => {
    const path = new URL(request.url).pathname;
    const t0 = Date.now();
    try {
      const res = await handler(request, ...ctx);
      recordApi(path, res.status, Date.now() - t0);
      return res;
    } catch (err) {
      recordError("server", path, (err as Error).message);
      recordApi(path, 500, Date.now() - t0);
      throw err;
    }
  };
}

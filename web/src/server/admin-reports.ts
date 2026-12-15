import "server-only";
import { loadSurahList, quranAvailable } from "@/features/quran/content";
import { daysBetween, featureTotals, rangeStart, topPaths, utcDay, type AccountsReport, type ApiReport, type ErrorsReport, type FeaturesReport, type ListeningReport, type MessagesReport, type PagesReport, type RangeDays, type ReportKind, type SignupsReport, type TrackerReport, type TrendReport } from "@/features/telemetry/reports";
import { listReciters } from "./audio";
import { db } from "./db";

export type ReportResult<K extends ReportKind> = K extends "pages" ? PagesReport : K extends "trend" ? TrendReport : K extends "api" ? ApiReport : K extends "errors" ? ErrorsReport : K extends "features" ? FeaturesReport : K extends "listening" ? ListeningReport : K extends "signups" ? SignupsReport : K extends "accounts" ? AccountsReport : K extends "tracker" ? TrackerReport : MessagesReport;

/** Admin pages and our own admin/beacon endpoints stay out of the public reports. */
const NOT_PAGE = "path not like '/admin%'";
const NOT_OWN_API = "route not like '/api/admin%' and route <> '/api/telemetry'";

/**
 * One report for the admin page (ADR 0025): counts only, grouped in SQL, no
 * visitor identifiers anywhere. The range starts at the current UTC day.
 */
export async function adminReport<K extends ReportKind>(kind: K, range: RangeDays): Promise<ReportResult<K>> {
  const start = rangeStart(range);
  const since = new Date(`${start}T00:00:00.000Z`);
  const pool = await db();

  if (kind === "pages") {
    const { rows } = await pool.query<{ path: string; locale: string; n: number }>(
      `select path, locale, sum(views)::int n from page_views where bucket >= $1 and client = 'web' and ${NOT_PAGE} group by 1, 2`,
      [since],
    );
    return { rows: topPaths(rows), total: rows.reduce((a, r) => a + r.n, 0) } as ReportResult<K>;
  }

  if (kind === "trend") {
    const { rows } = await pool.query<{ day: string; n: number; app: number }>(
      `select to_char(bucket at time zone 'utc', 'YYYY-MM-DD') as day, sum(views)::int as n,
              coalesce(sum(views) filter (where client = 'app'), 0)::int as app
         from page_views where bucket >= $1 and ${NOT_PAGE} group by 1 order by 1`,
      [since],
    );
    // Compared only when the whole earlier period was measured; half of one would invent growth.
    const before = await pool.query<{ n: number | null }>(
      `select sum(views)::int as n from page_views where bucket >= $1 and bucket < $2 and ${NOT_PAGE}
          and (select min(bucket) from page_views) < $1::timestamptz + interval '1 day'`,
      [new Date(since.getTime() - range * 86_400_000), since],
    );
    const byDay = new Map(rows.map((r) => [r.day, r.n]));
    const days = daysBetween(start, utcDay()).map((day) => ({ day, views: byDay.get(day) ?? 0 }));
    return { rows: days, total: days.reduce((a, d) => a + d.views, 0), app: rows.reduce((a, r) => a + r.app, 0), previous: before.rows[0]?.n ?? null } as ReportResult<K>;
  }

  if (kind === "api") {
    const { rows } = await pool.query<{ route: string; calls: number; ms: number; errs: number }>(
      `select route, sum(calls)::int calls, sum(total_ms)::float8 ms,
              sum(case when status >= 400 then calls else 0 end)::int errs
         from api_stats where bucket >= $1 and ${NOT_OWN_API}
        group by 1 order by 2 desc limit 50`,
      [since],
    );
    return {
      rows: rows.map((r) => ({
        route: r.route,
        calls: r.calls,
        avgMs: r.calls > 0 ? Math.round(r.ms / r.calls) : 0,
        errorRate: r.calls > 0 ? r.errs / r.calls : 0,
      })),
    } as ReportResult<K>;
  }

  if (kind === "errors") {
    const { rows } = await pool.query<{ path: string; kind: "server" | "client"; message: string; n: number; last_day: string }>(
      `select path, kind, message, sum(count)::int n, max(day)::text last_day
         from error_events where day >= $1::date group by 1, 2, 3 order by 4 desc limit 50`,
      [start],
    );
    return {
      rows: rows.map((r) => ({ path: r.path, kind: r.kind, message: r.message, count: r.n, lastDay: r.last_day })),
    } as ReportResult<K>;
  }

  if (kind === "features") {
    const { rows } = await pool.query<{ path: string; client: string; n: number }>(
      `select path, client, sum(views)::int n from page_views where bucket >= $1 and ${NOT_PAGE} group by 1, 2`,
      [since],
    );
    return { rows: featureTotals(rows) } as ReportResult<K>;
  }

  if (kind === "signups") {
    // Counts only: how many accounts were created and how many sessions started, per UTC day.
    const [signups, sessions, totals] = await Promise.all([
      pool.query<{ day: string; n: number }>(
        `select to_char(created_at at time zone 'utc', 'YYYY-MM-DD') as day, count(*)::int as n from users where created_at >= $1 group by 1`,
        [since],
      ),
      pool.query<{ day: string; n: number }>(
        `select to_char(created_at at time zone 'utc', 'YYYY-MM-DD') as day, count(*)::int as n from sessions where created_at >= $1 group by 1`,
        [since],
      ),
      pool.query<{ users: number; verified: number; resets: number }>(
        `select (select count(*)::int from users) users,
                (select count(*)::int from users where email_verified_at is not null) verified,
                (select count(*)::int from email_tokens where purpose = 'reset' and created_at >= $1) resets`,
        [since],
      ),
    ]);
    const byDay = (rows: { day: string; n: number }[]) => new Map(rows.map((r) => [r.day, r.n]));
    const s = byDay(signups.rows);
    const t = byDay(sessions.rows);
    return {
      rows: daysBetween(start, utcDay()).map((day) => ({ day, signups: s.get(day) ?? 0, sessions: t.get(day) ?? 0 })),
      totals: totals.rows[0] ?? { users: 0, verified: 0, resets: 0 },
    } as ReportResult<K>;
  }

  if (kind === "accounts") {
    const [users, live] = await Promise.all([
      pool.query<{ users: number; verified: number; active30d: number; reminders_on: number; ar: number }>(
        `select count(*)::int users, count(email_verified_at)::int verified,
                count(*) filter (where last_login_at >= now() - interval '30 days')::int active30d,
                count(*) filter (where reminder_emails)::int reminders_on,
                count(*) filter (where locale = 'ar')::int ar
           from users`,
      ),
      pool.query<{ n: number }>("select count(*)::int n from sessions where expires_at > now()"),
    ]);
    const u = users.rows[0] ?? { users: 0, verified: 0, active30d: 0, reminders_on: 0, ar: 0 };
    return {
      users: u.users,
      verified: u.verified,
      active30d: u.active30d,
      liveSessions: live.rows[0]?.n ?? 0,
      remindersOn: u.reminders_on,
      remindersOff: u.users - u.reminders_on,
      ar: u.ar,
      en: u.users - u.ar,
    } as ReportResult<K>;
  }

  if (kind === "tracker") {
    const { rows } = await pool.query<{ kind: string; entries: number; accounts: number }>(
      `select kind, count(*)::int entries, count(distinct user_id)::int accounts
         from tracker_entries where done_on >= $1::date group by 1 order by 2 desc`,
      [start],
    );
    return { rows } as ReportResult<K>;
  }

  if (kind === "messages") {
    const [statuses, kinds, close] = await Promise.all([
      pool.query<{ status: "new" | "open" | "closed"; n: number }>("select status, count(*)::int n from contact_messages group by 1"),
      pool.query<{ kind: string; n: number }>(
        `select kind, count(*)::int n from contact_messages where created_at >= $1 group by 1 order by 2 desc`,
        [since],
      ),
      pool.query<{ hours: number | null }>(
        `select avg(extract(epoch from (closed_at - created_at)) / 3600)::float hours
           from contact_messages where closed_at is not null and closed_at >= $1`,
        [since],
      ),
    ]);
    const totals = { new: 0, open: 0, closed: 0 };
    for (const r of statuses.rows) totals[r.status] = r.n;
    return { totals, byKind: kinds.rows, avgCloseHours: close.rows[0]?.hours ?? null } as ReportResult<K>;
  }

  // Listening: account-level listening time summed up — no per-user row is ever returned (ADR 0025).
  const [total, reciters, surahs, plays] = await Promise.all([
    pool.query<{ secs: number; listeners: number }>(
      `select coalesce(sum(seconds), 0)::int secs, count(distinct user_id)::int listeners
         from listening_time where day >= $1::date`,
      [start],
    ),
    pool.query<{ reciter: string; secs: number }>(
      `select reciter, sum(seconds)::int secs from listening_time where day >= $1::date group by 1 order by 2 desc limit 5`,
      [start],
    ),
    pool.query<{ surah: number; secs: number }>(
      `select surah, sum(seconds)::int secs from listening_time where day >= $1::date group by 1 order by 2 desc limit 5`,
      [start],
    ),
    // One row per reciter: /api/audio/<reciter>/:id, successful answers only.
    pool.query<{ reciter: string; n: number }>(
      `select split_part(route, '/', 4) reciter, sum(calls)::int n from api_stats
        where bucket >= $1 and route like '/api/audio/%/:id' and route not like '/api/audio/reciters/%' and status in (200, 206)
        group by 1 order by 2 desc limit 10`,
      [since],
    ),
  ]);
  const reciterNames = new Map(listReciters().map((r) => [r.id, r]));
  const surahNames = new Map((quranAvailable() ? loadSurahList() : []).map((s) => [s.n, s]));
  const minutes = (secs: number) => Math.round(secs / 60);
  return {
    minutes: minutes(total.rows[0]?.secs ?? 0),
    listeners: total.rows[0]?.listeners ?? 0,
    reciters: reciters.rows.map((r) => ({
      id: r.reciter,
      nameAr: reciterNames.get(r.reciter)?.nameAr ?? r.reciter,
      nameEn: reciterNames.get(r.reciter)?.nameEn ?? r.reciter,
      minutes: minutes(r.secs),
    })),
    surahs: surahs.rows.map((r) => ({
      surah: r.surah,
      ar: surahNames.get(r.surah)?.ar ?? "",
      tr: surahNames.get(r.surah)?.tr ?? "",
      minutes: minutes(r.secs),
    })),
    plays: plays.rows.map((r) => ({
      id: r.reciter,
      nameAr: reciterNames.get(r.reciter)?.nameAr ?? r.reciter,
      nameEn: reciterNames.get(r.reciter)?.nameEn ?? r.reciter,
      n: r.n,
    })),
  } as ReportResult<K>;
}

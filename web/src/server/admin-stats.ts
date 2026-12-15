import "server-only";
import { db } from "./db";
import { resources, type Resources } from "./resources";
import { liveStats } from "./telemetry";

export type AdminStats = {
  now: number;
  /** Open tabs now, and sliding windows from the in-memory counters (ADR 0025). */
  live: ReturnType<typeof liveStats>;
  server: Resources;
  /** Since the start of the current UTC day. */
  today: { pageViews: number; appViews: number; apiCalls: number; errors: number; signups: number; listeningSeconds: number };
  totals: { users: number; sessions: number; newMessages: number };
};

/** Everything the live admin panel shows: in-memory counters plus today's rows (ADR 0025). */
export async function adminStats(): Promise<AdminStats> {
  const dayStart = new Date(Math.floor(Date.now() / 86_400_000) * 86_400_000); // start of the UTC day
  const pool = await db();
  const one = async (sql: string, params: unknown[] = []): Promise<number> =>
    (await pool.query<{ n: number }>(sql, params)).rows[0]?.n ?? 0;
  const [pageViews, appViews, apiCalls, errors, signups, listeningSeconds, users, sessions, newMessages, server] = await Promise.all([
    one("select coalesce(sum(views), 0)::int n from page_views where bucket >= $1 and client = 'web' and path not like '/admin%'", [dayStart]),
    one("select coalesce(sum(views), 0)::int n from page_views where bucket >= $1 and client = 'app'", [dayStart]),
    one("select coalesce(sum(calls), 0)::int n from api_stats where bucket >= $1 and route not like '/api/admin%' and route <> '/api/telemetry'", [dayStart]),
    one("select coalesce(sum(count), 0)::int n from error_events where day >= $1::date", [dayStart]),
    one("select count(*)::int n from users where created_at >= $1", [dayStart]),
    one("select coalesce(sum(seconds), 0)::int n from listening_time where day = current_date"),
    one("select count(*)::int n from users"),
    one("select count(*)::int n from sessions where expires_at > now()"),
    one("select count(*)::int n from contact_messages where status = 'new'"),
    resources(),
  ]);
  return {
    now: Date.now(),
    live: liveStats(),
    server,
    today: { pageViews, appViews, apiCalls, errors, signups, listeningSeconds },
    totals: { users, sessions, newMessages },
  };
}

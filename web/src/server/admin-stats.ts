import "server-only";
import { db, poolStats } from "./db";
import { liveStats } from "./telemetry";

export type AdminStats = {
  now: number;
  /** Sliding windows from the in-memory counters (ADR 0025). */
  live: { active5m: number; requests5m: number; errors15m: number };
  process: { uptimeSec: number; rssMb: number; heapMb: number };
  pool: { total: number; idle: number; waiting: number } | null;
  /** Since the start of the current UTC day. */
  today: { pageViews: number; apiCalls: number; errors: number; signups: number; listeningSeconds: number };
  totals: { users: number; sessions: number; newMessages: number };
};

/** Everything the live admin panel shows: in-memory counters plus today's rows (ADR 0025). */
export async function adminStats(): Promise<AdminStats> {
  const memory = process.memoryUsage();
  const dayStart = new Date(Math.floor(Date.now() / 86_400_000) * 86_400_000); // start of the UTC day
  const pool = await db();
  const one = async (sql: string, params: unknown[] = []): Promise<number> =>
    (await pool.query<{ n: number }>(sql, params)).rows[0]?.n ?? 0;
  const [pageViews, apiCalls, errors, signups, listeningSeconds, users, sessions, newMessages] = await Promise.all([
    one("select coalesce(sum(views), 0)::int n from page_views where bucket >= $1", [dayStart]),
    one("select coalesce(sum(calls), 0)::int n from api_stats where bucket >= $1", [dayStart]),
    one("select coalesce(sum(count), 0)::int n from error_events where day >= $1::date", [dayStart]),
    one("select count(*)::int n from users where created_at >= $1", [dayStart]),
    one("select coalesce(sum(seconds), 0)::int n from listening_time where day = current_date"),
    one("select count(*)::int n from users"),
    one("select count(*)::int n from sessions where expires_at > now()"),
    one("select count(*)::int n from contact_messages where status = 'new'"),
  ]);
  return {
    now: Date.now(),
    live: liveStats(),
    process: {
      uptimeSec: Math.round(process.uptime()),
      rssMb: Math.round(memory.rss / 1_048_576),
      heapMb: Math.round(memory.heapUsed / 1_048_576),
    },
    pool: poolStats(),
    today: { pageViews, apiCalls, errors, signups, listeningSeconds },
    totals: { users, sessions, newMessages },
  };
}

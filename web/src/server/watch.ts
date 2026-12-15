import "server-only";
import { alertEmail, weeklyEmail, type WeeklyNumbers } from "@/features/admin/emails";
import { planNotices, weeklyDue } from "@/features/admin/watch-rules";
import { featureTotals } from "@/features/telemetry/reports";
import { getDictionary } from "@/i18n/dictionaries";
import { adminSettings } from "./admin-settings";
import { listReciters } from "./audio";
import { adminEmails } from "./contact";
import { db } from "./db";
import { getFlags } from "./flags";
import { health } from "./health";
import { publicUrl, sendMail } from "./mail";
import { resources } from "./resources";

/** The disk is worth an e-mail from here on. */
const DISK_FULL = 0.9;
const RECHECK_MS = 45_000;
const t = () => getDictionary("ar").admin;
const pct = (n: number) => `${new Intl.NumberFormat("ar").format(Math.round(n * 100))}٪`;

/** What is wrong right now, by a stable key, with the sentence the owner reads. */
async function problems(): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  const names = t().health.names as Record<string, string>;
  for (const row of (await health(true)).rows) if (row.state === "down") found.set(`down:${row.id}`, `عطل في «${names[row.id] ?? row.id}» (${row.detail === "timeout" ? "لا يرد" : row.detail})`);
  const disk = (await resources()).disk;
  if (disk && disk.full >= DISK_FULL) found.set("disk", `قرص الخادم ممتلئ بنسبة ${pct(disk.full)}`);
  return found;
}

const describe = (key: string) => (key === "disk" ? "مساحة قرص الخادم" : ((t().health.names as Record<string, string>)[key.slice(5)] ?? key));

async function toAdmins(m: { subject: string; text: string; html: string }): Promise<boolean> {
  const sent = await Promise.all([...adminEmails()].map((to) => sendMail({ to, ...m })));
  return sent.some(Boolean);
}

/**
 * One watch pass (ADR 0026), every 15 minutes: e-mails a fault once when it is
 * confirmed by a second look, again after a day if it is still there, and once
 * when it is over; and sends the weekly report. An advisory lock keeps two
 * passes apart, and a notice is recorded only after its e-mail was accepted.
 */
export async function runWatch(now = new Date()): Promise<void> {
  const pool = await db();
  const lock = await pool.connect();
  try {
    if (!(await lock.query<{ ok: boolean }>("select pg_try_advisory_lock(727003) ok")).rows[0]?.ok) return;
    try {
      const settings = await adminSettings();
      if (settings.alerts && !(await getFlags()).maintenance) await watchFaults(now);
      if (settings.weekly) await sendWeekly(now);
    } finally {
      await lock.query("select pg_advisory_unlock(727003)");
    }
  } finally {
    lock.release();
  }
}

async function watchFaults(now: Date): Promise<void> {
  const pool = await db();
  let found = await problems();
  if (found.size) {
    // A restart or a slow second is not a fault: look again before writing to anyone.
    await new Promise((r) => setTimeout(r, RECHECK_MS));
    const again = await problems();
    found = new Map([...found].filter(([k]) => again.has(k)));
  }
  const { rows } = await pool.query<{ key: string; notified_at: Date }>("select key, notified_at from admin_notices where key not like 'weekly:%'");
  const plan = planNotices([...found.keys()], rows.map((r) => ({ key: r.key, notifiedAt: r.notified_at.getTime() })), now.getTime());
  if (!plan.fresh.length && !plan.remind.length && !plan.fixed.length) return;
  const open = plan.fresh.length || plan.remind.length ? [...found.values()] : [];
  if (!(await toAdmins(alertEmail({ open, fixed: plan.fixed.map(describe), reminder: !plan.fresh.length, base: publicUrl() })))) return;
  for (const key of [...plan.fresh, ...plan.remind])
    await pool.query("insert into admin_notices (key) values ($1) on conflict (key) do update set notified_at = now()", [key]);
  if (plan.fixed.length) await pool.query("delete from admin_notices where key = any($1)", [plan.fixed]);
}

/** The seven full days before today (UTC days, as the reports use). */
async function weeklyNumbers(now: Date): Promise<{ numbers: WeeklyNumbers; from: string; to: string }> {
  const pool = await db();
  const end = new Date(Math.floor(now.getTime() / 86_400_000) * 86_400_000);
  const start = new Date(end.getTime() - 7 * 86_400_000);
  const before = new Date(start.getTime() - 7 * 86_400_000);
  const range = [start, end];
  const one = async (sql: string, params: unknown[] = range) => (await pool.query<{ n: number | null }>(sql, params)).rows[0]?.n ?? null;
  const [views, previous, signups, users, plays, errors, newMessages, server] = await Promise.all([
    pool.query<{ path: string; client: string; n: number }>("select path, client, sum(views)::int n from page_views where bucket >= $1 and bucket < $2 and path not like '/admin%' group by 1, 2", range),
    one(
      `select sum(views)::int n from page_views where bucket >= $1 and bucket < $2 and path not like '/admin%'
          and (select min(bucket) from page_views) < $1::timestamptz + interval '1 day'`,
      [before, start],
    ),
    one("select count(*)::int n from users where created_at >= $1 and created_at < $2"),
    one("select count(*)::int n from users", []),
    pool.query<{ reciter: string; n: number }>(
      `select split_part(route, '/', 4) reciter, sum(calls)::int n from api_stats
        where bucket >= $1 and bucket < $2 and route like '/api/audio/%/:id' and route not like '/api/audio/reciters/%' and status in (200, 206)
        group by 1 order by 2 desc`,
      range,
    ),
    one("select sum(count)::int n from error_events where day >= $1::date and day < $2::date"),
    one("select count(*)::int n from contact_messages where status = 'new'", []),
    resources(),
  ]);
  const names = t().reports.featureNames as Record<string, string>;
  const sum = (client: string) => views.rows.filter((r) => r.client === client).reduce((a, r) => a + r.n, 0);
  const top = plays.rows[0]?.reciter;
  const day = new Intl.DateTimeFormat("ar", { day: "numeric", month: "long", timeZone: "UTC" });
  return {
    from: day.format(start),
    to: day.format(new Date(end.getTime() - 1)),
    numbers: {
      web: sum("web"),
      app: sum("app"),
      previous,
      signups: signups ?? 0,
      users: users ?? 0,
      features: featureTotals(views.rows).filter((f) => f.views > 0 && f.feature !== "site" && f.feature !== "account").slice(0, 4).map((f) => ({ name: names[f.feature] ?? f.feature, n: f.views })),
      plays: plays.rows.reduce((a, r) => a + r.n, 0),
      topReciter: top ? (listReciters().find((r) => r.id === top)?.nameAr ?? top) : null,
      errors: errors ?? 0,
      newMessages: newMessages ?? 0,
      diskFull: server.disk?.full ?? null,
    },
  };
}

async function sendWeekly(now: Date): Promise<void> {
  const day = weeklyDue(now);
  if (!day) return;
  const pool = await db();
  const key = `weekly:${day}`;
  if ((await pool.query("select 1 from admin_notices where key = $1", [key])).rowCount) return;
  const { numbers, from, to } = await weeklyNumbers(now);
  if (!(await toAdmins(weeklyEmail(numbers, { base: publicUrl(), from, to })))) return;
  await pool.query("insert into admin_notices (key) values ($1) on conflict do nothing", [key]);
  await pool.query("delete from admin_notices where key like 'weekly:%' and opened_at < now() - interval '60 days'");
}

/** A sample to one administrator, so they can see what arrives and that it arrives. */
export async function sendTest(kind: "alerts" | "weekly", to: string): Promise<boolean> {
  const base = publicUrl();
  if (kind === "alerts") return sendMail({ to, ...alertEmail({ open: ["عطل في «الاستماع» (هذا مثال، ولا توجد مشكلة الآن)"], fixed: [], test: true, base }) });
  const w = await weeklyNumbers(new Date());
  return sendMail({ to, ...weeklyEmail(w.numbers, { base, from: w.from, to: w.to, test: true }) });
}

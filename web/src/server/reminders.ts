import "server-only";
import { randomBytes } from "node:crypto";
import { reminderEmail } from "@/features/reminders/emails";
import { localNow, pickReminder, type ReminderFacts, type ReminderKind } from "@/features/reminders/rules";
import { addDaysTo } from "@/features/tracker/definitions";
import { pickLocale } from "./account-email";
import { db } from "./db";
import { publicUrl, sendMail } from "./mail";

/**
 * One pass of the reminder emails (ADR 0017). Safe to run often and from more
 * than one process: an advisory lock lets only one pass run at a time, and the
 * log row is written before the email is sent, so a reminder is never sent twice.
 * Only accounts with a confirmed email that did not turn reminders off are read.
 */
export async function runReminders(now = new Date()): Promise<{ checked: number; sent: number }> {
  const pool = await db();
  const lock = await pool.connect();
  try {
    const got = await lock.query<{ ok: boolean }>("select pg_try_advisory_lock(727002) ok");
    if (!got.rows[0].ok) return { checked: 0, sent: 0 };
    try {
      const { rows: users } = await pool.query<{ id: string; email: string; display_name: string; locale: string; time_zone: string | null }>(
        `select u.id, u.email, u.display_name, u.locale, s.data->'location'->>'timeZone' time_zone
           from users u left join user_state s on s.user_id = u.id and s.name = 'prayer'
          where u.email_verified_at is not null and u.reminder_emails
            and exists (select 1 from tracker_entries t where t.user_id = u.id and t.kind in ('prayer', 'khatma', 'quran_page') and t.updated_at > now() - interval '45 days')`,
      );
      let sent = 0;
      for (const u of users) {
        try {
          if (await remindOne(u, now)) sent++;
        } catch (err) {
          console.error("reminder failed", (err as Error).message);
        }
      }
      return { checked: users.length, sent };
    } finally {
      await lock.query("select pg_advisory_unlock(727002)");
    }
  } finally {
    lock.release();
  }
}

async function remindOne(u: { id: string; email: string; display_name: string; locale: string; time_zone: string | null }, now: Date): Promise<boolean> {
  const pool = await db();
  const { today, hour } = localNow(now, u.time_zone);
  const facts: ReminderFacts = { today, hour, prayerDays: [], khatma: null, sent: [] };

  const sent = await pool.query<{ kind: ReminderKind; ref: string; on: string }>(
    `select kind, ref, to_char(sent_on, 'YYYY-MM-DD') "on" from reminder_log where user_id = $1 and sent_on > $2::date - 30`,
    [u.id, today],
  );
  facts.sent = sent.rows;

  const prayers = await pool.query<{ d: string }>(
    `select distinct to_char(done_on, 'YYYY-MM-DD') d from tracker_entries where user_id = $1 and kind = 'prayer' and done_on > $2::date - 45`,
    [u.id, today],
  );
  facts.prayerDays = prayers.rows.map((r) => r.d);

  const k = await pool.query<{ current: number }>(
    `select coalesce(max(substr(period, 2)::int), 1) current from tracker_entries where user_id = $1 and kind in ('khatma', 'quran_page')`,
    [u.id],
  );
  const current = k.rows[0].current;
  const plan = await pool.query<{ ref: string; on: string }>(
    `select ref, to_char(done_on, 'YYYY-MM-DD') "on" from tracker_entries
      where user_id = $1 and kind = 'khatma' and ref like 'plan-%' and period = $2 order by done_on desc limit 1`,
    [u.id, `k${current}`],
  );
  if (plan.rows[0]) {
    const pages = await pool.query<{ n: number; days: string[] }>(
      `select count(*)::int n, coalesce(array_agg(distinct to_char(done_on, 'YYYY-MM-DD')) filter (where done_on >= $3::date), '{}') days
         from tracker_entries where user_id = $1 and kind = 'quran_page' and period = $2`,
      [u.id, `k${current}`, addDaysTo(today, -2)],
    );
    facts.khatma = { current, pagesRead: pages.rows[0].n, planDays: Number(plan.rows[0].ref.slice(5)), planSetOn: plan.rows[0].on, readDays: pages.rows[0].days };
  }

  const reminder = pickReminder(facts);
  if (!reminder) return false;
  const logged = await pool.query("insert into reminder_log (user_id, kind, ref, sent_on) values ($1, $2, $3, $4) on conflict do nothing", [u.id, reminder.kind, reminder.ref, today]);
  if (!logged.rowCount) return false;

  const token = await pool.query<{ reminder_token: string }>(
    "update users set reminder_token = coalesce(reminder_token, $2) where id = $1 returning reminder_token",
    [u.id, randomBytes(24).toString("base64url")],
  );
  const base = publicUrl();
  const locale = pickLocale(u.locale);
  const t = encodeURIComponent(token.rows[0].reminder_token);
  const mail = reminderEmail({ locale, reminder, name: u.display_name, base, unsubscribe: `${base}/${locale}/account/reminders#t=${t}` });
  return sendMail({
    to: u.email,
    ...mail,
    // One-click unsubscribe for mail apps (RFC 8058).
    headers: { "List-Unsubscribe": `<${base}/api/reminders/unsubscribe?t=${t}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  });
}

/** Turns reminders off for the account that owns this unsubscribe token. */
export async function unsubscribe(token: unknown): Promise<boolean> {
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return false;
  const r = await (await db()).query("update users set reminder_emails = false where reminder_token = $1", [token]);
  return (r.rowCount ?? 0) > 0;
}

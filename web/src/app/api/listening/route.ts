import { BUCKET_KEY, KEEP_DAYS, parseListeningValue, type ListeningData } from "@/features/audio/listening-data";
import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, rateLimited, readJson } from "@/server/http";

/** Time listened before the kept days is stored on this date and shown only in all-time totals. */
const OLD_DAY = "2000-01-01";

/** The account's listening time (ADR 0015): the last KEEP_DAYS days one by one, older time as one total. */
export const GET = withUser(async (_request, user) => {
  const { rows } = await (await db()).query<{ day: string | null; reciter: string; surah: number; seconds: number }>(
    `select case when day >= current_date - $2::int then to_char(day, 'YYYY-MM-DD') end as day, reciter, surah, sum(seconds)::int as seconds
       from listening_time where user_id = $1
      group by 1, reciter, surah`,
    [user.id, KEEP_DAYS],
  );
  const out: ListeningData = { v: 1, days: {}, old: {} };
  for (const r of rows) {
    const k = `${r.reciter}|${r.surah}`;
    const b = r.day ? (out.days[r.day] ??= {}) : out.old;
    b[k] = (b[k] ?? 0) + r.seconds;
  }
  return json(out);
});

/** Adds time; devices send only what they listened since their last send, so nothing is overwritten. */
export const POST = withUser(async (request, user) => {
  if (rateLimited(`listening:${user.id}`, 60, 15 * 60_000)) return error("rate_limited", 429);
  const body = await readJson(request, 200_000);
  if (!body) return error("invalid_data", 400);
  const data = parseListeningValue({ v: 1, days: body.days ?? {}, old: body.old ?? {} });
  const today = new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10); // allows every time zone's "today"
  const rows: [string, string, number, number][] = [];
  for (const [day, b] of Object.entries(data.days)) {
    if (day > today || day < "2020-01-01") continue;
    for (const [k, s] of Object.entries(b)) rows.push([day, ...splitKey(k), Math.round(s)]);
  }
  for (const [k, s] of Object.entries(data.old)) rows.push([OLD_DAY, ...splitKey(k), Math.round(s)]);
  const kept = rows.filter((r) => r[3] > 0);
  if (kept.length > 20_000) return error("invalid_data", 400);
  if (kept.length)
    await (await db()).query(
      `insert into listening_time (user_id, day, reciter, surah, seconds)
       select $1, d::date, r, s::smallint, n from unnest($2::text[], $3::text[], $4::int[], $5::int[]) as t(d, r, s, n)
       on conflict (user_id, day, reciter, surah) do update set seconds = listening_time.seconds + excluded.seconds`,
      [user.id, kept.map((r) => r[0]), kept.map((r) => r[1]), kept.map((r) => r[2]), kept.map((r) => r[3])],
    );
  return json({ ok: true });
});

function splitKey(k: string): [string, number] {
  if (!BUCKET_KEY.test(k)) throw new Error("bad key");
  const i = k.lastIndexOf("|");
  return [k.slice(0, i), Number(k.slice(i + 1))];
}

/** Deletes the account's listening time (the "clear" button in the tracker). */
export const DELETE = withUser(async (_request, user) => {
  await (await db()).query("delete from listening_time where user_id = $1", [user.id]);
  return json({ ok: true });
});

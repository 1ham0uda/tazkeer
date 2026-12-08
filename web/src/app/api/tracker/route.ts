import { MAX_BATCH, MAX_ENTRIES, parseEntry, parseKey, type Entry } from "@/features/tracker/definitions";
import { db, withTransaction } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, readJson } from "@/server/http";

/** Tracker record of the signed-in account (ADR 0008). `account` lets a browser tell whose copy it holds. */
export const GET = withUser(async (_request, user) => {
  const { rows } = await (await db()).query<Entry>(
    `select kind, ref, period, to_char(done_on, 'YYYY-MM-DD') as "on" from tracker_entries where user_id = $1`,
    [user.id],
  );
  return json({ entries: rows, account: user.id });
});

export const POST = withUser(async (request, user) => {
  const body = await readJson(request);
  const ops = Array.isArray(body?.ops) ? body.ops : null;
  if (!ops || ops.length > MAX_BATCH) return error("invalid_ops", 400);
  const parsed: ({ put: Entry } | { del: Entry })[] = [];
  for (const op of ops as Record<string, unknown>[]) {
    if (op?.put) {
      const e = parseEntry(op.put);
      if (!e) return error("invalid_entry", 400);
      parsed.push({ put: e });
    } else if (typeof op?.del === "string") {
      const e = parseKey(op.del);
      if (!e) return error("invalid_entry", 400);
      parsed.push({ del: e });
    } else return error("invalid_ops", 400);
  }
  const tooMany = await withTransaction(async (c) => {
    for (const op of parsed) {
      if ("put" in op) {
        const e = op.put;
        await c.query(
          `insert into tracker_entries (user_id, kind, ref, period, done_on) values ($1, $2, $3, $4, $5)
           on conflict (user_id, kind, ref, period) do update set done_on = excluded.done_on, updated_at = now()`,
          [user.id, e.kind, e.ref, e.period, e.on],
        );
      } else {
        const e = op.del;
        await c.query("delete from tracker_entries where user_id = $1 and kind = $2 and ref = $3 and period = $4", [user.id, e.kind, e.ref, e.period]);
      }
    }
    const { rows } = await c.query<{ n: number }>("select count(*)::int n from tracker_entries where user_id = $1", [user.id]);
    if (rows[0].n > MAX_ENTRIES) throw new Error("too_many");
    return false;
  }).catch((err: Error) => {
    if (err.message === "too_many") return true;
    throw err;
  });
  if (tooMany) return error("too_many", 409);
  return json({ ok: true });
});

/** Erases the account copy of the tracker (not used by the site; kept for the mobile app and support). */
export const DELETE = withUser(async (_request, user) => {
  await (await db()).query("delete from tracker_entries where user_id = $1", [user.id]);
  return json({ ok: true });
});

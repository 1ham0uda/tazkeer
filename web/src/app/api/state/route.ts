import { mergeSettings, parseSettings, type Settings } from "@/features/sync/settings";
import { isStateName, KEEP_COUNT_DAYS, parseState } from "@/features/sync/state";
import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, readJson } from "@/server/http";

/** Per-user state documents (ADR 0010): GET ?name=…, PUT { name, data, updatedAt }. */
export const GET = withUser(async (request, user) => {
  const name = new URL(request.url).searchParams.get("name");
  if (!isStateName(name)) return error("invalid_name", 400);
  const { rows } = await (await db()).query<{ data: unknown; updated_at: Date }>("select data, updated_at from user_state where user_id = $1 and name = $2", [user.id, name]);
  return json(rows[0] ? { data: rows[0].data, updatedAt: rows[0].updated_at.getTime() } : { data: null, updatedAt: 0 });
});

export const PUT = withUser(async (request, user) => {
  const body = await readJson(request);
  const name = body?.name;
  const updatedAt = body?.updatedAt;
  if (!isStateName(name)) return error("invalid_name", 400);
  if (!Number.isInteger(updatedAt) || (updatedAt as number) <= 0) return error("invalid_time", 400);
  const data = parseState(name, body?.data);
  if (data === null) return error("invalid_data", 400);
  const pool = await db();
  if (name === "settings") {
    // Merged field by field under a row lock, so two devices never undo each other's changes (ADR 0015).
    const client = await pool.connect();
    try {
      await client.query("begin");
      const cur = await client.query<{ data: unknown }>("select data from user_state where user_id = $1 and name = 'settings' for update", [user.id]);
      const merged = mergeSettings(parseSettings(cur.rows[0]?.data) ?? {}, data as Settings);
      const saved = await client.query<{ updated_at: Date }>(
        `insert into user_state (user_id, name, data, updated_at) values ($1, 'settings', $2, now())
         on conflict (user_id, name) do update set data = excluded.data, updated_at = excluded.updated_at returning updated_at`,
        [user.id, JSON.stringify(merged)],
      );
      await client.query("commit");
      return json({ ok: true, data: merged, updatedAt: saved.rows[0].updated_at.getTime() });
    } catch (err) {
      await client.query("rollback").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }
  // Newer write wins; an older one is ignored and the stored copy returned.
  const { rows } = await pool.query<{ data: unknown; updated_at: Date }>(
    `insert into user_state (user_id, name, data, updated_at) values ($1, $2, $3, to_timestamp($4 / 1000.0))
     on conflict (user_id, name) do update set data = excluded.data, updated_at = excluded.updated_at
       where user_state.updated_at < excluded.updated_at
     returning data, updated_at`,
    [user.id, name, JSON.stringify(data), updatedAt],
  );
  if (name.startsWith("counts:"))
    await pool.query("delete from user_state where user_id = $1 and name like 'counts:%' and name < $2", [user.id, `counts:${new Date(Date.now() - KEEP_COUNT_DAYS * 86_400_000).toISOString().slice(0, 10)}`]);
  if (rows[0]) return json({ ok: true, updatedAt: rows[0].updated_at.getTime() });
  const current = await pool.query<{ data: unknown; updated_at: Date }>("select data, updated_at from user_state where user_id = $1 and name = $2", [user.id, name]);
  return json({ ok: false, data: current.rows[0].data, updatedAt: current.rows[0].updated_at.getTime() });
});

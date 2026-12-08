import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, readJson } from "@/server/http";
import { parsePlace } from "@/server/validate";

const MAX_BOOKMARKS = 1000;

export const GET = withUser(async (_request, user) => {
  const { rows } = await (await db()).query(
    `select surah, ayah, page, created_at as "createdAt" from quran_bookmarks where user_id = $1 order by created_at desc`,
    [user.id],
  );
  return json({ bookmarks: rows });
});

export const POST = withUser(async (request, user) => {
  const place = parsePlace(await readJson(request));
  if (!place) return error("invalid_place", 400);
  const pool = await db();
  const { rows } = await pool.query<{ n: number }>("select count(*)::int n from quran_bookmarks where user_id = $1", [user.id]);
  if (rows[0].n >= MAX_BOOKMARKS) return error("too_many", 409);
  await pool.query(
    "insert into quran_bookmarks (user_id, surah, ayah, page) values ($1, $2, $3, $4) on conflict (user_id, surah, ayah) do nothing",
    [user.id, place.surah, place.ayah, place.page],
  );
  return json({ ok: true }, 201);
});

export const DELETE = withUser(async (request, user) => {
  const body = await readJson(request);
  const surah = body?.surah, ayah = body?.ayah;
  if (!Number.isInteger(surah) || !Number.isInteger(ayah)) return error("invalid_place", 400);
  await (await db()).query("delete from quran_bookmarks where user_id = $1 and surah = $2 and ayah = $3", [user.id, surah, ayah]);
  return json({ ok: true });
});

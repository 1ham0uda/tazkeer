import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, readJson } from "@/server/http";
import { parsePlace } from "@/server/validate";

export const GET = withUser(async (_request, user) => {
  const { rows } = await (await db()).query(
    `select surah, ayah, page, updated_at as "updatedAt" from reading_positions where user_id = $1`,
    [user.id],
  );
  return json({ position: rows[0] ?? null });
});

export const PUT = withUser(async (request, user) => {
  const place = parsePlace(await readJson(request));
  if (!place) return error("invalid_place", 400);
  await (await db()).query(
    `insert into reading_positions (user_id, surah, ayah, page) values ($1, $2, $3, $4)
     on conflict (user_id) do update set surah = excluded.surah, ayah = excluded.ayah, page = excluded.page, updated_at = now()`,
    [user.id, place.surah, place.ayah, place.page],
  );
  return json({ ok: true });
});

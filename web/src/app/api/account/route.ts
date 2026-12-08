import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, readJson } from "@/server/http";
import { normalizeName } from "@/server/validate";
import { verifyPassword } from "@/server/password";
import { clearCookies } from "@/server/session";

/** Deletes the account and everything stored with it (sessions, bookmarks, reading place cascade). */
export const DELETE = withUser(async (request, user) => {
  const body = await readJson(request);
  const password = typeof body?.password === "string" ? body.password : "";
  const pool = await db();
  const { rows } = await pool.query<{ password_hash: string }>("select password_hash from users where id = $1", [user.id]);
  if (!rows[0] || !(await verifyPassword(password, rows[0].password_hash))) return error("invalid_credentials", 403); // 403, not 401: the session is valid, only the password is wrong
  await pool.query("delete from users where id = $1", [user.id]);
  await clearCookies();
  return json({ ok: true });
});

/** Changes the display name. */
export const PATCH = withUser(async (request, user) => {
  const body = await readJson(request);
  const name = normalizeName(body?.name);
  if (!name) return error("invalid_name", 400);
  await (await db()).query("update users set display_name = $2 where id = $1", [user.id, name]);
  return json({ ok: true, displayName: name });
});

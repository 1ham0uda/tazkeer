import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, rateLimited, readJson } from "@/server/http";
import { hashPassword, verifyPassword } from "@/server/password";
import { endOtherSessions } from "@/server/session";
import { validPassword } from "@/server/validate";

/** Changes the password after checking the current one; signs out every other device. */
export const POST = withUser(async (request, user) => {
  if (rateLimited(`password:${user.id}`, 5, 15 * 60_000)) return error("rate_limited", 429);
  const body = await readJson(request);
  const current = typeof body?.current === "string" ? body.current : "";
  const next = body?.next;
  if (!validPassword(next)) return error("invalid_password", 400);
  const pool = await db();
  const { rows } = await pool.query<{ password_hash: string }>("select password_hash from users where id = $1", [user.id]);
  if (!rows[0] || !(await verifyPassword(current, rows[0].password_hash))) return error("invalid_credentials", 403); // 403, not 401: the session is valid, only the password is wrong
  await pool.query("update users set password_hash = $2 where id = $1", [user.id, await hashPassword(next)]);
  await endOtherSessions(user.id);
  return json({ ok: true });
});

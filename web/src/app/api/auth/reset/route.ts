import { consumeToken } from "@/server/account-email";
import { db } from "@/server/db";
import { withErrors } from "@/server/guard";
import { clientIp, error, isAppClient, json, rateLimited, readJson } from "@/server/http";
import { hashPassword } from "@/server/password";
import { createSession } from "@/server/session";
import { validPassword } from "@/server/validate";

/** Sets a new password from an emailed link, signs out every device, then signs in here (ADR 0014). */
export const POST = withErrors(async (request) => {
  if (rateLimited(`reset:${clientIp(request)}`, 10, 15 * 60_000)) return error("rate_limited", 429);
  const body = await readJson(request);
  if (!validPassword(body?.password)) return error("invalid_password", 400);
  const user = await consumeToken(body?.token, "reset");
  if (!user) return error("invalid_token", 400);
  const pool = await db();
  // Following the emailed link also proves the address belongs to this person.
  await pool.query("update users set password_hash = $2, email_verified_at = coalesce(email_verified_at, now()), last_login_at = now() where id = $1", [
    user.id,
    await hashPassword(body!.password as string),
  ]);
  await pool.query("delete from sessions where user_id = $1", [user.id]);
  await pool.query("delete from email_tokens where user_id = $1 and purpose = 'reset'", [user.id]);
  const token = await createSession(user.id, { app: isAppClient(request) });
  return json(token ? { ok: true, token } : { ok: true });
});

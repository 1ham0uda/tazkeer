import { db } from "@/server/db";
import { withErrors } from "@/server/guard";
import { clientIp, error, json, rateLimited, readJson } from "@/server/http";
import { dummyHash, verifyPassword } from "@/server/password";
import { createSession } from "@/server/session";
import { normalizeEmail } from "@/server/validate";

export const POST = withErrors(async (request) => {
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  if (rateLimited(`login:${clientIp(request)}`, 20) || (email && rateLimited(`login:${email}`, 10))) return error("rate_limited", 429);
  if (!email || !password || password.length > 200) return error("invalid_credentials", 401);
  const pool = await db();
  const { rows } = await pool.query<{ id: string; display_name: string; password_hash: string }>(
    "select id, display_name, password_hash from users where email = $1",
    [email],
  );
  const user = rows[0];
  const ok = await verifyPassword(password, user?.password_hash ?? (await dummyHash()));
  if (!user || !ok) return error("invalid_credentials", 401);
  await pool.query("update users set last_login_at = now() where id = $1", [user.id]);
  await createSession(user.id);
  return json({ email, displayName: user.display_name });
});

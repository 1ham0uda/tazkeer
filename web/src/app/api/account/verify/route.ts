import { pickLocale, sendAccountEmail } from "@/server/account-email";
import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, rateLimited, readJson } from "@/server/http";

/** Sends (again) the code that confirms the signed-in user's email (ADR 0014). */
export const POST = withUser(async (request, user) => {
  const body = await readJson(request);
  const { rows } = await (await db()).query<{ verified: boolean }>("select email_verified_at is not null verified from users where id = $1", [user.id]);
  if (rows[0]?.verified) return json({ ok: true, verified: true });
  if (rateLimited(`verify-send:${user.id}`, 3, 60 * 60_000)) return error("rate_limited", 429);
  if (!(await sendAccountEmail(user, "verify", pickLocale(body?.locale)))) return error("mail_failed", 502);
  return json({ ok: true });
});

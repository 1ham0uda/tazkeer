import { consumeCode } from "@/server/account-email";
import { db } from "@/server/db";
import { withErrors } from "@/server/guard";
import { clientIp, error, json, rateLimited, readJson } from "@/server/http";

/** Confirms the account email with the emailed code (ADR 0014). Works without being signed in. */
export const POST = withErrors(async (request) => {
  if (rateLimited(`verify:${clientIp(request)}`, 20, 15 * 60_000)) return error("rate_limited", 429);
  const body = await readJson(request);
  const user = await consumeCode(body?.email, body?.code, "verify");
  if (!user) return error("invalid_code", 400);
  await (await db()).query("update users set email_verified_at = coalesce(email_verified_at, now()) where id = $1", [user.id]);
  return json({ ok: true });
});

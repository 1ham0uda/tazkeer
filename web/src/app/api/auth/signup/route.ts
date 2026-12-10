import { pickLocale, sendAccountEmail } from "@/server/account-email";
import { db } from "@/server/db";
import { withErrors } from "@/server/guard";
import { clientIp, error, isAppClient, json, rateLimited, readJson } from "@/server/http";
import { hashPassword } from "@/server/password";
import { createSession } from "@/server/session";
import { normalizeEmail, normalizeName, validPassword } from "@/server/validate";

export const POST = withErrors(async (request) => {
  if (rateLimited(`signup:${clientIp(request)}`, 5, 60 * 60_000)) return error("rate_limited", 429);
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  const name = normalizeName(body?.name);
  if (!email) return error("invalid_email", 400);
  if (!name) return error("invalid_name", 400);
  if (!validPassword(body?.password)) return error("invalid_password", 400);
  const hash = await hashPassword(body.password as string);
  const { rows } = await (await db()).query<{ id: string }>(
    "insert into users (email, display_name, password_hash, last_login_at, locale) values ($1, $2, $3, now(), $4) on conflict (email) do nothing returning id",
    [email, name, hash, pickLocale(body?.locale)],
  );
  if (!rows[0]) return error("email_taken", 409);
  const token = await createSession(rows[0].id, { app: isAppClient(request) });
  // The account works at once; the confirmation link is sent in the background (ADR 0014).
  void sendAccountEmail({ id: rows[0].id, email, displayName: name }, "verify", pickLocale(body?.locale)).catch((err) =>
    console.error("verify email failed", (err as Error).message),
  );
  return json(token ? { email, displayName: name, token } : { email, displayName: name }, 201);
});

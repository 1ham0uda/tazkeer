import { pickLocale, sendAccountEmail } from "@/server/account-email";
import { db } from "@/server/db";
import { withErrors } from "@/server/guard";
import { clientIp, error, isAppClient, json, rateLimited, readJson } from "@/server/http";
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
  const { rows } = await pool.query<{ id: string; display_name: string; password_hash: string; disabled: boolean; needs_link: boolean }>(
    `select id, display_name, password_hash, disabled_at is not null disabled,
            email_verified_at is null and not exists (
              select 1 from email_tokens t where t.user_id = users.id and t.purpose = 'verify' and t.expires_at > now()
            ) needs_link
       from users where email = $1`,
    [email],
  );
  const user = rows[0];
  const ok = await verifyPassword(password, user?.password_hash ?? (await dummyHash()));
  if (!user || !ok) return error("invalid_credentials", 401);
  // Only after the password checks, so this never confirms that an address exists.
  if (user.disabled) return error("account_disabled", 403);
  // The language of the last sign-in is the language of later emails (ADR 0017).
  await pool.query("update users set last_login_at = now(), locale = $2 where id = $1", [user.id, pickLocale(body?.locale)]);
  const token = await createSession(user.id, { app: isAppClient(request) });
  // Accounts made before email existed, or whose link expired, get a confirmation link without asking (ADR 0014).
  if (user.needs_link)
    void sendAccountEmail({ id: user.id, email, displayName: user.display_name }, "verify", pickLocale(body?.locale)).catch((err) =>
      console.error("verify email failed", (err as Error).message),
    );
  return json(token ? { email, displayName: user.display_name, token } : { email, displayName: user.display_name });
});

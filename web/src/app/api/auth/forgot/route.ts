import { pickLocale, sendAccountEmail } from "@/server/account-email";
import { db } from "@/server/db";
import { withErrors } from "@/server/guard";
import { clientIp, error, json, rateLimited, readJson } from "@/server/http";
import { normalizeEmail } from "@/server/validate";

/**
 * Emails a password-reset link (ADR 0014). The answer is the same whether or
 * not the address has an account, and the email is sent after the answer, so
 * neither the reply nor its timing reveals who is registered.
 */
export const POST = withErrors(async (request) => {
  const body = await readJson(request);
  const email = normalizeEmail(body?.email);
  if (!email) return error("invalid_email", 400);
  if (rateLimited(`forgot:${clientIp(request)}`, 10, 60 * 60_000) || rateLimited(`forgot:${email}`, 3, 60 * 60_000)) return error("rate_limited", 429);
  const { rows } = await (await db()).query<{ id: string; display_name: string }>("select id, display_name from users where email = $1", [email]);
  const user = rows[0];
  if (user) {
    void sendAccountEmail({ id: user.id, email, displayName: user.display_name }, "reset", pickLocale(body?.locale)).catch((err) =>
      console.error("reset email failed", (err as Error).message),
    );
  }
  return json({ ok: true });
});

import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { accountEmail, emailLink, TOKEN_HOURS, type EmailPurpose } from "@/features/account/emails";
import { isLocale, type Locale } from "@/i18n/config";
import { db } from "./db";
import { publicUrl, sendMail } from "./mail";

const hashToken = (token: string) => createHash("sha256").update(token).digest();

export const pickLocale = (value: unknown): Locale => (typeof value === "string" && isLocale(value) ? value : "ar");

/** Replaces any earlier link of the same kind, stores only the token's hash, and emails the link. */
export async function sendAccountEmail(user: { id: string; email: string; displayName: string }, purpose: EmailPurpose, locale: Locale): Promise<boolean> {
  const token = randomBytes(32).toString("base64url");
  const pool = await db();
  await pool.query("delete from email_tokens where (user_id = $1 and purpose = $2) or expires_at < now()", [user.id, purpose]);
  await pool.query(
    "insert into email_tokens (token_hash, user_id, purpose, email, expires_at) values ($1, $2, $3, $4, now() + make_interval(hours => $5))",
    [hashToken(token), user.id, purpose, user.email, TOKEN_HOURS[purpose]],
  );
  const base = publicUrl();
  const mail = accountEmail({ locale, purpose, name: user.displayName, link: emailLink(base, locale, purpose, token), base });
  return sendMail({ to: user.email, ...mail });
}

/** Uses a link token once. Returns the user only if the token is unexpired and the account email has not changed since. */
export async function consumeToken(token: unknown, purpose: EmailPurpose): Promise<{ id: string; email: string } | null> {
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return null;
  const { rows } = await (await db()).query<{ id: string; email: string }>(
    `with used as (delete from email_tokens where token_hash = $1 and purpose = $2 returning user_id, email, expires_at)
     select u.id, u.email from used join users u on u.id = used.user_id where used.expires_at > now() and u.email = used.email`,
    [hashToken(token), purpose],
  );
  return rows[0] ?? null;
}

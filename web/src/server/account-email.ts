import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { accountEmail, CODE_MINUTES, MAX_ATTEMPTS, normalizeCode, type EmailPurpose } from "@/features/account/emails";
import { isLocale, type Locale } from "@/i18n/config";
import { db } from "./db";
import { publicUrl, sendMail } from "./mail";
import { normalizeEmail } from "./validate";

/** The code is bound to the account and purpose, so equal codes of two people never collide. */
const hashCode = (userId: string, purpose: EmailPurpose, code: string) => createHash("sha256").update(`${userId}:${purpose}:${code}`).digest();

export const pickLocale = (value: unknown): Locale => (typeof value === "string" && isLocale(value) ? value : "ar");

/** Replaces any earlier code of the same kind, stores only its hash, and emails it. */
export async function sendAccountEmail(user: { id: string; email: string; displayName: string }, purpose: EmailPurpose, locale: Locale): Promise<boolean> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const pool = await db();
  await pool.query("delete from email_tokens where (user_id = $1 and purpose = $2) or expires_at < now()", [user.id, purpose]);
  await pool.query(
    "insert into email_tokens (token_hash, user_id, purpose, email, expires_at) values ($1, $2, $3, $4, now() + make_interval(mins => $5))",
    [hashCode(user.id, purpose, code), user.id, purpose, user.email, CODE_MINUTES[purpose]],
  );
  const mail = accountEmail({ locale, purpose, name: user.displayName, code, base: publicUrl() });
  return sendMail({ to: user.email, ...mail });
}

/**
 * Checks an emailed code once. Every guess is counted first, atomically; after
 * MAX_ATTEMPTS wrong guesses the code is deleted and a new one must be asked for.
 * A code works only while the account still has the address it was sent to.
 */
export async function consumeCode(emailInput: unknown, codeInput: unknown, purpose: EmailPurpose): Promise<{ id: string; email: string } | null> {
  const email = normalizeEmail(emailInput);
  const code = normalizeCode(codeInput);
  if (!email || !code) return null;
  const pool = await db();
  const { rows } = await pool.query<{ token_hash: Buffer; attempts: number; user_id: string }>(
    `update email_tokens t set attempts = t.attempts + 1
       from users u
      where u.email = $1 and t.user_id = u.id and t.purpose = $2 and t.email = u.email and t.expires_at > now()
      returning t.token_hash, t.attempts, t.user_id`,
    [email, purpose],
  );
  const row = rows[0];
  if (!row) return null;
  const ok = timingSafeEqual(row.token_hash, hashCode(row.user_id, purpose, code)) && row.attempts <= MAX_ATTEMPTS;
  if (ok || row.attempts >= MAX_ATTEMPTS) await pool.query("delete from email_tokens where token_hash = $1", [row.token_hash]);
  return ok ? { id: row.user_id, email } : null;
}

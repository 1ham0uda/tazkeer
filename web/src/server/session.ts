import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";

export const SESSION_COOKIE = "tz_session";
/** Non-secret "probably signed in" hint readable by page scripts (see features/account/client.ts). */
export const AUTH_HINT_COOKIE = "tz_auth";
const SESSION_DAYS = 30;

export type SessionUser = { id: string; email: string; displayName: string };

const hashToken = (token: string) => createHash("sha256").update(token).digest();

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  const pool = await db();
  await pool.query("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [hashToken(token), userId, expires]);
  // Opportunistic cleanup of this user's expired sessions.
  await pool.query("delete from sessions where user_id = $1 and expires_at < now()", [userId]);
  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", expires });
  jar.set(AUTH_HINT_COOKIE, "1", { httpOnly: false, secure, sameSite: "lax", path: "/", expires });
}

export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const pool = await db();
  const { rows } = await pool.query<{ id: string; email: string; display_name: string }>(
    "select u.id, u.email, u.display_name from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()",
    [hashToken(token)],
  );
  return rows[0] ? { id: rows[0].id, email: rows[0].email, displayName: rows[0].display_name } : null;
}

/** Removes every session of a user (used after account deletion). */
export async function clearCookies(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(AUTH_HINT_COOKIE);
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await (await db()).query("delete from sessions where token_hash = $1", [hashToken(token)]);
  jar.delete(SESSION_COOKIE);
  jar.delete(AUTH_HINT_COOKIE);
}

/** Ends every session of the user except the one making this request (after a password change). */
export async function endOtherSessions(userId: string): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  await (await db()).query("delete from sessions where user_id = $1 and token_hash <> $2", [userId, hashToken(token)]);
}

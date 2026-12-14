import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db } from "./db";

export const SESSION_COOKIE = "tz_session";
/** Non-secret "probably signed in" hint readable by page scripts (see features/account/client.ts). */
export const AUTH_HINT_COOKIE = "tz_auth";
const SESSION_DAYS = 30;
/** App sessions (stage M4): a bearer token kept in the phone's secure storage, renewed while in use. */
const APP_SESSION_DAYS = 90;
export const APP_CLIENT_HEADER = "x-tazkeer-client";

export type SessionUser = { id: string; email: string; displayName: string };

const hashToken = (token: string) => createHash("sha256").update(token).digest();

/**
 * The app's bearer token, only on requests that say they come from the app
 * (no Origin header and the app client header; see isAppClient in http.ts).
 */
async function appToken(): Promise<string | null> {
  const h = await headers();
  if (h.get(APP_CLIENT_HEADER) !== "app" || h.get("origin")) return null;
  const m = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(h.get("authorization") ?? "");
  return m ? m[1] : null;
}

/** The session token of this request: the app's bearer token, or else the browser cookie. */
async function requestToken(): Promise<string | null> {
  const app = await appToken();
  if (app) return app;
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  return cookie && cookie.length <= 100 ? cookie : null;
}

/**
 * Starts a session. Browsers get the cookie; the app (`app: true`) gets the
 * token back to keep in secure storage, and no cookie is set.
 */
export async function createSession(userId: string, opts: { app?: boolean } = {}): Promise<string | null> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + (opts.app ? APP_SESSION_DAYS : SESSION_DAYS) * 86_400_000);
  const pool = await db();
  await pool.query("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [hashToken(token), userId, expires]);
  // Opportunistic cleanup of this user's expired sessions.
  await pool.query("delete from sessions where user_id = $1 and expires_at < now()", [userId]);
  if (opts.app) return token;
  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", expires });
  jar.set(AUTH_HINT_COOKIE, "1", { httpOnly: false, secure, sameSite: "lax", path: "/", expires });
  return null;
}

export async function currentUser(): Promise<SessionUser | null> {
  const app = await appToken();
  const token = app ?? (await requestToken());
  if (!token) return null;
  const pool = await db();
  const { rows } = await pool.query<{ id: string; email: string; display_name: string; disabled: boolean; renew: boolean }>(
    `select u.id, u.email, u.display_name, u.disabled_at is not null disabled,
            s.expires_at < now() + interval '${APP_SESSION_DAYS / 2} days' renew
       from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  if (!rows[0]) return null;
  // A disabled account loses every session at once, wherever it is signed in.
  if (rows[0].disabled) {
    await pool.query("delete from sessions where user_id = $1", [rows[0].id]);
    return null;
  }
  // An app session in use is renewed once half its time has passed.
  if (app && rows[0].renew)
    await pool.query(`update sessions set expires_at = now() + interval '${APP_SESSION_DAYS} days' where token_hash = $1`, [hashToken(token)]);
  return { id: rows[0].id, email: rows[0].email, displayName: rows[0].display_name };
}

/** Removes every session of a user (used after account deletion). */
export async function clearCookies(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(AUTH_HINT_COOKIE);
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = await requestToken();
  if (token) await (await db()).query("delete from sessions where token_hash = $1", [hashToken(token)]);
  jar.delete(SESSION_COOKIE);
  jar.delete(AUTH_HINT_COOKIE);
}

/** Ends every session of the user except the one making this request (after a password change). */
export async function endOtherSessions(userId: string): Promise<void> {
  const token = (await requestToken()) ?? "";
  await (await db()).query("delete from sessions where user_id = $1 and token_hash <> $2", [userId, hashToken(token)]);
}

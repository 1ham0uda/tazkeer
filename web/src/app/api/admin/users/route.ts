import { adminEmails, isUuid, withAdmin } from "@/server/contact";
import { logAudit } from "@/server/audit";
import { db } from "@/server/db";
import { error, json, readJson } from "@/server/http";

type UserRow = {
  id: string;
  email: string;
  display_name: string;
  created_at: string;
  verified: boolean;
  disabled: boolean;
  sessions: number;
};

type AdminUser = { id: string; email: string; displayName: string; createdAt: string; verified: boolean; disabled: boolean; sessions: number };

/**
 * Account search for the admin page: e-mail, name, join date, verification,
 * disabled state and live session count. Addresses are shown here because
 * managing an account is impossible without them; the reports never are.
 */
export const GET = withAdmin(async (request) => {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  const pool = await db();
  const { rows } = await pool.query<UserRow>(
    `select u.id, u.email, u.display_name, u.created_at,
            u.email_verified_at is not null verified,
            u.disabled_at is not null disabled,
            count(s.token_hash) filter (where s.expires_at > now())::int sessions
       from users u left join sessions s on s.user_id = u.id
      where $1 = '' or u.email ilike '%' || $1 || '%' or u.display_name ilike '%' || $1 || '%'
      group by u.id order by u.created_at desc limit 20`,
    [q],
  );
  return json({
    users: rows.map((r) => ({
      id: r.id,
      email: r.email,
      displayName: r.display_name,
      createdAt: r.created_at,
      verified: r.verified,
      disabled: r.disabled,
      sessions: r.sessions,
    })) satisfies AdminUser[],
  });
});

/**
 * One account action: `{ id, action: "disable" | "enable" | "logout" }`.
 * Disabling ends the account's sessions and blocks new sign-ins; logging out
 * only ends the sessions. Every action is written to the audit log.
 */
export const PATCH = withAdmin(async (request, user) => {
  const body = await readJson(request);
  const id = body?.id;
  const action = body?.action;
  if (!isUuid(id)) return error("not_found", 404);
  if (action !== "disable" && action !== "enable" && action !== "logout") return error("invalid_action", 400);
  // No self-lockout, and no disabling an account that can reopen the site.
  if (action === "disable" && (id === user.id || adminEmails().has((await accountEmail(id)) ?? ""))) return error("forbidden", 403);

  const pool = await db();
  if (action === "disable") {
    await pool.query("update users set disabled_at = now() where id = $1", [id]);
    await pool.query("delete from sessions where user_id = $1", [id]);
  } else if (action === "enable") {
    await pool.query("update users set disabled_at = null where id = $1", [id]);
  } else {
    const { rowCount } = await pool.query("delete from sessions where user_id = $1", [id]);
    if (!rowCount) return error("not_found", 404);
  }
  await logAudit(user.id, `user_${action}`, id, null);
  return json({ ok: true });
});

/** The e-mail behind an id, or null when the account does not exist. */
async function accountEmail(id: string): Promise<string | null> {
  const { rows } = await (await db()).query<{ email: string }>("select email from users where id = $1", [id]);
  return rows[0]?.email ?? null;
}

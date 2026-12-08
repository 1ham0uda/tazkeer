import { db } from "@/server/db";
import { withErrors } from "@/server/guard";
import { clientIp, error, json, rateLimited, readJson } from "@/server/http";
import { parseContact } from "@/server/contact";
import { currentUser } from "@/server/session";

/** Most unanswered messages kept at once; past it the form asks people to try later (flood guard). */
const MAX_NEW = 2000;

/**
 * Contact form (ADR 0013). Stores what the person typed, the page they wrote about,
 * and their account if signed in. No IP address or browser details are stored; the
 * IP is used only for the in-memory rate limit.
 */
export const POST = withErrors(async (request) => {
  const body = await readJson(request);
  // Honeypot: a field people never see. Bots that fill it get a normal-looking answer.
  if (typeof body?.website === "string" && body.website !== "") return json({ ok: true });
  const parsed = parseContact(body);
  if (!parsed.ok) return error(parsed.error, 400);
  const user = await currentUser();
  const key = user ? `contact:u:${user.id}` : `contact:${clientIp(request)}`;
  if (rateLimited(key, 5, 60 * 60_000)) return error("rate_limited", 429);
  const pool = await db();
  const { rows } = await pool.query<{ n: number }>("select count(*)::int n from contact_messages where status = 'new'");
  if (rows[0].n >= MAX_NEW) return error("busy", 503);
  const m = parsed.value;
  await pool.query(
    "insert into contact_messages (user_id, kind, email, name, body, page, locale) values ($1, $2, $3, $4, $5, $6, $7)",
    [user?.id ?? null, m.kind, m.email, m.name, m.body, m.page, m.locale],
  );
  return json({ ok: true, account: !!user });
});

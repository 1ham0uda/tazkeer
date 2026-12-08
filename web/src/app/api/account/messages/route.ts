import { cleanBody, isUuid, messagesOf } from "@/server/contact";
import { withTransaction } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, rateLimited, readJson } from "@/server/http";

/** The signed-in person's own messages and the replies to them. Reading them clears the "new reply" mark. */
export const GET = withUser(async (_request, user) => {
  const messages = await messagesOf(user.id);
  if (messages.some((m) => m.unread)) {
    await withTransaction((c) => c.query("update contact_messages set user_unread = false where user_id = $1 and user_unread", [user.id]));
  }
  return json({ messages });
});

/** Adds a reply from the person to one of their own messages; a closed ticket opens again. */
export const POST = withUser(async (request, user) => {
  const body = await readJson(request);
  const id = body?.id;
  const text = cleanBody(body?.body);
  if (!isUuid(id)) return error("not_found", 404);
  if (!text) return error("invalid_body", 400);
  if (rateLimited(`contact-reply:${user.id}`, 20, 60 * 60_000)) return error("rate_limited", 429);
  const found = await withTransaction(async (c) => {
    const { rowCount } = await c.query(
      "update contact_messages set status = case when status = 'closed' then 'open' else status end, closed_at = null, updated_at = now() where id = $1 and user_id = $2",
      [id, user.id],
    );
    if (!rowCount) return false;
    await c.query("insert into contact_replies (message_id, author, body) values ($1, 'user', $2)", [id, text]);
    return true;
  });
  return found ? json({ ok: true }) : error("not_found", 404);
});

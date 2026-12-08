import { isStatus } from "@/features/contact/definitions";
import { cleanBody, isUuid, withAdmin } from "@/server/contact";
import { db, withTransaction } from "@/server/db";
import { error, json, readJson } from "@/server/http";

/** Changes a ticket's status. */
export const PATCH = withAdmin(async (request, _user, { params }) => {
  const { id } = await params;
  const body = await readJson(request);
  if (!isUuid(id)) return error("not_found", 404);
  if (!isStatus(body?.status)) return error("invalid_status", 400);
  const { rowCount } = await (await db()).query(
    "update contact_messages set status = $2, closed_at = case when $2 = 'closed' then now() else null end, updated_at = now() where id = $1",
    [id, body.status],
  );
  return rowCount ? json({ ok: true }) : error("not_found", 404);
});

/** Adds a team reply. A signed-in sender sees it in their account; the ticket moves to "open". */
export const POST = withAdmin(async (request, _user, { params }) => {
  const { id } = await params;
  const body = await readJson(request);
  const text = cleanBody(body?.body);
  if (!isUuid(id)) return error("not_found", 404);
  if (!text) return error("invalid_body", 400);
  const found = await withTransaction(async (c) => {
    const { rowCount } = await c.query(
      "update contact_messages set status = case when status = 'new' then 'open' else status end, user_unread = user_id is not null, updated_at = now() where id = $1",
      [id],
    );
    if (!rowCount) return false;
    await c.query("insert into contact_replies (message_id, author, body) values ($1, 'team', $2)", [id, text]);
    return true;
  });
  return found ? json({ ok: true }) : error("not_found", 404);
});

/** Deletes a ticket and its replies for good. */
export const DELETE = withAdmin(async (_request, _user, { params }) => {
  const { id } = await params;
  if (!isUuid(id)) return error("not_found", 404);
  const { rowCount } = await (await db()).query("delete from contact_messages where id = $1", [id]);
  return rowCount ? json({ ok: true }) : error("not_found", 404);
});

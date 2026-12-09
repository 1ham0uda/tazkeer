import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { error, json, readJson } from "@/server/http";

/** Turns reminder emails on or off for the signed-in account (ADR 0017). */
export const PUT = withUser(async (request, user) => {
  const body = await readJson(request);
  if (typeof body?.on !== "boolean") return error("invalid", 400);
  await (await db()).query("update users set reminder_emails = $2 where id = $1", [user.id, body.on]);
  return json({ ok: true, reminders: body.on });
});

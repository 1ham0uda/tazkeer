import { isAdmin } from "@/server/contact";
import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { json } from "@/server/http";

export const GET = withUser(async (_request, user) => {
  const { rows } = await (await db()).query<{ n: number; verified: boolean; reminders: boolean }>(
    `select (select count(*)::int from contact_messages where user_id = $1 and user_unread) n,
            (select email_verified_at is not null from users where id = $1) verified,
            (select reminder_emails from users where id = $1) reminders`,
    [user.id],
  );
  return json({ email: user.email, displayName: user.displayName, admin: isAdmin(user), unreadReplies: rows[0].n, verified: rows[0].verified === true, reminders: rows[0].reminders !== false });
});

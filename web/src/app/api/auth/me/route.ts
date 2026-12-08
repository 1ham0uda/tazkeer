import { isAdmin } from "@/server/contact";
import { db } from "@/server/db";
import { withUser } from "@/server/guard";
import { json } from "@/server/http";

export const GET = withUser(async (_request, user) => {
  const { rows } = await (await db()).query<{ n: number }>(
    "select count(*)::int n from contact_messages where user_id = $1 and user_unread",
    [user.id],
  );
  return json({ email: user.email, displayName: user.displayName, admin: isAdmin(user), unreadReplies: rows[0].n });
});

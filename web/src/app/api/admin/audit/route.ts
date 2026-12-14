import { withAdmin } from "@/server/contact";
import { db } from "@/server/db";
import { json } from "@/server/http";

type AuditRow = { at: string; action: string; target: string | null; detail: string | null; actor: string | null };

/** The last 50 admin actions: who changed which flag or account, and when. */
export const GET = withAdmin(async () => {
  const { rows } = await (await db()).query<AuditRow>(
    `select a.at, a.action, a.target, a.detail, u.email actor
       from audit_log a left join users u on u.id = a.actor
      order by a.at desc limit 50`,
  );
  return json({ rows });
});

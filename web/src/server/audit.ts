import { db } from "./db";

/**
 * Admin action log (owner instruction «كمل», 14 December 2026): who did what
 * to which account or flag, and when. Free text is length-capped, and a failed
 * insert never fails the action itself — the log is a side channel.
 */
export async function logAudit(actor: string | null, action: string, target: string | null, detail: string | null): Promise<void> {
  try {
    const pool = await db();
    await pool.query("insert into audit_log (actor, action, target, detail) values ($1, $2, $3, $4)", [
      actor,
      action.slice(0, 40),
      target?.slice(0, 100) ?? null,
      detail?.slice(0, 200) ?? null,
    ]);
  } catch (err) {
    console.error("audit log failed", (err as Error).message);
  }
}

import { timingSafeEqual } from "node:crypto";
import { error, json } from "@/server/http";
import { runReminders } from "@/server/reminders";

/**
 * Internal: one reminder pass, called hourly by src/instrumentation.ts inside
 * the same process. The key is random per process start and never leaves it,
 * so this route answers 404 to everyone else.
 */
export async function POST(request: Request): Promise<Response> {
  const key = process.env.TAZKEER_CRON_KEY ?? "";
  const given = request.headers.get("x-tazkeer-cron") ?? "";
  if (!key || given.length !== key.length || !timingSafeEqual(Buffer.from(given), Buffer.from(key))) return error("not_found", 404);
  try {
    return json(await runReminders());
  } catch (err) {
    console.error("reminders failed", (err as Error).message);
    return error("server", 500);
  }
}

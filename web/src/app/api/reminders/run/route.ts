import { isCronCall } from "@/server/cron-key";
import { error, json } from "@/server/http";
import { runReminders } from "@/server/reminders";

/**
 * Internal: one reminder pass, called hourly by src/instrumentation.ts inside
 * the same process. The key is random per process start and never leaves it,
 * so this route answers 404 to everyone else.
 */
export async function POST(request: Request): Promise<Response> {
  if (!isCronCall(request)) return error("not_found", 404);
  try {
    return json(await runReminders());
  } catch (err) {
    console.error("reminders failed", (err as Error).message);
    return error("server", 500);
  }
}

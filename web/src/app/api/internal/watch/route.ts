import { isCronCall } from "@/server/cron-key";
import { error, json } from "@/server/http";
import { runWatch } from "@/server/watch";

/** Internal: one watch pass (ADR 0026), called by src/instrumentation.ts; 404 to everyone else. */
export async function POST(request: Request): Promise<Response> {
  if (!isCronCall(request)) return error("not_found", 404);
  try {
    await runWatch();
    return json({ ok: true });
  } catch (err) {
    console.error("watch failed", (err as Error).message);
    return error("server", 500);
  }
}

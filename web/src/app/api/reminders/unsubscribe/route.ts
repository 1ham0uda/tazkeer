import { clientIp, error, json, rateLimited } from "@/server/http";
import { unsubscribe } from "@/server/reminders";
import { withTrack } from "@/server/telemetry";

/**
 * Turns reminder emails off (ADR 0017). Used by the page linked in each email
 * and by mail apps' one-click unsubscribe (RFC 8058), which post from no origin,
 * so there is no same-origin check: the token alone allows this one change.
 */
export const POST = withTrack(async (request: Request): Promise<Response> => {
  if (rateLimited(`unsub:${clientIp(request)}`, 20, 60 * 60_000)) return error("rate_limited", 429);
  try {
    let token = new URL(request.url).searchParams.get("t");
    if (!token && request.headers.get("content-type")?.includes("application/json")) {
      const body = (await request.json().catch(() => null)) as { t?: unknown } | null;
      token = typeof body?.t === "string" ? body.t : null;
    }
    return (await unsubscribe(token)) ? json({ ok: true }) : error("invalid_token", 400);
  } catch (err) {
    console.error("unsubscribe failed", (err as Error).message);
    return error("server", 500);
  }
});

import { isAutomated } from "@/features/telemetry/bots";
import { error, isAppClient, json, rateLimited, readJson, sameOrigin } from "@/server/http";
import { recordError, recordPageView, recordPresence } from "@/server/telemetry";

/**
 * The anonymous usage beacon (ADR 0025, 0026): the page path and the locale, a
 * "still open" beat with the tab's own throwaway number, or a browser error.
 * Nothing identifying the visitor is kept — no IP address, no user agent, no
 * cookie, no account. Search engines are left out of the visits. One rate
 * limit for the whole site. The phone app sends only the name of the section.
 */
export async function POST(request: Request): Promise<Response> {
  const app = isAppClient(request);
  if (!app && !sameOrigin(request)) return error("origin", 403);
  const body = await readJson(request, 4_000);
  if (!body) return error("invalid_data", 400);
  if (rateLimited("telemetry", 3_000, 60_000)) return json({ ok: true });
  if (app) {
    const section = typeof body.path === "string" ? /^\/[a-z-]{1,30}/.exec(body.path)?.[0] : undefined;
    if (!section) return error("invalid_data", 400);
    recordPresence(body.tab, section, "app");
    if (body.beat !== true) recordPageView(section, body.locale, "app");
    return json({ ok: true });
  }
  const err = body.error;
  if (err !== null && typeof err === "object") {
    recordError("client", body.path, (err as { message?: unknown }).message);
    return json({ ok: true });
  }
  if (isAutomated(request.headers.get("user-agent"))) return json({ ok: true });
  recordPresence(body.tab, body.path);
  if (body.beat !== true) recordPageView(body.path, body.locale);
  return json({ ok: true });
}

import { isAutomated } from "@/features/telemetry/bots";
import { withErrors } from "@/server/guard";
import { error, json, rateLimited, readJson } from "@/server/http";
import { recordError, recordPageView, recordPresence } from "@/server/telemetry";

/**
 * The anonymous usage beacon (ADR 0025): the page path and the locale, a
 * "still open" beat with the tab's own throwaway number, or a browser error.
 * Nothing identifying the visitor is kept — no IP address, no user agent, no
 * cookie, no account. Search engines are left out of the visits. One rate
 * limit for the whole site.
 */
export const POST = withErrors(async (request) => {
  const body = await readJson(request, 4_000);
  if (!body) return error("invalid_data", 400);
  if (rateLimited("telemetry", 3_000, 60_000)) return json({ ok: true });
  const err = body.error;
  if (err !== null && typeof err === "object") {
    recordError("client", body.path, (err as { message?: unknown }).message);
    return json({ ok: true });
  }
  if (isAutomated(request.headers.get("user-agent"))) return json({ ok: true });
  recordPresence(body.tab, body.path);
  if (body.beat !== true) recordPageView(body.path, body.locale);
  return json({ ok: true });
});

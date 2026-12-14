import { withErrors } from "@/server/guard";
import { error, json, rateLimited, readJson } from "@/server/http";
import { recordError, recordPageView } from "@/server/telemetry";

/**
 * The anonymous usage beacon (ADR 0025): the page path and the locale, or a
 * browser error message. Nothing identifies the visitor — no IP address, no
 * user agent, no cookie, no account. One rate limit for the whole site.
 */
export const POST = withErrors(async (request) => {
  const body = await readJson(request, 4_000);
  if (!body) return error("invalid_data", 400);
  if (rateLimited("telemetry", 120, 60_000)) return json({ ok: true });
  const err = body.error;
  if (err !== null && typeof err === "object") {
    recordError("client", body.path, (err as { message?: unknown }).message);
    return json({ ok: true });
  }
  recordPageView(body.path, body.locale);
  return json({ ok: true });
});

import { withErrors } from "@/server/guard";
import { clientIp, error, json, rateLimited, readJson } from "@/server/http";
import { searchSite } from "@/server/site-search";

/** POST so the query never appears in a URL or proxy log; nothing about it is logged or stored. */
export const POST = withErrors(async (request) => {
  if (rateLimited(`site-search:${clientIp(request)}`, 40, 60_000)) return error("rate", 429);
  const body = await readJson(request);
  const q = typeof body?.q === "string" ? body.q.slice(0, 200) : "";
  return json(searchSite(q, body?.lang === "en"));
});

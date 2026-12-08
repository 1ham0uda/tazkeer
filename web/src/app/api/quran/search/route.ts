import { quranSearchAvailable, searchQuran } from "@/features/quran/search";
import { withErrors } from "@/server/guard";
import { clientIp, error, json, rateLimited, readJson } from "@/server/http";

/** POST so the query never appears in a URL or proxy log; nothing about it is logged or stored. */
export const POST = withErrors(async (request) => {
  if (!quranSearchAvailable()) return error("unavailable", 404);
  if (rateLimited(`quran-search:${clientIp(request)}`, 60, 60_000)) return error("rate", 429);
  const body = await readJson(request);
  const q = typeof body?.q === "string" ? body.q.slice(0, 200) : "";
  const page = Number.isInteger(body?.page) && (body!.page as number) >= 0 && (body!.page as number) < 300 ? (body!.page as number) : 0;
  const surah = Number.isInteger(body?.surah) && (body!.surah as number) >= 1 && (body!.surah as number) <= 114 ? (body!.surah as number) : undefined;
  return json(searchQuran(q, { english: body?.lang === "en", page, surah }));
});

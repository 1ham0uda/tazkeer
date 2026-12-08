import { hadithAvailable } from "@/features/hadith/content";
import { BOOK_SLUGS } from "@/features/hadith/ids";
import { searchHadith } from "@/features/hadith/search";
import { withErrors } from "@/server/guard";
import { clientIp, error, json, rateLimited, readJson } from "@/server/http";

/**
 * POST so the query never appears in a URL or in proxy access logs.
 * Nothing about the query is logged or stored (AGENTS.md §5).
 */
export const POST = withErrors(async (request) => {
  if (!hadithAvailable()) return error("unavailable", 404);
  if (rateLimited(`hadith-search:${clientIp(request)}`, 60, 60_000)) return error("rate", 429);
  const body = await readJson(request);
  const q = typeof body?.q === "string" ? body.q.slice(0, 200) : "";
  const book = typeof body?.book === "string" && (BOOK_SLUGS as readonly string[]).includes(body.book) ? body.book : undefined;
  const page = Number.isInteger(body?.page) && (body!.page as number) >= 0 && (body!.page as number) < 500 ? (body!.page as number) : 0;
  const english = body?.lang === "en";
  return json(searchHadith(q, { book, english, page }));
});

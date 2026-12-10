import { notFound, permanentRedirect } from "next/navigation";
import { quranAvailable, surahHref } from "@/features/quran/content";
import { isLocale } from "@/i18n/config";

type Params = Promise<{ locale: string; surah: string }>;

export const dynamic = "force-dynamic";

/**
 * The Quran is read by page only, like a printed Mushaf (owner decision,
 * 2026-12-10). /quran/<surah> stays as an address and moves, permanently, to
 * the page where the surah begins, so old links and search results still work.
 */
export default async function SurahToPage({ params }: { params: Params }) {
  const { locale, surah } = await params;
  const n = Number(surah);
  if (!isLocale(locale) || !quranAvailable() || !Number.isInteger(n) || n < 1 || n > 114 || String(n) !== surah) notFound();
  permanentRedirect(surahHref(locale, n));
}

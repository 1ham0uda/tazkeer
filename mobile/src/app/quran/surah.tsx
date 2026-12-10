// The Quran is read by page only (owner decision, 10 December 2026): the
// scrolling surah view is gone. Old links to /quran/surah?n=… open the page
// reader at the surah's first page.
import { Redirect, useLocalSearchParams } from "expo-router";
import { loadSurah } from "@/content/quran";

export default function SurahRedirect() {
  const { n } = useLocalSearchParams<{ n?: string }>();
  const s = Number(n);
  const page = Number.isInteger(s) && s >= 1 && s <= 114 ? loadSurah(s).ayahs[0].p : 1;
  return <Redirect href={{ pathname: "/quran/read", params: { page: String(page) } }} />;
}

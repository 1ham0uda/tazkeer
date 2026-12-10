// The Quran is read by page, like a printed Mushaf: every way into a surah
// opens the page reader at the surah's first page (or at an ayah's page).
import { router } from "expo-router";
import { loadSurah } from "@/content/quran";

export function openSurah(n: number, ayah?: number, how: "push" | "replace" = "push") {
  const a = loadSurah(n).ayahs[(ayah ?? 1) - 1] ?? loadSurah(n).ayahs[0];
  const params = { page: String(a.p), ...(ayah ? { s: String(n), a: String(ayah) } : {}) };
  router[how]({ pathname: "/quran/read", params });
}

import { listReciters, loadAudioIndex, reciterSurahSeconds } from "@/server/audio";
import { withTrack } from "@/server/telemetry";

/**
 * Reciters available on this server (ADR 0012), for the website's player and the app.
 * `surahSeconds` (length of each surah), `bytes` (size of the whole Quran) and `source` are used by the app's listening screens.
 */
export const GET = withTrack(() => {
  const reciters = listReciters().map((r) => ({
    id: r.id,
    nameAr: r.nameAr,
    nameEn: r.nameEn,
    style: r.style,
    riwayaReviewed: r.riwayaReviewed,
    missing: r.missing,
    surahSeconds: reciterSurahSeconds(r.id),
    bytes: r.bytes,
  }));
  const s = loadAudioIndex()?.source;
  const source = s ? { name: s.name, terms: s.terms } : null;
  return Response.json({ reciters, source }, { headers: { "Cache-Control": "no-cache" } });
});

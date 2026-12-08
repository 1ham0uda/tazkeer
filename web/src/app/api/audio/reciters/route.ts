import { listReciters } from "@/server/audio";

/** Reciters available on this server, for the player (ADR 0012). */
export function GET() {
  const reciters = listReciters().map((r) => ({
    id: r.id,
    nameAr: r.nameAr,
    nameEn: r.nameEn,
    style: r.style,
    riwayaReviewed: r.riwayaReviewed,
    missing: r.missing,
  }));
  return Response.json({ reciters }, { headers: { "Cache-Control": "public, max-age=300" } });
}

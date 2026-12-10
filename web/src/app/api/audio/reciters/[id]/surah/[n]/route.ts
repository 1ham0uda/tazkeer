import { NextResponse } from "next/server";
import { reciterSurahFiles } from "@/server/audio";

/** Files, sizes and sha256 for one surah with one reciter, for downloads in the app (ADR 0019). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const surah = /^\d{1,3}$/.test(n) ? Number(n) : 0;
  const files = reciterSurahFiles(id, surah);
  if (!files) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ reciter: id, surah, files }, { headers: { "Cache-Control": "public, max-age=3600" } });
}

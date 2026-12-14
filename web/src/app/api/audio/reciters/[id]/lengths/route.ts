import { NextResponse } from "next/server";
import { reciterAyahMs } from "@/server/audio";
import { withTrack } from "@/server/telemetry";

/** Real length of every ayah file of one reciter, in ms (see reciterAyahMs). */
export const GET = withTrack(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const ms = reciterAyahMs(id);
  if (!ms) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ ms }, { headers: { "Cache-Control": "public, max-age=3600" } });
});

import { readFile } from "node:fs/promises";
import path from "node:path";
import { isPackFile, parsePackManifest, type PackManifest } from "@tazkeer/core/hadith/pack";
import { hadithAvailable } from "@/features/hadith/content";
import { clientIp, error, rateLimited } from "@/server/http";
import { withTrack } from "@/server/telemetry";

/**
 * The hadith download pack for the mobile app (ADR 0019): the website's own
 * export files, served unchanged. Only manifest.json and files listed in it
 * are served; the app checks each file's sha256 against the manifest.
 * Nothing about the request is stored.
 */
const dir = path.join(process.cwd(), "content", "hadith");
let manifest: { raw: Buffer; parsed: PackManifest } | null = null;

async function loadManifest() {
  if (!manifest) {
    const raw = await readFile(path.join(dir, "manifest.json"));
    const parsed = parsePackManifest(JSON.parse(raw.toString("utf8")));
    if (!parsed) throw new Error("hadith manifest is not valid");
    manifest = { raw, parsed };
  }
  return manifest;
}

const type = (file: string) => (file.endsWith(".json") ? "application/json; charset=utf-8" : "text/plain; charset=utf-8");

export const GET = withTrack(async (request: Request, ctx: { params: Promise<{ path: string[] }> }): Promise<Response> => {
  try {
    if (!hadithAvailable()) return error("unavailable", 404);
    // A whole book is about 100 files; this only stops runaway clients.
    if (rateLimited(`hadith-pack:${clientIp(request)}`, 3000, 15 * 60_000)) return error("rate", 429);
    const file = (await ctx.params).path.join("/");
    const m = await loadManifest();
    if (!isPackFile(m.parsed, file)) return error("not_found", 404);
    const body = file === "manifest.json" ? m.raw : await readFile(path.join(dir, file));
    return new Response(new Uint8Array(body), {
      headers: {
        "content-type": type(file),
        // The manifest can change with a new export; files are checked against it.
        "cache-control": file === "manifest.json" ? "public, max-age=300" : "public, max-age=86400",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (err) {
    console.error("hadith pack error", (err as Error).message);
    return error("server", 500);
  }
});

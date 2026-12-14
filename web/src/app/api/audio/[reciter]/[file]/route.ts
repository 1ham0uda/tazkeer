import { createReadStream, statSync } from "node:fs";
import { Readable } from "node:stream";
import { ayahFile, parseRange } from "@/server/audio";
import { withTrack } from "@/server/telemetry";

type Params = Promise<{ reciter: string; file: string }>;

/**
 * One ayah of recitation audio, served from this server's copy (ADR 0012).
 * Supports byte ranges for seeking; nothing about the request is stored.
 */
export const GET = withTrack(async (request: Request, { params }: { params: Params }) => {
  const { reciter, file } = await params;
  const m = /^(\d{1,4})\.mp3$/.exec(file);
  const p = m ? ayahFile(reciter, Number(m[1])) : null;
  if (!p) return new Response("Not found", { status: 404 });

  let size: number, mtime: number;
  try {
    const st = statSync(p);
    size = st.size;
    mtime = st.mtimeMs;
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const etag = `"${size.toString(36)}-${Math.floor(mtime).toString(36)}"`;
  const headers: Record<string, string> = {
    "Content-Type": "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=2592000",
    ETag: etag,
  };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });

  const range = parseRange(request.headers.get("range"), size);
  if (range === "bad") return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
  const { start, end } = range ?? { start: 0, end: size - 1 };
  const body = Readable.toWeb(createReadStream(p, { start, end })) as ReadableStream;
  return new Response(body, {
    status: range ? 206 : 200,
    headers: {
      ...headers,
      "Content-Length": String(end - start + 1),
      ...(range ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
    },
  });
});

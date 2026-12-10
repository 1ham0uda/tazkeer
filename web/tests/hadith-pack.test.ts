import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { bookFiles, bookSearchFiles, chapterOf, isPackFile, packVersion, parsePackManifest, type BookInfo } from "@tazkeer/core/hadith/pack";

vi.mock("server-only", () => ({}));

const sha = "a".repeat(64);
const synthetic = {
  exportedAt: "2026-01-01T00:00:00Z",
  hadith: { edition: { edition_id: "TEST_TEXT_DO_NOT_SHIP", source_version: "x", source_url: "x", scholarly_status: "not_started" }, originalSource: { name: "x", url: "x" }, bookCount: 1, hadithCount: 1 },
  files: { "index.json": sha, "test/10.json": sha, "test/2.json": sha, "other/1.json": sha, "search/test.ar.txt": sha },
};

describe("hadith pack", () => {
  it("accepts a valid manifest and rejects bad ones", () => {
    expect(parsePackManifest(synthetic)).not.toBeNull();
    expect(parsePackManifest(null)).toBeNull();
    expect(parsePackManifest({ ...synthetic, files: { ...synthetic.files, "index.json": "nope" } })).toBeNull();
    expect(parsePackManifest({ ...synthetic, files: { ...synthetic.files, "../x": sha } })).toBeNull();
    const noIndex: Record<string, string> = { ...synthetic.files };
    delete noIndex["index.json"];
    expect(parsePackManifest({ ...synthetic, files: noIndex })).toBeNull();
    expect(packVersion(parsePackManifest(synthetic)!)).toBe("TEST_TEXT_DO_NOT_SHIP@2026-01-01T00:00:00Z");
  });

  it("lists a book's files in chapter order, without search files", () => {
    const m = parsePackManifest(synthetic)!;
    expect(bookFiles(m, "test")).toEqual(["index.json", "test/2.json", "test/10.json"]);
    expect(bookFiles(m, "missing")).toEqual([]);
    expect(bookSearchFiles(m, "test")).toEqual(["search/test.ar.txt"]);
  });

  it("serves only the manifest and listed files", () => {
    expect(isPackFile(synthetic, "manifest.json")).toBe(true);
    expect(isPackFile(synthetic, "test/2.json")).toBe(true);
    expect(isPackFile(synthetic, "test/3.json")).toBe(false);
    expect(isPackFile(synthetic, "constructor")).toBe(false);
    expect(isPackFile(synthetic, "../manifest.json")).toBe(false);
  });

  it("finds the chapter holding a number", () => {
    const book = { chapters: [{ i: 1, first: 1, last: 7 }, { i: 2, first: 8, last: 20 }] } as BookInfo;
    expect(chapterOf(book, 8)?.i).toBe(2);
    expect(chapterOf(book, 21)).toBeNull();
  });
});

const dir = path.join(process.cwd(), "content", "hadith");
describe.skipIf(!existsSync(path.join(dir, "manifest.json")))("hadith pack route (real export)", () => {
  it("serves listed files byte for byte and refuses others", async () => {
    const { GET } = await import("@/app/api/packs/hadith/[...path]/route");
    const get = (p: string) => GET(new Request(`http://x/api/packs/hadith/${p}`), { params: Promise.resolve({ path: p.split("/") }) });
    const m = parsePackManifest(JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8")))!;
    const res = await get("bukhari/1.json");
    expect(res.status).toBe(200);
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(m.files["bukhari/1.json"]);
    expect((await get("manifest.json")).status).toBe(200);
    expect((await get("bukhari/99999.json")).status).toBe(404);
    expect((await get("../../package.json")).status).toBe(404);
    // Every book's file list is complete: one file per chapter in index.json.
    const index = JSON.parse(readFileSync(path.join(dir, "index.json"), "utf8")) as { books: BookInfo[] };
    for (const b of index.books) expect(bookFiles(m, b.slug).length).toBe(b.chapters.length + 1);
  });
});

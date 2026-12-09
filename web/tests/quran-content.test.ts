import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { PAGE_COUNT, juzStartPages, loadPages } from "@/features/quran/content";
import counts from "@tazkeer/core/quran/ayah-counts.json";

// Runs only where the git-ignored export exists (scripts/export_web_content.py).
const dir = new URL("../content/quran/", import.meta.url);
const present = existsSync(new URL("manifest.json", dir));

describe.skipIf(!present)("exported Quran content", () => {
  const read = (rel: string) => readFileSync(new URL(rel, dir));
  const manifest = present ? JSON.parse(read("manifest.json").toString("utf8")) : null;

  it("matches the file checksums recorded at export", () => {
    for (const [rel, sha] of Object.entries(manifest.files as Record<string, string>)) {
      expect(createHash("sha256").update(read(rel)).digest("hex"), rel).toBe(sha);
    }
  });

  it("reassembles to the recorded text checksum (6,236 ayahs)", () => {
    const texts: string[] = [];
    for (let n = 1; n <= 114; n++) {
      const surah = JSON.parse(read(`surah/${String(n).padStart(3, "0")}.json`).toString("utf8"));
      for (const a of surah.ayahs) texts.push(a.text);
    }
    expect(texts.length).toBe(6236);
    expect(createHash("sha256").update(texts.join("\n"), "utf8").digest("hex")).toBe(manifest.quran.textSha256);
  });

  it("carries the Tanzil notice in every file", () => {
    for (let n = 1; n <= 114; n++) {
      const surah = JSON.parse(read(`surah/${String(n).padStart(3, "0")}.json`).toString("utf8"));
      expect(surah.notice).toBe(manifest.quran.notice);
    }
    expect(manifest.quran.notice).toContain("CHANGING IT IS NOT ALLOWED");
  });

  it("groups every ayah into the 604 Madani pages, in order, without changing it", () => {
    const pages = loadPages();
    expect(pages.length).toBe(PAGE_COUNT);
    const seen: string[] = [];
    pages.forEach((page, i) => {
      expect(page.p).toBe(i + 1);
      for (const seg of page.segments) for (const a of seg.ayahs) seen.push(`${seg.surah}:${a.n}`);
    });
    expect(seen.length).toBe(6236);
    expect(new Set(seen).size).toBe(6236);
    expect(pages[0].segments[0]).toMatchObject({ surah: 1, startsSurah: true });
    expect(pages[1].segments[0].ayahs[0].n).toBe(1);
    expect(pages[603].segments.at(-1)?.surah).toBe(114);
  });

  it("lists 30 juz starting on increasing pages", () => {
    const juz = juzStartPages();
    expect(juz.map((j) => j.juz)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(juz.every((j, i) => i === 0 || j.page > juz[i - 1].page)).toBe(true);
  });

  it("agrees with the committed ayah counts used to validate bookmarks", () => {
    const list = JSON.parse(read("surahs.json").toString("utf8")).surahs as { ayahs: number }[];
    expect(list.map((s) => s.ayahs)).toEqual(counts.ayahCounts);
  });
});

// QuranEnc translation and tafsir (ADR 0011), where the export exists.
const notesDir = new URL("../content/quran-notes/", import.meta.url);
const notesPresent = existsSync(new URL("manifest.json", notesDir));

describe.skipIf(!present || !notesPresent)("exported translation and tafsir", () => {
  const manifest = notesPresent ? JSON.parse(readFileSync(new URL("manifest.json", notesDir), "utf8")) : null;

  it("matches the recorded checksums and covers every ayah of every surah", () => {
    for (const [rel, sha] of Object.entries(manifest.files as Record<string, string>)) {
      expect(createHash("sha256").update(readFileSync(new URL(rel, notesDir))).digest("hex"), rel).toBe(sha);
    }
    let total = 0;
    for (let n = 1; n <= 114; n++) {
      const notes = JSON.parse(readFileSync(new URL(`surah/${String(n).padStart(3, "0")}.json`, notesDir), "utf8")).ayahs;
      const surah = JSON.parse(readFileSync(new URL(`surah/${String(n).padStart(3, "0")}.json`, dir), "utf8")).ayahs;
      expect(notes.map((a: { n: number }) => a.n)).toEqual(surah.map((a: { n: number }) => a.n));
      for (const a of notes) expect(a.en.length > 0 && a.tafsir.length > 0).toBe(true);
      total += notes.length;
    }
    expect(total).toBe(6236);
    expect(manifest.decision).toContain("0011");
  });
});

const searchDir = new URL("../content/quran-search/", import.meta.url);
describe.skipIf(!present || !notesPresent || !existsSync(new URL("manifest.json", searchDir)))("Quran search", () => {
  it("indexes every ayah once and folds English exactly as the site does", async () => {
    const { foldForSearch } = await import("@/lib/search-fold");
    const ar = readFileSync(new URL("ar.txt", searchDir), "utf8").split("\n");
    const en = readFileSync(new URL("en.txt", searchDir), "utf8").split("\n");
    expect(ar.length).toBe(6237); // trailing newline
    let i = 0;
    for (let n = 1; n <= 114; n++)
      for (const a of JSON.parse(readFileSync(new URL(`surah/${String(n).padStart(3, "0")}.json`, notesDir), "utf8")).ayahs) expect(en[i++], `${n}:${a.n}`).toBe(foldForSearch(a.en));
    expect(readFileSync(new URL("TANZIL-NOTICE.txt", searchDir), "utf8")).toContain("CHANGING IT IS NOT ALLOWED");
  });

  it("finds ayahs by typed Arabic despite Uthmani spelling, and shows the Uthmani text", async () => {
    const { searchQuran } = await import("@/features/quran/search");
    const r = searchQuran("الصلاة", { english: false, page: 0 });
    expect(r.total).toBeGreaterThan(50);
    const first = r.hits[0];
    expect(first.text).toBe(JSON.parse(readFileSync(new URL(`surah/${String(first.s).padStart(3, "0")}.json`, dir), "utf8")).ayahs[first.a - 1].text);
    expect(searchQuran("الحمد لله رب العالمين", { english: false, page: 0 }).hits[0]).toMatchObject({ s: 1, a: 2 });
    expect(searchQuran("x", { english: true, page: 0 }).total).toBe(0);
  });
});

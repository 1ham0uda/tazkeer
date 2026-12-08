import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { PART_SIZE, loadBooks, loadChapter, locate, partCount, parsePositive, type BookInfo } from "@/features/hadith/content";
import { BOOK_SLUGS, hadithId } from "@/features/hadith/ids";
import { parseEntry } from "@/features/tracker/definitions";

const book: BookInfo = {
  slug: "test",
  ar: "TEST_TEXT_DO_NOT_SHIP",
  en: "TEST_TEXT_DO_NOT_SHIP",
  authorAr: "",
  authorEn: "",
  count: 130,
  chapters: [
    { i: 1, ar: "", en: "", count: 7, first: 1, last: 7 },
    { i: 2, ar: "", en: "", count: 123, first: 8, last: 130 },
  ],
};

describe("hadith navigation", () => {
  it("finds the chapter and page that hold a number", () => {
    expect(locate(book, 1)).toEqual({ chapter: 1, part: 1 });
    expect(locate(book, 7)).toEqual({ chapter: 1, part: 1 });
    expect(locate(book, 8)).toEqual({ chapter: 2, part: 1 });
    expect(locate(book, 8 + PART_SIZE)).toEqual({ chapter: 2, part: 2 });
    expect(locate(book, 130)).toEqual({ chapter: 2, part: Math.ceil(123 / PART_SIZE) });
    expect(locate(book, 131)).toBeNull();
    expect(locate(book, 0)).toBeNull();
  });

  it("counts pages and parses route numbers strictly", () => {
    expect(partCount(1)).toBe(1);
    expect(partCount(PART_SIZE)).toBe(1);
    expect(partCount(PART_SIZE + 1)).toBe(2);
    expect(parsePositive("12")).toBe(12);
    for (const bad of ["0", "-1", "01", "1.5", "1e2", "", "x"]) expect(parsePositive(bad)).toBeNull();
  });

  it("builds tracker IDs the tracker accepts", () => {
    for (const slug of BOOK_SLUGS) {
      expect(parseEntry({ kind: "hadith", ref: hadithId(slug, 7563), period: "", on: "2026-12-08" })).not.toBeNull();
    }
  });
});

// Runs only where the git-ignored export exists (scripts/export_web_sections.py).
const dir = new URL("../content/hadith/", import.meta.url);
const present = existsSync(new URL("manifest.json", dir));

describe.skipIf(!present)("exported hadith content", () => {
  const read = (rel: string) => readFileSync(new URL(rel, dir));
  const manifest = present ? JSON.parse(read("manifest.json").toString("utf8")) : null;

  it("matches the file checksums recorded at export", () => {
    for (const [rel, sha] of Object.entries(manifest.files as Record<string, string>)) {
      expect(createHash("sha256").update(read(rel)).digest("hex"), rel).toBe(sha);
    }
  });

  it("numbers every collection 1..N without gaps, chapter by chapter", () => {
    const books = loadBooks();
    expect(books.map((b) => b.slug)).toEqual([...BOOK_SLUGS]);
    let total = 0;
    const texts: string[] = [];
    for (const b of books) {
      let next = 1;
      for (const c of b.chapters) {
        const hadiths = loadChapter(b.slug, c.i);
        expect(hadiths.length).toBe(c.count);
        expect(hadiths[0].n).toBe(c.first);
        for (const h of hadiths) {
          expect(h.n).toBe(next++);
          expect(h.ar.length).toBeGreaterThan(0);
          texts.push(h.ar);
        }
      }
      expect(next - 1).toBe(b.count);
      total += b.count;
    }
    expect(total).toBe(34178);
    expect(createHash("sha256").update(texts.join("\n"), "utf8").digest("hex")).toBe(manifest.hadith.textSha256);
  });

  it("is published under the recorded owner decision, without gradings, and not marked reviewed", () => {
    expect(manifest.decision).toContain("0009");
    expect(manifest.hadith.gradings).toBeNull();
    expect(manifest.hadith.edition.source_terms_status).toBe("owner_override_publish");
    expect(manifest.hadith.edition.scholarly_status).toBe("not_started");
  });
});

describe("search helpers", () => {
  it("finds a folded word in text that carries diacritics, without changing it", async () => {
    const { excerpt, foldForSearch, locateInOriginal } = await import("@/lib/search-fold");
    // Synthetic Arabic letters, not religious text.
    const text = "أَلِفٌ بَاءٌ تَاءٌ ثَاءٌ";
    const at = locateInOriginal(text, foldForSearch("تاء"));
    expect(at).not.toBeNull();
    expect(text.slice(at![0], at![1])).toBe("تَاءٌ");
    const alif = locateInOriginal(text, foldForSearch("الف"))!;
    expect(text.slice(alif[0], alif[1])).toBe("أَلِفٌ");
    expect(locateInOriginal("TEST_TEXT_DO_NOT_SHIP (x)", "(x)")).toEqual([22, 25]);
    expect(locateInOriginal(text, "زاي")).toBeNull();
    const ex = excerpt(text, at, 4, 2);
    expect(text.includes(ex.text)).toBe(true);
    expect(ex.text.slice(ex.hl![0], ex.hl![1])).toBe("تَاءٌ");
  });
});

describe.skipIf(!present)("hadith search", () => {
  it("has a search index folded exactly as the site folds queries", async () => {
    const { foldForSearch } = await import("@/lib/search-fold");
    for (const b of loadBooks()) {
      const ar = readFileSync(new URL(`search/${b.slug}.ar.txt`, dir), "utf8").split("\n");
      const en = readFileSync(new URL(`search/${b.slug}.en.txt`, dir), "utf8").split("\n");
      expect(ar.length).toBe(b.count + 1); // trailing newline
      for (const c of b.chapters)
        for (const h of loadChapter(b.slug, c.i)) {
          expect(ar[h.n - 1], `${b.slug}:${h.n} ar`).toBe(foldForSearch(h.ar));
          expect(en[h.n - 1], `${b.slug}:${h.n} en`).toBe(foldForSearch(`${h.nr ?? ""} ${h.en ?? ""}`));
        }
    }
  });


  it("finds a hadith by Arabic words without diacritics and quotes the original text", async () => {
    const { searchHadith } = await import("@/features/hadith/search");
    const first = loadChapter("bukhari", 1)[0];
    // Two words taken from the exported text itself, folded for the query.
    const { foldForSearch } = await import("@/lib/search-fold");
    const words = foldForSearch(first.ar).split(" ").filter((w) => w.length > 4).slice(0, 2).join(" ");
    const result = searchHadith(words, { book: "bukhari", english: false, page: 0 });
    expect(result.total).toBeGreaterThan(0);
    const hit = result.hits.find((h) => h.n === first.n)!;
    expect(hit).toBeDefined();
    expect(first.ar.includes(hit.text)).toBe(true);
    expect(searchHadith("x", { english: true, page: 0 }).total).toBe(0);
  });
});

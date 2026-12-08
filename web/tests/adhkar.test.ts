import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { countKey, defaultSession, normalize } from "@/features/adhkar/progress";
import { foldForSearch, matches } from "@/features/adhkar/search";

describe("adhkar counter progress", () => {
  it("keeps only today's well-formed counts", () => {
    const today = "2026-12-08";
    const raw = { date: today, counts: { "27:morning:75": 1, "25::66": 3, "27:noon:75": 1, "x": 2, "25::67": 0, "25::68": 1.5 } };
    expect(normalize(raw, today).counts).toEqual({ "27:morning:75": 1, "25::66": 3 });
  });

  it("starts fresh on a new day or with bad data", () => {
    expect(normalize({ date: "2026-12-07", counts: { "25::66": 3 } }, "2026-12-08").counts).toEqual({});
    expect(normalize(null, "2026-12-08").counts).toEqual({});
    expect(normalize({ date: "2026-12-08", counts: null }, "2026-12-08").counts).toEqual({});
  });

  it("builds keys per chapter, session and item", () => {
    expect(countKey(27, "evening", 80)).toBe("27:evening:80");
    expect(countKey(25, "", 66)).toBe("25::66");
  });

  it("defaults to morning before noon and evening after", () => {
    expect(defaultSession(5)).toBe("morning");
    expect(defaultSession(11)).toBe("morning");
    expect(defaultSession(12)).toBe("evening");
    expect(defaultSession(23)).toBe("evening");
  });
});

describe("title search folding", () => {
  it("ignores diacritics and letter variants when matching", () => {
    // Synthetic strings, not religious text.
    expect(foldForSearch("TEST_TEXT_DO_NOT_SHIP")).toBe("test_text_do_not_ship");
    expect(matches("دُعَاءُ السَّفَرِ", "دعاء السفر")).toBe(true);
    expect(matches("إِذَا نَزَلَ", "اذا")).toBe(true);
    expect(matches("Invocation for traveling", "TRAVEL")).toBe(true);
    expect(matches("anything", "")).toBe(true);
    expect(matches("Invocation for traveling", "sleep")).toBe(false);
  });

  it("returns a folded copy and leaves the input unchanged", () => {
    const original = "دُعَاءُ";
    foldForSearch(original);
    expect(original).toBe("دُعَاءُ");
  });
});

// Runs only where the git-ignored export exists (scripts/export_web_sections.py).
const dir = new URL("../content/adhkar/", import.meta.url);
const present = existsSync(new URL("manifest.json", dir));

describe.skipIf(!present)("exported adhkar content", () => {
  const read = (rel: string) => readFileSync(new URL(rel, dir));
  const manifest = present ? JSON.parse(read("manifest.json").toString("utf8")) : null;
  const data = present ? JSON.parse(read("adhkar.json").toString("utf8")) : null;

  it("matches the file checksums recorded at export", () => {
    for (const [rel, sha] of Object.entries(manifest.files as Record<string, string>)) {
      expect(createHash("sha256").update(read(rel)).digest("hex"), rel).toBe(sha);
    }
  });

  it("has every chapter and item, with a usable repeat count", () => {
    const items = data.categories.flatMap((c: { items: { ar: string; repeat: number }[] }) => c.items);
    expect(data.categories.length).toBe(132);
    expect(items.length).toBe(267);
    for (const it of items) {
      expect(it.ar.length).toBeGreaterThan(0);
      expect(Number.isInteger(it.repeat) && it.repeat >= 1).toBe(true);
    }
    expect(createHash("sha256").update(items.map((i: { ar: string }) => i.ar).join("\n"), "utf8").digest("hex")).toBe(manifest.adhkar.textSha256);
  });

  it("includes the chapters linked from the site", () => {
    const ids = new Set(data.categories.map((c: { id: number }) => c.id));
    for (const id of [27, 25, 28, 1]) expect(ids.has(id)).toBe(true);
  });

  it("is published under the recorded owner decision and not marked reviewed", () => {
    expect(manifest.decision).toContain("0009");
    expect(manifest.adhkar.editions.ar.source_terms_status).toBe("owner_override_publish");
    expect(manifest.adhkar.editions.ar.scholarly_status).toBe("not_started");
  });
});

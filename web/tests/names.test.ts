import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findByPlain, loadNames } from "@/features/names/content";
import { loadSurah } from "@/features/quran/content";

// Runs only where the git-ignored exports exist (scripts/export_web_*.py).
const dir = new URL("../content/names/", import.meta.url);
const present = existsSync(new URL("manifest.json", dir)) && existsSync(new URL("../content/quran/manifest.json", import.meta.url));

describe.skipIf(!present)("exported Names of Allah", () => {
  const read = (rel: string) => readFileSync(new URL(rel, dir));
  const manifest = present ? JSON.parse(read("manifest.json").toString("utf8")) : null;

  it("matches the file checksums recorded at export", () => {
    for (const [rel, sha] of Object.entries(manifest.files as Record<string, string>)) {
      expect(createHash("sha256").update(read(rel)).digest("hex"), rel).toBe(sha);
    }
  });

  it("has 99 names with a meaning and an explanation", () => {
    const names = loadNames();
    expect(names.length).toBe(99);
    expect(new Set(names.map((n) => n.id)).size).toBe(99);
    for (const n of names) {
      expect(n.ar.length).toBeGreaterThan(0);
      expect(n.meaning.length).toBeGreaterThan(0);
      expect(n.explanation.length).toBeGreaterThan(0);
    }
  });

  it("shows Quranic evidence only from the published Tanzil text", () => {
    let checked = 0;
    for (const n of loadNames())
      for (const q of n.quran) {
        if (!q.ayahs) continue;
        const surah = loadSurah(q.s!);
        expect(q.ayahs.map((a) => a.n)).toEqual(Array.from({ length: (q.a2 ?? q.a!) - q.a! + 1 }, (_, i) => q.a! + i));
        for (const a of q.ayahs) {
          expect(a.text, `${n.id} ${q.s}:${a.n}`).toBe(surah.ayahs[a.n - 1].text);
          checked++;
        }
      }
    expect(checked).toBeGreaterThan(300);
  });

  it("links most related names to a name page", () => {
    const all = loadNames().flatMap((n) => n.related);
    const linked = all.filter((r) => findByPlain(r));
    expect(linked.length / all.length).toBeGreaterThan(0.9);
  });

  it("is published under the recorded owner decision and not marked reviewed", () => {
    expect(manifest.decision).toContain("0009");
    expect(manifest.names.edition.source_terms_status).toBe("owner_override_publish");
    expect(manifest.names.edition.scholarly_status).toBe("not_started");
  });
});

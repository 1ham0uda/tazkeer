import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Runs only where the git-ignored review export exists (scripts/export_web_content.py).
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
});

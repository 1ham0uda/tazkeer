import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import credits from "@/assets/images/credits.json";

const dir = new URL("../src/assets/images/", import.meta.url);
const allowedLicences = new Set(["CC0", "Public domain", "CC BY 2.0", "CC BY 3.0", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-SA 3.0", "CC BY-SA 4.0", "Pexels License", "Unsplash License"]);

describe("image credits", () => {
  const files = readdirSync(dir).filter((f) => /\.(jpe?g|png|webp|avif|gif|svg)$/i.test(f));

  it("cover every image file and only existing files", () => {
    expect(credits.map((c) => c.file).sort()).toEqual(files.sort());
  });

  it.each(credits.map((c) => [c.file, c] as const))("%s has a complete, allowed licence record", (_file, c) => {
    expect(allowedLicences.has(c.license)).toBe(true);
    for (const field of ["title", "author", "licenseUrl", "sourcePage", "retrieved", "changes", "checks"] as const) {
      expect(c[field].length).toBeGreaterThan(0);
    }
    expect(c.sourcePage).toMatch(/^https:\/\//);
  });

  it.each(credits.map((c) => [c.file, c.fileSha256] as const))("%s matches its recorded checksum", (file, sha) => {
    const actual = createHash("sha256").update(readFileSync(new URL(file, dir))).digest("hex");
    expect(actual).toBe(sha);
  });
});

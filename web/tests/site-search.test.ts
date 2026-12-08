import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { loadCategories } from "@/features/adhkar/content";
import { loadNames } from "@/features/names/content";
import { SITE_LIMIT, searchAdhkar, searchNames, searchSite } from "@/server/site-search";

// Runs only where the git-ignored exports exist (scripts/export_web_*.py).
const has = (p: string) => existsSync(new URL(`../content/${p}/manifest.json`, import.meta.url));
const present = has("adhkar") && has("names") && has("quran") && has("quran-search") && has("hadith");

describe.skipIf(!present)("site search", () => {
  it("finds a chapter by its title before the adhkar inside it", () => {
    const sleep = loadCategories().find((c) => c.id === 28)!;
    const word = sleep.ar.split(/\s+/).find((w) => w.length >= 4)!;
    const r = searchAdhkar(word, false)!;
    expect(r.total).toBeGreaterThan(0);
    expect(r.hits[0].dhikr).toBeNull();
  });

  it("returns excerpts cut verbatim from the source text", () => {
    const first = loadCategories()[0].items[0];
    const word = first.ar.split(/\s+/).find((w) => w.length >= 5)!;
    const r = searchAdhkar(word, false)!;
    const hit = r.hits.find((h) => h.dhikr === first.id) ?? r.hits.find((h) => h.snip);
    expect(hit?.snip).toBeTruthy();
    const source = loadCategories().flatMap((c) => c.items).find((d) => d.id === hit!.dhikr)!;
    expect(source.ar.includes(hit!.snip!.text) || source.en?.includes(hit!.snip!.text)).toBe(true);
  });

  it("finds a Name of Allah by its name", () => {
    const n = loadNames()[0];
    const r = searchNames(n.ar)!;
    expect(r.hits.some((h) => h.id === n.id)).toBe(true);
  });

  it("caps each section and refuses one-letter queries", () => {
    const r = searchSite("الله", false);
    expect(r.quran!.hits.length).toBeLessThanOrEqual(SITE_LIMIT.quran);
    expect(r.hadith!.hits.length).toBeLessThanOrEqual(SITE_LIMIT.hadith);
    expect(r.adhkar!.hits.length).toBeLessThanOrEqual(SITE_LIMIT.adhkar);
    expect(r.quran!.total).toBeGreaterThan(SITE_LIMIT.quran);
    const short = searchSite("ا", false);
    expect([short.quran!.total, short.hadith!.total, short.adhkar!.total, short.names!.total]).toEqual([0, 0, 0, 0]);
  });
});

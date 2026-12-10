import { describe, expect, it } from "vitest";
import { matchAdhkar, matchNames } from "@tazkeer/core/search/sections";

// Synthetic placeholders only (AGENTS.md section 3).
const categories = [
  { id: 1, ar: "TEST_TEXT_DO_NOT_SHIP alpha", en: "Chapter alpha", items: [{ id: 10, ar: "TEST_TEXT_DO_NOT_SHIP beta gamma", en: "delta words" }] },
  { id: 2, ar: "TEST_TEXT_DO_NOT_SHIP", en: "Other", items: [{ id: 20, ar: "TEST_TEXT_DO_NOT_SHIP beta" }] },
];
const names = [
  { id: 1, ar: "TEST_TEXT_DO_NOT_SHIP one", meaning: "first meaning" },
  { id: 2, ar: "TEST_TEXT_DO_NOT_SHIP two", meaning: "second meaning one" },
];

describe("site search sections", () => {
  it("lists chapter titles before adhkar and needs every word", () => {
    const hits = matchAdhkar(categories, ["alpha"], false);
    expect(hits).toEqual([{ chapter: 1, title: "TEST_TEXT_DO_NOT_SHIP alpha", dhikr: null, snip: null, lang: "ar" }]);
    expect(matchAdhkar(categories, ["beta"], false).map((h) => h.dhikr)).toEqual([10, 20]);
    expect(matchAdhkar(categories, ["beta", "gamma"], false).map((h) => h.dhikr)).toEqual([10]);
  });

  it("searches English only when asked, and quotes the original text", () => {
    expect(matchAdhkar(categories, ["delta"], false)).toEqual([]);
    const [hit] = matchAdhkar(categories, ["delta"], true);
    expect(hit.lang).toBe("en");
    expect(hit.snip?.text).toBe("delta words");
  });

  it("matches a name before its meaning", () => {
    expect(matchNames(names, ["one"]).map((h) => [h.id, h.meaning === null])).toEqual([
      [1, true],
      [2, false],
    ]);
  });
});

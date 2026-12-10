import { describe, expect, it } from "vitest";
import { matchingLineIndexes, queryWords } from "@tazkeer/core/search/lines";
import { ayahStarts, placeOf } from "@tazkeer/core/quran/pages";

// Synthetic lines only (AGENTS.md §3).
const lines = ["alpha beta", "beta gamma", "TEST_TEXT_DO_NOT_SHIP gamma alpha"].map((l) => l.toLowerCase());

describe("line search (app Quran search)", () => {
  it("needs at least two letters", () => {
    expect(queryWords(" a ")).toBeNull();
    expect(queryWords("Alpha")).toEqual(["alpha"]);
  });
  it("matches lines containing every word, in order", () => {
    expect(matchingLineIndexes(lines, ["alpha"])).toEqual([0, 2]);
    expect(matchingLineIndexes(lines, ["gamma", "alpha"])).toEqual([2]);
    expect(matchingLineIndexes(lines, ["delta"])).toEqual([]);
  });
  it("maps a global ayah index to surah and ayah", () => {
    const starts = ayahStarts([{ ayahs: 7 }, { ayahs: 286 }, { ayahs: 200 }]);
    expect(placeOf(starts, 0)).toEqual({ s: 1, a: 1 });
    expect(placeOf(starts, 6)).toEqual({ s: 1, a: 7 });
    expect(placeOf(starts, 7)).toEqual({ s: 2, a: 1 });
    expect(placeOf(starts, 293)).toEqual({ s: 3, a: 1 });
  });
});

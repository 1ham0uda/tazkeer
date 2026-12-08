import { describe, expect, it } from "vitest";
import { isStateName, maxMerge, parseCounts, parseTasbih } from "@/features/sync/state";

describe("per-user state contract", () => {
  it("accepts only known document names", () => {
    expect(isStateName("tasbih")).toBe(true);
    expect(isStateName("counts:2026-12-08")).toBe(true);
    for (const bad of ["counts:2026-02-30", "counts:", "other", "", null, 5]) expect(isStateName(bad)).toBe(false);
  });

  it("validates count maps", () => {
    expect(parseCounts({ "27:morning:75": 3, "25:fajr:66": 1, "28::99": 0, "t:abc123": 500 })).toEqual({ "27:morning:75": 3, "25:fajr:66": 1, "t:abc123": 500 });
    for (const bad of [{ "x": 1 }, { "27:Morning:75": 1 }, { "t:": 1 }, { "1::1": -1 }, { "1::1": 1.5 }, { "1::1": 2_000_000 }, [], null, "x"]) expect(parseCounts(bad)).toBeNull();
    expect(parseCounts(Object.fromEntries(Array.from({ length: 401 }, (_, i) => [`1::${i}`, 1])))).toBeNull();
  });

  it("validates the tasbih list", () => {
    const ok = [{ id: "a1", label: " TEST_TEXT_DO_NOT_SHIP ", target: 33, total: 10 }, { id: "b2", label: "x", target: null, total: 0 }];
    expect(parseTasbih(ok)).toEqual([{ ...ok[0], label: "TEST_TEXT_DO_NOT_SHIP" }, ok[1]]);
    for (const bad of [
      [{ id: "A", label: "x", target: null, total: 0 }],
      [{ id: "a", label: "", target: null, total: 0 }],
      [{ id: "a", label: "x".repeat(61), target: null, total: 0 }],
      [{ id: "a", label: "x", target: 0, total: 0 }],
      [{ id: "a", label: "x", target: null, total: -1 }],
      [ok[0], ok[0]],
      {},
    ])
      expect(parseTasbih(bad)).toBeNull();
  });

  it("merges guest counts by the larger value", () => {
    expect(maxMerge({ a: 1, b: 5 }, { b: 3, c: 2 })).toEqual({ a: 1, b: 5, c: 2 });
  });
});

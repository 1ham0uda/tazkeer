import { describe, expect, it } from "vitest";
import { nameFilter } from "@tazkeer/core/audio/find";

describe("listening page filter", () => {
  it("is off for an empty query", () => {
    expect(nameFilter("  ")).toBeNull();
  });
  it("matches every word, ignoring case and letter forms", () => {
    const f = nameFilter("mishary ALAFASY")!;
    expect(f(["Mishary Alafasy", "Reciter A"])).toBe(true);
    expect(f(["Mishary Someone"])).toBe(false);
    const ar = nameFilter("احمد")!;
    expect(ar(["أحمد"])).toBe(true);
  });
  it("matches a surah number, in Latin or Arabic digits", () => {
    expect(nameFilter("18")!(["Name"], 18)).toBe(true);
    expect(nameFilter("١٨")!(["Name"], 18)).toBe(true);
    expect(nameFilter("18")!(["Name"], 19)).toBe(false);
  });
});

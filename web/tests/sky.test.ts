import { describe, expect, it } from "vitest";
import { skyAt } from "@tazkeer/core/prayer/sky";
import type { DayTimes } from "@tazkeer/core/prayer/calc";

const at = (h: number, m = 0) => new Date(Date.UTC(2026, 5, 21, h, m));
const day: DayTimes = { fajr: at(4), sunrise: at(5, 30), dhuhr: at(12), asr: at(15, 30), maghrib: at(18, 30), isha: at(20) };

describe("skyAt", () => {
  it("follows the day's own times", () => {
    expect(skyAt(at(2), day)?.phase).toBe("night");
    expect(skyAt(at(4, 30), day)?.phase).toBe("dawn");
    expect(skyAt(at(5, 45), day)?.phase).toBe("sunrise");
    expect(skyAt(at(10), day)?.phase).toBe("day");
    expect(skyAt(at(16), day)?.phase).toBe("afternoon");
    expect(skyAt(at(18, 10), day)?.phase).toBe("sunset");
    expect(skyAt(at(19), day)?.phase).toBe("dusk");
    expect(skyAt(at(21), day)?.phase).toBe("night");
  });

  it("puts the sun on its arc only while it is up", () => {
    expect(skyAt(at(5, 30), day)?.sun).toBe(0);
    expect(skyAt(at(12), day)?.sun).toBeCloseTo(0.5, 5);
    expect(skyAt(at(19), day)?.sun).toBeNull();
  });

  it("copes with missing times", () => {
    expect(skyAt(at(12), { ...day, sunrise: null })).toBeNull();
    expect(skyAt(at(19, 45), { ...day, isha: null })?.phase).toBe("dusk");
  });
});

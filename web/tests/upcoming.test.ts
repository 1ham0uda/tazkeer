import { describe, expect, it } from "vitest";
import { upcomingPrayers } from "@tazkeer/core/prayer/upcoming";
import type { CalcSettings } from "@tazkeer/core/prayer/calc";

const cairo = { lat: 30.04, lon: 31.24, timeZone: "Africa/Cairo" };
const settings: CalcSettings = { method: "Egyptian", madhab: "shafi", highLatitude: "auto" };

describe("upcomingPrayers", () => {
  it("lists only prayers after now, in order, five a day", () => {
    const now = new Date("2026-12-10T08:00:00Z"); // 10:00 in Cairo: Dhuhr is next
    const list = upcomingPrayers(cairo, settings, now, 3);
    expect(list[0].key).toBe("dhuhr");
    expect(list.every((p) => p.at > now)).toBe(true);
    expect(list.map((p) => p.at.getTime())).toEqual([...list.map((p) => p.at.getTime())].sort((a, b) => a - b));
    expect(list.length).toBe(4 + 3 * 5);
    expect(list.some((p) => (p.key as string) === "sunrise")).toBe(false);
  });
});

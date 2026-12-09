import { describe, expect, it } from "vitest";
import { addListening, parseListeningValue } from "@/features/audio/listening-data";
import { parsePrefsValue, roundCoord } from "@/features/prayer/storage";
import { mergeSettings, parseSettings } from "@/features/sync/settings";
import { isStateName, parseState } from "@/features/sync/state";

describe("settings document", () => {
  it("keeps valid fields and drops the rest", () => {
    const s = parseSettings({
      theme: { v: "dark", t: 5 },
      quranSize: { v: 1.5, t: 5 },
      hijriOffset: { v: 3, t: 5 },
      reciter: { v: "../etc", t: 5 },
      follow: { v: false, t: 0 },
      audioLast: { v: { reciter: "alafasy", surah: 2, ayah: 255, extra: "x" }, t: 7 },
      unknown: { v: 1, t: 1 },
    });
    expect(s).toEqual({ theme: { v: "dark", t: 5 }, quranSize: { v: 1.5, t: 5 }, audioLast: { v: { reciter: "alafasy", surah: 2, ayah: 255 }, t: 7 } });
    expect(parseSettings([])).toBeNull();
  });

  it("merges field by field, newer wins", () => {
    const phone = { theme: { v: "dark" as const, t: 10 }, quranSize: { v: 1.2, t: 1 } };
    const laptop = { theme: { v: "light" as const, t: 5 }, quranSize: { v: 2, t: 20 }, follow: { v: false, t: 3 } };
    expect(mergeSettings(phone, laptop)).toEqual({ theme: { v: "dark", t: 10 }, quranSize: { v: 2, t: 20 }, follow: { v: false, t: 3 } });
    expect(mergeSettings(laptop, phone)).toEqual(mergeSettings(phone, laptop));
  });

  it("is a known state document", () => {
    expect(isStateName("settings")).toBe(true);
    expect(isStateName("prayer")).toBe(true);
    expect(isStateName("location")).toBe(false);
  });
});

describe("prayer document", () => {
  it("rounds coordinates to two decimals (about 1 km)", () => {
    expect(roundCoord(30.044419)).toBe(30.04);
    expect(roundCoord(-33.86785)).toBe(-33.87);
    const p = parsePrefsValue({ location: { source: "gps", name: "Cairo", countryCode: "EG", lat: 30.044419, lon: 31.235712, timeZone: "Africa/Cairo" }, method: "Egyptian" });
    expect(p.location).toMatchObject({ lat: 30.04, lon: 31.24 });
  });

  it("is validated by the state API", () => {
    expect(parseState("prayer", null)).toBeNull();
    expect(parseState("prayer", { location: { lat: 999 } })).toMatchObject({ location: null });
  });
});

describe("listening records", () => {
  it("adds two records", () => {
    const a = { v: 1 as const, days: { "2026-12-09": { "alafasy|1": 10 } }, old: { "husary|2": 5 } };
    const b = { v: 1 as const, days: { "2026-12-09": { "alafasy|1": 4, "sudais|3": 2 } }, old: {} };
    expect(addListening(a, b)).toEqual({ v: 1, days: { "2026-12-09": { "alafasy|1": 14, "sudais|3": 2 } }, old: { "husary|2": 5 } });
  });

  it("drops bad keys and impossible per-day totals", () => {
    const d = parseListeningValue({ v: 1, days: { "2026-12-09": { "alafasy|1": 10, "x|115": 3, "a|1": 90_000 }, bad: {} }, old: {} });
    expect(d).toEqual({ v: 1, days: { "2026-12-09": { "alafasy|1": 10 } }, old: {} });
  });
});

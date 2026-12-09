import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addDays, computeDay, dateInZone, formatTime, nextPrayer, type CalcSettings } from "@/features/prayer/calc";
import { foldForSearch, nearestCity, searchCities, type CityData } from "@/features/prayer/cities";
import { countryDefault } from "@/features/prayer/defaults";
import defaultsCopy from "@tazkeer/core/prayer/country-defaults.json";
import { emptyPrefs, parsePrefs, type SavedLocation } from "@/features/prayer/storage";
import { distanceKm, gpsLocation, shouldFollow } from "@/features/location/gps";

const makkah = { lat: 21.4225, lon: 39.8262, tz: "Asia/Riyadh" };
const settings: CalcSettings = { method: "UmmAlQura", madhab: "shafi", highLatitude: "auto" };
const minutesInZone = (d: Date, tz: string) => {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: tz }).format(d).split(":").map(Number);
  return h * 60 + m;
};

describe("computeDay", () => {
  it("returns the six times in order", () => {
    const t = computeDay(makkah.lat, makkah.lon, { year: 2026, month: 6, day: 21 }, settings);
    const order = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map((d) => d!.getTime());
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("puts Makkah's Dhuhr near local solar noon (12:00-12:40 AST in June)", () => {
    const t = computeDay(makkah.lat, makkah.lon, { year: 2026, month: 6, day: 21 }, settings);
    const m = minutesInZone(t.dhuhr!, makkah.tz);
    expect(m).toBeGreaterThanOrEqual(12 * 60);
    expect(m).toBeLessThanOrEqual(12 * 60 + 40);
  });

  it("makes Hanafi Asr later than standard Asr", () => {
    const ymd = { year: 2026, month: 3, day: 1 };
    const shafi = computeDay(30.044, 31.236, ymd, { ...settings, method: "Egyptian" });
    const hanafi = computeDay(30.044, 31.236, ymd, { ...settings, method: "Egyptian", madhab: "hanafi" });
    expect(hanafi.asr!.getTime()).toBeGreaterThan(shafi.asr!.getTime());
  });

  it("does not depend on the machine's time zone", () => {
    const original = process.env.TZ;
    const ymd = { year: 2026, month: 12, day: 8 };
    const results = ["UTC", "Pacific/Kiritimati", "America/Los_Angeles"].map((tz) => {
      process.env.TZ = tz;
      return computeDay(makkah.lat, makkah.lon, ymd, settings).fajr!.toISOString();
    });
    process.env.TZ = original;
    expect(new Set(results).size).toBe(1);
  });

  it("returns null instead of an invalid time near the pole", () => {
    const t = computeDay(78.22, 15.65, { year: 2026, month: 6, day: 21 }, settings);
    for (const v of Object.values(t)) expect(v === null || !Number.isNaN(v.getTime())).toBe(true);
  });
});

describe("dates and next prayer", () => {
  it("reads the calendar date in the place's zone", () => {
    const instant = new Date("2026-01-01T20:00:00Z");
    expect(dateInZone(instant, "Asia/Tokyo")).toEqual({ year: 2026, month: 1, day: 2 });
    expect(dateInZone(instant, "America/New_York")).toEqual({ year: 2026, month: 1, day: 1 });
  });

  it("adds days across month and year ends", () => {
    expect(addDays({ year: 2026, month: 12, day: 31 }, 1)).toEqual({ year: 2027, month: 1, day: 1 });
    expect(addDays({ year: 2024, month: 3, day: 1 }, -1)).toEqual({ year: 2024, month: 2, day: 29 });
  });

  it("skips sunrise and rolls over to tomorrow's Fajr after Isha", () => {
    const ymd = { year: 2026, month: 6, day: 21 };
    const today = computeDay(makkah.lat, makkah.lon, ymd, settings);
    const tomorrow = computeDay(makkah.lat, makkah.lon, addDays(ymd, 1), settings);
    const afterFajr = new Date(today.fajr!.getTime() + 60_000);
    expect(nextPrayer(afterFajr, today, tomorrow)?.key).toBe("dhuhr");
    const afterIsha = new Date(today.isha!.getTime() + 60_000);
    expect(nextPrayer(afterIsha, today, tomorrow)).toEqual({ key: "fajr", at: tomorrow.fajr });
  });

  it("formats in the requested zone", () => {
    const d = new Date("2026-06-21T09:30:00Z");
    expect(formatTime(d, "Asia/Riyadh", "en-GB")).toBe("12:30");
  });
});

describe("country defaults", () => {
  it("match the reviewed source file", () => {
    const src = JSON.parse(readFileSync(new URL("../../data/regional-profiles/prayer-method-defaults.v0.json", import.meta.url), "utf8"));
    expect(Object.keys(defaultsCopy.entries).length).toBe(src.entries.length);
    for (const e of src.entries) {
      expect((defaultsCopy.entries as Record<string, { method: string }>)[e.iso2].method).toBe(e.default_method);
    }
  });

  it("use the named presets and fall back to Muslim World League", () => {
    expect(countryDefault("EG").method).toBe("Egyptian");
    expect(countryDefault("sa").method).toBe("UmmAlQura");
    expect(countryDefault("ZZ").method).toBe("MuslimWorldLeague");
    expect(countryDefault(null).basis).toBe("global_fallback");
  });
});

describe("city search", () => {
  const data: CityData = {
    timeZones: ["Africa/Cairo", "Asia/Riyadh", "Europe/London"],
    rows: [
      ["Cairo", "القاهرة|قاهره", 30.063, 31.25, "EG", 0],
      ["Riyadh", "الرياض", 24.688, 46.722, "SA", 1],
      ["London", "لندن", 51.509, -0.126, "GB", 2],
      ["Alexandria", "الإسكندرية", 31.2, 29.918, "EG", 0],
    ],
  };

  it("finds Latin names with or without accents and case", () => {
    expect(searchCities(data, "cai")[0].name).toBe("Cairo");
    expect(searchCities(data, "LOND")[0].timeZone).toBe("Europe/London");
  });

  it("finds Arabic aliases with or without the article and hamza", () => {
    expect(searchCities(data, "القاهره")[0].name).toBe("Cairo");
    expect(searchCities(data, "رياض")[0].name).toBe("Riyadh");
    expect(searchCities(data, "الاسكندرية")[0].name).toBe("Alexandria");
  });

  it("ignores one-letter queries", () => {
    expect(searchCities(data, "c")).toEqual([]);
  });

  it("folds only for search", () => {
    expect(foldForSearch("São Paulo")).toBe("sao paulo");
  });

  it("finds the nearest city", () => {
    const hit = nearestCity(data, 30.1, 31.3);
    expect(hit?.city.countryCode).toBe("EG");
    expect(hit!.km).toBeLessThan(10);
  });
});

describe("saved preferences", () => {
  it("accept a valid record", () => {
    const raw = JSON.stringify({
      location: { source: "city", name: "Cairo", countryCode: "EG", lat: 30.06, lon: 31.25, timeZone: "Africa/Cairo" },
      method: "Egyptian",
      madhab: "hanafi",
      highLatitude: "seventhofthenight",
    });
    const p = parsePrefs(raw);
    expect(p.location?.name).toBe("Cairo");
    expect(p.method).toBe("Egyptian");
    expect(p.madhab).toBe("hanafi");
  });

  it("reject malformed or out-of-range values", () => {
    expect(parsePrefs("not json")).toEqual(emptyPrefs);
    const p = parsePrefs(JSON.stringify({ location: { source: "city", name: "X", countryCode: "EG", lat: 200, lon: 0, timeZone: "Africa/Cairo" }, method: "Made-up" }));
    expect(p.location).toBeNull();
    expect(p.method).toBeNull();
    expect(parsePrefs(JSON.stringify({ location: { source: "gps", name: "X", countryCode: "EG", lat: 1, lon: 1, timeZone: "Not/AZone" } })).location).toBeNull();
  });
});

describe("location that follows the device", () => {
  const cairo: SavedLocation = { source: "gps", name: "Cairo", countryCode: "EG", lat: 30.044, lon: 31.236, timeZone: "Africa/Cairo" };

  it("keeps the old setting for saved records and defaults to on", () => {
    expect(emptyPrefs.autoLocation).toBe(true);
    expect(parsePrefs(JSON.stringify({ location: null })).autoLocation).toBe(true);
    expect(parsePrefs(JSON.stringify({ location: null, autoLocation: false })).autoLocation).toBe(false);
  });

  it("measures distance on the globe", () => {
    expect(distanceKm(cairo, { lat: 31.2, lon: 29.92 })).toBeGreaterThan(170);
    expect(distanceKm(cairo, { lat: 31.2, lon: 29.92 })).toBeLessThan(190);
    expect(distanceKm(cairo, cairo)).toBe(0);
  });

  it("follows only GPS locations, only when allowed, and only beyond a few kilometres", () => {
    expect(shouldFollow(cairo, true, 31.2, 29.92)).toBe(true);
    expect(shouldFollow(cairo, true, 30.05, 31.24)).toBe(false);
    expect(shouldFollow(cairo, false, 31.2, 29.92)).toBe(false);
    expect(shouldFollow({ ...cairo, source: "city" }, true, 31.2, 29.92)).toBe(false);
    expect(shouldFollow(null, true, 31.2, 29.92)).toBe(false);
  });

  it("names the new place after the nearest city and keeps coordinates coarse", () => {
    const data = { timeZones: ["Africa/Cairo"], rows: [["Cairo", "", 30.06, 31.25, "EG", 0], ["Alexandria", "", 31.2, 29.92, "EG", 0]] } as never;
    const loc = gpsLocation(data, 31.19876, 29.91234, "Africa/Cairo");
    expect(loc?.name).toBe("Alexandria");
    expect(loc?.lat).toBe(31.199);
    expect(loc?.lon).toBe(29.912);
    expect(loc?.source).toBe("gps");
  });
});

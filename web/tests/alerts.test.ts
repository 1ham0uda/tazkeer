import { describe, expect, it } from "vitest";
import { MAX_SCHEDULED, defaultAlertPrefs, parseAlertPrefs, planAlerts, type AlertPrefs } from "@tazkeer/core/alerts/plan";
import { adhanSources, alarmSound, fullAdhan, muezzins } from "@tazkeer/core/alerts/adhan";
import { computeDay } from "@tazkeer/core/prayer/calc";

const cairo = { lat: 30.06, lon: 31.25, timeZone: "Africa/Cairo" };
const settings = { method: "Egyptian", madhab: "shafi", highLatitude: "auto" } as const;
const allOn: AlertPrefs = { on: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true }, before: 0, sound: "sound", muezzin: "mulla", style: "notification", phrases: true };

describe("prayer alert planning", () => {
  it("plans nothing when every prayer is off", () => {
    expect(planAlerts(new Date("2026-12-10T08:00:00Z"), cairo, settings, defaultAlertPrefs)).toEqual([]);
  });

  it("starts after now, at the exact prayer times, in order", () => {
    const now = new Date("2026-12-10T08:00:00Z"); // 10:00 in Cairo, before Dhuhr
    const plan = planAlerts(now, cairo, settings, allOn, 6);
    const day = computeDay(cairo.lat, cairo.lon, { year: 2026, month: 12, day: 10 }, settings);
    expect(plan.map((a) => a.prayer)).toEqual(["dhuhr", "asr", "maghrib", "isha", "fajr", "dhuhr"]);
    expect(plan[0].fireAt.getTime()).toBe(day.dhuhr!.getTime());
    expect(plan[0].day).toBe("2026-12-10");
    expect(plan[4].day).toBe("2026-12-11");
    for (let i = 1; i < plan.length; i++) expect(plan[i].fireAt.getTime()).toBeGreaterThan(plan[i - 1].fireAt.getTime());
  });

  it("adds reminders before the time and never exceeds the iOS limit", () => {
    const plan = planAlerts(new Date("2026-12-10T08:00:00Z"), cairo, settings, { ...allOn, before: 10 });
    expect(plan.length).toBe(MAX_SCHEDULED);
    const first = plan.slice(0, 2);
    expect(first.map((a) => a.kind)).toEqual(["before", "time"]);
    expect(first[1].fireAt.getTime() - first[0].fireAt.getTime()).toBe(10 * 60_000);
    expect(new Set(plan.map((a) => a.id)).size).toBe(plan.length);
  });

  it("only includes the prayers that are on", () => {
    const plan = planAlerts(new Date("2026-12-10T08:00:00Z"), cairo, settings, { ...defaultAlertPrefs, on: { ...defaultAlertPrefs.on, fajr: true } }, 5);
    expect(plan.every((a) => a.prayer === "fajr")).toBe(true);
    expect(plan.map((a) => a.day)).toEqual(["2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15"]);
  });

  it("gives the same ids for the same prayers, so re-planning is stable", () => {
    const a = planAlerts(new Date("2026-12-10T08:00:00Z"), cairo, settings, allOn, 10);
    const b = planAlerts(new Date("2026-12-10T08:05:00Z"), cairo, settings, allOn, 10);
    expect(b.map((x) => x.id)).toEqual(a.map((x) => x.id));
  });

  it("reads saved choices defensively", () => {
    expect(parseAlertPrefs(null)).toEqual(defaultAlertPrefs);
    expect(parseAlertPrefs({ on: { fajr: true, dhuhr: "yes" }, before: 7, sound: "loud" })).toEqual({
      on: { fajr: true, dhuhr: false, asr: false, maghrib: false, isha: false },
      before: 0,
      sound: "adhan",
      muezzin: "mulla",
      style: "notification",
      phrases: true,
    });
    expect(parseAlertPrefs({ style: "alarm" }).style).toBe("alarm");
    expect(parseAlertPrefs({ before: 15, sound: "silent" }).before).toBe(15);
    // Saved before the adhan existed: the phone's sound stays chosen.
    expect(parseAlertPrefs({ sound: "sound" }).sound).toBe("sound");
    expect(parseAlertPrefs({ sound: "adhan", muezzin: "faisal" }).muezzin).toBe("faisal");
    expect(parseAlertPrefs({ sound: "adhan", muezzin: "harak" }).muezzin).toBe("mulla");
  });
});

describe("adhan choice", () => {
  it("credits every bundled recording with a source and licence", () => {
    const files = new Set(adhanSources.map((a) => a.file));
    for (const m of muezzins) {
      expect(m.name.ar && m.name.en).toBeTruthy();
      expect(files.has(m.full) && files.has(m.fajr)).toBe(true);
    }
    for (const a of adhanSources) {
      expect(a.url).toMatch(/^https:\/\/archive\.org\/details\//);
      expect(a.licenceUrl).toMatch(/^https:\/\/creativecommons\.org\//);
    }
  });

  it("names alarm sounds as the build script writes them", () => {
    expect(alarmSound("makkah-fajr")).toBe("adhan_full_makkah_fajr.caf");
    expect(alarmSound("mulla")).toBe("adhan_full_mulla.caf");
  });

  it("uses a Fajr recording for Fajr", () => {
    expect(fullAdhan("mulla", "dhuhr")).toEqual({ file: "mulla", note: null });
    expect(fullAdhan("mulla", "fajr").file).toBe("makkah-fajr");
    expect(fullAdhan("mulla", "fajr").note).not.toBeNull();
    expect(fullAdhan("faisal", "fajr")).toEqual({ file: "faisal-fajr", note: null });
  });
});

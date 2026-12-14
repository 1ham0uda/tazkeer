import { describe, expect, it } from "vitest";
import { blockedPageHtml, defaultFlags, flagForPath, isFlagId, maintenanceAllows, stripLocale, widgetEnabled } from "@/features/admin/flags";

describe("defaultFlags", () => {
  it("keeps every feature on and maintenance off", () => {
    const flags = defaultFlags();
    expect(flags.maintenance).toBe(false);
    expect(Object.keys(flags)).toHaveLength(12);
    expect(Object.entries(flags).filter(([k, v]) => k !== "maintenance" && !v)).toEqual([]);
  });
});

describe("isFlagId", () => {
  it("accepts only known switches", () => {
    expect(isFlagId("quran")).toBe(true);
    expect(isFlagId("maintenance")).toBe(true);
    expect(isFlagId("admin")).toBe(false);
    expect(isFlagId("Quran")).toBe(false);
    expect(isFlagId(42)).toBe(false);
    expect(isFlagId(null)).toBe(false);
  });
});

describe("stripLocale", () => {
  it.each([
    ["/ar/quran/2", "/quran/2"],
    ["/en", "/"],
    ["/ar", "/"],
    ["/quran", "/quran"],
    ["/api/search", "/api/search"],
  ])("%s -> %s", (input, expected) => {
    expect(stripLocale(input)).toBe(expected);
  });
});

describe("flagForPath", () => {
  it.each([
    ["/ar/quran/2", "quran"],
    ["/en/prayer-times/cairo", "prayer"],
    ["/qibla", "qibla"],
    ["/ar/tasbih", "tasbih"],
    ["/tracker/12", "tracker"],
    ["/ar/quran?tab=1", "quran"],
    ["/api/quran/bookmarks", "quran"],
    ["/api/audio/reciters", "listen"],
    ["/api/listening", "listen"],
    ["/api/hadith/search", "hadith"],
    ["/api/packs/hadith/morning", "hadith"],
    ["/api/search", "search"],
    ["/api/tracker", "tracker"],
    ["/api/reminders/run", "reminders"],
  ] as const)("%s -> %s", (input, expected) => {
    expect(flagForPath(input)).toBe(expected);
  });

  it("leaves everything else alone", () => {
    expect(flagForPath("/")).toBeNull();
    expect(flagForPath("/ar")).toBeNull();
    expect(flagForPath("/privacy")).toBeNull();
    expect(flagForPath("/account")).toBeNull();
    expect(flagForPath("/admin")).toBeNull();
    expect(flagForPath("/api/auth/login")).toBeNull();
    // A prefix must match whole segments only.
    expect(flagForPath("/quranx")).toBeNull();
    expect(flagForPath("/api/quranx")).toBeNull();
  });
});

describe("maintenanceAllows", () => {
  it("keeps the admin page, its endpoints, sign-out and the beacon open", () => {
    expect(maintenanceAllows("/ar/admin")).toBe(true);
    expect(maintenanceAllows("/admin")).toBe(true);
    expect(maintenanceAllows("/api/admin/stats")).toBe(true);
    expect(maintenanceAllows("/api/admin/reports")).toBe(true);
    expect(maintenanceAllows("/api/auth/logout")).toBe(true);
    expect(maintenanceAllows("/api/telemetry")).toBe(true);
  });

  it("closes every other page and endpoint", () => {
    expect(maintenanceAllows("/")).toBe(false);
    expect(maintenanceAllows("/ar/quran")).toBe(false);
    expect(maintenanceAllows("/en")).toBe(false);
    expect(maintenanceAllows("/api/auth/login")).toBe(false);
    expect(maintenanceAllows("/api/quran/search")).toBe(false);
    expect(maintenanceAllows("/api/state")).toBe(false);
  });
});

describe("widgetEnabled", () => {
  it("follows the switch of the feature it belongs to", () => {
    const flags = defaultFlags();
    expect(widgetEnabled(flags, "quran")).toBe(true);
    flags.quran = false;
    expect(widgetEnabled(flags, "quran")).toBe(false);
    expect(widgetEnabled(flags, "hadith")).toBe(true);
  });

  it("always shows a feature without a switch, and never hides on maintenance", () => {
    const flags = defaultFlags();
    flags.maintenance = true;
    // The Hijri card has no flag of its own; maintenance takes the page instead.
    expect(widgetEnabled(flags, "hijri")).toBe(true);
    expect(widgetEnabled(flags, "prayer")).toBe(true);
  });
});

describe("blockedPageHtml", () => {
  it("is a self-contained bilingual page in both languages", () => {
    const closed = blockedPageHtml(503);
    expect(closed).toContain("Maintenance");
    expect(closed).toContain("الصيانة");
    expect(closed).toContain("closed for maintenance");

    const missing = blockedPageHtml(404);
    expect(missing).toContain("Not available");
    expect(missing).toContain("غير متاح");
    // No scripts and no external assets: it must render before any CSS loads.
    expect(missing).not.toContain("<script");
    expect(missing).not.toContain("http://");
    expect(missing).not.toContain("https://");
  });
});

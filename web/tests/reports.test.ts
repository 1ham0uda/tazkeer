import { describe, expect, it } from "vitest";
import { daysBetween, featureOf, featureTotals, parseReportQuery, rangeStart, topPaths, utcDay } from "@/features/telemetry/reports";

describe("parseReportQuery", () => {
  it("accepts a known kind and range", () => {
    expect(parseReportQuery("pages", "7")).toEqual({ kind: "pages", range: 7 });
    expect(parseReportQuery("listening", 90)).toEqual({ kind: "listening", range: 90 });
    expect(parseReportQuery("signups", "30")).toEqual({ kind: "signups", range: 30 });
    expect(parseReportQuery("tracker", 7)).toEqual({ kind: "tracker", range: 7 });
    expect(parseReportQuery("messages", "90")).toEqual({ kind: "messages", range: 90 });
    expect(parseReportQuery("accounts", 30)).toEqual({ kind: "accounts", range: 30 });
  });

  it("rejects anything else", () => {
    expect(parseReportQuery("admin", "7")).toBeNull();
    expect(parseReportQuery("pages", "14")).toBeNull();
    expect(parseReportQuery("pages", null)).toBeNull();
    expect(parseReportQuery(null, "7")).toBeNull();
    expect(parseReportQuery("pages", "abc")).toBeNull();
  });
});

describe("rangeStart", () => {
  it("counts whole UTC days back from today", () => {
    const now = Date.UTC(2026, 11, 14, 13, 47);
    expect(rangeStart(7, now)).toBe("2026-12-08");
    expect(rangeStart(30, now)).toBe("2026-11-15");
  });
});

describe("utcDay", () => {
  it("is the UTC day containing the instant", () => {
    expect(utcDay(Date.UTC(2026, 11, 14, 23, 59, 59))).toBe("2026-12-14");
    expect(utcDay(Date.UTC(2026, 11, 15, 0, 0))).toBe("2026-12-15");
  });
});

describe("daysBetween", () => {
  it("lists every day of the range, inclusive", () => {
    expect(daysBetween("2026-12-08", "2026-12-14")).toEqual([
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
      "2026-12-14",
    ]);
  });

  it("returns nothing for a reversed or broken range", () => {
    expect(daysBetween("2026-12-14", "2026-12-08")).toEqual([]);
    expect(daysBetween("not-a-day", "2026-12-14")).toEqual([]);
    expect(daysBetween("2026-12-08", "nope")).toEqual([]);
  });
});

describe("topPaths", () => {
  it("sums the two languages per path and sorts by total", () => {
    const rows = [
      { path: "/quran", locale: "ar", n: 10 },
      { path: "/quran", locale: "en", n: 5 },
      { path: "/adhkar", locale: "ar", n: 20 },
      { path: "/listen", locale: "en", n: 1 },
    ];
    expect(topPaths(rows)).toEqual([
      { path: "/adhkar", ar: 20, en: 0, total: 20 },
      { path: "/quran", ar: 10, en: 5, total: 15 },
      { path: "/listen", ar: 0, en: 1, total: 1 },
    ]);
  });

  it("limits the list", () => {
    const rows = Array.from({ length: 50 }, (_, i) => ({ path: `/p${i}`, locale: "ar", n: i }));
    expect(topPaths(rows, 5)).toHaveLength(5);
    expect(topPaths(rows, 5)[0]?.path).toBe("/p49");
  });
});

describe("featureOf", () => {
  it("maps each section to its feature", () => {
    expect(featureOf("/")).toBe("home");
    expect(featureOf("/quran")).toBe("quran");
    expect(featureOf("/quran/2")).toBe("quran");
    expect(featureOf("/prayer-times")).toBe("prayer");
    expect(featureOf("/listen")).toBe("listen");
    expect(featureOf("/tracker")).toBe("tracker");
  });

  it("falls back to the site pages", () => {
    expect(featureOf("/contact")).toBe("site");
    expect(featureOf("/privacy")).toBe("site");
    expect(featureOf("/credits")).toBe("site");
  });
});

describe("featureTotals", () => {
  it("adds views up per feature with shares that add to one", () => {
    const rows = [
      { path: "/quran", n: 30 },
      { path: "/quran/2", n: 20 },
      { path: "/adhkar/morning", n: 40 },
      { path: "/contact", n: 10 },
    ];
    const out = featureTotals(rows);
    expect(out.filter((r) => r.views > 0)).toEqual([
      { feature: "adhkar", views: 40, app: 0, share: 0.4 },
      { feature: "quran", views: 50, app: 0, share: 0.5 },
      { feature: "site", views: 10, app: 0, share: 0.1 },
    ].sort((a, b) => b.views - a.views));
    expect(out.reduce((a, r) => a + r.share, 0)).toBeCloseTo(1);
  });

  it("lists the parts nobody opened with a zero", () => {
    expect(featureTotals([{ path: "/quran", n: 1 }]).find((r) => r.feature === "qibla")).toEqual({ feature: "qibla", views: 0, app: 0, share: 0 });
    expect(featureTotals([]).every((r) => r.views === 0 && r.share === 0)).toBe(true);
  });
});

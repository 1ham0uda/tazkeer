import { describe, expect, it, vi } from "vitest";

// The counters are off outside production (ADR 0025); turn them on for this file.
vi.hoisted(() => {
  process.env.TAZKEER_TELEMETRY = "on";
});
vi.mock("server-only", () => ({}));

import { dayKey, hourBucket, normalizeApiRoute, normalizePath } from "@/features/telemetry/paths";
import { liveStats, recordApi, recordError, recordPageView, recordPresence } from "@/server/telemetry";
import { countPresence, PRESENCE_TTL_MS } from "@/features/telemetry/presence";

describe("normalizePath", () => {
  it("splits the locale off and keeps the section", () => {
    expect(normalizePath("/ar/quran")).toEqual({ path: "/quran", locale: "ar" });
    expect(normalizePath("/en/prayer-times")).toEqual({ path: "/prayer-times", locale: "en" });
  });

  it("uses the given locale when the path has none", () => {
    expect(normalizePath("/adhkar", "en")).toEqual({ path: "/adhkar", locale: "en" });
    expect(normalizePath("/adhkar")).toEqual({ path: "/adhkar", locale: "ar" });
  });

  it("drops query strings and fragments", () => {
    expect(normalizePath("/en/search?q=TEST_TEXT_DO_NOT_SHIP#x")).toEqual({ path: "/search", locale: "en" });
  });

  it("collapses numbers", () => {
    expect(normalizePath("/ar/quran/2/3")?.path).toBe("/quran/:n/:n");
  });

  it("keeps named sections that are not numbers", () => {
    expect(normalizePath("/ar/adhkar/morning")?.path).toBe("/adhkar/morning");
  });

  it("rejects anything that is not a plain site path", () => {
    for (const bad of [null, 42, "", "ar/quran", "/x\\y", "/a b", "/".repeat(2)]) {
      expect(normalizePath(bad)).toBeNull();
    }
    expect(normalizePath("/ar")?.path).toBe("/");
  });

  it("never stores a path longer than the limit", () => {
    const long = `/ar/quran/${"a".repeat(400)}`;
    expect((normalizePath(long)?.path.length ?? 0)).toBeLessThanOrEqual(200);
  });
});

describe("normalizeApiRoute", () => {
  it("keeps the api and section names", () => {
    expect(normalizeApiRoute("/api/quran/search")).toBe("/api/quran/search");
  });

  it("collapses ids, numbers and files", () => {
    expect(normalizeApiRoute("/api/account/reminders/4d2f8a10-1111-4222-8333-444455556666")).toBe("/api/account/reminders/:id");
    expect(normalizeApiRoute("/api/quran/bookmarks/1/2")).toBe("/api/quran/bookmarks/:id/:id");
    expect(normalizeApiRoute("/api/audio/mishary/001.mp3")).toBe("/api/audio/mishary/:id");
    expect(normalizeApiRoute("/api/packs/hadith/book/1/2.json")).toBe("/api/packs/hadith/book/:id/:id");
  });

  it("falls back for anything outside the api", () => {
    expect(normalizeApiRoute("/quran")).toBe("/api/unknown");
    expect(normalizeApiRoute(null)).toBe("/api/unknown");
  });

  it("drops the query string", () => {
    expect(normalizeApiRoute("/api/search?q=TEST_TEXT_DO_NOT_SHIP")).toBe("/api/search");
  });
});

describe("buckets", () => {
  it("aligns hours and days in UTC", () => {
    const ms = Date.UTC(2026, 11, 14, 13, 47, 31);
    expect(hourBucket(ms)).toBe(Date.UTC(2026, 11, 14, 13));
    expect(dayKey(ms)).toBe("2026-12-14");
  });
});

describe("people online", () => {
  const before = () => liveStats().online;

  it("counts each open tab once, wherever it goes", () => {
    const n = before();
    recordPresence("aaaaaaaa11111111", "/ar/quran/page/2");
    recordPresence("aaaaaaaa11111111", "/ar/listen");
    recordPresence("bbbbbbbb22222222", "/en/listen");
    expect(liveStats().online).toBe(n + 2);
    expect(liveStats().where.find((w) => w.feature === "listen")?.n).toBe(2);
  });

  it("leaves out the admin page and malformed numbers", () => {
    const n = before();
    recordPresence("cccccccc33333333", "/ar/admin");
    recordPresence("not a tab", "/ar");
    recordPresence(undefined, "/ar");
    expect(liveStats().online).toBe(n);
  });

  it("forgets a tab that went quiet", () => {
    const now = Date.now();
    expect(countPresence([{ at: now, path: "/quran", client: "app" }, { at: now - PRESENCE_TTL_MS - 1, path: "/quran", client: "web" }], now)).toEqual({ online: 1, inApp: 1, where: [{ feature: "quran", n: 1 }] });
  });
});

describe("live counters", () => {
  it("does not count the dashboard's own requests", () => {
    const before = liveStats().requests5m;
    recordApi("/api/admin/stats", 200, 3);
    recordApi("/api/telemetry", 200, 1);
    recordPageView("/ar/admin", "ar");
    expect(liveStats().requests5m).toBe(before);
  });

  it("counts recorded events in the sliding windows", () => {
    recordPageView("/ar/quran", "ar");
    recordPageView("/ar/quran", "ar");
    recordApi("/api/quran/bookmarks", 200, 12);
    recordApi("/api/quran/bookmarks", 500, 4);
    recordError("server", "/api/quran/bookmarks", "TEST_TEXT_DO_NOT_SHIP");
    const live = liveStats();
    expect(live.requests5m).toBeGreaterThanOrEqual(4);
    expect(live.errors15m).toBeGreaterThanOrEqual(1);
  });

  it("ignores paths that are not site paths", () => {
    const before = liveStats().requests5m;
    recordPageView("javascript:alert(1)");
    recordPageView(42);
    expect(liveStats().requests5m).toBe(before);
  });
});

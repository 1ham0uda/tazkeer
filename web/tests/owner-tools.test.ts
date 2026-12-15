import { describe, expect, it } from "vitest";
import { parseAnnouncement, shownAnnouncement } from "@/features/admin/announcement";
import { alertEmail, weeklyEmail } from "@/features/admin/emails";
import { planNotices, weeklyDue } from "@/features/admin/watch-rules";

const DAY = 86_400_000;

describe("planNotices", () => {
  const now = Date.UTC(2026, 11, 20);
  it("writes once for a new fault, again after a day, and once when it is over", () => {
    expect(planNotices(["down:listen"], [], now)).toEqual({ fresh: ["down:listen"], remind: [], fixed: [] });
    expect(planNotices(["down:listen"], [{ key: "down:listen", notifiedAt: now - 1000 }], now)).toEqual({ fresh: [], remind: [], fixed: [] });
    expect(planNotices(["down:listen"], [{ key: "down:listen", notifiedAt: now - DAY }], now)).toEqual({ fresh: [], remind: ["down:listen"], fixed: [] });
    expect(planNotices([], [{ key: "disk", notifiedAt: now }], now)).toEqual({ fresh: [], remind: [], fixed: ["disk"] });
  });
});

describe("weeklyDue", () => {
  it("is Sunday from nine in Cairo", () => {
    expect(weeklyDue(new Date("2026-12-20T06:59:00Z"))).toBeNull();
    expect(weeklyDue(new Date("2026-12-20T07:00:00Z"))).toBe("2026-12-20");
    expect(weeklyDue(new Date("2026-12-21T07:00:00Z"))).toBeNull();
  });
});

describe("announcement", () => {
  it("needs a text, and only a safe link", () => {
    expect(parseAnnouncement({ ar: " ", en: "" })).toEqual({ ok: false, error: "text" });
    expect(parseAnnouncement({ ar: "س".repeat(201) })).toEqual({ ok: false, error: "text" });
    for (const href of ["javascript:alert(1)", "//evil.test", "http://x.test", "/a b"]) expect(parseAnnouncement({ ar: "نص", href })).toEqual({ ok: false, error: "href" });
    expect(parseAnnouncement({ ar: "نص", until: "soon" })).toEqual({ ok: false, error: "until" });
    expect(parseAnnouncement({ ar: " نص ", href: "/quran", until: "2026-12-31" })).toEqual({ ok: true, value: { ar: "نص", en: "", href: "/quran", until: "2026-12-31" } });
  });
  it("shows only in a language that has a text, until the end of its last day in Cairo", () => {
    const a = { id: "x", ar: "نص", en: "", href: "/quran", until: "2026-12-20" };
    expect(shownAnnouncement(a, "ar", new Date("2026-12-20T21:59:00Z"))).toEqual({ id: "x", text: "نص", href: "/ar/quran" });
    expect(shownAnnouncement(a, "ar", new Date("2026-12-20T22:00:00Z"))).toBeNull();
    expect(shownAnnouncement(a, "en", new Date("2026-12-20T10:00:00Z"))).toBeNull();
    expect(shownAnnouncement({ ...a, href: "https://x.test/a" }, "ar", new Date("2026-12-20T10:00:00Z"))?.href).toBe("https://x.test/a");
  });
});

describe("owner e-mails", () => {
  it("say what is wrong and what came back", () => {
    const m = alertEmail({ open: ["الاستماع لا يعمل <b>"], fixed: ["الحديث"], base: "https://tazkeer.app" });
    expect(m.subject).toContain("الاستماع");
    expect(m.text).toContain("✓ رجع للعمل: الحديث");
    expect(m.html).not.toContain("<b>");
  });
  it("leave out the comparison when last week was not measured", () => {
    const n = { web: 10, app: 0, previous: null, signups: 1, users: 8, features: [], plays: 0, topReciter: null, errors: 0, newMessages: 0, diskFull: null };
    expect(weeklyEmail(n, { base: "https://tazkeer.app", from: "أ", to: "ب" }).text).not.toContain("الأسبوع السابق");
    expect(weeklyEmail({ ...n, previous: 5 }, { base: "https://tazkeer.app", from: "أ", to: "ب" }).text).toContain("أعلى بنسبة");
  });
});

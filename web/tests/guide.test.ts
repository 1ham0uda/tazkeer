import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildPhrases, excerpt, phraseRefs } from "@tazkeer/core/alerts/phrases";
import { sections } from "@tazkeer/core/guide/content";
import { buildGuide, guideFor, lookup, nextTip, searchGuide, withTip } from "@tazkeer/core/guide/guide";
import { autoSection, emptyGuideState, parseGuideState, sectionForPath, withSeen, withUsed } from "@tazkeer/core/guide/state";
import { getDictionary } from "@/i18n/dictionaries";
import { hadithAvailable } from "@/features/hadith/content";
import { prayerPhrases } from "@/features/prayer/phrases";
import { dictionaries as appDictionaries } from "../../mobile/src/lib/i18n";

const locales = ["ar", "en"] as const;
const root = path.resolve(__dirname, "../..");

describe("guide content", () => {
  it("has unique ids in their own section, text in both languages and at least one step everywhere", () => {
    const ids = sections.flatMap((x) => x.tasks.map((t) => t.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of sections) for (const t of x.tasks) expect(t.id.startsWith(`${x.id}.`), t.id).toBe(true);
    for (const surface of ["web", "app"] as const)
      for (const x of guideFor(surface))
        for (const t of x.tasks) {
          expect(t.steps.length, t.id).toBeGreaterThan(0);
          for (const l of locales) for (const v of [t.title, ...t.steps, ...(t.tip ? [t.tip] : []), ...(t.note ? [t.note] : [])]) expect(v[l].trim(), t.id).not.toBe("");
        }
  });

  it("names only buttons that exist on that surface, in both languages", () => {
    for (const [surface, dicts] of [["web", { ar: getDictionary("ar"), en: getDictionary("en") }], ["app", appDictionaries]] as const)
      for (const x of guideFor(surface))
        for (const t of x.tasks)
          for (const st of [...t.steps, ...(t.note ? [t.note] : [])])
            for (const l of locales)
              for (const m of st[l].matchAll(/\{([^}]+)\}/g)) expect(lookup(dicts[l], m[1]), `${surface} ${t.id} ${m[1]}`).toBeTruthy();
  });

  it("leads only to pages that exist", () => {
    const web = path.join(root, "web/src/app/[locale]");
    const app = path.join(root, "mobile/src/app");
    for (const x of sections)
      for (const t of x.tasks) {
        const w = t.go?.web?.replace(/^\/quran\/page\/\d+$/, "/quran/page/[page]").replace(/^\/adhkar\/\w+$/, "/adhkar/[id]");
        if (w) expect(existsSync(path.join(web, w, "page.tsx")), `${t.id} ${w}`).toBe(true);
        const a = t.go?.app;
        if (a) expect(["", "/index"].flatMap((i) => [`${a}${i}.tsx`, `/(tabs)${a}${i}.tsx`]).some((f) => existsSync(path.join(app, f))), `${t.id} ${a}`).toBe(true);
      }
  });

  it("leaves no braces in the finished text", () => {
    for (const l of locales) {
      expect(JSON.stringify(buildGuide("web", getDictionary(l), l).map((x) => x.tasks.map((t) => [t.steps, t.note])))).not.toMatch(/[{}]/);
      expect(JSON.stringify(buildGuide("app", appDictionaries[l], l).map((x) => x.tasks.map((t) => [t.steps, t.note])))).not.toMatch(/[{}]/);
    }
  });

  it("is searchable without hamza or diacritics", () => {
    const g = buildGuide("web", getDictionary("ar"), "ar");
    expect(searchGuide(g, "احفظ ايه").length + searchGuide(g, "تحفظ ايه").length).toBeGreaterThan(0);
    expect(searchGuide(g, "zzz")).toEqual([]);
    expect(searchGuide(g, " ")).toBe(g);
  });
});

describe("guide pages", () => {
  it("finds the section of a page", () => {
    expect(sectionForPath("web", "/")).toBe("start");
    expect(sectionForPath("app", "/")).toBe("prayer");
    expect(sectionForPath("web", "/quran/page/12")).toBe("reader");
    expect(sectionForPath("web", "/quran/2/tafsir")).toBe("reader");
    expect(sectionForPath("web", "/quran/search")).toBe("quran");
    expect(sectionForPath("app", "/quran/read")).toBe("reader");
    expect(sectionForPath("app", "/prayer-settings")).toBe("prayer");
    expect(sectionForPath("web", "/privacy")).toBeNull();
    expect(sectionForPath("web", "/alerts")).toBeNull();
    for (const surface of ["web", "app"] as const)
      for (const p of ["/", "/quran", "/quran/page/1", "/listen", "/alerts", "/more", "/account", "/settings", "/prayer-times"]) {
        const id = sectionForPath(surface, p);
        if (id) expect(guideFor(surface).some((x) => x.id === id), `${surface} ${p}`).toBe(true);
      }
  });

  it("opens by itself once, never on quiet pages, and not when switched off", () => {
    const s = emptyGuideState;
    expect(autoSection("web", "/quran", s)).toBe("quran");
    expect(autoSection("web", "/quran", withSeen(s, "quran"))).toBeNull();
    expect(autoSection("web", "/admin", s)).toBeNull();
    expect(autoSection("web", "/account/login", s)).toBeNull();
    expect(autoSection("web", "/quran", { ...s, auto: false })).toBeNull();
    expect(autoSection("app", "/quran", s)).toBe("start");
    expect(autoSection("app", "/quran", withSeen(s, "start"))).toBe("quran");
  });
});

describe("feature tips", () => {
  const g = buildGuide("web", getDictionary("ar"), "ar");
  it("suits the page, stops at two a day, and skips what is already done", () => {
    let s = emptyGuideState;
    const a = nextTip(g, "reader", s, "2026-12-15")!;
    expect(a.section).toBe("reader");
    s = withTip(g, s, a.id, "2026-12-15");
    const b = nextTip(g, "reader", s, "2026-12-15")!;
    expect(b.id).not.toBe(a.id);
    s = withTip(g, s, b.id, "2026-12-15");
    expect(nextTip(g, "reader", s, "2026-12-15")).toBeNull();
    expect(nextTip(g, "reader", s, "2026-12-16")).not.toBeNull();
    expect(nextTip(g, "reader", withUsed(emptyGuideState, a.id), "2026-12-15")!.id).not.toBe(a.id);
    expect(nextTip(g, "reader", { ...emptyGuideState, auto: false }, "2026-12-15")).toBeNull();
  });
  it("shows every tip before repeating one", () => {
    const total = g.flatMap((x) => x.tasks).filter((t) => t.tip).length;
    let s = emptyGuideState;
    const shown: string[] = [];
    for (let i = 0; i < total; i++) {
      const day = `2027-01-${String(i + 1).padStart(2, "0")}`;
      const t = nextTip(g, null, s, day)!;
      shown.push(t.id);
      s = withTip(g, s, t.id, day);
    }
    expect(new Set(shown).size).toBe(total);
    expect(nextTip(g, null, s, "2027-03-01")).not.toBeNull();
  });
  it("reads damaged saved state safely", () => {
    expect(parseGuideState("x")).toEqual(emptyGuideState);
    expect(parseGuideState({ seen: ["quran", 5, "<b>"], count: -2, day: "no" })).toEqual({ ...emptyGuideState, seen: ["quran"] });
  });
});

describe("prayer phrases", () => {
  it("cuts exactly what is stored, with its diacritics", () => {
    expect(excerpt("TEST أَبْ تَجْ\nدٍ end", ["اب", "د"])).toBe("أَبْ تَجْ دٍ");
    expect(excerpt("TEST", ["x", "y"])).toBeNull();
    expect(buildPhrases(() => null)).toEqual([]);
  });
  it.runIf(hadithAvailable())("finds all five in the published edition, unchanged", () => {
    const found = prayerPhrases();
    expect(found.map((x) => x.prayer)).toEqual(phraseRefs.map((r) => r.prayer));
  });
});

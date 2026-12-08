import { describe, expect, it } from "vitest";
import { localeDirection, negotiateLocale, switchLocalePath } from "@/i18n/config";
import ar from "@/i18n/dictionaries/ar.json";
import en from "@/i18n/dictionaries/en.json";

function keyPaths(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object") return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
}

describe("dictionaries", () => {
  it("have identical keys in Arabic and English", () => {
    expect(keyPaths(ar).sort()).toEqual(keyPaths(en).sort());
  });

  it("have no empty strings", () => {
    for (const dict of [ar, en]) {
      const flat = JSON.stringify(dict);
      expect(flat).not.toContain('""');
    }
  });
});

describe("locale direction", () => {
  it("is RTL for Arabic and LTR for English", () => {
    expect(localeDirection.ar).toBe("rtl");
    expect(localeDirection.en).toBe("ltr");
  });
});

describe("negotiateLocale", () => {
  it.each([
    [null, "ar"],
    ["", "ar"],
    ["en-US,en;q=0.9", "en"],
    ["ar-EG,ar;q=0.9,en;q=0.8", "ar"],
    ["fr-FR,fr;q=0.9,en;q=0.5", "en"],
    ["fr-FR,de;q=0.8", "ar"],
    ["en;q=0.4,ar;q=0.8", "ar"],
    ["en;q=0", "ar"],
  ])("%s -> %s", (header, expected) => {
    expect(negotiateLocale(header)).toBe(expected);
  });
});

describe("switchLocalePath", () => {
  it.each([
    ["/ar", "en", "/en"],
    ["/ar/quran/1", "en", "/en/quran/1"],
    ["/en/", "ar", "/ar/"],
    ["/", "en", "/en"],
    ["/about", "ar", "/ar/about"],
  ] as const)("%s -> %s", (path, target, expected) => {
    expect(switchLocalePath(path, target)).toBe(expected);
  });
});

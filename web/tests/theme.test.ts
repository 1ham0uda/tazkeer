import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isThemeChoice, resolveTheme } from "@/lib/theme";

describe("theme", () => {
  it("resolves system to the OS preference", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("rejects unknown stored values", () => {
    expect(isThemeChoice("sepia")).toBe(false);
    expect(isThemeChoice(null)).toBe(false);
    expect(isThemeChoice("dark")).toBe(true);
  });

  it("uses tokens identical to design/identity (run npm run sync-tokens)", () => {
    const source = readFileSync(new URL("../../design/identity/tokens/tazkeer-theme.css", import.meta.url), "utf8");
    const copy = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
    expect(copy).toBe(source);
  });

  it("keeps the four owner-selected base colours", () => {
    const tokens = readFileSync(new URL("../src/styles/tokens.css", import.meta.url), "utf8");
    for (const hex of ["#BD9278", "#30252D", "#F3EDE7", "#503C4B"]) expect(tokens).toContain(hex);
  });
});

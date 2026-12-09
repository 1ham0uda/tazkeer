import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { accountEmail, CODE_MINUTES, emailPage, MAX_ATTEMPTS, normalizeCode } from "@/features/account/emails";
import { mailConfig, publicUrl } from "@/server/mail";

describe("email codes", () => {
  it("accepts six digits typed in any common form", () => {
    expect(normalizeCode("123456")).toBe("123456");
    expect(normalizeCode(" 123 456 ")).toBe("123456");
    expect(normalizeCode("123-456")).toBe("123456");
    expect(normalizeCode("١٢٣٤٥٦")).toBe("123456");
    expect(normalizeCode("۱۲۳۴۵۶")).toBe("123456");
  });

  it("rejects anything else", () => {
    for (const bad of ["12345", "1234567", "12a456", "", null, 123456, "1".repeat(50)]) expect(normalizeCode(bad)).toBeNull();
  });

  it("keeps codes short-lived and guesses few", () => {
    expect(CODE_MINUTES.reset).toBe(30);
    expect(CODE_MINUTES.verify).toBe(48 * 60);
    expect(MAX_ATTEMPTS).toBe(5);
  });
});

describe("account email", () => {
  const base = "https://tazkeer.app";
  it("puts the code in the text and only a plain page address in the link", () => {
    for (const locale of ["ar", "en"] as const)
      for (const purpose of ["verify", "reset"] as const) {
        const m = accountEmail({ locale, purpose, name: "Sam", code: "042917", base });
        expect(m.text).toContain("042917");
        expect(m.html).toContain("042917");
        const hrefs = [...m.html.matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
        expect(hrefs).toEqual([emailPage(base, locale, purpose), `${base}/${locale}/contact`]);
        expect(hrefs.join(" ")).not.toContain("042917");
        expect(m.html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      }
  });

  it("escapes the display name in the HTML part", () => {
    const m = accountEmail({ locale: "en", purpose: "verify", name: '<img src=x onerror="1">', code: "000000", base });
    expect(m.html).not.toContain("<img");
    expect(m.html).toContain("&lt;img");
  });
});

describe("mail settings", () => {
  it("defaults to the no-reply sender and the public site address", () => {
    expect(mailConfig({}).from).toBe("no-reply@tazkeer.app");
    expect(mailConfig({}).key).toBe("");
    expect(publicUrl({})).toBe("https://tazkeer.app");
    expect(publicUrl({ TAZKEER_PUBLIC_URL: "http://localhost:3100/" })).toBe("http://localhost:3100");
  });
});

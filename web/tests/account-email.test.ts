import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { accountEmail, emailLink, TOKEN_HOURS } from "@/features/account/emails";
import { mailConfig, publicUrl } from "@/server/mail";

describe("account email links", () => {
  it("puts the token in the fragment so the browser never sends it to our server", () => {
    const link = emailLink("https://tazkeer.app", "ar", "reset", "abc_DEF-123");
    expect(link).toBe("https://tazkeer.app/ar/account/reset#token=abc_DEF-123");
    expect(new URL(link).search).toBe("");
    expect(emailLink("https://tazkeer.app", "en", "verify", "x")).toBe("https://tazkeer.app/en/account/verify#token=x");
  });

  it("keeps links short-lived", () => {
    expect(TOKEN_HOURS.reset).toBe(1);
    expect(TOKEN_HOURS.verify).toBe(48);
  });
});

describe("account email", () => {
  const base = "https://tazkeer.app";
  it("has a button with the link, the link as text, and the right direction", () => {
    for (const locale of ["ar", "en"] as const)
      for (const purpose of ["verify", "reset"] as const) {
        const link = emailLink(base, locale, purpose, "TOKEN");
        const m = accountEmail({ locale, purpose, name: "Sam", link, base });
        expect(m.text).toContain(link);
        const hrefs = [...m.html.matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
        expect(hrefs).toEqual([link, `${base}/${locale}/contact`]);
        expect(m.html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      }
  });

  it("escapes the display name in the HTML part", () => {
    const m = accountEmail({ locale: "en", purpose: "verify", name: '<img src=x onerror="1">', link: "https://tazkeer.app/en/account/verify#token=a", base });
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

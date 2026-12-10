import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { hashPassword, verifyPassword } = await import("@/server/password");
const { normalizeEmail, normalizeName, parsePlace, validPassword } = await import("@/server/validate");
const { isAppClient, sameOrigin, rateLimited } = await import("@/server/http");

describe("password hashing", () => {
  it("verifies the right password and rejects others", async () => {
    const hash = await hashPassword("synthetic-test-password");
    expect(hash.startsWith("scrypt$32768$8$1$")).toBe(true);
    expect(hash).not.toContain("synthetic-test-password");
    expect(await verifyPassword("synthetic-test-password", hash)).toBe(true);
    expect(await verifyPassword("synthetic-test-passworD", hash)).toBe(false);
    expect(await verifyPassword("anything", "garbage")).toBe(false);
  });

  it("salts each hash", async () => {
    expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
  });
});

describe("input validation", () => {
  it("normalises emails", () => {
    expect(normalizeEmail("  Reader@Example.COM ")).toBe("reader@example.com");
    expect(normalizeEmail("no-at-sign")).toBeNull();
    expect(normalizeEmail(42)).toBeNull();
  });

  it("checks names and passwords", () => {
    expect(normalizeName("  A   B ")).toBe("A B");
    expect(normalizeName(" ")).toBeNull();
    expect(normalizeName("x".repeat(81))).toBeNull();
    expect(validPassword("1234567")).toBe(false);
    expect(validPassword("12345678")).toBe(true);
  });

  it("accepts only real surah/ayah/page places", () => {
    expect(parsePlace({ surah: 2, ayah: 286, page: 49 })).toEqual({ surah: 2, ayah: 286, page: 49 });
    expect(parsePlace({ surah: 1, ayah: 8, page: 1 })).toBeNull();
    expect(parsePlace({ surah: 115, ayah: 1, page: 1 })).toBeNull();
    expect(parsePlace({ surah: 1, ayah: 1, page: 605 })).toBeNull();
    expect(parsePlace({ surah: "1", ayah: 1, page: 1 })).toBeNull();
    expect(parsePlace(null)).toBeNull();
  });
});

describe("request guards", () => {
  const req = (headers: Record<string, string>) => new Request("http://x/api", { method: "POST", headers });

  it("requires a same-origin Origin header for writes", () => {
    expect(sameOrigin(req({ origin: "https://tazkeer.app", host: "tazkeer.app" }))).toBe(true);
    expect(sameOrigin(req({ origin: "https://evil.example", host: "tazkeer.app" }))).toBe(false);
    expect(sameOrigin(req({ host: "tazkeer.app" }))).toBe(false);
  });

  it("recognises the app only without an Origin header", () => {
    expect(isAppClient(req({ "x-tazkeer-client": "app" }))).toBe(true);
    expect(isAppClient(req({ "x-tazkeer-client": "app", origin: "https://evil.example" }))).toBe(false);
    expect(isAppClient(req({ "x-tazkeer-client": "web" }))).toBe(false);
    expect(isAppClient(req({}))).toBe(false);
  });

  it("limits repeated attempts", () => {
    const key = `test-${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(rateLimited(key, 3)).toBe(false);
    expect(rateLimited(key, 3)).toBe(true);
  });
});

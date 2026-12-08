import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { safePagePath } from "@/features/contact/definitions";
import { adminEmails, cleanBody, isUuid, parseContact } from "@/server/contact";

describe("contact form input", () => {
  it("accepts a minimal message and fills defaults", () => {
    const r = parseContact({ kind: "bug", body: "  TEST_TEXT_DO_NOT_SHIP  " });
    expect(r).toEqual({ ok: true, value: { kind: "bug", body: "TEST_TEXT_DO_NOT_SHIP", email: null, name: null, page: null, locale: "ar" } });
  });

  it("rejects an unknown kind, an empty body and a bad email", () => {
    expect(parseContact({ kind: "spam", body: "x" })).toEqual({ ok: false, error: "invalid_kind" });
    expect(parseContact({ kind: "bug", body: "   " })).toEqual({ ok: false, error: "invalid_body" });
    expect(parseContact({ kind: "bug", body: "x", email: "not-an-email" })).toEqual({ ok: false, error: "invalid_email" });
    expect(parseContact(null)).toEqual({ ok: false, error: "invalid" });
  });

  it("lowercases the email and treats an empty one as none", () => {
    const a = parseContact({ kind: "question", body: "x", email: " Someone@Example.COM " });
    expect(a.ok && a.value.email).toBe("someone@example.com");
    const b = parseContact({ kind: "question", body: "x", email: "" });
    expect(b.ok && b.value.email).toBeNull();
  });

  it("limits the body to 5000 characters and strips control characters", () => {
    expect(cleanBody("a".repeat(5000))).toHaveLength(5000);
    expect(cleanBody("a".repeat(5001))).toBeNull();
    expect(cleanBody("one\r\ntwo\u0007\tthree")).toBe("one\ntwo\tthree");
  });

  it("keeps only same-site page paths", () => {
    expect(safePagePath("/ar/adhkar/morning")).toBe("/ar/adhkar/morning");
    expect(safePagePath("/en")).toBe("/en");
    expect(safePagePath("/ar/hadith?x=1#h2")).toBe("/ar/hadith?x=1#h2");
    for (const bad of ["https://evil.example/ar", "//evil.example/ar", "/fr/x", "/ar/\\x", "/ar/<script>", "javascript:alert(1)", 42, "/ar" + "x".repeat(400)]) {
      expect(safePagePath(bad)).toBeNull();
    }
  });
});

describe("admin accounts", () => {
  it("reads a comma-separated list and ignores invalid entries", () => {
    expect([...adminEmails(" A@Example.com, ,nope, b@example.org")]).toEqual(["a@example.com", "b@example.org"]);
    expect(adminEmails(undefined).size).toBe(0);
  });

  it("accepts only canonical UUIDs as ticket ids", () => {
    expect(isUuid("0b7c3d52-6a7e-4c1b-9d0f-2f3a4b5c6d7e")).toBe(true);
    expect(isUuid("1 or 1=1")).toBe(false);
  });
});

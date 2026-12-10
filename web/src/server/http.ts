import "server-only";
import { NextResponse } from "next/server";

/**
 * A request from the Tazkeer app (stage M4): it carries the app client header
 * and no Origin. Browsers always send Origin on cross-site writes, and a
 * custom header from another site would need a CORS preflight this API never
 * grants, so a web page cannot pass for the app.
 */
export function isAppClient(request: Request): boolean {
  return request.headers.get("x-tazkeer-client") === "app" && !request.headers.get("origin");
}

/** Reject cross-site writes: the Origin must match the Host the request came to (the app is checked by isAppClient). */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const error = (code: string, status: number) => json({ error: code }, status);

export async function readJson(request: Request, maxChars = 10_000): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (text.length > maxChars) return null;
    const value = JSON.parse(text);
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

/**
 * Small in-process limiter for login and sign-up attempts (one app instance).
 * Keys can contain an IP address, so entries are swept once their newest hit
 * is more than an hour old (ADR 0007: nothing about IPs is kept longer).
 */
const hits = new Map<string, number[]>();
const KEEP_MS = 60 * 60_000;
const sweep = setInterval(() => {
  const cutoff = Date.now() - KEEP_MS;
  for (const [k, times] of hits) if ((times.at(-1) ?? 0) < cutoff) hits.delete(k);
}, 10 * 60_000);
sweep.unref?.();
export function rateLimited(key: string, max = 10, windowMs = 15 * 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) hits.clear();
  return recent.length > max;
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

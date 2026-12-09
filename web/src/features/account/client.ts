/** Browser-side helpers for the account API (ADR 0007). */

export const AUTH_HINT_COOKIE = "tz_auth"; // keep in sync with server/session.ts

/** A non-secret hint that a session cookie exists, so signed-out visitors make no API calls. */
export function hasAuthHint(): boolean {
  return typeof document !== "undefined" && document.cookie.split("; ").some((c) => c === `${AUTH_HINT_COOKIE}=1`);
}

export function clearAuthHint(): void {
  document.cookie = `${AUTH_HINT_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
}

export type Me = { email: string; displayName: string; admin: boolean; unreadReplies: number; verified: boolean; reminders: boolean };
export type Place = { surah: number; ayah: number; page: number };
export type Bookmark = Place & { createdAt: string };

export async function api<T>(path: string, init?: { method?: string; body?: unknown }): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  try {
    const res = await fetch(path, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      credentials: "same-origin",
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) clearAuthHint();
    return res.ok ? { ok: true, data: data as T } : { ok: false, status: res.status, error: (data as { error?: string }).error ?? "server" };
  } catch {
    return { ok: false, status: 0, error: "network" };
  }
}

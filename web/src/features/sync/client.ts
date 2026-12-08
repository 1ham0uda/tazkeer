"use client";

import { api, hasAuthHint } from "@/features/account/client";

/** Browser side of /api/state (ADR 0010). All calls are no-ops when signed out. */
export async function fetchState<T>(name: string): Promise<{ data: T | null; updatedAt: number } | null> {
  if (!hasAuthHint()) return null;
  const r = await api<{ data: T | null; updatedAt: number }>(`/api/state?name=${encodeURIComponent(name)}`);
  return r.ok ? r.data : null;
}

/** Saves a document; if the account holds a newer copy, returns it instead. */
export async function pushState<T>(name: string, data: T, updatedAt: number): Promise<{ newer?: { data: T; updatedAt: number } } | null> {
  if (!hasAuthHint()) return null;
  const r = await api<{ ok: boolean; data?: T; updatedAt: number }>("/api/state", { method: "PUT", body: { name, data, updatedAt } });
  if (!r.ok) return null;
  return r.data.ok ? {} : { newer: { data: r.data.data as T, updatedAt: r.data.updatedAt } };
}

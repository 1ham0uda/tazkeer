"use client";

/**
 * Passes a query from the site search to a section's own search page without
 * putting it in the URL (queries stay out of addresses and logs).
 */
const KEY = "tazkeer.search.handoff";

export function handOff(query: string) {
  try {
    sessionStorage.setItem(KEY, query);
  } catch {}
}

export function takeHandoff(): string | null {
  try {
    const q = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return q && q.length <= 200 ? q : null;
  } catch {
    return null;
  }
}

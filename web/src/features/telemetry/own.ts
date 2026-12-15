import { hasAuthHint } from "@/features/account/client";

/**
 * Keeps administrators out of the visit counts (ADR 0025). The browser itself
 * remembers that an administrator uses it and stays silent while signed in, so
 * the server never has to look at an account to decide what to count.
 */
const KEY = "tazkeer-admin-browser";

export function markAdminBrowser(admin: boolean): void {
  try {
    if (admin) window.localStorage.setItem(KEY, "1");
    else window.localStorage.removeItem(KEY);
  } catch {}
}

export function isAdminBrowser(): boolean {
  try {
    return hasAuthHint() && window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

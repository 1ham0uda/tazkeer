// Signing in and out on the phone, and account changes, through the website's
// API (same accounts as the website, stage M4).
import type { Locale } from "@/lib/i18n";
import { clearCounts } from "@/features/counts/counts";
import { applyPrayerFromAccount } from "@/features/prayer/PrayerPrefs";
import { bookmarkQueue, bookmarks, lastPlace } from "@/features/quran/reading";
import { clearAllDirty } from "@/features/sync/dirty";
import { syncNow } from "@/features/sync/engine";
import { clearSettingsDoc } from "@/features/sync/settings";
import { clearTasbih } from "@/features/tasbih/store";
import { emptyPrefs } from "@tazkeer/core/prayer/prefs";
import { api } from "./api";
import { clearSession, markExpired, saveSession, updateAccount, type AccountUser } from "./session";
import { forgetListening } from "@/features/audio/listening";
import { stop as stopRecitation } from "@/features/audio/player";
import { clearFasting } from "@/features/tracker/fasting";
import { clearTracker } from "@/features/tracker/store";

export type Me = AccountUser & { verified: boolean; reminders: boolean; unreadReplies: number };
type AuthReply = { email: string; displayName: string; token?: string };

async function begin(r: Awaited<ReturnType<typeof api<AuthReply>>>): Promise<string | null> {
  if (!r.ok) return r.error;
  if (!r.data.token) return "server";
  await saveSession(r.data.token, { email: r.data.email, displayName: r.data.displayName });
  markExpired(false);
  // Join: what was saved on this phone while signed out is merged into the account.
  void syncNow(undefined, true);
  return null;
}

/** Returns null on success, or an error code from the website's dictionary (account.errors). */
export async function signIn(email: string, password: string, locale: Locale): Promise<string | null> {
  return begin(await api<AuthReply>("/api/auth/login", { method: "POST", body: { email, password, locale }, auth: false }));
}

export async function signUp(name: string, email: string, password: string, locale: Locale): Promise<string | null> {
  return begin(await api<AuthReply>("/api/auth/signup", { method: "POST", body: { name, email, password, locale }, auth: false }));
}

export async function requestReset(email: string, locale: Locale): Promise<string | null> {
  const r = await api("/api/auth/forgot", { method: "POST", body: { email, locale }, auth: false });
  return r.ok ? null : r.error;
}

/**
 * Private data leaves the phone with the account, as on the website: today's
 * counts, tasbih, prayer location and choices, bookmarks and reading place,
 * and changes waiting to be sent. Display choices (language, theme, text size)
 * stay. Downloaded content stays.
 */
function forgetPrivateData() {
  stopRecitation();
  forgetListening();
  clearTracker();
  clearFasting();
  clearCounts();
  clearTasbih();
  bookmarks.set([]);
  bookmarkQueue.set([]);
  lastPlace.set(null);
  applyPrayerFromAccount(emptyPrefs, 0);
  clearSettingsDoc();
  clearAllDirty();
}

export async function signOut(): Promise<void> {
  // Ends the session on the server too (best effort: with no connection it expires on its own).
  await api("/api/auth/logout", { method: "POST", body: {} });
  await clearSession();
  forgetPrivateData();
  markExpired(false);
}

export async function deleteAccount(password: string): Promise<string | null> {
  const r = await api("/api/account", { method: "DELETE", body: { password } });
  if (!r.ok) return r.error;
  await clearSession();
  forgetPrivateData();
  return null;
}

export async function fetchMe(): Promise<Me | null> {
  const r = await api<Me>("/api/auth/me");
  if (!r.ok) return null;
  updateAccount({ email: r.data.email, displayName: r.data.displayName });
  return r.data;
}

export async function changeName(name: string): Promise<string | null> {
  const r = await api<{ displayName?: string }>("/api/account", { method: "PATCH", body: { name } });
  if (!r.ok) return r.error;
  await fetchMe();
  return null;
}

export async function changePassword(current: string, next: string): Promise<string | null> {
  const r = await api("/api/account/password", { method: "POST", body: { current, next } });
  return r.ok ? null : r.error;
}

export async function resendVerify(locale: Locale): Promise<string | null> {
  const r = await api("/api/account/verify", { method: "POST", body: { locale } });
  return r.ok ? null : r.error;
}

export async function setReminders(on: boolean): Promise<string | null> {
  const r = await api("/api/account/reminders", { method: "PUT", body: { on } });
  return r.ok ? null : r.error;
}

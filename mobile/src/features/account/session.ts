// The signed-in account on this phone (stage M4). The session token is kept
// in the phone's secure storage (Keychain / Keystore), never in plain storage;
// the name and email shown in the app are kept with the other settings.
import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";
import { createStore } from "@/lib/store";

const TOKEN_KEY = "tazkeer.session";
export type AccountUser = { email: string; displayName: string };

const user = createStore<AccountUser | null>("tazkeer-account-v1", (v) => {
  const u = v as AccountUser | null;
  return u && typeof u.email === "string" && typeof u.displayName === "string" ? { email: u.email, displayName: u.displayName } : null;
});

let token: string | null | undefined;
/** The token, read once from secure storage. */
export function sessionToken(): string | null {
  if (token === undefined) {
    try {
      token = SecureStore.getItem(TOKEN_KEY);
    } catch {
      token = null;
    }
  }
  return token;
}

/** True when this phone holds a session (it may still be found expired by the server). */
export const signedIn = () => !!sessionToken() && !!user.get();
export const currentAccount = () => (signedIn() ? user.get() : null);
export const useAccount = () => {
  const u = user.use();
  return u && sessionToken() ? u : null;
};

export async function saveSession(t: string, u: AccountUser) {
  await SecureStore.setItemAsync(TOKEN_KEY, t, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK });
  token = t;
  user.set(u);
}

export const updateAccount = (u: AccountUser) => user.set(u);

export async function clearSession() {
  token = null;
  user.set(null);
  await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
}

// "Signed in but the server said the session ended": shown on the account screen.
let expired = false;
const listeners = new Set<() => void>();
export const markExpired = (v: boolean) => {
  expired = v;
  listeners.forEach((l) => l());
};
export const useExpired = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => expired,
  );

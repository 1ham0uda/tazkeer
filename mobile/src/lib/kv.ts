// Small settings kept on the phone (expo-sqlite key-value store). Nothing here
// leaves the device.
import Storage from "expo-sqlite/kv-store";

export function readText(key: string): string | null {
  try {
    return Storage.getItemSync(key);
  } catch {
    return null;
  }
}

export function writeText(key: string, value: string): void {
  try {
    Storage.setItemSync(key, value);
  } catch {
    // Not saved; the choice still applies until the app closes.
  }
}

export function removeText(key: string): void {
  try {
    Storage.removeItemSync(key);
  } catch {
    // Already gone or storage unavailable.
  }
}

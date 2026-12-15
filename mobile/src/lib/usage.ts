// Whether this phone is counted in the anonymous usage totals (ADR 0026).
// On until the person turns it off in Settings.
import { useSyncExternalStore } from "react";
import { readText, writeText } from "./kv";

const KEY = "tazkeer.usageCount";
const listeners = new Set<() => void>();
let on: boolean | null = null;

const get = () => (on ??= readText(KEY) !== "off");
export function setUsageCount(value: boolean) {
  on = value;
  writeText(KEY, value ? "on" : "off");
  listeners.forEach((l) => l());
}
export const useUsageCount = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    get,
  );

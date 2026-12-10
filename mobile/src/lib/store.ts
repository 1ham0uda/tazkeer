// A small kv-backed store with React subscription. Values stay on the phone.
import { useSyncExternalStore } from "react";
import { readText, writeText } from "./kv";

export function createStore<T>(key: string, parse: (raw: unknown) => T) {
  let value: T | undefined;
  const listeners = new Set<() => void>();
  const get = (): T => {
    if (value === undefined) {
      let raw: unknown = null;
      try {
        raw = JSON.parse(readText(key) ?? "null");
      } catch {
        raw = null;
      }
      value = parse(raw);
    }
    return value;
  };
  const set = (next: T | ((prev: T) => T)) => {
    value = typeof next === "function" ? (next as (prev: T) => T)(get()) : next;
    writeText(key, JSON.stringify(value));
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  const use = () => useSyncExternalStore(subscribe, get, get);
  return { get, set, use, subscribe };
}

/** The same, kept in memory only (state that should not outlive the app, such as progress). */
export function createMemoryStore<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const get = () => value;
  const set = (next: T | ((prev: T) => T)) => {
    value = typeof next === "function" ? (next as (prev: T) => T)(value) : next;
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  const use = () => useSyncExternalStore(subscribe, get, get);
  return { get, set, use, subscribe };
}

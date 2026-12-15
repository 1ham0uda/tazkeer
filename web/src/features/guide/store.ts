import { useSyncExternalStore } from "react";
import { emptyGuideState, parseGuideState, withUsed, type GuideState } from "@tazkeer/core/guide/state";

/**
 * What the guide has shown in this browser, and what the person already does.
 * Never sent anywhere (docs/19_USER_GUIDE_PLAN.md).
 */
const KEY = "tazkeer-guide";
const listeners = new Set<() => void>();
let cache: GuideState | null = null;

export function guideState(): GuideState {
  if (cache) return cache;
  try {
    cache = parseGuideState(JSON.parse(window.localStorage.getItem(KEY) ?? "null"));
  } catch {
    cache = emptyGuideState;
  }
  return cache;
}

export function setGuideState(next: GuideState) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Not saved; it still holds until the page closes.
  }
  listeners.forEach((l) => l());
}

export const useGuideState = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    guideState,
    () => emptyGuideState,
  );

/** The person just did this, so it is never suggested as a tip. */
export function markUsed(task: string) {
  const s = guideState();
  const next = withUsed(s, task);
  if (next !== s) setGuideState(next);
}

/** Opens the guide for this page (the "?" button). */
export const OPEN_EVENT = "tazkeer-guide-open";

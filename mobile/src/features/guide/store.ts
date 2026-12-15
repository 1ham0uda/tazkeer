// What the guide has shown on this phone, and what the person already does.
// Never sent anywhere (docs/19_USER_GUIDE_PLAN.md).
import { parseGuideState, withUsed } from "@tazkeer/core/guide/state";
import { createMemoryStore, createStore } from "@/lib/store";

export const guideStore = createStore("tazkeer.guide", parseGuideState);
/** Goes up each time the "?" button is pressed. */
export const guideRequests = createMemoryStore(0);

/** The app opened for the very first time: the cards do the job, so no tip. */
export const firstOpening = guideStore.get().seen.length === 0;

/** The person just did this, so it is never suggested as a tip. */
export function markUsed(task: string) {
  const s = guideStore.get();
  const next = withUsed(s, task);
  if (next !== s) guideStore.set(next);
}

"use client";

import { useSyncExternalStore } from "react";
import { getHijriOffset, subscribeHijriOffset } from "./hijri";

/** Re-renders when the reader changes the Hijri adjustment; 0 during server rendering. */
export const useHijriOffset = () => useSyncExternalStore(subscribeHijriOffset, getHijriOffset, () => 0);

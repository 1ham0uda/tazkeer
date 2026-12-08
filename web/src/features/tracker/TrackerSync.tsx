"use client";

import { useEffect } from "react";
import { syncProgress } from "@/features/adhkar/progress";
import { syncFasting } from "@/features/fasting/store";
import { syncTasbih } from "@/features/tasbih/store";
import { pull } from "./store";

/**
 * On every page load while signed in, sends what was recorded in this browser
 * to the account and refreshes the local copy: tracker (ADR 0008), today's
 * counts and the tasbih list (ADR 0010). Does nothing when signed out.
 */
export function TrackerSync() {
  useEffect(() => {
    void pull();
    void syncProgress();
    void syncTasbih();
    void syncFasting();
  }, []);
  return null;
}

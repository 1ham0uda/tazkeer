"use client";

import { useEffect } from "react";
import { pull } from "./store";

/**
 * On every page load while signed in, sends what was recorded in this browser
 * to the account and refreshes the local copy (ADR 0008). Does nothing when
 * signed out.
 */
export function TrackerSync() {
  useEffect(() => {
    void pull();
  }, []);
  return null;
}

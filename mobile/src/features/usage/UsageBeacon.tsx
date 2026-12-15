// Counts which section of the app is open, for the totals on the owner's
// dashboard (ADR 0026). Only the section's name leaves the phone ("/quran",
// never the page or the surah), without the account, and with a number made up
// at each start that is never stored. Offline, or turned off in Settings,
// nothing is sent or kept for later.
import { randomUUID } from "expo-crypto";
import { usePathname } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";
import { SITE } from "@/lib/site";
import { usePrefs } from "@/lib/prefs";
import { useUsageCount } from "@/lib/usage";

const BEAT_MS = 45_000;
const tab = randomUUID().replace(/-/g, "").slice(0, 16);

/** The first tab is the prayer screen; every other address starts with its section. */
function sectionOf(path: string): string {
  const first = path.split("/")[1] ?? "";
  return /^[a-z-]+$/.test(first) ? `/${first}` : "/prayer-times";
}

export function UsageBeacon() {
  const { locale } = usePrefs();
  const on = useUsageCount() && !__DEV__;
  const section = sectionOf(usePathname());

  useEffect(() => {
    if (!on) return;
    const send = (beat?: true) => {
      if (AppState.currentState !== "active") return;
      // No account token on purpose: the count must not be linkable to a person.
      fetch(`${SITE}/api/telemetry`, {
        method: "POST",
        headers: { "x-tazkeer-client": "app", "content-type": "application/json" },
        body: JSON.stringify({ path: section, locale, tab, beat }),
        credentials: "omit",
      }).catch(() => {});
    };
    send();
    const id = setInterval(() => send(true), BEAT_MS);
    return () => clearInterval(id);
  }, [on, section, locale]);
  return null;
}

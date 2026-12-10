// A tap on a prayer-time notification with the adhan opens the adhan screen,
// which plays the full adhan (the notification itself can only play the
// opening). Taps long after the prayer time just open the app.
import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { isMuezzin } from "@tazkeer/core/alerts/adhan";
import { readText, writeText } from "@/lib/kv";

const LATE_MS = 30 * 60_000;
const HANDLED_KEY = "tazkeer.alerts.adhanOpened";

export function AdhanOpener() {
  const last = Notifications.useLastNotificationResponse();
  // Kept across launches, so the same tap never opens the adhan twice.
  const handled = useRef<string | null>(readText(HANDLED_KEY));
  useEffect(() => {
    if (!last || last.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const n = last.notification;
    const key = `${n.request.identifier}@${n.date}`;
    if (handled.current === key) return;
    handled.current = key;
    writeText(HANDLED_KEY, key);
    const d = n.request.content.data as { prayer?: unknown; adhan?: unknown; at?: unknown } | undefined;
    if (!d || !isMuezzin(d.adhan) || typeof d.prayer !== "string") return;
    if (typeof d.at === "number" && Date.now() - d.at > LATE_MS) return;
    router.push({ pathname: "/adhan", params: { prayer: d.prayer, muezzin: d.adhan } });
  }, [last]);
  return null;
}

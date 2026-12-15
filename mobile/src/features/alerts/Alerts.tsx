// Prayer notifications, scheduled on the phone with expo-notifications
// (local only; remote push is disabled in app.json). The plan comes from
// packages/core/src/alerts/plan.ts and is rescheduled when the app opens or
// comes back, and when the place, calculation, language or choices change.
// iOS keeps at most 64 waiting notifications, so the plan is a rolling window.
import * as Notifications from "expo-notifications";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Platform } from "react-native";
import { ALERTS_STORAGE_KEY, anyAlertOn, coveredUntil, parseAlertPrefs, planAlerts, type AlertPrefs } from "@tazkeer/core/alerts/plan";
import { formatTime } from "@tazkeer/core/prayer/calc";
import { countryDefault } from "@tazkeer/core/prayer/defaults";
import { adhanChannel, clipName, hasClip } from "@/features/alerts/adhanAudio";
import { alarmAuthorization, alarmsSupported, cancelAlarms, replaceAlarms } from "../../../modules/tazkeer-alarm";
import { alarmSound, fullAdhan } from "@tazkeer/core/alerts/adhan";
import { phraseFor } from "@/content/phrases";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { fill, minutesText } from "@/lib/i18n";
import { readText, writeText } from "@/lib/kv";
import { usePrefs } from "@/lib/prefs";

const SIGNATURE_KEY = "tazkeer.alerts.signature";
const UNTIL_KEY = "tazkeer.alerts.until";
const CHANNEL_SOUND = "prayer";
const CHANNEL_SILENT = "prayer-silent";
/** Full-screen alarms kept waiting at once (about four days of prayers). */
const MAX_ALARMS = 20;

// Show the notification even when the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export type Permission = "unknown" | "granted" | "denied" | "blocked";

type Value = {
  prefs: AlertPrefs;
  update: (p: AlertPrefs) => void;
  permission: Permission;
  /** Asks the system (only called from a tap). Returns true when allowed. */
  ask: () => Promise<boolean>;
  until: string | null;
};

const Ctx = createContext<Value | null>(null);

async function readPermission(): Promise<Permission> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return "granted";
  return p.canAskAgain ? (p.status === "undetermined" ? "unknown" : "denied") : "blocked";
}

/** Cancels the prayer notifications only; other reminders (the khatma plan's, ids "khatma:…") stay. */
async function cancelPrayerAlerts() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => !n.identifier.startsWith("khatma:")).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

async function ensureChannels(t: { soundOn: string; soundOff: string; adhan: string }, prefs: AlertPrefs) {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_SOUND, { name: t.soundOn, importance: Notifications.AndroidImportance.HIGH, sound: "default" });
  await Notifications.setNotificationChannelAsync(CHANNEL_SILENT, { name: t.soundOff, importance: Notifications.AndroidImportance.DEFAULT, sound: null });
  if (prefs.sound === "adhan") {
    await Notifications.setNotificationChannelAsync(adhanChannel(prefs.muezzin), { name: t.adhan, importance: Notifications.AndroidImportance.HIGH, sound: clipName(prefs.muezzin) });
  }
}

/** Sound and Android channel for one notification: the adhan only at the prayer time itself. */
function soundFor(prefs: AlertPrefs, kind: "time" | "before"): { sound: string | boolean; channelId: string } {
  if (prefs.sound === "silent") return { sound: false, channelId: CHANNEL_SILENT };
  if (prefs.sound === "adhan" && kind === "time" && hasClip(prefs.muezzin)) return { sound: clipName(prefs.muezzin), channelId: adhanChannel(prefs.muezzin) };
  return { sound: true, channelId: CHANNEL_SOUND };
}

export function AlertsProvider({ children }: { children: ReactNode }) {
  const { prefs: prayer } = usePrayerPrefs();
  const { t, locale, colors } = usePrefs();
  const [prefs, setPrefs] = useState<AlertPrefs>(() => {
    try {
      return parseAlertPrefs(JSON.parse(readText(ALERTS_STORAGE_KEY) ?? "null"));
    } catch {
      return parseAlertPrefs(null);
    }
  });
  const [permission, setPermission] = useState<Permission>("unknown");
  const [until, setUntil] = useState<string | null>(() => readText(UNTIL_KEY));
  const busy = useRef(false);

  const update = useCallback((p: AlertPrefs) => {
    const next = parseAlertPrefs(p);
    setPrefs(next);
    writeText(ALERTS_STORAGE_KEY, JSON.stringify(next));
  }, []);

  const ask = useCallback(async () => {
    const r = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
    const now = await readPermission();
    setPermission(now);
    return r.granted || now === "granted";
  }, []);

  const reschedule = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const perm = await readPermission();
      setPermission(perm);
      const loc = prayer.location;
      if (perm !== "granted" || !loc || !anyAlertOn(prefs)) {
        if (readText(SIGNATURE_KEY)) {
          await cancelPrayerAlerts();
          await cancelAlarms();
          writeText(SIGNATURE_KEY, "");
          writeText(UNTIL_KEY, "");
          setUntil(null);
        }
        return;
      }
      const defaults = countryDefault(loc.countryCode);
      const settings = { method: prayer.method ?? defaults.method, madhab: prayer.madhab ?? defaults.madhab, highLatitude: prayer.highLatitude };
      let plan = planAlerts(new Date(), loc, settings, prefs);
      // The prayer times ring as full-screen alarms when chosen and allowed (iOS 26+, Android 8+);
      // otherwise everything is a notification.
      const useAlarms = prefs.style === "alarm" && prefs.sound !== "silent" && alarmsSupported() && (await alarmAuthorization()) === "authorized";
      if (useAlarms) {
        const times = plan.filter((p) => p.kind === "time");
        if (times.length > MAX_ALARMS) {
          const end = times[MAX_ALARMS].fireAt.getTime();
          plan = plan.filter((p) => p.fireAt.getTime() < end);
        }
      }
      const notify = useAlarms ? plan.filter((p) => p.kind === "before") : plan;
      const a = t.app.alerts;
      const place = loc.source === "gps" ? fill(t.prayer.nearLabel, { city: loc.name }) : loc.name;
      const signature = JSON.stringify([locale, prefs.sound, prefs.muezzin, useAlarms, hasClip(prefs.muezzin), prefs.phrases, place, plan.map((p) => `${p.id}@${p.fireAt.getTime()}`)]);
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      if (signature === readText(SIGNATURE_KEY) && scheduled.filter((n) => !n.identifier.startsWith("khatma:")).length === notify.length) return;

      await ensureChannels(a, prefs);
      await cancelPrayerAlerts();
      if (useAlarms) {
        await replaceAlarms(
          plan
            .filter((p) => p.kind === "time")
            .map((p) => ({
              epochSeconds: p.fireAt.getTime() / 1000,
              title: fill(a.adhanTitle, { prayer: t.prayer.names[p.prayer] }),
              stopLabel: a.alarmStop,
              channel: a.alarmChannel,
              sound: prefs.sound === "adhan" ? alarmSound(fullAdhan(prefs.muezzin, p.prayer).file) : "",
            })),
          colors.brandPrimary,
        );
      } else {
        await cancelAlarms();
      }
      for (const p of notify) {
        const name = t.prayer.names[p.prayer];
        const time = formatTime(p.prayerAt, loc.timeZone, locale);
        const snd = soundFor(prefs, p.kind);
        // At the prayer time only; unchanged and with its book (ADR 0027).
        const phrase = prefs.phrases && p.kind === "time" ? phraseFor(p.prayer, locale) : null;
        await Notifications.scheduleNotificationAsync({
          identifier: p.id,
          content: {
            title: name,
            body: p.kind === "time" ? fill(a.bodyTime, { prayer: name, time, place }) + (phrase ? `\n${phrase.text}\n${phrase.book}` : "") : fill(a.bodyBefore, { prayer: name, n: minutesText(prefs.before, locale), time }),
            sound: snd.sound,
            // A tap on the prayer-time notification opens the full adhan (AdhanOpener).
            data: { prayer: p.prayer, kind: p.kind, at: p.fireAt.getTime(), adhan: prefs.sound === "adhan" && p.kind === "time" ? prefs.muezzin : null },
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.fireAt, channelId: snd.channelId },
        });
      }
      const last = coveredUntil(plan);
      writeText(SIGNATURE_KEY, signature);
      writeText(UNTIL_KEY, last ?? "");
      setUntil(last);
    } catch {
      // Scheduling failed (for example, the system refused): try again next time the app opens.
      writeText(SIGNATURE_KEY, "");
    } finally {
      busy.current = false;
    }
  }, [prayer, prefs, t, locale, colors.brandPrimary]);

  useEffect(() => {
    void reschedule();
  }, [reschedule]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && void reschedule());
    return () => sub.remove();
  }, [reschedule]);

  const value = useMemo<Value>(() => ({ prefs, update, permission, ask, until: until || null }), [prefs, update, permission, ask, until]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAlerts(): Value {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAlerts outside AlertsProvider");
  return v;
}

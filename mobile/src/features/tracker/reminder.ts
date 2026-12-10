// The khatma plan's daily reminder (phone only): a local notification at a time
// the user picks, saying today's portion. Ids start with "khatma:" so prayer
// notifications (Alerts.tsx) never cancel them. iOS keeps at most 64 waiting
// notifications and prayers use up to 60, so only the next three days are
// scheduled; it is redone when the app opens and whenever a page is marked.
import * as Notifications from "expo-notifications";
import { addDaysTo, localDate, type Entry } from "@tazkeer/core/tracker/definitions";
import { khatma, khatmaPlan } from "@tazkeer/core/tracker/stats";
import { createStore } from "@/lib/store";

export type ReminderPrefs = { on: boolean; hour: number; minute: number };
const parse = (v: unknown): ReminderPrefs => {
  const o = (v ?? {}) as Partial<ReminderPrefs>;
  const hour = Number.isInteger(o.hour) && o.hour! >= 0 && o.hour! < 24 ? o.hour! : 20;
  const minute = Number.isInteger(o.minute) && o.minute! >= 0 && o.minute! < 60 ? o.minute! : 0;
  return { on: o.on === true, hour, minute };
};
export const reminderStore = createStore<ReminderPrefs>("tazkeer-khatma-reminder-v1", parse);

const DAYS_AHEAD = 3;
const PREFIX = "khatma:";

async function cancelKhatmaReminders() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => n.identifier.startsWith(PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

export type ReminderTexts = { title: string; body: (pages: number, from: number | null) => string };

let running: Promise<void> | null = null;
let again = false;

/** Schedules the next reminders from the tracker list, or removes them when off, finished or not allowed. */
export function scheduleKhatmaReminder(list: Entry[], texts: ReminderTexts): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    try {
      do {
        again = false;
        await cancelKhatmaReminders();
        const prefs = reminderStore.get();
        if (!prefs.on) continue;
        const perm = await Notifications.getPermissionsAsync();
        if (!perm.granted && perm.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) continue;
        const k = khatma(list);
        const now = new Date();
        const today = localDate(now);
        for (let i = 0; i < DAYS_AHEAD; i++) {
          const day = addDaysTo(today, i);
          const plan = khatmaPlan(list, k, day);
          if (!plan || plan.done || plan.daysLeft === 0) break;
          const left = plan.todayTarget - plan.readToday;
          if (left <= 0) continue; // today's portion is already read
          const [y, m, d] = day.split("-").map(Number);
          const at = new Date(y, m - 1, d, prefs.hour, prefs.minute);
          if (at <= now) continue;
          await Notifications.scheduleNotificationAsync({
            identifier: `${PREFIX}${day}`,
            content: { title: texts.title, body: texts.body(left, plan.nextPage), sound: false, data: { kind: "khatma" } },
            trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
          });
        }
      } while (again);
    } catch {
      // The system refused; tried again next time the app opens or a page is marked.
    } finally {
      running = null;
    }
  })();
  return running;
}

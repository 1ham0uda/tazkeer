// Keeps the home-screen widgets current (mounted once in the root layout).
// Everything is computed on the phone, as in the app: the prayer times from
// the saved place, the khatma portion from the tracker. Nothing is sent away.
// iOS gets a timeline, so the prayer widget moves on to the next prayer by
// itself for the next few days; Android gets a snapshot each time the app runs.
import { countryDefault } from "@tazkeer/core/prayer/defaults";
import { formatTime, type CalcSettings } from "@tazkeer/core/prayer/calc";
import { upcomingPrayers } from "@tazkeer/core/prayer/upcoming";
import type { PrayerKey } from "@tazkeer/core/prayer/methods";
import type { SavedLocation } from "@tazkeer/core/prayer/prefs";
import { addDaysTo, localDate, type Entry } from "@tazkeer/core/tracker/definitions";
import { khatma, khatmaPlan, nextUnreadPage } from "@tazkeer/core/tracker/stats";
import { requireOptionalNativeModule } from "expo";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { useTrackerList } from "@/features/tracker/store";
import { fill, type Dictionary } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import type { KhatmaWidgetProps, PrayerWidgetProps } from "./types";

/** How many days of prayers the iOS timeline holds. */
const DAYS = 3;

type Texts = Dictionary;

function prayerProps(t: Texts, locale: string, loc: SavedLocation | null, p: { key: PrayerKey; at: Date } | undefined): PrayerWidgetProps {
  const base = { title: t.app.widgets.prayerName, empty: t.app.widgets.noPlace };
  if (!loc || !p) return { ...base, name: "", time: "", at: 0, place: "" };
  return { ...base, name: t.prayer.names[p.key], time: formatTime(p.at, loc.timeZone, locale), at: p.at.getTime(), place: loc.name };
}

export function khatmaProps(t: Texts, locale: string, list: Entry[], day: string): KhatmaWidgetProps {
  const w = t.app.widgets;
  const tr = t.tracker;
  const nf = new Intl.NumberFormat(locale);
  const title = w.khatmaName;
  const k = khatma(list);
  const plan = khatmaPlan(list, k, day);
  if (plan?.done) return { title, line: tr.planDone, sub: "", progress: null, page: null };
  if (plan && plan.daysLeft > 0) {
    return {
      title,
      line: fill(tr.planToday, { n: nf.format(plan.todayTarget) }),
      sub: fill(tr.planReadToday, { n: nf.format(plan.readToday), total: nf.format(plan.todayTarget) }),
      progress: Math.min(1, plan.readToday / Math.max(1, plan.todayTarget)),
      page: plan.nextPage,
    };
  }
  if (k.pagesRead === 0) return { title, line: w.noKhatma, sub: "", progress: null, page: null };
  const next = nextUnreadPage(k);
  return {
    title,
    line: next ? fill(w.nextPage, { p: nf.format(next) }) : tr.planDone,
    sub: fill(w.khatmaPercent, { n: nf.format(Math.round(k.percent)) }),
    progress: null,
    page: next,
  };
}

// Loaded only when this build has the widget module (an older build would
// otherwise fail at start).
type Layouts = typeof import("./layouts");
let layouts: Layouts | null | undefined;
function widgets(): Layouts | null {
  if (layouts === undefined) layouts = requireOptionalNativeModule("ExpoWidgets") ? (require("./layouts") as Layouts) : null;
  return layouts;
}

function push(t: Texts, locale: string, loc: SavedLocation | null, settings: CalcSettings | null, list: Entry[]) {
  const w = widgets();
  if (!w) return;
  const { PrayerWidget, KhatmaWidget } = w;
  const now = new Date();
  const prayers = loc && settings ? upcomingPrayers(loc, settings, now, DAYS) : [];
  const today = localDate(now);
  if (Platform.OS === "ios") {
    // An entry now, then one at each prayer's time showing the prayer after it.
    const entries = [{ date: now, props: prayerProps(t, locale, loc, prayers[0]) }];
    prayers.slice(0, -1).forEach((p, i) => entries.push({ date: p.at, props: prayerProps(t, locale, loc, prayers[i + 1]) }));
    PrayerWidget.updateTimeline(entries);
    // The khatma portion starts again at midnight.
    const [y, m, d] = addDaysTo(today, 1).split("-").map(Number);
    KhatmaWidget.updateTimeline([
      { date: now, props: khatmaProps(t, locale, list, today) },
      { date: new Date(y, m - 1, d), props: khatmaProps(t, locale, list, addDaysTo(today, 1)) },
    ]);
  } else {
    PrayerWidget.updateSnapshot(prayerProps(t, locale, loc, prayers[0]));
    KhatmaWidget.updateSnapshot(khatmaProps(t, locale, list, today));
  }
}

export function WidgetSync() {
  const { t, locale } = usePrefs();
  const { prefs } = usePrayerPrefs();
  const { list } = useTrackerList();
  const loc = prefs.location;
  const method = loc ? (prefs.method ?? countryDefault(loc.countryCode).method) : null;
  const madhab = loc ? (prefs.madhab ?? countryDefault(loc.countryCode).madhab) : null;

  useEffect(() => {
    const settings = method && madhab ? { method, madhab, highLatitude: prefs.highLatitude } : null;
    const run = () => {
      try {
        push(t, locale, loc, settings, list);
      } catch {
        // No widget support in this build (or the system refused): nothing to update.
      }
    };
    const timer = setTimeout(run, 1000); // marks come in bursts
    const sub = AppState.addEventListener("change", (s) => s === "active" && run());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [t, locale, loc, method, madhab, prefs.highLatitude, list]);
  return null;
}

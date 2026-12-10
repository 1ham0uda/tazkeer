// The app icon's long-press menu: prayer times, Qibla and, once something has
// been read, "continue reading" at the last page. Mounted in the tabs layout
// (the router handles the chosen action there).
import * as QuickActions from "expo-quick-actions";
import { useQuickActionRouting } from "expo-quick-actions/router";
import { useEffect } from "react";
import { lastPlace } from "@/features/quran/reading";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";

export function QuickActionsSync() {
  const { t, locale } = usePrefs();
  const last = lastPlace.use();
  useQuickActionRouting();
  useEffect(() => {
    const s = t.app.shortcuts;
    const nf = new Intl.NumberFormat(locale);
    const items: QuickActions.Action[] = [
      { id: "prayer", title: s.prayer, icon: "symbol:clock", params: { href: "/" } },
      { id: "qibla", title: s.qibla, icon: "symbol:location.north.circle", params: { href: "/qibla" } },
    ];
    if (last) items.push({ id: "read", title: s.read, subtitle: fill(s.readAt, { p: nf.format(last.page) }), icon: "symbol:book", params: { href: `/quran/read?page=${last.page}` } });
    void QuickActions.setItems(items).catch(() => undefined);
  }, [t, locale, last]);
  return null;
}

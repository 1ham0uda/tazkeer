import { router, type Href } from "expo-router";
import type { IconName } from "@/lib/icons";
import { useAccount } from "@/features/account/session";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Card, ListRow, Screen, Txt } from "@/lib/ui";

export default function More() {
  const { t } = usePrefs();
  const account = useAccount();
  const items: { icon: IconName; title: string; href: Href }[] = [
    { icon: "search", title: t.siteSearch.title, href: "/search" },
    { icon: "user", title: account ? fill(t.account.greeting, { name: account.displayName }) : t.account.logIn, href: "/account" },
    { icon: "check", title: t.nav.tracker, href: "/tracker" },
    { icon: "calendar", title: t.hijri.page.title, href: "/hijri" },
    { icon: "headphones", title: t.audio.title, href: "/listen" },
    { icon: "book", title: t.nav.hadith, href: "/hadith" },
    { icon: "star", title: t.nav.names, href: "/names" },
    { icon: "beads", title: t.nav.tasbih, href: "/tasbih" },
    { icon: "bell", title: t.app.alerts.title, href: "/alerts" },
    { icon: "gear", title: t.app.settings, href: "/settings" },
    { icon: "info", title: t.credits.title, href: "/sources" },
  ];
  return (
    <Screen>
      <Txt size="title" accessibilityRole="header">{t.app.more}</Txt>
      <Card>
        {items.map((it, i) => (
          <ListRow key={it.title} first={i === 0} icon={it.icon} title={it.title} onPress={() => router.push(it.href)} />
        ))}
      </Card>
    </Screen>
  );
}

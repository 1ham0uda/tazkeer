// Everything that is not a tab, in sections: the account and search first,
// then the day's tools, the library, settings and alerts, and the sources.
import { router, type Href } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useAccount } from "@/features/account/session";
import { fill } from "@/lib/i18n";
import { Icon, type IconName } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";
import { Card, ListRow, Screen, Txt, PageHeader } from "@/lib/ui";
import { GlanceRing } from "@/features/tracker/Glance";

type Item = { icon: IconName; title: string; href: Href };

export default function More() {
  const { t, colors } = usePrefs();
  const account = useAccount();
  const m = t.app.moreSections;
  const sections: { title: string; items: Item[] }[] = [
    {
      title: m.daily,
      items: [
        { icon: "compass", title: t.app.tabs.qibla, href: "/qibla" },
        { icon: "beads", title: t.nav.tasbih, href: "/tasbih" },
        { icon: "check", title: t.nav.tracker, href: "/tracker" },
        { icon: "calendar", title: t.hijri.page.title, href: "/hijri" },
      ],
    },
    {
      title: m.library,
      items: [
        { icon: "book", title: t.nav.hadith, href: "/hadith" },
        { icon: "star", title: t.nav.names, href: "/names" },
      ],
    },
    {
      title: m.setup,
      items: [
        { icon: "bell", title: t.app.alerts.title, href: "/alerts" },
        { icon: "gear", title: t.app.settings, href: "/settings" },
      ],
    },
    { title: m.about, items: [{ icon: "help", title: t.guide.title, href: "/guide" }, { icon: "info", title: t.credits.title, href: "/sources" }] },
  ];

  return (
    <Screen>
      <PageHeader trailing={<GlanceRing />} icon="grid" title={t.app.more} />

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/account")}
        style={({ pressed }) => StyleSheet.flatten([styles.account, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle, opacity: pressed ? 0.8 : 1 }])}
      >
        <View style={[styles.avatar, { backgroundColor: colors.brandPrimary }]}>
          <Icon name="user" size={26} color={colors.onPrimary} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: "700" }}>{account ? fill(t.account.greeting, { name: account.displayName }) : t.account.logIn}</Txt>
          <Txt tone="secondary" size="small" numberOfLines={2}>
            {account ? account.email : t.app.account.syncTitle}
          </Txt>
        </View>
        <Icon name="chevron-end" size={18} color={colors.textSecondary} />
      </Pressable>

      <Pressable
        accessibilityRole="search"
        onPress={() => router.push("/search")}
        style={({ pressed }) => StyleSheet.flatten([styles.search, { backgroundColor: colors.bgSurface, borderColor: colors.controlOutline, opacity: pressed ? 0.8 : 1 }])}
      >
        <Icon name="search" size={20} color={colors.textSecondary} />
        <Txt tone="secondary">{t.siteSearch.title}</Txt>
      </Pressable>

      {sections.map((sec) => (
        <View key={sec.title} style={{ gap: 8 }}>
          <Txt tone="secondary" size="small" style={{ fontWeight: "700", paddingHorizontal: 4 }} accessibilityRole="header">
            {sec.title}
          </Txt>
          <Card style={{ paddingVertical: 4 }}>
            {sec.items.map((it, i) => (
              <ListRow key={it.title} first={i === 0} icon={it.icon} title={it.title} onPress={() => router.push(it.href)} />
            ))}
          </Card>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  account: { flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1, borderRadius: 16, padding: 14 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  search: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1.5, borderRadius: 12, minHeight: 50, paddingHorizontal: 14 },
});

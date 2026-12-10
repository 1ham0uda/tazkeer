// Adhkar index: morning and evening first, then the most used chapters, then all.
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, TextInput } from "react-native";
import { matches } from "@tazkeer/core/search/fold";
import { AFTER_PRAYER, FEATURED, MORNING_EVENING, SESSIONS, SLEEP, WAKING, loadCategories, loadCategory } from "@/content/adhkar";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Card, ListRow, Screen, Txt, PageHeader } from "@/lib/ui";
import { GlanceRing } from "@/features/tracker/Glance";

export default function AdhkarIndex() {
  const { t, locale, colors, rtl } = usePrefs();
  const a = t.adhkar;
  const nf = new Intl.NumberFormat(locale);
  const [filter, setFilter] = useState("");
  const all = loadCategories();
  const title = (c: { ar: string; en: string }) => (locale === "ar" ? c.ar : c.en);
  const count = (n: number) => (n === 1 ? a.itemCountOne : fill(a.itemCount, { n: nf.format(n) }));
  const shown = useMemo(() => all.filter((c) => c.id !== MORNING_EVENING && (matches(c.ar, filter) || matches(c.en, filter))).sort((x, y) => x.id - y.id), [all, filter]);
  const me = loadCategory(MORNING_EVENING);

  return (
    <Screen>
      <PageHeader trailing={<GlanceRing />} icon="sun" title={a.title} lead={a.lead} />
      <Card>
        {SESSIONS.map((s, i) => (
          <ListRow key={s} first={i === 0} icon={s === "morning" ? "sun" : "moon"} title={a.sessionTitle[s]} subtitle={me ? count(me.items.length) : undefined} onPress={() => router.push({ pathname: "/adhkar/[id]", params: { id: s } })} />
        ))}
        {FEATURED.map((id) => {
          const c = loadCategory(id);
          return c ? <ListRow key={id} icon={id === AFTER_PRAYER ? "prayer" : id === WAKING ? "sunrise" : id === SLEEP ? "sleep" : undefined} title={title(c)} subtitle={count(c.items.length)} onPress={() => router.push({ pathname: "/adhkar/[id]", params: { id: String(id) } })} /> : null;
        })}
      </Card>
      <Txt size="large" accessibilityRole="header">{a.allChapters}</Txt>
      <TextInput
        value={filter}
        onChangeText={setFilter}
        placeholder={a.filterPlaceholder}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={a.filterLabel}
        autoCorrect={false}
        style={StyleSheet.flatten([styles.input, { color: colors.textPrimary, borderColor: colors.controlOutline, backgroundColor: colors.bgSurface, textAlign: rtl ? "right" : "left" }])}
      />
      {shown.length === 0 ? (
        <Txt tone="secondary">{a.noMatch}</Txt>
      ) : (
        <Card>
          {shown.map((c, i) => (
            <ListRow key={c.id} first={i === 0} number={nf.format(c.id)} title={title(c)} subtitle={count(c.items.length)} onPress={() => router.push({ pathname: "/adhkar/[id]", params: { id: String(c.id) } })} />
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1.5, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 17 },
});

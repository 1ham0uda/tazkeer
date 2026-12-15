// The whole guide: every task of the app, step by step, with a search box.
import { router, useLocalSearchParams, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { searchGuide } from "@tazkeer/core/guide/guide";
import { TaskBody, useGuide } from "@/features/guide/GuideHost";
import { Icon } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, PageHeader, Screen, SearchField, Txt } from "@/lib/ui";

export default function GuideScreen() {
  const { t, locale, colors } = usePrefs();
  const g = t.guide;
  const guide = useGuide();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const [query, setQuery] = useState("");
  const [openSection, setOpenSection] = useState<string | null>(section ?? null);
  const [openTask, setOpenTask] = useState<string | null>(null);
  const searching = !!query.trim();
  const found = useMemo(() => searchGuide(guide, query), [guide, query]);
  return (
    <Screen>
      <Back />
      <PageHeader icon="help" title={g.title} lead={g.lead} />
      <SearchField value={query} onChange={setQuery} placeholder={g.searchPlaceholder} label={g.searchLabel} />
      {found.length === 0 && <Txt tone="secondary">{g.none}</Txt>}
      {found.map((x) => {
        const open = searching || openSection === x.id;
        return (
          <Card key={x.id} style={{ paddingVertical: 4 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              disabled={searching}
              onPress={() => setOpenSection(open ? null : x.id)}
              style={({ pressed }) => StyleSheet.flatten([styles.row, { opacity: pressed ? 0.7 : 1 }])}
            >
              <Icon name={x.icon} size={24} color={colors.brandAccent} />
              <Txt style={{ flex: 1, fontWeight: "700" }}>{x.title}</Txt>
              {!searching && <Icon name={open ? "minus" : "plus"} size={18} color={colors.textSecondary} />}
            </Pressable>
            {open &&
              x.tasks.map((task) => {
                const shown = searching || openTask === task.id;
                return (
                  <View key={task.id} style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.borderSubtle, paddingBottom: shown ? 8 : 0, gap: 8 }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: shown }}
                      disabled={searching}
                      onPress={() => setOpenTask(shown ? null : task.id)}
                      style={({ pressed }) => StyleSheet.flatten([styles.row, { opacity: pressed ? 0.7 : 1 }])}
                    >
                      <Txt style={{ flex: 1, fontWeight: shown ? "700" : "500" }}>{task.title}</Txt>
                      {!searching && <Icon name={shown ? "minus" : "chevron-end"} size={18} color={colors.textSecondary} />}
                    </Pressable>
                    {shown && (
                      <>
                        <TaskBody task={task} titled={false} />
                        {task.go && <Button kind="link" label={g.tryIt} icon="chevron-end" onPress={() => router.navigate(task.go as Href)} />}
                      </>
                    )}
                  </View>
                );
              })}
          </Card>
        );
      })}
      <Button kind="link" label={g.contact} onPress={() => void Linking.openURL(`https://tazkeer.app/${locale}/contact`)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, paddingVertical: 8 },
});

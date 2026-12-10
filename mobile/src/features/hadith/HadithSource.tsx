// Source, numbering, grading and review notes for hadith, as on the website (ADR 0009).
import { Linking, Text } from "react-native";
import type { HadithMeta } from "@/content/hadith";
import { usePrefs } from "@/lib/prefs";
import { SITE } from "@/lib/site";
import { Button, Txt } from "@/lib/ui";

export function HadithSource({ meta }: { meta: HadithMeta }) {
  const { t, locale, colors } = usePrefs();
  const { edition, originalSource } = meta.hadith;
  const parts = t.hadith.source.replace("{version}", edition.source_version.replace("commit-", "")).split(/(\{site\}|\{repo\})/);
  const link = (label: string, url: string, key: number) => (
    <Text key={key} style={{ color: colors.link, textDecorationLine: "underline" }} onPress={() => void Linking.openURL(url)} accessibilityRole="link">
      {label}
    </Text>
  );
  return (
    <>
      <Txt tone="secondary" size="small">
        {parts.map((p, i) => (p === "{site}" ? link(originalSource.name, originalSource.url, i) : p === "{repo}" ? link("hadith-json", edition.source_url, i) : p))}
      </Txt>
      <Txt tone="secondary" size="small">{`${t.hadith.numberNote} ${t.hadith.noGrading}`}</Txt>
      <Txt tone="secondary" size="small">{t.hadith.reviewNote}</Txt>
      <Button kind="link" label={t.app.report} onPress={() => void Linking.openURL(`${SITE}/${locale}/contact`)} />
    </>
  );
}

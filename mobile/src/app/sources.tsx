// Sources and licences inside the app (ADR 0019): every content source is
// credited as on the website's /credits page, with Tanzil's notice in full,
// and the recitations' source and terms.
import { useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { adhanSources, muezzins } from "@tazkeer/core/alerts/adhan";
import { adhkarManifest } from "@/content/adhkar";
import { namesManifest } from "@/content/names";
import { notesManifest } from "@/content/notes";
import { packs } from "@/content/packs";
import { loadSurah, quranManifest } from "@/content/quran";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Screen, Txt, PageHeader } from "@/lib/ui";

import { SITE } from "@/lib/site";
import { LinkedText } from "@/lib/ui";

export default function Sources() {
  const { t, locale, colors } = usePrefs();
  const [notice, setNotice] = useState(false);
  const q = t.quran;
  const qm = quranManifest();
  const nm = notesManifest().notes;
  const am = adhkarManifest().adhkar;
  const mm = namesManifest().names;
  const built = packs();
  // The recitations are listed here with the other sources, as on the website (stage M5).
  const software = t.credits.software;

  return (
    <Screen>
      <Back />
      <PageHeader icon="info" title={t.credits.title} />
      <Txt size="large" accessibilityRole="header">{t.credits.contentHeading}</Txt>

      <Card>
        <Txt style={styles.h}>{t.nav.quran}</Txt>
        <LinkedText template={`${q.source} {site} · ${fill(q.version, { version: qm.quran.edition.source_version })}`} token="{site}" label="tanzil.net" url="https://tanzil.net" />
        <Txt tone="secondary" size="small">{fill(q.fontNote, { font: qm.font.version })}</Txt>
        <Txt tone="secondary" size="small">{t.credits.searchIndex}</Txt>
        <Button kind="link" label={t.app.sources.notice} onPress={() => setNotice((v) => !v)} />
        {notice && (
          <Text style={{ color: colors.textSecondary, fontFamily: "Courier", fontSize: 12, lineHeight: 17, writingDirection: "ltr", textAlign: "left", direction: "ltr" } as never}>
            {loadSurah(1).notice.trim()}
          </Text>
        )}
      </Card>

      <Card>
        <Txt style={styles.h}>{q.notes.open}</Txt>
        <LinkedText template={fill(q.notes.source, { tv: nm.translation.source_version, fv: nm.tafsir.source_version, site: "\u0000" })} token={"\u0000"} label="QuranEnc.com" url="https://quranenc.com" />
        <Txt tone="secondary" size="small">{q.notes.translationNote}</Txt>
        <Txt tone="secondary" size="small">{q.notes.reviewNote}</Txt>
      </Card>

      <Card>
        <Txt style={styles.h}>{t.nav.adhkar}</Txt>
        <LinkedText
          template={fill(t.adhkar.source, {
            book: locale === "ar" ? am.book.ar : am.book.en,
            author: locale === "ar" ? am.book.authorAr : am.book.authorEn,
            version: am.editions.ar.source_version.replace("snapshot-", ""),
            site: "\u0000",
          })}
          token={"\u0000"}
          label="hisnmuslim.com"
          url="https://www.hisnmuslim.com/"
        />
        <Txt tone="secondary" size="small">{t.adhkar.reviewNote}</Txt>
      </Card>

      <Card>
        <Txt style={styles.h}>{t.nav.names}</Txt>
        <LinkedText
          template={fill(t.names.source, { book: mm.book.ar, author: mm.book.authorAr, version: mm.edition.source_version.replace("commit-", ""), repo: "\u0000" })}
          token={"\u0000"}
          label="Names_Of_Allah_Json"
          url="https://github.com/rn0x/Names_Of_Allah_Json"
        />
        <Txt tone="secondary" size="small">{t.names.reviewNote}</Txt>
      </Card>

      <Card>
        <Txt style={styles.h}>{t.audio.title}</Txt>
        <Txt tone="secondary" size="small">{t.audio.sourceText}</Txt>
        <Txt tone="secondary" size="small">{t.audio.riwayaNote}</Txt>
        <Button kind="link" label={t.audio.terms} onPress={() => void Linking.openURL("https://alquran.cloud/terms-and-conditions")} />
      </Card>

      <Card>
        <Txt style={styles.h}>{t.app.alerts.adhanSources}</Txt>
        {muezzins.map((m) => (
          <Txt key={m.id} size="small">{`${m.name[locale]} · ${m.place[locale]}`}</Txt>
        ))}
        {adhanSources.map((a) => (
          <View key={a.file} style={{ gap: 2, paddingVertical: 4 }}>
            <Text style={{ color: colors.link, textDecorationLine: "underline", fontSize: 15, writingDirection: "ltr", textAlign: locale === "ar" ? "right" : "left" }} onPress={() => void Linking.openURL(a.url)}>{a.title}</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13, textDecorationLine: "underline", textAlign: locale === "ar" ? "right" : "left" }} onPress={() => void Linking.openURL(a.licenceUrl)}>{`Internet Archive · ${a.licence}`}</Text>
          </View>
        ))}
        <Txt tone="secondary" size="small">{t.app.alerts.adhanSourcesNote}</Txt>
      </Card>

      <Txt size="large" accessibilityRole="header">{t.credits.softwareHeading}</Txt>
      <Card>
        {software.map(([name, use, licence, url, licenceFile]) => (
          <View key={name} style={{ gap: 2, paddingVertical: 4 }}>
            <Text style={{ color: colors.link, textDecorationLine: "underline", fontSize: 16, writingDirection: "ltr" }} onPress={() => void Linking.openURL(url)}>{name}</Text>
            <Txt tone="secondary" size="small">{`${use} · ${licence}`}</Txt>
            {licenceFile ? <Button kind="link" label={t.credits.licenseText} onPress={() => void Linking.openURL(licenceFile.startsWith("/") ? SITE + licenceFile : licenceFile)} /> : null}
          </View>
        ))}
        <View style={{ gap: 2, paddingVertical: 4 }}>
          <Text style={{ color: colors.link, textDecorationLine: "underline", fontSize: 16, writingDirection: "ltr" }} onPress={() => void Linking.openURL("https://www.unicode.org/copyright.html")}>Unicode CLDR 48</Text>
          <Txt tone="secondary" size="small">{t.app.sources.cldr}</Txt>
        </View>
      </Card>

      <Txt size="large" accessibilityRole="header">{t.app.sources.builtIn}</Txt>
      <Card>
        <Txt tone="secondary" size="small">{t.app.sources.builtInNote}</Txt>
        {Object.entries(built.packs).map(([k, p]) => (
          <Text key={k} style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 18, writingDirection: "ltr", textAlign: locale === "ar" ? "right" : "left" }}>
            {`${k} · ${p.edition} · ${p.sha256.slice(0, 12)}`}
          </Text>
        ))}
      </Card>
      <Button kind="link" label={t.app.report} onPress={() => void Linking.openURL(`${SITE}/${locale}/contact`)} />
    </Screen>
  );
}

const styles = StyleSheet.create({ h: { fontWeight: "700", fontSize: 18 } });

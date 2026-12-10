// Kutub al-Sittah: download each book to the phone, then read it offline (ADR 0019).
import { packVersion } from "@tazkeer/core/hadith/pack";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";
import { bundledBooks, bundledHadithManifest } from "@/content/hadith";
import { cancelDownload, startDownload, useDownload } from "@/features/hadith/downloads";
import { HadithSource } from "@/features/hadith/HadithSource";
import { fetchManifest, HadithPackError, removeBook, useInstalled } from "@/features/hadith/pack";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, Note, Row, Screen, Txt } from "@/lib/ui";

export default function HadithBooks() {
  const { t, locale } = usePrefs();
  const p = t.app.hadithPack;
  const nf = new Intl.NumberFormat(locale);
  const installed = useInstalled();
  const { active, error } = useDownload();
  const [update, setUpdate] = useState<{ checking: boolean; message: string | null; stale: Set<string> }>({ checking: false, message: null, stale: new Set() });
  const anyInstalled = installed && Object.keys(installed).length > 0;

  const checkUpdate = async () => {
    setUpdate({ checking: true, message: null, stale: new Set() });
    try {
      const version = packVersion(await fetchManifest());
      const stale = new Set(Object.entries(installed ?? {}).filter(([, v]) => v.version !== version).map(([slug]) => slug));
      setUpdate({ checking: false, message: stale.size ? p.updateAvailable : p.upToDate, stale });
    } catch (e) {
      setUpdate({ checking: false, message: p.errors[e instanceof HadithPackError ? e.code : "server"], stale: new Set() });
    }
  };

  const confirmRemove = (slug: string, name: string) =>
    Alert.alert(fill(p.removeConfirm, { book: name }), undefined, [
      { text: t.app.back, style: "cancel" },
      { text: p.remove, style: "destructive", onPress: () => void removeBook(slug) },
    ]);

  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{t.hadith.title}</Txt>
      <Txt tone="secondary">{t.hadith.lead}</Txt>
      <Txt tone="secondary" size="small">{`${p.lead} ${p.size} ${p.resumeNote}`}</Txt>
      {anyInstalled && !active && <Button label={p.checkUpdate} icon="reset" onPress={() => void checkUpdate()} disabled={update.checking} />}
      {update.message && <Note>{update.message}</Note>}

      {bundledBooks().map((b) => {
        const name = locale === "ar" ? b.ar : b.en;
        const mine = installed?.[b.slug];
        const downloading = active?.slug === b.slug;
        return (
          <Card key={b.slug}>
            <Txt size="large">{name}</Txt>
            <Txt tone="secondary" size="small">{locale === "ar" ? b.authorAr : b.authorEn}</Txt>
            <Txt tone="secondary" size="small">
              {`${fill(t.hadith.hadithCount, { n: nf.format(b.count) })} · ${mine ? p.onPhone : p.notOnPhone}`}
            </Txt>
            {downloading ? (
              <View style={{ gap: 8 }}>
                <Txt accessibilityLiveRegion="polite">{fill(p.downloading, { done: nf.format(active.done), total: nf.format(active.total || 0) })}</Txt>
                <Button label={p.cancel} onPress={cancelDownload} />
              </View>
            ) : (
              <Row>
                {mine && <Button kind="primary" label={p.open} icon="book" onPress={() => router.push({ pathname: "/hadith/[book]", params: { book: b.slug } })} />}
                {(!mine || update.stale.has(b.slug)) && (
                  <Button kind={mine ? "secondary" : "primary"} label={mine ? p.update : p.download} onPress={() => void startDownload(b.slug)} disabled={!!active} />
                )}
                {mine && <Button kind="link" label={p.remove} onPress={() => confirmRemove(b.slug, name)} />}
              </Row>
            )}
            {error?.slug === b.slug && <Note tone="warning">{p.errors[error.code]}</Note>}
          </Card>
        );
      })}

      <Txt tone="secondary" size="small">{p.privacy}</Txt>
      <HadithSource meta={bundledHadithManifest()} />
    </Screen>
  );
}

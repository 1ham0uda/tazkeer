// The full adhan, opened by a tap on a prayer-time notification (AdhanOpener).
// Starts playing at once; leaving the screen stops it.
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { isMuezzin, muezzinById, DEFAULT_MUEZZIN, type MuezzinId } from "@tazkeer/core/alerts/adhan";
import { playAdhan, stopAdhan } from "@/features/alerts/adhanAudio";
import { phraseFor } from "@/content/phrases";
import { useAlerts } from "@/features/alerts/Alerts";
import { ARABIC_FONT } from "@/features/quran/font";
import { PlayButton } from "@/features/alerts/PlayButton";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Card, PageHeader, Screen, Txt } from "@/lib/ui";

export default function AdhanScreen() {
  const { t, locale } = usePrefs();
  const a = t.app.alerts;
  const params = useLocalSearchParams<{ prayer?: string; muezzin?: string }>();
  const chosen: MuezzinId = isMuezzin(params.muezzin) ? params.muezzin : DEFAULT_MUEZZIN;
  const prayer = typeof params.prayer === "string" && params.prayer in t.prayer.names ? params.prayer : "dhuhr";
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function start() {
    const r = await playAdhan(chosen, prayer, () => setPlaying(false));
    setNote(r.note ? r.note[locale] : null);
    setPlaying(true);
  }

  useEffect(() => {
    void start();
    return () => stopAdhan();
    // Plays once when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const phrase = useAlerts().prefs.phrases ? phraseFor(prayer, locale) : null;
  const m = muezzinById(chosen);
  const name = t.prayer.names[prayer as keyof typeof t.prayer.names];
  return (
    <Screen>
      <Back />
      <PageHeader icon="prayer" title={fill(a.adhanTitle, { prayer: name })} />
      {phrase && (
        <View style={{ gap: 4, paddingVertical: 8 }}>
          <Txt style={{ textAlign: "center", ...(locale === "ar" ? { fontFamily: ARABIC_FONT, fontSize: 22, lineHeight: 42 } : { fontSize: 19, lineHeight: 29 }) }}>{phrase.text}</Txt>
          <Txt tone="secondary" size="small" style={{ textAlign: "center" }}>{phrase.book}</Txt>
        </View>
      )}
      <Card>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <PlayButton
            size={56}
            playing={playing}
            label={playing ? a.adhanStop : a.adhanPlay}
            onPress={() => {
              if (playing) {
                stopAdhan();
                setPlaying(false);
              } else void start();
            }}
          />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size="large">{m.name[locale]}</Txt>
            <Txt tone="secondary" size="small">{m.place[locale]}</Txt>
          </View>
        </View>
        {note && <Txt tone="secondary" size="small">{note}</Txt>}
      </Card>
    </Screen>
  );
}

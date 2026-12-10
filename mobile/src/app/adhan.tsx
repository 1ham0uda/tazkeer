// The full adhan, opened by a tap on a prayer-time notification (AdhanOpener).
// Starts playing at once; leaving the screen stops it.
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { isMuezzin, muezzinById, DEFAULT_MUEZZIN, type MuezzinId } from "@tazkeer/core/alerts/adhan";
import { playAdhan, stopAdhan } from "@/features/alerts/adhanAudio";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, PageHeader, Screen, Txt } from "@/lib/ui";

export default function AdhanScreen() {
  const { t, locale } = usePrefs();
  const a = t.app.alerts;
  const params = useLocalSearchParams<{ prayer?: string; muezzin?: string }>();
  const chosen: MuezzinId = isMuezzin(params.muezzin) ? params.muezzin : DEFAULT_MUEZZIN;
  const prayer = typeof params.prayer === "string" && params.prayer in t.prayer.names ? params.prayer : "dhuhr";
  const [playing, setPlaying] = useState<MuezzinId | null>(null);

  async function start() {
    const r = await playAdhan(chosen, prayer, () => setPlaying(null));
    setPlaying(r.muezzin);
  }

  useEffect(() => {
    void start();
    return () => stopAdhan();
    // Plays once when the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const m = muezzinById(playing ?? chosen);
  const name = t.prayer.names[prayer as keyof typeof t.prayer.names];
  return (
    <Screen>
      <Back />
      <PageHeader icon="prayer" title={fill(a.adhanTitle, { prayer: name })} />
      <Card>
        <Txt size="large">{m.name[locale]}</Txt>
        <Txt tone="secondary" size="small">{m.place[locale]}</Txt>
        {prayer === "fajr" && playing && playing !== chosen && <Txt tone="secondary" size="small">{a.fajrFallback}</Txt>}
        <View style={{ marginTop: 8 }}>
          {playing ? (
            <Button label={a.adhanStop} onPress={() => { stopAdhan(); setPlaying(null); }} />
          ) : (
            <Button label={a.adhanPlay} onPress={() => void start()} />
          )}
        </View>
      </Card>
    </Screen>
  );
}

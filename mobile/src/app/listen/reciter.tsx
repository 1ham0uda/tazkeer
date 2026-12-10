// One reciter: every surah with its length, to play (with the text) or to
// download for listening with no connection (a phone-only addition).
import { formatDuration } from "@tazkeer/core/audio/model";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, Pressable, View } from "react-native";
import { loadSurahList } from "@/content/quran";
import { AudioSourceNote, formatBytes } from "@/features/audio/AudioSource";
import { bytesOnPhone, cancelDownloads, dequeue, enqueue, isDownloaded, removeReciter, removeSurah, useDownloadState, useDownloads } from "@/features/audio/downloads";
import { play, usePlayer } from "@/features/audio/player";
import { reciterName, useReciters } from "@/features/audio/reciters";
import { Icon } from "@/lib/icons";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Back, Button, Card, ListRow, Note, Row, Screen, Txt } from "@/lib/ui";
import { SurahName } from "@/features/quran/SurahName";

export default function ReciterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale, colors } = usePrefs();
  const a = t.audio;
  const d = t.app.audio.downloads;
  const { list } = useReciters();
  const downloads = useDownloads();
  const dl = useDownloadState();
  const player = usePlayer();
  const r = list.find((x) => x.id === id);
  const surahs = loadSurahList();
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  if (!r) {
    return (
      <Screen>
        <Back />
        <Txt>{a.empty}</Txt>
      </Screen>
    );
  }
  const name = reciterName(r, locale);
  const sName = (n: number) => (locale === "ar" ? surahs[n - 1].ar : surahs[n - 1].tr);
  const used = bytesOnPhone(downloads, r.id);
  const total = r.surahSeconds?.reduce((x, y) => x + y, 0) ?? 0;
  const mine = (k: string) => k.startsWith(`${r.id}:`);
  const activeHere = dl.active && mine(dl.active) ? Number(dl.active.split(":")[1]) : null;
  const queuedHere = dl.queue.filter(mine).length;
  const allOnPhone = surahs.every((s) => isDownloaded(downloads, r.id, s.n));
  const errorHere = dl.error && mine(dl.error.key) ? d.errors[dl.error.code] : null;

  const listen = (n: number) => {
    void play({ surah: n, reciter: r.id });
    router.push({ pathname: "/quran/surah", params: { n: String(n) } });
  };
  const confirm = (title: string, onYes: () => void) =>
    Alert.alert(title, undefined, [
      { text: d.cancel, style: "cancel" },
      { text: d.confirm, onPress: onYes },
    ]);

  return (
    <Screen>
      <Back />
      <Txt size="title" accessibilityRole="header">{name}</Txt>
      <Txt tone="secondary">{[a.styles[r.style as keyof typeof a.styles] ?? r.style, total ? fill(a.total, { d: formatDuration(total, locale) }) : ""].filter(Boolean).join(" · ")}</Txt>
      <Txt tone="secondary">{a.reciterLead}</Txt>

      <Card>
        <Txt size="large" accessibilityRole="header">{d.title}</Txt>
        <Txt tone="secondary" size="small">{`${d.lead} ${d.resumeNote}`}</Txt>
        {used > 0 && <Txt size="small">{fill(d.used, { size: formatBytes(used, locale) })}</Txt>}
        {activeHere !== null && <Txt size="small">{`${sName(activeHere)} · ${fill(d.downloading, { done: nf.format(dl.done), total: nf.format(dl.total) })}`}</Txt>}
        {queuedHere > 0 && <Txt tone="secondary" size="small">{fill(d.queued, { n: nf.format(queuedHere) })}</Txt>}
        {errorHere && <Note tone="warning"><Txt>{errorHere}</Txt></Note>}
        <Row>
          {!allOnPhone && activeHere === null && queuedHere === 0 && r.bytes > 0 && (
            <Button
              icon="download"
              label={fill(d.downloadAll, { size: formatBytes(r.bytes, locale) })}
              onPress={() => confirm(fill(d.downloadAllConfirm, { reciter: name, size: formatBytes(r.bytes, locale) }), () => enqueue(r.id, surahs.map((s) => s.n)))}
            />
          )}
          {(activeHere !== null || queuedHere > 0) && <Button label={d.stop} icon="close" onPress={cancelDownloads} />}
          {used > 0 && activeHere === null && <Button label={d.removeAll} onPress={() => confirm(fill(d.removeAllConfirm, { reciter: name }), () => removeReciter(r.id))} />}
        </Row>
      </Card>

      <Txt size="large" accessibilityRole="header">{a.surahs}</Txt>
      <Card>
        {surahs.map((s, i) => {
          const on = isDownloaded(downloads, r.id, s.n);
          const busy = activeHere === s.n;
          const waiting = dl.queue.includes(`${r.id}:${s.n}`);
          const secs = r.surahSeconds?.[s.n - 1];
          const now = player.active && player.reciter === r.id && player.pos?.surah === s.n;
          const sub = [secs ? formatDuration(secs, locale) : "", on ? d.onPhone : busy ? fill(d.downloading, { done: nf.format(dl.done), total: nf.format(dl.total) }) : waiting ? d.queued.replace(/\s*\(.*\)/, "") : ""].filter(Boolean).join(" · ");
          return (
            <ListRow
              key={s.n}
              first={i === 0}
              icon={now ? "headphones" : undefined}
              title={<SurahName number={`${nf.format(s.n)}.`} name={sName(s.n)} />}
              subtitle={sub}
              onPress={() => listen(s.n)}
              trailing={
                <View style={{ flexDirection: "row", gap: 4 }}>
                  {on ? (
                    <SmallButton label={`${d.remove}: ${sName(s.n)}`} onPress={() => removeSurah(r.id, s.n)} icon="close" color={colors.textSecondary} />
                  ) : waiting ? (
                    <SmallButton label={d.cancel} onPress={() => dequeue(r.id, s.n)} icon="close" color={colors.textSecondary} />
                  ) : !busy ? (
                    <SmallButton label={`${d.download}: ${sName(s.n)}`} onPress={() => enqueue(r.id, [s.n])} icon="download" color={colors.link} />
                  ) : null}
                  <SmallButton label={`${a.listenSurah}: ${sName(s.n)}`} onPress={() => void play({ surah: s.n, reciter: r.id })} icon="play" color={colors.link} />
                </View>
              }
            />
          );
        })}
      </Card>
      <AudioSourceNote />
    </Screen>
  );
}

function SmallButton({ label, onPress, icon, color }: { label: string; onPress: () => void; icon: "download" | "close" | "play"; color: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => ({ width: 40, height: 40, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
      <Icon name={icon} size={22} color={color} />
    </Pressable>
  );
}

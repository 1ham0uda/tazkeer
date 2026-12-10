// The recitation player bar, shown at the bottom of every screen once
// playback starts (above the tab bar on the tab screens), with its settings
// sheet: reciter, repeat, a passage to memorise, going on to the next surah,
// following the page, and speed (phone only).
import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AYAH_COUNTS } from "@tazkeer/core/audio/model";
import { loadSurahList } from "@/content/quran";
import { ToggleChip } from "@/features/quran/AyahSheet";
import { Icon, type IconName } from "@/lib/icons";
import { fill } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { Button, Choice, IconButton, RadioRow, Row, Txt } from "@/lib/ui";
import { loadReciters, reciterName, useReciters } from "./reciters";
import { SPEEDS, nextAyah, play, previous, setFollow, setLockScreenLabels, setReciter, setSettings, setSpeed, speedStore, stop, toggle, useFollow, usePlayer } from "./player";

const REPEATS = [1, 2, 3, 5, 10, 0];

function useTitle() {
  const { t, locale } = usePrefs();
  const s = usePlayer();
  const surahs = loadSurahList();
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  const name = (n: number) => (locale === "ar" ? surahs[n - 1].ar : surahs[n - 1].tr);
  const titleOf = (pos: { surah: number; ayah: number; basmala: boolean }) => fill(pos.basmala ? t.audio.basmala : t.audio.nowPlaying, { surah: name(pos.surah), n: nf.format(pos.ayah) });
  // The lock screen shows the same title, in the app language.
  useEffect(() => setLockScreenLabels((pos, r) => ({ title: titleOf(pos), artist: reciterName(r, locale) })), [locale]); // eslint-disable-line react-hooks/exhaustive-deps
  return s.pos ? titleOf(s.pos) : "";
}

export function PlayerBar({ bottomInset = false }: { bottomInset?: boolean }) {
  const s = usePlayer();
  const { t, locale, colors } = usePrefs();
  const insets = useSafeAreaInsets();
  const reciters = useReciters();
  const [open, setOpen] = useState(false);
  const title = useTitle();
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  if (!s.active) return null;
  const a = t.audio;
  const reciter = reciters.list.find((r) => r.id === s.reciter);
  const sub = [reciterName(reciter, locale), s.settings.range ? fill(a.rangeActive, { from: nf.format(s.settings.range.from), to: nf.format(s.settings.range.to) }) : ""].filter(Boolean).join(" · ");
  const message = s.error === "unavailable" ? a.unavailable : s.error === "failed" ? t.app.audio.failed : s.error === "slow" ? t.app.audio.slow : s.skipped > 0 ? fill(a.skipped, { n: nf.format(s.skipped) }) : "";

  return (
    <View
      accessibilityLabel={a.player}
      style={StyleSheet.flatten([styles.bar, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle, paddingBottom: (bottomInset ? insets.bottom : 0) + 8 }])}
    >
      <View style={styles.row}>
        {/* Media controls keep their usual left-to-right order in both languages. */}
        <View style={{ flexDirection: "row", direction: "ltr", alignItems: "center", gap: 4 }}>
          <Control icon="skip-prev" label={a.prev} onPress={previous} disabled={!s.pos} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={s.playing ? a.pause : a.play}
            onPress={toggle}
            disabled={!s.pos}
            style={({ pressed }) => StyleSheet.flatten([styles.play, { backgroundColor: colors.brandPrimary, opacity: pressed ? 0.8 : 1 }])}
          >
            {s.loading && !s.playing ? <ActivityIndicator color={colors.onPrimary} /> : <Icon name={s.playing ? "pause" : "play"} size={24} color={colors.onPrimary} />}
          </Pressable>
          <Control icon="skip-next" label={a.next} onPress={nextAyah} disabled={!s.pos} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }} accessibilityLiveRegion="polite">
          <Txt size="small" style={{ fontWeight: "700" }} numberOfLines={1}>{title}</Txt>
          {sub ? <Txt tone="secondary" size="small" numberOfLines={1}>{sub}</Txt> : null}
        </View>
        <Control icon="sliders" label={a.settings} onPress={() => {
          void loadReciters({ fresh: true });
          setOpen(true);
        }} />
        <Control icon="close" label={a.close} onPress={() => {
          setOpen(false);
          stop();
        }} />
      </View>
      {message ? <Txt tone="secondary" size="small" numberOfLines={2}>{message}</Txt> : null}
      <PlayerSheet visible={open} onClose={() => setOpen(false)} />
    </View>
  );
}

function Control({ icon, label, onPress, disabled }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled} hitSlop={4} style={({ pressed }) => StyleSheet.flatten([styles.control, { opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }])}>
      <Icon name={icon} size={22} />
    </Pressable>
  );
}

function PlayerSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = usePlayer();
  const { t, locale, colors } = usePrefs();
  const insets = useSafeAreaInsets();
  const reciters = useReciters();
  const follow = useFollow();
  const speed = speedStore.use();
  const a = t.audio;
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  const times = (n: number) => (n === 0 ? a.endless : fill(a.times, { n: nf.format(n) }));
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bgPage, direction: locale === "ar" ? "rtl" : "ltr" }}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Txt size="large" style={{ flex: 1 }} accessibilityRole="header">{a.settings}</Txt>
            <IconButton icon="close" label={t.quran.reader.close} onPress={onClose} />
          </View>

          <View>
            <Txt style={{ fontWeight: "700" }}>{a.reciter}</Txt>
            {reciters.list.map((r) => (
              <RadioRow key={r.id} label={reciterName(r, locale)} hint={a.styles[r.style as keyof typeof a.styles] ?? r.style} selected={r.id === s.reciter} onPress={() => setReciter(r.id)} />
            ))}
          </View>

          <View style={{ gap: 8 }}>
            <Txt style={{ fontWeight: "700" }}>{a.repeat}</Txt>
            <Row>
              {REPEATS.map((n) => (
                <Choice key={n} label={times(n)} selected={s.settings.repeatEach === n} onPress={() => setSettings({ repeatEach: n })} />
              ))}
            </Row>
          </View>

          <View style={{ gap: 8 }}>
            <Txt style={{ fontWeight: "700" }}>{t.app.audio.speed}</Txt>
            <Row>
              {SPEEDS.map((x) => (
                <Choice key={x} label={`${new Intl.NumberFormat(locale).format(x)}×`} selected={speed === x} onPress={() => setSpeed(x)} />
              ))}
            </Row>
            <Txt tone="secondary" size="small">{t.app.audio.speedNote}</Txt>
          </View>

          <Row>
            <ToggleChip label={a.continueNext} on={s.settings.continueNext} onPress={() => setSettings({ continueNext: !s.settings.continueNext })} />
            <ToggleChip label={a.follow} on={follow} onPress={() => setFollow(!follow)} />
          </Row>

          {s.pos && <RangeForm key={`${s.pos.surah}-${s.settings.range ? 1 : 0}`} surah={s.pos.surah} ayah={s.pos.ayah} />}

          <Txt tone="secondary" size="small">{t.app.audio.background}</Txt>
          <Txt tone="secondary" size="small">{t.app.audio.privacy}</Txt>
        </ScrollView>
      </View>
    </Modal>
  );
}

function RangeForm({ surah, ayah }: { surah: number; ayah: number }) {
  const s = usePlayer();
  const { t, locale, colors } = usePrefs();
  const a = t.audio;
  const nf = new Intl.NumberFormat(locale, { useGrouping: false });
  const max = AYAH_COUNTS[surah - 1];
  const active = s.settings.range;
  const [from, setFrom] = useState(String(active?.from ?? ayah));
  const [to, setTo] = useState(String(active?.to ?? Math.min(max, ayah + 4)));
  const [loops, setLoops] = useState(active?.loops ?? 3);
  const clamp = (v: string) => Math.min(max, Math.max(1, Math.round(Number(v.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))))) || 1));
  const input = StyleSheet.flatten([styles.input, { borderColor: colors.controlOutline, color: colors.textPrimary, backgroundColor: colors.bgSurface }]);
  return (
    <View style={{ gap: 10 }}>
      <Txt style={{ fontWeight: "700" }}>{a.range}</Txt>
      <Txt tone="secondary" size="small">{a.rangeHint}</Txt>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt size="small">{a.from}</Txt>
          <TextInput style={input} keyboardType="number-pad" value={from} onChangeText={setFrom} onBlur={() => setFrom(String(clamp(from)))} accessibilityLabel={a.from} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Txt size="small">{a.to}</Txt>
          <TextInput style={input} keyboardType="number-pad" value={to} onChangeText={setTo} onBlur={() => setTo(String(clamp(to)))} accessibilityLabel={a.to} />
        </View>
      </View>
      <Txt size="small">{a.loops}</Txt>
      <Row>
        {REPEATS.map((n) => (
          <Choice key={n} label={n === 0 ? a.endless : fill(a.times, { n: nf.format(n) })} selected={loops === n} onPress={() => setLoops(n)} />
        ))}
      </Row>
      <Row>
        <Button
          kind="primary"
          label={a.applyRange}
          onPress={() => {
            const x = clamp(from), y = clamp(to);
            const lo = Math.min(x, y), hi = Math.max(x, y);
            void play({ surah, ayah: lo, settings: { range: { surah, from: lo, to: hi, loops } } });
          }}
        />
        {active && <Button label={a.clearRange} onPress={() => setSettings({ range: null })} />}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 10, paddingTop: 8, gap: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  play: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  control: { width: 40, height: 44, alignItems: "center", justifyContent: "center" },
  input: { borderWidth: 1.5, borderRadius: 12, minHeight: 48, paddingHorizontal: 14, fontSize: 18 },
});

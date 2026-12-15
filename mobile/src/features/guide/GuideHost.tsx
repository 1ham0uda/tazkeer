// The cards of the screen's section (opened once by themselves, then by the
// "?" button) and the occasional feature tip. Both float low over the screen
// without blocking it; the rest of the app stays usable behind them.
import { router, usePathname, useSegments, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, AppState, BackHandler, Keyboard, PanResponder, Pressable, ScrollView, StyleSheet, Switch, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { buildGuide, nextTip, withTip, type GuideSection, type GuideTask } from "@tazkeer/core/guide/guide";
import { TIP_AFTER_MS, TIP_FOR_MS, autoSection, isQuiet, sectionForPath, withSeen } from "@tazkeer/core/guide/state";
import { getPlayer, usePlayer } from "@/features/audio/player";
import { usePrayerPrefs } from "@/features/prayer/PrayerPrefs";
import { fill } from "@/lib/i18n";
import { Icon } from "@/lib/icons";
import { usePrefs } from "@/lib/prefs";
import { Button, IconButton, Txt } from "@/lib/ui";
import { firstOpening, guideRequests, guideStore } from "./store";

type Open = { section: GuideSection; mode: "list" | "cards"; index: number };

/** One tip for each opening of the app. */
let tipDone = firstOpening;
const openedAt = Date.now();
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function useGuide(): GuideSection[] {
  const { t, locale } = usePrefs();
  return useMemo(() => buildGuide("app", t, locale), [t, locale]);
}

export function GuideHost() {
  const guide = useGuide();
  const path = usePathname();
  const inTabs = useSegments()[0] === "(tabs)";
  const insets = useSafeAreaInsets();
  const playing = usePlayer().active;
  const hasPlace = !!usePrayerPrefs().prefs.location;
  const requests = guideRequests.use();
  const [open, setOpen] = useState<Open | null>(null);
  const [tip, setTip] = useState<GuideTask | null>(null);
  const state = useRef({ path, open, tip, hasPlace });
  state.current = { path, open, tip, hasPlace };

  // Another screen: its own guide, not the last one's.
  useEffect(() => {
    setOpen(null);
    setTip(null);
  }, [path]);

  // The first visit to a section opens its cards.
  useEffect(() => {
    const id = autoSection("app", path, guideStore.get());
    if (!id) return;
    const timer = setInterval(() => {
      const now = state.current;
      if (AppState.currentState !== "active" || getPlayer().active || now.open || Keyboard.isVisible()) return;
      // The prayer and Qibla screens first ask for a city; wait for it.
      if (!now.hasPlace && (path === "/" || path === "/qibla")) return;
      clearInterval(timer);
      const section = guide.find((x) => x.id === id);
      if (!section) return;
      guideStore.set((s) => withSeen(s, id));
      setTip(null);
      setOpen({ section, mode: "cards", index: 0 });
    }, 1200);
    return () => clearInterval(timer);
  }, [path, guide]);

  // The "?" button.
  const answered = useRef(requests);
  useEffect(() => {
    if (requests === answered.current) return;
    answered.current = requests;
    const id = sectionForPath("app", path);
    const section = guide.find((x) => x.id === id);
    if (!section) return router.push("/guide");
    guideStore.set((s) => withSeen(s, section.id));
    setTip(null);
    setOpen((o) => (o ? null : { section, mode: "list", index: 0 }));
  }, [requests, path, guide]);

  // One feature tip for each opening, and never on the first.
  useEffect(() => {
    if (tipDone) return;
    const timer = setInterval(() => {
      const now = state.current;
      if (tipDone) return clearInterval(timer);
      if (Date.now() - openedAt < TIP_AFTER_MS || AppState.currentState !== "active") return;
      if (now.open || now.tip || isQuiet(now.path) || getPlayer().active || Keyboard.isVisible()) return;
      tipDone = true;
      clearInterval(timer);
      const s = guideStore.get();
      const next = nextTip(guide, sectionForPath("app", now.path), s, today());
      if (!next) return;
      guideStore.set(withTip(guide, s, next.id, today()));
      setTip(next);
    }, 2000);
    return () => clearInterval(timer);
  }, [guide]);

  const close = useCallback(() => setOpen(null), []);
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setOpen(null);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  if (!open && !tip) return null;
  // Above the tab bar and the player bar.
  const bottom = (inTabs ? 58 + Math.max(insets.bottom, 8) : insets.bottom) + (playing ? 66 : 0) + 10;
  return (
    <View pointerEvents="box-none" style={[styles.place, { bottom, paddingLeft: 12 + insets.left, paddingRight: 12 + insets.right }]}>
      {open ? (
        <Panel key={`${open.section.id}-${open.mode}-${open.index}`} open={open} path={path} onClose={close} onMode={(mode, index) => setOpen({ ...open, mode, index })} />
      ) : (
        tip && (
          <Tip
            task={tip}
            onClose={() => setTip(null)}
            onShow={() => {
              const section = guide.find((x) => x.id === tip.section);
              setTip(null);
              if (section) setOpen({ section, mode: "cards", index: section.tasks.findIndex((x) => x.id === tip.id) });
            }}
          />
        )
      )}
    </View>
  );
}

/** "Try it now" only where it helps: never away from the Mushaf page being read. */
const leadsAway = (go: string, path: string) => go !== path && !(sectionForPath("app", go) === "reader" && sectionForPath("app", path) === "reader");

function Panel({ open, path, onClose, onMode }: { open: Open; path: string; onClose: () => void; onMode: (mode: Open["mode"], index: number) => void }) {
  const { t, locale, rtl, colors } = usePrefs();
  const g = t.guide;
  const { section, mode } = open;
  const { auto } = guideStore.use();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(open.index);
  const last = section.tasks.length - 1;
  const task = section.tasks[index];
  const nf = new Intl.NumberFormat(locale);
  const x = useRef(new Animated.Value(0)).current;
  const calm = useRef(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => (calm.current = v));
  }, []);

  // The next card comes from the side the language reads towards.
  const sign = rtl ? 1 : -1;
  const turn = useCallback(
    (to: number) => {
      if (to < 0 || to > last) {
        Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
        return;
      }
      if (calm.current) {
        x.setValue(0);
        setIndex(to);
        return;
      }
      const out = (to > index ? sign : -sign) * width;
      Animated.timing(x, { toValue: out, duration: 140, useNativeDriver: true }).start(() => {
        setIndex(to);
        x.setValue(-out);
        Animated.timing(x, { toValue: 0, duration: 180, useNativeDriver: true }).start();
      });
    },
    [index, last, sign, width, x],
  );
  const turnRef = useRef(turn);
  turnRef.current = turn;
  const at = useRef({ index, sign });
  at.current = { index, sign };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, m) => Math.abs(m.dx) > 10 && Math.abs(m.dx) > Math.abs(m.dy) * 1.5,
      onPanResponderMove: (_, m) => x.setValue(m.dx),
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, m) => {
        const far = Math.abs(m.dx) > 50 || Math.abs(m.vx) > 0.4;
        const step = Math.sign(m.dx) === at.current.sign ? 1 : -1;
        if (far) turnRef.current(at.current.index + step);
        else Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => x.setValue(0),
    }),
  ).current;

  const count = fill(g.count, { n: nf.format(index + 1), total: nf.format(last + 1) });
  const maxBody = Math.min(300, height * 0.38);
  return (
    <View style={StyleSheet.flatten([styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.controlOutline }])}>
      <View style={StyleSheet.flatten([styles.head, { borderColor: colors.borderSubtle }])}>
        <Icon name="help" size={20} color={colors.brandAccent} />
        <Txt accessibilityRole="header" style={{ flex: 1, fontWeight: "700" }}>{section.title}</Txt>
        {mode === "cards" && last > 0 && <Txt tone="secondary" size="small">{count}</Txt>}
        <IconButton icon="close" label={g.close} onPress={onClose} />
      </View>

      {mode === "list" ? (
        <>
          <Txt style={{ fontWeight: "600", paddingHorizontal: 14, paddingTop: 12 }}>{g.ask}</Txt>
          <ScrollView style={{ maxHeight: maxBody }} contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 4 }}>
            {section.tasks.map((it, i) => (
              <Pressable
                key={it.id}
                accessibilityRole="button"
                onPress={() => onMode("cards", i)}
                style={({ pressed }) => StyleSheet.flatten([styles.item, { borderColor: colors.borderSubtle, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, opacity: pressed ? 0.6 : 1 }])}
              >
                <Txt style={{ flex: 1 }}>{it.title}</Txt>
                <Icon name="chevron-end" size={18} color={colors.textSecondary} />
              </Pressable>
            ))}
          </ScrollView>
          <View style={StyleSheet.flatten([styles.auto, { borderColor: colors.borderSubtle }])}>
            <AutoSwitch value={auto} />
          </View>
        </>
      ) : (
        <View {...pan.panHandlers} style={{ overflow: "hidden" }}>
          <Animated.View style={{ transform: [{ translateX: x }] }} accessibilityLiveRegion="polite">
            <ScrollView style={{ maxHeight: maxBody }} contentContainerStyle={{ padding: 14, gap: 8 }}>
              <TaskBody task={task} />
              {task.go && leadsAway(task.go, path) && <Button kind="link" icon="chevron-end" label={g.tryIt} onPress={() => router.navigate(task.go as Href)} />}
            </ScrollView>
          </Animated.View>
          <View style={styles.nav}>
            <Button label={g.prev} disabled={index === 0} onPress={() => turn(index - 1)} />
            <View style={styles.dots} accessible={false}>
              {section.tasks.map((it, i) => (
                <View key={it.id} style={[styles.dot, { backgroundColor: i === index ? colors.controlOutline : colors.borderSubtle }]} />
              ))}
            </View>
            <Button kind="primary" label={index < last ? g.next : g.done} onPress={() => (index < last ? turn(index + 1) : onClose())} />
          </View>
        </View>
      )}

      <View style={StyleSheet.flatten([styles.foot, { borderColor: colors.borderSubtle }])}>
        <Button kind="link" label={mode === "list" ? g.browse : g.list} onPress={() => onMode(mode === "list" ? "cards" : "list", 0)} />
        <Button kind="link" label={g.full} onPress={() => router.push({ pathname: "/guide", params: { section: section.id } })} />
      </View>
    </View>
  );
}

/** "Show guides and tips automatically", here and in Settings. */
export function AutoSwitch({ value }: { value: boolean }) {
  const { t, colors } = usePrefs();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Txt size="small" style={{ flex: 1 }}>{t.guide.auto}</Txt>
      <Switch
        accessibilityLabel={t.guide.auto}
        value={value}
        onValueChange={(v) => guideStore.set((s) => ({ ...s, auto: v }))}
        trackColor={{ true: colors.brandPrimary, false: colors.borderSubtle }}
        ios_backgroundColor={colors.borderSubtle}
      />
    </View>
  );
}

export function TaskBody({ task, titled = true }: { task: GuideTask; titled?: boolean }) {
  const { locale, colors } = usePrefs();
  const nf = new Intl.NumberFormat(locale);
  return (
    <>
      {titled && <Txt style={{ fontSize: 18, lineHeight: 27, fontWeight: "700" }}>{task.title}</Txt>}
      {task.steps.map((s, i) => (
        <View key={s} style={{ flexDirection: "row", gap: 10 }}>
          {task.steps.length > 1 && (
            <View style={StyleSheet.flatten([styles.step, { backgroundColor: colors.bgSubtle }])}>
              <Txt size="small" style={{ fontWeight: "700", textAlign: "center" }}>{nf.format(i + 1)}</Txt>
            </View>
          )}
          <Txt style={{ flex: 1 }}>{s}</Txt>
        </View>
      ))}
      {task.note && <Txt tone="secondary" size="small">{task.note}</Txt>}
    </>
  );
}

function Tip({ task, onClose, onShow }: { task: GuideTask; onClose: () => void; onShow: () => void }) {
  const { t, colors } = usePrefs();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let gone = false;
    // With a screen reader it stays until closed.
    void AccessibilityInfo.isScreenReaderEnabled().then((on) => {
      if (!on && !gone) timer = setTimeout(() => closeRef.current(), TIP_FOR_MS);
    });
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, []);
  return (
    <View accessibilityLiveRegion="polite" style={StyleSheet.flatten([styles.card, styles.tip, { backgroundColor: colors.bgSurface, borderColor: colors.controlOutline }])}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt tone="secondary" size="small" style={{ fontWeight: "700" }}>{t.guide.tip}</Txt>
        <Txt>{task.tip}</Txt>
        <Button kind="link" label={t.guide.showMe} onPress={onShow} />
      </View>
      <IconButton icon="close" label={t.guide.closeTip} onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  card: { width: "100%", maxWidth: 480, borderWidth: 1, borderRadius: 18, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  item: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, paddingVertical: 8 },
  auto: { paddingHorizontal: 14, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
  nav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingHorizontal: 14, paddingBottom: 10 },
  dots: { flex: 1, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  foot: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 14, borderTopWidth: StyleSheet.hairlineWidth },
  step: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  tip: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 14 },
});

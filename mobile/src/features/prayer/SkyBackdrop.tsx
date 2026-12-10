// A faint sky behind the next-prayer countdown that follows the place's own
// day (same rules as the website, from packages/core): dawn, sunrise, the sun
// crossing, golden afternoon, sunset, dusk and night. Decorative only; still
// when the phone asks for less motion.
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import type { DayTimes } from "@tazkeer/core/prayer/calc";
import { skyAt, type SkyPhase } from "@tazkeer/core/prayer/sky";

const GLOW: Record<SkyPhase, [string, number]> = {
  dawn: ["#f2b3a3", 0.34],
  sunrise: ["#f7c07a", 0.4],
  day: ["#f7e2b2", 0.22],
  afternoon: ["#f0bf72", 0.3],
  sunset: ["#ef8f5f", 0.42],
  dusk: ["#b77fa4", 0.38],
  night: ["#6d5a8c", 0.3],
};

// Fixed places for the night's stars, in % of the card.
const STARS = [
  [8, 18], [17, 42], [26, 12], [38, 30], [52, 10], [63, 36], [74, 16], [86, 34], [92, 12], [45, 52], [12, 62], [82, 58],
] as const;

function useBreathing(period: number, delay = 0, from = 0.75) {
  const reduced = useReducedMotion();
  const v = useSharedValue(reduced ? 1 : from);
  useEffect(() => {
    if (reduced) return;
    v.value = withDelay(delay, withRepeat(withTiming(1, { duration: period, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [reduced, period, delay, from, v]);
  return useAnimatedStyle(() => ({ opacity: v.value }));
}

function Star({ x, y, i, color }: { x: number; y: number; i: number; color: string }) {
  const style = useBreathing(2250, (i % 5) * 900, 0.25);
  return <Animated.View style={[styles.star, { left: `${x}%`, top: `${y}%`, backgroundColor: color }, style]} />;
}

export function SkyBackdrop({ today, dark, cardColor }: { today: DayTimes; dark: boolean; cardColor: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  const glowStyle = useBreathing(9000);
  const sunStyle = useBreathing(6000);
  const sky = skyAt(now, today);
  if (!sky) return null;

  const [glow, strength] = GLOW[sky.phase];
  const sun = sky.sun ?? 0;
  const sunX = 0.08 + sun * 0.84;
  const sunY = 0.88 - Math.sin(sun * Math.PI) * 0.68;
  const nightTime = sky.phase === "night" || sky.phase === "dusk";
  // In dark theme the card is light (accent): darker marks read better there.
  const mark = dark ? "rgba(48,37,45,0.45)" : "rgba(255,248,235,0.7)";

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Animated.View style={[StyleSheet.absoluteFill, glowStyle]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="glow" cx={sunX} cy={1} rx={0.6} ry={0.7} fx={sunX} fy={1}>
              <Stop offset="0" stopColor={glow} stopOpacity={strength} />
              <Stop offset="1" stopColor={glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#glow)" />
        </Svg>
      </Animated.View>
      {sky.sun !== null && (
        <Animated.View style={[StyleSheet.absoluteFill, sunStyle]}>
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id="sun" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#fff3dc" stopOpacity={0.55} />
                <Stop offset="0.55" stopColor="#fff3dc" stopOpacity={0.5} />
                <Stop offset="0.6" stopColor={glow} stopOpacity={0.25} />
                <Stop offset="1" stopColor={glow} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={`${sunX * 100}%`} cy={`${sunY * 100}%`} r={21} fill="url(#sun)" />
          </Svg>
        </Animated.View>
      )}
      {nightTime && (
        <>
          {/* The crescent: a light disc with the card's colour over most of it. */}
          <Svg style={styles.moon} width={28} height={28}>
            <Circle cx={14} cy={14} r={12} fill={mark} />
            <Circle cx={18} cy={11} r={11} fill={cardColor} />
          </Svg>
          {STARS.map(([x, y], i) => (
            <Star key={i} x={x} y={y} i={i} color={mark} />
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  star: { position: "absolute", width: 3, height: 3, borderRadius: 1.5 },
  moon: { position: "absolute", left: "8%", top: "12%" },
});

// Home-screen and Lock Screen widgets (iOS, expo-widgets + SwiftUI). Each
// layout is a "widget" function: it is turned into a string at build time and
// run inside the widget, so it may use only its props, its environment and the
// SwiftUI components and modifiers (no imports, no constants from this file).
// The colours are the Warm Archive palette (plum, cream, accent).
import { HStack, ProgressView, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import { containerBackground, font, foregroundStyle, lineLimit, minimumScaleFactor, monospacedDigit, multilineTextAlignment, tint, widgetURL } from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";
import type { KhatmaWidgetProps, PrayerWidgetProps } from "./types";

const prayerLayout = (props: PrayerWidgetProps, env: WidgetEnvironment) => {
  "widget";
  const family = env.widgetFamily ?? "systemSmall";
  const cream = "#F3EDE7";
  const plum = "#503C4B";
  const accent = "#BD9278";
  if (!props.at) {
    return (
      <VStack modifiers={[containerBackground(plum, "widget"), widgetURL("tazkeer://")]}>
        <Text modifiers={[font({ size: 14, weight: "semibold" }), foregroundStyle(cream), multilineTextAlignment("center")]}>{props.empty}</Text>
      </VStack>
    );
  }
  const at = new Date(props.at);
  if (family === "accessoryInline") {
    return (
      <Text modifiers={[widgetURL("tazkeer://")]}>
        {props.name} {props.time}
      </Text>
    );
  }
  if (family === "accessoryRectangular" || family === "accessoryCircular") {
    return (
      <VStack alignment="leading" spacing={1} modifiers={[containerBackground("clear", "widget"), widgetURL("tazkeer://")]}>
        <Text modifiers={[font({ size: 15, weight: "bold" }), lineLimit(1)]}>{props.name}</Text>
        <Text date={at} dateStyle="timer" modifiers={[font({ size: 15, weight: "semibold" }), monospacedDigit(), lineLimit(1)]} />
        {family === "accessoryRectangular" ? <Text modifiers={[font({ size: 12 }), lineLimit(1)]}>{props.time}</Text> : null}
      </VStack>
    );
  }
  return (
    <VStack spacing={4} modifiers={[containerBackground(plum, "widget"), widgetURL("tazkeer://")]}>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(cream), lineLimit(1), minimumScaleFactor(0.7)]}>{props.title}</Text>
      <Text modifiers={[font({ size: family === "systemSmall" ? 24 : 28, weight: "bold" }), foregroundStyle(cream), lineLimit(1), minimumScaleFactor(0.6)]}>{props.name}</Text>
      <Text date={at} dateStyle="timer" modifiers={[font({ size: family === "systemSmall" ? 26 : 30, weight: "bold" }), foregroundStyle(accent), monospacedDigit(), multilineTextAlignment("center"), lineLimit(1), minimumScaleFactor(0.6)]} />
      <Text modifiers={[font({ size: 12 }), foregroundStyle(cream), lineLimit(1), minimumScaleFactor(0.7)]}>{props.time}</Text>
      {family !== "systemSmall" ? <Text modifiers={[font({ size: 11 }), foregroundStyle(cream), lineLimit(1)]}>{props.place}</Text> : null}
    </VStack>
  );
};

const khatmaLayout = (props: KhatmaWidgetProps, env: WidgetEnvironment) => {
  "widget";
  const family = env.widgetFamily ?? "systemSmall";
  const cream = "#F3EDE7";
  const plum = "#503C4B";
  const accent = "#BD9278";
  const url = props.page ? `tazkeer://quran/read?page=${props.page}` : "tazkeer://quran";
  if (family === "accessoryRectangular" || family === "accessoryInline" || family === "accessoryCircular") {
    return (
      <VStack alignment="leading" spacing={2} modifiers={[containerBackground("clear", "widget"), widgetURL(url)]}>
        <Text modifiers={[font({ size: 13, weight: "bold" }), lineLimit(1)]}>{props.title}</Text>
        <Text modifiers={[font({ size: 13 }), lineLimit(2)]}>{props.line}</Text>
      </VStack>
    );
  }
  return (
    <VStack spacing={6} modifiers={[containerBackground(plum, "widget"), widgetURL(url)]}>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(cream), lineLimit(1)]}>{props.title}</Text>
      <Text modifiers={[font({ size: 17, weight: "bold" }), foregroundStyle(cream), multilineTextAlignment("center"), lineLimit(2), minimumScaleFactor(0.7)]}>{props.line}</Text>
      {props.progress !== null ? <ProgressView value={props.progress} modifiers={[tint(accent)]} /> : null}
      <HStack>
        <Spacer />
        <Text modifiers={[font({ size: 12 }), foregroundStyle(cream), multilineTextAlignment("center"), lineLimit(2), minimumScaleFactor(0.7)]}>{props.sub}</Text>
        <Spacer />
      </HStack>
    </VStack>
  );
};

export const PrayerWidget = createWidget<PrayerWidgetProps>("PrayerWidget", prayerLayout);
export const KhatmaWidget = createWidget<KhatmaWidgetProps>("KhatmaWidget", khatmaLayout);

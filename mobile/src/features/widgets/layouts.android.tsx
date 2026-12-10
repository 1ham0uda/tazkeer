// Home-screen widgets (Android, expo-widgets + Jetpack Compose). Android has no
// widget timeline here, so the app refreshes the snapshot when it runs; the
// prayer widget shows the prayer and its time (not a live countdown).
// As on iOS, each layout runs inside the widget with only its props.
import { Column, Text } from "@expo/ui/jetpack-compose";
import { background, cornerRadius, fillMaxSize, paddingAll } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget } from "expo-widgets";
import type { KhatmaWidgetProps, PrayerWidgetProps } from "./types";

const prayerLayout = (props: PrayerWidgetProps) => {
  "widget";
  const cream = "#F3EDE7";
  const accent = "#BD9278";
  return (
    <Column horizontalAlignment="center" verticalArrangement="center" modifiers={[fillMaxSize(), cornerRadius(20), background("#503C4B"), paddingAll(10)]}>
      {props.at ? (
        <>
          <Text color={cream} style={{ fontSize: 12, textAlign: "center" }}>{props.title}</Text>
          <Text color={cream} style={{ fontSize: 22, fontWeight: "bold", textAlign: "center" }}>{props.name}</Text>
          <Text color={accent} style={{ fontSize: 20, fontWeight: "bold", textAlign: "center" }}>{props.time}</Text>
          <Text color={cream} maxLines={1} style={{ fontSize: 11, textAlign: "center" }}>{props.place}</Text>
        </>
      ) : (
        <Text color={cream} style={{ fontSize: 13, textAlign: "center" }}>{props.empty}</Text>
      )}
    </Column>
  );
};

const khatmaLayout = (props: KhatmaWidgetProps) => {
  "widget";
  const cream = "#F3EDE7";
  return (
    <Column horizontalAlignment="center" verticalArrangement="center" modifiers={[fillMaxSize(), cornerRadius(20), background("#503C4B"), paddingAll(10)]}>
      <Text color={cream} style={{ fontSize: 12, textAlign: "center" }}>{props.title}</Text>
      <Text color={cream} maxLines={2} style={{ fontSize: 16, fontWeight: "bold", textAlign: "center" }}>{props.line}</Text>
      <Text color="#BD9278" maxLines={2} style={{ fontSize: 12, textAlign: "center" }}>{props.sub}</Text>
    </Column>
  );
};

export const PrayerWidget = createWidget<PrayerWidgetProps>("PrayerWidget", prayerLayout);
export const KhatmaWidget = createWidget<KhatmaWidgetProps>("KhatmaWidget", khatmaLayout);

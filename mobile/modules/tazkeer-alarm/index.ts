// Full-screen adhan alarms, from the local native module: iOS 26+ AlarmKit,
// Android AlarmManager with a full-screen notification. A build without the
// module gets null, and the app keeps using notifications.
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

export type AlarmAuth = "authorized" | "denied" | "notDetermined" | "unavailable";
/** `channel` names the Android notification channel; iOS ignores it. */
export type AdhanAlarm = { epochSeconds: number; title: string; stopLabel: string; sound: string; channel?: string };

type Native = {
  isAvailable(): boolean;
  authorization(): Promise<AlarmAuth>;
  requestAuthorization(): Promise<AlarmAuth>;
  replaceAll(alarms: AdhanAlarm[], tint: string): Promise<number>;
  cancelAll(): Promise<void>;
  // Android only.
  fullScreenAllowed?(): boolean;
  openSettings?(kind: "exact" | "fullScreen" | "notifications" | "app"): void;
};

const native = requireOptionalNativeModule<Native>("TazkeerAlarm");

export const alarmsSupported = (): boolean => {
  try {
    return !!native?.isAvailable();
  } catch {
    return false;
  }
};
export const alarmAuthorization = async (): Promise<AlarmAuth> => (alarmsSupported() ? native!.authorization() : "unavailable");
export const requestAlarmAuthorization = async (): Promise<AlarmAuth> => (alarmsSupported() ? native!.requestAuthorization() : "unavailable");
export const replaceAlarms = async (alarms: AdhanAlarm[], tint: string): Promise<number> => (alarmsSupported() ? native!.replaceAll(alarms, tint) : 0);
export const cancelAlarms = async (): Promise<void> => {
  if (alarmsSupported()) await native!.cancelAll();
};

/** Android 14+: whether the adhan may cover the screen. Elsewhere always true. */
export const fullScreenAllowed = (): boolean => (Platform.OS === "android" && alarmsSupported() ? (native!.fullScreenAllowed?.() ?? true) : true);
/** Android: opens the system page where alarms, full screen or notifications are allowed. */
export const openAlarmSettings = (kind: "exact" | "fullScreen" | "notifications" | "app"): void => {
  if (Platform.OS === "android" && alarmsSupported()) native!.openSettings?.(kind);
};

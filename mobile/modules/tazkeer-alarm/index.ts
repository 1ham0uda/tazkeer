// Full-screen adhan alarms (iOS 26+ AlarmKit), from the local native module.
// A build without the module (or Android, for now) gets null, and the app
// keeps using notifications.
import { requireOptionalNativeModule } from "expo";

export type AlarmAuth = "authorized" | "denied" | "notDetermined" | "unavailable";
export type AdhanAlarm = { epochSeconds: number; title: string; stopLabel: string; sound: string };

type Native = {
  isAvailable(): boolean;
  authorization(): Promise<AlarmAuth>;
  requestAuthorization(): Promise<AlarmAuth>;
  replaceAll(alarms: AdhanAlarm[], tint: string): Promise<number>;
  cancelAll(): Promise<void>;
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

// Adhan sound files bundled with the app (sources and licences in
// packages/core/src/alerts/adhan.ts, docs/03 §4.7). Made by
// scripts/build_adhan_audio.sh from the downloaded recordings.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";
import { fullAdhan, type AdhanFile, type MuezzinId } from "@tazkeer/core/alerts/adhan";
import { setStopOthers, stop as stopQuran } from "@/features/audio/player";

const FULL: Record<AdhanFile, number> = {
  mulla: require("../../../assets/adhan/mulla.m4a"),
  naif: require("../../../assets/adhan/naif.m4a"),
  faisal: require("../../../assets/adhan/faisal.m4a"),
  "faisal-fajr": require("../../../assets/adhan/faisal-fajr.m4a"),
  "makkah-fajr": require("../../../assets/adhan/makkah-fajr.m4a"),
};

/**
 * The notification sound: the adhan's opening, 29 seconds or less (iOS plays
 * the phone's default sound for anything longer). The expo-notifications
 * plugin in app.json copies these into the app (iOS bundle, Android res/raw).
 */
export const clipName = (id: MuezzinId) => `adhan_${id}.wav`;
/**
 * Whether this build of the app carries the notification sound. A build made
 * before the sound was added (or before app.json lists it) does not, and iOS
 * would log an error for every notification: the phone's sound is used then.
 * On Android the sounds sit in res/raw, which cannot be listed; it falls back
 * to the default sound by itself.
 */
export function hasClip(id: MuezzinId): boolean {
  if (Platform.OS !== "ios") return true;
  try {
    return new File(Paths.bundle, clipName(id)).exists;
  } catch {
    return false;
  }
}

/** Android fixes a channel's sound when it is made, so each muezzin has one. */
export const adhanChannel = (id: MuezzinId) => `prayer-adhan-${id}`;

let player: AudioPlayer | null = null;
// Starting the Quran stops the adhan (playAdhan stops the Quran).
setStopOthers(() => stopAdhan());

/** Plays the full adhan for a prayer (Fajr uses a recording with the Fajr wording). */
export async function playAdhan(id: MuezzinId, prayer: string, onEnd?: () => void): Promise<ReturnType<typeof fullAdhan>> {
  stopAdhan();
  stopQuran();
  const pick = fullAdhan(id, prayer);
  await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: "doNotMix" }).catch(() => {});
  const p = createAudioPlayer(FULL[pick.file]);
  player = p;
  p.addListener("playbackStatusUpdate", (s) => {
    if (s.didJustFinish && player === p) {
      stopAdhan();
      onEnd?.();
    }
  });
  p.play();
  return pick;
}

export function stopAdhan() {
  if (!player) return;
  const p = player;
  player = null;
  try {
    p.pause();
    p.remove();
  } catch {
    // Already released.
  }
}

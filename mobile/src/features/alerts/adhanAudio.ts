// Adhan sound files bundled with the app (sources and licences in
// packages/core/src/alerts/adhan.ts, docs/03 §4.7). Made by
// scripts/build_adhan_audio.sh from the downloaded recordings.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { fullAdhan, type MuezzinId } from "@tazkeer/core/alerts/adhan";
import { stop as stopQuran } from "@/features/audio/player";

const FULL: Record<MuezzinId | "doha-fajr", number> = {
  harak: require("../../../assets/adhan/harak.m4a"),
  doha: require("../../../assets/adhan/doha.m4a"),
  "doha-fajr": require("../../../assets/adhan/doha-fajr.m4a"),
  asim: require("../../../assets/adhan/asim.m4a"),
  aaqib: require("../../../assets/adhan/aaqib.m4a"),
};

/**
 * The notification sound: the adhan's opening, 29 seconds or less (iOS plays
 * the phone's default sound for anything longer). The expo-notifications
 * plugin in app.json copies these into the app (iOS bundle, Android res/raw).
 */
export const clipName = (id: MuezzinId) => `adhan_${id}.wav`;
/** Android fixes a channel's sound when it is made, so each muezzin has one. */
export const adhanChannel = (id: MuezzinId) => `prayer-adhan-${id}`;

let player: AudioPlayer | null = null;

/** Plays the full adhan for a prayer (Fajr uses a recording with the Fajr wording). */
export async function playAdhan(id: MuezzinId, prayer: string, onEnd?: () => void): Promise<{ muezzin: MuezzinId }> {
  stopAdhan();
  stopQuran();
  const pick = fullAdhan(id, prayer);
  await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: "doNotMix" }).catch(() => {});
  const p = createAudioPlayer(pick.fajr && pick.muezzin === "doha" ? FULL["doha-fajr"] : FULL[pick.muezzin]);
  player = p;
  p.addListener("playbackStatusUpdate", (s) => {
    if (s.didJustFinish && player === p) {
      stopAdhan();
      onEnd?.();
    }
  });
  p.play();
  return { muezzin: pick.muezzin };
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

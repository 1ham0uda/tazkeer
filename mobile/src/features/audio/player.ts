// One recitation player for the whole app (stage M5, ADR 0012). It lives
// outside React so playback carries on across screens and with the screen
// locked. The order of play (basmala, repeats, a passage, going on to the next
// surah, skipping missing files) is the website's, from packages/core.
//
// Ayahs are queued a few ahead in the system's own playlist (AVQueuePlayer on
// iOS, ExoPlayer on Android), which joins them without a break and keeps
// going in the background; each new ayah adds the next ones. Files downloaded
// to the phone are played from there, others from the Tazkeer server.
import { createAudioPlaylist, setAudioModeAsync, type AudioPlaylist, type AudioPlaylistStatus } from "expo-audio";
import {
  DEFAULT_SETTINGS,
  fileOf,
  firstPlayable,
  followingAyah,
  nextPlayable,
  previousAyah,
  startAt,
  type Position,
  type Settings,
} from "@tazkeer/core/audio/model";
import { getAccountSetting, setAccountSetting, subscribeSettingsDoc, useAccountSetting } from "@/features/sync/settings";
import { createMemoryStore, createStore } from "@/lib/store";
import { audioUri } from "./downloads";
import { flushListening, recordListening } from "./listening";
import { ayahLengths, loadReciters, recitersStore, type ReciterInfo } from "./reciters";

export type PlayerState = {
  reciter: string | null;
  pos: Position | null;
  playing: boolean;
  loading: boolean;
  settings: Settings;
  /** Ayahs skipped because this reciter's file is missing. */
  skipped: number;
  /** unavailable: no reciters; slow: streaming stalls; failed: the player refused the file. */
  error: "unavailable" | "slow" | "failed" | null;
  /** True once playback started (shows the player bar). */
  active: boolean;
};

const store = createMemoryStore<PlayerState>({
  reciter: null,
  pos: null,
  playing: false,
  loading: false,
  settings: DEFAULT_SETTINGS,
  skipped: 0,
  error: null,
  active: false,
});
const set = (patch: Partial<PlayerState>) => store.set((s) => ({ ...s, ...patch }));
export const usePlayer = store.use;

/** The ayah being recited now ({ s, a }), or null (nothing playing, or the basmala). */
export function usePlaying(): { s: number; a: number } | null {
  const st = store.use();
  return st.active && st.pos && !st.pos.basmala ? { s: st.pos.surah, a: st.pos.ayah } : null;
}
export const getPlayer = store.get;
export const subscribePlayer = store.subscribe;

/** Playback speed: a phone-only choice, kept on this phone (the system keeps the pitch). */
export const SPEEDS = [0.75, 1, 1.25, 1.5] as const;
export const speedStore = createStore<number>("tazkeer-audio-speed-v1", (v) => (SPEEDS.includes(v as (typeof SPEEDS)[number]) ? (v as number) : 1));

// ---- Labels for the lock screen (set by the player bar, which knows the language) ----

type Labels = (pos: Position, reciter: ReciterInfo | undefined) => { title: string; artist: string };
let labels: Labels = () => ({ title: "", artist: "" });
export function setLockScreenLabels(fn: Labels) {
  labels = fn;
  updateLockScreen();
}

// ---- Queue -------------------------------------------------------------------

/** Ayahs queued ahead of the one playing. */
const AHEAD = 3;
let playlist: AudioPlaylist | null = null;
/** queue[i] is what the playlist plays at index i. */
let queue: Position[] = [];
let index = 0;
let lockScreenOn = false;

const reciterInfo = (id: string | null) => recitersStore.get().list.find((r) => r.id === id);
const missingOf = (id: string | null) => reciterInfo(id)?.missing ?? [];

async function ensurePlaylist(): Promise<AudioPlaylist> {
  if (playlist) return playlist;
  // Plays with the ringer switch on silent and with the screen locked; other audio pauses.
  await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: "doNotMix" }).catch(() => {});
  const p = createAudioPlaylist({ updateInterval: 250, loop: "none" });
  p.addListener("trackChanged", ({ currentIndex }) => onTrack(currentIndex));
  p.addListener("playlistStatusUpdate", onStatus);
  playlist = p;
  return p;
}

function enqueue(pos: Position) {
  queue.push(pos);
  // The playlist's add() takes { uri } only: expo-audio 58.0.12 passes it to
  // native code without turning a plain string into a source, and a string
  // throws, so nothing ever played (it looked like a slow connection).
  playlist!.add({ uri: audioUri(store.get().reciter!, fileOf(pos)) });
}

/** Keeps AHEAD ayahs queued after the one playing. */
function fill() {
  const s = store.get();
  if (!playlist || !s.reciter || !queue.length) return;
  while (queue.length - 1 - index < AHEAD) {
    const { pos, skipped } = nextPlayable(queue[queue.length - 1], s.settings, missingOf(s.reciter));
    if (!pos) break;
    if (skipped) set({ skipped: store.get().skipped + skipped });
    try {
      enqueue(pos);
    } catch {
      queue.pop();
      break;
    }
  }
}

/** Drops what is queued after the current ayah (after a change of settings) and queues again. */
function refill() {
  if (!playlist || !queue.length) return;
  for (let i = queue.length - 1; i > index; i--) playlist.remove(i);
  queue = queue.slice(0, index + 1);
  fill();
}

/** Starts a fresh queue at `pos`. */
async function startQueue(pos: Position | null, skipped = 0) {
  const p = await ensurePlaylist();
  flushListening();
  lastTick = 0;
  p.clear();
  queue = [];
  index = 0;
  if (!pos || !store.get().reciter) {
    set({ playing: false, loading: false, skipped: store.get().skipped + skipped });
    return;
  }
  set({ pos, loading: true, error: null, active: true, skipped: store.get().skipped + skipped });
  ayahLengths(store.get().reciter!);
  try {
    enqueue(pos);
    fill();
    p.playbackRate = speedStore.get();
    p.play();
  } catch {
    // Said at once, not after a 15-second wait that looks like a slow connection.
    set({ playing: false, loading: false, error: "failed" });
    return;
  }
  if (!lockScreenOn) {
    p.setActiveForLockScreen(true, undefined, { showNextTrack: true, showPreviousTrack: true });
    lockScreenOn = true;
  }
  saveLast();
  updateLockScreen();
}

function onTrack(currentIndex: number) {
  if (currentIndex < 0 || currentIndex >= queue.length) return;
  tick(true);
  index = currentIndex;
  set({ pos: queue[index], loading: !playlist?.isLoaded });
  saveLast();
  updateLockScreen();
  fill();
}

// ---- Status: listening time, the end, files whose header claims a wrong length ----

let lastTick = 0;
let bufferingSince = 0;
function tick(stopping = false) {
  const s = store.get();
  const now = Date.now();
  if (lastTick && s.playing && s.pos && s.reciter) {
    const gap = now - lastTick;
    // A long gap means the app was suspended or the audio stalled: nothing is counted for it.
    if (gap < 2000) recordListening(s.reciter, s.pos.surah, (gap / 1000) * speedStore.get());
  }
  lastTick = stopping ? 0 : now;
}

function onStatus(st: AudioPlaylistStatus) {
  const s = store.get();
  if (!s.active) return;
  if (st.playing) tick();
  else if (lastTick) {
    tick(true);
    flushListening();
  }
  // Some source files carry a header claiming a much longer length (ADR 0012): move on when the real audio ends.
  const ms = s.reciter && s.pos ? ayahLengths(s.reciter)?.[fileOf(s.pos) - 1] : 0;
  if (ms && st.playing && st.duration > ms / 1000 + 1 && st.currentTime >= ms / 1000 - 0.05) {
    playlist?.next();
    return;
  }
  const finished = st.didJustFinish && st.currentIndex >= queue.length - 1;
  const loading = st.isBuffering || (!st.isLoaded && st.playing);
  if (loading && !bufferingSince) bufferingSince = Date.now();
  if (!loading) bufferingSince = 0;
  const slow = loading && bufferingSince && Date.now() - bufferingSince > 15_000 ? "slow" : null;
  const patch: Partial<PlayerState> = { playing: st.playing && !finished, loading: loading && !finished, error: s.error === "unavailable" || s.error === "failed" ? s.error : slow };
  if (patch.playing !== s.playing || patch.loading !== s.loading || patch.error !== s.error) set(patch);
  if (finished) flushListening();
}

// ---- Preferences that follow the account (ADR 0015) ------------------------------

function saveLast() {
  const s = store.get();
  if (s.pos && s.reciter) setAccountSetting("audioLast", { reciter: s.reciter, surah: s.pos.surah, ayah: s.pos.ayah });
}

export const lastListened = () => getAccountSetting("audioLast") ?? null;
/** Turn the page and keep the recited ayah in view (follows the account; on by default). */
export const useFollow = () => useAccountSetting("follow") ?? true;

let prefsRead = false;
function applyPrefs() {
  if (prefsRead) return;
  prefsRead = true;
  set({ settings: { ...store.get().settings, continueNext: getAccountSetting("continueNext") ?? true } });
  // Choices made on another device arrive later; taken while nothing plays here.
  subscribeSettingsDoc(() => {
    const s = store.get();
    if (s.pos && s.active) return;
    const reciter = getAccountSetting("reciter");
    const continueNext = getAccountSetting("continueNext") ?? s.settings.continueNext;
    const r = reciter && reciterInfo(reciter) ? reciter : s.reciter;
    if (r !== s.reciter || continueNext !== s.settings.continueNext) set({ reciter: r, settings: { ...s.settings, continueNext } });
  });
}

/** The reciter to use when none is chosen yet: the account's choice, else the first on the server. */
export async function currentReciter(): Promise<string | null> {
  applyPrefs();
  const list = await loadReciters();
  const s = store.get();
  const id = [s.reciter, getAccountSetting("reciter")].find((x) => x && list.some((r) => r.id === x)) ?? list[0]?.id ?? null;
  if (id !== s.reciter) set({ reciter: id });
  return id;
}

// ---- Actions -------------------------------------------------------------------

/** Other sounds in the app (the adhan) register here, so only one plays at a time. */
let stopOthers: (() => void) | null = null;
export const setStopOthers = (fn: () => void) => {
  stopOthers = fn;
};

/** Plays from an ayah (the basmala first at the top of a surah). */
export async function play(opts: { surah: number; ayah?: number; reciter?: string; settings?: Partial<Settings> }) {
  stopOthers?.();
  applyPrefs();
  set({ active: true, loading: true, error: null });
  let list = await loadReciters();
  if (opts.reciter && !list.some((r) => r.id === opts.reciter)) list = await loadReciters({ fresh: true });
  if (!list.length) {
    set({ error: "unavailable", loading: false });
    return;
  }
  const reciter = list.find((r) => r.id === opts.reciter)?.id ?? (await currentReciter()) ?? list[0].id;
  const settings = { ...store.get().settings, range: null, ...opts.settings };
  set({ reciter, settings, skipped: 0 });
  setAccountSetting("reciter", reciter);
  const { pos, skipped } = firstPlayable(startAt(opts.surah, opts.ayah ?? 1), settings, missingOf(reciter));
  await startQueue(pos, skipped);
}

export function toggle() {
  const s = store.get();
  if (!playlist || !s.pos) return;
  if (s.playing) {
    playlist.pause();
    return;
  }
  // After the end, play again from the last ayah.
  if (playlist.currentStatus.didJustFinish || !queue.length) void startQueue({ ...s.pos, repeat: 1 });
  else playlist.play();
}

export function stop() {
  tick(true);
  flushListening();
  if (playlist) {
    playlist.pause();
    playlist.clear();
    if (lockScreenOn) playlist.clearLockScreenControls();
    lockScreenOn = false;
  }
  queue = [];
  index = 0;
  set({ playing: false, loading: false, active: false, pos: null, skipped: 0, error: null });
}

export function nextAyah() {
  const s = store.get();
  if (!s.pos) return;
  let pos = followingAyah(s.pos, s.settings);
  const missing = missingOf(s.reciter);
  while (pos && missing.some(([a, b]) => fileOf(pos!) >= a && fileOf(pos!) <= b)) pos = followingAyah(pos, s.settings);
  if (pos) void startQueue(pos);
}

export function previous() {
  const s = store.get();
  if (!s.pos || !playlist) return;
  if (playlist.currentTime > 3 && !s.pos.basmala) {
    void playlist.seekTo(0);
    return;
  }
  void startQueue(previousAyah(s.pos));
}

export function setReciter(id: string) {
  if (!reciterInfo(id)) return;
  const s = store.get();
  set({ reciter: id, skipped: 0 });
  setAccountSetting("reciter", id);
  if (s.pos && s.active) {
    const { pos, skipped } = firstPlayable({ ...s.pos, repeat: 1 }, s.settings, missingOf(id));
    if (s.playing || s.loading) void startQueue(pos, skipped);
    else set({ pos });
  }
}

export function setSettings(patch: Partial<Settings>) {
  set({ settings: { ...store.get().settings, ...patch } });
  if ("continueNext" in patch) setAccountSetting("continueNext", store.get().settings.continueNext);
  refill();
}

export function setSpeed(rate: number) {
  speedStore.set(rate);
  if (playlist) playlist.playbackRate = rate;
}

export const setFollow = (on: boolean) => setAccountSetting("follow", on);

function updateLockScreen() {
  const s = store.get();
  if (!playlist || !lockScreenOn || !s.pos) return;
  const { title, artist } = labels(s.pos, reciterInfo(s.reciter));
  playlist.updateLockScreenMetadata({ title, artist, albumTitle: "Tazkeer" });
}

import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  AYAH_COUNTS,
  DEFAULT_SETTINGS,
  fileOf,
  firstPlayable,
  followingAyah,
  formatDuration,
  globalOf,
  nextPlayable,
  nextPosition,
  previousAyah,
  startAt,
  surahAyahOf,
  surahSeconds,
  type Position,
  type Settings,
} from "@/features/audio/model";
import { ayahFile, findReciter, loadAudioIndex, parseRange, reciterSurahFiles, reciterSurahSeconds } from "@/server/audio";

const S = (p: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, ...p });
const at = (surah: number, ayah: number, extra: Partial<Position> = {}): Position => ({ surah, ayah, basmala: false, repeat: 1, loop: 1, ...extra });

describe("ayah numbering", () => {
  it("covers 6236 ayahs in 114 surahs", () => {
    expect(AYAH_COUNTS).toHaveLength(114);
    expect(AYAH_COUNTS.reduce((a, b) => a + b, 0)).toBe(6236);
  });
  it("maps surah:ayah to the CDN's 1..6236 numbering and back", () => {
    expect(globalOf(1, 1)).toBe(1);
    expect(globalOf(2, 1)).toBe(8);
    expect(globalOf(2, 255)).toBe(262);
    expect(globalOf(114, 6)).toBe(6236);
    for (const g of [1, 7, 8, 262, 3484, 6230, 6236]) {
      const { surah, ayah } = surahAyahOf(g);
      expect(globalOf(surah, ayah)).toBe(g);
    }
  });
});

describe("playback order", () => {
  it("plays the basmala (file 1) before the first ayah, except al-Fatiha and at-Tawba", () => {
    expect(startAt(2, 1).basmala).toBe(true);
    expect(fileOf(startAt(2, 1))).toBe(1);
    expect(startAt(1, 1).basmala).toBe(false);
    expect(startAt(9, 1).basmala).toBe(false);
    expect(startAt(2, 5).basmala).toBe(false);
    expect(nextPosition(startAt(2, 1), S())).toEqual(at(2, 1));
  });

  it("moves ayah by ayah and on to the next surah", () => {
    expect(nextPosition(at(1, 3), S())).toEqual(at(1, 4));
    expect(nextPosition(at(1, 7), S())).toEqual(startAt(2, 1));
    expect(nextPosition(at(1, 7), S({ continueNext: false }))).toBeNull();
    expect(nextPosition(at(114, 6), S())).toBeNull();
  });

  it("repeats each ayah the chosen number of times", () => {
    const s = S({ repeatEach: 3 });
    let p: Position | null = at(112, 1);
    const seen: string[] = [];
    for (let i = 0; i < 7 && p; i++) {
      seen.push(`${p.ayah}`);
      p = nextPosition(p, s);
    }
    expect(seen).toEqual(["1", "1", "1", "2", "2", "2", "3"]);
    expect(nextPosition(at(112, 1, { repeat: 50 }), S({ repeatEach: 0 }))?.ayah).toBe(1);
  });

  it("loops a passage and then stops", () => {
    const s = S({ range: { surah: 67, from: 1, to: 2, loops: 2 } });
    let p: Position | null = startAt(67, 1);
    const seen: string[] = [];
    while (p && seen.length < 20) {
      seen.push(p.basmala ? "b" : String(p.ayah));
      p = nextPosition(p, s);
    }
    expect(seen).toEqual(["b", "1", "2", "b", "1", "2"]);
  });

  it("skips ayahs the reciter's copy lacks and counts them", () => {
    const missing: [number, number][] = [[globalOf(1, 3), globalOf(1, 4)]];
    const r = nextPlayable(at(1, 2), S(), missing);
    expect(r.pos).toEqual(at(1, 5));
    expect(r.skipped).toBe(2);
    const f = firstPlayable(startAt(1, 3), S(), missing);
    expect(f.pos?.ayah).toBe(5);
    expect(f.skipped).toBe(2);
  });

  it("does not loop forever when everything is missing", () => {
    expect(nextPlayable(at(1, 1), S({ repeatEach: 0 }), [[1, 6236]]).pos).toBeNull();
  });

  it("next and previous buttons ignore repeats", () => {
    expect(followingAyah(at(2, 5, { repeat: 1 }), S({ repeatEach: 5 }))).toEqual(at(2, 6));
    expect(followingAyah(startAt(2, 1), S())).toEqual(at(2, 1));
    expect(previousAyah(at(2, 5))).toEqual(at(2, 4));
    expect(previousAyah(at(2, 1))).toEqual(startAt(2, 1));
  });
});

describe("durations", () => {
  it("adds the basmala to every surah that opens with it", () => {
    const ms = Array(6236).fill(1000);
    const s = surahSeconds(ms);
    expect(s[0]).toBe(7);
    expect(s[1]).toBe(287);
    expect(s[8]).toBe(129);
  });
  it("formats h:mm:ss", () => {
    expect(formatDuration(65, "en")).toBe("1:05");
    expect(formatDuration(3725, "en")).toBe("1:02:05");
  });
});

describe("byte ranges", () => {
  it("parses the forms browsers send", () => {
    expect(parseRange(null, 100)).toBeNull();
    expect(parseRange("bytes=0-1", 100)).toEqual({ start: 0, end: 1 });
    expect(parseRange("bytes=10-", 100)).toEqual({ start: 10, end: 99 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=50-500", 100)).toEqual({ start: 50, end: 99 });
    expect(parseRange("bytes=100-", 100)).toBe("bad");
    expect(parseRange("bytes=5-2", 100)).toBe("bad");
    expect(parseRange("items=0-1", 100)).toBeNull();
    expect(parseRange("bytes=0-1,5-6", 100)).toBeNull();
  });
});

describe("audio index", () => {
  it("reads the index the fetch script writes and refuses unknown ids and numbers", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "tazkeer-audio-"));
    mkdirSync(path.join(dir, "test-reciter"));
    writeFileSync(
      path.join(dir, "index.json"),
      JSON.stringify({
        version: 1,
        generatedAt: "2026-12-09T00:00:00Z",
        source: { name: "x", terms: "https://example.invalid", docs: "" },
        reciters: [
          { id: "test-reciter", nameAr: "TEST", nameEn: "TEST", style: "murattal", riwaya: "hafs", riwayaReviewed: false, bitrate: 64, edition: "x", files: 6236, bytes: 1, missing: [], partial: false, fetchedAt: "" },
          { id: "../evil", nameAr: "", nameEn: "", style: "", riwaya: "", riwayaReviewed: false, bitrate: 0, edition: "", files: 0, bytes: 0, missing: [], partial: false, fetchedAt: "" },
        ],
      }),
    );
    writeFileSync(path.join(dir, "test-reciter", "durations.json"), JSON.stringify(Array(6236).fill(2000)));
    vi.stubEnv("TAZKEER_AUDIO_DIR", dir);
    expect(loadAudioIndex()?.reciters.map((r) => r.id)).toEqual(["test-reciter"]);
    expect(findReciter("../evil")).toBeNull();
    expect(ayahFile("test-reciter", 262)).toBe(path.join(dir, "test-reciter", "262.mp3"));
    expect(ayahFile("test-reciter", 0)).toBeNull();
    expect(ayahFile("test-reciter", 6237)).toBeNull();
    expect(ayahFile("nobody", 1)).toBeNull();
    expect(reciterSurahSeconds("test-reciter")?.[0]).toBe(14);

    // Files for one surah, for downloads in the app: basmala first where the surah opens with it.
    const sha = (n: number) => n.toString(16).padStart(64, "0");
    const files: Record<string, unknown> = {};
    for (const n of [1, 2, 3, 8, 9, 10, 11, 12, 13]) files[String(n)] = [1000 + n, sha(n), 2000];
    files["12"] = [5, "not-a-sha", 1]; // a bad entry is left out
    writeFileSync(path.join(dir, "test-reciter", "manifest.json"), JSON.stringify({ id: "test-reciter", files }));
    expect(reciterSurahFiles("test-reciter", 1)?.map((f) => f.file)).toEqual([1, 2, 3, 4, 5, 6, 7].filter((n) => files[String(n)]));
    // Surah 2 opens with the basmala (file 1); its ayahs are files 8..293; 12 is invalid, the rest missing.
    expect(reciterSurahFiles("test-reciter", 2)?.map((f) => f.file)).toEqual([1, 8, 9, 10, 11, 13]);
    expect(reciterSurahFiles("test-reciter", 2)?.[1]).toEqual({ file: 8, size: 1008, sha256: sha(8) });
    expect(reciterSurahFiles("test-reciter", 115)).toBeNull();
    expect(reciterSurahFiles("../evil", 1)).toBeNull();
    vi.unstubAllEnvs();
  });
});

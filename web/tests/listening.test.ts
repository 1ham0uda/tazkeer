import { describe, expect, it } from "vitest";
import { compact, durationParts, parseListening, summarizeListening, type ListeningData } from "@/features/audio/listening";

const sample: ListeningData = {
  v: 1,
  days: {
    "2026-12-01": { "alafasy|1": 60, "alafasy|2": 600 },
    "2026-12-08": { "husary|2": 300, "alafasy|2": 120 },
    "2026-12-09": { "husary|112": 30 },
  },
  old: { "minshawi|36": 900 },
};

describe("listening record", () => {
  it("drops malformed entries when reading storage", () => {
    const raw = JSON.stringify({ v: 1, days: { "2026-12-09": { "alafasy|1": 10, "bad key": 5, "alafasy|115": 3, "husary|2": -1 }, nope: {} }, old: { "x|1": "1" } });
    expect(parseListening(raw)).toEqual({ v: 1, days: { "2026-12-09": { "alafasy|1": 10 } }, old: {} });
    expect(parseListening("{not json")).toEqual({ v: 1, days: {}, old: {} });
    expect(parseListening(null).days).toEqual({});
  });

  it("totals by reciter and by surah, each with its breakdown", () => {
    const s = summarizeListening(sample);
    expect(s.total).toBe(60 + 600 + 300 + 120 + 30 + 900);
    expect(s.reciters.map((r) => [r.id, r.seconds])).toEqual([["minshawi", 900], ["alafasy", 780], ["husary", 330]]);
    expect(s.reciters[1].surahs).toEqual([{ surah: 2, seconds: 720 }, { surah: 1, seconds: 60 }]);
    const baqarah = s.surahs.find((x) => x.surah === 2)!;
    expect(baqarah.seconds).toBe(1020);
    expect(baqarah.reciters).toEqual([{ id: "alafasy", seconds: 720 }, { id: "husary", seconds: 300 }]);
  });

  it("limits a range to its days and leaves out the folded older total", () => {
    const s = summarizeListening(sample, { from: "2026-12-08", to: "2026-12-09" });
    expect(s.total).toBe(450);
    expect(s.reciters.map((r) => r.id)).toEqual(["husary", "alafasy"]);
  });

  it("folds days older than 400 days into the all-time bucket", () => {
    const data: ListeningData = { v: 1, days: { "2025-01-01": { "alafasy|1": 10 }, "2026-12-09": { "alafasy|1": 5 } }, old: { "alafasy|1": 1 } };
    const c = compact(data, "2026-12-09");
    expect(Object.keys(c.days)).toEqual(["2026-12-09"]);
    expect(c.old).toEqual({ "alafasy|1": 11 });
    expect(summarizeListening(c).total).toBe(16);
  });

  it("splits seconds into hours, minutes and seconds", () => {
    expect(durationParts(3725.4)).toEqual({ h: 1, m: 2, s: 5 });
    expect(durationParts(42)).toEqual({ h: 0, m: 0, s: 42 });
  });
});

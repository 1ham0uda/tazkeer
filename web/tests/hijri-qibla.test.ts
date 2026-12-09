import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { formatHijri, toHijri } from "@/features/hijri/hijri";
import table from "@tazkeer/core/hijri/ummalqura.json";
import { angleDelta, compassPoint, distanceToKaabaKm, qiblaBearing } from "@/features/qibla/qibla";

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const months = ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "M11", "M12"];

describe("Umm al-Qura conversion", () => {
  const src = read("../../data/test-vectors/ummalqura-month-starts-1343-1500.json");

  it("uses a table identical to the reviewed vectors", () => {
    const epoch = Date.UTC(1970, 0, 1);
    expect(table.monthStartsEpochDays.length).toBe(src.vectors.length);
    src.vectors.forEach((v: { gregorian_start: string }, i: number) => {
      expect(table.monthStartsEpochDays[i]).toBe((Date.parse(v.gregorian_start) - epoch) / 86_400_000);
    });
  });

  it("maps every month start to day 1 and the day before to the previous month's last day", () => {
    src.vectors.slice(1, -1).forEach((v: { hijri_year: number; hijri_month: number; gregorian_start: string }) => {
      const [y, m, d] = v.gregorian_start.split("-").map(Number);
      expect(toHijri({ year: y, month: m, day: d })).toEqual({ year: v.hijri_year, month: v.hijri_month, day: 1 });
      const prev = new Date(Date.UTC(y, m - 1, d - 1));
      const h = toHijri({ year: prev.getUTCFullYear(), month: prev.getUTCMonth() + 1, day: prev.getUTCDate() })!;
      expect(h.day).toBeGreaterThanOrEqual(28);
      expect(h.day).toBeLessThanOrEqual(31);
    });
  });

  it("gives 28 Jumada al-Akhirah 1448 for 8 December 2026", () => {
    expect(toHijri({ year: 2026, month: 12, day: 8 })).toEqual({ year: 1448, month: 6, day: 28 });
  });

  it("returns null outside the table", () => {
    expect(toHijri({ year: 1924, month: 7, day: 31 })).toBeNull();
    expect(toHijri({ year: 2077, month: 10, day: 18 })).toBeNull();
    expect(toHijri({ year: 1924, month: 8, day: 1 })).toEqual({ year: 1343, month: 1, day: 1 });
  });

  it("formats with the given template and names", () => {
    expect(formatHijri({ year: 1448, month: 6, day: 28 }, months, "{day} {month} {year}", "en")).toBe("28 M6 1448");
  });
});

describe("Qibla", () => {
  const src = read("../../data/test-vectors/qibla-v1.json");

  type Vector = { city: string; lat: number; lon: number; adhan_bearing: number; wgs84_bearing: number; distance_km: number };
  it.each((src.vectors as Vector[]).map((v) => [v.city, v] as const))("%s matches the reviewed bearing", (_city, c) => {
    const b = qiblaBearing(c.lat, c.lon);
    expect(Math.abs(b - c.adhan_bearing)).toBeLessThan(src.tolerance_deg.vs_adhan_bearing);
    expect(Math.abs(angleDelta(b, c.wgs84_bearing))).toBeLessThan(src.tolerance_deg.vs_wgs84_bearing);
    expect(Math.abs(distanceToKaabaKm(c.lat, c.lon) - c.distance_km) / c.distance_km).toBeLessThan(0.01);
  });

  it("names compass points", () => {
    expect([0, 44, 46, 136, 180, 270, 337, 359].map(compassPoint)).toEqual([0, 1, 1, 3, 4, 6, 7, 0]);
  });

  it("takes the shortest turn", () => {
    expect(angleDelta(10, 350)).toBe(20);
    expect(angleDelta(350, 10)).toBe(-20);
    expect(angleDelta(180, 0)).toBe(180);
  });
});

describe("Hijri month grid", async () => {
  const { epochDayToDate, hijriMonth, shiftHijriMonth, toHijri } = await import("@/features/hijri/hijri");

  it("agrees with toHijri on every day of sample months", () => {
    for (const [y, m] of [[1447, 9], [1448, 1], [1448, 12], [1400, 6]]) {
      const info = hijriMonth(y, m)!;
      expect(info.length === 29 || info.length === 30).toBe(true);
      for (let i = 0; i < info.length; i++) {
        const d = epochDayToDate(info.startEpochDay + i);
        expect(toHijri({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() })).toEqual({ year: y, month: m, day: i + 1 });
      }
    }
  });

  it("steps across years and stops outside the table", () => {
    expect(shiftHijriMonth(1447, 12, 1)).toEqual({ year: 1448, month: 1 });
    expect(shiftHijriMonth(1448, 1, -1)).toEqual({ year: 1447, month: 12 });
    expect(hijriMonth(1342, 12)).toBeNull();
    expect(hijriMonth(1501, 1)).toBeNull();
  });

  it("names the weekday header correctly (epoch day 0 was a Thursday)", () => {
    for (let w = 0; w < 7; w++) expect(epochDayToDate((w - 4 + 14) % 7).getUTCDay()).toBe(w);
  });
});

describe("upcoming events", async () => {
  const { upcomingEvents } = await import("@/features/hijri/events");
  const { hijriMonth } = await import("@/features/hijri/hijri");
  const epoch = (y: number, m: number, d: number) => Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);

  it("counts days to each event from the Umm al-Qura table", () => {
    const today = epoch(2026, 12, 8); // 28 Jumada al-Akhirah 1448
    const ev = upcomingEvents(today);
    const ramadan = ev.find((e) => e.key === "ramadan")!;
    expect(ramadan.hijriYear).toBe(1448);
    expect(ramadan.startEpochDay).toBe(hijriMonth(1448, 9)!.startEpochDay);
    expect(ramadan.daysLeft).toBe(ramadan.startEpochDay - today);
    expect(ramadan.ongoing).toBe(false);
    const arafah = ev.find((e) => e.key === "arafah")!;
    expect(arafah.startEpochDay).toBe(hijriMonth(1448, 12)!.startEpochDay + 8);
    // Sorted soonest first; Muharram events have passed for 1448, so they are 1449.
    expect(ev.find((e) => e.key === "newYear")!.hijriYear).toBe(1449);
    for (let i = 1; i < ev.length; i++) expect(ev[i].startEpochDay).toBeGreaterThanOrEqual(ev[i - 1].startEpochDay);
  });

  it("marks a range as ongoing with the day number inside it", () => {
    const r = hijriMonth(1448, 9)!;
    const ev = upcomingEvents(r.startEpochDay + 24); // 25 Ramadan
    const ramadan = ev.find((e) => e.key === "ramadan")!;
    expect(ramadan).toMatchObject({ ongoing: true, dayOf: 25, daysLeft: 0 });
    expect(ev.find((e) => e.key === "lastTen")).toMatchObject({ ongoing: true, dayOf: 5 });
    expect(ev.find((e) => e.key === "eidFitr")!.daysLeft).toBe(r.length - 24);
  });
});

describe("local Hijri adjustment", () => {
  it("shifts dates and month starts together, and only by allowed amounts", async () => {
    const { setHijriOffset, getHijriOffset, hijriMonth } = await import("@/features/hijri/hijri");
    const day = { year: 2026, month: 12, day: 9 };
    const base = toHijri(day)!;
    const baseMonth = hijriMonth(base.year, base.month)!;
    const store = new Map<string, string>();
    const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) };
    vi.stubGlobal("localStorage", localStorage);
    vi.stubGlobal("window", { localStorage });

    setHijriOffset(-1);
    expect(getHijriOffset()).toBe(-1);
    const behind = toHijri(day)!;
    expect(behind.day === base.day - 1 || behind.month !== base.month).toBe(true);
    expect(hijriMonth(base.year, base.month)!.startEpochDay).toBe(baseMonth.startEpochDay + 1);
    expect(JSON.parse(store.get("tazkeer-settings-v1")!).hijriOffset.v).toBe(-1); // follows the account (ADR 0015)

    setHijriOffset(5);
    expect(getHijriOffset()).toBe(-1);

    setHijriOffset(0);
    expect(toHijri(day)).toEqual(base);
    vi.unstubAllGlobals();
  });
});

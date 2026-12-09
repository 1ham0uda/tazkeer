import { describe, expect, it } from "vitest";
import { FADE, MARGIN, SILENT, audibleSpan, fadePoints } from "@/features/audio/seamless";

const RATE = 1000;
const wave = (zerosBefore: number, sound: number, zerosAfter: number, level = 0.3) =>
  Float32Array.from([...Array(zerosBefore).fill(0), ...Array(sound).fill(level), ...Array(zerosAfter).fill(0)]);

describe("continuous playback helpers", () => {
  it("passes over digital silence at both edges, keeping a margin", () => {
    const span = audibleSpan([wave(80, 500, 20)], RATE);
    expect(span.from).toBeCloseTo(0.08 - MARGIN, 6);
    expect(span.to).toBeCloseTo(0.58 + MARGIN, 6);
  });

  it("keeps quiet but audible sound, on any channel", () => {
    const quiet = Float32Array.from([...Array(50).fill(0), ...Array(10).fill(SILENT * 2), ...Array(40).fill(0)]);
    const span = audibleSpan([new Float32Array(100), quiet], RATE);
    expect(span.from).toBeCloseTo(0.05 - MARGIN, 6);
    expect(span.to).toBeCloseTo(0.06 + MARGIN, 6);
  });

  it("keeps a file cut mid-sound whole", () => {
    expect(audibleSpan([wave(0, 300, 0)], RATE)).toEqual({ from: 0, to: 0.3 });
  });

  it("plays a silent file as it is", () => {
    expect(audibleSpan([new Float32Array(200)], RATE)).toEqual({ from: 0, to: 0.2 });
  });

  it("fades in and out at the joins only", () => {
    expect(fadePoints(10, 2)).toEqual([[10, 0], [10 + FADE, 1], [12 - FADE, 1], [12, 0]]);
    expect(fadePoints(10, FADE)).toEqual([[10, 1]]);
  });
});

"""Cuts the opening of an adhan recording for a notification sound.

Skips leading silence, keeps at most 29 seconds, and fades out the last two
seconds. Input and output: mono 16-bit WAV. Used by build_adhan_audio.sh.
"""
import array
import sys
import wave

MAX_SECONDS = 29
FADE_SECONDS = 2
SILENCE = 600  # amplitude below which the start counts as silence


def main(src: str, dst: str) -> None:
    with wave.open(src, "rb") as w:
        rate = w.getframerate()
        assert w.getnchannels() == 1 and w.getsampwidth() == 2
        samples = array.array("h", w.readframes(w.getnframes()))
    start = 0
    window = rate // 20
    while start + window < len(samples) and max(abs(x) for x in samples[start : start + window]) < SILENCE:
        start += window
    clip = samples[start : start + MAX_SECONDS * rate]
    fade = min(len(clip), FADE_SECONDS * rate)
    for i in range(fade):
        j = len(clip) - fade + i
        clip[j] = int(clip[j] * (1 - i / fade))
    with wave.open(dst, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(clip.tobytes())
    print(f"{dst}: started at {start / rate:.1f}s, {len(clip) / rate:.1f}s long")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

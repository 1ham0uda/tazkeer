"""Cuts adhan recordings for the app (used by build_adhan_audio.sh).

  cut  <in.wav> <out.wav> <start s> <end s>   keeps start..end, with short fades
  clip <in.wav> <out.wav>                     the first 29 s, faded out (the
                                              longest notification sound iOS plays)

Input and output: mono 16-bit WAV. Only trims and fades; the recording's words
and order are not changed.
"""
import array
import sys
import wave

MAX_CLIP = 29
FADE_IN = 0.3
FADE_OUT = 2.0


def read(path):
    with wave.open(path, "rb") as w:
        assert w.getnchannels() == 1 and w.getsampwidth() == 2
        return w.getframerate(), array.array("h", w.readframes(w.getnframes()))


def write(path, rate, samples):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(samples.tobytes())


def fade(samples, rate, fin, fout):
    n_in = min(len(samples), int(fin * rate))
    for i in range(n_in):
        samples[i] = int(samples[i] * i / n_in)
    n_out = min(len(samples), int(fout * rate))
    for i in range(n_out):
        j = len(samples) - n_out + i
        samples[j] = int(samples[j] * (1 - i / n_out))
    return samples


def main(args):
    mode, src, dst = args[0], args[1], args[2]
    rate, s = read(src)
    if mode == "cut":
        start, end = float(args[3]), float(args[4])
        out = fade(s[int(start * rate) : int(end * rate)], rate, FADE_IN, 1.0)
    else:
        out = fade(s[: MAX_CLIP * rate], rate, 0, FADE_OUT)
    write(dst, rate, out)
    print(f"{dst}: {len(out) / rate:.1f}s")


if __name__ == "__main__":
    main(sys.argv[1:])

#!/bin/sh
# Builds the app's adhan files from the downloaded recordings (sources and
# licences: packages/core/src/alerts/adhan.ts and docs/03 §4.7).
#   full:  mobile/assets/adhan/<file>.m4a   AAC mono 64 kbps, played in the app
#   clip:  mobile/assets/adhan/adhan_<id>.wav  the opening, 29 s or less, mono
#          16-bit 22.05 kHz (iOS refuses notification sounds over 30 s)
#   alarm: mobile/assets/adhan/alarm/adhan_full_<file>.caf  the whole adhan,
#          IMA4 22.05 kHz, the sound of the full-screen alarm (iOS 26+ AlarmKit)
# Uses macOS afconvert and Python's wave module only; the recordings' words and
# order are not changed (the clip is the start of the recording, faded out).
# Usage: scripts/build_adhan_audio.sh <folder with the downloaded files (Internet
# Archive 512 kb MP4 derivatives, named as below)>
set -eu
SRC="$1"
OUT="$(cd "$(dirname "$0")/.." && pwd)/mobile/assets/adhan"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"

build() { # <file id> <source> <start s> <end s> <muezzin id for a clip, or ->
  # The recordings come from the broadcast with time before and after the
  # adhan; only the adhan itself (start..end, found by listening/loudness) is kept.
  afconvert "$SRC/$2" "$TMP/$1.wav" -f WAVE -d LEI16@44100 -c 1 --mix
  python3 -I "$(dirname "$0")/adhan_clip.py" cut "$TMP/$1.wav" "$TMP/$1.cut.wav" "$3" "$4"
  afconvert "$TMP/$1.cut.wav" "$OUT/$1.m4a" -f m4af -d aac -b 64000
  mkdir -p "$OUT/alarm"
  afconvert "$TMP/$1.cut.wav" "$OUT/alarm/adhan_full_$(echo "$1" | tr - _).caf" -f caff -d ima4@22050
  if [ "$5" != - ]; then
    afconvert "$TMP/$1.cut.wav" "$TMP/$1.22.wav" -f WAVE -d LEI16@22050
    python3 -I "$(dirname "$0")/adhan_clip.py" clip "$TMP/$1.22.wav" "$OUT/adhan_$5.wav"
  fi
}

# file          source            start  end   clip
# Bounds from the loudness per second: 12 parts for an adhan, 14 for Fajr
# (with the Fajr wording twice), separated by the muezzin's pauses; after them
# the broadcast goes on (supplication, iqama), which is not kept.
build mulla       mulla.mp4         1.8  227.3 mulla  # a word before the adhan (0.5–1.6 s) is left out
build naif        naif.mp4          0    205   naif
build faisal      faisal.mp4        0    189   faisal
build faisal-fajr faisal-fajr.mp4   0    280   -
build makkah-fajr makkah-fajr.mp4   0    258   -
ls -l "$OUT"

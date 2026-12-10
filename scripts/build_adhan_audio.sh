#!/bin/sh
# Builds the app's adhan files from the downloaded recordings (sources and
# licences: packages/core/src/alerts/adhan.ts and docs/03 §4.7).
#   full:  mobile/assets/adhan/<id>.m4a   AAC mono 64 kbps, played in the app
#   clip:  mobile/assets/adhan/adhan_<id>.wav  the opening, 29 s or less, mono
#          16-bit 22.05 kHz (iOS refuses notification sounds over 30 s)
# Uses macOS afconvert and Python's wave module only; the recordings' words and
# order are not changed (the clip is the start of the recording, faded out).
# Usage: scripts/build_adhan_audio.sh <folder with the downloaded mp3 files>
set -eu
SRC="$1"
OUT="$(cd "$(dirname "$0")/.." && pwd)/mobile/assets/adhan"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"

build() { # <id> <source mp3> <with clip: 1|0>
  afconvert "$SRC/$2" "$OUT/$1.m4a" -f m4af -d aac -b 64000 -c 1 --mix
  if [ "$3" = 1 ]; then
    afconvert "$SRC/$2" "$TMP/$1.wav" -f WAVE -d LEI16@22050 -c 1 --mix
    python3 -I "$(dirname "$0")/adhan_clip.py" "$TMP/$1.wav" "$OUT/adhan_$1.wav"
  fi
}

build harak harak.mp3 1
build doha doha-02_Dhuhr.mp3 1
build doha-fajr doha-01_Fajr.mp3 0
build asim asim-javed.mp3 1
build aaqib aaqib-azeez.mp3 1
ls -l "$OUT"

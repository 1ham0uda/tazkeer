#!/bin/bash
# Raw store screenshots from an iOS simulator running a Release build of the app.
#   scripts/store-shots/capture.sh <simulator-udid> <iphone|ipad> <out-dir> [ar|en ...]
# The app's language, theme and first screen are set in its settings store
# before each launch (the first screen through tazkeer.launchRoute, which the
# app uses once: tazkeer:// links opened from outside make iOS ask "Open in
# Tazkeer?" every time). The app must already have
# a city, the content packs and a downloaded reciter (copy a set-up simulator's
# data container, see docs/store/screenshots/README.md).
set -euo pipefail
SIM=$1 DEVICE=$2 OUT=$3; shift 3
LANGS=${*:-ar en}
mkdir -p "$OUT"
KV="$(xcrun simctl get_app_container "$SIM" app.tazkeer data)/Documents/SQLite/ExpoSQLiteStorage"

setkv() { sqlite3 "$KV" "insert or replace into storage(key, value) values('$1', '$2');"; }
# No guide cards or tips over the screenshots.
setkv tazkeer.guide '{"auto":false,"seen":["start"],"tips":[],"used":[],"day":"","count":0}'
bar() { xcrun simctl status_bar "$SIM" override --time "9:41" --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularMode active --cellularBars 4; }
shot() { # id path theme
  xcrun simctl terminate "$SIM" app.tazkeer 2>/dev/null || true
  setkv tazkeer.locale "$LANG"; setkv tazkeer.theme "${3:-light}"
  if [ "$2" != "/" ]; then setkv tazkeer.launchRoute "$2"; fi
  xcrun simctl launch "$SIM" app.tazkeer >/dev/null; sleep "${WAIT:-16}"; bar
  xcrun simctl io "$SIM" screenshot "$OUT/$1-$LANG-$DEVICE.png" >/dev/null 2>&1
  echo "  $1"
}

for LANG in $LANGS; do
  echo "$LANG / $DEVICE"
  shot prayer "/"
  WAIT=20 shot quran "/quran/read?page=50"
  shot alerts "/alerts"
  shot names "/names"
  shot adhkar "/adhkar/morning"
  shot hijri "/hijri"
  shot listen "/listen"
  WAIT=20 shot hadith "/hadith/ibnmajah/1"
  shot dark "/" dark
done
xcrun simctl terminate "$SIM" app.tazkeer 2>/dev/null || true
setkv tazkeer.theme light

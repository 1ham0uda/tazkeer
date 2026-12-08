#!/usr/bin/env python3
"""Download, verify and index per-ayah recitation audio (ADR 0012).

Runbook: docs/recitations/README.md. Standard library only, so it runs on the
server as-is. For every active reciter in data/recitations/reciters.json it
fetches the 6236 per-ayah MP3 files from the Islamic Network CDN, checks that
each file is a readable MP3 of the advertised size, records size, sha256 and
duration in <out>/<id>/manifest.json, and then rewrites <out>/index.json,
which is the only file the website reads to know which reciters exist.

The audio itself is never edited or re-encoded.

Usage (on the server):
  python3 -I fetch_recitations.py --registry reciters.json --out ~/apps/tazkeer/audio            # all active
  python3 -I fetch_recitations.py --registry reciters.json --out DIR --only alafasy,husary
  python3 -I fetch_recitations.py --registry reciters.json --out DIR --reindex                   # index only
For local development a partial copy is allowed:
  python3 -I fetch_recitations.py ... --only alafasy --ayahs 1-7,6222-6236 --partial
"""

from __future__ import annotations

import argparse
import concurrent.futures as cf
import hashlib
import json
import os
import shutil
import sys
import tempfile
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

AYAHS = 6236
MAX_MISSING = 20          # a reciter with more gaps than this is not published
MIN_DURATION_MS = 300     # shorter than this is treated as a broken file
RESERVE_BYTES = 3 * 1024**3  # always leave this much disk free
USER_AGENT = "tazkeer-audio-sync/1 (+https://tazkeer.app)"
WORKERS = 4

# --- MP3 reading -----------------------------------------------------------

_BITRATES = {
    # (mpeg1?, layer) -> kbps table for index 1..14
    (True, 3): [32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
    (False, 3): [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
    (True, 2): [32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384],
    (False, 2): [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
}
_RATES = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}


def mp3_duration_ms(data: bytes) -> int | None:
    """Duration from MPEG audio frames (layers II/III). None if not an MP3."""
    i = 0
    if data[:3] == b"ID3" and len(data) >= 10:
        size = (data[6] & 0x7F) << 21 | (data[7] & 0x7F) << 14 | (data[8] & 0x7F) << 7 | (data[9] & 0x7F)
        i = 10 + size + (10 if data[5] & 0x10 else 0)
    end = len(data)
    if end >= 128 and data[end - 128 : end - 125] == b"TAG":
        end -= 128
    frames = samples = 0
    rate = 0
    junk = 0
    while i + 4 <= end:
        b1, b2 = data[i + 1], data[i + 2]
        if data[i] != 0xFF or (b1 & 0xE0) != 0xE0:
            i += 1
            junk += 1
            continue
        version = (b1 >> 3) & 3   # 3 = MPEG1, 2 = MPEG2, 0 = MPEG2.5
        layer_bits = (b1 >> 1) & 3
        br_idx = b2 >> 4
        sr_idx = (b2 >> 2) & 3
        if version == 1 or layer_bits not in (1, 2) or br_idx in (0, 15) or sr_idx == 3:
            i += 1
            junk += 1
            continue
        layer = 3 if layer_bits == 1 else 2
        mpeg1 = version == 3
        kbps = _BITRATES[(mpeg1, layer)][br_idx - 1]
        sr = _RATES[version][sr_idx]
        pad = (b2 >> 1) & 1
        if layer == 3:
            spf = 1152 if mpeg1 else 576
        else:
            spf = 1152
        length = (spf // 8) * kbps * 1000 // sr + pad
        if length < 4:
            i += 1
            junk += 1
            continue
        frames += 1
        samples += spf
        rate = sr
        i += length
    if frames < 2 or not rate:
        return None
    if junk > max(4096, (end) // 20):
        return None
    return samples * 1000 // rate


# --- helpers ---------------------------------------------------------------


def parse_ranges(spec: str) -> list[int]:
    out: set[int] = set()
    for part in spec.split(","):
        if not part.strip():
            continue
        a, _, b = part.partition("-")
        lo, hi = int(a), int(b or a)
        if not (1 <= lo <= hi <= AYAHS):
            raise SystemExit(f"bad ayah range: {part}")
        out.update(range(lo, hi + 1))
    return sorted(out)


def to_ranges(nums: list[int]) -> list[list[int]]:
    out: list[list[int]] = []
    for n in sorted(nums):
        if out and out[-1][1] == n - 1:
            out[-1][1] = n
        else:
            out.append([n, n])
    return out


def write_json(path: Path, value: object) -> None:
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    os.chmod(tmp, 0o644)
    os.replace(tmp, path)


def fetch(url: str) -> bytes | None:
    """Bytes of url, None on 404. Retries other failures."""
    delay = 2.0
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=60) as r:
                body = r.read()
                expected = r.headers.get("Content-Length")
                if expected is not None and int(expected) != len(body):
                    raise OSError("short read")
                return body
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code == 429:
                delay = max(delay, 30)
        except OSError:
            pass
        time.sleep(delay)
        delay *= 2
    raise RuntimeError(f"failed after retries: {url}")


def file_entry(data: bytes) -> list | None:
    dur = mp3_duration_ms(data)
    if dur is None or dur < MIN_DURATION_MS:
        return None
    return [len(data), hashlib.sha256(data).hexdigest(), dur]


# --- per reciter -----------------------------------------------------------


def sync_reciter(rec: dict, source: dict, out: Path, ayahs: list[int], partial: bool) -> dict:
    rid = rec["id"]
    folder = out / rid
    folder.mkdir(parents=True, exist_ok=True)
    manifest_path = folder / "manifest.json"
    old = json.loads(manifest_path.read_text("utf-8")) if manifest_path.exists() else {}
    same_source = old.get("edition") == rec["edition"] and old.get("bitrate") == rec["bitrate"]
    files: dict[str, list] = old.get("files", {}) if same_source else {}

    need = []
    for n in ayahs:
        p = folder / f"{n}.mp3"
        entry = files.get(str(n))
        if entry and p.exists() and p.stat().st_size == entry[0]:
            continue
        need.append(n)

    est = int(rec.get("estimatedGB", 2) * 1.3 * 1024**3 * len(need) / AYAHS)
    free = shutil.disk_usage(out).free
    if free - est < RESERVE_BYTES:
        raise SystemExit(f"{rid}: not enough disk space (free {free >> 20} MiB, need about {est >> 20} MiB + reserve)")

    url_of = lambda n: source["ayahUrl"].format(bitrate=rec["bitrate"], edition=rec["edition"], number=n)
    missing: list[int] = []
    bad: list[int] = []
    done = 0

    def work(n: int):
        body = fetch(url_of(n))
        if body is None:
            return n, None, "missing"
        entry = file_entry(body)
        if entry is None:
            return n, None, "bad"
        fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
        with os.fdopen(fd, "wb") as f:
            f.write(body)
        os.chmod(tmp, 0o644)  # read by the web container's user
        os.replace(tmp, folder / f"{n}.mp3")
        return n, entry, "ok"

    started = time.time()
    with cf.ThreadPoolExecutor(WORKERS) as ex:
        for n, entry, state in ex.map(work, need):
            done += 1
            if state == "ok":
                files[str(n)] = entry
            else:
                files.pop(str(n), None)
                (missing if state == "missing" else bad).append(n)
            if done % 250 == 0:
                rate = done / max(time.time() - started, 1)
                print(f"  {rid}: {done}/{len(need)} ({rate:.1f}/s)", flush=True)
            if done % 1000 == 0:
                write_json(manifest_path, {**_header(rec, source), "files": files})

    absent = [n for n in range(1, AYAHS + 1) if str(n) not in files]
    complete = partial or len(absent) <= MAX_MISSING
    manifest = {
        **_header(rec, source),
        "files": files,
        "missing": to_ranges(absent),
        "badFiles": bad,
        "complete": complete,
        "partial": partial,
    }
    write_json(manifest_path, manifest)
    durations = [files[str(n)][2] if str(n) in files else 0 for n in range(1, AYAHS + 1)]
    write_json(folder / "durations.json", durations)
    print(f"{rid}: {len(files)} files, missing {len(absent)} (404: {len(missing)}, unreadable: {len(bad)})"
          + ("" if complete else " -> NOT published (too many gaps)"), flush=True)
    return manifest


def _header(rec: dict, source: dict) -> dict:
    return {
        "id": rec["id"],
        "edition": rec["edition"],
        "bitrate": rec["bitrate"],
        "source": source["name"],
        "url": source["ayahUrl"],
        "terms": source["terms"],
        "fetchedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }


def reindex(registry: dict, out: Path) -> None:
    listed = []
    for rec in registry["reciters"]:
        if rec.get("status") != "active":
            continue
        mp = out / rec["id"] / "manifest.json"
        if not mp.exists():
            continue
        m = json.loads(mp.read_text("utf-8"))
        if not m.get("complete") or m.get("edition") != rec["edition"] or m.get("bitrate") != rec["bitrate"]:
            continue
        listed.append({
            "id": rec["id"],
            "nameAr": rec["nameAr"],
            "nameEn": rec["nameEn"],
            "style": rec["style"],
            "riwaya": rec["riwaya"],
            "riwayaReviewed": bool(rec.get("riwayaReviewed")),
            "bitrate": rec["bitrate"],
            "edition": rec["edition"],
            "files": len(m["files"]),
            "bytes": sum(v[0] for v in m["files"].values()),
            "missing": m["missing"],
            "partial": bool(m.get("partial")),
            "fetchedAt": m["fetchedAt"],
        })
    write_json(out / "index.json", {
        "version": 1,
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": registry["source"],
        "reciters": listed,
    })
    print(f"index.json: {len(listed)} reciters: {', '.join(r['id'] for r in listed)}")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--registry", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--only", help="comma-separated reciter ids (must be active)")
    ap.add_argument("--ayahs", help="ayah numbers 1-6236, e.g. 1-7,6222-6236 (development only)")
    ap.add_argument("--partial", action="store_true", help="publish even with gaps (development only)")
    ap.add_argument("--reindex", action="store_true", help="only rebuild index.json")
    args = ap.parse_args()

    registry = json.loads(args.registry.read_text("utf-8"))
    args.out.mkdir(parents=True, exist_ok=True)
    if args.ayahs and not args.partial:
        raise SystemExit("--ayahs needs --partial")
    if not args.reindex:
        active = [r for r in registry["reciters"] if r.get("status") == "active"]
        if args.only:
            want = set(args.only.split(","))
            unknown = want - {r["id"] for r in active}
            if unknown:
                raise SystemExit(f"not active in the registry: {', '.join(sorted(unknown))}")
            active = [r for r in active if r["id"] in want]
        ayahs = parse_ranges(args.ayahs) if args.ayahs else list(range(1, AYAHS + 1))
        for rec in active:
            print(f"== {rec['id']} ({rec['edition']} @ {rec['bitrate']} kbps)", flush=True)
            sync_reciter(rec, registry["source"], args.out, ayahs, args.partial)
            reindex(registry, args.out)
    reindex(registry, args.out)


if __name__ == "__main__":
    sys.exit(main())

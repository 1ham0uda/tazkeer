#!/usr/bin/env python3
"""Compact the Umm al-Qura month-start table for the website.

Input:  data/test-vectors/ummalqura-month-starts-1343-1500.json
        (from hijridate MONTH_STARTS, MIT; see data/test-vectors/NOTICE.md)
Output: packages/core/src/hijri/ummalqura.json, month starts as days since
        1970-01-01, in order from 1343-01. A test checks it against the input.
"""
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data/test-vectors/ummalqura-month-starts-1343-1500.json"
OUT = ROOT / "packages/core/src/hijri/ummalqura.json"
EPOCH = date(1970, 1, 1)


def main() -> None:
    src = json.loads(SRC.read_text(encoding="utf-8"))
    vectors = src["vectors"]
    expected = [(y, m) for y in range(1343, 1501) for m in range(1, 13)]
    assert [(v["hijri_year"], v["hijri_month"]) for v in vectors] == expected, "table is not complete and ordered"
    starts = [(date.fromisoformat(v["gregorian_start"]) - EPOCH).days for v in vectors]
    out = {
        "calendar": "Umm al-Qura",
        "source": src["source"],
        "commit": src["commit"],
        "licence": src["licence"],
        "attribution": src["attribution"],
        "firstYear": 1343,
        "monthStartsEpochDays": starts,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(starts)} month starts -> {OUT.relative_to(ROOT)} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()

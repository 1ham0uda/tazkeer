#!/usr/bin/env python3
"""Build compact prayer-time data for the website.

Inputs (not religious content):
  - content/imports/.../raw/geonames/cities1000.zip  (GeoNames, CC BY 4.0)
  - data/regional-profiles/prayer-method-defaults.v0.json

Outputs:
  - web/public/data/cities-v1.json      city picker and nearest-city country lookup
  - packages/core/src/prayer/country-defaults.json

Selection: population >= 50,000, or a capital (PPLC) / first-order admin seat
(PPLA). Coordinates are rounded to 3 decimals (about 100 m). Arabic-script
alternate names are kept only as search aliases: GeoNames does not tag their
language, so they are never shown as the city's Arabic name.
"""
import io
import json
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GEONAMES = ROOT / "content/imports/tazkeer-source-pack-2026-12-08/raw/geonames/cities1000.zip"
DEFAULTS = ROOT / "data/regional-profiles/prayer-method-defaults.v0.json"
CITIES_OUT = ROOT / "web/public/data/cities-v1.json"
DEFAULTS_OUT = ROOT / "packages/core/src/prayer/country-defaults.json"
MIN_POPULATION = 50_000
# Standard Arabic letters only (no Persian/Urdu-specific letters), spaces, hyphen, Arabic comma.
ARABIC_ONLY = re.compile("^[\u0621-\u063A\u0641-\u064A\u064B-\u0652 \\-\u060C]+$")


def build_cities() -> dict:
    with zipfile.ZipFile(GEONAMES) as z:
        rows = [line.rstrip("\n").split("\t") for line in io.TextIOWrapper(z.open("cities1000.txt"), encoding="utf-8")]
    selected = [r for r in rows if int(r[14] or 0) >= MIN_POPULATION or r[7] in ("PPLC", "PPLA")]
    selected.sort(key=lambda r: (-int(r[14] or 0), r[1]))
    zones: list[str] = []
    zone_index: dict[str, int] = {}
    out = []
    for r in selected:
        tz = r[17]
        if tz not in zone_index:
            zone_index[tz] = len(zones)
            zones.append(tz)
        candidates = {a.strip() for a in r[3].split(",") if ARABIC_ONLY.match(a.strip())}
        aliases = sorted(candidates, key=lambda a: (not a.startswith("ال"), len(a), a))[:3]
        out.append([r[1], "|".join(aliases), round(float(r[4]), 3), round(float(r[5]), 3), r[8], zone_index[tz]])
    return {
        "dataset": "tazkeer-web-cities",
        "version": 1,
        "source": "GeoNames cities1000 (https://www.geonames.org/)",
        "license": "CC BY 4.0",
        "selection": f"population >= {MIN_POPULATION} or PPLC/PPLA",
        "fields": ["name", "arabicScriptAliases", "lat", "lon", "countryCode", "timeZoneIndex"],
        "timeZones": zones,
        "rows": out,
    }


def build_defaults() -> dict:
    src = json.loads(DEFAULTS.read_text(encoding="utf-8"))
    entries = {
        e["iso2"]: {
            "method": e["default_method"],
            "madhab": e["asr_madhab_default"],
            "basis": e["method_basis"],
            "validation": e["validation_status"],
        }
        for e in src["entries"]
    }
    return {"dataset": src["dataset"], "version": src["version"], "status": src["status"], "entries": entries}


def main() -> None:
    cities = build_cities()
    CITIES_OUT.parent.mkdir(parents=True, exist_ok=True)
    CITIES_OUT.write_text(json.dumps(cities, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    DEFAULTS_OUT.parent.mkdir(parents=True, exist_ok=True)
    DEFAULTS_OUT.write_text(json.dumps(build_defaults(), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(cities['rows'])} cities, {len(cities['timeZones'])} time zones -> {CITIES_OUT.relative_to(ROOT)}")
    print(f"country defaults -> {DEFAULTS_OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Builds web/src/data/prayer-cities.json, the cities that get their own
prayer-times page (/prayer-times/<slug>), from the curated list.tsv (country,
GeoNames name[|alternatives], Arabic name written by hand) and the site's
GeoNames city data (web/public/data/cities-v1.json, CC BY 4.0).
Run: python3 scripts/prayer-cities/build.py"""
import json, re, unicodedata
from pathlib import Path

root = Path(__file__).resolve().parents[2]
data = json.loads((root / "web/public/data/cities-v1.json").read_text())
fold = lambda s: "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c)).lower()
# English names shown on the pages where GeoNames writes them with diacritics or a suffix.
english = {"Ta’if": "Taif", "Umm Al Quwain City": "Umm Al Quwain", "Al Jahrā’": "Al Jahra", "Ar Rifā‘": "Riffa", "Sāmarrā’": "Samarra",
           "Al-Kut": "Kut", "Al ‘Amārah": "Amarah", "Ḩamāh": "Hama", "Dar‘ā": "Daraa", "Karak City": "Karak", "Al Bayḑā’": "Bayda",
           "Hargeysa": "Hargeisa", "Chattogram": "Chittagong", "Shubra al Khaymah": "Shubra El Kheima", "Kuwait City": "Kuwait City"}

rows = []
for line in (root / "scripts/prayer-cities/list.tsv").read_text().splitlines():
    cc, names, ar = line.split("\t")
    cands = [fold(x) for x in names.split("|")]
    r = next(r for r in data["rows"] if r[4] == cc and fold(r[0]) in cands)
    en = english.get(names.split("|")[0], names.split("|")[0])
    slug = re.sub(r"[^a-z0-9]+", "-", fold(en)).strip("-")
    rows.append({"slug": slug, "en": en, "ar": ar, "cc": cc, "lat": r[2], "lon": r[3], "tz": data["timeZones"][r[5]]})

seen = {}
for c in rows:
    seen[c["slug"]] = seen.get(c["slug"], 0) + 1
for c in rows:  # same name in two countries (Tripoli): add the country
    if seen[c["slug"]] > 1:
        c["slug"] = f'{c["slug"]}-{c["cc"].lower()}'
assert len({c["slug"] for c in rows}) == len(rows)

out = root / "web/src/data/prayer-cities.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps({"source": "GeoNames cities1000 (CC BY 4.0) via web/public/data/cities-v1.json; Arabic names: scripts/prayer-cities/list.tsv", "cities": rows}, ensure_ascii=False, indent=0) + "\n")
print(len(rows), "cities ->", out.relative_to(root))

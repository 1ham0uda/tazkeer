#!/usr/bin/env python3
"""Build the draft per-country prayer-calculation defaults (v0).

Reads the staged GeoNames countryInfo.txt (CC BY 4.0) and writes
data/regional-profiles/prayer-method-defaults.v0.json.

Every entry is a *calculated estimate*. A country gets a named preset only
when adhan-js v4.4.6 METHODS.md documents the region, or names the preset
after that country's authority. Every other country uses the global fallback
(MuslimWorldLeague). Nothing here is a local validation or an official
endorsement; see docs/decisions/0001-local-prayer-and-hijri-calculation.md.

Usage:
    python3 -I scripts/build_prayer_method_defaults.py [path/to/countryInfo.txt]
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_COUNTRY_INFO = (
    ROOT / "content/imports/tazkeer-source-pack-2026-12-08/raw/geonames/countryInfo.txt"
)
OUTPUT = ROOT / "data/regional-profiles/prayer-method-defaults.v0.json"

# Owner decision 8 Dec 2026 (register §7.3, option A): current ISO 3166-1 + XK.
EXCLUDED_WITHDRAWN = {"CS", "AN"}

LIBRARY = {"name": "adhan (npm, batoulapps/adhan-js)", "version": "4.4.6",
           "commit": "b6e04cd9da28fffc66773404a0a2e9c739370baf",
           "methods_doc": "https://github.com/batoulapps/adhan-js/blob/v4.4.6/METHODS.md"}

# basis = library_doc_region: METHODS.md states the region in its own words.
# basis = library_preset_named_authority: the preset is named for that country's
#         authority/institution; the library does not state it as the national
#         default, so the mapping still needs authority confirmation.
MAPPING: dict[str, tuple[str, str, str]] = {
    "AE": ("Dubai", "library_doc_region", "METHODS.md: 'Used in the UAE.'"),
    "SG": ("Singapore", "library_doc_region", "METHODS.md: 'Used in Singapore, Malaysia, and Indonesia.'"),
    "MY": ("Singapore", "library_doc_region", "METHODS.md: 'Used in Singapore, Malaysia, and Indonesia.'"),
    "ID": ("Singapore", "library_doc_region", "METHODS.md: 'Used in Singapore, Malaysia, and Indonesia.'"),
    "US": ("MoonsightingCommittee", "library_doc_region", "METHODS.md: 'Recommended for North America and the UK.'"),
    "CA": ("MoonsightingCommittee", "library_doc_region", "METHODS.md: 'Recommended for North America and the UK.'"),
    "GB": ("MoonsightingCommittee", "library_doc_region", "METHODS.md: 'Recommended for North America and the UK.'"),
    "EG": ("Egyptian", "library_preset_named_authority", "Preset: 'Egyptian General Authority of Survey'."),
    "SA": ("UmmAlQura", "library_preset_named_authority", "Preset: 'Umm al-Qura University, Makkah'. Library note: add +30 min Isha in Ramadan."),
    "KW": ("Kuwait", "library_preset_named_authority", "Preset named 'Kuwait'."),
    "QA": ("Qatar", "library_preset_named_authority", "Preset named 'Qatar'."),
    "TR": ("Turkey", "library_preset_named_authority", "Preset: 'An approximation of the Diyanet method used in Turkey.'"),
    "IR": ("Tehran", "library_preset_named_authority", "Preset: 'Institute of Geophysics, University of Tehran'."),
    "PK": ("Karachi", "library_preset_named_authority", "Preset: 'University of Islamic Sciences, Karachi'."),
}
FALLBACK = ("MuslimWorldLeague", "global_fallback",
            "No documented country mapping in the library; global estimate until the local authority is researched.")


def read_countries(path: Path) -> list[tuple[str, str]]:
    rows = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        f = line.split("\t")
        if f[0] not in EXCLUDED_WITHDRAWN:
            rows.append((f[0], f[4]))
    return sorted(rows)


def build(path: Path) -> dict:
    countries = read_countries(path)
    entries = []
    for iso2, name in countries:
        method, basis, note = MAPPING.get(iso2, FALLBACK)
        entries.append({
            "iso2": iso2,
            "name_en_geonames": name,
            "default_method": method,
            "method_basis": basis,
            "basis_note": note,
            "asr_madhab_default": "Shafi",
            "asr_madhab_status": "library_default_needs_regional_review",
            "high_latitude_rule": "adhan.HighLatitudeRule.recommended(coordinates)",
            "polar_circle_resolution": "needs_review",
            "authority": "not_researched",
            "validation_status": "calculated_estimate",
        })
    return {
        "dataset": "tazkeer-prayer-method-defaults",
        "version": "0",
        "status": "Proposed draft — not owner-approved, not locally validated",
        "generated": "2026-12-08",
        "coverage_definition": "Owner decision 2026-12-08: current ISO 3166-1 alpha-2 + XK (withdrawn CS, AN excluded)",
        "library": LIBRARY,
        "country_names_attribution": "Country names: GeoNames (https://www.geonames.org/), CC BY 4.0",
        "ui_requirement": "Show every result as an estimate with the method name until the country's validation_status is locally_validated.",
        "count": len(entries),
        "entries": entries,
    }


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_COUNTRY_INFO
    data = build(src)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {OUTPUT.relative_to(ROOT)}: {data['count']} entries")


if __name__ == "__main__":
    main()

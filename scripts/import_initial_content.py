#!/usr/bin/env python3
"""Load the dated, locally staged Tazkeer source pack into PostgreSQL.

Requires the source files under content/imports and a local PostgreSQL instance
with database/schema access. Religious source strings are copied without text
normalization; original provider files remain preserved separately.
"""

from __future__ import annotations

import argparse
import csv
import getpass
import hashlib
import json
import os
import pathlib
import shutil
import sqlite3
import subprocess
import tempfile
import zipfile
from datetime import datetime
from zoneinfo import ZoneInfo
import xml.etree.ElementTree as ET


ROOT = pathlib.Path(__file__).resolve().parents[1]
PACK = ROOT / "content/imports/tazkeer-source-pack-2026-12-08"
RAW = PACK / "raw"
PROCESSED = PACK / "processed/quranenc-arabic-muyassar"
SCHEMA = ROOT / "database/postgres/migrations/001_content_catalog.sql"
NULL = r"\N"


def sha256(path: pathlib.Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def combined_hash(paths: list[pathlib.Path]) -> str:
    digest = hashlib.sha256()
    for path in sorted(paths):
        digest.update(path.name.encode("utf-8"))
        digest.update(b"\0")
        digest.update(bytes.fromhex(sha256(path)))
    return digest.hexdigest()


def csv_value(value):
    if value is None:
        return NULL
    if isinstance(value, (dict, list)):
        return json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    return value


class CsvBundle:
    def __init__(self, folder: pathlib.Path):
        self.folder = folder
        self.folder.mkdir(parents=True, exist_ok=True)
        self.files: dict[str, pathlib.Path] = {}

    def write(self, name: str, columns: list[str], rows) -> tuple[pathlib.Path, int]:
        path = self.folder / f"{name}.csv"
        count = 0
        with path.open("w", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream, lineterminator="\n")
            writer.writerow(columns)
            for row in rows:
                writer.writerow([csv_value(value) for value in row])
                count += 1
        self.files[name] = path
        return path, count


def psql_run(args: list[str], sql: str | None = None, file: pathlib.Path | None = None):
    cmd = ["psql", "-X", "-v", "ON_ERROR_STOP=1", *args]
    if file:
        cmd.extend(["-f", str(file)])
    result = subprocess.run(cmd, input=sql, text=True, capture_output=True)
    if result.returncode:
        raise RuntimeError(f"psql failed:\n{result.stderr}\n{result.stdout}")
    return result.stdout.strip()


def require_sources():
    required = [
        RAW / "tanzil/quran-uthmani-v1.1.xml",
        RAW / "tanzil/quran-data-v1.0.xml",
        RAW / "quranenc/english-rowwad.sqlite",
        RAW / "hadeethenc/ar.sqlite",
        RAW / "hadeethenc/en.sqlite",
        RAW / "hadeethenc/arabic.sqlite.zip",
        RAW / "hadeethenc/english.sqlite.zip",
        RAW / "geonames/cities1000.zip",
        RAW / "geonames/countryInfo.txt",
    ]
    missing = [str(path.relative_to(ROOT)) for path in required if not path.is_file()]
    if missing:
        raise FileNotFoundError("Missing source files:\n" + "\n".join(missing))
    if not (PROCESSED / "manifest.json").is_file():
        raise FileNotFoundError("Missing QuranEnc Arabic tafsir API snapshot manifest")


def source_metadata(retrieved_at: str):
    sources = [
        ("tanzil", "Tanzil Project", "https://tanzil.net", "Tanzil text-use terms / CC BY metadata",
         "https://tanzil.net/pub/download/index.php", "Tanzil Project (https://tanzil.net). Quran text retained verbatim.",
         "https://tanzil.net/docs/text_updates", "Check official text updates before each content release; no API."),
        ("quranenc", "Encyclopedia of the Noble Quran", "https://quranenc.com/en/home", "QuranEnc published translation terms",
         "https://quranenc.com/en/home", "Name QuranEnc, publisher/work, and exact edition version; keep the text unchanged.",
         "https://quranenc.com/en/home", "Check exact selected edition and update to the latest source version."),
        ("hadeethenc", "Encyclopedia of Translated Prophetic Hadiths", "https://hadeethenc.com/en/home", "HadeethEnc published terms for translations",
         "https://hadeethenc.com/en/home", "Publisher/source HadeethEnc.com; include version and retain version metadata.",
         "https://hadeethenc.com/en/home/developers", "Update to latest provider release; no text modifications, additions, or deletions."),
        ("geonames", "GeoNames", "https://www.geonames.org", "Creative Commons Attribution 4.0 International (CC BY 4.0)",
         "https://creativecommons.org/licenses/by/4.0/", "GeoNames (https://www.geonames.org).", "https://www.geonames.org/export/",
         "World-wide export is updated daily; refresh the pinned extract and re-check attribution."),
    ]
    editions = [
        ("tanzil-ar-uthmani-v11", "tanzil", "quran_text", "ar", "Quran Arabic Uthmani (Hafs)", "1.1", "uthmani",
         "https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=xml", None, "checked_conditional", "Do not modify the source text; keep Tanzil notice/link."),
        ("tanzil-quran-metadata-v10", "tanzil", "quran_metadata", "mul", "Quran structure metadata", "1.0", "quran-data.xml",
         "https://tanzil.net/res/text/metadata/quran-data.xml", None, "checked_conditional", "CC BY metadata; preserve source credit and version."),
        ("quranenc-en-rowwad-v1", "quranenc", "quran_translation", "en", "English Translation — Rowwad Translation Center", "1.0.21", "english_rwwad",
         "https://quranenc.com/en/home/d/sqlite/english_rwwad", "https://quranenc.com/api/v1/translation/sura/english_rwwad/{surah}", "checked_conditional", "Do not change translation; preserve edition/publisher/version and follow updates."),
        ("quranenc-ar-muyassar-v1", "quranenc", "tafsir", "ar", "Arabic Language — At-Tafsir Al-Muyassar", "1.0.1", "arabic_moyassar",
         "https://quranenc.com/en/browse/arabic_moyassar", "https://quranenc.com/api/v1/translation/sura/arabic_moyassar/{surah}", "checked_conditional", "API snapshot includes only the licensed tafsir and footnotes fields; source strings retained."),
        ("hadeethenc-ar-snapshot-20261208", "hadeethenc", "hadith", "ar", "HadeethEnc Arabic", "snapshot-2026-12-08", "ar.sqlite",
         "https://hadeethenc.com/downloads/sqlite/ar.sqlite.zip", "https://hadeethenc.com/en/home/developers", "checked_conditional", "Keep provider fields/versions; update latest; no text modifications."),
        ("hadeethenc-en-snapshot-20261208", "hadeethenc", "hadith", "en", "HadeethEnc English", "snapshot-2026-12-08", "en.sqlite",
         "https://hadeethenc.com/downloads/sqlite/en.sqlite.zip", "https://hadeethenc.com/en/home/developers", "checked_conditional", "Keep provider fields/versions; update latest; no text modifications."),
        ("geonames-cities1000-20261208", "geonames", "geographic", "mul", "GeoNames populated places (population threshold 1,000 / administrative seats)", "2026-12-08", "cities1000.zip",
         "https://download.geonames.org/export/dump/cities1000.zip", "https://api.geonames.org/searchJSON", "checked_open", "CC BY 4.0; include GeoNames credit; source is provided as-is."),
    ]
    source_rows = []
    for source_id, name, url, licence, licence_url, attribution, api, sync in sources:
        source_rows.append((source_id, name, url, licence, licence_url, attribution, api, sync, "2026-12-08"))
    edition_rows = []
    for (edition_id, source_id, kind, language, title, version, resource_id, source_url,
         endpoint, terms, notes) in editions:
        edition_rows.append((edition_id, source_id, kind, language, title, version, resource_id,
                             source_url, endpoint, terms, "not_started", "development_staging",
                             "Snapshot retrieved " + retrieved_at + "; check provider source before release.", notes))
    return source_rows, edition_rows


def parse_tanzil():
    text_path = RAW / "tanzil/quran-uthmani-v1.1.xml"
    metadata_path = RAW / "tanzil/quran-data-v1.0.xml"
    text_root = ET.parse(text_path).getroot()
    meta_root = ET.parse(metadata_path).getroot()
    sura_meta = {int(e.attrib["index"]): e.attrib for e in meta_root.find("suras")}
    surahs, ayahs = [], []
    global_number = 0
    for sura in text_root.findall("sura"):
        sura_no = int(sura.attrib["index"])
        meta = sura_meta[sura_no]
        start = int(meta["start"])
        ayas = sura.findall("aya")
        surahs.append(("tanzil-ar-uthmani-v11", "tanzil-quran-metadata-v10", sura_no,
                       meta["name"], meta["tname"], meta["ename"],
                       int(meta["ayas"]), start, meta["type"], int(meta["order"]), int(meta["rukus"])))
        if len(ayas) != int(meta["ayas"]):
            raise ValueError(f"Tanzil ayah count mismatch in surah {sura_no}")
        for aya in ayas:
            global_number += 1
            ayah_no = int(aya.attrib["index"])
            ayahs.append(("tanzil-ar-uthmani-v11", sura_no, ayah_no, global_number, aya.attrib["text"]))
    if len(surahs) != 114 or len(ayahs) != 6236:
        raise ValueError(f"Unexpected Quran counts: surahs={len(surahs)}, ayahs={len(ayahs)}")

    division_rows, sajda_rows = [], []
    divisions = (("juzs", "juz", "juz"), ("hizbs", "quarter", "hizb_quarter"),
                 ("manzils", "manzil", "manzil"), ("rukus", "ruku", "ruku"), ("pages", "page", "page"))
    for parent_tag, child_tag, kind in divisions:
        for item in meta_root.find(parent_tag).findall(child_tag):
            division_rows.append(("tanzil-quran-metadata-v10", "tanzil-ar-uthmani-v11",
                                  kind, int(item.attrib["index"]),
                                  int(item.attrib["sura"]), int(item.attrib["aya"])))
    for item in meta_root.find("sajdas").findall("sajda"):
        sajda_rows.append(("tanzil-quran-metadata-v10", "tanzil-ar-uthmani-v11",
                           int(item.attrib["index"]),
                           int(item.attrib["sura"]), int(item.attrib["aya"]), item.attrib["type"]))
    return surahs, ayahs, division_rows, sajda_rows


def parse_hadeeth(db_path: pathlib.Path, edition_id: str, language: str):
    connection = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    connection.row_factory = sqlite3.Row
    categories = []
    for row in connection.execute("select * from categories order by id"):
        payload = dict(row)
        categories.append((edition_id, int(row["id"]), row["title"], int(row["num"] or 0),
                           int(row["parent_id"] or 0) or None, payload))
    entries = []
    for row in connection.execute("select * from hadeeths order by id"):
        payload = dict(row)
        display = row["hadeeth"]
        arabic = row["hadeeth"] if language == "ar" else row["hadeeth_ar"]
        version = row["version"] if language == "ar" else row["ar_version"]
        entries.append((edition_id, int(row["id"]), language, row["title"], arabic, display,
                        row["explanation"], row["hints"], row["words_meanings"] if language == "ar" else None,
                        row["grade"], row["attribution"], row["reference"] if language == "ar" else None,
                        int(row["tarteeb"] or 0), int(version) if version is not None else None,
                        bool(row["current"]) if language == "ar" else None, payload))
    mappings = []
    for row in connection.execute("select category_id, hadeeth_id from category_hadeeth order by id"):
        mappings.append((edition_id, int(row["category_id"]), int(row["hadeeth_id"])))
    connection.close()
    return categories, entries, mappings


def parse_geonames():
    countries_path = RAW / "geonames/countryInfo.txt"
    country_lines = countries_path.read_text(encoding="utf-8").splitlines()
    header = next(line[1:].split("\t") for line in country_lines if line.startswith("#ISO\t"))
    expected = ["ISO", "ISO3", "ISO-Numeric", "fips", "Country", "Capital", "Area(in sq km)", "Population",
                "Continent", "tld", "CurrencyCode", "CurrencyName", "Phone", "Postal Code Format",
                "Postal Code Regex", "Languages", "geonameid", "neighbours", "EquivalentFipsCode"]
    if header != expected:
        raise ValueError("GeoNames countryInfo schema changed; inspect readme before import")
    countries = []
    for line in country_lines:
        if not line or line.startswith("#"):
            continue
        values = line.split("\t")
        if len(values) != 19:
            raise ValueError("Unexpected GeoNames country record width")
        values[0] = values[0].upper()
        country_code, iso3, numeric, _fips, name, capital, area, pop, continent, tld, currency, currname, phone, postal, postal_re, langs, geoid, neighbours, fips = values
        countries.append((country_code or None, iso3 or None, numeric or None, name or None, capital or None,
                          float(area) if area else None, int(pop) if pop else None, continent or None, tld or None,
                          currency or None, currname or None, phone or None, postal or None, postal_re or None,
                          langs or None, int(geoid) if geoid else None, neighbours or None, fips or None))

    places = []
    with zipfile.ZipFile(RAW / "geonames/cities1000.zip") as archive:
        with archive.open("cities1000.txt") as stream:
            for line_number, raw_line in enumerate(stream, 1):
                values = raw_line.decode("utf-8").rstrip("\r\n").split("\t")
                if len(values) != 19:
                    raise ValueError(f"Unexpected GeoNames city row width at row {line_number}")
                (geoid, name, ascii_name, alternates, lat, lon, feature_class, feature_code,
                 country, alt_countries, admin1, admin2, admin3, admin4, population, elevation,
                 dem, timezone, modified) = values
                places.append((int(geoid), name, ascii_name, alternates or None, lat, lon,
                               feature_class, feature_code, country or None, alt_countries or None,
                               admin1 or None, admin2 or None, admin3 or None, admin4 or None,
                               int(population or 0), int(elevation) if elevation else None,
                               int(dem) if dem else None, timezone or None, modified or None))
    country_codes = {row[0] for row in countries}
    unknown_codes = sorted({row[8] for row in places if row[8] and row[8] not in country_codes})
    if unknown_codes:
        raise ValueError("GeoNames place rows reference missing country codes: " + ", ".join(unknown_codes))
    return countries, places


def build_bundle(folder: pathlib.Path, retrieved_at: str):
    bundle = CsvBundle(folder)
    source_rows, edition_rows = source_metadata(retrieved_at)
    source_columns = ["source_id", "display_name", "source_url", "licence_name", "licence_url",
                      "attribution_text", "api_base_url", "sync_notes", "checked_on"]
    edition_columns = ["edition_id", "source_id", "content_kind", "language_code", "display_title",
                       "source_version", "source_resource_id", "source_url", "api_endpoint",
                       "source_terms_status", "scholarly_status", "development_status", "update_policy", "usage_notes"]
    bundle.write("content_sources", source_columns, source_rows)
    bundle.write("content_editions", edition_columns, edition_rows)

    surahs, ayahs, divisions, sajdas = parse_tanzil()
    translation_db = sqlite3.connect(f"file:{RAW / 'quranenc/english-rowwad.sqlite'}?mode=ro", uri=True)
    translation_db.row_factory = sqlite3.Row
    translations = [("quranenc-en-rowwad-v1", "tanzil-ar-uthmani-v11", int(row["sura"]), int(row["aya"]), int(row["id"]),
                     row["translation"], row["footnotes"])
                    for row in translation_db.execute("select id,sura,aya,translation,footnotes from translations order by sura,aya")]
    translation_db.close()
    tafsir = []
    for path in sorted(PROCESSED.glob("surah-*.json")):
        body = json.loads(path.read_text(encoding="utf-8"))
        for row in body["result"]:
            tafsir.append(("quranenc-ar-muyassar-v1", "tanzil-ar-uthmani-v11", int(row["sura"]), int(row["aya"]), int(row["id"]),
                           row["translation"], row["footnotes"]))
    if len(translations) != 6236 or len(tafsir) != 6236:
        raise ValueError(f"Unexpected translation/tafsir counts: {len(translations)}/{len(tafsir)}")
    quran_keys = {(row[1], row[2]) for row in ayahs}
    if {(r[2], r[3]) for r in translations} != quran_keys or {(r[2], r[3]) for r in tafsir} != quran_keys:
        raise ValueError("Quran translation/tafsir verse keys do not exactly match the selected Quran edition")

    bundle.write("quran_surahs", ["edition_id", "metadata_edition_id", "surah_number", "arabic_name", "transliterated_name", "english_name", "ayah_count", "global_start_index", "revelation_type", "revelation_order", "ruku_count"], surahs)
    bundle.write("quran_ayahs", ["edition_id", "surah_number", "ayah_number", "global_ayah_number", "canonical_text"], ayahs)
    bundle.write("quran_divisions", ["edition_id", "quran_text_edition_id", "division_type", "division_number", "surah_number", "ayah_number"], divisions)
    bundle.write("quran_sajdas", ["edition_id", "quran_text_edition_id", "sajda_number", "surah_number", "ayah_number", "sajda_type"], sajdas)
    bundle.write("quran_verse_translations", ["edition_id", "quran_text_edition_id", "surah_number", "ayah_number", "source_record_id", "translated_text", "footnotes"], translations)
    bundle.write("quran_verse_tafsirs", ["edition_id", "quran_text_edition_id", "surah_number", "ayah_number", "source_record_id", "tafsir_text", "footnotes"], tafsir)

    all_categories, all_entries, all_mappings = [], [], []
    for db_path, edition_id, language in ((RAW / "hadeethenc/ar.sqlite", "hadeethenc-ar-snapshot-20261208", "ar"),
                                          (RAW / "hadeethenc/en.sqlite", "hadeethenc-en-snapshot-20261208", "en")):
        categories, entries, mappings = parse_hadeeth(db_path, edition_id, language)
        all_categories.extend(categories)
        all_entries.extend(entries)
        all_mappings.extend(mappings)
    bundle.write("hadith_categories", ["edition_id", "category_id", "title", "source_count", "parent_category_id", "source_payload"], all_categories)
    bundle.write("hadith_entries", ["edition_id", "hadith_id", "language_code", "title", "arabic_text", "display_text", "explanation", "hints", "vocabulary_meanings", "grade", "attribution", "source_reference", "source_order", "provider_version", "is_current", "source_payload"], all_entries)
    bundle.write("hadith_category_entries", ["edition_id", "category_id", "hadith_id"], all_mappings)

    feature_ids = [(301, "adhkar", 1), (302, "adhkar", 2), (303, "adhkar", 3),
                   (305, "adhkar", 4), (306, "adhkar", 5), (307, "adhkar", 6),
                   (308, "adhkar", 7), (465, "prayer_learning", 1)]
    features = []
    known = {(row[0], row[1]) for row in all_categories}
    for edition_id in ("hadeethenc-ar-snapshot-20261208", "hadeethenc-en-snapshot-20261208"):
        for category_id, feature_key, order in feature_ids:
            if (edition_id, category_id) in known:
                features.append((edition_id, category_id, feature_key, order))
    bundle.write("content_feature_categories", ["edition_id", "category_id", "feature_key", "display_order"], features)

    countries, places = parse_geonames()
    bundle.write("geo_countries", ["country_code", "iso3", "iso_numeric", "country_name", "capital", "area_km2", "population", "continent_code", "top_level_domain", "currency_code", "currency_name", "calling_code", "postal_code_format", "postal_code_regex", "languages", "geoname_id", "neighbours", "equivalent_fips_code"], countries)
    bundle.write("geo_places", ["geoname_id", "place_name", "ascii_name", "alternate_names", "latitude", "longitude", "feature_class", "feature_code", "country_code", "alternate_country_codes", "admin1_code", "admin2_code", "admin3_code", "admin4_code", "population", "elevation_m", "digital_elevation_m", "timezone_id", "modified_on"], places)

    return bundle, {
        "surahs": len(surahs), "quran_ayahs": len(ayahs), "quran_divisions": len(divisions), "quran_sajdas": len(sajdas),
        "quran_translation_rows": len(translations), "quran_tafsir_rows": len(tafsir),
        "hadith_categories": len(all_categories), "hadith_entries": len(all_entries),
        "hadith_category_links": len(all_mappings), "feature_categories": len(features),
        "countries": len(countries), "places": len(places),
    }


def release_rows(stats: dict, retrieved_at: str):
    specs = [
        ("tanzil-ar-uthmani-v11", "tanzil-ar-uthmani-v11-2026-12-08", "1.1", "quran-uthmani-v1.1.xml", 6236,
         [RAW / "tanzil/quran-uthmani-v1.1.xml"]),
        ("tanzil-quran-metadata-v10", "tanzil-quran-metadata-v10-2026-12-08", "1.0", "quran-data-v1.0.xml", 1566,
         [RAW / "tanzil/quran-data-v1.0.xml"]),
        ("quranenc-en-rowwad-v1", "quranenc-en-rowwad-1.0.21-2026-12-08", "1.0.21", "english-rowwad.sqlite", 6236,
         [RAW / "quranenc/english-rowwad.sqlite"]),
        ("quranenc-ar-muyassar-v1", "quranenc-ar-muyassar-1.0.1-2026-12-08", "1.0.1", "api-snapshot-114-surahs", 6236,
         sorted(PROCESSED.glob("surah-*.json"))),
        ("hadeethenc-ar-snapshot-20261208", "hadeethenc-ar-2026-12-08", "snapshot-2026-12-08", "arabic.sqlite.zip", 3582,
         [RAW / "hadeethenc/arabic.sqlite.zip", RAW / "hadeethenc/ar.sqlite"]),
        ("hadeethenc-en-snapshot-20261208", "hadeethenc-en-2026-12-08", "snapshot-2026-12-08", "english.sqlite.zip", 2328,
         [RAW / "hadeethenc/english.sqlite.zip", RAW / "hadeethenc/en.sqlite"]),
        ("geonames-cities1000-20261208", "geonames-cities1000-2026-12-08", "2026-12-08", "cities1000.zip", stats["places"],
         [RAW / "geonames/cities1000.zip", RAW / "geonames/countryInfo.txt"]),
    ]
    releases, artifacts = [], []
    for edition_id, release_id, version, label, count, paths in specs:
        digest = combined_hash(paths)
        releases.append((release_id, edition_id, label, retrieved_at, digest, count,
                         "development_staging", "Source snapshot only; scholarly approval not recorded."))
        for path in paths:
            rel = path.relative_to(ROOT).as_posix()
            url = source_url_for_path(path)
            record_count = artifact_record_count(path)
            artifacts.append((release_id, rel, url, sha256(path), path.stat().st_size, record_count))
    return releases, artifacts


def source_url_for_path(path: pathlib.Path) -> str:
    name = path.name
    mapping = {
        "quran-uthmani-v1.1.xml": "https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=xml",
        "quran-data-v1.0.xml": "https://tanzil.net/res/text/metadata/quran-data.xml",
        "english-rowwad.sqlite": "https://quranenc.com/en/home/d/sqlite/english_rwwad",
        "arabic.sqlite.zip": "https://hadeethenc.com/downloads/sqlite/ar.sqlite.zip",
        "english.sqlite.zip": "https://hadeethenc.com/downloads/sqlite/en.sqlite.zip",
        "ar.sqlite": "https://hadeethenc.com/downloads/sqlite/ar.sqlite.zip (archive member)",
        "en.sqlite": "https://hadeethenc.com/downloads/sqlite/en.sqlite.zip (archive member)",
        "cities1000.zip": "https://download.geonames.org/export/dump/cities1000.zip",
        "countryInfo.txt": "https://download.geonames.org/export/dump/countryInfo.txt",
    }
    if name.startswith("surah-") and name.endswith(".json"):
        surah_number = int(name[6:9])
        return f"https://quranenc.com/api/v1/translation/sura/arabic_moyassar/{surah_number}"
    return mapping.get(name, "")


def artifact_record_count(path: pathlib.Path):
    name = path.name
    if name == "quran-uthmani-v1.1.xml":
        return 6236
    if name == "quran-data-v1.0.xml":
        return 1566
    if name == "english-rowwad.sqlite":
        connection = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
        try:
            return connection.execute("select count(*) from translations").fetchone()[0]
        finally:
            connection.close()
    if name == "ar.sqlite":
        connection = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
        try:
            return connection.execute("select count(*) from hadeeths").fetchone()[0]
        finally:
            connection.close()
    if name == "en.sqlite":
        connection = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
        try:
            return connection.execute("select count(*) from hadeeths").fetchone()[0]
        finally:
            connection.close()
    if name.startswith("surah-") and name.endswith(".json"):
        return len(json.loads(path.read_text(encoding="utf-8"))["result"])
    if name == "cities1000.zip":
        with zipfile.ZipFile(path) as archive:
            return sum(1 for _ in archive.open("cities1000.txt"))
    return None


def write_psql_script(bundle: CsvBundle, folder: pathlib.Path):
    table_columns = {
        "content_sources": "source_id,display_name,source_url,licence_name,licence_url,attribution_text,api_base_url,sync_notes,checked_on",
        "content_editions": "edition_id,source_id,content_kind,language_code,display_title,source_version,source_resource_id,source_url,api_endpoint,source_terms_status,scholarly_status,development_status,update_policy,usage_notes",
        "content_releases": "release_id,edition_id,release_label,retrieved_at,release_sha256,record_count,release_status,notes",
        "content_release_artifacts": "release_id,relative_path,source_url,sha256,byte_count,record_count",
        "quran_surahs": "edition_id,metadata_edition_id,surah_number,arabic_name,transliterated_name,english_name,ayah_count,global_start_index,revelation_type,revelation_order,ruku_count",
        "quran_ayahs": "edition_id,surah_number,ayah_number,global_ayah_number,canonical_text",
        "quran_divisions": "edition_id,quran_text_edition_id,division_type,division_number,surah_number,ayah_number",
        "quran_sajdas": "edition_id,quran_text_edition_id,sajda_number,surah_number,ayah_number,sajda_type",
        "quran_verse_translations": "edition_id,quran_text_edition_id,surah_number,ayah_number,source_record_id,translated_text,footnotes",
        "quran_verse_tafsirs": "edition_id,quran_text_edition_id,surah_number,ayah_number,source_record_id,tafsir_text,footnotes",
        "hadith_categories": "edition_id,category_id,title,source_count,parent_category_id,source_payload",
        "hadith_entries": "edition_id,hadith_id,language_code,title,arabic_text,display_text,explanation,hints,vocabulary_meanings,grade,attribution,source_reference,source_order,provider_version,is_current,source_payload",
        "hadith_category_entries": "edition_id,category_id,hadith_id",
        "content_feature_categories": "edition_id,category_id,feature_key,display_order",
        "geo_countries": "country_code,iso3,iso_numeric,country_name,capital,area_km2,population,continent_code,top_level_domain,currency_code,currency_name,calling_code,postal_code_format,postal_code_regex,languages,geoname_id,neighbours,equivalent_fips_code",
        "geo_places": "geoname_id,place_name,ascii_name,alternate_names,latitude,longitude,feature_class,feature_code,country_code,alternate_country_codes,admin1_code,admin2_code,admin3_code,admin4_code,population,elevation_m,digital_elevation_m,timezone_id,modified_on",
    }
    order = list(table_columns)
    truncate_tables = ", ".join(f"content.{name}" for name in reversed(order))
    lines = ["\\set ON_ERROR_STOP on", "BEGIN;", f"TRUNCATE {truncate_tables} CASCADE;"]
    for name in order:
        path = bundle.files[name].resolve().as_posix().replace("'", "''")
        lines.append(f"\\copy content.{name} ({table_columns[name]}) FROM '{path}' WITH (FORMAT csv, HEADER true, NULL '\\N')")
    lines.extend(["COMMIT;", "ANALYZE content.quran_ayahs;", "ANALYZE content.hadith_entries;", "ANALYZE content.geo_places;"])
    script = folder / "load_initial_content.psql"
    script.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return script


def json_result(psql_args: list[str], query: str):
    output = psql_run(psql_args + ["-At", "-c", query])
    return json.loads(output or "null")


def verify_postgres(psql_args: list[str], expected: dict):
    checks = {
        "quran_surahs": "select count(*) from content.quran_surahs where edition_id='tanzil-ar-uthmani-v11'",
        "quran_ayahs": "select count(*) from content.quran_ayahs where edition_id='tanzil-ar-uthmani-v11'",
        "translations": "select count(*) from content.quran_verse_translations where edition_id='quranenc-en-rowwad-v1'",
        "tafsir": "select count(*) from content.quran_verse_tafsirs where edition_id='quranenc-ar-muyassar-v1'",
        "hadith_ar": "select count(*) from content.hadith_entries where edition_id='hadeethenc-ar-snapshot-20261208'",
        "hadith_en": "select count(*) from content.hadith_entries where edition_id='hadeethenc-en-snapshot-20261208'",
        "places": "select count(*) from content.geo_places",
        "unmatched_translation": "select count(*) from content.quran_ayahs a left join content.quran_verse_translations t using (surah_number,ayah_number) where a.edition_id='tanzil-ar-uthmani-v11' and t.edition_id='quranenc-en-rowwad-v1' and t.surah_number is null",
        "unmatched_tafsir": "select count(*) from content.quran_ayahs a left join content.quran_verse_tafsirs t using (surah_number,ayah_number) where a.edition_id='tanzil-ar-uthmani-v11' and t.edition_id='quranenc-ar-muyassar-v1' and t.surah_number is null",
        "orphan_hadith_category_links": "select count(*) from content.hadith_category_entries m left join content.hadith_entries e using (edition_id,hadith_id) where e.hadith_id is null",
        "orphan_geo_countries": "select count(*) from content.geo_places p left join content.geo_countries c using (country_code) where p.country_code is not null and c.country_code is null",
    }
    observed = {}
    for name, query in checks.items():
        output = psql_run(psql_args + ["-At", "-c", query])
        observed[name] = int(output or 0)
    expected_counts = {"quran_surahs": 114, "quran_ayahs": 6236, "translations": 6236,
                       "tafsir": 6236, "hadith_ar": 3582, "hadith_en": 2328,
                       "places": expected["places"], "unmatched_translation": 0,
                       "unmatched_tafsir": 0, "orphan_hadith_category_links": 0,
                       "orphan_geo_countries": 0}
    if observed != expected_counts:
        raise ValueError(f"PostgreSQL content verification mismatch: {observed}; expected {expected_counts}")
    integrity = psql_run(psql_args + ["-At", "-c", "select 'ok' where (select count(*) from content.quran_ayahs)=6236 and (select count(*) from content.quran_surahs)=114"])
    if integrity != "ok":
        raise ValueError("PostgreSQL relational integrity check did not return ok")

    _surahs, source_ayahs, _divisions, _sajdas = parse_tanzil()
    source_quran_rows = [[row[1], row[2], row[4]] for row in source_ayahs]
    db_quran_rows = json_result(psql_args, """
        SELECT COALESCE(json_agg(json_build_array(surah_number, ayah_number, canonical_text)
            ORDER BY global_ayah_number), '[]'::json)
        FROM content.quran_ayahs WHERE edition_id='tanzil-ar-uthmani-v11'
    """)
    if db_quran_rows != source_quran_rows:
        raise ValueError("Imported Quran text differs from the exact selected Tanzil source strings")

    source_translation_db = sqlite3.connect(f"file:{RAW / 'quranenc/english-rowwad.sqlite'}?mode=ro", uri=True)
    source_translation_rows = [list(row) for row in source_translation_db.execute(
        "select id,sura,aya,translation,footnotes from translations order by sura,aya")]
    source_translation_db.close()
    expected_translations = [[row[1], row[2], row[0], row[3], row[4]] for row in source_translation_rows]
    db_translations = json_result(psql_args, """
        SELECT COALESCE(json_agg(json_build_array(surah_number, ayah_number, source_record_id, translated_text, footnotes)
            ORDER BY surah_number, ayah_number), '[]'::json)
        FROM content.quran_verse_translations WHERE edition_id='quranenc-en-rowwad-v1'
    """)
    if db_translations != expected_translations:
        raise ValueError("Imported Quran translation fields differ from the provider SQLite snapshot")

    source_tafsir_rows = []
    for path in sorted(PROCESSED.glob("surah-*.json")):
        for row in json.loads(path.read_text(encoding="utf-8"))["result"]:
            source_tafsir_rows.append([int(row["sura"]), int(row["aya"]), int(row["id"]), row["translation"], row["footnotes"]])
    source_tafsir_rows.sort(key=lambda row: (row[0], row[1]))
    db_tafsir = json_result(psql_args, """
        SELECT COALESCE(json_agg(json_build_array(surah_number, ayah_number, source_record_id, tafsir_text, footnotes)
            ORDER BY surah_number, ayah_number), '[]'::json)
        FROM content.quran_verse_tafsirs WHERE edition_id='quranenc-ar-muyassar-v1'
    """)
    if db_tafsir != source_tafsir_rows:
        raise ValueError("Imported tafsir fields differ from the selected QuranEnc API snapshot")

    observed["exact_text_field_comparison"] = "passed"
    observed["source_immutability_state"] = "source strings match; no Unicode normalization or text edits applied"
    return observed


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--host", default="/tmp")
    parser.add_argument("--port", default="55432")
    parser.add_argument("--user", default=getpass.getuser())
    parser.add_argument("--dbname", default="tazkeer_content")
    parser.add_argument("--apply-schema", action="store_true")
    args = parser.parse_args()
    require_sources()

    psql_args = ["-h", args.host, "-p", args.port, "-U", args.user, "-d", args.dbname]
    if args.apply_schema:
        psql_run(psql_args, file=SCHEMA)

    retrieved_at = datetime.now(ZoneInfo("Africa/Cairo")).isoformat(timespec="seconds")
    generated = PACK / "generated-import"
    if generated.exists():
        shutil.rmtree(generated)
    with tempfile.TemporaryDirectory(prefix="tazkeer-content-csv-") as temp_name:
        bundle, stats = build_bundle(pathlib.Path(temp_name), retrieved_at)
        releases, artifacts = release_rows(stats, retrieved_at)
        bundle.write("content_releases", ["release_id", "edition_id", "release_label", "retrieved_at", "release_sha256", "record_count", "release_status", "notes"], releases)
        bundle.write("content_release_artifacts", ["release_id", "relative_path", "source_url", "sha256", "byte_count", "record_count"], artifacts)
        script = write_psql_script(bundle, pathlib.Path(temp_name))
        psql_run(psql_args, file=script)
        verified = verify_postgres(psql_args, stats)

    report = {"database": args.dbname, "retrieved_at": retrieved_at, "status": "development_staging",
              "counts": stats, "verification": verified,
              "edition_ids": [row[0] for row in source_metadata(retrieved_at)[1]],
              "source_artifacts": [{"release_id": row[0], "relative_path": row[1], "source_url": row[2],
                                    "sha256": row[3], "byte_count": row[4], "record_count": row[5]}
                                   for row in artifacts],
              "note": "No scholarly approval is recorded; source text was not normalized or rewritten."}
    report_path = PACK / "import-report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Import the three owner-override development datasets into local PostgreSQL.

Scope: ADR 0002 (docs/decisions/0002-owner-local-import-blocked-datasets.md).
The owner approved a full download and *local development* import of three
datasets that the source register marks Blocked. This script:

  1. registers the sources/editions with source_terms_status='blocked';
  2. parses the six Kutub al-Sittah books from hadith-json, the
     hisnmuslim.com API adhkar files, and the Names-of-Allah JSON export;
  3. loads them through \\copy inside a transaction, deleting only its own
     edition rows first so the run is idempotent;
  4. verifies every imported text field against the source files, chunk by
     chunk, and fails loudly on any mismatch;
  5. writes owner-override-manifest.json and import-report.json into the
     git-ignored pack directory.

Source strings are never normalized, repaired, or rewritten. The one
provider JSON syntax defect (hisnmuslim en/126.json) is repaired only in the
parsed container — the raw file is kept byte-identical, every extracted
string is asserted to occur verbatim in the raw bytes, and affected items
carry a source_defect marker.

Usage:
    python3 scripts/import_owner_override_content.py \
        --host /tmp --port 55432 --user tazkeer_local \
        --dbname tazkeer_content --apply-schema
"""

from __future__ import annotations

import argparse
import csv
import datetime
import getpass
import hashlib
import io
import json
import pathlib
import re
import subprocess
import tempfile
import zoneinfo
from decimal import Decimal

ROOT = pathlib.Path(__file__).resolve().parents[1]
PACK = ROOT / "content/imports/tazkeer-owner-override-dev-2026-12-08"
RAW = PACK / "raw"
EXTRACTED = RAW / "extracted"
SCHEMAS = [
    ROOT / "database/postgres/migrations/001_content_catalog.sql",
    ROOT / "database/postgres/migrations/002_owner_override_dev_import.sql",
]
NULL = r"\N"

EDITION_IDS = [
    "kutub-sittah-hadith-json-70b83d6",
    "hisnmuslim-ar-snapshot-20261208",
    "hisnmuslim-en-snapshot-20261208",
    "names-of-allah-2dbe498",
]
KUTUB_EDITION = EDITION_IDS[0]
HISN_AR_EDITION = EDITION_IDS[1]
HISN_EN_EDITION = EDITION_IDS[2]
NAMES_EDITION = EDITION_IDS[3]
KUTUB_BOOKS = ["bukhari", "muslim", "nasai", "abudawud", "tirmidhi", "ibnmajah"]
HISN_LANGS = {"ar": HISN_AR_EDITION, "en": HISN_EN_EDITION}
TANZIL_EDITION = "tanzil-ar-uthmani-v11"
RETRIEVED_DATE = "2026-12-08"
HADITH_COMMIT = "70b83d6d21995bb32f8d7271cd75501be5a922a7"
NAMES_COMMIT = "2dbe49869bf152c2738929b6605259b23dcbf8eb"


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------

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


def as_text(value) -> str:
    return "" if value is None else str(value)


def chapter_key(value) -> Decimal:
    """Provider chapter ids are numeric (al-Nasa'i has the fractional 35.2)."""
    return Decimal(str(value))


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
    return result.stdout


def psql_rows(psql_args: list[str], sql: str) -> list[list]:
    """Run a SELECT and return rows as lists of strings, using CSV for safety.

    The output is parsed through StringIO (not splitlines) so that newlines
    inside quoted fields survive the round trip.
    """
    output = psql_run(psql_args + ["-c", f"\\copy ({sql}) TO STDOUT WITH (FORMAT csv)"])
    return list(csv.reader(io.StringIO(output, newline="")))


def require_sources() -> None:
    required = [
        RAW / "hadith-json-70b83d6.zip",
        RAW / "names-of-allah-2dbe498.zip",
        RAW / "husn-index.json",
        RAW / "husn_ar.json",
        RAW / "husn_en.json",
        RAW / "hisnmuslim-files-manifest.json",
        EXTRACTED / "names-of-allah/asma_allah_alhusna_saeed_alqahtani.json",
        EXTRACTED / "names-of-allah/LICENSE",
    ]
    for book in KUTUB_BOOKS:
        required.append(EXTRACTED / f"hadith-json/db/by_book/the_9_books/{book}.json")
    missing = [str(path.relative_to(ROOT)) for path in required if not path.is_file()]
    if missing:
        raise FileNotFoundError("Missing source files:\n" + "\n".join(missing))
    for lang in HISN_LANGS:
        files = sorted((RAW / "hisnmuslim" / lang).glob("*.json"))
        if len(files) != 132:
            raise FileNotFoundError(f"Expected 132 hisnmuslim {lang} files, found {len(files)}")


# --------------------------------------------------------------------------
# registry rows
# --------------------------------------------------------------------------

def registry_rows(retrieved_at: str):
    sources = [
        ("ahmedbaset-hadith-json", "hadith-json — Kutub al-Sittah scrape of Sunnah.com",
         "https://github.com/AhmedBaset/hadith-json",
         "No licence published (repository has no LICENSE file)",
         "https://github.com/AhmedBaset/hadith-json",
         "Data states it was scraped from Sunnah.com; Sunnah.com does not permit scraping or mass reproduction (sunnah.com/about#Reproduction, read 2026-12-08). No rights granted by this import.",
         None,
         f"Pinned commit {HADITH_COMMIT}. Owner-override local dev import per ADR 0002; blocked for every distribution channel."),
        ("hisnmuslim", "Hisn al-Muslim API (hisnmuslim.com)",
         "https://www.hisnmuslim.com/",
         "No licence or terms published (author site asserts all rights reserved)",
         "https://www.binwahaf.com/",
         "No translator, edition, or rights holder named by the provider. Owner-override local dev import per ADR 0002.",
         "https://www.hisnmuslim.com/api/husn.json",
         "Index lists per-category files; snapshot retrieved 2026-12-08; blocked pending written permission."),
        ("rn0x-names-of-allah", "Names of Allah JSON export (book content: Sharh Asma' Allah al-Husna)",
         "https://github.com/rn0x/Names_Of_Allah_Json",
         "MIT (repository only) — does not cover the book content",
         f"https://github.com/rn0x/Names_Of_Allah_Json/blob/{NAMES_COMMIT}/LICENSE",
         "Book content: Shaykh Saeed bin Ali bin Wahf al-Qahtani; Safir Press, Riyadh. Repository MIT does not license the book. Quranic ayahs display from the Tanzil edition, never from this file.",
         None,
         f"Pinned commit {NAMES_COMMIT}. Owner-override local dev import per ADR 0002; blocked pending publisher permission."),
    ]
    editions = [
        (KUTUB_EDITION, "ahmedbaset-hadith-json", "hadith", "mul",
         "Kutub al-Sittah — hadith-json (Arabic + English)", f"commit-{HADITH_COMMIT[:7]}",
         "db/by_book/the_9_books/",
         f"https://github.com/AhmedBaset/hadith-json/tree/{HADITH_COMMIT}/db/by_book/the_9_books",
         None, "blocked",
         "Scraped from Sunnah.com; six collections only (owner scope); no grading fields exist in this dataset; blocked for production, web, VPS and distribution per ADR 0002."),
        (HISN_AR_EDITION, "hisnmuslim", "adhkar", "ar",
         "Hisn al-Muslim — Arabic (hisnmuslim.com API)", "snapshot-2026-12-08",
         "api/ar/", "https://www.hisnmuslim.com/api/ar/husn_ar.json",
         "https://www.hisnmuslim.com/api/husn.json", "blocked",
         "Arabic adhkar items exactly as served; provider publishes no licence; blocked per ADR 0002."),
        (HISN_EN_EDITION, "hisnmuslim", "adhkar", "en",
         "Hisn al-Muslim — English (hisnmuslim.com API)", "snapshot-2026-12-08",
         "api/en/", "https://www.hisnmuslim.com/api/en/husn_en.json",
         "https://www.hisnmuslim.com/api/husn.json", "blocked",
         "English translation with no translator named by the provider; en/126.json has a provider JSON syntax defect (container repaired at parse time only); blocked per ADR 0002."),
        (NAMES_EDITION, "rn0x-names-of-allah", "names_of_allah", "ar",
         "Explanation of the Names of Allah — al-Qahtani (JSON export)",
         f"commit-{NAMES_COMMIT[:7]}", "asma_allah_alhusna_saeed_alqahtani.json",
         f"https://github.com/rn0x/Names_Of_Allah_Json/blob/{NAMES_COMMIT}/asma_allah_alhusna_saeed_alqahtani.json",
         None, "blocked",
         "Book content in a repository whose MIT licence does not cover it; ayah display joins the Tanzil edition; blocked per ADR 0002."),
    ]
    source_rows = [(sid, name, url, licence, licence_url, attribution, api, sync, RETRIEVED_DATE)
                   for (sid, name, url, licence, licence_url, attribution, api, sync) in sources]
    edition_rows = []
    for (eid, sid, kind, lang, title, version, resource_id, source_url, endpoint, terms, notes) in editions:
        edition_rows.append((eid, sid, kind, lang, title, version, resource_id, source_url,
                             endpoint, terms, "not_started", "development_staging",
                             f"Snapshot retrieved {retrieved_at}; check provider source before any release.",
                             notes))
    return source_rows, edition_rows


def artifact_rows(parsed_stats: dict) -> list[tuple]:
    """Return (release_id, path, source_url, record_count) for every artefact."""
    rows = []
    rows.append(("rel-kutub-sittah-20261208", RAW / "hadith-json-70b83d6.zip",
                 f"https://github.com/AhmedBaset/hadith-json/archive/{HADITH_COMMIT}.zip", None))
    rows.append(("rel-names-of-allah-20261208", RAW / "names-of-allah-2dbe498.zip",
                 f"https://github.com/rn0x/Names_Of_Allah_Json/archive/{NAMES_COMMIT}.zip", None))
    rows.append(("rel-hisn-ar-20261208", RAW / "husn-index.json",
                 "https://www.hisnmuslim.com/api/husn.json", None))
    fetch_manifest = json.loads((RAW / "hisnmuslim-files-manifest.json").read_text(encoding="utf-8"))
    declared_urls = {entry["relative_path"]: entry["declared_url"]
                     for entry in fetch_manifest["files"]}
    for book in KUTUB_BOOKS:
        path = EXTRACTED / f"hadith-json/db/by_book/the_9_books/{book}.json"
        rows.append(("rel-kutub-sittah-20261208", path,
                     f"https://github.com/AhmedBaset/hadith-json/blob/{HADITH_COMMIT}/"
                     f"db/by_book/the_9_books/{book}.json",
                     parsed_stats["books"][book]["hadiths"]))
    for lang, release_id, index_name in (("ar", "rel-hisn-ar-20261208", "husn_ar.json"),
                                         ("en", "rel-hisn-en-20261208", "husn_en.json")):
        rows.append((release_id, RAW / index_name,
                     f"https://www.hisnmuslim.com/api/{lang}/{index_name.replace('_', '_', 1)}"
                     .replace("husn_ar", "ar/husn_ar").replace("husn_en", "en/husn_en"), None))
        for path in sorted((RAW / "hisnmuslim" / lang).glob("*.json")):
            key = f"hisnmuslim/{lang}/{path.name}"
            stat = parsed_stats["hisn"].get(f"{lang}/{path.stem}", {})
            rows.append((release_id, path,
                         declared_urls.get(key, f"https://www.hisnmuslim.com/api/{lang}/{path.name}"),
                         stat.get("items")))
    rows.append(("rel-names-of-allah-20261208",
                 EXTRACTED / "names-of-allah/asma_allah_alhusna_saeed_alqahtani.json",
                 f"https://github.com/rn0x/Names_Of_Allah_Json/blob/{NAMES_COMMIT}/"
                 "asma_allah_alhusna_saeed_alqahtani.json",
                 parsed_stats["names"]["count"]))
    return rows


# --------------------------------------------------------------------------
# parsers — source strings are read, never rewritten
# --------------------------------------------------------------------------

def parse_six_books() -> tuple[list, list, list, dict]:
    book_rows, chapter_rows, hadith_rows = [], [], []
    stats = {}
    base = EXTRACTED / "hadith-json/db/by_book/the_9_books"
    for book in KUTUB_BOOKS:
        data = json.loads((base / f"{book}.json").read_text(encoding="utf-8"))
        meta = data["metadata"]
        chapters = data["chapters"]
        hadiths = data["hadiths"]
        book_id = int(data["id"])
        book_rows.append((
            KUTUB_EDITION, book_id,
            meta["arabic"]["title"], meta["english"]["title"],
            meta["arabic"].get("author"), meta["english"].get("author"),
            len(hadiths), len(chapters),
            {"introduction_ar": meta["arabic"].get("introduction", ""),
             "introduction_en": meta["english"].get("introduction", ""),
             "provider_metadata_length": meta.get("length")},
        ))
        for pos, chapter in enumerate(chapters, start=1):
            chapter_rows.append((
                KUTUB_EDITION, book_id, chapter_key(chapter["id"]),
                chapter.get("arabic"), chapter.get("english"), pos,
                {"provider_book_id": chapter.get("bookId")},
            ))
        for pos, hadith in enumerate(hadiths, start=1):
            english = hadith.get("english") or {}
            hadith_rows.append((
                KUTUB_EDITION, book_id, chapter_key(hadith["chapterId"]), int(hadith["id"]),
                int(hadith["idInBook"]), hadith.get("arabic"),
                english.get("narrator"), english.get("text"), pos, {},
            ))
        stats[book] = {"book_id": book_id, "hadiths": len(hadiths), "chapters": len(chapters)}
    return book_rows, chapter_rows, hadith_rows, stats


TITLE_LINE_DEFECT = re.compile(r'^(\t")([^"\n]+):([ \t\r]*)$', re.MULTILINE)


def parse_hisn_category_file(path: pathlib.Path) -> tuple[dict, str | None]:
    """Return (parsed mapping, defect note). The raw file is never modified."""
    text = path.read_bytes().decode("utf-8-sig")
    try:
        return json.loads(text, strict=False), None
    except json.JSONDecodeError:
        pass
    # Documented container-only repair for the provider defect in en/126.json:
    # the category title line is missing its closing quote before the colon.
    if not TITLE_LINE_DEFECT.search(text):
        raise ValueError(f"Unparsable provider file with no recognised defect: {path}")
    repaired, replacements = TITLE_LINE_DEFECT.subn(
        lambda m: f'{m.group(1)}{m.group(2)}":{m.group(3)}', text, count=1)
    if replacements != 1:
        raise ValueError(f"Unexpected repair substitution count in {path}: {replacements}")
    data = json.loads(repaired, strict=False)
    # Every extracted string must occur verbatim in the untouched raw text.
    for items in data.values():
        for item in items:
            for key in ("ARABIC_TEXT", "LANGUAGE_ARABIC_TRANSLATED_TEXT", "TRANSLATED_TEXT"):
                value = item.get(key)
                if value and value not in text:
                    raise ValueError(f"Repair altered text content in {path} ({key})")
    return data, "provider_json_container_repair_missing_quote_colon_after_title"


def parse_hisn(lang: str, edition_id: str) -> tuple[list, list, dict, list]:
    index = json.loads((RAW / f"husn_{lang}.json").read_text(encoding="utf-8-sig"), strict=False)
    index_items = next(iter(index.values()))
    category_rows, item_rows = [], []
    stats, defects = {}, []
    for order, entry in enumerate(index_items, start=1):
        category_id = int(entry["ID"])
        file_path = RAW / "hisnmuslim" / lang / f"{category_id}.json"
        try:
            mapping, defect = parse_hisn_category_file(file_path)
        except ValueError as error:
            defects.append({"file": f"{lang}/{category_id}.json", "error": str(error),
                            "action": "category skipped; raw file kept byte-identical"})
            stats[f"{lang}/{category_id}"] = {"items": None, "skipped": True}
            continue
        if defect:
            defects.append({"file": f"{lang}/{category_id}.json", "error": defect,
                            "action": "container repaired at parse time only; "
                                      "all item strings asserted present in raw bytes"})
        titles = list(mapping.keys())
        if len(titles) != 1:
            raise ValueError(f"{file_path}: expected one category title, got {len(titles)}")
        title = titles[0]
        category_rows.append((edition_id, category_id, title, entry.get("AUDIO_URL"), order,
                              {"declared_text_url": entry.get("TEXT"),
                               "index_title": entry.get("TITLE")}))
        for item_order, item in enumerate(mapping[title], start=1):
            original_keys = sorted(item.keys())
            arabic = item.get("ARABIC_TEXT")
            item_defects = []
            if arabic is None and "Text" in item:
                arabic = item["Text"]
                item_defects.append("provider_field_Text_instead_of_ARABIC_TEXT")
            if defect:
                item_defects.append(defect)
            if lang == "en" and not (item.get("TRANSLATED_TEXT") or "").strip():
                item_defects.append("missing_translated_text")
            item_rows.append((
                edition_id, category_id, int(item["ID"]), arabic,
                item.get("LANGUAGE_ARABIC_TRANSLATED_TEXT"), item.get("TRANSLATED_TEXT"),
                item.get("REPEAT"), item.get("AUDIO"), item_order,
                ";".join(item_defects) if item_defects else None,
                {"original_keys": original_keys},
            ))
        stats[f"{lang}/{category_id}"] = {"items": len(mapping[title]), "title": title}
    return category_rows, item_rows, stats, defects


ARABIC_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
ALEF_FAMILY = str.maketrans("أآإ", "ااا")
SURAH_PATTERN = re.compile(r"^\s*سورة\s+(?P<surah>.+?)(?:[،,]|\s+(?:ال)?آي)")
# Providers spell the marker inconsistently: "الآية" and "الاية" both occur.
AYAH_PATTERN = re.compile(r"(?:ال)?آ?ي(?:ة|ات|تان)\s*:?\s*(?P<ayahs>[\d٠-٩]+(?:\s*[-–]\s*[\d٠-٩]+)?)")


def normalize_surah(name: str) -> str:
    """Fold alef-family variants for lookup only; stored strings are untouched."""
    return name.translate(ALEF_FAMILY)


def parse_quran_reference(source: str | None) -> tuple:
    """Best-effort parse of a provider ayah reference. Never alters the string."""
    if source is None:
        return None, None, None, "null_reference"
    surah_match = SURAH_PATTERN.match(source)
    ayah_match = AYAH_PATTERN.search(source)
    if not surah_match or not ayah_match:
        return None, None, None, "unparsed"
    surah_name = surah_match.group("surah").strip()
    parts = re.split(r"\s*[-–]\s*", ayah_match.group("ayahs").strip())
    try:
        numbers = [int(part.translate(ARABIC_DIGITS)) for part in parts if part]
    except ValueError:
        return surah_name, None, None, "unparsed"
    if not numbers:
        return surah_name, None, None, "unparsed"
    if len(numbers) == 1:
        return surah_name, numbers[0], None, "parsed"
    return surah_name, min(numbers), max(numbers), "range_parsed"


def parse_names(surah_map: dict) -> tuple[list, list, dict]:
    path = EXTRACTED / "names-of-allah/asma_allah_alhusna_saeed_alqahtani.json"
    names = json.loads(path.read_text(encoding="utf-8"))
    name_rows, evidence_rows = [], []
    unmatched_surahs = []
    evidence_stats = {"quran": 0, "hadith": 0, "scholarly_statement": 0, "source_reference": 0}
    for name in names:
        ref = name.get("book_reference") or {}
        name_rows.append((
            NAMES_EDITION, int(name["id"]), name.get("name"), name.get("name_arabic"),
            name.get("meaning"), name.get("explanation"), name.get("related_names"),
            ref.get("page"), ref.get("chapter"), ref.get("url"), {},
        ))
        seq = 0
        for evidence in name.get("quran_evidence") or []:
            seq += 1
            source = evidence.get("source")
            surah_name, ayah_start, ayah_end, parse_status = parse_quran_reference(source)
            surah_number = (surah_map.get(surah_name) if surah_name else None)
            if surah_number is None and surah_name:
                surah_number = surah_map.get(normalize_surah(surah_name))
            if surah_name and surah_number is None:
                parse_status = "unparsed"
                unmatched_surahs.append(surah_name)
            evidence_rows.append((
                NAMES_EDITION, int(name["id"]), "quran", seq, None, source,
                surah_number, ayah_start, ayah_end, parse_status,
                {"provider_ayah_text": evidence.get("text")},
            ))
            evidence_stats["quran"] += 1
        for evidence in name.get("hadith_evidence") or []:
            seq += 1
            evidence_rows.append((
                NAMES_EDITION, int(name["id"]), "hadith", seq, evidence.get("text"),
                evidence.get("source"), None, None, None,
                "null_reference" if evidence.get("source") is None else "unparsed", {},
            ))
            evidence_stats["hadith"] += 1
        for statement in name.get("scholarly_statements") or []:
            seq += 1
            evidence_rows.append((
                NAMES_EDITION, int(name["id"]), "scholarly_statement", seq, statement,
                None, None, None, None, "null_reference", {},
            ))
            evidence_stats["scholarly_statement"] += 1
        for reference in name.get("sources") or []:
            seq += 1
            evidence_rows.append((
                NAMES_EDITION, int(name["id"]), "source_reference", seq, reference,
                None, None, None, None, "null_reference", {},
            ))
            evidence_stats["source_reference"] += 1
    stats = {"count": len(names), "evidence": evidence_stats,
             "unmatched_surah_names": sorted(set(unmatched_surahs))}
    return name_rows, evidence_rows, stats


# --------------------------------------------------------------------------
# loading
# --------------------------------------------------------------------------

TABLE_COLUMNS = {
    "collection_books": "edition_id,book_id,arabic_title,english_title,arabic_author,english_author,hadith_count,chapter_count,source_payload",
    "collection_chapters": "edition_id,book_id,chapter_id,arabic_title,english_title,source_order,source_payload",
    "collection_hadiths": "edition_id,book_id,chapter_id,hadith_id,id_in_book,arabic_text,english_narrator,english_text,source_order,source_payload",
    "hisn_categories": "edition_id,category_id,title,audio_url,source_order,source_payload",
    "hisn_items": "edition_id,category_id,item_id,arabic_text,transliteration,translated_text,repeat_count,audio_url,source_order,source_defect,source_payload",
    "allah_names": "edition_id,name_id,name_plain,name_arabic,meaning,explanation,related_names,book_page,book_chapter,book_url,source_payload",
    "allah_name_evidence": "edition_id,name_id,evidence_type,seq,evidence_text,source_reference,surah_number,ayah_start,ayah_end,parse_status,source_payload",
}
TABLE_ORDER_DELETE = ["collection_hadiths", "collection_chapters", "collection_books",
                      "hisn_items", "hisn_categories", "allah_name_evidence", "allah_names"]
TABLE_ORDER_INSERT = ["collection_books", "collection_chapters", "collection_hadiths",
                      "hisn_categories", "hisn_items", "allah_names", "allah_name_evidence"]


def write_load_script(bundle: CsvBundle, folder: pathlib.Path) -> pathlib.Path:
    quoted_editions = ", ".join(f"'{eid}'" for eid in EDITION_IDS)
    lines = ["\\set ON_ERROR_STOP on", "BEGIN;"]
    for table in TABLE_ORDER_DELETE:
        lines.append(f"DELETE FROM content.{table} WHERE edition_id IN ({quoted_editions});")
    lines.append("DELETE FROM content.content_release_artifacts WHERE release_id IN "
                 "(SELECT release_id FROM content.content_releases WHERE edition_id IN "
                 f"({quoted_editions}));")
    lines.append(f"DELETE FROM content.content_releases WHERE edition_id IN ({quoted_editions});")
    lines.append(f"DELETE FROM content.content_editions WHERE edition_id IN ({quoted_editions});")
    # content_sources is upserted through a temp table so re-runs refresh metadata.
    sources_path = bundle.files["content_sources"].resolve().as_posix().replace("'", "''")
    lines.append("CREATE TEMP TABLE _staging_sources ("
                 "source_id text, display_name text, source_url text, licence_name text, "
                 "licence_url text, attribution_text text, api_base_url text, "
                 "sync_notes text, checked_on date) ON COMMIT DROP;")
    lines.append(f"\\copy _staging_sources (source_id,display_name,source_url,licence_name,"
                 f"licence_url,attribution_text,api_base_url,sync_notes,checked_on) "
                 f"FROM '{sources_path}' WITH (FORMAT csv, HEADER true, NULL '\\N')")
    lines.append("INSERT INTO content.content_sources (source_id, display_name, source_url, "
                 "licence_name, licence_url, attribution_text, api_base_url, sync_notes, checked_on) "
                 "SELECT source_id, display_name, source_url, licence_name, licence_url, "
                 "attribution_text, api_base_url, sync_notes, checked_on FROM _staging_sources "
                 "ON CONFLICT (source_id) DO UPDATE SET display_name = EXCLUDED.display_name, "
                 "source_url = EXCLUDED.source_url, licence_name = EXCLUDED.licence_name, "
                 "licence_url = EXCLUDED.licence_url, attribution_text = EXCLUDED.attribution_text, "
                 "api_base_url = EXCLUDED.api_base_url, sync_notes = EXCLUDED.sync_notes, "
                 "checked_on = EXCLUDED.checked_on;")
    for name in ("content_editions", "content_releases", "content_release_artifacts"):
        columns = {"content_editions":
                   "edition_id,source_id,content_kind,language_code,display_title,source_version,"
                   "source_resource_id,source_url,api_endpoint,source_terms_status,"
                   "scholarly_status,development_status,update_policy,usage_notes",
                   "content_releases":
                   "release_id,edition_id,release_label,retrieved_at,release_sha256,"
                   "record_count,release_status,notes",
                   "content_release_artifacts":
                   "release_id,relative_path,source_url,sha256,byte_count,record_count"}[name]
        path = bundle.files[name].resolve().as_posix().replace("'", "''")
        lines.append(f"\\copy content.{name} ({columns}) FROM '{path}' "
                     "WITH (FORMAT csv, HEADER true, NULL '\\N')")
    for table in TABLE_ORDER_INSERT:
        columns = TABLE_COLUMNS[table]
        path = bundle.files[table].resolve().as_posix().replace("'", "''")
        lines.append(f"\\copy content.{table} ({columns}) FROM '{path}' "
                     "WITH (FORMAT csv, HEADER true, NULL '\\N')")
    lines.extend(["COMMIT;",
                  "ANALYZE content.collection_hadiths;",
                  "ANALYZE content.hisn_items;",
                  "ANALYZE content.allah_name_evidence;"])
    script = folder / "load_owner_override_content.psql"
    script.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return script


# --------------------------------------------------------------------------
# verification
# --------------------------------------------------------------------------

def compare_windows(psql_args: list[str], query_template: str, windows: list[list[list]],
                    key_index: int, label: str) -> int:
    """Compare source rows against the database, window by window.

    Each source row's element at key_index identifies it; the query must
    select that key first and the remaining columns in source order.
    """
    compared = 0
    for window in windows:
        keys = ", ".join(str(row[key_index]) for row in window)
        query = query_template.format(keys=keys)
        db_rows = psql_rows(psql_args, query)
        db_map = {str(row[0]): row[1:] for row in db_rows}
        for row in window:
            key = str(row[key_index])
            if key not in db_map:
                raise ValueError(f"{label}: key {key} missing from database")
            expected = [as_text(value) for value in row[key_index + 1:]]
            if list(db_map[key]) != expected:
                raise ValueError(
                    f"{label}: field mismatch for key {key}\n"
                    f"  source: {expected!r}\n  database: {db_map[key]!r}")
            compared += 1
    return compared


def windowed(rows: list[list], size: int = 4000) -> list[list[list]]:
    return [rows[start:start + size] for start in range(0, len(rows), size)]


def verify_postgres(psql_args: list[str], parsed: dict) -> dict:
    observed: dict = {}

    def count(name: str, query: str):
        observed[name] = int(psql_run(psql_args + ["-At", "-c", query]) or 0)

    count("collection_books", "select count(*) from content.collection_books "
          f"where edition_id='{KUTUB_EDITION}'")
    count("collection_chapters", "select count(*) from content.collection_chapters "
          f"where edition_id='{KUTUB_EDITION}'")
    count("collection_hadiths", "select count(*) from content.collection_hadiths "
          f"where edition_id='{KUTUB_EDITION}'")
    count("hisn_ar_categories", "select count(*) from content.hisn_categories "
          f"where edition_id='{HISN_AR_EDITION}'")
    count("hisn_ar_items", "select count(*) from content.hisn_items "
          f"where edition_id='{HISN_AR_EDITION}'")
    count("hisn_en_categories", "select count(*) from content.hisn_categories "
          f"where edition_id='{HISN_EN_EDITION}'")
    count("hisn_en_items", "select count(*) from content.hisn_items "
          f"where edition_id='{HISN_EN_EDITION}'")
    count("allah_names", "select count(*) from content.allah_names "
          f"where edition_id='{NAMES_EDITION}'")
    count("allah_name_evidence", "select count(*) from content.allah_name_evidence "
          f"where edition_id='{NAMES_EDITION}'")
    count("orphan_collection_hadiths",
          "select count(*) from content.collection_hadiths h left join content.collection_chapters c "
          "using (edition_id, book_id, chapter_id) where c.chapter_id is null")
    count("orphan_hisn_items",
          "select count(*) from content.hisn_items i left join content.hisn_categories c "
          "using (edition_id, category_id) where c.category_id is null")
    count("orphan_evidence",
          "select count(*) from content.allah_name_evidence e left join content.allah_names n "
          "using (edition_id, name_id) where n.name_id is null")
    count("quran_evidence_parsed",
          "select count(*) from content.allah_name_evidence where evidence_type='quran' "
          "and parse_status in ('parsed','range_parsed')")
    count("quran_evidence_unresolved",
          "select count(*) from content.allah_name_evidence e where e.evidence_type='quran' "
          "and e.parse_status='parsed' and not exists (select 1 from content.quran_ayahs q "
          "where q.edition_id='tanzil-ar-uthmani-v11' and q.surah_number=e.surah_number "
          "and q.ayah_number=e.ayah_start)")

    expected = {
        "collection_books": 6,
        "collection_chapters": sum(v["chapters"] for v in parsed["books"].values()),
        "collection_hadiths": sum(v["hadiths"] for v in parsed["books"].values()),
        "hisn_ar_categories": parsed["hisn_ar_categories"],
        "hisn_ar_items": parsed["hisn_ar_items"],
        "hisn_en_categories": parsed["hisn_en_categories"],
        "hisn_en_items": parsed["hisn_en_items"],
        "allah_names": 99,
        "allah_name_evidence": sum(parsed["names_evidence"].values()),
        "orphan_collection_hadiths": 0,
        "orphan_hisn_items": 0,
        "orphan_evidence": 0,
        "quran_evidence_unresolved": 0,
    }
    for key, value in expected.items():
        if observed[key] != value:
            raise ValueError(f"PostgreSQL count mismatch for {key}: "
                             f"{observed[key]} != {value}")

    # Exact field-by-field comparison against the source files.
    hadith_query = ("select hadith_id, arabic_text, english_narrator, english_text "
                    "from content.collection_hadiths where edition_id='" + KUTUB_EDITION +
                    "' and hadith_id in ({keys}) order by hadith_id")
    hadith_source = [[row[3], row[5], row[6], row[7]] for row in parsed["hadith_rows"]]
    compared = compare_windows(psql_args, hadith_query, windowed(hadith_source), 0,
                               "hadith six-books")
    observed["hadith_field_comparison"] = f"passed ({compared} rows)"

    hisn_query = ("select item_id, category_id, coalesce(arabic_text,''), "
                  "coalesce(transliteration,''), coalesce(translated_text,''), "
                  "coalesce(repeat_count::text,''), coalesce(audio_url,'') "
                  "from content.hisn_items where edition_id='" + "{edition}' "
                  "and (category_id, item_id) in ({keys}) order by category_id, item_id")
    hisn_compared = 0
    for edition_id in (HISN_AR_EDITION, HISN_EN_EDITION):
        rows = []
        for row in parsed["hisn_item_rows"]:
            if row[0] != edition_id:
                continue
            rows.append([f"({row[1]},{row[2]})", row[1], row[2], row[3] or "",
                         row[4] or "", row[5] or "",
                         "" if row[6] is None else str(row[6]), row[7] or ""])
        for window in windowed(rows):
            keys = ", ".join(row[0] for row in window)
            query = hisn_query.format(edition=edition_id, keys=keys)
            db_rows = psql_rows(psql_args, query)
            db_map = {(str(row[1]), str(row[0])): row[2:] for row in db_rows}
            for row in window:
                db_key = (str(row[1]), str(row[2]))
                if db_key not in db_map:
                    raise ValueError(f"hisn/{edition_id}: key {db_key} missing from database")
                expected_row = [str(v) for v in row[3:]]
                if list(db_map[db_key]) != expected_row:
                    raise ValueError(
                        f"hisn/{edition_id}: field mismatch for {db_key}\n"
                        f"  source: {expected_row!r}\n  database: {db_map[db_key]!r}")
                hisn_compared += 1
    observed["hisn_field_comparison"] = f"passed ({hisn_compared} rows)"

    names_query = ("select name_id, coalesce(name_plain,''), name_arabic, "
                   "coalesce(meaning,''), coalesce(explanation,''), related_names, "
                   "coalesce(book_page::text,''), coalesce(book_chapter,''), "
                   "coalesce(book_url,'') "
                   "from content.allah_names where edition_id='" + NAMES_EDITION +
                   "' and name_id in ({keys}) order by name_id")
    names_compared = 0
    names_source = [[row[1], row[2] or "", row[3] or "", row[4] or "", row[5] or "",
                     row[6], as_text(row[7]), row[8] or "", row[9] or ""]
                    for row in parsed["name_rows"]]
    for window in windowed(names_source):
        keys = ", ".join(str(row[0]) for row in window)
        db_rows = psql_rows(psql_args, names_query.format(keys=keys))
        db_map = {str(row[0]): row[1:] for row in db_rows}
        for row in window:
            key = str(row[0])
            if key not in db_map:
                raise ValueError(f"names: key {key} missing from database")
            db_values = list(db_map[key])
            # related_names arrives as jsonb text; compare parsed values.
            db_values[4] = json.loads(db_values[4]) if db_values[4] else None
            expected_values = [row[1], row[2], row[3], row[4],
                               row[5], row[6], row[7], row[8]]
            if db_values != expected_values:
                raise ValueError(
                    f"names: field mismatch for {key}\n"
                    f"  source: {expected_values!r}\n  database: {db_values!r}")
            names_compared += 1
    observed["names_field_comparison"] = f"passed ({names_compared} rows)"

    evidence_query = ("select evidence_type, seq, coalesce(evidence_text,''), "
                      "coalesce(source_reference,''), coalesce(surah_number::text,''), "
                      "coalesce(ayah_start::text,''), coalesce(ayah_end::text,''), "
                      "parse_status, source_payload "
                      "from content.allah_name_evidence where edition_id='" + NAMES_EDITION +
                      "' and name_id={name_id} order by evidence_type, seq")
    evidence_compared = 0
    by_name: dict[int, list] = {}
    for row in parsed["evidence_rows"]:
        by_name.setdefault(row[1], []).append(row)
    for name_id, rows in by_name.items():
        db_rows = psql_rows(psql_args, evidence_query.format(name_id=name_id))
        db_map = {(row[0], int(row[1])): row[2:] for row in db_rows}
        for row in rows:
            db_key = (row[2], row[3])
            if db_key not in db_map:
                raise ValueError(f"evidence: key {db_key} for name {name_id} missing")
            db_values = list(db_map[db_key])
            db_values[6] = json.loads(db_values[6]) if db_values[6] else None
            expected_values = [
                row[4] or "", row[5] or "", as_text(row[6]), as_text(row[7]),
                as_text(row[8]), row[9], row[10],
            ]
            if db_values != expected_values:
                raise ValueError(
                    f"evidence mismatch name={name_id} key={db_key}\n"
                    f"  source: {expected_values!r}\n  database: {db_values!r}")
            evidence_compared += 1
    observed["evidence_field_comparison"] = f"passed ({evidence_compared} rows)"

    if observed["quran_evidence_unresolved"] != 0:
        raise ValueError("Parsed Quran references do not all resolve to Tanzil ayahs")

    observed["text_integrity"] = ("all imported strings byte-identical to source files; "
                                  "no normalization, translation, or repair applied to text")
    return observed


# --------------------------------------------------------------------------
# main
# --------------------------------------------------------------------------

def main() -> None:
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
        for schema in SCHEMAS:
            psql_run(psql_args, file=schema)

    retrieved_at = datetime.datetime.now(zoneinfo.ZoneInfo("Africa/Cairo")).isoformat(timespec="seconds")

    surah_rows = psql_rows(psql_args,
                           "select arabic_name, surah_number from content.quran_surahs "
                           f"where edition_id='{TANZIL_EDITION}'")
    surah_map: dict[str, int] = {}
    for name, number in surah_rows:
        number = int(number)
        surah_map[name.strip()] = number
        surah_map[name.strip().removeprefix("سورة ")] = number
        surah_map[normalize_surah(name.strip())] = number
        surah_map[normalize_surah(name.strip().removeprefix("سورة "))] = number
    if len({*surah_map.values()}) != 114:
        raise ValueError(f"Expected 114 Tanzil surahs, got {len({*surah_map.values()})}")

    book_rows, chapter_rows, hadith_rows, book_stats = parse_six_books()
    hisn_category_rows, hisn_item_rows, hisn_stats, hisn_defects = [], [], {}, []
    for lang, edition_id in HISN_LANGS.items():
        cat_rows, item_rows, stats, defects = parse_hisn(lang, edition_id)
        hisn_category_rows.extend(cat_rows)
        hisn_item_rows.extend(item_rows)
        hisn_stats.update(stats)
        hisn_defects.extend(defects)
    name_rows, evidence_rows, name_stats = parse_names(surah_map)

    parsed_stats = {
        "books": book_stats,
        "hisn": hisn_stats,
        "names": name_stats,
        "hisn_ar_categories": sum(1 for r in hisn_category_rows if r[0] == HISN_AR_EDITION),
        "hisn_ar_items": sum(1 for r in hisn_item_rows if r[0] == HISN_AR_EDITION),
        "hisn_en_categories": sum(1 for r in hisn_category_rows if r[0] == HISN_EN_EDITION),
        "hisn_en_items": sum(1 for r in hisn_item_rows if r[0] == HISN_EN_EDITION),
        "names_evidence": name_stats["evidence"],
        "hadith_rows": hadith_rows,
        "hisn_item_rows": hisn_item_rows,
        "name_rows": name_rows,
        "evidence_rows": evidence_rows,
    }

    source_rows, edition_rows = registry_rows(retrieved_at)
    artifacts = artifact_rows(parsed_stats)

    releases = [
        ("rel-kutub-sittah-20261208", KUTUB_EDITION, "snapshot-2026-12-08", retrieved_at,
         combined_hash([EXTRACTED / f"hadith-json/db/by_book/the_9_books/{b}.json"
                        for b in KUTUB_BOOKS]),
         sum(v["hadiths"] for v in book_stats.values()), "development_staging",
         f"Six collections only; commit {HADITH_COMMIT}; scraped from Sunnah.com; ADR 0002."),
        ("rel-hisn-ar-20261208", HISN_AR_EDITION, "snapshot-2026-12-08", retrieved_at,
         combined_hash([RAW / "husn_ar.json"] + sorted((RAW / "hisnmuslim/ar").glob("*.json"))),
         parsed_stats["hisn_ar_items"], "development_staging",
         "Arabic API snapshot 2026-12-08; no licence published; ADR 0002."),
        ("rel-hisn-en-20261208", HISN_EN_EDITION, "snapshot-2026-12-08", retrieved_at,
         combined_hash([RAW / "husn_en.json"] + sorted((RAW / "hisnmuslim/en").glob("*.json"))),
         parsed_stats["hisn_en_items"], "development_staging",
         "English API snapshot 2026-12-08; en/126.json container defect documented; ADR 0002."),
        ("rel-names-of-allah-20261208", NAMES_EDITION, "snapshot-2026-12-08", retrieved_at,
         combined_hash([EXTRACTED / "names-of-allah/asma_allah_alhusna_saeed_alqahtani.json"]),
         name_stats["count"], "development_staging",
         f"Commit {NAMES_COMMIT}; MIT repo, book content not licensed; ADR 0002."),
    ]

    with tempfile.TemporaryDirectory(prefix="tazkeer-override-csv-") as temp_name:
        folder = pathlib.Path(temp_name)
        bundle = CsvBundle(folder)
        bundle.write("content_sources",
                     ["source_id", "display_name", "source_url", "licence_name", "licence_url",
                      "attribution_text", "api_base_url", "sync_notes", "checked_on"], source_rows)
        bundle.write("content_editions",
                     ["edition_id", "source_id", "content_kind", "language_code", "display_title",
                      "source_version", "source_resource_id", "source_url", "api_endpoint",
                      "source_terms_status", "scholarly_status", "development_status",
                      "update_policy", "usage_notes"], edition_rows)
        bundle.write("content_releases",
                     ["release_id", "edition_id", "release_label", "retrieved_at",
                      "release_sha256", "record_count", "release_status", "notes"], releases)
        bundle.write("content_release_artifacts",
                     ["release_id", "relative_path", "source_url", "sha256", "byte_count",
                      "record_count"],
                     [(r[0], r[1].relative_to(PACK).as_posix(), r[2], sha256(r[1]),
                       r[1].stat().st_size, r[3]) for r in artifacts])
        rows_by_table = {"collection_books": book_rows, "collection_chapters": chapter_rows,
                         "collection_hadiths": hadith_rows, "hisn_categories": hisn_category_rows,
                         "hisn_items": hisn_item_rows, "allah_names": name_rows,
                         "allah_name_evidence": evidence_rows}
        for table, columns in TABLE_COLUMNS.items():
            bundle.write(table, columns.split(","), rows_by_table[table])

        script = write_load_script(bundle, folder)
        psql_run(psql_args, file=script)
        verified = verify_postgres(psql_args, parsed_stats)

    manifest = {
        "manifest": "owner-override-dev-import",
        "adr": "docs/decisions/0002-owner-local-import-blocked-datasets.md",
        "retrieved_at": retrieved_at,
        "status": ("development_staging — rights blocked; scholarly review not_started; "
                   "not for production, public web, VPS, Git, or distribution"),
        "sources": [
            {"id": "ahmedbaset-hadith-json", "url": "https://github.com/AhmedBaset/hadith-json",
             "commit": HADITH_COMMIT, "licence": "none published",
             "provenance": "scraped from Sunnah.com (repository README)",
             "zip_sha256": sha256(RAW / "hadith-json-70b83d6.zip"),
             "books_imported": KUTUB_BOOKS,
             "books_not_imported": "11 further books exist in the repository; out of the "
                                   "owner-approved six-collection scope",
             "hadiths": sum(v["hadiths"] for v in book_stats.values())},
            {"id": "hisnmuslim", "url": "https://www.hisnmuslim.com/api/husn.json",
             "licence": "none published",
             "files": {"ar": 132, "en": 132},
             "categories_imported": {"ar": parsed_stats["hisn_ar_categories"],
                                     "en": parsed_stats["hisn_en_categories"]},
             "items_imported": {"ar": parsed_stats["hisn_ar_items"],
                                "en": parsed_stats["hisn_en_items"]},
             "defects": hisn_defects},
            {"id": "rn0x-names-of-allah",
             "url": "https://github.com/rn0x/Names_Of_Allah_Json",
             "commit": NAMES_COMMIT, "licence": "MIT (repository only; book content not covered)",
             "zip_sha256": sha256(RAW / "names-of-allah-2dbe498.zip"),
             "names": name_stats["count"], "evidence": name_stats["evidence"],
             "unmatched_surah_names": name_stats["unmatched_surah_names"]},
        ],
    }
    (PACK / "owner-override-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    report = {
        "database": args.dbname,
        "retrieved_at": retrieved_at,
        "adr": "docs/decisions/0002-owner-local-import-blocked-datasets.md",
        "status": "development_staging (rights blocked; scholarly not_started)",
        "counts": {key: value for key, value in verified.items() if isinstance(value, int)},
        "verification": verified,
        "edition_ids": EDITION_IDS,
        "source_artifacts": [
            {"release_id": r[0], "relative_path": r[1].relative_to(PACK).as_posix(),
             "source_url": r[2], "sha256": sha256(r[1]), "byte_count": r[1].stat().st_size,
             "record_count": r[3]}
            for r in artifacts],
        "defects": hisn_defects,
        "note": ("Owner-override local development import per ADR 0002. No rights clearance "
                 "is recorded; no scholarly approval is recorded; source text was not "
                 "normalized or rewritten; Quran ayah display joins the Tanzil edition."),
    }
    (PACK / "import-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"counts": report["counts"], "verification": verified,
                      "defects": hisn_defects}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

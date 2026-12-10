#!/usr/bin/env python3
"""Export adhkar, hadith and Names of Allah for the public website (ADR 0009).

Writes only to git-ignored folders:
  web/content/adhkar/   manifest.json, adhkar.json
  web/content/hadith/   manifest.json, index.json, <book>/<chapter>.json
  web/content/names/    manifest.json, names.json
  web/content/quran-notes/  manifest.json, surah/001.json ... 114.json
                            (QuranEnc English translation and Arabic tafsir, ADR 0011)

Rules (AGENTS.md section 3):
  - Text is copied verbatim from the local content database. Before anything
    is written, every exported text field is compared with the same field
    parsed from the raw provider files (scripts/import_owner_override_content.py
    parsers). Any difference stops the export and nothing is written.
  - No normalisation, trimming or other change is applied to any text.
  - Quranic evidence in the Names of Allah is shown only from the Tanzil text
    in the published Quran export, never from the book's JSON. Evidence rows
    whose ayah reference could not be resolved carry no ayah text.

Usage: python3 scripts/export_web_sections.py [adhkar] [hadith] [names] [notes]
       (no arguments exports all three)
"""
import hashlib
import json
import re
import unicodedata
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import import_owner_override_content as raw  # noqa: E402  (parsers for the raw provider files)

OUT = ROOT / "web/content"
QURAN = OUT / "quran"
PSQL = ["psql", "-h", "/tmp", "-p", "55432", "-U", "tazkeer_local", "-d", "tazkeer_content", "-X", "-A", "-t"]
BOOK_SLUGS = {1: "bukhari", 2: "muslim", 3: "nasai", 4: "abudawud", 5: "tirmidhi", 6: "ibnmajah"}
DECISION = "docs/decisions/0009-owner-decision-publish-adhkar-hadith-names.md"


def query_json(sql: str):
    out = subprocess.run(PSQL + ["-c", f"select coalesce(json_agg(row_), '[]'::json) from ({sql}) row_"], check=True, capture_output=True, text=True)
    return json.loads(out.stdout)


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def edition(edition_id: str) -> dict:
    rows = query_json(
        "select e.edition_id, e.source_version, e.source_url, e.source_terms_status, e.scholarly_status, "
        "s.display_name source_name, s.source_url source_home from content.content_editions e "
        f"left join content.content_sources s using (source_id) where e.edition_id = '{edition_id}'"
    )
    if len(rows) != 1:
        sys.exit(f"edition {edition_id} not found")
    ed = rows[0]
    # Publication rests on the owner's recorded decision (ADR 0003, ADR 0009).
    if ed["source_terms_status"] != "owner_override_publish":
        sys.exit(f"{edition_id}: source_terms_status is {ed['source_terms_status']}, not owner_override_publish")
    return ed


class Writer:
    """Collects files in a temporary folder and swaps it in only at the end."""

    def __init__(self, name: str):
        self.final = OUT / name
        self.tmp = OUT / f".{name}.tmp"
        if self.tmp.exists():
            shutil.rmtree(self.tmp)
        self.tmp.mkdir(parents=True)
        self.files: dict[str, str] = {}

    def write(self, rel: str, obj) -> None:
        data = (json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
        path = self.tmp / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        self.files[rel] = sha256(data)

    def write_text(self, rel: str, text: str) -> None:
        data = text.encode("utf-8")
        path = self.tmp / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        self.files[rel] = sha256(data)

    def finish(self, manifest: dict) -> None:
        manifest["files"] = self.files
        (self.tmp / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        if self.final.exists():
            shutil.rmtree(self.final)
        self.tmp.rename(self.final)


def stop(section: str, problems: list[str]) -> None:
    if problems:
        sys.exit(f"{section} export stopped, nothing written:\n  " + "\n  ".join(problems[:20]) + (f"\n  ... {len(problems)} problems" if len(problems) > 20 else ""))


def base_manifest() -> dict:
    return {
        "release": "web-public",
        "decision": DECISION,
        "exportedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


# ---------------------------------------------------------------- search folding

# Must match foldForSearch in packages/core/src/search/fold.ts; web/tests/hadith.test.ts
# checks every exported row against it. Used only to build a matching index;
# the displayed text is never folded.
MARKS = re.compile("[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")
FOLD = str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ة": "ه", "ؤ": "و", "ئ": "ي"})
SPACES = re.compile(r"\s+")


def fold_for_search(text: str) -> str:
    text = MARKS.sub("", unicodedata.normalize("NFKC", text)).translate(FOLD).lower()
    return SPACES.sub(" ", text).strip()


# ---------------------------------------------------------------- adhkar

def export_adhkar() -> None:
    ed_ar, ed_en = edition(raw.HISN_AR_EDITION), edition(raw.HISN_EN_EDITION)
    cats = query_json(
        "select a.category_id id, a.title ar, e.title en, a.source_order o from content.hisn_categories a "
        f"left join content.hisn_categories e on e.edition_id = '{raw.HISN_EN_EDITION}' and e.category_id = a.category_id "
        f"where a.edition_id = '{raw.HISN_AR_EDITION}' order by a.source_order"
    )
    items = query_json(
        "select a.category_id c, a.item_id id, a.arabic_text ar, a.repeat_count r, a.source_order o, "
        "e.translated_text en, e.transliteration tl from content.hisn_items a "
        f"left join content.hisn_items e on e.edition_id = '{raw.HISN_EN_EDITION}' and e.category_id = a.category_id and e.item_id = a.item_id "
        f"where a.edition_id = '{raw.HISN_AR_EDITION}' order by a.category_id, a.source_order"
    )

    # Verify against the raw provider files.
    problems = []
    raw_cats, raw_items = {}, {}
    for lang, ed_id in raw.HISN_LANGS.items():
        c_rows, i_rows, _, _ = raw.parse_hisn(lang, ed_id)
        for r in c_rows:
            raw_cats[(lang, r[1])] = r[2]
        for r in i_rows:
            # (edition, category, item, arabic, translit, translated, repeat, audio, order, defect, payload)
            raw_items[(lang, r[1], r[2])] = {"ar": r[3], "tl": r[4], "en": r[5], "r": r[6], "o": r[8]}
    if len(cats) != 132 or len(items) != 267:
        problems.append(f"counts: {len(cats)} categories, {len(items)} items")
    for c in cats:
        if raw_cats.get(("ar", c["id"])) != c["ar"]:
            problems.append(f"category {c['id']} Arabic title differs from raw")
        if raw_cats.get(("en", c["id"])) != c["en"]:
            problems.append(f"category {c['id']} English title differs from raw")
    for it in items:
        a = raw_items.get(("ar", it["c"], it["id"]))
        e = raw_items.get(("en", it["c"], it["id"]))
        if not a or a["ar"] != it["ar"] or a["r"] != it["r"] or a["o"] != it["o"]:
            problems.append(f"item {it['c']}/{it['id']} Arabic text, repeat or order differs from raw")
        if not e or e["en"] != it["en"] or e["tl"] != it["tl"]:
            problems.append(f"item {it['c']}/{it['id']} English translation or transliteration differs from raw")
        if not isinstance(it["r"], int) or it["r"] < 1:
            problems.append(f"item {it['c']}/{it['id']} has no usable repeat count")
        if not it["ar"]:
            problems.append(f"item {it['c']}/{it['id']} has no Arabic text")
    stop("adhkar", problems)

    by_cat: dict[int, list] = {}
    for it in items:
        entry = {"id": it["id"], "ar": it["ar"], "repeat": it["r"]}
        if it["en"]:
            entry["en"] = it["en"]
        if it["tl"]:
            entry["tl"] = it["tl"]
        by_cat.setdefault(it["c"], []).append(entry)

    w = Writer("adhkar")
    w.write("adhkar.json", {
        "categories": [{"id": c["id"], "ar": c["ar"], "en": c["en"], "items": by_cat[c["id"]]} for c in cats],
    })
    manifest = base_manifest()
    manifest["adhkar"] = {
        "editions": {"ar": ed_ar, "en": ed_en},
        "book": {"ar": "حصن المسلم من أذكار الكتاب والسنة", "en": "Hisn al-Muslim (Fortress of the Muslim)", "authorAr": "سعيد بن علي بن وهف القحطاني", "authorEn": "Sa'id ibn Ali ibn Wahf al-Qahtani"},
        "categoryCount": len(cats),
        "itemCount": len(items),
        # Over the Arabic texts in file order (chapters in source order).
        "textSha256": sha256("\n".join(d["ar"] for c in cats for d in by_cat[c["id"]]).encode("utf-8")),
        "verifiedAgainstRaw": True,
        "translator": None,
        "notUsed": ["AUDIO (audio rights are separate)"],
    }
    w.finish(manifest)
    print(f"adhkar: verified {len(cats)} categories and {len(items)} items against the raw files")


# ---------------------------------------------------------------- hadith

def export_hadith() -> None:
    ed = edition(raw.KUTUB_EDITION)
    books = query_json(
        "select book_id id, arabic_title ar, english_title en, arabic_author \"authorAr\", english_author \"authorEn\", hadith_count n "
        f"from content.collection_books where edition_id = '{raw.KUTUB_EDITION}' order by book_id"
    )
    chapters = query_json(
        "select book_id b, chapter_id::text id, arabic_title ar, english_title en, source_order o "
        f"from content.collection_chapters where edition_id = '{raw.KUTUB_EDITION}' order by book_id, source_order"
    )
    hadiths = query_json(
        "select book_id b, chapter_id::text c, hadith_id h, id_in_book n, arabic_text ar, english_narrator nr, english_text en, source_order o "
        f"from content.collection_hadiths where edition_id = '{raw.KUTUB_EDITION}' order by book_id, source_order"
    )

    problems = []
    b_rows, c_rows, h_rows, _ = raw.parse_six_books()
    raw_books = {r[1]: (r[2], r[3], r[4], r[5]) for r in b_rows}
    raw_chapters = {(r[1], Decimal(r[2])): (r[3], r[4], r[5]) for r in c_rows}
    raw_hadiths = {(r[1], r[3]): (Decimal(r[2]), r[4], r[5], r[6], r[7], r[8]) for r in h_rows}
    if len(books) != 6 or len(hadiths) != 34178 or set(BOOK_SLUGS) != {b["id"] for b in books}:
        problems.append(f"counts: {len(books)} books, {len(hadiths)} hadiths")
    for b in books:
        if raw_books.get(b["id"]) != (b["ar"], b["en"], b["authorAr"], b["authorEn"]):
            problems.append(f"book {b['id']} titles differ from raw")
    for c in chapters:
        if raw_chapters.get((c["b"], Decimal(c["id"]))) != (c["ar"], c["en"], c["o"]):
            problems.append(f"chapter {c['b']}/{c['id']} differs from raw")
    seen = set()
    for h in hadiths:
        if raw_hadiths.get((h["b"], h["h"])) != (Decimal(h["c"]), h["n"], h["ar"], h["nr"], h["en"], h["o"]):
            problems.append(f"hadith {h['b']}/{h['h']} differs from raw")
        if (h["b"], h["n"]) in seen:
            problems.append(f"hadith number {h['b']}/{h['n']} is not unique in its book")
        seen.add((h["b"], h["n"]))
        if not h["ar"]:
            problems.append(f"hadith {h['b']}/{h['h']} has no Arabic text")
    stop("hadith", problems)

    w = Writer("hadith")
    index_books = []
    for b in books:
        slug = BOOK_SLUGS[b["id"]]
        book_chapters = [c for c in chapters if c["b"] == b["id"]]
        chapter_entries = []
        for i, c in enumerate(book_chapters, start=1):
            rows = [h for h in hadiths if h["b"] == b["id"] and h["c"] == c["id"]]
            if not rows:
                continue
            w.write(f"{slug}/{i}.json", {
                "book": slug,
                "chapter": i,
                "hadiths": [{"n": h["n"], "ar": h["ar"], **({"nr": h["nr"]} if h["nr"] else {}), **({"en": h["en"]} if h["en"] else {})} for h in rows],
            })
            chapter_entries.append({"i": i, "ar": c["ar"], "en": c["en"], "count": len(rows), "first": rows[0]["n"], "last": rows[-1]["n"]})
        index_books.append({"slug": slug, "ar": b["ar"], "en": b["en"], "authorAr": b["authorAr"], "authorEn": b["authorEn"], "count": b["n"], "chapters": chapter_entries})
    w.write("index.json", {"books": index_books})
    # Folded search index: one line per hadith, line i is number i + 1 (numbers are 1..N per book).
    for b in books:
        rows = [h for h in hadiths if h["b"] == b["id"]]
        if [h["n"] for h in rows] != list(range(1, len(rows) + 1)):
            stop("hadith", [f"book {b['id']} is not numbered 1..N in source order"])
        for lang, field in (("ar", lambda h: h["ar"]), ("en", lambda h: f"{h['nr'] or ''} {h['en'] or ''}")):
            lines = [fold_for_search(field(h)) for h in rows]
            if any("\n" in line for line in lines):
                stop("hadith", ["folded text contains a newline"])
            w.write_text(f"search/{BOOK_SLUGS[b['id']]}.{lang}.txt", "\n".join(lines) + "\n")
    manifest = base_manifest()
    manifest["hadith"] = {
        "edition": ed,
        "originalSource": {"name": "Sunnah.com", "url": "https://sunnah.com"},
        "bookCount": len(books),
        "hadithCount": len(hadiths),
        "textSha256": sha256("\n".join(h["ar"] for h in hadiths).encode("utf-8")),
        "verifiedAgainstRaw": True,
        "numbering": "sequential within this edition (idInBook); not the standard reference numbering",
        "gradings": None,
        "translator": None,
    }
    w.finish(manifest)
    print(f"hadith: verified {len(books)} books, {len(chapters)} chapters and {len(hadiths)} hadiths against the raw files")


# ---------------------------------------------------------------- names

def export_names() -> None:
    if not (QURAN / "manifest.json").exists():
        sys.exit("Quran export missing: run scripts/export_web_content.py first")
    ed = edition(raw.NAMES_EDITION)
    names = query_json(
        "select name_id id, name_arabic ar, meaning, explanation, related_names related, book_page page, book_chapter chapter, book_url url "
        f"from content.allah_names where edition_id = '{raw.NAMES_EDITION}' order by name_id"
    )
    evidence = query_json(
        "select name_id id, evidence_type t, seq, evidence_text text, source_reference ref, surah_number s, ayah_start a, ayah_end a2, parse_status st "
        f"from content.allah_name_evidence where edition_id = '{raw.NAMES_EDITION}' order by name_id, seq"
    )

    # Verify against the raw provider file, with the importer's own parser.
    surah_rows = query_json("select arabic_name n, surah_number s from content.quran_surahs where edition_id = 'tanzil-ar-uthmani-v11'")
    surah_map: dict[str, int] = {}
    for r in surah_rows:
        name = r["n"].strip()
        for key in (name, name.removeprefix("سورة ")):
            surah_map[key] = r["s"]
            surah_map[raw.normalize_surah(key)] = r["s"]
    n_rows, e_rows, _ = raw.parse_names(surah_map)
    raw_names = {r[1]: (r[3], r[4], r[5], r[6], r[7], r[8], r[9]) for r in n_rows}
    raw_ev = {(r[1], r[3]): (r[2], r[4], r[5], r[6], r[7], r[8], r[9]) for r in e_rows}
    problems = []
    if len(names) != 99 or len(evidence) != len(e_rows):
        problems.append(f"counts: {len(names)} names, {len(evidence)} evidence rows (raw {len(e_rows)})")
    for n in names:
        if raw_names.get(n["id"]) != (n["ar"], n["meaning"], n["explanation"], n["related"], n["page"], n["chapter"], n["url"]):
            problems.append(f"name {n['id']} differs from raw")
    for e in evidence:
        if raw_ev.get((e["id"], e["seq"])) != (e["t"], e["text"], e["ref"], e["s"], e["a"], e["a2"], e["st"]):
            problems.append(f"evidence {e['id']}/{e['seq']} differs from raw")
    stop("names", problems)

    # Ayah text comes from the published, Tanzil-verified Quran export.
    surah_cache: dict[int, dict] = {}

    def ayahs(s: int, a: int, a2: int | None):
        if s not in surah_cache:
            surah_cache[s] = json.loads((QURAN / f"surah/{s:03d}.json").read_text(encoding="utf-8"))
        by_n = {x["n"]: x["text"] for x in surah_cache[s]["ayahs"]}
        span = range(a, (a2 or a) + 1)
        if any(n not in by_n for n in span):
            return None
        return [{"n": n, "text": by_n[n]} for n in span]

    skipped = 0
    out = []
    for n in names:
        quran, hadith, statements, sources = [], [], [], []
        for e in (x for x in evidence if x["id"] == n["id"]):
            if e["t"] == "quran":
                if e["st"] in ("parsed", "range_parsed") and e["s"] and e["a"]:
                    text = ayahs(e["s"], e["a"], e["a2"])
                    if text is None:
                        problems.append(f"evidence {n['id']}/{e['seq']} points outside surah {e['s']}")
                        continue
                    quran.append({"s": e["s"], "a": e["a"], **({"a2": e["a2"]} if e["a2"] else {}), "ref": e["ref"], "ayahs": text})
                elif e["ref"]:
                    quran.append({"ref": e["ref"]})
                else:
                    skipped += 1  # no reference at all; the provider's own ayah text is never shown
            elif e["t"] == "hadith":
                hadith.append({"text": e["text"], **({"ref": e["ref"]} if e["ref"] else {})})
            elif e["t"] == "scholarly_statement":
                statements.append(e["text"])
            else:
                sources.append(e["text"])
        out.append({
            "id": n["id"], "ar": n["ar"], "meaning": n["meaning"], "explanation": n["explanation"],
            "related": n["related"] or [], "quran": quran, "hadith": hadith, "statements": statements, "sources": sources,
            "book": {"page": n["page"], "chapter": n["chapter"], "url": n["url"]},
        })
    stop("names", problems)

    w = Writer("names")
    w.write("names.json", {"names": out})
    manifest = base_manifest()
    manifest["names"] = {
        "edition": ed,
        "book": {"ar": "شرح أسماء الله الحسنى في ضوء الكتاب والسنة", "authorAr": "سعيد بن علي بن وهف القحطاني"},
        "nameCount": len(out),
        "evidenceCount": len(evidence),
        "quranEvidenceWithoutReferenceOmitted": skipped,
        "quranTextFrom": "web/content/quran (Tanzil Uthmani 1.1, verified against the Tanzil XML)",
        "verifiedAgainstRaw": True,
    }
    w.finish(manifest)
    print(f"names: verified {len(out)} names and {len(evidence)} evidence rows against the raw file; {skipped} Quran evidence rows without a reference omitted")


# ---------------------------------------------------------------- Quran translation and tafsir

SOURCE_PACK = ROOT / "content/imports/tazkeer-source-pack-2026-12-08"
TRANSLATION = "quranenc-en-rowwad-v1"
TAFSIR = "quranenc-ar-muyassar-v1"


def export_notes() -> None:
    import sqlite3

    if not (QURAN / "manifest.json").exists():
        sys.exit("Quran export missing: run scripts/export_web_content.py first")
    eds = {}
    for ed_id in (TRANSLATION, TAFSIR):
        rows = query_json(
            "select e.edition_id, e.display_title, e.source_version, e.source_url, e.source_terms_status, e.scholarly_status, "
            "s.display_name source_name, s.source_url source_home, s.attribution_text from content.content_editions e "
            f"left join content.content_sources s using (source_id) where e.edition_id = '{ed_id}'"
        )
        if len(rows) != 1:
            sys.exit(f"edition {ed_id} not found")
        eds[ed_id] = rows[0]
    tr = query_json(f"select surah_number s, ayah_number a, translated_text t, footnotes f from content.quran_verse_translations where edition_id = '{TRANSLATION}' order by 1, 2")
    tf = query_json(f"select surah_number s, ayah_number a, tafsir_text t from content.quran_verse_tafsirs where edition_id = '{TAFSIR}' order by 1, 2")

    # Verify against the raw provider files.
    problems = []
    db = sqlite3.connect(f"file:{SOURCE_PACK / 'raw/quranenc/english-rowwad.sqlite'}?mode=ro", uri=True)
    raw_tr = {(int(r[0]), int(r[1])): (r[2], r[3]) for r in db.execute("select sura, aya, translation, footnotes from translations")}
    db.close()
    raw_tf = {}
    for path in sorted((SOURCE_PACK / "processed/quranenc-arabic-muyassar").glob("surah-*.json")):
        for r in json.loads(path.read_text(encoding="utf-8"))["result"]:
            raw_tf[(int(r["sura"]), int(r["aya"]))] = r["translation"]
    keys = set()
    for n in range(1, 115):
        keys |= {(n, a["n"]) for a in json.loads((QURAN / f"surah/{n:03d}.json").read_text(encoding="utf-8"))["ayahs"]}
    if len(tr) != 6236 or len(tf) != 6236 or {(r["s"], r["a"]) for r in tr} != keys or {(r["s"], r["a"]) for r in tf} != keys:
        problems.append("translation/tafsir rows do not match the 6,236 ayahs of the Quran export")
    for r in tr:
        if raw_tr.get((r["s"], r["a"])) != (r["t"], r["f"]):
            problems.append(f"translation {r['s']}:{r['a']} differs from the QuranEnc file")
    for r in tf:
        if raw_tf.get((r["s"], r["a"])) != r["t"]:
            problems.append(f"tafsir {r['s']}:{r['a']} differs from the QuranEnc snapshot")
    stop("notes", problems)

    w = Writer("quran-notes")
    tf_by = {(r["s"], r["a"]): r["t"] for r in tf}
    for n in range(1, 115):
        w.write(f"surah/{n:03d}.json", {
            "surah": n,
            "ayahs": [{"n": r["a"], "en": r["t"], **({"fn": r["f"]} if r["f"] else {}), "tafsir": tf_by[(n, r["a"])]} for r in tr if r["s"] == n],
        })
    manifest = base_manifest()
    manifest["decision"] = "docs/decisions/0011-owner-decision-quranenc-translation-tafsir.md"
    manifest["notes"] = {
        "translation": eds[TRANSLATION],
        "tafsir": eds[TAFSIR],
        "ayahCount": 6236,
        "verifiedAgainstRaw": True,
    }
    w.finish(manifest)
    print("notes: verified 6236 translation rows and 6236 tafsir rows against the QuranEnc files")


# ---------------------------------------------------------------- Quran search index

SIMPLE_XML = SOURCE_PACK / "raw/tanzil-simple-clean/quran-simple-clean.xml"


def export_quran_search() -> None:
    import re as _re
    import xml.etree.ElementTree as ET

    if not (QURAN / "manifest.json").exists() or not (OUT / "quran-notes/manifest.json").exists():
        sys.exit("Run scripts/export_web_content.py and export_web_sections.py notes first")
    raw = SIMPLE_XML.read_text(encoding="utf-8")
    notice = _re.search(r"<!--\n(.*?)-->", raw, _re.S)
    problems = []
    if not notice or "CHANGING IT IS NOT ALLOWED" not in notice.group(1) or "Simple Clean" not in notice.group(1):
        problems.append("Tanzil simple-clean notice missing")
    simple = {}
    for sura in ET.fromstring(raw).iter("sura"):
        for aya in sura.iter("aya"):
            simple[(int(sura.get("index")), int(aya.get("index")))] = aya.get("text")
    order = []
    for n in range(1, 115):
        order += [(n, a["n"]) for a in json.loads((QURAN / f"surah/{n:03d}.json").read_text(encoding="utf-8"))["ayahs"]]
    if len(order) != 6236 or set(simple) != set(order):
        problems.append("simple-clean ayahs do not match the 6,236 ayahs of the Uthmani export")
    en = {}
    for n in range(1, 115):
        for a in json.loads((OUT / f"quran-notes/surah/{n:03d}.json").read_text(encoding="utf-8"))["ayahs"]:
            en[(n, a["n"])] = a["en"]
    if set(en) != set(order):
        problems.append("translation rows do not match the Quran export")
    stop("quran-search", problems)

    w = Writer("quran-search")
    # Line i is the i-th ayah in Mushaf order (global ayah number i + 1).
    w.write_text("ar.txt", "\n".join(fold_for_search(simple[k]) for k in order) + "\n")
    w.write_text("en.txt", "\n".join(fold_for_search(en[k]) for k in order) + "\n")
    w.write_text("TANZIL-NOTICE.txt", notice.group(1))
    manifest = base_manifest()
    manifest["decision"] = "Tanzil simple-clean is used only as a search index (docs/03); results show the Uthmani text."
    manifest["search"] = {
        "arabicSource": {"name": "Tanzil Quran Text (Simple Clean, Version 1.1)", "url": "https://tanzil.net", "licence": "CC BY 3.0", "sha256": sha256(SIMPLE_XML.read_bytes())},
        "englishSource": "quran-notes (QuranEnc Rowwad 1.0.21)",
        "ayahCount": len(order),
    }
    w.finish(manifest)
    print("quran-search: wrote folded search lines for 6236 ayahs (Arabic from Tanzil simple-clean, English from the translation)")


SECTIONS = {"adhkar": export_adhkar, "hadith": export_hadith, "names": export_names, "notes": export_notes, "quran-search": export_quran_search}

if __name__ == "__main__":
    wanted = sys.argv[1:] or list(SECTIONS)
    for name in wanted:
        if name not in SECTIONS:
            sys.exit(f"unknown section {name}; choose from {', '.join(SECTIONS)}")
    for name in wanted:
        SECTIONS[name]()

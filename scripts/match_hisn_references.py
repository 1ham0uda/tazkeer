#!/usr/bin/env python3
"""Propose source references for Hisn al-Muslim items (ADR 0005, decision 2).

For each Arabic Hisn al-Muslim item this script proposes:
  * HadeethEnc entries whose Arabic text contains the item's wording, and
  * Quran ayah ranges (Tanzil) for passages the provider marks with ﴿ ﴾.

Matching works on a *derived, in-memory* comparison form of each text: no
vowel marks, unified letter variants, Arabic letters only. Character
4-grams tolerate Uthmani vs standard spelling. Stored source text is never
modified. Results are written as status='proposed' candidates; a candidate
must not be shown as a reference until a scholarly reviewer confirms it.

Usage:
    python3 -I scripts/match_hisn_references.py [--host /tmp] [--port 55432]
        [--user tazkeer_local] [--dbname tazkeer_content] [--dry-run]
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import re
import subprocess
import sys
import tempfile
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPORT = ROOT / ("content/imports/tazkeer-owner-override-dev-2026-12-08/processed/"
                 "hisn-reference-candidates.json")

HISN_EDITION = "hisnmuslim-ar-snapshot-20261208"
HADEETHENC_EDITION = "hadeethenc-ar-snapshot-20261208"
QURAN_EDITION = "tanzil-ar-uthmani-v11"
METHOD = "char4gram_idf_containment"
METHOD_VERSION = "2"

SHINGLE = 4
STRONG, PARTIAL, WEAK = 0.90, 0.70, 0.50
TOP_HADITH = 3
AYAH_MIN_COVERAGE = 0.80
AMBIGUOUS_AT = 4          # >= this many hadiths scoring 'strong' -> ambiguous

# --- comparison form (derived only; never stored) ---------------------------

_MARKS = re.compile("[ؐ-ًؚ-ٰٟۖ-ۭـ]")
_LETTER_MAP = str.maketrans({
    "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا",
    "ى": "ي", "ة": "ه", "ؤ": "و", "ئ": "ي",
})
_NON_LETTER = re.compile("[^ء-ي]+")
QURAN_SEGMENT = re.compile("﴿(.*?)﴾", re.S)


def comparison_form(text: str) -> str:
    """Letters-only comparison key. Lossy by design; never use for display."""
    text = _MARKS.sub("", text or "").translate(_LETTER_MAP)
    return _NON_LETTER.sub("", text)


def shingles(key: str, n: int = SHINGLE) -> set[str]:
    if len(key) < n:
        return {key} if key else set()
    return {key[i:i + n] for i in range(len(key) - n + 1)}


def classify(score: float) -> str | None:
    if score >= STRONG:
        return "strong"
    if score >= PARTIAL:
        return "partial"
    if score >= WEAK:
        return "weak"
    return None


def consecutive_runs(ayahs: list[tuple[int, int]]) -> list[list[tuple[int, int]]]:
    runs: list[list[tuple[int, int]]] = []
    for s, a in sorted(ayahs):
        if runs and runs[-1][-1][0] == s and runs[-1][-1][1] == a - 1:
            runs[-1].append((s, a))
        else:
            runs.append([(s, a)])
    return runs


# --- database IO ------------------------------------------------------------

def psql_json(args, sql: str):
    out = subprocess.run(
        ["psql", "-h", args.host, "-p", args.port, "-U", args.user, "-d", args.dbname,
         "-At", "-v", "ON_ERROR_STOP=1", "-c", sql],
        check=True, capture_output=True, text=True).stdout
    return json.loads(out) if out.strip() else []


def load(args):
    hisn = psql_json(args, f"""
        select json_agg(json_build_object('category_id', i.category_id, 'item_id', i.item_id,
               'category_title', c.title, 'text', i.arabic_text) order by i.category_id, i.item_id)
          from content.hisn_items i join content.hisn_categories c
            on c.edition_id = i.edition_id and c.category_id = i.category_id
         where i.edition_id = '{HISN_EDITION}'""")
    hadith = psql_json(args, f"""
        select json_agg(json_build_object('id', hadith_id, 'title', title, 'text', arabic_text,
               'attribution', attribution, 'grade', grade, 'source_reference', source_reference))
          from content.hadith_entries where edition_id = '{HADEETHENC_EDITION}'""")
    ayahs = psql_json(args, f"""
        select json_agg(json_build_object('s', surah_number, 'a', ayah_number, 'text', canonical_text))
          from content.quran_ayahs where edition_id = '{QURAN_EDITION}'""")
    return hisn, hadith, ayahs


# --- matching ---------------------------------------------------------------

def match_hadith(item_key: str, index: dict[str, set[int]], idf: dict[str, float]):
    """Rank HadeethEnc entries by IDF-weighted 4-gram containment.

    Weighting by rarity stops boilerplate shared by thousands of entries
    (e.g. the salutation formula) from producing false matches.
    """
    sh = shingles(item_key)
    total = sum(idf.get(g, 0.0) for g in sh)
    if not sh or total <= 0:
        return [], False
    hits: defaultdict[int, float] = defaultdict(float)
    for g in sh:
        w = idf.get(g, 0.0)
        for hid in index.get(g, ()):
            hits[hid] += w
    scored = sorted(((w / total, hid) for hid, w in hits.items()), reverse=True)
    strong = sum(1 for sc, _ in scored if sc >= STRONG)
    out = [(hid, sc) for sc, hid in scored[:TOP_HADITH] if classify(sc)]
    return out, strong >= AMBIGUOUS_AT


def match_quran(segment_key: str, ayah_sh: dict[tuple[int, int], set[str]]):
    """Propose ayah ranges for one ﴿ ﴾ passage.

    An ayah is an *anchor* when the passage contains most of it (full quote)
    or it contains most of the passage (partial quote). Adjacent ayahs with
    at least half their 4-grams in the passage join the run, which tolerates
    Uthmani vs standard spelling. Score = share of the passage explained.
    """
    seg = shingles(segment_key)
    if len(seg) < 6:
        return []
    anchors, neighbours = set(), set()
    for k, sh in ayah_sh.items():
        if len(sh) < 3:
            continue
        common = len(sh & seg)
        if not common:
            continue
        a_in_s, s_in_a = common / len(sh), common / len(seg)
        if a_in_s >= AYAH_MIN_COVERAGE or s_in_a >= AYAH_MIN_COVERAGE:
            anchors.add(k)
        elif a_in_s >= 0.5:
            neighbours.add(k)
    results = []
    for run in consecutive_runs(list(anchors | neighbours)):
        if not any(k in anchors for k in run):
            continue
        union = set().union(*(ayah_sh[k] for k in run))
        score = len(seg & union) / len(seg)
        # Extend to an adjacent, partially quoted ayah when it explains
        # clearly more of the passage (e.g. a quote starting mid-ayah).
        for edge in ((run[0][0], run[0][1] - 1), (run[-1][0], run[-1][1] + 1)):
            if edge in ayah_sh:
                gain = len(seg & (union | ayah_sh[edge])) / len(seg) - score
                if gain >= 0.15:
                    run = sorted(run + [edge])
                    union |= ayah_sh[edge]
                    score += gain
        s, a0, a1 = run[0][0], run[0][1], run[-1][1]
        results.append((f"{s}:{a0}" if a0 == a1 else f"{s}:{a0}-{a1}", score))
    results.sort(key=lambda r: -r[1])
    return [r for r in results[:2] if classify(r[1])]


def run_matching(hisn, hadith, ayahs):
    index: dict[str, set[int]] = defaultdict(set)
    by_id = {h["id"]: h for h in hadith}
    for h in hadith:
        sh = shingles(comparison_form(h["text"]))
        for g in sh:
            index[g].add(h["id"])
    ayah_sh = {(x["s"], x["a"]): shingles(comparison_form(x["text"])) for x in ayahs}
    n_docs = len(hadith)
    idf = {g: math.log((n_docs + 1) / (len(ids) + 0.5)) for g, ids in index.items()}

    rows, report = [], []
    for item in hisn:
        text = item["text"]
        segments = QURAN_SEGMENT.findall(text)
        non_quran = QURAN_SEGMENT.sub(" ", text)
        hkey = comparison_form(non_quran)
        hcands, ambiguous = match_hadith(hkey, index, idf) if len(hkey) >= 12 else ([], False)
        qcands = []
        for seg in segments:
            qcands.extend(match_quran(comparison_form(seg), ayah_sh))
        entry = {"category_id": item["category_id"], "item_id": item["item_id"],
                 "category_title": item["category_title"],
                 "quran_segments": len(segments), "ambiguous_short_text": ambiguous,
                 "hadeethenc": [], "quran": []}
        for rank, (hid, sc) in enumerate(hcands, 1):
            h = by_id[hid]
            entry["hadeethenc"].append({"hadith_id": hid, "score": round(sc, 4), "class": classify(sc),
                                        "attribution": h["attribution"], "grade": h["grade"],
                                        "source_reference": h["source_reference"], "title": h["title"]})
            rows.append((item["category_id"], item["item_id"], "hadeethenc", HADEETHENC_EDITION,
                         str(hid), rank, round(sc, 4), classify(sc)))
        for rank, (tid, sc) in enumerate(qcands, 1):
            entry["quran"].append({"ayahs": tid, "score": round(sc, 4), "class": classify(sc)})
            rows.append((item["category_id"], item["item_id"], "quran", QURAN_EDITION,
                         tid, rank, round(sc, 4), classify(sc)))
        report.append(entry)
    return rows, report


def summarise(report) -> dict:
    def best(e):
        scores = [c["score"] for c in e["hadeethenc"] + e["quran"]]
        return classify(max(scores)) if scores else None
    by = Counter(best(e) or "none" for e in report)
    post = [e for e in report if "بعد السلام من الصلاة" in e["category_title"]]
    morning = [e for e in report if "الصباح والمساء" in e["category_title"]]
    return {
        "items": len(report),
        "best_match": dict(by),
        "items_with_quran_segments": sum(1 for e in report if e["quran_segments"]),
        "quran_segments_matched": sum(1 for e in report if e["quran"]),
        "ambiguous_short_text": sum(1 for e in report if e["ambiguous_short_text"]),
        "post_prayer": {"items": len(post), "best_match": dict(Counter(best(e) or "none" for e in post))},
        "morning_evening": {"items": len(morning), "best_match": dict(Counter(best(e) or "none" for e in morning))},
    }


def write_db(args, rows):
    with tempfile.TemporaryDirectory() as tmp:
        csv_path = Path(tmp) / "candidates.csv"
        with csv_path.open("w", newline="", encoding="utf-8") as fh:
            csv.writer(fh).writerows(rows)
        sql = f"""
BEGIN;
CREATE TEMP TABLE cand_in (hisn_category_id int, hisn_item_id int, target_kind text,
    target_edition_id text, target_id text, candidate_rank smallint, score numeric(5,4), match_class text);
\\copy cand_in FROM '{csv_path.as_posix()}' WITH (FORMAT csv)
DELETE FROM content.adhkar_reference_candidates
 WHERE hisn_edition_id = '{HISN_EDITION}' AND status = 'proposed' AND method = '{METHOD}';
INSERT INTO content.adhkar_reference_candidates
    (hisn_edition_id, hisn_category_id, hisn_item_id, target_kind, target_edition_id, target_id,
     candidate_rank, score, match_class, method, method_version)
SELECT '{HISN_EDITION}', hisn_category_id, hisn_item_id, target_kind, target_edition_id, target_id,
       candidate_rank, score, match_class, '{METHOD}', '{METHOD_VERSION}' FROM cand_in
ON CONFLICT DO NOTHING;
COMMIT;
"""
        script = Path(tmp) / "load.sql"
        script.write_text(sql, encoding="utf-8")
        subprocess.run(["psql", "-h", args.host, "-p", args.port, "-U", args.user, "-d", args.dbname,
                        "-q", "-v", "ON_ERROR_STOP=1", "-f", str(script)], check=True)


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--host", default="/tmp")
    p.add_argument("--port", default="55432")
    p.add_argument("--user", default="tazkeer_local")
    p.add_argument("--dbname", default="tazkeer_content")
    p.add_argument("--dry-run", action="store_true")
    args = p.parse_args()

    hisn, hadith, ayahs = load(args)
    rows, report = run_matching(hisn, hadith, ayahs)
    summary = summarise(report)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps({"method": METHOD, "method_version": METHOD_VERSION,
                                  "status": "proposed — scholarly reviewer must confirm each link",
                                  "summary": summary, "items": report},
                                 ensure_ascii=False, indent=1), encoding="utf-8")
    if not args.dry_run:
        write_db(args, rows)
    print(json.dumps(summary, ensure_ascii=False, indent=1))
    print(f"candidate rows: {len(rows)}; report: {REPORT.relative_to(ROOT)}"
          + (" (dry run, DB unchanged)" if args.dry_run else ""), file=sys.stderr)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Export religious content for the website's private review build.

Writes only to git-ignored folders:
  web/content/quran/            manifest.json, surahs.json, surah/001.json ... 114.json
  web/public/content/fonts/     AmiriQuran.ttf, Amiri-Regular.ttf (adhkar, hadith and names text), OFL.txt

Rules (AGENTS.md section 3):
  - Quran text is copied verbatim from the database (Tanzil Uthmani 1.1).
    Every ayah is compared byte for byte with the original Tanzil XML; any
    difference stops the export before anything is written.
  - The basmala shown above a surah is Tanzil's own `bismillah` attribute.
  - No normalisation, trimming or other change is applied to any text.
  - The Tanzil copyright block is copied verbatim into every output file.
"""
import hashlib
import json
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "content/imports/tazkeer-source-pack-2026-12-08/raw"
TANZIL_XML = RAW / "tanzil/quran-uthmani-v1.1.xml"
AMIRI_DIR = RAW / "amiri/extracted/Amiri-1.003"
OUT = ROOT / "web/content/quran"
FONT_OUT = ROOT / "web/public/content/fonts"
TEXT_EDITION = "tanzil-ar-uthmani-v11"
META_EDITION = "tanzil-quran-metadata-v10"
PSQL = ["psql", "-h", "/tmp", "-p", "55432", "-U", "tazkeer_local", "-d", "tazkeer_content", "-X", "-A", "-t"]


def query_json(sql: str):
    out = subprocess.run(PSQL + ["-c", f"select coalesce(json_agg(row_), '[]'::json) from ({sql}) row_"], check=True, capture_output=True, text=True)
    return json.loads(out.stdout)


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def tanzil_notice(raw: str) -> str:
    match = re.search(r"<!--\n(.*?)-->", raw, re.S)
    if not match:
        sys.exit("Tanzil copyright block not found")
    return match.group(1)


def main() -> None:
    raw_xml = TANZIL_XML.read_text(encoding="utf-8")
    notice = tanzil_notice(raw_xml)
    tree = ET.fromstring(raw_xml)
    xml_text: dict[tuple[int, int], str] = {}
    bismillah: dict[int, str] = {}
    for sura in tree.iter("sura"):
        s = int(sura.get("index"))
        for aya in sura.iter("aya"):
            a = int(aya.get("index"))
            xml_text[(s, a)] = aya.get("text")
            if aya.get("bismillah") is not None:
                bismillah[s] = aya.get("bismillah")

    ayahs = query_json(
        f"select surah_number s, ayah_number a, global_ayah_number g, canonical_text t from content.quran_ayahs "
        f"where edition_id = '{TEXT_EDITION}' order by surah_number, ayah_number"
    )
    surahs = query_json(
        f"select surah_number n, arabic_name ar, transliterated_name tr, english_name en, ayah_count c, revelation_type r "
        f"from content.quran_surahs where edition_id = '{TEXT_EDITION}' order by surah_number"
    )
    juz = query_json(
        f"select division_number j, surah_number s, ayah_number a from content.quran_divisions "
        f"where edition_id = '{META_EDITION}' and division_type = 'juz' order by division_number"
    )
    pages = query_json(
        f"select division_number p, surah_number s, ayah_number a from content.quran_divisions "
        f"where edition_id = '{META_EDITION}' and division_type = 'page' order by division_number"
    )
    sajdas = query_json(
        f"select surah_number s, ayah_number a, sajda_type k from content.quran_sajdas where edition_id = '{META_EDITION}' order by sajda_number"
    )
    source = query_json("select display_name, source_url, licence_name, licence_url, attribution_text from content.content_sources where source_id = 'tanzil'")[0]
    edition = query_json(f"select edition_id, source_version, source_url, source_terms_status, scholarly_status from content.content_editions where edition_id = '{TEXT_EDITION}'")[0]

    # Verification before writing anything.
    problems = []
    if len(ayahs) != 6236 or len(surahs) != 114:
        problems.append(f"counts: {len(ayahs)} ayahs, {len(surahs)} surahs")
    if len(xml_text) != len(ayahs):
        problems.append(f"xml has {len(xml_text)} ayahs")
    for row in ayahs:
        if xml_text.get((row["s"], row["a"])) != row["t"]:
            problems.append(f"{row['s']}:{row['a']} differs from Tanzil XML")
    for s in surahs:
        if sum(1 for r in ayahs if r["s"] == s["n"]) != s["c"]:
            problems.append(f"surah {s['n']} ayah count mismatch")
    if [x["p"] for x in pages] != list(range(1, 605)) or (pages[0]["s"], pages[0]["a"]) != (1, 1):
        problems.append("page divisions are not 1-604 starting at 1:1")
    expected_bismillah = {n for n in range(2, 115) if n != 9}
    if set(bismillah) != expected_bismillah:
        problems.append("bismillah attributes are not on surahs 2-114 except 9")
    if problems:
        sys.exit("Export stopped, nothing written:\n  " + "\n  ".join(problems[:20]))

    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "surah").mkdir(parents=True)
    files: dict[str, str] = {}

    def write(rel: str, obj) -> None:
        data = (json.dumps(obj, ensure_ascii=False, indent=None, separators=(",", ":")) + "\n").encode("utf-8")
        (OUT / rel).write_bytes(data)
        files[rel] = sha256(data)

    # Madani page number of every ayah, from the page start points.
    page_of: dict[tuple[int, int], int] = {}
    starts = {(x["s"], x["a"]): x["p"] for x in pages}
    current = 0
    for r in ayahs:
        current = starts.get((r["s"], r["a"]), current)
        page_of[(r["s"], r["a"])] = current
    sajda_by_ayah = {(x["s"], x["a"]): x["k"] for x in sajdas}
    juz_start = {(x["s"], x["a"]): x["j"] for x in juz}
    for s in surahs:
        n = s["n"]
        rows = [r for r in ayahs if r["s"] == n]
        write(f"surah/{n:03d}.json", {
            "notice": notice,
            "edition": TEXT_EDITION,
            "surah": n,
            "bismillah": bismillah.get(n),
            "ayahs": [
                {"n": r["a"], "g": r["g"], "p": page_of[(n, r["a"])], "text": r["t"], **({"juzStart": juz_start[(n, r["a"])]} if (n, r["a"]) in juz_start else {}), **({"sajda": sajda_by_ayah[(n, r["a"])]} if (n, r["a"]) in sajda_by_ayah else {})}
                for r in rows
            ],
        })
    first_juz = {}
    for x in juz:
        first_juz.setdefault(x["s"], x["j"])
    write("pages.json", {"notice": notice, "pages": [{"p": x["p"], "s": x["s"], "a": x["a"]} for x in pages]})
    write("surahs.json", {
        "notice": notice,
        "surahs": [
            {"n": s["n"], "ar": s["ar"], "tr": s["tr"], "en": s["en"], "ayahs": s["c"], "type": s["r"]}
            for s in surahs
        ],
    })

    text_digest = sha256("\n".join(r["t"] for r in ayahs).encode("utf-8"))
    manifest = {
        "release": "web-review",
        "exportedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "quran": {
            "edition": edition,
            "metadataEdition": META_EDITION,
            "source": source,
            "notice": notice,
            "ayahCount": len(ayahs),
            "textSha256": text_digest,
            "tanzilXmlSha256": sha256(TANZIL_XML.read_bytes()),
            "verifiedAgainstTanzilXml": True,
        },
        "font": {"file": "AmiriQuran.ttf", "version": "Amiri 1.003", "licence": "SIL Open Font License 1.1", "sha256": sha256((AMIRI_DIR / "AmiriQuran.ttf").read_bytes())},
        "textFont": {"file": "Amiri-Regular.ttf", "version": "Amiri 1.003", "licence": "SIL Open Font License 1.1", "sha256": sha256((AMIRI_DIR / "Amiri-Regular.ttf").read_bytes())},
        "files": files,
    }
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    FONT_OUT.mkdir(parents=True, exist_ok=True)
    shutil.copy2(AMIRI_DIR / "AmiriQuran.ttf", FONT_OUT / "AmiriQuran.ttf")
    shutil.copy2(AMIRI_DIR / "Amiri-Regular.ttf", FONT_OUT / "Amiri-Regular.ttf")
    shutil.copy2(AMIRI_DIR / "OFL.txt", FONT_OUT / "AmiriQuran-OFL.txt")
    print(f"Verified {len(ayahs)} ayahs against Tanzil XML; wrote {len(files)} files to {OUT.relative_to(ROOT)}")
    print(f"text sha256 {text_digest}")


if __name__ == "__main__":
    main()

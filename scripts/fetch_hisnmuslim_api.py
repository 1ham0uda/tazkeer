#!/usr/bin/env python3
"""Fetch every hisnmuslim.com API category file listed in the language indexes.

Development-only acquisition step recorded by ADR 0002
(docs/decisions/0002-owner-local-import-blocked-datasets.md): the provider
publishes no licence or terms, so everything fetched here stays inside the
git-ignored import pack and must not be redistributed.

The two index files (husn_ar.json / husn_en.json) only list categories; each
category's actual adhkar text lives in a separate JSON file. This script
downloads those files over https (falling back to the http URL the index
prints), stores them under raw/hisnmuslim/<lang>/<ID>.json, and writes
hisnmuslim-files-manifest.json with a SHA-256 per file. Re-running keeps
already-fetched files and refreshes the manifest, so the step is idempotent.
"""

from __future__ import annotations

import hashlib
import json
import pathlib
import ssl
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW = ROOT / "content/imports/tazkeer-owner-override-dev-2026-12-08/raw"
OUT = RAW / "hisnmuslim"
INDEX_FILES = {"ar": RAW / "husn_ar.json", "en": RAW / "husn_en.json"}
TIMEOUT = 60
CONTEXT = ssl.create_default_context()


def sha256(path: pathlib.Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def load_index(path: pathlib.Path) -> list[dict]:
    # The provider serves a UTF-8 BOM; utf-8-sig strips it without touching content.
    data = json.loads(path.read_text(encoding="utf-8-sig"))
    return next(iter(data.values()))


def fetch(url: str, dest: pathlib.Path) -> str:
    """Return the URL actually used. Existing files are kept as-is."""
    if dest.is_file() and dest.stat().st_size > 0:
        return "cached"
    last_error = None
    for candidate in (url.replace("http://", "https://", 1), url):
        try:
            request = urllib.request.Request(candidate, headers={"User-Agent": "tazkeer-dev-import/1.0"})
            with urllib.request.urlopen(request, timeout=TIMEOUT, context=CONTEXT) as response:
                body = response.read()
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(body)
            return candidate
        except Exception as error:  # noqa: BLE001 - reported to the manifest below
            last_error = error
    raise RuntimeError(f"failed to fetch {url}: {last_error}")


def main() -> None:
    entries = []
    for language, index_path in INDEX_FILES.items():
        for item in load_index(index_path):
            category_id = int(item["ID"])
            dest = OUT / language / f"{category_id}.json"
            used_url = fetch(item["TEXT"], dest)
            entries.append({
                "language": language,
                "category_id": category_id,
                "title": item.get("TITLE"),
                "declared_url": item["TEXT"],
                "fetched_url": used_url,
                "relative_path": dest.relative_to(RAW).as_posix(),
                "byte_count": dest.stat().st_size,
                "sha256": sha256(dest),
            })
    manifest = {
        "manifest": "hisnmuslim-api-files",
        "provider": "hisnmuslim.com (no licence or terms published)",
        "rights_status": "blocked_pending_written_permission",
        "file_count": len(entries),
        "files": entries,
    }
    (RAW / "hisnmuslim-files-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"fetched_files": len(entries),
                      "ar": sum(1 for e in entries if e["language"] == "ar"),
                      "en": sum(1 for e in entries if e["language"] == "en")}, indent=2))


if __name__ == "__main__":
    main()

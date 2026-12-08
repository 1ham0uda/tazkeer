# Initial Content Import and Database

**Status:** Local development snapshot imported; not a production release
**Prepared:** 8 December 2026
**Database:** PostgreSQL 16, local development instance `tazkeer_content`
**Schema:** `database/postgres/migrations/001_content_catalog.sql`

## 1. What was loaded

The first source pack is stored in the local PostgreSQL development database. The imported editions retain source IDs, language, source version, provenance, API/download URL, attribution requirements, source-file hashes, and development/review states. The original provider files are preserved under the ignored directory `content/imports/tazkeer-source-pack-2026-12-08/`; religious data files are not committed to Git.

| Edition | Source/version | Imported records | API or update path |
|---|---|---:|---|
| Quran Arabic Uthmani, Hafs | Tanzil text v1.1 | 114 surahs, 6,236 ayahs | No runtime API; check Tanzil text update notices before releases |
| Quran navigation metadata | Tanzil metadata v1.0 | 114 surahs, 1,437 division markers, 15 sajda markers | No runtime API; versioned source file |
| English Quran translation | QuranEnc, Rowwad Translation Center v1.0.21 | 6,236 ayah translations | QuranEnc API exists; the imported source was its downloadable SQLite edition |
| Arabic tafsir | QuranEnc, At-Tafsir Al-Muyassar v1.0.1 | 6,236 ayah tafsir records | Retrieved using the documented per-surah QuranEnc API; only the tafsir, footnotes, and identifiers were retained from each response |
| Arabic hadith / supplication encyclopedia | HadeethEnc Arabic snapshot, retrieved 8 Dec 2026 | 3,582 entries, 493 categories, 4,896 category links | Provider API exists; imported official SQLite download. Terms require retaining version details and updating to the latest release |
| English hadith / supplication encyclopedia | HadeethEnc English snapshot, retrieved 8 Dec 2026 | 2,328 entries, 452 categories, 3,160 category links | Provider API exists; imported official SQLite download. Terms require retaining version details and updating to the latest release |
| Global city selector data | GeoNames `cities1000`, source extract dated 8 Dec 2026 | 252 GeoNames country/territory records, 172,351 populated-place records | Daily download or GeoNames API exists; this import uses the self-hostable CC BY 4.0 extract |

The HadeethEnc category bridge marks the source's morning/evening, general, home, bathroom, mosque, hardship, and other-occasion remembrance categories as `adhkar`. Its “dhikr during prayer” category remains mapped to `prayer_learning`, not to post-prayer remembrances. Category names and source classifications are preserved.

## 2. APIs and self-hosting

QuranEnc's documented API was used to fetch the 114 surahs of At-Tafsir Al-Muyassar. The source responses also carried Quran Arabic; that field was not retained in the tafsir snapshot. The Arabic Quran text comes from the selected Tanzil edition. QuranEnc's SQLite download was used for the English Rowwad translation.

HadeethEnc also offers an API, but the import uses its downloadable Arabic and English SQLite snapshots. The API endpoints are recorded with the source editions so a later refresh can use the provider's current data. No third-party API is a runtime dependency in this database snapshot.

## 3. Database structure

The PostgreSQL migration separates source and edition records from content. It includes:

- A source registry and versioned edition/release/artifact records, including per-file SHA-256 values.
- Quran surahs, canonical ayah text, page/juz/hizb/ruku/manzil/sajda navigation metadata, translation records, and tafsir records.
- HadeethEnc source categories, entries, category memberships, and feature/category mappings. Original provider fields are kept in `source_payload` as well as queryable columns.
- GeoNames countries and places, including Arabic/English alternate names, coordinates, population and timezone ID.
- Read views for Quran reading and source-category adhkar, with source editions and review state available to future API/admin modules.

The source data remains tagged `development_staging`. Scholarly status is `not_started`; the import does not represent an independent scholarly sign-off. Source text is not rewritten or Unicode-normalized. The Tanzil text fields, QuranEnc translation strings, and tafsir strings were compared after import to the selected source strings.

## 4. Integrity checks performed

- `python3 -m py_compile scripts/import_initial_content.py` completed successfully.
- Both HadeethEnc ZIP archives passed `unzip -t`.
- Source SQLite `PRAGMA integrity_check` returned `ok` for QuranEnc and both HadeethEnc databases.
- Quran source count is 114 surahs and 6,236 ayahs; translation and tafsir each contain 6,236 records.
- Imported Quran, translation, and tafsir string fields exactly matched the source fields selected for import. All verse keys align; no Quran verse is missing either selected translation or selected tafsir record.
- HadeethEnc contains 3,582 Arabic and 2,328 English records, with no orphaned category links in PostgreSQL.
- GeoNames contains 172,351 place records and 252 country/territory records; all place country references resolve. This extract includes places above the source's population/administrative-seat threshold, not every village or address, and its country-code set is not a product-defined list of sovereign countries.
- PostgreSQL foreign-key and table constraints accepted the import. The full count and key checks are recorded in `content/imports/tazkeer-source-pack-2026-12-08/import-report.json`.

These checks establish file/database structure and preservation of selected source fields. They do not prove every religious reference, interpretation, translation choice, or regional calculation has been independently verified.

## 5. Items not included in this snapshot

- No Quran recitation recordings were imported. EveryAyah and other recording libraries still need recording-specific rights for server hosting, public web use, streaming and offline distribution.
- OpenDua was researched but not imported as a complete text package: its CC BY 4.0 licence covers its English translation, transliteration, editorial metadata, structure and separately licensed recordings, while explicitly excluding the underlying Quran, hadith and supplication text. A future integration must source each underlying Arabic item separately.
- The current HadeethEnc categories do not provide a separately identified post-prayer adhkar collection in this import. “During prayer” is kept separate.
- No additional Quran translations, tafsir works, Quran font, mosque locations, Hijri sighting feed, Allah's Names collection, zakat/fasting/qada methodology, or learning-guide corpus was imported. Several of these are calculation or reviewed-content work rather than a generic open-data download.
- No Quran Foundation data/API was used because its sync and caching terms do not match a permanent self-hosted snapshot.

These missing items mean the full target MVP content catalogue is not yet populated. The database is ready for development of the imported Quran, selected adhkar categories, hadith encyclopedia, and city selection; feature areas still missing their sources need separate imports later.

## 6. Local runtime and deployment boundary

The development PostgreSQL cluster is stored under the ignored import directory and listens on a local Unix socket only. TCP port `55432` is not exposed. The database has **not** been deployed to the VPS, and no VPS containers, firewall, public route, or credentials were changed in this step. The project has a schema and reproducible loader, but the NestJS API/admin service that will serve this database to the web/mobile clients has not yet been created.

For a local re-import after restoring the staged files, run:

```bash
python3 scripts/import_initial_content.py \
  --host /tmp --port 55432 --user tazkeer_local \
  --dbname tazkeer_content --apply-schema
```

The database schema is a starting implementation for the proposed PostgreSQL backend. VPS deployment, backups, restore testing and the NestJS read APIs remain separate steps.

## Supplemental staged sources (8 December 2026)

Three supplemental sources were staged in the same ignored source pack: the DigitalKhatt fonts (two repositories), the hijridate Umm al-Qura table, and the quran-align timing data. They are pinned to exact commits or releases, and checksums and verification results are in `supplemental-sources-manifest.json`. They were **not** imported into PostgreSQL, because the current schema has no font, timing or calendar tables. Rights review and scholarly review are not started. For results and dispositions see `docs/13_DATA_COMPLETENESS_REGISTER.md` §7.7. No audio, hadith, adhkar or other religious text was added.

## Owner-override development import (8 December 2026)

The owner approved a full download and **local development import** of three datasets the source register marks Blocked, at the owner's responsibility: `docs/decisions/0002-owner-local-import-blocked-datasets.md`. This is scope-limited: local PostgreSQL only, `development_staging`, rights `blocked`, scholarly `not_started`. Nothing went to Git, the VPS, the API or the website.

| Piece | Path |
|---|---|
| Source pack (git-ignored) | `content/imports/tazkeer-owner-override-dev-2026-12-08/` (raw downloads, extracted files, `owner-override-manifest.json`, `import-report.json`) |
| Schema migration | `database/postgres/migrations/002_owner_override_dev_import.sql` |
| Import + verification script | `scripts/import_owner_override_content.py` |
| Hisn API fetcher (already run) | `scripts/fetch_hisnmuslim_api.py` |

Imported into `tazkeer_content`: Kutub al-Sittah (6 books, 336 chapters, 34,178 hadiths), Hisn al-Muslim Arabic and English (132 categories / 267 items each), and the Names-of-Allah explanation (99 names, 619 evidence rows). The script is idempotent, deletes only its own edition rows, compares every imported text field against the source files chunk by chunk, and fails on any mismatch; the final run passed all comparisons (34,178 + 534 + 99 + 619 rows). Provider defects (the `en/126.json` JSON syntax error, the `Text` key variant, missing English translations, the fractional chapter id 35.2) are recorded in the report and in `source_defect` columns — stored religious text is never normalized or repaired. Full findings: `docs/13_DATA_COMPLETENESS_REGISTER.md` §7.9.

## Website content export (8 December 2026)

`scripts/export_web_content.py` exports content for the website's **private review build** only:

- Quran text from the database (`tanzil-ar-uthmani-v11`) into git-ignored `web/content/quran/`: `manifest.json`, `surahs.json` and one file per surah.
- Before writing anything, it compares all 6,236 ayahs byte for byte with the original Tanzil XML and checks counts and basmala placement. Any difference stops the export.
- The basmala above surahs 2–114 (except 9) is Tanzil's own `bismillah` attribute; nothing is composed.
- Every output file carries the Tanzil copyright block verbatim. The manifest records each file's SHA-256 and the SHA-256 of the full text (`c787f300…` on 8 December 2026).
- The Amiri Quran 1.003 font and its OFL text are copied to git-ignored `web/public/content/fonts/`.
- `web/tests/quran-content.test.ts` re-checks the checksums whenever the export is present.

Translations, tafsir, adhkar and hadith are not exported yet.

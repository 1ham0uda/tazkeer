# ADR 0011: Owner decision to publish the QuranEnc English translation and tafsir

**Status:** Approved by the project owner on 8 December 2026. This is an owner decision. It is not a rights clearance and not a scholarly approval.

## Decision

The owner directed that the Quran translation and tafsir already imported be used on the website. Every provider is credited on the page where its content appears and in the sources page, which the owner has asked for.

| Edition | Content | Version |
|---|---|---|
| `quranenc-en-rowwad-v1` | English translation of the meanings, Rowwad Translation Center, with footnotes | 1.0.21 |
| `quranenc-ar-muyassar-v1` | Arabic tafsir, *al-Tafsir al-Muyassar* | 1.0.1 |

The source is QuranEnc, the Encyclopedia of the Noble Quran (https://quranenc.com).

## Terms followed (from `docs/03_RELIGIOUS_DATA_SOURCES.md`)

- **No changes.** The text is shown unchanged. `scripts/export_web_sections.py notes` compares every row with the downloaded QuranEnc SQLite file and API snapshot before it writes anything.
- **Attribution.** QuranEnc, the work and its exact version are named on every page that shows them.
- **Placement.** The translation is shown beside the Tanzil Arabic text, never in its place, and is labelled as a translation of the meanings.
- **Updates.** These are pinned versions. The project should check QuranEnc for newer versions and update.

## Still open

- **Rights.** QuranEnc's terms are recorded as conditional (`checked_conditional`). Written confirmation for public web display and indexing has not been requested.
- **Scholarly review.** `scholarly_status` stays `not_started`.

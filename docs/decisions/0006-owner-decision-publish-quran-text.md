# ADR 0006 — Owner decision: publish the Tanzil Quran text before named scholarly review

**Status:** Approved by the project owner on 8 December 2026 (owner decision; not a scholarly approval).
**Supersedes for this asset only:** the ADR 0005 gate “No religious text goes public before the named scholarly reviewer signs off”.

## Decision

The owner reviewed the Quran reader in the private review copy and stated that the content is “100% correct”, and directed that it be made public on `tazkeer.app`.

Scope: the Tanzil Uthmani 1.1 text (`tanzil-ar-uthmani-v11`), Tanzil metadata (surah names, juz, Madani page numbers), and the Amiri Quran 1.003 font, as exported by `scripts/export_web_content.py`.

## Facts recorded with this decision

- No scholarly reviewer has been named or has signed off. `content.content_editions.scholarly_status` for these editions stays `not_started`; this ADR is the owner's product decision, not a scholarly approval. An agent cannot record one (AGENTS.md §3).
- Rights: Tanzil's terms permit verbatim copies in websites with the source clearly indicated, a link to tanzil.net, and the copyright notice reproduced. The site shows all three on every Quran page. The text is checked byte for byte against the original Tanzil XML on every export.
- The human render review of Amiri Quran (ADR 0005) has not been done.
- Search indexing stays off for the whole site (`noindex`, `robots.txt`). Opening indexing is a separate decision.

## Still review-only

Translations and tafsir remain in the private review copy until a separate decision. Adhkar, hadith and Names of Allah were approved for publication in ADR 0009.

## Consequences

- The Quran folder of the export is included in the public build; other content folders are not.
- When a scholarly reviewer is named, they should review the Quran pages as published, including the font, ayah-number markers and juz labels.

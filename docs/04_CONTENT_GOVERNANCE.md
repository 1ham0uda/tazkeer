# Religious Content Governance and Verification Standard

**Status:** Mandatory proposed policy — approval required before content ingestion  
**Prepared:** 6 December 2026

## 1. Purpose

Religious content is a trust and safety-critical part of this product. A text being technically valid JSON or available in a public repository does not establish correctness, authenticity, context, or redistribution rights.

This policy defines how content is imported, checked, reviewed, approved, versioned, published, corrected, and withdrawn.

## 2. Non-negotiable rules

1. Never invent Quran, hadith, dua, adhkar, translation, tafsir, virtue, reward, grading, or religious ruling.
2. Never use generative AI to write, complete, paraphrase, “correct,” vocalise, grade, or infer religious text for production.
3. Never silently modify the canonical Arabic Quran source text.
4. Keep Quran text, translation, tafsir, hadith commentary, and app-authored instructions in separate data fields and visibly distinct UI regions.
5. A reference without an independently verified source is not sufficient for publication.
6. Do not use “Sahih,” “Hasan,” “Daif,” or similar labels unless the grading source and reference are recorded and checked.
7. A text may be scholarly acceptable but still legally blocked. Rights approval and scholarly approval are separate gates.
8. No content is promoted from draft to production by a developer or AI agent acting alone.
9. Mobile-app approval does not automatically approve public website display or search indexing. The exact channel, hosting model, caching, snippets, download behavior and correction/withdrawal reach must be reviewed per asset.

## 3. Content classes and review standards

| Content class | Required checks | Minimum release evidence |
|---|---|---|
| Quran Arabic | Exact match to selected authorised source, numbering, Uthmani marks, surah boundaries, display/rendering QA | Source/version/hash, licence notice, automated integrity report, reviewer sign-off for rendering pipeline |
| Quran translation | Publisher/translator/edition, rights, text integrity, consistency of verse alignment | Written permission or verified licence, attribution, edition metadata, qualified language review and appropriate scholarly review |
| Tafsir | Work, author, editor, edition, publisher, translator, context and rights | Rights clearance, complete bibliographic metadata, scholarly/content review |
| Hadith | Collection, book/chapter/number, narrator, text, edition, translation, grading source and grader | Collection-level rights clearance and hadith-aware reviewer approval; grading is attributed to its named source |
| Adhkar/dua | Exact Arabic wording, source/reference, repeat count, category, any claimed virtue, translation/transliteration rights | Item-level source and rights record; reviewer approval for wording and metadata |
| Recitation audio | Reciter, recording owner, recording edition, file checksum, permitted uses | Written licence or clearly applicable reuse terms covering hosting, streaming, downloads, commercial use and territories |
| Quran font / mushaf image | Exact asset, publisher, embedding, redistribution and modification rights | Archived licence/EULA, attribution where needed, display QA on supported devices |
| Prayer-time method | Formula and method parameters, timezone, location, school setting, comparison corpus | Versioned calculation profile, automated test report, reviewer-approved regional configuration |
| Hijri date/event | Calculation method versus official sighting authority | Clearly labelled calculated date plus official adjustment announcement record where applicable |

## 4. Review roles

- **Source curator:** identifies and imports source materials; cannot approve their own changes.
- **Rights reviewer:** checks the right to store, transform, bundle, serve and distribute each asset.
- **Scholarly reviewer:** checks religious wording, references, context, classification, and explanatory content within their competence.
- **Content publisher:** releases only items that pass both gates and automated checks.
- **Engineering owner:** maintains immutability, validation, versioning, audit logs and rollback.

For high-impact content classes, use two-person approval where feasible. Reviewers should declare relevant conflicts of interest and their review scope/qualifications.

## 5. Content lifecycle

```text
DISCOVERED
   ↓
SOURCE_CAPTURED
   ↓
RIGHTS_REVIEW ───────────────→ BLOCKED (if rights unclear/denied)
   ↓
INGESTED_AS_UNTRUSTED
   ↓
AUTOMATED_VALIDATION ────────→ REJECTED (if integrity checks fail)
   ↓
SCHOLARLY_REVIEW ────────────→ REVISION_REQUIRED / REJECTED
   ↓
APPROVED
   ↓
RELEASE_CANDIDATE
   ↓
PUBLISHED
   ↓
MONITORED / CORRECTED / WITHDRAWN
```

Each transition must store actor, timestamp, source version, old status, new status, and reason.

## 6. Quran integrity controls

- Keep an immutable source artefact and a separate application representation.
- Record the file hash before and after ingestion.
- Compare imported text against the source at the token/ayah level.
- Validate all 114 surahs and expected ayah counts against the exact selected edition.
- Verify basmala handling and whether it is included in the source's ayah model.
- Preserve Uthmani characters, diacritics, pause marks, sajdah marks and other source-specific symbols as provided.
- Do not apply blanket Unicode normalisation to canonical Quran text.
- Do not use spellcheckers, autocorrect, language-model rewrites, machine translation, or transliteration libraries to alter canonical text.
- Arabic and English UI localization may be translated as ordinary interface text, but religious-content translations must come from separately identified, licensed editions and pass their own review. Do not let the AI coding agent generate religious translations.
- UI rendering transformations must be presentation-only and must not change the stored content.
- Search indexing must retain a mapping to the exact canonical ayah and must not replace canonical text with normalised search text.
- If a mismatch is found, stop the release and investigate; do not patch the displayed string manually without correcting the source/import pipeline and documenting the review.

## 7. Hadith and adhkar controls

Each item should retain:

- Stable internal ID.
- Exact Arabic text and source edition.
- Collection/book/chapter/number or Quran reference as appropriate.
- Narrator where applicable.
- Grading value, if available.
- Named grading authority/source and exact reference.
- Translation/transliteration and their authors/rights.
- Repeat count and source for that count.
- Review state and reviewer notes.

Do not merge multiple gradings into one generic status. If reliable sources differ, represent the difference accurately or omit the grading label until the scholarly team determines an appropriate presentation.

## 8. Prayer-time verification controls

Prayer times are calculated values, not a fixed text dataset. The app must expose the selected method and adjustments.

For the Egypt launch profile:

- Start with the Egyptian method supplied by the selected audited calculation library, but do not assume the method alone reproduces every local published timetable.
- Build a benchmark covering multiple cities, dates, seasons, daylight-saving transitions if relevant, and edge cases.
- Compare against official Egyptian Survey Authority schedules for an agreed sample.
- Record any consistent offsets and obtain review before applying them.
- Keep Fajr, Isha, Asr, high-latitude rule, timezone, coordinates, and manual offsets independently configurable.
- Never silently change a user's settings when updating the app.
- Document calculation differences and explain that local authorities may publish adjustments.

Acceptance tolerance must be agreed before release. Do not choose a tolerance merely because the current implementation passes it.

## 9. Hijri calendar controls

- Distinguish a calculated calendar date from an official moon-sighting announcement.
- Each region can have a separate policy and official authority.
- For Egypt, store the Dar Al-Ifta announcement reference, date, publication timestamp and the effective Hijri month start.
- Admin corrections require a reason and audit history.
- Do not retroactively rewrite a previously published official announcement without preserving the old value and correction history.

## 10. Corrections and incident handling

A user or reviewer must be able to report a content issue with the item ID and optional description. The system must:

1. Create a ticket without automatically modifying the published item.
2. Classify severity: critical Quran text mismatch, incorrect religious reference, rights concern, translation issue, display-only defect, or general feedback.
3. Temporarily disable an item or module when continuing to display it could mislead users.
4. Assign a qualified reviewer and rights reviewer as applicable.
5. Record the investigation, source comparison, decision, and approved correction.
6. Publish a new content version and notify users where appropriate.
7. Preserve the previous version in the audit log, except where rights require deletion.

For a suspected Quran text integrity issue, pause the affected release/content item immediately while investigating.

## 11. Minimum admin workflow

The admin dashboard should support:

- Source and rights register.
- Data import job history.
- Draft content preview.
- Machine-generated integrity report (not machine-generated religious approval).
- Reviewer assignments and comments.
- Separate rights approval and scholarly approval states.
- Two-person publish approval for critical content types.
- Immutable content version, checksum and release manifest.
- Rollback/withdrawal with an audit record.
- Attributions and notices export.
- User issue reports and correction status.

The admin UI must not provide a generic free-text editor for changing approved Quran text. Any correction to a source-derived sacred text must follow source comparison and formal review.

## 12. AI policy

AI tools may assist with:

- Structuring metadata fields from already approved records, with human verification.
- Generating code, tests, import scripts and administrative UI.
- Detecting differences between versions and highlighting candidate issues.
- Translating product UI strings unrelated to religious content.

AI tools must not:

- Generate or reconstruct Quran/hadith/dua/adhkar content.
- Decide hadith authenticity or issue fatwas.
- Generate tafsir or religious explanations presented as authority.
- Change diacritics, spelling, numbering or references in religious text.
- Approve content or licences.
- Ingest restricted provider content into a model, embedding store, training set or evaluation set unless the provider expressly permits the exact use.

Any AI-assisted metadata change that could alter religious meaning requires human review by the appropriate reviewer.

## 13. Release checklist

Before a content release:

- [ ] Each asset has a stable source record.
- [ ] Exact rights model is cleared for the planned distribution path.
- [ ] If the asset is published on the public website or browser reader, web display, server/CDN hosting, indexing/snippets and browser-use permissions are separately cleared; search-cache and withdrawal implications are documented.
- [ ] Required attribution and notices are included.
- [ ] Content-specific scholarly review is approved.
- [ ] Source version and checksums are recorded.
- [ ] Automated integrity tests pass.
- [ ] Display QA is complete on Arabic and English layouts where applicable.
- [ ] Offline package and update behaviour are tested.
- [ ] Rollback and correction path are operational.
- [ ] Release notes identify changed content and any known limitation.

# ADR 0009: Owner decision to publish adhkar, hadith and Names of Allah on the website

**Status:** Approved by the project owner on 8 December 2026. This is an owner decision. It is not a rights clearance and not a scholarly approval.
**Builds on:** ADR 0003, which marked these editions `owner_override_publish`.
**Supersedes for these editions only:** ADR 0005's rule that no religious text goes public before the named scholarly reviewer signs off, and ADR 0006's "Still review-only" note.

## Decision

The owner approved the web content plan in `docs/15_WEB_CONTENT_PHASES_PLAN.md`, step 0, and directed that work start. These sections will appear on the public website, one phase at a time:

| Section | Editions | Export |
|---|---|---|
| Adhkar | `hisnmuslim-ar-snapshot-20261208` (Arabic), `hisnmuslim-en-snapshot-20261208` (English translation and transliteration) | `web/content/adhkar/` |
| Hadith | `kutub-sittah-hadith-json-70b83d6` (Arabic and English) | `web/content/hadith/` |
| Names of Allah | `names-of-allah-2dbe498` (Arabic) | `web/content/names/` |

`scripts/export_web_sections.py` produces the exports. Before writing anything, it compares every exported text field with the raw provider files.

## Display rules that are part of the decision

1. **Review note.** Every section names its source and says that scholarly review has not been completed.
2. **English translations.** They are shown labelled "translator not identified", always beside the Arabic and never in its place. The transliteration from the same source gets the same label.
3. **Hadith numbers.** The dataset numbers hadiths sequentially within each book, which is not the standard reference numbering. They are labelled "number in this edition".
4. **No gradings.** The dataset has no grading field, so no grade is shown. No grade is inferred, generated or taken from another source.
5. **Names of Allah.** Quranic evidence is displayed from the published Tanzil text and linked to the reader, never from the book's JSON. Eight evidence rows with no ayah reference are left out.
6. **Search indexing.** It stays off for the whole site, as before.
7. **Hadith search.** The server matches against a folded copy of the text, with diacritics removed and letter variants unified. The folded copy is used only for matching and is never displayed. Results quote a verbatim excerpt of the original. Queries are sent in a POST body, so they do not appear in URLs or proxy logs, and they are not stored or logged. A per-IP request count is kept in memory for at most an hour to limit abuse.
8. **Audio.** The `AUDIO` field in *Hisn al-Muslim* is not used, because recitation rights are a separate asset.

## Facts recorded with this decision

- **Rights.** No rights-holder permission is on record for any of these editions (ADR 0003). The decision carries the takedown risk that ADR 0003 describes.
- **Scholarly review.** `scholarly_status` stays `not_started` for all four editions. An agent cannot record a scholarly approval (AGENTS.md §3).
- **Known data limits, shown as they are.** These are not repaired in the text:
  - *Hisn al-Muslim* items carry no takhrij.
  - Three hadiths have no English text.
  - Repeat counts come from the source `REPEAT` field. In some items the Arabic text itself mentions a different count for one phrase. The counter follows `REPEAT` and the text is shown unchanged.

## Consequences

- The deploy script copies `web/content/{adhkar,hadith,names}` into the public build as each phase ships.
- If a rights holder objects, remove the section from every channel, set the edition to `retired`, and record it here and in ADR 0003.
- When a scholarly reviewer is named, they review the sections as published.

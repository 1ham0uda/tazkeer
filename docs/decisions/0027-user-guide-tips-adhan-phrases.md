# 0027 — User guide, feature tips and a phrase with each adhan

- **Status:** Approved by the project owner (15 December 2026: «نفذ», on the plan in `docs/19_USER_GUIDE_PLAN.md` with its recommendations)
- **Date:** 15 December 2026

## Decision

1. **Guide.** One source (`packages/core/src/guide/`) feeds the cards that open once per section, the "?" button on every page, the feature tips and the full guide (`/guide` on both surfaces). It holds usage instructions only, no religious text. What was shown is kept on the device and never sent.
2. **Pressing an ayah** anywhere opens its panel on the website, as in the app, and the panel has "Repeat to memorise".
3. **A phrase with each prayer's notification**, on the adhan screen, and under the next prayer on the website. A switch in the app's alert settings turns it off.

| Prayer | Excerpt from `kutub-sittah-hadith-json-70b83d6` (number in this edition) |
|---|---|
| Fajr | Sunan Ibn Majah 3683 |
| Dhuhr | Sahih al-Bukhari 5742, from the question to the closing quotation mark |
| Asr | Sahih al-Bukhari 561 |
| Maghrib | Sunan Ibn Majah 423, the whole sentence |
| Isha | Sahih Muslim 1386, its first clause |

The repository holds only the book, the number and the first and last words (`packages/core/src/alerts/phrases.ts`). The text is cut from the checked edition files when the site renders and when the app's packs are built; only line breaks become spaces. The English text is the edition's own.

## What this is not

- Not a scholarly approval. The choice of excerpts was the owner's on an engineer's proposal and has not been reviewed. The edition carries no grading and none is claimed. Ibn Majah 423 carries the compiler's remark that people differed over it.
- Not a rights clearance: the edition's status stays as in ADR 0009.

## Consequences

- The owner's first wordings were not used where the edition differs: no hadith was found for the Dhuhr sentence, "in congregation" is not in the Arabic of the Fajr hadith, and the Asr hadith first suggested is a warning (AGENTS.md §8 rules out fear as a motivator).
- iOS draws the full-screen alarm and shows its title only, so there the phrase is not shown. The Android alarm screen does not show it yet either; Android has not been tested.

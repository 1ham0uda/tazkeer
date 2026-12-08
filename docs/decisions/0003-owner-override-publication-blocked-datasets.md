# ADR 0003 — Owner override: publication of three datasets without rights-holder permission

**Status:** Owner decision recorded on 8 December 2026, at the owner's personal responsibility. This is **not** a rights clearance or a scholarly approval.
**Supersedes:** the "local development only" limit in ADR 0002, for the editions listed below.
**Database:** migration `003_owner_override_publication_status.sql` sets `source_terms_status = 'owner_override_publish'` and `development_status = 'pending_review'`.

## Editions affected

| Edition ID | Content | Origin | Rights-holder permission on record |
|---|---|---|---|
| `kutub-sittah-hadith-json-70b83d6` | Kutub al-Sittah, Arabic and English, 34,178 hadiths | AhmedBaset/hadith-json, which states it was scraped from Sunnah.com | **None** |
| `hisnmuslim-ar-snapshot-20261208`, `hisnmuslim-en-snapshot-20261208` | *Hisn al-Muslim*, 132 chapters, 267 items per language | hisnmuslim.com JSON (no licence published) | **None** |
| `names-of-allah-2dbe498` | Al-Qahtani, *Sharh Asma' Allah al-Husna*: 99 names, 619 evidence records | rn0x/Names_Of_Allah_Json (repository MIT; book content not covered) | **None** |

## Decision

The project owner instructed that these editions be marked for publication, stating it is the owner's decision and personal responsibility. The owner was informed before deciding, on the same date, of the following:

- Sunnah.com's published policy prohibits scraping and mass reproduction of entire books or collections. This text is quoted in ADR 0002.
- Both *Hisn al-Muslim* and the *Names of Allah* explanation are published books marked “all rights reserved”.
- `AGENTS.md` §3 says only designated rights reviewers can clear licences.
- Takedown risk applies to the app-store listings and to the public website.

## What this record does not change

- **Rights status is not `cleared`.** `owner_override_publish` is a separate value so that no gate or report can read it as a licence. If written permission arrives, replace it with the actual permission record in `docs/03_RELIGIOUS_DATA_SOURCES.md`.
- **Scholarly status stays `not_started`.** The owner did not approve, and could not by this record approve, the religious content itself.
- **Known data defects remain and must be resolved before display:**
  - Hadith numbers are sequential (1…N per book), not the standard reference numbering.
  - There are no hadith gradings.
  - *Hisn al-Muslim* items have no source/takhrij field.
  - The English translator is unknown.
  - Three hadiths have no English text.

## Consequences

- Publication carries legal and takedown risk for the website and the app-store listings, and the owner accepts that risk.
- If any rights holder objects, remove the content from every channel, set the edition to `retired`, and record the event here.
- Rights requests (`docs/13_DATA_COMPLETENESS_REGISTER.md` §7.5) remain the recommended way to replace this override with real permission.

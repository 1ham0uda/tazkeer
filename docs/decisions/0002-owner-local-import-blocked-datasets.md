# ADR 0002 — Owner override: local development import of three blocked datasets

**Status:** Approved by the project owner (8 December 2026) — **scope: local development import only**. The underlying content stays `Blocked` for production, public web, VPS, Git, and any distribution.
**Date:** 8 December 2026
**Evidence:** `docs/03_RELIGIOUS_DATA_SOURCES.md` (register rows for Kutub al-Sittah, Hisn al-Muslim, scraped hadith repos); `docs/13_DATA_COMPLETENESS_REGISTER.md` §7.4–§7.6; Sunnah.com reproduction policy at `https://sunnah.com/about#Reproduction` (read in a browser on 8 December 2026); owner instruction in the working session of 8 December 2026.

## Context

The owner asked for a full download and local import of three datasets that the source register already marks as blocked on 8 December 2026:

1. **Kutub al-Sittah** — via `AhmedBaset/hadith-json` (50,884 hadiths, 17 books, Arabic + English), which states that its data was scraped from Sunnah.com. Sunnah.com's own policy, verified in a browser on 8 December 2026, says: "We do not permit the scraping of our data, nor mass reproduction of entire books or collections on other websites… If you would like a snapshot of hadith data, consider using our API." The official API covers only part of the data and an offline dump is "not available yet".
2. **Hisn al-Muslim** — JSON from `hisnmuslim.com/api/` (Arabic and English), which publishes no licence, terms, or translator attribution; the author's site shows only "all rights reserved".
3. **Explanation of the Names of Allah** — `rn0x/Names_Of_Allah_Json` (repository MIT) whose content is al-Qahtani's published book *Sharh Asma' Allah al-Husna* (Safir Press, Riyadh); a repository licence does not cover the book.

When asked how to proceed, the owner chose: **"تنزيل كامل + استيراد محلي على مسؤوليتي"** (full download + local import at my responsibility), after being shown the conflict with `AGENTS.md` §3 and `docs/13` §7.6 and the warning that the import would remain `Blocked`.

## Decision

1. Download the three datasets **pinned to exact versions** (Git commit SHAs for repositories; exact file URLs for the hisnmuslim.com API) into the git-ignored path `content/imports/tazkeer-owner-override-dev-2026-12-08/`, with SHA-256 checksums and a manifest.
2. Import them into the **local development PostgreSQL instance only** (`tazkeer_content`, Unix socket/localhost, never deployed), each edition carrying `source_terms_status = 'blocked'`, `scholarly_status = 'not_started'`, `development_status = 'development_staging'`.
3. Record the provenance limits in the registry: scraped-from-Sunnah.com, unlicensed hisnmuslim.com JSON, and MIT-repo-but-book-content respectively. Engineering must **never** set `rights_review_status = cleared`; only a designated rights reviewer can.
4. Nothing from this import may be committed to Git, deployed to the VPS, served by an API, displayed on the public website, indexed, or bundled into an app release until the relevant written permission exists and the register rows change.

## Consequences

- Development and schema work can proceed on realistic structures (six-book corpus, adhkar with occasions/counts, names with evidence) instead of waiting for permissions.
- The repository now knowingly holds local copies of content whose redistribution is restricted. Mitigations: git-ignored path, `Blocked` status on every edition, manifest with source URLs, and this ADR.
- If a rights request is refused, the copy must be deleted and the database rows retired; the manifest records what to remove.
- HadeethEnc and the other previously imported sources are unaffected; this ADR does not change their status.

## Not decided here

- Any rights clearance or scholarly approval for these three sources (both remain separate human gates).
- Which exact Arabic editions and English translators will be requested from Sunnah.com/Darussalam (checklist stays `docs/13` §7.5).
- Whether any subset may ever be published, and through which channel (app, website, indexing) — each channel needs its own recorded permission.

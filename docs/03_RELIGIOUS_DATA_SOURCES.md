# Religious Data Sources and Rights Register

**Status:** Research register — no blanket content clearance is granted by this document  
**Checked:** 8 December 2026

**Owner:** Product owner + content rights reviewer + scholarly reviewer

## 1. Core rule

Do not import a dataset into production because it is available on GitHub, downloadable, labelled “open source,” or served by a free API.

For every content asset, verify separately:

1. **Source provenance:** where the exact text/audio/font/image came from.
2. **Rights:** who owns or controls it and what licence/permission applies to the asset itself.
3. **Redistribution:** whether bundling in a mobile app, storing on our VPS, serving to users, enabling offline downloads, and the project's non-profit use are permitted. Do not assume non-profit status removes copyright or redistribution restrictions.
4. **Attribution:** required wording, links, notices, and whether notices must travel with copies.
5. **Version:** release, date, checksum, and update process.
6. **Scholarly review:** exactness, references, context, and any grading/translation decisions.

Distribution channel is part of the rights question. Permission for mobile-app display, a private on-device copy, or a controlled provider API does not automatically permit public website display, public hosting/CDN caching, search-engine indexing, search-result snippets, browser downloads, or reuse in a browser reader. Record each intended use independently. Do not use indexing controls as a workaround for missing hosting/display permission.

A software repository licence does not necessarily cover the religious text, translation, audio, font, or book data inside it.

## 2. Status definitions

- **Candidate — likely usable subject to checks:** useful starting point, but the project must preserve licence conditions and validate the asset.
- **Restricted — use only under provider terms:** can be considered only with a documented integration and ongoing compliance process.
- **Blocked pending written permission:** do not bundle, rehost, or distribute until rights are confirmed.
- **Reference/benchmark only:** use to compare or verify, not as a production data feed without permission.
- **Not approved:** do not ship.

## 3. Source register

| Content | Candidate source | Current assessment | Proposed use | Required next action |
|---|---|---|---|---|
| Quran Arabic Uthmani text | Tanzil Project — https://tanzil.net | Candidate — likely usable verbatim under stated terms | Primary candidate for Arabic text in the offline reader | Preserve exact text; include required notice and Tanzil link; subscribe/check updates; record file version and hash; test no transformations |
| Quran structure metadata | Tanzil download resources — https://tanzil.net/download/ | Candidate — verify terms and keep notices | Surah/ayah metadata and navigation where included in downloaded package | Confirm each selected file is covered by the applicable notice; keep source metadata |
| Quran Arabic text, structure and selected Quran services | Quranpedia official API/dumps — https://api.quranpedia.net/dumps?lang=en | Candidate — verify exact file-level licence and current removal/update rules; API terms differ from versioned dump terms | Possible text/metadata/resource source, especially if its update and withdrawal workflow fits the self-hosted/offline model | Inspect manifest and each selected file's `LICENSE.md`, source/edition and checksum; implement update and copyright-removal deletion; include Quranpedia attribution/version when republishing data as a downloadable database; scholarly review each religious resource. See `docs/11_OPEN_SOURCE_SOURCE_RESEARCH.md` |
| Quran translations | Edition-specific publishers/authors; possible catalogue mirrors such as https://github.com/fawazahmed0/quran-api | Not approved as a blanket source; rights vary per translation | Add only named editions after rights review | Contact rights holder or verify explicit redistribution licence for each edition; preserve author/publisher attribution; get scholarly review |
| Quran translations — named editions | QuranEnc — https://quranenc.com/en/home | Candidate — conditional, per named translation and published terms; not a blanket licence for other asset types | Possible translation editions with source/version metadata | Confirm exact edition and permission for VPS hosting, public web display/indexing, mobile offline bundle and downloads; do not modify text; preserve publisher/source/version; follow update and note rules |
| Quran Foundation API/content | https://api-docs.quran.foundation/ and https://api-docs.quran.com/legal/developer-terms/ | Restricted — provider terms apply; terms last updated 20 Nov 2026 | Optional integration for resources not otherwise licensed | Obtain developer access; use Content Sync for eligible offline copies; meet at-least-every-7-days sync when connectivity permits; obey storage, display, attribution, and audio conditions; do not treat API content as a freely redistributable data dump |
| Quran tafsir | Named work/publisher/edition; Quran Foundation may provide resources under its terms | Blocked until edition rights and scholarly scope are clear | Later phase only | Identify exact work, editor, translation, publisher and permitted digital redistribution; review content context and presentation |
| Quran resource discovery | Quranic Universal Library (QUL) — https://qul.tarteel.ai/faq | Discovery catalogue only; each resource has its own licence; no QUL API currently | Identify candidate scripts, fonts, translations, recitations, tafsir and layouts | Open the exact resource record and verify creator, licence, attribution, version, redistribution and scholarly/edition suitability; never infer platform-wide clearance |
| Quran morphology and syntax annotations | Quranic Arabic Corpus — https://corpus.quran.com/download/ | Candidate — GPL terms and explicit verbatim/no-change notice; legal review needed for planned distribution | Possible linguistic/search annotations, not Quran text or tafsir | Preserve file unchanged and include its notice/link; assess GPL implications and update process; review annotation accuracy and ensure it cannot alter canonical source text |
| Quran text, simple-clean (search index only) | Tanzil Simple Clean 1.1 — https://tanzil.net/download/ | Downloaded 8 December 2026, SHA-256 `8cb1833df9cd0033…`. Licence stated in the file: CC BY 3.0, with verbatim copies only, source shown and a link to tanzil.net. | Used only to build the Quran search index, since the Uthmani spelling is hard to match against typed queries. Results always show the Uthmani text. The file's notice ships with the index. | Same Tanzil attribution as the Uthmani text; check for updates |
| Morning/evening adhkar | Seen-Arabic/Morning-And-Evening-Adhkar-DB — https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB | Reference/cross-check only (8 Dec 2026): v1.0.2 is morning/evening only; its README credits English/transliteration to hisnmuslim.com and sunnah.com and Arabic to *Hisn al-Muslim*, which the MIT licence cannot cover | Cross-check index, not a source edition | Clear the upstream *Hisn al-Muslim* edition and translation rights first (see the Hisn al-Muslim row); see `docs/13_DATA_COMPLETENESS_REGISTER.md` §7.4 |
| Other daily adhkar/dua | fitrahive/dua-dhikr — https://github.com/fitrahive/dua-dhikr | Reference only (8 Dec 2026): `dhikr-after-salah` has 13 entries in English/Indonesian, 3 without a reference; the Arabic edition and translator are not named | Index of candidate references for a reviewer, not a source edition | Do not import. Trace any useful reference to a separately cleared edition |
| Hisn al-Muslim (al-Qahtani) — book text, translations, hisnmuslim.com JSON | Author site https://www.binwahaf.com/; https://www.hisnmuslim.com/ | Blocked pending written permission (8 Dec 2026): author site shows only “all rights reserved”; hisnmuslim.com publishes JSON files with no licence/terms and names no translator. **Owner-override local dev import performed 8 Dec 2026 under ADR 0002** (local development database only; rights status remains blocked) **Owner override for publication recorded 8 Dec 2026 (ADR 0003, DB status `owner_override_publish`): published at the owner's personal responsibility with no rights-holder permission on record; not a rights clearance; scholarly review not started.** | Possible P0 morning/evening/post-prayer source if permission is granted | Identify the rights holder and request written permission per edition/translation and per use (see `docs/13_DATA_COMPLETENESS_REGISTER.md` §7.5 checklist); do not use the public JSON endpoint as a licence |
| Hisn al-Muslim structured adhkar and audio | OpenDua — https://opendua.org/ | Candidate — CC BY 4.0 applies to OpenDua-authored English, transliteration, editorial metadata, structure and separately licensed recordings; underlying religious texts are expressly excluded | Potential future source for English/transliteration/audio where the Arabic source text is independently cleared | Preserve required attribution and licence link. Match every Arabic item to a separately permitted source; do not assume OpenDua's licence covers the underlying dua text. |
| Combined attribution map | Ummah Library dataset attribution — https://github.com/UmmahLibrary/ummah-library/blob/main/packages/data/ATTRIBUTION.md | Useful secondary audit reference, not our licence grant | Use as a research checklist to identify per-dataset provenance and known exclusions | Independently verify every underlying source. Do not copy Ummah Library code or data without checking AGPL and data-specific terms |
| Hadith collections — owner scope: complete Kutub al-Sittah | Fawaz API references; Open-Hadith-Data / Islam Ware; Sunnah.com API | Blocked for bulk import pending exact-edition provenance and content rights. Repository/API code licences are not content licences; Sunnah.com reports only partial API coverage and no offline dump | Research and comparison only until rights are established | Cover Bukhari, Muslim, Abu Dawud, al-Tirmidhi, al-Nasa'i and Ibn Majah. Name Arabic editions and each English translator/edition; document numbering and grading provenance separately; obtain redistribution permission for VPS/web/index/offline use; then obtain scholarly approval. Do not scrape or mirror around these limits. |
| Selected hadith / translated hadith encyclopedia | HadeethEnc — https://hadeethenc.com/en/home | Candidate — its published terms permit republishing translated content under conditions; does not automatically settle rights for each Arabic base text, commentary or grading record | Possible curated, named subset; downloadable formats include SQLite/CSV/Excel | Confirm exact language/resource and whether Arabic base, explanations, grading, server/web/index/offline use are covered; preserve content unchanged, source/version metadata; notify provider about notes and update to latest version; scholar reviews each item |
| Hadith source and grading reference | Sunnah.com — https://sunnah.com | Reference candidate; do not assume unrestricted scraping or redistribution | Human research and cross-checking only until rights confirmed | Review current terms/API conditions and edition-level notices; contact rights holders if necessary; preserve named graders and differences |
| Quran recitations | EveryAyah — https://everyayah.com; Quran Foundation audio resources | Blocked pending recording-specific rights | Later phase; prefer direct licence agreements with reciters/rightsholders | Identify reciter, recording owner, source file, terms, territory, commercial use, streaming, offline downloads, rehosting and attribution permissions |
| Quran recitations — per-ayah, Al Quran Cloud | Islamic Network CDN — https://alquran.cloud/cdn, terms https://alquran.cloud/terms-and-conditions (checked 8 Dec 2026, last updated 13 Nov 2026) | Owner decision (ADR 0012), not a rights clearance. Terms allow streaming, embedding and download for personal and educational use; recitations remain the reciters' copyright; commercial products may be asked to remove them; the provider asks users to cache files | Six reciters copied to the Tazkeer server and played only from there (registry `data/recitations/reciters.json`; sha256, size and duration per file in each manifest on the server) | Rights reviewer: assess the terms and consider asking for written permission. Scholarly reviewer: confirm the riwaya and accuracy of each recording. Check offline downloads in the app separately. Add reciters only through `docs/recitations/README.md` |
| Audio timing/alignment data | Per-recording alignment/timing providers | Blocked until exact timing-file rights are confirmed independently of audio | Optional synchronized recitation | Record timing-file source/version/licence separately from each audio recording; confirm corrections and allowed caching/rehosting |
| Quran fonts | KFGQPC Uthmanic Hafs; Amiri Quran or another explicitly licensed font | Blocked until exact font licence is reviewed | Select the font only after page-rendering tests and rights review | Archive exact font and licence; verify app embedding, redistribution, modification, naming and commercial conditions; do not assume all fonts from a repository share one licence |
| Quran font candidate | Amiri Quran — https://github.com/aliftype/amiri; SIL OFL — https://openfontlicense.org/ | Candidate — verify. Staged 8 Dec 2026: release 1.003, OFL-1.1 with no Reserved Font Name; covers all 69 Tanzil v1.1 code points; HarfBuzz shapes all 6,236 ayahs with no missing glyph. Human render review pending (`docs/13` §7.10) | Possible Quran typography after rendering validation | Preserve licence and notices; check glyph coverage, app/web bundling, font naming and exact rendering against the selected Quran text; keep separate from UI-font clearance |
| Quran font candidate — DigitalKhatt | https://github.com/DigitalKhatt/oldmadinafont, https://github.com/DigitalKhatt/alshamiyafont | Staged 8 Dec 2026 (Old Madina, commit `a2230df`). OFL-1.1, no Reserved Font Name. **Missing U+06EA/U+06EB, used in Tanzil ayahs 11:41 and 12:11**, so it is blocked for exact display. The Al-Shamiya release v1.0.0 asset is actually Old Madina v0.1 | Possible Quran display font for web and mobile | Archive the exact commit and licence; check reserved font names; test rendering of the selected Tanzil text; scholarly review of displayed output |
| KFGQPC Uthmanic Hafs font and Quran developer files | Official: https://qurancomplex.gov.sa (developer pages returned 404 on 8 Dec 2026); unofficial GitHub mirrors | Blocked — mirrors state that all rights remain with the Complex, and official terms were not obtained | Possible font/page layout if permitted | Obtain the Complex's terms from the official site or directly; do not use the GitHub mirrors as a licence source |
| Scraped hadith datasets on GitHub | e.g. AhmedBaset/hadith-json, Jaguar16/open-hadith-data and their forks | Not approved — READMEs say the data was scraped from Sunnah.com. **Owner-override local dev import performed 8 Dec 2026 under ADR 0002** for hadith-json only (six collections, local development database only; rights status remains blocked) **Owner override for publication recorded 8 Dec 2026 (ADR 0003, DB status `owner_override_publish`): published at the owner's personal responsibility with no rights-holder permission on record; not a rights clearance; scholarly review not started.** | None; research reference for edition/grader names only | Do not import for any distribution channel. See `docs/13_DATA_COMPLETENESS_REGISTER.md` §7.6 and §7.9 |
| Names of Allah explanation (al-Qahtani) | rn0x/Names_Of_Allah_Json — https://github.com/rn0x/Names_Of_Allah_Json | Blocked pending publisher permission (8 Dec 2026): the MIT licence covers the repository only; the content is al-Qahtani's *Sharh Asma' Allah al-Husna* (Safir Press, Riyadh). **Owner-override local dev import performed 8 Dec 2026 under ADR 0002** (local development database only) **Owner override for publication recorded 8 Dec 2026 (ADR 0003, DB status `owner_override_publish`): published at the owner's personal responsibility with no rights-holder permission on record; not a rights clearance; scholarly review not started.** | Reference/research only until publisher permission is granted | Do not display or distribute. Quranic ayah display must join the Tanzil edition, never the book's JSON export. See `docs/13_DATA_COMPLETENESS_REGISTER.md` §7.6 and §7.9 |
| Word timing data | cpfair/quran-align (timing data CC BY 4.0) | Staged 8 Dec 2026 (release 2016-11-24). 12 of 13 files are valid with full 6,236-ayah coverage; the As-Sudais file is a crash log. Still tied to specific EveryAyah-style recordings whose audio is not cleared | Synchronised recitation after an audio recording is cleared | Use only with the exact matching cleared recording; record timing and audio rights separately |
| Umm al-Qura reference table | hijridate — https://github.com/dralshehri/hijridate (MIT, commit `f6f0f4f`) | Candidate — verify. Staged 8 Dec 2026; matches all 1,892 points in its official-source fixtures. ICU disagrees with 737 of them | Umm al-Qura month starts 1343–1500 AH for web and mobile, and as test vectors | Keep the MIT notice; reviewer decides which profiles use Umm al-Qura. It is not a moon-sighting record |
| Hijri date | Local calendar library (ICU `Intl` Islamic variants in browsers; Dart `hijri` 3.0.1, BSD-2-Clause, Umm al-Qura) plus official national sighting authority where relevant | Calculated dates are estimates; regional official dates may differ | Display calculated date with an explicit setting/label; support admin-published regional adjustment | For Egypt, use Dar al-Ifta announcements for official moon-sighting outcomes; define a controlled publishing process and keep prior dates auditable |
| Egypt prayer-time benchmark | Egyptian General Authority of Survey — https://www.esa.gov.eg/praytimes.aspx | Official reference page; no bulk API/redistribution permission established in this review | Validation benchmark for Egyptian cities/dates | Capture a controlled sample manually for QA or request written permission for automated/bulk use; do not scrape at scale or republish their tables without permission |
| Prayer-time calculation library | batoulapps/Adhan — https://github.com/batoulapps/Adhan; Dart port https://pub.dev/packages/adhan_dart | Candidate — verify. MIT. Checked 8 Dec 2026: adhan-js 4.4.6 (npm, 31 Aug 2026); `adhan_dart` 2.0.2 (pub.dev, 25 Nov 2026) is maintained by prayer-timetable, not batoulapps | Candidate local calculator: adhan-js as web reference, Dart port only after parity tests | Pin exact version; cross-implementation parity tests; validate each regional profile against a permitted local reference; library `Shared/Times` vectors are regression tests, not official benchmarks. See `docs/decisions/0001-local-prayer-and-hijri-calculation.md` |
| Prayer-time alternatives | PrayTimes — https://praytimes.org/docs/manual | Useful algorithm and method reference | Cross-check calculations and understand configurable angles/madhabs | Verify current code licence before copying implementation; use only as an independent calculation reference until licence is established |
| Global place names / city selector | GeoNames — https://www.geonames.org/export/ | Candidate — downloadable data under CC BY, with attribution; supplied “as is” without accuracy/completeness warranty | Self-hosted city search or manual place selection | Pin the exact extract, include required attribution, check current licence/terms and update cadence; do not infer official prayer profiles from place records |
| Timezone rules | IANA Time Zone Database — https://www.iana.org/time-zones; preferably OS/platform timezone database | Public-domain timezone data; ongoing updates matter | Correct local civil-time conversion for prayer calculations and calendars | Prefer maintained platform data where suitable; otherwise pin and track releases. Timezone data does not decide prayer calculation method or local religious date |
| Optional mosque discovery | OpenStreetMap — https://www.openstreetmap.org/copyright | Candidate — ODbL conditions, attribution and possible share-alike obligations; completeness varies | Optional map/list of mosque POIs, only if data freshness and self-hosting are solved | Review ODbL for the exact extract/derivative database and delivery model; document attribution and update/correction path; do not make public tile/Overpass services a production dependency |
| Historical Islamic book discovery | OpenITI — https://openiti.org/terms/ | Research corpus; licence varies and much content is CC BY-NC-SA or third-party | Find candidate bibliographic records/editions for later rights research | Do not ingest as a production corpus without record-level provenance, edition/right-holder check and legal review of share-alike/non-commercial conditions |

## 4. High-priority legal and operational findings

### 4.1 Tanzil Quran text

Tanzil's download terms permit copying and distribution of verbatim copies of the text, but do not permit changing the text. Use in an application requires clear source attribution and a link to Tanzil so users can follow updates.

Required controls:

- Keep the original downloaded file unchanged as the source artefact.
- Store a SHA-256 checksum and the exact download date/version.
- Do not normalise, strip, substitute, recompose, or silently repair characters in the canonical source file.
- Any display-specific processing must be reversible and tested against the original text; preserve an exact canonical layer.
- Include the required Tanzil notice and a user-accessible link to https://tanzil.net.
- Check the official updates channel before each content release.

Primary source: https://tanzil.net/pub/download/index.php?agree=true

### 4.2 Quran Foundation API

The current Developer Terms were last updated 20 November 2026. They allow display of provider content within the application under conditions, but content is not a general-purpose redistributable dataset. A developer-controlled backend may serve content inside the app under the terms; separately offering raw content as a dataset, API, feed, content pack, or download is not permitted.

For resources available through Content Sync:

- Content Sync is the permitted method for maintaining offline copies.
- Perform the next sync at least every seven days when connectivity permits and apply all changes.
- Backend and device copies are subject to the sync requirements.
- Do not create offline copies from ordinary API responses when a Content Sync resource exists.
- Do not use provider content to train, fine-tune, evaluate, or otherwise develop AI/ML models.
- Audio files have distinct rules: user-requested downloads may remain in the app's private storage on the end user's device under the terms, but files hosted on the developer's server are subject to a one-week limit and must not be rehosted as a permanent recording library.
- A Content Sync snapshot does not automatically grant permission to distribute a prepackaged app data bundle.

This is not compatible with the assumption that every Quran Foundation response can be permanently mirrored as an independent, redistributable VPS dataset. Use it only if the team is comfortable with the continuing terms and sync dependency.

Primary sources:
- https://api-docs.quran.com/legal/developer-terms/
- https://api-docs.quran.com/docs/tutorials/content-sync/getting-started/
- https://api-docs.quran.com/docs/tutorials/faq/

### 4.3 Hadith data

The fawazahmed0/hadith-api repository's Unlicense applies to the repository software, but that does not automatically resolve copyright or redistribution rights for each underlying collection, translation, editorial apparatus, or edition. A secondary attribution register in Ummah Library explicitly treats hadith data as per-collection and translation-specific.

Required controls:

- Track each collection and each language/edition independently. Arabic originals and English translations are separate assets with separate rights and review records.
- The English UI must not be treated as permission to use an English translation of Quran, hadith, tafsir, or adhkar. Clear every translation edition independently.
- Preserve exact source book, chapter, number, narrator (where relevant), edition and translator.
- Keep the grading source explicit; do not flatten contradictory scholarly gradings into one value.
- No AI-generated grading or automatic “authenticity” labels.
- Do not expose a dataset publicly or bundle it in the app until rights are confirmed.

References:
- https://github.com/fawazahmed0/hadith-api
- https://github.com/fawazahmed0/hadith-api/blob/1/LICENSE
- https://github.com/UmmahLibrary/ummah-library/blob/main/packages/data/ATTRIBUTION.md

### 4.4 Adhkar data

The candidate repositories state MIT licences, but the underlying book/source, translations, audio files and explanatory material may have separate rights. A permissive software/data repository licence is not a substitute for confirming the chain of rights.

A practical starting point is to inspect the Arabic-only or bilingual files from:
- https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB
- https://github.com/fitrahive/dua-dhikr

The content must be independently checked against an identified edition of Hisn al-Muslim or another approved source. Confirm exact Arabic, references, repeat counts and any stated virtue before publication.

### 4.5 Egypt Hijri calendar

Egypt's Dar Al-Ifta describes its lunar-month determination process as a country-wide moon-sighting process involving committees and an official announcement. A calculated Hijri date must therefore be labelled as calculated/estimated and must not be represented as Egypt's official date when the announcement is not yet available.

Reference: https://www.dar-alifta.org/en/service/lunar-months-moon-sighting

### 4.6 Egypt prayer times

The Egyptian General Authority of Survey states that its geodesy/calculation department is responsible for calculating the five daily prayer times. Its public page shows selected city/date schedules. It is appropriate as a QA reference, but no public bulk API or data-reuse licence was established in this review.

Reference: https://www.esa.gov.eg/praytimes.aspx

### 4.7 Adhan recordings (notification sound and in-app playback)

Status: **Candidate — verify, in the app by owner decision (10 December 2026).** The owner asked for the adhans of Masjid al-Haram, the Prophet's Mosque and well-known muezzins, with full credit on the app's sources screen, and accepted that rights are unverified. This is an owner product decision, not a rights approval: no recording has a verified rights holder, and a rights reviewer still has to clear each one (or it is removed). Search and review by the coding agent, 10 December 2026.

Search (10 December 2026): Wikimedia Commons (API), Internet Archive (advanced search, metadata API) and the web. No official licence from the General Authority for the Affairs of the Two Holy Mosques was found for the broadcast adhans. Recordings from well-known muezzins outside the Haramain (for example Mishary Alafasy) were found only as re-uploads with no licence, and were not used. The Internet Archive holds many recordings of the Haramain broadcast, several credited to www.haramainrecordings.com, with a public-domain or Creative Commons label; those below were chosen (named muezzin, a whole adhan, Fajr recordings for Fajr).

In the app (downloaded 10 December 2026, the item's 512 kb MP4 derivative; built by `scripts/build_adhan_audio.sh` into `mobile/assets/adhan/`: the adhan itself cut from the broadcast, as AAC for playback, and its opening, 29 seconds or less, for the notification; words and order unchanged):

| File | Muezzin | Internet Archive item | Licence as labelled |
|---|---|---|---|
| mulla | Sheikh Ali Ahmed Mulla, Masjid al-Haram (Isha, 14 Oct 2010) | `IshaAzan14thOct2010ByAliAhmedMullah` | CC BY 3.0 |
| naif | Sheikh Naif Fida, Masjid al-Haram (Maghrib, 2 Feb 2011) | `2ndFeb2011MakkahMaghribAzanBySheikhNaif` | CC0 1.0 |
| makkah-fajr | Masjid al-Haram, Fajr (14 Jul 2008, muezzin not named; credited to www.haramainrecordings.com). Used for Fajr with both Makkah muezzins. | `MakkahFajrAzan14thJuly2008.wmv` | Public domain (CC "publicdomain" licence page) |
| faisal | Sheikh Faisal Nouman, the Prophet's Mosque (Maghrib, 1 Aug 2009) | `MadinahAzanByFaisalNoman` | Public domain |
| faisal-fajr | Sheikh Faisal Nouman, the Prophet's Mosque (Fajr) | `MadinahFajrAzan` | CC0 1.0 |

Risk: high. These are recordings of the official broadcast; the uploaders are not shown to hold rights in the broadcast or the muezzins' performances, so the labels are likely not valid licences. Removed on the owner's request the same day: the four earlier recordings (Abdulnasser Harak, Doha, Asim Javed, Aaqib Azeez). The adhan wording in each still needs scholarly review. Takedown path: the sources screen asks owners who object to contact us; remove the file from `packages/core/src/alerts/adhan.ts`, `mobile/assets/adhan/` and app.json, and ship an update.

Downloaded files (512 kb MP4), sha256: mulla `d0080182774a13dca9a7b6dcf28811732f03bb3192f3a36a52eb7e84b9e30364`; naif `f8fd0be7a2ce3475a80f7edb0d6db1042922824f6b9434b2eaaaa41b602390d1`; faisal `f60462e1f18e4361c9d89748f12c8018ad2e224e6b5859d1f97dbc94c93888ad`; faisal-fajr `03ff4646d3bb3e7a89467e705a6c9cd1bbf8b443bc7e74105c151dab34fc2dc0`; makkah-fajr `29e4a669136c140c7d1180454d41946ed89fe32685d01509a33e79ca30bfc047`. Cut points (seconds, in the build script) were found from loudness per second: 12 parts per adhan and 14 for Fajr, matching the adhan's sections; not checked by listening.

Earlier status (kept for the record): Blocked — no recording has a verified rights holder yet.

What each recording needs before use (ADR 0019): the exact file, the muezzin's name, who made the recording, a licence from the person who owns the recording (not only an uploader's label), attribution text, and permission for: offline bundling in the app, use as a notification sound, and trimming (an iOS notification sound must be 30 seconds or shorter, so the notification would play the opening and a tap opens the full adhan). The adhan wording itself also needs scholarly review: some versions add phrases or follow a particular madhab, and the app should offer only versions the scholarly reviewer accepts.

Checked 10 December 2026 (Wikimedia Commons API and Internet Archive metadata; no audio downloaded):

| Recording | Licence as labelled | Finding |
|---|---|---|
| Commons: "Call to prayer by Sabah Fakhry.mp3" (1985, from YouTube) | "PD-Old", reason given: "Adhan has been in effect since c.622" | Rejected. The words are old; a 1985 performance and recording are not public domain. |
| Commons: "The Adhan – Muslim Call to Prayer – Aaqib Azeez.mp3" (86 s) | CC0, "own work" of the uploader (Atcovi) | Candidate — verify. The file names a muezzin (Aaqib Azeez) who is not the stated author; needs confirmation from the uploader that they made the recording and that the muezzin agreed. |
| Commons: Masjid al-Haram adhan videos (2012, 2013), from YouTube, CC BY 3.0 | CC BY 3.0 (YouTube licence reviewed on Commons) | Not suitable as is: crowd recordings of the Haram broadcast; the muezzin's performance and the broadcast are not the uploader's to license; heavy background noise. |
| Internet Archive: "ICR Friday Prayer 1st Adhan … by Asim Javed" (2024, 3:40, WAV available) | CC0 | Candidate — verify. Muezzin named; uploader account not shown to be the muezzin or the mosque. Needs written confirmation from the muezzin or ICR. |
| Internet Archive: "Adhan Recordings from Doha, Qatar" (2013–2014, five adhans) | Public Domain Mark | Not usable as is: the muezzin is not named and the recorder is unknown; the Public Domain Mark is for works already free of copyright, which a 2013 recording is not. |
| Internet Archive: many re-uploads (Makkah, Quba Mosque muezzin, others) | Various marks set by uploaders | Rejected: uploaded by people who do not own the recordings. |
| Cambridge World Oral Literature Project: Cairo muezzins (2010) | CC BY-NC-ND 3.0 | Not usable: no derivatives (cannot trim for the notification); non-commercial terms need review. |

Recommended path (owner decision): obtain recordings with written permission directly, for example from a mosque's muezzin who agrees to record several adhans for Tazkeer under CC BY 4.0 (or a written licence covering the uses above), and confirm the "Candidate — verify" uploads with their owners, then replace any recording that cannot be confirmed.

## 5. Required internal source registry schema

Every imported asset or dataset must have a record with at least:

```json
{
  "asset_id": "stable-id",
  "content_type": "quran_text | translation | tafsir | hadith | dhikr | dua | recitation | font | image | calendar_data",
  "title": "Human-readable asset name",
  "source_name": "Original provider or publisher",
  "source_url": "https://...",
  "source_version": "version, edition, commit, or publication date",
  "retrieved_at": "ISO-8601 timestamp",
  "sha256": "hex checksum",
  "rights_holder": "Known rights holder or unknown",
  "licence_name": "Exact licence or agreement name",
  "licence_url": "URL to the exact licence/terms",
  "commercial_use": "allowed | disallowed | unclear | contract_required",
  "redistribution": "allowed | disallowed | conditional | unclear",
  "offline_bundle": "allowed | disallowed | conditional | unclear",
  "public_web_display": "allowed | disallowed | conditional | unclear",
  "public_web_hosting_and_caching": "allowed | disallowed | conditional | unclear",
  "search_indexing_and_snippets": "allowed | disallowed | conditional | unclear",
  "browser_download_or_local_storage": "allowed | disallowed | conditional | unclear",
  "server_hosting": "allowed | disallowed | conditional | unclear",
  "attribution_text": "Required notice",
  "scholarly_review_status": "not_started | in_review | approved | rejected",
  "rights_review_status": "not_started | in_review | cleared | blocked",
  "notes": "Constraints and reviewer comments"
}
```

## 6. Release gates

A content asset must not be included in a production build unless:

- Rights review is `cleared` for the exact distribution model.
- Where the website or browser reader is in scope, web display, hosting/caching, search indexing/snippets and browser download permissions are separately recorded and cleared for the exact use.
- Attribution and notice requirements are implemented.
- Scholarly review is `approved` where the content makes or conveys a religious claim.
- Source version and checksum are recorded.
- Automated integrity checks pass.
- The release package includes the relevant notices and attribution file.

If rights or provenance are unclear, the safe default is **do not ship**.

## 7. Source links

- Tanzil download/terms: https://tanzil.net/download/
- Quran Foundation Developer Terms: https://api-docs.quran.com/legal/developer-terms/
- Quran Foundation Content Sync: https://api-docs.quran.com/docs/tutorials/content-sync/getting-started/
- Egypt Survey Authority prayer times: https://www.esa.gov.eg/praytimes.aspx
- Egypt Dar Al-Ifta moon-sighting process: https://www.dar-alifta.org/en/service/lunar-months-moon-sighting
- Adhan reference library: https://github.com/batoulapps/Adhan
- Adhan Dart port: https://pub.dev/packages/adhan_dart
- Seen Arabic adhkar database: https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB
- Dua & Dhikr database: https://github.com/fitrahive/dua-dhikr
- Hadith API candidate: https://github.com/fawazahmed0/hadith-api
- Ummah Library attribution register: https://github.com/UmmahLibrary/ummah-library/blob/main/packages/data/ATTRIBUTION.md
- EveryAyah (research candidate only): https://everyayah.com/
- Detailed feature-to-source mapping and research findings: `docs/11_OPEN_SOURCE_SOURCE_RESEARCH.md`

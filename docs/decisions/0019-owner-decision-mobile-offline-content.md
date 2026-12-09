# 0019 — Owner decision: the app stores and downloads the same content as the website

- Status: Approved by the project owner (10 December 2026: "كل حاجة هنعملها بنفس الطريقة، يعني هنكتب الحقوق بتاعت كل شخص كتب كلمة … احنا هنكون بندي كل واحد حقوقه").
- Date: 2026-12-10
- Extends: ADR 0003, 0006, 0009, 0011 and 0012 (web publication of Quran text, adhkar, hadith, Names of Allah, tafsir, translation and recitations) to the mobile app.

## Decision

- The mobile app may carry inside it, and download for use with no connection, the same content editions the website publishes, unchanged: the Tanzil Uthmani text and metadata, the Amiri Quran font, the QuranEnc tafsir and translation, the adhkar, hadith and Names of Allah datasets, and the recitations from ADR 0012.
- Every source, author, translator, reciter and publisher is credited in the app the same way the website credits them (`/credits`, per-page source notes and the licence files), with the required source notices and links (Tanzil's notice in particular).
- Content stays verbatim. Packs carry version and sha256 checks (`docs/16_MOBILE_APP_PLAN.md`, stage M3).
- A full adhan recording will be used for prayer notifications. Its source is found and recorded the same way as the other sources: exact recording, reciter or muezzin, licence, attribution, and the uses it allows (in-app playback and notification sound). It is not used until that record exists.

## What this is not

This is the owner's decision. It is not a rights clearance and not a scholarly approval. If a source's terms forbid an offline or in-app use, that use is left out for that source and reported to the owner; the terms are not worked around. When a rights reviewer and scholarly reviewer are named, they review the app as shipped.

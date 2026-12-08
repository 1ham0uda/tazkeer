# ADR 0005 — Scope and gates of the first public web release

**Status:** Approved by the project owner on 8 December 2026, **with a wider scope than proposed** (see “Owner decision” below).

## Owner decision (8 December 2026)

1. **Scope.** Release 1 includes everything listed in this ADR: the P0 slice, **plus** the Rowwad translation and Al-Muyassar tafsir (proposed as 1b), **plus** the Kutub al-Sittah hadith library and the Names of Allah (proposed as deferred). The owner also approved using `prayer-method-defaults.v0.json` as release defaults, labelled as estimates.
2. **Adhkar source.** *Hisn al-Muslim* is the base text and order (owner override, ADR 0003). Where an item lacks a source/reference, take the reference from the matching HadeethEnc entry. Every such link is a proposed match until the scholarly reviewer confirms it. If no confirmed match exists, the item shows no invented reference.
3. **Reviewers.** The owner will name the scholarly reviewer. The **owner acts as rights reviewer**.

Gates that still apply to the wider scope, as owner-accepted facts rather than new approvals:

- QuranEnc and HadeethEnc web-display and indexing terms must be confirmed before those items are indexed.
- The Kutub al-Sittah data still has non-standard numbering, no gradings, and no rights-holder permission on record (ADR 0003). Displayed hadith numbers must not be presented as standard reference numbers.
- No religious text goes public before the named scholarly reviewer signs off.

The rest of this record is the original proposal, kept for reference.

**Date:** 8 December 2026
**Context:** owner direction to build and publish the website first and the mobile app second; the approved P0–P2 catalogue in `docs/02_PRODUCT_VISION.md`; data readiness in `docs/13_DATA_COMPLETENESS_REGISTER.md` §7.

## Proposal: release 1 is the P0 slice

| Feature | Data/method ready? | Remaining gate before publishing |
|---|---|---|
| Prayer times (all 250 countries, labelled as estimates) | Yes: adhan-js 4.4.6 and `data/regional-profiles/prayer-method-defaults.v0.json` (14 mapped countries, 236 global fallback) | Owner approves the v0 defaults; reviewer view of Asr and high-latitude defaults |
| Qibla (bearing plus compass where the browser allows) | Yes: Kaaba constant cross-checked, `data/test-vectors/qibla-v1.json` | Device tests on Android and iOS browsers |
| Quran reader (Arabic) | Yes: Tanzil text; Amiri Quran font passes coverage and shaping for all 6,236 ayahs | **Human render review** of the font by the scholarly reviewer |
| Morning, evening and post-prayer adhkar | Partial: HadeethEnc categories (with references), or *Hisn al-Muslim* (owner override, **no references**) | Owner chooses the adhkar source; reviewer selects and approves the items; each item shows a source/reference |
| Hijri date (estimate) | Yes: Umm al-Qura table; ICU only as fallback | Owner chooses the per-country variant (ADR 0001) |
| Sources/credits, privacy, terms, contact | Draft: `docs/14_SOURCES_AND_CREDITS_DRAFT.md` | Owner and rights review; privacy policy written to match real data practice |

**Release 1b, when its gates clear:** the Rowwad English translation and the Al-Muyassar tafsir, once web-display and indexing coverage under QuranEnc's terms is confirmed.

**Deferred to later releases:** hadith library, Names of Allah, audio recitation and sync, mosques, zakat, learning content, plans and trackers. These are not dropped from the approved catalogue; they are sequenced.

## Owner actions required before launch

1. **Name the scholarly reviewer(s).** Their role: approve Quran rendering, the adhkar selection and references, and the wording of the prayer and Hijri disclaimers. No religious text goes public without this sign-off, as `AGENTS.md` §3 requires.
2. **Name the rights reviewer**, or accept that the owner holds this role. Their role: confirm web display and indexing for QuranEnc and HadeethEnc, and keep the source register current.
3. **Confirm the domain, DNS and VPS** for `tazkeer.app` (all still unverified).
4. Approve or amend ADR 0001, ADR 0004 and this ADR.

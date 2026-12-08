# ADR 0001 — Local prayer-time and Hijri calculation

**Status:** Proposed. Needs owner approval; libraries are *Candidate — verify*.
**Date:** 8 December 2026
**Evidence:** `docs/13_DATA_COMPLETENESS_REGISTER.md` §7.1–§7.3

## Context

The owner wants prayer times and dates for every country. Results are labelled as estimates until each country is validated locally. The product is web-first, with mobile following. Calculations must run on the device, must not depend on the VPS at runtime, and must give the same results on web and mobile.

## Proposal

1. **Prayer times:** use batoulapps adhan-js (npm `adhan`, pinned to an exact version, MIT) as the reference implementation for the web client.
   - Before the mobile client uses `adhan_dart` (a separately maintained port), it must pass a parity test suite: identical inputs on both implementations, with a stated tolerance.
2. **Regional profiles:** keep a versioned profile per country or region. Each profile records:
   - the method, Asr school, high-latitude rule and timezone source;
   - for each parameter, the citation of the local authority that published it;
   - its validation state (`calculated` or `locally_validated`).

   Profiles whose authority method is not a library preset use `Other`/custom parameters, but only with a cited source.
3. **Hijri:** choose and record one calculated variant per profile, after review. Pin and test its behaviour on every client, because browser ICU versions differ and the variants checked disagree by up to two days. For Umm al-Qura, prefer the staged hijridate month-start table over browser ICU. ICU 78.2 disagreed with 737 of 1,892 official-source reference points outside 1420–1450 AH (register §7.7). Show calculated dates as estimates. Official month starts come only from the reviewed authority-announcement workflow.
4. **Test data:** keep three kinds separate:
   - library regression vectors;
   - web/mobile parity vectors;
   - permitted local benchmark samples.

   Only the last kind can move a profile to `locally_validated`.

## Consequences

- There is no runtime dependency on a prayer or calendar API. AlAdhan and similar services stay comparison references only.
- Each country profile requires a separate local-reference task, so coverage is reported as two counts: *calculation available* and *locally validated*.
- Upgrading a library is a versioned profile/release event that reruns all three test suites.

## Not decided here

- The exact library versions to pin at implementation time.
- The per-country default methods. The country-list definition was approved separately as option A: 250 entries (register §7.3).
- The Hijri variant for each profile.
- Acceptable tolerances.

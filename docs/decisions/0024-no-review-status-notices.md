# 0024 — No review-status or "in development" notices in the app or on the website

- **Status:** Approved by the project owner (14 December 2026)
- **Date:** 14 December 2026

## Decision

The owner asked to remove every notice that a section was "published by the project owner's decision" or that "its scholarly review is not yet complete", and similar wording, because it lowers trust. Naming each source on its pages and on the sources page is enough.

Removed from the website and the app:
- **The review notes.**
  - The Quran tafsir and translation, adhkar, hadith and Names of Allah sections: "published by the project owner's decision; its scholarly review is not yet complete".
  - The recitations: "the reading and accuracy of these recordings have not yet had a scholarly review".
  - The adhan recordings, on the app's sources screen: "licences as labelled by whoever uploaded each recording; not yet reviewed".
- **The development labels.**
  - "In development" (the homepage badge, now "Free, with no ads").
  - "available now as a preview… published before their scholarly review was complete" (the homepage).
  - "The site is under development…" (the footer of every page).
  - "The site is under development" (the meta description).
- **The review wording on two pages.** "Some sections were published before their scholarly review was complete" (terms of use), and "and review status" (credits page).
- **"translator not identified"** next to the English translations of adhkar and hadith.
- **The "Estimated times" note** under the prayer list ("we have not yet checked them against the official times in your country…"), on the website and in the app (owner, 14 December 2026). The terms of use still say that times are calculated on the device and that the mosque or official authority prevails where they differ.

## Kept

- Each source's name, version, link, licence and required notices: the Tanzil notice, "recitations remain their reciters' copyright", and the QuranEnc credit.
- The "report an error" link.
- The factual notes about the source itself: no takhrij in the source, no hadith grading in the edition, the edition's own numbering, "a translation conveys the meanings".
- The private review copy's banner (not public).
- The rights-holder contact line under the adhans on the app's sources screen ("if you own one of these recordings and do not agree to its use, please contact us"): kept by the owner, 14 December 2026.

## Consequences

- Nothing about the content's real status changed. It is still recorded in `docs/03_RELIGIOUS_DATA_SOURCES.md`, ADR 0003, 0009 and 0023 and the release manifests (`scholarly_status`, `source_terms_status`).
- This decision only stops showing that status to users.
- Store listings already make no review claim (`docs/store/listing-*.md`).

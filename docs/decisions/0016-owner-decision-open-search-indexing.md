# 0016 — Owner decision: open the public site to search engines

- Status: Approved by the project owner (9 December 2026: "فتح الموقع لمحركات البحث، افتحه وخش على جوجل سيرش … واعمل اندكسنج للصفحات").
- Date: 2026-12-09
- Overrides: the pre-launch "block all crawling" rule in `web/src/app/robots.ts` and the per-page indexing gate in `docs/08_PUBLIC_WEB_PLAN.md`.

## Context

AGENTS.md §2 says religious content must not be published for search visibility unless that exact asset is cleared for public web display, indexing and snippets, and has passed scholarly review. The owner already decided to publish the Quran text, adhkar, hadith, Names of Allah, tafsir and translation on the public site (ADR 0003, 0006, 0009, 0011); scholarly review is still pending, and the owner is arranging it. Indexing makes those pages findable in search results with snippets. The owner chose to open indexing now.

This is the owner's decision. It is not a rights clearance or a scholarly approval, and no agent has marked either as approved.

## Decision

- `robots.txt` allows the public site and points to `/sitemap.xml`. Disallowed: `/api/`, account and admin pages, and search-result pages (thin, query-driven).
- Every public page is `index, follow`. The password-protected review copy stays `noindex` and disallows all crawling.
- `/sitemap.xml` lists the main pages, all surahs, tafsir, Mushaf pages, the listening pages per surah and reciter, adhkar chapters, the Names of Allah, and hadith books and chapters, each with its Arabic and English address (hreflang; Arabic is `x-default`).
- The wrong site-wide hreflang (every page pointing to `/ar` and `/en`) was removed.
- The site is registered in Google Search Console (domain property, verified on 9 December 2026 by a DNS TXT record at Spaceship that must stay in place). The sitemap was submitted the same day, and indexing was requested for the Arabic and English home pages and the main Arabic sections (prayer times, Quran, Qibla, adhkar, hadith, listening, Names of Allah) plus English prayer times.

## Consequences

- Review notes on each content page (still unreviewed) stay visible, so search visitors see the same status as everyone else.
- If a rights holder or the scholarly reviewer objects to a page, remove it from the sitemap, add `noindex`, and use Search Console's removal tool.
- Revisit when the scholarly review completes.

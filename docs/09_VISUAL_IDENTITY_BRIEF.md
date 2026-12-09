# Tazkeer Visual Identity — Warm Archive

**Status:** Warm Archive direction and four-color base palette selected by the project owner; supporting theme tokens are open for review; the owner chose the v2 arched-page logo on 9 December 2026  
**Product:** Tazkeer (تذكير)  
**Domain:** `tazkeer.app`  
**Updated:** 8 December 2026

## 1. Owner-selected direction

The owner selected **Warm Archive / أثر دافئ** from the submitted identity concepts. The selected board defines this foundation palette:

| Color | HEX | Owner-selected role |
|---|---|---|
| Clay | `#BD9278` | Warm accent |
| Deep plum | `#30252D` | Dark foundation |
| Warm paper | `#F3EDE7` | Light reading foundation |
| Plum | `#503C4B` | Brand plum |

The style direction is warm, editorial, quiet and reading-oriented. Use restrained framing, clear typography and generous space. Avoid busy ornament, heavy shadows, neon or gradients, and automatic religious clichés. Do not place patterns behind Quran text.

The selected image also shows the English line **“Quiet reading. Clear guidance. A thoughtful daily companion.”** Record it as copy from the selected concept, pending final copy approval. Review the word “guidance” carefully so it cannot be mistaken for religious rulings or fatwas; the product is not a fatwa service. Do not translate religious content as part of slogan localization.

### Source conflict and precedence

The submitted guide presents three concepts and recommends **Quiet Index**, while the image selected by the owner is labeled **Warm Archive**. The direct owner selection takes precedence. The original guide, ZIP and extracted files remain unchanged under [`design/identity/source/`](../design/identity/source/). Its teal palette, open-book mark and Quiet Index UI preview are archived source alternatives, not active assets.

## 2. What is selected and what remains a draft

**Selected:** product identity direction Warm Archive and the four base colors above; light and dark themes are required; Arabic and English remain first-release languages.

**Still proposed:** derived surface/status colors, semantic token mapping, final logo and app icon, font choices, system-following theme default, final UI components, and final web treatment. The frame-page SVGs and UI image in `design/identity/` are design drafts, not legal clearance or final store artwork.

The uploaded guide proposes Noto Sans Arabic and Inter for interface typography. No font binaries were included. Verify the exact font source/version and license before bundling. Quran font/rendering is a separate decision governed by content-source and scholarly review.

## 3. Active working files

- [`design/identity/README.md`](../design/identity/README.md) — directory map and source-of-truth rules.
- [`design/identity/tokens/tazkeer-palette.json`](../design/identity/tokens/tazkeer-palette.json) — base colors and proposed semantic theme tokens.
- [`design/identity/tokens/tazkeer-theme.css`](../design/identity/tokens/tazkeer-theme.css) — CSS token draft for light/dark web previews.
- [`design/identity/logos/`](../design/identity/logos/) — editable framed-page SVG mark, bilingual wordmarks and app-icon concept.
- [`design/identity/mockups/warm-archive-light-dark-exploration.png`](../design/identity/mockups/warm-archive-light-dark-exploration.png) — generated mobile theme exploration, not a production screen.
- [`design/identity/mockups/warm-archive-responsive-website-exploration.png`](../design/identity/mockups/warm-archive-responsive-website-exploration.png) — generated responsive site exploration, not a production design.
- [`design/identity/source/upload/`](../design/identity/source/upload/) — original Markdown and ZIP supplied by the owner.
- [`design/identity/source/package/`](../design/identity/source/package/) — extracted, unchanged contents of the supplied ZIP.

Keep the source archive unchanged. Put active refinements in the working folders and use versioned filenames for future generated concepts.

## 4. Proposed semantic theme extension

The supplied image selects four foundation colors, not a complete UI token system. The working JSON/CSS adds proposed neutrals and status colors so the concept can be previewed. These additions may be tuned after reviewing real screens but should remain recognizably Warm Archive.

### Light scheme

- Page: `#F3EDE7`; surface: `#FFFCF8`; subtle surface: `#E8DDD4`.
- Primary text: `#30252D`; secondary text and links: `#503C4B`.
- Primary action: plum `#503C4B` with warm-paper text `#F3EDE7`.
- Clay `#BD9278` is an accent or a filled selection with deep-plum text. Do not use it as small text on warm paper: that pair is only about **2.40:1**.
- Meaningful control outlines use plum; quiet dividers may use a softer derived border.

### Dark scheme

- Page: deep plum `#30252D`; surface: `#3F323C`; subtle surface: plum `#503C4B`.
- Primary text: warm paper `#F3EDE7`; secondary text: proposed warm neutral `#D8CBC3`.
- Primary action and focus indicator: clay `#BD9278` with deep-plum text `#30252D`.
- Links use warm-paper text with an underline or another non-color cue.
- Use clay for meaningful outlines/focus on dark surfaces; the quiet divider token is decorative only.

Theme selection must be independent of language, country and location. Provide Light and Dark; System/Automatic may be offered, but the initial default remains open. Design the dark palette deliberately rather than mechanically inverting the light palette.

### Contrast check for current derived tokens

Current calculations use the listed exact sRGB values and the WCAG relative-luminance formula. They cover these token pairs only; overlays, opacity, images, gradients or later color edits require recalculation.

| Scheme | Pair | Ratio | Minimum used | Result |
|---|---|---:|---:|---|
| Light | Primary text / page | 12.66:1 | 4.5:1 | Pass |
| Light | Secondary text / page | 8.65:1 | 4.5:1 | Pass |
| Light | Primary button text / plum button | 8.65:1 | 4.5:1 | Pass |
| Light | Deep-plum text / clay fill | 5.28:1 | 4.5:1 | Pass |
| Light | Clay / warm-paper text pair | 2.40:1 | 4.5:1 | Fail; do not use for small text |
| Light | Control outline / page | 8.65:1 | 3:1 | Pass |
| Dark | Primary text / page | 12.66:1 | 4.5:1 | Pass |
| Dark | Secondary text / surface | 7.65:1 | 4.5:1 | Pass |
| Dark | Deep-plum text / clay action | 5.28:1 | 4.5:1 | Pass |
| Dark | Clay control outline / surface | 4.36:1 | 3:1 | Pass |

The working status text/background pairs also exceed 4.5:1 in the token file, but status colors are proposed and must always be paired with labels/icons. WCAG contrast is a legibility baseline, not proof that the theme feels comfortable to every reader. Test long reading sessions, brightness settings and enlarged text on actual screens. See [WCAG 2.2](https://www.w3.org/TR/WCAG22/), including contrast and use-of-color criteria.

## 5. Logo (v2, owner-chosen design)

On 9 December 2026 the owner supplied a logo board and asked for it to become the logo, favicon and icon set: an **arched page** (pointed, onion-shaped top and inward-curved lower corners) with three text lines and a clay reminder point. It replaces the framed-page draft below.

Vector files, redrawn from the board (the board itself is a raster image and was not shipped):

- `design/identity/logos/v2/mark-light.svg`, `mark-dark.svg` — the mark alone
- `design/identity/logos/v2/app-icon-light.svg`, `app-icon-dark.svg` — rounded app icons
- `design/identity/logos/v2/app-icon-dark-square.svg` — square source for stores and iOS, which round the corners themselves
- `design/identity/logos/v2/favicon.svg` — slightly heavier strokes so it reads at 16–32 px
- `design/identity/logos/v2/logo-horizontal-light.svg`, `logo-horizontal-dark.svg` — mark with the `Tazkeer` wordmark (live text; outline it before print or store use)
- Preview: `design/identity/mockups/logo-v2-sheet.png`

On the website: the favicon is `web/src/app/icon.svg`, the iOS home-screen icon is `web/src/app/apple-icon.png` (180 px), and the header uses `web/src/components/Logo.tsx`, whose strokes follow the theme's text colour.

The icon files use the board's colours: plum `#4B2E3F`, paper `#F6EFE8`, clay `#C49476`. They are very close to, but not the same as, the site's owner-selected base colours (`#503C4B`, `#F3EDE7`, `#BD9278`). The owner confirmed on 9 December 2026 that the site palette is fixed and will not change; the small difference in the logo files is accepted.

Still open: an Arabic wordmark in the same style, store artwork, and a trademark/similarity check. Do not imply trademark registration or legal clearance.

The earlier framed-page files in `design/identity/logos/*-warm-archive-*.svg` are kept for history and are no longer used.

## 6. Generated visual exploration

The generated [mobile exploration](../design/identity/mockups/warm-archive-light-dark-exploration.png) and [responsive website exploration](../design/identity/mockups/warm-archive-responsive-website-exploration.png) are for discussion only: they are not source UI, do not guarantee exact HEX reproduction, and must not be used as production screens or as substitutes for accessible native components. They contain abstract placeholder bars and no religious text.

## 7. Design requirements before production screens

- Review the framed-page mark and wordmarks in Arabic and English at small sizes and on both backgrounds.
- Validate the four owner-selected base colors and the proposed derived tokens on actual screens; do not change the four base colors without owner approval.
- Approve the final logo/app icon, theme default, typography, and shared web/mobile token behavior.
- Test Arabic RTL and English LTR, mixed-script items, enlarged text, screen readers, keyboard focus on web, non-color status cues, and light/dark reading views.
- Keep Quran and other religious content out of generated mockups. Use `TEST_TEXT_DO_NOT_SHIP` or abstract bars until cleared source content is available.
- Recheck fonts' current licenses, trademark similarity, platform app-icon rules and contrast calculations before release.

## 8. Next refinement sequence

1. Review the Warm Archive SVG drafts and generated light/dark exploration.
2. Revise the frame/page mark and wordmark based on owner feedback; keep the exact selected base colors.
3. Generate a fuller app-and-site concept board for Home, Prayer Times, Quran placeholder, Settings, and the public website, in both themes and both UI directions.
4. Confirm semantic tokens and recalculate every meaningful color pair.
5. Record final design decisions; only then apply the system to production screen implementation.

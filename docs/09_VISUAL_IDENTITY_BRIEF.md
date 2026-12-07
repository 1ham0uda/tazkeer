# Tazkeer Visual Identity and Theme Design Brief

**Status:** Required design work before production UI; no logo, palette or font selection is approved  
**Product:** Tazkeer (تذكير)  
**Owner direction:** Calm, spiritually appropriate and comfortable for reading; complete coordinated light and dark themes  
**Prepared:** 7 December 2026

## 1. Current state

- Product name: **Tazkeer (تذكير)**, selected by the project owner.
- Domain: `tazkeer.app`, reported purchased; DNS and operational ownership still require verification.
- Brand identity: not yet designed or approved.
- Color values, logo, app icon, UI font family, icon set, illustration style and component system: not selected.
- Theme requirement: a complete light scheme and a complete dark scheme, coordinated as one identity and available across mobile and public web.
- Theme behavior: users should be able to choose light or dark. Following the device setting is a recommended option to evaluate; the owner has not separately specified default behavior.

No colors are selected in this brief. In particular, do not assume a particular green, gold, blue, beige, calligraphic or geometric motif just because the product is Islamic.

## 2. Design goals

The identity and interface should:

1. Feel calm, trustworthy, respectful and current without relying on stereotyped religious decoration.
2. Support long Quran and other text-reading sessions, with clear hierarchy and readable Arabic shaping.
3. Work equally deliberately in Arabic RTL and English LTR.
4. Preserve a recognizable Tazkeer identity in both light and dark themes without making one theme look like a secondary afterthought.
5. Make controls, selected states, errors, reminders and navigation understandable without relying on color alone.
6. Allow adjustable text size and platform accessibility settings without clipping or breaking either theme.
7. Keep Quran source text visually clear and distinct from translations, tafsir, references and app instructions.
8. Work across small phones, larger phones, tablets if supported, and the responsive public website.

“Comfortable for the eyes” is a goal to test with real users, not something that can be proven by choosing a color name. Comfort differs by person, screen, lighting, font size, visual acuity and duration of use.

## 3. Decisions required from the project owner

Before production UI implementation, the owner should approve:

- Brand personality and audience impression: for example, quiet/modern/classic; avoid deciding by palette alone.
- The visual identity direction and final logo/app icon approach.
- Light and dark theme palettes, including whether the dark scheme uses a near-black, charcoal or another background family.
- Whether theme selection is `Light`, `Dark`, and `System/Automatic`, and which option is the first-launch default.
- UI font family/weight system for Arabic and English, after license and platform-rendering checks.
- Whether the website and app share the same design tokens and how responsive components differ.
- Any use of pattern, ornament, photography, illustrations or calligraphy, including where such elements are inappropriate.

These are product/brand decisions. Rights reviewers must separately clear any selected font, icon, illustration, photo or other third-party asset.

## 4. Proposed design workflow before production screens

### Step A — Identity brief

Write one concise owner-approved brief covering intended audience, product qualities, competitor references, visual differentiation, brand voice, accessibility constraints, and motifs or emotional tactics to avoid. Keep the product name and public-facing spelling consistent: Tazkeer / تذكير.

### Step B — Visual directions

Prepare two or three clearly different mood-board directions using temporary swatches and sample components. These are exploration artifacts, not approved brand assets. Compare the directions on a home/prayer view, Quran reading page, navigation, and a simple public website section. Do not put actual religious text into generated mockups or synthetic fixtures; use approved source material only after rights/review gates, or use clearly marked neutral placeholders such as `TEST_TEXT_DO_NOT_SHIP`.

### Step C — Theme foundations

For each selected direction, define semantic tokens rather than scattered raw values:

- Canvas and elevated surface levels.
- Primary, secondary and disabled text.
- Primary and secondary action colors.
- Borders, dividers, selected/focused states and keyboard focus ring.
- Links and navigation states.
- Success, warning, error and informational states.
- Reading-specific text/background controls and a clear separation between canonical source content and surrounding UI.

Specify each token independently for light and dark themes. Avoid mechanically inverting one scheme to create the other. Verify state differentiation in grayscale and with common color-vision differences.

### Step D — Typography and content rendering

- Select UI fonts for Arabic and English only after checking license, embedding and redistribution rights, supported glyphs, shaping, weights, performance and platform fallback.
- Test Arabic joining, diacritics, punctuation, mixed Arabic/Latin references, numerals and bidirectional text.
- Treat the Quran font/rendering asset and canonical text as separate from brand typography; follow the content-source rights and integrity policies.
- Ensure larger text, line spacing and user font scaling remain usable in both themes.

### Step E — Representative prototype and review

Prototype at least:

- Home/prayer screen, including a time-sensitive status and a notification/permission state.
- Quran reading screen at default and enlarged text sizes.
- Settings screen for theme and language selection.
- A representative public product/support page.

Review all prototypes in light and dark, Arabic RTL and English LTR, narrow and wide layouts, with platform text scaling and accessibility options. Seek feedback from regular readers and people with low vision or color-vision differences. Ask about legibility, glare/discomfort, hierarchy and sustained reading; do not ask only which palette users like aesthetically.

### Step F — Approve and record

The owner approves the identity direction and theme tokens. Record final values, font/icon asset licenses, sample components, use restrictions and version in the design system and a decision record. Only then apply the system to production application screens.

## 5. Accessibility baseline and validation

Use WCAG 2.2 AA as a baseline for public web contrast and as a reference for shared components:

- Normal text: at least **4.5:1** contrast against its background.
- Large text: at least **3:1**.
- User-interface components and meaningful graphical indicators: generally at least **3:1** against adjacent colors when the relevant criterion applies.
- Do not use color as the sole way to convey meaning, selection, urgency or status.
- Support text resizing and visible keyboard focus on web; validate screen reader names and platform accessibility semantics on mobile.

Measure actual token pairs in both schemes, including disabled text, placeholders, buttons, borders, focus indicators and error states. Run automated contrast checks on tokens and manual checks on representative screens. A passing ratio does not prove that a theme is comfortable for extended reading.

Reference: [W3C Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/), especially Success Criteria 1.4.3, 1.4.11 and 1.4.1. Recheck the applicable standards and platform guidance when implementation starts.

## 6. Acceptance gate before production UI

The visual-design gate is complete when:

- The owner has approved the identity direction, logo/icon direction, theme behavior and light/dark token sets.
- UI type choices and third-party visual assets have recorded license decisions.
- Representative prototypes are reviewed in Arabic RTL and English LTR, both themes, and accessible text sizes.
- Text and control contrast checks meet the agreed baseline in both schemes; color is never the only state cue.
- Quran text rendering remains legible and canonical content is kept separate from translation, commentary and interface copy.
- A shared design-system reference is versioned so app and website implementation can use the same approved tokens.

Until this gate passes, build planning, environment audits and technical proofs can continue, but production screen implementation should not guess the identity or palette.

## 7. Open decisions register entries

Track the related owner decisions in `docs/06_ROADMAP_AND_VALIDATION.md`:

- D-024: visual identity, logo and app icon direction.
- D-025: coordinated light/dark palettes, theme preference behavior and accessibility acceptance criteria.
- D-026: UI typography, fonts and shared app/web design tokens, with licensing review.


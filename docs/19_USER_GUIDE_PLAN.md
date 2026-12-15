# User guide plan — website and app

**Status:** Proposed (15 December 2026). Nothing is built until the project owner approves it.
**Goal:** Anyone can find out how to do what they want, including the small options that are easy to miss. To be finished before the store release.

## 1. The three parts

| Part | What it is |
|---|---|
| **Section cards** | A small set of 3–5 cards the reader flips through (swipe, or Next/Back), with dots, Skip and "Full guide". Opens by itself once per section, then never again unless asked for. |
| **Guide button** | A "?" button in the same place on every page. Opens the cards for that page. On a page without its own set, opens the full guide. |
| **Full guide page** | `/ar/guide` and `/en/guide` on the website; a Guide screen in the app (More tab). Every section, a search box, and each task as numbered steps with a "Try it now" link. |

Cards are written as tasks: *"If you want X → 1, 2, 3"*. They do not describe the screen.

## 2. Behaviour

- Cards never cover the page: a low card at the bottom on phones, a corner card on wide screens. Covering the page would also harm the website in Google's mobile results.
- They do not open during recitation, on the full-screen adhan, on sign-in pages or in the admin area, and wait until the location has been chosen on the prayer and Qibla pages.
- "Do not show guides automatically" is on the card and in the app's settings. The "?" button always works.
- What has been seen is kept on the device only (`localStorage` / the app's key-value store). Nothing is sent to the server.
- Arabic RTL and English LTR, light and dark, keyboard and screen reader (focus, Escape, labelled steps), reduced motion respected.
- In the Mushaf the "?" goes in the top bar, outside the page frame, so the page layout is unchanged.

## 3. Content

W = website only, A = app only, unmarked = both. Button names are taken from the interface itself.

### Mushaf
1. **Unsure how a word is read, or want to hear one ayah:** press the ayah → "Listen to this ayah only".
2. **Memorise an ayah:** press it → listen → player settings → "Repeat each ayah" → choose the count.
3. **Memorise a passage:** start listening from its first ayah → player settings → "Repeat a passage to memorise" → from, to, number of times → "Repeat the passage". To end it: "Cancel the passage".
4. **Understand an ayah:** press it → tafsir and translation.
5. **Mark an ayah to return to:** press it → "Bookmark here". Found in the Quran tab (A) or My account after signing in (W).
6. **Return to where you stopped:** "Continue". The place saves itself after a few seconds on the page.
7. **Listen while the page follows:** "Listen to the page"; page turning can be switched off in player settings.
8. **Turn pages:** swipe; the next page is on the left. Arrow keys on a computer (W).
9. **Reach a page, surah or juz:** "Go to page", or the Surahs / Juz lists.
10. **Find an ayah by a word:** "Search the Quran", without diacritics.
11. **Count a page towards your khatma:** "I read this page" under the page.

### Listening
Choose a reciter then a surah, or the reverse · change reciter during playback · slower or faster (A) · download a surah or a full reciter for offline (A) · lock the screen and keep listening · if the sound stops when the screen locks, turn off continuous playback (W) · go on to the next surah · resume where you stopped.

### Prayer times
Choose a city or use the current location · times differ from your mosque: calculation method, Asr method · another day: arrows or the date · mark a prayer as prayed · update the place when travelling.

### Adhan and alerts (A)
Choose which prayers alert · a reminder before the prayer · adhan, short sound or silent · listen to a muezzin before choosing · notification or full-screen alarm · no alert arriving: check the phone's permission. States that the phone may delay an alert.

### Qibla
Turn the compass on · hold the phone flat and away from metal · unsteady direction: move it in a figure 8 · no compass: use the written degree.

### Adhkar
Press the dhikr to count · start one dhikr or the whole chapter again · finishing the morning or evening adhkar records them in the tracker · choose the prayer for the after-prayer adhkar · search chapter titles.

### Tasbih
Press to count, or the space bar (W) · set a target · several counters with your own names · reset today without losing the total.

### Tracker
Record prayers, including an earlier day · a khatma plan and its daily portion · missed a day: the rest is spread over the days left · fasting and days owed · weekly and monthly view · keep the record by signing in.

### Hadith
Download a book for offline (A) · go to a hadith by number (numbering may differ from the well-known one) · "Read" to see progress · copy (W) or share (A) · show the translation · search.

### Names of Allah · Hijri calendar · Search
Open a name for its explanation and move to the next · adjust the Hijri date when the month starts on another day in your country · one search across every section.

### Account, settings and the phone
What an account adds, and what works without one · reminder e-mails · theme and language · home-screen widgets and icon shortcuts (A).

## 4. Two small changes that shorten the steps (need the owner's approval)

1. **Website: press anywhere on the ayah.** Today the app opens the panel from the whole ayah, but the website only from its number. With this, one instruction is true in both. Selecting text to copy it keeps working.
2. **"Repeat to memorise" button in the ayah panel**, website and app. Memorising now takes four steps through the player settings. The button opens the passage form directly, with that ayah filled in.

Without these, the guide describes the present behaviour on each.

## 5. How it is built

- One source in `packages/core/src/guide/`: sections → tasks → steps, each marked website, app or both. The cards, the "?" button and the full page all read from it.
- Steps refer to buttons by their dictionary key, so renaming a button updates the guide. Tests fail on a missing key, a missing language or a broken "Try it now" link.
- Button icons are shown beside the steps. No screenshots: they go out of date with each change.
- The guide contains no religious text: usage instructions only.
- The website page is server-rendered with its own title and description, added to the sitemap, and linked from the footer and home page.
- No new library, no database change.

## 6. Order of work

1. Owner approves this plan and answers §4.
2. The §4 changes, if approved.
3. Shared content in Arabic and English, with tests.
4. Website: cards, "?" button, full page. Checked in iPhone Safari and on desktop, then deployed.
5. App: the same, Release build on the simulator, in both languages and themes.
6. Every step of every task is followed on the website and checked against the app's code. Taps in the app cannot be scripted on this Mac, so the owner tries the app's cards by hand.
7. Retake store screenshots only where the "?" button changes them. Then back to the store accounts and release.

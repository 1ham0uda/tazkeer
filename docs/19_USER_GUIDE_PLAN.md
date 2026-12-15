# User guide plan — website and app

**Status:** Approved by the project owner on 15 December 2026, with the recommendations in §2b and §4 (ADR 0027).
**Goal:** Anyone can find out how to do what they want, including the small options that are easy to miss. To be finished before the store release.

## 1. The parts

| Part | What it is |
|---|---|
| **Section cards** | Cards the reader flips through at their own pace (swipe, or Next/Back), one for each thing the section can do, so flipping to the end shows all of it. Dots, Skip and "Full guide". Opens by itself the first time each section is opened, then only when asked for. The first opening of the app starts with a short set on how the app is laid out. |
| **Guide button** | A "?" button in the same place on every page. Opens that page's list of tasks ("What do you want to do?"): press one to go straight to its card, flip through them all, or open the full guide. |
| **Full guide page** | `/ar/guide` and `/en/guide` on the website; a Guide screen in the app (More tab). Every section, a search box, and each task as numbered steps with a "Try it now" link. |
| **Feature tips** | Now and then, while the app or site is open, a small floating card with one thing the person can do ("You can repeat an ayah to memorise it: …"), with "Show me how" and an X (§2a). |

Cards are written as tasks: *"If you want X → 1, 2, 3"*. They do not describe the screen.

## 2. Behaviour

- Cards never cover the page: a low card at the bottom on phones, a corner card on wide screens. Covering the page would also harm the website in Google's mobile results.
- They do not open during recitation, on the full-screen adhan, on sign-in pages or in the admin area, and wait until the location has been chosen on the prayer and Qibla pages.
- "Do not show guides automatically" is on the card and in the app's settings. The "?" button always works.
- What has been seen is kept on the device only (`localStorage` / the app's key-value store). Nothing is sent to the server.
- Arabic RTL and English LTR, light and dark, keyboard and screen reader (focus, Escape, labelled steps), reduced motion respected.
- In the Mushaf the "?" goes in the top bar, outside the page frame, so the page layout is unchanged.

## 2a. Feature tips

- A small card floating above the bottom bar. It moves nothing on the page and takes no focus. X closes it; it also leaves by itself after about 12 seconds.
- Shown after about 20 seconds in the app, at most once per opening and twice a day. Each tip is shown once; they start again only when all have been seen.
- Tips suit the page: a Mushaf tip in the Mushaf. A feature the person already uses is not suggested.
- Never while a guide card is open, during recitation or the adhan, while typing, or on the first visit (the cards do that job).
- The same switch turns off tips and automatic cards. These are not phone notifications and need no permission.

## 2b. A phrase with each adhan (religious content)

The owner asked for an encouraging phrase in each prayer's notification. Each wording was looked up in the six books the app already carries (`kutub-sittah-hadith-json-70b83d6`, ADR 0009). The text is copied from there by script, never typed or shortened inside a sentence, and shown with its book. Numbers are the numbers in this edition.

| Prayer | Owner's wording | In our edition | Proposed |
|---|---|---|---|
| Fajr | "…in congregation… under Allah's protection" | Without "in congregation" in the Arabic: Ibn Majah 3683 (whole), Muslim 1388 (longer) | Ibn Majah 3683 |
| Dhuhr | "Do not let work distract you from the prayer" | No such hadith found | Bukhari 5742, the deed most loved by Allah: "prayer at its time". Or the owner's sentence as the app's own reminder, without quotation marks or a source |
| Asr | "Whoever leaves the Asr prayer…" | Bukhari 541, exact | **Owner decides:** Bukhari 541 warns, and AGENTS.md §8 rules out fear as a motivator. Bukhari 561 ("the two cool prayers") encourages |
| Maghrib | "My nation remains upon the fitrah…" | Ibn Majah 423, with "until the stars cluster", which limits the meaning and must stay; Abu Dawud 418 has a longer form | Ibn Majah 423, the whole sentence |
| Isha | "Whoever prays Isha in congregation…" | Muslim 1386, exact | Muslim 1386, its first sentence |

- Nothing is graded by us. The edition has no grading field. Ibn Majah 423 carries the compiler's own remark that people differed over it. The final list should be seen by a scholarly reviewer; publishing before that is the owner's decision, as in ADR 0023, and is recorded in a new ADR 0027.
- The English app uses the edition's own English text, unchanged.
- Shown under the prayer's name and time in the notification, on the adhan screen, and under the next prayer on the website (which sends no prayer notifications). Not in the "before the prayer" reminder.
- The full-screen alarm: iOS draws it and our module passes a title only, so there the phrase appears on the adhan screen after opening. On Android our own alarm screen can show it, but Android is not tested yet.
- A switch in the alert settings turns the phrases off.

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
- The guide and tips contain no religious text: usage instructions only. The adhan phrases (§2b) are kept apart, and a test compares each with the source edition.
- The website page is server-rendered with its own title and description, added to the sitemap, and linked from the footer and home page.
- No new library, no database change.

## 6. Order of work

1. Owner approves this plan and answers §4 and the Dhuhr and Asr phrases in §2b.
2. The §4 changes, if approved.
3. Shared content in Arabic and English, with tests.
4. Website: cards, "?" button, full page, tips, phrase under the next prayer. Checked in iPhone Safari and on desktop, then deployed.
5. App: the same, plus the notification phrases, Release build on the simulator, in both languages and themes.
6. Every step of every task is followed on the website and checked against the app's code. Taps in the app cannot be scripted on this Mac, so the owner tries the app's cards by hand.
7. Retake store screenshots only where the "?" button changes them. Then back to the store accounts and release.

## Delivery (15 December 2026)

- **Website:** live, version `2ba3e37`.
- **App:** built in `mobile/src/features/guide/`, `mobile/src/app/guide.tsx`, `mobile/src/content/phrases.ts` and `mobile/src/features/audio/RangeForm.tsx`. Viewed on the iPhone simulator: cards, tip, full guide, adhan screen; the text of the scheduled notifications was read too.
- **Not tried yet:** pressing and swiping the cards by hand on a phone, the memorise form in the app, and anything on Android.
- **Full-screen alarms** show their title only; the phrase is on the adhan screen and in ordinary notifications.
- **Store screenshots** were taken before the "?" button and need retaking before submission.
- **Phrases:** the five still need a scholarly review.

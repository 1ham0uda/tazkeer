# 0015 — Everything a signed-in user saves follows the account

- Status: Approved by the project owner (9 December 2026: "انا عايز اللي يتحفظ في الاكونت، يعني اقدر افتح الاكونت من اي براوزر"; location kept with coordinates rounded to about 1 km, accepted in the same conversation). This changes the default in AGENTS.md §5 ("do not send precise user coordinates … reading history or worship activity to the server by default") for signed-in users only, by owner decision. The privacy wording still needs the privacy review listed in AGENTS.md §5.
- Date: 2026-12-09
- Updates: ADR 0012 (listening time was browser-only), ADR 0010 (state documents)

## Context

Bookmarks, the reading place, the tracker, adhkar counts, tasbih and fasting already followed the account (ADR 0007, 0008, 0010). Everything else was kept only in the browser, so a second browser started empty: the prayer location and method, the Hijri adjustment, the theme, Mushaf text size, tafsir/translation toggles, the reciter and playback choices, the last place listened to, and listening time.

## Decision

Signed out, nothing changes: all of it stays in the browser. Signed in:

- **Prayer** (`user_state` document `prayer`): location (source, city name, country, time zone, latitude and longitude **rounded to two decimals**, about 1 km), method, madhab, high-latitude rule, follow-GPS switch. Newer copy wins. When "my current location" follows the device to another city, the account is updated, so every device shows the current city's times.
- **Settings** (document `settings`): theme, Mushaf size, tafsir/translation toggles, Hijri adjustment, reciter, continuous playback, continue to next surah, page follows recitation, last place listened. Each field carries its own time; the server merges field by field under a row lock, so a change on one device never undoes a different change on another.
- **Listening time** (table `listening_time`: user, day, reciter, surah, seconds): devices send only the time added since their last send (kept meanwhile in the browser as "unsent", so a closed tab loses nothing) and the server adds it up. The API returns the last 400 days one by one and older time as one total, the same shape the tracker card already used. The tracker's "delete" removes the account's record too.
- **First sign-in on a browser that has old data**: settings come over with time 1 (an existing account copy wins), the prayer document is sent if the account has none, and listening time is sent once and removed from the browser.
- **Signing out** removes the account's copies from the browser: prayer location, listening time and the last place listened. Display choices (theme, text size) stay, as they say nothing about the person.
- Unchanged: prayer times, Qibla and Hijri dates are still calculated in the browser; the exact GPS position is never sent.

## Consequences

- Migration `007_account_everything`: `user_state` accepts `prayer` and `settings`; new `listening_time` table (deleted with the account).
- The privacy page has a new section listing what is kept in the account; prayer, Hijri, audio and tracker notes no longer say "this browser only".
- The mobile app can use the same documents and endpoints.

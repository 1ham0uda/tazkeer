# ADR 0010: Adhkar counts and tasbih follow the account

**Status:** Approved by the project owner on 8 December 2026.

## Decision

The owner asked that the adhkar counter continue on any device once the user is signed in, and asked for a tasbih (counter). Both now follow the account, in the same way as the tracker does (ADR 0008 update).

## Design

- **Storage.** The new table `user_state` (migration `003_user_state`) holds small per-user documents, each replaced whole:
  - `counts:YYYY-MM-DD` holds that day's tap counts. Keys are `<chapter>:<session>:<item>` for adhkar and `t:<id>` for tasbih.
  - `tasbih` holds the user's counters: their own labels, a target, and a lifetime total.
- **API.** `GET /api/state?name=` and `PUT /api/state {name, data, updatedAt}`:
  - the newer `updatedAt` wins; an older write is refused and the stored copy is returned;
  - the shapes are validated in `web/src/features/sync/state.ts`, which the mobile app will share;
  - day documents older than 400 days are deleted on write.
- **Browser.**
  - Signed out, counts and the tasbih list stay in the browser.
  - Signed in, they are saved after each change, debounced, and refreshed on page load and when the tab becomes visible.
  - Anything counted before signing in is merged: the larger count per key wins, and tasbih counters are merged by id.
  - Signing out or deleting the account clears the browser copy.
- **Tasbih labels.** The user writes them; the site does not ship dhikr text for the tasbih (AGENTS.md §3). The default counter is labelled with the UI word «تسبيح» / "Tasbih".
- **Privacy.** The privacy page states what is stored, with the same retention as the tracker. The counts carry no text, only keys and numbers.

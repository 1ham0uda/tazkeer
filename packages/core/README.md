# @tazkeer/core

Plain TypeScript shared by the website (`web/`) and the mobile app (`mobile/`), see ADR 0018.

Rules:

- No browser, Node, React or React Native APIs here: no `window`, `localStorage`, `fetch`, `document`, files or network. Each client passes those in.
- No religious text. Only rules, IDs, counts and calculations.
- Consumed as TypeScript source (no build step). Import with the folder path, e.g. `@tazkeer/core/prayer/calc`.

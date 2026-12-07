# Line Order - Project Context

Hockey defenseman line rotation manager. Mobile-first, no backend, localStorage only.

## Stack

React 19 + Vite 8. Single-page app, no routing.

## File Map

| File | Purpose |
|------|---------|
| `src/App.jsx` | All UI - roster, game, and game detail views |
| `src/rotation.js` | Rotation algorithm (`getNextShift`) |
| `src/storage.js` | localStorage read/write helpers |
| `src/index.css` | All styles |

## Key Docs

- [Rotation Algorithm](docs/rotation-algorithm.md) - deficit-based pairing, weight blending, variety, shift credit
- [Data Model](docs/data-model.md) - localStorage keys, player/game/event schemas
- [Game Flow](docs/game-flow.md) - pre-game setup, in-game actions, post-game review

## Design Decisions

- **No pre-set shift count**: game ends when the coach says so
- **Mixed shift log**: shift arrays and event objects coexist in one log; filter with `!e.type` for shifts only
- **No catch-up**: sat/added players re-enter at average credit, never get priority to "make up" missed time
- **Weight intensity**: blends weights toward average so weighted players get a slight edge, not a dramatic one
- **Manual override**: coach can bypass the algorithm for any shift (1 or 2 players)
- **Spread target**: shifts are spaced evenly - players can't go on-off-on; ideal gap derived from target share
- **Weight-mismatch penalty**: high-weight players paired with low-weight players by default; two high-weight players only pair as last resort
- **Upcoming pairings**: next 3 pairings shown during gameplay, recalculated on every state change

## Status

v0.0.25. Modern light mode redesign, spread target, weight-mismatch penalty, upcoming pairings, player colors, auto-capitalize, sorted running totals, GitHub link in header.

# Line Order

A mobile-first hockey defenseman rotation manager. Helps coaches fairly distribute ice time across 7 defensemen (2 on ice at a time) with weighted preferences, locked pairings, and mid-game adjustments.

## Features

- **Weighted rotation algorithm** - deficit-based pairing with intensity slider to control how much weights affect ice time distribution
- **Locked pairings** - force specific players to always play together
- **Drag-and-drop roster** - reorder players to influence initial rotation
- **Sit/Swap** - sit players mid-game for injury, penalty, or discipline without catch-up shifts
- **Add players mid-game** - new players enter the rotation fairly without catching up
- **Send Manual** - override the algorithm and manually pick 1 or 2 players for the next shift (useful for penalty kills)
- **Running totals** - live shift counts and percentages per player during a game
- **Game history** - auto-named games with opponent tracking, stats, and shift logs
- **LocalStorage persistence** - roster and game history persist across sessions

## Stack

- React 19
- Vite 8
- No backend - all data in localStorage

## Getting Started

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

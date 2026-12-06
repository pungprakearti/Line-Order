# Game Flow

How a game session works from start to finish.

## Pre-Game (Roster View)

1. Add/remove/rename players on the roster
2. Drag to reorder (affects initial rotation priority)
3. Set player weights with +/- buttons (1-10)
4. Configure locked pairings if needed
5. Adjust weight intensity slider (persists across games)
6. Press **Start Game**

## During Game (Game View)

### Core Loop

1. App shows "Next up: Player A & Player B" (computed by the algorithm)
2. Coach presses **On Ice** to send them out and auto-compute the next pair
3. Repeat until coach presses **End Game**

### Mid-Game Actions

| Action | How | Effect |
|--------|-----|--------|
| **Sit/Swap** | Button in Running Totals table | Removes player from rotation, logs event. No catch-up when they return. |
| **Send Manual** | Accordion - select 1-2 players | Overrides algorithm for the next pair. Supports solo (1 player) for penalty kills. |
| **Add Player** | Accordion - type name, press Add | New player enters rotation at average credit (no catch-up). Goes to bottom if not everyone has shifted yet. |
| **Adjust Weights** | Accordion - +/- buttons | Change weights mid-game to affect future pair selection. |
| **Weight Intensity** | Accordion - slider | Adjust how much weights matter for the rest of the game. |

### End Game

- Pressing **End Game** saves the current on-ice pair as the final shift
- Game is saved to history with stats and full shift log
- Returns to Roster View

## Post-Game (Game Detail View)

- View stats table (player, shifts, percentage)
- View full shift log with colored event markers (sat = red, back in = green, added = blue)
- Edit opponent name (saves immediately)
- Delete games from history with the X button

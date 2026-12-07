# Rotation Algorithm

The core pairing logic lives in `src/rotation.js` and exports `getNextShift()` and `getUpcomingShifts()`.

## Goal

Pick the fairest next pair of defensemen, balancing ice time according to player weights while keeping pairings varied, spacing shifts evenly, and pairing high-weight players with low-weight players.

## How It Works

### 1. Weight Blending (Intensity)

Raw weights are blended toward the group average using the intensity slider (0-1):

```
effectiveWeight = avgWeight + (weight - avgWeight) * intensity
```

- **intensity = 0**: all players treated equally regardless of weight
- **intensity = 1**: full weight ratios apply
- **default = 0.3**: slight advantage for weighted players

### 2. Target Share

Each player's target share of ice time is their effective weight divided by the total effective weight across all active players.

### 3. Deficit Scoring

For each player, the deficit is:

```
deficit = targetShare - (actualShifts / totalShifts)
```

A positive deficit means the player is behind on ice time.

### 4. Spread Target

Each player has an ideal gap between shifts based on their target share:

```
idealGap = 1 / targetShare
```

If a player's actual gap (shifts since they last played) is below their ideal gap, a penalty is applied that discourages picking them too soon. The penalty scales linearly - playing immediately after sitting out just one shift gets the maximum penalty, while being at or above the ideal gap gets no penalty.

This prevents weighted players from clumping together (on-off-on pattern) and distributes their shifts evenly across the game.

### 5. Weight-Mismatch Penalty

Pairs where both players have above-average weight receive a scoring penalty. The penalty scales with how far above average both players are. This ensures high-weight (veteran) players are paired with low-weight (newer) players for mentoring, unless the coach manually overrides.

### 6. Pair Selection

All valid pairs are generated from the eligible pool (everyone except the pair currently on ice). Each pair is scored by their combined deficit + spread penalties + mismatch penalty.

Pairs are sorted in tiers (scores rounded to `* 20`) so that similarly-scored pairs compete on **variety** instead of raw deficit. Within a tier, the least-used pairing wins.

### 7. Constraints

- **On-ice exclusion**: the current pair can't be scheduled next
- **Locked pairings**: a locked player can only pair with their locked partner
- **Sat players**: filtered out before `getNextShift` is called

## Upcoming Pairings Preview

`getUpcomingShifts()` simulates the next N shifts by repeatedly calling `getNextShift()` with a progressively extended shift log. The UI shows the next 3 pairings ("Next up", "On deck", "In the hole") and recalculates whenever game state changes (shift logged, sit/unsit, weight change, manual override).

## Shift Credit (Mid-Game Additions)

When a player is added mid-game, they receive a `shiftCredit` value equal to the current average shift count. This prevents them from getting catch-up priority. If not everyone has had a shift yet, they get `avg + 1` to go to the bottom of the queue.

## Mixed Shift Log

The `shiftLog` array contains both shift entries (arrays of player IDs) and event objects (`{type: 'sat'|'unsit'|'added', playerId}`). The algorithm filters to shift-only entries (`!e.type`) before computing.

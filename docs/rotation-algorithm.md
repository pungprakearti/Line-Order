# Rotation Algorithm

The core pairing logic lives in `src/rotation.js` and exports a single function: `getNextShift()`.

## Goal

Pick the fairest next pair of defensemen, balancing ice time according to player weights while keeping pairings varied and avoiding scheduling the pair currently on ice.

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

### 4. Pair Selection

All valid pairs are generated from the eligible pool (everyone except the pair currently on ice). Each pair is scored by their combined deficit.

Pairs are sorted in tiers (scores rounded to `* 20`) so that similarly-scored pairs compete on **variety** instead of raw deficit. Within a tier, the least-used pairing wins.

### 5. Constraints

- **On-ice exclusion**: the current pair can't be scheduled next
- **Locked pairings**: a locked player can only pair with their locked partner
- **Sat players**: filtered out before `getNextShift` is called

## Shift Credit (Mid-Game Additions)

When a player is added mid-game, they receive a `shiftCredit` value equal to the current average shift count. This prevents them from getting catch-up priority. If not everyone has had a shift yet, they get `avg + 1` to go to the bottom of the queue.

## Mixed Shift Log

The `shiftLog` array contains both shift entries (arrays of player IDs) and event objects (`{type: 'sat'|'unsit'|'added', playerId}`). The algorithm filters to shift-only entries (`!e.type`) before computing.

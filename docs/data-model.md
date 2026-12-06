# Data Model

All data is persisted to `localStorage`. No backend.

## localStorage Keys

| Key | Type | Description |
|-----|------|-------------|
| `lineorder_roster` | `Player[]` | The player roster, reused across games |
| `lineorder_games` | `Game[]` | All saved game records |
| `lineorder_intensity` | `number` | Weight intensity slider value (0-1) |

## Player

```js
{
  id: number,      // auto-incrementing integer
  name: string,    // display name
  weight: number   // 1-10, affects ice time share
}
```

## Game

Saved when "End Game" is pressed. The final on-ice pair is included.

```js
{
  name: string,         // auto-generated: "M-D-YYYY-N"
  opponent: string,     // editable before and after the game
  date: string,         // ISO timestamp
  totalShifts: number,
  shiftLog: (Shift | Event)[],
  stats: { [playerId]: PlayerStats },
  playerIds: number[]
}
```

## Shift

An array of 1-2 player IDs: `[id1, id2]` or `[id1]` (solo/penalty kill).

## Event

Logged inline in the shift log to record mid-game changes.

```js
{ type: 'sat',   playerId: number, afterShift: number }
{ type: 'unsit', playerId: number, afterShift: number }
{ type: 'added', playerId: number }
```

## PlayerStats (in Game)

```js
{
  name: string,
  shifts: number,
  percentage: string   // e.g. "14.3"
}
```

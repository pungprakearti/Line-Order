export function generateRotation(players, lockedPairs) {
  if (players.length < 2) return [];

  const totalWeight = players.reduce((sum, p) => sum + p.weight, 0);
  const targetShifts = Math.max(14, players.length * 3);

  const targetPerPlayer = {};
  for (const p of players) {
    targetPerPlayer[p.id] = (p.weight / totalWeight) * targetShifts * 2;
  }

  const shifts = [];
  const shiftCounts = {};
  for (const p of players) shiftCounts[p.id] = 0;

  const lockedMap = new Map();
  for (const lp of lockedPairs) {
    lockedMap.set(lp[0], lp[1]);
    lockedMap.set(lp[1], lp[0]);
  }

  for (let i = 0; i < targetShifts; i++) {
    const lastPair = shifts.length > 0 ? shifts[shifts.length - 1] : [];
    const onIce = new Set(lastPair);

    const eligible = players.filter(p => !onIce.has(p.id));

    // If fewer than 2 eligible (e.g. only 3 players), allow one repeat
    const pool = eligible.length >= 2 ? eligible : players;

    const sorted = [...pool].sort((a, b) => {
      const aDeficit = targetPerPlayer[a.id] - shiftCounts[a.id];
      const bDeficit = targetPerPlayer[b.id] - shiftCounts[b.id];
      return bDeficit - aDeficit;
    });

    let pair = null;

    // Try the player with the biggest deficit first
    for (const candidate of sorted) {
      const lockedPartner = lockedMap.get(candidate.id);
      if (lockedPartner !== undefined) {
        // Only use locked pair if partner is also eligible (not on ice)
        if (!onIce.has(lockedPartner) || eligible.length < 2) {
          pair = [candidate.id, lockedPartner];
          break;
        }
      }
    }

    if (!pair) {
      const first = sorted[0];
      const second = sorted.find(p => p.id !== first.id);
      pair = [first.id, second.id];
    }

    shifts.push(pair);
    shiftCounts[pair[0]]++;
    shiftCounts[pair[1]]++;
  }

  return shifts;
}

export function generateRotation(players, lockedPairs) {
  if (players.length < 2) return [];

  const totalWeight = players.reduce((sum, p) => sum + p.weight, 0);
  const targetShifts = Math.max(14, players.length * 3);

  const targetPerPlayer = {};
  for (const p of players) {
    targetPerPlayer[p.id] = Math.round((p.weight / totalWeight) * targetShifts * 2);
  }

  const shifts = [];
  const shiftCounts = {};
  for (const p of players) shiftCounts[p.id] = 0;

  const lockedSet = new Set(lockedPairs.map(lp => `${lp[0]}-${lp[1]}`));

  function isLocked(a, b) {
    return lockedSet.has(`${a}-${b}`) || lockedSet.has(`${b}-${a}`);
  }

  function getLockedPartner(id) {
    for (const lp of lockedPairs) {
      if (lp[0] === id) return lp[1];
      if (lp[1] === id) return lp[0];
    }
    return null;
  }

  for (let i = 0; i < targetShifts; i++) {
    const sortedPlayers = [...players].sort((a, b) => {
      const aDeficit = targetPerPlayer[a.id] - shiftCounts[a.id];
      const bDeficit = targetPerPlayer[b.id] - shiftCounts[b.id];
      return bDeficit - aDeficit;
    });

    let pair = null;

    for (const p of sortedPlayers) {
      const partner = getLockedPartner(p.id);
      if (partner !== null) {
        pair = [p.id, partner];
        break;
      }
    }

    if (!pair) {
      const first = sortedPlayers[0];
      const remaining = sortedPlayers.slice(1).filter(p => !isLocked(first.id, p.id) || lockedPairs.some(lp =>
        (lp[0] === first.id && lp[1] === p.id) || (lp[1] === first.id && lp[0] === p.id)
      ));
      const second = remaining.length > 0 ? remaining[0] : sortedPlayers[1];
      pair = [first.id, second.id];
    }

    shifts.push(pair);
    shiftCounts[pair[0]]++;
    shiftCounts[pair[1]]++;
  }

  return shifts;
}

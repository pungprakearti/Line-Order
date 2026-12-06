export function generateRotation(players, lockedPairs) {
  if (players.length < 2) return [];

  const totalWeight = players.reduce((sum, p) => sum + p.weight, 0);
  const targetShifts = Math.max(14, players.length * 3);

  const targetShare = {};
  for (const p of players) {
    targetShare[p.id] = p.weight / totalWeight;
  }

  const shifts = [];
  const shiftCounts = {};
  for (const p of players) shiftCounts[p.id] = 0;

  const lockedSet = new Set();
  const lockedMap = new Map();
  for (const lp of lockedPairs) {
    lockedMap.set(lp[0], lp[1]);
    lockedMap.set(lp[1], lp[0]);
    lockedSet.add(lp[0]);
    lockedSet.add(lp[1]);
  }

  function pairKey(a, b) {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  // Track how many times each pair has been used for variety
  const pairUsage = {};

  for (let i = 0; i < targetShifts; i++) {
    const lastPair = shifts.length > 0 ? shifts[shifts.length - 1] : [];
    const onIce = new Set(lastPair);

    const totalPlayerShifts = Object.values(shiftCounts).reduce((a, b) => a + b, 0) || 1;

    function deficit(id) {
      return targetShare[id] - (shiftCounts[id] / totalPlayerShifts);
    }

    const eligible = players.filter(p => !onIce.has(p.id));
    const pool = eligible.length >= 2 ? eligible : players;

    const candidates = [];
    for (let a = 0; a < pool.length; a++) {
      for (let b = a + 1; b < pool.length; b++) {
        const p1 = pool[a];
        const p2 = pool[b];

        // Locked players can only pair with their locked partner
        if (lockedSet.has(p1.id) && lockedMap.get(p1.id) !== p2.id) continue;
        if (lockedSet.has(p2.id) && lockedMap.get(p2.id) !== p1.id) continue;

        const score = deficit(p1.id) + deficit(p2.id);
        const pk = pairKey(p1.id, p2.id);
        const usage = pairUsage[pk] || 0;

        candidates.push({ pair: [p1.id, p2.id], score, usage });
      }
    }

    // Sort by: highest deficit first, break ties by least-used pairing
    candidates.sort((a, b) => {
      // Bucket scores into tiers so similar deficits don't prevent variety
      const tierA = Math.round(a.score * 20);
      const tierB = Math.round(b.score * 20);
      if (tierA !== tierB) return tierB - tierA;
      return a.usage - b.usage;
    });

    const chosen = candidates.length > 0
      ? candidates[0].pair
      : [pool[0].id, pool[1].id];

    const ck = pairKey(chosen[0], chosen[1]);
    pairUsage[ck] = (pairUsage[ck] || 0) + 1;

    shifts.push(chosen);
    shiftCounts[chosen[0]]++;
    shiftCounts[chosen[1]]++;
  }

  return shifts;
}

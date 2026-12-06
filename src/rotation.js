export function getNextShift(players, lockedPairs, shiftLog, intensity, shiftCredit = {}) {
  if (players.length < 2) return null;

  // Filter to only actual shift pairs (exclude sat/unsit events)
  const shifts = shiftLog.filter(e => !e.type);

  // Blend weights toward the average based on intensity (0 = equal, 1 = full weights)
  const avgWeight = players.reduce((sum, p) => sum + p.weight, 0) / players.length;
  const effectiveWeight = {};
  for (const p of players) {
    effectiveWeight[p.id] = avgWeight + (p.weight - avgWeight) * intensity;
  }

  const totalWeight = Object.values(effectiveWeight).reduce((a, b) => a + b, 0);
  const targetShare = {};
  for (const p of players) {
    targetShare[p.id] = effectiveWeight[p.id] / totalWeight;
  }

  const shiftCounts = {};
  for (const p of players) shiftCounts[p.id] = shiftCredit[p.id] || 0;
  for (const pair of shifts) {
    for (const id of pair) {
      if (shiftCounts[id] !== undefined) shiftCounts[id]++;
    }
  }

  const totalPlayerShifts = Object.values(shiftCounts).reduce((a, b) => a + b, 0) || 1;

  function deficit(id) {
    return targetShare[id] - (shiftCounts[id] / totalPlayerShifts);
  }

  const lastPair = shifts.length > 0 ? shifts[shifts.length - 1] : [];
  const onIce = new Set(lastPair);

  const lockedMap = new Map();
  const lockedSet = new Set();
  for (const lp of lockedPairs) {
    lockedMap.set(lp[0], lp[1]);
    lockedMap.set(lp[1], lp[0]);
    lockedSet.add(lp[0]);
    lockedSet.add(lp[1]);
  }

  function pairKey(a, b) {
    return a < b ? `${a}-${b}` : `${b}-${a}`;
  }

  const pairUsage = {};
  for (const pair of shifts) {
    const pk = pairKey(pair[0], pair[1]);
    pairUsage[pk] = (pairUsage[pk] || 0) + 1;
  }

  const eligible = players.filter(p => !onIce.has(p.id));
  const pool = eligible.length >= 2 ? eligible : players;

  const candidates = [];
  for (let a = 0; a < pool.length; a++) {
    for (let b = a + 1; b < pool.length; b++) {
      const p1 = pool[a];
      const p2 = pool[b];

      if (lockedSet.has(p1.id) && lockedMap.get(p1.id) !== p2.id) continue;
      if (lockedSet.has(p2.id) && lockedMap.get(p2.id) !== p1.id) continue;

      const score = deficit(p1.id) + deficit(p2.id);
      const pk = pairKey(p1.id, p2.id);
      const usage = pairUsage[pk] || 0;

      candidates.push({ pair: [p1.id, p2.id], score, usage });
    }
  }

  candidates.sort((a, b) => {
    const tierA = Math.round(a.score * 20);
    const tierB = Math.round(b.score * 20);
    if (tierA !== tierB) return tierB - tierA;
    return a.usage - b.usage;
  });

  return candidates.length > 0 ? candidates[0].pair : [pool[0].id, pool[1].id];
}

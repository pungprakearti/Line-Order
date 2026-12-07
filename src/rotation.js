export function getNextShift(players, lockedPairs, shiftLog, intensity, shiftCredit = {}) {
  if (players.length < 2) return null;

  const shifts = shiftLog.filter(e => !e.type);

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

  // Spread target: compute how many shifts since each player last played
  const lastPlayed = {};
  for (const p of players) lastPlayed[p.id] = -Infinity;
  for (let i = 0; i < shifts.length; i++) {
    for (const id of shifts[i]) {
      if (lastPlayed[id] !== undefined) lastPlayed[id] = i;
    }
  }

  function gapSinceLastShift(id) {
    if (lastPlayed[id] === -Infinity) return Infinity;
    return shifts.length - lastPlayed[id];
  }

  // Ideal gap: how many shifts between appearances based on target share
  // A player with targetShare 0.5 should play every 2 shifts, so idealGap = 1/targetShare
  // but they share shifts with a partner, so the gap is roughly (1/targetShare)/1
  function idealGap(id) {
    return 1 / targetShare[id];
  }

  // Spread penalty: if a player's gap is below their ideal, penalize them
  function spreadPenalty(id) {
    const gap = gapSinceLastShift(id);
    if (gap === Infinity) return 0;
    const ideal = idealGap(id);
    if (gap >= ideal) return 0;
    // Stronger penalty the closer to 0 gap (just played)
    const ratio = gap / ideal;
    return -0.15 * (1 - ratio);
  }

  // Weight-mismatch penalty: penalize pairs where both players are above average weight
  function mismatchPenalty(p1, p2) {
    const w1 = players.find(p => p.id === p1).weight;
    const w2 = players.find(p => p.id === p2).weight;
    if (w1 > avgWeight && w2 > avgWeight) {
      const excess = ((w1 - avgWeight) + (w2 - avgWeight)) / avgWeight;
      return -0.1 * excess;
    }
    return 0;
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

      const score = deficit(p1.id) + deficit(p2.id)
        + spreadPenalty(p1.id) + spreadPenalty(p2.id)
        + mismatchPenalty(p1.id, p2.id);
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

export function getUpcomingShifts(players, lockedPairs, shiftLog, intensity, shiftCredit = {}, count = 3) {
  const upcoming = [];
  let simLog = [...shiftLog];

  for (let i = 0; i < count; i++) {
    const pair = getNextShift(players, lockedPairs, simLog, intensity, shiftCredit);
    if (!pair) break;
    upcoming.push(pair);
    simLog = [...simLog, pair];
  }

  return upcoming;
}

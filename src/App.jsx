import { useState, useEffect } from 'react';
import { loadRoster, saveRoster, loadGames, saveGame, generateGameName } from './storage';
import { generateRotation } from './rotation';

const VIEWS = { ROSTER: 'roster', GAME: 'game', HISTORY: 'history', GAME_DETAIL: 'game_detail' };

function makeId(players) {
  if (players.length === 0) return 1;
  return Math.max(...players.map(p => p.id)) + 1;
}

function App() {
  const [view, setView] = useState(VIEWS.ROSTER);
  const [players, setPlayers] = useState(() => loadRoster());
  const [lockedPairs, setLockedPairs] = useState([]);
  const [rotation, setRotation] = useState([]);
  const [currentShift, setCurrentShift] = useState(0);
  const [shiftLog, setShiftLog] = useState([]);
  const [gameName, setGameName] = useState('');
  const [games, setGames] = useState(() => loadGames());
  const [selectedGame, setSelectedGame] = useState(null);

  useEffect(() => { saveRoster(players); }, [players]);

  function addPlayer() {
    setPlayers([...players, { id: makeId(players), name: '', weight: 1 }]);
  }

  function removePlayer(id) {
    setPlayers(players.filter(p => p.id !== id));
    setLockedPairs(lockedPairs.filter(lp => lp[0] !== id && lp[1] !== id));
  }

  function updatePlayer(id, field, value) {
    setPlayers(players.map(p => p.id === id ? { ...p, [field]: value } : p));
  }

  function addLockedPair() {
    if (players.length < 2) return;
    setLockedPairs([...lockedPairs, [players[0].id, players[1].id]]);
  }

  function removeLockedPair(index) {
    setLockedPairs(lockedPairs.filter((_, i) => i !== index));
  }

  function updateLockedPair(index, pos, value) {
    const updated = [...lockedPairs];
    updated[index] = [...updated[index]];
    updated[index][pos] = Number(value);
    setLockedPairs(updated);
  }

  function startGame() {
    const rot = generateRotation(players, lockedPairs);
    setRotation(rot);
    setCurrentShift(0);
    setShiftLog([]);
    setGameName(generateGameName());
    setView(VIEWS.GAME);
  }

  function sendOnIce() {
    if (currentShift >= rotation.length) return;
    const pair = rotation[currentShift];
    setShiftLog([...shiftLog, pair]);
    setCurrentShift(currentShift + 1);
  }

  function endGame() {
    const finalLog = currentShift < rotation.length
      ? [...shiftLog, rotation[currentShift]]
      : shiftLog;

    const stats = {};
    for (const p of players) stats[p.id] = { name: p.name, shifts: 0 };
    for (const pair of finalLog) {
      for (const id of pair) {
        if (stats[id]) stats[id].shifts++;
      }
    }
    const totalShifts = finalLog.length;
    for (const id in stats) {
      stats[id].percentage = totalShifts > 0
        ? ((stats[id].shifts / totalShifts) * 100).toFixed(1)
        : '0.0';
    }

    const game = {
      name: gameName,
      date: new Date().toISOString(),
      totalShifts,
      shiftLog: finalLog,
      stats,
      playerIds: players.map(p => p.id),
    };
    saveGame(game);
    setGames([...games, game]);
    setView(VIEWS.ROSTER);
  }

  function regenerateRemaining() {
    const remaining = generateRotation(players, lockedPairs);
    setRotation([...rotation.slice(0, currentShift), ...remaining]);
  }

  function getShiftCounts() {
    const counts = {};
    for (const p of players) counts[p.id] = 0;
    for (const pair of shiftLog) {
      for (const id of pair) {
        if (counts[id] !== undefined) counts[id]++;
      }
    }
    return counts;
  }

  function playerName(id) {
    const p = players.find(p => p.id === id);
    if (!p) return 'Unknown';
    return p.name || `Player ${players.indexOf(p) + 1}`;
  }

  if (view === VIEWS.ROSTER) {
    return (
      <div>
        <h1>Line Order</h1>

        <div className="section">
          <h2>Roster</h2>
          {players.map(p => (
            <div key={p.id} className="player-row">
              <input
                type="text"
                placeholder="Name"
                value={p.name}
                onChange={e => updatePlayer(p.id, 'name', e.target.value)}
              />
              <label>Wt:</label>
              <input
                type="number"
                min="1"
                max="10"
                value={p.weight}
                onChange={e => updatePlayer(p.id, 'weight', Math.max(1, parseInt(e.target.value) || 1))}
              />
              <button onClick={() => removePlayer(p.id)}>X</button>
            </div>
          ))}
          <button onClick={addPlayer}>+ Add Player</button>
        </div>

        <div className="section">
          <h2>Locked Pairings</h2>
          {lockedPairs.map((lp, i) => (
            <div key={i} className="lock-row">
              <select value={lp[0]} onChange={e => updateLockedPair(i, 0, e.target.value)}>
                {players.map(p => (
                  <option key={p.id} value={p.id}>{p.name || `Player ${players.indexOf(p) + 1}`}</option>
                ))}
              </select>
              <span>+</span>
              <select value={lp[1]} onChange={e => updateLockedPair(i, 1, e.target.value)}>
                {players.map(p => (
                  <option key={p.id} value={p.id}>{p.name || `Player ${players.indexOf(p) + 1}`}</option>
                ))}
              </select>
              <button onClick={() => removeLockedPair(i)}>X</button>
            </div>
          ))}
          <button onClick={addLockedPair} disabled={players.length < 2}>+ Add Locked Pair</button>
        </div>

        <div className="section">
          <button onClick={startGame} disabled={players.length < 2}>Start Game</button>
        </div>

        <div className="section">
          <h2>Game History</h2>
          {games.length === 0 && <p>No games yet.</p>}
          {games.map((g, i) => (
            <div key={i} style={{ marginBottom: 4 }}>
              <button className="nav-btn" onClick={() => { setSelectedGame(g); setView(VIEWS.GAME_DETAIL); }}>
                {g.name} ({g.totalShifts} shifts)
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === VIEWS.GAME) {
    const counts = getShiftCounts();
    const totalPlayed = shiftLog.length;
    const currentPair = currentShift < rotation.length ? rotation[currentShift] : null;
    const gameOver = currentShift >= rotation.length;

    return (
      <div>
        <h1>Game: {gameName}</h1>
        <p>Shift {currentShift + 1} of {rotation.length}</p>

        {currentPair && (
          <div className="current-pair">
            Next up: {playerName(currentPair[0])} & {playerName(currentPair[1])}
          </div>
        )}

        {gameOver && <div className="current-pair">All shifts complete</div>}

        {!gameOver && (
          <button className="on-ice-btn" onClick={sendOnIce}>
            On Ice
          </button>
        )}

        <button className="end-game-btn" onClick={endGame}>
          End Game
        </button>

        <div className="section" style={{ marginTop: 12 }}>
          <h2>Running Totals</h2>
          <table>
            <thead>
              <tr><th>Player</th><th>Shifts</th><th>%</th></tr>
            </thead>
            <tbody>
              {players.map(p => (
                <tr key={p.id}>
                  <td>{p.name || `Player ${players.indexOf(p) + 1}`}</td>
                  <td>{counts[p.id] || 0}</td>
                  <td>{totalPlayed > 0 ? ((counts[p.id] || 0) / totalPlayed * 100).toFixed(1) : '0.0'}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="section">
          <h2>Adjust & Regenerate</h2>
          {players.map(p => (
            <div key={p.id} className="player-row">
              <span>{p.name || `Player ${players.indexOf(p) + 1}`}</span>
              <label>Wt:</label>
              <input
                type="number"
                min="1"
                max="10"
                value={p.weight}
                onChange={e => updatePlayer(p.id, 'weight', Math.max(1, parseInt(e.target.value) || 1))}
              />
            </div>
          ))}
          <button onClick={regenerateRemaining}>Regenerate Remaining Shifts</button>
        </div>

        <div className="section">
          <h2>Shift Log</h2>
          {shiftLog.length === 0 && <p>No shifts played yet.</p>}
          {shiftLog.map((pair, i) => (
            <div key={i}>
              #{i + 1}: {playerName(pair[0])} & {playerName(pair[1])}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === VIEWS.GAME_DETAIL) {
    const g = selectedGame;
    return (
      <div>
        <button className="nav-btn" onClick={() => setView(VIEWS.ROSTER)}>Back</button>
        <h1>{g.name}</h1>
        <p>Total shifts: {g.totalShifts}</p>
        <table>
          <thead>
            <tr><th>Player</th><th>Shifts</th><th>%</th></tr>
          </thead>
          <tbody>
            {Object.entries(g.stats).map(([id, s]) => (
              <tr key={id}>
                <td>{s.name || `Player ${id}`}</td>
                <td>{s.shifts}</td>
                <td>{s.percentage}%</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 style={{ marginTop: 12 }}>Shift Log</h2>
        {g.shiftLog.map((pair, i) => (
          <div key={i}>
            #{i + 1}: {g.stats[pair[0]]?.name || pair[0]} & {g.stats[pair[1]]?.name || pair[1]}
          </div>
        ))}
      </div>
    );
  }

  return null;
}

export default App;

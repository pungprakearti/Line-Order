import React, { useState, useEffect, useRef } from 'react';
import { version } from '../package.json';
import { loadRoster, saveRoster, loadGames, saveGame, saveAllGames, generateGameName } from './storage';
import { getNextShift, getUpcomingShifts } from './rotation';

const VIEWS = { ROSTER: 'roster', GAME: 'game', GAME_DETAIL: 'game_detail' };

const PLAYER_COLORS = [
  '#2563eb', // blue
  '#dc2626', // red
  '#059669', // green
  '#7c3aed', // purple
  '#0891b2', // teal
  '#ea580c', // orange
  '#92400e', // brown
  '#be185d', // dark pink
  '#4338ca', // indigo
  '#b91c1c', // dark red
];

function weightColor(weight) {
  if (weight <= 1) return '#333';
  if (weight <= 2) return '#b91c1c';
  if (weight <= 3) return '#dc2626';
  if (weight <= 4) return '#ef4444';
  return '#f87171';
}

function capitalizeName(name) {
  return name.replace(/\b\w/g, c => c.toUpperCase());
}

function SmallButton({ onClick, disabled, bg = '#555', color = 'white', variant, children }) {
  const isVariant = variant === 'minus' || variant === 'plus';
  const variantColor = variant === 'minus' ? '#ea580c' : variant === 'plus' ? '#2563eb' : null;
  const btnStyle = isVariant
    ? { background: 'white', color: variantColor, border: `2px solid ${variantColor}` }
    : { background: bg, color };
  return (
    <button className="small-btn" style={btnStyle} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

function GameButton({ onClick, disabled, bg = '#16a34a', style, children }) {
  return (
    <button className="game-btn" style={{ background: bg, ...style }} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

function makeId(players) {
  if (players.length === 0) return 1;
  return Math.max(...players.map(p => p.id)) + 1;
}

function App() {
  const [view, setView] = useState(VIEWS.ROSTER);
  const [players, setPlayers] = useState(() => loadRoster());
  const [lockedPairs, setLockedPairs] = useState([]);
  const [shiftLog, setShiftLog] = useState([]);
  const [nextPair, setNextPair] = useState(null);
  const [gameName, setGameName] = useState('');
  const [games, setGames] = useState(() => loadGames());
  const [selectedGame, setSelectedGame] = useState(null);
  const [intensity, setIntensity] = useState(() => {
    const saved = localStorage.getItem('lineorder_intensity');
    return saved !== null ? parseFloat(saved) : 0.3;
  });
  const [satPlayers, setSatPlayers] = useState(new Set());
  const [shiftCredit, setShiftCredit] = useState({});
  const [newPlayerName, setNewPlayerName] = useState('');
  const [opponent, setOpponent] = useState('');
  const [manualSelection, setManualSelection] = useState(new Set());
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  useEffect(() => { saveRoster(players); }, [players]);

  function activePlayers() {
    return players.filter(p => !satPlayers.has(p.id));
  }

  function toggleSat(id) {
    const next = new Set(satPlayers);
    const sitting = !next.has(id);
    if (sitting) {
      next.add(id);
    } else {
      next.delete(id);
    }
    setSatPlayers(next);

    const entry = { type: sitting ? 'sat' : 'unsit', playerId: id, afterShift: shiftLog.length };
    setShiftLog([...shiftLog, entry]);

    const active = players.filter(p => !next.has(p.id));
    if (active.length >= 2) {
      const pair = getNextShift(active, lockedPairs, shiftLog, intensity, shiftCredit);
      setNextPair(pair);
    } else {
      setNextPair(null);
    }
  }

  function addPlayer() {
    setPlayers([...players, { id: makeId(players), name: '', weight: 1 }]);
  }

  function handleDragStart(index) {
    setDragIndex(index);
  }

  function handleDragOver(e, index) {
    e.preventDefault();
    setDragOverIndex(index);
  }

  function handleDrop(index) {
    if (dragIndex === null || dragIndex === index) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }
    const updated = [...players];
    const [moved] = updated.splice(dragIndex, 1);
    updated.splice(index, 0, moved);
    setPlayers(updated);
    setDragIndex(null);
    setDragOverIndex(null);
  }

  function handleDragEnd() {
    setDragIndex(null);
    setDragOverIndex(null);
  }

  // Touch drag support
  const touchState = React.useRef({ startY: 0, index: null, el: null });

  function handleTouchStart(e, index) {
    const touch = e.touches[0];
    touchState.current = { startY: touch.clientY, index, el: e.currentTarget };
    setDragIndex(index);
  }

  function handleTouchMove(e, index) {
    e.preventDefault();
    const touch = e.touches[0];
    const elements = document.querySelectorAll('.player-row[data-draggable]');
    for (let i = 0; i < elements.length; i++) {
      const rect = elements[i].getBoundingClientRect();
      if (touch.clientY >= rect.top && touch.clientY <= rect.bottom) {
        setDragOverIndex(i);
        break;
      }
    }
  }

  function handleTouchEnd() {
    if (dragIndex !== null && dragOverIndex !== null && dragIndex !== dragOverIndex) {
      const updated = [...players];
      const [moved] = updated.splice(dragIndex, 1);
      updated.splice(dragOverIndex, 0, moved);
      setPlayers(updated);
    }
    setDragIndex(null);
    setDragOverIndex(null);
  }

  function removePlayer(id) {
    setPlayers(players.filter(p => p.id !== id));
    setLockedPairs(lockedPairs.filter(lp => lp[0] !== id && lp[1] !== id));
  }

  function updatePlayer(id, field, value) {
    setPlayers(players.map(p => p.id === id ? { ...p, [field]: value } : p));
  }

  function unusedForLocking() {
    return players.filter(p => !lockedPairs.some(lp => lp[0] === p.id || lp[1] === p.id));
  }

  function addLockedPair() {
    const available = unusedForLocking();
    if (available.length < 2) return;
    setLockedPairs([...lockedPairs, [available[0].id, available[1].id]]);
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

  function computeNext(log) {
    const pair = getNextShift(players, lockedPairs, log, intensity);
    setNextPair(pair);
  }

  function startGame() {
    const log = [];
    setShiftLog(log);
    setSatPlayers(new Set());
    setShiftCredit({});
    setNewPlayerName('');
    setOpponent('');
    setGameName(generateGameName());
    setView(VIEWS.GAME);
    const pair = getNextShift(players, lockedPairs, log, intensity);
    setNextPair(pair);
  }

  const lastSendTime = useRef(0);
  function sendOnIce() {
    if (!nextPair) return;
    const now = Date.now();
    if (now - lastSendTime.current < 300) return;
    lastSendTime.current = now;
    const newLog = [...shiftLog, nextPair];
    setShiftLog(newLog);
    const active = activePlayers();
    if (active.length >= 2) {
      const pair = getNextShift(active, lockedPairs, newLog, intensity, shiftCredit);
      setNextPair(pair);
    } else {
      setNextPair(null);
    }
  }

  function endGame() {
    const finalLog = nextPair ? [...shiftLog, nextPair] : shiftLog;

    const stats = {};
    for (const p of players) stats[p.id] = { name: p.name, shifts: 0 };
    for (const entry of finalLog) {
      if (entry.type) continue;
      for (const id of entry) {
        if (stats[id]) stats[id].shifts++;
      }
    }
    const totalShifts = finalLog.filter(e => !e.type).length;
    const totalPShifts = finalLog.filter(e => !e.type).reduce((sum, pair) => sum + pair.length, 0);
    for (const id in stats) {
      stats[id].percentage = totalPShifts > 0
        ? ((stats[id].shifts / totalPShifts) * 100).toFixed(1)
        : '0.0';
    }

    const game = {
      name: gameName,
      opponent,
      date: new Date().toISOString(),
      totalShifts,
      shiftLog: finalLog,
      stats,
      playerIds: players.map(p => p.id),
    };
    saveGame(game);
    setGames([...games, game]);
    setNextPair(null);
    setView(VIEWS.ROSTER);
  }

  function addPlayerMidGame() {
    if (!newPlayerName.trim()) return;
    const id = makeId(players);
    const newPlayer = { id, name: capitalizeName(newPlayerName.trim()), weight: 1 };
    const updatedPlayers = [...players, newPlayer];
    setPlayers(updatedPlayers);
    setNewPlayerName('');

    const counts = {};
    for (const p of players) counts[p.id] = 0;
    for (const entry of shiftLog) {
      if (entry.type) continue;
      for (const pid of entry) {
        if (counts[pid] !== undefined) counts[pid]++;
      }
    }

    const everyoneHasShifted = players
      .filter(p => !satPlayers.has(p.id))
      .every(p => (counts[p.id] || 0) > 0);

    // Give credit equal to the average so they don't get catch-up priority
    const activeCounts = Object.values(counts).filter((_, i) => !satPlayers.has(players[i]?.id));
    const avg = activeCounts.length > 0
      ? activeCounts.reduce((a, b) => a + b, 0) / activeCounts.length
      : 0;

    const newCredit = { ...shiftCredit };
    if (everyoneHasShifted) {
      // Enter rotation immediately but at average credit (no catch-up)
      newCredit[id] = Math.floor(avg);
    } else {
      // Go to the bottom - give them more credit than average so others go first
      newCredit[id] = Math.ceil(avg) + 1;
    }
    setShiftCredit(newCredit);

    // Add log entry
    setShiftLog([...shiftLog, { type: 'added', playerId: id }]);

    // Recalculate next pair with updated roster
    const active = updatedPlayers.filter(p => !satPlayers.has(p.id));
    if (active.length >= 2) {
      const pair = getNextShift(active, lockedPairs, shiftLog, intensity, newCredit);
      setNextPair(pair);
    }
  }

  function getShiftCounts() {
    const counts = {};
    for (const p of players) counts[p.id] = 0;
    for (const entry of shiftLog) {
      if (entry.type) continue;
      for (const id of entry) {
        if (counts[id] !== undefined) counts[id]++;
      }
    }
    return counts;
  }

  function shiftOnlyLog() {
    return shiftLog.filter(e => !e.type);
  }

  function toggleManualSelect(id) {
    const next = new Set(manualSelection);
    if (next.has(id)) {
      next.delete(id);
    } else {
      if (next.size >= 2) return;
      next.add(id);
    }
    setManualSelection(next);
  }

  function sendManual() {
    const ids = [...manualSelection];
    if (ids.length < 1 || ids.length > 2) return;
    setNextPair(ids);
    setManualSelection(new Set());
  }

  function deleteGame(index) {
    const updated = games.filter((_, i) => i !== index);
    setGames(updated);
    saveAllGames(updated);
  }

  function playerName(id) {
    const p = players.find(p => p.id === id);
    if (!p) return 'Unknown';
    return p.name || `Player ${players.indexOf(p) + 1}`;
  }

  function playerColor(id) {
    return PLAYER_COLORS[id % PLAYER_COLORS.length];
  }

  function coloredName(id) {
    return <span style={{ color: playerColor(id), fontWeight: 'bold' }}>{playerName(id)}</span>;
  }

  if (view === VIEWS.ROSTER) {
    return (
      <div>
        <h1 style={{ display: 'flex', alignItems: 'center' }}>
          <span style={{ flex: 1 }}>Line Order <span style={{ fontSize: '0.6em', fontWeight: 400, color: '#9ca3af' }}>v{version}</span></span>
          <a href="https://github.com/pungprakearti/Line-Order" target="_blank" rel="noopener noreferrer" style={{ lineHeight: 0 }}>
            <svg height="24" width="24" viewBox="0 0 16 16" fill="#9ca3af">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
            </svg>
          </a>
        </h1>

        <div className="section">
          <h2>Roster</h2>
          {players.map((p, idx) => (
            <div
              key={p.id}
              className={`player-row${dragOverIndex === idx ? ' drag-over' : ''}${dragIndex === idx ? ' dragging' : ''}`}
              data-draggable
              draggable
              onDragStart={() => handleDragStart(idx)}
              onDragOver={e => handleDragOver(e, idx)}
              onDrop={() => handleDrop(idx)}
              onDragEnd={handleDragEnd}
              onTouchStart={e => handleTouchStart(e, idx)}
              onTouchMove={e => handleTouchMove(e, idx)}
              onTouchEnd={handleTouchEnd}
            >
              <span className="drag-handle">&#9776;</span>
              <input
                type="text"
                placeholder="Name"
                value={p.name}
                onChange={e => updatePlayer(p.id, 'name', e.target.value)}
                onBlur={e => updatePlayer(p.id, 'name', capitalizeName(e.target.value))}
              />
              <SmallButton variant="minus" onClick={() => updatePlayer(p.id, 'weight', Math.max(1, p.weight - 1))} disabled={p.weight <= 1}>-</SmallButton>
              <span className="weight-display" style={{ color: weightColor(p.weight) }}>{p.weight}</span>
              <SmallButton variant="plus" onClick={() => updatePlayer(p.id, 'weight', Math.min(10, p.weight + 1))} disabled={p.weight >= 10}>+</SmallButton>
              <SmallButton onClick={() => removePlayer(p.id)} bg="#c00">X</SmallButton>
            </div>
          ))}
          <GameButton onClick={addPlayer} bg="#888">+ Add Player</GameButton>
        </div>

        <div className="section">
          <h2>Locked Pairings</h2>
          {lockedPairs.map((lp, i) => (
            <div key={i} className="lock-row">
              <select value={lp[0]} onChange={e => updateLockedPair(i, 0, e.target.value)}>
                {players.filter(p => p.id !== lp[1]).map(p => (
                  <option key={p.id} value={p.id}>{p.name || `Player ${players.indexOf(p) + 1}`}</option>
                ))}
              </select>
              <span>+</span>
              <select value={lp[1]} onChange={e => updateLockedPair(i, 1, e.target.value)}>
                {players.filter(p => p.id !== lp[0]).map(p => (
                  <option key={p.id} value={p.id}>{p.name || `Player ${players.indexOf(p) + 1}`}</option>
                ))}
              </select>
              <SmallButton onClick={() => removeLockedPair(i)} bg="#c00">X</SmallButton>
            </div>
          ))}
          <GameButton onClick={addLockedPair} disabled={unusedForLocking().length < 2} bg="#888">+ Add Locked Pair</GameButton>
          {unusedForLocking().length === 1 && (
            <p style={{ color: '#c00', marginTop: 8 }}>
              {playerName(unusedForLocking()[0].id)} is not in a locked pair and won't be scheduled. Add them to a pair or remove a lock to include them.
            </p>
          )}
        </div>

        <details className="accordion">
          <summary><h2>Weight Intensity</h2></summary>
          <div className="accordion-body">
            <p>
              <input
                type="range"
                min="0"
                max="1"
                step="0.25"
                value={intensity}
                onChange={e => {
                  const val = parseFloat(e.target.value);
                  setIntensity(val);
                  localStorage.setItem('lineorder_intensity', val.toString());
                }}
                style={{ width: '100%' }}
              />
            </p>
            <p>
              {intensity === 0 ? 'Equal ice time' :
               intensity <= 0.25 ? 'Slight weight advantage' :
               intensity <= 0.5 ? 'Moderate weight advantage' :
               intensity <= 0.75 ? 'Strong weight advantage' :
               'Full weight ratios'}
              {' '}({Math.round(intensity * 100)}%)
            </p>
          </div>
        </details>

        <GameButton onClick={startGame} disabled={players.length < 2}>Start Game</GameButton>

        <details className="accordion">
          <summary><h2>Game History</h2></summary>
          <div className="accordion-body">
            {games.length === 0 && <p>No games yet.</p>}
            {games.map((g, i) => (
              <div key={i} style={{ display: 'flex', gap: 4, alignItems: 'center', marginBottom: 8 }}>
                <GameButton onClick={() => { setSelectedGame(g); setView(VIEWS.GAME_DETAIL); }} bg="#888" style={{ marginBottom: 0, flex: 1 }}>
                  {g.name}{g.opponent ? ` vs ${g.opponent}` : ''}
                </GameButton>
                <SmallButton onClick={() => deleteGame(i)} bg="#c00">X</SmallButton>
              </div>
            ))}
          </div>
        </details>
      </div>
    );
  }

  if (view === VIEWS.GAME) {
    const counts = getShiftCounts();
    const totalPlayerShifts = shiftOnlyLog().reduce((sum, pair) => sum + pair.length, 0);
    const active = activePlayers();
    const upcoming = active.length >= 2
      ? getUpcomingShifts(active, lockedPairs, shiftLog, intensity, shiftCredit, 5)
      : [];

    return (
      <div>
        <h1>Game: {gameName}</h1>
        <div className="player-row" style={{ marginBottom: 8 }}>
          <label>vs:</label>
          <input
            type="text"
            placeholder="Opponent"
            value={opponent}
            onChange={e => setOpponent(e.target.value)}
          />
        </div>
        <p>Shift {shiftOnlyLog().length + 1}</p>

        {nextPair && (
          <div className="current-pair">
            Next up: {coloredName(nextPair[0])}{nextPair.length > 1 ? <> &amp;&nbsp;{coloredName(nextPair[1])}</> : ' (solo)'}
          </div>
        )}

        {!nextPair && activePlayers().length < 2 && (
          <div className="current-pair" style={{ background: '#fef2f2', borderColor: '#fecaca' }}>
            Not enough active players - unsit someone to continue
          </div>
        )}

        <GameButton onClick={sendOnIce} disabled={!nextPair}>
          Line Change
        </GameButton>

        {upcoming.length > 1 && (
          <details className="section accordion">
            <summary><h2>Order</h2></summary>
            <div className="accordion-body">
              {upcoming.slice(1).map((pair, i) => (
                <div key={i} className="upcoming-item">
                  <span className="upcoming-number">{i + 2}.</span>
                  <span>{coloredName(pair[0])}{pair.length > 1 ? <> &amp; {coloredName(pair[1])}</> : ' (solo)'}</span>
                </div>
              ))}
            </div>
          </details>
        )}

        <details className="section accordion">
          <summary><h2>Send Manual</h2></summary>
          <div className="accordion-body">
            {players.filter(p => !satPlayers.has(p.id)).map(p => (
              <label key={p.id} className="manual-player-option">
                <input
                  type="checkbox"
                  checked={manualSelection.has(p.id)}
                  onChange={() => toggleManualSelect(p.id)}
                  disabled={!manualSelection.has(p.id) && manualSelection.size >= 2}
                />
                <span>{p.name || `Player ${players.indexOf(p) + 1}`}</span>
              </label>
            ))}
            <button
              onClick={sendManual}
              disabled={manualSelection.size < 1}
              style={{ marginTop: 8, width: '100%' }}
            >
              Send ({manualSelection.size} selected)
            </button>
          </div>
        </details>

        <div className="section">
          <h2>Running Totals</h2>
          <table>
            <thead>
              <tr><th>Player</th><th>Shifts</th><th>%</th><th></th></tr>
            </thead>
            <tbody>
              {[...players].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0)).map(p => {
                const isSat = satPlayers.has(p.id);
                return (
                  <tr key={p.id} style={isSat ? { opacity: 0.4, textDecoration: 'line-through' } : {}}>
                    <td><span style={{ color: playerColor(p.id), fontWeight: 'bold' }}>{p.name || `Player ${players.indexOf(p) + 1}`}</span>{isSat ? ' (SAT)' : ''}</td>
                    <td>{counts[p.id] || 0}</td>
                    <td>{totalPlayerShifts > 0 ? ((counts[p.id] || 0) / totalPlayerShifts * 100).toFixed(1) : '0.0'}%</td>
                    <td>
                      <SmallButton onClick={() => toggleSat(p.id)}>
                        {isSat ? 'Back In' : 'Sit/Swap'}
                      </SmallButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <details className="section accordion">
          <summary><h2>Add Player</h2></summary>
          <div className="accordion-body">
            <div className="player-row">
              <input
                type="text"
                placeholder="Player name"
                value={newPlayerName}
                onChange={e => setNewPlayerName(e.target.value)}
              />
              <button onClick={addPlayerMidGame} disabled={!newPlayerName.trim()}>Add</button>
            </div>
          </div>
        </details>

        <details className="section accordion">
          <summary><h2>Adjust Weights</h2></summary>
          <div className="accordion-body">
            {players.map(p => (
              <div key={p.id} className="player-row">
                <span style={{ flex: 1, color: playerColor(p.id), fontWeight: 'bold', fontSize: 16 }}>{p.name || `Player ${players.indexOf(p) + 1}`}</span>
                <SmallButton variant="minus" onClick={() => updatePlayer(p.id, 'weight', Math.max(1, p.weight - 1))} disabled={p.weight <= 1}>-</SmallButton>
                <span className="weight-display" style={{ color: weightColor(p.weight) }}>{p.weight}</span>
                <SmallButton variant="plus" onClick={() => updatePlayer(p.id, 'weight', Math.min(10, p.weight + 1))} disabled={p.weight >= 10}>+</SmallButton>
              </div>
            ))}
          </div>
        </details>

        <details className="section accordion">
          <summary><h2>Weight Intensity</h2></summary>
          <div className="accordion-body">
            <p>
              <input
                type="range"
                min="0"
                max="1"
                step="0.25"
                value={intensity}
                onChange={e => {
                  const val = parseFloat(e.target.value);
                  setIntensity(val);
                  localStorage.setItem('lineorder_intensity', val.toString());
                }}
                style={{ width: '100%' }}
              />
            </p>
            <p>
              {intensity === 0 ? 'Equal ice time' :
               intensity <= 0.25 ? 'Slight weight advantage' :
               intensity <= 0.5 ? 'Moderate weight advantage' :
               intensity <= 0.75 ? 'Strong weight advantage' :
               'Full weight ratios'}
              {' '}({Math.round(intensity * 100)}%)
            </p>
          </div>
        </details>

        <GameButton onClick={endGame} bg="#c00">
          End Game
        </GameButton>

        <div className="section">
          <h2>Shift Log</h2>
          {shiftLog.length === 0 && <p>No shifts played yet.</p>}
          {(() => {
            let shiftNum = 0;
            return shiftLog.map((entry, i) => {
              if (entry.type === 'sat') {
                return (
                  <div key={i} style={{ color: '#c00', fontStyle: 'italic' }}>
                    -- {playerName(entry.playerId)} sat --
                  </div>
                );
              }
              if (entry.type === 'unsit') {
                return (
                  <div key={i} style={{ color: '#080', fontStyle: 'italic' }}>
                    -- {playerName(entry.playerId)} back in --
                  </div>
                );
              }
              if (entry.type === 'added') {
                return (
                  <div key={i} style={{ color: '#06c', fontStyle: 'italic' }}>
                    -- {playerName(entry.playerId)} added --
                  </div>
                );
              }
              shiftNum++;
              return (
                <div key={i}>
                  {shiftNum}. {coloredName(entry[0])}{entry.length > 1 ? <> &amp; {coloredName(entry[1])}</> : ' (solo)'}
                </div>
              );
            });
          })()}
        </div>
      </div>
    );
  }

  if (view === VIEWS.GAME_DETAIL) {
    const g = selectedGame;
    const gameIndex = games.findIndex(game => game.name === g.name && game.date === g.date);

    function updateGameOpponent(value) {
      const updatedGame = { ...g, opponent: value };
      const updated = [...games];
      if (gameIndex !== -1) updated[gameIndex] = updatedGame;
      setGames(updated);
      setSelectedGame(updatedGame);
      saveAllGames(updated);
    }

    return (
      <div>
        <button className="nav-btn" onClick={() => setView(VIEWS.ROSTER)}>Back</button>
        <h1>{g.name}</h1>
        <div className="player-row" style={{ marginBottom: 8 }}>
          <label>vs:</label>
          <input
            type="text"
            placeholder="Opponent"
            value={g.opponent || ''}
            onChange={e => updateGameOpponent(e.target.value)}
          />
        </div>
        <p>Total shifts: {g.totalShifts}</p>
        <table>
          <thead>
            <tr><th>Player</th><th>Shifts</th><th>%</th></tr>
          </thead>
          <tbody>
            {Object.entries(g.stats).sort((a, b) => b[1].shifts - a[1].shifts).map(([id, s]) => (
              <tr key={id}>
                <td>{s.name || `Player ${id}`}</td>
                <td>{s.shifts}</td>
                <td>{s.percentage}%</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 style={{ marginTop: 12 }}>Shift Log</h2>
        {(() => {
          let shiftNum = 0;
          return g.shiftLog.map((entry, i) => {
            if (entry.type === 'sat') {
              return (
                <div key={i} style={{ color: '#c00', fontStyle: 'italic' }}>
                  -- {g.stats[entry.playerId]?.name || entry.playerId} sat --
                </div>
              );
            }
            if (entry.type === 'unsit') {
              return (
                <div key={i} style={{ color: '#080', fontStyle: 'italic' }}>
                  -- {g.stats[entry.playerId]?.name || entry.playerId} back in --
                </div>
              );
            }
            if (entry.type === 'added') {
              return (
                <div key={i} style={{ color: '#06c', fontStyle: 'italic' }}>
                  -- {g.stats[entry.playerId]?.name || entry.playerId} added --
                </div>
              );
            }
            shiftNum++;
            return (
              <div key={i}>
                {shiftNum}. {g.stats[entry[0]]?.name || entry[0]}{entry.length > 1 ? ` & ${g.stats[entry[1]]?.name || entry[1]}` : ' (solo)'}
              </div>
            );
          });
        })()}
      </div>
    );
  }

  return null;
}

export default App;

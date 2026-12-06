const ROSTER_KEY = 'lineorder_roster';
const GAMES_KEY = 'lineorder_games';

export function loadRoster() {
  try {
    const data = JSON.parse(localStorage.getItem(ROSTER_KEY));
    if (data && Array.isArray(data)) return data;
  } catch {}
  return [];
}

export function saveRoster(roster) {
  localStorage.setItem(ROSTER_KEY, JSON.stringify(roster));
}

export function loadGames() {
  try {
    const data = JSON.parse(localStorage.getItem(GAMES_KEY));
    if (data && Array.isArray(data)) return data;
  } catch {}
  return [];
}

export function saveGame(game) {
  const games = loadGames();
  games.push(game);
  localStorage.setItem(GAMES_KEY, JSON.stringify(games));
}

export function saveAllGames(games) {
  localStorage.setItem(GAMES_KEY, JSON.stringify(games));
}

export function generateGameName() {
  const now = new Date();
  const dateStr = `${now.getMonth() + 1}-${now.getDate()}-${now.getFullYear()}`;
  const games = loadGames();
  const todaysGames = games.filter(g => g.name.startsWith(dateStr));
  const num = todaysGames.length + 1;
  return `${dateStr}-${num}`;
}

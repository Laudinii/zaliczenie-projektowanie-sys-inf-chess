// Ranking: wyniki partii w localStorage i zakładka Ranking (Zadanie 7).

const RESULTS_KEY = 'szachy.results';
const LEVEL_POINTS = { easy: 1, medium: 3, hard: 5 };
const RESULT_SHARE = { win: 1, draw: 0.5, loss: 0 };
const REASON_NAMES = {
  checkmate: 'Mat', stalemate: 'Pat', draw: 'Remis', timeout: 'Czas', resignation: 'Poddanie',
};

function isValidResult(entry) {
  const isCount = (value) => Number.isFinite(value) && value >= 0;
  return entry !== null && typeof entry === 'object'
    && typeof entry.nick === 'string'
    && typeof entry.date === 'string' && !Number.isNaN(Date.parse(entry.date))
    && Object.hasOwn(LEVEL_POINTS, entry.level)
    && Object.hasOwn(RESULT_SHARE, entry.result)
    && Object.hasOwn(REASON_NAMES, entry.reason)
    && (entry.color === 'w' || entry.color === 'b')
    && isCount(entry.moves) && isCount(entry.duration) && isCount(entry.points);
}

// Niepoprawny JSON daje pusty ranking, a pojedyncze uszkodzone wpisy są pomijane.
function getResults(level) {
  let results = null;
  try {
    results = JSON.parse(localStorage.getItem(RESULTS_KEY));
  } catch (e) {
    // Brak dostępu do localStorage albo niepoprawny JSON.
  }
  if (!Array.isArray(results)) return [];
  return results.filter((entry) => isValidResult(entry) && (!level || entry.level === level));
}

// result: { nick, level, color, result, reason, moves, duration }.
// Identyfikator, datę i punkty dopisuje ta funkcja.
function saveResult(result) {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: new Date().toISOString(),
    ...result,
    points: LEVEL_POINTS[result.level] * RESULT_SHARE[result.result],
  };
  try {
    localStorage.setItem(RESULTS_KEY, JSON.stringify([...getResults(), entry]));
  } catch (e) {
    // Bez localStorage partia kończy się normalnie, tylko bez wpisu w rankingu.
  }
  renderRanking();
}

function clearResults() {
  try {
    localStorage.removeItem(RESULTS_KEY);
  } catch (e) {
    // Bez localStorage nie ma czego czyścić.
  }
  renderRanking();
}

// --- Zakładka Ranking ---

const renderRanking = (function () {
  'use strict';

  const LEVEL_NAMES = { easy: 'Łatwy', medium: 'Średni', hard: 'Trudny' };
  const COLOR_NAMES = { w: 'Białe', b: 'Czarne' };
  const RESULT_NAMES = { win: 'Wygrana', loss: 'Porażka', draw: 'Remis' };

  // Wartości, według których sortują się kolumny. Klucze to data-sort z nagłówków.
  const SORT_VALUES = {
    date: (entry) => Date.parse(entry.date),
    nick: (entry) => entry.nick,
    level: (entry) => LEVEL_POINTS[entry.level], // od łatwego do trudnego
    color: (entry) => COLOR_NAMES[entry.color],
    result: (entry) => RESULT_SHARE[entry.result], // od porażki do wygranej
    reason: (entry) => REASON_NAMES[entry.reason],
    moves: (entry) => entry.moves,
    duration: (entry) => entry.duration,
    points: (entry) => entry.points,
  };

  const byId = (id) => document.getElementById(id);
  const filterButtons = Array.from(document.querySelectorAll('#ranking-filters button'));
  const sortButtons = Array.from(document.querySelectorAll('#ranking-games [data-sort]'));
  const clearButton = byId('ranking-clear');
  const clearDialog = byId('ranking-clear-dialog');
  const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'short', timeStyle: 'short' });

  let levelFilter = ''; // '' = wszystkie poziomy
  let sort = { key: 'date', descending: true };

  const formatNumber = (value) => value.toLocaleString('pl-PL');
  const countResults = (entries, result) => entries.filter((entry) => entry.result === result).length;
  const sumPoints = (entries) => entries.reduce((sum, entry) => sum + entry.points, 0);

  function formatDuration(duration) {
    const total = Math.round(duration);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor(total / 60) % 60;
    const seconds = String(total % 60).padStart(2, '0');
    return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}` : `${minutes}:${seconds}`;
  }

  function createRow(values) {
    const row = document.createElement('tr');
    row.append(...values.map((value) => {
      const cell = document.createElement('td');
      cell.textContent = value;
      return cell;
    }));
    return row;
  }

  function compare(a, b) {
    return typeof a === 'string' ? a.localeCompare(b, 'pl') : a - b;
  }

  // Przy równych wartościach nowsze partie są wyżej.
  function sortResults(results) {
    const valueOf = SORT_VALUES[sort.key];
    const direction = sort.descending ? -1 : 1;
    return [...results].sort((a, b) => direction * compare(valueOf(a), valueOf(b))
      || SORT_VALUES.date(b) - SORT_VALUES.date(a));
  }

  function fastestMateText(results) {
    const mates = results
      .filter((entry) => entry.result === 'win' && entry.reason === 'checkmate')
      .sort((a, b) => a.moves - b.moves || a.duration - b.duration);
    if (!mates.length) return 'Brak';
    const { moves, nick, level } = mates[0];
    return `Ruchy: ${moves} (${nick}, poziom ${LEVEL_NAMES[level].toLowerCase()})`;
  }

  function winRateText(level) {
    const entries = getResults(level);
    if (!entries.length) return 'Brak partii';
    return `${Math.round((100 * countResults(entries, 'win')) / entries.length)}%`;
  }

  function renderSummary(results) {
    byId('ranking-points').textContent = formatNumber(sumPoints(results));
    byId('ranking-record').textContent = ['win', 'draw', 'loss']
      .map((result) => countResults(results, result)).join(' / ');
    byId('ranking-fastest').textContent = fastestMateText(results);
    // Porównanie poziomów ma sens tylko w całości, więc nie zależy od filtra.
    for (const level of Object.keys(LEVEL_NAMES)) {
      byId(`ranking-rate-${level}`).textContent = winRateText(level);
    }
  }

  function renderPlayers(results) {
    const entriesByNick = new Map();
    for (const entry of results) {
      if (!entriesByNick.has(entry.nick)) entriesByNick.set(entry.nick, []);
      entriesByNick.get(entry.nick).push(entry);
    }
    const players = Array.from(entriesByNick, ([nick, entries]) => ({
      nick,
      points: sumPoints(entries),
      wins: countResults(entries, 'win'),
      games: entries.length,
    }));
    players.sort((a, b) => b.points - a.points || b.wins - a.wins || compare(a.nick, b.nick));
    byId('ranking-players-body').replaceChildren(...players.map(({ nick, points, wins, games }, index) => (
      createRow([index + 1, nick, formatNumber(points), wins, games]))));
  }

  function renderGames(results) {
    for (const button of sortButtons) {
      const header = button.closest('th');
      if (button.dataset.sort === sort.key) {
        header.setAttribute('aria-sort', sort.descending ? 'descending' : 'ascending');
      } else {
        header.removeAttribute('aria-sort');
      }
    }
    byId('ranking-games-body').replaceChildren(...sortResults(results).map((entry) => createRow([
      dateFormat.format(new Date(entry.date)),
      entry.nick,
      LEVEL_NAMES[entry.level],
      COLOR_NAMES[entry.color],
      RESULT_NAMES[entry.result],
      REASON_NAMES[entry.reason],
      entry.moves,
      formatDuration(entry.duration),
      formatNumber(entry.points),
    ])));
  }

  function render() {
    const results = getResults(levelFilter);
    for (const button of filterButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.level === levelFilter));
    }
    clearButton.disabled = !getResults().length;

    renderSummary(results);
    renderPlayers(results);
    renderGames(results);

    byId('ranking-tables').hidden = !results.length;
    byId('ranking-empty').hidden = results.length > 0;
    byId('ranking-empty').textContent = levelFilter
      ? 'Brak partii na tym poziomie.'
      : 'Brak partii. Wynik pojawi się tu po zakończeniu pierwszej gry.';
  }

  for (const button of filterButtons) {
    button.addEventListener('click', () => {
      levelFilter = button.dataset.level;
      render();
    });
  }

  // Pierwszy klik: tekst od A do Z, reszta od największej wartości. Kolejny odwraca kierunek.
  for (const button of sortButtons) {
    button.addEventListener('click', () => {
      const key = button.dataset.sort;
      const isText = ['nick', 'color', 'reason'].includes(key);
      sort = { key, descending: key === sort.key ? !sort.descending : !isText };
      render();
    });
  }

  clearButton.addEventListener('click', () => clearDialog.showModal());
  byId('ranking-clear-cancel').addEventListener('click', () => clearDialog.close());
  byId('ranking-clear-confirm').addEventListener('click', () => {
    clearDialog.close();
    clearResults();
  });

  // Partia zakończona w innej karcie przeglądarki.
  window.addEventListener('storage', render);

  render();
  return render;
})();

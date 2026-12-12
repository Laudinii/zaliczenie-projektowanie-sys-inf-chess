// Interfejs gry: plansza, panel ustawień, zegar, koniec partii (Zadania 4-6).

(function () {
  'use strict';

  const PROMOTION_TYPES = ['q', 'r', 'b', 'n'];
  const CAPTURED_ORDER = 'qrbnp';
  const BOT_DELAY = { min: 300, max: 600 }; // ms
  const LEVEL_NAMES = { easy: 'łatwy', medium: 'średni', hard: 'trudny' };
  const HINT_LEVEL = 'hard'; // podpowiedź jest zawsze najlepsza, niezależnie od poziomu bota
  const HINT_DELAY = 50; // ms, żeby plansza zdążyła się odświeżyć, gdy nie ma Workera
  const NICK_KEY = 'szachy.nick';
  const LEARNING_KEY = 'szachy.learning';
  const DEFAULT_NICK = 'Gracz';
  const CLOCK_REFRESH = 200; // ms, tylko odświeżanie; czas liczy się z Date.now()
  const LOW_TIME = 30000; // ms
  const RESULT_TITLES = { win: 'Wygrana', loss: 'Przegrana', draw: 'Remis' };

  const boardElement = document.getElementById('board');
  const statusElement = document.getElementById('game-status');
  const botMoveElement = document.getElementById('bot-move');
  const historyElement = document.getElementById('move-history');
  const capturedElements = {
    w: document.getElementById('captured-white'),
    b: document.getElementById('captured-black'),
  };
  const nickInput = document.getElementById('player-nick');
  const levelSelect = document.getElementById('bot-level');
  const colorSelect = document.getElementById('player-color');
  const timeSelect = document.getElementById('time-limit');
  const learningCheckbox = document.getElementById('learning-mode');
  const hintElement = document.getElementById('learning-hint');
  const resignButton = document.getElementById('resign');
  const playerBars = ['player-top', 'player-bottom'].map((id) => {
    const bar = document.getElementById(id);
    return {
      name: bar.querySelector('.player-bar__name'),
      clock: bar.querySelector('.player-bar__clock'),
    };
  });
  const gameOverDialog = document.getElementById('game-over-dialog');
  const promotionDialog = document.getElementById('promotion-dialog');
  const promotionChoices = document.getElementById('promotion-choices');

  // Stan partii ustawia startGame(). Poziom, kolor i czas są kopią z panelu,
  // więc zmiana ustawień w trakcie gry działa dopiero od następnej partii.
  let game;
  let level;
  let playerColor;
  let timeLimit; // ms na gracza, 0 = bez limitu
  let startedAt;
  let outcome; // null w trakcie gry, potem { result, reason }
  let captured; // typy zbitych figur według ich koloru
  let flipped = false;
  let selected = null; // nazwa zaznaczonego pola, np. 'e2'
  let targets = []; // legalne ruchy zaznaczonej figury
  let lastMove = null;
  let hint = null; // ruch sugerowany w trybie nauki
  let hintRequest = null; // znacznik trwającego liczenia podpowiedzi

  // --- Rysowanie ---

  const isBotTurn = () => !outcome && game.turn() !== playerColor;
  const isPlayerTurn = () => !outcome && game.turn() === playerColor;

  const drawBoard = createBoardView({
    boardElement,
    ranksElement: document.getElementById('board-ranks'),
    filesElement: document.getElementById('board-files'),
    onSquareClick,
  });

  function renderBoard() {
    boardElement.classList.toggle('board--locked', !isPlayerTurn());
    drawBoard(game, { flipped, selected, targets, lastMove, hint });
  }

  function statusText() {
    if (outcome) return `${RESULT_TITLES[outcome.result]}. ${reasonText()}`;
    let turnText = game.turn() === 'w' ? 'Ruch białych' : 'Ruch czarnych';
    if (isBotTurn()) turnText = 'Bot myśli…';
    return game.inCheck() ? `Szach! ${turnText}` : turnText;
  }

  function reasonText() {
    const won = outcome.result === 'win';
    switch (outcome.reason) {
      case 'checkmate': return won ? 'Mat: król bota nie ma ucieczki.' : 'Mat: Twój król nie ma ucieczki.';
      case 'stalemate': return 'Pat: brak legalnego ruchu, a król nie jest w szachu.';
      case 'timeout': return won ? 'Botowi skończył się czas.' : 'Skończył Ci się czas.';
      case 'resignation': return 'Partia poddana.';
      default: return drawText();
    }
  }

  // status() zwraca dla tych remisów samo 'draw', więc rodzaj ustalamy tutaj.
  function drawText() {
    if (game._isInsufficientMaterial()) return 'Za mało figur, żeby dać mata.';
    if (game._isThreefold()) return 'Ta sama pozycja powtórzyła się trzy razy.';
    return '50 ruchów bez bicia i ruchu pionem.';
  }

  // Opis ruchu bota (dla czytnika ekranu) i podpowiedzi w trybie nauki.
  function moveText({ from, to, flags, promotion }, piece) {
    if (flags === 'k') return 'krótka roszada';
    if (flags === 'q') return 'długa roszada';
    let text = `${PIECE_NAMES[piece.color][piece.type]} z ${from} na ${to}`;
    if (flags === 'e') text += ', bicie w przelocie';
    else if (flags.includes('c')) text += ', bicie';
    if (promotion) text += `, promocja: ${PIECE_NAMES[piece.color][promotion]}`;
    return text;
  }

  function renderHistory() {
    const moves = game.history();
    const rows = [];
    for (let i = 0; i < moves.length; i += 2) {
      const row = document.createElement('li');
      for (const text of [`${i / 2 + 1}.`, moves[i], moves[i + 1] || '']) {
        const cell = document.createElement('span');
        cell.textContent = text;
        row.append(cell);
      }
      rows.push(row);
    }
    historyElement.replaceChildren(...rows);
    historyElement.scrollTop = historyElement.scrollHeight;
  }

  function renderCaptured() {
    for (const color of ['w', 'b']) {
      const types = [...captured[color]]
        .sort((a, b) => CAPTURED_ORDER.indexOf(a) - CAPTURED_ORDER.indexOf(b));
      const names = types.map((type) => PIECE_NAMES[color][type]).join(', ');
      capturedElements[color].setAttribute('aria-label', names || 'brak');
      capturedElements[color].replaceChildren(...types.map((type) => createPiece({ type, color })));
    }
  }

  const nick = () => nickInput.value.trim() || DEFAULT_NICK;

  // Bez dziesiątych części, zaokrąglone w górę: 0:00 oznacza naprawdę koniec czasu.
  function formatTime(ms) {
    const seconds = Math.ceil(ms / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  function renderPlayers() {
    playerBars.forEach(({ name, clock }, position) => {
      const color = (position === 1) === flipped ? 'b' : 'w'; // pozycja 1 to pasek pod planszą
      const time = timeLeft(color);
      name.textContent = color === playerColor ? nick() : `Bot (${LEVEL_NAMES[level]})`;
      clock.hidden = !timeLimit;
      clock.textContent = formatTime(time);
      clock.classList.toggle('player-bar__clock--active', !outcome && game.turn() === color);
      clock.classList.toggle('player-bar__clock--low', time < LOW_TIME);
    });
  }

  function render() {
    renderBoard();
    renderPlayers();
    resignButton.disabled = Boolean(outcome);
    renderHistory();
    renderCaptured();
    statusElement.textContent = statusText();
  }

  // --- Zegar ---

  // remaining to czas z początku bieżącego ruchu. Zużycie w tym ruchu zawsze wynika
  // z różnicy Date.now(), więc uśpiona karta przeglądarki nie opóźnia zegara.
  let remaining = { w: 0, b: 0 };
  let turnStartedAt = 0;
  let clockTimer = null;

  function timeLeft(color) {
    const used = !outcome && game.turn() === color ? Date.now() - turnStartedAt : 0;
    return Math.max(0, remaining[color] - used);
  }

  // Kończy partię, jeśli strona na ruchu nie ma już czasu.
  function checkTimeout() {
    if (outcome || !timeLimit || timeLeft(game.turn()) > 0) return;
    finishGame(isPlayerTurn() ? 'loss' : 'win', 'timeout');
  }

  function tick() {
    checkTimeout();
    if (!outcome) renderPlayers();
  }

  // --- Początek i koniec partii ---

  function startGame() {
    stopBot();
    clearInterval(clockTimer);
    promotionDialog.close();
    gameOverDialog.close();

    level = levelSelect.value;
    playerColor = colorSelect.value;
    if (playerColor === 'random') playerColor = Math.random() < 0.5 ? 'w' : 'b';
    timeLimit = Number(timeSelect.value) * 60000;

    game = new Chess();
    outcome = null;
    captured = { w: [], b: [] };
    flipped = playerColor === 'b';
    selected = null;
    targets = [];
    lastMove = null;
    botMoveElement.textContent = '';

    startedAt = Date.now();
    turnStartedAt = startedAt;
    remaining = { w: timeLimit, b: timeLimit };
    if (timeLimit) clockTimer = setInterval(tick, CLOCK_REFRESH);

    render();
    updateHint();
    if (isBotTurn()) playBotMove();
  }

  // Jedyne miejsce, w którym partia się kończy. Warunek na początku pilnuje,
  // żeby jedna partia dała dokładnie jeden wpis w rankingu.
  function finishGame(result, reason) {
    if (outcome) return;
    remaining[game.turn()] = timeLeft(game.turn()); // zatrzymuje zegar
    outcome = { result, reason };
    stopBot();
    clearInterval(clockTimer);
    promotionDialog.close();
    selected = null;
    targets = [];
    render();
    updateHint();

    saveResult({
      nick: nick(),
      level,
      color: playerColor,
      result,
      reason,
      moves: Math.ceil(game.history().length / 2),
      duration: Math.round((Date.now() - startedAt) / 1000),
    });

    document.getElementById('game-over-title').textContent = RESULT_TITLES[result];
    document.getElementById('game-over-reason').textContent = reasonText();
    gameOverDialog.showModal();
  }

  // --- Ruchy ---

  function select(square) {
    selected = square;
    targets = square ? game.legalMoves(square) : [];
    renderBoard();
  }

  function onSquareClick(square) {
    if (!isPlayerTurn()) return;

    const target = targets.find((move) => move.to === square);
    if (target) {
      if (target.promotion) openPromotionDialog(target);
      else playMove(target);
      return;
    }

    const piece = pieceAt(square);
    const isOwnPiece = piece !== null && piece.color === game.turn();
    select(isOwnPiece && square !== selected ? square : null);
  }

  function pieceAt(square) {
    return game.board()[8 - Number(square[1])]['abcdefgh'.indexOf(square[0])];
  }

  function playMove({ from, to, promotion }) {
    // Czas mógł minąć między odświeżeniami zegara.
    checkTimeout();
    if (outcome) return;

    const mover = game.turn();
    const moverTime = timeLeft(mover);
    const piece = pieceAt(from);
    const victim = pieceAt(to);
    const move = game.move({ from, to, promotion });
    if (!move) return;
    remaining[mover] = moverTime;
    turnStartedAt = Date.now();

    // Po ruchu turn() to strona, która właśnie mogła stracić figurę.
    // Przy biciu w przelocie pole docelowe było puste, a zbity został pion.
    if (victim) captured[victim.color].push(victim.type);
    else if (move.flags === 'e') captured[game.turn()].push('p');

    if (mover !== playerColor) botMoveElement.textContent = `Bot: ${moveText(move, piece)}`;
    lastMove = move;
    selected = null;
    targets = [];

    const status = game.status();
    if (status === 'playing') {
      render();
      updateHint();
      if (isBotTurn()) playBotMove();
    } else if (status === 'checkmate') {
      finishGame(mover === playerColor ? 'win' : 'loss', 'checkmate');
    } else {
      finishGame('draw', status);
    }
  }

  // --- Bot ---

  // Web Worker nie działa po otwarciu strony z pliku (file://). Wtedy bot liczy
  // w głównym wątku: gra działa, ale na trudnym strona może na chwilę przestać reagować.
  function createBotWorker() {
    try {
      return new Worker('js/ai-worker.js');
    } catch (e) {
      return null;
    }
  }

  let botWorker = null;
  let workerAvailable = true;

  // Przerywa liczenie (ruchu bota albo podpowiedzi), żeby odpowiedź na starą pozycję
  // nie trafiła do nowej.
  function stopBot() {
    if (botWorker) botWorker.terminate();
    botWorker = null;
  }

  function computeMove(level) {
    if (!botWorker && workerAvailable) botWorker = createBotWorker();
    if (!botWorker) return Promise.resolve(bestMove(game, level));
    return new Promise((resolve) => {
      botWorker.onmessage = ({ data }) => resolve(data);
      botWorker.onerror = () => {
        stopBot();
        workerAvailable = false;
        resolve(bestMove(game, level));
      };
      botWorker.postMessage({ game, level });
    });
  }

  async function playBotMove() {
    const currentGame = game;
    const isStale = () => game !== currentGame || outcome;
    const delay = BOT_DELAY.min + Math.random() * (BOT_DELAY.max - BOT_DELAY.min);
    await new Promise((resolve) => setTimeout(resolve, delay));
    if (isStale()) return;
    const move = await computeMove(level);
    if (!isStale()) playMove(move);
  }

  // --- Tryb nauki ---

  // Usuwa starą podpowiedź i, jeśli trzeba, liczy nową. Wywoływana po każdej zmianie
  // pozycji i po przełączeniu trybu. Gracz może ruszyć się, nie czekając na wynik.
  async function updateHint() {
    // Worker jest wspólny z botem, więc przerywamy go tylko wtedy, gdy liczy podpowiedź.
    if (hintRequest) stopBot();
    hintRequest = null;
    hint = null;
    hintElement.hidden = !learningCheckbox.checked;
    hintElement.textContent = '';
    renderBoard();
    if (!learningCheckbox.checked || !isPlayerTurn()) return;

    const request = {};
    hintRequest = request;
    hintElement.textContent = 'Szukam dobrego ruchu…';
    await new Promise((resolve) => setTimeout(resolve, HINT_DELAY));
    if (hintRequest !== request) return;
    const move = await computeMove(HINT_LEVEL);
    if (hintRequest !== request) return;
    hintRequest = null;
    hint = move;
    hintElement.textContent = `Podpowiedź: ${moveText(move, pieceAt(move.from))}`;
    renderBoard();
  }

  // --- Promocja ---

  function openPromotionDialog({ from, to }) {
    const color = game.turn();
    promotionChoices.replaceChildren(...PROMOTION_TYPES.map((type) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'promotion__choice';
      button.setAttribute('aria-label', PIECE_NAMES[color][type]);
      button.append(createPiece({ type, color }));
      button.addEventListener('click', () => {
        promotionDialog.close();
        playMove({ from, to, promotion: type });
      });
      return button;
    }));
    promotionDialog.showModal();
  }

  // Zamknięcie bez wyboru (Esc, „Anuluj”) zostawia pionka zaznaczonego.
  document.getElementById('promotion-cancel').addEventListener('click', () => promotionDialog.close());

  document.getElementById('flip-board').addEventListener('click', () => {
    flipped = !flipped;
    renderBoard();
    renderPlayers();
  });

  // --- Panel ustawień ---

  try {
    nickInput.value = localStorage.getItem(NICK_KEY) || '';
  } catch (e) {
    // Bez localStorage nick trzeba wpisać po każdym odświeżeniu.
  }

  // Nick nie wpływa na przebieg gry, więc działa od razu, także w trwającej partii.
  nickInput.addEventListener('input', () => {
    renderPlayers();
    try {
      localStorage.setItem(NICK_KEY, nickInput.value.trim());
    } catch (e) {
      // Nick działa do odświeżenia strony.
    }
  });

  try {
    learningCheckbox.checked = localStorage.getItem(LEARNING_KEY) === 'true';
  } catch (e) {
    // Bez localStorage tryb nauki jest po odświeżeniu wyłączony.
  }

  // Tryb nauki też działa od razu, w trwającej partii.
  learningCheckbox.addEventListener('change', () => {
    updateHint();
    try {
      localStorage.setItem(LEARNING_KEY, String(learningCheckbox.checked));
    } catch (e) {
      // Wybór działa do odświeżenia strony.
    }
  });

  document.getElementById('new-game').addEventListener('click', startGame);
  resignButton.addEventListener('click', () => finishGame('loss', 'resignation'));
  document.getElementById('play-again').addEventListener('click', startGame);
  document.getElementById('game-over-close').addEventListener('click', () => gameOverDialog.close());

  startGame();
})();

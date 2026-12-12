// Interfejs gry: plansza, panel ustawień, zegar, koniec partii (Zadania 4-6).

(function () {
  'use strict';

  // Obie strony używają pełnych symboli, a kolor nadaje CSS. \uFE0E wymusza wersję
  // tekstową (nie emoji) tam, gdzie przeglądarka nie zna font-variant-emoji.
  const GLYPHS = {
    k: '♚\uFE0E', q: '♛\uFE0E', r: '♜\uFE0E', b: '♝\uFE0E', n: '♞\uFE0E', p: '♟\uFE0E',
  };
  const PIECE_NAMES = {
    w: { k: 'biały król', q: 'biały hetman', r: 'biała wieża', b: 'biały goniec', n: 'biały skoczek', p: 'biały pion' },
    b: { k: 'czarny król', q: 'czarny hetman', r: 'czarna wieża', b: 'czarny goniec', n: 'czarny skoczek', p: 'czarny pion' },
  };
  const PROMOTION_TYPES = ['q', 'r', 'b', 'n'];
  const CAPTURED_ORDER = 'qrbnp';
  const BOT_COLOR = 'b'; // wybór koloru dojdzie w panelu ustawień (Zadanie 6)
  const BOT_DELAY = { min: 300, max: 600 }; // ms

  const boardElement = document.getElementById('board');
  const ranksElement = document.getElementById('board-ranks');
  const filesElement = document.getElementById('board-files');
  const statusElement = document.getElementById('game-status');
  const historyElement = document.getElementById('move-history');
  const capturedElements = {
    w: document.getElementById('captured-white'),
    b: document.getElementById('captured-black'),
  };
  const levelSelect = document.getElementById('bot-level');
  const promotionDialog = document.getElementById('promotion-dialog');
  const promotionChoices = document.getElementById('promotion-choices');

  const game = new Chess();
  const captured = { w: [], b: [] }; // typy zbitych figur według ich koloru
  let flipped = false;
  let selected = null; // nazwa zaznaczonego pola, np. 'e2'
  let targets = []; // legalne ruchy zaznaczonej figury
  let lastMove = null;

  // --- Budowa planszy ---

  function createPiece({ type, color }) {
    const piece = document.createElement('span');
    piece.className = `piece piece--${color}`;
    piece.textContent = GLYPHS[type];
    piece.setAttribute('aria-hidden', 'true');
    return piece;
  }

  function createLabel() {
    return document.createElement('span');
  }

  // Przyciski powstają raz. Przy obrocie zmienia się tylko to, które pole pokazują,
  // dzięki czemu fokus klawiatury nie ginie po każdym ruchu.
  const squareButtons = Array.from({ length: 64 }, () => {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => onSquareClick(button.dataset.square));
    return button;
  });
  const rankLabels = Array.from({ length: 8 }, createLabel);
  const fileLabels = Array.from({ length: 8 }, createLabel);

  boardElement.append(...squareButtons);
  ranksElement.append(...rankLabels);
  filesElement.append(...fileLabels);

  // --- Rysowanie ---

  const isBotTurn = () => game.turn() === BOT_COLOR && game.status() === 'playing';

  function renderBoard() {
    const board = game.board();
    boardElement.classList.toggle('board--locked', isBotTurn());
    const checkedColor = game.inCheck() ? game.turn() : null;

    squareButtons.forEach((button, position) => {
      const index = flipped ? 63 - position : position;
      const row = index >> 3;
      const col = index & 7;
      const square = 'abcdefgh'[col] + (8 - row);
      const piece = board[row][col];
      const target = targets.find((move) => move.to === square);
      const isCapture = Boolean(target) && /[ce]/.test(target.flags);

      const classes = ['square', (row + col) % 2 ? 'square--dark' : 'square--light'];
      if (lastMove && (square === lastMove.from || square === lastMove.to)) classes.push('square--last');
      if (square === selected) classes.push('square--selected');
      if (piece && piece.type === 'k' && piece.color === checkedColor) classes.push('square--check');
      if (target) classes.push(isCapture ? 'square--capture' : 'square--move');

      let label = `${square}, ${piece ? PIECE_NAMES[piece.color][piece.type] : 'puste pole'}`;
      if (target) label += isCapture ? ', możliwe bicie' : ', możliwy ruch';

      button.className = classes.join(' ');
      button.dataset.square = square;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(square === selected));
      button.replaceChildren(...(piece ? [createPiece(piece)] : []));
    });

    for (let i = 0; i < 8; i++) {
      rankLabels[i].textContent = flipped ? i + 1 : 8 - i;
      fileLabels[i].textContent = 'abcdefgh'[flipped ? 7 - i : i];
    }
  }

  function statusText() {
    const whiteToMove = game.turn() === 'w';
    let turnText = whiteToMove ? 'Ruch białych' : 'Ruch czarnych';
    if (isBotTurn()) turnText = 'Bot myśli…';
    switch (game.status()) {
      case 'checkmate': return `Mat! Wygrywają ${whiteToMove ? 'czarne' : 'białe'}`;
      case 'stalemate': return 'Pat. Remis';
      case 'draw': return 'Remis';
      default: return game.inCheck() ? `Szach! ${turnText}` : turnText;
    }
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

  function render() {
    renderBoard();
    renderHistory();
    renderCaptured();
    statusElement.textContent = statusText();
  }

  // --- Ruchy ---

  function select(square) {
    selected = square;
    targets = square ? game.legalMoves(square) : [];
    renderBoard();
  }

  function onSquareClick(square) {
    if (game.status() !== 'playing' || isBotTurn()) return;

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
    const victim = pieceAt(to);
    const move = game.move({ from, to, promotion });
    if (!move) return;

    // Po ruchu turn() to strona, która właśnie mogła stracić figurę.
    // Przy biciu w przelocie pole docelowe było puste, a zbity został pion.
    if (victim) captured[victim.color].push(victim.type);
    else if (move.flags === 'e') captured[game.turn()].push('p');

    lastMove = move;
    selected = null;
    targets = [];
    render();
    if (isBotTurn()) playBotMove();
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

  let botWorker = createBotWorker();

  function computeBotMove(level) {
    if (!botWorker) return Promise.resolve(bestMove(game, level));
    return new Promise((resolve) => {
      botWorker.onmessage = ({ data }) => resolve(data);
      botWorker.onerror = () => {
        botWorker.terminate();
        botWorker = null;
        resolve(bestMove(game, level));
      };
      botWorker.postMessage({ game, level });
    });
  }

  async function playBotMove() {
    const delay = BOT_DELAY.min + Math.random() * (BOT_DELAY.max - BOT_DELAY.min);
    await new Promise((resolve) => setTimeout(resolve, delay));
    playMove(await computeBotMove(levelSelect.value));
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
  });

  render();
})();

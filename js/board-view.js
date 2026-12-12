// Rysowanie szachownicy, wspólne dla gry (game.js) i diagramów w Zasadach (rules.js).

const PIECE_NAMES = {
  w: { k: 'biały król', q: 'biały hetman', r: 'biała wieża', b: 'biały goniec', n: 'biały skoczek', p: 'biały pion' },
  b: { k: 'czarny król', q: 'czarny hetman', r: 'czarna wieża', b: 'czarny goniec', n: 'czarny skoczek', p: 'czarny pion' },
};

// Obie strony używają pełnych symboli, a kolor nadaje CSS. \uFE0E wymusza wersję
// tekstową (nie emoji) tam, gdzie przeglądarka nie zna font-variant-emoji.
const PIECE_GLYPHS = {
  k: '♚\uFE0E', q: '♛\uFE0E', r: '♜\uFE0E', b: '♝\uFE0E', n: '♞\uFE0E', p: '♟\uFE0E',
};

const ARROW_STEPS = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
const DEFAULT_TAB_STOP = 52; // pole e2 (na obróconej planszy d7)

function createPiece({ type, color }) {
  const piece = document.createElement('span');
  piece.className = `piece piece--${color}`;
  piece.textContent = PIECE_GLYPHS[type];
  piece.setAttribute('aria-hidden', 'true');
  return piece;
}

// Wypełnia podane elementy polami i opisami, a potem zwraca funkcję rysującą:
// render(game, { flipped, selected, targets, lastMove, hint }).
function createBoardView({ boardElement, ranksElement, filesElement, onSquareClick }) {
  // Przyciski powstają raz. Przy obrocie zmienia się tylko to, które pole pokazują,
  // dzięki czemu fokus klawiatury nie ginie po każdym ruchu.
  const squareButtons = Array.from({ length: 64 }, () => {
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => onSquareClick(button.dataset.square));
    return button;
  });
  const createLabels = () => Array.from({ length: 8 }, () => document.createElement('span'));
  const rankLabels = createLabels();
  const fileLabels = createLabels();

  boardElement.append(...squareButtons);
  ranksElement.append(...rankLabels);
  filesElement.append(...fileLabels);

  // Tab zatrzymuje się na planszy tylko raz, a po polach chodzi się strzałkami.
  function setTabStop(activeButton) {
    for (const button of squareButtons) button.tabIndex = button === activeButton ? 0 : -1;
  }
  setTabStop(squareButtons[DEFAULT_TAB_STOP]);
  boardElement.addEventListener('focusin', (event) => setTabStop(event.target));
  boardElement.addEventListener('keydown', (event) => {
    const step = ARROW_STEPS[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault(); // strzałki nie przewijają wtedy strony
    const position = squareButtons.indexOf(event.target);
    const row = (position >> 3) + step[0];
    const col = (position & 7) + step[1];
    if (row >= 0 && row < 8 && col >= 0 && col < 8) squareButtons[row * 8 + col].focus();
  });

  return function render(game, { flipped = false, selected = null, targets = [], lastMove = null, hint = null } = {}) {
    const board = game.board();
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
      const isHint = Boolean(hint) && (square === hint.from || square === hint.to);
      if (isHint) classes.push('square--hint');
      if (square === selected) {
        classes.push('square--selected');
        setTabStop(button);
      }
      if (piece && piece.type === 'k' && piece.color === checkedColor) classes.push('square--check');
      if (target) classes.push(isCapture ? 'square--capture' : 'square--move');

      let label = `${square}, ${piece ? PIECE_NAMES[piece.color][piece.type] : 'puste pole'}`;
      if (target) label += isCapture ? ', możliwe bicie' : ', możliwy ruch';
      if (isHint) label += square === hint.from ? ', podpowiedź: rusz tę figurę' : ', podpowiedź: ruch na to pole';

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
  };
}

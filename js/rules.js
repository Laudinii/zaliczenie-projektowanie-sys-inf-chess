// Zakładka Zasady: interaktywne diagramy (Zadanie 9). Tekst zasad jest w index.html,
// a ten plik wstawia planszę do każdego elementu <figure data-diagram="...">.

(function () {
  'use strict';

  // selected to figura, której ruchy widać od razu po otwarciu zakładki.
  // Na każdej planszy są oba króle, bo wymaga ich silnik zasad.
  const DIAGRAMS = {
    start: { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
    pawn: { fen: '6k1/8/8/1p1p4/2P5/8/4P3/6K1 w - - 0 1', selected: 'c4' },
    knight: { fen: '6k1/8/2p5/3PP3/3N4/3P4/8/6K1 w - - 0 1', selected: 'd4' },
    bishop: { fen: '1k6/8/5p2/8/3B4/8/8/7K w - - 0 1', selected: 'd4' },
    rook: { fen: '1k6/3p4/8/8/3R2P1/8/8/7K w - - 0 1', selected: 'd4' },
    queen: { fen: '1k6/3p4/8/8/3Q2P1/8/8/7K w - - 0 1', selected: 'd4' },
    king: { fen: '4r1k1/8/8/8/3K4/8/8/8 w - - 0 1', selected: 'd4' },
    castling: { fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', selected: 'e1' },
    castlingBlocked: { fen: '4k3/8/b7/8/4P3/8/PPPP1PPP/R3K2R w KQ - 0 1', selected: 'e1' },
    enPassant: {
      fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
      selected: 'e5',
      lastMove: { from: 'd7', to: 'd5' },
    },
    promotion: { fen: 'r7/1P4k1/8/8/8/8/8/6K1 w - - 0 1', selected: 'b7' },
    check: { fen: '4kb2/8/8/8/8/8/7K/1r2R3 b - - 0 1', selected: 'e8' },
    checkmate: { fen: '4R1k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', selected: 'g8' },
    stalemate: { fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', selected: 'h8' },
    opening: { fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', selected: 'e1' },
  };
  const HINT = 'Kliknij figurę, aby zobaczyć jej ruchy.';
  const ARROW_STEPS = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };

  function createElement(tag, className) {
    const element = document.createElement(tag);
    element.className = className;
    return element;
  }

  // Ta sama pozycja, ale z ruchem drugiej strony. Dzięki temu można kliknąć figurę
  // dowolnego koloru. Prawo do bicia w przelocie ma tylko strona, która jest na ruchu.
  function withOtherTurn(fen) {
    const fields = fen.split(' ');
    fields[1] = fields[1] === 'w' ? 'b' : 'w';
    fields[3] = '-';
    return new Chess(fields.join(' '));
  }

  function setupDiagram(figure) {
    const { fen, selected: initialSquare = null, lastMove } = DIAGRAMS[figure.dataset.diagram];
    const game = new Chess(fen);
    const otherGame = withOtherTurn(fen);
    let selected = null;

    const frame = createElement('div', 'board-frame');
    const ranksElement = createElement('div', 'board-ranks');
    const boardElement = createElement('div', 'board');
    const filesElement = createElement('div', 'board-files');
    const info = createElement('p', 'diagram__info');
    ranksElement.setAttribute('aria-hidden', 'true');
    filesElement.setAttribute('aria-hidden', 'true');
    boardElement.setAttribute('role', 'group');
    boardElement.setAttribute('aria-label', `Diagram: ${figure.dataset.title}`);
    info.setAttribute('role', 'status');
    frame.append(ranksElement, boardElement, filesElement);
    figure.prepend(frame, info);

    const render = createBoardView({ boardElement, ranksElement, filesElement, onSquareClick: select });

    function pieceAt(square) {
      return game.board()[8 - Number(square[1])]['abcdefgh'.indexOf(square[0])];
    }

    function select(square) {
      const piece = square && pieceAt(square);
      selected = piece && square !== selected ? square : null;
      let targets = [];
      let text = HINT;

      if (selected) {
        const name = PIECE_NAMES[piece.color][piece.type];
        const title = `${name[0].toUpperCase()}${name.slice(1)} (${selected})`;
        if (piece.color !== game.turn() && game.inCheck()) {
          // Strona szachująca właśnie wykonała ruch, a króla nie da się zbić.
          text = `${title}: teraz ruch przeciwnika, jego król jest w szachu.`;
        } else {
          targets = (piece.color === game.turn() ? game : otherGame).legalMoves(selected);
          // Promocja to cztery ruchy na to samo pole.
          const count = new Set(targets.map((move) => move.to)).size;
          text = count ? `${title}, dostępne pola: ${count}.` : `${title}: brak legalnego ruchu.`;
        }
      }
      info.textContent = text;
      render(game, { selected, targets, lastMove });
    }

    select(initialSquare);

    // Na stronie jest kilkanaście plansz, więc Tab zatrzymuje się na każdej tylko raz,
    // a po polach chodzi się strzałkami.
    const buttons = Array.from(boardElement.children);
    function setTabStop(activeButton) {
      for (const button of buttons) button.tabIndex = button === activeButton ? 0 : -1;
    }
    setTabStop(buttons.find((button) => button.dataset.square === selected) || buttons[0]);
    boardElement.addEventListener('focusin', (event) => setTabStop(event.target));
    boardElement.addEventListener('keydown', (event) => {
      const step = ARROW_STEPS[event.key];
      if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault(); // strzałki nie przewijają wtedy strony
      const position = buttons.indexOf(event.target);
      const row = (position >> 3) + step[0];
      const col = (position & 7) + step[1];
      if (row >= 0 && row < 8 && col >= 0 && col < 8) buttons[row * 8 + col].focus();
    });
  }

  document.querySelectorAll('[data-diagram]').forEach(setupDiagram);
})();

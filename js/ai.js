// Bot: bestMove(game, level) dla poziomów 'easy', 'medium' i 'hard'. Bez DOM,
// działa w przeglądarce, w Web Workerze (js/ai-worker.js) i w Node.
const bestMove = (() => {
  const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const MATE = 100000;
  const EASY_CAPTURE_WEIGHT = 3; // na łatwym bicie jest 3 razy bardziej prawdopodobne
  const MEDIUM_DEPTH = 2;
  const HARD_MAX_DEPTH = 4;
  const SPARSE_DEPTH = 6; // przy małej liczbie figur ruchów jest mało, więc można liczyć dalej
  const SPARSE_PIECES = 6;
  const HARD_TIME_LIMIT = 2500; // ms; po tym czasie liczy się ostatnia ukończona głębokość

  // Premie za pole z punktu widzenia białych: pierwszy rząd tablicy to 8. linia.
  const SQUARE_BONUS = {
    p: [
      0, 0, 0, 0, 0, 0, 0, 0,
      50, 50, 50, 50, 50, 50, 50, 50,
      10, 10, 20, 30, 30, 20, 10, 10,
      5, 5, 10, 25, 25, 10, 5, 5,
      0, 0, 0, 20, 20, 0, 0, 0,
      5, -5, -10, 0, 0, -10, -5, 5,
      5, 10, 10, -20, -20, 10, 10, 5,
      0, 0, 0, 0, 0, 0, 0, 0,
    ],
    n: [
      -50, -40, -30, -30, -30, -30, -40, -50,
      -40, -20, 0, 0, 0, 0, -20, -40,
      -30, 0, 10, 15, 15, 10, 0, -30,
      -30, 5, 15, 20, 20, 15, 5, -30,
      -30, 0, 15, 20, 20, 15, 0, -30,
      -30, 5, 10, 15, 15, 10, 5, -30,
      -40, -20, 0, 5, 5, 0, -20, -40,
      -50, -40, -30, -30, -30, -30, -40, -50,
    ],
    b: [
      -20, -10, -10, -10, -10, -10, -10, -20,
      -10, 0, 0, 0, 0, 0, 0, -10,
      -10, 0, 5, 10, 10, 5, 0, -10,
      -10, 5, 5, 10, 10, 5, 5, -10,
      -10, 0, 10, 10, 10, 10, 0, -10,
      -10, 10, 10, 10, 10, 10, 10, -10,
      -10, 5, 0, 0, 0, 0, 5, -10,
      -20, -10, -10, -10, -10, -10, -10, -20,
    ],
    r: [
      0, 0, 0, 0, 0, 0, 0, 0,
      5, 10, 10, 10, 10, 10, 10, 5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      0, 0, 0, 5, 5, 0, 0, 0,
    ],
    q: [
      -20, -10, -10, -5, -5, -10, -10, -20,
      -10, 0, 0, 0, 0, 0, 0, -10,
      -10, 0, 5, 5, 5, 5, 0, -10,
      -5, 0, 5, 5, 5, 5, 0, -5,
      0, 0, 5, 5, 5, 5, 0, -5,
      -10, 5, 5, 5, 5, 5, 0, -10,
      -10, 0, 5, 0, 0, 0, 0, -10,
      -20, -10, -10, -5, -5, -10, -10, -20,
    ],
    k: [
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -20, -30, -30, -40, -40, -30, -30, -20,
      -10, -20, -20, -20, -20, -20, -20, -10,
      20, 20, 0, 0, 0, 0, 20, 20,
      20, 30, 10, 0, 0, 10, 30, 20,
    ],
  };
  // W końcówce król ma iść do centrum, a nie chować się w rogu.
  const KING_ENDGAME_BONUS = [
    -50, -40, -30, -20, -20, -30, -40, -50,
    -30, -20, -10, 0, 0, -10, -20, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 30, 40, 40, 30, -10, -30,
    -30, -10, 20, 30, 30, 20, -10, -30,
    -30, -30, 0, 0, 0, 0, -30, -30,
    -50, -30, -30, -30, -30, -30, -30, -50,
  ];
  // Końcówka: obie strony mają razem najwyżej tyle materiału poza pionami.
  const ENDGAME_MATERIAL = 2600;
  // Przy przewadze co najmniej wieży w końcówce królowi opłaca się podejść do króla
  // przeciwnika, bo bez jego pomocy sam hetman lub wieża nie dadzą mata.
  const WINNING_ADVANTAGE = 400;
  const KING_DISTANCE_PENALTY = 8;

  // Przeszukiwanie korzysta z wewnętrznych metod Chess (_make, _unmake, _pseudoMoves...),
  // bo publiczne move() i legalMoves() liczą notację SAN i są na to za wolne.
  // Działa zawsze na kopii gry. Oceny są z punktu widzenia strony na ruchu (negamax).

  const isCapture = (move) => /[ce]/.test(move.flags);
  const isWhite = (piece) => piece < 'a';

  function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  // ---------- Łatwy: losowy ruch z lekką preferencją bić ----------

  function easyMove(position) {
    const weighted = position._legalMoves()
      .flatMap((move) => Array(isCapture(move) ? EASY_CAPTURE_WEIGHT : 1).fill(move));
    return randomItem(weighted);
  }

  // ---------- Średni: minimax i sam materiał ----------

  function evaluateMaterial(position) {
    let score = 0;
    for (const piece of position._board) {
      if (piece) score += (isWhite(piece) ? 1 : -1) * PIECE_VALUES[piece.toLowerCase()];
    }
    return position._turn === 'w' ? score : -score;
  }

  function minimax(position, depth, ply) {
    const moves = position._legalMoves();
    // Szybszy mat jest lepszy, dlatego od wartości mata odejmujemy liczbę półruchów.
    if (moves.length === 0) return position.inCheck() ? ply - MATE : 0;
    if (depth === 0) return evaluateMaterial(position);
    let best = -Infinity;
    for (const move of moves) {
      position._make(move);
      best = Math.max(best, -minimax(position, depth - 1, ply + 1));
      position._unmake();
    }
    return best;
  }

  function mediumMove(position) {
    const drawing = drawingMoves(position);
    let best = -Infinity;
    let bestMoves = [];
    for (const move of position._legalMoves()) {
      position._make(move);
      const score = drawing.has(moveKey(move)) ? 0 : -minimax(position, MEDIUM_DEPTH - 1, 1);
      position._unmake();
      if (score > best) {
        best = score;
        bestMoves = [];
      }
      if (score === best) bestMoves.push(move);
    }
    return randomItem(bestMoves);
  }

  // ---------- Trudny: alfa-beta, tablice pozycyjne, sortowanie ruchów ----------

  // Odległość pól liczona w rzędach i kolumnach.
  function distance(a, b) {
    return Math.abs((a >> 3) - (b >> 3)) + Math.abs((a & 7) - (b & 7));
  }

  function evaluatePosition(position) {
    const board = position._board;
    let score = 0;
    let pieceMaterial = 0;
    for (let index = 0; index < 64; index++) {
      const piece = board[index];
      if (!piece) continue;
      const type = piece.toLowerCase();
      if (type === 'k') continue;
      if (type !== 'p') pieceMaterial += PIECE_VALUES[type];
      // index ^ 56 to to samo pole odbite w pionie, czyli widziane przez czarne.
      if (isWhite(piece)) score += PIECE_VALUES[type] + SQUARE_BONUS[type][index];
      else score -= PIECE_VALUES[type] + SQUARE_BONUS[type][index ^ 56];
    }
    const { w: whiteKing, b: blackKing } = position._kings;
    const isEndgame = pieceMaterial <= ENDGAME_MATERIAL;
    if (isEndgame && Math.abs(score) >= WINNING_ADVANTAGE) {
      score -= Math.sign(score) * KING_DISTANCE_PENALTY * distance(whiteKing, blackKing);
    }
    const kingBonus = isEndgame ? KING_ENDGAME_BONUS : SQUARE_BONUS.k;
    score += kingBonus[whiteKing] - kingBonus[blackKing ^ 56];
    return position._turn === 'w' ? score : -score;
  }

  // Najpierw bicia i promocje: najcenniejsza ofiara bita najtańszą figurą.
  function orderMoves(position, moves) {
    const priority = (move) => {
      let value = move.promotion ? PIECE_VALUES[move.promotion] : 0;
      if (isCapture(move)) {
        const victim = move.flags === 'e' ? 'p' : position._board[move.to].toLowerCase();
        const attacker = position._board[move.from].toLowerCase();
        value += 10 * PIECE_VALUES[victim] - PIECE_VALUES[attacker] + 1000;
      }
      return value;
    };
    return moves
      .map((move) => ({ move, value: priority(move) }))
      .sort((a, b) => b.value - a.value)
      .map(({ move }) => move);
  }

  const TIMEOUT = Symbol('timeout');

  function createSearch(position, deadline) {
    let nodes = 0;

    function checkTime() {
      nodes++;
      if (nodes % 512 === 0 && Date.now() > deadline) throw TIMEOUT;
    }

    // Wykonuje ruch i zwraca jego ocenę albo null, gdy zostawia króla w szachu.
    function scoreMove(move, evaluateReply) {
      const color = position._turn;
      position._make(move);
      const legal = !position._isAttacked(position._kings[color], position._turn);
      const score = legal ? -evaluateReply() : null;
      position._unmake();
      return score;
    }

    // Na końcu wariantu dogrywa bicia i promocje, żeby nie oceniać pozycji w środku
    // wymiany. W szachu sprawdza wszystkie obrony, więc widzi też mata.
    function quiescence(alpha, beta, ply) {
      checkTime();
      const inCheck = position.inCheck();
      if (!inCheck) {
        const standPat = evaluatePosition(position);
        if (standPat >= beta) return standPat;
        alpha = Math.max(alpha, standPat);
      }
      const moves = position._pseudoMoves()
        .filter((move) => inCheck || isCapture(move) || move.promotion === 'q');
      let hasLegalMove = false;
      for (const move of orderMoves(position, moves)) {
        const score = scoreMove(move, () => quiescence(-beta, -alpha, ply + 1));
        if (score === null) continue;
        hasLegalMove = true;
        if (score >= beta) return score;
        alpha = Math.max(alpha, score);
      }
      return inCheck && !hasLegalMove ? ply - MATE : alpha;
    }

    function alphaBeta(depth, alpha, beta, ply) {
      if (depth === 0) return quiescence(alpha, beta, ply);
      checkTime();
      let hasLegalMove = false;
      for (const move of orderMoves(position, position._pseudoMoves())) {
        const score = scoreMove(move, () => alphaBeta(depth - 1, -beta, -alpha, ply + 1));
        if (score === null) continue;
        hasLegalMove = true;
        if (score >= beta) return score;
        alpha = Math.max(alpha, score);
      }
      if (!hasLegalMove) return position.inCheck() ? ply - MATE : 0;
      return position._halfmoves >= 100 ? 0 : alpha;
    }

    return { scoreMove, alphaBeta };
  }

  // Kolejne głębokości od 1 w górę: płytszy wynik ustawia najlepszy ruch na początku,
  // co przyspiesza głębsze szukanie, i jest gotową odpowiedzią, gdy skończy się czas.
  function hardMove(position) {
    const drawing = drawingMoves(position);
    const isSparse = position._board.filter(Boolean).length <= SPARSE_PIECES;
    const maxDepth = isSparse ? SPARSE_DEPTH : HARD_MAX_DEPTH;
    const { scoreMove, alphaBeta } = createSearch(position, Date.now() + HARD_TIME_LIMIT);
    // Tasowanie daje różne partie, gdy kilka ruchów ma tę samą ocenę.
    let moves = orderMoves(position, shuffle(position._legalMoves()));

    try {
      for (let depth = 1; depth <= maxDepth; depth++) {
        let best = null;
        let alpha = -Infinity;
        for (const move of moves) {
          const score = drawing.has(moveKey(move))
            ? 0
            : scoreMove(move, () => alphaBeta(depth - 1, -Infinity, -alpha, 1));
          if (score > alpha) {
            alpha = score;
            best = move;
          }
        }
        moves = [best, ...moves.filter((move) => move !== best)];
      }
    } catch (error) {
      // Przerwane szukanie nie cofa ruchów, ale pozycja jest kopią i już się nie przyda.
      if (error !== TIMEOUT) throw error;
    }
    return moves[0];
  }

  // ---------- Wspólne ----------

  const moveKey = (move) => `${move.from}-${move.to}-${move.promotion || ''}`;

  // Ruchy od razu kończące partię remisem (np. trzecie powtórzenie pozycji).
  // Samo przeszukiwanie nie zna historii pozycji, więc bot sprawdza je tutaj.
  function drawingMoves(position) {
    const keys = new Set();
    const internalMoves = position._legalMoves();
    position.legalMoves().forEach((move, i) => {
      position.move(move);
      if (position.status() === 'draw') keys.add(moveKey(internalMoves[i]));
      position.undo();
    });
    return keys;
  }

  const LEVELS = { easy: easyMove, medium: mediumMove, hard: hardMove };

  // Zwraca ruch w formacie legalMoves() albo null, gdy partia jest skończona.
  // Nie zmienia przekazanej gry.
  return function bestMove(game, level) {
    if (!Object.hasOwn(LEVELS, level)) throw new Error(`Nieznany poziom bota: ${level}`);
    if (game.status() !== 'playing') return null;
    const internalMoves = game._legalMoves();
    const chosen = moveKey(LEVELS[level](game.clone()));
    // legalMoves() i _legalMoves() zwracają ruchy w tej samej kolejności.
    return game.legalMoves()[internalMoves.findIndex((move) => moveKey(move) === chosen)];
  };
})();

if (typeof module !== 'undefined') module.exports = { bestMove };

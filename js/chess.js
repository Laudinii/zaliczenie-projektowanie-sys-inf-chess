// Logika zasad gry w szachy, bez DOM: plansza, legalne ruchy, SAN, koniec gry.
// Opis API jest w CLAUDE.md. Całość jest w funkcji, żeby stałe pomocnicze
// nie trafiały do zakresu globalnego wspólnego dla wszystkich skryptów.
const Chess = (() => {
  // Plansza to tablica 64 pól: indeks 0 = a8, 7 = h8, 56 = a1, 63 = h1.
  // Figura to litera jak w FEN (białe wielkie, czarne małe), puste pole to null.
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const ALL_DIRS = [...ROOK_DIRS, ...BISHOP_DIRS];
  const KNIGHT_JUMPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const PROMOTIONS = ['q', 'r', 'b', 'n'];

  // Roszady: pola króla i wieży oraz pola między nimi, które muszą być wolne.
  const CASTLINGS = {
    w: [
      { right: 'K', flag: 'k', from: 60, to: 62, rookFrom: 63, rookTo: 61, empty: [61, 62] },
      { right: 'Q', flag: 'q', from: 60, to: 58, rookFrom: 56, rookTo: 59, empty: [57, 58, 59] },
    ],
    b: [
      { right: 'k', flag: 'k', from: 4, to: 6, rookFrom: 7, rookTo: 5, empty: [5, 6] },
      { right: 'q', flag: 'q', from: 4, to: 2, rookFrom: 0, rookTo: 3, empty: [1, 2, 3] },
    ],
  };

  // Ruch z tego pola lub na to pole (także zbicie wieży) odbiera te prawa do roszady.
  const LOST_RIGHTS = { 60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q' };

  const rowOf = (index) => index >> 3;
  const colOf = (index) => index & 7;
  const opposite = (color) => (color === 'w' ? 'b' : 'w');
  const colorOf = (piece) => (piece < 'a' ? 'w' : 'b');
  const pieceOf = (type, color) => (color === 'w' ? type.toUpperCase() : type);
  const squareName = (index) => 'abcdefgh'[colOf(index)] + (8 - rowOf(index));

  function squareIndex(name) {
    if (!/^[a-h][1-8]$/.test(name)) return -1;
    return (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;
  }

  // Dla każdego pola i kierunku: kolejne pola aż do krawędzi planszy.
  function buildRays(dirs, maxSteps) {
    return Array.from({ length: 64 }, (_, index) => dirs.map(([dRow, dCol]) => {
      const ray = [];
      let row = rowOf(index) + dRow;
      let col = colOf(index) + dCol;
      while (ray.length < maxSteps && row >= 0 && row < 8 && col >= 0 && col < 8) {
        ray.push(row * 8 + col);
        row += dRow;
        col += dCol;
      }
      return ray;
    }).filter((ray) => ray.length > 0));
  }

  // Skoczek i król to figury, których „promień” ma długość jednego skoku.
  const RAYS = {
    n: buildRays(KNIGHT_JUMPS, 1),
    k: buildRays(ALL_DIRS, 1),
    b: buildRays(BISHOP_DIRS, 7),
    r: buildRays(ROOK_DIRS, 7),
    q: buildRays(ALL_DIRS, 7),
  };
  // Pola atakowane przez piona danego koloru.
  const PAWN_ATTACKS = {
    w: buildRays([[-1, -1], [-1, 1]], 1).map((rays) => rays.flat()),
    b: buildRays([[1, -1], [1, 1]], 1).map((rays) => rays.flat()),
  };

  class Chess {
    // Opcjonalny FEN pozwala zacząć z dowolnej (poprawnej) pozycji.
    constructor(fen = START_FEN) {
      const [placement, turn, castling, enPassant, halfmoves] = fen.trim().split(/\s+/);
      this._board = [];
      for (const char of placement.replaceAll('/', '')) {
        if (char >= '1' && char <= '8') {
          for (let i = 0; i < Number(char); i++) this._board.push(null);
        } else {
          this._board.push(char);
        }
      }
      this._turn = turn;
      this._castling = castling === '-' ? '' : castling;
      this._enPassant = squareIndex(enPassant); // pole za pionem po ruchu o 2 albo -1
      this._halfmoves = Number(halfmoves) || 0; // półruchy od ostatniego bicia lub ruchu pionem
      this._kings = { w: this._board.indexOf('K'), b: this._board.indexOf('k') };
      this._undoStack = [];
      this._moves = [];
      this._positions = [this._positionKey()]; // do wykrywania powtórzeń
    }

    // ---------- Publiczne API ----------

    // Kopia planszy: board()[0][0] to a8, board()[7][7] to h1.
    board() {
      return Array.from({ length: 8 }, (_, row) => this._board
        .slice(row * 8, row * 8 + 8)
        .map((piece) => piece && { type: piece.toLowerCase(), color: colorOf(piece) }));
    }

    turn() {
      return this._turn;
    }

    // flags: 'n' zwykły, 'b' pion o 2 pola, 'c' bicie, 'e' bicie w przelocie,
    // 'p' promocja, 'cp' promocja z biciem, 'k' / 'q' krótka / długa roszada.
    legalMoves(square) {
      const legal = this._legalMoves();
      const from = square === undefined ? null : squareIndex(square);
      return legal
        .filter((move) => from === null || move.from === from)
        .map((move) => this._toPublicMove(move, legal));
    }

    // Promocja wymaga podania figury ('q' | 'r' | 'b' | 'n').
    // Przy zwykłym ruchu pole promotion jest ignorowane.
    move({ from, to, promotion }) {
      const fromIndex = squareIndex(from);
      const toIndex = squareIndex(to);
      const legal = this._legalMoves();
      const move = legal.find((m) => m.from === fromIndex && m.to === toIndex
        && (!m.promotion || m.promotion === promotion));
      if (!move) return null;

      const publicMove = this._toPublicMove(move, legal);
      this._make(move);
      this._moves.push(publicMove);
      this._positions.push(this._positionKey());
      return { ...publicMove };
    }

    // Cofa ostatni ruch i zwraca go; null, gdy nie ma czego cofać.
    undo() {
      if (this._moves.length === 0) return null;
      this._unmake();
      this._positions.pop();
      return this._moves.pop();
    }

    inCheck() {
      return this._isAttacked(this._kings[this._turn], opposite(this._turn));
    }

    status() {
      if (this._legalMoves().length === 0) return this.inCheck() ? 'checkmate' : 'stalemate';
      if (this._halfmoves >= 100 || this._isInsufficientMaterial() || this._isThreefold()) {
        return 'draw';
      }
      return 'playing';
    }

    history() {
      return this._moves.map((move) => move.san);
    }

    // Niezależna kopia razem z historią, więc undo() i powtórzenia działają też na niej.
    clone() {
      const copy = Object.create(Chess.prototype);
      Object.assign(copy, this);
      copy._board = this._board.slice();
      copy._kings = { ...this._kings };
      copy._undoStack = this._undoStack.slice();
      copy._moves = this._moves.slice();
      copy._positions = this._positions.slice();
      return copy;
    }

    // ---------- Generowanie ruchów ----------

    // Ruchy zgodne ze sposobem poruszania się figur, bez sprawdzania szacha własnego króla.
    _pseudoMoves() {
      const moves = [];
      for (let from = 0; from < 64; from++) {
        const piece = this._board[from];
        if (!piece || colorOf(piece) !== this._turn) continue;
        const type = piece.toLowerCase();
        if (type === 'p') {
          this._addPawnMoves(moves, from);
          continue;
        }
        for (const ray of RAYS[type][from]) {
          for (const to of ray) {
            const target = this._board[to];
            if (!target) {
              moves.push({ from, to, flags: 'n' });
              continue;
            }
            if (colorOf(target) !== this._turn) moves.push({ from, to, flags: 'c' });
            break;
          }
        }
      }
      this._addCastlings(moves);
      return moves;
    }

    _addPawnMoves(moves, from) {
      const color = this._turn;
      const step = color === 'w' ? -8 : 8;
      const startRow = color === 'w' ? 6 : 1;
      const lastRow = color === 'w' ? 0 : 7;

      const add = (to, flags) => {
        if (rowOf(to) !== lastRow) {
          moves.push({ from, to, flags });
          return;
        }
        for (const promotion of PROMOTIONS) {
          moves.push({ from, to, promotion, flags: flags === 'c' ? 'cp' : 'p' });
        }
      };

      if (!this._board[from + step]) {
        add(from + step, 'n');
        if (rowOf(from) === startRow && !this._board[from + 2 * step]) add(from + 2 * step, 'b');
      }
      for (const to of PAWN_ATTACKS[color][from]) {
        const target = this._board[to];
        if (target && colorOf(target) !== color) add(to, 'c');
        else if (to === this._enPassant) add(to, 'e');
      }
    }

    _addCastlings(moves) {
      const color = this._turn;
      const enemy = opposite(color);
      for (const castling of CASTLINGS[color]) {
        const { right, flag, from, to, rookFrom, rookTo, empty } = castling;
        if (!this._castling.includes(right)) continue;
        if (this._board[from] !== pieceOf('k', color)) continue;
        if (this._board[rookFrom] !== pieceOf('r', color)) continue;
        if (empty.some((index) => this._board[index])) continue;
        // Niebite muszą być pola, przez które idzie król: start, pole pośrednie i cel.
        if ([from, rookTo, to].some((index) => this._isAttacked(index, enemy))) continue;
        moves.push({ from, to, flags: flag });
      }
    }

    _legalMoves() {
      const color = this._turn;
      return this._pseudoMoves().filter((move) => {
        this._make(move);
        const legal = !this._isAttacked(this._kings[color], opposite(color));
        this._unmake();
        return legal;
      });
    }

    // Czy pole jest atakowane przez figury koloru byColor.
    _isAttacked(index, byColor) {
      // Pion atakuje pole, jeśli stoi tam, dokąd biłby z tego pola pion przeciwnego koloru.
      const pawn = pieceOf('p', byColor);
      if (PAWN_ATTACKS[opposite(byColor)][index].some((i) => this._board[i] === pawn)) return true;

      const sees = (rayType, ...types) => {
        const attackers = types.map((type) => pieceOf(type, byColor));
        return RAYS[rayType][index].some((ray) => {
          for (const i of ray) {
            if (this._board[i]) return attackers.includes(this._board[i]);
          }
          return false;
        });
      };
      return sees('n', 'n') || sees('k', 'k') || sees('b', 'b', 'q') || sees('r', 'r', 'q');
    }

    // ---------- Wykonywanie i cofanie ruchu (indeksy pól, bez historii SAN) ----------

    _make(move) {
      const { from, to, promotion, flags } = move;
      const color = this._turn;
      const piece = this._board[from];
      const isPawn = piece === 'P' || piece === 'p';
      // Przy biciu w przelocie zbity pion stoi w rzędzie from i kolumnie to.
      const capturedAt = flags === 'e' ? rowOf(from) * 8 + colOf(to) : to;
      const captured = this._board[capturedAt];

      this._undoStack.push({
        move,
        piece,
        captured,
        capturedAt,
        castling: this._castling,
        enPassant: this._enPassant,
        halfmoves: this._halfmoves,
      });

      this._board[capturedAt] = null;
      this._board[from] = null;
      this._board[to] = promotion ? pieceOf(promotion, color) : piece;

      if (from === this._kings[color]) this._kings[color] = to;
      if (flags === 'k' || flags === 'q') {
        const { rookFrom, rookTo } = CASTLINGS[color].find((c) => c.flag === flags);
        this._board[rookTo] = this._board[rookFrom];
        this._board[rookFrom] = null;
      }

      if (this._castling) {
        const lost = (LOST_RIGHTS[from] || '') + (LOST_RIGHTS[to] || '');
        for (const right of lost) this._castling = this._castling.replace(right, '');
      }
      this._enPassant = flags === 'b' ? (from + to) / 2 : -1;
      this._halfmoves = isPawn || captured ? 0 : this._halfmoves + 1;
      this._turn = opposite(color);
    }

    _unmake() {
      const state = this._undoStack.pop();
      const { from, to, flags } = state.move;
      const color = opposite(this._turn);

      this._board[to] = null;
      this._board[from] = state.piece;
      this._board[state.capturedAt] = state.captured;

      if (to === this._kings[color]) this._kings[color] = from;
      if (flags === 'k' || flags === 'q') {
        const { rookFrom, rookTo } = CASTLINGS[color].find((c) => c.flag === flags);
        this._board[rookFrom] = this._board[rookTo];
        this._board[rookTo] = null;
      }

      this._castling = state.castling;
      this._enPassant = state.enPassant;
      this._halfmoves = state.halfmoves;
      this._turn = color;
    }

    // ---------- Remisy ----------

    _isInsufficientMaterial() {
      const pieces = [];
      this._board.forEach((piece, index) => {
        if (piece && piece !== 'K' && piece !== 'k') {
          pieces.push({ type: piece.toLowerCase(), shade: (rowOf(index) + colOf(index)) % 2 });
        }
      });
      if (pieces.length === 0) return true;
      if (pieces.length === 1) return pieces[0].type === 'n' || pieces[0].type === 'b';
      // Same gońce chodzące po polach jednego koloru też nie mogą dać mata.
      return pieces.every(({ type, shade }) => type === 'b' && shade === pieces[0].shade);
    }

    _isThreefold() {
      const current = this._positions[this._positions.length - 1];
      return this._positions.filter((key) => key === current).length >= 3;
    }

    // Pozycje są takie same, gdy zgadzają się figury, strona na ruchu, prawa do roszady
    // i możliwość bicia w przelocie (liczy się tylko wtedy, gdy bicie jest legalne).
    _positionKey() {
      const canCaptureEnPassant = this._enPassant !== -1
        && this._legalMoves().some((move) => move.flags === 'e');
      return [
        this._board.map((piece) => piece || '.').join(''),
        this._turn,
        this._castling,
        canCaptureEnPassant ? squareName(this._enPassant) : '-',
      ].join(' ');
    }

    // ---------- Notacja SAN ----------

    _toPublicMove(move, legal) {
      const result = { from: squareName(move.from), to: squareName(move.to) };
      if (move.promotion) result.promotion = move.promotion;
      result.flags = move.flags;
      result.san = this._san(move, legal);
      return result;
    }

    _san(move, legal) {
      const { from, to, promotion, flags } = move;
      const type = this._board[from].toLowerCase();
      const isCapture = /[ce]/.test(flags);
      let san;

      if (flags === 'k') {
        san = 'O-O';
      } else if (flags === 'q') {
        san = 'O-O-O';
      } else if (type === 'p') {
        san = (isCapture ? `${squareName(from)[0]}x` : '') + squareName(to);
        if (promotion) san += `=${promotion.toUpperCase()}`;
      } else {
        san = type.toUpperCase() + this._disambiguation(move, legal)
          + (isCapture ? 'x' : '') + squareName(to);
      }

      this._make(move);
      if (this.inCheck()) san += this._legalMoves().length === 0 ? '#' : '+';
      this._unmake();
      return san;
    }

    // Gdy na to samo pole może wejść inna taka sama figura: kolumna, rząd albo oba.
    _disambiguation(move, legal) {
      const rivals = legal.filter((other) => other.to === move.to && other.from !== move.from
        && this._board[other.from] === this._board[move.from]);
      if (rivals.length === 0) return '';
      const [file, rank] = squareName(move.from);
      if (!rivals.some((other) => colOf(other.from) === colOf(move.from))) return file;
      if (!rivals.some((other) => rowOf(other.from) === rowOf(move.from))) return rank;
      return file + rank;
    }
  }

  return Chess;
})();

if (typeof module !== 'undefined') module.exports = { Chess };

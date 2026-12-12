// Test bota js/ai.js. Uruchomienie: node tests/ai.js
const { Chess } = require('../js/chess.js');
const { bestMove } = require('../js/ai.js');

const LEVELS = ['easy', 'medium', 'hard'];
const START = undefined;
const KIWIPETE = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
let failures = 0;

function check(name, ok, details = '') {
  if (!ok) failures++;
  console.log(`  ${ok ? 'OK  ' : 'BŁĄD'} ${name}${details && ` (${details})`}`);
}

// Sprawdza też, czy bestMove() nie zmienia przekazanej gry.
function isLegalAnswer(game, move) {
  return move !== null && game.legalMoves().some((m) => m.from === move.from
    && m.to === move.to && m.promotion === move.promotion && m.san === move.san);
}

function answer(fen, level) {
  const game = new Chess(fen);
  const before = JSON.stringify(game);
  const start = Date.now();
  const move = bestMove(game, level);
  return { game, move, time: Date.now() - start, untouched: JSON.stringify(game) === before };
}

console.log('Legalny ruch i niezmieniona gra');
const POSITIONS = {
  'pozycja startowa': START,
  Kiwipete: KIWIPETE,
  'król w szachu': 'rnb1kbnr/pppp1ppp/8/4p3/5P1q/8/PPPPP1PP/RNBQKBNR w KQkq - 1 3',
  'jedyny ruch to promocja lub król': '7k/P7/8/8/8/8/8/K7 w - - 0 1',
};
for (const [name, fen] of Object.entries(POSITIONS)) {
  for (const level of LEVELS) {
    const { game, move, time, untouched } = answer(fen, level);
    check(`${name}, ${level}`, isLegalAnswer(game, move) && untouched, `${move && move.san}, ${time} ms`);
  }
}

console.log('Całe partie łatwy kontra średni (po 60 półruchów)');
for (let i = 1; i <= 3; i++) {
  const game = new Chess();
  let ok = true;
  for (let ply = 0; ok && ply < 60 && game.status() === 'playing'; ply++) {
    const move = bestMove(game, game.turn() === 'w' ? 'easy' : 'medium');
    ok = isLegalAnswer(game, move) && game.move(move) !== null;
  }
  check(`partia ${i}`, ok, `${game.history().length} półruchów, ${game.status()}`);
}

console.log('Oczekiwany ruch na średnim i trudnym');
const BEST_MOVES = [
  ['białe biorą wiszącego hetmana', 'rnb1kbnr/pppp1ppp/8/4p1q1/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 1 3', 'c1g5'],
  ['czarne biorą wiszącego hetmana', 'rnbqkbnr/ppp2ppp/8/3pp3/4P1Q1/8/PPPP1PPP/RNB1KBNR b KQkq - 1 3', 'c8g4'],
  ['mat w jednym ruchu', '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'a1a8'],
];
for (const [name, fen, expected] of BEST_MOVES) {
  for (const level of ['medium', 'hard']) {
    const { move, time } = answer(fen, level);
    check(`${name}, ${level}`, move && move.from + move.to === expected, `${move && move.san}, ${time} ms`);
  }
}

console.log('Partia skończona');
for (const level of LEVELS) {
  const { move } = answer('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', level);
  check(`brak ruchu po macie, ${level}`, move === null);
}

console.log(failures === 0 ? 'Wszystkie testy przeszły.' : `Nieudane testy: ${failures}`);
process.exitCode = failures === 0 ? 0 : 1;

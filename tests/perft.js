// Test perft silnika js/chess.js: liczy wszystkie ciągi legalnych ruchów do danej
// głębokości i porównuje je ze znanymi wartościami. Uruchomienie: node tests/perft.js
const { Chess } = require('../js/chess.js');

const SUITES = [
  {
    name: 'Pozycja startowa',
    fen: undefined,
    expected: [20, 400, 8902, 197281],
  },
  {
    // Pozycja z roszadami, związaniami, biciem w przelocie i promocjami.
    name: 'Kiwipete',
    fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
    expected: [48, 2039, 97862],
  },
];

// Używa tylko publicznego API, więc sprawdza też move() i undo().
function perft(game, depth) {
  const moves = game.legalMoves();
  if (depth === 1) return moves.length;
  let nodes = 0;
  for (const move of moves) {
    if (!game.move(move)) throw new Error(`move() odrzucił legalny ruch ${move.san}`);
    nodes += perft(game, depth - 1);
    game.undo();
  }
  return nodes;
}

let failures = 0;
for (const { name, fen, expected } of SUITES) {
  console.log(name);
  const game = new Chess(fen);
  expected.forEach((want, i) => {
    const start = Date.now();
    const got = perft(game, i + 1);
    const ok = got === want;
    if (!ok) failures++;
    console.log(`  ${ok ? 'OK  ' : 'BŁĄD'} głębokość ${i + 1}: ${got}`
      + `${ok ? '' : `, oczekiwano ${want}`} (${Date.now() - start} ms)`);
  });
}

console.log(failures === 0 ? 'Wszystkie testy przeszły.' : `Nieudane testy: ${failures}`);
process.exitCode = failures === 0 ? 0 : 1;

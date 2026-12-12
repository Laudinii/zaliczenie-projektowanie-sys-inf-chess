# Szachy – projekt zaliczeniowy (Projektowanie systemów informatycznych)

## Opis
Statyczna strona z grą w szachy przeciwko botowi. 4 zakładki: Graj, Ranking,
Kod i prompty, Zasady. Przełącznik dzień/noc. Plan zadań: docs/plan.md.

## Zasady techniczne
- Tylko HTML, CSS i vanilla JS. Bez frameworków, bundlerów i zależności npm.
- Klasyczne `<script defer>` (bez modułów ES), kolejność ładowania w index.html.
- Jedyna biblioteka z CDN: highlight.js (podgląd kodu w zakładce 3).
- Kolory wyłącznie przez zmienne CSS z `:root` i `[data-theme="dark"]`.
- Dane z zewnątrz (prompty, nicki) wstawiaj przez `textContent`, nigdy przez `innerHTML`.
- Klucze localStorage z prefiksem `szachy.`.
- Teksty interfejsu po polsku, kod, nazwy zmiennych i klucze danych po angielsku.
- `js/chess.js` nie dotyka DOM i działa w Node
  (`if (typeof module !== 'undefined') module.exports = { Chess };`).

## API modułów
```js
// chess.js
const g = new Chess();
g.board();                 // 8x8: null | {type:'p'|'n'|'b'|'r'|'q'|'k', color:'w'|'b'}
g.turn();                  // 'w' | 'b'
g.legalMoves(square?);     // [{from:'e2', to:'e4', promotion?, flags, san}]
g.move({from, to, promotion}); // ruch albo null, jeśli nielegalny
g.undo();
g.inCheck();
g.status();                // 'playing' | 'checkmate' | 'stalemate' | 'draw'
g.history();               // ['e4', 'e5', 'Nf3', ...]
g.clone();

// ai.js
bestMove(game, level);     // level: 'easy' | 'medium' | 'hard'; ruch albo null po końcu gry
                           // w przeglądarce liczy to Web Worker: js/ai-worker.js

// ranking.js
saveResult(result); getResults(level?); clearResults();
// result: {nick, level, color: 'w'|'b', result: 'win'|'loss'|'draw', reason, moves, duration}
// reason: 'checkmate' | 'stalemate' | 'draw' | 'timeout' | 'resignation'
// moves = pełne ruchy, duration = sekundy; saveResult dopisuje id, date i points
```

## Testy
- `node tests/perft.js` – perft z pozycji startowej musi dać 20 / 400 / 8902 / 197281
  dla głębokości 1–4. Uruchom po każdej zmianie w chess.js.
- `node tests/ai.js` – bot: legalne ruchy, wiszący hetman, mat w jednym. Uruchom po każdej
  zmianie w ai.js lub chess.js (ai.js używa też wewnętrznych metod Chess, np. `_make`).
- Zmiany w UI sprawdzam ręcznie w przeglądarce (Live Server).

## Sposób pracy
- Jedna sesja = jedno zadanie z docs/plan.md.
- Na koniec zadania podsumuj zmienione pliki i to, co mam sprawdzić ręcznie.
- Nie rób commitów, robię je sam.

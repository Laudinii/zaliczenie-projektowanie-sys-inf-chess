// Web Worker: liczy ruch bota poza głównym wątkiem, żeby strona nie zamarzała.
importScripts('chess.js', 'ai.js');

self.addEventListener('message', ({ data }) => {
  // postMessage przenosi same dane, bez metod klasy, więc trzeba odtworzyć obiekt Chess.
  const game = Object.assign(new Chess(), data.game);
  self.postMessage(bestMove(game, data.level));
});

// Dane sesji promptowania (Zadanie 8), zbudowane z eksportów w prompty/.

const SESSIONS = [
  {
    id: '01-plan',
    title: 'Plan projektu',
    date: '2026-12-12',
    model: 'Claude Opus 5.5',
    tool: 'claude.ai',
    goal: 'Ustalić wymagania i podzielić projekt na zadania do wykonania krok po kroku.',
    chats: [
      {
        role: 'user',
        content: `Tworzymy projekt zaliczeniowy na zajęcia "Projektowanie systemów informatycznych".
Wymagania to:

* strona internetowa / gra na stronie - strona statyczna - użyjmy po prostu HTML i CSS i JS.
* 4 zakładki
* dzień / noc (zmiana light / dark mode)
* prompty, kod html, licznik gry (ranking), model, środowisko etc.

Napisz plan według którego wykonamy projekt krok po kroku.
Proponuję grę w szachy na stronie www. 4 zakładki to: 1. "Graj" (czyli główny widok gry z planszą gry, wyborem poziomu trudności (łatwy, średni, trudny) przeciwnika bota, czas itp.), 2. Ranking rozegranych gier względem trudności (zapisujmy w local storage), 3. Kod html do wglądu i historia naszych sesji promptowania jako czaty  z odpowiedziami, zróbmy je w acccordionach, po 1 accordionie na sesje i w nim czaty, 4. Zasady/ tutorial gry w szachy.`,
      },
      {
        role: 'assistant',
        content: `Poniżej plan od założeń po oddanie projektu, ułożony tak, żeby każda zakładka mogła powstawać równolegle.

(plan został ostatecznie dodany w pliku .md)`,
      },
    ],
  },
  {
    id: '02-szkielet',
    title: 'Szkielet, zakładki i dzień/noc',
    date: '2026-12-12',
    model: 'Claude Opus 5.5',
    tool: 'Claude Code (VS Code)',
    goal: 'Przygotować CLAUDE.md, strukturę plików, 4 zakładki i przełącznik motywu.',
    chats: [
      {
        role: 'user',
        content: `Przeczytaj plan.md i rozpocznij pracę nad projektem.`,
      },
      {
        role: 'assistant',
        content: `Repo jest puste poza planem, więc robię Zadanie 1 (CLAUDE.md), a zaraz po nim Zadanie 2 (szkielet, zakładki, motyw).`,
      },
      {
        role: 'assistant',
        content: `Sprawdzam kryteria akceptacji w prawdziwym Chrome (headless).`,
      },
      {
        role: 'assistant',
        content: `Zadania 1 (część plikowa) i 2 są gotowe: strona ma nagłówek, 4 działające zakładki i przełącznik dzień/noc. Treść zakładek to na razie jednozdaniowe zapowiedzi.

Co powstało
- CLAUDE.md: treść przepisana z planu bez zmian.
- index.html, css/style.css, js/main.js: układ strony, zakładki i motyw.
- css/board.css i pozostałe pliki w js/: tylko komentarz, co w nich będzie.
- tests/perft.js: do czasu Zadania 3 celowo kończy się błędem, żeby pusty test nie wyglądał na zaliczony.
- prompty/: pusty folder na eksporty sesji.

Co sprawdziłem w Chrome
- Zakładki przełączają się klikiem i strzałkami, działa też „wstecz” w przeglądarce.
- Po odświeżeniu zostaje ta sama zakładka i ten sam motyw. Za pierwszym razem motyw jest brany z ustawień systemu.
- W konsoli nie ma błędów, a przy szerokości 360 px nic nie wychodzi poza ekran.
- Strona działa też po otwarciu dwuklikiem.

Do zrobienia po Twojej stronie
1. Obejrzyj stronę przez Live Server w obu motywach. Sprawdź, czy odpowiadają Ci kolory i czy przy odświeżaniu nie miga zły motyw, bo tego automatycznie nie testowałem.
2. Zrób commit i push. Niczego nie commitowałem, a docs/plan.md też nie jest jeszcze w repo.
3. Włącz GitHub Pages, jeśli jeszcze nie jest włączone (Settings → Pages → gałąź main).
4. Wyeksportuj tę sesję: /export prompty/02-szkielet.txt. Rozmowę, w której powstał plan, zapisz jako prompty/01-plan.txt.

Następne jest Zadanie 3, czyli silnik zasad. Zgodnie z planem zacznij je w nowej sesji, w trybie planowania. Otwórz ją w folderze zaliczenie-projektowanie-sys-inf-chess, a nie w nadrzędnym, żeby CLAUDE.md na pewno się wczytał.`,
      },
    ],
  },
  {
    id: '03-silnik',
    title: 'Silnik zasad i test perft',
    date: '2026-12-12',
    model: 'Claude Opus 5.5',
    tool: 'Claude Code (VS Code)',
    goal: 'Napisać logikę szachów w chess.js i sprawdzić ją testem perft.',
    chats: [
      {
        role: 'user',
        content: `Zrób Zadanie 3 z docs/plan.md: zaimplementuj js/chess.js zgodnie z API z CLAUDE.md. Kolejno: reprezentacja planszy i pozycja startowa; ruchy wszystkich figur; odrzucanie ruchów zostawiających króla w szachu; roszada (król i wieża nieruszane, pola wolne i niebite), bicie w przelocie, promocja; koniec gry: mat, pat, niewystarczający materiał, reguła 50 ruchów, trzykrotne powtórzenie; notacja SAN (np. Nf3, exd5, O-O, e8=Q+). Napisz tests/perft.js, uruchom go i poprawiaj silnik, aż wyniki dla głębokości 1–4 będą dokładnie 20, 400, 8902, 197281. Dodaj też test pozycji „Kiwipete” dla głębokości 1–3.`,
      },
      {
        role: 'assistant',
        content: `Perft przechodzi; dwa błędy w dodatkowym skrypcie wyglądają na pomyłki w testach (znak + przy szachu i źle policzone powtórzenia), więc je poprawiam i sprawdzam ponownie.`,
      },
      {
        role: 'assistant',
        content: `Zadanie 3 jest gotowe: silnik w js/chess.js (zaliczenie-projektowanie-sys-inf-chess/js/chess.js) działa zgodnie z API z CLAUDE.md, a node tests/perft.js przechodzi w całości.

\`\`\`
┌───────────┬──────────────────┬──────────┐
│ Głębokość │ Pozycja startowa │ Kiwipete │
├───────────┼──────────────────┼──────────┤
│ 1         │ 20               │ 48       │
├───────────┼──────────────────┼──────────┤
│ 2         │ 400              │ 2039     │
├───────────┼──────────────────┼──────────┤
│ 3         │ 8902             │ 97862    │
├───────────┼──────────────────┼──────────┤
│ 4         │ 197281           │ –        │
└───────────┴──────────────────┴──────────┘
\`\`\`

Perft nie sprawdza notacji SAN ani końca gry. Przetestowałem je osobnym, tymczasowym skryptem i też jest dobrze:
- mat szewski i pat,
- wszystkie rodzaje remisu,
- roszada i bicie w przelocie,
- promocja,
- rozróżnianie figur w SAN, np. Nc2, R1a4, Qh4e1.

Tego skryptu nie ma w repo. Mogę go dodać jako tests/rules.js, jeśli chcesz.

Zmienione pliki
- js/chess.js (zaliczenie-projektowanie-sys-inf-chess/js/chess.js): cały silnik, bez document i window.
- tests/perft.js (zaliczenie-projektowanie-sys-inf-chess/tests/perft.js): perft dla obu pozycji. Przy błędzie kończy się kodem 1.

Przyda się w następnych zadaniach
- Układ planszy: board()[0][0] to a8, a board()[7][7] to h1.
- Start z dowolnej pozycji: konstruktor przyjmuje opcjonalny FEN, czego nie ma w CLAUDE.md. Był potrzebny do Kiwipete, a ułatwi też testowanie promocji czy pata.
- Promocja: move() bez podanej figury zwraca null, więc okienko wyboru musi pojawić się przed wykonaniem ruchu.
- Remis: status() zwraca 'draw', ale nie podaje powodu i nie blokuje dalszych ruchów. Grę musi zatrzymać interfejs.
- Flagi ruchów: ich znaczenie opisuje komentarz nad legalMoves().

Do sprawdzenia ręcznie
1. Uruchom u siebie node tests/perft.js.
2. Otwórz stronę przez Live Server i sprawdź, czy w konsoli nie ma błędów. W przeglądarce silnika nie uruchamiałem.
3. Wpisz w konsoli new Chess().legalMoves('g1'). Powinny pojawić się dwa ruchy: Nf3 i Nh3.

Commita nie robiłem. Pamiętaj o /export prompty/03-silnik.txt.`,
      },
    ],
  },
  {
    id: '04-plansza',
    title: 'Plansza i wykonywanie ruchów',
    date: '2026-12-12',
    model: 'Claude Opus 5.5',
    tool: 'Claude Code (VS Code)',
    goal: 'Zrobić interaktywną planszę dla dwóch graczy przy jednym komputerze.',
    chats: [
      {
        role: 'user',
        content: `Zrób Zadanie 4 z docs/plan.md: w js/game.js i css/board.css zrób interaktywną planszę w zakładce Graj, na razie dla dwóch graczy przy jednym komputerze. Siatka CSS 8×8 z opisem kolumn i rzędów, figury Unicode z font-variant-emoji: text. Ruch klik-klik: zaznaczenie figury, podświetlenie legalnych pól (kropka na pustym, obwódka przy biciu), klik w cel. Podświetl ostatni ruch i króla w szachu. Okienko wyboru figury przy promocji. Panel boczny: historia ruchów w notacji SAN w parach, zbite figury, status („Ruch białych”, „Szach!”, „Mat”). Przycisk obrócenia planszy. Plansza skaluje się do szerokości ekranu i używa zmiennych motywu. Pola mają aria-label, np. „e4, biały skoczek”.`,
      },
      {
        role: 'assistant',
        content: `Znam już silnik i szkielet strony. Piszę planszę.`,
      },
      {
        role: 'assistant',
        content: `Zachowanie się zgadza. Teraz wygląd.`,
      },
      {
        role: 'assistant',
        content: `Plansza wygląda dobrze, ale czarne figury na ciemnym tle wyglądają jak białe, więc daję im tło w kolorze pola. Zrzuty „jasne” wyszły ciemne, bo przeładowanie przywróciło motyw systemowy, dlatego je powtórzę.`,
      },
      {
        role: 'assistant',
        content: `Zadanie 4 jest gotowe: w zakładce Graj można rozegrać całą partię we dwoje przy jednym komputerze.

Sprawdziłem to prawdziwymi kliknięciami w Chrome:
- Ruchy: mat szewski, krótka roszada białych, bicie w przelocie, szach i promocja na skoczka działają.
- Plansza: działa anulowanie promocji i granie na obróconej planszy. Po macie plansza nie reaguje na kliknięcia.
- Wygląd: obejrzałem komputer w obu motywach i telefon (360 px) w ciemnym. Przy 360 i 320 px strona nie przewija się w bok.
- Błędy: konsola jest czysta, a node tests/perft.js przechodzi.

Zmienione pliki

- js/game.js: plansza, ruchy, promocja i panel boczny.
- css/board.css: wygląd planszy, figur, panelu i okienka promocji.
- index.html: elementy planszy i panelu oraz okienko promocji.
- css/style.css: nowe zmienne kolorów figur i podświetleń w obu motywach.

Warto wiedzieć

- Nowa partia: na razie trzeba odświeżyć stronę, bo przycisk „Nowa gra” jest w Zadaniu 6.
- Remis: status pokazuje samo „Remis”, bez powodu, bo silnik go nie podaje. Przyda się to w Zadaniu 6.
- Klawiatura: pola są zwykłymi przyciskami, więc działają Tab i Enter. Poruszanie się strzałkami można dodać w Zadaniu 10.

Do sprawdzenia ręcznie

1. Długa roszada i roszady czarnych.
2. Promocja na hetmana, także czarnym pionem.
3. Pat, np. 1. e3 a5 2. Qh5 Ra6 3. Qxa5 h5 4. h4 Rah6 5. Qxc7 f6 6. Qxd7+ Kf7 7. Qxb7 Qd3 8. Qxb8 Qh7 9. Qxc8 Kg6 10. Qe6.
4. Wygląd na prawdziwym telefonie, zwłaszcza czy pionki nie zamieniają się w emoji. Testowałem tylko w Chrome na Windows.

Commita nie robiłem. Pamiętaj o /export prompty/04-plansza.txt.`,
      },
    ],
  },
  {
    id: '05-piate',
    title: 'Bot z 3 poziomami',
    date: '2026-12-12',
    model: 'Claude Opus 5.5',
    tool: 'Claude Code (VS Code)',
    goal: 'Dodać bota na trzech poziomach trudności i podłączyć go do planszy.',
    chats: [
      {
        role: 'user',
        content: `Zrób Zadanie 5 z docs/plan.md: zaimplementuj bestMove(game, level) w js/ai.js. Łatwy: losowy legalny ruch z lekką preferencją bić. Średni: minimax, głębokość 2, ocena materiału (P=100, N=320, B=330, R=500, Q=900). Trudny: alfa-beta, głębokość 3–4, tablice pozycyjne (piece-square tables), sortowanie ruchów (bicia najpierw). Bot ma odpowiadać w rozsądnym czasie; jeśli trudny poziom blokuje interfejs, przenieś obliczenia do Web Workera. Podłącz bota w game.js: ruch bota po krótkim opóźnieniu (300–600 ms), w tym czasie status „Bot myśli…” i blokada planszy. Dodaj do tests/ prosty test w Node: bot zawsze zwraca legalny ruch, a średni i trudny biorą wiszącego hetmana.`,
      },
      {
        role: 'assistant',
        content: `Silnik mam przejrzany. Piszę bota: przeszukiwanie na kopii gry, z limitem czasu i dogrywaniem wymian na trudnym poziomie. Od razu dodaję Web Worker.`,
      },
      {
        role: 'assistant',
        content: `Testy bota przechodzą. Jedno mnie niepokoi: trudny w końcówce zagrał Kb2 zamiast od razu promować. Sprawdzam, czy potrafi wygrane końcówki doprowadzić do mata.`,
      },
      {
        role: 'assistant',
        content: `Samo hetman nie wystarcza, by zamatować przeciwnika, więc dodaję premię za zbliżanie króla i głębokość 6 przy małej liczbie figur. Czas obliczeń w końcówkach to ok. 20 ms, więc mam na to zapas.`,
      },
      {
        role: 'assistant',
        content: `Teraz wszystkie końcówki wygrywa. Podłączam interfejs.`,
      },
      {
        role: 'assistant',
        content: `Testy silnika i bota przechodzą. Sprawdzam jeszcze w prawdziwym Chrome, przez serwer i przez file://: blokadę planszy, worker i płynność strony.`,
      },
      {
        role: 'assistant',
        content: `Zadanie 5 jest zrobione: w zakładce Graj grasz białymi przeciwko botowi na jednym z trzech poziomów. Testy bota i perft przechodzą. W Chrome sprawdziłem kilka pierwszych ruchów na poziomie trudnym.

Jak gra bot

- Łatwy: losowy legalny ruch, w którym bicie jest 3 razy bardziej prawdopodobne.
- Średni: minimax o głębokości 2, liczy tylko materiał. Przy równych ocenach losuje.
- Trudny: alfa-beta o głębokości do 4, z tablicami pozycyjnymi i biciami na początku. Ma limit 2,5 s na ruch; po jego upływie gra najlepszy ruch z ostatniej ukończonej głębokości.

W partiach próbnych trudny wygrał wszystkie 6 (4 ze średnim, 2 z łatwym), a średni obie z łatwym. Trudny odpowiadał zwykle w 0,2–0,5 s, najdłużej w 2,3 s. Obliczenia idą w Web Workerze, więc strona nie zamarza.

Co dodałem poza treścią zadania

- Lista „Poziom bota” w panelu, bo bez niej nie dałoby się sprawdzić poziomów. Zmiana działa od następnego ruchu bota. Kolor gracza i „Nowa gra” dojdą w Zadaniu 6, na razie nową partię zaczyna odświeżenie strony.
- Dokańczanie wymian na trudnym: bot nie ocenia pozycji w środku serii bić, więc nie oddaje figur za darmo.
- Końcówki na trudnym: początkowo bot nie zawsze umiał dać mata samym hetmanem. Teraz przy najwyżej 6 figurach (z królami i pionami) liczy do głębokości 6 i podchodzi królem.

Zmienione pliki

- Nowe: js/ai-worker.js i tests/ai.js.
- Zmienione: js/ai.js, js/game.js, index.html, css/board.css, css/style.css i CLAUDE.md (opis testu i workera).

ai.js korzysta z wewnętrznych metod chess.js (np. _make), bo publiczne move() za każdym razem liczy notację i jest za wolne. Po zmianach w chess.js uruchamiaj więc oba testy.

Do sprawdzenia ręcznie

- [ ] Cała partia na każdym poziomie, aż do komunikatu o macie lub remisie.
- [ ] Twoja promocja, roszada i bicie w przelocie w partii z botem.
- [ ] Obrócenie planszy w trakcie „Bot myśli…”.
- [ ] Lista poziomów w jasnym motywie i na telefonie.
- [ ] Strona otwarta dwuklikiem (file://): gra działa, ale bez workera, więc na trudnym może się na chwilę przyciąć.`,
      },
    ],
  },
  {
    id: '06-ustawienia',
    title: 'Panel ustawień, zegar i koniec gry',
    date: '2026-12-12',
    model: 'Claude Opus 5.5',
    tool: 'Claude Code (VS Code)',
    goal: 'Dodać ustawienia partii, zegar obu stron, ekran końca gry i zapis wyniku.',
    chats: [
      {
        role: 'user',
        content: `Zrób Zadanie 6 z docs/plan.md. Panel ustawień w zakładce Graj: poziom bota (łatwy / średni / trudny), kolor gracza (białe / czarne / losowo), czas (bez limitu / 3 / 5 / 10 min na gracza), nick gracza (zapamiętany w localStorage), przyciski „Nowa gra” i „Poddaj się”. Zegar dla obu stron liczony z różnicy Date.now(), a nie z sumowania tyknięć; koniec czasu to przegrana. Ekran końca gry z wynikiem i powodem (mat, pat, remis, czas, poddanie) i przyciskiem „Zagraj ponownie”. Na końcu partii wywołaj saveResult() dokładnie raz (na razie może to być prosta implementacja w ranking.js).`,
      },
      {
        role: 'assistant',
        content: `Mam cały obraz. Zaczynam od HTML, CSS i rankingu, potem zmieniam game.js.`,
      },
      {
        role: 'assistant',
        content: `Upraszczam jeden warunek i testuję w prawdziwym Chrome, z botem o ustalonych ruchach i sterowanym Date.now().`,
      },
      {
        role: 'assistant',
        content: `Wszystko przechodzi. Poprawiam interpunkcję w statusie („Remis Pat: …”) i sprawdzam wygląd.`,
      },
      {
        role: 'assistant',
        content: `Wygląd jest dobry. Błędy z drugiego przebiegu biorą się z testu: profil Chrome zachował wpis z pierwszego uruchomienia, więc liczniki przesunęły się o jeden. Powtarzam na czystym profilu.`,
      },
      {
        role: 'assistant',
        content: `Zadanie 6 jest gotowe i spełnia wszystkie kryteria akceptacji. Sprawdziłem je automatycznie w Chrome: mat w obie strony, pat, remis, koniec czasu u gracza i u bota, poddanie oraz nowa gra w trakcie myślenia bota. Testy tests/ai.js i tests/perft.js też przechodzą. Commita nie robiłem.

Zmienione pliki

- index.html: panel ustawień, paski z nazwą i zegarem nad i pod planszą, okno końca gry.
- js/game.js: start i koniec partii, zegar, gra dowolnym kolorem. Każda partia kończy się w jednej funkcji, finishGame(), więc saveResult() wywołuje się dokładnie raz.
- js/ranking.js: proste saveResult, getResults i clearResults. Rekord ma już format z Zadania 7, razem z punktami.
- css/board.css i css/style.css: wygląd nowych elementów w obu motywach. Zegar zmienia kolor na czerwony poniżej 30 sekund.
- CLAUDE.md: opis pól przekazywanych do saveResult().

Jak to działa

- Po wejściu na stronę od razu trwa partia: średni bot, grasz białymi, bez limitu czasu.
- Nick działa od razu, także w trakcie partii. Poziom, kolor i czas zmieniają się dopiero po „Nowa gra”. Pusty nick zapisuje się jako „Gracz”.
- „Nowa gra” w trakcie partii porzuca ją bez wpisu w rankingu, więc da się tak uniknąć porażki. Jeśli ma się liczyć jako poddanie, to mała zmiana.
- „Poddaj się” działa od razu, bez pytania o potwierdzenie.
- Koniec czasu to zawsze przegrana, zgodnie z planem. W oficjalnych przepisach bywa remisem, gdy rywal nie ma czym dać mata.

Do sprawdzenia ręcznie

1. Zagraj z limitem 3 min, przejdź na minutę do innej karty przeglądarki i sprawdź zegar po powrocie. W teście tylko przesuwałem Date.now().
2. Zagraj kilka ruchów czarnymi na poziomie trudnym.
3. Doprowadź do końca czasu przy otwartym oknie promocji. Okno powinno się zamknąć i ustąpić ekranowi końca gry.
4. Obejrzyj ekran końca gry w jasnym motywie i na telefonie.`,
      },
    ],
  },
  {
    id: '07-ranking',
    title: 'Ranking',
    date: '2026-12-12',
    model: 'Claude Opus 5.5',
    tool: 'Claude Code (VS Code)',
    goal: 'Dokończyć zapis wyników oraz tabele, filtry i podsumowanie w zakładce Ranking.',
    chats: [
      {
        role: 'user',
        content: `Zrób Zadanie 7 z docs/plan.md: dokończ js/ranking.js i zakładkę Ranking. Rekord w localStorage pod kluczem szachy.results: { id, date, nick, level, color, result: 'win'|'loss'|'draw', reason, moves, duration, points }. Punkty: wygrana 1 / 3 / 5 pkt za poziom łatwy / średni / trudny, remis połowa, porażka 0. Zakładka: filtry według poziomu (Wszystkie / Łatwy / Średni / Trudny), tabela partii sortowana po kliknięciu w nagłówek, podsumowanie (suma punktów, wygrane / remisy / porażki, % wygranych na każdy poziom, najszybszy mat), tabela nicków według punktów, przycisk „Wyczyść ranking” z potwierdzeniem. Odczyt odporny na uszkodzone dane (JSON.parse w try/catch). Ranking odświeża się sam po zakończeniu partii.`,
      },
      {
        role: 'assistant',
        content: `Mam już kontekst: zapis wyników i saveResult() w grze działają, brakuje walidacji wpisów i całej zakładki.`,
      },
      {
        role: 'assistant',
        content: `Błąd jest w moim serwerze testowym (źle obsługuje /?…), nie na stronie. Poprawiam i ponawiam test.`,
      },
      {
        role: 'assistant',
        content: `Zadanie 7 jest gotowe: zakładka Ranking działa i odświeża się sama po zakończeniu partii. Sprawdziłem ją automatycznie w Chrome, bez błędów w konsoli. Test objął filtry, sortowanie każdej kolumny, poddanie prawdziwej partii, odświeżenie strony, uszkodzone dane i czyszczenie rankingu.

Zmienione pliki
- js/ranking.js: sprawdzanie wpisów przy odczycie i cała obsługa zakładki. Niepoprawny JSON daje pusty ranking, a pojedyncze zepsute wpisy są pomijane.
- index.html: treść zakładki i okienko potwierdzenia czyszczenia.
- css/style.css: style rankingu.
- css/board.css: czerwony przycisk w okienku czyszczenia.

Jak to działa
- Filtr poziomu zmienia całą zakładkę: podsumowanie, graczy i partie. Wyjątkiem jest procent wygranych, który zawsze pokazuje wszystkie trzy poziomy.
- Najszybszy mat to Twoja wygrana matem w najmniejszej liczbie ruchów, a przy równej liczbie decyduje krótszy czas.
- Sortowanie: domyślnie najnowsze partie są na górze. Drugi klik w ten sam nagłówek odwraca kolejność.
- „Wyczyść ranking” usuwa wyniki ze wszystkich poziomów, niezależnie od filtra.
- Zepsute wpisy znikają z localStorage na stałe przy zapisie następnej partii.

Do sprawdzenia ręcznie
1. Dograj partię do mata i zobacz, czy wpis i „Najszybszy mat” się zgadzają.
2. Obejrzyj zakładkę w trybie dziennym, bo na zrzutach widziałem tylko nocny.
3. Na telefonie przewiń tabele palcem w bok, bo nie mieszczą się na szerokość ekranu.
4. W DevTools wpisz localStorage.setItem('szachy.results', '{zepsute') i odśwież stronę. Ranking powinien być pusty, a gra działać. To kasuje obecne wyniki.

Commita nie robiłem.`,
      },
    ],
  },
];

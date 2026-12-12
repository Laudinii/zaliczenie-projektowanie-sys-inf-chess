# Plan projektu: Szachy na stronie WWW

Projekt zaliczeniowy z przedmiotu **„Projektowanie systemów informatycznych”**.
Projekt robię sam, a kod piszą zadania zlecane **Claude Code**.

Wymagania:
- strona internetowa / gra na stronie, strona statyczna (HTML, CSS, JS),
- 4 zakładki: **Graj**, **Ranking**, **Kod i prompty**, **Zasady**,
- dzień / noc (light / dark mode),
- prompty, kod HTML, licznik gry (ranking), model, środowisko.

---

## 0. Założenia i środowisko

- **Technologia:** czysty HTML, CSS i JS, bez frameworków i bez budowania. Jedna strona `index.html` z 4 sekcjami, więc gra nie resetuje się przy zmianie zakładki.
- **Środowisko:** VS Code z rozszerzeniem Live Server, Claude Code (w terminalu albo w rozszerzeniu VS Code), Git i GitHub, hosting na GitHub Pages. Do uruchamiania testu silnika potrzebny jest Node.js.
- **Model:** zapisuj, jakiego modelu używa każda sesja (sprawdzisz go w Claude Code, np. komendą `/model`). Sesja planowania w claude.ai to Claude Opus 5.5.
- **Uwaga:** `fetch()` (potrzebny w zakładce 3) nie działa po otwarciu pliku dwuklikiem (`file://`). Uruchamiaj stronę przez Live Server albo GitHub Pages.

### Struktura plików

```
szachy/
├── CLAUDE.md            # instrukcje projektu dla Claude Code
├── index.html
├── css/
│   ├── style.css        # zmienne, motywy, layout, zakładki
│   └── board.css        # plansza, figury
├── js/
│   ├── main.js          # zakładki + dzień/noc
│   ├── chess.js         # logika zasad (bez DOM)
│   ├── ai.js            # bot, 3 poziomy
│   ├── game.js          # UI planszy, panel ustawień, zegar
│   ├── ranking.js       # localStorage + tabela
│   ├── code-view.js     # podgląd kodu
│   └── prompts.js       # dane sesji promptowania
├── tests/
│   └── perft.js         # test silnika w Node
├── prompty/             # surowe eksporty sesji (/export)
├── docs/
│   └── plan.md          # ten plan
└── README.md
```

Zwykłe `<script defer>` w odpowiedniej kolejności zamiast modułów ES. Dzięki temu cała strona, poza podglądem kodu, działa też bez serwera.

---

## 1. Jak pracować z Claude Code

### Plik `CLAUDE.md`

Claude Code czyta `CLAUDE.md` na starcie każdej sesji. Wpisz w nim raz zasady projektu i kontrakt API, wtedy nie trzeba ich powtarzać w każdym prompcie. Treść do skopiowania jest w **Zadaniu 1**.

### Cykl jednego zadania

1. Nowa sesja Claude Code na jedno zadanie z tego planu. Nazwij ją od razu: `/rename 03-silnik`.
2. Przy większych zadaniach (3, 4, 5, 6) włącz **tryb planowania (plan mode)**. Claude Code najpierw pokaże plan, a pliki zmieni dopiero po akceptacji.
3. Wklej prompt z planu.
4. Sprawdź wynik według **kryteriów akceptacji** zadania. Jeśli coś nie działa, poproś o poprawki w tej samej sesji.
5. Zrób commit, np. `git commit -m "Zadanie 3: silnik zasad"`.
6. Wyeksportuj sesję: `/export prompty/03-silnik.txt`.

**Eksportuj od razu po każdej sesji.** Claude Code trzyma lokalne transkrypty domyślnie tylko 30 dni, a historia promptów jest elementem zaliczenia.

### Historia promptów

- Surowe eksporty lądują w `prompty/`.
- **Sesja 1** to rozmowa w claude.ai, w której powstał ten plan. Skopiuj ją ręcznie do `prompty/01-plan.txt`.
- Zamianę eksportów na dane dla zakładki 3 robi samo Claude Code (Zadanie 8). Po każdym kolejnym zadaniu wystarczy jeden prompt: „Zaktualizuj `js/prompts.js` na podstawie nowych plików w `prompty/`”.

---

## 2. Zadania

Zadania wykonuj po kolei, bo każde buduje na poprzednim.

### Zadanie 1: Repozytorium i `CLAUDE.md`

Ręcznie: załóż repozytorium na GitHubie, sklonuj je, włącz GitHub Pages, wrzuć ten plan do `docs/plan.md`, a poniższą treść do `CLAUDE.md`.

````markdown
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
bestMove(game, level);     // level: 'easy' | 'medium' | 'hard'

// ranking.js
saveResult(result); getResults(level?); clearResults();
```

## Testy
- `node tests/perft.js` – perft z pozycji startowej musi dać 20 / 400 / 8902 / 197281
  dla głębokości 1–4. Uruchom po każdej zmianie w chess.js.
- Zmiany w UI sprawdzam ręcznie w przeglądarce (Live Server).

## Sposób pracy
- Jedna sesja = jedno zadanie z docs/plan.md.
- Na koniec zadania podsumuj zmienione pliki i to, co mam sprawdzić ręcznie.
- Nie rób commitów, robię je sam.
````

✅ **Gotowe, gdy:** repozytorium jest na GitHubie, Pages włączone, `CLAUDE.md` i `docs/plan.md` są w repo.

---

### Zadanie 2: Szkielet, zakładki i dzień/noc

**Prompt:**

> Zrób Zadanie 2 z docs/plan.md. Utwórz strukturę plików z CLAUDE.md (puste pliki JS z komentarzem, co będzie w środku). W index.html: header z tytułem, nawigacja z 4 zakładkami (Graj, Ranking, Kod i prompty, Zasady) jako `role="tablist"` i przełącznik motywu. 4 sekcje `#graj`, `#ranking`, `#kod`, `#zasady`, widoczna jedna naraz, aktywna zakładka zapisana w hashu URL. Motyw: zmienne CSS w `:root` i `[data-theme="dark"]` (tło, tekst, akcent, pola planszy), `data-theme` na `<html>`, wybór zapisany w localStorage, domyślnie według `prefers-color-scheme`. Bez migania złego motywu przy ładowaniu. Styl: czytelny, spokojny, „szachowy”.

✅ **Kryteria akceptacji:**
- zakładki przełączają się klikiem i klawiaturą (strzałki),
- odświeżenie strony zostawia tę samą zakładkę i ten sam motyw,
- brak błędów w konsoli.

---

### Zadanie 3: Silnik zasad (`chess.js`) + test perft

Najtrudniejsza część projektu. Użyj trybu planowania.

**Prompt:**

> Zrób Zadanie 3 z docs/plan.md: zaimplementuj `js/chess.js` zgodnie z API z CLAUDE.md. Kolejno: reprezentacja planszy i pozycja startowa; ruchy wszystkich figur; odrzucanie ruchów zostawiających króla w szachu; roszada (król i wieża nieruszane, pola wolne i niebite), bicie w przelocie, promocja; koniec gry: mat, pat, niewystarczający materiał, reguła 50 ruchów, trzykrotne powtórzenie; notacja SAN (np. `Nf3`, `exd5`, `O-O`, `e8=Q+`). Napisz `tests/perft.js`, uruchom go i poprawiaj silnik, aż wyniki dla głębokości 1–4 będą dokładnie 20, 400, 8902, 197281. Dodaj też test pozycji „Kiwipete” dla głębokości 1–3.

✅ **Kryteria akceptacji:**
- `node tests/perft.js` przechodzi w całości,
- `chess.js` nie używa `document` ani `window`.

| Głębokość | Liczba pozycji (start) |
|---|---|
| 1 | 20 |
| 2 | 400 |
| 3 | 8 902 |
| 4 | 197 281 |

---

### Zadanie 4: Plansza i wykonywanie ruchów

**Prompt:**

> Zrób Zadanie 4 z docs/plan.md: w `js/game.js` i `css/board.css` zrób interaktywną planszę w zakładce Graj, na razie dla dwóch graczy przy jednym komputerze. Siatka CSS 8×8 z opisem kolumn i rzędów, figury Unicode z `font-variant-emoji: text`. Ruch klik-klik: zaznaczenie figury, podświetlenie legalnych pól (kropka na pustym, obwódka przy biciu), klik w cel. Podświetl ostatni ruch i króla w szachu. Okienko wyboru figury przy promocji. Panel boczny: historia ruchów w notacji SAN w parach, zbite figury, status („Ruch białych”, „Szach!”, „Mat”). Przycisk obrócenia planszy. Plansza skaluje się do szerokości ekranu i używa zmiennych motywu. Pola mają `aria-label`, np. „e4, biały skoczek”.

✅ **Kryteria akceptacji:**
- da się rozegrać całą partię do mata (np. mat szewski),
- działają roszady, en passant i promocja,
- plansza wygląda dobrze w obu motywach i na telefonie.

---

### Zadanie 5: Bot z 3 poziomami (`ai.js`)

**Prompt:**

> Zrób Zadanie 5 z docs/plan.md: zaimplementuj `bestMove(game, level)` w `js/ai.js`. Łatwy: losowy legalny ruch z lekką preferencją bić. Średni: minimax, głębokość 2, ocena materiału (P=100, N=320, B=330, R=500, Q=900). Trudny: alfa-beta, głębokość 3–4, tablice pozycyjne (piece-square tables), sortowanie ruchów (bicia najpierw). Bot ma odpowiadać w rozsądnym czasie; jeśli trudny poziom blokuje interfejs, przenieś obliczenia do Web Workera. Podłącz bota w game.js: ruch bota po krótkim opóźnieniu (300–600 ms), w tym czasie status „Bot myśli…” i blokada planszy. Dodaj do `tests/` prosty test w Node: bot zawsze zwraca legalny ruch, a średni i trudny biorą wiszącego hetmana.

✅ **Kryteria akceptacji:**
- łatwy bot wyraźnie przegrywa, trudny nie oddaje figur za darmo,
- trudny bot odpowiada w kilka sekund i strona nie zamarza,
- testy bota w Node przechodzą.

---

### Zadanie 6: Panel ustawień, zegar i koniec gry

**Prompt:**

> Zrób Zadanie 6 z docs/plan.md. Panel ustawień w zakładce Graj: poziom bota (łatwy / średni / trudny), kolor gracza (białe / czarne / losowo), czas (bez limitu / 3 / 5 / 10 min na gracza), nick gracza (zapamiętany w localStorage), przyciski „Nowa gra” i „Poddaj się”. Zegar dla obu stron liczony z różnicy `Date.now()`, a nie z sumowania tyknięć; koniec czasu to przegrana. Ekran końca gry z wynikiem i powodem (mat, pat, remis, czas, poddanie) i przyciskiem „Zagraj ponownie”. Na końcu partii wywołaj `saveResult()` dokładnie raz (na razie może to być prosta implementacja w ranking.js).

✅ **Kryteria akceptacji:**
- zmiana ustawień działa po kliknięciu „Nowa gra”,
- gra czarnymi zaczyna się od ruchu bota i z obróconą planszą,
- zegar nie rozjeżdża się po przełączeniu karty przeglądarki,
- każda zakończona partia daje dokładnie jeden wpis w localStorage.

---

### Zadanie 7: Ranking (zakładka 2)

**Prompt:**

> Zrób Zadanie 7 z docs/plan.md: dokończ `js/ranking.js` i zakładkę Ranking. Rekord w localStorage pod kluczem `szachy.results`: `{ id, date, nick, level, color, result: 'win'|'loss'|'draw', reason, moves, duration, points }`. Punkty: wygrana 1 / 3 / 5 pkt za poziom łatwy / średni / trudny, remis połowa, porażka 0. Zakładka: filtry według poziomu (Wszystkie / Łatwy / Średni / Trudny), tabela partii sortowana po kliknięciu w nagłówek, podsumowanie (suma punktów, wygrane / remisy / porażki, % wygranych na każdy poziom, najszybszy mat), tabela nicków według punktów, przycisk „Wyczyść ranking” z potwierdzeniem. Odczyt odporny na uszkodzone dane (`JSON.parse` w `try/catch`). Ranking odświeża się sam po zakończeniu partii.

✅ **Kryteria akceptacji:**
- wyniki zostają po odświeżeniu strony,
- filtry i sortowanie działają,
- ręcznie zepsuty wpis w localStorage nie wywraca strony.

---

### Zadanie 8: Kod i historia promptów (zakładka 3)

**Prompt:**

> Zrób Zadanie 8 z docs/plan.md. Część 1, podgląd kodu: przełącznik plików (index.html, pliki CSS i JS), plik pobierany przez `fetch()` i pokazany w `<pre><code>` z podświetleniem highlight.js z CDN (motyw kolorów zgodny z dzień/noc), przycisk „Kopiuj”, czytelny komunikat, gdy strona jest otwarta przez `file://`. Część 2, prompty: przeczytaj wszystkie pliki w `prompty/` i zbuduj z nich `js/prompts.js` w formacie `const SESSIONS = [{ id, title, date, model, tool, goal, chats: [{ role: 'user'|'assistant', content }] }]`. Pomiń wywołania narzędzi i ich wyniki, zostaw wiadomości użytkownika i odpowiedzi. W zakładce każda sesja to osobny `<details><summary>` z tytułem, datą, modelem i celem, a w środku dymki czatu (użytkownik po prawej, AI po lewej). Bloki kodu w odpowiedziach pokaż jako sformatowany kod. Całą treść wstawiaj przez `textContent`. Dodaj wyszukiwarkę po treści i przycisk „Rozwiń/zwiń wszystko”.

✅ **Kryteria akceptacji:**
- wszystkie sesje z `prompty/` są widoczne w zakładce,
- kod HTML w odpowiedziach wyświetla się jako tekst, a nie renderuje,
- podgląd kodu działa przez Live Server i na GitHub Pages.

Od tej pory po każdym zadaniu: `/export`, a potem prompt „Zaktualizuj `js/prompts.js` na podstawie nowych plików w `prompty/`”.

---

### Zadanie 9: Zasady i tutorial (zakładka 4)

**Prompt:**

> Zrób Zadanie 9 z docs/plan.md: zakładka Zasady. Sekcje: cel gry; ustawienie początkowe; ruchy każdej figury, każda z małym diagramem planszy; ruchy specjalne (roszada, bicie w przelocie, promocja); szach, mat, pat i rodzaje remisu; podstawowe porady (centrum, rozwój figur, bezpieczeństwo króla); instrukcja obsługi aplikacji (jak wykonać ruch, poziomy bota, punktacja rankingu). Diagramy rysuj tą samą funkcją renderującą co plansza w grze. Dodaj interaktywne mini-plansze: kliknięcie figury pokazuje jej możliwe ruchy. Spis treści z linkami na górze.

✅ **Kryteria akceptacji:**
- każda figura ma opis i diagram,
- mini-plansze działają w obu motywach.

---

### Zadanie 10: Szlify i testy

**Prompt:**

> Zrób Zadanie 10 z docs/plan.md: przejrzyj cały projekt. Sprawdź responsywność (telefon, tablet, desktop), dostępność (obsługa klawiaturą, `aria-label`, kontrast w obu motywach), błędy w konsoli i zgodność z zasadami z CLAUDE.md. Uruchom wszystkie testy w `tests/`. Wypisz listę znalezionych problemów, a potem je popraw. Na koniec przygotuj listę rzeczy do sprawdzenia ręcznie w przeglądarce.

✅ **Testy ręczne:**
- [ ] mat
- [ ] pat
- [ ] roszada krótka i długa (obie strony)
- [ ] promocja (także na inną figurę niż hetman)
- [ ] bicie w przelocie
- [ ] utrata czasu
- [ ] poddanie
- [ ] każdy poziom bota, grając białymi i czarnymi
- [ ] ranking po odświeżeniu
- [ ] motyw i zakładka po odświeżeniu
- [ ] działanie na GitHub Pages

Dodatki, jeśli zostanie czas (każdy jako osobne zadanie): cofnięcie ruchu, dźwięki, eksport partii do PGN, zapis niedokończonej partii.

---

### Zadanie 11: Dokumentacja

**Prompt:**

> Zrób Zadanie 11 z docs/plan.md: napisz README.md po polsku. Zawartość: opis projektu i link do GitHub Pages; środowisko i narzędzia (VS Code, Live Server, Claude Code, Node.js, Git, GitHub Pages); użyte modele; instrukcja uruchomienia i testów; architektura (moduły i API z CLAUDE.md); opis algorytmów bota; tabela z wynikami perft; tabela spełnienia wymagań; miejsce na zrzuty ekranu w obu motywach.

Ręcznie: zrób zrzuty ekranu, wyeksportuj tę sesję, zaktualizuj `prompts.js`, ostatni commit.

✅ **Kryteria akceptacji:** README pozwala komuś obcemu uruchomić projekt i zrozumieć, jak powstał.

---

## 3. Sprawdzenie wymagań

| Wymaganie | Gdzie |
|---|---|
| Strona statyczna HTML/CSS/JS | cały projekt, GitHub Pages |
| 4 zakładki | Graj / Ranking / Kod i prompty / Zasady |
| Dzień / noc | przełącznik w nagłówku, zmienne CSS, localStorage |
| Prompty | zakładka 3, accordiony sesji, surowe eksporty w `prompty/` |
| Kod HTML | zakładka 3, podgląd plików |
| Licznik gry (ranking) | zakładka 2, punkty + localStorage |
| Model, środowisko | README, `CLAUDE.md`, metadane każdej sesji |

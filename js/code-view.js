// Podgląd kodu i historia promptów w zakładce Kod i prompty (Zadanie 8).

// --- Podgląd kodu ---

(function () {
  'use strict';

  const FILES = [
    'index.html',
    'css/style.css',
    'css/board.css',
    'js/main.js',
    'js/chess.js',
    'js/ai.js',
    'js/ai-worker.js',
    'js/board-view.js',
    'js/game.js',
    'js/ranking.js',
    'js/code-view.js',
    'js/rules.js',
    'js/prompts.js',
  ];
  const LANGUAGES = { html: 'xml', css: 'css', js: 'javascript' };
  const COPY_LABEL = 'Kopiuj';

  const byId = (id) => document.getElementById(id);
  const fileList = byId('code-files');
  const fileName = byId('code-name');
  const message = byId('code-message');
  const viewer = byId('code-viewer');
  const pre = byId('code-pre');
  const copyButton = byId('code-copy');

  let currentFile = '';
  let source = '';
  let copyTimer = 0;

  function showMessage(text) {
    message.textContent = text;
    message.hidden = !text;
    viewer.hidden = Boolean(text);
  }

  // highlight.js ładuje się niezależnie od reszty. Bez niego kod jest zwykłym tekstem.
  function highlight() {
    const code = pre.firstElementChild;
    if (window.hljs && code && !code.dataset.highlighted) window.hljs.highlightElement(code);
  }

  function resetCopyButton() {
    clearTimeout(copyTimer);
    copyButton.textContent = COPY_LABEL;
  }

  async function openFile(file) {
    currentFile = file;
    for (const button of fileList.children) {
      button.setAttribute('aria-pressed', String(button.textContent === file));
    }

    let text;
    try {
      const response = await fetch(file);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      text = await response.text();
    } catch (e) {
      if (file === currentFile) {
        showMessage(`Nie udało się wczytać pliku ${file}. Sprawdź połączenie i wybierz plik ponownie.`);
      }
      return;
    }
    // W międzyczasie mógł zostać wybrany inny plik.
    if (file !== currentFile) return;

    source = text;
    const code = document.createElement('code');
    code.className = `language-${LANGUAGES[file.split('.').pop()]}`;
    code.textContent = text;
    pre.replaceChildren(code);
    fileName.textContent = file;
    resetCopyButton();
    showMessage('');
    pre.scrollTo(0, 0);
    highlight();
  }

  copyButton.addEventListener('click', async () => {
    resetCopyButton();
    try {
      await navigator.clipboard.writeText(source);
      copyButton.textContent = 'Skopiowano';
    } catch (e) {
      // Schowek wymaga HTTPS albo localhost i zgody przeglądarki.
      copyButton.textContent = 'Nie udało się skopiować';
    }
    copyTimer = setTimeout(resetCopyButton, 2000);
  });

  if (location.protocol === 'file:') {
    fileList.hidden = true;
    showMessage('Podgląd kodu nie działa, gdy strona jest otwarta z dysku (adres file://), '
      + 'bo przeglądarka blokuje wtedy odczyt plików. Uruchom stronę przez Live Server w VS Code '
      + 'albo otwórz ją na GitHub Pages. Historia promptów poniżej działa normalnie.');
    return;
  }

  fileList.append(...FILES.map((file) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'game-button';
    button.textContent = file;
    button.addEventListener('click', () => openFile(file));
    return button;
  }));
  byId('hljs-script').addEventListener('load', highlight);
  openFile(FILES[0]);
})();

// --- Historia promptów ---

(function () {
  'use strict';

  const ROLE_NAMES = { user: 'Użytkownik', assistant: 'Claude' };
  const CODE_BLOCK = /^```[^\n]*\n([\s\S]*?)\n?^```$/m;

  const byId = (id) => document.getElementById(id);
  const list = byId('prompt-sessions');
  const searchInput = byId('prompt-search');
  const searchStatus = byId('prompt-status');
  const toggleButton = byId('prompt-toggle');
  const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' });

  function createElement(tag, className, text = '') {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  }

  // Wpisuje tekst do elementu, oznacza trafienia znacznikiem <mark> i zwraca ich liczbę.
  function renderText(element, text, query) {
    element.textContent = '';
    const haystack = text.toLowerCase();
    let count = 0;
    let position = 0;
    let index = query ? haystack.indexOf(query) : -1;
    while (index !== -1) {
      const end = index + query.length;
      element.append(text.slice(position, index), createElement('mark', '', text.slice(index, end)));
      count += 1;
      position = end;
      index = haystack.indexOf(query, position);
    }
    element.append(text.slice(position));
    return count;
  }

  // Dzieli wiadomość na akapity tekstu i bloki kodu (```). Nieparzyste części to kod.
  function createMessage({ role, content }) {
    const bubble = createElement('div', `chat__message chat__message--${role}`);
    bubble.append(createElement('p', 'chat__author', ROLE_NAMES[role]));
    const parts = [];
    content.split(CODE_BLOCK).forEach((part, index) => {
      const isCode = index % 2 === 1;
      const text = isCode ? part : part.trim();
      if (!text) return;
      const element = createElement(isCode ? 'code' : 'p', isCode ? '' : 'chat__text');
      if (isCode) {
        const pre = createElement('pre', 'chat__code');
        pre.tabIndex = 0;
        pre.append(element);
        bubble.append(pre);
      } else {
        bubble.append(element);
      }
      parts.push({ element, text });
    });
    return { bubble, parts };
  }

  function createSession(session) {
    const details = createElement('details', 'session');
    const summary = createElement('summary', 'session__summary');
    const title = createElement('span', 'session__title');
    const goal = createElement('span', 'session__goal');
    const date = dateFormat.format(new Date(`${session.date}T00:00`));
    summary.append(
      title,
      createElement('span', 'session__meta', `${date}, ${session.model}, ${session.tool}`),
      goal,
    );

    const chat = createElement('div', 'chat');
    const messages = session.chats.map(createMessage);
    chat.append(...messages.map(({ bubble }) => bubble));
    details.append(summary, chat);
    details.addEventListener('toggle', updateToggleButton);

    return {
      details,
      openBeforeSearch: false,
      parts: [
        { element: title, text: session.title },
        { element: goal, text: `Cel: ${session.goal}` },
        ...messages.flatMap(({ parts }) => parts),
      ],
    };
  }

  const sessions = SESSIONS.map(createSession);
  const visibleSessions = () => sessions.filter(({ details }) => !details.hidden);
  const allOpen = () => visibleSessions().every(({ details }) => details.open);
  let activeQuery = '';

  function updateToggleButton() {
    toggleButton.disabled = !visibleSessions().length;
    toggleButton.textContent = allOpen() && !toggleButton.disabled ? 'Zwiń wszystko' : 'Rozwiń wszystko';
  }

  // Wyszukiwanie otwiera pasujące sesje, a po wyczyszczeniu pola wraca poprzedni układ.
  function search(query) {
    let total = 0;
    for (const session of sessions) {
      const { details, parts } = session;
      if (!activeQuery) session.openBeforeSearch = details.open;
      const count = parts.reduce((sum, { element, text }) => sum + renderText(element, text, query), 0);
      details.hidden = Boolean(query) && count === 0;
      details.open = query ? count > 0 : session.openBeforeSearch;
      total += count;
    }
    activeQuery = query;

    if (!query) searchStatus.textContent = '';
    else if (!total) searchStatus.textContent = 'Nic nie znaleziono. Spróbuj innego słowa.';
    else searchStatus.textContent = `Trafienia: ${total}, sesje: ${visibleSessions().length}`;
    updateToggleButton();
  }

  toggleButton.addEventListener('click', () => {
    const open = !allOpen();
    for (const { details } of visibleSessions()) details.open = open;
  });
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim().toLowerCase();
    if (query !== activeQuery) search(query);
  });

  list.append(...sessions.map(({ details }) => details));
  search('');
})();

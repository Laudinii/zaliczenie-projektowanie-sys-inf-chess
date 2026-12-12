// Zakładki i przełącznik dzień/noc.

(function () {
  'use strict';

  // --- Zakładki ---

  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panelOf = (tab) => document.getElementById(tab.getAttribute('aria-controls'));

  function showTab(activeTab) {
    for (const tab of tabs) {
      const isActive = tab === activeTab;
      tab.setAttribute('aria-selected', String(isActive));
      tab.tabIndex = isActive ? 0 : -1;
      panelOf(tab).hidden = !isActive;
    }
  }

  // Hash może wskazywać samą zakładkę albo element w jej środku (np. spis treści).
  function tabFromHash() {
    const target = document.getElementById(location.hash.slice(1));
    const panel = target && target.closest('[role="tabpanel"]');
    return tabs.find((tab) => panelOf(tab) === panel) || tabs[0];
  }

  function selectTab(tab) {
    if (tab.getAttribute('aria-selected') === 'true') return;
    showTab(tab);
    // pushState zamiast location.hash: zmienia adres bez przewijania strony.
    history.pushState(null, '', '#' + panelOf(tab).id);
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      const nextIndex = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (nextIndex === undefined) return;
      event.preventDefault();
      selectTab(tabs[nextIndex]);
      tabs[nextIndex].focus();
    });
  });

  // popstate obsługuje wstecz/dalej oraz ręczną zmianę hasha i linki wewnętrzne.
  window.addEventListener('popstate', () => showTab(tabFromHash()));
  showTab(tabFromHash());

  // --- Dzień / noc ---

  const THEME_KEY = 'szachy.theme';
  const root = document.documentElement;
  const toggle = document.getElementById('theme-toggle');

  function setTheme(theme) {
    root.dataset.theme = theme;
    toggle.textContent = theme === 'dark' ? 'Tryb dzienny' : 'Tryb nocny';
  }

  toggle.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      // Bez localStorage motyw działa do odświeżenia strony.
    }
  });

  // Motyw początkowy ustawił już skrypt w <head>.
  setTheme(root.dataset.theme);
})();

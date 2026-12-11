// Вариант стиля: ?theme= в адресе важнее сохранённого, чтобы QR открывал выбранный стиль.
(function () {
  const KEY = 'pclevel-theme';
  const THEMES = ['neon', 'red', 'light'];

  function initial() {
    const fromUrl = new URLSearchParams(location.search).get('theme');
    if (THEMES.includes(fromUrl)) return fromUrl;
    try {
      const saved = localStorage.getItem(KEY);
      if (THEMES.includes(saved)) return saved;
    } catch (e) { /* хранилище недоступно */ }
    return 'neon';
  }

  function markButtons() {
    const t = document.documentElement.dataset.theme;
    document.querySelectorAll('[data-set-theme]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setTheme === t)));
  }

  function set(t) {
    if (!THEMES.includes(t)) return;
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem(KEY, t); } catch (e) { /* хранилище недоступно */ }
    markButtons();
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  }

  document.documentElement.dataset.theme = initial();
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-set-theme]').forEach((b) => b.addEventListener('click', () => set(b.dataset.setTheme)));
    markButtons();
  });

  window.PCTheme = { get: () => document.documentElement.dataset.theme, set };
})();

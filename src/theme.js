const STORAGE_KEY = 'novaskill-dashboard-theme';

export function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
  } catch {
    // localStorage может быть недоступен в приватном или ограниченном окружении.
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = safeTheme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content',
    safeTheme === 'dark' ? '#111821' : '#f4f6fa'
  );

  const toggle = document.querySelector('#theme-toggle');
  if (toggle) {
    const nextAction = safeTheme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';
    toggle.setAttribute('aria-label', nextAction);
    toggle.setAttribute('title', nextAction);
    toggle.dataset.theme = safeTheme;
  }
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Тема продолжит работать в текущей сессии даже без сохранения.
  }
}

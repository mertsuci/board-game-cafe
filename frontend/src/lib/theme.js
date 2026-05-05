export function getStoredTheme() {
  return localStorage.getItem('app-theme') || 'dark';
}

export function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.remove('theme-dark', 'theme-light');
  root.classList.add(theme === 'light' ? 'theme-light' : 'theme-dark');
  localStorage.setItem('app-theme', theme);
}

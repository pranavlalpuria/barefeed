/* Sets data-theme before first paint under MV3 CSP to prevent dark-mode flash. */
try {
  const t = localStorage.getItem('bf_popup_theme_v1') || 'auto';
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
} catch {}

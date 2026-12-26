/*
 * Runs before the first paint (a classic, blocking script — the CSP allows 'self' scripts only, so it cannot be inline).
 * The site is light by default; if the visitor chose dark earlier it is put back here, so there is no flash of light.
 * The same rules as src/lib/theme/index.ts, which owns the theme afterwards. Kept as plain JavaScript on purpose: it must
 * run as written, with no build step in front of it (D-343).
 */
try {
  if (localStorage.getItem('sbg.theme') === 'dark') {
    var root = document.documentElement;
    root.setAttribute('data-theme', 'dark');
    root.style.colorScheme = 'dark';
    root.style.backgroundColor = '#0B0B0C';
    var bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.setAttribute('content', '#0B0B0C');
  }
} catch (error) {
  /* storage blocked: stay light */
}

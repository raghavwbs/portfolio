// Dark mode. Loaded in the head, before the styles, so a page never flashes the wrong colours.
// Follows the visitor's device until they press the sun or moon in the menu bar, then remembers their choice in this browser.
// The dark colours are the :root[data-theme=dark] line in site.css.
{
const root = document.documentElement, device = matchMedia('(prefers-color-scheme: dark)');
const bar = document.querySelector('meta[name=theme-color]'), light = bar && bar.content;
let choice = null;
const read = () => { try { choice = localStorage.getItem('theme'); } catch (e) {} };
const paint = () => {
  const dark = choice ? choice === 'dark' : device.matches, b = document.querySelector('.theme');
  root.dataset.theme = dark ? 'dark' : 'light';
  if (bar) bar.content = dark ? '#0A0A0A' : light;
  if (b) b.title = dark ? 'Light mode' : 'Dark mode';
  if (b) b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
};
read(); paint();
addEventListener('DOMContentLoaded', paint);
device.addEventListener('change', paint);

// the switch: the whole page fades across at once, so buttons and tiles don't lag behind
const swap = () => {
  root.classList.add('swap'); paint();
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('swap')));
};
addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('.theme')) return;
  choice = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', choice); } catch (x) {}
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(swap); else swap();
});

// keep other open tabs, and pages reached with the back button, in step
addEventListener('storage', e => { if (e.key === 'theme') { choice = e.newValue; paint(); } });
addEventListener('pageshow', e => { if (e.persisted) { read(); paint(); } });
}

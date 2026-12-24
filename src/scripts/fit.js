// Drawings keep their own size and are scaled to the column. Below 900px they're laid out again for the width there is, in phone.js.
// On a desktop they also stop at the height of the window, so a whole drawing can be seen at once.
import { cover } from './cover.js';
import { phone, wide } from './phone.js';

const LEAST = 0.62, AROUND = 48; // 24px free above and below

const tall = () => {
  const desktop = innerWidth >= 900;
  document.querySelectorAll('.ex:has(> .fit)').forEach((ex) => {
    const art = ex.firstElementChild, height = parseFloat(art.firstElementChild.firstElementChild?.style.height);
    if (!desktop || !height) { ex.style.maxWidth = ''; return; }
    const frame = ex.classList.contains('cut') ? 48 : 0; // its own padding
    ex.style.maxWidth = `${Math.max(LEAST, (innerHeight - AROUND - frame) / height) * art.dataset.w + frame}px`;
  });
};

// A table that scrolls sideways can be reached with the keyboard, then scrolled with the arrow keys
const tables = () => document.querySelectorAll('.show > .scroll').forEach((box) => {
  box.removeAttribute('role');
  const more = box.scrollWidth > box.clientWidth + 1;
  for (const [name, value] of [['tabindex', '0'], ['role', 'region'], ['aria-label', box.closest('.sec')?.querySelector('h2')?.textContent ?? '']]) more ? box.setAttribute(name, value) : box.removeAttribute(name);
  // A value reached with Tab stops beside the column that stays, not under it
  box.style.scrollPaddingLeft = more ? `${box.querySelector('th').offsetWidth + 16}px` : '';
});

export const fit = () => {
  cover();
  tall();
  tables();
  document.querySelectorAll('.fit').forEach((f) => {
    if (!f.clientWidth) return;
    const whole = f.clientWidth / f.dataset.w, narrow = innerWidth < 900 && !f.closest('.hero') && whole < 0.98;
    // The address bar of a phone changes the height as it hides, and nothing here depends on that
    // But a font that arrives later is wider or narrower than the one it replaces
    const now = `${f.clientWidth} ${[...document.fonts].filter((font) => font.status === 'loaded').length}`;
    if (narrow && f.dataset.laid === now) return;
    if (narrow) { f.dataset.laid = now; phone(f); return; }
    if (f.dataset.laid) { delete f.dataset.laid; wide(f); }
    f.firstElementChild.style.setProperty('--z', Math.max(f.closest('.hero') ? 0 : LEAST, whole).toFixed(4));
  });
};
// Browsers don't scroll to a value that's already partly in view, even when the names cover it
document.addEventListener('focusin', (e) => {
  const box = e.target.closest?.('.show > .scroll[role="region"]');
  if (!box || e.target === box) return;
  const hidden = box.querySelector('th').getBoundingClientRect().right + 16 - e.target.getBoundingClientRect().left;
  if (hidden > 0 && e.target.closest('td').cellIndex > 0) box.scrollLeft -= hidden;
});

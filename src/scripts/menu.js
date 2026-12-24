// The Chapters tab on a phone opens the list where you are. On Home the list is already on the page, so there it stays a link.
import { TICK, still } from './motion.js';
const STEPS = 'linear(0 0% .1%, .738 .1% 25%, .908 25% 50%, 1 50% 75%, 1 75% 100%)'; // the side menu's four ticks
const SHUT = 'inset(100% 0 0 0 round 20px)', OPEN = 'inset(0 0 0 0 round 20px)';
const list = () => document.querySelector('body > .chapters');
const tab = () => document.querySelector('body > .ct-appbar a[href$="#contents"]');
const home = () => document.body.classList.contains('at-home');
const isOpen = () => tab()?.getAttribute('aria-expanded') === 'true';
let from = 0, moving;

const slide = (box, frames) => {
  moving?.cancel();
  moving = still.matches ? null : box.animate({ clipPath: frames }, { duration: 4 * TICK, easing: STEPS });
  return moving;
};
const open = (keyboard) => {
  const box = list();
  box.hidden = false;
  tab().setAttribute('aria-expanded', 'true');
  document.documentElement.classList.remove('reading'); // the names come back while someone is choosing
  from = scrollY;
  const here = box.querySelector('[aria-current]');
  if (here) box.scrollTop = here.offsetTop - box.clientHeight / 2;
  slide(box, [SHUT, OPEN]);
  if (keyboard) (here ?? box.querySelector('a')).focus();
};
const close = (back) => {
  if (!isOpen()) return;
  const box = list();
  tab().setAttribute('aria-expanded', 'false');
  if (back) tab().focus();
  const a = slide(box, [OPEN, SHUT]);
  if (a) a.onfinish = () => { box.hidden = true; }; else box.hidden = true;
};

// Runs again after every change of page, because the bar is then the next page's
export const menu = () => {
  moving?.cancel();
  if (home()) return;
  for (const [name, value] of [['role', 'button'], ['aria-expanded', 'false'], ['aria-controls', 'chapters']]) tab().setAttribute(name, value);
};

document.addEventListener('click', (e) => {
  if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (!home() && tab()?.contains(e.target)) { e.preventDefault(); return isOpen() ? close() : open(e.detail === 0); }
  if (!list()?.contains(e.target) || e.target.closest('a')) close();
}, true); // before the link itself is followed
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isOpen()) close(true);
  if (e.key === ' ' && !home() && e.target === tab()) { e.preventDefault(); isOpen() ? close() : open(true); }
});
document.addEventListener('focusin', (e) => { if (isOpen() && !list().contains(e.target) && !e.target.closest('body > .ct-appbar')) close(); });
addEventListener('scroll', () => { if (isOpen() && Math.abs(scrollY - from) > 24) close(); }, { passive: true });
matchMedia('(min-width: 900px)').addEventListener('change', () => close());

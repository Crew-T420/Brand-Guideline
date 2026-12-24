// What the working parts on the Components page share
import { TICK, OUT, still } from '../motion.js';

export const all = (root, selector) => [...root.querySelectorAll(selector)];
export const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
export const lang = () => document.documentElement.lang;
// Changes the words in front of an element's other content, such as the number before its unit
export const word = (e, text) => {
  const node = [...e.childNodes].find((n) => n.nodeType === 3 && n.data.trim());
  if (text === undefined) return node ? node.data.trim() : e.textContent.trim();
  if (node) node.data = text; else e.prepend(text);
};

// The brand's cut: a part draws itself again from the left, or leaves to the right, in four ticks
const cut = (e, frames) => (still.matches ? Promise.resolve() : e.animate(frames, { duration: 4 * TICK, easing: OUT }).finished.catch(() => {}));
export const redraw = (e) => cut(e, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }]);
export const leave = (e) => cut(e, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }]);

// A popup: it grows and rises into place in six ticks, fast first. It closes the same way, quicker.
export const POP = [0, 0.4, 0.68, 0.86, 0.96, 1, 1].map((p, k) => ({ transform: p === 1 ? 'none' : `translateY(${Math.round((1 - p) * 48)}px) scale(${0.5 + p / 2})`, opacity: k ? 1 : 0, easing: 'step-end' }));
export const pop = (e) => (still.matches ? Promise.resolve() : e.animate(POP, { duration: 6 * TICK }).finished.catch(() => {}));
export const unpop = (e) => (still.matches ? Promise.resolve() : e.animate([0.94, 0.75, 0.35, 0].map((p) => ({ ...POP[0], transform: `translateY(${Math.round((1 - p) * 48)}px) scale(${0.5 + p / 2})`, opacity: p ? 1 : 0 })), { duration: 4 * TICK, fill: 'forwards' }).finished.then((a) => () => a.cancel()).catch(() => {}));

// Draws once a tick, from 1 to the last tick. Starting it again on the same element replaces the first run.
const running = new WeakMap();
export const run = (e, ticks, draw) => {
  clearInterval(running.get(e));
  if (still.matches) return draw(ticks);
  let t = 0;
  const step = () => { draw(++t); if (t >= ticks || !e.isConnected) clearInterval(running.get(e)); };
  running.set(e, setInterval(step, TICK));
  step();
};

// Counts a number from one value to another in twelve ticks, with its commas and decimals. A dash means no data.
export const amount = (text) => +text.replace(/,/g, '');
export const count = (e, from, to) => {
  const places = (to.split('.')[1] || '').length, a = amount(from) || 0, b = amount(to);
  if (Number.isNaN(b)) { run(e, 1, () => word(e, to)); return; }
  run(e, 12, (t) => word(e, t === 12 ? to : (b + (a - b) * (1 - t / 12) ** 2).toLocaleString('en', { minimumFractionDigits: places, maximumFractionDigits: places })));
};

// Makes any element work as a button, with the mouse, a finger or the keyboard
export const press = (e, act) => {
  if (e.tagName !== 'BUTTON') {
    e.tabIndex = 0;
    e.setAttribute('role', 'button');
    e.addEventListener('keydown', (k) => { if (k.target === e && (k.key === 'Enter' || k.key === ' ')) { k.preventDefault(); act(k); } });
  }
  e.classList.add('go');
  e.addEventListener('click', act);
};

// Makes an element read or set one value out of many, with the arrow keys
export const slide = (e, { label, count, start = 0, row = 1, set, text }) => {
  let at = start;
  const say = () => { e.setAttribute('aria-valuenow', at); e.setAttribute('aria-valuetext', text(at)); };
  const go = (n) => { at = clamp(n, 0, count - 1); set(at); say(); };
  e.tabIndex = 0;
  e.classList.add('go');
  e.setAttribute('role', 'slider');
  if (label) e.setAttribute('aria-label', label);
  e.setAttribute('aria-valuemin', 0);
  e.setAttribute('aria-valuemax', count - 1);
  say();
  e.addEventListener('keydown', (k) => {
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowUp: row > 1 ? at - row : at + 1, ArrowDown: row > 1 ? at + row : at - 1, Home: 0, End: count - 1 }[k.key];
    if (to === undefined) return;
    k.preventDefault();
    if (row === 1 || (to >= 0 && to < count)) go(to);
  });
  return go;
};

// Which of these cells is under the pointer. Works at any size, because it asks the browser instead of measuring.
export const under = (p, cells) => {
  const hit = document.elementFromPoint(p.clientX, p.clientY);
  return hit ? cells.findIndex((c) => c === hit || c.contains(hit)) : -1;
};
// Calls pick with the cell under the pointer: while the mouse is over it, or only while it's held down
export const follow = (e, cells, pick, held) => {
  let down = false;
  const move = (p) => { const n = under(p, cells); if (n >= 0) pick(n, p); };
  e.addEventListener('pointerdown', (p) => { down = true; if (held) e.setPointerCapture(p.pointerId); move(p); });
  e.addEventListener('pointermove', (p) => { if (down || (!held && p.pointerType === 'mouse')) move(p); });
  for (const type of ['pointerup', 'pointercancel']) e.addEventListener(type, () => { down = false; });
};
// Back to how it was when the mouse or the keyboard moves on
export const rest = (e, back) => {
  e.addEventListener('pointerleave', (p) => { if (p.pointerType === 'mouse') back(); });
  e.addEventListener('blur', back);
};

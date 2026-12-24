// Parts that say something: stamps, hazard bars, numbers, dialogs, toasts, empty and loading states
import { TICK } from '../motion.js';
import { all, pop, press, redraw, run, unpop } from './tools.js';

export const STATES = [['OK', 'ct-stamp--ok'], ['CHECK', 'ct-stamp--warn'], ['DANGER', 'ct-stamp--danger'], ['OFFLINE', '']];
export const setStamp = (stamp, n) => {
  if (stamp.textContent.trim() === STATES[n][0]) return n;
  stamp.textContent = STATES[n][0];
  stamp.classList.remove(...STATES.slice(0, 3).map(([, c]) => c));
  if (STATES[n][1]) stamp.classList.add(STATES[n][1]);
  redraw(stamp);
  return n;
};
export const turn = (stamp) => setStamp(stamp, (STATES.findIndex(([w]) => w === stamp.textContent.trim()) + 1) % 4); // to the next of the four

const stamps = (root) => {
  const loose = all(root, '.ct-stamp').filter((s) => !s.closest('.ct-table, .ct-list, #components-2'));
  const notes = loose.map((s) => s.closest('#components-3 .in') && s.parentElement.nextElementSibling), words = notes.map((n) => n?.textContent);
  loose.forEach((s, k) => press(s, () => { const n = turn(s); if (notes[k]) notes[k].textContent = words[n]; }));
  // The large drawing in 8.3
  const large = root.closest('#components-3') && all(root, 'div').find((d) => /width: 370px/.test(d.getAttribute('style') || ''));
  if (!large) return;
  const look = [['var(--accent)', 'var(--on-accent)'], ['#ffd100', '#000'], ['var(--alarm)', '#000'], ['var(--glass)', 'var(--ink)']], text = large.lastElementChild;
  press(large, () => {
    const n = (STATES.findIndex(([w]) => w === text.textContent) + 1) % 4;
    text.textContent = STATES[n][0];
    [large.style.background, large.style.color] = look[n];
    large.style.border = n === 3 ? '1px solid var(--hair)' : '';
    redraw(large);
  });
};

// The stripes move along by one band, over twelve ticks
const hazards = (root) => {
  all(root, '.ct-hazard').forEach((bar) => press(bar, () => run(bar, 12, (t) => {
    const at = (n) => `${n + (t % 12) * (16 / 12)}px`;
    bar.style.backgroundImage = t < 12 ? `repeating-linear-gradient(-45deg, var(--hazard) ${at(0)} ${at(8)}, var(--black) ${at(8)} ${at(16)})` : '';
  })));
  if (root.closest('#components-3')) all(root, 'svg').filter((s) => s.querySelectorAll('path[fill="#000000"]').length > 9).forEach((s) => {
    const bands = all(s, 'path'), left = (p) => +p.getAttribute('d').match(/-?[\d.]+/)[0], pitch = left(bands[1]) - left(bands[0]);
    const more = bands[0].cloneNode();
    more.setAttribute('transform', `translate(${-pitch} 0)`);
    s.append(more);
    press(s.parentElement, () => run(s, 12, (t) => {
      const x = (pitch * (t % 12)) / 12;
      bands.forEach((p) => p.setAttribute('transform', `translate(${x} 0)`));
      more.setAttribute('transform', `translate(${x - pitch} 0)`);
    }));
  });
};

const panels = (root) => {
  if (!root.closest('#components-2')) return;
  all(root, '.ct-panel').filter((p) => !p.querySelector('.ct-value')).forEach((p) => press(p, () => { p.classList.toggle('ct-panel--inverse'); redraw(p); }));
};

// Either answer closes it. The red button that asked is still there, so it can ask again.
const dialog = (box) => {
  const [safe, danger] = all(box, 'button'), ask = danger.cloneNode(true);
  ask.classList.add('ask');
  ask.hidden = true;
  box.after(ask);
  box.parentElement.style.position = 'relative';
  const close = async () => { if (!ask.hidden) return; const inside = box.contains(document.activeElement); const clear = await unpop(box); box.classList.add('shut'); clear?.(); ask.hidden = false; pop(ask); if (inside) ask.focus({ preventScroll: true }); };
  press(safe, close);
  press(danger, close);
  box.addEventListener('keydown', (k) => { if (k.key === 'Escape') close(); });
  press(ask, () => { ask.hidden = true; box.classList.remove('shut'); pop(box); safe.focus({ preventScroll: true }); });
};

const messages = (root) => {
  const toasts = all(root, '.ct-toast'), empty = root.querySelector('.ct-empty');
  let undo = () => {};
  toasts.forEach((toast, k) => press(toast.querySelector('button'), async () => {
    if (k === 0) undo();
    const clear = await unpop(toast);
    toast.classList.add('shut');
    clear?.();
    setTimeout(() => { toast.classList.remove('shut'); pop(toast); }, 24 * TICK); // so it can be tried again
  }));
  if (!empty) return;
  const add = empty.querySelector('button'), { who, when } = empty.dataset;
  if (!who) return press(add, () => redraw(empty));
  const list = document.createElement('ul'), li = document.createElement('li'), p = document.createElement('p'), small = document.createElement('small');
  list.className = 'ct-list added';
  small.textContent = when;
  p.append(who, small);
  li.append(empty.querySelector('svg').cloneNode(true), p);
  li.firstChild.setAttribute('width', 24); li.firstChild.setAttribute('height', 24);
  list.append(li);
  list.hidden = true;
  empty.append(list);
  const show = (on) => { if (list.hidden !== on) return; list.hidden = !on; empty.classList.toggle('full', on); on ? pop(list) : redraw(empty); };
  undo = () => show(false);
  press(add, () => { show(true); li.focus({ preventScroll: true }); if (toasts[0] && !toasts[0].classList.contains('shut')) pop(toasts[0]); });
  press(li, () => { show(false); add.focus({ preventScroll: true }); });
};

// Loading, then loaded, then loading again. Only numbers, so there's nothing to translate.
const skeleton = (box) => {
  const bars = all(box, 'i'), done = document.createElement('div');
  done.className = 'loaded';
  done.hidden = true;
  done.append(...['09:41', '142,580', '+12%'].map((s) => { const e = document.createElement('span'); e.textContent = s; return e; }));
  box.append(done);
  press(box, () => { done.hidden = !done.hidden; bars.forEach((b) => b.classList.toggle('shut', !done.hidden)); redraw(box); });
};

export const answers = (root) => {
  stamps(root);
  hazards(root);
  panels(root);
  all(root, '.ct-dialog').forEach(dialog);
  messages(root);
  all(root, '.ct-skeleton').forEach(skeleton);
};
// A button with nothing else to do still answers
export const buttons = (root) => all(root, '.ct-btn:not(.go)').forEach((b) => press(b, () => redraw(b)));

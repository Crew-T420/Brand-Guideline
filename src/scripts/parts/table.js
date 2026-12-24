// The table: sort by a column, find a row, pick a row
import { TICK, OUT, still } from '../motion.js';
import { all, press, word } from './tools.js';

const STATES = ['OK', 'CHECK', 'DANGER', 'OFFLINE'];
export const table = (t) => {
  const body = t.querySelector('tbody'), heads = all(t, 'th'), arrow = t.querySelector('th svg'), rows = all(body, 'tr');
  let only = null;
  const input = t.closest('.in')?.querySelector('input'), none = t.dataset.none, collate = new Intl.Collator('en', { numeric: true });
  const key = (tr, c) => { const s = tr.cells[c].textContent.trim(), k = STATES.indexOf(s); return k >= 0 ? k : /^[\d,.:%]+$/.test(s) ? +s.replace(/[^\d.]/g, '') : heads[c].classList.contains('num') ? null : s; };
  let by = heads.findIndex((h) => h.hasAttribute('aria-sort')), down = heads[by]?.getAttribute('aria-sort') !== 'ascending';
  const empty = document.createElement('tr');
  empty.append(document.createElement('td'));
  empty.firstChild.colSpan = heads.length;
  empty.firstChild.textContent = none || '';
  const draw = () => {
    const typed = input?.value.trim().toLowerCase() || '';
    const sorted = [...rows].sort((a, b) => {
      const x = key(a, by), y = key(b, by);
      if (x === null || y === null) return (x === null) - (y === null); // no data goes last, whichever way it's sorted
      return (typeof x === 'string' ? collate.compare(x, y) : x - y) * (down ? -1 : 1);
    });
    const fits = (tr) => (!only || only(tr)) && tr.textContent.toLowerCase().includes(typed), shown = sorted.filter(fits), hidden = sorted.filter((tr) => !fits(tr));
    rows.forEach((tr) => { tr.classList.toggle('shut', !fits(tr)); tr.hidden = false; });
    empty.remove();
    if (!shown.length) { hidden[0].hidden = true; body.append(empty); } // rows that don't fit keep their room, so nothing jumps
    body.append(...shown, ...hidden);
    heads.forEach((h, k) => (k === by ? h.setAttribute('aria-sort', down ? 'descending' : 'ascending') : h.removeAttribute('aria-sort')));
    heads[by].firstElementChild.append(arrow);
    arrow.style.transform = down === !('up' in arrow.dataset) ? '' : 'rotate(180deg)';
  };
  t.setAttribute('role', 'grid');
  if (arrow && !down) arrow.dataset.up = '';
  heads.forEach((h, k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sort';
    b.append(...h.childNodes);
    h.append(b);
    press(b, () => { down = k === by ? !down : h.classList.contains('num'); by = k;
      const before = all(body, 'tr');
      draw();
      if (!still.matches) all(body, 'tr').forEach((tr, n) => { const far = before.indexOf(tr) - n; if (far) tr.animate({ transform: [`translateY(${far * 100}%)`, 'none'] }, { duration: 4 * TICK, easing: OUT }); }); // rows slide to their new place
    });
  });
  const pick = (tr) => rows.forEach((x) => { x.setAttribute('aria-selected', x === tr); x.tabIndex = x === tr ? 0 : -1; });
  pick(rows.find((tr) => tr.getAttribute('aria-selected') === 'true'));
  if (!rows.some((tr) => tr.tabIndex === 0)) rows[0].tabIndex = 0;
  const wire = (tr) => {
    tr.classList.add('go');
    tr.addEventListener('click', () => pick(tr));
    tr.addEventListener('keydown', (k) => {
      const seen = all(body, 'tr:not(.shut)'), to = seen[seen.indexOf(tr) + ({ ArrowDown: 1, ArrowUp: -1 }[k.key] || 0)];
      if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); pick(tr); } else if (/^Arrow(Up|Down)$/.test(k.key)) { k.preventDefault(); if (to) { pick(to); to.focus({ preventScroll: true }); } }
    });
  };
  rows.forEach(wire);
  input?.addEventListener('input', draw);
  return { body, only: (rule) => { only = rule; draw(); }, add: (tr) => { rows.push(tr); wire(tr); tr.classList.remove('shut'); tr.hidden = false; pick(tr); draw(); } };
};

// Typing and choosing: fields, search, menus, dates, times and sliders
import { TICK, OUT, still } from '../motion.js';
import { all, clamp, lang, press, redraw, word } from './tools.js';

let ids = 0;
// A list that opens under a field. The keys work from the field, so focus never leaves it.
const menu = (field, list, choose) => {
  let at = -1;
  list.id ||= `menu-${++ids}`;
  list.setAttribute('role', 'listbox');
  field.setAttribute('aria-controls', list.id);
  const items = () => all(list, '[role="option"]');
  const aim = (n) => {
    const now = items();
    at = now.length ? clamp(n, 0, now.length - 1) : -1;
    now.forEach((li, k) => { li.id = `${list.id}-${k}`; li.classList.toggle('is-hover', k === at); });
    const top = at * 44; // keep it in sight in a list that scrolls
    if (at >= 0) list.scrollTop = clamp(list.scrollTop, top + 52 - list.clientHeight, top);
    at < 0 ? field.removeAttribute('aria-activedescendant') : field.setAttribute('aria-activedescendant', `${list.id}-${at}`);
  };
  const show = (on) => { const was = !list.classList.contains('shut'); list.classList.toggle('shut', !on); if (on && !was) redraw(list); field.setAttribute('aria-expanded', on); if (!on) field.removeAttribute('aria-activedescendant'); };
  const open = () => !list.classList.contains('shut');
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => { const li = e.target.closest('[role="option"]'); if (li) { choose(li); show(false); } });
  field.addEventListener('keydown', (k) => {
    if (k.key === 'Escape' && open()) { k.preventDefault(); return show(false); }
    if (k.key === 'ArrowDown' || k.key === 'ArrowUp') {
      k.preventDefault();
      if (!open()) { show(true); return aim(Math.max(0, items().findIndex((li) => li.getAttribute('aria-selected') === 'true'))); }
      return aim(at + (k.key === 'ArrowDown' ? 1 : -1));
    }
    if (k.key === 'Enter' && open() && items()[at]) { k.preventDefault(); choose(items()[at]); show(false); }
  });
  return { show, open, aim };
};

const select = (button) => {
  const list = button.parentElement.querySelector('.ct-menu'), check = list?.querySelector('svg');
  if (!list) return;
  button.setAttribute('role', 'combobox');
  const { show, open } = menu(button, list, (li) => {
    all(list, 'li').forEach((x) => x.setAttribute('aria-selected', x === li));
    li.append(check);
    li.classList.remove('is-hover');
    word(button, word(li));
  });
  press(button, () => show(!open()));
};

const clearing = (box, input, cross) => { // the cross is there when there's something to clear
  let button = box.querySelector('button');
  if (!button && cross) { button = cross.cloneNode(true); box.append(button); }
  if (!button) return;
  const show = () => button.classList.toggle('shut', !input.value);
  input.addEventListener('input', show);
  press(button, () => { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus({ preventScroll: true }); });
  show();
};

// 8.7: what the search finds, by its name, its English name or its detail. The same crew, shifts and tanks as in the other drawings.
const LEVELS = [70, 15, 45, 62, 31, null, 4], HOURS = ['08:00–16:00', '16:00–24:00', '00:00–08:00'];
const known = () => document.querySelector('#components-7 [data-crew]')?.dataset; // the words, in the page's language
const search = (box, data) => {
  const input = box.querySelector('input'), shifts = data.shifts.split('|');
  const things = [
    ...data.crew.split('|').map((name, k) => [name, shifts[k]]),
    ...LEVELS.map((level, k) => [data.tank.replace('1', k + 1), level === null ? data.gap : `${level}%`, `tank ${k + 1}`]),
    ...shifts.map((name, k) => [name, HOURS[k], ['day', 'evening', 'night'][k]]),
  ];
  let list = box.parentElement.querySelector(':scope > .ct-menu');
  const starts = !!list;
  if (!list) { list = document.createElement('ul'); list.className = 'ct-menu'; list.style.marginTop = '8px'; box.after(list); }
  list.classList.add('found');
  const fill = () => { // names that start with the words come first, then names or details that contain them
    const typed = input.value.trim().toLowerCase();
    const rank = ([name, detail, english = '']) => { const n = name.toLowerCase(); return n.startsWith(typed) || english.startsWith(typed) ? 0 : n.includes(typed) ? 1 : detail.toLowerCase().includes(typed) ? 2 : 3; };
    const found = things.filter((x) => rank(x) < 3).sort((a, b) => rank(a) - rank(b));
    list.replaceChildren(...(found.length ? found : [[data.none]]).map(([name, detail]) => {
      const li = document.createElement('li');
      li.textContent = name;
      if (detail) { li.setAttribute('role', 'option'); const s = document.createElement('span'); s.className = 'label'; s.textContent = detail; li.append(s); }
      return li;
    }));
    list.scrollTop = 0;
  };
  input.setAttribute('role', 'combobox');
  input.autocomplete = 'off';
  const { show, aim } = menu(input, list, (li) => { input.value = word(li); });
  fill();
  if (starts) aim(0);
  show(starts);
  if (!starts) list.classList.add('later');
  input.addEventListener('input', () => { list.classList.remove('later'); fill(); aim(0); show(!!input.value.trim()); });
  input.addEventListener('blur', () => show(false));
  if (starts) box.closest('.in, .stage').addEventListener('focusin', (e) => { if (e.target !== input) show(false); }); // the open one is only an example
};

// A date such as 24 Dec 2026 or 24/12/2026, in the page's language. It has to be a day that exists.
const isDate = (typed) => {
  const [, d, name, y] = typed.match(/^(\d{1,2})[\s/.-]+(.+?)[\s/.-]+(\d{4})$/) || [];
  if (!d) return false;
  const plain = (s) => s.toLowerCase().replace(/\./g, '');
  const month = /^\d{1,2}$/.test(name) ? name - 1 : Array.from({ length: 12 }, (_, m) => m).findIndex((m) => ['en', lang()].some((l) => ['short', 'long'].some((size) => plain(new Intl.DateTimeFormat(l, { month: size }).format(new Date(2026, m, 1))) === plain(name))));
  const year = y > 2400 ? y - 543 : +y, date = new Date(year, month, +d); // Buddhist years work too
  return month >= 0 && date.getMonth() === month && date.getDate() === +d;
};

// The word over a field says what state it's in, and a field says what's wrong with what was typed.
// Numbers are checked while typing. Names and dates are checked when the field is left.
const states = (root) => {
  const data = known(), wrong = root.querySelector('.is-error > small').textContent, crew = data?.crew.split('|') || [];
  const lit = all(root, '.is-focus'), heads = all(root, '.caption'), [empty, filled, focused, bad] = heads.map((c) => c.textContent);
  const checks = all(root, '.ct-field:not(.is-off)').filter((f) => f.querySelector('input')).map((field) => {
    const input = field.querySelector('input'), box = input.parentElement, head = heads.find((c) => c.parentElement.contains(field)), k = heads.indexOf(head), own = head?.textContent;
    const litres = field.classList.contains('is-error'), percent = box.querySelector('em');
    let note = field.querySelector('small');
    const help = litres ? '' : note?.textContent;
    const fault = (left) => {
      const v = input.value.trim();
      if (!v) return '';
      if (litres || percent) {
        if (!/^-?(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/.test(v) || (litres && v[0] === '-')) return wrong;
        return percent && data && (parseFloat(v.replace(/,/g, '')) > 100 || v[0] === '-') ? data.range : '';
      }
      if (!left || !data) return '';
      if (k === 2) { const who = crew.find((n) => n.toLowerCase() === v.toLowerCase()); if (who) input.value = who; return who ? '' : data.none; }
      return k === 5 && !isDate(v) ? data.date : '';
    };
    return () => {
      const here = input === document.activeElement, says = fault(!here);
      if (says && !note) { note = document.createElement('small'); note.className = 'under'; field.append(note); }
      const fresh = says && note.textContent !== says;
      field.classList.toggle('is-error', !!says);
      says ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
      if (note) { note.textContent = says || help || '\u00a0'; note.classList.toggle('shut', !says && !help); if (fresh) redraw(note); }
      if (head) head.textContent = k > 3 ? (says ? bad : own) : here ? focused : says ? bad : input.value.trim() ? filled : empty;
    };
  });
  const update = () => checks.forEach((check) => check());
  // The drawing shows one field and one search as focused. From the first real focus, only the real one is.
  root.addEventListener('focusin', () => { lit.forEach((b) => b.classList.remove('is-focus')); update(); });
  root.addEventListener('focusout', () => setTimeout(update));
  root.addEventListener('input', update);
};

// Pick a first day, then a last one
const calendar = (cal) => {
  const [back, next] = all(cal, 'header button'), title = cal.querySelector('header b'), grid = cal.querySelector(':scope > div');
  const day = (y, m, d) => new Date(y, m, d).getTime(), today = day(2026, 11, 24);
  let year = 2026, month = 11;
  const marked = all(grid, '[aria-pressed="true"]').map((b) => day(2026, 11, +b.textContent));
  let from = marked[0] ?? null, to = marked[1] ?? null;
  const draw = (focus) => {
    const offset = (new Date(year, month, 1).getDay() + 6) % 7, days = new Date(year, month + 1, 0).getDate(), weeks = Math.max(5, Math.ceil((offset + days) / 7)); // never shorter, so nothing under it jumps
    title.textContent = new Intl.DateTimeFormat(lang(), { month: 'long' }).format(new Date(year, month, 1));
    all(grid, 'button').forEach((b) => b.remove());
    grid.classList.toggle('six', weeks > 5);
    for (let k = 0; k < weeks * 7; k++) {
      const date = new Date(year, month, 1 - offset + k), time = date.getTime(), b = document.createElement('button');
      b.type = 'button';
      b.textContent = date.getDate();
      b.setAttribute('aria-label', new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'long', year: 'numeric', calendar: 'gregory' }).format(date));
      if (date.getMonth() !== month) b.disabled = true;
      else {
        if (time === today) { b.classList.add('is-today'); b.setAttribute('aria-current', 'date'); }
        b.setAttribute('aria-pressed', time === from || time === to);
        if (to !== null && time > from && time < to) b.classList.add('is-range');
        b.addEventListener('click', () => {
          if (from === null || to !== null) { from = time; to = null; } else if (time < from) { to = from; from = time; } else if (time > from) to = time;
          draw(time);
        });
      }
      grid.append(b);
      if (time === focus) b.focus({ preventScroll: true });
    }
  };
  const turn = (by) => { const d = new Date(year, month + by, 1); year = d.getFullYear(); month = d.getMonth(); draw(); redraw(grid); redraw(title); };
  press(back, () => turn(-1));
  press(next, () => turn(1));
};

const clock = (time) => all(time, ':scope > div').forEach((part, k) => {
  const [up, down] = all(part, 'button'), n = part.querySelector('span'), size = k ? 60 : 24, by = k ? 5 : 1;
  n.setAttribute('aria-live', 'polite');
  const add = (x) => { n.textContent = String((+n.textContent + x + size) % size).padStart(2, '0'); redraw(n); };
  press(up, () => add(by));
  press(down, () => add(-by));
});

export const fields = (root) => {
  all(root, '.ct-field > button.ct-input').forEach(select);
  all(root, '.ct-cal').forEach(calendar);
  all(root, '.ct-time').forEach(clock);
  all(root, '.ct-choice input').forEach((input) => input.addEventListener('change', () => { // a switch slides over, a tick is drawn
    if (still.matches) return;
    const mark = input.nextElementSibling;
    if (input.getAttribute('role') === 'switch') mark.animate({ transform: [`translateX(${input.checked ? -20 : 20}px)`, 'none'] }, { duration: 4 * TICK, easing: OUT, pseudoElement: '::after' });
    else redraw(mark);
  }));
  all(root, '.ct-slider input').forEach((input) => { // the number beside it follows
    const label = input.parentElement.previousElementSibling?.querySelector('.label');
    if (label) input.addEventListener('input', () => { label.textContent = `${input.value}%`; });
  });
  const cross = root.querySelector('.ct-input--search button'), data = known();
  all(root, '.ct-input--search').forEach((box) => { if (data && !root.querySelector('.ct-table')) search(box, data); clearing(box, box.querySelector('input'), cross); });
  if (root.querySelector('.is-error')) states(root);
};

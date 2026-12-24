// The Applications page: slides and stories play their own move, and the three apps work
import { TICK, OUT, still } from '../motion.js';
import { all, amount, count, press, redraw, word } from './tools.js';

const settle = (...parts) => parts.forEach((e) => e.dispatchEvent(new Event('settle'))); // if it's still counting in, that's over
const numeric = (e) => /^\d[\d,.]*$/.test(word(e));
// Large numbers set by hand in the drawings
export const figures = (root) => all(root, 'div').filter((e) => /font-size:\s*(48|80|84|1\d\d|2\d\d)px/.test(e.getAttribute('style') || '') && numeric(e));

// What moves on a slide: pictures open from the top, a mug from the bottom, words are cut in from the left.
// The mark by itself never moves.
export const slides = (root) => (root.closest('#applications-1, #applications-2') ? all(root, 'div').filter((d) => /overflow:\s*hidden/.test(d.getAttribute('style') || '') && d.parentElement.closest('.in')) : []);
export const moves = (slide, slow) => [...slide.children].filter((e) => e.getAttribute('viewBox') !== '0 0 100 100' && !numeric(e)).map((e, k) => {
  const art = e.querySelector('svg'), mug = e.tagName === 'IMG', meter = art && /bottom:\s*0/.test(e.getAttribute('style'));
  const from = mug ? 'inset(100% 0 0 0)' : meter ? 'inset(0 100% 0 0)' : art ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)';
  return art || mug ? [e, { clipPath: [from, 'inset(0 0 0 0)'] }, 0, 12, 'steps(12)'] : [e, { clipPath: [from, 'inset(0 0 0 0)'] }, 5 + k * 2, 4, OUT];
});
const show = (root) => slides(root).forEach((slide) => {
  const label = root.parentElement.getAttribute('aria-label');
  if (!slide.textContent.trim()) slide.setAttribute('aria-label', label);
  const number = all(slide, 'div').find((e) => !e.children.length && numeric(e)), end = number && word(number);
  press(slide, () => {
    if (still.matches) return;
    moves(slide).forEach(([e, frames, at, long, easing]) => e.animate(frames, { duration: long * TICK, delay: at * TICK, easing, fill: 'backwards' }));
    if (number) count(number, '0', end);
  });
});

// Three phones, one app: each of them can go to any of the three screens
export const phones = (root) => {
  if (!root.closest('#applications-4')) return;
  const bars = all(root, '.ct-appbar'), names = all(bars[0], 'button').map((b) => word(b));
  const home = bars.map((bar) => all(bar, 'button').findIndex((b) => b.hasAttribute('aria-current')));
  const screens = names.map((_, n) => { const phone = bars[home.indexOf(n)].parentElement; return [...phone.children].filter((e) => !e.matches('.ct-appbar')).map((e) => e.cloneNode(true)); });
  bars.forEach((bar, p) => {
    const phone = bar.parentElement, tabs = all(bar, 'button');
    [...phone.children].forEach((e) => { if (e !== bar) e.remove(); });
    const pages = screens.map((parts, n) => {
      const page = document.createElement('div');
      page.className = 'screen';
      page.hidden = n !== home[p];
      page.append(...parts.map((e) => e.cloneNode(true)));
      bar.before(page);
      return page;
    });
    const go = (n) => {
      if (!pages[n].hidden) return;
      pages.forEach((page, k) => { page.hidden = k !== n; });
      tabs.forEach((b, k) => (k === n ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
      [...pages[n].children].forEach(redraw);
      redraw(tabs[n]);
    };
    tabs.forEach((b, n) => press(b, () => go(n)));
    pages.forEach((page, n) => {
      const top = page.querySelector('.ct-topbar'), first = top.querySelector('button');
      top.dataset.own = '';
      if (page.querySelector('.ct-chart')) { // Tank 2 goes back to where it was opened from
        press(first, () => { go(0); tabs[0].focus({ preventScroll: true }); });
        const refill = page.querySelector('.ct-btn'), level = figures(page)[0], chart = page.querySelector('.ct-chart'), low = word(level);
        press(refill, () => {
          if (refill.disabled) return;
          refill.disabled = true;
          settle(level, chart);
          count(level, low, '100');
          chart.dispatchEvent(new CustomEvent('level', { detail: 100 }));
          setTimeout(() => { count(level, '100', low); chart.dispatchEvent(new CustomEvent('level', { detail: +low })); refill.disabled = false; }, 48 * TICK); // so it can be tried again
        });
      } else {
        const menu = document.createElement('ul'), open = (on) => { menu.hidden = !on; first.setAttribute('aria-expanded', on); };
        menu.className = 'ct-menu bar-menu one';
        menu.append(...names.map((name, k) => { const li = document.createElement('li'); li.textContent = name; press(li, () => { open(false); go(k); tabs[k].focus({ preventScroll: true }); }); return li; }));
        top.append(menu);
        open(false);
        press(first, () => { open(menu.hidden); if (!menu.hidden) redraw(menu); });
        top.addEventListener('keydown', (k) => { if (k.key === 'Escape' && !menu.hidden) { open(false); first.focus({ preventScroll: true }); } });
        top.addEventListener('focusout', (f) => { if (!top.contains(f.relatedTarget)) open(false); });
      }
      if (n === 0) all(page, '.ct-list li').forEach((li) => { li.dataset.own = ''; press(li, () => { go(names.length - 1); tabs[names.length - 1].focus({ preventScroll: true }); }); }); // the low tank opens
    });
  });
};

// iOS and Android: their bars, with tabs, a back button, settings and the plus
const platforms = (root) => {
  if (!root.closest('#applications-5')) return;
  figures(root).forEach((number) => {
    let phone = number;
    while (!/height:\s*572px/.test(phone.getAttribute('style') || '')) phone = phone.parentElement;
    const title = phone.querySelector('.title'), first = title.textContent;
    const bar = all(phone, 'div').find((d) => d.children.length === 4 && [...d.children].every((c) => c.querySelector('svg') && c.textContent.trim()));
    const tabs = [...bar.children], fill = (t) => (t.firstElementChild.tagName === 'DIV' ? t.firstElementChild : t); // Android fills only the icon
    const on = fill(tabs[0]).getAttribute('style'), off = fill(tabs[1]).getAttribute('style');
    const go = (n) => {
      if (tabs[n].getAttribute('aria-current')) return;
      tabs.forEach((t, k) => { fill(t).setAttribute('style', k === n ? on : off); k === n ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'); });
      title.textContent = n ? word(tabs[n]) : first;
      redraw(title);
      redraw(fill(tabs[n]));
    };
    tabs[0].setAttribute('aria-current', 'page');
    tabs.forEach((t, n) => press(t, () => go(n)));
    const icons = all(phone, 'svg').filter((s) => !bar.contains(s) && !s.closest('.ct-list, .ct-bars')).map((s) => (s.parentElement.children.length === 1 ? s.parentElement : s));
    const [back, gear, plus] = icons, { back: b, settings, add } = root.querySelector('[data-back]').dataset;
    [[back, b, () => { redraw(back); go(0); }], [gear, settings, () => { redraw(gear); phone.querySelector('.ct-list li').click(); }], [plus, add, () => { redraw(plus); settle(number); now = (amount(now) + 1).toLocaleString('en'); word(number, now); redraw(number); }]].forEach(([e, name, act]) => { e.setAttribute('aria-label', name); e.removeAttribute('aria-hidden'); press(e, act); });
    let now = word(number);
    press(number, () => count(number, '0', now));
  });
};

// The dashboard: the rail names the page, the tabs filter the table, and there's room for two more tanks
export const dashboard = (root, table) => {
  if (!root.closest('#applications-3')) return;
  const rail = all(root, '.ct-rail button'), title = root.querySelector('.title'), tabs = all(root, '.ct-tabs button'), add = root.querySelector('.ct-btn--primary');
  rail.forEach((b) => b.addEventListener('click', () => { if (title.textContent !== word(b)) { title.textContent = word(b); redraw(title); } }));
  const states = [null, ['CHECK', 'DANGER'], ['OFFLINE']];
  tabs.forEach((b, n) => b.addEventListener('click', () => table.only(states[n] && ((tr) => states[n].includes(tr.cells[4].textContent.trim())))));
  const total = rail[2].querySelector('em');
  let tanks = 7;
  press(add, () => {
    if (add.disabled) return;
    const row = table.body.rows[0].cloneNode(true);
    tanks += 1;
    [[0, row.cells[0].textContent.replace(/\d+/, tanks)], [1, '100%'], [2, '6,000'], [3, '10:00']].forEach(([k, s]) => { row.cells[k].textContent = s; });
    row.cells[4].innerHTML = '<span style="color: var(--ink-muted)">OK</span>';
    total.textContent = tanks;
    table.add(row);
    tabs[0].click();
    redraw(row);
    if (tanks === 9) add.disabled = true;
  });
  all(root, '.ct-value').forEach((e) => { const end = word(e); press(e, () => count(e, '0', end)); });
};

export const apps = (root) => {
  show(root);
  platforms(root);
  if (root.closest('#applications-4')) figures(root).forEach((e) => { const end = word(e); press(e, () => count(e, '0', end)); });
};

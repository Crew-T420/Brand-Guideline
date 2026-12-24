// Charts answer when you point at them, or move along them with the arrow keys. Then they go back to their point.
import { all, follow, lang, press, rest, run, slide, word } from './tools.js';

const svg = (name, attributes) => { const e = document.createElementNS('http://www.w3.org/2000/svg', name); Object.entries(attributes).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
const month = (n) => new Intl.DateTimeFormat(lang(), { month: 'short' }).format(new Date(2026, n, 1));

const bars = (list) => {
  const items = all(list, 'li'), first = items.findIndex((li) => li.classList.contains('is-hi'));
  const text = (n) => `${items[n].querySelector('span').textContent}, ${items[n].querySelector('b').textContent}`;
  // In 8.9 the title makes a point about one bar, so it changes with the bar
  let title = list.closest('#components-9 .in') && list.parentElement;
  while (title && !title.querySelector('.body-sm')) title = title.parentElement;
  title = title?.querySelector('.body-sm');
  const point = title?.textContent;
  const mark = (n) => { items.forEach((li, k) => li.classList.toggle('is-hi', k === n)); if (title) title.textContent = n === first ? point : text(n); };
  const go = slide(list, { label: point || text(Math.max(0, first)), count: items.length, start: Math.max(0, first), set: mark, text });
  follow(list, items, go);
  rest(list, () => { go(Math.max(0, first)); mark(first); });
};

const points = (path) => path.getAttribute('d').match(/-?[\d.]+/g).map(Number).reduce((all, n, k) => (k % 2 ? all[all.length - 1].push(n) : all.push([n]), all), []);
const line = (chart) => {
  const main = chart.querySelector('.hi') || chart.querySelector('.base'), other = chart.querySelector('.hi') && chart.querySelector('.base'), dot = chart.querySelector('.dot');
  const way = points(main), under = other && points(other), last = way.length - 1, [, , width, height] = chart.getAttribute('viewBox').split(' ').map(Number);
  const grid = all(chart, '.grid').map((g) => +g.getAttribute('d').match(/[\d.]+/g)[1]), names = all(chart, 'text').filter((t) => +t.getAttribute('y') > grid[0] + 10);
  if (!grid.length ? false : names.length === 2) chart.dataset.hours = '';
  const value = (y) => Math.round(((grid[0] - y) / (grid[0] - grid[grid.length - 1])) * 100);
  const extra = svg('g', { visibility: 'hidden' }), rule = svg('path', { class: 'hi', 'stroke-width': 1 }), second = svg('circle', { r: dot.getAttribute('r') });
  second.style.fill = 'var(--chart)';
  extra.append(rule);
  if (under) extra.append(second);
  const labels = grid.length ? [svg('text', {}), ...(under ? [svg('text', {})] : [])] : [];
  labels.forEach((t) => { t.style.fontWeight = 700; });
  extra.append(...labels);
  main.before(extra);
  dot.style.pointerEvents = 'none';
  // The number beside a small line follows it too
  const number = !grid.length && chart.parentElement.querySelector('.ct-value'), end = number && word(number), amount = end && +end.replace(/,/g, '');
  const swing = Math.max(...way.map((p) => p[1])) - Math.min(...way.map((p) => p[1])) < 6 ? 0.05 : 0.6, places = end ? (end.split('.')[1] || '').length : 0;
  const read = (n) => (n === last ? end : (amount * (1 + ((way[last][1] - way[n][1]) / height) * swing)).toLocaleString('en', { minimumFractionDigits: places, maximumFractionDigits: places }));
  const show = (n, on = true) => {
    const [x, y] = way[n];
    dot.setAttribute('cx', x); dot.setAttribute('cy', y);
    extra.setAttribute('visibility', on ? 'visible' : 'hidden');
    rule.setAttribute('d', `M${x} ${grid.length ? grid[grid.length - 1] : 0}V${grid.length ? grid[0] : height}`);
    if (under) { second.setAttribute('cx', x); second.setAttribute('cy', under[n][1]); }
    if (labels.length) {
      const over = !under || y <= under[n][1];
      labels.forEach((t, k) => { const at = k ? under[n][1] : y, above = k ? !over : over; t.textContent = value(at); const end = x > width - 60; t.setAttribute('text-anchor', end ? 'end' : 'start'); t.setAttribute('x', end ? x - 8 : x + 8); t.setAttribute('y', above ? at - 12 : at + 22); });
    }
    if (names.length === way.length) names.forEach((t, k) => { t.style.fontWeight = on && k === n ? 700 : ''; });
    if (number) word(number, read(n));
  };
  const hits = way.map(([x], n) => {
    const left = n ? (way[n - 1][0] + x) / 2 : 0, right = n < last ? (x + way[n + 1][0]) / 2 : width, r = svg('rect', { x: left, y: 0, width: right - left, height });
    r.style.cssText = 'fill:transparent;stroke:none';
    return r;
  });
  chart.append(...hits);
  chart.removeAttribute('aria-hidden');
  // Two times at the ends of the axis: the points are spread evenly between them
  const hour = (n) => { const [a, b] = names.map((t) => parseInt(t.textContent, 10)); return `${String(Math.floor(a + ((b - a) * n) / last)).padStart(2, '0')}:${String(Math.round((((b - a) * n) / last) % 1 * 60)).padStart(2, '0')}`; };
  const text = (n) => (grid.length && !under ? `${hour(n)}: ${value(way[n][1])}%` : grid.length ? `${month(n)}, 2026: ${value(way[n][1])}, 2025: ${value(under[n][1])}` : number ? read(n) : `${n + 1} / ${way.length}`);
  const go = slide(chart, { label: chart.getAttribute('aria-label') || chart.closest('[style*="gap: 16px"]')?.querySelector('.body-sm')?.textContent, count: way.length, start: last, set: show, text });
  follow(chart, hits, go);
  rest(chart, () => { go(last); show(last, false); });
  // The last reading changes: the line goes to its new end
  chart.addEventListener('level', (e) => {
    const from = way[last][1], to = grid[0] - ((grid[0] - grid[grid.length - 1]) * e.detail) / 100, area = chart.querySelector('.area');
    run(chart, 12, (t) => {
      way[last][1] = to + (from - to) * (1 - t / 12) ** 2;
      const d = `M${way.map((p) => p.join(' ')).join('L')}`;
      main.setAttribute('d', d);
      area?.setAttribute('d', `${d}L${way[last][0]} ${grid[0]}L${way[0][0]} ${grid[0]}Z`);
      go(last);
      show(last, false);
    });
  });
};

const tangle = (chart) => { // too many lines: one at a time stands out
  const lines = all(chart, '.base'), hits = lines.map((l) => { const h = l.cloneNode(); h.removeAttribute('class'); h.style.cssText = 'stroke:transparent;stroke-width:16'; return h; });
  chart.append(...hits);
  chart.removeAttribute('aria-hidden');
  const mark = (n) => lines.forEach((l, k) => { l.setAttribute('class', k === n ? 'hi' : 'base'); l.setAttribute('stroke-width', k === n ? 4 : 2); });
  const go = slide(chart, { label: chart.closest('[style*="gap: 16px"]')?.querySelector('.body-sm')?.textContent, count: lines.length, set: mark, text: (n) => `${n + 1} / ${lines.length}` });
  follow(chart, hits, go);
  rest(chart, () => mark(-1));
};

const donut = (chart) => {
  let box = chart.parentElement;
  while (box && !box.querySelector('.ct-key')) box = box.parentElement;
  const parts = all(chart, '[class^="seg-"]'), key = all(box, '.ct-key li'), middle = chart.nextElementSibling;
  const number = middle.querySelector('.ct-value'), label = middle.querySelector('.ct-label'), was = [number.textContent, label.textContent];
  middle.style.pointerEvents = 'none';
  const mark = (n) => {
    [...parts, ...key].forEach((e, k) => { e.style.opacity = n < 0 || k % parts.length === n ? '' : 0.35; });
    number.textContent = n < 1 ? was[0] : key[n].querySelector('b').textContent;
    label.textContent = n < 1 ? was[1] : word(key[n]);
  };
  const go = slide(chart, { count: parts.length, set: mark, text: (n) => `${word(key[n])}, ${key[n].querySelector('b').textContent}` });
  [[chart, parts], [key[0].parentElement, key]].forEach(([e, cells]) => { follow(e, cells, go); rest(e, () => mark(-1)); });
};

// Drag the line through the day. Whoever is on is lit.
const timeline = (box) => {
  const now = box.querySelector('u'), shifts = all(box, 'i'), start = +now.style.gridColumn.split('/')[0] - 2, words = box.previousElementSibling?.lastElementChild;
  const cover = document.createElement('div'), hours = Array.from({ length: 24 }, () => document.createElement('s'));
  const time = (n) => `${String(n).padStart(2, '0')}:00`;
  cover.className = 'hours';
  cover.append(...hours);
  box.append(cover);
  const go = slide(cover, {
    label: words?.textContent.replace(/\d\d:\d\d/, '').trim() || time(start), count: 24, start, text: time,
    set: (n) => {
      now.style.gridColumn = n + 2;
      shifts.forEach((s) => { const [from, to] = s.style.gridColumn.split('/').map(Number); s.classList.toggle('is-hi', n + 2 >= from && n + 2 < to); });
      if (words) words.textContent = words.textContent.replace(/\d\d:\d\d/, time(n));
    },
  });
  follow(cover, hours, go, true);
};

// Drag a meter, block by block
const meter = (e) => {
  const blocks = all(e, 'i'), number = e.previousElementSibling?.querySelector('.ct-value'), start = blocks.filter((b) => b.classList.contains('on')).length;
  let at = start;
  const go = slide(e, {
    label: e.previousElementSibling?.querySelector('.ct-label')?.textContent, count: blocks.length + 1, start, text: (n) => `${n * 5}%`,
    set: (n) => { at = n; blocks.forEach((b, k) => { b.classList.toggle('on', k < n); b.classList.toggle('off', k >= n); }); if (number) word(number, String(n * 5)); },
  });
  let fresh = false;
  e.addEventListener('pointerdown', () => { fresh = true; }, true);
  follow(e, blocks, (n) => { go(fresh && n === 0 && at === 1 ? 0 : n + 1); fresh = false; }, true); // the last lit block turns off
};

// Point at an hour to read it, click to make it busier
const HEAT = ['var(--line-soft)', 'var(--heat-1)', 'var(--heat-2)', 'var(--heat-3)', 'var(--heat-4)'], HEX = ['#3a3a3a', '#b0f700', '#ffd100', '#ff3d00', '#ff0727'];
const heat = (grid, across, days, label, called = label?.textContent) => {
  const cells = [...grid.children], classed = grid.classList.contains('ct-heat'), was = label?.textContent;
  const levels = cells.map((c) => (classed ? +c.className.slice(1) : HEX.findIndex((h) => c.getAttribute('style').includes(h))));
  const name = (n) => (days.length ? `${days[Math.floor(n / across)].textContent} ${String(n % across).padStart(2, '0')}:00` : `${Math.floor(n / across) + 1}, ${(n % across) + 1}`);
  let at = 0;
  const mark = (n) => {
    at = Math.max(0, n);
    cells.forEach((c, k) => c.classList.toggle('at', k === n));
    days.forEach((d, k) => { d.style.fontWeight = n >= 0 && k === Math.floor(n / across) ? 700 : ''; });
    if (label) label.textContent = n < 0 ? was : name(n);
  };
  const go = slide(grid, { label: called, count: cells.length, row: across, set: mark, text: (n) => `${name(n)}, ${levels[n]} / 4` });
  const more = () => { levels[at] = (levels[at] + 1) % 5; if (classed) cells[at].className = `h${levels[at]} at`; else cells[at].style.background = HEAT[levels[at]]; go(at); };
  follow(grid, cells, go);
  rest(grid, () => mark(-1));
  grid.addEventListener('click', (e) => { if (cells.includes(e.target)) more(); });
  grid.addEventListener('keydown', (k) => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); more(); } });
};

export const charts = (root) => {
  all(root, '.ct-bars').forEach(bars);
  all(root, '.ct-chart').forEach((c) => (c.querySelector('.seg-1') ? donut(c) : c.querySelector('.dot') ? line(c) : c.querySelector('.base') && tangle(c)));
  all(root, '.ct-timeline').forEach(timeline);
  all(root, '.ct-meter').forEach(meter);
  all(root, '.ct-heat').forEach((g) => heat(g, 16, [], null, g.previousElementSibling?.querySelector('.ct-label')?.textContent));
  const drawn = all(root, 'div').find((d) => d.children.length === 168);
  if (drawn) heat(drawn, 24, [...drawn.previousElementSibling.children], drawn.parentElement.parentElement.querySelector('.ct-label'));
};

// On a desktop, each cover is as tall as the window, and its drawing lays itself out again to fill the space beside and below the title.
// In a wide window it gets wider. In a tall one, bars and tiles get taller, patterns get more rows, and the mark and letters stand at the bottom.
// Units are the drawing's own: 884 wide and 635 high, starting at 496, 100. Wider windows give it more than 884.
const WIDE = 884, GAP = 8, X = 496;
const set = (e, o) => Object.entries(o).forEach(([k, v]) => e.setAttribute(k, v));
const first = new WeakMap(); // each piece as it was drawn
const was = (e, read) => { if (!first.has(e)) first.set(e, read(e)); return first.get(e); };

// Quarter tiles repeat every four along the diagonal; the mark sits second from the right in the middle row
const tiles = (svg, columns, left, top, tile, n, rows = 3) => {
  const { kinds, mark } = was(svg, (e) => ({ kinds: [...e.children].slice(0, 4), mark: e.children[columns * 2 - 2] }));
  if (svg.dataset.across === String(n) && svg.dataset.tile === String(tile) && svg.dataset.rows === String(rows)) return;
  set(svg, { 'data-across': n, 'data-tile': tile, 'data-rows': rows });
  const all = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) {
    const e = (r === 1 && c === n - 2 ? mark : kinds[(r + c) % 4]).cloneNode(true);
    const at = `translate(${left + c * (tile + GAP)} ${top + r * (tile + GAP)}) scale(${tile / 100})`;
    e.setAttribute('transform', e.getAttribute('transform').replace(/translate\([^)]*\)\s*scale\([^)]*\)/, at));
    all.push(e);
  }
  svg.replaceChildren(...all);
};
const columns = (rects, wide, n) => {
  const w = (wide - GAP * (n - 1)) / n;
  rects.forEach((e, i) => { const x = X + (i % n) * (w + GAP); if (e.ownerSVGElement) set(e, { x, width: w }); else { e.style.left = `${x}px`; e.style.width = `${w}px`; } });
};

const draw = {
  // The asterisk is cropped by the right and bottom edges of the cover
  story(art, more, high, edge) {
    // As big as the height allows, until its left arms reach the start of the column
    const e = art.lastElementChild, size = edge ? Math.min(high / 540, (330 + more + edge) / 268) : 1;
    e.style.transformOrigin = '826.568px 216.1px';
    e.style.transform = edge ? `translate(${more + edge + 90 * size}px, ${high - 540 * size}px) scale(${size})` : '';
  },
  logo(art, more, high) {
    const e = art.firstElementChild, size = Math.min(WIDE + more, high) / 635;
    e.style.transformOrigin = '100% 0';
    e.style.transform = `translate(${more}px, ${high - 635 * size}px) scale(${size})`;
  },
  color(art, more, high) {
    const bars = [...art.children];
    columns(bars, WIDE + more, 7);
    bars.forEach((e) => { e.style.height = `${(was(e, () => parseFloat(e.style.height)) * high) / 635}px`; });
  },
  type: (art, more, high) => { const e = art.lastElementChild; e.style.transformOrigin = '41.118px 104.1px'; e.style.transform = `translateY(${high - 635}px) scale(${Math.min((WIDE + more) / WIDE, 1.18)})`; },
  layout(art, more, high) {
    const bars = [...art.querySelectorAll('rect')];
    columns(bars, WIDE + more, 8);
    bars.forEach((e) => set(e, { height: (was(e, () => +e.getAttribute('height')) * high) / 635 }));
  },
  components(art, more, high) {
    const bars = [...art.querySelectorAll('rect')];
    columns(bars, WIDE + more, 10);
    const tall = (high - GAP) / 2;
    // The outline is 1 wide and sits half outside its bar, so each bar gives up half on every side
    bars.forEach((e, i) => set(e, { x: +e.getAttribute('x') + 0.5, width: e.getAttribute('width') - 1, y: (i < 10 ? 100 : 100 + tall + GAP) + 0.5, height: tall - 1 }));
  },
  graphics(art, more, high, edge) {
    // The dots are a round field, the same on all four sides of its middle. The right and bottom edges cut through a dot.
    const dx = 40.18, dy = 39.7, midX = 1098.71, midY = 457.45, svg = art.firstElementChild;
    const dots = was(svg, (e) => [...e.querySelectorAll('circle')]), key = edge ? `${more + edge} ${high}` : '';
    if ((svg.dataset.field ?? '') === key) return;
    svg.dataset.field = key;
    if (!edge) return svg.replaceChildren(...dots);
    const size = new Map(dots.map((d) => { const [x, y, r] = ['cx', 'cy', 'r'].map((k) => +d.getAttribute(k)); return [`${Math.round(Math.abs(x - midX) / dx - 0.5)} ${Math.round(Math.abs(y - midY) / dy - 0.5)}`, r]; }));
    const right = X + WIDE + more + edge, bottom = 100 + high, all = [];
    const over = (((bottom - 120) % dy) + dy) % dy, down = over > 28.7 ? over - dy : over;
    // In a tall window the field moves down with the bottom edge, and more rows fade out above it
    const lift = Math.round(Math.max(0, high - edge - 635) / dy);
    for (let row = -lift, y = 120; y + down <= bottom + 1; y += dy, row++) for (let col = -13; col <= 7; col++) {
      if (y + down < 112) continue;
      const u = col < 0 ? -col - 1 : col, v = row < 8 ? 7 - row : row - 8;
      // Past the drawn rows, the dots keep shrinking at the same rate
      const r = (size.get(`${u} ${Math.min(v, 8)}`) ?? size.get(`${u} 7`) ?? 0) - Math.max(0, v - (size.has(`${u} 8`) ? 8 : 7)) * 1.42;
      if (r < 1) continue;
      const e = dots[0].cloneNode(); set(e, { cx: right - (7 - col) * dx, cy: y + down, r }); all.push(e);
    }
    svg.replaceChildren(...all);
  },
  motion(art, more, high, edge) {
    const svg = art.firstElementChild, wide = WIDE + more + edge;
    if (!edge) return tiles(svg, 4, X, 100, 215, 4);
    // Pick the tile size whose last row and last column are both cut near the middle, never to a sliver
    let best = { score: Infinity };
    for (let down = (high + GAP) / 268; down <= (high + GAP) / 172; down += 0.02) {
      const tile = (high + GAP) / down - GAP, along = (wide + GAP) / (tile + GAP);
      const score = Math.abs((down % 1) - 0.55) + Math.abs((along % 1) - 0.55) + Math.abs(tile - 215) / 1000;
      if (score < best.score) best = { score, tile, n: Math.ceil(along), rows: Math.ceil(down) };
    }
    tiles(svg, 4, X, 100, best.tile, best.n, best.rows);
  },
  applications(art, more, high) {
    const [wide, tall, block, square] = art.querySelectorAll('rect');
    // The slide keeps its shape. The block below overlaps its corner and reaches the bottom.
    const slide = Math.min((495 * (881 + more)) / 881, high - 3), y = Math.min(high - 212, 101.5 + slide - 173.5);
    set(wide, { width: 881 + more, height: slide });
    set(tall, { x: 1021.5 + more, height: high - 3 }); set(block, { y, height: high + 100 - y }); set(square, { x: 1140 + more, y: high - 140 });
    art.querySelector('svg').setAttribute('height', high + 125); art.querySelector('svg').setAttribute('viewBox', `0 0 1430 ${high + 125}`);
    art.lastElementChild.style.transform = `translate(${more}px, ${high - 635}px)`;
  },
};

export const cover = () => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const id = hero.closest('[data-chapter]')?.dataset.chapter, desktop = innerWidth >= 900;
  const art = hero.querySelector(':scope > .g > .fit, :scope > .g > svg');
  if (!art) return;
  const width = art.parentElement.getBoundingClientRect().right - art.getBoundingClientRect().left;
  const height = Math.max(200, innerHeight - (art.getBoundingClientRect().top - hero.getBoundingClientRect().top) - 48);
  if (id === 'home') {
    const name = hero.querySelector('.name').getBoundingClientRect().height;
    // Three rows or more that fit above the name, running off the right of the cover. The last column is cut near its middle.
    const edge = desktop ? (48 * WIDE) / width : 0, wide = WIDE + edge;
    let best = { score: Infinity, tile: (WIDE - GAP * 5) / 6, n: 6 }, rows = 3;
    // Measured from the line above, which stays put: the pattern's own place depends on its size
    const above = hero.querySelector('.sub').getBoundingClientRect().bottom - hero.getBoundingClientRect().top;
    const room = innerHeight - above - name - 32 * 2 - 48;
    const space = (room * WIDE) / width + GAP;
    if (desktop) rows = Math.max(3, Math.ceil(space / (150 + GAP) - 0.25));
    const most = Math.min(150, space / rows - GAP);
    if (desktop) for (let tile = most; tile > most * 0.75; tile -= 0.5) {
      const along = (wide + GAP) / (tile + GAP), score = Math.abs((along % 1) - 0.55) + (1 - tile / most) * 2;
      if (score < best.score) best = { score, tile, n: Math.ceil(along) };
    }
    Object.assign(art.style, { maxWidth: 'none', width: edge ? 'calc(100% + 48px)' : '100%' });
    tiles(art, 6, 0, 0, best.tile, best.n, rows);
    set(art, { viewBox: `0 0 ${wide} ${best.tile * rows + GAP * (rows - 1)}` });
  } else if (['tools', 'resources', 'license'].includes(id)) {
    const wide = desktop ? Math.max(WIDE, (width * 592) / height) : WIDE, high = desktop ? (height * wide) / width : 592;
    art.style.maxWidth = 'none';
    set(art, { viewBox: `0 0 ${wide} ${high}` });
    if (id === 'resources') {
      const w = (wide - GAP * 3) / 4, h = (high - GAP) / 2, r = 107.5;
      [...art.children].forEach((e, i) => { const x = (i % 4) * (w + GAP), y = i < 4 ? 0 : h + GAP; e.setAttribute('d', `M${x} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h}H${x}Z`); });
    } else if (id === 'license') {
      const h = (high - GAP * 4) / 5, r = Math.min(56, h);
      [1, 1, 0.75, 1, 0.5].forEach((part, i) => { const x = wide * part - (part < 1 ? GAP / 2 : 0), y = i * (h + GAP); art.children[i].setAttribute('d', `M0 ${y}H${x - r}A${r} ${r} 0 0 1 ${x} ${y + r}V${y + h}H0Z`); });
    } else {
      // The handles stay round and never wider than a quarter of the page, however tall the bars get
      const h = (high - 40) / 3, d = Math.min(h, wide * 0.27), r = d / 2;
      [0.5, 0.68, 0.24].forEach((part, i) => {
        const y = i * (h + 20), mid = y + h / 2, at = Math.min(wide * part, wide - d - 60), [bar, handle, rest] = [...art.children].slice(i * 3);
        bar.setAttribute('d', `M0 ${y}H${at - GAP}V${y + h}H0Z`);
        handle.setAttribute('d', `M${at} ${mid}A${r} ${r} 0 0 1 ${at + d} ${mid}A${r} ${r} 0 0 1 ${at} ${mid}Z`);
        rest.setAttribute('d', `M${at + d + GAP} ${mid - d / 6}H${wide}V${mid + d / 6}H${at + d + GAP}Z`);
      });
    }
  } else if (draw[id]) {
    const wide = desktop ? Math.max(WIDE, (width * 635) / height) : WIDE, zoom = width / wide;
    let high = desktop ? height / zoom : 635;
    // These three run off the right and bottom of the cover, past its 48px margin
    const edge = desktop && ['story', 'graphics', 'motion'].includes(id) ? 48 / zoom : 0;
    high += edge;
    draw[id](art.querySelector('.in > div'), wide - WIDE, high, edge);
    Object.assign(art.style, { maxWidth: 'none', width: edge ? 'calc(100% + 48px)' : '', marginBottom: edge ? '-48px' : '' });
    art.dataset.w = wide + edge;
    Object.assign(art.firstElementChild.style, { width: `${wide + edge}px`, height: `${desktop ? high : 664}px` });
    art.querySelectorAll('.in > div > svg').forEach((e) => { e.style.overflow = 'visible'; });
  }
};

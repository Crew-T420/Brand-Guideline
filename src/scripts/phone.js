// On a narrow screen a drawing doesn't fit at a size anyone can read. So it's laid out again for the width there is:
// panels stack, columns drop until their words fit, heights follow what's inside, and only pictures shrink.
// Every change is written down, so a wider window gets the drawing back exactly as it was.
// A few drawings carry a hint: data-whole (shrink as one picture), data-columns (the columns on a phone),
// data-flow (parts placed by hand follow each other instead), data-crop (the part of a picture to show: from, width),
// data-own (styled in phone.css), data-wide (only for wide screens) and data-narrow (only here).
const undo = new WeakMap();
let SMALLEST = 12, log, was; // the changes, and each part's own size in the wide drawing
const put = (e, name, value) => {
  log.push([e, name, e.style.getPropertyValue(name)]);
  e.style.setProperty(name, value);
};
const px = (v) => (/^-?[\d.]+px$/.test(v) ? parseFloat(v) : 0);
const css = (e) => getComputedStyle(e);
const inner = (e) => { const c = css(e); return e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); };
const kids = (e) => [...e.children].filter((k) => css(k).display !== 'none');
const drawn = (e) => e instanceof SVGElement || e.matches('img');
const loose = (e) => css(e).position === 'absolute';

// A picture has parts placed by hand, or it's a phone, or a row of boxes. It can only shrink as one thing.
const picture = (e) => {
  if (drawn(e)) return false;
  if ('flow' in e.dataset) return false;
  if ('whole' in e.dataset || e.matches('.ct-heat')) return true;
  const { width, height, overflow, borderRadius } = e.style, all = kids(e);
  if (px(width) >= 300 && px(height) > 400 && overflow === 'hidden') return true;
  if (px(borderRadius) >= 28 && overflow === 'hidden' && px(height) > 400) return true;
  if (css(e).display === 'flex' && css(e).flexDirection === 'row' && all.length > 2 && all.every((k) => px(k.style.width) && !k.children.length)) return true;
  return all.some((k) => loose(k) && /\d/.test(k.style.left) && /\d/.test(k.style.top) && (drawn(k) || !k.matches('.under')));
};
const shrink = (e, room) => {
  const { w, h } = was.get(e), [from, least] = (e.dataset.crop ?? `0 ${w}`).split(' ').map(Number);
  const width = from ? least : Math.min(w, Math.max(least, room));
  put(e, 'width', `${width}px`);
  put(e, 'height', `${h}px`);
  put(e, 'box-sizing', 'border-box');
  put(e, 'flex', 'none');
  put(e, 'max-width', 'none');
  put(e, 'zoom', Math.min(1, room / width).toFixed(4));
  if (from) { move(e, from, from + width - w); put(e, 'overflow', 'hidden'); }
};
// Everything in a picture moves to the left together
const move = (e, by, right = by) => kids(e).filter(loose).forEach((k) => (k.style.right && !k.style.left ? put(k, 'margin-right', `${right}px`) : put(k, 'margin-left', `${(parseFloat(css(k).marginLeft) || 0) - by}px`)));

// Does everything in here stay inside its own column?
const fits = (e) => {
  if (drawn(e)) return true;
  if (picture(e)) return inner(e) >= was.get(e).w * 0.8;
  if (e.clientWidth && e.scrollWidth > e.clientWidth + 1) return false;
  const c = css(e), right = e.getBoundingClientRect().right - parseFloat(c.paddingRight) - parseFloat(c.borderRightWidth) + 1;
  return kids(e).every((k) => loose(k) || (drawn(k) && was.get(k).w > 150 ? k.matches('img') || inner(e) >= was.get(k).w * 0.75 : k.getBoundingClientRect().right <= right && k.getBoundingClientRect().left >= e.getBoundingClientRect().left - 1 && fits(k)));
};
const columns = (e, value, all) => {
  put(e, 'grid-template-columns', value);
  put(e, 'grid-template-rows', 'none');
  const n = css(e).gridTemplateColumns.split(' ').length;
  if (n === 1 && css(e).paddingTop === '0px' && css(e).paddingLeft !== '0px') put(e, 'padding-block', '16px');
  all.forEach((k, i) => { if (k.style.gridColumn) put(k, 'grid-column', 'auto'); if (n === 2 && i === all.length - 1 && i % 2 === 0 && ![...k.querySelectorAll('svg')].some((v) => was.get(v)?.fills)) put(k, 'grid-column', '1 / -1'); });
};

const lay = (e, room) => {
  if ('own' in e.dataset) return;
  if ('wide' in e.dataset) return put(e, 'display', 'none');
  if (drawn(e)) {
    if (e.matches('img')) room *= 0.84; // photos keep a little air around them
    const { w, h, fills } = was.get(e), width = fills || w > room ? room : w;
    if (Math.abs(width - w) > 1) { put(e, 'width', `${width}px`); put(e, 'height', `${(h * width) / w}px`); }
    return;
  }
  if (picture(e)) return shrink(e, room);
  // A table that's too wide leaves out its least useful columns, from the end but never the last
  if (e.matches('table')) {
    e.classList.add('short');
    for (const n of ['', '4', '3 4']) { e.dataset.less = n; if (e.scrollWidth <= room + 1 && e.offsetWidth <= room + 1) break; }
    return;
  }
  if (e.matches('.ct-bars')) return put(e, 'height', `${Math.min(220, was.get(e).h)}px`);
  if ('flow' in e.dataset) kids(e).forEach((k) => { if (loose(k)) for (const [name, value] of [['position', 'static'], ['width', 'auto'], ['height', 'auto'], ['margin-left', '0'], ['margin-top', k.previousElementSibling ? '24px' : '0']]) put(k, name, value); });
  if (px(e.style.width) > room) put(e, 'width', '100%');
  if (px(e.style.minWidth) > room) put(e, 'min-width', '0');
  const c = css(e), all = kids(e);
  if (px(e.style.height) > 40 && all.length) put(e, 'height', 'auto');
  if (c.display === 'flex' && c.justifyContent === 'space-between' && !(parseFloat(c.columnGap) > 0)) put(e, 'column-gap', '8px');
  if (c.display === 'grid' && !(parseFloat(c.columnGap) > 0) && !e.matches('[class*="ct-"]')) put(e, 'column-gap', '8px');
  if (c.display === 'grid' && e.dataset.columns && (room < 600 || /px|auto|\(3/.test(e.dataset.columns))) columns(e, e.dataset.columns, all);
  else if (c.display === 'grid' && !e.matches('[class*="ct-"]')) {
    const now = c.gridTemplateColumns.split(' ').length, first = parseFloat(e.style.gridTemplateColumns);
    // Rows of one table change together, so their columns still line up
    const rows = e.style.gridTemplateColumns ? [...e.parentElement.children].filter((r) => r.style?.gridTemplateColumns === e.style.gridTemplateColumns) : [e];
    // A narrow first column, like line numbers, stays beside what it numbers
    if (now > 1 && !(now === 2 && first && first <= 72 && !/^1fr/.test(e.style.gridTemplateColumns)) && !rows.every(fits)) {
      const before = e.style.gridTemplateColumns, most = Math.max(...rows.map((r) => kids(r).length));
      let n = Math.min(now, most);
      for (; n > 1; n--) { rows.forEach((r) => { r.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`; }); if (rows.every(fits)) break; }
      rows.forEach((r) => { r.style.gridTemplateColumns = before; });
      rows.forEach((r) => { columns(r, `repeat(${n}, minmax(0, 1fr))`, kids(r)); if (rows.length > 1) { put(r, 'height', 'auto'); put(r, 'padding-block', '8px'); } });
    }
  } else if (c.display.includes('flex') && c.flexDirection.startsWith('row') && all.length > 1 && !e.matches('[class*="ct-"], .ct-list *') && !fits(e)) {
    // Two phones still stand side by side on a tablet
    if (all.every(picture) && room >= was.get(all[0]).w * 1.6) { put(e, 'display', 'grid'); columns(e, 'repeat(2, minmax(0, 1fr))', all); return all.forEach((k) => shrink(k, (room - 8) / 2)); }
    const big = all.some((k) => picture(k) || (k.children.length && was.get(k).w > room * 0.7));
    if (big) { put(e, 'flex-direction', 'column'); put(e, 'align-items', 'stretch'); } else put(e, 'flex-wrap', 'wrap');
    if (big) all.forEach((k) => { if (!picture(k)) { put(k, 'flex', 'none'); if (px(k.style.width)) put(k, 'width', 'auto'); } });
  }
  const own = inner(e);
  kids(e).forEach((k) => { if (!loose(k)) lay(k, css(e).display === 'grid' || (css(e).display === 'flex' && css(e).flexDirection === 'row' && picture(k)) ? Math.min(own, k.offsetWidth || own) : own); });
};
// One long line that can't break gets smaller, together with every line set at the same size, so they still compare
const lines = (box) => {
  const sizes = new Map();
  for (const t of box.querySelectorAll('*')) {
    if (drawn(t) || (t.children.length && css(t).whiteSpace !== 'pre') || !t.textContent.trim() || !(/^(nowrap|pre)$/.test(css(t).whiteSpace) || (parseFloat(css(t).fontSize) >= 32 && !/\s/.test(t.textContent.trim()))) || t.closest('table, .ct-heat, [class*="ct-"] *')) continue;
    if ([...log].some(([e, name]) => name === 'zoom' && e.contains(t))) continue;
    const key = `${css(t).fontSize} ${css(t).whiteSpace}`, set = sizes.get(key) ?? { all: [], ratio: 1 };
    const range = document.createRange(); range.selectNodeContents(t);
    const wide = range.getBoundingClientRect(), up = t.parentElement.getBoundingClientRect();
    set.all.push(t);
    set.ratio = Math.min(set.ratio, (Math.min(t.getBoundingClientRect().right, up.right) - wide.left) / wide.width);
    sizes.set(key, set);
  }
  for (const { all, ratio } of sizes.values()) if (ratio < 0.99) all.forEach((t) => { const c = css(t), size = parseFloat(c.fontSize), line = parseFloat(c.lineHeight); put(t, 'font-size', `${(size * ratio * 0.99).toFixed(2)}px`); put(t, 'line-height', `${(line * ratio).toFixed(2)}px`); for (const side of ['margin-top', 'margin-left', 'margin-bottom']) if (parseFloat(c.getPropertyValue(side)) < 0) put(t, side, `${(parseFloat(c.getPropertyValue(side)) * ratio).toFixed(2)}px`); });
};

// Words too small to read are drawn larger, however far their picture was shrunk
const words = (box) => {
  const zoom = new Map(log.filter(([, name]) => name === 'zoom').map(([e]) => [e, +e.style.zoom]));
  const size = (t) => { let z = 1; for (let e = t; e !== box; e = e.parentElement) z *= zoom.get(e) ?? 1; return z; };
  const svgs = new Set(), grown = [];
  for (const t of box.querySelectorAll('*')) {
    if (![...t.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const svg = t.ownerSVGElement, own = svg?.viewBox.baseVal.width ? (px(svg.style.width) || was.get(svg)?.w || svg.viewBox.baseVal.width) / svg.viewBox.baseVal.width : 1;
    const least = SMALLEST / size(svg ?? t) / own;
    if (parseFloat(css(t).fontSize) >= least - 0.1) continue;
    put(t, 'font-size', `${least.toFixed(1)}px`);
    grown.push(t);
    if (svg) svgs.add(svg); else put(t, 'line-height', '1.05');
  }
  for (const svg of svgs) {
    put(svg, 'overflow', 'visible');
    const texts = [...svg.querySelectorAll('text')], at = (t, n) => parseFloat(t.getAttribute(n));
    texts.forEach((t, i) => {
      const above = texts[i - 1], tall = parseFloat(css(t).fontSize) * 1.15;
      if (above && at(above, 'x') === at(t, 'x') && at(t, 'y') > at(above, 'y') && at(t, 'y') - at(above, 'y') < tall) put(t, 'translate', `0 ${tall - at(t, 'y') + at(above, 'y')}px`);
    });
    // Names along an axis that touch each other: every second one goes
    for (const y of new Set(texts.map((t) => at(t, 'y')))) {
      const row = texts.filter((t) => at(t, 'y') === y).sort((a, b) => at(a, 'x') - at(b, 'x'));
      if (row.length > 4 && row.some((t, i) => i && t.getBoundingClientRect().left < row[i - 1].getBoundingClientRect().right + 3)) row.forEach((t, i) => { if (i % 2) put(t, 'display', 'none'); });
    }
  }
  // Larger words may now pass the right edge of their picture. There's room on the left.
  for (const [e, z] of zoom) {
    if (e.dataset.crop) continue;
    // Measured inside the picture, so neither scrolling nor a running animation changes the answer
    const wide = px(e.style.width), tall = px(e.style.height), side = 8 / z;
    let right = 0, bottom = 0;
    for (const t of grown) {
      if (!e.contains(t)) continue;
      const svg = t.ownerSVGElement;
      let x = 0, y = 0;
      for (let k = svg ?? t; k !== e; k = k.parentElement) { x += parseFloat(css(k).left) || 0; y += parseFloat(css(k).top) || 0; }
      if (!svg) { bottom = Math.max(bottom, y + t.offsetHeight); continue; }
      const own = (px(svg.style.width) || was.get(svg)?.w || 1) / (svg.viewBox.baseVal.width || was.get(svg)?.w || 1), long = t.getComputedTextLength(), at = (n) => parseFloat(t.getAttribute(n)) || 0;
      right = Math.max(right, x + (at('x') + long * ({ middle: 0.5, end: 0 }[t.getAttribute('text-anchor')] ?? 1)) * own);
      bottom = Math.max(bottom, y + (at('y') + parseFloat(css(t).fontSize) * 0.3) * own);
    }
    if (right > wide - side) move(e, right - wide + side);
    if (bottom > tall && bottom < tall * 1.3) put(e, 'height', `${bottom}px`);
  }
};

export const wide = (fit) => {
  undo.get(fit)?.reverse().forEach(([e, name, value]) => (value ? e.style.setProperty(name, value) : e.style.removeProperty(name)));
  undo.delete(fit);
  fit.classList.remove('phone');
  fit.querySelectorAll('table.short').forEach((t) => { t.classList.remove('short'); delete t.dataset.less; });
};
export const phone = (fit) => {
  const box = fit.firstElementChild, room = fit.clientWidth;
  wide(fit);
  SMALLEST = room < 330 ? 11 : 12;
  // Nothing moves while it's being measured
  fit.classList.add('measuring');
  box.style.setProperty('--z', 1);
  was = new Map([...box.querySelectorAll('*')].filter((e) => !e.ownerSVGElement).map((e) => {
    const { width: w, height: h } = e.getBoundingClientRect(), up = e.parentElement;
    return [e, { w, h, fills: drawn(e) && w > 150 && w > inner(up) * 0.94 }];
  }));
  log = [];
  fit.classList.add('phone');
  put(box, 'width', `${room}px`);
  put(box, '--room', `${room}px`);
  for (const part of kids(box)) lay(part, room);
  lines(box);
  words(box);
  fit.classList.remove('measuring');
  undo.set(fit, log);
};

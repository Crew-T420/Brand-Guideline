// Text as outlines, so a saved file looks the same on a computer without the fonts.
// The outlines come from tools/letters.py. NK57 draws the English and Anuphan the Thai, matched by the height of a capital.
const THAI = /[\u0e01-\u0e5b]/, SPLIT = /[\u0e01-\u0e2e][\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]*\u0e33?|[^]/gu;
export const faces = {};
export const ready = () => Promise.all(['regular', 'bold'].map(async (name) => {
  faces[name] ??= (await import(`../../letters/${name}.json`)).default;
}));
export const thai = (words) => THAI.test(words);

// Each letter with its width, at a text size of 1000
const read = (face, words) => {
  const { wide, letters, cap, thai: th } = faces[face], k = cap / th.cap, all = [...(words.normalize('NFC').match(SPLIT) ?? [])];
  return all.map((c, i) => {
    if (c === ' ' && !THAI.test((all[i - 1] ?? '') + (all[i + 1] ?? ''))) return { width: wide, shapes: [] };
    if (letters[c]) return { width: wide, shapes: [[letters[c], 0, 0, 1]] };
    const group = th.groups[c];
    if (!group) return { width: 0, shapes: [], missing: c };
    const shapes = [];
    for (let j = 1; j < group.length; j += 3) shapes.push([th.shapes[group[j]], group[j + 1] * k, group[j + 2] * k, k]);
    return { width: group[0] * k, shapes };
  });
};
export const missing = (face, words) => [...new Set(read(face, words).flatMap((l) => l.missing ?? []))].join(' ');
export const measure = (face, words) => read(face, words).reduce((sum, l) => sum + l.width, 0) / 1000;

// One line, with the ink of its first letter at x and its baseline at y. Returns the path and the edges of the ink.
export const line = (face, words, size, x = 0, y = 0) => {
  const s = size / 1000, box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }, points = [];
  let at = 0;
  for (const { width, shapes } of read(face, words)) {
    for (const [d, dx, dy, k] of shapes) points.push(d.replace(/(-?\d+) (-?\d+)/g, (_, a, b) => {
      const px = (at + dx + a * k) * s, py = y - (dy + b * k) * s;
      box.left = Math.min(box.left, px); box.right = Math.max(box.right, px); box.top = Math.min(box.top, py); box.bottom = Math.max(box.bottom, py);
      return `${px.toFixed(3)} ${py.toFixed(3)}`;
    }));
    at += width;
  }
  if (!points.length) return { d: '', left: x, right: x, top: y, bottom: y };
  const shift = x - box.left;
  const d = points.join('').replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${+(+a + shift).toFixed(2)} ${+(+b).toFixed(2)}`);
  return { ...box, d, left: x, right: box.right + shift };
};

// Words that may start a new line. Thai has no spaces between words, so the browser finds them.
const words = (text) => {
  const spaced = text.trim().split(/\s+/).map((w) => [w, true]);
  if (!globalThis.Intl?.Segmenter) return spaced;
  const cut = new Intl.Segmenter('th', { granularity: 'word' });
  return spaced.flatMap(([w]) => (THAI.test(w) ? [...cut.segment(w)].map((p, i) => [p.segment, i === 0]) : [[w, true]]));
};
// Breaks the text so it can be as large as the space allows. Fewer lines win when the size is nearly the same.
export const wrap = (face, text, width, height, most, least = 24) => {
  const parts = words(text), gap = thai(text) ? 1.5 : 1.08, wide = (l) => measure(face, l);
  const at = (size) => {
    const lines = [];
    let now = '';
    for (const [word, space] of parts) {
      const next = now + (space && now ? ' ' : '') + word;
      if (now && wide(next) * size > width) { lines.push(now); now = word; } else now = next;
    }
    lines.push(now);
    return { lines, size, gap: gap * size, fits: lines.every((l) => wide(l) * size <= width) && lines.length * gap * size <= height };
  };
  let best, score = 0;
  for (let size = most; size >= least; size -= 2) {
    const set = at(size), own = size * 0.88 ** set.lines.length;
    if (set.fits && own > score) { best = set; score = own; }
  }
  return best ?? at(least);
};

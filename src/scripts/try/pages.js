// 5.1: four layouts next to each other, in any of our four sizes.
// Every place is worked out from the size's own margin and twelve columns, in its real pixels.
import { $, $$ } from './shared.js';
const GAP = 8, SAFE = 264; // the top of a story, where the app has its buttons
const SIZES = { slide: [1920, 1080, 60, 60], page: [1430, 1000, 50, 100], tile: [1000, 1000, 50, 50], story: [1080, 1920, 60, SAFE] }; // width, height, margin, top
const places = (size) => {
  const [W, H, M, top] = SIZES[size], one = (W - 2 * M - 11 * GAP) / 12, low = H - M, wide = W - 2 * M;
  // From one column to another, as left and width
  const cols = (a, b) => [M + (a - 1) * (one + GAP), (b - a + 1) * (one + GAP) - GAP];
  const across = (a, b, y, h, type) => { const [x, w] = cols(a, b); return [x, y, w, h, type]; };
  const middle = ([x, y, w, h], s) => [x + (w - s) / 2, y + (h - s) / 2, s, s];
  const cut = cols(5, 5)[0] - M; // where the color starts, one margin before column 5
  if (size === 'story') {
    const row = (low - SAFE - 2 * GAP) / 3, rows = [0, 1, 2].map((i) => [M, SAFE + i * (row + GAP), wide, row]);
    return {
      split: { color: [0, 0, W, 1180], mark: middle([0, SAFE, W, 1180 - SAFE], 620), title: [M, 1300, wide, 300, 240] },
      full: { mark: middle([0, SAFE, W, 1000], 620), name: [M, low - 200, wide, 200, 180] },
      blocks: { third: [M, SAFE, wide, 640], mark: middle([M, SAFE, wide, 640], 420), second: [M, SAFE + 640 + GAP, wide, 260], meter: [M + 60, SAFE + 640 + GAP + 80, wide - 120, 100], first: [M, SAFE + 900 + 2 * GAP, wide, low - SAFE - 900 - 2 * GAP], number: [M + 60, low - 380, wide - 120, 320, 320] },
      columns: { color: rows[0], mark: middle(rows[0], 380), second: rows[1], title: [M + 60, rows[1][1] + (row - 200) / 2, wide - 120, 200, 200], third: rows[2], number: [M + 60, rows[2][1] + 60, wide - 120, 260, 220], meter: [M + 60, rows[2][1] + row - 140, wide - 120, 80] },
    };
  }
  const tile = size === 'tile', slide = size === 'slide', big = slide ? 330 : 245, h = low - top, half = (h - GAP) / 2, pad = slide ? 48 : 32;
  const color = [cut, 0, W - cut, H], left = across(1, 8, top, h), right = across(9, 12, top, half), under = across(9, 12, top + half + GAP, half);
  const thirds = [across(1, 4, top, h), across(5, 8, top, h), across(9, 12, top, h)], inside = ([x, y, w], dy, dh, type) => [x + pad, y + dy, w - 2 * pad, dh, type];
  return {
    split: { color, mark: middle(color, H * 0.56), ...(!tile && { title: across(1, 3, top, 120, slide ? 104 : 76), lines: across(1, 3, top + 170, 300) }) },
    full: tile ? { name: [M, (H - 180) / 2, wide, 180, 168] } : { small: [M, top, 900, 80, slide ? 60 : 46], mark: [W - M - (slide ? 200 : 170), top, slide ? 200 : 170, slide ? 200 : 170], name: [M, low - big, wide, big, big] },
    blocks: tile ? { first: [M, top, wide, h], number: [M + 60, low - 340, wide - 120, 300, 290] }
      : { first: left, number: inside(left, h - big - pad, big, big), second: right, meter: inside(right, half - pad - 90, 90), third: under, mark: middle(under, half * 0.62) },
    columns: { color: thirds[0], mark: middle(thirds[0], thirds[0][2] * 0.62), second: thirds[1], title: inside(thirds[1], pad, 120, tile ? 64 : slide ? 112 : 84), lines: inside(thirds[1], tile ? 140 : 200, 300), third: thirds[2], number: inside(thirds[2], pad, 160, tile ? 84 : slide ? 170 : 124), meter: inside(thirds[2], h - pad - 80, 80) },
  };
};
export default {
  draw({ el, say }, { size }) {
    const [W, H] = SIZES[size], all = places(size);
    $('.pgs', el).dataset.size = size;
    $$('.pg', el).forEach((page) => {
      const figure = page.closest('figure');
      figure.style.setProperty('--w', W);
      figure.style.setProperty('--h', H);
      $$('[data-b]', page).forEach((b) => {
        const place = all[page.dataset.page][b.dataset.b];
        b.classList.toggle('off', !place);
        if (!place) return;
        const [x, y, w, h, type] = place;
        Object.assign(b.style, { left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });
        if (type) b.style.setProperty('--type', type);
      });
    });
    return [size === 'tile' ? 'CHECK' : 'OK', say(size)];
  },
};

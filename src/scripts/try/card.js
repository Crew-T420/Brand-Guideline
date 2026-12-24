// A line of words under a pattern, for a post, a story or a slide
import { $ } from './shared.js';
import { ready, line, missing, wrap } from './letters.js';
import { SIZES, GROUNDS, svg, mark, dial, pattern, crop, keep, named } from './made.js';
export default {
  async start(box) { box.seed = 7; await ready(); box.ready = true; box.run(); },
  draw(box, { words, size, on, over }) {
    if (!box.ready) return;
    const { el, say } = box, text = words.trim(), [W, H, m, low] = SIZES[size], [bg, ink, dim] = GROUNDS[on], me = (box.turn = (box.turn ?? 0) + 1);
    const plain = over === 'none', set = wrap('bold', text || ' ', W - m * 2, H * (plain ? 0.6 : 0.42), Math.round(H * 0.3));
    // Up from the bottom: the ink of the last line stands on the margin
    const last = line('bold', set.lines.at(-1), set.size), base = H - low - Math.max(0, last.bottom);
    const rows = set.lines.map((l, i) => line('bold', l, set.size, m, base - (set.lines.length - 1 - i) * set.gap));
    const top = Math.round(Math.min(base, ...rows.filter((r) => r.d).map((r) => r.top)) - m);
    const put = (above) => {
      if (me !== box.turn) return; // a newer one is on its way
      box.svg = svg(W, H, text, `<path fill="${bg}" d="M0 0H${W}V${H}H0z"/>${above}<path fill="${ink}" d="${rows.map((r) => r.d).join('')}"/>`);
      box.name = named(`${text} ${size}`);
      $('.made', el).innerHTML = box.svg;
    };
    if (plain) put(mark(m, m, W > H ? 120 : 144, ink));
    else if (over === 'dial') put(dial(W, top, W > H ? 8 : 4, box.seed, ink, dim));
    else pattern(over, on).then((p) => put(crop(p, W, top)), () => { put(mark(m, m, 144, ink)); box.stamp('CHECK', say('pattern')); });
    $('[data-do=mix]', el).disabled = over !== 'dial';
    if (!text) return ['OFFLINE', say('empty')];
    const without = missing('bold', text);
    if (without) return ['CHECK', say('missing', { letters: without })];
    if (!set.fits || set.size < W * 0.055 || set.lines.length > 4) return ['CHECK', say('long', { size: set.size })];
    return ['OK', say('ok', { size: set.size })];
  },
  act(box, what) {
    if (what !== 'mix') { keep(box, what, box.name); return false; }
    box.seed = Math.floor(Math.random() * 2e4);
    return true;
  },
};

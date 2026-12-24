// One number as big as it fits, what it counts, and a strip of meter under it
import { $ } from './shared.js';
import { ready, faces, line, measure, missing, wrap } from './letters.js';
import { SIZES, GROUNDS, ACID, svg, mark, keep, named } from './made.js';
export default {
  async start(box) { await ready(); box.ready = true; box.run(); },
  draw(box, { figure, counts, level, size, on }) {
    if (!box.ready) return;
    const { el, say } = box, n = figure.trim(), what = counts.trim(), [W, H, m, low] = SIZES[size], [bg, ink, dim] = GROUNDS[on], wide = W - m * 2, tall = Math.min(W, H);
    const high = tall * 0.08, gap = 8, w = (wide - gap * 19) / 20, y = H - low - high;
    const strip = Array.from({ length: 20 }, (_, i) => `<rect x="${+(m + i * (w + gap)).toFixed(2)}" y="${+y.toFixed(2)}" width="${+w.toFixed(2)}" height="${+high.toFixed(2)}" rx="6" fill="${i < level / 5 ? ACID : dim}"/>`).join('');
    const set = wrap('regular', what || ' ', wide, tall * 0.2, Math.round(tall * 0.05));
    const under = y - tall * 0.06, rows = set.lines.map((l, i) => line('regular', l, set.size, m, under - (set.lines.length - 1 - i) * set.gap * 1.15));
    const head = Math.min(under, ...rows.filter((r) => r.d).map((r) => r.top)) - tall * 0.06;
    const big = Math.min((wide / measure('bold', n || '0')), ((head - m * 2 - 120) / faces.bold.cap) * 1000, tall * 0.6);
    const lone = line('bold', n, big), number = line('bold', n, big, m, head - Math.max(0, lone.bottom));
    box.svg = svg(W, H, `${n} ${what}`, `<path fill="${bg}" d="M0 0H${W}V${H}H0z"/>${mark(m, m, 120, ink)}<path fill="${ink}" d="${number.d}${rows.map((r) => r.d).join('')}"/>${strip}`);
    box.name = named(`${n} ${what} ${size}`);
    $('.made', el).innerHTML = box.svg;
    if (!n) return ['OFFLINE', say('empty')];
    const without = missing('bold', n + what);
    if (without) return ['CHECK', say('missing', { letters: without })];
    if (!/[\d๐-๙]/.test(n)) return ['CHECK', say('word')];
    if (!what) return ['CHECK', say('counts')];
    if ((n.match(/\d/g) ?? []).length > 4) return ['CHECK', say('long')];
    return set.fits ? ['OK', say('ok')] : ['CHECK', say('wordy')];
  },
  act(box, what) { keep(box, what, box.name); },
};

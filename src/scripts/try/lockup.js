// Words beside the mark, measured like 2.3: a gap of 0.41 of the mark, capitals 0.38 of it, on the same line as the ring
import { $ } from './shared.js';
import { ready, faces, line, missing } from './letters.js';
import { svg, mark, keep, named } from './made.js';
const INK = { '#000000': '#bdbdbd', '#0762c8': '#f5f5f5' }, ROOM = 25, GAP = 41, CAP = 38;
const rule = (color, d, dots) => `<path fill="none" stroke="${color}" stroke-width=".5"${dots ? ' stroke-dasharray="1 2"' : ''} d="${d}"/>`;

export default {
  async start(box) { await ready(); box.ready = true; box.run(); },
  draw(box, { words, with: pair, bg, back, show }) {
    if (!box.ready) return;
    const { el, say } = box, text = words.trim(), ink = INK[bg] ?? '#000000', stage = $('.stage', el), face = pair === 'alone' ? 'bold' : 'regular';
    stage.style.background = bg;
    const size = (CAP / faces[face].cap) * 1000, alone = pair === 'alone';
    const name = line(face, text, alone ? size * 2 : size, alone ? 0 : 100 + GAP, 100), drawn = name.d !== '';
    const room = alone ? CAP / 2 : ROOM, top = (alone ? name.top : Math.min(0, name.top)) - room, bottom = Math.max(100, name.bottom) + room, right = (alone ? name.right : Math.max(100, name.right)) + room;
    const w = right + room, h = bottom - top, k = 1200 / w;
    const whole = (alone ? '' : mark(0, 0, 100, ink)) + (drawn ? `<path fill="${ink}" d="${name.d}"/>` : '');
    const make = (inside) => svg(Math.round(w * k), Math.round(h * k), text || 'Crew-T', inside, [-room, top, w, h].map((n) => +n.toFixed(2)).join(' '));
    box.svg = alone && !drawn ? '' : make((back === 'on' ? `<path fill="${bg}" d="M${-room} ${top}h${w}v${h}h${-w}z"/>` : '') + whole);
    box.name = text === 'Crew-T' ? named(alone ? 'name' : 'mark and name') : named(text);
    // The measurements are only in the preview
    let lines = '';
    if (show === 'on' && !alone && drawn) {
      const figure = (n, x, y) => { const f = line('regular', String(n), 7); return `<path fill="${ink}" transform="translate(${x - (f.right - f.left) / 2} ${y})" d="${f.d}"/>`; };
      const end = name.right + 6;
      lines = rule(ink, `M-12 100H${end + 6}M${100 + GAP - 6} ${100 - CAP}H${end + 6}`, true) + rule(ink, `M100 50V112M${100 + GAP} ${100 - CAP - 6}V112M100 109H${100 + GAP}M${end} ${100 - CAP}V100M0 -4H100M0 -7V-1M100 -7V-1`)
        + figure(100, 50, -8) + figure(GAP, 100 + GAP / 2, 120) + figure(CAP, end + 9, 100 - CAP / 2 + 2.5);
    }
    $('.made', el).innerHTML = box.svg && make(whole + lines);
    $('[data-svg]', el).dataset.copy = box.svg;
    if (!text) return ['OFFLINE', say('empty')];
    const without = missing(face, text);
    if (without) return ['CHECK', say('missing', { letters: without })];
    if (/\bcrew[\s–—_-]?t\b/i.test(text) && !/\bCrew-T\b/.test(text)) return ['CHECK', say('spelling')];
    if ((name.right - name.left) > (alone ? 1100 : 480)) return ['CHECK', say('long')];
    return ['OK', say(alone ? 'alone' : 'ok')];
  },
  act(box, what) { keep(box, what, box.name, 2400); },
};

import { $, INKS, MARK, QUARTER, RING, save } from './shared.js';
export default {
  start(box) { box.seed = 7; },
  draw(box, { n, ground, hi }) {
    let s = box.seed * 9301 + 49297;
    const random = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const rows = Math.max(3, Math.round(n * 0.62)), [bg, ink, dim] = INKS[ground], w = n * 110 - 10, h = rows * 110 - 10;
    const row = 1 + Math.floor(random() * (rows - 2)), col = 1 + Math.floor(random() * (n - 2)), lit = new Set();
    while (lit.size < Math.min(+hi, n * rows - 1)) { const i = Math.floor(random() * n * rows); if (i !== row * n + col) lit.add(i); }
    let tiles = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < n; c++) {
      const i = r * n + c, angle = Math.floor(random() * 4) * 90, shape = random() < 0.62 ? QUARTER : RING;
      const color = lit.has(i) ? '#b0f700' : random() < 0.74 ? ink : dim, mark = r === row && c === col;
      tiles += `<g transform="translate(${c * 110} ${r * 110})"><path fill="${mark ? ink : color}" fill-rule="evenodd" d="${mark ? MARK : shape}"${mark ? '' : ` transform="rotate(${angle} 50 50)"`}/></g>`;
    }
    box.svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 -40 ${w + 80} ${h + 80}"><path fill="${bg}" d="M-40-40H${w + 40}V${h + 40}H-40Z"/>${tiles}</svg>`;
    $('.dl', box.el).innerHTML = box.svg;
    if (+hi === 3) return ['CHECK', box.say('three')];
    return n > 12 ? ['CHECK', box.say('many')] : ['OK', box.say('ok')];
  },
  act(box, what) {
    if (what === 'svg') { save('Crew-T dial pattern.svg', new Blob([box.svg], { type: 'image/svg+xml' })); return false; }
    box.seed = Math.floor(Math.random() * 2e4);
    return true;
  },
};

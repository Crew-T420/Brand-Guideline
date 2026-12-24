import { $, $$ } from './shared.js';
export default {
  draw({ el, say }) {
    const w = $$('[data-w][aria-pressed=true]', el).map((b) => b.textContent);
    $('[data-line]', el).textContent = [...w, 'Crew-T'].join(' ');
    if (!w.length) return ['OFFLINE', say('none')];
    if (w.length < 3) return ['CHECK', say('few')];
    return w.length <= 7 ? ['OK', say('ok')] : ['CHECK', say('many')];
  },
  act({ el }, what) {
    if (what !== 'shufflew') return false;
    const all = $$('[data-w]', el), picked = new Set();
    while (picked.size < 5) picked.add(Math.floor(Math.random() * all.length));
    all.forEach((b, i) => b.setAttribute('aria-pressed', picked.has(i)));
    return true;
  },
};

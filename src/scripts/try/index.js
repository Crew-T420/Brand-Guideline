// The "Try it" boxes. Each one reads its controls, redraws, and stamps the result OK, CHECK or DANGER.
// A box's own code loads only on the page that has it. Its replies come from the language file.
import { $, $$ } from './shared.js';
const demos = import.meta.glob(['./*.js', '!./index.js', '!./shared.js']);
const boxes = new WeakMap();
const STAMP = { OK: 'ct-stamp--ok', CHECK: 'ct-stamp--warn', DANGER: 'ct-stamp--danger' };

const setup = async (el) => {
  const { default: demo } = await demos[`./${el.dataset.demo}.js`]();
  const replies = JSON.parse(el.dataset.replies ?? '{}');
  // say('few', { n: 2 }) gives the reply with its numbers filled in
  const say = (key, values = {}) => replies[key].replace(/\{(\w+)\}/g, (_, k) => values[k]);
  const stamp = (state, words) => {
    const s = $('[data-st]', el);
    s.className = `ct-stamp ${STAMP[state] ?? ''}`;
    s.textContent = state;
    $('[data-say]', el).textContent = words;
  };
  const box = { el, replies, say, stamp };
  box.run = () => {
    const v = {};
    $$('[data-k]', el).forEach((i) => {
      v[i.dataset.k] = i.type === 'range' ? +i.value : i.value;
      if (i.type !== 'range') return;
      i.parentNode.style.setProperty('--v', `${((i.value - i.min) / (i.max - i.min)) * 100}%`);
      $(`[data-out="${i.dataset.k}"]`, el).textContent = i.value + i.dataset.u;
    });
    $$('[data-seg]', el).forEach((g) => { v[g.dataset.seg] = $('[aria-current]', g).dataset.v; });
    if (v.ground) $('.stage', el).dataset.theme = v.ground;
    const result = demo.draw?.(box, v);
    if (result) stamp(...result);
  };
  box.demo = demo;
  boxes.set(el, box);
  demo.start?.(box);
  box.run();
};

export const mount = (root) => {
  $$('[data-demo]', root).forEach((el) => setup(el));
  if ($('[data-demo=type]', root)) document.fonts.ready.then(() => boxes.get($('[data-demo=type]', root))?.run());
};

const boxOf = (e) => boxes.get(e.target.closest?.('[data-demo]'));
document.addEventListener('input', (e) => boxOf(e)?.run());
document.addEventListener('change', (e) => { const box = boxOf(e); if (box && e.target.files?.[0]) box.demo.file?.(box, e.target.files[0]); });
document.addEventListener('submit', (e) => e.preventDefault());
document.addEventListener('click', (e) => {
  const box = boxOf(e), b = e.target.closest('button');
  if (!box || !b) return;
  const group = b.closest('[data-seg]');
  if (group) {
    $$('button', group).forEach((x) => x.removeAttribute('aria-current'));
    b.setAttribute('aria-current', 'page');
    return box.run();
  }
  if (b.closest('.hund') || 'w' in b.dataset) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); return box.run(); }
  if ('lineSet' in b.dataset) { $('[data-k=line]', box.el).value = b.textContent; return box.run(); }
  const act = b.dataset.do;
  if (!act) return;
  if (act === 'clear') {
    $$('[aria-pressed]', box.el).forEach((x) => x.setAttribute('aria-pressed', 'false'));
    $$('input[type=checkbox]', box.el).forEach((x) => { x.checked = false; });
    return box.run();
  }
  // A button's own action. If it returns true, the box redraws.
  if (box.demo.act?.(box, act)) box.run();
});

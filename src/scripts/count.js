// The three numbers in 4.4 count up from zero, once, when they're in view and the scrolling is over.
// Every digit keeps to its own box the whole way, which is what the section is about.
// Same clock as everything else: 12 ticks a second, neighbors one tick apart.
import { TICK, still } from './motion.js';

const WAIT = 6, TICKS = 24;

const row = (line) => {
  const boxes = [...line.children], end = Number(boxes.map((b) => b.textContent).join('').replace(/\D/g, ''));
  return (t) => {
    const part = Math.min(1, Math.max(0, t / TICKS));
    const text = Math.round(end * (1 - (1 - part) ** 3)).toLocaleString('en-US').padStart(boxes.length);
    boxes.forEach((box, i) => { box.textContent = text[i].trim(); });
  };
};

let watch, wait, run, played = false;
// `again` is the same chapter in the other language: numbers that already ran stay finished
export const count = (article, again) => {
  watch?.disconnect();
  clearTimeout(wait);
  clearInterval(run);
  wait = 0;
  if (!again) played = false;
  const art = article.querySelector('#type-4 .fit'), numbers = art?.querySelector('.in > div > div');
  if (!art || played || still.matches) return;
  const rows = [...numbers.children].map(row), show = (t) => rows.forEach((r, i) => r(t - i));
  const inView = () => { const { top, bottom } = numbers.getBoundingClientRect(); return top > -24 && bottom < innerHeight * 0.95; };
  show(0);
  watch = new IntersectionObserver(() => {
    if (wait || !inView()) return;
    wait = setTimeout(() => {
      wait = 0;
      if (!inView()) return; // scrolled past: they run another time
      watch.disconnect();
      played = true;
      let t = 0;
      run = setInterval(() => { show(++t); if (t === TICKS + rows.length - 1) clearInterval(run); }, TICK);
    }, WAIT * TICK);
  }, { threshold: Array.from({ length: 51 }, (_, i) => i / 50) });
  watch.observe(art);
};

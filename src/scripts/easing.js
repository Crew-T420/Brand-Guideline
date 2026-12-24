// 7.2: the block in each row crosses on its own curve, over and over, while it's in view. The three start together.
// A real move takes 4 ticks. Here it takes 12, a full second, so there are enough steps to see the curve.
import { TICK, still } from './motion.js';

const MOVE = 12, BEFORE = 6, AFTER = 10; // ticks
const FROM = 150.5, TO = 828.5;
const CURVES = { out: [0, 0.7, 0.4, 1], in: [0.6, 0, 1, 0.3], inout: [0.7, 0, 0.3, 1] };

// How far along the curve is at each tick, from 0 to 1
const points = ([x1, y1, x2, y2]) => {
  const at = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  return Array.from({ length: MOVE + 1 }, (_, i) => {
    let low = 0, high = 1;
    for (let n = 0; n < 30; n++) { const mid = (low + high) / 2; at(x1, x2, mid) < i / MOVE ? (low = mid) : (high = mid); }
    return at(y1, y2, (low + high) / 2);
  });
};

let watch, timer;
export const easing = (article) => {
  watch?.disconnect();
  clearInterval(timer);
  const rows = [...article.querySelectorAll('#motion-2 [data-ease]')];
  if (!rows.length || still.matches) return;
  const blocks = rows.map((svg) => {
    const block = svg.firstElementChild, way = points(CURVES[svg.dataset.ease]);
    return (t) => block.setAttribute('x', (FROM + way[t] * (TO - FROM)).toFixed(1));
  });
  const show = (t) => blocks.forEach((put) => put(Math.min(MOVE, Math.max(0, t - BEFORE))));
  watch = new IntersectionObserver(([seen]) => {
    clearInterval(timer);
    let t = 0;
    show(t);
    if (seen.isIntersecting) timer = setInterval(() => { t = (t + 1) % (BEFORE + MOVE + AFTER); show(t); }, TICK);
  }, { threshold: 0.3 });
  watch.observe(rows[1].parentElement); // the middle row
};

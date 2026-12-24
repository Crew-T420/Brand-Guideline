// The three pictures in 1.2 play once, one at a time from the top. Each waits until most of it is in view, then WAIT ticks
// more, so the scrolling is over before it moves. Until then it holds its first frame.
// Same clock as the openers: 12 ticks a second, 4 ticks a move, neighbors one tick apart.
import { TICK, OUT, still } from './motion.js';

const WAIT = 6, LASTS = [15, 4, 12]; // ticks

const move = (e, from, start, origin) => {
  Object.assign(e.style, { transformBox: 'fill-box', transformOrigin: origin });
  const a = e.animate([{ transform: from }, { transform: 'none' }], { duration: 4 * TICK, delay: start * TICK, easing: OUT, fill: 'backwards' });
  a.pause();
  return a;
};
const later = (moves) => () => moves.forEach((a) => a.play());

const pictures = [
  // Swiss: the grid, then the blocks on it, then the text from the left
  (svg) => {
    const parts = [...svg.children], grid = parts.slice(0, 6), blocks = parts.slice(6, 9), lines = [...parts[9].children];
    return later([
      ...grid.map((e, i) => move(e, 'scaleY(0)', i, '50% 0')),
      ...blocks.map((e, i) => move(e, 'scaleY(0)', 5 + i, '50% 0')),
      ...lines.map((e, i) => move(e, 'scaleX(0)', 8 + i, '0 50%')),
    ]);
  },
  // Brutalism: one big thing drops in
  (svg) => later([move(svg.firstElementChild, 'translateY(-260px)', 0, '0 0')]),
  // Functional: the needle and the number say the same thing the whole way
  (svg) => {
    const number = svg.querySelector('text'), needle = number.previousElementSibling, end = parseInt(number.textContent, 10), ticks = 12;
    const show = (v) => { needle.setAttribute('transform', `rotate(${(v - end) * 1.8} 160 180)`); number.textContent = `${Math.round(v)}%`; };
    show(0);
    return () => {
      let t = 0;
      const timer = setInterval(() => { t++; show(end * (1 - (1 - t / ticks) ** 3)); if (t === ticks) clearInterval(timer); }, TICK);
    };
  },
];

const played = new Set();
let watch, timer;
// `again` is the same chapter in the other language: a picture that already played stays finished
export const ideas = (article, again) => {
  watch?.disconnect();
  clearTimeout(timer);
  timer = 0;
  if (!again) played.clear();
  if (still.matches) return;
  const pics = [...article.querySelectorAll('.idea .pic')], plays = pics.map((pic, i) => (played.has(i) ? null : pictures[i](pic.querySelector('svg'))));
  const inView = new Set();
  const next = () => {
    timer = 0;
    const i = plays.findIndex((play, k) => play && inView.has(k));
    if (i < 0) return;
    timer = setTimeout(() => {
      if (!inView.has(i)) return next(); // scrolled past: it plays another time
      plays[i]();
      plays[i] = null;
      played.add(i);
      timer = setTimeout(next, LASTS[i] * TICK);
    }, WAIT * TICK);
  };
  watch = new IntersectionObserver((seen) => {
    seen.forEach(({ target, isIntersecting }) => inView[isIntersecting ? 'add' : 'delete'](pics.indexOf(target)));
    if (!timer) next();
  }, { threshold: 0.8, rootMargin: '0px 0px -8% 0px' });
  pics.forEach((pic) => watch.observe(pic));
};

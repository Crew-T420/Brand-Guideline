// The charts, meters and numbers draw themselves the first time they come into view, at 12 ticks a second.
// They wait half a second first, so nobody scrolls in on the end of it. Touching one finishes it at once.
import { TICK, still } from '../motion.js';
import { figures, moves, slides } from './apps.js';
import { all, POP, run, word } from './tools.js';

const WAIT = 6; // ticks
let watch;

export const arrive = (article, again) => {
  watch?.disconnect();
  if (again || still.matches) return;
  const slow = getComputedStyle(document.documentElement).getPropertyValue('--ct-out-12').trim() || 'steps(12)';
  const jobs = new Map();
  watch = new IntersectionObserver((seen) => seen.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    watch.unobserve(target);
    jobs.get(target)();
  }), { threshold: 0.2, rootMargin: '0px 0px -12% 0px' });

  // Every animation is made now and held on its first frame, then let go when the part is seen
  const ready = (e, moves, count) => {
    const held = moves.map(([part, frames, at = 0, long = 12, easing = slow]) => {
      const a = part.animate(frames, { duration: long * TICK, delay: (WAIT + at) * TICK, easing, fill: 'backwards' });
      a.pause();
      return a;
    });
    count?.(0);
    let timer, over = false;
    const finish = () => { if (over) return; over = true; clearTimeout(timer); held.forEach((a) => a.cancel()); count?.(12, true); };
    for (const type of ['pointerdown', 'keydown', 'settle']) e.addEventListener(type, finish, { capture: true, once: true });
    jobs.set(e, () => { if (over) return; held.forEach((a) => a.play()); if (count) timer = setTimeout(() => run(e, 12, (t) => over || count(t)), WAIT * TICK); });
    watch.observe(e);
  };
  const appear = (e, at) => [e, { opacity: [0, 0] }, at - 1, 1, 'linear']; // there from this tick on
  const tone = (e, at) => [e, { backgroundColor: ['var(--line-soft)', 'var(--line-soft)'] }, at - 1, 1, 'linear'];
  const draw = (path, at, long = 12) => { path.setAttribute('pathLength', 100); return [path, { strokeDasharray: ['101 101', '101 101'], strokeDashoffset: [101, 0] }, at, long]; };
  const counting = (e) => {
    const end = word(e), places = (end.split('.')[1] || '').length, amount = +end.replace(/,/g, '');
    return (t) => word(e, t >= 12 ? end : (amount * (1 - (1 - t / 12) ** 2)).toLocaleString('en', { minimumFractionDigits: places, maximumFractionDigits: places }));
  };

  article.querySelectorAll('[id^="components-"] .in, [id^="applications-"] .in, .live .stage').forEach((root) => {
    all(root, '.ct-bars').forEach((list) => {
      const flat = list.classList.contains('ct-bars--h');
      ready(list, all(list, 'li').flatMap((li, k) => {
        const bar = li.querySelector('i');
        bar.style.transformOrigin = flat ? '0 50%' : '50% 100%';
        return [[bar, { transform: [flat ? 'scaleX(0)' : 'scaleY(0)', 'none'] }, k], appear(li.querySelector('b'), k + 6)];
      }));
    });
    all(root, '.ct-chart').forEach((chart) => {
      const parts = all(chart, '[class^="seg-"]');
      if (parts.length) { // the ring goes round once, each part for as long as its share
        const long = parts.map((p) => p.getTotalLength()), whole = long.reduce((a, b) => a + b);
        let at = 0;
        const moves = parts.map((p, k) => { const ticks = Math.max(1, Math.round((long[k] / whole) * 12)), m = draw(p, at, ticks); m[4] = `steps(${ticks})`; at += ticks; return m; });
        return ready(chart, [...moves, appear(chart.nextElementSibling, 4)]);
      }
      const lines = all(chart, '.base, .hi').filter((p) => !p.closest('g')), area = chart.querySelector('.area'), dot = all(chart, '.dot').find((d) => !d.closest('g'));
      ready(chart, [...lines.map((p, k) => draw(p, lines.length > 2 ? k : 0)), ...(area ? [appear(area, 10)] : []), ...(dot ? [appear(dot, 9)] : [])]);
    });
    all(root, '.ct-timeline').forEach((box) => ready(box, [
      ...all(box, 'i').map((e, k) => [e, { clipPath: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'] }, k * 3]),
      ...all(box, 'u').map((e) => { e.style.transformOrigin = '50% 0'; return [e, { transform: ['scaleY(0)', 'none'] }, 9]; }),
    ]));
    all(root, '.ct-meter').forEach((m) => {
      const lit = all(m, 'i.on'), number = m.previousElementSibling?.querySelector('.ct-value');
      ready(m, lit.map((b, k) => tone(b, 1 + Math.floor((k / lit.length) * 12))), number && counting(number));
    });
    const grid = all(root, 'div').find((d) => d.children.length === 168) || root.querySelector('.ct-heat');
    if (grid) { const across = grid.children.length === 168 ? 24 : 16; ready(grid, [...grid.children].map((c, k) => tone(c, 1 + Math.floor(((k % across) / across) * 12) + (Math.floor(k / across) % 2)))); }
    // The dialog pops up, and the toasts after each other
    for (const kind of ['.ct-dialog', '.ct-toast']) {
      const popups = all(root, kind);
      if (popups.length) ready(popups[0].parentElement, popups.map((e, k) => [e, POP, (kind === '.ct-toast' ? 6 : 0) + k * 6, 6, 'linear']));
    }
    slides(root).forEach((slide) => {
      const number = all(slide, 'div').find((e) => !e.children.length && /^\d[\d,]*$/.test(word(e)));
      ready(slide, moves(slide), number && counting(number));
    });
    if (root.closest('#applications-3, #applications-4, #applications-5')) [...all(root, '.ct-value'), ...figures(root)].forEach((e) => ready(e, [], counting(e)));
    if (root.closest('#components-2')) all(root, '.ct-value, div').filter((e) => e.matches('.ct-value') || (!e.children.length && e.textContent === '142,580')).filter((e) => word(e) !== '—').forEach((e) => ready(e, [], counting(e)));
  });
};

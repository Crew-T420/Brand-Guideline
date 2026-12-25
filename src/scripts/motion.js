// One clock, 12 ticks a second. An opener plays its one move, once, then holds.
// Before its turn a piece sits at 0: hidden, or not yet turned.
export const TICK = 1000 / 12;
export const OUT = 'linear(0 0% .1%,.738 .1% 25%,.908 25% 50%,1 50% 75%,1 75% 100%)';
const IN_OUT = 'linear(0 0% .1%,.062 .1% 25%,.5 25% 50%,.938 50% 75%,1 75% 100%)';
const NOISE = 'k7x0q3m2z8dv';
export const still = matchMedia('(prefers-reduced-motion:reduce)');

const all = (s, r) => [...r.querySelectorAll(s)];
const play = (e, from, ticks, start, easing) => e.animate([from, from.opacity === 0 ? { opacity: 0 } : { transform: 'none' }], { duration: ticks * TICK, delay: start * TICK, easing, fill: 'backwards' });

const moves = {
  turn(hero, id) {
    const home = id === 'home', across = Number(hero.querySelector('[data-across]')?.dataset.across) || (home ? 6 : 4);
    all(home ? '.tk' : '.in svg>g>path', hero).forEach((e, i) => {
      e.style.transformBox = home ? 'view-box' : 'fill-box';
      e.style.transformOrigin = home ? '50px 50px' : '50% 50%';
      play(e, { transform: 'rotate(-90deg)' }, 4, (i % across) + Math.floor(i / across), IN_OUT);
    });
  },
  cut(hero, id) {
    all(id === 'color' ? '.in>div>div' : '.in svg:first-child rect,.g>svg path', hero).forEach((e, i) => {
      if (e.ownerSVGElement) e.style.transformBox = 'fill-box';
      e.style.transformOrigin = id === 'resources' ? '50% 100%' : '50% 0';
      play(e, { transform: 'scaleY(0)' }, 4, i, OUT);
    });
  },
  fill(hero, id) {
    const dots = all('.in svg circle,.in svg rect', hero), x = dots.map((e) => e.getBoundingClientRect().left);
    const left = Math.min(...x), width = Math.max(...x) - left;
    dots.forEach((e, i) => {
      const at = id === 'components' ? (i * 12) / dots.length : ((x[i] - left) / width) * 12;
      play(e, { opacity: 0 }, Math.max(1, Math.round(at)), 0, 'step-end');
    });
  },
  // One line draws the mark where it stands: from the cut, round the ring, in to the center and up. Then the real mark takes its place.
  line(hero) {
    const svg = hero.querySelector('.in svg'), mark = svg.querySelector('path'), pen = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    for (const [k, v] of Object.entries({ d: 'M75.86 11.3A46.55 46.55 0 1 0 96.55 50H50V3.45', fill: 'none', stroke: 'currentColor', 'stroke-width': 6.9 })) pen.setAttribute(k, v);
    const TICKS = 18, ease = (x) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2);
    svg.append(pen);
    mark.style.visibility = 'hidden';
    const long = pen.getTotalLength();
    let t = 0;
    const draw = () => pen.setAttribute('stroke-dasharray', `${long * ease(t / TICKS)} ${long * 2}`);
    draw();
    const timer = setInterval(() => {
      if (++t < TICKS && svg.isConnected) return draw();
      clearInterval(timer);
      pen.remove();
      mark.style.visibility = '';
    }, TICK);
  },
  flip(hero) {
    const e = all('.in>div>div', hero).pop(), word = [...e.textContent];
    let t = 0;
    const draw = () => { e.textContent = word.map((c, i) => (t >= 3 + i * 2 ? c : NOISE[(t + i * 5) % NOISE.length])).join(''); };
    draw();
    const timer = setInterval(() => { t++; draw(); if (t >= word.length * 2 + 3) clearInterval(timer); }, TICK);
  },
};

// Flat blocks land from the top, one tick apart, in the color of the opener they become
export const cut = () => {
  const c = document.createElement('div');
  c.className = 'cutter';
  c.dataset.theme = 'orange';
  c.setAttribute('aria-hidden', 'true');
  c.innerHTML = '<i></i>'.repeat(innerWidth < 900 ? 3 : 4);
  c.style.setProperty('--at', `${scrollY}px`);
  document.body.append(c);
  return Promise.all([...c.children].map((e, i) => e.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 4 * TICK, delay: i * TICK, easing: OUT, fill: 'both' }).finished));
};

// Then they drop away in the same order, each with a black edge on top, so the move shows on an opener of the same color.
// Resolves when the last one is gone.
const AWAY = 'linear(0 0% .1%,.12 .1% 20%,.36 20% 40%,.66 40% 60%,.9 60% 80%,1 80% 100%)';
export const uncut = () => {
  const c = document.querySelector('.cutter');
  if (!c) return Promise.resolve();
  c.style.setProperty('--at', `${scrollY}px`); // the page may have moved under it
  c.classList.add('leaving');
  const all = [...c.children].map((e, i) => e.animate([{ transform: 'none' }, { transform: 'translateY(135%)' }], { duration: 5 * TICK, delay: i * TICK, easing: AWAY, fill: 'both' }).finished);
  return Promise.all(all).catch(() => {}).then(() => c.remove());
};

export const opener = (article) => {
  const { chapter, move } = article.dataset;
  if (!still.matches) moves[move]?.(article.querySelector('.hero'), chapter);
  document.documentElement.classList.remove('arriving', 'waiting');
};

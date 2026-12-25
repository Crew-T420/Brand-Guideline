// The first scene of the film, "stays critical*", played when someone arrives or refreshes. Live text, not the video, so it starts
// at once and the words fit any window. The letters and the grid are the film's, at 12 ticks a second, a little faster.
// If the page is still loading, the words hold and a few letters around them keep flipping until it's ready.
// Then it's wiped away in strips, top to bottom, one tick apart, and the page is there underneath.
// Any click, key or scroll skips it. It doesn't play with reduced motion: see the script in Page.astro.
import { TICK } from './motion.js';

// 20 by 9 letters. Capitals are the lit ones. A phone shows the first 12 columns.
const ROWS = ['rug eu internet PULL', 'urned RAM PASSKEY io', 'per jailbreak trade ', '           war CHIP ', 'fi              hpc ', 'erclock VR CAPEX AI ', 'CPU backdoor agent L', 'r RUG OVERCLOCK PASS', 'gent tariff dead hpc'];
const FILL = [0, 1, 2, 5, 6, 7, 8]; // rows that repeat above and below in a tall window
const SAYS = [[3, 'stays', 4], [4, 'critical*', 7]]; // row, words, the tick its first letter lands. They start in column 3.
const NOISE = 'k7x0q3m2z8dvu4h9jw5g';
const END = 20; // the wipe starts, if the page is ready
const LONGEST = 144; // 12 seconds: never keep anyone longer than this
const WIPE = [0.738, 0.908, 0.98, 1]; // how far down a strip is open at each tick: ease out

// The same scatter every time, with no pattern the eye can catch
const scatter = (r, c) => { const x = Math.sin(r * 127.1 + c * 311.7) * 43758.5453; return Math.floor((x - Math.floor(x)) * 997); };

const build = (box) => {
  const cols = innerWidth < innerHeight ? 12 : 20, rows = Math.ceil(innerHeight / ((innerWidth / cols) * 1.25));
  const above = Math.round((rows - ROWS.length) / 2), cells = [];
  box.style.setProperty('--cols', cols);
  box.style.setProperty('--at', `${scrollY}px`);
  for (let r = 0; r < rows; r++) {
    const own = r - above, real = own >= 0 && own < ROWS.length, line = ROWS[real ? own : FILL[(((own % 7) + 7) % 7)]];
    const says = real && SAYS.find(([row]) => row === own);
    for (let c = 0; c < cols; c++) {
      const e = document.createElement('i'), n = scatter(r, c), at = c - 3;
      box.append(e);
      if (says && says[1][at]) cells.push({ e, say: true, to: says[1][at], from: says[2] + at - 4, lands: says[2] + at, seed: n });
      else if (line[c] !== ' ') cells.push({ e, lit: /[A-Z]/.test(line[c]), to: line[c].toLowerCase(), from: Math.floor(c * 0.3) + (n % 4), lands: Math.floor(c * 0.4) + 4 + (n % 4), seed: n });
    }
  }
  return (t) => cells.forEach(({ e, say, lit, to, from, lands, seed }) => {
    if (t < from) return;
    const there = t >= lands && (say || t <= END || (t + seed) % 48 > 3);
    e.textContent = there ? to : NOISE[(t * 7 + seed) % NOISE.length];
    e.className = say ? (there ? 'say' : 'flip') : lit ? 'lit' : '';
  });
};

// The page is ready when its styles, scripts, fonts and pictures are here, with the pictures in view
const ready = async () => {
  if (document.readyState !== 'complete') await new Promise((r) => addEventListener('load', r, { once: true }));
  await document.fonts.ready;
  const seen = [...document.images].filter((i) => { const b = i.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < innerHeight; });
  await Promise.all(seen.map((i) => i.decode().catch(() => {}))); // a picture that fails doesn't hold up the rest
};

const SKIP = ['pointerdown', 'keydown', 'wheel', 'touchmove'];

// Resolves when the film is gone and the page may start, or gives nothing if there's no film to wait for
export const film = () => {
  const root = document.documentElement, box = document.getElementById('film');
  if (!root.classList.contains('entering')) return null;
  const draw = build(box);
  return new Promise((done) => {
    let timer, started, last = -1, over, loaded = false;
    ready().then(() => { loaded = true; });
    const end = () => {
      if (over) return;
      over = true;
      clearInterval(timer);
      SKIP.forEach((type) => removeEventListener(type, skip));
      document.removeEventListener('visibilitychange', begin);
      root.classList.remove('entering');
      box.remove();
      done();
    };
    // The keys of a refresh, still held down, don't count
    const skip = (e) => { if (!(e.metaKey || e.ctrlKey || e.repeat || e.key === 'F5')) end(); };
    // The page's own move waits for the last strip, or its start would play behind the film
    const leave = () => {
      box.style.pointerEvents = 'none';
      const strips = innerWidth < innerHeight ? 3 : 5, from = performance.now();
      const open = () => {
        const t = Math.floor((performance.now() - from) / TICK + 0.2);
        if (t >= strips + WIPE.length - 1) return end();
        const edge = Array.from({ length: strips }, (_, i) => { const y = (WIPE[Math.min(WIPE.length - 1, t - i)] ?? 0) * 100; return `${(i / strips) * 100}% ${y}%,${((i + 1) / strips) * 100}% ${y}%`; });
        box.style.clipPath = `polygon(${edge},100% 100%,0 100%)`;
      };
      open();
      timer = setInterval(open, TICK);
    };
    const step = () => {
      const t = Math.floor((performance.now() - started) / TICK + 0.2);
      if (t >= END && (loaded || t >= LONGEST)) { clearInterval(timer); return leave(); }
      if (t !== last) draw((last = t));
    };
    const begin = () => { // a page opened in the background waits until it's looked at
      if (document.hidden || started !== undefined) return;
      started = performance.now();
      step();
      timer = setInterval(step, TICK);
    };
    SKIP.forEach((type) => addEventListener(type, skip, { passive: true }));
    document.addEventListener('visibilitychange', begin);
    // The two weights it uses, but never wait long for them
    Promise.race([Promise.all(['400', '700'].map((w) => document.fonts.load(`${w} 20px "NK57 Monospace"`))), new Promise((r) => setTimeout(r, 800))]).catch(() => {}).then(begin);
  });
};

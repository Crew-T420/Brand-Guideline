// 8.2: the numbers run like real readings, four times a second, while they're in view. The number decides the stamp.
// Click a number to hold it, and again to let it run. Click a stamp to move to the next state.
import { TICK, still } from '../motion.js';
import { all, amount, press, word } from './tools.js';
import { STATES, setStamp } from './answers.js';

// What each card reads when it's OK, CHECK and DANGER, and where one state ends and the next begins.
// Every fourth time there's no reading at all: OFFLINE.
const CARDS = [
  { first: '142,580', reads: [[136000, 148000], [84000, 108000], [9000, 30000]], is: (v) => (v >= 120000 ? 0 : v >= 60000 ? 1 : 2) },
  { first: '118', reads: [[66, 92], [108, 138], [156, 182]], is: (v) => (v < 100 ? 0 : v < 150 ? 1 : 2) },
  { first: '96.5', reads: [[29, 41], [58, 74], [88, 99]], is: (v) => (v < 50 ? 0 : v < 80 ? 1 : 2), places: 1 },
  { first: '—', reads: [[3, 3], [2, 2], [1, 1]], is: (v) => 3 - v, whole: true },
];
const between = ([low, high]) => low + Math.random() * (high - low);

let watch;
export const live = (article) => {
  watch?.disconnect();
  const cards = new Map();
  watch = new IntersectionObserver((seen) => seen.forEach(({ target, isIntersecting }) => cards.get(target)(isIntersecting)), { threshold: 0.2, rootMargin: '0px 0px -12% 0px' });

  article.querySelectorAll('#components-2 :is(.in, .stage)').forEach((root) => all(root, '.ct-value, div').filter((e) => e.matches('.ct-value') || (!e.children.length && e.textContent === '142,580')).forEach((e) => {
    const stamp = e.matches('.ct-value') && e.parentElement.querySelector('.ct-stamp'), card = CARDS.find((c) => c.first === word(e));
    if (!card) return;
    const places = card.places || 0, show = (v) => word(e, v.toLocaleString('en', { minimumFractionDigits: places, maximumFractionDigits: places }));
    const steps = () => 12 + Math.floor(Math.random() * 9); // three to five seconds in each state
    let value = amount(word(e)) || 3, state = stamp ? STATES.findIndex(([w]) => w === stamp.textContent.trim()) : 0, left = steps(), timer, held = false;

    const read = () => {
      if (state === 3) { word(e, '—'); if (stamp) setStamp(stamp, 3); return; }
      show(value);
      if (stamp) setStamp(stamp, card.is(value));
    };
    const step = () => {
      if (!e.isConnected) return clearInterval(timer);
      if (!stamp) { // the large panel has no state, so it only counts on
        value = value > 199000 ? amount(card.first) : value + 3 + Math.floor(Math.random() * 28);
        return show(value);
      }
      if (--left <= 0) {
        const was = state;
        state = (state + 1) % 4;
        left = steps();
        if (was === 3) value = between(card.reads[0]); // back on line
      }
      if (state < 3) {
        const to = between(card.reads[state]);
        value = card.whole ? to : value + (to - value) * 0.35;
      }
      read();
    };
    const go = (wait) => { clearTimeout(timer); clearInterval(timer); if (!held && !still.matches) timer = setTimeout(() => { timer = setInterval(step, 3 * TICK); }, wait); };

    let fresh = true, seen = false;
    cards.set(e, (on) => { seen = on; if (!on) { clearTimeout(timer); clearInterval(timer); return; } go(fresh ? 24 * TICK : 0); fresh = false; }); // the first time, after it has counted in
    press(e, () => { held = !held; e.setAttribute('aria-pressed', held); if (held) { clearTimeout(timer); clearInterval(timer); } else if (seen) go(0); });
    e.setAttribute('aria-pressed', false);
    if (stamp) press(stamp, () => {
      e.dispatchEvent(new Event('settle')); // if it's still counting in, that's over
      state = (state + 1) % 4;
      left = steps();
      if (state < 3) value = between(card.reads[state]);
      read();
    });
    watch.observe(e);
  }));
};

// On a phone, the tab bar gets out of the way while someone reads down: smaller, icons only.
// Scrolling back up brings the names back, and so does the top of the page.
const FAR = 24; // px in one direction, so a resting thumb doesn't set it off
let turn = scrollY, last = scrollY;
const read = () => {
  const y = Math.min(Math.max(0, scrollY), document.documentElement.scrollHeight - innerHeight); // iPhones bounce past both ends
  const small = document.documentElement.classList;
  if ((y > last) !== (last > turn)) turn = last;
  last = y;
  if (small.contains('strip') || upright.matches) return small.remove('reading'); // there it's always icons, see styles/edges.css
  if (y < 80 || y < turn - FAR) small.remove('reading');
  else if (y > turn + FAR) small.add('reading');
};
addEventListener('scroll', read, { passive: true });

// On the folded iPhone Duo the bar scrolls with the page, and this moves it back by the same amount, so it stands still.
// The browser does it in step with the finger. The same thing written in CSS jumps while scrolling there.
const page = document.documentElement;
let held;
export const hold = () => {
  const bar = document.querySelector('body > .ct-appbar'), on = page.classList.contains('strip');
  if (held && (!on || held.effect.target !== bar)) { held.cancel(); held = null; }
  if (!on) return;
  const far = Math.max(0, page.getBoundingClientRect().height - innerHeight);
  const moves = { transform: ['translateY(0)', `translateY(${far}px)`] };
  // A page that gets longer only changes the distance. Starting over would make the bar blink.
  if (held) held.effect.setKeyframes(moves);
  else held = bar.animate(moves, { fill: 'both', timeline: new ScrollTimeline({ source: page }) });
};
new ResizeObserver(hold).observe(document.body);
addEventListener('resize', hold);
// The color in the strip makes the page wider than its window. Nobody should be able to push it sideways.
addEventListener('scroll', () => { if (scrollX && page.classList.contains('strip')) scrollTo({ left: 0, top: scrollY, behavior: 'instant' }); }, { passive: true });
// Safari gives a tap in the strip to the page itself, not to what's drawn there. So find what is under the finger and press that.
const inside = (e, x, y) => { const b = e.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom; };
addEventListener('click', (e) => {
  if (e.target !== page || e.clientX < page.clientWidth || !page.classList.contains('strip')) return;
  const { clientX: x, clientY: y } = e, bar = document.querySelector('body > .ct-appbar');
  const far = (a) => { const b = a.getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - y); };
  const link = inside(bar, x, y) ? [...bar.querySelectorAll('a')].sort((a, b) => far(a) - far(b))[0] : [...document.querySelectorAll('a.next')].find((a) => inside(a, x, y));
  if (!link) return;
  e.stopImmediatePropagation();
  link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y }));
}, true);
const upright = matchMedia('(min-width: 440px) and (max-width: 899px) and (min-aspect-ratio: 7/10) and (max-aspect-ratio: 3/2)'); // same as in styles/edges.css

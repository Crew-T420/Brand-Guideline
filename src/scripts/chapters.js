// Changing chapter: four flat blocks land from the top, one tick apart. They're the color of the next opener,
// so they become it, then drop away one by one. Each chapter is a real page. It's fetched during the cut, and the blocks wait for it.
import { TICK, still, cut, uncut, opener } from './motion.js';

const pages = new Map();
const load = (url) => {
  const key = url.origin + url.pathname;
  if (!pages.has(key)) {
    const page = fetch(key).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).then((html) => new DOMParser().parseFromString(html, 'text/html'));
    page.catch(() => pages.delete(key));
    pages.set(key, page);
  }
  return pages.get(key);
};

// Turns one piece of the page into its next version without replacing it, so an open menu stays open and focus stays put
const morph = (now, next) => {
  if (now.nodeType !== next.nodeType || now.nodeName !== next.nodeName || now.childNodes.length !== next.childNodes.length) return now.replaceWith(document.importNode(next, true));
  if (now.nodeType !== 1) { if (now.data !== next.data) now.data = next.data; return; }
  [...now.attributes].forEach((a) => next.hasAttribute(a.name) || now.removeAttribute(a.name));
  [...next.attributes].forEach((a) => now.getAttribute(a.name) === a.value || now.setAttribute(a.name, a.value));
  [...now.childNodes].forEach((n, k) => morph(n, next.childNodes[k]));
};
const frame = (next) => {
  for (const selector of ['.side', 'body>.ct-appbar', 'body>.chapters']) morph(document.querySelector(selector), next.querySelector(selector));
  document.documentElement.lang = next.documentElement.lang;
  document.title = next.title;
  document.body.className = next.body.className;
  document.body.dataset.copied = next.body.dataset.copied;
  document.getElementById('say').dataset.blocked = next.getElementById('say').dataset.blocked;
  // The address and picture a browser uses when someone shares the page
  const about = 'meta[name="description"],meta[property^="og:"],link[rel="canonical"],link[rel="alternate"]';
  document.head.querySelectorAll(about).forEach((e) => e.remove());
  document.head.append(...[...next.head.querySelectorAll(about)].map((e) => document.importNode(e, true)));
};
// The Thai letters have to be here before the words are, or the text jumps. Waits a second at most.
const letters = (lang) => lang === 'th' && Promise.race([
  Promise.all([400, 500, 700].map((w) => document.fonts.load(`${w} 16px "Anuphan Thai"`, 'ไทย'))).catch(() => {}),
  new Promise((done) => setTimeout(done, 1000)),
]);
// Where the reader is: the first block still in view, found again by its place in the other language
const blocks = (article) => [...article.querySelectorAll('.hero, h2, h3, p, li, tr, figure, .fit, .live, footer')].filter((e) => !e.closest('.in'));
const place = (article) => {
  if (scrollY < 1) return () => scrollTo(0, 0);
  const all = blocks(article), k = all.findIndex((e) => { const b = e.getBoundingClientRect(); return b.height && b.bottom > 0; });
  const top = all[k]?.getBoundingClientRect().top, part = scrollY / document.documentElement.scrollHeight;
  return (fresh) => {
    const same = blocks(fresh);
    scrollTo(0, same.length === all.length && k >= 0 ? scrollY + same[k].getBoundingClientRect().top - top : part * document.documentElement.scrollHeight);
  };
};

// Back to top follows a smooth curve, a soft start and a slow landing, but keeps only 12 points a second,
// so it clicks up the page like the rest of the brand. Longer pages take longer, from 8 to 14 ticks.
// Scrolling, touching, a key or another link stops it where it is.
let rising;
const stop = () => cancelAnimationFrame(rising);
for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate']) addEventListener(type, stop, { passive: true, capture: true });
const ease = (t) => (t < 0.3 ? (t / 0.3) ** 2 * 0.3 : 1 - 0.7 * ((1 - t) / 0.7) ** 2); // both halves meet at the same speed
const toTop = () => {
  stop();
  if (still.matches) return scrollTo(0, 0);
  const from = scrollY, ticks = Math.min(14, 8 + Math.round(from / innerHeight / 3));
  let begun, shown = 0;
  const step = (now) => {
    begun ??= now;
    const tick = Math.min(ticks, Math.floor((now - begun) / TICK) + 1);
    if (tick !== shown) scrollTo(0, from * (1 - ease((shown = tick) / ticks)));
    if (tick < ticks) rising = requestAnimationFrame(step);
  };
  rising = requestAnimationFrame(step);
};

let turn = 0;
export const start = (ready, playing) => { // `playing` is the film. The first opener waits for it.
  let here = location.pathname;
  const remember = () => history.replaceState({ y: scrollY }, '');
  history.scrollRestoration = 'manual';
  const jump = (hash) => {
    const target = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    target ? target.scrollIntoView() : scrollTo(0, 0);
  };

  const go = async (url, { back, y } = {}) => {
    stop();
    const me = ++turn, section = url.hash.length > 1;
    document.querySelectorAll('.cutter').forEach((e) => e.remove());
    const page = load(url);
    try {
      // The same chapter in the other language: no cut and no opener, only the words change
      const chapter = (path) => path.replace(/^\/th(?=\/|$)/, '').replace(/\/$/, ''), words = chapter(url.pathname) === chapter(here);
      const [next] = await Promise.all([page, !section && !words && !still.matches && cut(), page.then((p) => letters(p.documentElement.lang))]);
      if (me !== turn) return; // a later click won
      const article = next.querySelector('.view');
      if (!article) throw new Error('not a chapter');
      const fresh = document.importNode(article, true);
      if (!back) { remember(); history.pushState({}, '', url); }
      here = url.pathname;
      const old = document.querySelector('.view'), stay = words && place(old);
      old.replaceWith(fresh);
      frame(next);
      ready(fresh, words);
      if (y) scrollTo(0, y); else if (words && !section) stay(fresh); else jump(url.hash);
      // The opener's pieces stay hidden (styles/opener.css) until the blocks are gone, or its move would play behind them
      const opens = !words && !section;
      document.documentElement.classList.toggle('waiting', opens && !still.matches);
      if (!words) fresh.querySelector('h1').focus({ preventScroll: true });
      uncut().then(() => { if (opens && fresh.isConnected) opener(fresh); });
    } catch {
      if (me === turn) location.href = url.href; // let the browser do it
    }
  };

  // Links to another chapter, or to this one in the other language
  const target = (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || a.download || a.target || a.origin !== location.origin || /\.\w+$/.test(a.pathname)) return null;
    return new URL(a.href);
  };
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = target(e);
    if (!url) return;
    if (url.pathname !== here) { e.preventDefault(); return void go(url); }
    if (e.target.closest('.lang')) return e.preventDefault(); // already in this language
    turn++; // stay here: drops a cut that's still running
    document.querySelectorAll('.cutter').forEach((c) => c.remove());
    if (url.hash.length > 1 && url.hash !== '#top') return remember();
    e.preventDefault();
    toTop();
  });
  // Fetch early, so the cut never has to wait
  for (const type of ['pointerover', 'focusin']) {
    document.addEventListener(type, (e) => { const url = target(e); if (url && url.pathname !== here) load(url).catch(() => {}); });
  }
  addEventListener('popstate', (e) => {
    if (location.pathname !== here) return void go(new URL(location.href), { back: true, y: e.state?.y });
    e.state?.y != null ? scrollTo(0, e.state.y) : jump(location.hash);
  });
  addEventListener('pagehide', remember);

  if (history.state?.y) scrollTo(0, history.state.y);
  if (!location.hash && !history.state?.y) {
    if (playing) document.documentElement.classList.add('waiting'); // hidden until the film is gone, however long that takes
    playing ? playing.then(() => opener(document.querySelector('.view'))) : opener(document.querySelector('.view'));
  }
  document.documentElement.classList.remove('arriving');
};

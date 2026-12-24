// 6.1: one icon, its details, and a search through all of Lucide. The list is fetched when the section comes near.
let all;
const load = () => (all ??= fetch('/lucide.json').then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => d.icons).catch(() => { all = null; return null; }));

const START = 'bell', OTHERS = 6;
const svg = (drawing) => `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`;

// Best first: the name itself, names that start with it, a word in the name, anywhere in the name, then the search words
const rank = ([name, , words, older], q) => {
  if (name === q || older.includes(q)) return 0;
  if (name.startsWith(q)) return 1;
  if (name.includes(`-${q}`)) return 2;
  if (name.includes(q) || older.some((o) => o.includes(q))) return 3;
  const said = q.replace(/-/g, ' ');
  if (words.some((w) => w === said)) return 4;
  return words.some((w) => w.startsWith(said)) ? 5 : 9;
};

let watch;
export const icons = (article) => {
  watch?.disconnect();
  const one = article.querySelector('.lu-one');
  if (!one) return;
  const field = article.querySelector('#iq'), note = article.querySelector('#in'), part = (name) => one.querySelector(`[data-one="${name}"]`);
  let hits = [];

  const show = (icon) => {
    const [name, drawing, words] = icon;
    part('art').innerHTML = drawing;
    part('name').textContent = name;
    part('words').textContent = words.join(', ');
    part('copy').dataset.copy = svg(drawing);
    part('others').replaceChildren(...hits.filter((h) => h !== icon).slice(0, OTHERS).map((h) => {
      const b = document.createElement('button');
      Object.assign(b, { type: 'button', className: 'v', lang: 'en', textContent: h[0] });
      b.addEventListener('click', () => { show(h); part('others').querySelector('button')?.focus(); });
      return b;
    }));
    part('others').parentElement.hidden = hits.length < 2;
  };
  const search = async () => {
    const list = await load();
    const q = field.value.trim().toLowerCase().replace(/\s+/g, '-') || START;
    if (list) hits = list.map((icon) => [rank(icon, q), icon]).filter(([r]) => r < 9).sort((a, b) => a[0] - b[0]).map(([, icon]) => icon);
    note.hidden = !!list && hits.length > 0;
    note.textContent = list ? note.dataset.none : note.dataset.failed;
    one.hidden = !!list && !hits.length;
    if (list && hits.length) show(hits[0]);
  };

  field.addEventListener('input', search);
  watch = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) { watch.disconnect(); load(); } }, { rootMargin: '800px 0px' });
  watch.observe(one);
};

// What was built: addresses, words, downloads and colors. Runs on dist/, so build first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), dist = join(root, 'dist');
const read = (path) => readFileSync(join(root, path), 'utf8');
const all = readdirSync(dist, { recursive: true }).map(String);
const pages = all.filter((f) => f.endsWith('.html'));
const html = Object.fromEntries(pages.map((p) => [p, readFileSync(join(dist, p), 'utf8')]));
const ids = Object.keys(JSON.parse(read('src/structure.json')));
const chapters = [...read('src/site.js').matchAll(/\{ id: '(\w+)', icon/g)].map((m) => m[1]);
const values = (text, pattern) => [...text.matchAll(pattern)].map((m) => m[1].replaceAll('&amp;', '&'));
const file = (path) => (path === '/' ? 'index.html' : /\.\w+$/.test(path) ? path.slice(1) : `${path.slice(1)}.html`);

test('every chapter is built in both languages', () => {
  assert.equal(chapters.length, 12);
  for (const id of ids) assert.ok(chapters.includes(id), `${id} has sections but isn't a chapter`);
  for (const id of chapters) for (const p of [`${id}.html`, `th/${id}.html`]) assert.ok(html[p], `${p} is missing`);
  for (const p of ['index.html', 'th.html', '404.html', 'th/404.html']) assert.ok(html[p], `${p} is missing`);
});

test('every page says its language, its title and one heading', () => {
  for (const [p, text] of Object.entries(html)) {
    const locale = p.startsWith('th') ? 'th' : 'en';
    assert.match(text, new RegExp(`<html[^>]* lang="${locale}"`), p);
    const site = JSON.parse(read(`src/content/${locale}/site.json`)).title, [title] = values(text, /<title>([^<]*)<\/title>/g);
    if (p === 'index.html' || p === 'th.html') assert.equal(title, site, p);
    else assert.ok(title.endsWith(` - ${site}`) && title.length > site.length + 3, `${p}: ${title}`);
    assert.equal(text.match(/<h1[\s>]/g)?.length, 1, `${p} needs exactly one h1`);
    for (const img of text.match(/<img\b[^>]*>/g) ?? []) assert.match(img, /\balt[=\s>]/, `${p}: ${img.slice(0, 90)}`);
  }
});

test('every link leads somewhere, also the ones to a section', () => {
  const lost = new Set();
  for (const [p, text] of Object.entries(html)) {
    const here = `http://x/${p.replace(/^index\.html$/, '').replace(/\.html$/, '')}`;
    for (const link of values(text, /\s(?:href|src|poster)="([^"]*)"/g)) {
      if (/^(https?:|mailto:|data:|blob:|\{)/.test(link)) continue;
      const to = new URL(link, here), target = file(decodeURIComponent(to.pathname));
      if (!existsSync(join(dist, target))) { lost.add(`${p} → ${link}`); continue; }
      const at = decodeURIComponent(to.hash.slice(1));
      if (at && at !== 'top' && html[target] && !html[target].includes(` id="${at}"`)) lost.add(`${p} → ${link}`);
    }
  }
  assert.deepEqual([...lost], []);
});

test('each page points to its twin, and its share picture exists', () => {
  for (const id of ['home', ...chapters]) for (const locale of ['en', 'th']) {
    const p = id === 'home' ? (locale === 'en' ? 'index.html' : 'th.html') : `${locale === 'en' ? '' : 'th/'}${id}.html`;
    assert.deepEqual(values(html[p], /rel="alternate" hreflang="([^"]+)"/g).sort(), ['en', 'th', 'x-default'], p);
    const [picture] = values(html[p], /property="og:image" content="([^"]+)"/g);
    assert.ok(existsSync(join(dist, new URL(picture).pathname)), `${p}: ${picture}`);
  }
});

test('nothing is loaded from another address', () => {
  for (const [p, text] of Object.entries(html)) for (const tag of text.match(/<(?:script|img|video|source|iframe|link)\b[^>]*>/g) ?? []) {
    if (/rel="(canonical|alternate)"/.test(tag)) continue;
    assert.doesNotMatch(tag, /\s(?:src|href|srcset|poster)="(?:https?:)?\/\//, p);
  }
  for (const f of all.filter((f) => f.endsWith('.css'))) assert.doesNotMatch(readFileSync(join(dist, f), 'utf8'), /(?:url\(|@import\s*)["']?(?:https?:)?\/\//, f);
});

test('nothing private is in the build', () => {
  for (const f of all.filter((f) => /\.(html|css|js|json|svg|md)$/.test(f))) {
    const text = readFileSync(join(dist, f), 'utf8');
    assert.doesNotMatch(text, /\/Users\/|localhost:|127\.0\.0\.1/, f);
    assert.doesNotMatch(text, /[\w.+-]+@(gmail|outlook|hotmail|icloud|yahoo)\./i, f);
  }
});

// The shape of a word file: its keys, all the way down. Lists have to be as long in both languages.
const shape = (v) => (Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, shape(v[k])])) : typeof v);
test('English and Thai have the same words to fill in', () => {
  const [en, th] = ['en', 'th'].map((l) => readdirSync(join(root, 'src/content', l)).filter((f) => f.endsWith('.json')).sort());
  assert.deepEqual(th, en);
  for (const f of en) assert.deepEqual(shape(JSON.parse(read(`src/content/th/${f}`))), shape(JSON.parse(read(`src/content/en/${f}`))), f);
});

test('every download is there and not empty', () => {
  const linked = new Set(Object.values(html).flatMap((t) => values(t, /\shref="(\/files\/[^"#]+)"/g)));
  assert.ok(linked.size > 5);
  for (const f of linked) assert.ok(readFileSync(join(dist, decodeURIComponent(f))).length > 50, f);
  for (const f of all.filter((f) => f.endsWith('.zip'))) assert.equal(readFileSync(join(dist, f)).subarray(0, 2).toString(), 'PK', f);
});

// Colors: the site, the three downloads, and what the words promise about contrast
const themes = ['black', 'orange', 'blue'];
const sheet = (path) => {
  const out = Object.fromEntries(themes.map((t) => [t, {}]));
  for (const [, who, body] of read(path).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) for (const t of themes) {
    if (!who.includes(`[data-theme="${t}"]`) && !who.includes(':root')) continue;
    for (const [, name, value] of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) out[t][name] = value.trim();
  }
  return out;
};
const color = (set, name) => { let v = set[name]; for (let i = 0; i < 5 && /^var\(/.test(v); i++) v = set[v.match(/--([\w-]+)/)[1]]; return v?.toLowerCase(); };
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('the colors people download are the colors on the site', () => {
  const site = sheet('src/styles/tokens.css'), { tokens } = JSON.parse(read('public/files/tokens.json')).color;
  assert.equal(read('src/downloads/tokens.css'), read('public/files/tokens.css'));
  const css = sheet('public/files/tokens.css');
  for (const t of themes) {
    const json = Object.fromEntries(tokens.map((k) => { const v = typeof k.value === 'string' ? k.value : k.value[t]; return [k.name, v.replace(/^\{(.+)\}$/, 'var(--$1)')]; }));
    for (const { name } of tokens) {
      if (!/^#[\da-f]{6}$/.test(color(site[t], name) ?? '')) continue;
      assert.equal(color(css[t], name), color(site[t], name), `${name} on ${t}, tokens.css`);
      assert.equal(color(json, name), color(site[t], name), `${name} on ${t}, tokens.json`);
    }
  }
});

test('text colors reach 4.5 to 1', () => {
  const site = sheet('src/styles/tokens.css');
  for (const t of themes) for (const [text, ground] of [['ink', 'ground'], ['ink-muted', 'ground'], ['on-inverse', 'inverse'], ['on-inverse-muted', 'inverse'], ['on-accent', 'accent'], ['black', 'acid'], ['black', 'hazard'], ['black', 'alarm'], ['paper', 'cobalt']]) {
    const r = contrast(color(site[t], text), color(site[t], ground));
    assert.ok(r >= 4.5, `${text} on ${ground}, ${t}: ${r.toFixed(2)}`);
  }
});

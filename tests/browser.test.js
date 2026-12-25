// The site in a real Chrome: every page on two screens, the bar on every shape of screen, and the things people press.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { browser, dist, serve, sleep } from './chrome.js';

let site, chrome;
before(async () => { [site, chrome] = await Promise.all([serve(), browser()]); });
after(async () => { site?.close(); await chrome?.close(); });

// Opens a page, hands it over, and always closes it
const on = async (path, options, work) => {
  const p = await chrome.page(options);
  try { await p.open(site.url + path); return await work(p); } finally { await p.close(); }
};
const phone = { width: 390, height: 844, phone: true };
const paths = readdirSync(dist, { recursive: true }).map(String).filter((f) => f.endsWith('.html') && !f.endsWith('404.html'))
  .map((f) => `/${f.replace(/\.html$/, '').replace(/^index$/, '')}`);

// Runs in the page: text that is too faint, controls without a name, ids used twice, and how far it goes sideways
const look = () => {
  const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const px = (c) => { g.clearRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const light = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const mix = (under, c) => under.map((v, i) => v * (1 - c[3]) + c[i] * c[3]);
  const ground = (e) => { const all = []; for (let p = e; p; p = p.parentElement) { const c = px(getComputedStyle(p).backgroundColor); if (c[3]) all.unshift(c); if (c[3] > 0.99) break; } return all.reduce(mix, [0, 0, 0]); };
  const faint = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('.in, .stage, svg, [hidden]') || !e.getClientRects().length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const s = getComputedStyle(e), under = ground(e), [a, b] = [light(mix(under, px(s.color))), light(under)].sort((x, y) => y - x), size = parseFloat(s.fontSize);
    if ((a + 0.05) / (b + 0.05) < (size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5)) faint.push(`${e.tagName}.${e.className} ${e.textContent.trim().slice(0, 30)}`);
  }
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  return {
    faint,
    unnamed: [...document.querySelectorAll('a[href], button')].filter((e) => e.getClientRects().length && !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent.trim() || e.title)).map((e) => e.outerHTML.slice(0, 90)),
    twice: ids.filter((id, i) => ids.indexOf(id) !== i),
    sideways: document.documentElement.scrollWidth - innerWidth,
  };
};
for (const [name, options] of [['desktop', { width: 1440, height: 900 }], ['phone', phone]]) {
  test(`every page on a ${name}: no errors, nothing too wide, too faint or without a name`, async () => {
    const left = [...paths];
    await Promise.all([1, 2].map(async () => {
      for (let path; (path = left.shift()) !== undefined;) await on(path, options, async (p) => {
        assert.deepEqual(await p.run(look), { faint: [], unnamed: [], twice: [], sideways: 0 }, path);
        assert.deepEqual(p.errors, [], path);
        assert.deepEqual(p.asked.filter((u) => !u.startsWith(site.url) && !/^(data|blob):/.test(u)), [], `${path} asks another address`);
      });
    }));
  });
}

const bar = () => { const r = document.querySelector('body > .ct-appbar').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom) }; };
test('the bar stands on the right on nearly square screens, and lies at the bottom on the rest', async () => {
  for (const [width, height, upright] of [[669, 850, true], [690, 829, true], [841, 701, true], [585, 700, true], [768, 1024, true], [390, 844, false], [320, 568, false], [525, 1000, false], [874, 402, false]]) {
    await on('/logo', { width, height, phone: true }, async (p) => {
      const b = await p.run(bar), at = `${width} by ${height}: ${JSON.stringify(b)}`;
      assert.equal(b.h > b.w, upright, at);
      assert.ok(b.x >= 0 && b.right >= 0 && b.y >= 0 && b.bottom >= 0, at);
      if (!upright) return;
      const under = await p.run(() => { const edge = document.querySelector('body > .ct-appbar').getBoundingClientRect().left; return [...document.querySelectorAll('main :is(h1, h2, h3, p, li, button)')].filter((e) => !e.closest('.in, .scroll, .live, [hidden]') && e.getBoundingClientRect().width && e.getBoundingClientRect().right > edge + 1).map((e) => e.textContent.trim().slice(0, 30)); });
      assert.deepEqual(under, [], `${at} covers text`);
    });
  }
});

test('the bar and the text stay clear of a phone\'s island and home line', async () => {
  for (const [width, height, insets] of [[402, 874, { top: 0, right: 0, bottom: 34, left: 0 }], [874, 402, { top: 0, right: 62, bottom: 20, left: 62 }], [956, 440, { top: 0, right: 62, bottom: 20, left: 62 }]]) {
    await on('/logo', { width, height, phone: true, insets }, async (p) => {
      const hidden = await p.run((l, r) => [...document.querySelectorAll('main :is(h1, h2, h3, p, li, button), .side a, body > .ct-appbar a')].filter((e) => { const b = e.getBoundingClientRect(); return !e.closest('.in, .scroll, .live, [hidden]') && b.width && (b.left < l - 1 || b.right > innerWidth - r + 1); }).map((e) => e.textContent.trim().slice(0, 30)), insets.left, insets.right);
      assert.deepEqual(hidden, [], `${width} by ${height}`);
      const orange = await p.run(() => innerWidth - document.querySelector('.hero').getBoundingClientRect().right);
      assert.equal(Math.round(orange), 0, 'the color still runs to the edge');
    });
  }
});

// Safari on the folded iPhone Duo gives the page 382 of 466 points and draws whatever is wider in the strip beside it.
// Not as a `phone`: Chrome's zooms out to fit the wide color, and Safari doesn't.
// Chrome only copies the numbers, so this checks our side of it. How Safari draws it has to be seen on the phone.
test('folded iPhone Duo: the bar stands in the strip and stays there while the page scrolls', async () => {
  const agent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1';
  await on('/logo', { width: 382, height: 580, screen: [466, 678], agent }, async (p) => {
    assert.equal(await p.run(() => document.documentElement.classList.contains('strip')), true);
    for (const y of [0, 700, 5000, 1e6]) {
      await p.run((to) => { scrollTo({ top: to, behavior: 'instant' }); return new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); }).then(() => 1); }, y);
      const b = await p.run(bar);
      assert.deepEqual([b.x, b.w, b.h], [388, 60, 156], `at ${y}`);
      assert.ok(Math.abs(b.y - 334) <= 1, `at ${y} the bar is at ${b.y}`);
    }
    await p.run(() => scrollTo(60, 900));
    await p.until(() => scrollX === 0);
    // Safari hands a tap in the strip to <html>, with the right place
    const tap = (y) => p.run((at) => { document.documentElement.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: 418, clientY: at })); }, y);
    await tap(412);
    await p.until(() => !document.querySelector('body > .chapters').hidden);
    await tap(412);
    await p.until(() => document.querySelector('body > .chapters').hidden);
    await tap(460);
    await p.until(() => location.pathname === '/th/logo' && document.documentElement.lang === 'th');
    await tap(364);
    await p.until(() => location.pathname === '/th');
  });
  await on('/logo', { width: 382, height: 580, screen: [466, 678], phone: true, agent: agent.replace('Version', 'CriOS') }, async (p) => assert.equal(await p.run(() => document.documentElement.classList.contains('strip')), false, 'other browsers keep the bar at the bottom'));
});

test('the bar shrinks to icons on the way down and comes back on the way up', () => on('/story', phone, async (p) => {
  const full = (await p.run(bar)).w;
  for (let y = 0; y <= 900; y += 150) { await p.run((to) => scrollTo({ top: to, behavior: 'instant' }), y); await sleep(40); }
  await p.until(() => document.documentElement.classList.contains('reading'));
  await p.until((w) => document.querySelector('body > .ct-appbar').offsetWidth < w - 50, full);
  for (let y = 900; y >= 500; y -= 100) { await p.run((to) => scrollTo({ top: to, behavior: 'instant' }), y); await sleep(40); }
  await p.until((w) => Math.abs(document.querySelector('body > .ct-appbar').offsetWidth - w) < 1, full);
}));

const tab = 'body > .ct-appbar a[href$="#contents"]';
test('Chapters opens a list, Escape closes it, and a chapter opens without loading the page again', () => on('/story', phone, async (p) => {
  const open = () => document.querySelector('body > .chapters').hidden === false;
  await p.run((s) => { window.kept = true; document.querySelector(s).click(); }, tab);
  await p.until(open);
  assert.equal(await p.run(() => document.querySelectorAll('body > .chapters a').length), 12);
  assert.equal(await p.run(() => document.querySelector('body > .chapters [aria-current]').getAttribute('href')), '/story');
  await p.press('Escape');
  await p.until(() => document.querySelector('body > .chapters').hidden);
  await p.run((s) => { document.querySelector(s).click(); document.querySelector('body > .chapters a[href="/type"]').click(); }, tab);
  await p.until(() => location.pathname === '/type' && document.querySelector('article.view').id === 'type');
  assert.deepEqual(await p.run(() => [window.kept, document.title, document.querySelector('body > .chapters').hidden, scrollY]), [true, 'Type - Crew-T Brand Guideline', true, 0]);
  await p.run(() => history.back());
  await p.until(() => location.pathname === '/story' && document.querySelector('article.view').id === 'story');
  assert.deepEqual(p.errors, []);
}));

test('a new chapter plays its opener after the blocks have dropped away, not behind them', () => on('/story', { motion: true }, async (p) => {
  await p.press('Escape'); // skips the film, so the click comes while the first load's own timer still runs
  await p.until(() => !document.querySelector('#film'));
  await p.run(() => {
    window.log = [];
    const watch = () => {
      const art = document.querySelector('#color .hero .in');
      if (art) window.log.push({ blocks: !!document.querySelector('.cutter'), shown: getComputedStyle(art).visibility === 'visible', moving: art.getAnimations({ subtree: true }).length > 0 });
      requestAnimationFrame(watch);
    };
    watch();
    document.querySelector('.side a[href="/color"]').click();
  });
  await p.until(() => window.log.some((f) => f.moving) && !window.log.at(-1).moving);
  const log = await p.run(() => window.log);
  assert.ok(log.some((f) => f.blocks), 'the blocks were there');
  assert.deepEqual(log.filter((f) => f.blocks && (f.shown || f.moving)), [], 'nothing plays behind the blocks');
  assert.ok(log.at(-1).shown, 'the drawing is there at the end');
  assert.deepEqual(p.errors, []);
}));

test('arriving and refreshing: the opener plays after the film is gone, not behind it', () => on('/color', { motion: true }, async (p) => {
  const watch = `window.log = []; const watch = () => {
    const art = document.querySelector('#color .hero .in'), film = document.querySelector('#film');
    if (art) window.log.push({ film: !!film?.children.length, shown: getComputedStyle(art).visibility === 'visible', moving: art.getAnimations({ subtree: true }).length > 0 });
    requestAnimationFrame(watch);
  }; watch();`;
  await p.call('Page.addScriptToEvaluateOnNewDocument', { source: watch });
  for (const how of ['arriving', 'refreshing']) {
    if (how === 'arriving') await p.open(`${site.url}/color`); else { await p.run(() => { window.old = true; }); await p.call('Page.reload'); await p.until(() => !window.old && document.readyState === 'complete'); }
    await p.until(() => window.log.some((f) => f.moving) && !window.log.at(-1).moving);
    const log = await p.run(() => window.log), wiped = log.findLastIndex((f) => f.film);
    assert.ok(wiped > 0, `${how}: the film was there`);
    assert.deepEqual(log.filter((f) => f.film && f.moving), [], `${how}: nothing plays behind the film`);
    assert.equal(log[wiped].shown, false, `${how}: the finished drawing doesn't show first`);
    assert.ok(log.at(-1).shown, `${how}: the drawing is there at the end`);
  }
  assert.deepEqual(p.errors, []);
}));

test('the globe switches language on the same chapter, there and back, and is remembered', () => on('/color', phone, async (p) => {
  for (const [path, lang] of [['/th/color', 'th'], ['/color', 'en']]) {
    await p.run(() => document.querySelector('body > .ct-appbar .globe').click());
    await p.until((to, l) => location.pathname === to && document.documentElement.lang === l, path, lang);
    assert.equal(await p.run(() => localStorage.getItem('lang')), lang);
  }
}));

test('a missing page says so in the language of its address', async () => {
  for (const [path, lang] of [['/nothing', 'en'], ['/th/nothing', 'th']]) {
    const answer = await fetch(site.url + path);
    assert.equal(answer.status, 404);
    assert.match(await answer.text(), new RegExp(`<html[^>]* lang="${lang}"`));
  }
});

test('colors copy with the mouse and with Enter', () => on('/color', {}, async (p) => {
  await p.run(() => { window.copied = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied.push(t); } } }); });
  const value = await p.run(() => { const e = document.querySelector('[role="button"][data-copy]:not(button)'); e.click(); return e.dataset.copy; });
  await p.run(() => document.querySelector('[role="button"][data-copy]:not(button)').focus());
  await p.press('Enter');
  await p.until(() => window.copied.length === 2);
  assert.deepEqual(await p.run(() => window.copied), [value, value]);
}));

test('components work: tabs, table search and sorting, dialog', () => on('/components', {}, async (p) => {
  const r = await p.run(async () => {
    const $ = (n, s, k = 0) => [...document.querySelectorAll(`#components-${n} .in ${s}`)][k], wait = (ms) => new Promise((f) => setTimeout(f, ms));
    const rows = () => [...document.querySelectorAll('#components-12 .in tbody tr:not(.shut)')].map((t) => t.cells[0].textContent).join();
    $(1, '.ct-tabs button', 1).click();
    const tab = $(1, '.ct-tabs button', 1).getAttribute('aria-current'), first = rows();
    $(12, '.sort', 1).click();
    const sorted = rows(), search = $(12, 'input');
    search.value = 'danger'; search.dispatchEvent(new Event('input', { bubbles: true }));
    const found = rows();
    $(13, '.ct-dialog button', 1).click();
    await wait(500);
    const shut = $(13, '.ct-dialog').classList.contains('shut');
    $(13, '.ask').click();
    await wait(400);
    return { tab: tab !== null && tab !== 'false', sorts: sorted !== first && sorted.length === first.length, finds: found.length > 0 && found.length < first.length, shut, back: !$(13, '.ct-dialog').classList.contains('shut') };
  });
  assert.deepEqual(r, { tab: true, sorts: true, finds: true, shut: true, back: true });
}));

test('the dots tool says when the dots run together or the picture fades', () => on('/graphics', {}, async (p) => {
  await p.until(() => document.querySelector('[data-demo="dots"] [data-st]')?.textContent === 'OK');
  for (const [dot, contrast, state] of [[12, 140, 'CHECK'], [20, 250, 'CHECK'], [20, 50, 'CHECK'], [12, 100, 'OK'], [20, 130, 'OK']]) {
    const said = await p.run((d, c) => {
      const box = document.querySelector('[data-demo="dots"]');
      for (const [k, v] of [['dot', d], ['con', c]]) { const i = box.querySelector(`[data-k="${k}"]`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }
      return box.querySelector('[data-st]').textContent;
    }, dot, contrast);
    assert.equal(said, state, `${dot}px at ${contrast}%`);
  }
}));

test('8.6: on the smallest phones a stamp never covers the words beside it', async () => {
  await on('/components', { ...phone, width: 320 }, async (p) => {
    const covered = await p.run(() => [...document.querySelectorAll('#components-6 .ct-list > :has(> .ct-stamp)')].map((row) => {
      const words = document.createRange(), stamp = row.querySelector('.ct-stamp').getBoundingClientRect();
      words.selectNodeContents(row.querySelector('p'));
      return [...words.getClientRects()].some((w) => w.right > stamp.left && w.left < stamp.right && w.bottom > stamp.top && w.top < stamp.bottom);
    }));
    assert.deepEqual(covered, [false, false, false]); // two in the drawing, one in the part people copy
  });
});

test('5.1: every size and layout fits its frame, and a story keeps clear of the app\'s buttons', async () => {
  for (const [path, options] of [['/layout', {}], ['/th/layout', phone]]) await on(path, options, async (p) => {
    await p.until(() => document.querySelector('[data-demo="pages"] [data-say]')?.textContent);
    for (const size of ['slide', 'page', 'tile', 'story']) {
      const r = await p.run((a) => {
        const box = document.querySelector('[data-demo="pages"]');
        box.querySelector(`[data-v="${a}"]`).click();
        const frames = [...box.querySelectorAll('.pg')], wrong = [];
        for (const f of frames) for (const e of f.querySelectorAll('[data-b]:not(.off)')) {
          const o = f.getBoundingClientRect(), i = e.getBoundingClientRect(), name = `${f.dataset.page} ${e.dataset.b}`;
          if (i.left < o.left - 1 || i.right > o.right + 1 || i.top < o.top - 1 || i.bottom > o.bottom + 1 || e.scrollWidth > e.clientWidth + 1) wrong.push(`${name} doesn't fit`);
          if (a === 'story' && e.matches('.tx') && i.top - o.top < (o.height * 264) / 1920 - 1) wrong.push(`${name} is under the buttons`);
        }
        return { frames: frames.length, wrong, state: box.querySelector('[data-st]').textContent };
      }, size);
      assert.deepEqual(r, { frames: 4, wrong: [], state: size === 'tile' ? 'CHECK' : 'OK' }, `${path} ${size}`);
    }
  });
});

test('the film plays for people who like motion, and never for people who don\'t', async () => {
  await on('/motion', {}, async (p) => {
    assert.deepEqual(await p.run(() => [document.querySelector('#film')?.children.length ?? 0, document.documentElement.classList.contains('entering'), document.getAnimations().filter((a) => a.playState === 'running').length]), [0, false, 0]);
  });
  await on('/story', { motion: true }, async (p) => {
    await p.until(() => document.querySelector('#film')?.children.length > 0);
    await p.until(() => !document.documentElement.classList.contains('entering') && !document.querySelector('#film')?.children.length);
    assert.equal(await p.run(() => getComputedStyle(document.querySelector('h1')).visibility), 'visible');
    assert.deepEqual(p.errors, []);
  });
});

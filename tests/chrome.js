// Serves dist/ and drives Chrome over its own debugging protocol, so the tests need no extra package.
// Set CHROME to use another browser than the ones looked for here.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };

// The same addresses as on Cloudflare: /logo is logo.html, and a missing page gets the nearest 404.html
export const serve = () => new Promise((done) => {
  const server = createServer(async (ask, answer) => {
    let path = normalize(decodeURIComponent(new URL(ask.url, 'http://x').pathname)).replace(/\/$/, '') || '/index';
    if (!extname(path)) path += '.html';
    let status = 200, file = path;
    if (!existsSync(join(dist, path))) { status = 404; file = path.startsWith('/th/') ? '/th/404.html' : '/404.html'; }
    answer.writeHead(status, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    answer.end(await readFile(join(dist, file)));
  });
  server.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } }));
});

const find = () => {
  const cache = [join(homedir(), 'Library/Caches/ms-playwright'), join(homedir(), '.cache/ms-playwright')].filter(existsSync)
    .flatMap((d) => readdirSync(d).filter((n) => n.startsWith('chromium_headless_shell')).flatMap((n) => readdirSync(join(d, n)).map((m) => join(d, n, m, 'chrome-headless-shell'))));
  const found = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', ...cache].find((p) => p && existsSync(p));
  if (!found) throw new Error('No Chrome found. Install Google Chrome, or set CHROME to the path of one.');
  return found;
};

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const browser = async () => {
  const profile = mkdtempSync(join(tmpdir(), 'crew-t-'));
  // On GitHub the machine is thrown away afterwards, and Chrome's own sandbox isn't always allowed there
  const app = spawn(find(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--hide-scrollbars', '--no-first-run', ...(process.env.CI ? ['--no-sandbox'] : []), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((done, fail) => {
    let said = '';
    app.stderr.on('data', (d) => { said += d; const m = said.match(/ws:\/\/\S+/); if (m) done(m[0]); });
    app.on('exit', () => fail(new Error(`Chrome didn't start: ${said.slice(0, 500)}`)));
  });
  const socket = new WebSocket(address), waiting = new Map(), listeners = new Set();
  await new Promise((r) => { socket.onopen = r; });
  let last = 0;
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (!m.id) return listeners.forEach((f) => f(m));
    const [done, fail] = waiting.get(m.id);
    waiting.delete(m.id);
    m.error ? fail(new Error(m.error.message)) : done(m.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => { waiting.set(++last, [done, fail]); socket.send(JSON.stringify({ id: last, method, params, sessionId })); });

  const page = async ({ width = 1440, height = 900, screen = [width, height], phone = false, motion = false, agent, insets } = {}) => {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    const errors = [], asked = [];
    let loaded = () => {};
    const listen = (m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Page.loadEventFired') loaded();
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method === 'Network.requestWillBeSent') asked.push(m.params.request.url);
      if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) errors.push(`${m.params.response.status} ${m.params.response.url}`);
    };
    listeners.add(listen);
    await Promise.all(['Page', 'Runtime', 'Network'].map((d) => call(`${d}.enable`)));
    if (agent) await call('Emulation.setUserAgentOverride', { userAgent: agent });
    await call('Emulation.setDeviceMetricsOverride', { width, height, screenWidth: screen[0], screenHeight: screen[1], deviceScaleFactor: 1, mobile: phone });
    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: motion ? 'no-preference' : 'reduce' }] });
    if (insets) await call('Emulation.setSafeAreaInsetsOverride', { insets });
    const run = async (work, ...args) => {
      const r = await call('Runtime.evaluate', { expression: `(${work})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    return {
      errors, asked, call, run,
      open: async (url) => { const ready = new Promise((r) => { loaded = r; }); await call('Page.navigate', { url }); await ready; await run(() => document.fonts.ready.then(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => r())); }))); },
      // Asks again until the answer is true, so a slow computer isn't a failure
      until: async (work, ...args) => { for (let i = 0; i < 100; i++) { if (await run(work, ...args)) return; await sleep(50); } throw new Error(`Never happened: ${work}`); },
      press: async (key) => { for (const type of ['keyDown', 'keyUp']) await call('Input.dispatchKeyEvent', { type, key, code: key }); },
      close: () => { listeners.delete(listen); return send('Target.closeTarget', { targetId }); },
    };
  };
  const close = async () => { const end = new Promise((r) => { app.once('exit', r); }); app.kill(); await end; rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); };
  return { page, close };
};

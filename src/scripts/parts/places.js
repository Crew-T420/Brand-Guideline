// Buttons, tabs, bars, rails and rows: the parts that take you somewhere
import { all, press, redraw, word } from './tools.js';

const pick = (buttons, b) => buttons.forEach((x) => (x === b ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
const move = (buttons, b) => { const same = b.hasAttribute('aria-current'); pick(buttons, b); if (!same) redraw(b); };

// The app: the tab bar, the top bar over it and the page between them move together
const app = (bar) => {
  const box = bar.parentElement, nav = box.querySelector(':scope > .ct-appbar'), tabs = nav ? all(nav, 'button') : [];
  const title = bar.querySelector('b'), [first, last] = all(bar, 'button');
  const start = tabs.findIndex((b) => b.hasAttribute('aria-current')), home = title.textContent, been = [];
  let at = start;
  const go = (n, back) => { // a tab, or -1 for what the right button opens
    if (n === at) return;
    if (!back) been.push(at);
    at = n;
    pick(tabs, tabs[n]);
    title.textContent = n === start ? home : n < 0 ? last.getAttribute('aria-label') : word(tabs[n]);
    if (tabs[n]?.querySelector('.ct-badge')) all(box, '.ct-badge').forEach((b) => b.remove());
    redraw(title);
    if (tabs[n]) redraw(tabs[n]);
    all(box, '.ct-skeleton').forEach(redraw);
  };
  tabs.forEach((b, n) => press(b, () => go(n)));
  const bell = last.querySelector('.ct-badge');
  if (!nav) { // the top bar by itself
    let open = false;
    press(last, () => { if (bell) return bell.remove(); if (!open) { open = true; title.textContent = last.getAttribute('aria-label'); redraw(title); } });
    press(first, () => { if (open) { open = false; title.textContent = home; } redraw(title); });
    return;
  }
  press(last, () => go(bell ? tabs.length - 1 : -1));
  if (!bell) return press(first, () => go(been.length ? been.pop() : 0, true));
  const menu = document.createElement('ul');
  menu.className = 'ct-menu bar-menu';
  menu.hidden = true;
  bar.append(menu);
  const show = (on) => { menu.hidden = !on; first.setAttribute('aria-expanded', on); };
  menu.append(...tabs.map((b, n) => {
    const li = document.createElement('li');
    li.textContent = word(b);
    press(li, () => { show(false); go(n); first.focus({ preventScroll: true }); });
    return li;
  }));
  show(false);
  press(first, () => { show(menu.hidden); if (!menu.hidden) redraw(menu); });
  bar.addEventListener('keydown', (k) => { if (k.key === 'Escape' && !menu.hidden) { show(false); first.focus({ preventScroll: true }); } });
  bar.addEventListener('focusout', (f) => { if (!bar.contains(f.relatedTarget)) show(false); });
};

export const places = (root) => {
  all(root, '.ct-tabs').forEach((box) => all(box, 'button').forEach((b, _, tabs) => press(b, () => move(tabs, b))));
  all(root, '.ct-topbar:not([data-own])').forEach(app);
  all(root, '.ct-appbar').filter((nav) => !nav.parentElement.querySelector(':scope > .screen') && !nav.parentElement.querySelector(':scope > .ct-topbar')).forEach((nav) => all(nav, 'button').forEach((b, _, tabs) => press(b, () => { move(tabs, b); b.querySelector('.ct-badge')?.remove(); })));
  // A narrow rail and an open one side by side are the same menu
  all(root, '.ct-rail').forEach((rail) => all(rail, 'button').forEach((b, n) => press(b, () => all(rail.parentElement, ':scope > .ct-rail').forEach((r) => {
    const items = all(r, 'button');
    move(items, items[n]);
    if (n === 4) items[n].querySelector('em')?.remove(); // the alerts have been seen
  }))));
  // The large drawing of a button in 8.1
  const large = root.closest('#components-1') && all(root, 'div').find((d) => /border-radius:\s*(999|80|100|88)px/.test(d.getAttribute('style') || '') && !d.children.length);
  if (large) { large.classList.add('large'); press(large, () => redraw(large)); }
};

// A row in a list is picked, and what it says on the right changes
export const rows = (root, turn) => all(root, '.ct-list').forEach((list) => {
  const items = all(list, ':scope > li'), extra = list.dataset;
  list.setAttribute('role', 'group');
  items.forEach((li) => {
    if ('own' in li.dataset) return;
    const input = li.querySelector('input');
    if (input) return li.addEventListener('click', (e) => { if (!e.target.closest('label')) input.click(); });
    press(li, () => {
      items.forEach((x) => (x === li ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')));
      const stamp = li.querySelector('.ct-stamp'), end = li.querySelector('em');
      if (stamp) return turn(stamp);
      if (!end) return;
      const now = end.textContent;
      if (now === '°C' || now === '°F') end.textContent = now === '°C' ? '°F' : '°C';
      else if (extra.on === now || extra.off === now) end.textContent = now === extra.on ? extra.off : extra.on;
    });
  });
});

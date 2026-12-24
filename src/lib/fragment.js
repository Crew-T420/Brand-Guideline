import { href } from '../site.js';

// Drawings are HTML with named slots, {{like-this}}. The words come from the language file.
const files = import.meta.glob('../fragments/*.html', { eager: true, query: '?raw', import: 'default' });
export const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const fragment = (name, section = {}, locale = 'en') => {
  const file = files[`../fragments/${name}.html`];
  if (file === undefined) throw new Error(`No drawing called ${name}`);
  let html = file.replace(/\{\{([\w-]+)\}\}/g, (_, key) => {
    const words = section.slots?.[key];
    if (words === undefined) throw new Error(`${name}: no text for "${key}"`);
    return escape(words);
  });
  // On the Components and Applications pages the drawings work, so they aren't pictures
  if (/^(components|applications)-/.test(name)) html = html.replace('role="img"', 'role="group"').replace('class="in" inert', 'class="in"');
  // Reader mode leaves out the things to try, see Section.astro
  if (name.endsWith('.try')) html = html.replace('class="try', 'class="entry-unrelated try');
  // Links to a section in another chapter
  html = html.replace(/href="#([a-z]+)(-\d+)"/g, (_, id, n) => `href="${name.startsWith(id) ? '' : href(locale, id)}#${id}${n}"`);
  // The "Try it" replies travel with their box, so the scripts hold no text.
  if (section.replies) html = html.replace(/data-demo="\w+"/, (m) => `${m} data-replies="${escape(JSON.stringify(section.replies))}"`);
  return html;
};

// `code` in backticks becomes <code>, **words** become bold
export const inline = (s) => escape(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

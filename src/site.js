// The map of the site: chapter order, menu icons, opener moves, and which sections each chapter has.
// All readable text lives in src/content/<language>/. A chapter exists in a language once its file does.
import structure from './structure.json';

export const site = 'https://designs.crew-t.com';
export const locales = ['en', 'th'];

export const chapters = [
  { id: 'story', icon: 'book-open', move: 'flip' },
  { id: 'logo', icon: 'fingerprint', move: 'line' },
  { id: 'color', icon: 'palette', move: 'cut' },
  { id: 'type', icon: 'type', move: 'flip' },
  { id: 'layout', icon: 'layout-grid', move: 'cut' },
  { id: 'graphics', icon: 'shapes', move: 'fill' },
  { id: 'motion', icon: 'play', move: 'turn' },
  { id: 'components', icon: 'blocks', move: 'fill' },
  { id: 'applications', icon: 'presentation', move: 'cut' },
  { id: 'tools', icon: 'wrench', move: 'cut' },
  { id: 'resources', icon: 'download', move: 'cut' },
  { id: 'license', icon: 'scale', move: 'cut' },
].map((c, i) => ({ ...c, number: i + 1, sections: structure[c.id] ?? [] }));

const files = import.meta.glob('./content/*/*.json', { eager: true, import: 'default' });
export const has = (locale, name) => name === '404' || `./content/${locale}/${name}.json` in files; // the 404 page's words are in site.json
export const text = (locale, name) => {
  const t = files[`./content/${locale}/${name}.json`];
  if (!t) throw new Error(`No ${locale} text for ${name}`);
  return t;
};

// After the numbered chapters come the appendices. Tools is A and Resources is B, so a later one can be C. License goes by its sign.
const signs = { tools: 'A', resources: 'B', license: '©' };
export const label = (c) => signs[c.id] ?? c.number;

// Until a chapter is translated, links to it go to the English page.
export const href = (locale, id = 'home') => {
  const path = [locale !== 'en' && has(locale, id) && locale, id !== 'home' && id].filter(Boolean).join('/');
  return `/${path}`;
};
export const twins = (id) => locales.filter((l) => has(l, id));

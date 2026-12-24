// Every Lucide icon, from the lucide-static package. Only read when the site is built, for the search in 6.1.
// Each one is [name, drawing, search words, older names].
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const home = join(process.cwd(), 'node_modules/lucide-static');
const read = (file) => readFileSync(join(home, file), 'utf8');
const drawing = (name) => read(`icons/${name}.svg`).replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '').replace(/\s+/g, ' ').replace(/> </g, '><').replace(/ \/>/g, '/>').trim();

export const lucide = () => {
  const words = JSON.parse(read('tags.json')), names = Object.keys(words).sort(), known = new Set(names), older = {};
  const byDrawing = new Map(names.map((name) => [drawing(name), name]));
  for (const file of readdirSync(join(home, 'icons'))) {
    const name = file.replace(/\.svg$/, ''), now = known.has(name) ? null : byDrawing.get(drawing(name));
    if (now) (older[now] ??= []).push(name);
  }
  return { license: read('LICENSE'), icons: names.map((name) => [name, drawing(name), words[name], older[name] ?? []]) };
};

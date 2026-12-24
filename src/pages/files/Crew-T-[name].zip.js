// The downloads that hold more than one file. Made when the site is built.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { zip } from '../../lib/zip.js';

const root = process.cwd();
const folder = (path, keep = () => true) => readdirSync(join(root, path)).filter((f) => !f.startsWith('.') && keep(f)).sort().map((f) => [f, readFileSync(join(root, path, f))]);
const file = (path) => [path.split('/').pop(), readFileSync(join(root, path))];

// Each part as a page you can open. The part files are plain HTML, the same ones the Components chapter shows.
const page = (name, html) => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${name}</title>
<link rel="stylesheet" href="../tokens.css"><link rel="stylesheet" href="../bundle.css"></head>
<body data-theme="black" style="padding:24px">
${html}</body>
</html>
`;

const packs = {
  logo: () => folder('public/files/logo'),
  colors: () => [file('public/files/tokens.css'), file('public/files/tokens.json')],
  fonts: () => [...folder('public/fonts'), file('public/files/LICENSES.md')],
  patterns: () => folder('public/files/patterns'),
  motion: () => folder('public/files/motion'),
  components: () => [
    file('src/downloads/tokens.css'), file('src/downloads/bundle.css'), file('public/files/LICENSES.md'),
    ...folder('src/components/parts').map(([f, html]) => [`parts/${f.replace('.astro', '.html')}`, page(f.replace('.astro', ''), html)]),
  ],
};

export const getStaticPaths = () => Object.keys(packs).map((name) => ({ params: { name } }));
export const GET = ({ params }) => new Response(zip(packs[params.name]()), { headers: { 'Content-Type': 'application/zip' } });

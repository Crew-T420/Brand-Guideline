// What the three makers share: sizes, colors, patterns and saving
import { MARK, QUARTER, RING, save } from './shared.js';
export const SIZES = { post: [1080, 1350, 72, 72], story: [1080, 1920, 72, 220], slide: [1920, 1080, 96, 96] }; // width, height, margin, room at the bottom
export const GROUNDS = { black: ['#000000', '#bdbdbd', '#3a3a3a', 'black'], orange: ['#ff3d00', '#000000', '#b32b00', 'orange'], blue: ['#0762c8', '#f5f5f5', '#3f86e0', 'cobalt'] };
export const ACID = '#b0f700';
export const mark = (x, y, size, color) => `<path fill="${color}" fill-rule="evenodd" transform="translate(${x} ${y}) scale(${size / 100})" d="${MARK}"/>`;
export const label = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const svg = (w, h, name, inside, box = `0 0 ${w} ${h}`) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}" role="img" aria-label="${label(name)}">${inside}</svg>`;

// Quarters and rings from edge to edge, standing on the words. One of them is the mark, always whole and straight.
export const dial = (W, H, across, seed, ink, dim) => {
  let s = seed * 9301 + 49297;
  const random = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const k = W / (across * 110 - 10), rows = Math.ceil(H / k / 110), whole = Math.floor((H / k + 10) / 110);
  const row = Math.floor(random() * Math.max(1, whole)), col = 1 + Math.floor(random() * (across - 2));
  let all = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < across; c++) {
    const own = r === row && c === col, angle = Math.floor(random() * 4) * 90, shape = random() < 0.62 ? QUARTER : RING, color = random() < 0.74 ? ink : dim;
    all += `<path fill="${own ? ink : color}" fill-rule="evenodd" transform="translate(${c * 110} ${H / k - 100 - r * 110})${own ? '' : ` rotate(${angle} 50 50)`}" d="${own ? MARK : shape}"/>`;
  }
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W / k} ${H / k}">${all}</svg>`;
};
// The other patterns are the files from Resources, cropped to the space
const files = new Map();
export const pattern = (name, ground) => {
  const url = `/files/patterns/${name}-${GROUNDS[ground][3]}.svg`;
  if (!files.has(url)) files.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }).then((t) => t.replace(/^[^]*?<svg[^>]*>|<\/svg>\s*$/g, '')).catch((e) => { files.delete(url); throw e; }));
  return files.get(url);
};
export const crop = (inside, W, H) => `<svg width="${W}" height="${H}" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${inside}</svg>`;

export const keep = (box, what, name, width) => {
  if (!box.svg) return;
  const blob = new Blob([box.svg], { type: 'image/svg+xml' });
  if (what === 'svg') return save(`${name}.svg`, blob);
  const picture = new Image(), url = URL.createObjectURL(blob);
  picture.onload = () => {
    const c = document.createElement('canvas');
    c.width = width ?? picture.naturalWidth;
    c.height = Math.round((c.width * picture.naturalHeight) / picture.naturalWidth);
    c.getContext('2d').drawImage(picture, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    c.toBlob((b) => save(`${name}.png`, b));
  };
  picture.src = url;
};
// A file name anyone can read, from the words in it
export const named = (words) => `Crew-T ${words.trim().replace(/^Crew-T\s*/, '').replace(/[\\/:*?"<>|]+|\.(?!\d)/g, '').slice(0, 40)}`.trim();

export const $ = (s, r) => r.querySelector(s);
export const $$ = (s, r) => [...r.querySelectorAll(s)];
export const MARK = 'M50 0C50.518 0 51.034 0.008 51.543 0.023C51.957 0.036 52.369 0.053 52.779 0.076C62.028 0.583 70.608 3.603 77.847 8.466L73.888 14.12C67.936 10.15 60.94 7.621 53.4 7.032L53.4 46.5L99.879 46.5C99.959 47.656 100 48.823 100 50C100 50.594 99.99 51.186 99.969 51.776C99.033 78.568 77.02 100 50 100C22.386 100 0 77.614 0 50C0 23.562 20.519 1.917 46.5 0.121C47.657 0.041 48.823 0 50 0ZM46.5 7.04C24.333 8.822 6.9 27.375 6.9 50C6.9 73.803 26.197 93.1 50 93.1C72.659 93.1 91.234 75.614 92.968 53.4L46.5 53.4L46.5 7.04Z';
export const QUARTER = 'M0 0H100A100 100 0 0 1 0 100Z';
export const RING = 'M100 0A100 100 0 0 1 0 100V68A68 68 0 0 0 68 0Z';
// [ground, ink, dim] for black, orange and cobalt
export const INKS = { black: ['#000000', '#bdbdbd', '#5c5c5c'], orange: ['#ff3d00', '#000000', '#8f2200'], blue: ['#0762c8', '#f5f5f5', '#8fbdf0'] };
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const save = (name, blob) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};
export const checked = (el) => $$('input:checked', el).length;
export const again = (e, html) => { e.innerHTML = html; void e.offsetWidth; };
export const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

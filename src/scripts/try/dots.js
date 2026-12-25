// Your photo as dots. It never leaves the browser.
import { $, INKS, save } from './shared.js';
const N = 960;
// A mug to start with, drawn here
const mug = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 480;
  const x = c.getContext('2d'), shade = x.createLinearGradient(110, 0, 340, 0);
  [[0, '#111'], [0.45, '#999'], [0.7, '#444'], [1, '#000']].forEach(([at, color]) => shade.addColorStop(at, color));
  x.fillStyle = '#fff'; x.fillRect(0, 0, 480, 480);
  x.lineWidth = 34; x.strokeStyle = '#333'; x.beginPath(); x.ellipse(345, 255, 62, 78, 0, 0, 7); x.stroke();
  x.fillStyle = shade; x.beginPath(); x.moveTo(110, 130); x.lineTo(345, 130); x.lineTo(345, 360); x.quadraticCurveTo(345, 405, 300, 405); x.lineTo(155, 405); x.quadraticCurveTo(110, 405, 110, 360); x.fill();
  x.fillStyle = '#666'; x.beginPath(); x.ellipse(227, 130, 117, 26, 0, 0, 7); x.fill();
  x.fillStyle = '#111'; x.beginPath(); x.ellipse(227, 132, 100, 18, 0, 0, 7); x.fill();
  return c;
};
export default {
  start(box) { box.picture = mug(); box.sample = true; },
  draw({ el, say, picture, sample }, { dot, con, ground }) {
    const x = $('canvas', el).getContext('2d'), step = (dot * N) / 480, n = Math.ceil(N / step), small = document.createElement('canvas');
    small.width = small.height = n;
    const y = small.getContext('2d', { willReadFrequently: true }), w = picture.naturalWidth || picture.width, h = picture.naturalHeight || picture.height, side = Math.min(w, h);
    y.fillStyle = '#fff'; y.fillRect(0, 0, n, n);
    y.imageSmoothingQuality = 'high';
    y.drawImage(picture, (w - side) / 2, (h - side) / 2, side, side, 0, 0, n, n);
    const p = y.getImageData(0, 0, n, n).data, [bg, ink] = INKS[ground];
    x.fillStyle = bg; x.fillRect(0, 0, N, N);
    x.fillStyle = ink === '#f5f5f5' ? '#000000' : ink;
    const sizes = []; // every dot, as a part of the space it has. From 0.5 they touch, at 0.62 they're as good as solid.
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const q = (j * n + i) * 4;
      let a = (0.299 * p[q] + 0.587 * p[q + 1] + 0.114 * p[q + 2]) / 255;
      a = Math.min(1, Math.max(0, ((a - 0.5) * con) / 100 + 0.5));
      // On black the dots are the light parts, except for the mug, which is dark on white
      const r = Math.sqrt(ground === 'black' && !sample ? a : 1 - a) * step * 0.62;
      sizes.push(r / step);
      if (r > 0.6) { x.beginPath(); x.arc((i + 0.5) * step, (j + 0.5) * step, r, 0, 7); x.fill(); }
    }
    if (dot < 12) return ['CHECK', say('small')];
    if (dot > 34) return ['CHECK', say('big')];
    sizes.sort((a, b) => a - b);
    const drawn = sizes.filter((s) => s * step > 0.6), at = (part) => sizes[Math.floor(part * (sizes.length - 1))];
    if (drawn.filter((s) => s > 0.58).length > drawn.length / 3) return ['CHECK', say('merged')];
    return at(0.95) - at(0.05) < 0.3 ? ['CHECK', say('flat')] : ['OK', say('ok')];
  },
  file(box, file) {
    const i = new Image();
    i.onload = () => { box.picture = i; box.sample = false; box.run(); URL.revokeObjectURL(i.src); };
    i.onerror = () => box.stamp('CHECK', box.say('unreadable'));
    i.src = URL.createObjectURL(file);
  },
  act({ el }) { $('canvas', el).toBlob((b) => save('Crew-T halftone.png', b)); },
};

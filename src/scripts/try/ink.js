import { $, contrast } from './shared.js';
const PAIRS = { '#000000': ['#bdbdbd', '#f5f5f5'], '#0762c8': ['#f5f5f5'] };
export default {
  draw({ el, say, replies }, { bg, fg }) {
    const stage = $('.stage', el), names = replies.colors;
    stage.style.background = bg;
    stage.style.color = fg;
    if (bg === fg) return ['DANGER', say('same')];
    const r = contrast(bg, fg), ratio = r.toFixed(1), want = PAIRS[bg] ?? ['#000000'];
    if (want.includes(fg)) return ['OK', say('ok', { fg: names[fg], bgLower: names[bg].toLowerCase(), ratio })];
    if (bg === '#ff3d00' && fg === '#f5f5f5') return ['CHECK', say('avatar')];
    const wantLower = names[want[0]].toLowerCase();
    return r >= 3 ? ['CHECK', say('visible', { ratio, wantLower })] : ['DANGER', say('hard', { ratio, wantLower })];
  },
};

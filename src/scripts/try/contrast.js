import { $, contrast } from './shared.js';
export default {
  draw({ el, say }, { bg, fg }) {
    const stage = $('.stage', el), r = contrast(bg, fg), ratio = r.toFixed(1);
    stage.style.background = bg;
    stage.style.color = fg;
    if (r >= 4.5) return ['OK', say('any', { ratio })];
    return r >= 3 ? ['CHECK', say('large', { ratio })] : ['DANGER', say('no', { ratio })];
  },
};

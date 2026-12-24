import { $ } from './shared.js';
export default {
  draw({ el, say }, { gap, pad }) {
    const cards = $('.gp', el);
    cards.style.gap = `${gap}px`;
    cards.style.setProperty('--p', `${pad}px`);
    if (gap === 8 && pad === 24) return ['OK', say('right')];
    if (gap === 0) return ['DANGER', say('touching')];
    if (gap >= pad) return ['DANGER', say('apart')];
    return ['CHECK', say(gap === 8 ? 'gapRight' : pad === 24 ? 'padRight' : 'close')];
  },
  act({ el }) { $('[data-k=gap]', el).value = 8; $('[data-k=pad]', el).value = 24; return true; },
};

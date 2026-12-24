import { $$, checked } from './shared.js';
export default {
  draw({ el, say }) {
    const n = checked(el);
    $$('.ct-meter i', el).forEach((i, k) => { i.className = k < n ? 'on' : 'off'; });
    if (n === 12) return ['OK', say('all')];
    return n ? ['CHECK', say('some', { n, left: n === 11 ? say('one') : 12 - n })] : ['OFFLINE', say('none')];
  },
};

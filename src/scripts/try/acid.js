import { $$ } from './shared.js';
export default {
  draw({ el, say }) {
    const n = $$('.hund [aria-pressed=true]', el).length;
    if (!n) return ['CHECK', say('none')];
    if (n === 1) return ['OK', say('one')];
    return n < 4 ? ['CHECK', say('few', { n })] : ['DANGER', say('many', { n })];
  },
};

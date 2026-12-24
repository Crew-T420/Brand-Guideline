import { $ } from './shared.js';
export default {
  draw({ el, say }) {
    const off = ['s', 'b', 'f'].filter((k) => !$(`[data-sw=${k}]`, el).checked);
    ['s', 'b', 'f'].forEach((k) => $('.po', el).classList.toggle(`no-${k}`, off.includes(k)));
    $('.stage', el).dataset.theme = off.includes('b') ? 'black' : 'orange';
    if (!off.length) return ['OK', say('all')];
    if (off.length === 3) return ['DANGER', say('none')];
    return ['CHECK', say(off[0]) + (off.length > 1 ? ` ${say('two')}` : '')];
  },
};

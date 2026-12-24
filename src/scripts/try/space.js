import { $ } from './shared.js';
export default {
  draw({ el, say }, { size, gap }) {
    const mark = $('.spb', el), row = $('.sp', el), need = Math.ceil(size / 4);
    mark.style.width = mark.style.height = `${size}px`;
    row.style.gap = `${gap}px`;
    row.style.setProperty('--q', `${size / 4}px`);
    if (size < 16) return ['DANGER', say('tiny', { size })];
    if (gap < need / 2) return ['DANGER', say('tight', { need })];
    if (gap < need) return ['CHECK', say('nearly', { size, need, add: need - gap })];
    return ['OK', say('ok', { need, gap })];
  },
};

import { $$, checked } from './shared.js';
export default {
  draw({ el, say }) {
    const n = checked(el), boxes = $$('input', el);
    if (n === 5) return ['OK', say('all')];
    if (!n) return ['OFFLINE', say('none')];
    if (n === 4 && !boxes[3].checked) return ['DANGER', say('fake')];
    return ['CHECK', say('some', { left: 5 - n })];
  },
};

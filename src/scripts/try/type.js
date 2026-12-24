import { $ } from './shared.js';
// The room for the words, without the 24px on each side
const room = (el) => $('.ty', el).clientWidth - 48;
export default {
  // On a narrow screen it starts at a size that fits. One Expanded letter is 0.869 of the type size.
  start({ el }) {
    const size = $('[data-k=size]', el), line = $('[data-k=line]', el).value;
    size.value = Math.min(size.value, Math.floor(room(el) / (line.length * 0.87)));
  },
  draw({ el, say }, v) {
    const s = $('.ty span', el);
    s.textContent = v.line || '…';
    s.style.cssText = `font-family:"NK57 Monospace${v.w ? ` ${v.w}` : ''}","NK57 Monospace","Anuphan",monospace;font-weight:${v.wt};font-size:${v.size}px`;
    if (s.offsetWidth > room(el)) return ['CHECK', say('over')];
    if (v.size >= 40 && v.w === 'Expanded' && v.wt === '700') return ['OK', say('title')];
    if (v.size < 16 && v.w === 'Expanded') return ['CHECK', say('small')];
    return ['OK', say('ok', { n: v.line.length, width: Math.round(s.offsetWidth) })];
  },
};

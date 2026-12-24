import { $ } from './shared.js';
const SLOP = ['unleash', 'empower', 'revolutionary', 'game-changing', 'seamless', 'reimagine', 'blazing', 'world-class', 'passionate', 'innovative', 'cutting-edge', 'excellence', 'next-generation', 'dynamic'];
export default {
  draw({ el, say }, v) {
    const l = v.line.trim();
    $('[data-line]', el).textContent = l || '…';
    if (!l) return ['OFFLINE', say('empty')];
    const words = SLOP.filter((w) => l.toLowerCase().includes(w));
    if (words.length) return ['DANGER', say('marketing', { words: words.join(', ') })];
    if (/\p{Extended_Pictographic}/u.test(l)) return ['DANGER', say('emoji')];
    if (l.includes('!')) return ['CHECK', say('exclaim')];
    if (/\b(oops|very|really|just|simply|amazing|great|best)\b/i.test(l)) return ['CHECK', say('filler')];
    if (l.split(/\s+/).length > 14) return ['CHECK', say('long')];
    if (/^(it|this) (is|was) /i.test(l)) return ['CHECK', say('start')];
    return ['OK', say(/\d/.test(l) ? 'number' : 'ok')];
  },
};

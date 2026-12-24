import { $ } from './shared.js';
export default {
  draw({ el, say }, v) {
    const l = v.line.trim();
    $('[data-line]', el).textContent = l || '…';
    if (!l) return ['OFFLINE', say('empty')];
    if (l === 'Crew-T') return ['OK', say('right')];
    if (/420/.test(l)) return ['DANGER', say('long')];
    if (!/crew/i.test(l)) return ['DANGER', say('other')];
    if (/crew[–—_]t/i.test(l)) return ['CHECK', say('dash')];
    if (/crew\s+t/i.test(l)) return ['CHECK', say('space')];
    if (/crewt/i.test(l)) return ['CHECK', say('joined')];
    if (/crew-t/i.test(l) && !/Crew-T/.test(l)) return ['CHECK', say(l === l.toUpperCase() ? 'shout' : 'capitals')];
    return ['CHECK', say('extra')];
  },
};

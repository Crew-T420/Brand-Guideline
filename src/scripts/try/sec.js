import { $, escape } from './shared.js';
export default {
  start({ stamp, say }) { stamp('OFFLINE', say('start')); },
  act({ el, say, stamp, replies }, which) {
    const good = which === 'good', stage = $('.stage', el), show = $('.se', el), r = Object.fromEntries(Object.entries(replies).map(([k, v]) => [k, escape(v)]));
    clearTimeout(el.timer);
    stage.dataset.theme = good ? 'orange' : 'black';
    show.innerHTML = good
      ? `<b class="sg">${r.ourLine1}<br>${r.ourLine2}</b>`
      : `<div class="sm"><small>${r.busyEyebrow}</small><strong>${r.busyTitle}</strong><p>${r.busyText}</p><ul><li>${r.busyFact1}</li><li>${r.busyFact2}</li><li>${r.busyFact3}</li></ul><span>${r.busyButton1}</span><span>${r.busyButton2}</span><span>${r.busyButton3}</span></div>`;
    stamp('OFFLINE', say('looking'));
    el.timer = setTimeout(() => {
      stage.dataset.theme = 'black';
      show.innerHTML = `<p>${r.ask}</p>`;
      stamp(good ? 'OK' : 'CHECK', say(which));
    }, 1000);
  },
};

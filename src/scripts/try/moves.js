import { $, $$, MARK, QUARTER, RING, again } from './shared.js';
const tiles = () => `<svg viewBox="0 0 320 210">${[0, 1, 2, 3, 4, 5].map((i) => {
  const col = i % 3, row = Math.floor(i / 3);
  const tile = i === 4
    ? `<path fill="currentColor" fill-rule="evenodd" d="${MARK}"/>`
    : `<g class="ct-turn" style="transform-box:view-box;transform-origin:50px 50px;--i:${col + row}"><path fill="currentColor" d="${i % 2 ? RING : QUARTER}" transform="rotate(${i * 90} 50 50)"/></g>`;
  return `<g transform="translate(${col * 110} ${row * 110})">${tile}</g>`;
}).join('')}</svg>`;
const moves = {
  turn: tiles,
  fill: () => `<b>70%</b><div class="ct-meter ct-fill">${Array.from({ length: 20 }, (_, i) => `<i class="${i < 14 ? 'on' : 'off'}"></i>`).join('')}</div>`,
  flip: () => `<span class="ct-flip">${[...'Crew-T'].map((c, i) => `<i style="--i:${i}">${c}</i>`).join('')}</span>`,
  cut: () => ['left', 'right', 'top', 'bottom', 'left', 'top'].map((side, i) => `<i class="ct-cut ct-cut--${side}" style="--i:${i}"></i>`).join(''),
};
export default {
  start({ el }) { $$('[data-m]', el).forEach((e) => again(e, moves[e.dataset.m]())); },
  act({ el }, move) { again($(`[data-m=${move}]`, el), moves[move]()); },
};

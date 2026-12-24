import { fit } from './fit.js';
import { film } from './film.js';
import { start } from './chapters.js';
import { mount } from './try/index.js';
import { ideas } from './ideas.js';
import { count } from './count.js';
import { icons } from './icons.js';
import { easing } from './easing.js';
import './copy.js';
import { hold } from './bar.js';
import { menu } from './menu.js';
import { components } from './components.js';
import { arrive } from './parts/arrive.js';

addEventListener('resize', fit);
fit();
mount(document);
menu();
icons(document);
components(document);
const playing = film(), play = () => { ideas(document); count(document); easing(document); arrive(document); };
playing ? playing.then(play) : play();
document.fonts.ready.then(fit);
document.fonts.addEventListener('loadingdone', fit);
start((article, again) => { menu(); hold(); fit(); mount(article); ideas(article, again); count(article, again); icons(article); components(article); arrive(article, again); easing(article); }, playing);

// Remember a language picked with the switch
document.addEventListener('click', (e) => {
  const a = e.target.closest('.lang a, .globe');
  if (a) try { localStorage.setItem('lang', a.hreflang); } catch {}
}, true); // before the swap, which turns the globe around

// The Components and Applications pages: every part works, in the drawings and in the live examples.
import { places, rows } from './parts/places.js';
import { fields } from './parts/fields.js';
import { charts } from './parts/charts.js';
import { table } from './parts/table.js';
import { apps, dashboard, phones } from './parts/apps.js';
import { live } from './parts/live.js';
import { answers, buttons, turn } from './parts/answers.js';

export const components = (article) => { article.querySelectorAll('[id^="components-"] .in, [id^="applications-"] .in, .live .stage').forEach((root) => {
  phones(root);
  places(root);
  fields(root);
  charts(root);
  root.querySelectorAll('.ct-table').forEach((t) => dashboard(root, table(t)));
  apps(root);
  answers(root);
  rows(root, turn);
  buttons(root);
});
  live(article);
};

// The ground under a live example
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ground] button');
  if (!b) return;
  b.parentNode.querySelectorAll('[aria-current]').forEach((x) => x.removeAttribute('aria-current'));
  b.setAttribute('aria-current', 'page');
  b.closest('.live').querySelector('.stage').dataset.theme = b.dataset.v;
});

// Click to copy: colors, values, type styles, icons and component code.
const say = document.getElementById('say');
let timer;
const tell = (words) => { say.textContent = words; say.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => say.classList.remove('on'), 2500); };

const copy = async (button, words) => {
  try {
    await navigator.clipboard.writeText(words);
  } catch {
    return tell(say.dataset.blocked.replace('{value}', words.slice(0, 60)));
  }
  const label = button.querySelector('[data-lab]') ?? button, before = label.textContent, done = document.body.dataset.copied;
  if (before === done) return;
  label.textContent = done;
  setTimeout(() => { label.textContent = before; }, 1000);
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('button, [role="button"][data-copy]');
  if (!b) return;
  if (b.dataset.copy) copy(b, b.dataset.copy);
  else if ('code' in b.dataset) copy(b, b.nextElementSibling.textContent);
  else if (b.dataset.icon) copy(b, new XMLSerializer().serializeToString(b.querySelector('svg')).replace(/ (style|aria-hidden)="[^"]*"/g, ''));
});

// Values are text that can be pressed, not <button>s, because a browser's reader mode throws buttons away
document.addEventListener('keydown', (e) => {
  if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat || !e.target.matches?.('[role="button"][data-copy]:not(button)')) return;
  e.preventDefault();
  e.target.click();
});

const select = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const projects = all('.project');
const filters = all('[data-filter]');
const menu = select('.hamburger');
const nav = select('#nav');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '收起导航' : '展开导航');
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', (event) => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
});

const query = select('#query');
const tokens = (s) => s.toLowerCase().replace(/[\s·、，。-]+/gu, '');
const entries = projects.map((card) => [
  card,
  tokens(
    card.querySelector('.place').textContent +
      (card.dataset.keywords || '') +
      card.querySelector('a.scene').pathname,
  ),
]);
const words = (input) => input.value.trim().split(/\s+/u).map(tokens);
function refresh() {
  const kind = filters.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.filter;
  const terms = words(query);
  let count = 0;
  for (const [card, keywords] of entries) {
    card.hidden =
      (kind !== 'all' && card.dataset.kind !== kind) || terms.some((t) => !keywords.includes(t));
    if (!card.hidden) count++;
  }
  select('#count').textContent = String(count).padStart(2, '0');
  select('#empty').hidden = !!count;
  select('#random').disabled = !count;
}
for (const button of filters)
  button.addEventListener('click', () => {
    for (const b of filters) b.setAttribute('aria-pressed', String(b === button));
    refresh();
  });
query.addEventListener('input', refresh);
select('#reset').addEventListener('click', () => {
  query.value = '';
  filters[0].click();
  query.focus();
});
refresh();
select('#random').addEventListener('click', () => {
  const pool = projects.filter((card) => !card.hidden);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  location.assign(pick.querySelector('a.scene').href);
});

const downloads = select('#downloads');
const fileQuery = select('#file-query');
const projectIndex = new Map(
  entries.map(([card, keywords]) => [card.querySelector('[data-id]')?.dataset.id, keywords]),
);
const files = all('[data-asset]').map((file) => [
  file,
  projectIndex.get(file.dataset.asset) || tokens(file.textContent),
]);
function filterFiles() {
  const terms = words(fileQuery);
  let count = 0;
  for (const [file, keywords] of files) {
    file.hidden = terms.some((term) => !keywords.includes(term));
    if (!file.hidden) count++;
  }
  select('#file-count').textContent = count + ' 项';
  select('#file-empty').hidden = count > 0;
  downloads.scrollTop = 0;
}
fileQuery.addEventListener('input', filterFiles);
select('#file-reset').addEventListener('click', () => {
  fileQuery.value = '';
  filterFiles();
  fileQuery.focus();
});

for (const button of all('[data-open]')) {
  button.addEventListener('click', () => {
    const dialog = document.getElementById(button.dataset.open);
    const item = button.dataset.id;
    if (nav.contains(button) && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
    if (dialog === downloads) {
      fileQuery.value = '';
      filterFiles();
      for (const [file] of files) file.classList.toggle('focus', file.dataset.asset === item);
    }
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('.focus')?.focus();
  });
}

for (const dialog of all('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const { top, bottom, left, right } = dialog.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom)
      dialog.close();
  });
}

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
const sceneTokens = (card) =>
  tokens(
    card.querySelector('.place').textContent +
      (card.dataset.keywords || '') +
      card.querySelector('a.scene').pathname,
  );
const entries = projects.map((card) => [card, sceneTokens(card)]);
const words = (input) => input.value.trim().split(/\s+/u).map(tokens);
function refresh() {
  const kind = filters.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.filter;
  const terms = words(query);
  let count = 0;
  for (const [card, keywords] of entries) {
    card.hidden =
      (kind !== 'all' && card.dataset.kind !== kind && card.dataset.theme !== kind) || terms.some((t) => !keywords.includes(t));
    if (!card.hidden) count++;
  }
  select('#count').textContent = String(count).padStart(2, '0');
  select('#empty').hidden = !!count;
  select('#random').disabled = !count;
}
// Shared links remember the collection, never a visitor's search text.
function applyTheme(theme, updateAddress) {
  const active = filters.find((b) => b.dataset.filter === theme) || filters[0];
  for (const b of filters) b.setAttribute('aria-pressed', String(b === active));
  refresh();
  if (!updateAddress || location.protocol === 'file:') return;
  const url = new URL(location.href);
  if (active === filters[0]) url.searchParams.delete('theme');
  else url.searchParams.set('theme', active.dataset.filter);
  url.hash = 'works';
  history.replaceState(history.state, '', url);
}
for (const button of filters) {
  button.addEventListener('click', () => {
    const repeat = button.getAttribute('aria-pressed') === 'true';
    applyTheme(repeat ? 'all' : button.dataset.filter, true);
  });
}
const readTheme = () => applyTheme(new URL(location.href).searchParams.get('theme'), false);
window.addEventListener('popstate', readTheme);
query.addEventListener('input', refresh);
select('#reset').addEventListener('click', () => {
  query.value = '';
  filters[0].click();
  query.focus();
});
readTheme();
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

const routeDialog = select('#routes');
const routeInput = select('#route-query');
const samples = all('.route-samples button');
const openRoutes = select('[data-open="routes"]');
const routeList = select('#route-list');
const routeIndex = [];
const labelDistance = (m) => (m < 1000 ? m + ' m' : (m / 1000).toFixed(2) + ' km');

function make(tag, text, parent) {
  const element = document.createElement(tag);
  if (text !== '') element.textContent = text;
  parent.append(element);
  return element;
}

function routeGroup({ slug, lines }) {
  const card = projects.find((el) => el.querySelector('[data-id]')?.dataset.id === slug);
  if (!card) return;
  const scene = card.querySelector('a.scene');
  const block = make('details', '', routeList);
  const header = make('summary', '', block);
  const image = make('img', '', header);
  image.loading = 'lazy';
  image.alt = '';
  image.src = scene.querySelector('img').src;
  const title = scene.querySelector('h3').textContent;
  const label = make('strong', title, header);
  make('small', scene.querySelector('.place span').textContent.trim(), label);
  const count = make('span', '', header);
  const region = sceneTokens(card);
  const rows = lines.map(([name, view, metres, stops], index) => {
    const url = scene.href + '#' + view + '/walk/' + (index + 1) + '/';
    const row = make('div', '', block);
    row.className = 'line';
    const departure = make('a', name, row);
    departure.href = url + '0';
    make('span', labelDistance(metres) + ' ↗', departure);
    const stopNames = stops.map(([stop]) => tokens(stop));
    const keywords = [region, tokens(name), ...stopNames];
    let list;
    function show(terms) {
      if (!list) {
        list = make('div', '', row);
        list.className = 'stations';
        for (const [stop, d] of stops) {
          const station = make('a', stop, list);
          station.href = url + d;
          station.title = name + ' · ' + labelDistance(d);
          station.setAttribute('aria-label', title + ' · ' + name + ' · ' + stop + ' ' + d + ' m');
        }
      }
      for (let i = 0; i < list.children.length; i++)
        list.children[i].classList.toggle('hit', terms.some((t) => stopNames[i].includes(t)));
    }
    return { row, keywords, show };
  });
  function drawStations() {
    const terms = words(routeInput).filter(Boolean);
    for (const item of rows) if (!item.row.hidden) item.show(terms);
  }
  block.addEventListener('toggle', () => {
    if (block.open) drawStations();
  });
  routeIndex.push({ block, rows, count, drawStations });
}

function findRoutes(quick = '') {
  if (!routeIndex.length) scenicRoutes.forEach(routeGroup);
  const terms = words(routeInput).filter(Boolean);
  let total = 0;
  for (const { block, rows, count, drawStations } of routeIndex) {
    let n = 0;
    for (const { row, keywords } of rows) {
      const routeName = keywords[1];
      const aliases = { '竹筏': /筏/, '索道': /索道|缆车/ };
      const matchingName = aliases[quick]?.test(routeName) ?? routeName.includes(quick);
      row.hidden = quick ? !matchingName :
        !terms.every((term) => keywords.some((key) => key.includes(term)));
      if (!row.hidden) n++;
    }
    block.hidden = !n;
    block.open = !!(n && terms.length);
    if (block.open) drawStations();
    count.textContent = n + ' 条';
    total += n;
  }
  for (const b of samples)
    b.setAttribute('aria-pressed', String(quick === b.textContent));
  select('#route-count').textContent = total + ' 条';
  select('#route-empty').hidden = total > 0;
  routeDialog.scrollTop = 0;
}
if (typeof scenicRoutes !== 'undefined') {
  openRoutes.hidden = false;
  openRoutes.addEventListener('click', () => {
    routeInput.value = '';
    findRoutes();
  });
  routeInput.addEventListener('input', () => findRoutes());
  for (const b of samples) b.addEventListener('click', () => {
    routeInput.value = b.getAttribute('aria-pressed') === 'true' ? '' : b.textContent;
    findRoutes(routeInput.value);
  });
  select('#route-reset').addEventListener('click', () => {
    routeInput.value = '';
    findRoutes();
    routeInput.focus();
  });
}

// Links in the GitHub profile can open the same dialogs as the navigation.
function openLinkedDialog() {
  const link = all('[data-open]').find((button) =>
    !button.hidden && '#' + button.dataset.open === location.hash,
  );
  if (link && !document.getElementById(link.dataset.open).open) link.click();
}
for (const dialog of all('dialog')) {
  dialog.addEventListener('close', () => {
    if (location.hash === '#' + dialog.id) {
      history.replaceState(history.state, '', location.pathname + location.search);
    }
  });
}
window.addEventListener('hashchange', openLinkedDialog);
openLinkedDialog();

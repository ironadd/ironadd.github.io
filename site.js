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

for (const button of filters) {
  button.addEventListener('click', () => {
    const kind = button.dataset.filter;
    for (const b of filters) b.setAttribute('aria-pressed', String(b === button));
    let count = 0;
    for (const card of projects) {
      card.hidden = kind !== 'all' && card.dataset.kind !== kind;
      if (!card.hidden) count++;
    }
    select('#count').textContent = String(count).padStart(2, '0');
  });
}

select('#random').addEventListener('click', () => {
  const pool = projects.filter((card) => !card.hidden);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  location.assign(pick.querySelector('a.scene').href);
});

for (const button of all('[data-open]')) {
  button.addEventListener('click', () => {
    const dialog = document.getElementById(button.dataset.open);
    const item = button.dataset.id;
    if (nav.contains(button) && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
    for (const file of all('[data-asset]')) file.classList.toggle('focus', file.dataset.asset === item);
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
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close();
  });
}

import { setMode, getMode } from './services/settings.js';

const toggle = document.getElementById('appearance');
const root = document.documentElement;
function reflectMode() {
  const dark = root.classList.contains('dark');
  toggle.title = dark ? '切換至淺色模式' : '切換至深色模式';
  toggle.setAttribute('aria-label', toggle.title);
  document.querySelector('meta[name="theme-color"]').content = dark ? '#171715' : '#faf9f6';
  const current = Array.from(document.querySelectorAll('input[name="set-mode"]')).find(el => el.value === getMode());
  if (current) current.checked = true;
}
toggle.addEventListener('click', () => {
  setMode(root.classList.contains('dark') ? 'light' : 'dark');
  reflectMode();
});
new MutationObserver(reflectMode).observe(root,{attributes:true,attributeFilter:['data-mode']});
reflectMode();

const dock = document.createElement('nav');
dock.className = 'native-dock';
dock.setAttribute('aria-label','常用頁面');
for (const route of ['', 'practice', 'study', 'review', 'unknown']) {
  dock.append(document.querySelector('.menu a[href="#/'+route+'"]').cloneNode(true));
}
function markRoute() {
  const route = location.hash.split('?')[0].split('/')[1] || '';
  for (const link of dock.children) {
    link.classList.remove('active');
    if (link.hash === '#/'+route) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
}
document.body.append(dock);
window.addEventListener('hashchange', markRoute);
markRoute();

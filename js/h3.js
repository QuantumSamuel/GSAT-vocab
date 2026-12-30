// Keep the existing router and drawer as the source of page behavior.
const bar = document.querySelector('.h3-nav');
const root = document.documentElement;
function syncAccent() {
  let custom = true;
  try { custom = !!localStorage.getItem('vocab2_accent'); } catch {}
  root.toggleAttribute('data-h3-default', !custom && root.dataset.accent === 'blue');
}
syncAccent();
new MutationObserver(syncAccent).observe(root,{attributes:true,attributeFilter:['data-accent']});
function syncNav() {
  const path = location.hash.split('?')[0] || '#/';
  const current = ['#/study','#/exam','#/typing','#/translate'].includes(path) ? '#/practice' : path;
  for (const a of bar.querySelectorAll('a')) {
    if (a.hash === current) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
}
syncNav();
window.addEventListener('hashchange',syncNav);

(() => {
  const site = document.getElementById('site');
  if (!site) return;
  const menu = site.querySelector('#mobile-nav');
  const button = site.querySelector('.menubtn');
  function toggle(open) {
    if (menu && button) { menu.hidden = !open; button.setAttribute('aria-expanded', String(open)); }
  }
  site.addEventListener('click', event => {
    const action = event.target.closest('a,button');
    if (!action || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (action.matches('.menubtn')) toggle(button.getAttribute('aria-expanded') !== 'true');
    if (action.dataset.anchor) {
      event.preventDefault(); toggle(false);
      const id = action.dataset.anchor;
      location.hash = id;
      if (id === 'top' || id === 'main') window.scrollTo(0,0);
      else document.getElementById(id)?.scrollIntoView();
    }
    if (action.dataset.language) {
      const page = window.KitReader?.getPosition()?.page;
      if (page && window.scrollY > 10) {
        const translated = window.KitReader.translatePage(document.documentElement.lang, page, action.dataset.language);
        action.hash = 'slide-' + translated;
      }
    }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') toggle(false); });
  const align = () => {
    const id = location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  };
  window.addEventListener('hashchange', align);
  if (location.hash) window.addEventListener('load', align, {once:true});
})();

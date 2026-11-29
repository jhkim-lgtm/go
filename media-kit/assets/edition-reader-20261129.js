// Read the latest approved edits while preserving other updates to the public kit.
(() => {
  'use strict';
  const editions = new URL('../../media-kit-editions/releases/', document.currentScript.src);
  const site = document.getElementById('site');
  if (!site) return;
  const applied = new WeakSet();
  let request = 0;
  function patch(main, node) {
    const mode = node.dataset.publicationMode;
    const copy = document.importNode(node, true);
    if (mode === 'typography') {
      const style = main.querySelector('#kit-typography');
      if (style) style.replaceWith(copy);
      else main.append(copy);
      return;
    }
    const page = node.dataset.publicationPage || node.dataset.page;
    const figure = main.querySelector('#slide-' + Number(page));
    if (!figure) return;
    if (mode === 'replaceFigure') figure.replaceWith(copy);
    if (mode === 'after') {
      if (node.dataset.publicationCard === 'rate2027') {
        const showRates = () => {
          const wait = Date.parse('2027-01-01T00:00:00+09:00') - Date.now();
          copy.hidden = wait > 0;
          if (wait > 0) copy.style.setProperty('display','none','important');
          else copy.style.removeProperty('display');
          if (wait > 0) window.setTimeout(showRates, Math.min(wait + 50, 2147483647));
        };
        showRates();
      }
      figure.after(copy);
    }
    if (mode === 'replaceCard') {
      const match = '/' + node.dataset.publicationMatch + '/';
      const previous = [...figure.querySelectorAll('.rv-case')].find(card =>
        [...card.querySelectorAll('a[href]')].some(link => link.href.includes(match)));
      previous?.replaceWith(copy);
    }
  }
  async function read() {
    const main = site.querySelector('main');
    if (!main || applied.has(main)) return;
    const token = ++request;
    const lang = document.documentElement.lang;
    try {
      const pointer = await fetch(new URL('current.json',editions), {cache:'no-cache',signal:AbortSignal.timeout(8000)});
      if (!pointer.ok) return;
      const {id} = await pointer.json();
      if (!/^mk-\d{8}-[0-9a-f]{16}$/.test(id)) return;
      const snapshot = new URL(id+'/'+(lang==='ko'?'':lang+'/'),editions);
      const response = await fetch(snapshot, {
        cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) return;
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (doc.documentElement.lang !== lang || token !== request || site.querySelector('main') !== main) return;
      const active = doc.querySelectorAll('main [data-publication-card], main [data-publication-supplement]');
      const styles = doc.querySelectorAll('head style[data-publication-style]');
      for (const original of doc.querySelectorAll('head link[rel=stylesheet]')) {
        const href = new URL(original.getAttribute('href'), doc.querySelector('base').href).href;
        if (![...document.querySelectorAll('head link[rel=stylesheet]')].some(node => node.href === href)) {
          const sheet = document.createElement('link');
          sheet.rel = 'stylesheet'; sheet.href = href; document.head.append(sheet);
        }
      }
      // Start from the current static edition, before video controls and their
      // event listeners are mounted. It can contain unrelated newer slides.
      const baseline = await fetch(location.pathname, {cache:'no-cache', signal:AbortSignal.timeout(12000)});
      if (!baseline.ok) return;
      const original = new DOMParser().parseFromString(await baseline.text(), 'text/html');
      if (original.documentElement.lang !== lang || token !== request || site.querySelector('main') !== main) return;
      const next = document.importNode(original.querySelector('main'), true);
      const position = window.KitReader?.getPosition();
      const start = window.scrollY < 4;
      for (const node of active) patch(next, node);
      // Only replace sheets imported by this reader. Different languages or
      // later editions can remove an earlier publication-specific style.
      document.head.querySelectorAll('style[data-edition-reader-style]').forEach(style => style.remove());
      for (const source of styles) {
        const style = document.createElement('style');
        style.dataset.editionReaderStyle = source.dataset.publicationStyle;
        style.dataset.publicationStyle = source.dataset.publicationStyle;
        style.textContent = source.textContent;
        document.head.append(style);
      }
      applied.add(next);
      main.replaceWith(next);
      document.documentElement.setAttribute('lang',lang);
      await window.KitReader?.mount(lang);
      if (site.querySelector('main') !== next) return;
      const target = location.hash.slice(1);
      if (target && (start || target === 'slide-' + position?.page)) document.getElementById(target)?.scrollIntoView();
      else if (!start && position) window.KitReader?.goTo(position.page, position.fraction);
      window.dispatchEvent(new Event('kit-publication-mounted'));
    } catch { /* The static edition remains available during a connection failure. */ }
  }
  new MutationObserver(read).observe(site, {childList:true});
  window.addEventListener('pageshow', read);
  read();
})();

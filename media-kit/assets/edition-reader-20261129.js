(() => {
  'use strict';
  const service = 'https://onepercentclub-kit-editions.netlify.app/.netlify/functions/selection';
  const editions = new URL('../../media-kit-editions/variants/', document.currentScript.src);
  const revisionStyles = new URL('style.css', editions).href;
  const root = document.getElementById('site');
  const cache = new Map();
  const changes = new Map();
  const starts = Date.parse('2027-01-01T00:00:00+09:00');
  let chosen = [];
  let requestNumber = 0;
  let drawNumber = 0;
  let sheet;
  let activationTimer;

  async function render() {
    const draw = ++drawNumber;
    const doc = root.querySelector('#deck-host');
    const lang = document.documentElement.lang;
    if (!doc || !['en','ko','ja'].includes(lang)) return;
    const typeSheet = root.querySelector('#kit-typography');
    if (typeSheet?.sheet) typeSheet.sheet.disabled = chosen.includes('restore-type');
    clearTimeout(activationTimer);
    if (chosen.includes('rate2027') && Date.now() < starts) {
      activationTimer = setTimeout(render,Math.min(starts-Date.now()+50,2147483647));
    }
    const active = chosen.filter(key => key !== 'rate2027' || Date.now() >= starts);
    for (const [key, entry] of changes) {
      if (entry.node.isConnected && active.includes(key)) continue;
      if (entry.node.isConnected) {
        if (entry.previous) entry.node.replaceWith(entry.previous);
        else entry.node.remove();
      }
      changes.delete(key);
    }
    if (!active.length) return;
    try {
      if (!cache.has(lang)) {
        cache.set(lang, Promise.all([lang+'.json',lang+'-restore.json',lang+'-extra.json'].map(file => fetch(new URL(file, editions)).then(res => {
          if (!res.ok) throw Error('unavailable');
          return res.json();
        }))).then(groups=>groups.flat()).catch(err=>{cache.delete(lang);throw err}));
      }
      const variants = await cache.get(lang);
      if (draw !== drawNumber || doc !== root.querySelector('#deck-host')) return;
      if (!sheet) {
        sheet = document.createElement('link');
        sheet.rel = 'stylesheet'; sheet.href = revisionStyles; document.head.append(sheet);
        const features = sheet.cloneNode(); features.href = new URL("features.css",editions).href; document.head.append(features);
      }
      for (const v of variants) {
        if (!active.includes(v.key) || changes.has(v.key)) continue;
        const figure = doc.querySelector('#slide-'+Number(v.page));
        if (!figure) continue;
        const template = document.createElement('template');
        template.innerHTML = v.html;
        const node = template.content.firstElementChild;
        if (!node) continue;
        let previous;
        if (v.mode === 'replaceCard') {
          previous = [...figure.querySelectorAll('.rv-case')].find(c=>[...c.querySelectorAll('a[href]')].some(a=>a.href.includes('/'+v.match+'/')));
          if (!previous) continue;
          previous.replaceWith(node);
        } else if (v.mode === 'replaceFigure') {
          previous = figure; figure.replaceWith(node);
        } else if (v.mode === 'after') figure.after(node);
        else continue;
        node.dataset.approvedOption = v.key;
        changes.set(v.key,{node,previous});
      }
    } catch { /* The published edition remains readable if optional content is unavailable. */ }
  }
  async function refresh() {
    const request = ++requestNumber;
    try {
      const result = await fetch(service,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
      if (!result.ok) return;
      const data = await result.json();
      if (request !== requestNumber || !Array.isArray(data.selected)) return;
      chosen = data.selected;
      await render();
    } catch { /* Keep the last confirmed edition in an already-open reader. */ }
  }
  if (!root) return;
  new MutationObserver(render).observe(root,{childList:true});
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();

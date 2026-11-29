/* Delegate to the current slide tree, including when the reader changes language. */
(() => {
  'use strict';
  if (window.eventCasePlayerInstalled || typeof HTMLDialogElement === 'undefined') return;
  window.eventCasePlayerInstalled = true;
  const films = new Set(['3QijQQxcn8s','56dCYUMWhvQ']);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-event-yt]');
    if (!link || !films.has(link.dataset.eventYt) || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.querySelector('dialog.evt-dialog[open]')?.close();
    const dialog = document.createElement('dialog');
    dialog.className = 'evt-dialog';
    dialog.setAttribute('aria-label',link.dataset.filmTitle);
    const toolbar = document.createElement('div');
    toolbar.className = 'evt-toolbar';
    const original = document.createElement('a');
    original.href = link.href;
    original.target = '_blank';
    original.rel = 'noopener noreferrer';
    original.textContent = link.dataset.original+' ↗';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = link.dataset.close;
    const frame = document.createElement('iframe');
    frame.title = link.dataset.filmTitle;
    frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.setAttribute('allowfullscreen','');
    frame.src = 'https://www.youtube-nocookie.com/embed/'+link.dataset.eventYt+'?autoplay=1&playsinline=1&controls=1&rel=0';
    toolbar.append(original,close);
    dialog.append(toolbar,frame);
    document.body.append(dialog);
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog) dialog.close()});
    dialog.addEventListener('close',()=>{
      frame.remove();
      dialog.remove();
      if(link.isConnected) link.focus({preventScroll:true});
    },{once:true});
    dialog.showModal();
    close.focus({preventScroll:true});
  });
})();

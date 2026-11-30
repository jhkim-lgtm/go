(() => {
  const chapters = [...document.querySelectorAll('section.chapter')];
  const menu = document.querySelector('.contents');
  const menuLinks = [...menu.querySelectorAll('a')];
  const languageLinks = [...document.querySelectorAll('.languages a')];
  const lang = document.documentElement.lang;
  let pending = false;

  function updateNavigation() {
    pending = false;
    const line = document.querySelector('.mast').offsetHeight + menu.offsetHeight + 4;
    const chapter = chapters.filter(section => section.getBoundingClientRect().top <= line).pop();
    for (const link of menuLinks) {
      if (chapter && link.hash === '#' + chapter.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    for (const link of languageLinks) link.hash = chapter ? chapter.id : '';
  }
  function scheduleNavigation() {
    if (!pending) { pending = true; requestAnimationFrame(updateNavigation); }
  }
  window.addEventListener('scroll', scheduleNavigation, {passive:true});
  window.addEventListener('pageshow', updateNavigation);
  window.addEventListener('resize', scheduleNavigation);
  window.addEventListener('hashchange', scheduleNavigation);
  if (document.fonts) document.fonts.ready.then(updateNavigation);
  updateNavigation();

  function closeFilm(shell, focus = false) {
    shell.querySelector('iframe')?.remove();
    shell.querySelector('.close-film')?.remove();
    shell.classList.remove('playing');
    if (focus) shell.querySelector('.work-play').focus();
  }
  function stopOtherFilms(current) {
    for (const video of document.querySelectorAll('video')) {
      if (video !== current && !video.paused) video.pause();
    }
    for (const shell of document.querySelectorAll('.yt-shell.playing')) if (shell !== current) closeFilm(shell);
    for (const shell of document.querySelectorAll('.ig-shell')) {
      if (shell !== current && shell.querySelector('iframe')) shell.closest('details').open = false;
    }
  }
  document.addEventListener('play', event => {
    if (!(event.target instanceof HTMLVideoElement)) return;
    stopOtherFilms(event.target);
    event.target.classList.add('is-active');
  }, true);
  for (const shell of document.querySelectorAll('.yt-shell')) {
    shell.querySelector('.work-play').addEventListener('click', () => {
      stopOtherFilms(shell);
      if (shell.classList.contains('playing')) return;
      shell.append(shell.querySelector('template').content.cloneNode(true));
      shell.classList.add('playing');
      const close = document.createElement('button');
      close.type = 'button'; close.className = 'close-film'; close.textContent = document.body.dataset.closeLabel;
      close.addEventListener('click', () => closeFilm(shell,true));
      shell.append(close);
      shell.querySelector('iframe').focus();
    });
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const shell = document.querySelector('.yt-shell.playing');
      if (shell) closeFilm(shell, true);
    }
  });
  document.addEventListener('click', event => {
    const details = event.target.closest('summary')?.parentElement;
    if (!(details instanceof HTMLDetailsElement) || !details.open) return;
    details.querySelectorAll('video').forEach(video => video.pause());
  }, true);
  document.addEventListener('toggle', event => {
    if (!(event.target instanceof HTMLDetailsElement)) return;
    for (const shell of event.target.querySelectorAll('.ig-shell')) {
      if (!event.target.open) shell.querySelector('iframe')?.remove();
      else if (!shell.querySelector('iframe')) {
        stopOtherFilms(shell);
        shell.append(shell.querySelector('template').content.cloneNode(true));
      }
    }
    if (!event.target.open) {
      event.target.querySelectorAll('video').forEach(video => video.pause());
      event.target.querySelectorAll('.yt-shell.playing').forEach(shell => closeFilm(shell));
    }
    scheduleNavigation();
  }, true);
  document.addEventListener('visibilitychange', () => {if (document.hidden) stopOtherFilms(null)});

  async function refreshAudience() {
    const response = await fetch('../../data/audience.json');
    if (!response.ok) return;
    const {asOf,followers} = await response.json();
    const date = document.querySelector('time[data-audience-date]');
    const figures = [...document.querySelectorAll('[data-account-count]')];
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(asOf) || asOf <= date.dateTime ||
        !figures.every(el => Number.isSafeInteger(followers?.[el.dataset.accountCount]) && followers[el.dataset.accountCount] > 0)) return;
    const formatted = new Intl.DateTimeFormat(lang, {year:'numeric',month:lang === 'en'?'short':'long',day:'numeric',timeZone:'UTC'}).format(new Date(asOf+'T00:00:00Z'));
    figures.forEach(el => { el.textContent = followers[el.dataset.accountCount].toLocaleString(lang); });
    date.textContent = formatted;
    date.dateTime = asOf;
  }
  refreshAudience().catch(() => { /* The dated edition is available if the feed is offline. */ });
})();

(() => {
  const area = document.querySelector('main');
  if (!area) return;

  const lang = document.documentElement.lang;
  const newCasesOnly = document.currentScript?.hasAttribute('data-portfolio-only');
  const labels = lang === 'ja'
    ? ['再生', '一時停止', '再生位置', 'ミュート', 'ミュートを解除', '全画面表示', '全画面を終了', '動画を読み込めません。元の投稿からご覧ください。']
    : lang === 'en' ? ['Play','Pause','Seek','Mute','Unmute','Full screen','Exit full screen','The video could not load. Open the original post to watch.']
    : ['재생', '일시정지', '재생 위치', '음소거', '음소거 해제', '전체 화면', '전체 화면 종료', '영상을 불러오지 못했습니다. 원본 게시물에서 볼 수 있습니다.'];
  const glyphs = {
    play: '<path d="M7 3.5v17l13-8.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M6 4h4v16H6zm8 0h4v16h-4z" fill="currentColor" stroke="none"/>',
    volume: '<path d="M3 10h4l5-4v12l-5-4H3zM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',
    muted: '<path d="M3 10h4l5-4v12l-5-4H3zm13-1 5 6m0-6-5 6"/>',
    full: '<path d="M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5"/>',
    exit: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
  };
  const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + glyphs[key] + '</svg>';
  const formatTime = time => Math.floor(time/60) + ':' + String(Math.floor(time%60)).padStart(2,'0');
  const paintButton = (button, key, name) => {
    if (button.dataset.icon !== key) {
      button.innerHTML = icon(key);
      button.dataset.icon = key;
    }
    button.setAttribute('aria-label', name);
    button.title = name;
  };
  const makeButton = () => {
    const button = document.createElement('button');
    button.type = 'button';
    return button;
  };

  const videos = area.querySelectorAll(newCasesOnly ? 'video.pf-video[controls]' : 'video[controls]');
  videos.forEach(video => {
    const player = document.createElement('div');
    player.className = 'compact-film';
    const bar = document.createElement('div');
    bar.className = 'compact-film-bar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', video.getAttribute('aria-label') || labels[0]);
    const play = makeButton(), mute = makeButton(), full = makeButton();
    const seek = document.createElement('input');
    seek.type = 'range';
    seek.min = 0; seek.max = 0; seek.value = 0; seek.step = 1; seek.disabled = true;
    seek.setAttribute('aria-label',labels[2]);
    const elapsed = document.createElement('span');
    elapsed.className = 'compact-film-time';
    const error = document.createElement('span');
    error.className = 'compact-film-error'; error.hidden = true; error.setAttribute('role','status');
    const poster = document.createElement('img');
    poster.className = 'compact-film-poster';
    poster.alt = ''; poster.loading = 'lazy'; poster.decoding = 'async';
    if (video.poster) poster.src = video.poster;
    else poster.hidden = true;
    video.before(player);
    player.append(video, poster, error, bar);
    bar.append(play, seek, elapsed, mute, full);
    video.controls = false;

    const syncTimeline = () => {
      const duration = video.duration;
      const time = video.currentTime || 0;
      const clock = formatTime(time);
      if (Number.isFinite(duration) && duration > 0) {
        seek.max = Math.ceil(duration); seek.disabled = false;
        seek.value = Math.floor(time);
        seek.setAttribute('aria-valuetext',clock+' / '+formatTime(duration));
      }
      elapsed.textContent = clock;
    };
    const syncPlay = () => paintButton(play,video.paused ? 'play' : 'pause',video.paused ? labels[0] : labels[1]);
    const syncMute = () => paintButton(mute,video.muted ? 'muted' : 'volume',video.muted ? labels[4] : labels[3]);
    const showError = () => { error.textContent = labels[7]; error.hidden = false; };
    const togglePlay = () => {
      error.hidden = true;
      if (video.paused) video.play().catch(e => { if(e.name !== 'AbortError') showError(); });
      else video.pause();
    };
    const syncFull = () => {
      const active = document.fullscreenElement === player || player.classList.contains('compact-film-expanded') || video.webkitDisplayingFullscreen;
      paintButton(full, active ? 'exit' : 'full', active ? labels[6] : labels[5]);
    };
    const fallbackFull = () => { player.classList.toggle('compact-film-expanded'); syncFull(); };
    play.addEventListener('click',togglePlay);
    video.addEventListener('click',togglePlay);
    mute.addEventListener('click',() => { video.muted = !video.muted; syncMute(); });
    seek.addEventListener('input',() => {
      if (Number.isFinite(video.duration)) video.currentTime = Math.min(+seek.value,video.duration);
      syncTimeline();
    });
    full.addEventListener('click',async () => {
      if (player.classList.contains('compact-film-expanded')) { fallbackFull(); return; }
      if (document.fullscreenElement === player) { await document.exitFullscreen(); return; }
      if (player.requestFullscreen && document.fullscreenEnabled) {
        try { await player.requestFullscreen(); return; } catch {}
      }
      if (typeof video.webkitEnterFullscreen === 'function') {
        try {video.webkitEnterFullscreen(); return;} catch {}
      }
      fallbackFull();
    });
    player.addEventListener('keydown', e => {
      if (e.key === 'Escape' && player.classList.contains('compact-film-expanded')) {
        fallbackFull(); full.focus();
      }
    });
    document.addEventListener('fullscreenchange',syncFull);
    video.addEventListener('webkitbeginfullscreen',syncFull);
    video.addEventListener('webkitendfullscreen',syncFull);
    video.addEventListener('playing',() => { poster.hidden = true; error.hidden = true; });
    video.addEventListener('error',showError);
    video.addEventListener('volumechange',syncMute);
    for (const event of ['play','pause','ended']) video.addEventListener(event,syncPlay);
    for (const event of ['loadedmetadata','durationchange','timeupdate','seeked']) video.addEventListener(event,syncTimeline);
    syncPlay(); syncMute(); syncFull(); syncTimeline();
  });

  function openLinkedGroup() {
    const group = document.getElementById(location.hash.slice(1));
    if (group?.matches('details.pf-disclosure')) group.open = true;
  }
  openLinkedGroup();
  window.addEventListener('hashchange', openLinkedGroup);
  area.querySelectorAll('details.pf-disclosure').forEach(group => {
    group.addEventListener('toggle', () => {
      if (!group.open) group.querySelectorAll('video').forEach(video => video.pause());
    });
  });
  area.querySelectorAll('.luxury-open').forEach(button => {
    const dialog = document.getElementById(button.getAttribute('aria-controls'));
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const slot = dialog.querySelector('.luxury-frame');
    const labelledBy = dialog.getAttribute('aria-labelledby');
    const title = document.getElementById(labelledBy)?.textContent || button.textContent;
    button.hidden = false;
    button.addEventListener('click', () => {
      area.querySelectorAll('video').forEach(video => video.pause());
      const frame = document.createElement('iframe');
      frame.title = title;
      frame.src = dialog.dataset.embed;
      frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      slot.replaceChildren(frame);
      dialog.showModal();
    });
    dialog.addEventListener('close', () => {
      slot.replaceChildren();
      button.focus({preventScroll: true});
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
  });
  area.addEventListener('play', event => {
    if (!(event.target instanceof HTMLVideoElement)) return;
    area.querySelectorAll('video').forEach(other => {
      if (other !== event.target) other.pause();
    });
  }, true);
})();

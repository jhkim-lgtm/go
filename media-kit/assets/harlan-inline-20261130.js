/* The Harlan film stays in its slide, including after the reader swaps editions. */
(() => {
  'use strict';
  if (window.harlanInlineInstalled) return;
  window.harlanInlineInstalled = true;
  const selector = '#slide-116 .harlan-inline[data-youtube="3QijQQxcn8s"]';
  const words = {
    ko: ['재생', '일시정지', '음소거', '소리 켜기', '전체 화면', '전체 화면 종료', '영상을 불러오는 중…', '재생 버튼을 눌러주세요.', '이 환경에서는 아래 YouTube 링크로 보실 수 있습니다.'],
    en: ['Play', 'Pause', 'Mute', 'Unmute', 'Full screen', 'Exit full screen', 'Loading video…', 'Press play to start.', 'Use the YouTube link below to watch this film.'],
    ja: ['再生', '一時停止', 'ミュート', 'ミュート解除', '全画面', '全画面を終了', '動画を読み込み中…', '再生ボタンを押してください。', '下のYouTubeリンクからご覧いただけます。']
  };
  let current, fullRoot;
  const text = root => words[root.dataset.lang] || words.ko;
  const format = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  const control = (root, name) => root.querySelector('.film-' + name);
  const status = (root, message) => { control(root, 'status').textContent = message; };
  function label(button, value) {
    button.title = value;
    button.setAttribute('aria-label', value);
  }
  function showPlay(root, playing) {
    root.classList.toggle('harlan-playing', playing);
    label(control(root, 'play'), text(root)[playing ? 1 : 0]);
  }
  function showMute(root, muted) {
    root.classList.toggle('harlan-muted', muted);
    control(root, 'mute').setAttribute('aria-pressed', String(muted));
    label(control(root, 'mute'), text(root)[muted ? 3 : 2]);
  }
  function setFull(root, on) {
    root.classList.toggle('harlan-full', on);
    label(control(root, 'full'), text(root)[on ? 5 : 4]);
    fullRoot = on ? root : null;
  }
  function leaveFull(root) {
    if (fullRoot !== root) return;
    if (document.fullscreenElement === root) document.exitFullscreen().catch(() => {});
    if (root.hasAttribute('popover')) {
      root.hidePopover?.();
      root.removeAttribute('popover');
    }
    setFull(root, false);
  }
  async function toggleFull(root) {
    if (fullRoot === root) { leaveFull(root); return; }
    if (fullRoot) leaveFull(fullRoot);
    if (root.requestFullscreen && document.fullscreenEnabled) {
      try { await root.requestFullscreen(); return; } catch {}
    }
    if (!root.isConnected) return;
    /* Popover keeps the iframe attached even on iPhones without element fullscreen. */
    if (root.showPopover) { root.setAttribute('popover', 'manual'); root.showPopover(); }
    setFull(root, true);
  }
  function close(session, focus = false) {
    if (session !== current) return;
    const {root} = session;
    current = null;
    clearInterval(session.poll);
    clearInterval(session.clock);
    clearTimeout(session.deadline);
    session.observer.disconnect();
    session.visibility?.disconnect();
    session.player?.destroy?.();
    session.frame.remove();
    root.querySelector('[data-harlan-play]').hidden = false;
    root.classList.remove('harlan-started');
    control(root, 'close').hidden = true;
    control(root, 'seek').disabled = true;
    control(root, 'seek').value = '0';
    control(root, 'seek').setAttribute('aria-valuetext', '0:00');
    control(root, 'time').textContent = '0:00';
    showPlay(root, false);
    status(root, '');
    leaveFull(root);
    if (focus && root.isConnected) control(root, 'play').focus({preventScroll:true});
  }
  function fail(session) {
    if (session !== current) return;
    close(session);
    status(session.root, text(session.root)[8]);
  }
  function update(session) {
    if (session !== current || !session.ready) return;
    const seek = control(session.root, 'seek');
    const duration = session.player.getDuration() || 0;
    const position = session.player.getCurrentTime() || 0;
    if (!duration) return;
    seek.disabled = false;
    seek.max = String(duration);
    seek.value = String(position);
    control(session.root, 'time').textContent = format(position);
    seek.setAttribute('aria-valuetext', format(position) + ' / ' + format(duration));
  }
  function start(root, keyboard) {
    if (current) close(current);
    document.querySelectorAll('#deck-host video').forEach(v => { if (!v.paused) v.pause(); });
    if (!root.dataset.soundChosen && matchMedia('(pointer:coarse)').matches) showMute(root, true);
    const frame = document.createElement('iframe');
    const query = new URLSearchParams({enablejsapi:'1', origin:location.origin, playsinline:'1', autoplay:'1', controls:'0', rel:'0', hl:root.dataset.lang || 'ko'});
    if (root.classList.contains('harlan-muted')) query.set('mute', '1');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + root.dataset.youtube + '?' + query;
    frame.title = root.dataset.title;
    frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    root.querySelector('[data-harlan-play]').hidden = true;
    root.classList.add('harlan-started');
    control(root, 'screen').append(frame);
    control(root, 'close').hidden = false;
    status(root, text(root)[6]);
    if (keyboard) control(root, 'play').focus({preventScroll:true});
    const session = {root,frame,ready:false};
    current = session;
    showPlay(root, true);
    session.observer = new MutationObserver(() => { if (!root.isConnected) close(session); });
    session.observer.observe(document.body, {subtree:true,childList:true});
    if ('IntersectionObserver' in window) {
      session.visibility = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting && fullRoot !== root) close(session);
      });
      session.visibility.observe(root);
    }
    session.deadline = setTimeout(() => fail(session), 25000);
    function connect() {
      if (current !== session || !window.YT?.Player) return;
      clearInterval(session.poll);
      // Bind the SDK to the iframe already created during the user's click.
      try {
        session.player = new window.YT.Player(frame, {events:{
          onReady(event) {
            if (session !== current) return;
            clearTimeout(session.deadline);
            session.ready = true;
            if (root.classList.contains('harlan-muted')) event.target.mute();
            event.target.playVideo();
            status(root, '');
            update(session);
            session.clock = setInterval(() => update(session), 350);
          },
          onStateChange(event) {
            if (session !== current) return;
            const state = event.data;
            if (state === 1 || state === 3) showPlay(root, true);
            if (state === 2 || state === 0 || state === 5) showPlay(root, false);
            if (state === 1) status(root, '');
            update(session);
          },
          onAutoplayBlocked() {
            if (session !== current) return;
            showPlay(root, false);
            status(root, text(root)[7]);
          },
          onError() { fail(session); }
        }});
      } catch { fail(session); }
    }
    if (window.YT?.Player) connect();
    else {
      session.poll = setInterval(connect, 100);
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.addEventListener('error', () => { script.remove(); if (current && !current.ready) fail(current); }, {once:true});
        document.head.append(script);
      }
    }
  }
  function toggle(root, keyboard) {
    if (current?.root !== root) { start(root, keyboard); return; }
    if (!current.ready) { close(current, keyboard); return; }
    if (root.classList.contains('harlan-playing')) current.player.pauseVideo();
    else current.player.playVideo();
  }
  document.addEventListener('click', event => {
    const target = event.target.closest?.('[data-harlan-play],.film-play,.film-mute,.film-full,.film-close');
    const root = target?.closest(selector);
    if (!root) {
      if (current && event.target.closest?.('[data-event-yt],.rv-case-link[data-instagram-embed]')) close(current);
      return;
    }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (target.matches('.film-full')) { toggleFull(root); return; }
    if (target.matches('.film-close')) { if (current) close(current, true); return; }
    if (target.matches('.film-mute')) {
      root.dataset.soundChosen = 'true';
      const muted = !root.classList.contains('harlan-muted');
      showMute(root, muted);
      if (current?.root === root && current.ready) muted ? current.player.mute() : current.player.unMute();
      return;
    }
    toggle(root, event.detail === 0);
  }, true);
  document.addEventListener('input', event => {
    if (event.target.matches?.('.film-seek') && current?.ready && current.root.contains(event.target)) {
      const next = Number(event.target.value);
      current.player.seekTo(next, true);
      control(current.root, 'time').textContent = format(next);
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const root = document.fullscreenElement;
    if (root?.matches(selector)) setFull(root, true);
    else if (fullRoot) setFull(fullRoot, false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && fullRoot) { leaveFull(fullRoot); return; }
    if (event.key === 'Escape' && current?.root.contains(event.target)) { event.preventDefault(); close(current, true); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && current) close(current); });
  document.addEventListener('play', event => { if (current && event.target.matches?.('#deck-host video')) close(current); }, true);
  window.addEventListener('pagehide', () => { if (current) close(current); });
})();

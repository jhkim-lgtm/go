/* 1%CLUB 강연 덱 동작: 넘김(키보드·클릭·스와이프), 전체 보기(O), 전체화면(F), 발표 메모(N), 시계(T). */
(() => {
  'use strict';
  const deck = document.getElementById('deck');
  if (!deck) return;
  const slides = Array.from(deck.querySelectorAll('.slide'));
  const total = slides.length;
  const stageQuery = window.matchMedia('(min-width: 821px), (orientation: landscape)');
  const live = document.getElementById('live');
  const bar = document.querySelector('.progress i');
  const panel = document.getElementById('panel');
  const body = document.body;
  let cur = 0;
  let started = 0;      // 시계 시작 시각(ms)
  let tick = 0;
  let idle = 0;

  const wraps = slides.map((slide, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'wrap';
    slide.parentNode.insertBefore(wrap, slide);
    wrap.appendChild(slide);
    slide.setAttribute('role', 'group');
    slide.setAttribute('aria-roledescription', '슬라이드');
    slide.setAttribute('aria-label', `${i + 1} / ${total}`);
    const pager = document.createElement('div');
    pager.className = 'pager';
    pager.textContent = `${i + 1} / ${total}`;
    slide.appendChild(pager);
    wrap.addEventListener('click', (e) => {
      if (!body.classList.contains('is-overview')) return;
      e.preventDefault();
      e.stopPropagation();
      setOverview(false);
      go(i);
    }, true);
    return wrap;
  });

  const isStage = () => stageQuery.matches;

  function fit() {
    if (!isStage()) return;
    deck.style.setProperty('--s', String(Math.min(window.innerWidth / 1280, window.innerHeight / 720)));
    if (body.classList.contains('is-overview')) layoutOverview();
  }

  function layoutOverview() {
    const cols = window.innerWidth >= 1500 ? 5 : window.innerWidth >= 1000 ? 4 : 3;
    deck.style.setProperty('--cols', String(cols));
    const first = wraps[0].getBoundingClientRect().width;
    if (first > 0) {
      deck.style.setProperty('--o', String(first / 1280));
      deck.style.setProperty('--rowh', `${(first * 9) / 16}px`);
    }
  }

  function go(n, opts) {
    const next = Math.max(0, Math.min(total - 1, n));
    wraps.forEach((w, i) => {
      const on = i === next;
      w.classList.toggle('is-current', on);
      w.setAttribute('aria-hidden', on || !isStage() ? 'false' : 'true');
    });
    cur = next;
    if (bar) bar.style.width = `${((cur + 1) / total) * 100}%`;
    if (live) {
      const title = slides[cur].querySelector('h1, h2');
      live.textContent = `${cur + 1} / ${total} ${title ? title.textContent.trim() : ''}`;
    }
    if (!(opts && opts.silent)) {
      try { history.replaceState(null, '', `#${cur + 1}`); } catch (_) { /* file:// 등에서는 건너뛴다 */ }
    }
    renderPanel();
  }

  function setOverview(on) {
    if (!isStage()) return;
    body.classList.toggle('is-overview', on);
    wraps.forEach((w) => w.setAttribute('aria-hidden', 'false'));
    if (on) {
      layoutOverview();
      requestAnimationFrame(() => {
        layoutOverview();
        wraps[cur].scrollIntoView({ block: 'center' });
      });
    } else {
      deck.scrollTop = 0;
      go(cur, { silent: true });
    }
  }

  function toggleFullscreen() {
    const el = document.documentElement;
    if (document.fullscreenElement) { document.exitFullscreen && document.exitFullscreen(); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) { try { const p = req.call(el); if (p && p.catch) p.catch(() => {}); } catch (_) { /* 지원하지 않는 브라우저 */ } }
  }

  const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

  function renderPanel() {
    if (!panel || panel.hidden) return;
    const slide = slides[cur];
    const notes = slide.querySelector('.notes');
    const plan = slide.dataset.at || '';
    const elapsed = started ? (Date.now() - started) / 1000 : 0;
    const cue = panel.querySelector('.cue');
    const clock = panel.querySelector('.clock');
    clock.innerHTML = '';
    const b = document.createElement('b');
    b.textContent = started ? fmt(elapsed) : '00:00';
    const span = document.createElement('span');
    span.textContent = plan ? `이 장 시작 계획 ${plan} · ${cur + 1} / ${total}` : `${cur + 1} / ${total}`;
    clock.append(b, span);
    cue.innerHTML = '';
    const lines = notes ? Array.from(notes.querySelectorAll('li')).map((li) => li.textContent.trim()) : [];
    (lines.length ? lines : ['(메모 없음)']).forEach((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      cue.appendChild(li);
    });
  }

  function togglePanel() {
    if (!panel) return;
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      renderPanel();
      clearInterval(tick);
      tick = setInterval(renderPanel, 1000);
    } else {
      clearInterval(tick);
    }
  }

  function toggleClock() {
    started = started ? 0 : Date.now();
    if (panel && panel.hidden) togglePanel(); else renderPanel();
  }

  function wake() {
    body.classList.add('is-active');
    clearTimeout(idle);
    idle = setTimeout(() => body.classList.remove('is-active'), 2400);
  }

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!isStage()) return;
    const k = e.key;
    const overview = body.classList.contains('is-overview');
    if (k === 'o' || k === 'O' || k === 'ㅐ') { e.preventDefault(); setOverview(!overview); return; }
    if (k === 'Escape') { if (overview) { e.preventDefault(); setOverview(false); } else if (panel && !panel.hidden) { togglePanel(); } return; }
    if (overview) {
      if (k === 'Enter' || k === ' ') { e.preventDefault(); setOverview(false); }
      return;
    }
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); go(cur + 1); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); go(cur - 1); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(total - 1); }
    else if (k === 'f' || k === 'F' || k === 'ㄹ') { e.preventDefault(); toggleFullscreen(); }
    else if (k === 'n' || k === 'N' || k === 'ㅜ') { e.preventDefault(); togglePanel(); }
    else if (k === 't' || k === 'T' || k === 'ㅅ') { e.preventDefault(); toggleClock(); }
  });

  deck.addEventListener('click', (e) => {
    if (!isStage() || body.classList.contains('is-overview')) return;
    if (e.target.closest('a, button')) return;
    if (window.getSelection && String(window.getSelection())) return;
    go(e.clientX < window.innerWidth * 0.3 ? cur - 1 : cur + 1);
  });

  let touchX = 0, touchY = 0, touching = false;
  deck.addEventListener('touchstart', (e) => {
    if (!isStage() || e.touches.length !== 1) return;
    touching = true; touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
  }, { passive: true });
  deck.addEventListener('touchend', (e) => {
    if (!touching || !isStage() || body.classList.contains('is-overview')) { touching = false; return; }
    touching = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchX, dy = t.clientY - touchY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) { e.preventDefault(); go(dx < 0 ? cur + 1 : cur - 1); }
  });

  document.querySelectorAll('.hud button').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const act = btn.dataset.act;
      if (act === 'prev') go(cur - 1);
      else if (act === 'next') go(cur + 1);
      else if (act === 'overview') setOverview(!body.classList.contains('is-overview'));
      else if (act === 'full') toggleFullscreen();
      else if (act === 'notes') togglePanel();
    });
  });

  ['mousemove', 'touchstart', 'keydown'].forEach((type) => document.addEventListener(type, wake, { passive: true }));
  window.addEventListener('resize', fit);
  const onMode = () => { body.classList.remove('is-overview'); fit(); go(cur, { silent: true }); };
  if (stageQuery.addEventListener) stageQuery.addEventListener('change', onMode); else if (stageQuery.addListener) stageQuery.addListener(onMode);
  window.addEventListener('hashchange', () => {
    const n = parseInt(location.hash.slice(1), 10);
    if (n >= 1 && n <= total && n - 1 !== cur) go(n - 1, { silent: true });
  });

  const start = parseInt(location.hash.slice(1), 10);
  fit();
  go(start >= 1 && start <= total ? start - 1 : 0, { silent: true });
  wake();
})();

/* Create a platform player only while its preview is open. Closing it stops playback. */
document.addEventListener('toggle', event => {
  const box = event.target;
  if (!(box instanceof HTMLDetailsElement) || !box.hasAttribute('data-net-embed')) return;
  const screen = box.querySelector('.net-screen');
  if (!box.open) {
    screen.replaceChildren();
    return;
  }
  for (const other of document.querySelectorAll('.net-play[open]')) {
    if (other !== box) other.open = false;
  }
  if (screen.firstElementChild) return;
  const player = document.createElement('iframe');
  player.title = screen.dataset.netTitle;
  player.src = box.dataset.netEmbed;
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  player.allowFullscreen = true;
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  screen.appendChild(player);
},true);

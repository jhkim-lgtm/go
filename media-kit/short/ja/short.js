const audience = document.getElementById('audience');

async function updateAudience() {
  const response = await fetch('../../data/audience.json');
  if (!response.ok) return;

  const { asOf, followers } = await response.json();
  const time = audience.querySelector('time');
  const accounts = [...audience.querySelectorAll('[data-account]')];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf) || asOf <= time.dateTime ||
      !accounts.every(el => Number.isSafeInteger(followers?.[el.dataset.account]) && followers[el.dataset.account] > 0)) return;

  for (const el of accounts) {
    el.textContent = followers[el.dataset.account].toLocaleString('ja-JP');
  }
  const [year, month, day] = asOf.split('-').map(Number);
  time.textContent = `${year}年${month}月${day}日`;
  time.dateTime = asOf;
}

updateAudience().catch(() => { /* The dated figures in the page remain readable offline. */ });

for (const video of document.querySelectorAll('details video')) {
  const details = video.closest('details');
  const updatePlayer = () => {
    if (details.open) {
      if (!video.poster) video.poster = video.dataset.poster;
    } else {
      video.pause();
    }
  };
  details.addEventListener('toggle', updatePlayer);
  updatePlayer();
}

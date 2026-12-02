// The dated figures in the document remain readable when offline.
(async () => {
  const channels = [...document.querySelectorAll("[data-account]")];
  const date = document.querySelector(".stats-title time");
  if (!channels.length || !date) return;
  try {
    const response = await fetch("../media-kit/data/audience.json", {
      cache: "no-cache",
    });
    if (!response.ok) return;
    const data = await response.json();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.asOf) || data.asOf < date.dateTime)
      return;
    if (
      !channels.every(
        (el) =>
          Number.isSafeInteger(data.followers?.[el.dataset.account]) &&
          data.followers[el.dataset.account] > 0,
      )
    )
      return;
    for (const el of channels)
      el.textContent =
        data.followers[el.dataset.account].toLocaleString("en-US");
    date.dateTime = data.asOf;
    date.textContent = data.asOf.replaceAll("-", ".");
  } catch {
    /* Keep the verified snapshot. */
  }
})();

(function () {
  const root = document.documentElement;
  const veil = document.getElementById("veil");

  if (!veil) return;

  let seen = false;

  try { seen = sessionStorage.getItem("global-seen") === "1"; } catch {}

  const hold = matchMedia("(prefers-reduced-motion: reduce)").matches ? 200 : seen ? 420 : 1600;

  const play = () => {
    veil.classList.remove("leaving", "out", "gone");
    requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.add("in")));

    setTimeout(() => {
      veil.classList.add("out");

      setTimeout(() => {
        root.classList.remove("veil");
        veil.classList.add("gone");
        document.dispatchEvent(new Event("veil:done"));
      }, 480);
    }, hold);
  };

  if (location.pathname.replace(/\/$/, "") === "/invite") {
    root.classList.remove("veil");
    veil.classList.add("gone");
    document.dispatchEvent(new Event("veil:done"));
  } else {
    play();
  }

  addEventListener("pageshow", (event) => {
    if (!event.persisted) return;

    root.classList.remove("veil");
    veil.classList.remove("leaving", "in", "out");
    veil.classList.add("gone");
  });

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");

    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target === "_blank" || link.hasAttribute("download")) return;

    const url = new URL(link.href, location.href);

    if (url.protocol !== location.protocol || url.host !== location.host) return;
    if (url.pathname === location.pathname) return;

    event.preventDefault();

    try { sessionStorage.setItem("global-seen", "1"); } catch {}

    veil.classList.remove("gone", "out");
    veil.classList.add("leaving", "in");
    setTimeout(() => { location.href = url.href; }, 520);
  });
})();

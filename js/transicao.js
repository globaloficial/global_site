(() => {
  const root = document.documentElement;
  const veil = document.getElementById("veil");
  if (!veil || !root.classList.contains("veil")) return;

  function finish() {
    if (veil.hidden) return;
    root.classList.remove("veil");
    veil.hidden = true;
    document.dispatchEvent(new Event("veil:done"));
  }

  veil.classList.add("in");
  setTimeout(() => {
    veil.classList.add("out");
    root.classList.remove("veil");
    setTimeout(finish, 240);
  }, 480);
  for (const name of ["pointerdown", "keydown", "wheel"]) {
    addEventListener(name, finish, { once: true, passive: true });
  }
  addEventListener("pageshow", e => { if (e.persisted) finish(); });
})();

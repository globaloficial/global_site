(() => {
  const destinos = {
    "dash.globalbot.site": "/dashboard",
    "docs.globalbot.site": "/docs",
    "support.globalbot.site": "/suporte"
  };
  const destino = destinos[location.hostname];
  if (destino && location.pathname === "/") {
    location.replace("https://globalbot.site" + destino + location.search + location.hash);
    return;
  }

  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  const key = "global-theme";
  const meta = document.querySelector('meta[name="theme-color"]');

  function apply(mode) {
    const selected = ["light", "dark"].includes(mode) ? mode : "auto";
    const dark = selected === "auto" ? system.matches : selected === "dark";
    root.dataset.mode = selected;
    root.dataset.theme = dark ? "dark" : "light";
    if (meta) meta.content = dark ? "#0c0e13" : "#ffffff";
    document.dispatchEvent(new Event("theme:change"));
  }

  function read() {
    try { apply(localStorage.getItem(key)); } catch { apply("auto"); }
  }

  read();
  document.addEventListener("theme:select", e => {
    apply(e.detail);
    try { localStorage.setItem(key, root.dataset.mode); } catch {}
  });
  system.addEventListener("change", () => {
    if (root.dataset.mode === "auto") apply("auto");
  });
  addEventListener("storage", e => { if (!e.key || e.key === key) read(); });
  addEventListener("pageshow", e => { if (e.persisted) read(); });

  const lite = navigator.connection?.saveData || navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
  root.classList.toggle("lite", !!lite);
  if (document.currentScript.hasAttribute("data-static") || lite || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try {
    if (sessionStorage.getItem("global-seen")) return;
    sessionStorage.setItem("global-seen", "1");
  } catch {}
  root.classList.add("veil");
  setTimeout(() => root.classList.remove("veil"), 1500);
})();

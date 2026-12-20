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
  let tema;
  try { tema = sessionStorage.getItem("tema"); } catch {}
  if (tema !== "claro" && tema !== "escuro") tema = matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro";
  root.dataset.tema = tema;

  const conexao = navigator.connection || {};
  const fraco = conexao.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  if (fraco) root.classList.add("lite");

  if (document.currentScript.hasAttribute("data-static")) return;
  root.classList.add("veil");
  setTimeout(() => document.documentElement.classList.remove("veil"), 4000);
})();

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

  document.documentElement.classList.add("veil");
  setTimeout(() => document.documentElement.classList.remove("veil"), 4000);
})();

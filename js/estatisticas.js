(function () {
  const { $, $$, esc, tr, lang } = window.Util;
  const URL_STATS = "/api/stats";
  const VISIBLE = 3;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let number = new Intl.NumberFormat(lang()).format;
  document.addEventListener("i18n:change", () => { number = new Intl.NumberFormat(lang()).format; });
  let last = "";

  const animate = (el, to) => {
    const from = Number(el.dataset.value) || 0;
    const start = performance.now();
    const duration = 720;

    el.dataset.value = to;
    if (from === to || motion.matches || document.documentElement.classList.contains("lite")) {
      el.textContent = number(to);
      return;
    }

    const frame = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);

      el.textContent = number(Math.round(from + (to - from) * eased));
      if (t < 1) requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
  };

  const avatar = (entry) => {
    const source = entry.avatar ?? entry.icone;

    if (source) return `<img class="avatar" src="${esc(source)}" alt="" width="46" height="46" loading="lazy">`;

    return `<span class="avatar">${esc((entry.nome || "?")[0].toUpperCase())}</span>`;
  };

  const fill = (list, entries) => {
    if (!entries.length) {
      list.innerHTML = `<li class="rank-empty">${esc(tr("Ainda sem dados por aqui."))}</li>`;
      return;
    }

    list.innerHTML = entries.map((entry, index) => `<li class="rank${index >= VISIBLE ? " rank--extra" : ""}"><b class="rank__pos">${index + 1}</b>${avatar(entry)}<span class="rank__name">${esc(entry.nome)}</span><span class="rank__total">${number(entry.mensagens)}<small>${esc(tr("mensagens"))}</small></span></li>`).join("");
  };

  const render = (data) => {
    $$("[data-stat]").forEach((el) => animate(el, Number(data[el.dataset.stat]) || 0));

    const snapshot = JSON.stringify([data.topUsuarios, data.topServidores]);

    if (snapshot === last) return;

    last = snapshot;
    fill($("#rank-users"), data.topUsuarios ?? []);
    fill($("#rank-servers"), data.topServidores ?? []);
    $("#more").hidden = Math.max((data.topUsuarios ?? []).length, (data.topServidores ?? []).length) <= VISIBLE;
  };

  const load = async () => {
    try {
      const response = await fetch(URL_STATS, { cache: "no-store" });

      if (!response.ok) throw new Error(String(response.status));

      const data = await response.json();
      const time = new Date(data.atualizadoEm).toLocaleTimeString(lang(), { hour: "2-digit", minute: "2-digit" });

      render(data);
      $("#status").textContent = `${tr("Atualizado às")} ${time}`;
    } catch {
      $("#status").textContent = tr("Não foi possível carregar as estatísticas agora. Tente de novo em instantes.");
    }
  };

  $("#more").addEventListener("click", () => {
    const open = $("#ranks").classList.toggle("expanded");

    $("#more-label").textContent = tr(open ? "Mostrar menos" : "Ver até o 10º lugar");
  });

  load();
  setInterval(() => { if (!document.hidden) load(); }, 60000);
})();

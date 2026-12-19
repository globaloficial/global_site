(function () {
  const { $, $$, esc, tr, lang, ARROW } = window.Util;
  const API = "/api/updates";
  const ICON = window.PLAT_ICONS.earth;
  let cache = null;

  const load = () => {
    if (!cache) {
      cache = fetch(API, { headers: { Accept: "application/json" } }).then((response) => {
        if (!response.ok) throw new Error(String(response.status));

        return response.json();
      });
    }

    return cache;
  };

  const date = (ms) => new Intl.DateTimeFormat(lang(), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(ms));
  const tagName = (data, id) => (data.tags.find((tag) => tag.id === id) || { nome: id }).nome;

  const card = (item, data) => {
    const link = document.createElement("a");

    link.className = "upd";
    link.href = `/blog/${item.numero}`;
    link.dataset.tag = item.tag;
    link.dataset.fx = "";
    link.innerHTML = `<div class="upd__cover"><div class="thumb"><img class="thumb__i" src="${ICON}" alt="" width="64" height="64"><span class="thumb__k">${esc(tagName(data, item.tag))}</span><strong class="thumb__t">${esc(item.titulo)}</strong><p class="thumb__d">${esc(item.descricao)}</p><div class="thumb__f"><span data-no-i18n>Global</span><span data-no-i18n>globalbot.site</span></div></div></div><div class="upd__meta"><div class="upd__tag">${esc(tagName(data, item.tag))}</div><div class="upd__date" data-ms="${item.data}">${date(item.data)}</div></div>`;

    if (item.imagem) {
      const imagem = new Image();
      imagem.alt = item.titulo;
      imagem.loading = "lazy";
      const capa = $(".upd__cover", link);
      const padrao = capa.firstElementChild;
      imagem.onerror = () => capa.replaceChildren(padrao);
      capa.replaceChildren(imagem);
      imagem.src = item.imagem;
    }

    return link;
  };

  const inline = (parent, text) => {
    text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g).forEach((part) => {
      if (!part) return;

      if (/^\*\*/.test(part)) {
        const el = document.createElement("strong");

        el.textContent = part.slice(2, -2);
        parent.append(el);
      } else if (/^`/.test(part)) {
        const el = document.createElement("code");

        el.textContent = part.slice(1, -1);
        parent.append(el);
      } else if (/^\[/.test(part)) {
        const match = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(part);
        if (!match) { parent.append(document.createTextNode(part)); return; }
        const el = document.createElement("a");

        el.textContent = match[1];
        el.href = match[2];
        el.target = "_blank";
        el.rel = "noopener noreferrer";
        parent.append(el);
      } else {
        parent.append(document.createTextNode(part));
      }
    });
  };

  const body = (target, content) => {
    let list = null;

    content.split("\n").forEach((raw) => {
      const line = raw.trim();

      if (!line) { list = null; return; }

      const item = /^[-*]\s+(.*)$/.exec(line);

      if (item) {
        if (!list) { list = document.createElement("ul"); target.append(list); }

        const li = document.createElement("li");

        inline(li, item[1]);
        list.append(li);
        return;
      }

      list = null;

      const heading = /^(#{2,3})\s+(.*)$/.exec(line);
      const node = document.createElement(heading ? (heading[1].length === 2 ? "h2" : "h3") : "p");

      inline(node, heading ? heading[2] : line);
      target.append(node);
    });
  };

  const showList = async () => {
    $("#art-view").hidden = true;
    $("#list-view").hidden = false;
    document.title = tr("Atualizações");

    const grid = $("#ugrid");
    const filters = $("#filters");
    const empty = $("#uempty");

    if (grid.children.length) return;

    try {
      const data = await load();
      const items = data.atualizacoes.slice().sort((a, b) => b.numero - a.numero);

      if (!items.length) { empty.hidden = false; return; }

      const cards = items.map((item) => card(item, data));

      grid.append(...cards);

      const used = data.tags.filter((tag) => items.some((item) => item.tag === tag.id));

      if (used.length > 1) {
        [{ id: "", nome: "Todas" }, ...used].forEach((tag) => {
          const button = document.createElement("button");

          button.type = "button";
          button.textContent = tag.nome;
          button.setAttribute("aria-pressed", String(tag.id === ""));
          button.addEventListener("click", () => {
            $$("button", filters).forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
            cards.forEach((node) => { node.hidden = Boolean(tag.id) && node.dataset.tag !== tag.id; });
          });
          filters.append(button);
        });
      }

      window.Fx.add(cards);
    } catch {
      empty.textContent = tr("Não foi possível carregar as atualizações agora.");
      empty.hidden = false;
    }
  };

  const showArticle = async (number) => {
    $("#list-view").hidden = true;
    $("#art-view").hidden = false;
    scrollTo(0, 0);

    const holder = $("#art");

    holder.innerHTML = `<p class="state">${esc(tr("Carregando…"))}</p>`;

    try {
      const [item, data] = await Promise.all([
        fetch(`${API}/${number}`).then((response) => { if (!response.ok) throw new Error(String(response.status)); return response.json(); }),
        load()
      ]);

      document.title = item.titulo;
      holder.innerHTML = `<a class="btn btn--ghost btn--sm art__back" href="/atualizacoes">${esc(tr("Todas as atualizações"))}</a><header class="art__head"><span class="upd__tag">${esc(tagName(data, item.tag))}</span><h1>${esc(item.titulo)}</h1><div class="upd__date" data-ms="${item.data}">${date(item.data)}</div><p class="art__lead">${esc(item.descricao)}</p></header><div class="art__body"></div>`;
      if (item.imagem) {
        const capa = new Image();
        capa.alt = item.titulo;
        capa.src = item.imagem;
        capa.className = "upd__cover";
        capa.style.width = "100%";
        capa.onerror = () => capa.remove();
        $(".art__head", holder).after(capa);
      }
      body($(".art__body", holder), item.conteudo || "");

      const all = data.atualizacoes;
      const position = all.map((entry) => entry.numero).indexOf(item.numero);
      const newer = position > 0 ? all[position - 1] : null;
      const older = position >= 0 && position < all.length - 1 ? all[position + 1] : null;

      if (older || newer) {
        const nav = document.createElement("nav");

        nav.className = "art__nav";
        nav.innerHTML = `${older ? `<a href="/blog/${older.numero}"><small>${esc(tr("Anterior"))}</small><span>${esc(older.titulo)}</span></a>` : "<span></span>"}${newer ? `<a href="/blog/${newer.numero}"><small>${esc(tr("Próxima"))}</small><span>${esc(newer.titulo)}</span></a>` : ""}`;
        holder.append(nav);
      }
    } catch {
      holder.innerHTML = `<p class="state">${esc(tr("Atualização não encontrada."))}</p>`;
    }
  };

  const route = () => {
    const legacy = /^#\/(\d+)$/.exec(location.hash);
    if (legacy) {
      location.replace(`/blog/${legacy[1]}`);
      return;
    }
    const match = /^\/blog\/(\d+)\/?$/.exec(location.pathname);
    if (match) showArticle(Number(match[1]));
    else showList();
  };

  const stage = $("#stage");
  if (stage) {
    const numero = Number(new URLSearchParams(location.search).get("n"));
    load().then(async data => {
      const item = data.atualizacoes.find(entry => entry.numero === numero);
      if (!item) throw new Error();
      stage.append($(".upd__cover", card(item, data)));
      const imagem = $("img", stage);
      if (imagem) {
        imagem.loading = "eager";
        await imagem.decode();
      }
      await document.fonts.ready;
      document.body.dataset.ready = "1";
    }).catch(() => { document.body.dataset.ready = "0"; });
    return;
  }

  document.addEventListener("i18n:change", () => {
    setTimeout(() => $$("[data-ms]").forEach((el) => { el.textContent = date(Number(el.dataset.ms)); }), 0);
  });

  addEventListener("hashchange", route);
  route();
})();

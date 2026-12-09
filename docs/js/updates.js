(function () {
  var API = 'https://api.globalbot.site/updates';
  var ACCENTS = {
    novidade: '#2a4dff',
    melhoria: '#14b8a6',
    correcao: '#f59e0b',
    plataformas: '#8b5cf6',
    pontes: '#06b6d4',
    painel: '#6366f1',
    site: '#ec4899',
    seguranca: '#ef4444',
    manutencao: '#64748b',
    aviso: '#f97316'
  };
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>';

  var cache = null;

  function lang() {
    return document.documentElement.lang || 'pt-BR';
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatDate(ms) {
    return new Intl.DateTimeFormat(lang(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(ms));
  }

  function tagName(data, id) {
    var found = data.tags.filter(function (tag) { return tag.id === id; })[0];
    return found ? found.nome : id;
  }

  function load() {
    if (!cache) {
      cache = fetch(API, { headers: { Accept: 'application/json' } })
        .then(function (response) {
          if (!response.ok) throw new Error('status ' + response.status);
          return response.json();
        });
    }
    return cache;
  }

  function cover(item, data) {
    var box = el('div', 'cv');
    box.style.setProperty('--a', ACCENTS[item.tag] || ACCENTS.novidade);

    if (item.imagem) {
      box.classList.add('cv--img');
      var image = document.createElement('img');
      image.src = item.imagem;
      image.alt = item.titulo;
      image.loading = 'lazy';
      image.decoding = 'async';
      box.appendChild(image);
      return box;
    }

    var text = el('div', 'cv__text');
    var chip = el('span', 'cv__chip');
    chip.appendChild(document.createElement('i'));
    chip.appendChild(el('span', '', tagName(data, item.tag)));
    text.appendChild(chip);
    text.appendChild(el('p', 'cv__desc', item.descricao));
    text.appendChild(el('h3', 'cv__title', item.titulo));
    box.appendChild(text);

    var digits = String(item.numero).length;
    box.appendChild(el('div', 'cv__tile cv__tile--' + Math.min(digits, 4), String(item.numero)));
    return box;
  }

  function card(item, data, index) {
    var link = el('a', 'upd-card');
    link.href = 'https://globalbot.site/blog/' + item.numero;
    link.dataset.tag = item.tag;
    link.setAttribute('data-reveal', 'up');
    link.style.setProperty('--d', (index % 2) * 90 + 'ms');
    link.appendChild(cover(item, data));

    var meta = el('div', 'upd-meta');
    meta.appendChild(el('div', 'upd-tag', tagName(data, item.tag)));
    meta.appendChild(el('div', 'upd-title', item.titulo));
    var date = el('div', 'upd-date', formatDate(item.data));
    date.dataset.ms = item.data;
    meta.appendChild(date);
    link.appendChild(meta);
    return link;
  }

  function reveal(root) {
    if (window.GlobalUI && window.GlobalUI.reveal) window.GlobalUI.reveal(root.querySelectorAll('[data-reveal]'));
    else Array.prototype.forEach.call(root.querySelectorAll('[data-reveal]'), function (n) { n.classList.add('in'); });
  }

  function refreshDates() {
    Array.prototype.forEach.call(document.querySelectorAll('.upd-date[data-ms]'), function (node) {
      node.textContent = formatDate(Number(node.dataset.ms));
    });
  }

  document.addEventListener('i18n:change', function () {
    setTimeout(refreshDates, 0);
  });

  function inline(parent, text) {
    var pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
    text.split(pattern).forEach(function (part) {
      if (!part) return;
      if (/^\*\*/.test(part)) parent.appendChild(el('strong', '', part.slice(2, -2)));
      else if (/^`/.test(part)) parent.appendChild(el('code', '', part.slice(1, -1)));
      else if (/^\[/.test(part)) {
        var match = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/.exec(part);
        var link = el('a', '', match[1]);
        link.href = match[2];
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        parent.appendChild(link);
      } else parent.appendChild(document.createTextNode(part));
    });
  }

  function renderBody(target, content) {
    var list = null;
    content.split('\n').forEach(function (raw) {
      var line = raw.trim();
      if (!line) { list = null; return; }

      var item = /^[-*]\s+(.*)$/.exec(line);
      if (item) {
        if (!list) { list = el('ul'); target.appendChild(list); }
        var li = el('li');
        inline(li, item[1]);
        list.appendChild(li);
        return;
      }

      list = null;
      var heading = /^(#{2,3})\s+(.*)$/.exec(line);
      var node = heading ? el(heading[1].length === 2 ? 'h2' : 'h3') : el('p');
      inline(node, heading ? heading[2] : line);
      target.appendChild(node);
    });
  }

  function initHome(box) {
    load().then(function (data) {
      var items = data.atualizacoes.slice(0, 3);
      if (!items.length) return;

      var grid = box.querySelector('.upd-home');
      items.forEach(function (item, index) { grid.appendChild(card(item, data, index)); });
      box.hidden = false;
      reveal(box);
    }).catch(function () {});
  }

  function initCatalog(box) {
    var grid = box.querySelector('.upd-grid');
    var filters = box.querySelector('.upd-filters');
    var empty = box.querySelector('.upd-empty');

    load().then(function (data) {
      grid.replaceChildren();
      if (!data.atualizacoes.length) { empty.hidden = false; return; }

      data.atualizacoes.slice().sort(function (a, b) { return b.numero - a.numero; }).forEach(function (item, index) { grid.appendChild(card(item, data, index)); });

      var used = data.tags.filter(function (tag) {
        return data.atualizacoes.some(function (item) { return item.tag === tag.id; });
      });

      if (used.length > 1) {
        [{ id: '', nome: 'Todas' }].concat(used).forEach(function (tag) {
          var button = el('button', 'upd-filter', tag.nome);
          button.type = 'button';
          button.setAttribute('aria-pressed', String(tag.id === ''));
          button.addEventListener('click', function () {
            Array.prototype.forEach.call(filters.children, function (other) { other.setAttribute('aria-pressed', String(other === button)); });
            Array.prototype.forEach.call(grid.children, function (node) { node.hidden = Boolean(tag.id) && node.dataset.tag !== tag.id; });
          });
          filters.appendChild(button);
        });
      }

      reveal(box);
    }).catch(function () {
      grid.replaceChildren();
      empty.textContent = 'Não foi possível carregar as atualizações agora.';
      empty.hidden = false;
    });
  }

  function initArticle(box) {
    var number = Number((location.pathname.match(/\/updates\/(\d+)/) || [])[1]);
    var holder = box.querySelector('.upd-holder');

    function fail(message) {
      holder.replaceChildren(el('div', 'upd-empty', message));
    }

    if (!number) { fail('Atualização não encontrada.'); return; }

    Promise.all([
      fetch(API + '/' + number).then(function (response) {
        if (!response.ok) throw new Error('status ' + response.status);
        return response.json();
      }),
      load()
    ]).then(function (result) {
      var item = result[0];
      var data = result[1];

      document.title = item.titulo + ' · Atualizações · Global';
      var description = document.querySelector('meta[name="description"]');
      if (description) description.setAttribute('content', item.descricao);

      var head = el('header', 'upd-head');
      head.appendChild(el('span', 'upd-tag', tagName(data, item.tag)));
      head.appendChild(el('h1', '', item.titulo));
      var date = el('div', 'upd-date', formatDate(item.data));
      date.dataset.ms = item.data;
      head.appendChild(date);
      head.appendChild(el('p', 'upd-lead', item.descricao));

      var body = el('div', 'upd-body');
      renderBody(body, item.conteudo || '');

      var all = data.atualizacoes;
      var position = all.map(function (entry) { return entry.numero; }).indexOf(item.numero);
      var newer = position > 0 ? all[position - 1] : null;
      var older = position >= 0 && position < all.length - 1 ? all[position + 1] : null;
      var nav = el('nav', 'upd-nav');
      nav.setAttribute('aria-label', 'Outras atualizações');
      if (older) {
        var previous = el('a', 'prev');
        previous.href = 'https://globalbot.site/blog/' + older.numero;
        previous.appendChild(el('small', '', 'Anterior'));
        previous.appendChild(el('span', '', older.titulo));
        nav.appendChild(previous);
      }
      if (newer) {
        var next = el('a', 'next');
        next.href = 'https://globalbot.site/blog/' + newer.numero;
        next.appendChild(el('small', '', 'Próxima'));
        next.appendChild(el('span', '', newer.titulo));
        nav.appendChild(next);
      }

      holder.replaceChildren(head, body);
      if (nav.children.length) holder.appendChild(nav);
    }).catch(function () {
      fail('Atualização não encontrada.');
    });
  }

  var home = document.getElementById('upd-home');
  var catalog = document.getElementById('upd-catalog');
  var article = document.getElementById('upd-article');
  if (home) initHome(home);
  if (catalog) initCatalog(catalog);
  if (article) initArticle(article);
  window.GlobalUpdatesCover = cover;
})();

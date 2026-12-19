(function () {
  var TRIGGER = 'a[href*="oauth2/authorize?client_id=1562253521942745089"]';

  var PLATFORMS = [
    {
      id: "fluxer",
      icon: "/assets/icons/fluxer-modal.png",
      name: "Fluxer",
      link: "https://web.fluxer.app/oauth2/authorize?client_id=1562253521942745089&scope=bot&permissions=4503600164629568",
      note: "O Global nasceu no Fluxer. Para adicionar o bot, você precisa da permissão Gerenciar Servidor.",
      permissions: [
        "Ver canais",
        "Enviar mensagens",
        "Gerenciar mensagens",
        "Incorporar links",
        "Anexar arquivos",
        "Ver histórico de mensagens",
        "Adicionar reações",
        "Usar emojis externos",
        "Gerenciar webhooks"
      ],
      command: "g.conectar",
      button: "Adicionar ao Fluxer"
    },
    {
      id: "discord",
      icon: "/assets/icons/discord-modal.png",
      name: "Discord",
      link: "https://discord.com/oauth2/authorize?client_id=1570965038087413971&permissions=2252764571102209&integration_type=0&scope=applications.commands+bot",
      note: "No Discord, os comandos também existem como slash. Você precisa de Gerenciar Servidor para adicionar o bot e de Gerenciar Canais para conectar.",
      permissions: [
        "Ver canais",
        "Enviar mensagens",
        "Gerenciar mensagens",
        "Incorporar links",
        "Anexar arquivos",
        "Ver histórico de mensagens",
        "Usar emojis externos",
        "Gerenciar webhooks"
      ],
      command: "/conectar",
      button: "Adicionar ao Discord"
    },
    {
      id: "stoat",
      icon: "/assets/icons/stoat-modal.png",
      name: "Stoat",
      link: "https://stoat.chat/bot/01M7ZPBRQA2YZXZMYHFF1D65P6",
      note: "No Stoat, o convite abre a página do bot, onde você escolhe em qual servidor adicionar.",
      permissions: [
        "Enviar mensagens",
        "Inserir embeds",
        "Enviar arquivos",
        "Reagir",
        "Gerenciar mensagens",
        "Masquerade"
      ],
      command: "g.conectar",
      button: "Adicionar ao Stoat"
    }
  ];

  var LIMITS = [
    "Até 10 servidores por ponte privada",
    "Um canal não participa do chat global e de uma ponte ao mesmo tempo",
    "Links, convites, spam e conteúdo NSFW são filtrados automaticamente",
    "O envio passa por uma fila com limite por plataforma, então picos podem demorar alguns segundos"
  ];

  var STEPS = [
    "Adicione o bot ao seu servidor",
    "Libere as permissões acima no canal escolhido",
    "Envie o comando abaixo nesse canal"
  ];

  var STYLE =
    ".am{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:20px;visibility:hidden;opacity:0;transition:opacity .3s ease,visibility 0s linear .3s}" +
    ".am.open{visibility:visible;opacity:1;transition:opacity .3s ease}" +
    ".am-back{position:absolute;inset:0;background:rgba(4,5,10,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}" +
    ".am-box{position:relative;width:100%;max-width:520px;max-height:calc(100vh - 40px);overflow:auto;padding:30px 28px 26px;border-radius:26px;background:linear-gradient(180deg,rgba(24,26,38,.98),rgba(13,14,20,.98));border:1px solid var(--line-2);box-shadow:0 40px 100px -30px rgba(3,48,239,.55),0 30px 60px -30px #000;transform:translateY(18px) scale(.96);transition:transform .5s var(--ease)}" +
    ".am.open .am-box{transform:none}" +
    ".am-box::before{content:'';position:absolute;left:50%;top:-120px;width:380px;height:240px;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(3,48,239,.45),transparent);pointer-events:none}" +
    ".am-x{position:absolute;right:14px;top:14px;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;color:var(--muted);transition:background .25s ease,color .25s ease,transform .4s var(--ease)}" +
    ".am-x:hover{background:rgba(255,255,255,.09);color:var(--ink);transform:rotate(90deg)}" +
    ".am-x svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}" +
    ".am-view{position:relative;animation:am-in .45s var(--ease) both}" +
    ".am-view[hidden]{display:none}" +
    "@keyframes am-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}" +
    ".am-title{font-size:26px;line-height:1.15;font-weight:600;letter-spacing:-.03em;padding-right:36px}" +
    ".am-sub{margin-top:8px;font-size:15px;color:var(--muted)}" +
    ".am-choices{display:grid;gap:10px;margin-top:22px}" +
    ".am-choice{display:flex;align-items:center;gap:14px;width:100%;padding:15px 18px;border-radius:16px;border:1px solid var(--line);background:rgba(255,255,255,.03);text-align:left;font-size:17px;font-weight:600;transition:background .25s ease,border-color .25s ease,transform .35s var(--ease)}" +
    ".am-choice:hover{background:rgba(255,255,255,.07);border-color:rgba(142,166,255,.5);transform:translateX(4px)}" +
    ".am-choice i{margin-left:auto;font-style:normal;color:var(--muted);transition:transform .35s var(--ease),color .25s ease}" +
    ".am-choice:hover i{transform:translateX(4px);color:var(--ink)}" +
    ".am-dot{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;font-size:17px;font-weight:700;color:#fff;overflow:hidden;background:#0f0f12}" +
    ".am-dot img{width:100%;height:100%;display:block;object-fit:cover}" +
    ".am-head{display:flex;align-items:center;gap:14px;padding-right:36px}" +
    ".am-head .am-dot{width:46px;height:46px;border-radius:14px;font-size:21px}" +
    ".am-note{margin-top:16px;font-size:15px;line-height:1.55;color:#c3c7d8}" +
    ".am-h{margin:20px 0 10px;font-size:12px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--soft)}" +
    ".am-chips{display:flex;flex-wrap:wrap;gap:7px}" +
    ".am-chips span{padding:6px 12px;border-radius:999px;font-size:13px;background:rgba(255,255,255,.06);border:1px solid var(--line);color:#dfe3f3}" +
    ".am-list{display:grid;gap:8px;list-style:none}" +
    ".am-list li{position:relative;padding-left:20px;font-size:14px;line-height:1.5;color:#b4b9cc}" +
    ".am-list li::before{content:'';position:absolute;left:3px;top:8px;width:6px;height:6px;border-radius:50%;background:var(--soft)}" +
    ".am-steps{counter-reset:s}" +
    ".am-steps li{padding-left:34px}" +
    ".am-steps li::before{counter-increment:s;content:counter(s);left:0;top:0;width:22px;height:22px;display:grid;place-items:center;font-size:12px;font-weight:700;color:#fff;background:var(--brand)}" +
    ".am-cmd{display:inline-block;margin-top:2px;padding:6px 12px;border-radius:10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px;color:var(--pale);background:rgba(3,48,239,.2);border:1px solid rgba(142,166,255,.3)}" +
    ".am-actions{display:flex;gap:10px;margin-top:24px}" +
    ".am-actions .btn{flex:1;justify-content:center}" +
    ".am-back-btn{padding:0 20px;height:48px;border-radius:999px;border:1px solid var(--line-2);font-weight:600;color:var(--muted);transition:background .25s ease,color .25s ease}" +
    ".am-back-btn:hover{background:rgba(255,255,255,.07);color:var(--ink)}" +
    "body.am-lock{overflow:hidden}" +
    "@media (max-width:520px){.am-box{padding:26px 20px 22px;border-radius:22px}.am-title{font-size:23px}.am-actions{flex-direction:column-reverse}.am-back-btn{width:100%}}";

  var root = null;
  var lastFocus = null;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function dot(platform) {
    var node = el("span", "am-dot");
    var image = document.createElement("img");
    image.src = platform.icon;
    image.alt = "";
    image.width = 112;
    image.height = 112;
    node.appendChild(image);
    return node;
  }

  function list(items, className) {
    var ul = el("ul", "am-list" + (className ? " " + className : ""));
    items.forEach(function (item) { ul.appendChild(el("li", "", item)); });
    return ul;
  }

  function buildDetail(platform) {
    var view = el("div", "am-view");
    view.hidden = true;
    view.dataset.platform = platform.id;

    var head = el("div", "am-head");
    head.appendChild(dot(platform));
    head.appendChild(el("h2", "am-title", platform.name));
    view.appendChild(head);

    view.appendChild(el("p", "am-note", "Conecte o seu servidor ao chat global e converse em tempo real com comunidades do Fluxer, do Discord e do Stoat."));
    view.appendChild(el("p", "am-note", platform.note));

    view.appendChild(el("h3", "am-h", "Permissões necessárias"));
    var chips = el("div", "am-chips");
    platform.permissions.forEach(function (name) { chips.appendChild(el("span", "", name)); });
    view.appendChild(chips);

    view.appendChild(el("h3", "am-h", "Limites"));
    view.appendChild(list(LIMITS));

    view.appendChild(el("h3", "am-h", "Como conectar"));
    var steps = list(STEPS, "am-steps");
    steps.lastChild.appendChild(document.createElement("br"));
    steps.lastChild.appendChild(el("code", "am-cmd", platform.command));
    view.appendChild(steps);

    var actions = el("div", "am-actions");
    var back = el("button", "am-back-btn", "Voltar");
    back.type = "button";
    back.addEventListener("click", showChoices);
    var add = el("a", "btn btn-primary", platform.button);
    add.href = platform.link;
    add.target = "_blank";
    add.rel = "noopener noreferrer";
    actions.appendChild(back);
    actions.appendChild(add);
    view.appendChild(actions);
    return view;
  }

  function build() {
    var style = document.createElement("style");
    style.textContent = STYLE;
    document.head.appendChild(style);

    root = el("div", "am");
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "am-title");

    var back = el("div", "am-back");
    back.addEventListener("click", close);

    var box = el("div", "am-box");

    var closeButton = el("button", "am-x");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Fechar");
    closeButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    closeButton.addEventListener("click", close);
    box.appendChild(closeButton);

    var choices = el("div", "am-view");
    choices.dataset.platform = "choices";
    var title = el("h2", "am-title", "Onde você quer adicionar o Global?");
    title.id = "am-title";
    choices.appendChild(title);
    choices.appendChild(el("p", "am-sub", "Escolha a plataforma do seu servidor."));
    var group = el("div", "am-choices");
    PLATFORMS.forEach(function (platform) {
      var button = el("button", "am-choice");
      button.type = "button";
      button.appendChild(dot(platform));
      button.appendChild(el("span", "", platform.name));
      button.appendChild(el("i", "", "→"));
      button.addEventListener("click", function () { show(platform.id); });
      group.appendChild(button);
    });
    choices.appendChild(group);
    box.appendChild(choices);

    PLATFORMS.forEach(function (platform) { box.appendChild(buildDetail(platform)); });

    root.appendChild(back);
    root.appendChild(box);
    document.body.appendChild(root);
  }

  function show(id) {
    Array.prototype.forEach.call(root.querySelectorAll(".am-view"), function (view) {
      var active = view.dataset.platform === id;
      view.hidden = !active;
    });
    var box = root.querySelector(".am-box");
    box.scrollTop = 0;
    var target = root.querySelector('.am-view[data-platform="' + id + '"]');
    var focusable = target.querySelector("a.btn, .am-choice");
    if (focusable) focusable.focus({ preventScroll: true });
  }

  function showChoices() {
    show("choices");
  }

  function open() {
    if (!root) build();
    lastFocus = document.activeElement;
    show("choices");
    document.body.classList.add("am-lock");
    root.classList.add("open");
  }

  function close() {
    if (!root) return;
    root.classList.remove("open");
    document.body.classList.remove("am-lock");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    var link = event.target.closest(TRIGGER);
    if (!link || (root && root.contains(link))) return;
    event.preventDefault();
    open();
  });

  document.addEventListener("keydown", function (event) {
    if (!root || !root.classList.contains("open")) return;
    if (event.key === "Escape") close();
    if (event.key === "Tab") {
      var items = root.querySelectorAll("button:not([hidden]), a[href]");
      var visible = Array.prototype.filter.call(items, function (n) { return n.offsetParent !== null; });
      if (!visible.length) return;
      var first = visible[0];
      var last = visible[visible.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
})();

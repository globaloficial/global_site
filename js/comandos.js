(function () {
  const { $, $$, esc, norm, tr, ARROW } = window.Util;
  const SAVED = "global-commands-platform";
  const root = $("#cmds");
  const note = $("#note");
  const input = $("#q");
  const empty = $("#cmd-empty");
  const state = { platform: "fluxer", query: "" };

  const platformsOf = (command) => command.platforms ?? ["fluxer", "discord", "stoat"];
  const typed = (platform, command) => platform !== "discord" || ["report", "verreacao", "enquete"].includes(command.name);

  const snippet = (command, example, platform) => {
    const wrap = document.createElement("div");
    const button = document.createElement("button");
    const args = [command.name, example.args].filter(Boolean).join(" ");

    button.type = "button";
    button.className = "snippet";

    if (typed(platform, command)) {
      button.dataset.copy = `g.${args}`;
      button.innerHTML = `<span><i>g.</i>${esc(args)}</span>`;
    } else {
      button.dataset.copy = `/${command.name}`;
      button.innerHTML = `<span><span class="chip">/${esc(command.name)}</span>${example.args ? `<span class="chip chip--opt">argumentos</span>${esc(example.args)}` : ""}</span>`;
    }

    button.insertAdjacentHTML("beforeend", `<span class="snippet__copy">${esc(tr("Copiar"))}</span>`);
    wrap.append(button);
    if (example.note) wrap.insertAdjacentHTML("beforeend", `<p class="usage__note">${esc(example.note)}</p>`);

    return wrap;
  };

  const variables = (command) => {
    if (!command.variables.length) return '<p class="empty">Este comando não tem variáveis.</p>';

    return `<ul class="vars">${command.variables.map(({ name, values, text, optional }) => `<li><code>${esc(name)}</code>${values ? `<span class="vals">${esc(values)}</span>` : ""}${optional ? '<span class="opt">opcional</span>' : ""}<p>${esc(text)}</p></li>`).join("")}</ul>`;
  };

  const card = (command, platform) => {
    const prefix = typed(platform, command) ? "g." : "/";
    const aliases = typed(platform, command) ? (command.aliases ?? []) : [];
    const el = document.createElement("article");

    el.className = "cmd";
    el.id = `${platform}-${command.name}`;
    el.dataset.fx = "";
    el.innerHTML = `<div><h3 class="cmd__name"><i>${esc(prefix)}</i>${esc(command.name)}</h3><div class="cmd__tags">${aliases.map((alias) => `<span class="tag">${esc(prefix)}${esc(alias)}</span>`).join("")}${command.permission ? `<span class="tag tag--perm">${esc(command.permission)}</span>` : ""}</div><p class="cmd__text">${esc(command.description)}</p></div><div class="cmd__cols"><div><h4>Variáveis</h4>${variables(command)}</div><div><h4>Como usar</h4><div class="usages"></div></div></div>`;

    const usages = $(".usages", el);

    command.examples.forEach((example) => usages.append(snippet(command, example, platform)));

    return el;
  };

  const matches = (command, platform) => {
    if (!state.query) return true;

    const aliases = typed(platform, command) ? (command.aliases ?? []) : [];
    const text = norm([command.name, ...aliases, command.description].join(" "));

    return norm(state.query).split(/\s+/).every((word) => text.includes(word));
  };

  const render = () => {
    const nodes = [];
    const { platform } = state;

    note.textContent = tr(PLATFORMS[platform].note);

    COMMAND_GROUPS.forEach((group) => {
      const list = group.commands.filter((command) => platformsOf(command).includes(platform) && matches(command, platform));

      if (!list.length) return;

      const section = document.createElement("section");

      section.className = "cgroup";
      section.innerHTML = `<div class="cgroup__head" data-fx><h2>${esc(group.title)}</h2><p>${esc(group.text)}</p></div>`;
      list.forEach((command) => section.append(card(command, platform)));
      nodes.push(section);
    });

    root.replaceChildren(...nodes);
    empty.hidden = nodes.length > 0;
    window.Fx.add($$("[data-fx]", root));
  };

  const select = (platform) => {
    state.platform = platform;
    $$("#seg button").forEach((button) => button.setAttribute("aria-selected", String(button.dataset.p === platform)));
    try { localStorage.setItem(SAVED, platform); } catch {}
    render();
  };

  $("#seg").addEventListener("click", (event) => {
    const button = event.target.closest("button");

    if (button) select(button.dataset.p);
  });

  input.addEventListener("input", () => {
    state.query = input.value.trim();
    render();
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest(".snippet");

    if (!button) return;

    const label = $(".snippet__copy", button);
    const original = label.textContent;

    navigator.clipboard.writeText(button.dataset.copy).then(() => {
      button.classList.add("ok");
      label.textContent = tr("Copiado!");
      setTimeout(() => {
        button.classList.remove("ok");
        label.textContent = original;
      }, 1400);
    }).catch(() => {});
  });

  let start = "fluxer";

  try {
    const saved = localStorage.getItem(SAVED);
    const hash = location.hash.slice(1);

    if (PLATFORMS[hash]) start = hash;
    else if (PLATFORMS[saved]) start = saved;
  } catch {}

  select(start);
})();

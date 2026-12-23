const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value.replace(/\binput\b/g, tag === "select" ? "sel" : "inp").replace(/\bbtn--small\b/g, "btn--sm");
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }

  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

function mount(target, ...nodes) {
  target.replaceChildren(...nodes.flat().filter((node) => node !== null && node !== undefined && node !== false));
}

const icon = (name) => el("i", { class: name, "aria-hidden": "true" });

const PLATFORM_LABEL = { fluxer: "Fluxer", discord: "Discord", stoat: "Stoat" };

const dateFormat = { format: (value) => new Intl.DateTimeFormat(document.documentElement.lang || "pt-BR", { dateStyle: "short", timeStyle: "short" }).format(value) };

function formatDate(timestamp) {
  return dateFormat.format(new Date(timestamp));
}

function avatarSource(item) {
  if (item.plataforma !== "discord" || !item.icone) return item.icone || item.avatar || item.avatarUrl;

  const file = item.icone.split("?")[0].split("/").pop();
  const hash = file.split(".")[0];
  if (!item.id || !/^(a_)?[a-f0-9]+$/i.test(hash)) return item.icone;
  const ext = hash.startsWith("a_") ? "gif" : "webp";
  return `https://cdn.discordapp.com/icons/${item.id}/${hash}.${ext}?size=128`;
}

function avatar(item, className = "") {
  const label = (item.nome || "?").charAt(0).toUpperCase();
  const wrapper = el("span", { class: `av ${className}`.trim() }, label);
  const source = avatarSource(item);

  if (source) {
    const image = el("img", { alt: "", referrerpolicy: "no-referrer" });

    image.addEventListener("load", () => mount(wrapper, image));
    image.src = source;
  }

  return wrapper;
}

function toast(message, type = "ok") {
  const item = el("div", { class: `toast on toast--${type}` }, icon(type === "ok" ? "ri-checkbox-circle-line" : "ri-error-warning-line"), el("span", {}, message));

  $("#toasts").append(item);
  setTimeout(() => item.classList.remove("on"), 3200);
  setTimeout(() => item.remove(), 3700);
}

function card(title, description, ...content) {
  return el("section", { class: "pcard" }, title && el("h3", {}, title),
    description && el("p", { class: "muted desc" }, description), ...content);
}

function pageHead(title, description, action) {
  return el("header", { class: "dpane__h" },
    el("div", {}, el("h2", {}, title), description && el("p", {}, description)), action);
}

function switchRow({ title, description, checked, disabled = false, onChange }) {
  const input = el("input", { type: "checkbox", class: "sw", checked, disabled, "aria-label": title });
  input.onchange = () => onChange(input.checked);
  return el("label", { class: "row" },
    el("span", { class: "row__t" }, el("strong", {}, title), el("small", {}, description)),
    input, el("i", { class: "sw__ui" }));
}

function badge(text, tone = "muted") {
  return el("span", { class: `badge badge--${tone}` }, text);
}

function emptyState(iconName, title, text) {
  return el("div", { class: "empty" }, icon(iconName), el("strong", {}, title), el("p", {}, text));
}

function confirmDialog(message) {
  return window.confirm(window.T ? window.T(message) : message);
}

function identidadePainel(conta, plataforma, servidor = false) {
  const tipo = servidor ? "Servidor" : "Usuário";
  const nome = conta.nome || conta.username || tipo;
  const rede = PLATFORM_LABEL[plataforma];
  const usuario = conta.username && "@" + conta.username.replace(/^@/, "");
  return el("div", { class: "identidade" },
    avatar({ ...conta, nome }),
    el("div", {},
      el("strong", { "data-no-i18n": true }, nome),
      usuario && el("span", { "data-no-i18n": true }, usuario),
      el("small", { class: "muted" }, [nome !== tipo && tipo, rede, conta.id].filter(Boolean).join(" · "))));
}

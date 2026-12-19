(function () {
  const { $, $$, norm, esc } = window.Util;
  const root = $("#faq");
  const empty = $("#faq-empty");
  const input = $("#q");
  const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const stem = (word) => (word.length > 5 ? word.slice(0, word.length - 2) : word);

  const build = () => FAQ_GROUPS.map((group) => {
    const section = document.createElement("section");

    section.className = "acc-group";
    section.dataset.fx = "";
    section.innerHTML = `<h2>${esc(group.title)}</h2>`;

    group.items.forEach((item) => {
      const details = document.createElement("details");

      details.className = "acc";
      details.dataset.text = norm(`${item.question} ${item.answer.replace(/<[^>]+>/g, " ")}`);
      details.innerHTML = `<summary><span>${item.question}</span>${PLUS}</summary><div class="faqa">${item.answer}</div>`;
      section.append(details);
    });

    return section;
  });

  const sections = build();

  root.append(...sections);
  window.Fx.add(sections);

  input.addEventListener("input", () => {
    const words = norm(input.value).split(/\s+/).filter(Boolean).map(stem);
    let shown = 0;

    sections.forEach((section) => {
      let any = false;

      $$(".acc", section).forEach((item) => {
        const hit = words.every((word) => item.dataset.text.includes(word));

        item.hidden = !hit;
        if (hit) { any = true; shown += 1; }
        if (words.length && hit) item.open = shown === 1;
        if (!words.length) item.open = false;
      });

      section.hidden = !any;
    });

    empty.hidden = shown > 0;
  });
})();

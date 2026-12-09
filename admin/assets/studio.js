// Forms and publishing work without JavaScript. These controls enhance the proof sheet.
const reveal = document.querySelector("[data-reveal]");
if (reveal) {
  reveal.hidden = false;
  reveal.onclick = () => {
    const input = reveal.previousElementSibling;
    input.type = input.type === "password" ? "text" : "password";
    reveal.setAttribute(
      "aria-label",
      input.type === "text" ? "Hide password" : "Show password",
    );
  };
}
const manuscript = document.querySelector("form.manuscript");
if (manuscript) {
  manuscript.addEventListener("submit", (e) => {
    const question = e.submitter?.dataset.confirm;
    if (question && !window.confirm(question)) e.preventDefault();
  });
  const preview = document.querySelector(".preview");
  const open = manuscript.querySelector("[data-preview]");
  open.hidden = false;
  open.onclick = () => {
    const data = new FormData(manuscript);
    const target = preview.querySelector("div");
    target.replaceChildren();
    const add = (tag, text) => {
      const node = document.createElement(tag);
      node.textContent = text;
      target.append(node);
    };
    add("h2", data.get("title") || "Untitled proof");
    add("p", data.get("dek"));
    for (let i = 0; i < 3; i++) {
      add("h3", data.get("heading" + i));
      data
        .get("body" + i)
        .split(/\n\s*\n/)
        .forEach((p) => add("p", p));
    }
    add("h3", "Field note");
    add("p", data.get("takeaway"));
    preview.showModal();
  };
  preview.querySelector("[data-close]").onclick = () => preview.close();
}
// Keep a running order a permutation: selecting an occupied slot swaps both slips.
for (const form of document.querySelectorAll(
  'form[action$="/films"],form[action$="/features"]',
)) {
  const slots = [...form.querySelectorAll("select[name=slot]")];
  let before = slots.map((s) => s.value);
  for (const slot of slots)
    slot.addEventListener("change", () => {
      const match = slots.find((s) => s !== slot && s.value === slot.value);
      if (match) match.value = before[slots.indexOf(slot)];
      before = slots.map((s) => s.value);
    });
}

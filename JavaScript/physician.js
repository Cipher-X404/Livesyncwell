// Progressive enhancement for the About hero. The settled layout and first note are plain HTML.
(() => {
  const hero = document.querySelector(".profile");
  if (!hero) return;
  const find = (selector) => hero.querySelector(selector);
  const frame = find(".guide-toggle"),
    next = find(".guide-next");
  const note = find(".profile-note"),
    copy = find(".note-copy");
  const pause = find(".profile-motion"),
    stage = find(".profile-stage");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia(
    "(hover: hover) and (pointer: fine) and (min-width:981px)",
  );
  const books = [
    ["The Daily Plate", find("#guide-page").textContent, "#f6bda2", "#cf754d"],
    [
      "A Walking Habit",
      "Choose a familiar route. Notice where a short walk fits naturally into your day.",
      "#c3d8bd",
      "#63836a",
    ],
    [
      "Room for Rest",
      "Put tomorrow’s first task on paper before closing the day. Give your attention a place to rest.",
      "#d8cde3",
      "#84758e",
    ],
  ];
  const letters = [
    copy.textContent,
    "I’ll sit down for lunch and give the meal my full attention.",
    "Before the day gets loud, I’ll take one quiet minute for myself.",
  ];
  const two = (n) => String(n + 1).padStart(2, "0");
  let book = 0,
    letter = 0,
    visible = false,
    paused = false,
    open = false;
  let elapsed = 0,
    bookTime = 0,
    timer;
  function showBook() {
    const [title, text, color, spine] = books[book];
    find(".guide-cover strong").textContent = title;
    find(".guide-cover").style.backgroundColor = color;
    find(".guide-cover").style.borderColor = spine;
    find("#guide-page").textContent = text;
    find("#guide-page").setAttribute("aria-hidden", String(!open));
    frame.setAttribute("aria-expanded", String(open));
    frame.setAttribute(
      "aria-label",
      open ? `${title}: ${text} Close guide` : `Open ${title}`,
    );
    find(".guide-index").textContent = two(book);
    find(".guide-corner").textContent = `FIG. ${two(book)}`;
  }
  function advance() {
    book = (book + 1) % books.length;
    open = false;
    bookTime = 0;
    showBook();
  }
  frame.onclick = () => {
    open = !open;
    bookTime = 0;
    showBook();
  };
  next.onclick = advance;
  frame.onkeydown = (e) => {
    if (e.key === "Escape" && open) {
      open = false;
      showBook();
    }
  };
  // Announce the whole note, never its individual keystrokes.
  copy.setAttribute("aria-hidden", "true");
  const accessible = document.createElement("span");
  accessible.className = "profile-sr";
  copy.after(accessible);
  function writeNote(staticMode) {
    const message = letters[letter];
    accessible.textContent = message;
    copy.textContent = staticMode
      ? message
      : message.slice(0, Math.floor(elapsed / 55));
    note.classList.toggle(
      "sealed",
      !staticMode && elapsed > message.length * 55 + 4000,
    );
    find(".note-number").textContent = two(letter);
  }
  function tick() {
    elapsed += 100;
    if (elapsed > letters[letter].length * 55 + 6200) {
      elapsed = 0;
      letter = (letter + 1) % letters.length;
    }
    writeNote(false);
    if (!open && !find(".profile-guide").matches(":hover,:focus-within"))
      bookTime += 100;
    if (bookTime >= 6500) advance();
  }
  function resetProof() {
    stage.classList.remove("proofing");
    stage.style.removeProperty("--drift");
  }
  function sync() {
    clearInterval(timer);
    pause.hidden = reduce.matches;
    pause.textContent = paused ? "Resume motion" : "Pause motion";
    if (reduce.matches || paused) {
      writeNote(true);
      resetProof();
      return;
    }
    if (visible && !document.hidden) timer = setInterval(tick, 100);
  }
  pause.onclick = () => {
    paused = !paused;
    sync();
  };
  stage.addEventListener("pointermove", (e) => {
    if (!fine.matches || reduce.matches || paused || e.pointerType === "touch")
      return;
    const r = stage.getBoundingClientRect(),
      x = e.clientX - r.left;
    stage.style.setProperty("--px", `${x}px`);
    stage.style.setProperty("--py", `${e.clientY - r.top}px`);
    stage.style.setProperty("--drift", `${(x / r.width - 0.5) * 14}px`);
    stage.classList.add("proofing");
  });
  stage.addEventListener("pointerleave", resetProof);
  reduce.addEventListener("change", sync);
  fine.addEventListener("change", resetProof);
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(hero);
  showBook();
  sync();
})();

// Reader settings apply only to articles and stay on this device.
(() => {
  const bar = document.querySelector(".reader-bar");
  if (!bar) return;
  const actions = bar.querySelector(".reader-actions");
  const settings = [
    ["large", actions.querySelector("[data-large]")],
    ["paper", actions.querySelector("[data-paper]")],
  ];
  const apply = (name, button, enabled) => {
    document.body.classList.toggle(`reader-${name}`, enabled);
    button.setAttribute("aria-pressed", String(enabled));
  };
  const load = () =>
    settings.forEach(([name, button]) => {
      try {
        apply(
          name,
          button,
          window.lswRememberReading?.() &&
            localStorage.getItem(`lsw.reader.${name}`) === "on",
        );
      } catch {
        /* Session controls still work. */
      }
    });
  load();
  actions.hidden = false;
  settings.forEach(([name, button]) =>
    button.addEventListener("click", () => {
      const enabled = button.getAttribute("aria-pressed") !== "true";
      apply(name, button, enabled);
      try {
        if (enabled && window.lswRememberReading?.())
          localStorage.setItem(`lsw.reader.${name}`, "on");
        else localStorage.removeItem(`lsw.reader.${name}`);
      } catch {
        /* Storage is optional. */
      }
      window.ScrollTrigger?.refresh();
    }),
  );
  actions
    .querySelector("[data-print]")
    .addEventListener("click", () => window.print());
  addEventListener("lsw:privacy", load);
  addEventListener("storage", load);
  addEventListener("pageshow", load);
  const links = [
    ...document.querySelectorAll(
      '.story-layout aside a[href^="#"],body[data-page="article"] .jumpbar a[href^="#"]',
    ),
  ];
  const sections = links.map((link) =>
    document.getElementById(link.hash.slice(1)),
  );
  let queued = false;
  const update = () => {
    queued = false;
    let current = -1;
    sections.forEach((section, i) => {
      if (section && section.getBoundingClientRect().top < innerHeight * 0.36)
        current = i;
    });
    links.forEach((link, i) => {
      if (i === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  const schedule = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  update();
})();

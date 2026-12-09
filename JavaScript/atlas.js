// Navigation and reading work without animation; GSAP enhances the atlas only.
(() => {
  const index = document.querySelector(".atlas-index");
  const gs = window.gsap;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (index) {
    const buttons = [...index.querySelectorAll("[data-set]")];
    const entries = [...index.querySelectorAll(".entry")];
    buttons.forEach((button) =>
      button.addEventListener("click", () => {
        if (button.getAttribute("aria-pressed") === "true") return;
        const animated = gs && window.Flip && !reduce.matches;
        const incoming = entries.filter(
          (el) => el.dataset.kind === button.dataset.set,
        );
        // Shared ids pair the two collections so the new plates inherit the old geometry.
        const state =
          animated && Flip.getState(entries.filter((el) => !el.hidden));
        buttons.forEach((el) =>
          el.setAttribute("aria-pressed", String(el === button)),
        );
        entries.forEach((el) => {
          el.hidden = !incoming.includes(el);
        });
        if (animated) {
          Flip.from(state, {
            targets: incoming,
            duration: 0.48,
            ease: "power3.out",
            scale: true,
          });
          gs.fromTo(
            incoming.map((el) => el.querySelector("img")),
            { clipPath: "inset(0 0 85% 0)" },
            {
              clipPath: "inset(0 0 0% 0)",
              duration: 0.55,
              stagger: 0.055,
              ease: "power3.out",
              overwrite: true,
            },
          );
        }
        window.ScrollTrigger?.refresh();
      }),
    );
    entries.forEach((el, i) => (el.dataset.flipId = `atlas-plate-${i % 3}`));
  }
  if (!gs || !window.ScrollTrigger || !window.Flip || !window.DrawSVGPlugin)
    return;
  gs.registerPlugin(ScrollTrigger, Flip, DrawSVGPlugin);
  const mm = gs.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    const cover = document.querySelector(".rhythm");
    if (cover) {
      const timeline = gs.timeline({ defaults: { ease: "power3.out" } });
      timeline
        .from(".cover-kicker,.issue", { y: 6, opacity: 0.3, duration: 0.35 })
        .from(
          ".rhythm h1>span",
          {
            yPercent: 15,
            clipPath: "inset(0 0 65% 0)",
            duration: 0.72,
            stagger: 0.075,
          },
          0,
        )
        .from(
          ".rhythm-body>p,.rhythm-actions",
          { y: 9, opacity: 0.55, duration: 0.52, stagger: 0.07 },
          0.15,
        )
        .from(".frame-caption path", { drawSVG: "0%", duration: 1.1 }, 0.12);
      gs.to(".rhythm-image", {
        yPercent: 7,
        scale: 1.05,
        ease: "none",
        scrollTrigger: {
          trigger: cover,
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });
    }
    // Drive a continuous line through the three-step sequence as the reader progresses.
    document.querySelectorAll(".bench-grid").forEach((grid) => {
      const lines = [...grid.children].map((cell) => {
        const line = document.createElement("span");
        line.className = "ink-trace";
        line.setAttribute("aria-hidden", "true");
        cell.prepend(line);
        return line;
      });
      gs.from(lines, {
        scaleX: 0,
        stagger: 0.4,
        ease: "none",
        scrollTrigger: {
          trigger: grid,
          start: "top 92%",
          end: "bottom 56%",
          scrub: 0.45,
        },
      });
    });
    document
      .querySelectorAll(".dispatch figure, .slab figure:has(img), .projection")
      .forEach((scene) => {
        gs.fromTo(
          scene.querySelector("img"),
          { scale: 1.07 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: {
              trigger: scene,
              start: "top bottom",
              end: "bottom center",
              scrub: 0.6,
            },
          },
        );
      });
    return () =>
      document.querySelectorAll(".ink-trace").forEach((line) => line.remove());
  });
})();

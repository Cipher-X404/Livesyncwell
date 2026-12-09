/* The edition is readable as ordinary static pages. Enhance only available controls. */
(() => {
  const $ = (q, root = document) => root.querySelector(q);
  const $$ = (q, root = document) => [...root.querySelectorAll(q)];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const gs = window.gsap;
  const mast = $(".atlas-mast");
  const updateMast = () =>
    mast.classList.toggle("scrolled", window.scrollY > 20);
  addEventListener("scroll", updateMast, { passive: true });
  updateMast();
  // The underline follows the reader's progress, including on non-animated pages.
  if (gs && window.ScrollTrigger && !motion.matches) {
    const line = document.createElement("span");
    line.className = "edition-progress";
    mast.append(line);
    gs.fromTo(
      line,
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: true },
      },
    );
  }

  const cover = $(".edition-cover");
  if (cover) {
    const stories = [
      [
        "BODY IN",
        "MOTION",
        "THE MOVEMENT ISSUE",
        "Finding a pace you can live with. A field guide to the unhurried art of everyday movement.",
      ],
      [
        "THE DAILY",
        "PLATE",
        "THE NUTRITION ISSUE",
        "A pot of beans, a handful of greens. Build a more varied plate from the food already in your kitchen.",
      ],
      [
        "AFTER",
        "HOURS",
        "THE MINDSET ISSUE",
        "A better night can begin on the other side of sleep. A field note on light, waking and the first hour of the day.",
      ],
    ];
    const plates = $$(".cover-plates img", cover);
    const fallback = $$(".rail-tabs a", cover);
    const films = [
      ["local", "A moment of movement"],
      ["kPfGr1SBm7c", "Metabolic flexibility"],
      ["QmOF0crdyRU", "Dopamine control"],
    ];
    const urls = fallback.map((a) => a.getAttribute("href"));
    const tabs = fallback.map((a) => {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = a.innerHTML;
      b.setAttribute("aria-pressed", String(a.dataset.cover === "0"));
      a.replaceWith(b);
      return b;
    });
    const pause = $(".cover-pause", cover),
      stamp = $(".edition-stamp b", cover),
      title = $("h1", cover);
    const block = $$(
      ".cover-section, h1 > span, .cover-dek, .cover-ctas",
      cover,
    );
    let current = 0,
      paused = motion.matches,
      inView = true,
      timer,
      sequence;
    const sync = () => {
      clearTimeout(timer);
      pause.setAttribute(
        "aria-label",
        paused ? "Start cover rotation" : "Pause cover rotation",
      );
      $("i", pause).className = paused ? "ri-play-fill" : "ri-pause-line";
      title.setAttribute("aria-live", paused ? "polite" : "off");
      if (!paused && !document.hidden && inView)
        timer = setTimeout(() => select((current + 1) % stories.length), 8000);
    };
    function select(i) {
      if (i === current) {
        sync();
        return;
      }
      sequence?.progress(1).kill();
      const prev = plates[current],
        next = plates[i];
      current = i;
      const [top, bottom, desk, dek] = stories[i],
        num = String(i + 1).padStart(2, "0");
      next.hidden = false;
      next.style.zIndex = "1";
      prev.style.zIndex = "0";
      cover.dataset.slide = String(i);
      title.children[0].textContent = top;
      title.children[1].replaceChildren(
        bottom,
        Object.assign(document.createElement("i"), { textContent: "." }),
      );
      $(".cover-section", cover).textContent = `Nº ${num}   /   ${desk}`;
      $(".cover-dek", cover).textContent = dek;
      $(".cover-ctas a", cover).href = urls[i];
      const film = $(".play-line", cover);
      [film.dataset.film, film.dataset.name] = films[i];
      film.setAttribute("aria-label", "Watch film: " + films[i][1]);
      stamp.textContent = num;
      tabs.forEach((t, k) => t.setAttribute("aria-pressed", String(k === i)));
      if (gs && !motion.matches) {
        sequence = gs
          .timeline({
            defaults: { ease: "power3.out" },
            onComplete: () => {
              prev.hidden = true;
            },
          })
          .fromTo(
            next,
            { clipPath: "inset(0 0 0 100%)" },
            { clipPath: "inset(0 0 0 0%)", duration: 0.8 },
            0,
          )
          .fromTo(
            block,
            { y: 16, opacity: 0.3 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.045,
              clearProps: "transform,opacity",
            },
            0,
          )
          .fromTo(
            stamp,
            { y: 12, opacity: 0.2 },
            { y: 0, opacity: 1, duration: 0.55 },
            0,
          );
      } else {
        prev.hidden = true;
        next.style.clipPath = "none";
      }
      sync();
    }
    tabs.forEach((t, i) =>
      t.addEventListener("click", () => {
        paused = true;
        select(i);
      }),
    );
    pause.hidden = false;
    // Do not change a link while someone is about to activate it.
    cover.addEventListener("focusin", (e) => {
      if (e.target !== pause) {
        paused = true;
        sync();
      }
    });
    cover.addEventListener("mouseenter", () => {
      clearTimeout(timer);
    });
    cover.addEventListener("mouseleave", sync);
    pause.addEventListener("click", () => {
      paused = !paused;
      sync();
    });
    motion.addEventListener("change", () => {
      paused = true;
      sequence?.progress(1);
      sync();
    });
    if ("IntersectionObserver" in window)
      new IntersectionObserver(([v]) => {
        inView = v.isIntersecting;
        sync();
      }).observe(cover);
    document.addEventListener("visibilitychange", sync);
    sync();
    if (gs && !motion.matches)
      gs.from(block, {
        y: 16,
        opacity: 0.55,
        duration: 0.65,
        stagger: 0.045,
        ease: "power3.out",
        clearProps: "transform,opacity",
      });
  }

  const storageKey = "lsw.saved.v1";
  function saved() {
    try {
      const ids = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return Array.isArray(ids) ? ids : [];
    } catch {
      return [];
    }
  }
  $$("[data-save]").forEach((btn) => {
    const id = btn.dataset.save;
    const paint = () => {
      const active = saved().includes(id);
      btn.setAttribute("aria-pressed", String(active));
      $("span", btn).textContent = active ? "Saved" : "Save story";
      $("i", btn).className = active ? "ri-bookmark-fill" : "ri-bookmark-line";
    };
    btn.hidden = false;
    paint();
    addEventListener("storage", paint);
    btn.addEventListener("click", () => {
      const ids = new Set(saved());
      if (ids.has(id)) ids.delete(id);
      else ids.add(id);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...ids]));
        paint();
      } catch {
        $("span", btn).textContent = "Storage unavailable";
      }
    });
  });
  const search = $("#find-story");
  if (search) {
    const desk = $("#desk"),
      rows = $$(".library .listing");
    $(".library-controls").hidden = false;
    const filter = () => {
      const query = search.value.trim().toLowerCase(),
        ids = saved();
      let count = 0;
      rows.forEach((row) => {
        const match =
          (desk.value === "All stories" ||
            row.dataset.desk === desk.value ||
            (desk.value === "Saved stories" &&
              ids.includes(row.dataset.key))) &&
          (row.textContent + " " + row.dataset.key.replaceAll("-", " "))
            .toLowerCase()
            .includes(query);
        row.hidden = !match;
        if (match) count++;
      });
      $("#find-status").textContent = count
        ? `${count} ${count === 1 ? "story" : "stories"} in view`
        : desk.value === "Saved stories" && !ids.length
          ? "No saved stories yet. Open a story and choose Save story."
          : "No matches. Try another subject or collection.";
    };
    search.addEventListener("input", filter);
    desk.addEventListener("change", filter);
    addEventListener("pageshow", filter);
    addEventListener("storage", filter);
    filter();
  }
  if (gs && window.ScrollTrigger) {
    const mm = gs.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Animate on entry, never hide copy while a reader waits for JavaScript.
      $$(
        ".shelf-head,.atlas-heading,.dispatch h2,.desk-layout>h2,.bench>h2,.story-prose section,.handoff h2,.note h2,.filmrow,.desk-paths",
      ).forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 94%",
          once: true,
          onEnter: () =>
            gs.from(el, {
              y: 24,
              opacity: 0.45,
              duration: 0.68,
              ease: "power3.out",
              clearProps: "transform,opacity",
            }),
        });
      });
    });
  }
})();

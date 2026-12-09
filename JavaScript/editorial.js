(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const menu = $(".menu"),
    nav = $("#navigation");
  function toggleMenu(open) {
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation",
    );
    $("i", menu).className = open ? "ri-close-line" : "ri-menu-line";
  }
  menu.addEventListener("click", () =>
    toggleMenu(!nav.classList.contains("open")),
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      toggleMenu(false);
      menu.focus();
    }
  });

  const features = [
    [
      "Wellness,",
      "in motion.",
      "A physician-led journal on nutrition, movement and mind.",
      "For the way you actually live.",
      "ridgeline",
      "Runner crossing a mountain ridge",
      "Movement",
      "local",
      "A moment of movement",
    ],
    [
      "Food,",
      "in focus.",
      "A closer look at the way we fuel the body.",
      "From everyday meals to metabolic flexibility.",
      "tomatoes",
      "Sunlit heirloom tomatoes",
      "Nutrition",
      "kPfGr1SBm7c",
      "Metabolic flexibility",
    ],
    [
      "Space",
      "to think.",
      "Field notes on attention, rest and recovery.",
      "What happens when we give the mind a little room?",
      "surf",
      "Waves breaking on a quiet coast",
      "Mindset",
      "QmOF0crdyRU",
      "Dopamine control",
    ],
  ];
  if ($(".cover")) {
    let pos = 0;
    const change = (step) => {
      pos = (pos + step + features.length) % features.length;
      const [first, last, description, end, img, alt, category, id, name] =
        features[pos];
      $(".cover-img").src = `Media/${img}.jpg`;
      $(".cover-img").alt = alt;
      $(".cover-copy h1").innerHTML = `${first}<br><em>${last}</em>`;
      $(".cover-copy>p").innerHTML = `${description}<br class="wide"> ${end}`;
      $(".filmplay").dataset.film = id;
      $(".filmplay").dataset.name = name;
      $(".current").textContent = `0${pos + 1}`;
      $(".segments").classList.add("changed");
      document
        .querySelectorAll(".segments b")
        .forEach((bar, i) => bar.classList.toggle("selected", i === pos));
      $(".credit").innerHTML =
        `<i class="ri-focus-3-line"></i> FIELD STUDY &nbsp; 00${pos + 1} &nbsp; / &nbsp; ${category}`;
    };
    $(".prev").onclick = () => change(-1);
    $(".next").onclick = () => change(1);
  }
  if ($("[data-film]")) {
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-labelledby", "film-title");
    dialog.innerHTML =
      '<header><h2 id="film-title"></h2><button type="button" aria-label="Close film"><i class="ri-close-line"></i></button></header><div class="screen"></div>';
    document.body.append(dialog);
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-film]");
      if (!trigger) return;
      const id = trigger.dataset.film,
        title = trigger.dataset.name;
      $("#film-title").textContent = title;
      if (id === "local") {
        $(".screen").innerHTML =
          '<video controls autoplay playsinline src="Media/129423-744370596_medium.mp4"></video>';
      } else {
        const url =
          "https://www.youtube-nocookie.com/embed/" +
          encodeURIComponent(id) +
          "?autoplay=1&playsinline=1";
        const frame = document.createElement("iframe");
        frame.title = title;
        frame.src = url;
        frame.allow = "autoplay; fullscreen; picture-in-picture";
        frame.allowFullscreen = true;
        const external = document.createElement("a");
        external.textContent = "Watch on YouTube ↗";
        external.href =
          "https://www.youtube.com/watch?v=" + encodeURIComponent(id);
        external.target = "_blank";
        external.rel = "noopener noreferrer";
        $(".screen").replaceChildren(frame, external);
      }
      dialog.showModal();
    });
    $("button", dialog).onclick = () => dialog.close();
    dialog.addEventListener("click", (e) => {
      if (
        e.target === dialog &&
        !dialog.contains(
          document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest("header,.screen"),
        )
      )
        dialog.close();
    });
    dialog.addEventListener("close", () => $(".screen").replaceChildren());
  }
  $("#enquiry")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const body = `Hello LifeSyncWell,\n\nI would like to request a ${data.get("visit").toLowerCase()}. Please let me know the available times.\n\n${data.get("client")}`;
    location.href =
      "mailto:hello@livesyncwell.com?subject=Appointment%20enquiry&body=" +
      encodeURIComponent(body);
    $('[role="status"]', e.target).textContent =
      "Send the draft from your email app to complete your request. If it did not open, email hello@livesyncwell.com directly.";
  });
})();

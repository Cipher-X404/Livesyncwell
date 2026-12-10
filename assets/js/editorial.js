(() => {
  const media = new URL("../media/", document.currentScript.src);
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
  const mast = menu.closest(".atlas-mast");
  menu.addEventListener("click", () => {
    const opening = !nav.classList.contains("open");
    toggleMenu(opening);
    // The links precede the button in the DOM. Enter the open panel rather
    // than leaving keyboard users to tab straight past it into the article.
    if (opening) nav.querySelector("a").focus();
  });
  mast.classList.add("nav-ready");
  matchMedia("(max-width: 1050px)").addEventListener("change", () => toggleMenu(false));
  mast.addEventListener("focusout", (e) => {
    if (!mast.contains(e.relatedTarget)) toggleMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      toggleMenu(false);
      menu.focus();
    }
  });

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
          `<lsw-player><video controls autoplay playsinline aria-label="A moment of movement" poster="${media}track.jpg" src="${media}129423-744370596_medium.mp4"></video></lsw-player>`;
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

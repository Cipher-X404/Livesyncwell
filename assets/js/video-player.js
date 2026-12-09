// Enhance a standard <video controls> in place; no framework or player service.
(() => {
  const time = (seconds) => {
    const n = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  };
  class JournalPlayer extends HTMLElement {
    connectedCallback() {
      const video = this.querySelector("video");
      if (!video || this.querySelector(".vp-controls")) return;
      const dock = document.createElement("div");
      dock.className = "vp-controls";
      dock.setAttribute("role", "group");
      dock.setAttribute("aria-label", "Video controls");
      dock.innerHTML = `<div class="vp-track"><span class="vp-current">0:00</span><input type="range" class="vp-seek" min="0" max="100" step="0.1" value="0" aria-label="Seek video" disabled><span class="vp-duration">0:00</span></div>
        <div class="vp-actions"><button class="vp-play" type="button" aria-label="Play"><i class="ri-play-fill" aria-hidden="true"></i></button>
        <button class="vp-mute" type="button" aria-label="Mute"><i class="ri-volume-up-line" aria-hidden="true"></i></button><input class="vp-volume" type="range" min="0" max="100" value="100" aria-label="Volume">
        <div class="vp-rates" role="group" aria-label="Playback speed">${[0.5, 1, 1.5, 2].map((r) => `<button type="button" data-rate="${r}" aria-pressed="${r === 1}" aria-label="${r} times speed">${r}×</button>`).join("")}</div><button class="vp-expand" type="button" aria-label="Full screen"><i class="ri-fullscreen-line" aria-hidden="true"></i></button></div>`;
      this.append(dock);
      const pick = (selector) => dock.querySelector(selector);
      const seek = pick(".vp-seek"),
        volume = pick(".vp-volume"),
        play = pick(".vp-play"),
        mute = pick(".vp-mute"),
        expand = pick(".vp-expand");
      const fill = (el) => el.style.setProperty("--fill", `${el.value}%`);
      const icon = (button, name, label) => {
        button.querySelector("i").className = `ri-${name}`;
        button.setAttribute("aria-label", label);
        button.title = label;
      };
      function clock() {
        const finite = Number.isFinite(video.duration) && video.duration > 0;
        seek.disabled = !finite;
        seek.value = finite ? (100 * video.currentTime) / video.duration : 0;
        fill(seek);
        pick(".vp-current").textContent = time(video.currentTime);
        pick(".vp-duration").textContent = time(video.duration);
        seek.setAttribute(
          "aria-valuetext",
          `${time(video.currentTime)} of ${time(video.duration)}`,
        );
      }
      const state = () => {
        const active = !video.paused && !video.ended;
        this.classList.toggle("vp-playing", active);
        icon(
          play,
          active ? "pause-fill" : "play-fill",
          active ? "Pause" : "Play",
        );
      };
      function sound() {
        const quiet = video.muted || video.volume === 0;
        volume.value = quiet ? 0 : Math.round(video.volume * 100);
        fill(volume);
        icon(
          mute,
          quiet
            ? "volume-mute-line"
            : video.volume > 0.5
              ? "volume-up-line"
              : "volume-down-line",
          quiet ? "Unmute" : "Mute",
        );
      }
      const status = document.createElement("div");
      status.className = "vp-message";
      status.setAttribute("role", "status");
      this.append(status);
      function failed() {
        status.replaceChildren("This video could not be played. ");
        const a = document.createElement("a");
        a.href = video.currentSrc || video.src;
        a.textContent = "Open the video file";
        status.append(a);
      }
      const toggle = async () => {
        if (!video.paused && !video.ended) {
          video.pause();
          return;
        }
        try {
          await video.play();
        } catch (e) {
          if (e.name === "NotSupportedError") failed();
          else if (e.name !== "AbortError")
            status.textContent =
              "Playback did not start. Select Play to try again.";
        }
      };
      video.addEventListener("click", toggle);
      play.onclick = toggle;
      mute.onclick = () => {
        if (video.muted || !video.volume) {
          if (!video.volume) video.volume = 1;
          video.muted = false;
        } else video.muted = true;
      };
      volume.oninput = () => {
        video.volume = Number(volume.value) / 100;
        video.muted = video.volume === 0;
        sound();
      };
      seek.oninput = () => {
        if (!seek.disabled) {
          video.currentTime = (Number(seek.value) * video.duration) / 100;
          clock();
        }
      };
      const rates = [...dock.querySelectorAll("[data-rate]")];
      rates.forEach(
        (btn) =>
          (btn.onclick = () => {
            video.playbackRate = Number(btn.dataset.rate);
          }),
      );
      video.addEventListener("ratechange", () =>
        rates.forEach((btn) =>
          btn.setAttribute(
            "aria-pressed",
            String(Number(btn.dataset.rate) === video.playbackRate),
          ),
        ),
      );
      if (document.fullscreenEnabled && this.requestFullscreen) {
        expand.onclick = async () => {
          try {
            if (document.fullscreenElement === this)
              await document.exitFullscreen();
            else await this.requestFullscreen();
          } catch {
            status.textContent = "Full screen is unavailable in this view.";
          }
        };
        this.addEventListener("fullscreenchange", () =>
          icon(
            expand,
            document.fullscreenElement === this
              ? "fullscreen-exit-line"
              : "fullscreen-line",
            document.fullscreenElement === this
              ? "Exit full screen"
              : "Full screen",
          ),
        );
      } else expand.hidden = true;
      ["timeupdate", "durationchange", "loadedmetadata", "emptied"].forEach(
        (ev) => video.addEventListener(ev, clock),
      );
      ["play", "pause", "ended"].forEach((ev) =>
        video.addEventListener(ev, state),
      );
      video.addEventListener("playing", () => status.replaceChildren());
      video.addEventListener("error", failed);
      video.addEventListener("volumechange", sound);
      state();
      clock();
      sound();
      video.controls = false;
      if (video.error) failed();
    }
    disconnectedCallback() {
      this.querySelector("video")?.pause();
    }
  }
  if ("customElements" in window && !customElements.get("lsw-player"))
    customElements.define("lsw-player", JournalPlayer);
})();

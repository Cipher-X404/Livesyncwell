// Only the consent receipt is essential. Reader type/paper settings are opt-in.
(() => {
  const key = "lsw_choice_v1";
  const choice = () =>
    document.cookie
      .split("; ")
      .find((part) => part.startsWith(key + "="))
      ?.slice(key.length + 1);
  window.lswRememberReading = () => choice() === "reader";
  const purge = () => {
    try {
      for (const k of ["lsw.reader.large", "lsw.reader.paper"])
        localStorage.removeItem(k);
    } catch {
      /* Storage may be unavailable. */
    }
  };
  if (!window.lswRememberReading()) purge();
  const panel = document.createElement("aside");
  panel.className = "consent-slip";
  panel.setAttribute("aria-labelledby", "consent-title");
  panel.hidden = true;
  panel.innerHTML = `<p class="postal-code">LSW / PRIVACY NOTE</p><h2 id="consent-title">Your cookie choice<span>.</span></h2><p>Essential cookies keep forms working. Allow reader preferences to remember type size and night paper between visits. No advertising cookies.</p><div><button type="button" data-choice="essential">Essential only</button><button type="button" data-choice="reader">Allow preferences</button></div><a href="privacy.html#cookie-settings">Privacy &amp; storage ↗</a>`;
  panel.querySelector("a").href = new URL("../../pages/privacy.html#cookie-settings", document.currentScript.src);
  document.body.append(panel);
  let opener = null;
  const show = (focus = false) => {
    panel.hidden = false;
    if (focus) panel.querySelector("button").focus();
  };
  const close = (value) => {
    document.cookie = `${key}=${value}; Path=/; Max-Age=15552000; ${location.protocol === "https:" ? "Secure; SameSite=None; Partitioned" : "SameSite=Lax"}`;
    if (value !== "reader") purge();
    panel.hidden = true;
    window.dispatchEvent(new CustomEvent("lsw:privacy", { detail: value }));
    opener?.focus();
  };
  panel
    .querySelectorAll("[data-choice]")
    .forEach((btn) => (btn.onclick = () => close(btn.dataset.choice)));
  document.querySelectorAll("[data-cookie-settings]").forEach((btn) => {
    btn.hidden = false;
    btn.onclick = () => {
      opener = btn;
      show(true);
    };
  });
  if (!["essential", "reader"].includes(choice())) show();
})();

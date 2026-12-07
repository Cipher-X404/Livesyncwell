/* ============================================
   LifeSyncWell - home2.js
   Editorial index: masthead reveal, ticker,
   pinned protocol passes, counters, manifestos.
   ============================================ */

(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

    /* ---------- Masthead: line-by-line rise ---------- */
    function initMasthead() {
        if (!window.gsap || reduceMotion) return;
        var lines = document.querySelectorAll(".h2-line-in");
        if (!lines.length) return;
        var tl = gsap.timeline({ defaults: { ease: "lsw" } });
        tl.from(".navbar", { y: -30, opacity: 0, duration: 0.7 })
          .from(lines, { yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.12 }, "-=0.3")
          .from(".h2-masthead__lede", { y: 16, opacity: 0, duration: 0.6 }, "-=0.45")
          .from(".h2-masthead__actions", { y: 14, opacity: 0, duration: 0.5 }, "-=0.4")
          .from(".h2-masthead__hero img", { scale: 1.12, duration: 1.4, ease: "power2.out" }, "-=0.9")
          .from(".h2-masthead__ticker", { opacity: 0, duration: 0.6 }, "-=0.6");
    }

    /* ---------- Ticker: seamless marquee ---------- */
    function initTicker() {
        var track = document.getElementById("h2Ticker");
        if (!track || !window.gsap || reduceMotion) return;
        // duplicate content for seamless loop
        track.innerHTML += track.innerHTML;
        var half = track.scrollWidth / 2;
        gsap.to(track, {
            x: -half,
            duration: 28,
            ease: "none",
            repeat: -1,
            modifiers: {
                x: function (x) {
                    var v = parseFloat(x);
                    return (v % half) + "px";
                }
            }
        });
    }

    /* ---------- Index rows: peek image follows cursor ---------- */
    function initIndexPeek() {
        if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        var rows = document.querySelectorAll(".h2-index__row");
        if (!rows.length || !window.gsap) return;

        rows.forEach(function (row) {
            var peek = row.querySelector(".h2-index__peek");
            if (!peek) return;
            var xTo = gsap.quickTo(peek, "x", { duration: 0.5, ease: "power3.out" });
            var yTo = gsap.quickTo(peek, "y", { duration: 0.5, ease: "power3.out" });

            gsap.set(peek, { opacity: 0, scale: 0.94 });

            row.addEventListener("mousemove", function (e) {
                var rect = row.getBoundingClientRect();
                xTo(e.clientX - rect.left + 24);
                yTo(e.clientY - rect.top - 60);
            });
            row.addEventListener("mouseenter", function () {
                gsap.to(peek, { opacity: 1, scale: 1, duration: 0.35, ease: "power2.out" });
            });
            row.addEventListener("mouseleave", function () {
                gsap.to(peek, { opacity: 0, scale: 0.94, duration: 0.3, ease: "power2.in" });
            });
        });
    }

    /* ---------- Pinned protocol: 4 passes scrubbed ---------- */
    function initProtocol() {
        if (!window.gsap || !window.ScrollTrigger) return;
        var section = document.getElementById("h2Protocol");
        var steps = gsap.utils.toArray(".h2-protocol__step");
        var bar = document.getElementById("h2ProtocolBar");
        var stage = document.querySelector(".h2-protocol__stage");
        if (!section || steps.length < 2 || !stage) return;

        // Reduced motion: show every pass stacked (CSS default is already
        // stacked; just make sure the active state and bar reflect it)
        if (reduceMotion) {
            steps.forEach(function (s) { s.classList.add("is-active"); });
            if (bar) bar.style.transform = "scaleX(1)";
            return;
        }

        var mm = gsap.matchMedia();

        // Desktop: enhance to one-pass-at-a-time, pin + scrub through passes
        mm.add("(min-width: 900px)", function () {
            stage.classList.add("is-enhanced");
            var tl = gsap.timeline({
                scrollTrigger: {
                    trigger: section,
                    start: "top top",
                    end: "+=300%",
                    scrub: 0.6,
                    pin: ".h2-protocol__pin",
                    anticipatePin: 1,
                    onUpdate: function (self) {
                        if (bar) bar.style.transform = "scaleX(" + self.progress + ")";
                        var idx = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
                        steps.forEach(function (s, i) {
                            s.classList.toggle("is-active", i === idx);
                        });
                    }
                }
            });
            // hold each pass; timeline length = steps count
            tl.to({}, { duration: steps.length });
            return function () {
                stage.classList.remove("is-enhanced");
                steps.forEach(function (s, i) { s.classList.toggle("is-active", i === 0); });
                if (bar) bar.style.transform = "scaleX(0)";
            };
        });

        // Mobile: stacked (CSS default), gentle reveal per pass, no pin
        mm.add("(max-width: 899px)", function () {
            steps.forEach(function (s) {
                s.classList.add("is-active");
                gsap.from(s, {
                    y: 20, opacity: 0, duration: 0.5, ease: "power2.out",
                    scrollTrigger: { trigger: s, start: "top 88%", once: true }
                });
            });
            if (bar) gsap.set(bar, { scaleX: 1 });
        });
    }

    /* ---------- Counters ---------- */
    function initCounters() {
        if (!window.gsap || !window.ScrollTrigger) return;
        document.querySelectorAll("[data-count]").forEach(function (el) {
            var target = parseInt(el.getAttribute("data-count"), 10) || 0;
            if (reduceMotion || target === 0) { el.textContent = target.toLocaleString(); return; }
            var obj = { v: 0 };
            gsap.to(obj, {
                v: target,
                duration: 1.6,
                ease: "power2.out",
                scrollTrigger: { trigger: el, start: "top 90%", once: true },
                onUpdate: function () { el.textContent = Math.round(obj.v).toLocaleString(); }
            });
        });
    }

    /* ---------- Section heads + journal cards ---------- */
    function initReveals() {
        if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;
        gsap.utils.toArray(".h2-section-head").forEach(function (el) {
            gsap.from(el.children, {
                y: 14, opacity: 0, duration: 0.5, stagger: 0.08, ease: "power2.out",
                scrollTrigger: { trigger: el, start: "top 90%", once: true }
            });
        });
        gsap.from(".h2-journal__grid > *", {
            y: 24, opacity: 0, duration: 0.6, stagger: 0.1, ease: "power2.out",
            scrollTrigger: { trigger: ".h2-journal__grid", start: "top 85%", once: true }
        });
        // Manifesto quote: scramble-in once (ScrambleText) or plain fade
        var quote = document.getElementById("h2Manifesto");
        if (quote && window.ScrambleTextPlugin) {
            var full = quote.textContent;
            gsap.to(quote, {
                duration: 2.2,
                ease: "none",
                scrambleText: { text: full, chars: "upperCase", speed: 0.4, revealDelay: 0.2 },
                scrollTrigger: { trigger: quote, start: "top 85%", once: true }
            });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        initMasthead();
        initTicker();
        initIndexPeek();
        initProtocol();
        initCounters();
        initReveals();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
})();

/* ============================================
   LifeSyncWell - home2.js
   Editorial index: masthead reveal, ticker,
   pinned protocol passes, counters, manifestos.
   ============================================ */

(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

    /* ---------- Architectural Dossier Hero: reveal + interactive folio ---------- */
    function initMasthead() {
        if (!window.gsap || reduceMotion) return;
        var lines = document.querySelectorAll(".h2-line-in");
        if (!lines.length) return;
        var tl = gsap.timeline({ defaults: { ease: "lsw" } });
        tl.from(".h2-hero__img", { scale: 1.09, opacity: 0.45, duration: 1.35, ease: "power2.out" })
          .from(".h2-hero__bar", { y: -10, opacity: 0, duration: 0.55 }, 0.08)
          .from(lines, { yPercent: 108, opacity: 0, duration: 0.85, stagger: 0.11 }, 0.15)
          .from(".h2-hero__lede", { y: 16, opacity: 0, duration: 0.6 }, 0.45)
          .from(".h2-hero__actions", { y: 14, opacity: 0, duration: 0.55 }, 0.56)
          .from(".h2-folio", { y: 24, opacity: 0, duration: 0.75 }, 0.38)
          .from(".h2-rail__item", { y: 12, opacity: 0, duration: 0.45, stagger: 0.06 }, 0.62);
    }

    function initHeroDepth() {
        var hero = document.querySelector(".h2-hero");
        var img = document.getElementById("h2HeroImg");
        if (!hero || !img || !window.gsap || reduceMotion) return;
        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

        var xTo = gsap.quickTo(img, "x", { duration: 0.9, ease: "power3.out" });
        var yTo = gsap.quickTo(img, "y", { duration: 0.9, ease: "power3.out" });

        hero.addEventListener("mousemove", function (e) {
            var rect = hero.getBoundingClientRect();
            var nx = (e.clientX - rect.left) / rect.width - 0.5;
            var ny = (e.clientY - rect.top) / rect.height - 0.5;
            xTo(-nx * 18);
            yTo(-ny * 12);
        });
        hero.addEventListener("mouseleave", function () {
            xTo(0);
            yTo(0);
        });
    }

    function initFolio() {
        var tabs = Array.prototype.slice.call(document.querySelectorAll(".h2-folio__tab"));
        var body = document.getElementById("h2FolioPanel");
        var kicker = document.getElementById("folioKicker");
        var dose = document.getElementById("folioDose");
        var note = document.getElementById("folioNote");
        var input = document.getElementById("folioInput");
        var lab = document.getElementById("folioLab");
        var link = document.getElementById("folioLink");
        var linkText = document.getElementById("folioLinkText");
        var toolText = document.getElementById("folioToolText");
        var cadenceBar = document.querySelector(".h2-folio__line i");
        if (!tabs.length || !body) return;

        var SPECIMENS = {
            nutrition: {
                kicker: "System 01 \u2014 Nutrition Architecture",
                dose: "16:8 window \u00b7 1.6 g/kg protein \u00b7 30 g fibre",
                note: "Stabilize post-prandial glucose and preserve lean mass without turning dinner into a spreadsheet.",
                input: "Meal timing & amino threshold",
                lab: "Fasting insulin, HbA1c, apoB",
                href: "nutrition.html",
                linkLabel: "Explore Nutrition",
                toolLabel: "Protein & fasting tools",
                progress: 0.42
            },
            movement: {
                kicker: "System 02 \u2014 Body Engineering",
                dose: "120 min Zone 2 \u00b7 2\u00d7 heavy load \u00b7 8,000 steps",
                note: "Expand mitochondrial capacity and structural force production before layering high-intensity sprints.",
                input: "Aerobic base & progressive load",
                lab: "Resting HR, VO2 proxy, grip & hinge",
                href: "movement.html",
                linkLabel: "Explore Movement",
                toolLabel: "Zone 2 HR calculator",
                progress: 0.72
            },
            mindset: {
                kicker: "System 03 \u2014 Cognitive OS",
                dose: "7.5 h sleep window \u00b7 2 \u00d7 90 min focus \u00b7 thermal contrast",
                note: "Rebuild natural adenosine sleep pressure and guard deep cognitive bandwidth from morning noise.",
                input: "Sleep boundary & ultradian blocks",
                lab: "Morning HRV, sleep latency, recall",
                href: "mindset.html",
                linkLabel: "Explore Mindset",
                toolLabel: "Fasting & rhythm tools",
                progress: 1
            }
        };

        function selectTab(tab) {
            var key = tab.getAttribute("data-folio");
            var data = SPECIMENS[key];
            if (!data) return;

            tabs.forEach(function (t) {
                var active = t === tab;
                t.classList.toggle("is-active", active);
                t.setAttribute("aria-selected", active ? "true" : "false");
            });

            if (cadenceBar) cadenceBar.style.transform = "scaleX(" + data.progress + ")";

            body.classList.add("is-swapping");
            window.setTimeout(function () {
                if (kicker) kicker.textContent = data.kicker;
                if (dose) dose.textContent = data.dose;
                if (note) note.textContent = data.note;
                if (input) input.textContent = data.input;
                if (lab) lab.textContent = data.lab;
                if (link) link.setAttribute("href", data.href);
                if (linkText) linkText.textContent = data.linkLabel;
                if (toolText) toolText.textContent = data.toolLabel;
                body.classList.remove("is-swapping");
            }, reduceMotion ? 0 : 120);
        }

        tabs.forEach(function (tab, idx) {
            tab.addEventListener("click", function () { selectTab(tab); });
            tab.addEventListener("keydown", function (e) {
                if (e.key === "ArrowRight") {
                    e.preventDefault();
                    var next = tabs[(idx + 1) % tabs.length];
                    next.focus();
                    selectTab(next);
                } else if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    var prev = tabs[(idx - 1 + tabs.length) % tabs.length];
                    prev.focus();
                    selectTab(prev);
                }
            });
        });
    }

    /* ---------- Credentials marquee ---------- */
    function marquee(track, duration) {
        if (!track || !window.gsap || reduceMotion) return;
        track.innerHTML += track.innerHTML;
        var half = track.scrollWidth / 2;
        gsap.to(track, {
            x: -half,
            duration: duration,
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

    function initTickers() {
        marquee(document.getElementById("h2Credentials"), 34);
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
        // Tiers: staggered rise
        gsap.from(".h2-tier", {
            y: 26, opacity: 0, duration: 0.6, stagger: 0.12, ease: "power2.out",
            scrollTrigger: { trigger: ".h2-tiers__grid", start: "top 85%", once: true }
        });
        // Standards: rows cascade, numbers a beat later
        gsap.from(".h2-standards__item", {
            y: 22, opacity: 0, duration: 0.55, stagger: 0.1, ease: "power2.out",
            scrollTrigger: { trigger: ".h2-standards__list", start: "top 85%", once: true }
        });
        // Founder letter: portrait clip-reveal + copy rise
        var letter = document.querySelector(".h2-letter");
        if (letter) {
            gsap.from(".h2-letter__portrait", {
                clipPath: "inset(0 0 100% 0)", duration: 1.1, ease: "power3.out",
                scrollTrigger: { trigger: letter, start: "top 80%", once: true }
            });
            gsap.from(".h2-letter__body > *", {
                y: 20, opacity: 0, duration: 0.6, stagger: 0.09, ease: "power2.out",
                scrollTrigger: { trigger: letter, start: "top 78%", once: true }
            });
            // Portrait parallax (image is112% tall inside the crop)
            gsap.fromTo(".h2-letter__portrait img", { yPercent: -6 }, {
                yPercent: 6, ease: "none",
                scrollTrigger: { trigger: letter, start: "top bottom", end: "bottom top", scrub: true }
            });
        }
        // Coffee support: body rise + cup pop
        gsap.from(".h2-coffee__body > *", {
            y: 20, opacity: 0, duration: 0.6, stagger: 0.09, ease: "power2.out",
            scrollTrigger: { trigger: ".h2-coffee", start: "top 85%", once: true }
        });
        gsap.from(".h2-coffee__cup", {
            scale: 0.85, opacity: 0, duration: 0.7, ease: "power2.out",
            scrollTrigger: { trigger: ".h2-coffee", start: "top 80%", once: true }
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
        initHeroDepth();
        initFolio();
        initTickers();
        initIndexPeek();
        initProtocol();
        initCounters();
        initReveals();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
})();

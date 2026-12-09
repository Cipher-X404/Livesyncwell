/* ============================================
   LifeSyncWell - pillar.js
   Shared by nutrition / movement / mindset:
   hero reveal, sticky topic index, section
   highlight, quiet scroll reveals.
   ============================================ */

(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

    function initHero() {
        if (!window.gsap || reduceMotion) return;
        var tl = gsap.timeline({ defaults: { ease: "lsw" } });
        tl.from(".navbar", { y: -30, opacity: 0, duration: 0.7 })
          .from(".pillar-hero__eyebrow", { y: 12, opacity: 0, duration: 0.5 }, "-=0.3")
          .from(".pillar-hero__title", { y: 24, opacity: 0, duration: 0.8 }, "-=0.3")
          .from(".pillar-hero__lede", { y: 16, opacity: 0, duration: 0.6 }, "-=0.5")
          .from(".pillar-hero__stats > div", { y: 14, opacity: 0, duration: 0.5, stagger: 0.08 }, "-=0.4")
          .from(".pillar-hero__figure img", { scale: 1.08, opacity: 0, duration: 1.1, ease: "power2.out" }, "-=0.9");
    }

    function initIndexSpy() {
        var links = document.querySelectorAll(".pillar-index a");
        if (!links.length) return;
        var map = {};
        links.forEach(function (a) {
            var id = a.getAttribute("href").slice(1);
            var sec = document.getElementById(id);
            if (sec) map[id] = { link: a, sec: sec };
        });

        function onScroll() {
            var pos = window.scrollY + 140;
            var current = null;
            Object.keys(map).forEach(function (id) {
                if (map[id].sec.offsetTop <= pos) current = id;
            });
            links.forEach(function (a) {
                a.classList.toggle("is-active", a.getAttribute("href") === "#" + current);
            });
        }
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }

    function initReveals() {
        if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;

        if (window.SplitText) {
            document.querySelectorAll(".topic-section__title").forEach(function (el) {
                var split = new SplitText(el, { type: "lines" });
                gsap.from(split.lines, {
                    yPercent: 108, opacity: 0, duration: 0.7, ease: "power3.out",
                    scrollTrigger: { trigger: el, start: "top 90%", once: true }
                });
            });
        }

        gsap.utils.toArray(".topic-section__grid").forEach(function (grid) {
            gsap.from(grid.children, {
                y: 16, opacity: 0, duration: 0.45, stagger: 0.07, ease: "power1.out",
                scrollTrigger: { trigger: grid, start: "top 88%", once: true }
            });
        });

        gsap.from(".pillar-cta__inner > *", {
            y: 16, opacity: 0, duration: 0.5, stagger: 0.08, ease: "power2.out",
            scrollTrigger: { trigger: ".pillar-cta", start: "top 88%", once: true }
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        initHero();
        initIndexSpy();
        initReveals();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
})();

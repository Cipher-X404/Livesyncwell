/* ============================================
   LifeSyncWell - article.js
   Hero reveal, TOC scroll-spy, pull-quote and
   figure reveals, callout draw-in.
   ============================================ */

(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

    function initHero() {
        if (!window.gsap || reduceMotion) return;
        var tl = gsap.timeline({ defaults: { ease: "lsw" } });
        tl.from(".navbar", { y: -30, opacity: 0, duration: 0.7 })
          .from(".article-hero__crumbs", { y: 10, opacity: 0, duration: 0.45 }, "-=0.3")
          .from(".article-hero__title", { y: 26, opacity: 0, duration: 0.85 }, "-=0.25")
          .from(".article-hero__standfirst", { y: 16, opacity: 0, duration: 0.6 }, "-=0.5")
          .from(".article-hero__byline", { y: 12, opacity: 0, duration: 0.5 }, "-=0.4")
          .from(".article-figure--hero img", { scale: 1.06, opacity: 0, duration: 1.1, ease: "power2.out" }, "-=0.8");
    }

    function initTocSpy() {
        var toc = document.querySelector(".article-toc");
        if (!toc) return;
        var links = Array.prototype.slice.call(toc.querySelectorAll("a"));
        var targets = links.map(function (a) {
            return document.getElementById(a.getAttribute("href").slice(1));
        }).filter(Boolean);

        function onScroll() {
            var pos = window.scrollY + 160;
            var current = -1;
            targets.forEach(function (t, i) {
                if (t.offsetTop <= pos) current = i;
            });
            links.forEach(function (a, i) {
                a.classList.toggle("is-active", i === current);
            });
        }
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }

    function initReveals() {
        if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;

        if (window.SplitText) {
            document.querySelectorAll(".article-body h2").forEach(function (el) {
                var split = new SplitText(el, { type: "lines" });
                gsap.from(split.lines, {
                    yPercent: 105, opacity: 0, duration: 0.6, ease: "power3.out",
                    scrollTrigger: { trigger: el, start: "top 90%", once: true }
                });
            });
        }

        gsap.utils.toArray(".article-callout, .article-quote").forEach(function (el) {
            gsap.from(el, {
                x: -10, opacity: 0, duration: 0.5, ease: "power2.out",
                scrollTrigger: { trigger: el, start: "top 90%", once: true }
            });
        });

        gsap.from(".article-author-card", {
            y: 18, opacity: 0, duration: 0.55, ease: "power2.out",
            scrollTrigger: { trigger: ".article-author-card", start: "top 92%", once: true }
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        var printBtn = document.getElementById("articlePrint");
        if (printBtn) {
            printBtn.addEventListener("click", function () { window.print(); });
        }
        initHero();
        initTocSpy();
        initReveals();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
})();

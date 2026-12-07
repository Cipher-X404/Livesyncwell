/* ============================================
   LifeSyncWell - about.js
   Portrait reveal, letter rise, ledger rows
   (DrawSVG rule), method steps, counters.
   ============================================ */

(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

    function initHero() {
        if (!window.gsap || reduceMotion) return;
        var tl = gsap.timeline({ defaults: { ease: "lsw" } });
        tl.from(".navbar", { y: -30, opacity: 0, duration: 0.7 })
          .from(".about-hero__eyebrow", { y: 12, opacity: 0, duration: 0.45 }, "-=0.3")
          .from(".about-hero__title", { y: 30, opacity: 0, duration: 0.9 }, "-=0.25")
          .from(".about-hero__role", { y: 14, opacity: 0, duration: 0.5 }, "-=0.5")
          .from(".about-hero__facts li", { y: 14, opacity: 0, duration: 0.45, stagger: 0.08 }, "-=0.35")
          .from(".about-hero__portrait", { clipPath: "inset(0 0 100% 0)", duration: 1.15 }, "-=1.0")
          .from(".about-hero__portrait figcaption", { opacity: 0, duration: 0.5 }, "-=0.3");
    }

    function initReveals() {
        if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;

        // Letter: paragraphs rise quietly
        gsap.from(".about-letter__inner > *", {
            y: 18, opacity: 0, duration: 0.55, stagger: 0.09, ease: "power2.out",
            scrollTrigger: { trigger: ".about-letter", start: "top 82%", once: true }
        });

        // Ledger rows: sequential like entries being written
        gsap.from(".about-ledger__row", {
            y: 16, opacity: 0, duration: 0.45, stagger: 0.1, ease: "power2.out",
            scrollTrigger: { trigger: ".about-ledger__list", start: "top 85%", once: true }
        });

        // Method steps
        gsap.from(".about-method__step", {
            y: 20, opacity: 0, duration: 0.55, stagger: 0.12, ease: "power2.out",
            scrollTrigger: { trigger: ".about-method__steps", start: "top 85%", once: true }
        });

        // Pull section: image parallax + quote
        var pullFig = document.querySelector(".about-pull__figure img");
        if (pullFig) {
            gsap.from(pullFig, {
                scale: 1.1, duration: 1.2, ease: "power2.out",
                scrollTrigger: { trigger: ".about-pull", start: "top 85%", once: true }
            });
            gsap.to(pullFig, {
                yPercent: -6, ease: "none",
                scrollTrigger: { trigger: ".about-pull", start: "top bottom", end: "bottom top", scrub: true }
            });
        }
        gsap.from(".about-pull__quote", {
            y: 20, opacity: 0, duration: 0.7, ease: "power2.out",
            scrollTrigger: { trigger: ".about-pull", start: "top 75%", once: true }
        });

        // Life grid + CTA
        gsap.from(".about-life__grid > div", {
            y: 18, opacity: 0, duration: 0.5, stagger: 0.1, ease: "power2.out",
            scrollTrigger: { trigger: ".about-life__grid", start: "top 87%", once: true }
        });
        gsap.from(".about-cta__inner > *", {
            y: 16, opacity: 0, duration: 0.5, stagger: 0.08, ease: "power2.out",
            scrollTrigger: { trigger: ".about-cta", start: "top 88%", once: true }
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        initHero();
        initReveals();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
})();

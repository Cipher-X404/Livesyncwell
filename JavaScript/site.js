/* ============================================
   LifeSyncWell - site.js
   Shared chrome: navbar, search, dropdowns,
   footer ECG signature, GSAP foundations.
   ============================================ */

(function () {
    "use strict";

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.LSW = { reduceMotion: reduceMotion };

    /* ---------- GSAP foundations ---------- */
    if (window.gsap) {
        if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
        if (window.SplitText) gsap.registerPlugin(SplitText);
        if (window.DrawSVGPlugin) gsap.registerPlugin(DrawSVGPlugin);
        if (window.Flip) gsap.registerPlugin(Flip);
        if (window.CustomEase) {
            gsap.registerPlugin(CustomEase);
            // signature ease: fast start, long settle - "chart pen" feel
            CustomEase.create("lsw", "M0,0 C0.22,1 0.36,1 1,1");
        }
        if (window.ScrollToPlugin) gsap.registerPlugin(ScrollToPlugin);
        if (window.ScrambleTextPlugin) gsap.registerPlugin(ScrambleTextPlugin);
    }

    /* ---------- Navbar ---------- */
    function initNavbar() {
        var navbar = document.getElementById("navbar");
        var progressBar = document.getElementById("progressBar");
        var mobileMenuBtn = document.getElementById("mobileMenuBtn");
        var navbarNav = document.querySelector(".navbar-nav");
        var navItems = document.querySelectorAll(".nav-item");
        if (!navbar) return null;

        var overlay = document.createElement("div");
        overlay.className = "mobile-nav-overlay";
        document.body.appendChild(overlay);

        var ticking = false;
        function handleScroll() {
            var scrollTop = window.scrollY;
            var docHeight = document.documentElement.scrollHeight - window.innerHeight;
            navbar.classList.toggle("scrolled", scrollTop > 10);
            if (progressBar && docHeight > 0) {
                progressBar.style.width = ((scrollTop / docHeight) * 100) + "%";
            }
            ticking = false;
        }
        window.addEventListener("scroll", function () {
            if (!ticking) {
                window.requestAnimationFrame(handleScroll);
                ticking = true;
            }
        }, { passive: true });
        handleScroll();

        function openMobileMenu() {
            mobileMenuBtn.classList.add("active");
            mobileMenuBtn.setAttribute("aria-expanded", "true");
            navbarNav.classList.add("active");
            overlay.classList.add("active");
            document.body.style.overflow = "hidden";
        }
        function closeMobileMenu() {
            mobileMenuBtn.classList.remove("active");
            mobileMenuBtn.setAttribute("aria-expanded", "false");
            navbarNav.classList.remove("active");
            overlay.classList.remove("active");
            document.body.style.overflow = "";
            navItems.forEach(function (item) { item.classList.remove("dropdown-open"); });
        }
        if (mobileMenuBtn) {
            mobileMenuBtn.addEventListener("click", function () {
                navbarNav.classList.contains("active") ? closeMobileMenu() : openMobileMenu();
            });
        }
        overlay.addEventListener("click", closeMobileMenu);

        // Dropdown toggles (mobile/tablet click, desktop hover via CSS)
        document.querySelectorAll(".dropdown-toggle").forEach(function (toggle) {
            toggle.addEventListener("click", function (e) {
                if (window.innerWidth <= 991) {
                    e.preventDefault();
                    e.stopPropagation();
                    var navItem = toggle.closest(".nav-item");
                    navItems.forEach(function (other) {
                        if (other !== navItem) other.classList.remove("dropdown-open");
                    });
                    navItem.classList.toggle("dropdown-open");
                }
            });
        });
        document.addEventListener("click", function (e) {
            if (!e.target.closest(".nav-item")) {
                navItems.forEach(function (item) { item.classList.remove("dropdown-open"); });
            }
        });
        document.querySelectorAll(".logic-board__link").forEach(function (link) {
            link.addEventListener("click", function () {
                navItems.forEach(function (item) { item.classList.remove("dropdown-open"); });
            });
        });

        var resizeTimer;
        window.addEventListener("resize", function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () {
                if (window.innerWidth > 991) closeMobileMenu();
            }, 100);
        });

        return { closeMobileMenu: closeMobileMenu, navbarNav: navbarNav };
    }

    /* ---------- Search (routes to journal) ---------- */
    function initSearch() {
        var searchBtn = document.getElementById("searchBtn");
        var searchModal = document.getElementById("searchModal");
        var searchInput = document.getElementById("searchInput");
        var searchClose = document.getElementById("searchClose");
        if (!searchBtn || !searchModal) return null;

        function openSearch() {
            searchModal.classList.add("active");
            document.body.style.overflow = "hidden";
            setTimeout(function () { searchInput.focus(); }, 100);
        }
        function closeSearch() {
            searchModal.classList.remove("active");
            document.body.style.overflow = "";
            searchInput.value = "";
        }

        searchBtn.addEventListener("click", openSearch);
        searchClose.addEventListener("click", closeSearch);
        searchModal.addEventListener("click", function (e) {
            if (e.target === searchModal) closeSearch();
        });

        if (searchInput) {
            searchInput.addEventListener("keydown", function (e) {
                if (e.key === "Enter") {
                    e.preventDefault();
                    var q = (searchInput.value || "").trim().slice(0, 200);
                    if (q.length > 0) {
                        window.location.assign("journal.html?q=" + encodeURIComponent(q));
                    }
                }
            });
        }
        return { closeSearch: closeSearch, searchModal: searchModal };
    }

    /* ---------- Dropdown insight panels (desktop hover) ---------- */
    function initInsights() {
        var insightData = {
            home1: { icon: "ri-layout-4-line", title: "Classic Layout", text: "Clean, minimal design focused on content hierarchy." },
            home2: { icon: "ri-layout-5-line", title: "Editorial Index", text: "A dark, magazine-style index of every protocol." }
        };
        var homeInsight = document.getElementById("insight-home");
        document.querySelectorAll('[data-insight="home1"], [data-insight="home2"]').forEach(function (link) {
            link.addEventListener("mouseenter", function () {
                var data = insightData[link.dataset.insight];
                if (data && homeInsight) {
                    homeInsight.innerHTML =
                        '<i class="' + data.icon + ' insight-icon"></i>' +
                        '<span class="insight-title">' + data.title + "</span>" +
                        '<p class="insight-text">' + data.text + "</p>";
                }
            });
        });
        var homeNavItem = document.querySelector(".nav-item:first-child");
        if (homeNavItem && homeInsight) {
            homeNavItem.addEventListener("mouseleave", function () {
                homeInsight.innerHTML =
                    '<i class="ri-home-smile-2-line insight-icon"></i>' +
                    '<span class="insight-title">Welcome Home</span>' +
                    '<p class="insight-text">Your wellness journey starts here.</p>';
            });
        }
    }

    /* ---------- Footer ECG signature (DrawSVG) ---------- */
    function initFooterECG() {
        var path = document.querySelector(".site-footer__ecg-path");
        if (!path || !window.gsap || !window.DrawSVGPlugin) return;
        if (reduceMotion) return;
        gsap.from(path, {
            drawSVG: "0%",
            duration: 1.6,
            ease: "power2.inOut",
            scrollTrigger: { trigger: ".site-footer", start: "top 92%", once: true }
        });
    }

    /* ---------- Anchor scrolling (same-page + cross-page hashes) ---------- */
    function initAnchors() {
        if (!window.gsap || !window.ScrollToPlugin || reduceMotion) return;
        document.addEventListener("click", function (e) {
            var a = e.target.closest('a[href*="#"]');
            if (!a) return;
            var url = new URL(a.href, window.location.href);
            if (url.pathname === window.location.pathname && url.hash) {
                var target = document.querySelector(url.hash);
                if (target) {
                    e.preventDefault();
                    gsap.to(window, {
                        scrollTo: { y: target, offsetY: 90 },
                        duration: 0.9,
                        ease: "lsw"
                    });
                    history.replaceState(null, "", url.hash);
                }
            }
        });
    }

    /* ---------- Boot ---------- */
    document.addEventListener("DOMContentLoaded", function () {
        var navbar = initNavbar();
        var search = initSearch();
        initInsights();
        initFooterECG();
        initAnchors();

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") {
                if (search && search.searchModal.classList.contains("active")) search.closeSearch();
                if (navbar && navbar.navbarNav.classList.contains("active")) navbar.closeMobileMenu();
                var vModal = document.getElementById("videoManifestoModal");
                if (vModal && vModal.classList.contains("active")) {
                    vModal.classList.remove("active");
                    vModal.setAttribute("aria-hidden", "true");
                    var iframe = document.getElementById("videoManifestoIframe");
                    if (iframe) iframe.src = "";
                    document.body.style.overflow = "";
                }
            }
        });
    });
})();

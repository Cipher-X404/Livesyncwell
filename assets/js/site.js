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

    /* ---------- Navbar + Slide-over Menu Bar ---------- */
    function initNavbar() {
        var navbar = document.getElementById("navbar");
        var progressBar = document.getElementById("progressBar");
        var menuBarBtn = document.getElementById("menuBarBtn");
        var menuBar = document.getElementById("menuBar");
        var menuBarOverlay = document.getElementById("menuBarOverlay");
        var menuBarClose = document.getElementById("menuBarClose");
        var navItems = document.querySelectorAll(".nav-item");
        if (!navbar) return null;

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

        var lastFocus = null;
        function openMenuBar() {
            if (!menuBar || !menuBarBtn) return;
            lastFocus = document.activeElement;
            menuBar.classList.add("active");
            menuBar.setAttribute("aria-hidden", "false");
            if (menuBarOverlay) {
                menuBarOverlay.classList.add("active");
                menuBarOverlay.setAttribute("aria-hidden", "false");
            }
            menuBarBtn.setAttribute("aria-expanded", "true");
            document.body.style.overflow = "hidden";
            setTimeout(function () {
                if (menuBarClose) menuBarClose.focus();
            }, 80);
        }

        function closeMenuBar(restoreFocus) {
            if (!menuBar || !menuBarBtn) return;
            menuBar.classList.remove("active");
            menuBar.setAttribute("aria-hidden", "true");
            if (menuBarOverlay) {
                menuBarOverlay.classList.remove("active");
                menuBarOverlay.setAttribute("aria-hidden", "true");
            }
            menuBarBtn.setAttribute("aria-expanded", "false");
            document.body.style.overflow = "";
            if (restoreFocus && lastFocus && typeof lastFocus.focus === "function") {
                lastFocus.focus();
            }
        }

        if (menuBarBtn && menuBar) {
            menuBarBtn.addEventListener("click", function () {
                menuBar.classList.contains("active") ? closeMenuBar(true) : openMenuBar();
            });
        }
        if (menuBarClose) {
            menuBarClose.addEventListener("click", function () { closeMenuBar(true); });
        }
        if (menuBarOverlay) {
            menuBarOverlay.addEventListener("click", function () { closeMenuBar(true); });
        }
        if (menuBar) {
            menuBar.querySelectorAll("a").forEach(function (link) {
                link.addEventListener("click", function () { closeMenuBar(false); });
            });
        }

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

        return { closeMenuBar: closeMenuBar, menuBar: menuBar };
    }

    /* ---------- Search (modal + live suggestions + "/" shortcut) ---------- */
    var SEARCH_INDEX = [
        { t: "Protocol Tools — Zone 2, protein & fasting calculators", u: "tools.html", k: "tools calculator zone 2 heart rate protein target fasting window karvonen bpm" },
        { t: "The Microbiome Revolution: How Your Gut Controls Your Brain", u: "article.html", k: "microbiome gut brain axis article research monograph" },
        { t: "The 16:8 Protocol: Intermittent Fasting", u: "nutrition.html#intermittent-fasting", k: "16 8 intermittent fasting autophagy nutrition" },
        { t: "Zone 2 Cardio Protocols", u: "movement.html#zone-2-cardio", k: "zone 2 cardio endurance movement" },
        { t: "Sleep Optimization & Sleep Pressure", u: "mindset.html#sleep-optimization", k: "sleep pressure hygiene mindset recovery" },
        { t: "Protein Synthesis & Muscle After 40", u: "nutrition.html#protein-synthesis", k: "muscle protein timing age nutrition" },
        { t: "Ancestral Nutrition & Whole Foods", u: "nutrition.html#ancestral-nutrition", k: "garlic honey ancestral nutrition food" },
        { t: "Posture Correction & Load Capacity", u: "movement.html#posture-correction", k: "posture capacity movement desk" },
        { t: "Digital Minimalism & Deep Work", u: "mindset.html#digital-minimalism", k: "digital minimalism phone focus mindset" },
        { t: "Metabolic Flexibility & Insulin Sensitivity", u: "nutrition.html#metabolic-flexibility", k: "metabolic flexibility diabetes insulin research nutrition" },
        { t: "Nutrition Architecture", u: "nutrition.html", k: "nutrition fasting protein gut metabolic page" },
        { t: "Body Engineering", u: "movement.html", k: "movement strength hypertrophy zone 2 hiit posture page" },
        { t: "Cognitive OS", u: "mindset.html", k: "mindset deep work sleep flow focus page" },
        { t: "About Dr. Amara Okonkwo", u: "about.html", k: "about doctor founder amara okonkwo physician port harcourt" },
        { t: "Book a Consultation", u: "contact.html", k: "contact book consultation appointment consult" },
        { t: "After Hours — Home Style 2", u: "home-2.html", k: "home 2 after hours editorial dark" },
        { t: "Home Style 1 — Command Center", u: "index.html", k: "home 1 command center" },
        { t: "Buy the Doctor a Coffee", u: "coffee.html", k: "coffee support donate reader funded" },
        { t: "Privacy Policy", u: "privacy.html", k: "privacy policy legal data" }
    ];

    function initSearch() {
        var searchBtn = document.getElementById("searchBtn");
        var searchModal = document.getElementById("searchModal");
        var searchInput = document.getElementById("searchInput");
        var searchClose = document.getElementById("searchClose");
        if (!searchBtn || !searchModal) return null;

        var suggests = document.createElement("div");
        suggests.className = "search-suggests";
        suggests.setAttribute("role", "listbox");
        var content = searchModal.querySelector(".search-modal__content");
        var hints = searchModal.querySelector(".search-modal__hints");
        if (content && hints) content.insertBefore(suggests, hints);

        var rows = [];
        var active = -1;

        function clearSuggests() {
            suggests.innerHTML = "";
            rows = [];
            active = -1;
        }

        function renderSuggests(q) {
            clearSuggests();
            if (!q) return;
            var lq = q.toLowerCase();
            var matches = SEARCH_INDEX.filter(function (item) {
                return (item.t + " " + item.k).toLowerCase().indexOf(lq) !== -1;
            }).slice(0, 6);
            matches.forEach(function (item, i) {
                var a = document.createElement("a");
                a.className = "search-suggest";
                a.href = item.u;
                a.setAttribute("role", "option");
                a.innerHTML = '<i class="ri-arrow-right-up-line" aria-hidden="true"></i>' +
                    '<span class="search-suggest__t"></span>';
                a.querySelector(".search-suggest__t").textContent = item.t;
                a.addEventListener("mouseenter", function () { setActive(i); });
                suggests.appendChild(a);
                rows.push(a);
            });
            if (rows.length) setActive(0);
        }

        function setActive(i) {
            active = i;
            rows.forEach(function (r, j) { r.classList.toggle("is-active", j === i); });
        }

        function openSearch() {
            searchModal.classList.add("active");
            document.body.style.overflow = "hidden";
            setTimeout(function () { searchInput.focus(); }, 100);
        }
        function closeSearch() {
            searchModal.classList.remove("active");
            document.body.style.overflow = "";
            searchInput.value = "";
            clearSuggests();
        }

        searchBtn.addEventListener("click", openSearch);
        searchClose.addEventListener("click", closeSearch);
        searchModal.addEventListener("click", function (e) {
            if (e.target === searchModal) closeSearch();
        });

        if (searchInput) {
            searchInput.addEventListener("input", function () {
                renderSuggests((searchInput.value || "").trim().slice(0, 200));
            });
            searchInput.addEventListener("keydown", function (e) {
                if (e.key === "ArrowDown" && rows.length) {
                    e.preventDefault();
                    setActive((active + 1) % rows.length);
                } else if (e.key === "ArrowUp" && rows.length) {
                    e.preventDefault();
                    setActive((active - 1 + rows.length) % rows.length);
                } else if (e.key === "Enter") {
                    e.preventDefault();
                    if (active >= 0 && rows[active]) {
                        window.location.assign(rows[active].href);
                        return;
                    }
                    if (rows.length) {
                        window.location.assign(rows[0].href);
                    }
                }
            });
        }

        /* "/" opens search from anywhere (unless already typing) */
        document.addEventListener("keydown", function (e) {
            if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
            if (searchModal.classList.contains("active")) return;
            var el = document.activeElement;
            if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
            e.preventDefault();
            openSearch();
        });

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

    /* ---------- Newsletter modal ---------- */
    function initNewsletter(navbarApi) {
        var btn = document.getElementById("subscribeBtn");
        var modal = document.getElementById("nlModal");
        if (!btn || !modal) return null;
        var closeBtn = document.getElementById("nlClose");
        var form = document.getElementById("nlForm");
        var email = document.getElementById("nlEmail");
        var error = document.getElementById("nlError");
        var success = document.getElementById("nlSuccess");

        function showSuccess() {
            if (form) form.hidden = true;
            if (success) {
                success.hidden = false;
                var reduced = window.LSW && window.LSW.reduceMotion;
                if (window.gsap && window.DrawSVGPlugin && !reduced) {
                    var circle = success.querySelector("circle");
                    var path = success.querySelector("path");
                    if (circle && path) {
                        gsap.fromTo(circle, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.7, ease: "power2.out" });
                        gsap.fromTo(path, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.45, delay: 0.5, ease: "power2.out" });
                    }
                }
            }
        }

        function open() {
            if (navbarApi && navbarApi.menuBar && navbarApi.menuBar.classList.contains("active")) {
                navbarApi.closeMenuBar(false);
            }
            modal.classList.add("active");
            modal.setAttribute("aria-hidden", "false");
            document.body.style.overflow = "hidden";
            var stored = null;
            try { stored = localStorage.getItem("lsw-newsletter"); } catch (e) { /* private mode */ }
            if (stored && success && form) {
                showSuccess();
            }
            setTimeout(function () {
                if (email && !email.closest("form").hidden) email.focus();
            }, 120);
        }

        function close() {
            modal.classList.remove("active");
            modal.setAttribute("aria-hidden", "true");
            document.body.style.overflow = "";
        }

        btn.addEventListener("click", open);
        if (closeBtn) closeBtn.addEventListener("click", close);
        modal.addEventListener("click", function (e) { if (e.target === modal) close(); });

        if (form) {
            form.addEventListener("submit", function (e) {
                e.preventDefault();
                var value = (email.value || "").trim();
                var valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
                if (!valid) {
                    if (error) error.hidden = false;
                    email.focus();
                    return;
                }
                if (error) error.hidden = true;
                try { localStorage.setItem("lsw-newsletter", value); } catch (err) { /* ignore */ }
                showSuccess();
            });
            if (email) email.addEventListener("input", function () { if (error) error.hidden = true; });
        }

        return { close: close, modal: modal };
    }

    /* ---------- Floating coffee: DrawSVG loop + gentle float ---------- */
    function initCoffeeFab() {
        var fab = document.getElementById("coffeeFab");
        if (!fab || !window.gsap) return;
        var paths = fab.querySelectorAll(".cf-draw");
        if (!paths.length) return;
        var reduced = window.LSW ? window.LSW.reduceMotion : false;
        if (reduced || !window.DrawSVGPlugin) return; /* strokes render fully by default */
        gsap.set(paths, { drawSVG: "0%" });
        gsap.to(paths, {
            drawSVG: "100%",
            duration: 1.7,
            stagger: 0.22,
            ease: "power1.inOut",
            repeat: -1,
            repeatDelay: 0.9,
            yoyo: true
        });
        gsap.to(fab, {
            y: -5,
            duration: 2.6,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true
        });
    }

    /* ---------- Boot ---------- */
    document.addEventListener("DOMContentLoaded", function () {
        var navbar = initNavbar();
        var search = initSearch();
        var newsletter = initNewsletter(navbar);
        initCoffeeFab();
        initInsights();
        initAnchors();

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") {
                if (search && search.searchModal.classList.contains("active")) search.closeSearch();
                if (newsletter && newsletter.modal.classList.contains("active")) newsletter.close();
                if (navbar && navbar.menuBar && navbar.menuBar.classList.contains("active")) navbar.closeMenuBar(true);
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

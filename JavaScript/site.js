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
    /* ---------- Search (modal + live suggestions + "/" shortcut) ---------- */
    var SEARCH_INDEX = [
        { t: "Protocol Tools — Zone 2, protein & fasting calculators", u: "tools.html", k: "tools calculator zone 2 heart rate protein target fasting window karvonen bpm" },
        { t: "The Microbiome Revolution: How Your Gut Controls Your Brain", u: "article.html", k: "microbiome gut brain axis article research" },
        { t: "The 16:8 Protocol: Autophagy Beyond Weight Loss", u: "journal.html?q=16%3A8", k: "16 8 intermittent fasting autophagy nutrition" },
        { t: "Zone 2 Is Boring. That's the Point.", u: "journal.html?q=Zone%202", k: "zone 2 cardio boring endurance movement" },
        { t: "Sleep Pressure: The Only Sleep Hygiene That Matters", u: "journal.html?q=Sleep%20Pressure", k: "sleep pressure hygiene mindset recovery" },
        { t: "Muscle After 40: Protein Timing Revisited", u: "journal.html?q=Muscle%20After%2040", k: "muscle protein timing age nutrition" },
        { t: "The Garlic & Honey Question", u: "journal.html?q=Garlic", k: "garlic honey nutrition folk remedy" },
        { t: "Posture Is a Capacity Problem, Not a Position Problem", u: "journal.html?q=Posture", k: "posture capacity movement desk" },
        { t: "Digital Minimalism, Practically", u: "journal.html?q=Digital%20Minimalism", k: "digital minimalism phone focus mindset" },
        { t: "Type 5 Diabetes: Reading the Study Carefully", u: "journal.html?q=Type%205%20Diabetes", k: "type 5 diabetes research study nutrition" },
        { t: "Nutrition Architecture", u: "nutrition.html", k: "nutrition fasting protein gut metabolic page" },
        { t: "Body Engineering", u: "movement.html", k: "movement strength hypertrophy zone 2 hiit posture page" },
        { t: "Cognitive OS", u: "mindset.html", k: "mindset deep work sleep flow focus page" },
        { t: "The Journal", u: "journal.html", k: "journal articles field notes archive" },
        { t: "About Dr. Amara Okonkwo", u: "about.html", k: "about doctor founder amara okonkwo physician port harcourt" },
        { t: "Book a Consultation", u: "contact.html", k: "contact book consultation appointment consult" },
        { t: "After Hours — Home Style 2", u: "home-2.html", k: "home 2 after hours editorial dark" },
        { t: "Home Style 1 — Command Center", u: "index.html", k: "home 1 command center" },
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
                    var q = (searchInput.value || "").trim().slice(0, 200);
                    if (q.length > 0) {
                        window.location.assign("journal.html?q=" + encodeURIComponent(q));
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

    /* ---------- Boot ---------- */
    document.addEventListener("DOMContentLoaded", function () {
        var navbar = initNavbar();
        var search = initSearch();
        initInsights();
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

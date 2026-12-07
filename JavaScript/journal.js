/* ============================================
   LifeSyncWell - journal.js
   Filter chips (Flip), live search, URL query,
   empty state, reveals.
   ============================================ */

(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

    var list, entries, chips, search, status, empty, resetBtn;
    var activeFilter = "all";
    var query = "";

    function matches(entry) {
        var cat = entry.getAttribute("data-category");
        var catOk = activeFilter === "all" || cat === activeFilter;
        if (!catOk) return false;
        if (!query) return true;
        var text = entry.textContent.toLowerCase();
        return text.indexOf(query) !== -1;
    }

    function apply(animate) {
        var visible = [];
        var willAnimate = animate && window.gsap && window.Flip && !reduceMotion;
        // capture layout BEFORE toggling so Flip has a real before-state
        var state = willAnimate ? Flip.getState(entries) : null;

        entries.forEach(function (entry) {
            var show = matches(entry);
            entry.hidden = !show;
            if (show) visible.push(entry);
        });

        // Flip animation on filter change (state captured pre-toggle)
        if (willAnimate && visible.length) {
            Flip.from(state, {
                duration: 0.45,
                ease: "power2.inOut",
                absolute: true,
                onEnter: function (els) { return gsap.from(els, { opacity: 0, duration: 0.3 }); },
                onLeave: function (els) { return gsap.to(els, { opacity: 0, duration: 0.3 }); }
            });
        }

        var count = visible.length;
        if (status) {
            if (query) {
                status.textContent = count + (count === 1 ? " entry matches" : " entries match") + ' "' + query + '"';
            } else if (activeFilter !== "all") {
                status.textContent = count + " " + activeFilter + " " + (count === 1 ? "entry" : "entries");
            } else {
                status.textContent = "";
            }
        }
        if (empty) empty.hidden = count !== 0;
        if (list) list.hidden = count === 0;
    }

    function setFilter(f, animate) {
        activeFilter = f;
        chips.forEach(function (c) {
            var on = c.getAttribute("data-filter") === f;
            c.classList.toggle("is-active", on);
            c.setAttribute("aria-pressed", on ? "true" : "false");
        });
        apply(animate);
    }

    function init() {
        list = document.getElementById("journalList");
        if (!list) return;
        entries = Array.prototype.slice.call(list.querySelectorAll(".journal-entry"));
        chips = Array.prototype.slice.call(document.querySelectorAll(".journal-chip"));
        search = document.getElementById("journalSearch");
        status = document.getElementById("journalStatus");
        empty = document.getElementById("journalEmpty");
        resetBtn = document.getElementById("journalReset");

        // URL query -> search box
        var params = new URLSearchParams(window.location.search);
        var q = params.get("q");
        if (q && search) {
            query = q.trim().toLowerCase();
            search.value = q;
        }

        chips.forEach(function (chip) {
            chip.setAttribute("aria-pressed", chip.classList.contains("is-active") ? "true" : "false");
            chip.addEventListener("click", function () {
                setFilter(chip.getAttribute("data-filter"), true);
            });
        });

        if (search) {
            var t;
            search.addEventListener("input", function () {
                clearTimeout(t);
                t = setTimeout(function () {
                    query = search.value.trim().toLowerCase();
                    apply(false);
                }, 120);
            });
        }

        if (resetBtn) {
            resetBtn.addEventListener("click", function () {
                if (search) search.value = "";
                query = "";
                setFilter("all", true);
            });
        }

        apply(false);

        // Reveals
        if (window.gsap && window.ScrollTrigger && !reduceMotion) {
            gsap.from(".journal-hero > *", {
                y: 16, opacity: 0, duration: 0.55, stagger: 0.07, ease: "power2.out", delay: 0.1
            });
            gsap.from(".journal-featured", {
                y: 24, opacity: 0, duration: 0.7, ease: "power2.out",
                scrollTrigger: { trigger: ".journal-featured", start: "top 88%", once: true }
            });
            gsap.from(entries, {
                y: 14, opacity: 0, duration: 0.4, stagger: 0.05, ease: "power1.out",
                scrollTrigger: { trigger: list, start: "top 88%", once: true }
            });
        }
    }

    document.addEventListener("DOMContentLoaded", init);
})();

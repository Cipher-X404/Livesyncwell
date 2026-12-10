/* ============================================
   LifeSyncWell - tools.js
   Three live calculators: Zone 2 (Karvonen),
   protein target, fasting window.
   Inputs never leave the page.
   ============================================ */
(function () {
    "use strict";

    function $(id) { return document.getElementById(id); }
    function num(el, fallback) {
        var v = parseFloat(el && el.value);
        return isFinite(v) ? v : fallback;
    }
    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

    /* ---------- 01 · Zone 2 (Karvonen) ---------- */
    function initZone2() {
        var age = $("z2-age"), rhr = $("z2-rhr"),
            low = $("z2-low"), high = $("z2-high"), note = $("z2-note");
        if (!age || !rhr || !low || !high) return;

        function calc() {
            var a = clamp(Math.round(num(age, 34)), 16, 99);
            var r = clamp(Math.round(num(rhr, 62)), 35, 110);
            var hrMax = 220 - a;
            var hrr = hrMax - r;
            var zLow = Math.round(r + hrr * 0.6);
            var zHigh = Math.round(r + hrr * 0.7);
            low.textContent = zLow;
            high.textContent = zHigh;
            if (note) {
                note.textContent =
                    "60–70% of your heart-rate reserve (" + hrr +
                    " bpm) — conversational pace, nasal-breathing able. Max ≈ " + hrMax + " bpm.";
            }
        }
        age.addEventListener("input", calc);
        rhr.addEventListener("input", calc);
        calc();
    }

    /* ---------- 02 · Protein target ---------- */
    function initProtein() {
        var weight = $("pr-weight"), unit = $("pr-unit"), load = $("pr-load"),
            total = $("pr-total"), split = $("pr-split");
        if (!weight || !unit || !load || !total) return;

        function calc() {
            var w = num(weight, 72);
            if (unit.value === "lb") w = w / 2.20462;
            w = clamp(w, 30, 250);
            var perKg = num(load, 1.6);
            var grams = Math.round(w * perKg);
            total.textContent = grams;
            if (split) {
                var perMeal = Math.round(grams / 3);
                split.textContent =
                    "≈ " + perMeal + " g × 3 meals — or " + Math.round(grams / 4) + " g across 4 feeds.";
            }
        }
        weight.addEventListener("input", calc);
        unit.addEventListener("change", calc);
        load.addEventListener("change", calc);
        calc();
    }

    /* ---------- 03 · Fasting window ---------- */
    function initFasting() {
        var protocol = $("fa-protocol"), start = $("fa-start"),
            eat = $("fa-eat"), fast = $("fa-fast"), summary = $("fa-summary");
        if (!protocol || !start || !eat || !fast) return;

        function fmt(mins) {
            mins = ((mins % 1440) + 1440) % 1440;
            var h = Math.floor(mins / 60), m = mins % 60;
            var hh = h < 10 ? "0" + h : "" + h;
            var mm = m < 10 ? "0" + m : "" + m;
            return hh + ":" + mm;
        }

        function calc() {
            var fastHours = num(protocol, 16);
            var eatHours = 24 - fastHours;
            var parts = (start.value || "12:00").split(":");
            var startMins = (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
            var endMins = startMins + eatHours * 60;

            eat.textContent = fmt(startMins) + " – " + fmt(endMins);
            fast.textContent = fmt(endMins) + " – " + fmt(startMins);
            if (summary) {
                summary.textContent =
                    eatHours + " h eating · " + fastHours + " h fast. The eating window opens at " +
                    fmt(startMins) + " and closes at " + fmt(endMins) +
                    (endMins >= 1440 ? " the next day." : ".");
            }
        }
        protocol.addEventListener("change", calc);
        start.addEventListener("input", calc);
        calc();
    }

    document.addEventListener("DOMContentLoaded", function () {
        initZone2();
        initProtein();
        initFasting();
    });
})();

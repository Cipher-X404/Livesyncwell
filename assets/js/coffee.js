/* ============================================
   LifeSyncWell - coffee.js
   Tier selection, custom amount, demo checkout
   with drawn success state.
   ============================================ */
(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

    var tiers, customInput, amountLabel, freqLabel, payLabel,
        form, nameInput, emailInput, error, payBtn, success, panel;

    var state = { amount: 5, recurring: false };

    function fmt(n) { return "$" + n; }

    function sync() {
        if (amountLabel) amountLabel.textContent = fmt(state.amount);
        if (payLabel) payLabel.textContent = "Pay " + fmt(state.amount) + " with card";
        if (freqLabel) {
            freqLabel.textContent = state.recurring
                ? "Billed monthly — cancel any time, guilt free."
                : "One-time support — cancel nothing, because there’s nothing to cancel.";
        }
    }

    function selectTier(btn) {
        tiers.forEach(function (t) {
            var on = t === btn;
            t.classList.toggle("is-active", on);
            t.setAttribute("aria-checked", on ? "true" : "false");
        });
        state.amount = parseInt(btn.getAttribute("data-amount"), 10);
        state.recurring = btn.getAttribute("data-amount") === "25";
        if (customInput) customInput.value = "";
        sync();
    }

    function initTiers() {
        tiers = Array.prototype.slice.call(document.querySelectorAll(".coffee-tier"));
        customInput = document.getElementById("coffeeAmount");
        if (!tiers.length) return;
        tiers.forEach(function (btn) {
            btn.addEventListener("click", function () { selectTier(btn); });
        });
        if (customInput) {
            customInput.addEventListener("input", function () {
                var v = parseInt(customInput.value, 10);
                if (isFinite(v) && v >= 1) {
                    tiers.forEach(function (t) {
                        t.classList.remove("is-active");
                        t.setAttribute("aria-checked", "false");
                    });
                    state.amount = Math.min(v, 500);
                    state.recurring = false;
                    sync();
                }
            });
        }
        sync();
    }

    function initHeroCup() {
        var paths = document.querySelectorAll(".cc-draw");
        if (!paths.length || !window.gsap || !window.DrawSVGPlugin || reduceMotion) return;
        gsap.fromTo(paths,
            { drawSVG: "0%" },
            {
                drawSVG: "100%",
                duration: 1.4,
                stagger: 0.16,
                ease: "power2.out",
                delay: 0.3
            });
    }

    function initCheckout() {
        form = document.getElementById("coffeeForm");
        if (!form) return;
        amountLabel = document.getElementById("checkoutAmount");
        freqLabel = document.getElementById("checkoutFreq");
        payLabel = document.getElementById("payLabel");
        nameInput = document.getElementById("coffeeName");
        emailInput = document.getElementById("coffeeEmail");
        error = document.getElementById("coffeeError");
        payBtn = document.getElementById("coffeePay");
        success = document.getElementById("coffeeSuccess");
        panel = document.getElementById("checkoutPanel");

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var name = (nameInput.value || "").trim();
            var email = (emailInput.value || "").trim();
            var valid = name.length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
            if (!valid) {
                if (error) error.hidden = false;
                (!name ? nameInput : emailInput).focus();
                return;
            }
            if (error) error.hidden = true;

            // Demo processing — no card is charged
            payBtn.disabled = true;
            var original = payLabel.textContent;
            payLabel.textContent = "Processing…";
            setTimeout(function () {
                form.hidden = true;
                var head = document.getElementById("checkoutTitle");
                var freq = document.getElementById("checkoutFreq");
                if (head) head.hidden = true;
                if (freq) freq.hidden = true;
                if (success) {
                    success.hidden = false;
                    if (window.gsap && window.DrawSVGPlugin && !reduceMotion) {
                        var circle = success.querySelector("circle");
                        var path = success.querySelector("path");
                        gsap.fromTo(circle, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.7, ease: "power2.out" });
                        gsap.fromTo(path, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.45, delay: 0.5, ease: "power2.out" });
                        gsap.from(success.querySelector("h3"), { y: 14, opacity: 0, duration: 0.5, delay: 0.7, ease: "power2.out" });
                        gsap.from([success.querySelector("p"), success.querySelector(".coffee-checkout__back")],
                            { y: 12, opacity: 0, duration: 0.45, stagger: 0.1, delay: 0.85, ease: "power2.out" });
                    }
                }
                payLabel.textContent = original;
            }, 1300);
        });

        if (emailInput) emailInput.addEventListener("input", function () { if (error) error.hidden = true; });
        if (nameInput) nameInput.addEventListener("input", function () { if (error) error.hidden = true; });
    }

    document.addEventListener("DOMContentLoaded", function () {
        initTiers();
        initHeroCup();
        initCheckout();
    });
})();

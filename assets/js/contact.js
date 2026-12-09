/* ============================================
   LifeSyncWell - contact.js
   Inline validation (per-field, near the field),
   success state, reveals.
   ============================================ */

(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

    function initForm() {
        var form = document.getElementById("contactForm");
        if (!form) return;
        var success = document.getElementById("contactSuccess");
        var resetBtn = document.getElementById("contactReset");

        function fieldError(input, show) {
            var err = form.querySelector('.contact-field__error[data-for="' + input.id + '"]');
            if (err) err.hidden = !show;
            input.setAttribute("aria-invalid", show ? "true" : "false");
            input.classList.toggle("is-invalid", show);
        }

        function validate(input) {
            var v = (input.value || "").trim();
            if (input.id === "cf-name") return v.length >= 2;
            if (input.id === "cf-email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
            if (input.id === "cf-reason") return v !== "";
            return true;
        }

        // validate on blur once touched; clear error on input
        ["cf-name", "cf-email", "cf-reason"].forEach(function (id) {
            var input = document.getElementById(id);
            if (!input) return;
            input.addEventListener("blur", function () {
                if (input.value.trim() !== "" || input.dataset.touched) {
                    input.dataset.touched = "1";
                    fieldError(input, !validate(input));
                }
            });
            input.addEventListener("input", function () {
                if (validate(input)) fieldError(input, false);
            });
        });

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var firstBad = null;
            ["cf-name", "cf-email", "cf-reason"].forEach(function (id) {
                var input = document.getElementById(id);
                if (!input) return;
                input.dataset.touched = "1";
                var ok = validate(input);
                fieldError(input, !ok);
                if (!ok && !firstBad) firstBad = input;
            });
            if (firstBad) { firstBad.focus(); return; }

            // Static site: show confirmation state (wire to backend when available)
            form.hidden = true;
            if (success) {
                success.hidden = false;
                success.focus && success.focus();
            }
        });

        if (resetBtn) {
            resetBtn.addEventListener("click", function () {
                if (success) success.hidden = true;
                form.hidden = false;
                form.reset();
                form.querySelectorAll("[aria-invalid]").forEach(function (el) {
                    el.removeAttribute("aria-invalid");
                    el.classList.remove("is-invalid");
                });
                form.querySelectorAll(".contact-field__error").forEach(function (el) { el.hidden = true; });
                var name = document.getElementById("cf-name");
                if (name) name.focus();
            });
        }
    }

    function initReveals() {
        if (!window.gsap || reduceMotion) return;
        var tl = gsap.timeline({ defaults: { ease: "lsw" } });
        tl.from(".navbar", { y: -30, opacity: 0, duration: 0.7 })
          .from(".contact-hero__text > *", { y: 18, opacity: 0, duration: 0.55, stagger: 0.07 }, "-=0.3")
          .from(".contact-form-wrap", { y: 26, opacity: 0, duration: 0.7 }, "-=0.6");

        if (window.ScrollTrigger) {
            gsap.from(".contact-next__steps > li", {
                y: 18, opacity: 0, duration: 0.5, stagger: 0.1, ease: "power2.out",
                scrollTrigger: { trigger: ".contact-next", start: "top 88%", once: true }
            });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        initForm();
        initReveals();
    });
})();

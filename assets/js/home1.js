/* ============================================
   LifeSyncWell - home1.js
   Hero carousel, video modal, watchlist,
   GSAP page choreography.
   ============================================ */

(function () {
    "use strict";
    var reduceMotion = window.LSW ? window.LSW.reduceMotion : false;

function initVideoModal() {
    const videoManifestoBtn = document.querySelector('.video-manifesto__play');
    const videoManifestoModal = document.getElementById('videoManifestoModal');
    const videoManifestoIframe = document.getElementById('videoManifestoIframe');
    const videoManifestoClose = document.querySelector('.video-manifesto-modal__close');
    const MANIFESTO_VIDEO_BASE = 'https://www.youtube.com/embed/zs1a8tFsvdc?si=CJM3OuTDxP2ce38K';

    function openVideoManifesto() {
        if (!videoManifestoModal || !videoManifestoIframe) return;
        const joinChar = MANIFESTO_VIDEO_BASE.includes('?') ? '&' : '?';
        const src = `${MANIFESTO_VIDEO_BASE}${joinChar}autoplay=1&rel=0&playsinline=1&modestbranding=1`;
        videoManifestoIframe.src = src;
        videoManifestoModal.classList.add('active');
        videoManifestoModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
    }

    function closeVideoManifesto() {
        if (!videoManifestoModal || !videoManifestoIframe) return;
        videoManifestoModal.classList.remove('active');
        videoManifestoModal.setAttribute('aria-hidden', 'true');
        // Reset src to fully stop playback/audio
        videoManifestoIframe.src = '';
        document.body.style.overflow = '';
    }

    if (videoManifestoBtn) {
        videoManifestoBtn.addEventListener('click', openVideoManifesto);
    }

    if (videoManifestoClose) {
        videoManifestoClose.addEventListener('click', closeVideoManifesto);
    }

    if (videoManifestoModal) {
        videoManifestoModal.addEventListener('click', (e) => {
            if (e.target === videoManifestoModal) {
                closeVideoManifesto();
            }
        });
    }

    // Expose for Escape key logic
    return {
        closeVideoManifesto,
        videoManifestoModal
    };
}

function initHeroCarousel() {
    // Make all variables private to this closure
    const textData = [
        {
            category: "Ancestral Nutrition",
            headline: "The Surprising Benefits of Garlic and Honey"
        },
        {
            category: "Flow State",
            headline: "Rates of Autism Diagnostics in Children"
        },
        {
            category: "Metabolic Flex",
            headline: "What is Type 5 Diabetes? A New Study."
        }
    ];

    const images = document.querySelectorAll('.slide-image');
    const cCat = document.getElementById('c-cat');
    const cTitle = document.getElementById('c-title');
    const cProgress = document.getElementById('c-progress');

    let activeIndex = 0;
    let slideTimer;

    function initDots() {
        if (cProgress) {
            cProgress.innerHTML = '';
            images.forEach((_, i) => {
                const dot = document.createElement('div');
                dot.className = 'progress-dot';
                dot.onclick = () => window.manualSwitch(i);
                cProgress.appendChild(dot);
            });
        }
    }

    function updateCarousel(idx) {
        if (!images.length) return;

        const dots = document.querySelectorAll('.progress-dot');
        const nextIdx = (idx + 1) % images.length;

        // Image Classes
        images.forEach((img, i) => {
            img.className = 'slide-image hidden';
            if (i === idx) {
                img.className = 'slide-image active';
            }
            else if (i === nextIdx) {
                img.className = 'slide-image next';
            }
        });

        // Dot Active State
        dots.forEach((dot, i) => dot.classList.toggle('active', i === idx));

        // Text Animation
        if (cCat && cTitle) {
            cCat.classList.remove('text-active');
            cTitle.classList.remove('text-active');

            setTimeout(() => {
                if (textData[idx]) {
                    cCat.innerText = textData[idx].category;
                    cTitle.innerText = textData[idx].headline;
                    cCat.classList.add('text-active');
                    cTitle.classList.add('text-active');
                }
            }, 300);
        }
    }

    function startLoop() {
        if (slideTimer) clearInterval(slideTimer);
        slideTimer = setInterval(() => {
            activeIndex = (activeIndex + 1) % images.length;
            updateCarousel(activeIndex);
        }, 5000);
    }

    // Expose manualSwitch so HTML onClick can use it
    window.manualSwitch = function (i) {
        clearInterval(slideTimer);
        activeIndex = i;
        updateCarousel(activeIndex);
        startLoop();
    };

    // START
    if (images.length > 0) {
        initDots();
        updateCarousel(0);
        startLoop();
    }
}

function initVideoWatchlist() {
    const cards = document.querySelectorAll('.video-card');
    if (!cards.length) return;

    // Preload YouTube iframe API
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

    // Store players by video ID
    const players = {};

    cards.forEach(card => {
        const id = card.dataset.videoId;
        const thumb = card.querySelector('.video-thumb');
        const wrapper = card.querySelector('.thumb-wrapper');
        const playButton = card.querySelector('.play-glass');
        
        if (id && thumb) {
            // YouTube thumbnail, with a local fallback when the CDN is blocked
            thumb.src = `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
            thumb.alt = `${card.querySelector('.video-title')?.textContent || 'Video'} thumbnail`;
            thumb.addEventListener('error', function onThumbError() {
                thumb.removeEventListener('error', onThumbError);
                thumb.src = card.dataset.fallback || 'assets/media/video image.png';
            });

            // Preload the video thumbnail on hover
            card.addEventListener('mouseenter', () => {
                const img = new Image();
                img.src = `https://img.youtube.com/vi/${id}/maxresdefault.jpg`;
            }, { once: true });
        }

        // Resting markup, so a failed player boot can restore the card
        const restingHTML = wrapper ? wrapper.innerHTML : '';

        card.addEventListener('click', (e) => {
            e.preventDefault();
            if (!id || !wrapper) return;

            const existingIframe = wrapper.querySelector('iframe');
            if (existingIframe) {
                // If already playing, do nothing
                if (players[id] && players[id].getPlayerState() === 1) return;
                // If paused, play it
                if (players[id] && players[id].getPlayerState() === 2) {
                    players[id].playVideo();
                    return;
                }
            }

            const mountPlayer = () => {
                wrapper.innerHTML = '';
                const playerDiv = document.createElement('div');
                playerDiv.id = `ytplayer-${id}`;
                wrapper.appendChild(playerDiv);

                // Initialize YouTube Player
                players[id] = new YT.Player(playerDiv, {
                    height: '100%',
                    width: '100%',
                    videoId: id,
                    playerVars: {
                        'autoplay': 1,
                        'controls': 1,
                        'rel': 0,
                        'modestbranding': 1,
                        'playsinline': 1,
                        'origin': window.location.origin
                    },
                    events: {
                        'onReady': () => {
                            // Video is ready, remove loading state
                            const loader = wrapper.querySelector('.video-loading');
                            if (loader) loader.remove();
                        },
                        'onStateChange': () => {
                            // Handle video state changes if needed
                        }
                    }
                });
            };

            if (window.YT && YT.Player) {
                mountPlayer();
                return;
            }

            // API not ready (or blocked): spinner while we wait, then fall back
            wrapper.innerHTML = '';
            const loader = document.createElement('div');
            loader.className = 'video-loading';
            loader.innerHTML = '<div class="loader"><div class="loader-spinner"></div></div>';
            wrapper.appendChild(loader);

            let tries = 0;
            const iv = setInterval(() => {
                if (window.YT && YT.Player) {
                    clearInterval(iv);
                    mountPlayer();
                } else if (++tries >= 30) {
                    clearInterval(iv);
                    wrapper.innerHTML = restingHTML;
                    window.open(`https://www.youtube.com/watch?v=${id}`, '_blank', 'noopener');
                }
            }, 100);
        });
    });
}
/* ---------- Kinetic strip marquee ---------- */
function initKinetic() {
    var track = document.getElementById('kineticTrack');
    if (!track || !window.gsap || reduceMotion) return;
    track.innerHTML += track.innerHTML;
    var half = track.scrollWidth / 2;
    gsap.to(track, {
        x: -half,
        duration: 30,
        ease: 'none',
        repeat: -1,
        modifiers: {
            x: function (x) { var v = parseFloat(x); return (v % half) + 'px'; }
        }
    });
}

/* ---------- Method: DrawSVG rails + step cascade ---------- */
function initMethod() {
    if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;
    var steps = gsap.utils.toArray('.method__step');
    if (!steps.length) return;
    var tl = gsap.timeline({
        scrollTrigger: { trigger: '.method__steps', start: 'top 85%', once: true }
    });
    steps.forEach(function (step, i) {
        var at = i * 0.15;
        var line = step.querySelector('.method__rail line');
        if (line && window.DrawSVGPlugin) {
            tl.fromTo(line, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.6, ease: 'power2.out' }, at);
        }
        var no = step.querySelector('.method__no');
        var h3 = step.querySelector('h3');
        var p = step.querySelector('p');
        if (no) tl.from(no, { y: 10, opacity: 0, duration: 0.4, ease: 'power2.out' }, at);
        if (h3) tl.from(h3, { y: 16, opacity: 0, duration: 0.45, ease: 'power2.out' }, at + 0.08);
        if (p) tl.from(p, { y: 16, opacity: 0, duration: 0.45, ease: 'power2.out' }, at + 0.16);
    });
}

/* ---------- Proof: count-up + cell reveal ---------- */
function initProof() {
    if (!window.gsap || !window.ScrollTrigger) return;
    var cells = gsap.utils.toArray('.proof__item');
    if (!cells.length) return;
    if (!reduceMotion) {
        gsap.from(cells, {
            y: 18, opacity: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out',
            scrollTrigger: { trigger: '.proof', start: 'top 88%', once: true }
        });
    }
    document.querySelectorAll('.proof [data-count]').forEach(function (el) {
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        if (reduceMotion || target === 0) { el.textContent = target.toLocaleString(); return; }
        var obj = { v: 0 };
        gsap.to(obj, {
            v: target,
            duration: 1.6,
            ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 92%', once: true },
            onUpdate: function () { el.textContent = Math.round(obj.v).toLocaleString(); }
        });
    });
}

/* ---------- Voices: staggered rise ---------- */
function initVoices() {
    if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;
    gsap.from('.voice', {
        y: 24, opacity: 0, duration: 0.6, stagger: 0.12, ease: 'power2.out',
        scrollTrigger: { trigger: '.voices__grid', start: 'top 85%', once: true }
    });
}

/* ---------- Doctor band: clip reveal + parallax ---------- */
function initDoctorBand() {
    if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;
    var band = document.querySelector('.doctor-band');
    if (!band) return;
    gsap.from('.doctor-band__portrait', {
        clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: band, start: 'top 80%', once: true }
    });
    gsap.from('.doctor-band__body > *', {
        y: 20, opacity: 0, duration: 0.6, stagger: 0.09, ease: 'power2.out',
        scrollTrigger: { trigger: band, start: 'top 78%', once: true }
    });
    gsap.fromTo('.doctor-band__portrait img', { yPercent: -6 }, {
        yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true }
    });
}

/* ---------- Tools band: staggered rise ---------- */
function initToolsBand() {
    if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;
    var band = document.querySelector('.tools-band');
    if (!band) return;
    gsap.from('.tools-band__text > *', {
        y: 18, opacity: 0, duration: 0.55, stagger: 0.09, ease: 'power2.out',
        scrollTrigger: { trigger: band, start: 'top 85%', once: true }
    });
    gsap.from('.tools-band__chips li', {
        x: -14, opacity: 0, duration: 0.45, stagger: 0.1, ease: 'power2.out',
        scrollTrigger: { trigger: band, start: 'top 82%', once: true }
    });
    gsap.from('.tools-band .feature-cta', {
        y: 14, opacity: 0, duration: 0.5, ease: 'power2.out',
        scrollTrigger: { trigger: band, start: 'top 80%', once: true }
    });
}

/* ---------- Coffee CTA ---------- */
function initCoffeeCta() {
    if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;
    var cta = document.querySelector(".coffee-cta");
    if (!cta) return;
    gsap.from(".coffee-cta__text > *", {
        y: 18, opacity: 0, duration: 0.55, stagger: 0.09, ease: "power2.out",
        scrollTrigger: { trigger: cta, start: "top 85%", once: true }
    });
    gsap.from(".coffee-cta__action", {
        y: 16, opacity: 0, duration: 0.5, delay: 0.2, ease: "power2.out",
        scrollTrigger: { trigger: cta, start: "top 82%", once: true }
    });
}

/* ---------- Closing CTA ---------- */
function initClosing() {
    if (!window.gsap || !window.ScrollTrigger || reduceMotion) return;
    var cta = document.querySelector('.closing-cta');
    if (!cta) return;
    if (window.SplitText) {
        var split = new SplitText(cta.querySelector('.closing-cta__title'), { type: 'lines' });
        gsap.from(split.lines, {
            yPercent: 110, opacity: 0, duration: 0.85, stagger: 0.1, ease: 'power3.out',
            scrollTrigger: { trigger: cta, start: 'top 80%', once: true }
        });
    }
    gsap.from([cta.querySelector('.closing-cta__eyebrow'), cta.querySelector('.closing-cta__sub'), cta.querySelector('.feature-cta')], {
        y: 16, opacity: 0, duration: 0.55, stagger: 0.1, ease: 'power2.out',
        scrollTrigger: { trigger: cta, start: 'top 78%', once: true }
    });
}

/* ---------- GSAP page choreography ---------- */
function initHomeMotion() {
    if (!window.gsap || reduceMotion) return;

    // Hero entrance: one orchestrated load moment
    var tl = gsap.timeline({ defaults: { ease: "lsw" } });
    tl.from(".navbar", { y: -30, opacity: 0, duration: 0.7 })
      .from(".hero-top > *", { y: 12, opacity: 0, duration: 0.5, stagger: 0.09 }, "-0.35")
      .from(".carousel-wrapper", { clipPath: "inset(0 0 100% 0)", duration: 1.1 }, "-=0.35")
      .from(".carousel-info > *", { y: 18, opacity: 0, duration: 0.6, stagger: 0.08 }, "-=0.5")
      .from(".stack-card", { y: 40, opacity: 0, duration: 0.7, stagger: 0.12 }, "-=0.7");

    // Section headers: split-line reveal on scroll (once)
    if (window.SplitText && window.ScrollTrigger) {
        gsap.utils.toArray([
            ".genre-title",
            ".latest-articles__title",
            ".video-feature__title",
            ".video-manifesto__title",
            ".video-watchlist__title",
            ".featured-blogs__title",
            ".method__title",
            ".voices__title",
            ".doctor-band__title",
            ".tools-band__title",
            ".coffee-cta__title"
        ]).forEach(function (el) {
            if (!el) return;
            var split = new SplitText(el, { type: "lines" });
            gsap.from(split.lines, {
                yPercent: 110,
                opacity: 0,
                duration: 0.8,
                stagger: 0.06,
                ease: "power3.out",
                scrollTrigger: { trigger: el, start: "top 88%", once: true }
            });
        });
    }

    // Topic section titles: quiet fade (small offset per skill guidance)
    if (window.ScrollTrigger) {
        gsap.utils.toArray(".topic-section__header").forEach(function (el) {
            gsap.from(el, {
                y: 12, opacity: 0, duration: 0.4, ease: "power1.out",
                scrollTrigger: { trigger: el, start: "top 90%", toggleActions: "play none none reverse" }
            });
        });

        // Card rows: subtle batch stagger, scoped per section
        gsap.utils.toArray(".topic-section__grid, .latest-articles__grid").forEach(function (grid) {
            gsap.from(grid.children, {
                y: 16, opacity: 0, duration: 0.45, stagger: 0.07, ease: "power1.out",
                scrollTrigger: { trigger: grid, start: "top 88%", once: true }
            });
        });

        // Video feature: gentle parallax on the media
        var vf = document.querySelector(".video-feature__media");
        if (vf) {
            gsap.to(vf, {
                yPercent: -8, ease: "none",
                scrollTrigger: { trigger: vf, start: "top bottom", end: "bottom top", scrub: true }
            });
        }
    }
}

document.addEventListener("DOMContentLoaded", function () {
    initVideoModal();
    initHeroCarousel();
    initVideoWatchlist();
    initKinetic();
    initMethod();
    initProof();
    initVoices();
    initDoctorBand();
    initToolsBand();
    initCoffeeCta();
    initClosing();
    initHomeMotion();

    // article link a11y
    document.querySelectorAll(".article-card__link").forEach(function (link) {
        if (!link.getAttribute("aria-label")) link.setAttribute("aria-label", "Read this article");
        var icon = link.querySelector("i");
        if (icon) icon.setAttribute("aria-hidden", "true");
    });
});
})();

/* LifeSyncWell — motion. One authored moment per page load; scroll does quiet
   structural work (pulse draw, parallax). Content is visible by default: every
   animation uses gsap.from so a failed script never hides the page. */
(function () {
  'use strict';

  if (!window.gsap) return; // no-JS / no-gsap fallback: static page, fully usable
  [window.ScrollTrigger, window.ScrollSmoother, window.SplitText, window.DrawSVGPlugin]
    .forEach(p => p && gsap.registerPlugin(p));

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* Smooth scroll — created after page content renders; desktop pointer only */
  let smoother = null;
  function makeSmoother() {
    if (smoother || reduced || !fine || !window.ScrollSmoother) return;
    smoother = ScrollSmoother.create({
      wrapper: '#smooth-wrapper',
      content: '#smooth-content',
      smooth: 1.1,
      effects: true,        // reads data-speed on figures
      smoothTouch: 0,
      normalizeScroll: false
    });
  }

  /* ---- The pulse: an ECG trace drawn by scroll ---- */
  function wirePulses() {
    $$('.pulse path').forEach(path => {
      if (reduced || !window.DrawSVGPlugin) return;
      gsap.fromTo(path,
        { drawSVG: '0%' },
        {
          drawSVG: '100%', ease: 'none',
          scrollTrigger: {
            trigger: path.closest('svg'),
            start: 'top 88%',
            end: 'top 30%',
            scrub: 0.6
          }
        });
    });
  }

  /* ---- Headline reveal: masked lines, one page-load moment.
     Waits for webfonts so line breaks are measured correctly. ---- */
  function revealHeadline(el, delay) {
    if (reduced || !window.SplitText) return;
    const run = () => {
      const split = new SplitText(el, { type: 'lines', mask: 'lines', autoSplit: true });
      gsap.from(split.lines, {
        yPercent: 110,
        duration: 0.9,
        stagger: 0.09,
        delay: delay || 0,
        ease: 'expo.out'
      });
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    else run();
  }

  /* ---- Plate develop: the image resolves like a scan coming into focus ---- */
  function developPlate(el, delay) {
    if (reduced) return;
    gsap.from(el, {
      clipPath: 'inset(9% 7% 9% 7% round 4px)',
      scale: 1.05,
      duration: 1.15,
      delay: delay || 0,
      ease: 'expo.out',
      clearProps: 'scale'
    });
  }

  /* ---- Per-page choreography ---- */
  document.addEventListener('lsw:rendered', () => {
    makeSmoother();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    wirePulses();

    const page = document.body.dataset.page;

    if (page === 'home') {
      const title = $('#leadTitle');
      const plate = $('#frontPlate');
      if (title) revealHeadline(title, 0.15);
      if (plate) developPlate(plate, 0.25);
      gsap.from('.front-copy .lead-dek, .front-copy .byline, .front-copy .btn', {
        y: 22, opacity: 0, duration: 0.8, stagger: 0.1, delay: 0.5, ease: 'expo.out'
      });
      gsap.from('.masthead-row > *', {
        y: -10, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'expo.out'
      });
    }

    if (page.startsWith('pillar-') || page === 'about' || page === 'search') {
      const h1 = $('.page-hero h1');
      if (h1) revealHeadline(h1, 0.1);
      const heroPlate = $('.about-hero .plate, .pillar-feature .plate');
      if (heroPlate) developPlate(heroPlate, 0.3);
    }

    if (page === 'article') {
      const h1 = $('.article-head h1');
      if (h1) revealHeadline(h1, 0.1);
      const fig = $('.a-figure .plate');
      if (fig) developPlate(fig, 0.3);
      gsap.from('.article-head .a-dek, .article-head .byline, .article-head .a-evidence', {
        y: 18, opacity: 0, duration: 0.8, stagger: 0.09, delay: 0.45, ease: 'expo.out'
      });
    }

    if (page === 'lost') {
      // Flatline, then one honest beat when you move toward the links
      if (!reduced && window.DrawSVGPlugin) {
        const path = $('.pulse path');
        if (path) {
          gsap.fromTo(path, { drawSVG: '0% 0%' }, { drawSVG: '100%', duration: 2.2, ease: 'power2.inOut', delay: 0.2 });
        }
        gsap.from('.lost h1, .lost p, .lost .lost-links', {
          y: 20, opacity: 0, duration: 0.85, stagger: 0.12, delay: 0.3, ease: 'expo.out'
        });
      }
    }
  });

  /* Smooth-scroll anchor navigation through the smoother */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (smoother) smoother.scrollTo(target, true, 'top top-=110');
    else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();

/* LifeSyncWell — site chrome: masthead, drawer, menus, search, films modal,
   newsletter form, footer. Injected on every page; all content sourced from data.js. */
(function () {
  'use strict';

  const D = window.LSW || {};
  const ARTICLES = D.articles || [];
  const FILMS = D.films || [];
  const OWNER = D.owner || {};
  const PILLARS = D.pillars || {};
  const bySlug = new Map(ARTICLES.map(a => [a.slug, a]));

  /* ---------- helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const artUrl = a => `article.html?id=${encodeURIComponent(a.slug)}`;
  const pillarUrl = p => `${p}.html`;
  const topicUrl = a => `${a.pillar}.html#${a.topicId}`;
  const bylineMeta = a => `${a.date}, ${a.read} min read`;

  function initials(name) {
    return name.replace(/^Dr\.?\s*/i, '').split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
  }

  /* ---------- masthead ---------- */
  function buildMasthead() {
    const host = $('#site-masthead');
    if (!host) return;

    const navItem = (key) => {
      const p = PILLARS[key];
      const latest = ARTICLES.filter(a => a.pillar === key)
        .sort((x, y) => y.iso.localeCompare(x.iso))[0];
      return `
      <div class="nav-item" data-key="${key}">
        <a class="nav-link" href="${pillarUrl(key)}">${p.name}<i class="ri-arrow-down-s-line" aria-hidden="true"></i></a>
        <div class="nav-panel" role="group" aria-label="${esc(p.name)} topics">
          ${p.topics.map(t => `<a href="${key}.html#${t[0]}">${esc(t[1])}<span>${ARTICLES.filter(a => a.topicId === t[0]).length} essays</span></a>`).join('')}
          <hr>
          ${latest ? `<a class="panel-all" href="${artUrl(latest)}">Latest: ${esc(latest.title)}</a>` : ''}
        </div>
      </div>`;
    };

    host.innerHTML = `
      <a class="skip-link" href="#main">Skip to content</a>
      <div class="masthead-row">
        <a class="brand" href="index.html" aria-label="LifeSyncWell home">
          <img src="Media/opt/logo-96.webp" alt="" width="44" height="44">
          <span class="brand-word">Life<b>Sync</b>Well</span>
        </a>
        <nav class="mast-nav" aria-label="Primary">
          ${Object.keys(PILLARS).map(navItem).join('')}
          <a class="nav-link" href="about.html">About</a>
        </nav>
        <div class="mast-utils">
          <button class="icon-btn" data-search-open aria-label="Search the journal" aria-haspopup="dialog">
            <i class="ri-search-line" aria-hidden="true"></i>
          </button>
          <a class="btn mast-cta" href="index.html#newsletter">Subscribe</a>
          <button class="icon-btn menu-btn" data-drawer-toggle aria-label="Open menu" aria-expanded="false" aria-controls="drawer">
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
      <div class="read-progress" id="readProgress"></div>`;

    // dropdown click/keyboard toggles (hover handled in CSS on desktop)
    $$('.nav-item', host).forEach(item => {
      const link = $('.nav-link', item);
      const toggle = () => {
        const open = item.classList.contains('open');
        $$('.nav-item.open', host).forEach(o => { o.classList.remove('open'); $('.nav-link', o).setAttribute('aria-expanded', 'false'); });
        if (!open) { item.classList.add('open'); link.setAttribute('aria-expanded', 'true'); }
      };
      link.setAttribute('aria-expanded', 'false');
      link.setAttribute('aria-haspopup', 'true');
      link.addEventListener('click', e => {
        if (item.querySelector('.nav-panel')) { e.preventDefault(); toggle(); }
      });
      link.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') {
          const first = item.querySelector('.nav-panel a');
          if (item.classList.contains('open') && first) { e.preventDefault(); first.focus(); }
        }
      });
    });
    document.addEventListener('click', e => {
      if (!e.target.closest('.nav-item')) {
        $$('.nav-item.open', host).forEach(o => { o.classList.remove('open'); $('.nav-link', o).setAttribute('aria-expanded', 'false'); });
      }
    });

    // scrolled state
    const bar = host;
    const onScroll = () => bar.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- drawer ---------- */
  function buildDrawer() {
    const host = $('#site-drawer');
    if (!host) return;
    host.className = 'drawer';
    host.id = 'drawer';

    const pillarBlock = (key) => {
      const p = PILLARS[key];
      return `
      <a href="${pillarUrl(key)}">${p.name}</a>
      <div class="drawer-sub" aria-label="${esc(p.name)} topics">
        ${p.topics.map(t => `<a href="${key}.html#${t[0]}">${esc(t[1])}</a>`).join('')}
      </div>`;
    };

    host.innerHTML = `
      <nav aria-label="Mobile">
        ${Object.keys(PILLARS).map(pillarBlock).join('')}
        <a href="about.html">About</a>
        <a href="search.html">Search the journal</a>
      </nav>
      <div class="drawer-foot">
        <a class="btn" href="index.html#newsletter">Subscribe <i class="ri-arrow-right-line btn-arrow" aria-hidden="true"></i></a>
      </div>`;

    const btn = $('[data-drawer-toggle]');
    let lastFocus = null;
    const setOpen = open => {
      host.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.documentElement.style.overflow = open ? 'hidden' : '';
      if (open) { lastFocus = document.activeElement; const first = $('a', host); if (first) first.focus(); }
      else if (lastFocus) { lastFocus.focus(); lastFocus = null; }
    };
    btn.addEventListener('click', () => setOpen(!host.classList.contains('open')));
    host.addEventListener('click', e => {
      if (e.target.closest('a')) setOpen(false);
    });
    window.lswCloseDrawer = () => setOpen(false);
  }

  /* ---------- search modal ---------- */
  function buildSearch() {
    const host = $('#site-search');
    if (!host) return;

    host.innerHTML = `
      <div class="search-panel" role="dialog" aria-modal="true" aria-label="Search the journal">
        <div class="search-row">
          <i class="ri-search-line" aria-hidden="true"></i>
          <input id="modalSearchInput" type="search" placeholder="Search essays, topics, authors…" autocomplete="off" spellcheck="false" aria-label="Search essays">
          <button class="icon-btn" data-search-close aria-label="Close search"><i class="ri-close-line" aria-hidden="true"></i></button>
        </div>
        <div class="search-results" id="modalResults" aria-live="polite"></div>
        <div class="search-foot">
          <span><kbd>Enter</kbd> search everything</span>
          <span><kbd>Esc</kbd> close</span>
        </div>
      </div>`;

    const modal = $('.search-modal', document.getElementById('site-search')) || host;
    const input = $('#modalSearchInput', host);
    const results = $('#modalResults', host);
    let lastFocus = null, sel = -1, current = [];

    const matches = q => {
      const t = q.trim().toLowerCase();
      if (!t) return [];
      return ARTICLES.filter(a =>
        (a.title + ' ' + a.dek + ' ' + a.topic + ' ' + a.author).toLowerCase().includes(t)
      ).sort((x, y) => (y.iso + (y.flagship ? 1 : 0)).localeCompare(x.iso + (x.flagship ? 1 : 0))).slice(0, 7);
    };

    const hl = (text, q) => {
      const t = q.trim();
      if (!t) return esc(text);
      const re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      return esc(text).replace(re, '<mark>$1</mark>');
    };

    const render = () => {
      const q = input.value;
      current = matches(q);
      sel = -1;
      if (!q.trim()) {
        results.innerHTML = `<div class="search-empty">Type to search ${ARTICLES.length} essays — try “sleep”, “fasting” or “Zone 2”.</div>`;
        return;
      }
      if (!current.length) {
        results.innerHTML = `<div class="search-empty">Nothing matched “${esc(q.trim())}”. Try a topic: gut health, sleep, Zone 2, protein.</div>`;
        return;
      }
      results.innerHTML = current.map(a => `
        <a href="${artUrl(a)}" data-idx>
          <div class="r-title">${hl(a.title, q)}</div>
          <div class="r-topic">${esc(a.topic)} — ${esc(bylineMeta(a))}</div>
        </a>`).join('');
    };

    const open = () => {
      lastFocus = document.activeElement;
      host.classList.add('open');
      document.documentElement.style.overflow = 'hidden';
      input.value = '';
      render();
      setTimeout(() => input.focus(), 60);
    };
    const close = () => {
      host.classList.remove('open');
      document.documentElement.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };

    $$('[data-search-open]').forEach(b => b.addEventListener('click', open));
    $('[data-search-close]', host).addEventListener('click', close);
    host.addEventListener('click', e => { if (e.target === host) close(); });
    input.addEventListener('input', render);
    input.addEventListener('keydown', e => {
      const links = $$('a[data-idx]', results);
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, links.length - 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (sel >= 0 && links[sel]) { location.href = links[sel].getAttribute('href'); return; }
        location.href = 'search.html?q=' + encodeURIComponent(input.value.trim());
        return;
      } else return;
      links.forEach((l, i) => l.classList.toggle('sel', i === sel));
      if (links[sel]) links[sel].scrollIntoView({ block: 'nearest' });
    });

    window.lswOpenSearch = open;
    window.lswCloseSearch = close;

    // ⌘K / '/'
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
      else if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName) && !host.classList.contains('open')) {
        e.preventDefault(); open();
      }
    });
  }

  /* ---------- video modal ---------- */
  function buildVideoModal() {
    const host = $('#site-video');
    if (!host) return;

    host.innerHTML = `
      <div class="video-panel" role="dialog" aria-modal="true" aria-label="Film player">
        <button class="video-close" data-video-close aria-label="Close player"><i class="ri-close-line" aria-hidden="true"></i></button>
        <div class="video-frame" id="videoFrame"></div>
        <div class="video-caption" id="videoCaption"></div>
      </div>`;

    const frame = $('#videoFrame', host);
    const caption = $('#videoCaption', host);
    let lastFocus = null;

    const open = film => {
      lastFocus = document.activeElement;
      if (film.kind === 'file') {
        frame.innerHTML = `<video controls playsinline preload="metadata" src="${esc(film.src)}" poster="${esc(film.poster)}" aria-label="${esc(film.title)}"></video>`;
      } else {
        // Plain embed — no API dependency, no crash path.
        frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(film.id)}?autoplay=1&rel=0&playsinline=1"
          title="${esc(film.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      }
      caption.innerHTML = `<span>${esc(film.title)}</span>
        ${film.kind === 'yt' ? `<a href="https://www.youtube.com/watch?v=${encodeURIComponent(film.id)}" target="_blank" rel="noopener">Open on YouTube</a>` : ''}`;
      host.classList.add('open');
      document.documentElement.style.overflow = 'hidden';
      $('[data-video-close]', host).focus();
    };
    const close = () => {
      frame.innerHTML = '';
      host.classList.remove('open');
      document.documentElement.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };

    $('[data-video-close]', host).addEventListener('click', close);
    host.addEventListener('click', e => { if (e.target === host) close(); });
    window.lswOpenFilm = open;
    window.lswCloseFilm = close;
  }

  /* ---------- newsletter ---------- */
  function wireNewsletter() {
    const form = $('#nlForm');
    if (!form) return;
    const band = $('#newsletter');
    const email = $('#nlEmail');
    const msg = $('#nlMsg');

    const setMsg = (text, kind) => {
      msg.textContent = text;
      msg.className = 'nl-msg ' + (kind || '');
    };

    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        setMsg('That email doesn’t look right — try the name@example.com shape.', 'err');
        email.setAttribute('aria-invalid', 'true');
        email.focus();
        return;
      }
      try {
        const list = JSON.parse(localStorage.getItem('lsw-subscribers') || '[]');
        if (!list.includes(v)) list.push(v);
        localStorage.setItem('lsw-subscribers', JSON.stringify(list));
      } catch (_) { /* private mode: subscription still confirmed for this visit */ }
      band.classList.add('done');
      setMsg('You’re on the list. The first protocol arrives Monday.', 'ok');
      email.removeAttribute('aria-invalid');
    });
  }

  /* ---------- footer ---------- */
  function buildFooter() {
    const host = $('#site-footer');
    if (!host) return;
    const year = new Date().getFullYear();
    host.innerHTML = `
      <div class="wrap">
        <div class="footer-grid">
          <div>
            <a class="brand" href="index.html" aria-label="LifeSyncWell home">
              <img src="Media/opt/logo-96.webp" alt="" width="40" height="40">
              <span class="brand-word">Life<b>Sync</b>Well</span>
            </a>
            <p class="f-mission">Evidence-first essays on nutrition, movement and mindset, written from a clinic — not a marketing desk.</p>
          </div>
          <div class="f-col">
            <h4>Explore</h4>
            ${Object.keys(PILLARS).map(k => `<a href="${pillarUrl(k)}">${PILLARS[k].name}</a>`).join('')}
            <a href="search.html">Search</a>
          </div>
          <div class="f-col">
            <h4>The doctor</h4>
            <a href="about.html">About ${esc(OWNER.name || 'the founder')}</a>
            <a href="index.html#consulting">From the consulting room</a>
            <a href="index.html#films">Films</a>
          </div>
          <div class="f-col">
            <h4>The Monday Protocol</h4>
            <p class="f-note">One evidence-checked email each Monday. <a href="index.html#newsletter">Join the list</a> — no marketing, unsubscribe anytime.</p>
          </div>
        </div>
        <div class="footer-legal">
          <span>© ${year} LifeSyncWell. Educational content, never a diagnosis — talk to your own doctor.</span>
          <span>Edited in ${esc(OWNER.city || 'Port Harcourt')}.</span>
        </div>
      </div>
      <div class="footer-word" aria-hidden="true">LifeSyncWell</div>`;
  }

  /* ---------- reading progress ---------- */
  function wireProgress() {
    const bar = $('#readProgress');
    if (!bar) return;
    let ticking = false;
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(window.scrollY / max, 1) : 0})`;
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  /* ---------- ESC handling ---------- */
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (window.lswCloseSearch && $('#site-search') && $('#site-search').classList.contains('open')) window.lswCloseSearch();
    else if (window.lswCloseFilm && $('#site-video') && $('#site-video').classList.contains('open')) window.lswCloseFilm();
    else if (window.lswCloseDrawer && $('#drawer') && $('#drawer').classList.contains('open')) window.lswCloseDrawer();
  });

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    buildMasthead();
    buildDrawer();
    buildSearch();
    buildVideoModal();
    buildFooter();
    wireNewsletter();
    wireProgress();
    document.dispatchEvent(new CustomEvent('lsw:chrome'));
  });
})();

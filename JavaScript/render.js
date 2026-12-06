/* LifeSyncWell — page renderers. Reads window.LSW (data.js) and fills each
   page's shells. The page type is declared on <body data-page="…">. */
(function () {
  'use strict';

  const D = window.LSW || {};
  const A = D.articles || [];
  const FILMS = D.films || [];
  const OWNER = D.owner || {};
  const PILLARS = D.pillars || {};
  const PAGE = document.body.dataset.page || '';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const artUrl = a => `article.html?id=${encodeURIComponent(a.slug)}`;
  const pillarUrl = p => `${p}.html`;
  const bylineMeta = a => `${a.date}, ${a.read} min read`;
  const byId = new Map(A.map(a => [a.slug, a]));
  const initials = name => String(name || '?')
    .replace(/^Dr\.?\s*/i, '').split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
  const newest = list => list.slice().sort((x, y) => y.iso.localeCompare(x.iso));
  const byPillar = p => newest(A.filter(a => a.pillar === p));

  const plate = (a, cls, sizes) => `
    <div class="plate ${cls || ''}">
      <img src="${esc(a.image)}" alt="${esc(a.alt || a.title)}" loading="lazy" decoding="async"
        width="900" height="600" ${sizes || ''}>
    </div>`;

  const metaLine = a => `<p class="i-meta"><b>${esc(a.topic)}</b> — ${esc(a.date)}, ${a.read} min read</p>`;

  /* =============== HOME =============== */
  function renderHome() {
    const lead = byId.get('the-surprising-benefits-of-garlic-and-honey') || A[0];
    const second = byId.get('rates-of-autism-diagnostics-in-children') || A[1];
    const third = byId.get('what-is-type-5-diabetes-a-new-study') || A[2];

    // Lead
    const copy = $('#frontCopy');
    if (copy && lead) {
      copy.innerHTML = `
        <h1 class="lead-title" id="leadTitle">${esc(lead.title)}</h1>
        <p class="lead-dek">${esc(lead.dek)}</p>
        <div class="byline">
          <img src="${esc(OWNER.square)}" alt="Portrait of ${esc(lead.author)}" width="42" height="42" loading="lazy">
          <div>
            <div class="b-name">${esc(lead.author)}</div>
            <div class="b-meta">${esc(bylineMeta(lead))}</div>
          </div>
        </div>
        <a class="btn" href="${artUrl(lead)}">Read the essay <i class="ri-arrow-right-line btn-arrow" aria-hidden="true"></i></a>`;
    }
    const fp = $('#frontPlate');
    if (fp && lead) {
      fp.innerHTML = `
        <img src="${esc(lead.image)}" alt="${esc(lead.alt)}" width="1376" height="768"
          srcset="${esc(lead.image)} 1376w" sizes="(min-width: 900px) 42vw, 92vw" fetchpriority="high">`;
    }

    // Contents index
    const idx = $('#indexList');
    if (idx) {
      idx.innerHTML = [second, third].filter(Boolean).map(a => `
        <div class="index-row">
          ${plate(a, '', 'loading="lazy" sizes="96px"')}
          <div>
            <h3><a href="${artUrl(a)}">${esc(a.title)}</a></h3>
            <p>${esc(a.dek)}</p>
            <p class="i-meta"><b>${esc(a.topic)}</b> — ${esc(a.date)}, ${a.read} min read</p>
          </div>
          <a class="ulink" href="${artUrl(a)}">Read</a>
        </div>`).join('');
    }

    // Latest: one feature + offset mix of four
    const feature = byId.get('the-microbiome-revolution-how-your-gut-controls-your-brain') || byPillar('nutrition')[0];
    const feat = $('#latestFeature');
    if (feat && feature) {
      feat.innerHTML = `
        <a class="feature-plate" href="${artUrl(feature)}" aria-hidden="true" tabindex="-1">${''}
          <span class="plate"><img src="${esc(feature.image)}" alt="${esc(feature.alt)}" loading="lazy" decoding="async" width="900" height="600" sizes="(min-width:860px) 52vw, 92vw" data-speed="0.97"></span>
        </a>
        <div>
          <h3><a href="${artUrl(feature)}">${esc(feature.title)}</a></h3>
          <p class="f-dek">${esc(feature.dek)}</p>
          ${metaLine(feature)}
          <a class="ulink" href="${artUrl(feature)}" style="display:inline-block;margin-top:1rem;font-weight:500">Read the essay</a>
        </div>`;
    }

    const mixPicks = ['deep-sleep-engineering-temperature-and-light-protocols',
      'volume-vs-intensity-meta-analysis-reveals-optimal-training-l',
      'the-168-protocol-autophagy-benefits-beyond-weight-loss',
      'fiber-diversity-why-30-different-plants-per-week-transforms-']
      .map(s => byId.get(s)).filter(Boolean);
    const mix = $('#latestMix');
    if (mix) {
      mix.innerHTML = mixPicks.map(a => `
        <a class="entry ${mixPicks.indexOf(a) % 2 ? 'tall' : ''}" href="${artUrl(a)}">
          ${plate(a, '', 'sizes="(min-width:760px) 44vw, 92vw"')}
          <h3>${esc(a.title)}</h3>
          <p class="e-dek">${esc(a.dek)}</p>
          ${metaLine(a)}
        </a>`).join('');
    }

    // Pillar bands
    const bandsHost = $('#pillarBands');
    if (bandsHost) {
      const covers = {
        nutrition: 'Media/opt/garlic-tab.webp',
        movement: 'Media/opt/autism-tab.webp',
        mindset: 'Media/opt/manifesto.webp'
      };
      const descs = {
        nutrition: 'What to eat, when to eat it, and why the answer changes with your gut, your age and your plate.',
        movement: 'Training that respects physiology — muscle, strength, posture and the slow work that compounds.',
        mindset: 'Sleep, attention and recovery. The nervous system is trainable; here is the measured way to train it.'
      };
      const keys = Object.keys(PILLARS);
      bandsHost.innerHTML = keys.map((k, i) => {
        const p = PILLARS[k];
        const count = A.filter(a => a.pillar === k).length;
        return `
        <div class="pillar-band ${i % 2 ? 'rev' : ''}">
          <a class="p-plate" href="${pillarUrl(k)}" tabindex="-1" aria-hidden="true">
            <span class="plate"><img src="${covers[k]}" alt="${esc(p.name)} essays" loading="lazy" decoding="async" width="1024" height="768"></span>
          </a>
          <div>
            <h3><a href="${pillarUrl(k)}">${esc(p.name)}</a></h3>
            <p class="p-tag">${esc(p.tagline)}</p>
            <p class="p-desc">${esc(descs[k])} ${count} essays, five topics.</p>
            <div class="p-topics">${p.topics.map(t => `<a href="${k}.html#${t[0]}">${esc(t[1])}</a>`).join('')}</div>
            <a class="btn" href="${pillarUrl(k)}">Enter ${esc(p.name)} <i class="ri-arrow-right-line btn-arrow" aria-hidden="true"></i></a>
          </div>
        </div>`;
      }).join('');
    }

    // Films
    const strip = $('#filmsStrip');
    if (strip) {
      strip.innerHTML = FILMS.map(f => `
        <button class="film" type="button" data-film="${esc(f.id)}" aria-label="Play ${esc(f.title)}">
          <span class="plate">
            <img src="${esc(f.poster || 'https://i.ytimg.com/vi/' + f.id + '/hqdefault.jpg')}"
              alt="${esc(f.alt || f.title)}" loading="lazy" decoding="async" width="640" height="360">
            <span class="play-cue"><i class="ri-play-fill" aria-hidden="true"></i></span>
          </span>
          <span class="f-meta"><span class="f-tag">${esc(f.tag)}</span><span class="f-dur">${esc(f.dur)}</span></span>
          <h3>${esc(f.title)}</h3>
        </button>`).join('');

      strip.addEventListener('click', e => {
        const btn = e.target.closest('[data-film]');
        if (!btn || window.lswDragged) return;
        const f = FILMS.find(x => x.id === btn.dataset.film);
        if (f && window.lswOpenFilm) window.lswOpenFilm(f);
      });
      wireFilmsDrag(strip);
      wireFilmsArrows(strip);
    }

    // Consulting room
    const consult = $('#consultCopy');
    if (consult) {
      consult.innerHTML = `
        <h2>From the consulting room</h2>
        <div class="letter">
          <p>Most of what patients ask me about health comes from articles written to sell something. <em>LifeSyncWell</em> is my attempt at the opposite: essays that show their evidence, admit their uncertainty, and respect your intelligence.</p>
          <p>I read the studies so you don’t have to — and I tell you when the honest answer is “we don’t know yet”.</p>
        </div>
        <div class="signature">${esc(OWNER.name)}</div>
        <a class="ulink" href="about.html">Read her story</a>`;
    }
    const cp = $('#consultPlate');
    if (cp && OWNER.portrait) {
      cp.innerHTML = `<img src="${esc(OWNER.portrait)}" alt="Portrait of ${esc(OWNER.name)} in the clinic" loading="lazy" decoding="async" width="1023" height="1537" data-speed="0.96">`;
    }
  }

  /* films strip: drag-to-scroll + arrows */
  function wireFilmsDrag(strip) {
    let down = false, startX = 0, startLeft = 0, moved = 0;
    strip.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = 0; window.lswDragged = false;
      startX = e.clientX; startLeft = strip.scrollLeft;
      strip.classList.add('dragging');
    });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      if (moved > 6) window.lswDragged = true;
      strip.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', () => {
      down = false;
      strip.classList.remove('dragging');
      setTimeout(() => { window.lswDragged = false; }, 50);
    });
  }
  function wireFilmsArrows(strip) {
    const prev = $('[data-films-prev]'), next = $('[data-films-next]');
    if (!prev || !next) return;
    const step = () => Math.min(strip.clientWidth * 0.8, 480);
    const sync = () => {
      prev.disabled = strip.scrollLeft < 10;
      next.disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 10;
    };
    prev.addEventListener('click', () => strip.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => strip.scrollBy({ left: step(), behavior: 'smooth' }));
    strip.addEventListener('scroll', sync, { passive: true });
    sync();
  }

  /* =============== PILLAR PAGE =============== */
  function renderPillar() {
    const key = PAGE.replace('pillar-', '');
    const p = PILLARS[key];
    if (!p) return;
    document.title = `${p.name} — LifeSyncWell`;

    const hero = $('#pillarHero');
    if (hero) {
      const list = byPillar(key);
      hero.innerHTML = `
        <h1>${esc(p.name)}</h1>
        <p class="ph-sub">${esc(p.tagline)}. Evidence-checked essays, written for people who want the reasoning, not the hype.</p>
        <nav class="topic-index" aria-label="Topics in ${esc(p.name)}">
          ${p.topics.map(t => `<a href="#${t[0]}">${esc(t[1])}</a>`).join('')}
        </nav>
        <p class="ph-meta">${list.length} essays — updated weekly.</p>`;
    }

    const host = $('#pillarTopics');
    if (!host) return;
    const list = byPillar(key);
    const coverAlt = key === 'nutrition' ? 'Media/opt/garlic-tab.webp' : key === 'movement' ? 'Media/opt/autism-tab.webp' : 'Media/opt/manifesto.webp';
    const fp = $('#pillarFeature');
    if (fp && list[0]) {
      fp.innerHTML = `
        <a class="feature-plate" href="${artUrl(list[0])}" tabindex="-1" aria-hidden="true">
          <span class="plate"><img src="${esc(list[0].image)}" alt="${esc(list[0].alt)}" loading="lazy" decoding="async" width="900" height="600" sizes="(min-width:860px) 52vw, 92vw" data-speed="0.97"></span>
        </a>
        <div>
          <h3><a href="${artUrl(list[0])}">${esc(list[0].title)}</a></h3>
          <p class="f-dek">${esc(list[0].dek)}</p>
          ${metaLine(list[0])}
        </div>`;
    }

    host.innerHTML = p.topics.map(t => {
      const items = A.filter(a => a.topicId === t[0]);
      if (!items.length) return '';
      const [first, ...rest] = items;
      return `
      <section class="topic-block" id="${t[0]}" aria-labelledby="tb-${t[0]}">
        <h2 id="tb-${t[0]}">${esc(t[1])}</h2>
        <div class="feature-row">
          <a class="feature-plate" href="${artUrl(first)}" tabindex="-1" aria-hidden="true">
            <span class="plate"><img src="${esc(first.image)}" alt="${esc(first.alt)}" loading="lazy" decoding="async" width="900" height="600"></span>
          </a>
          <div>
            <h3><a href="${artUrl(first)}">${esc(first.title)}</a></h3>
            <p class="f-dek">${esc(first.dek)}</p>
            ${metaLine(first)}
          </div>
        </div>
        ${rest.length ? `<div class="t-rows">${rest.map(a => `
          <a href="${artUrl(a)}">
            <h3>${esc(a.title)}</h3>
            <p class="i-meta"><b>${esc(a.author)}</b> — ${esc(a.date)}, ${a.read} min read</p>
            <p class="r-dek">${esc(a.dek)}</p>
          </a>`).join('')}</div>` : ''}
      </section>`;
    }).join('');
  }

  /* =============== ARTICLE =============== */
  function genericBody(a) {
    const T = {
      nutrition: {
        ev: 'Trials in this area range from small metabolic-ward studies to large cohort follow-ups, so the confidence you can place in any single number is limited. What repeats across the literature tends to be directional rather than dramatic.',
        pr: 'Practice beats theory here: start with the smallest sustainable change, hold it for six weeks, and let a repeat blood panel — not a feeling — tell you whether it belongs in your routine.'
      },
      movement: {
        ev: 'The training literature is unusually consistent: effects are dose-dependent, individual responses vary, and the programs that get measured are the ones that get results.',
        pr: 'Pick one variable to change at a time — load, frequency or volume — and give the adaptation eight to twelve weeks before judging it. Progress notes beat motivation.'
      },
      mindset: {
        ev: 'Attention and sleep research has matured fast: the mechanisms are well mapped even where the effect sizes are modest, which makes this one of the more trustworthy corners of wellness science.',
        pr: 'Environment beats willpower in every study that compares them. Change the room, the light and the defaults first; the behaviour follows.'
      }
    }[a.pillar];
    return [
      { k: 'p', h: esc(a.dek) + ' The full essay for this piece is being prepared — what follows is the working summary, written the way we write every entry: evidence first, certainty last.' },
      { k: 'h2', h: 'Where the evidence stands' },
      { k: 'p', h: T.ev + ' This entry draws on ' + a.evidence.toLowerCase() + ' and will cite its primary sources in full when the complete text is published.' },
      { k: 'h2', h: 'What it means in practice' },
      { k: 'p', h: T.pr },
      { k: 'p', h: 'Want the complete version? Join The Monday Protocol at the bottom of the home page — finished essays are announced there first, one at a time, with their references.' }
    ];
  }

  function renderArticle() {
    const id = new URLSearchParams(location.search).get('id');
    const a = byId.get(id) || A.find(x => x.slug === id);
    const host = $('#articleRoot');
    if (!host) return;
    if (!a) {
      host.innerHTML = `
        <div class="wrap page-hero" style="min-height:60vh">
          <h1>Entry not found</h1>
          <p class="ph-sub">The essay you followed has moved or never existed. The archive will point you somewhere useful.</p>
          <p style="margin-top:2rem"><a class="btn" href="search.html">Search the journal <i class="ri-arrow-right-line btn-arrow" aria-hidden="true"></i></a></p>
        </div>`;
      document.title = 'Entry not found — LifeSyncWell';
      return;
    }

    document.title = `${a.title} — LifeSyncWell`;
    const pillarName = (PILLARS[a.pillar] || {}).name || a.pillar;
    const body = a.body || genericBody(a);
    const isOwner = a.author === OWNER.name;
    const pilar = byPillar(a.pillar);
    const next = pilar[(pilar.findIndex(x => x.slug === a.slug) + 1) % pilar.length] || pilar[0];
    const takeaways = (body.find(b => b.k === 'ul') || {}).items || null;

    const bodyHTML = body.map(b => {
      if (b.k === 'p') return `<p>${b.h}</p>`;
      if (b.k === 'h2') return `<h2>${b.h}</h2>`;
      if (b.k === 'q') return `<blockquote>${b.h}</blockquote>`;
      if (b.k === 'ul') return `<ul>${b.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
      if (b.k === 'fig') return `<figure><span class="plate"><img src="${esc(b.src)}" alt="${esc(b.alt)}" loading="lazy"></span>${b.cap ? `<figcaption>${esc(b.cap)}</figcaption>` : ''}</figure>`;
      return '';
    }).join('');

    host.innerHTML = `
      <div class="wrap">
        <header class="article-head">
          <nav class="crumb" aria-label="Where you are">
            <a href="${a.pillar}.html">${esc(pillarName)}</a>
            <span aria-hidden="true">/</span>
            <a href="${a.pillar}.html#${a.topicId}">${esc(a.topic)}</a>
          </nav>
          <h1>${esc(a.title)}</h1>
          <p class="a-dek">${esc(a.dek)}</p>
          <div class="byline">
            ${isOwner
              ? `<img src="${esc(OWNER.square)}" alt="Portrait of ${esc(a.author)}" width="42" height="42">`
              : `<span class="ac-initials" aria-hidden="true">${esc(initials(a.author))}</span>`}
            <div>
              <div class="b-name">${esc(a.author)}</div>
              <div class="b-meta">${esc(a.date)}, ${a.read} min read</div>
            </div>
          </div>
          <p class="a-evidence">Evidence base: <b>${esc(a.evidence)}</b>. Educational content — not a diagnosis.</p>
        </header>

        <figure class="a-figure">
          <span class="plate"><img src="${esc(a.image)}" alt="${esc(a.alt)}" width="1376" height="768"
            ${a.local ? 'srcset="' + esc(a.image) + ' 1376w" sizes="(min-width:1280px) 1180px, 100vw"' : 'loading="lazy" decoding="async" sizes="100vw"'}></span>
        </figure>

        <div class="prose">${bodyHTML}
          <p class="prose-foot">Written by the LifeSyncWell editorial clinic. This article is education, not medical advice — for decisions about your own body, talk to a clinician who can examine you.</p>
        </div>

        ${takeaways ? `
        <aside class="takeaways" aria-label="If you remember three things">
          <h2>If you remember three things</h2>
          <ul>${takeaways.slice(0, 3).map((t, i) => `<li data-n="${i + 1}">${esc(t)}</li>`).join('')}</ul>
        </aside>` : ''}

        <div class="author-card">
          ${isOwner ? `<img src="${esc(OWNER.square)}" alt="Portrait of ${esc(OWNER.name)}">` : `<span class="ac-initials" aria-hidden="true">${esc(initials(a.author))}</span>`}
          <div>
            <div class="ac-name">${esc(a.author)}</div>
            <div class="ac-role">${isOwner ? esc(OWNER.role) : 'Contributing writer, ' + esc(pillarName)}</div>
            <p>${isOwner
              ? 'Internal-medicine physician and founder of LifeSyncWell. She writes the flagship essays and reviews every entry for evidence quality before it is published.'
              : 'Writes on ' + esc(a.topic.toLowerCase()) + ' for LifeSyncWell. All essays are reviewed by the editorial clinic before publication.'}</p>
            <a class="ulink" href="about.html">More about the clinic</a>
          </div>
        </div>

        <a class="next-read" href="${artUrl(next)}">
          <span class="plate">
            <img src="${esc(next.image)}" alt="${esc(next.alt)}" loading="lazy" decoding="async" width="900" height="600">
            <span class="nr-inner">
              <span class="nr-kicker">Next in ${esc(pillarName)}</span>
              <h3>${esc(next.title)}</h3>
            </span>
          </span>
        </a>
      </div>`;

    // JSON-LD for the entry
    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'BlogPosting',
      headline: a.title, description: a.dek, datePublished: a.iso,
      author: { '@type': 'Person', name: a.author },
      publisher: { '@type': 'Organization', name: 'LifeSyncWell' }
    });
    document.head.appendChild(ld);
  }

  /* =============== SEARCH PAGE =============== */
  function renderSearch() {
    const input = $('#pageSearchInput');
    const chips = $('#searchChips');
    const count = $('#searchCount');
    const list = $('#searchResults');
    if (!input || !list) return;

    let filter = 'all';
    const params = new URLSearchParams(location.search);
    input.value = params.get('q') || '';

    const run = () => {
      const q = input.value.trim();
      const t = q.toLowerCase();
      let pool = A;
      if (filter !== 'all') pool = A.filter(a => a.pillar === filter);
      let hits = !t ? newest(pool) : pool.filter(a =>
        (a.title + ' ' + a.dek + ' ' + a.topic + ' ' + a.author).toLowerCase().includes(t));
      hits = newest(hits);

      count.textContent = q
        ? `${hits.length} ${hits.length === 1 ? 'essay matches' : 'essays match'} “${q}”${filter !== 'all' ? ' in ' + PILLARS[filter].name : ''}`
        : `All ${hits.length} essays, newest first`;

      if (!hits.length) {
        list.innerHTML = `<p class="search-hint">Nothing matched. Topics worth trying: gut health, sleep architecture, Zone 2, protein timing, digital declutter.</p>`;
        return;
      }
      const re = t ? new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig') : null;
      const hl = s => re ? esc(s).replace(re, '<mark>$1</mark>') : esc(s);
      list.innerHTML = hits.map(a => `
        <a href="${artUrl(a)}">
          <h3>${hl(a.title)}</h3>
          <p class="r-dek">${hl(a.dek)}</p>
          <p class="i-meta"><b>${esc(a.topic)}</b> — ${esc(a.author)}, ${esc(a.date)}, ${a.read} min read</p>
        </a>`).join('');
    };

    let deb;
    input.addEventListener('input', () => {
      clearTimeout(deb);
      deb = setTimeout(() => {
        history.replaceState(null, '', input.value.trim() ? '?q=' + encodeURIComponent(input.value.trim()) : location.pathname);
        run();
      }, 120);
    });
    chips.addEventListener('click', e => {
      const b = e.target.closest('button[data-filter]');
      if (!b) return;
      filter = b.dataset.filter;
      $$('button', chips).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      run();
    });
    run();
  }

  /* =============== boot =============== */
  document.addEventListener('DOMContentLoaded', () => {
    if (PAGE === 'home') renderHome();
    else if (PAGE.startsWith('pillar-')) renderPillar();
    else if (PAGE === 'article') renderArticle();
    else if (PAGE === 'search') renderSearch();
    document.dispatchEvent(new CustomEvent('lsw:rendered'));
  });
})();

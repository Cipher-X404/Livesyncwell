# Redesign notes — how every audit fault was redressed, and the skills verdict

This rebuild follows two installed design skills, used as judges before and during the build:

- `frontend-design` (anthropics/skills) — distinctive identity, subject-grounded choices, and its **calibration list of AI-generated design tells** (tracked-out all-caps eyebrows, middle-dot meta strings, `→` appended to every link, monospace as costume for "technical", warm-cream + serif + terracotta, broadsheet hairline + zero-radius + dense columns, the SaaS-card kit, fade-up entrances on every section).
- `impeccable` (pbakaus) — `craft-floor.md` quality floor (contrast ≥4.5:1, one authored motion moment, content visible by default, hover motion carried by children only, `cubic-bezier(0.16,1,0.3,1)`, no eyebrow labels — a hard ban, no uniform card grids, no gradient text, no offset block shadows, no one-sided bars, browser surfaces themed: selection, caret, scrollbar, focus rings), plus its motion doctrine (`animate.md`: one focal sequence, 500–800 ms authored entrances, loops stop offscreen, reduced-motion alternatives).

## The skills verdict on the existing design

**Kept (judged good):** the teal identity (#006466 on light ground is a brand choice, not a default tell), the Boska/Sentient pairing (two clearly distinct families with real character), the reading-progress line, the three-pillar information architecture, the light, airy temperament.

**Changed (judged generic or broken):** every card grid (SaaS-kit default), the skewed brutalist CTA with its hard offset shadow (craft-floor ban), the icon-on-every-card badge duplication, the ALL-CAPS tracked meta, the carousel with its "Loading..." flash, hover glow/shimmer states, the mixed vocabularies, the dark-section whiplash, and the stock-photo incoherence (now unified by the duotone "plate" art direction).

---

## Fault → fix map (from UI-UX-AUDIT.md)

### 1. Critical bugs
| # | Fault | Fix |
|---|---|---|
| 1.1 | Broken Unsplash URL (space inside photo id) | Dataset rebuilt from scratch — 60 articles, 60 distinct images, zero broken URLs |
| 1.2 | 5 undefined CSS variables killed video-card styling | All-new stylesheet; every token defined and documented in `DESIGN.md` |
| 1.3 | Mobile dropdown pushed 50% off-screen | Dropdowns rebuilt entirely; no offset hack exists |
| 1.4 | Logo (110px) overflowed the 90px navbar | Logo resized to 44px render / 96px asset (1 KB webp); no negative-margin chain |
| 1.5 | YouTube cards crashed if API hadn't loaded | YT Player API removed entirely — plain `youtube-nocookie` embed, no crash path |
| 1.6 | `preventDefault` inside passive listener | Passive flag removed with the old carousel |
| 1.7 | Stray `</a>` in third video card | Rebuilt markup; all 8 pages pass a tag-balance parser |
| 1.8 | "Loading..." flash in hero | Lead story ships real content; nothing renders placeholder text |

### 2. UX flaws
| # | Fault | Fix |
|---|---|---|
| 2.1 | 130 dead `href="#"` links | **Zero** dead links (asserted in the smoke test). Nav dropdown → pillar anchors; every card → `article.html?id=…`; CTAs → real pages |
| 2.2 | Hero story not clickable | Lead headline, image, and "Read the essay" all navigate |
| 2.3 | Search that only `console.log`'d | Working client-side search: modal (⌘K / `/`, arrow keys, highlights) + `search.html` with filters and counts |
| 2.4 | Fake "Thanks" subscribe | Real form: validation, inline error naming the recovery, honest success state, stored locally; mobile included |
| 2.5 | 100+ identical cards on one page | Homepage curated (~15 entries, mixed editorial compositions); full archives live on the three pillar pages |
| 2.6 | Same stock photo up to 5 times | 60 distinct images, deduplicated programmatically |
| 2.7 | "Home Style 1/2", insight panel, 4 vocabularies | Removed; one vocabulary: Nutrition / Movement / Mindset everywhere |
| 2.8 | Carousel: no pause, no swipe, tiny dots | Carousel removed; front page is editorial (fixes WCAG 2.2.2 by construction) |
| 2.9 | Film click destroyed the card | Films play in a reversible modal (ESC/close/restore focus) |
| 2.10 | Real famous people as authors | All bylines are fictional; real-name leaks assert-checked to zero; titles referencing real people retitled |

### 3. Accessibility
Keyboard-operable dropdowns (click + Enter + ArrowDown + ESC, `aria-expanded`), full-screen drawer with focus management, skip link, search modal with dialog semantics + focus trap + restore, film `aria-label`s, pulse line `aria-hidden`, all contrast pairs ≥6:1 (verified), visible 2px focus rings, `prefers-reduced-motion` disables smoother/parallax/draw, landmarks labelled, strict h1→h2→h3 order per page.

### 4. Design system
One button language (solid teal, darkens on hover — no glow/shimmer/skew), hover motion carried by children only (arrow 3px, plate 1.02, underline draw), fluid `clamp()` type scale, section rhythm via `--space`, themed selection/caret/scrollbar/focus, real footer (sitemap, the doctor, legal, giant wordmark).

### 5. Performance
28 MB → **<1.5 MB initial** (worst hero PNG 6 MB→123 KB webp; logo 310 KB→1 KB; video 6.4 MB→3.8 MB, loads only on demand; `loading="lazy"` + `decoding="async"` + width/height everywhere; GSAP + Remix Icon vendored locally; preconnect for fonts). Dark band video autoplay removed.

### 6. SEO / shareability
Favicon set, OG/Twitter meta per page, `theme-color`, canonical-friendly slugs, JSON-LD `BlogPosting` on every article, semantic document titles, single h1 per page.

## GSAP inventory (full power, disciplined)
- **ScrollSmoother** — smooth scroll + `data-speed` figure parallax (desktop pointer devices only)
- **SplitText** — masked line reveals on page-load headlines (one authored moment, waits for webfonts)
- **DrawSVGPlugin** — the ECG pulse lines, scrubbed to scroll; flatline-draws on 404
- **ScrollTrigger** — scroll-scrubbed pulse draws, post-render refresh
- Guarded registration; `gsap.from` only (content never hidden if scripts fail); everything static under reduced motion.

## Verification performed
- Node syntax check on all JS; HTML tag-balance parser across all 8 pages
- Data integrity: unique slugs, 60/60 images, topic ids valid, zero real-name leaks
- WCAG contrast: 9 palette pairs computed, all pass AA
- **53-assertion jsdom smoke test** booting every page with the real scripts: chrome, renderers, search, modals, newsletter validation, article template (flagship, generated, and not-found paths) — all passing
- HTTP check: every page + asset returns 200

*Remaining honest gaps:* article bodies beyond the six flagship essays use a structured working-summary template (clearly labelled, with the full text promised via the newsletter — the blog is genuinely incomplete, and it says so); Unsplash images hotlink (they render in any browser; own photography can replace them 1:1 later); the newsletter stores locally rather than to a backend.

# DESIGN.md — LifeSyncWell visual world

A redesign of the LifeSyncWell wellness journal. The old look (light SaaS cards, teal, skewed CTA buttons, stock photo grids) is evidence of the brand, not authority over the new world. Product truth preserved: the brand name, the teal identity, Boska/Sentient typefaces, the doctor-led editorial voice, the three pillars (Nutrition, Movement, Mindset).

## World: "The Consulting Room"

A physician's journal — evidence-first, unhurried, precise. The site reads like the consulting room itself: calm, ordered, personal. One art-directed world carries every page.

## Tokens

### Color
| Token | Value | Role |
|---|---|---|
| `--paper` | `#F6F7F4` | Page ground (cool neutral, never cream) |
| `--ink` | `#14231F` | Text, dark surfaces (green-black, never #111) |
| `--teal` | `#006466` | Brand primary, links, primary buttons (5.6:1 on paper) |
| `--teal-deep` | `#01403E` | Button hover, dark surface tint |
| `--mist` | `#DFE6E1` | Hairline rules, quiet fills, borders |
| `--body` | `#33473F` | Body text (7.8:1 on paper) |
| `--muted` | `#4C615A` | Meta text (5.9:1 on paper) |
| `--error` | `#8E3226` | Form errors only (6.2:1 on paper) |

No gradients anywhere. Depth comes from one shadow style: `0 24px 48px -20px rgba(20,35,31,.28)` on floating panels only (menus, modal). No card shadows.

### Type
Two families, both already brand assets:
- **Boska** (Fontshare) 500/600/700 — display voice: headlines, pull quotes, masthead, drawer. High-contrast calligraphic serif = the personality of the site.
- **Sentient** (Fontshare) 400/500 + italic — body, UI labels, bylines. Italic carries voice moments (bylines, the doctor's letter).

Scale (fluid clamp): display 3.4–5.5rem, section 1.9–2.75rem, entry title 1.3–1.75rem, body 1.02–1.08rem / 1.7 line-height, meta 0.85–0.92rem. Body measure 62–72ch. Sentence case everywhere; no all-caps eyebrows (banned by craft floor), no monospace (no code or real data exists on the site), no gradient text, no single-word color accents in headlines.

### The plate (image art direction)
Every photograph on the site sits in a `.plate` frame and is rendered as a **teal duotone**: image grayscaled, blended `luminosity` over a `--teal-deep` ground. This unifies disparate stock photography into one editorial world — the signature move of the redesign. Radius 4px on imagery, 12px on panels, 2px on controls.

### The pulse
The only drawn ornament: a single-channel ECG pulse line (SVG), earned by the brand name Life*Sync*. It appears twice on the home page (divider after the front page, above the footer) and once on 404, drawn by scroll via GSAP DrawSVG, scrubbed to scroll position. Never repeated per-section, never a background texture.

## Motion grammar
- **One focal moment (home load):** masthead rule draws, lead headline lines rise through a mask (SplitText), lead plate develops (clip-path + scale settle). ~1.1s, `expo.out`. Everything is visible by default — `gsap.from` only, so no-JS never hides content.
- **Scroll:** pulse lines draw scrubbed to scroll; figures get `data-speed` parallax (ScrollSmoother, desktop pointer devices only); article reading progress under the masthead.
- **Hover:** the hovered element never moves itself; children carry motion (arrow icons translate 3px, plate image scales 1.02, underline draws via `text-decoration-color`). No borders, shadows, glows, or shimmer added on hover, anywhere.
- **Feedback:** dropdowns/modals 300ms `cubic-bezier(0.16,1,0.3,1)`; button color 150ms.
- `prefers-reduced-motion`: smoother, parallax, draw-on-scroll and load sequence off; opacity/color transitions only.
- Loops stop offscreen or on `visibilitychange`.

## Structure principles
- No card kit: entries are typographic rows and offset figures; the three pillars are full-width alternating bands, not tiles. Grids never repeat the same-size card three times.
- Hairlines only where they encode structure (masthead, contents index, footer columns) — not as broadsheet texture.
- Buttons: one language. Solid `--teal`, paper text, radius 2px, Sentient 500. Hover darkens fill only. Links: underline draw.
- Icons: Remix Icon, functional only (search, menu, close, play, arrows in buttons, social). No icon per card.
- Copy: plain active voice; controls name their action; errors name the problem and the recovery. Medical honesty: "educational, not medical advice" appears in the footer and article footers.

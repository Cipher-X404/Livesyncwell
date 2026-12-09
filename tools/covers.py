"""Render static and staff-edited magazine covers from the same structured copy."""

from html import escape as e

COVERS = [
    dict(
        top="BODY IN",
        bottom="MOTION",
        dek="Finding a pace you can live with. A field guide to the unhurried art of everyday movement.",
        desk="Movement",
        slug="zone-2-cardio",
        image="rhythm-cover.jpg",
        film="local",
        name="A moment of movement",
    ),
    dict(
        top="THE DAILY",
        bottom="PLATE",
        dek="A pot of beans, a handful of greens. Build a more varied plate from the food already in your kitchen.",
        desk="Nutrition",
        slug="gut-health",
        image="tomatoes.jpg",
        film="kPfGr1SBm7c",
        name="Metabolic flexibility",
    ),
    dict(
        top="AFTER",
        bottom="HOURS",
        dek="A better night can begin on the other side of sleep. A field note on light, waking and the first hour of the day.",
        desk="Mindset",
        slug="sleep-optimization",
        image="surf.jpg",
        film="QmOF0crdyRU",
        name="Dopamine control",
    ),
]


def cover_html(cards=COVERS):
    first = {k: e(v) for k, v in cards[0].items()}
    plates = []
    tabs = []
    for i, raw in enumerate(cards):
        c = {k: e(v) for k, v in raw.items()}
        att = "hidden" if i else 'fetchpriority="high"'
        active = "" if i else 'aria-current="true"'
        plates.append(f'<img src="assets/media/{c["image"]}" {att} alt="">')
        tabs.append(
            f'''<a href="{c["slug"]}.html" data-cover="{i}" data-top="{c["top"]}" data-bottom="{c["bottom"]}" data-desk="THE {c["desk"].upper()} ISSUE" data-dek="{c["dek"]}" data-cover-film="{c["film"]}" data-cover-name="{c["name"]}" {active}><small>0{i + 1} / {c["desk"].upper()}</small><strong>{(c["top"] + " " + c["bottom"]).capitalize()}</strong></a>'''
        )
    return f'''<section class="edition-cover" aria-label="Featured cover stories" data-slide="0"><div class="cover-stage"><div class="cover-plates" aria-hidden="true">{"".join(plates)}</div><div class="edition-inner wrap"><div class="edition-line"><span><b></b> INDEPENDENT WELLNESS JOURNAL</span><span>VOL. 01 <i></i> DEC 2026</span></div><div class="cover-story"><p class="cover-section">Nº 01 &nbsp; / &nbsp; THE {first["desk"].upper()} ISSUE</p><h1><span>{first["top"]}</span><span>{first["bottom"]}<i>.</i></span></h1><p class="cover-dek">{first["dek"]}</p><div class="cover-ctas"><a class="atlas-button acid-button" href="{first["slug"]}.html">Read the cover story <i class="ri-arrow-right-up-line"></i></a><button data-film="{first["film"]}" data-name="{first["name"]}" class="play-line"><i class="ri-play-fill"></i> Watch film</button></div></div><div class="edition-stamp" aria-hidden="true"><span>LSW / FIG.</span><b>01</b></div></div></div><div class="edition-rail"><div class="wrap rail-in"><span class="rail-label">IN THIS<br>EDITION <i>↘</i></span><div class="rail-tabs" aria-label="Cover selection">{"".join(tabs)}</div><button class="cover-pause" aria-label="Pause cover rotation" hidden><i class="ri-pause-line" aria-hidden="true"></i></button></div></div></section>'''

#!/usr/bin/env python3
"""LifeSyncWell static assembler.

Combines partials/head.html + partials/navbar.html + content/<page>.html
+ partials/footer.html + partials/scripts.html into root-level HTML files.

Usage:  python3 tools/build.py
Output: index.html, home-2.html, about.html, ... (plain static HTML)
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()

def write(path, content):
    with open(os.path.join(ROOT, path), "w", encoding="utf-8") as f:
        f.write(content)

HEAD = read("partials/head.html")
NAVBAR = read("partials/navbar.html")
FOOTER = read("partials/footer.html")
SCRIPTS = read("partials/scripts.html")

# key -> dict(out, nav, title, desc, css=[...])
PAGES = [
    dict(key="home1", out="index.html", nav="home", js=[],
         title="LifeSyncWell | The Human Rhythm",
         desc="The Human Rhythm: field guides, short films and practical experiments in nutrition, movement and mindset.",
         css=[]),
    dict(key="home2", out="home-2.html", nav="films", js=[],
         title="Film Room | LifeSyncWell",
         desc="Explore the LifeSyncWell film collection on nutrition, movement and mindset.",
         css=[]),
    dict(key="about", out="about.html", physician="Dr. Chidi Okonkwo", nav="about", js=["JavaScript/physician.js"],
         title="About Dr. Chidi Okonkwo | LifeSyncWell",
         desc="Meet Dr. Chidi Okonkwo, FWACP - founder of LifeSyncWell, 18 years in internal and lifestyle medicine, practicing in Port Harcourt.",
         css=["CSS/physician.css"]),
    dict(key="nutrition", out="nutrition.html", nav="nutrition", js=[],
         title="Nutrition Architecture | LifeSyncWell",
         desc="Intermittent fasting, metabolic flexibility, ancestral nutrition, protein synthesis and gut health - evidence-based nutrition protocols.",
         css=[]),
    dict(key="movement", out="movement.html", nav="movement", js=[],
         title="Body Engineering | LifeSyncWell",
         desc="Hypertrophy, strength, posture, Zone 2 and HIIT - movement protocols built on exercise science.",
         css=[]),
    dict(key="mindset", out="mindset.html", nav="mindset", js=[],
         title="Cognitive OS | LifeSyncWell",
         desc="Deep work, digital minimalism, flow state, sleep optimization and heat-cold therapy - mindset protocols.",
         css=[]),
    dict(key="article", out="article.html", nav="", js=[],
         title="The Microbiome Revolution | LifeSyncWell",
         desc="What research tells us about the two-way conversation between the gut and the brain.",
         css=[]),
    dict(key="contact", out="contact.html", nav="contact", js=[],
         title="Book a Consultation | LifeSyncWell",
         desc="Book a consultation with Dr. Chidi Okonkwo in Port Harcourt or request a virtual visit.",
         css=[]),
    dict(key="tools", out="tools.html", nav="tools", js=["JavaScript/tools.js"],
         title="Protocol Tools | LifeSyncWell",
         desc="Zone 2 heart-rate zones, protein targets and fasting windows - three live calculators from the LifeSyncWell practice.",
         css=[]),
    dict(key="coffee", out="coffee.html", nav="", js=[],
         title="Buy the Doctor a Coffee | LifeSyncWell",
         desc="Find out how to support the research, editing and filmmaking behind the free LifeSyncWell journal.",
         css=[]),
    dict(key="privacy", out="privacy.html", nav="", js=[],
         title="Privacy Policy | LifeSyncWell",
         desc="How LifeSyncWell collects, uses and protects your personal information.",
         css=[]),
]

def mark_active(nav_html, nav_key):
    if not nav_key:
        return nav_html
    # match the whole <a ... data-nav="key" ...> tag (attribute order must
    # not matter), then insert is-active into that tag's class attribute
    tag_re = re.compile(r'<a\b[^>]*data-nav="%s"[^>]*>' % re.escape(nav_key))

    def repl(m):
        tag = m.group(0)
        if "is-active" in tag:
            return tag
        cls_re = re.compile(r'class="([^"]*)"')
        cm = cls_re.search(tag)
        if not cm:
            return tag
        classes = cm.group(1).strip()
        if classes == "nav-link":
            new_cls = "nav-link is-active"
        elif classes:
            new_cls = classes + " is-active"
        else:
            new_cls = "is-active"
        return cls_re.sub(lambda _x: 'aria-current="page" class="%s"' % new_cls, tag, count=1)

    return tag_re.sub(repl, nav_html)

def build():
    built = []
    for page in PAGES:
        content = read(f"content/{page['key']}.html")
        css_links = "\n".join(
            f'    <link rel="stylesheet" href="{c}">' for c in page["css"])
        head = (HEAD
                .replace("{{TITLE}}", page["title"])
                .replace("{{PHYSICIAN}}", page.get("physician", "Dr. Chidi Okonkwo"))
                .replace("{{DESC}}", page["desc"])
                .replace("{{PAGE}}", page["key"])
                .replace("{{OUT}}", page["out"])
                .replace("{{EXTRA_CSS}}", css_links))
        nav_html = mark_active(NAVBAR, page["nav"])
        page_js = "\n".join(f'<script src="{s}"></script>' for s in page.get("js", []))
        scripts = SCRIPTS.replace("{{PAGE_JS}}", page_js)
        page_html = (head + "<body data-page=\"" + page["key"] + "\">\n"
                     + nav_html + "\n"
                     + content.rstrip() + "\n"
                     + FOOTER + "\n"
                     + scripts + "\n</body>\n</html>\n")
        write(page["out"], page_html)
        built.append(page["out"])
    print("built:", ", ".join(built))

if __name__ == "__main__":
    build()

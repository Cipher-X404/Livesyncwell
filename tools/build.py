#!/usr/bin/env python3
"""LifeSyncWell static assembler.

Combines src/partials/head.html + src/partials/navbar.html + src/content/<page>.html
+ src/partials/footer.html + src/partials/scripts.html into the homepage and pages/ documents.

Usage:  python3 tools/build.py
Output: index.html, pages/home-2.html, pages/about.html, ... (plain static HTML)
"""
from html import escape
import os, re, posixpath
from covers import cover_html
from fieldkit import fieldkit, teaser
from stories import reader_bar, ART, ALL, STORIES, library, story, shelf, save

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as f:
        return f.read()

def write(path, content):
    with open(os.path.join(ROOT, path), "w", encoding="utf-8") as f:
        f.write(content)

HEAD = read("src/partials/head.html")
NAVBAR = read("src/partials/navbar.html")
FOOTER = read("src/partials/footer.html")
SCRIPTS = read("src/partials/scripts.html")

# key -> dict(out, nav, title, desc, css=[...])
PAGES = [
    dict(key="home1", out="index.html", nav="home", js=[],
         title="LifeSyncWell | The Human Rhythm",
         desc="The Human Rhythm: field guides, short films and practical experiments in nutrition, movement and mindset.",
         css=["assets/css/index-proof.css"]),
    dict(key="home2", out="home-2.html", nav="films", js=[],
         title="Film Room | LifeSyncWell",
         desc="Explore the LifeSyncWell film collection on nutrition, movement and mindset.",
         css=[]),
    dict(key="about", out="about.html", physician="Dr. Chidi Okonkwo", nav="about", js=["assets/js/physician.js"],
         title="About Dr. Chidi Okonkwo | LifeSyncWell",
         desc="Meet Dr. Chidi Okonkwo, FWACP - founder of LifeSyncWell, 18 years in internal and lifestyle medicine, practicing in Port Harcourt.",
         css=["assets/css/physician.css"]),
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
         title="The Gut–Brain Exchange | LifeSyncWell",
         desc="What research tells us about the two-way conversation between the gut and the brain.",
         css=[]),
    dict(key="contact", out="contact.html", nav="contact", js=[],
         title="Book a Consultation | LifeSyncWell",
         desc="Book a consultation with Dr. Chidi Okonkwo in Port Harcourt or request a virtual visit.",
         css=[]),
    dict(key="tools", out="tools.html", nav="tools", js=["assets/js/tools.js"],
         title="Protocol Tools | LifeSyncWell",
         desc="Zone 2 heart-rate zones, protein targets and fasting windows - three live calculators from the LifeSyncWell practice.",
         css=[]),
    dict(key="coffee", out="coffee.html", nav="coffee", js=[],
         title="Buy Me a Coffee | LifeSyncWell",
         desc="Find out how to support the research, editing and filmmaking behind the free LifeSyncWell journal.",
         css=[]),
    dict(key="privacy", out="privacy.html", nav="", js=[],
         title="Privacy Policy | LifeSyncWell",
         desc="How LifeSyncWell collects, uses and protects your personal information.",
         css=[]),
]

PAGES.append(dict(key="field-kit", out="field-kit.html", nav="", title="The Field Kit | LifeSyncWell Press", desc="Three illustrated, printable exercises for movement, food and the waking hour.", css=[]))
PAGES.append(dict(key="newsletter", out="newsletter.html", nav="", title="The Journal Letter | LifeSyncWell", desc="Receive editorial updates from LifeSyncWell by email.", css=[]))
PAGES.append(dict(key="library", out="library.html", nav="library", title="Reading Room | LifeSyncWell", desc="Browse, search and save all the stories in the LifeSyncWell journal.", css=[]))
for key, record in STORIES.items():
    PAGES.append(dict(key=key, out=f"{key}.html", nav="", title=record['title']+" | LifeSyncWell", desc=record['dek'], css=[]))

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

def public_path(filename):
    """Canonical output location for a public document (including new live stories)."""
    return filename if filename == 'index.html' else 'pages/' + filename


def relative_links(html, output):
    """Resolve authored page basenames and asset paths from either document depth."""
    directory = posixpath.dirname(output) or '.'
    def resolve(match):
        attr, path = match.groups()
        target = public_path(path) if path.endswith('.html') and '/' not in path else path
        return attr + posixpath.relpath(target, directory)
    # Keep fragment-only links pointing into the current document; leave external
    # URLs, mailto links and already absolute URLs alone.
    return re.sub(r'(\b(?:href|src|poster|action)=")(assets/[^"?#]+|[\w-]+\.html)(?=["?#])', resolve, html)

STATIC_COMMENTS = '<section class="reader-margin wrap" id="comments"><p class="postal-code">LSW / READER MARGIN</p><h2>Reader comments.</h2><p>Comments are available in the hosted journal. This static edition does not collect submissions.</p></section>'


def dispatch_content():
    content = read("src/content/article.html").replace("{{SAVE_DISPATCH}}", save("article"))
    article = content.split('<article class="prose">', 1)[1].split('</article>', 1)[0]
    return content.replace('{{READER_BAR}}', reader_bar(re.sub(r'<[^>]+>', ' ', article)))

def assemble(page, content, record=None, comments=STATIC_COMMENTS):
    key = page['key']
    record = record or ALL.get(key)
    css_links = "\n".join(
        f'    <link rel="stylesheet" href="{c}">' for c in page["css"])
    head = (HEAD
            .replace("{{TITLE}}", escape(page["title"]))
            .replace("{{OG_TYPE}}", "article" if record is not None else "website")
            .replace("{{OG_IMAGE}}", ART[record["desk"]] if record is not None else "rhythm-cover.jpg")
            .replace("{{PHYSICIAN}}", page.get("physician", "Dr. Chidi Okonkwo"))
            .replace("{{DESC}}", escape(page["desc"]))
            .replace("{{PAGE}}", page["key"])
            .replace("{{OUT}}", public_path(page["out"]))
            .replace("{{EXTRA_CSS}}", css_links))
    nav_html = mark_active(NAVBAR, page["nav"])
    page_js = "\n".join(f'<script src="{s}"></script>' for s in page.get("js", []))
    scripts = SCRIPTS.replace("{{PAGE_JS}}", page_js)
    page_html = (head + "<body data-page=\"" + page["key"] + "\">\n"
                 + (read("src/partials/index-proof.html") if page["out"] == "index.html" else "")
                 + nav_html + "\n"
                 + content.rstrip() + "\n"
                 + FOOTER + "\n"
                 + scripts + "\n</body>\n</html>\n")
    output = public_path(page["out"])
    rendered = relative_links(page_html.replace("{{ASSET_PREFIX}}", "../" if "/" in output else "./"), output)

    if record is not None:
        rendered = rendered.replace("</main>", comments + "</main>", 1)
    return rendered

def build():
    os.makedirs(os.path.join(ROOT, "pages"), exist_ok=True)
    built = []
    for page in PAGES:
        key = page['key']
        if key in STORIES:
            content = story(key)
        elif key == 'article':
            content = dispatch_content()
        elif key == 'field-kit':
            content = fieldkit()
        elif key == 'library':
            content = library()
        else:
            content = read(f"src/content/{key}.html").replace("{{COVER}}", cover_html()).replace("{{FIELD_KIT}}", teaser()).replace("{{SELECTED_READS}}", shelf()).replace("{{SAVE_DISPATCH}}", save('article')).replace("{{LETTER_FORM}}", '<p class="postal-code">PRINT EDITION / READER POST</p><h2>Subscription service offline.</h2><p>This static edition cannot collect email addresses. Visit the hosted journal or <a class="text-route" href="mailto:hello@livesyncwell.com">contact the editor</a> for updates.</p>')
        page_html = assemble(page, content)
        write(public_path(page["out"]), page_html)
        built.append(public_path(page["out"]))
    print("built:", ", ".join(built))

if __name__ == "__main__":
    build()

"""Pressroom HTTP layer: public edition, contributor proofs and publisher controls."""

import json, os, re, secrets, sqlite3, sys
from datetime import datetime, timezone
from functools import wraps
from pathlib import Path
from html import escape
from flask import (
    Flask,
    abort,
    g,
    redirect,
    render_template,
    request,
    send_from_directory,
    url_for,
)
from werkzeug.security import generate_password_hash, check_password_hash
from . import mailroom, comments
from .store import db, digest, now, initialize, session, audit, catalog, setting

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import build as assembler
from stories import STORIES, ART, DISPATCH, FEATURES, shelf, library, story
from covers import COVERS, cover_html
from fieldkit import CARDS, teaser

PAGES = {p["out"]: p for p in assembler.PAGES}
DESKS = ("Movement", "Nutrition", "Mindset")
# Each print station uses a real journal collection, not invented audience metrics.
FILMS = [
    dict(id=i, title=t, desk=d, image=im)
    for i, t, d, im in [
        ("local", "A moment of movement", "Movement", "track.jpg"),
        ("kPfGr1SBm7c", "Metabolic flexibility", "Nutrition", "tomatoes.jpg"),
        ("QmOF0crdyRU", "Dopamine control", "Mindset", "surf.jpg"),
        ("gLz05PhtlPg", "Exercise mechanics", "Movement", "pillar-movement.jpg"),
        ("zs1a8tFsvdc", "Health made simple", "Practice", "about-desk.jpg"),
    ]
]
FILM_MAP = {x["id"]: x for x in FILMS}
FILM_ORDER = list(FILM_MAP)


def staff(publisher=False):
    def decorator(fn):
        @wraps(fn)
        def guard(*a, **k):
            if not g.user:
                return redirect("/login", 303)
            if publisher and g.user["role"] != "publisher":
                abort(403)
            return fn(*a, **k)

        return guard

    return decorator


def value(k, limit, required=True):
    s = request.form.get(k, "").strip()
    if len(s) > limit or (required and not s):
        abort(400, description=f"Please check the {k.replace('_', ' ')} field.")
    return s


def edition():
    rec = catalog()
    return rec, {**rec, "article": DISPATCH}


def create_app(database=None):
    app = Flask(__name__, static_folder=None)
    path = Path(
        database
        or os.environ.get(
            "PRESSROOM_DB", Path.home() / ".local/share/lifesyncwell/pressroom.sqlite3"
        )
    ).resolve()
    initialize(path, STORIES)
    app.config.update(DATABASE=path, MAX_CONTENT_LENGTH=128 * 1024)

    @app.teardown_appcontext
    def close(_err):
        conn = g.pop("db", None)
        if conn:
            conn.close()

    @app.before_request
    def identity():
        g.user = None
        g.csrf = ""
        g.token = request.cookies.get("lsw_press", "")
        g.send_cookie = False
        if request.path.startswith(
            ("/assets/css/", "/assets/js/", "/assets/media/", "/admin/assets/")
        ):
            return
        if g.token:
            r = (
                db()
                .execute(
                    "SELECT * FROM sessions WHERE token=? AND expires>?",
                    (digest(g.token), now()),
                )
                .fetchone()
            )
            if r:
                g.csrf = r["csrf"]
                g.user = (
                    db()
                    .execute(
                        "SELECT id,name,email,role FROM users WHERE id=?",
                        (r["user_id"],),
                    )
                    .fetchone()
                )
        if request.method == "POST" and (
            not g.csrf
            or not secrets.compare_digest(
                request.form.get("csrf", "").encode(), g.csrf.encode()
            )
        ):
            abort(403, description="Your form expired. Reload the original page and try again.")

    @app.after_request
    def headers(r):
        r.headers["X-Content-Type-Options"] = "nosniff"
        r.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        if (
            request.path.startswith(
                ("/admin", "/login", "/signup", "/pressroom", "/logout")
            )
            or request.path == "/"
        ):
            r.headers["Cache-Control"] = "private, no-store"
            r.headers["X-Robots-Tag"] = "noindex, nofollow"
            r.headers["Content-Security-Policy"] = (
                "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'"
            )
        if request.path in ("/newsletter.html", "/pages/newsletter.html"):
            r.headers["Cache-Control"] = "private, no-store"
            r.headers["Referrer-Policy"] = "no-referrer"
            if request.query_string:
                r.headers["X-Robots-Tag"] = "noindex, nofollow"
        if g.get("send_cookie"):
            secure = (
                request.is_secure
                or request.host.split(":")[0].endswith(".e2b.app")
                or os.environ.get("PRESSROOM_HTTPS") == "1"
            )
            r.set_cookie(
                "lsw_press",
                g.token,
                max_age=8 * 3600,
                httponly=True,
                secure=secure,
                samesite="None" if secure else "Lax",
                partitioned=secure,
            )
        return r

    @app.context_processor
    def context():
        return dict(
            user=g.user,
            csrf=g.csrf,
            today=datetime.now(timezone.utc).strftime("%d %b %Y"),
            desks=DESKS,
            images=ART,
        )

    @app.template_filter("stamp")
    def stamp(ts):
        return datetime.fromtimestamp(ts, timezone.utc).strftime("%d %b · %H:%M UTC")

    @app.errorhandler(400)
    @app.errorhandler(403)
    @app.errorhandler(404)
    @app.errorhandler(409)
    @app.errorhandler(413)
    @app.errorhandler(429)
    def problem(e):
        if not request.path.startswith(
            ("/admin", "/pressroom", "/login", "/signup", "/logout")
        ):
            content = f'<main id="main-content" class="letter-page wrap"><p class="postal-code">JOURNAL NOTICE / {e.code}</p><h1>Page notice.</h1><p>{escape(e.description)}</p><a href="/index.html" class="atlas-button">Return to the journal →</a></main>'
            # Prefer root-relative assets even for nested missing paths.
            html = assembler.assemble(PAGES["newsletter.html"], content).replace(
                "<head>", '<head><base href="/pages/">'
            )
            return html, e.code
        return render_template("error.html", code=e.code, message=e.description), e.code

    def throttle(bucket, maximum):
        key = digest(bucket)
        t = now()
        db().execute("DELETE FROM limits WHERE expires<?", (t,))
        db().execute("DELETE FROM sessions WHERE expires<?", (t,))
        db().execute(
            "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=n+1",
            (key, t + 900),
        )
        db().commit()
        if (
            db().execute("SELECT n FROM limits WHERE bucket=?", (key,)).fetchone()[0]
            > maximum
        ):
            abort(429, description="Too many attempts. Try again in fifteen minutes.")

    @app.route("/login", methods=["GET", "POST"])
    @app.route("/signup", methods=["GET", "POST"])
    def auth():
        signup = request.path == "/signup"
        if g.user:
            return redirect("/admin", 303)
        if not g.csrf:
            session()
        if request.method == "GET":
            return render_template("login.html", signup=signup)
        throttle(request.path + str(request.remote_addr), 12 if signup else 50)
        email = value("email", 254).lower()
        password = request.form.get("password", "")
        if (
            not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email)
            or not 1 <= len(password) <= 128
        ):
            abort(400, description="Enter a valid email and password.")
        if signup:
            name = value("name", 64)
            if len(password) < 12:
                return render_template(
                    "login.html",
                    signup=True,
                    error="Use at least 12 characters for your password.",
                ), 400
            try:
                role = "contributor"
                code = request.form.get("passcode", "").strip()
                if code:
                    claim = db().execute(
                        "DELETE FROM passes WHERE token=? AND expires>?",
                        (digest(code), now()),
                    )
                    if not claim.rowcount:
                        return render_template(
                            "login.html",
                            signup=True,
                            error="This publisher invitation is invalid or expired.",
                        ), 400
                    role = "publisher"
                uid = (
                    db()
                    .execute(
                        "INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)",
                        (name, email, generate_password_hash(password), role),
                    )
                    .lastrowid
                )
            except sqlite3.IntegrityError:
                return render_template(
                    "login.html",
                    signup=True,
                    error="Unable to register this account. Try signing in instead.",
                ), 400
        else:
            throttle("account:" + email, 15)
            u = db().execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
            if (
                not check_password_hash(u["password"] if u else dummy, password)
                or not u
            ):
                return render_template(
                    "login.html",
                    signup=False,
                    error="Email or password was not recognised.",
                ), 401
            uid = u["id"]
        db().execute("DELETE FROM sessions WHERE token=?", (digest(g.token),))
        session(uid)
        return redirect("/admin", 303)

    dummy = generate_password_hash(secrets.token_urlsafe(20))

    @app.post("/logout")
    def logout():
        db().execute("DELETE FROM sessions WHERE token=?", (digest(g.token),))
        db().commit()
        r = redirect("/login", 303)
        r.delete_cookie(
            "lsw_press",
            secure=request.host.split(":")[0].endswith(".e2b.app")
            or request.is_secure
            or os.environ.get("PRESSROOM_HTTPS") == "1",
            partitioned=request.host.split(":")[0].endswith(".e2b.app")
            or request.is_secure
            or os.environ.get("PRESSROOM_HTTPS") == "1",
        )
        return r

    def board():
        records, allstories = edition()
        features, fv = setting("features", list(FEATURES))
        order, ov = setting("films", FILM_ORDER)
        notice, nv = setting("notice", "")
        tab = request.args.get("station", "ledger")
        tab = tab if tab in ("ledger", "flatplan", "cinema", "services") else "ledger"
        covers, cv = setting("covers", COVERS)
        drafts = []
        history = []
        if g.user:
            if g.user["role"] == "publisher":
                drafts = (
                    db()
                    .execute(
                        "SELECT drafts.*,users.name FROM drafts JOIN users ON owner=users.id WHERE owner=? OR status='review' ORDER BY modified DESC",
                        (g.user["id"],),
                    )
                    .fetchall()
                )
                history = (
                    db()
                    .execute(
                        "SELECT log.*,users.name FROM log JOIN users ON users.id=user_id ORDER BY log.id DESC LIMIT 8"
                    )
                    .fetchall()
                )
            else:
                drafts = (
                    db()
                    .execute(
                        "SELECT drafts.*,users.name FROM drafts JOIN users ON owner=users.id WHERE owner=? ORDER BY modified DESC",
                        (g.user["id"],),
                    )
                    .fetchall()
                )
                history = (
                    db()
                    .execute(
                        "SELECT log.*,users.name FROM log JOIN users ON users.id=user_id WHERE user_id=? ORDER BY log.id DESC LIMIT 8",
                        (g.user["id"],),
                    )
                    .fetchall()
                )
        draftlist = [
            dict(
                id=r["id"],
                title=json.loads(r["data"])["title"],
                name=r["name"],
                status=r["status"],
            )
            for r in drafts
        ]
        q = request.args.get("q", "")[:120].strip().lower()
        desk = request.args.get("desk", "")
        rows = [
            (k, v)
            for k, v in allstories.items()
            if (not desk or v["desk"] == desk)
            and q in (k + " " + v["title"] + " " + v["desk"] + " " + v["dek"]).lower()
        ]
        return render_template(
            "dashboard.html",
            tab=tab,
            covers=covers,
            cv=cv,
            records=allstories,
            rows=rows,
            drafts=draftlist,
            history=history,
            features=features,
            fv=fv,
            films=[FILM_MAP[k] for k in order],
            ov=ov,
            notice=notice,
            nv=nv,
            cards=CARDS,
            q=q,
            desk=desk,
            ok=request.args.get("ok", ""),
        )

    @app.get("/admin")
    @staff()
    def admin():
        return board()

    @app.get("/pressroom")
    def tour():
        return redirect("/admin" if g.user else "/login", 303)

    @app.get("/")
    def root():
        return redirect("/index.html")

    @app.post("/admin/settings/<key>")
    @staff(True)
    def settings(key):
        defaults = {
            "features": list(FEATURES),
            "films": FILM_ORDER,
            "notice": "",
            "covers": COVERS,
        }
        stations = {
            "features": "flatplan",
            "covers": "flatplan",
            "films": "cinema",
            "notice": "services",
        }
        if key not in defaults:
            abort(404)
        db().execute("BEGIN IMMEDIATE")
        old, version = setting(key, defaults[key])
        v = request.form.get("version", type=int)
        if v != version:
            abort(
                409,
                description="Another editor changed this station. Reload before applying your changes.",
            )
        if key == "features":
            new = request.form.getlist("slot")
            allowed = edition()[1]
            if (
                len(new) != 3
                or len(set(new)) != 3
                or any(k not in allowed for k in new)
            ):
                abort(400, description="Choose three different published stories.")
        elif key == "covers":
            new = []
            records = edition()[1]
            for i, c in enumerate(COVERS):
                slug = value(f"slug{i}", 110)
                if slug not in records:
                    abort(400, description="Select a published cover story.")
                new.append(
                    dict(
                        c,
                        top=value(f"top{i}", 10).upper(),
                        bottom=value(f"bottom{i}", 10).upper(),
                        dek=value(f"dek{i}", 155),
                        slug=slug,
                    )
                )
        elif key == "films":
            new = request.form.getlist("slot")
            if sorted(new) != sorted(FILM_ORDER):
                abort(
                    400, description="Include each film exactly once in the programme."
                )
        else:
            new = value("notice", 450, False)
        db().execute(
            "INSERT OR REPLACE INTO settings VALUES(?,?,?)",
            (key, json.dumps(new), version + 1),
        )
        audit("Updated " + key, "Issue 01")
        db().commit()
        return redirect("/admin?station=" + stations[key] + "&ok=updated#work", 303)

    def draft_for(did):
        r = db().execute("SELECT * FROM drafts WHERE id=?", (did,)).fetchone()
        if not r or not (
            r["owner"] == g.user["id"]
            or (g.user["role"] == "publisher" and r["status"] == "review")
        ):
            abort(404)
        return r

    @app.get("/admin/write")
    @staff()
    def write():
        did = request.args.get("draft", type=int)
        k = request.args.get("story", "")
        d = None
        base = 0
        if did:
            d = draft_for(did)
            record = json.loads(d["data"])
            k = d["slug"]
            base = d["base"]
        elif k:
            r = db().execute("SELECT * FROM stories WHERE slug=?", (k,)).fetchone()
            if not r:
                abort(404)
            record = json.loads(r["data"])
            base = r["revision"]
        else:
            record = dict(
                title="",
                dek="",
                desk="Movement",
                sections=[dict(heading="", paragraphs=[]) for _ in range(3)],
                takeaway="",
            )
        versions = []
        if k and g.user["role"] == "publisher" and not d:
            versions = (
                db()
                .execute(
                    "SELECT revision,archived FROM revisions WHERE slug=? ORDER BY revision DESC",
                    (k,),
                )
                .fetchall()
            )
            requested = request.args.get("revision", type=int)
            if requested:
                old = (
                    db()
                    .execute(
                        "SELECT data FROM revisions WHERE slug=? AND revision=?",
                        (k, requested),
                    )
                    .fetchone()
                )
                if not old:
                    abort(404)
                record = json.loads(old["data"])
        return render_template(
            "write.html",
            record=record,
            draft=d,
            slug=k,
            base=base,
            versions=versions,
            reviews=db()
            .execute(
                "SELECT users.name, note, created FROM review_notes JOIN users ON users.id=reviewer WHERE draft=? ORDER BY review_notes.id DESC",
                (did,),
            )
            .fetchall()
            if d
            else [],
        )

    @app.post("/admin/write")
    @staff()
    def save_proof():
        db().execute("BEGIN IMMEDIATE")
        did = request.form.get("id", type=int)
        d = draft_for(did) if did else None
        action = request.form.get("action")
        publisher = g.user["role"] == "publisher"
        if d and request.form.get("version", type=int) != d["version"]:
            abort(409, description="This proof has changed. Reopen it before saving.")
        if action == "discard":
            if not d or d["owner"] != g.user["id"]:
                abort(403)
            db().execute("DELETE FROM drafts WHERE id=?", (did,))
            audit("Discarded proof", json.loads(d["data"])["title"])
            db().commit()
            return redirect("/admin?ok=discarded#work", 303)
        if action not in ("save", "submit", "publish", "return"):
            abort(400)
        if action in ("publish", "return") and not publisher:
            abort(403)
        if d and d["owner"] != g.user["id"] and action not in ("publish", "return"):
            abort(403)
        if action == "return" and (not d or d["status"] != "review"):
            abort(400)
        if action == "return":
            db().execute(
                "INSERT INTO review_notes(draft,reviewer,note,created) VALUES(?,?,?,?)",
                (did, g.user["id"], value("review_note", 1500), now()),
            )
        title = value("title", 120)
        desk = value("desk", 20)
        if desk not in DESKS:
            abort(400)
        complete = action in ("submit", "publish")
        data = dict(
            title=title,
            desk=desk,
            dek=value("dek", 500, complete),
            sections=[
                dict(
                    heading=value(f"heading{i}", 150, complete),
                    paragraphs=[
                        p.strip()
                        for p in re.split(
                            r"\n\s*\n", value(f"body{i}", 10000, complete)
                        )
                        if p.strip()
                    ],
                )
                for i in range(3)
            ],
            takeaway=value("takeaway", 800, complete),
        )
        slug = d["slug"] if d else value("slug", 110, False)
        base = d["base"] if d else request.form.get("base", 0, type=int)
        if not slug:
            slug = (
                "note-"
                + (re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:65] or "field")
                + "-"
                + secrets.token_hex(3)
            )
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,109}", slug) or (
            slug not in STORIES and not slug.startswith("note-")
        ):
            abort(400)
        if action == "publish":
            live = (
                db()
                .execute("SELECT revision,data FROM stories WHERE slug=?", (slug,))
                .fetchone()
            )
            if (live["revision"] if live else 0) != base:
                abort(
                    409,
                    description="A newer version is live. Start a fresh proof from the current story.",
                )
            if live:
                db().execute(
                    "INSERT INTO revisions VALUES(?,?,?,?)",
                    (slug, live["revision"], live["data"], now()),
                )
            db().execute(
                "INSERT OR REPLACE INTO stories VALUES(?,?,?)",
                (slug, json.dumps(data), base + 1),
            )
            if d:
                db().execute("DELETE FROM drafts WHERE id=?", (did,))
            audit("Published story", title)
            ok = "published"
        else:
            status = "review" if action == "submit" else "draft"
            if d:
                db().execute(
                    "UPDATE drafts SET data=?,status=?,version=version+1,modified=? WHERE id=?",
                    (json.dumps(data), status, now(), did),
                )
            else:
                if (
                    db()
                    .execute(
                        "SELECT count(*) FROM drafts WHERE owner=?", (g.user["id"],)
                    )
                    .fetchone()[0]
                    >= 60
                ):
                    abort(
                        400,
                        description="Your desk holds 60 proofs. Discard an unused proof first.",
                    )
                db().execute(
                    "INSERT INTO drafts(owner,slug,base,version,status,data,modified) VALUES(?,?,?,1,?,?,?)",
                    (g.user["id"], slug, base, status, json.dumps(data), now()),
                )
            ok = {"save": "saved", "submit": "submitted", "return": "returned"}[action]
            audit(
                {
                    "save": "Saved proof",
                    "submit": "Submitted for review",
                    "return": "Returned proof",
                }[action],
                title,
            )
        db().commit()
        return redirect("/admin?ok=" + ok + "#work", 303)

    def send_asset(directory, name):
        if any(part.startswith(".") for part in name.split("/")):
            abort(404)
        return send_from_directory(directory, name)

    @app.get("/assets/<path:name>")
    def assets(name):
        return send_asset(ROOT / "assets", name)

    @app.get("/admin/assets/<path:name>")
    def staff_assets(name):
        return send_asset(Path(__file__).parent / "assets", name)

    @app.get("/<folder>/<path:name>")
    def legacy_asset(folder, name):
        folders = {"CSS": "css", "JavaScript": "js", "Media": "media"}
        if folder == "press-assets":
            return redirect(url_for("staff_assets", name=name), 308)
        if folder not in folders:
            abort(404)
        return redirect(url_for("assets", name=folders[folder] + "/" + name), 308)

    @app.get("/<name>.html")
    def legacy_page(name):
        if name == "index":
            return public(name)
        if name in ("admin", "login", "signup"):
            return redirect("/" + name)
        if name + ".html" not in PAGES and name not in catalog():
            abort(404)
        # Keep old bookmarks, confirmation links and in-flight newsletter forms valid.
        target = url_for("public", name=name)
        if request.query_string:
            target += "?" + request.query_string.decode("latin1")
        return redirect(target, 308)

    @app.get("/pages/<name>.html")
    def public(name):
        if name == "index" and request.path.startswith("/pages/"):
            return redirect("/index.html", 308)
        records, allstories = edition()
        out = name + ".html"
        page = PAGES.get(out)
        if name == "article":
            return comments.article(page, assembler.dispatch_content(), DISPATCH, assembler)
        if name in records:
            r = records[name]
            meta = dict(
                key=name,
                nav="",
                out=out,
                title=r["title"] + " | LifeSyncWell",
                desc=r["dek"],
                css=[],
            )
            return comments.article(meta, story(name, records), r, assembler)
        if not page:
            abort(404)
        if name == "library":
            content = library(allstories)
        elif name == "index":
            content = (
                assembler.read("src/content/home1.html")
                .replace("{{COVER}}", cover_html(setting("covers", COVERS)[0]))
                .replace(
                    "{{SELECTED_READS}}",
                    shelf(setting("features", list(FEATURES))[0], allstories),
                )
                .replace("{{FIELD_KIT}}", teaser())
                .replace("<b>16</b> Stories", f"<b>{len(allstories)}</b> Stories")
            )
        elif name == "home-2":
            content = assembler.read("src/content/home2.html")
            a = content.index('      <button\n        class="filmrow"')
            b = content.index("</button>", content.rindex('class="filmrow"')) + 9
            rows = []
            for i, key in enumerate(setting("films", FILM_ORDER)[0], 1):
                f = FILM_MAP[key]
                rows.append(
                    f'''<button class="filmrow" data-film="{key}" data-name="{f["title"]}"><span class="mono">F / {i:02d}</span><img src="assets/media/{f["image"]}" alt="" loading="lazy"><span><small>{f["desk"]}</small><strong>{f["title"]}</strong></span><i class="ri-play-fill circle" aria-hidden="true"></i></button>'''
                )
            content = content[:a] + "".join(rows) + content[b:]
        elif name == "contact":
            content = assembler.read("src/content/contact.html")
            notice = setting("notice", "")[0]
            if notice:
                content = content.replace(
                    "<h3>Port Harcourt</h3>",
                    "<h3>Port Harcourt</h3><p><strong>Front desk bulletin</strong><br>"
                    + escape(notice)
                    + "</p>",
                )
        else:
            return send_from_directory(ROOT, assembler.public_path(out))
        return assembler.assemble(page, content)

    @app.get("/sitemap.xml")
    def sitemap():
        from flask import Response

        extras = "".join(
            f"<url><loc>https://livesyncwell.com/pages/{k}.html</loc></url>"
            for k in catalog()
            if k not in STORIES
        )
        return Response(
            assembler.read("sitemap.xml").replace("</urlset>", extras + "</urlset>"),
            mimetype="application/xml",
        )

    @app.get("/robots.txt")
    def robots():
        return send_from_directory(ROOT, "robots.txt")

    comments.install(app, staff, throttle)
    mailroom.install(app, staff, throttle, assembler, PAGES["newsletter.html"])
    return app

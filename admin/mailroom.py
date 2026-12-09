"""Double opt-in circulation with a transactional outbox. No addresses in URLs or staff logs."""

import os, re, secrets, smtplib, ssl, threading, logging
from email.message import EmailMessage
from urllib.parse import urlsplit
from flask import current_app, render_template, request, g, redirect, abort
from itsdangerous import URLSafeSerializer, BadSignature
from .store import db, now, session, audit

SCHEMA = """
CREATE TABLE IF NOT EXISTS mail_key(id INTEGER PRIMARY KEY, secret TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS subscribers(id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, confirmed INTEGER);
CREATE TABLE IF NOT EXISTS issues(id INTEGER PRIMARY KEY, subject TEXT NOT NULL, body TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'draft', version INTEGER NOT NULL DEFAULT 1, sent INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS deliveries(id INTEGER PRIMARY KEY, recipient TEXT NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE, issue INTEGER REFERENCES issues(id), state TEXT NOT NULL DEFAULT 'queued', touched INTEGER NOT NULL, UNIQUE(recipient,issue));
CREATE INDEX IF NOT EXISTS mail_pending ON deliveries(state,id);
"""
EXPIRY = 48 * 3600


def config():
    return {
        k: os.environ.get(k, "")
        for k in (
            "NEWSLETTER_URL",
            "SMTP_HOST",
            "SMTP_PORT",
            "SMTP_FROM",
            "SMTP_USER",
            "SMTP_PASSWORD",
            "SMTP_MODE",
        )
    }


def ready():
    c = current_app.config["MAIL"]
    url = urlsplit(c["NEWSLETTER_URL"])
    mode = c["SMTP_MODE"] or "starttls"
    return bool(
        c["SMTP_HOST"]
        and valid_email(c["SMTP_FROM"])
        and (
            not c["SMTP_PORT"]
            or (c["SMTP_PORT"].isdigit() and 0 < int(c["SMTP_PORT"]) < 65536)
        )
        and url.scheme == "https"
        and url.hostname
        and not url.username
        and not url.password
        and not url.query
        and not url.fragment
        and url.path in ("", "/")
        and mode in ("starttls", "ssl")
    )


def valid_email(address):
    return (
        len(address) <= 254
        and re.fullmatch(
            r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+",
            address,
        )
        is not None
    )


def codec(kind):
    secret = db().execute("SELECT secret FROM mail_key WHERE id=1").fetchone()[0]
    return URLSafeSerializer(secret, salt="lsw-newsletter-" + kind)


def clean():
    db().execute(
        "DELETE FROM subscribers WHERE confirmed IS NULL AND created<?",
        (now() - EXPIRY,),
    )
    db().execute(
        "UPDATE deliveries SET state='failed' WHERE state='sending' AND touched<?",
        (now() - 900,),
    )
    db().commit()


def smtp_send(msg):
    c = current_app.config["MAIL"]
    tls = ssl.create_default_context()
    use_ssl = c["SMTP_MODE"] == "ssl"
    port = int(c["SMTP_PORT"] or (465 if use_ssl else 587))
    host = c["SMTP_HOST"]
    with (
        smtplib.SMTP_SSL(host, port, context=tls, timeout=12)
        if use_ssl
        else smtplib.SMTP(host, port, timeout=12)
    ) as smtp:
        if not use_ssl:
            smtp.starttls(context=tls)
        if c["SMTP_USER"]:
            smtp.login(c["SMTP_USER"], c["SMTP_PASSWORD"])
        smtp.send_message(msg)


def deliver_batch(app, maximum=40):
    """Claim one envelope at a time. Unsubscribing deletes outstanding envelopes."""
    with app.app_context():
        clean()
        if not ready():
            return 0
        count = 0
        c = app.config["MAIL"]
        base = c["NEWSLETTER_URL"].rstrip("/")
        for _ in range(maximum):
            db().execute("BEGIN IMMEDIATE")
            row = (
                db()
                .execute(
                    """SELECT d.id,d.recipient,d.issue,s.email,s.confirmed,i.subject,i.body FROM deliveries d JOIN subscribers s ON s.id=d.recipient LEFT JOIN issues i ON i.id=d.issue WHERE d.state='queued' AND ((d.issue IS NULL AND s.confirmed IS NULL) OR (s.confirmed IS NOT NULL AND i.state='released')) ORDER BY d.id LIMIT 1"""
                )
                .fetchone()
            )
            if not row:
                db().commit()
                break
            db().execute(
                "UPDATE deliveries SET state='sending',touched=? WHERE id=?",
                (now(), row["id"]),
            )
            db().commit()
            msg = EmailMessage()
            msg["To"] = row["email"]
            msg["From"] = c["SMTP_FROM"]
            kind = "leave" if row["issue"] else "confirm"
            token = codec(kind).dumps(row["recipient"])
            link = f"{base}/pages/newsletter.html?{kind}={token}"
            if row["issue"]:
                msg["Subject"] = row["subject"]
                msg.set_content(
                    f"The Journal Letter · LifeSyncWell\n\n{row['body']}\n\nYou subscribed to editorial updates. Unsubscribe:\n{link}\n"
                )
            else:
                msg["Subject"] = "Confirm your LifeSyncWell Journal Letter subscription"
                msg.set_content(
                    f"Someone requested The Journal Letter for this address. To subscribe, open the link and choose Confirm subscription within 48 hours:\n\n{link}\n\nIf this was not you, ignore this message. You will not receive issues without confirming."
                )
            try:
                app.config.get("MAIL_TRANSPORT", smtp_send)(msg)
            except (OSError, smtplib.SMTPException):
                db().execute(
                    "UPDATE deliveries SET state='failed',touched=? WHERE id=?",
                    (now(), row["id"]),
                )
                db().commit()
                break
            else:
                db().execute("DELETE FROM deliveries WHERE id=?", (row["id"],))
                if row["issue"]:
                    db().execute(
                        "UPDATE issues SET sent=sent+1 WHERE id=?", (row["issue"],)
                    )
                db().commit()
                count += 1
        return count


def start_worker(app):
    def run():
        while True:
            try:
                deliver_batch(app)
            except Exception:
                logging.exception("Newsletter queue maintenance failed")
            threading.Event().wait(30)

    threading.Thread(target=run, name="newsletter-outbox", daemon=True).start()


def install(app, staff, throttle, assembler, page):
    app.config["MAIL"] = config()
    with app.app_context():
        db().executescript(SCHEMA)
        db().execute(
            "INSERT OR IGNORE INTO mail_key VALUES(1,?)", (secrets.token_hex(32),)
        )
        db().commit()

    def public_form(mode="join", token="", message="", code=200):
        if not g.csrf:
            session()
        form = render_template(
            "letter_form.html", mode=mode, token=token, message=message, online=ready()
        )
        source = assembler.read("src/content/newsletter.html").replace(
            "{{LETTER_FORM}}", form
        )
        return assembler.assemble(page, source), code

    @app.post("/newsletter.html")  # Accept forms opened before the page move.
    @app.route("/pages/newsletter.html", methods=["GET", "POST"])
    def newsletter():
        clean()
        mode = (
            request.form.get("action", "join")
            if request.method == "POST"
            else next((k for k in ("confirm", "leave") if k in request.args), "join")
        )
        if mode in ("confirm", "leave"):
            token = (
                request.form.get("token", "")
                if request.method == "POST"
                else request.args[mode]
            )
            try:
                rid = codec(mode).loads(token) if len(token) < 250 else None
            except BadSignature:
                rid = None
            r = (
                db().execute("SELECT * FROM subscribers WHERE id=?", (rid,)).fetchone()
                if isinstance(rid, str)
                else None
            )
            if not r:
                return public_form(
                    "message",
                    message="This link is no longer active. Request a fresh confirmation to join, or use the unsubscribe link in your most recent issue.",
                )
            if request.method == "GET":
                return public_form(mode, token)
            if mode == "confirm":
                db().execute(
                    "UPDATE subscribers SET confirmed=COALESCE(confirmed,?) WHERE id=?",
                    (now(), rid),
                )
                db().execute(
                    "DELETE FROM deliveries WHERE recipient=? AND issue IS NULL", (rid,)
                )
            else:
                db().execute("DELETE FROM subscribers WHERE id=?", (rid,))
            db().commit()
            return redirect(
                "/pages/newsletter.html?result="
                + ("confirmed" if mode == "confirm" else "removed"),
                303,
            )
        if request.method == "GET":
            msg = {
                "requested": "Request received. If your address needs confirmation, we will send you a link. You are not subscribed until you confirm.",
                "confirmed": "Your subscription is confirmed. The next published letter will arrive by email.",
                "removed": "You are unsubscribed. Your address and any unsent letters have been removed.",
            }.get(request.args.get("result"))
            return public_form("message", message=msg) if msg else public_form()
        if mode != "join":
            return public_form(message="Unknown request.", code=400)
        address = request.form.get("email", "").strip().lower()
        if not valid_email(address) or request.form.get("permission") != "yes":
            return public_form(
                message="Enter a valid email and choose to receive the letter.",
                code=400,
            )
        throttle("letter-ip:" + str(request.remote_addr), 20)
        throttle("letter-address:" + address, 4)
        db().execute("BEGIN IMMEDIATE")
        r = (
            db()
            .execute("SELECT * FROM subscribers WHERE email=?", (address,))
            .fetchone()
        )
        if not r:
            rid = secrets.token_urlsafe(18)
            db().execute(
                "INSERT INTO subscribers VALUES(?,?,?,NULL)", (rid, address, now())
            )
            db().execute(
                "INSERT INTO deliveries(recipient,touched) VALUES(?,?)", (rid, now())
            )
        db().commit()
        return redirect("/pages/newsletter.html?result=requested", 303)

    @app.route("/admin/circulation", methods=["GET", "POST"])
    @staff(True)
    def circulation():
        clean()
        conn = db()
        selected = request.args.get("issue", type=int)
        if request.method == "POST":
            action = request.form.get("action")
            selected = request.form.get("id", type=int)
            conn.execute("BEGIN IMMEDIATE")
            issue = conn.execute(
                "SELECT * FROM issues WHERE id=?", (selected,)
            ).fetchone()
            if selected and (
                not issue or request.form.get("version", type=int) != issue["version"]
            ):
                abort(
                    409, description="This letter changed. Reopen it before continuing."
                )
            if action == "save":
                subject = request.form.get("subject", "").strip()
                body = request.form.get("body", "").strip()
                if (
                    not subject
                    or len(subject) > 150
                    or "\n" in subject
                    or "\r" in subject
                    or not body
                    or len(body) > 18000
                ):
                    abort(
                        400,
                        description="Enter a single-line subject and a letter of up to 18,000 characters.",
                    )
                if issue and issue["state"] != "draft":
                    abort(409)
                if issue:
                    conn.execute(
                        "UPDATE issues SET subject=?,body=?,version=version+1 WHERE id=?",
                        (subject, body, selected),
                    )
                else:
                    selected = conn.execute(
                        "INSERT INTO issues(subject,body,created) VALUES(?,?,?)",
                        (subject, body, now()),
                    ).lastrowid
                audit("Saved newsletter draft", subject)
            elif action == "release" and issue and issue["state"] == "draft":
                if not ready():
                    abort(
                        409,
                        description="Configure the SMTP sender and public HTTPS origin before releasing letters.",
                    )
                recipients = conn.execute(
                    "SELECT id FROM subscribers WHERE confirmed IS NOT NULL"
                ).fetchall()
                if not recipients:
                    abort(
                        409,
                        description="No confirmed subscribers yet. Your draft has been kept.",
                    )
                conn.executemany(
                    "INSERT INTO deliveries(recipient,issue,touched) VALUES(?,?,?)",
                    [(r[0], selected, now()) for r in recipients],
                )
                conn.execute(
                    "UPDATE issues SET state='released',version=version+1 WHERE id=?",
                    (selected,),
                )
                audit("Queued newsletter", issue["subject"])
            elif action == "cancel" and issue and issue["state"] == "released":
                conn.execute(
                    "DELETE FROM deliveries WHERE issue=? AND state!='sending'",
                    (selected,),
                )
                conn.execute(
                    "UPDATE issues SET state='stopped',version=version+1 WHERE id=?",
                    (selected,),
                )
                audit("Stopped unsent letters", issue["subject"])
            elif action == "retry":
                if not ready():
                    abort(409, description="Configure mail delivery first.")
                conn.execute(
                    "UPDATE deliveries SET state='queued' WHERE state='failed' AND (issue IS NULL OR issue IN (SELECT id FROM issues WHERE state='released'))"
                )
                audit("Retried failed newsletter deliveries", "Mail queue")
            elif action == "remove":
                address = request.form.get("email", "").strip().lower()
                if not valid_email(address):
                    abort(400, description="Enter an exact email address.")
                conn.execute("DELETE FROM subscribers WHERE email=?", (address,))
                audit("Processed subscription removal", "Reader request")
            else:
                abort(400, description="That action is not available for this letter.")
            conn.commit()
            return redirect(
                "/admin/circulation?done="
                + action
                + (f"&issue={selected}" if selected else ""),
                303,
            )
        issues = conn.execute("SELECT * FROM issues ORDER BY id DESC").fetchall()
        issue = next((r for r in issues if r["id"] == selected), None)
        totals = dict(
            conn.execute(
                "SELECT state,count(*) FROM deliveries GROUP BY state"
            ).fetchall()
        )
        counts = conn.execute(
            "SELECT count(*),count(confirmed) FROM subscribers"
        ).fetchone()
        return render_template(
            "circulation.html",
            online=ready(),
            issues=issues,
            issue=issue,
            totals=totals,
            pending=counts[0] - counts[1],
            confirmed=counts[1],
            done=request.args.get("done", ""),
        )

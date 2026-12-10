"""End-to-end circulation checks with a captured transport; no real mail is sent."""

import re, secrets, tempfile, unittest
from pathlib import Path
from .app import create_app, PAGES
from .store import connect, digest, now
from .mailroom import deliver_batch, EXPIRY
from tools.check_site import check


class Circulation(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "test.sqlite"
        self.app = create_app(self.path)
        self.c = self.app.test_client()
        self.p = self.app.test_client()
        self.conn = connect(self.path)
        self.addCleanup(self.conn.close)
        self.mail = []
        self.app.config["MAIL"].update(
            SMTP_HOST="relay.example.test",
            SMTP_FROM="editor@example.test",
            NEWSLETTER_URL="https://journal.example.test",
        )
        self.app.config["MAIL_TRANSPORT"] = self.mail.append
        code = secrets.token_urlsafe(23)
        self.conn.execute("INSERT INTO passes VALUES(?,?)", (digest(code), now() + 600))
        self.conn.commit()
        self.p.post(
            "/signup",
            data=dict(
                csrf=self.token(self.p, "/signup"),
                email="publisher@example.test",
                password="Temporary test password!",
                name="Press",
                passcode=code,
            ),
        )

    def token(self, c, path):
        return re.search(r'name="csrf" value="([^"]+)"', c.get(path).text).group(1)

    def join(self, address):
        return self.c.post(
            "/pages/newsletter.html",
            data=dict(
                csrf=self.token(self.c, "/pages/newsletter.html"),
                email=address,
                permission="yes",
            ),
        )

    def act(self, action, **kw):
        return self.p.post(
            "/admin/circulation",
            data=dict(
                csrf=self.token(self.p, "/admin/circulation"), action=action, **kw
            ),
        )

    def link(self, kind):
        return re.search(
            r"https://journal.example.test/pages/newsletter.html\?" + kind + r"=([^\s]+)",
            self.mail[-1].get_content(),
        ).group(1)

    def follow_link(self, kind):
        token = self.link(kind)
        path = f"/pages/newsletter.html?{kind}={token}"
        return self.c.post(
            "/pages/newsletter.html",
            data=dict(csrf=self.token(self.c, path), action=kind, token=token),
        )

    def test_double_optin_and_removal(self):
        self.assertEqual(self.join("reader@example.test").status_code, 303)
        self.join("reader@example.test")
        self.assertEqual(deliver_batch(self.app), 1)
        self.assertEqual(self.mail[0]["To"], "reader@example.test")
        self.assertFalse(
            self.conn.execute("SELECT confirmed FROM subscribers").fetchone()[0]
        )
        self.assertEqual(self.follow_link("confirm").status_code, 303)
        self.join("not-confirmed@example.test")
        self.assertEqual(
            self.act("save", subject="Issue two", body="A new field note.").status_code,
            303,
        )
        self.assertEqual(self.act("release", id=1, version=1).status_code, 303)
        self.assertEqual(self.act("release", id=1, version=1).status_code, 409)
        self.assertEqual(deliver_batch(self.app), 2)
        self.assertEqual(self.mail[-1]["To"], "reader@example.test")
        self.assertEqual(self.mail[-1]["Subject"], "Issue two")
        self.assertIn("A new field note.", self.mail[-1].get_content())
        self.assertEqual(deliver_batch(self.app), 0)
        self.act("save", subject="Issue three", body="Next edition.")
        self.act("release", id=2, version=1)
        self.assertEqual(self.follow_link("leave").status_code, 303)
        self.assertEqual(deliver_batch(self.app), 0)
        self.assertEqual(
            self.conn.execute(
                "SELECT count(*) FROM subscribers WHERE confirmed IS NOT NULL"
            ).fetchone()[0],
            0,
        )

    def test_failure_retry_expiry(self):
        self.app.config["MAIL"]["SMTP_HOST"] = ""
        self.join("paused@example.test")
        self.assertEqual(deliver_batch(self.app), 0)
        self.assertIn("Delivery paused", self.p.get("/admin/circulation").text)
        self.app.config["MAIL"]["SMTP_HOST"] = "test"

        def failed(_):
            raise ConnectionError("test only")

        self.app.config["MAIL_TRANSPORT"] = failed
        self.assertEqual(deliver_batch(self.app), 0)
        self.assertEqual(
            self.conn.execute("SELECT state FROM deliveries").fetchone()[0], "failed"
        )
        self.act("retry")
        self.app.config["MAIL_TRANSPORT"] = self.mail.append
        self.assertEqual(deliver_batch(self.app), 1)
        token = self.link("confirm")
        self.conn.execute("UPDATE subscribers SET created=?", (now() - EXPIRY - 1,))
        self.conn.commit()
        self.assertIn(
            "no longer active", self.c.get("/pages/newsletter.html?confirm=" + token).text
        )

    def test_privacy_and_public_routes(self):
        self.assertEqual(self.c.get("/").location, "/index.html")
        self.assertEqual(self.c.get("/admin/circulation").location, "/login")
        self.assertEqual(
            self.c.post(
                "/pages/newsletter.html", data={"email": "x@example.test"}
            ).status_code,
            403,
        )
        self.assertEqual(self.c.get("/missing").status_code, 404)
        self.assertNotIn('href="/login"', self.c.get("/missing").text)
        docs = {}
        from build import public_path
        for name in map(public_path, PAGES):
            with self.c.get("/" + name) as response:
                self.assertEqual(response.status_code, 200, name)
                docs[name] = response.text
                for marker in ('id="cover-proof"', "assets/css/index-proof.css"):
                    self.assertEqual(marker in docs[name], name == "index.html", name)
        self.assertEqual(check(docs)[1], [])
        self.assertFalse("csrf" in self.c.get("/index.html").text)
        self.assertIn(
            "private, no-store", self.c.get("/pages/newsletter.html").headers["Cache-Control"]
        )
        self.assertEqual(
            self.c.get("/pages/newsletter.html?confirm=invalid").headers["Referrer-Policy"],
            "no-referrer",
        )

    def test_old_public_urls(self):
        self.assertEqual(self.c.head("/index.html").status_code, 200)
        response = self.c.get("/about.html?from=print")
        self.assertEqual((response.status_code, response.location),
                         (308, "/pages/about.html?from=print"))
        self.assertEqual(self.c.get("/newsletter.html?confirm=abc").location,
                         "/pages/newsletter.html?confirm=abc")
        response = self.c.post("/newsletter.html", data={
            "csrf": self.token(self.c, "/pages/newsletter.html"),
            "email": "legacy@example.test", "permission": "yes",
        }, follow_redirects=True)
        self.assertEqual(response.request.path, "/pages/newsletter.html")
        self.assertEqual(response.request.query_string, b"result=requested")

    def test_contributor_and_cancellation(self):
        self.c.post(
            "/signup",
            data=dict(
                csrf=self.token(self.c, "/signup"),
                email="contrib@example.test",
                password="Temporary test password!",
                name="Writer",
            ),
        )
        self.assertEqual(self.c.get("/admin/circulation").status_code, 403)
        self.join("reader@example.test")
        deliver_batch(self.app)
        self.follow_link("confirm")
        self.act("save", subject="Not yet", body="Hold this copy")
        self.act("release", id=1, version=1)
        self.assertEqual(self.act("cancel", id=1, version=2).status_code, 303)
        self.assertEqual(deliver_batch(self.app), 0)
        self.act("remove", email="reader@example.test")
        self.assertEqual(
            self.conn.execute("SELECT count(*) FROM subscribers").fetchone()[0], 0
        )

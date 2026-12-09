"""Run with: python -m unittest pressroom.test_workflow"""

from pathlib import Path
import json, re, secrets, tempfile, unittest
from .app import create_app, COVERS, FILM_ORDER, FEATURES
from .store import connect, digest, now


class Workflow(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / "state.sqlite"
        self.app = create_app(self.path)
        self.client = self.app.test_client()

    def csrf(self, c, route):
        return re.search(
            r'name="csrf" value="([^"]+)"', c.get(route).get_data(as_text=True)
        ).group(1)

    def signup(self, c, who, code=""):
        token = self.csrf(c, "/signup")
        return c.post(
            "/signup",
            data=dict(
                csrf=token,
                email=who + "@example.test",
                name=who,
                password="A long test-only passphrase",
                passcode=code,
            ),
        )

    def publisher(self):
        conn = connect(self.path)
        code = secrets.token_urlsafe(23)
        conn.execute("INSERT INTO passes VALUES(?,?)", (digest(code), now() + 100))
        conn.commit()
        conn.close()
        c = self.app.test_client()
        self.assertEqual(self.signup(c, "operator", code).status_code, 303)
        return c

    def form(self, c):
        values = dict(
            title="QA edition",
            slug="",
            base="0",
            desk="Movement",
            dek="A short introduction.",
            takeaway="Take a note.",
        )
        values.update({f"heading{i}": "Part " + str(i) for i in range(3)})
        values.update({f"body{i}": "A paragraph for the edition." for i in range(3)})
        values["csrf"] = self.csrf(c, "/admin")
        return values

    def test_access_and_session(self):
        c = self.client
        self.assertEqual(c.get("/admin").location, "/login")
        self.assertEqual(c.get("/pressroom").location, "/login")
        self.assertEqual(c.post("/signup").status_code, 403)
        self.assertEqual(self.signup(c, "author").status_code, 303)
        values = self.form(c)
        self.assertEqual(
            c.post("/admin/write", data=dict(values, action="publish")).status_code, 403
        )
        self.assertEqual(
            c.post(
                "/admin/settings/notice",
                data=dict(csrf=values["csrf"], notice="test", version=0),
            ).status_code,
            403,
        )
        self.assertEqual(
            c.post("/logout", data={"csrf": values["csrf"]}).status_code, 303
        )
        self.assertEqual(c.get("/admin").location, "/login")
        login = self.csrf(c, "/login")
        self.assertEqual(
            c.post(
                "/login",
                data=dict(csrf=login, email="author@example.test", password="wrong"),
            ).status_code,
            401,
        )
        self.assertEqual(
            c.post(
                "/login",
                data=dict(
                    csrf=login,
                    email="author@example.test",
                    password="A long test-only passphrase",
                ),
            ).status_code,
            303,
        )

    def test_workflow_and_revision(self):
        a = self.client
        self.signup(a, "author")
        p = self.publisher()
        form = self.form(a)
        self.assertEqual(
            a.post(
                "/admin/write", data=dict(form, action="save", body0="")
            ).status_code,
            303,
        )
        db = connect(self.path)
        self.addCleanup(db.close)
        draft = db.execute("SELECT * FROM drafts").fetchone()
        slug = draft["slug"]
        self.assertEqual(p.get("/admin/write?draft=1").status_code, 404)
        self.assertEqual(a.get("/" + slug + ".html").status_code, 404)
        values = dict(form, id=1, version=1, action="submit")
        self.assertEqual(a.post("/admin/write", data=values).status_code, 303)
        self.assertEqual(p.get("/admin/write?draft=1").status_code, 200)
        self.assertEqual(a.post("/admin/write", data=values).status_code, 409)
        values.update(
            csrf=self.csrf(p, "/admin"),
            action="return",
            version=2,
            review_note="Clarify the field note.",
        )
        self.assertEqual(p.post("/admin/write", data=values).status_code, 303)
        self.assertIn("Clarify the field note.", a.get("/admin/write?draft=1").text)
        self.assertEqual(p.get("/admin/write?draft=1").status_code, 404)
        values.update(csrf=self.csrf(a, "/admin"), action="submit", version=3)
        self.assertEqual(a.post("/admin/write", data=values).status_code, 303)
        values.update(csrf=self.csrf(p, "/admin"), action="publish", version=4)
        self.assertEqual(p.post("/admin/write", data=values).status_code, 303)
        self.assertIn(b"QA edition", a.get("/" + slug + ".html").data)
        self.assertIn(slug.encode(), a.get("/library.html").data)
        values.update(slug=slug, id="", base=1, title="Revised copy")
        self.assertEqual(p.post("/admin/write", data=values).status_code, 303)
        self.assertIn(
            b"QA edition", p.get("/admin/write?story=" + slug + "&revision=1").data
        )
        self.assertIn(b"Revised copy", a.get("/" + slug + ".html").data)
        self.assertEqual(p.post("/admin/write", data=values).status_code, 409)

    def test_settings(self):
        p = self.publisher()
        csrf = self.csrf(p, "/admin")
        data = dict(csrf=csrf, version=0)
        self.assertEqual(
            p.post(
                "/admin/settings/features", data=dict(data, slot=["article"] * 3)
            ).status_code,
            400,
        )
        self.assertEqual(
            p.post(
                "/admin/settings/features",
                data=dict(data, slot=["article", FEATURES[1], FEATURES[2]]),
            ).status_code,
            303,
        )
        self.assertIn(b"The gut\xe2\x80\x93brain exchange.", p.get("/index.html").data)
        self.assertEqual(
            p.post(
                "/admin/settings/films",
                data=dict(data, slot=list(reversed(FILM_ORDER))),
            ).status_code,
            303,
        )
        films = p.get("/home-2.html").text.split('id="film-library"', 1)[1]
        self.assertLess(
            films.index("Health made simple"), films.index("Metabolic flexibility")
        )
        self.assertEqual(
            p.post(
                "/admin/settings/notice", data=dict(data, notice="New desk hours")
            ).status_code,
            303,
        )
        self.assertIn(b"New desk hours", p.get("/contact.html").data)
        self.assertEqual(
            p.post("/admin/settings/notice", data=dict(data, notice="old")).status_code,
            409,
        )
        covers = dict(data)
        covers.update(
            {
                f"{k}{i}": c[k]
                for i, c in enumerate(COVERS)
                for k in ("top", "bottom", "slug", "dek")
            }
        )
        covers["top0"] = "OPEN"
        self.assertEqual(p.post("/admin/settings/covers", data=covers).status_code, 303)
        self.assertIn(b"<span>OPEN</span>", p.get("/index.html").data)

    def test_private_files(self):
        for path in [
            "/pressroom/store.py",
            "/content/stories/gut-health.json",
            "/.git/config",
            "/instance/pressroom.sqlite3",
        ]:
            self.assertEqual(self.client.get(path).status_code, 404)


if __name__ == "__main__":
    unittest.main()

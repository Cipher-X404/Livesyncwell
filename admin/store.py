"""Single-node transactional store. Runtime data never lives in the public tree."""

import hashlib, json, os, secrets, sqlite3, time
from pathlib import Path
from flask import g, current_app

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'contributor');
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id), csrf TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS stories(slug TEXT PRIMARY KEY, data TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS drafts(id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES users(id), slug TEXT NOT NULL, base INTEGER NOT NULL, version INTEGER NOT NULL, status TEXT NOT NULL, data TEXT NOT NULL, modified INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS review_notes(id INTEGER PRIMARY KEY, draft INTEGER NOT NULL REFERENCES drafts(id) ON DELETE CASCADE, reviewer INTEGER NOT NULL REFERENCES users(id), note TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL, version INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS passes(token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS revisions(slug TEXT NOT NULL, revision INTEGER NOT NULL, data TEXT NOT NULL, archived INTEGER NOT NULL, PRIMARY KEY(slug,revision));
CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY, user_id INTEGER, action TEXT NOT NULL, subject TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL, byline TEXT NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, approved INTEGER NOT NULL DEFAULT 0);
CREATE INDEX IF NOT EXISTS comments_thread ON comments(slug, approved, id);
CREATE INDEX IF NOT EXISTS comments_desk ON comments(approved, id);
CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY, n INTEGER NOT NULL, expires INTEGER NOT NULL);
"""


def connect(path):
    db = sqlite3.connect(path, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    return db


def initialize(path, stories):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    fd = os.open(path, os.O_CREAT | os.O_WRONLY, 0o600)
    os.close(fd)
    db = connect(path)
    db.execute("PRAGMA journal_mode=WAL")
    db.executescript(SCHEMA)
    db.executemany(
        "INSERT OR IGNORE INTO stories(slug,data) VALUES(?,?)",
        [(k, json.dumps(v)) for k, v in stories.items()],
    )
    db.commit()
    db.close()


def db():
    if "db" not in g:
        g.db = connect(current_app.config["DATABASE"])
    return g.db


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


def now():
    return int(time.time())


def session(user=None):
    token = secrets.token_urlsafe(32)
    g.token = token
    g.send_cookie = True
    csrf = secrets.token_urlsafe(32)
    db().execute("DELETE FROM sessions WHERE expires<?", (now(),))
    db().execute(
        "INSERT INTO sessions VALUES(?,?,?,?)",
        (digest(token), user, csrf, now() + 8 * 3600),
    )
    db().commit()
    g.csrf = csrf


def audit(action, subject):
    db().execute(
        "INSERT INTO log(user_id,action,subject,created) VALUES(?,?,?,?)",
        (g.user["id"], action, subject, now()),
    )


def catalog():
    return {
        r["slug"]: json.loads(r["data"])
        for r in db().execute("SELECT * FROM stories ORDER BY slug")
    }


def setting(k, default):
    r = db().execute("SELECT * FROM settings WHERE key=?", (k,)).fetchone()
    return (json.loads(r["value"]), r["version"]) if r else (default, 0)

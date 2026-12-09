#!/usr/bin/env python3
"""Audit generated public pages (optionally also the hosted edition via unittest)."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
STAFF = {"admin", "login", "signup", "pressroom", "logout"}


class Links(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.ids = set()
        self.refs = []
        self.duplicates = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        marker = d.get("id")
        if marker:
            if marker in self.ids:
                self.duplicates.append(marker)
            self.ids.add(marker)
        self.refs.extend(
            v for k, v in attrs if k in ("href", "src", "poster", "action") and v
        )


def check(documents):
    docs = {k: Links(v) for k, v in documents.items()}
    errors = []
    count = 0
    for name, page in docs.items():
        errors.extend(f"{name}: duplicate id {k}" for k in page.duplicates)
        if "{{" in documents[name]:
            errors.append(f"{name}: unfilled template")
        for ref in page.refs:
            u = urlsplit(ref)
            if u.scheme or u.netloc:
                continue
            path = unquote(u.path).lstrip("/") or name
            count += 1
            if path.split("/")[0].removesuffix(".html") in STAFF:
                errors.append(f"{name}: public staff link {ref}")
            if path not in docs and not (ROOT / path).is_file():
                errors.append(f"{name}: missing {ref}")
            elif (
                u.fragment
                and path in docs
                and unquote(u.fragment) not in docs[path].ids
            ):
                errors.append(f"{name}: missing anchor {ref}")
    return count, errors


if __name__ == "__main__":
    docs = {p.name: p.read_text() for p in ROOT.glob("*.html")}
    n, errors = check(docs)
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"{len(docs)} public pages, {n} local references checked.")

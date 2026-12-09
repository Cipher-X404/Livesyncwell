#!/usr/bin/env python3
"""Split assets/css/index.css into assets/css/base.css (shared chrome + components)
and assets/css/home1.css (Home 1-only sections). Rule-level split inside @media.
"""
import re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "css", "index.css")
BASE_OUT = os.path.join(ROOT, "assets", "css", "base.css")
HOME1_OUT = os.path.join(ROOT, "assets", "css", "home1.css")

BASE_EXACT = {":root", "*", "html", "body", "a", "button", "img", "main",
              "header", "footer", "section", "article", "figure", "input",
              "textarea", "select", "label", "strong", "em", "ul", "li",
              "h1", "h2", "h3", "h4", "h5", "h6", "p", "span", "i", "svg",
              "video", "picture", "source", "nav", "form", "kbd"}
BASE_CONTAINS = (
    ".navbar", ".nav-item", ".nav-link", ".navbar-", ".logo-", ".logic-board",
    ".insight", ".dropdown", ".search-", ".search ", ".search{", ".search:",
    ".mobile-", ".hamburger", ".progress-bar", ".subscribe",
    ".article-card", ".feature-cta", ".topic-section",
    ".skip-link", ".visually-hidden",
)
HOME1_CONTAINS = (
    ".hero", ".carousel", ".stack", ".s-category", ".s-title", ".s-hidden",
    ".genre", ".latest-articles", ".video-", ".thumb", ".play-glass",
    ".featured-blogs", ".blog-card", ".c-category", ".c-title", ".c-progress",
    ".progress-dot", ".slide-", ".manifesto", ".watchlist", ".stack-wrapper",
    ".stack-content", ".stack-card",
)

def classify(sel: str) -> str:
    parts = [p.strip().lower() for p in re.split(r",(?![^(]*\))", sel)]
    base_votes = home_votes = 0
    for p in parts:
        p0 = re.sub(r"/\*.*?\*/", "", p, flags=re.S).strip()
        if not p0:
            continue
        if any(c in p0 for c in HOME1_CONTAINS):
            home_votes += 1
        if p0 in BASE_EXACT or any(c in p0 for c in BASE_CONTAINS):
            base_votes += 1
    if home_votes > base_votes:
        return "home1"
    if base_votes > 0:
        return "base"
    if re.match(r"^[a-z][a-z0-9-]*(\s|,|$|:|\.|\[)", parts[0]):
        return "base"
    return "home1"

def split_pre(raw_header: str):
    """Split raw text before '{' into leading comments/ws (pre) + selector."""
    pre, rest = "", raw_header
    while True:
        stripped = rest.lstrip()
        if stripped.startswith("/*"):
            end = stripped.find("*/")
            if end == -1:
                break
            pre += rest[:len(rest) - len(stripped)] + stripped[:end + 2]
            rest = stripped[end + 2:]
        else:
            break
    pre += rest[:len(rest) - len(rest.lstrip())] if rest != rest.lstrip() else ""
    # only treat whitespace after comments as pre if selector follows
    ws_match = re.match(r"^(\s*)", rest)
    ws = ws_match.group(1)
    selector = rest[len(ws):]
    if selector.strip():
        return pre, selector
    return raw_header, ""

def parse_blocks(css: str):
    """Yield dicts: {pre, header, body, kind} where kind=block|text.
    'pre' = comments/whitespace directly preceding the selector."""
    i, n, buf = 0, len(css), 0
    while i < n:
        if css[i] == "{":
            raw_header = css[buf:i]
            pre, header = split_pre(raw_header)
            depth, j = 1, i + 1
            while j < n and depth:
                if css[j] == "{": depth += 1
                elif css[j] == "}": depth -= 1
                j += 1
            yield {"kind": "block", "pre": pre, "header": header, "body": css[i+1:j-1]}
            i, buf = j, j
        else:
            i += 1
    if buf < n:
        yield {"kind": "text", "pre": css[buf:], "header": "", "body": ""}

def is_media(hdr):
    h = re.sub(r"/\*.*?\*/", "", hdr, flags=re.S).strip()
    return h.startswith("@media") or h.startswith("@supports")

def media_header(hdr):
    """@media header with comments stripped for classification-free reuse."""
    return hdr

css = open(SRC).read()
base_parts, home_parts = [], []
keyframes = {}
text_acc_pre = ""

for blk in parse_blocks(css):
    if blk["kind"] == "text":
        text_acc_pre += blk["pre"]
        continue
    pre = text_acc_pre + blk["pre"]
    text_acc_pre = ""
    header, body = blk["header"], blk["body"]
    hdr_nc = re.sub(r"/\*.*?\*/", "", header, flags=re.S).strip()

    if hdr_nc.startswith("@keyframes"):
        name = hdr_nc.split()[1]
        keyframes[name] = pre + header + "{" + body + "}"
        continue

    if is_media(header):
        inner_base, inner_home, inner_pre = [], [], ""
        for sub in parse_blocks(body):
            if sub["kind"] == "text":
                inner_pre += sub["pre"]
                continue
            ipre = inner_pre + sub["pre"]
            inner_pre = ""
            target = classify(re.sub(r"/\*.*?\*/", "", sub["header"], flags=re.S))
            piece = ipre + sub["header"] + "{" + sub["body"] + "}"
            (inner_base if target == "base" else inner_home).append(piece)
        if inner_pre.strip():
            (inner_home if not inner_base else inner_base).append(inner_pre)
        if inner_base:
            base_parts.append(pre + header + "{" + "".join(inner_base) + "}")
        if inner_home:
            home_parts.append(pre + header + "{" + "".join(inner_home) + "}")
        continue

    target = classify(hdr_nc)
    block = pre + header + "{" + body + "}"
    (base_parts if target == "base" else home_parts).append(block)

if text_acc_pre.strip():
    home_parts.append(text_acc_pre)

def used_in(parts, name):
    return bool(re.search(r"(?:animation|animation-name)\s*:[^;}]*\b" + re.escape(name) + r"\b", "".join(parts)))

for name, block in keyframes.items():
    (base_parts if used_in(base_parts, name) else home_parts).append(block)

BASE_HEADER = """/* ============================================
   LifeSyncWell - base.css
   Shared chrome: tokens, reset, navbar, search,
   mobile drawer, article-card, feature-cta,
   topic-section (components reused across pages).
   ============================================ */

"""
HOME_HEADER = """/* ============================================
   LifeSyncWell - home1.css
   Home 1 sections only: hero, genre, latest
   articles, video feature, manifesto,
   watchlist, featured blogs.
   ============================================ */

"""
open(BASE_OUT, "w").write(BASE_HEADER + "\n".join(base_parts) + "\n")
open(HOME1_OUT, "w").write(HOME_HEADER + "\n".join(home_parts) + "\n")
print(f"base.css:  {len(base_parts)} blocks, {os.path.getsize(BASE_OUT)} bytes")
print(f"home1.css: {len(home_parts)} blocks, {os.path.getsize(HOME1_OUT)} bytes")
print(f"original:  {os.path.getsize(SRC)} bytes")

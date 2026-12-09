#!/usr/bin/env python3
"""Refresh the bundled A5 PDF after editing cards. Requires desktop Chromium.

    python3 tools/export_field_kit.py /path/to/chromium

Uses the same HTML, illustrations, fonts and print stylesheet as the web edition.
The normal static site build does not need a browser or any extra packages.
"""
from pathlib import Path
import argparse
import subprocess
import tempfile

from fieldkit import CARDS, fieldkit


def export(chromium):
    root = Path(__file__).resolve().parent.parent
    with tempfile.TemporaryDirectory() as work:
        page = Path(work) / 'field-kit.html'
        pdf = Path(work) / 'issue-01.pdf'
        cards = fieldkit()
        for card in CARDS.values():
            route = card['story'] + '.html'
            cards = cards.replace(f'href="{route}"', f'href="https://livesyncwell.com/pages/{route}"')
        styles = ('vendor/fonts/fonts.css', 'editorial.css', 'atlas.css', 'edition.css', 'press.css')
        head = ''.join(f'<link rel="stylesheet" href="assets/css/{name}">' for name in styles)
        page.write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="{root.as_uri()}/"><title>The Field Kit | LifeSyncWell Press</title>{head}</head><body>{cards}</body></html>', encoding='utf-8')
        subprocess.run([chromium, '--headless', '--disable-gpu', '--allow-file-access-from-files',
                        f'--user-data-dir={work}/profile', '--no-pdf-header-footer', '--virtual-time-budget=2000',
                        f'--print-to-pdf={pdf}', page.as_uri()], check=True, timeout=60)
        (root / 'assets/media/field-kit/issue-01.pdf').write_bytes(pdf.read_bytes())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('chromium', help='Chromium executable name or path')
    export(parser.parse_args().chromium)

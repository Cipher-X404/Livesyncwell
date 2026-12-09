"""Render the edition from the same story records for links, search and print pages."""
from pathlib import Path
from html import escape as e
import json
from math import ceil
from fieldkit import BY_DESK, CARDS

BASE = Path(__file__).resolve().parent.parent
ART = {'Movement':'track.jpg', 'Nutrition':'tomatoes.jpg', 'Mindset':'surf.jpg', 'Research':'article-hero.jpg'}
STORIES = {p.stem: json.loads(p.read_text(encoding='utf-8')) for p in sorted((BASE/'src/content/stories').glob('*.json'))}
DISPATCH = dict(desk='Research', title='The gut–brain exchange.', dek='What trials tell us about a two-way conversation.')
ALL = {**STORIES, 'article':DISPATCH}
FEATURES = ('zone-2-cardio','gut-health','sleep-optimization')

def save(key):
    return f'<button class="save-story" data-save="{key}" aria-pressed="false" hidden><i class="ri-bookmark-line" aria-hidden="true"></i> <span>Save story</span></button>'

def reader_bar(text):
    minutes = max(1, ceil(len(text.split()) / 200))
    return f'''<div class="reader-bar wrap"><span class="reading-meta"><i class="ri-time-line" aria-hidden="true"></i> {minutes} min read · <a href="#comments">Reader comments ↓</a></span><div class="reader-actions" hidden><button data-large aria-pressed="false" title="Larger article text"><b aria-hidden="true">Aa</b> Large type</button><button data-paper aria-pressed="false"><i class="ri-moon-line" aria-hidden="true"></i> Night paper</button><button data-print><i class="ri-printer-line" aria-hidden="true"></i> Print</button></div></div>'''

def listings(keys, records=ALL):
    items=[]
    for n,key in enumerate(keys,1):
        s=records[key]; title=e(s['title']); desk=e(s['desk'])
        items.append(f'''<li class="listing" data-desk="{desk}" data-key="{key}"><a href="{key}.html"><span class="folio-num">{n:02d}</span><img src="assets/media/{ART[desk]}" alt="" loading="lazy"><span class="listing-type"><small>{desk} / Feature</small><strong>{title}</strong><span>{e(s['dek'])}</span></span><b aria-hidden="true">↗</b></a></li>''')
    return '<ol class="listing-rows">'+'\n'.join(items)+'</ol>'

def shelf(keys=FEATURES, records=ALL):
    return f'''<section class="reading-room wrap" id="selected-reads"><p class="signal"><b></b>THE EDIT / ISSUE 01</p><div class="shelf-head"><h2>Selected reads<span>.</span></h2><a class="text-route" href="library.html">Browse all {len(records)} stories ↗</a></div>{listings(keys, records)}</section>'''

def library(records=ALL):
    return f'''<main id="main-content" class="library wrap"><p class="signal"><b></b>LSW EDITIONS / STORY ARCHIVE</p><h1>The reading room<span>.</span></h1><p class="library-dek">{len(records)} stories on eating, moving and resting. Find a subject or return to a story you saved.</p><p class="letter-library"><a class="text-route" href="newsletter.html">Get new editions by email ↗</a></p><div class="library-controls" hidden><label>Find a story<input type="search" placeholder="Search titles and subjects…" id="find-story"></label><label>Collection<select id="desk"><option>All stories</option><option>Movement</option><option>Nutrition</option><option>Mindset</option><option>Research</option><option>Saved stories</option></select></label></div><p id="find-status" role="status"></p>{listings(records, records)}</main>'''

def story(key, records=STORIES):
    s=records[key]; desk=s['desk']; kin=[k for k,v in records.items() if v['desk']==desk]; nxt=kin[(kin.index(key)+1)%len(kin)]; blocks=s['sections']; title=e(s['title']); dek=e(s['dek'])
    toc=''.join(f'<a href="#part-{i}">{i:02d} / {e(b["heading"])}</a>' for i,b in enumerate(blocks,1)); prose=''.join(f'<section id="part-{i}"><h2>{e(b["heading"])}</h2>'+''.join('<p>'+e(p)+'</p>' for p in b['paragraphs'])+'</section>' for i,b in enumerate(blocks,1))
    text=' '.join(p for b in blocks for p in [b['heading'],*b['paragraphs']])+' '+s['takeaway']
    kit=BY_DESK[desk]
    return f'''<main id="main-content"><article class="longread"><header class="story-cover wrap"><div><a class="text-route" href="library.html">← Reading room</a><p class="signal"><b></b>{desk.upper()} / FIELD NOTES</p><h1>{title}</h1><p class="story-dek">{dek}</p><div class="story-byline">LifeSyncWell Journal <i>/</i> Issue 01 {save(key)}</div></div><figure><img src="assets/media/{ART[desk]}" alt=""><figcaption>Plate {kin.index(key)+1:02d} / {desk}</figcaption></figure></header>{reader_bar(text)}<div class="story-layout wrap"><aside><strong>IN THIS STORY</strong>{toc}<a href="#field-note">04 / Field note</a></aside><div class="story-prose">{prose}<section class="field-note" id="field-note"><small>TAKE IT INTO THE WEEK</small><h2>Field note.</h2><p>{e(s['takeaway'])}</p><a class="text-route" href="field-kit.html#{kit}">Field card: {CARDS[kit]['title']} ↗</a></section></div></div></article><section class="reading-room wrap"><p class="signal"><b></b>NEXT IN {desk.upper()}</p><div class="shelf-head"><h2>Keep reading<span>.</span></h2><a class="text-route" href="{desk.lower()}.html">{desk} field guide ↗</a></div>{listings([nxt], records)}</section></main>'''

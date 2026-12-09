"""One source for the printable sheets, homepage covers and article cross-links."""

CARDS = {
    'walk': dict(desk='Movement', title='The walk test', story='zone-2-cardio', story_title='At conversation pace',
                 dek='Leave the numbers at home. Use a familiar route to find a pace that feels conversational.',
                 steps=[('Choose a marker', 'Pick a familiar stretch of pavement with somewhere to turn back or rest.'),('Talk as you go','Say a whole sentence out loud. If the words come out in fragments, ease off.'),('Bring one detail back','Note the terrain and how you felt on the return. Compare the experience, not the speed.')], prompt='Which part of the route changed the conversation?'),
    'plate': dict(desk='Nutrition', title='The plate study', story='gut-health', story_title='The variety plate',
                 dek='Start with a meal you know by heart. Look for the part that can change without rewriting dinner.',
                 steps=[('Name the base','Write down a dish that already works on a busy evening.'),('Make one addition','Choose a familiar bean, grain or vegetable that fits the dish, the budget and the cooking time.'),('Ask at the table','Notice flavour and texture. Would you want the addition again next week?')], prompt='What would you keep, and what would you change next time?'),
    'morning': dict(desk='Mindset', title='The waking hour', story='sleep-optimization', story_title='The morning after',
                 dek='Map the first hour after waking. Look for an ordinary cue you can return to on a busy day.',
                 steps=[('Trace the hour','List the first three things you usually do after waking. Leave the ideal routine out of it.'),('Pair a cue','If it fits your schedule, link a moment of daylight to something you already do. Never look directly at the sun.'),('Look for fit','Try it on an ordinary day. Shift work and changing care schedules may call for a different cue.')], prompt='Which cue fits the day you actually have?'),
}
BY_DESK={c['desk']:k for k,c in CARDS.items()}

def cover(key):
    c=CARDS[key]; n=list(CARDS).index(key)+1
    return f'''<div class="folio-card card-{key}"><div class="card-register"><span>LSW / FIELD SERIES</span><b>0{n}</b></div><img src="assets/media/field-kit/{key}.svg" alt="" width="400" height="240"><b class="card-title">{c['title']}.</b><div class="card-foot"><span>{c['desk']}</span><span>ISSUE 01</span></div></div>'''

def teaser():
    cards=''.join(f'<div class="deck-piece" style="--n:{i}">{cover(k)}</div>' for i,k in enumerate(reversed(CARDS)))
    return f'''<section class="kit-teaser"><div class="wrap kit-spread"><div class="kit-copy"><p class="signal"><b></b>LSW PRESS / THE TAKEAWAY</p><h2>Off the <em>page.</em></h2><p>Three illustrated field cards for the kitchen, the pavement and the first hour of your day. Take an exercise out of the journal and into your week.</p><a class="atlas-button" href="field-kit.html">Open the field kit <i class="ri-arrow-right-up-line" aria-hidden="true"></i></a><small>NO SIGN-UP &nbsp; / &nbsp; PRINT EDITION 01</small></div><div class="kit-deck" aria-hidden="true">{cards}</div></div></section>'''

def fieldkit():
    jump=''.join(f'<a href="#{k}">{i:02d} / {c["desk"]} ↓</a>' for i,(k,c) in enumerate(CARDS.items(),1))
    sheets=[]
    for i,(key,c) in enumerate(CARDS.items(),1):
        steps=''.join(f'<li><small>0{j}</small><div><h3>{t}</h3><p>{d}</p></div></li>' for j,(t,d) in enumerate(c['steps'],1))
        sheets.append(f'''<section id="{key}" class="kit-sheet"><div class="sheet-front">{cover(key)}</div><div class="sheet-back"><p class="signal"><b></b>FIELD EXERCISE / 0{i}</p><h2>{c['title']}.</h2><p class="sheet-dek">{c['dek']}</p><ol>{steps}</ol><aside class="sheet-prompt"><small>IN THE MARGIN</small><p>{c['prompt']}</p></aside><a class="text-route" href="{c['story']}.html">Companion read: {c['story_title']} ↗</a></div></section>''')
    return f'''<main class="kit-page wrap" id="main-content"><header class="kit-head"><div><p class="signal"><b></b>LSW PRESS / PRACTICAL EDITIONS</p><h1>The field kit<span>.</span></h1><p>Three cards to print, fold into a notebook or use right here. Pick one practice; leave the others for another day.</p></div><a class="atlas-button" href="assets/media/field-kit/issue-01.pdf" download>Download the kit <i class="ri-download-2-line" aria-hidden="true"></i><small>PDF / 3 sheets</small></a></header><nav class="kit-jump" aria-label="Jump to field card">{jump}</nav>{''.join(sheets)}</main>'''

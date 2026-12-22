#!/usr/bin/env python3
"""Build The Joke Drawer page (jokes.html) from jokes/data/{dad,pickup,dirty}.json.

Usage: python3 scripts/build_jokes.py
Then:  python3 scripts/make_og.py jokes && python3 scripts/set_og.py
           python3 scripts/check_jokes.py

Page logic lives in /js/jokes.js; style in /css/jokes.css.
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "jokes", "data")
OUT = os.path.join(ROOT, "jokes.html")
CATS = ["dad", "pickup", "dirty"]
TAB_NAMES = {"dad": "dad jokes", "pickup": "pickup lines", "dirty": "dirty jokes"}
VER = "3"

ANALYTICS = ('<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>\n'
             '<script defer src="/_vercel/insights/script.js"></script>')


def esc(s):
    return html.escape(str(s), quote=True)


def load_and_check():
    data, errs = {}, []
    counts = {}
    for c in CATS:
        p = os.path.join(DATA_DIR, c + ".json")
        try:
            v = json.load(open(p, encoding="utf-8"))
        except Exception as e:
            raise SystemExit("Cannot read %s: %s" % (p, e))
        if not isinstance(v, list) or not v:
            raise SystemExit("%s must be a non-empty JSON array" % p)
        if not all(isinstance(x, str) and x.strip() for x in v):
            raise SystemExit("%s must contain only non-empty strings" % p)
        if any(x != x.strip() for x in v):
            raise SystemExit("%s has leading/trailing spaces" % p)
        norm = [re.sub(r"[^a-z0-9 ]", "", x.lower()) for x in v]
        if len(norm) != len(set(norm)):
            raise SystemExit("%s has duplicate jokes" % p)
        if any(len(x) > 200 for x in v):
            errs.append("%s has a joke over 200 characters" % c)
        if any(re.search(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]", x) for x in v):
            errs.append("%s has an emoji" % c)
        data[c] = v
        counts[c] = len(v)
    if errs:
        raise SystemExit("Joke data problems:\n  - " + "\n  - ".join(errs))
    return data, counts


PAGE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>The Joke Drawer — {{TOTAL}} Dad Jokes, Pickup Lines &amp; Dirty Jokes | LeonLink</title>
<link rel="canonical" href="https://www.leonlink.net/jokes.html">
<meta name="description" content="The Joke Drawer: {{TOTAL}} jokes — {{DAD}} dad jokes, {{PICKUP}} pickup lines and {{DIRTY}} dirty jokes for grown folks. Search, save, copy, and share any joke as a parchment card. Free, no account.">
<meta name="theme-color" content="#07060a">
<link rel="icon" href="/img/personality/crossroads.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Cinzel+Decorative:wght@700;900&family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Caveat:wght@600;700&family=Permanent+Marker&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/jokes.css?v={{VER}}">
<link rel="stylesheet" href="/css/holiday.css?v=2">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LeonLink">
<meta property="og:title" content="Dad jokes. Dirty jokes. Pickup lines.">
<meta property="og:description" content="{{TOTAL}} jokes in three drawers, each with a share card. Pick one. Make a friend groan.">
<meta property="og:url" content="https://www.leonlink.net/jokes.html">
<meta property="og:image" content="https://www.leonlink.net/img/og/jokes.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Dad jokes. Dirty jokes. Pickup lines.">
<meta name="twitter:description" content="{{TOTAL}} jokes in three drawers, each with a share card. Pick one. Make a friend groan.">
<meta name="twitter:image" content="https://www.leonlink.net/img/og/jokes.jpg">
{{ANALYTICS}}
</head>
<body>
<header class="jk-top"><div class="jk-top-in">
  <a class="jk-logo" href="/">LEON<b>LINK</b></a>
  <nav aria-label="Site">
    <a href="/">The Square</a>
    <a href="/lobby/">Play</a>
    <a href="/quizzes/">Know Thyself</a>
    <a href="/blog.html">Read</a>
    <a class="on" aria-current="page" href="/jokes.html">Joke Drawer</a>
  </nav>
</div></header>
<main class="jk-wrap">
  <section class="jk-hero">
    <p class="jk-kicker">LeonLink · Read</p>
    <h1>The Joke Drawer</h1>
    <p class="jk-lede">Dad jokes for the porch. Pickup lines for the brave. A dirty drawer clearly marked 18+. {{TOTAL}} jokes. Pick one. Make a friend groan.</p>
    <div class="jk-stats">
      <span><b>{{DAD}}</b> dad jokes</span>
      <span><b>{{PICKUP}}</b> pickup lines</span>
      <span><b>{{DIRTY}}</b> dirty · 18+</span>
      <span>Free. No account.</span>
    </div>
  </section>

  <section class="jk-picker" id="jk-picker" aria-label="Pick a kind of joke">
    <p class="jk-picker-label">Pick your kind</p>
    <div class="jk-tabs" role="tablist" aria-label="Joke drawers">
      <button type="button" role="tab" data-t="dad" class="on" aria-selected="true">Dad jokes <span class="jk-n" data-n="dad">{{DAD}}</span></button>
      <button type="button" role="tab" data-t="pickup" aria-selected="false">Pickup lines <span class="jk-n" data-n="pickup">{{PICKUP}}</span></button>
      <button type="button" role="tab" data-t="dirty" aria-selected="false">Dirty · 18+ <span class="jk-n" data-n="dirty">{{DIRTY}}</span></button>
      <button type="button" role="tab" data-t="fav" aria-selected="false">Saved <span class="jk-n" data-n="fav">0</span></button>
    </div>
  </section>

  <section class="jk-featured" aria-label="Joke of the day">
    <div class="jk-feat-head">
      <p class="jk-kicker">Joke of the day · <span id="jk-feat-date"></span></p>
      <span class="jk-chip" id="jk-feat-cat">Dad joke</span>
    </div>
    <div class="jk-paper jk-big-paper" id="jk-feat-paper"><p id="jk-feat-text"></p></div>
    <div id="jk-feat-acts"></div>
  </section>

  <div class="jk-how">
    <span><b>Share card</b> turns any joke into a parchment picture for X, WhatsApp or the group chat.</span>
    <span><b>Tap Lol or Groan</b> to mark the ones that land.</span>
    <span><b>Save</b> keeps your favorites in this drawer.</span>
  </div>

  <section class="jk-drawer" id="jk-drawer" aria-label="The drawer">
    <div class="jk-tools">
      <div class="jk-q-wrap">
        <input id="jk-q" type="search" placeholder="Search jokes… try: coffee, moon, pizza" aria-label="Search jokes" autocomplete="off">
      </div>
      <button type="button" id="jk-random">Deal me one</button>
    </div>
    <div class="jk-gate" id="jk-gate" hidden>
      <h2>Adults only past this point</h2>
      <p>Dirty jokes, innuendo, grown-folks humor. If that is not your drawer, the dad jokes are right over there and they are merciless.</p>
      <button type="button" class="jk-btn jk-gold" id="jk-adult">I'm 18+ — open the drawer</button>
      <button type="button" class="jk-btn jk-quiet" id="jk-leave">Take me back to the clean drawers</button>
    </div>
    <p class="jk-count" id="jk-count" aria-live="polite"></p>
    <div class="jk-list" id="jk-list"></div>
    <p class="jk-empty" id="jk-empty" hidden></p>
    <button type="button" class="jk-btn jk-quiet" id="jk-more" hidden>Show 30 more</button>
  </section>

  <p class="jk-note"><b>New jokes get added.</b> Got one that lands? Send it to <a href="mailto:info@leonlink.net?subject=Joke%20for%20the%20drawer">info@leonlink.net</a>. If it makes us groan in a good way, it goes in the drawer. The dirty drawer is 18+ and clearly marked; the rest is safe for the group chat.</p>

  <noscript>
    <div class="jk-noscript">
      <p><b>A taste of the dad drawer:</b></p>
      <ul>{{NOSCRIPT}}</ul>
      <p>Turn on JavaScript to search all {{TOTAL}} jokes, save favorites and make share cards.</p>
    </div>
  </noscript>
</main>

<footer class="jk-foot"><div class="jk-foot-in">
  <span class="sig">&mdash; Leon</span>
  <nav aria-label="Footer">
    <a href="/">The Square</a>
    <a href="/blog.html">Read</a>
    <a href="/visiting-room.html">The Visiting Room</a>
    <a href="/games.html">Games</a>
    <a href="mailto:info@leonlink.net">info@leonlink.net</a>
  </nav>
</div></footer>

<div class="jk-modal" id="jk-modal" hidden>
  <div class="jk-modal-back" data-close></div>
  <div class="jk-modal-card" role="dialog" aria-modal="true" aria-labelledby="jk-modal-kicker">
    <button type="button" class="jk-x" id="jk-close" aria-label="Close">&times;</button>
    <p class="jk-kicker" id="jk-modal-kicker"></p>
    <div class="jk-paper jk-modal-paper" id="jk-modal-paper"></div>
    <div id="jk-modal-acts"></div>
    <button type="button" class="jk-btn jk-gold" id="jk-again">Deal another</button>
    <p class="jk-again-note" id="jk-sent-note" hidden>Somebody thought of you. Send one back with <b>Share card</b> or <b>Copy</b>. <a href="/jokes.html" id="jk-drawer-link" style="color:var(--gold2)">Open the whole drawer</a>.</p>
  </div>
</div>

<script>window.JOKES = {{JOKES_JSON}};</script>
<script src="/js/jokes.js?v={{VER}}" defer></script>
<script src="/js/holiday.js?v=2" defer></script>
</body>
</html>
"""


def fill(tpl, **kw):
    out = tpl
    for k, v in kw.items():
        out = out.replace("{{" + k + "}}", str(v))
    return out


def main():
    data, counts = load_and_check()
    total = sum(counts.values())
    js = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    samples = "".join("<li>%s</li>" % esc(x) for x in data["dad"][:6])
    page = fill(
        PAGE,
        TOTAL=total, DAD=counts["dad"], PICKUP=counts["pickup"], DIRTY=counts["dirty"],
        ANALYTICS=ANALYTICS, VER=VER, JOKES_JSON=js, NOSCRIPT=samples,
    )
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(page)
    print("wrote jokes.html: %d jokes (dad %d, pickup %d, dirty %d), %d KB"
          % (total, counts["dad"], counts["pickup"], counts["dirty"], round(len(page.encode("utf-8")) / 1024)))


if __name__ == "__main__":
    main()

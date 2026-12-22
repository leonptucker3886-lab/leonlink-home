#!/usr/bin/env python3
"""Build quotes.html from quotes/data/quotes.json.
Run: python3 scripts/build_quotes.py
Custom art: python3 scripts/make_quote_art.py (writes img/quotes/<slug>.jpg)."""
import html
import json
import os
from urllib.parse import quote as urlq

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "quotes/data/quotes.json")
OUT = os.path.join(ROOT, "quotes.html")
CANON = "https://www.leonlink.net/quotes.html"


def esc(s):
    return html.escape(str(s), quote=True)


def x_href(q, name):
    txt = "“" + q["text"] + "” — " + name
    return "https://twitter.com/intent/tweet?text=" + urlq(txt, safe="") + "&url=" + urlq(CANON + "?q=" + q["id"], safe="")


def wa_href(q, name):
    txt = "“" + q["text"] + "”\n— " + name + "\n" + CANON + "?q=" + q["id"]
    return "https://wa.me/?text=" + urlq(txt, safe="")


def fb_href(q):
    return "https://www.facebook.com/sharer/sharer.php?u=" + urlq(CANON + "?q=" + q["id"], safe="")


def main():
    data = json.load(open(DATA, encoding="utf-8"))
    sections = data["sections"]
    people = data["people"]
    quotes = data["quotes"]
    sec_name = {s["id"]: s["name"] for s in sections}
    sec_quotes = {s["id"]: [q for q in quotes if q["cat"] == s["id"]] for s in sections}
    total = len(quotes)
    n_people = len(people)
    n_sec = len(sections)

    # build sections html
    sec_html = []
    for i, s in enumerate(sections):
        sid = s["id"]
        cards = []
        for q in sec_quotes[sid]:
            p = people[q["who"]]
            name = p["name"]
            note = ('\n          <p class="q-note">' + esc(q["note"]) + "</p>") if q.get("note") else ""
            cards.append(f'''        <article class="q-card" id="q-{esc(q["id"])}" data-cat="{esc(sid)}" data-label="{esc(s["name"])}" data-text="{esc(q["text"])}" data-author="{esc(name)}" data-role="{esc(p["role"])}" data-source="{esc(q["source"])}" data-art="/img/quotes/{esc(q["who"])}.jpg" data-mono="{esc(p["mono"])}">
          <div class="q-cardhead">
            <img class="q-ava" src="/img/quotes/{esc(q["who"])}.jpg" width="84" height="113" alt="Painted card art for {esc(name)}" loading="lazy" decoding="async">
            <div class="q-who">
              <span class="q-tag">{esc(s["name"])}</span>
              <b class="q-name">{esc(name)}</b>
              <span class="q-role">{esc(p["role"])}</span>
            </div>
          </div>
          <blockquote><p>{esc(q["text"])}</p></blockquote>
          <p class="q-source">{esc(q["source"])}</p>{note}
          <div class="q-actions">
            <a class="q-pill" target="_blank" rel="noopener" data-act="x" href="{esc(x_href(q, name))}">X</a>
            <a class="q-pill" target="_blank" rel="noopener" data-act="wa" href="{esc(wa_href(q, name))}">WhatsApp</a>
            <a class="q-pill" target="_blank" rel="noopener" data-act="fb" href="{esc(fb_href(q))}">Facebook</a>
          </div>
        </article>''')
        sec_html.append(f'''
    <section class="q-section" id="{esc(sid)}" data-cat="{esc(sid)}" data-label="{esc(s["name"])}" aria-labelledby="{esc(sid)}-title">
      <header class="q-sec-head">
        <p class="q-kicker">Type {i + 1} of {n_sec} &middot; {len({q["who"] for q in sec_quotes[sid]})} people</p>
        <h2 id="{esc(sid)}-title">{esc(s["name"])}</h2>
        <p>{esc(s["blurb"])}</p>
      </header>
      <div class="q-grid">

{os.linesep.join(cards)}

      </div>
    </section>''')

    filters = [f'      <a class="q-filter" href="#collection" data-filter="all" aria-current="true">All <span>{total}</span></a>']
    for s in sections:
        filters.append(f'      <a class="q-filter" href="#{esc(s["id"])}" data-filter="{esc(s["id"])}">{esc(s["name"])} <span>{len(sec_quotes[s["id"]])}</span></a>')

    desc = (f"{total} sharp quotes from {n_people} people — military leaders, politicians, rulers, scientists, founders, "
            f"writers, athletes and artists. Every quote has its own painted card you can share. Including a quote is not agreement.")
    og_title = "Quotes from the people who shaped history."
    og_desc = f"{total} sharp quotes. {n_people} people. Eight types. Painted cards and share cards for every one."
    ld = json.dumps({
        "@context": "https://schema.org", "@type": "CollectionPage",
        "name": "The Human Condition — quotes by type of person — LeonLink",
        "description": desc, "url": CANON,
        "image": "https://www.leonlink.net/img/quotes-night.jpg",
        "isPartOf": {"@type": "WebSite", "name": "LeonLink", "url": "https://www.leonlink.net/"},
        "publisher": {"@type": "Organization", "name": "LeonLink", "url": "https://www.leonlink.net/"},
    }, ensure_ascii=False)

    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>The Human Condition — Quotes by Type of Person | LeonLink</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{CANON}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LeonLink">
<meta property="og:url" content="{CANON}">
<meta property="og:title" content="{esc(og_title)}">
<meta property="og:description" content="{esc(og_desc)}">
<meta property="og:image" content="https://www.leonlink.net/img/og/quotes.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(og_title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(og_title)}">
<meta name="twitter:description" content="{esc(og_desc)}">
<meta name="twitter:image" content="https://www.leonlink.net/img/og/quotes.jpg">
<meta name="twitter:image:alt" content="{esc(og_title)}">
<meta name="theme-color" content="#0a0f16">
<link rel="icon" href="/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Permanent+Marker&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/leon-style.css?v=1">
<link rel="stylesheet" href="/css/quotes.css?v=4">
<link rel="stylesheet" href="/css/holiday.css?v=2">
<script src="/js/holiday.js?v=2" defer></script>
<script type="application/ld+json">{ld}</script>
<script>window.va=window.va||function(){{(window.vaq=window.vaq||[]).push(arguments);}};</script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body class="quotes-page">

<header class="ll-nav">
  <div class="ll-in">
    <a class="ll-logo" href="/">LEON<b>LINK</b></a>
    <input type="checkbox" id="llnt">
    <label class="ll-burger" for="llnt" aria-label="Menu">&#9776;</label>
    <ul><li><a href="/" style="color:#e8a33d;font-weight:800">The Square</a></li><li><a href="/software.html">Work</a></li><li><a href="/lobby/">Play</a></li><li><a href="/quizzes/">Know Thyself</a></li><li><a href="/scenario-survival/">Survive</a></li><li><a href="/blog.html">Read</a></li><li><a href="/news/">News</a></li><li><a href="/all-pages.html">All pages</a></li><li><a class="ll-si" href="/account.html">Sign in</a></li></ul>
  </div>
</header>

<main>
<section class="q-hero" aria-labelledby="page-title">
  <img class="q-hero-bg" src="/img/quotes-night.jpg" alt="Watercolor night scene: an old stone archway, lantern-lit shops and an open book beside a candle" fetchpriority="high" decoding="async">
  <div class="q-hero-in">
    <p class="q-kicker">LeonLink &middot; The Human Condition</p>
    <h1 id="page-title">The Human Condition</h1>
    <p class="line">Generals. Tyrants. Scientists. Kings.</p>
    <p class="sub">{total} sharp quotes from {n_people} people. Sorted by what they did. Every quote has its own painted card — share one.</p>
    <div class="q-stats" aria-label="Collection size">
      <span class="q-stat"><b>{total}</b> quotes</span>
      <span class="q-stat"><b>{n_people}</b> people</span>
      <span class="q-stat"><b>{n_sec}</b> types</span>
    </div>
    <div class="q-cta">
      <a class="q-btn primary" href="#collection">Read the quotes</a>
      <a class="q-btn ghost" href="#collection" id="random-quote">Deal a quote</a>
    </div>
  </div>
</section>

<section class="q-note" aria-labelledby="disclaimer-title">
  <div class="q-wrap">
    <div class="q-disclaimer">
      <p class="q-kicker">Before you read</p>
      <h2 id="disclaimer-title">LeonLink collects these quotes. That is not agreement.</h2>
      <p><strong>Some people here are heroes. Some are tyrants. A few are both.</strong> They sit side by side on purpose: the record includes all of them. Every quote names its source. Lines that are attributed, reported or remembered say so.</p>
    </div>
  </div>
</section>

<section id="collection" aria-labelledby="collection-title">
  <div class="q-wrap">
    <div class="q-head">
      <p class="q-kicker">The collection</p>
      <h2 id="collection-title">Eight kinds of people</h2>
      <p>Pick a type, or read them all. Each card carries a painted emblem for its speaker.</p>
    </div>

    <nav class="q-filters" aria-label="Filter quotes by type of person">
{os.linesep.join(filters)}
    </nav>
    <p class="q-count" id="quote-count">Showing all {total} quotes.</p>
{os.linesep.join(sec_html)}

  </div>
</section>
</main>

<footer class="q-footer">
  <div class="q-wrap">
    <div><span class="sig">&mdash; Leon</span><br>
      &copy; LeonLink &middot; <a href="mailto:info@leonlink.net">info@leonlink.net</a></div>
    <nav aria-label="Site">
      <a href="/">The Square</a>
      <a href="/quotes.html">Quotes</a>
      <a href="/blog.html">Blog</a>
      <a href="/lobby/">Play</a>
      <a href="/software.html">Software</a>
      <a href="/all-pages.html">All pages</a>
      <a href="/terms.html">Terms</a>
    </nav>
  </div>
</footer>

<dialog class="q-dialog" id="share-dialog" aria-labelledby="share-title">
  <div class="q-dialog-in">
    <div class="q-dialog-top">
      <div>
        <p class="q-dialog-kicker" id="share-kicker">Custom quote card</p>
        <h2 id="share-title">Share this quote</h2>
      </div>
      <button type="button" class="q-x" id="share-close" aria-label="Close share card">&times;</button>
    </div>
    <div class="q-previewwrap">
      <p class="q-preview-loading" id="share-loading">Building card…</p>
      <img class="q-preview" id="share-preview" alt="Quote card preview" width="1080" height="1350" hidden>
    </div>
    <div class="q-dialog-actions">
      <button type="button" class="q-btn primary wide" id="share-native" disabled>Share card</button>
      <button type="button" class="q-btn" id="share-download" disabled>Download PNG</button>
      <button type="button" class="q-btn" id="share-copy" disabled>Copy quote</button>
    </div>
    <div class="q-dialog-links">
      <a class="q-btn q-sm" id="share-x" target="_blank" rel="noopener">Share on X</a>
      <a class="q-btn q-sm" id="share-fb" target="_blank" rel="noopener">Facebook</a>
      <a class="q-btn q-sm" id="share-wa" target="_blank" rel="noopener">WhatsApp</a>
      <button type="button" class="q-btn q-sm" id="share-again">Deal another quote</button>
    </div>
    <p class="q-hint">The card carries the painted art, the quote, the speaker, the source and the LeonLink mark. Sharing sends the image where your phone allows it.</p>
    <p class="q-status" id="share-status" role="status" aria-live="polite"></p>
  </div>
</dialog>
<p id="q-live" class="sr-only" role="status" aria-live="polite"></p>

<script src="/js/quotes.js?v=4" defer></script>
</body>
</html>
'''
    open(OUT, "w", encoding="utf-8").write(page)
    print(f"Built {os.path.relpath(OUT, ROOT)}: {total} quotes, {n_people} people, {n_sec} sections, {len(page) // 1024} KB")


if __name__ == "__main__":
    main()

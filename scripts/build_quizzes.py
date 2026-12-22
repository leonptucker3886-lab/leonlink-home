#!/usr/bin/env python3
"""Build the LeonLink quiz pages and the Know Thyself hub.

Reads quizzes/data/<slug>.json (+ SCHEMA.md), validates it, and writes:
  quizzes/<slug>.html   (spirit-animal, aura-color, dog-type, toxic-trait)
  quizzes/index.html    (hub of new quizzes + existing Know Thyself links)

Run:  python3 scripts/build_quizzes.py
Then: python3 scripts/make_og.py quizzes quiz-spirit-animal quiz-aura-color quiz-dog-type quiz-toxic-trait
      python3 scripts/set_og.py
           python3 scripts/check_quizzes.py
"""
import html
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUIZ_DIR = os.path.join(ROOT, "quizzes")
DATA_DIR = os.path.join(QUIZ_DIR, "data")
BASE = "https://www.leonlink.net"
VER = "2"

ANALYTICS = ('<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>\n'
             '<script defer src="/_vercel/insights/script.js"></script>')

# per-quiz presentation choices (hero art on the intro, hub card art + short blurb)
CFG = {
    "spirit-animal": dict(hero="wolf.jpg", hub_art="wolf.jpg", hub_tag="Spirit animal",
                          hub_desc="Twelve quick choices and the cards name the creature that walks beside you."),
    "aura-color": dict(hero="blue.jpg", hub_art="violet.jpg", hub_tag="Aura color",
                       hub_desc="It's the mood you leave in a room. The cards name the color you're wearing."),
    "dog-type": dict(hero="pitbull.jpg", hub_art="golden.jpg", hub_tag="Dog type",
                     hub_desc="Doorbells, mud, favorite people. The pack tells you which dog you've been all along."),
    "toxic-trait": dict(hero="ghost.jpg", hub_art="ghost.jpg", hub_tag="Toxic trait",
                        hub_desc="First answer, be honest. The mirror shows what your friends already know."),
}
ORDER = ["spirit-animal", "aura-color", "dog-type", "toxic-trait"]

MORE_MIRRORS = [
    ("/games/personality-test.html", "After Dark: Personality Test — 16-type code and painted card"),
    ("/games/tarots-plus.html", "Tarots+ — ask the cards"),
    ("/relationship-formula.html", "The Relationship Formula"),
    ("/games/the-loop.html", "The Loop"),
]


def esc(s):
    return html.escape(str(s), quote=True)


def make_desc(d):
    tail = " Free quiz, no account, about two minutes."
    lede = d["lede"]
    room = 160 - len(tail)
    if len(lede) > room:
        lede = lede[:room - 1].rsplit(" ", 1)[0].rstrip(",;:.") + "…"
    return lede + tail


def validate(d, slug):
    errs = []
    if d.get("slug") != slug:
        errs.append("slug field mismatch")
    for k in ("quizName", "kicker", "cardKicker", "h1", "lede", "time", "disclaimer", "startLabel",
              "resultsLabel", "allResultsLabel", "shareQuestion", "shareTitle", "shareUrl",
              "shareTextPrefix", "results", "questions"):
        if not d.get(k):
            errs.append("missing field " + k)
    ids = [r.get("id") for r in d.get("results", [])]
    if len(ids) != len(set(ids)):
        errs.append("duplicate result ids")
    for r in d.get("results", []):
        for k in ("id", "name", "tagline", "art", "blurb", "gift", "shadow", "people", "next"):
            if not r.get(k):
                errs.append("result %s missing %s" % (r.get("id"), k))
        for k in ("runsWith", "clashesWith"):
            for x in r.get(k, []):
                if x not in ids:
                    errs.append("result %s %s -> unknown %s" % (r.get("id"), k, x))
            if r.get("id") in r.get(k, []):
                errs.append("result %s %s includes itself" % (r.get("id"), k))
        art = os.path.join(ROOT, "img/quizzes", slug, r.get("art", ""))
        if not os.path.isfile(art):
            errs.append("missing art " + art)
    qs = d.get("questions", [])
    if len(qs) != 12:
        errs.append("expected 12 questions, got %d" % len(qs))
    for i, q in enumerate(qs):
        opts = q.get("options", [])
        if not q.get("q") or len(opts) != 4:
            errs.append("question %d must have text and 4 options" % (i + 1))
        for o in opts:
            if not o.get("t"):
                errs.append("question %d has empty option" % (i + 1))
            for k in (o.get("w") or {}):
                if k not in ids:
                    errs.append("question %d weight -> unknown result %s" % (i + 1, k))
    if d.get("shareUrl") != BASE + "/quizzes/" + slug + ".html":
        errs.append("shareUrl should be %s/quizzes/%s.html" % (BASE, slug))
    if errs:
        raise SystemExit("Quiz data error in %s.json:\n  - %s" % (slug, "\n  - ".join(errs)))


def card_html(r, slug):
    art = "/img/quizzes/%s/%s" % (slug, r["art"])
    return ('<button class="q-cardbtn" data-res="%s" type="button"><img loading="lazy" src="%s" alt="Painted card: %s">'
            '<div><b>%s</b><span>%s</span></div></button>') % (
        esc(r["id"]), esc(art), esc(r["name"]), esc(r["name"]), esc(r["tagline"]))


PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{{TITLE}}</title>
<link rel="canonical" href="{{CANONICAL}}">
<meta name="description" content="{{DESC}}">
<meta name="theme-color" content="#07060a">
<link rel="icon" href="/img/personality/crossroads.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Cinzel+Decorative:wght@700;900&family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Caveat:wght@600;700&family=Permanent+Marker&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/quizzes/quiz.css?v={{VER}}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LeonLink">
<meta property="og:title" content="{{OGTITLE}}">
<meta property="og:description" content="{{DESC}}">
<meta property="og:url" content="{{CANONICAL}}">
<meta property="og:image" content="https://www.leonlink.net/img/og/{{OGSLUG}}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{{OGTITLE}}">
<meta name="twitter:description" content="{{DESC}}">
<meta name="twitter:image" content="https://www.leonlink.net/img/og/{{OGSLUG}}.jpg">
{{ANALYTICS}}
</head>
<body>
<header class="q-top"><div class="q-top-in">
  <a class="q-logo" href="/">LEON<b>LINK</b></a>
  <nav aria-label="Site"><a href="/">The Square</a><a href="/lobby/">Play</a><a href="/quizzes/">All tests</a><a href="/games/personality-test.html">After Dark</a><a href="/blog.html">Read</a></nav>
</div></header>
<main class="q-wrap">
  <section class="q-screen on" id="q-intro">
    <div class="q-intro-grid">
      <div class="q-intro-copy">
        <p class="q-kicker">{{KICKER}}</p>
        <h1>{{H1}}</h1>
        <p class="q-lede">{{LEDE}}</p>
        <p class="q-time">{{TIME}}</p>
        <button class="q-btn" id="q-start" type="button">{{START}}</button>
        <div id="q-friend-banner"></div>
        <div class="q-row">
          <button class="q-ghost" id="q-peek" type="button">{{ALL_LABEL}}</button>
          <button class="q-ghost" id="q-last" type="button" hidden></button>
        </div>
        <p class="q-small">Free. No account, no ads. Answers stay on this device.</p>
        <p class="q-fine">{{DISCLAIMER}}</p>
      </div>
      <figure class="q-hero-art">
        <img src="{{HERO_ART}}" alt="{{HERO_ALT}}" width="880" height="1184">
        <figcaption>{{QUIZ_NAME}} · LeonLink</figcaption>
      </figure>
    </div>
    <section class="q-cards-static" id="q-preview" aria-label="{{RESULTS_LABEL}}">
      <h2>{{RESULTS_LABEL}}</h2>
      <p class="q-small">Everybody lands on one. Tap a card to read it straight.</p>
      <div class="q-grid" id="q-preview-grid">{{CARDS}}</div>
      <div id="q-preview-detail"></div>
    </section>
  </section>

  <section class="q-screen" id="q-quiz" aria-live="polite">
    <div class="q-card">
      <div class="q-meta" id="q-meta"></div>
      <div class="q-bar"><i id="q-bar-fill"></i></div>
      <p class="q-qtext" id="q-text"></p>
      <div id="q-choices"></div>
      <button class="q-ghost" id="q-back" type="button">&larr; Back</button>
    </div>
    <p class="q-small" style="text-align:center">Answer first. Think later.</p>
  </section>

  <section class="q-screen" id="q-result" aria-live="polite">
    <div id="q-result-box"></div>
  </section>

  <section class="q-screen" id="q-all" aria-label="{{RESULTS_LABEL}}">
    <div class="q-all-head">
      <button class="q-ghost" id="q-all-back" type="button">&larr; Back</button>
      <h2>{{RESULTS_LABEL}}</h2>
      <p class="q-small">Tap a card to read it straight.</p>
    </div>
    <div class="q-grid" id="q-all-grid"></div>
    <div class="q-all-detail" id="q-all-detail"></div>
  </section>
</main>
<footer class="q-foot"><div class="q-foot-in">
  <span class="sig">&mdash; Leon</span>
  <nav aria-label="Footer"><a href="/quizzes/">All quizzes &amp; tests</a><a href="/">The Square</a><a href="/games/personality-test.html">After Dark</a><a href="mailto:info@leonlink.net">info@leonlink.net</a></nav>
</div></footer>
<script>window.QUIZ = {{QUIZ_JSON}};</script>
<script src="/quizzes/quiz.js?v={{VER}}" defer></script>
</body>
</html>
"""


def fill(tpl, **kw):
    out = tpl
    for k, v in kw.items():
        out = out.replace("{{" + k + "}}", str(v))
    return out


def build_quiz(slug, d, cfg):
    validate(d, slug)
    d2 = dict(d)
    d2["artDir"] = "/img/quizzes/%s/" % slug
    data_js = json.dumps(d2, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    og_slug = "quiz-" + slug
    canonical = BASE + "/quizzes/" + slug + ".html"
    og_title = d["h1"] + " — Free Quiz | LeonLink"
    page = fill(
        PAGE,
        TITLE=esc(d["shareTitle"]),
        CANONICAL=esc(canonical),
        DESC=esc(make_desc(d)),
        OGTITLE=esc(og_title),
        OGSLUG=esc(og_slug),
        ANALYTICS=ANALYTICS,
        VER=VER,
        KICKER=esc(d["kicker"]),
        H1=esc(d["h1"]),
        LEDE=esc(d["lede"]),
        TIME=esc(d["time"]),
        START=esc(d["startLabel"]),
        ALL_LABEL=esc(d["allResultsLabel"]),
        DISCLAIMER=esc(d["disclaimer"]),
        HERO_ART=esc("/img/quizzes/%s/%s" % (slug, cfg["hero"])),
        HERO_ALT=esc("Painted card art for " + d["quizName"] + " on LeonLink"),
        QUIZ_NAME=esc(d["quizName"]),
        RESULTS_LABEL=esc(d["resultsLabel"]),
        CARDS="".join(card_html(r, slug) for r in d["results"]),
        QUIZ_JSON=data_js,
    )
    out = os.path.join(QUIZ_DIR, slug + ".html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(page)
    print("wrote quizzes/%s.html (%d cards, %d questions)" % (slug, len(d["results"]), len(d["questions"])))


HUB = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Quizzes &amp; Personality Tests — Know Thyself | LeonLink</title>
<link rel="canonical" href="https://www.leonlink.net/quizzes/">
<meta name="description" content="Free quizzes with painted result cards: spirit animal, aura color, dog type, toxic trait, and the After Dark personality test. No account, about two minutes each.">
<meta name="theme-color" content="#07060a">
<link rel="icon" href="/img/personality/crossroads.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Cinzel+Decorative:wght@700;900&family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Caveat:wght@600;700&family=Permanent+Marker&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/quizzes/quiz.css?v={{VER}}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LeonLink">
<meta property="og:title" content="Quizzes &amp; Tests — Which one are you?">
<meta property="og:description" content="Spirit animal, aura color, dog type, toxic trait — plus the After Dark personality test. Free, no account.">
<meta property="og:url" content="https://www.leonlink.net/quizzes/">
<meta property="og:image" content="https://www.leonlink.net/img/og/quizzes.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Quizzes &amp; Tests — Which one are you?">
<meta name="twitter:description" content="Spirit animal, aura color, dog type, toxic trait — plus the After Dark personality test. Free, no account.">
<meta name="twitter:image" content="https://www.leonlink.net/img/og/quizzes.jpg">
{{ANALYTICS}}
</head>
<body>
<header class="q-top"><div class="q-top-in">
  <a class="q-logo" href="/">LEON<b>LINK</b></a>
  <nav aria-label="Site"><a href="/">The Square</a><a href="/lobby/">Play</a><a class="on" aria-current="page" href="/quizzes/">All tests</a><a href="/games/personality-test.html">After Dark</a><a href="/blog.html">Read</a></nav>
</div></header>
<main class="q-wrap">
  <section class="hub-hero">
    <p class="q-kicker">Know Thyself · free quizzes</p>
    <h1>Which one are you?</h1>
    <p>Painted cards, short quizzes, honest answers. Each one takes about two minutes. Free, no account, and nothing leaves your phone.</p>
  </section>
  <section aria-label="New quizzes">
    <div class="hub-grid">{{HUB_CARDS}}</div>
  </section>
  <section class="hub-more">
    <p class="q-kicker">More mirrors</p>
    <h2>The rest of Know Thyself</h2>
    <div class="hub-list">{{MORE}}</div>
  </section>
  <p class="hub-note"><b>Be honest, be kind.</b> These are parlor games, not diagnoses. Answer first, think later. Your result stays on your device, and the card you share is yours to post. Want a quiz on something else? Write to <a href="mailto:info@leonlink.net?subject=Quiz%20idea" style="color:var(--gold2)">info@leonlink.net</a>.</p>
</main>
<footer class="q-foot"><div class="q-foot-in">
  <span class="sig">&mdash; Leon</span>
  <nav aria-label="Footer"><a href="/quizzes/">All quizzes &amp; tests</a><a href="/">The Square</a><a href="/games/personality-test.html">After Dark</a><a href="mailto:info@leonlink.net">info@leonlink.net</a></nav>
</div></footer>
{{ANALYTICS}}
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};if(window.va)window.va("event",{name:"quizzes_hub_view"});</script>
</body>
</html>
"""


def build_hub(data):
    cards = []
    for slug in ORDER:
        d = data[slug]
        cfg = CFG[slug]
        cards.append(
            '<a class="hub-card" href="/quizzes/%s.html">'
            '<img src="/img/quizzes/%s/%s" alt="" loading="lazy" width="132" height="176">'
            '<div class="hub-txt"><span class="hub-tag">%s</span><h2>%s</h2><p>%s</p>'
            '<span class="hub-go">Take the quiz &rarr;</span></div></a>'
            % (slug, slug, cfg["hub_art"], esc(cfg["hub_tag"]), esc(d["h1"]), esc(cfg["hub_desc"]))
        )
    more = "".join('<a href="%s">%s</a>' % (esc(href), esc(label)) for href, label in MORE_MIRRORS)
    page = fill(HUB, VER=VER, ANALYTICS=ANALYTICS, HUB_CARDS="".join(cards), MORE=more)
    out = os.path.join(QUIZ_DIR, "index.html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(page)
    print("wrote quizzes/index.html (hub)")


def main():
    data = {}
    for slug in ORDER:
        path = os.path.join(DATA_DIR, slug + ".json")
        with open(path, encoding="utf-8") as f:
            data[slug] = json.load(f)
    for slug in ORDER:
        build_quiz(slug, data[slug], CFG[slug])
    build_hub(data)


if __name__ == "__main__":
    main()

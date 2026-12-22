#!/usr/bin/env python3
"""Validate quotes/data/quotes.json, img/quotes art, quotes.html and the links to it.
Run: python3 scripts/check_quotes.py"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "quotes/data/quotes.json")
HTML = os.path.join(ROOT, "quotes.html")
ART = os.path.join(ROOT, "img/quotes")
EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF]")
REQUIRED = ["mattis", "newton", "tesla", "musk", "gates", "trump", "clinton", "julius-caesar",
            "morgan", "louis", "charlemagne", "kobe", "tyson", "hubble", "darwin"]
OLD_PHRASES = ["the good, the great", "the bad and the ugly", "The Good", "The Great", "The Bad", "The Ugly"]

errs = []


def check(cond, msg):
    if not cond:
        errs.append(msg)


def main():
    d = json.load(open(DATA, encoding="utf-8"))
    secs, people, quotes = d["sections"], d["people"], d["quotes"]
    sids = [s["id"] for s in secs]
    check(len(sids) >= 6, "need at least 6 type sections")
    check(len(set(sids)) == len(sids), "section ids repeat")
    for sid in sids:
        check(re.fullmatch(r"[a-z]+", sid) is not None, f"bad section id {sid}")
    for slug in REQUIRED:
        check(slug in people, f"missing requested person {slug}")
    for slug, p in people.items():
        for k in ("name", "role", "mono", "accent", "emblem"):
            check(bool(p.get(k)), f"{slug}: missing {k}")
        check(re.fullmatch(r"#[0-9a-fA-F]{6}", p.get("accent", "")) is not None, f"{slug}: bad accent")
        check(os.path.exists(os.path.join(ART, slug + ".jpg")), f"{slug}: art img/quotes/{slug}.jpg missing")
    ids = [q["id"] for q in quotes]
    check(len(ids) == len(set(ids)), "quote ids repeat")
    for q in quotes:
        for k in ("id", "cat", "who", "text", "source"):
            check(bool(q.get(k)), f"{q.get('id', '?')}: missing {k}")
        check(q["cat"] in sids, f"{q['id']}: unknown section {q['cat']}")
        check(q["who"] in people, f"{q['id']}: unknown person {q['who']}")
        check(re.fullmatch(r"[a-z0-9-]+", q["id"]) is not None, f"{q['id']}: bad id")
        check(len(q["text"]) <= 200, f"{q['id']}: quote too long ({len(q['text'])})")
        check(not EMOJI.search(q["text"]), f"{q['id']}: emoji in quote")
        check(not EMOJI.search(q["source"]), f"{q['id']}: emoji in source")
        check(not EMOJI.search(people[q["who"]]["name"]), f"{q['who']}: emoji in name")
    for sid in sids:
        n = len([q for q in quotes if q["cat"] == sid])
        check(n >= 2, f"section {sid} has too few quotes ({n})")
    # every person has at least one quote and all their quotes sit in one section
    by_person = {}
    for q in quotes:
        by_person.setdefault(q["who"], set()).add(q["cat"])
    for slug in people:
        check(slug in by_person, f"{slug}: has no quote")
        check(len(by_person.get(slug, set())) <= 1, f"{slug}: quotes in more than one section")
    # art matches people count
    art_files = {f[:-4] for f in os.listdir(ART) if f.endswith(".jpg")}
    check(art_files == set(people.keys()), f"art folder mismatch: {sorted(art_files ^ set(people.keys()))}")

    # ---------- html
    check(os.path.exists(HTML), "quotes.html missing")
    h = open(HTML, encoding="utf-8").read()
    total = len(quotes)
    check(f'content="{total} sharp quotes from {len(people)} people' in h or f"{total} sharp quotes from {len(people)} people" in h, "meta description count")
    check("Quotes by Type of Person | LeonLink" in h, "title not updated")
    check("Quotes from the people who shaped history." in h, "og:title not updated")
    check(h.count('<article class="q-card"') == total, f"html card count {h.count('<article class=\"q-card\"')} != {total}")
    check(h.count('<section class="q-section"') == len(secs), "html section count")
    check(h.count('class="q-filter"') == len(secs) + 1, "html filter count")
    for low in OLD_PHRASES:
        check(low not in h, f"old wording still in quotes.html: {low}")
    for q in quotes:
        check(f'id="q-{q["id"]}"' in h, f'html missing card q-{q["id"]}')
    for s in secs:
        check(f'id="{s["id"]}"' in h, f'html missing section {s["id"]}')
        check(f">{html.escape(s['name'])} <span>" in h, f"filter missing {s['name']}")
    people_with_quotes = {q["who"] for q in quotes}
    for slug in sorted(people_with_quotes):
        check(f'src="/img/quotes/{slug}.jpg"' in h, f"html missing art for {slug}")
        check(os.path.exists(os.path.join(ART, slug + ".jpg")), f"art missing for {slug}")
    check("Before you read" not in h, "disclaimer section should be removed")
    check("charlamagne" not in h.lower(), "old radio host still in quotes.html")
    for needle in ['/css/quotes.css?v=5', '/js/quotes.js?v=4', '/css/leon-style.css', '/css/holiday.css',
                   'id="share-dialog"', 'id="share-x"', 'id="share-fb"', 'id="share-wa"', 'id="share-again"',
                   'id="share-kicker"', 'id="q-live"', 'id="random-quote"', 'id="quote-count"',
                   'property="og:image:width" content="1200"', 'property="og:image:height" content="630"',
                   'property="og:image:alt"', 'property="og:site_name" content="LeonLink"',
                   'href="https://www.leonlink.net/quotes.html"', 'property="og:image" content="https://www.leonlink.net/img/og/quotes.jpg"']:
        check(needle in h, f"html missing {needle}")
    check(h.count('target="_blank" rel="noopener" data-act="x"') == total, "x links count")
    check(h.count('target="_blank" rel="noopener" data-act="wa"') == total, "wa links count")
    check(h.count('target="_blank" rel="noopener" data-act="fb"') == total, "fb links count")
    check(h.count('href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fwww.leonlink.net%2Fquotes.html%3Fq%3D') == total, "fb hrefs encoded wrong")
    # no leftover inline style/handlers
    check("onclick=" not in h, "inline onclick found")

    # ---------- other pages + sitemap
    for name, needle in (("index.html", "/quotes.html"), ("all-pages.html", "/quotes.html")):
        p = os.path.join(ROOT, name)
        if os.path.exists(p):
            t = open(p, encoding="utf-8").read()
            i = t.find(needle)
            check(i >= 0, f"{name}: no quotes link")
            if i >= 0:
                seg = t[i:i + 260]
                check("good, the great" not in seg and "bad and the ugly" not in seg, f"{name}: old quote wording in link")
    sm = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    check("https://www.leonlink.net/quotes.html</loc><lastmod>2026-12-22</lastmod>" in sm, "sitemap quotes lastmod not 2026-12-22")

    if errs:
        print("QUOTE CHECK FAILED:")
        for e in errs:
            print(" -", e)
        sys.exit(1)
    print(f"All quote checks passed ({total} quotes, {len(people)} people, {len(secs)} types, {len(art_files)} art files).")


if __name__ == "__main__":
    main()

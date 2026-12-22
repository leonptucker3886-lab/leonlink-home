#!/usr/bin/env python3
"""Validate journal/data/influential-101-200.json, the built page, and its links.
Run: python3 scripts/check_influential_200.py"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "journal/data/influential-101-200.json")
PAGE = os.path.join(ROOT, "journal/top-200-influential-people.html")
PART1 = os.path.join(ROOT, "journal/top-50-influential-people.html")
URL = "/journal/top-200-influential-people.html"
EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF]")
TOKENS = {"State", "War", "Science", "Medicine", "Philosophy", "Technology", "Computing", "Religion",
          "Resistance", "Culture", "Business", "Sport", "Art", "Literature", "Music", "Film", "History", "Economics"}
CHIP_VALUES = ["State", "Science", "Medicine", "Philosophy", "Technology", "Religion", "Resistance", "Culture", "Business"]

errs = []


def check(cond, msg):
    if not cond:
        errs.append(msg)


def norm(s):
    return re.sub(r"[^a-z0-9 ]", "", s.lower()).strip()


def main():
    d = json.load(open(DATA, encoding="utf-8"))
    people = d["people"]
    check(len(people) == 100, f"expected 100 people, got {len(people)}")
    ranks = [p["rank"] for p in people]
    check(ranks == list(range(101, 201)), "ranks are not exactly 101..200 in order")
    names = [p["name"] for p in people]
    check(len(set(names)) == len(names), "duplicate names in part 2")
    prev_impact = 11
    for p in people:
        tag = f"#{p.get('rank')} {p.get('name')}"
        for k in ("rank", "name", "dates", "tags", "impact", "intent", "desc"):
            check(k in p and p[k] not in ("", None), f"{tag}: missing {k}")
        check(1 <= p["impact"] <= 10 and 1 <= p["intent"] <= 10, f"{tag}: score out of range")
        check(p["impact"] <= prev_impact, f"{tag}: impact rises above the previous rank")
        prev_impact = p["impact"]
        toks = [t.strip() for t in p["tags"].split("/")]
        for t in toks:
            check(t in TOKENS, f"{tag}: unknown tag token {t!r}")
        check(50 <= len(p["desc"]) <= 330, f"{tag}: description length {len(p['desc'])}")
        check(not EMOJI.search(p["desc"] + p["tags"] + p["name"]), f"{tag}: emoji found")
    for tok in CHIP_VALUES:
        n = sum(1 for p in people if tok in [t.strip() for t in p["tags"].split("/")])
        check(n > 0, f"chip {tok} matches no one")

    # no overlap with Part 1
    p1 = open(PART1, encoding="utf-8").read()
    old = {norm(html.unescape(n)) for n in re.findall(r'<h3[^>]*>#\d+ (.*?) <span', p1)}
    check(len(old) >= 100, f"part 1 names not parsed ({len(old)})")
    for n in names:
        check(norm(n) not in old, f"duplicate person from Part 1: {n}")

    # page checks
    check(os.path.exists(PAGE), "built page missing")
    h = open(PAGE, encoding="utf-8").read()
    check("The Next 100 Most Influential People in History (#101–200) | LeonLink Blog" in h, "title wrong")
    check('<link rel="canonical" href="https://www.leonlink.net/journal/top-200-influential-people.html">' in h, "canonical wrong")
    check('property="og:title"' in h and 'name="twitter:card"' in h and 'property="og:image"' in h, "social meta missing")
    for needle in ['property="og:image" content="https://www.leonlink.net/img/og/influential-200.jpg"',
                   'property="og:image:width" content="1200"', 'property="og:image:height" content="630"',
                   'property="og:image:alt"', 'property="og:site_name" content="LeonLink"',
                   'property="og:url" content="https://www.leonlink.net/journal/top-200-influential-people.html"',
                   'name="twitter:image" content="https://www.leonlink.net/img/og/influential-200.jpg"',
                   '<script id="ll-pt" src="/js/post-tools.js?v=2" defer></script>', 'id="real-talk"']:
        check(needle in h, f"page missing {needle}")
    pt = open(os.path.join(ROOT, "js/post-tools.js"), encoding="utf-8").read()
    check('https://www.facebook.com/sharer/sharer.php?u=' in pt, "post-tools.js missing Facebook share")
    check('/journal/top-200-influential-people.html' in pt, "post-tools.js POSTS missing Part 2")
    check('/journal/top-50-influential-people.html' in pt, "post-tools.js POSTS missing Part 1")
    for needle in ['property="og:image" content="https://www.leonlink.net/img/og/influential-100.jpg"',
                   'property="og:image:width" content="1200"', 'property="og:image:height" content="630"',
                   'name="twitter:card"', 'id="real-talk"', 'src="/js/post-tools.js?v=2"']:
        check(needle in p1, f"Part 1 missing {needle}")
    check(h.count('<article class="card person"') == 100, f"card count {h.count('<article class=\"card person\"')} != 100")
    for p in people:
        check(f'#{p["rank"]} {html.escape(p["name"], quote=True)} <span' in h, f"card missing for #{p['rank']} {p['name']}")
        check(f'<span class="dates">{html.escape(p["dates"], quote=True)}</span>' in h, f"dates missing for #{p['rank']} {p['name']}")
        check(f'data-f="{html.escape(p["tags"], quote=True)}"' in h, f"tags missing for {p['name']}")
        check(f'width:{p["impact"] * 10}%' in h, f"impact bar missing for {p['name']}")
        check(f'width:{p["intent"] * 10}%' in h, f"intent bar missing for {p['name']}")
    check(h.count('<button') == len(CHIP_VALUES) + 1, "chip count wrong")
    check('<button class="on" data-f="">All 100</button>' in h, "All 100 chip missing")
    for tok in CHIP_VALUES:
        check(f'data-f="{tok}"' in h, f"chip {tok} missing")
    for needle in ['id="q"', 'aria-label="Search names"', 'id="chips"', 'id="list"',
                   "getElementById('q')", 'querySelectorAll(\'.person\')', '/css/holiday.css', '/js/holiday.js',
                   'href="/journal/top-50-influential-people.html"', '<a href="/blog.html">',
                   "The pattern in the second hundred", "inclusion is not agreement"]:
        check(needle in h, f"page missing {needle}")
    check(' onclick="' not in h and " onclick='" not in h, "inline onclick attribute found")

    # links from Part 1, blog.html, sitemap
    check(URL in p1, "Part 1 does not link to Part 2")
    blog = open(os.path.join(ROOT, "blog.html"), encoding="utf-8").read()
    check(URL in blog, "blog.html missing Part 2 entry")
    check("The Next 100 Most Influential People in History" in blog, "blog.html missing Part 2 title")
    sm = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    check(f'<loc>https://www.leonlink.net{URL}</loc><lastmod>2026-12-22</lastmod>' in sm, "sitemap entry missing")

    check(p1.count('class="dates"') == 100, f"Part 1 dates count {p1.count('class=\"dates\"')} != 100")

    if errs:
        print("INFLUENTIAL-200 CHECK FAILED:")
        for e in errs:
            print(" -", e)
        sys.exit(1)
    print("All influential-200 checks passed (100 people, ranks 101-200, no overlap with Part 1).")


if __name__ == "__main__":
    main()

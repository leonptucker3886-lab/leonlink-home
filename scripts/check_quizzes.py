#!/usr/bin/env python3
"""Sanity checks for the quiz pages and result balance.

Run after build_quizzes.py:
  python3 scripts/check_quizzes.py
Checks: balance over 30k random plays per quiz, every result reachable by a best-fit
answer path, generated HTML contains the required hooks, images exist, no leftover tokens.
Exit code 1 on any failure.
"""
import json
import os
import random
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUIZ = os.path.join(ROOT, "quizzes")
SLUGS = ["spirit-animal", "aura-color", "dog-type", "toxic-trait"]

fails = []


def fail(msg):
    fails.append(msg)
    print("  FAIL:", msg)


def score_quiz(d, picks):
    ids = [r["id"] for r in d["results"]]
    pts = {i: 0 for i in ids}
    for qi, pick in enumerate(picks):
        w = d["questions"][qi]["options"][pick].get("w") or {}
        for k, v in w.items():
            if k in pts:
                pts[k] += v
    best, top = ids[0], -1
    for i in ids:
        if pts[i] > top:
            top, best = pts[i], i
    return best


def check_data(slug):
    d = json.load(open(os.path.join(QUIZ, "data", slug + ".json"), encoding="utf-8"))
    ids = [r["id"] for r in d["results"]]
    print("== %s: %d results, %d questions" % (slug, len(ids), len(d["questions"])))
    # every result reachable with a deliberate (max weight) path
    for rid in ids:
        picks = []
        for q in d["questions"]:
            best_i = max(range(len(q["options"])), key=lambda i: (q["options"][i].get("w") or {}).get(rid, 0))
            picks.append(best_i)
        got = score_quiz(d, picks)
        if got != rid:
            fail("%s: best-fit path for %s landed on %s" % (slug, rid, got))
    # random play balance
    rng = random.Random(42)
    counts = {i: 0 for i in ids}
    N = 30000
    for _ in range(N):
        picks = [rng.randrange(4) for _ in d["questions"]]
        counts[score_quiz(d, picks)] += 1
    shares = {k: 100.0 * v / N for k, v in counts.items()}
    print("  random-play share:", ", ".join("%s %.1f%%" % (r["id"], shares[r["id"]]) for r in d["results"]))
    for k, v in shares.items():
        if v < 3.0:
            fail("%s: %s is under 3%% (%.1f%%)" % (slug, k, v))
        if v > 45.0:
            fail("%s: %s is over 45%% (%.1f%%)" % (slug, k, v))
    return d


class IdCollector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.srcs = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag in ("img", "script") and a.get("src"):
            self.srcs.append(a["src"])


LEFT_TOKEN = re.compile(r"\{\{[A-Za-z_]+\}\}")
REQUIRED_IDS = ["q-intro", "q-quiz", "q-result", "q-all", "q-start", "q-peek", "q-last", "q-friend-banner",
                "q-preview-grid", "q-meta", "q-bar-fill", "q-text", "q-choices", "q-back", "q-result-box",
                "q-all-grid", "q-all-detail", "q-all-back"]


def check_page(slug, d):
    path = os.path.join(QUIZ, slug + ".html")
    if not os.path.isfile(path):
        fail("%s.html missing (run build_quizzes.py)" % slug)
        return
    s = open(path, encoding="utf-8").read()
    if LEFT_TOKEN.search(s):
        fail("%s.html has leftover template tokens" % slug)
    p = IdCollector()
    p.feed(s)
    for i in REQUIRED_IDS:
        if i not in p.ids:
            fail("%s.html missing #%s" % (slug, i))
    # embedded data == data file (plus artDir)
    m = re.search(r"window\.QUIZ = (.*?);</script>", s, re.S)
    if not m:
        fail("%s.html: window.QUIZ not found" % slug)
    else:
        emb = json.loads(m.group(1).replace("<\\/", "</"))
        exp = dict(d)
        exp["artDir"] = "/img/quizzes/%s/" % slug
        if emb != exp:
            fail("%s.html: embedded QUIZ differs from data file" % slug)
    # images exist
    for src in p.srcs:
        if src.startswith("/") and not src.startswith("/_vercel"):
            f = os.path.join(ROOT, src.split("?")[0].lstrip("/"))
            if not os.path.isfile(f):
                fail("%s.html: missing asset %s" % (slug, src))
    for r in d["results"]:
        if "/img/quizzes/%s/%s" % (slug, r["art"]) not in s:
            fail("%s.html: card art for %s not in static HTML" % (slug, r["id"]))
    for needle in ["og:image", "og:image:width", "og:image:height", "twitter:card", "_vercel/insights/script.js",
                   "/quizzes/quiz.js?v=", "/quizzes/quiz.css?v=", "quiz-%s.jpg" % slug]:
        if needle not in s:
            fail("%s.html missing %s" % (slug, needle))
    qjs = open(os.path.join(QUIZ, "quiz.js"), encoding="utf-8").read()
    for needle in ['id="q-fb"', "https://www.facebook.com/sharer/sharer.php?u=", "quiz_share_facebook"]:
        if needle not in qjs:
            fail("quizzes/quiz.js missing %s" % needle)
    print("  page ok: %d ids, %d assets checked" % (len(p.ids), len(p.srcs)))


def check_hub():
    path = os.path.join(QUIZ, "index.html")
    if not os.path.isfile(path):
        fail("quizzes/index.html missing")
        return
    s = open(path, encoding="utf-8").read()
    if LEFT_TOKEN.search(s):
        fail("quizzes/index.html has leftover template tokens")
    for slug in SLUGS:
        if 'href="/quizzes/%s.html"' % slug not in s:
            fail("hub missing link to %s" % slug)
    for href in ["/games/personality-test.html", "/games/tarots-plus.html", "/relationship-formula.html", "/games/the-loop.html"]:
        if 'href="%s"' % href not in s:
            fail("hub missing %s" % href)
    for needle in ["img/og/quizzes.jpg", "_vercel/insights/script.js", "/quizzes/quiz.css?v="]:
        if needle not in s:
            fail("hub missing %s" % needle)
    print("  hub ok")


def check_site():
    idx = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    for href in ["/quizzes/", "/quizzes/spirit-animal.html", "/quizzes/aura-color.html", "/quizzes/dog-type.html",
                 "/quizzes/toxic-trait.html", "/games/personality-test.html"]:
        if 'href="%s"' % href not in idx:
            fail("index.html missing %s" % href)
    sm = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    for u in ["quizzes/", "quizzes/spirit-animal.html", "quizzes/aura-color.html", "quizzes/dog-type.html",
              "quizzes/toxic-trait.html"]:
        if "https://www.leonlink.net/" + u not in sm:
            fail("sitemap missing " + u)
    print("  homepage + sitemap ok")


def main():
    for slug in SLUGS:
        d = check_data(slug)
        check_page(slug, d)
    check_hub()
    check_site()
    if fails:
        print("\n%d check(s) failed." % len(fails))
        sys.exit(1)
    print("\nAll quiz checks passed.")


if __name__ == "__main__":
    main()

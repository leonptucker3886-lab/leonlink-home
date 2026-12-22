#!/usr/bin/env python3
"""Checks for The Joke Drawer data and built page. Run after scripts/build_jokes.py.
Exit code 1 on any failure."""
import json
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATS = ["dad", "pickup", "dirty"]
fails = []


def fail(msg):
    fails.append(msg); print("  FAIL:", msg)


class Ids(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids = set(); self.srcs = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a: self.ids.add(a["id"])
        if tag in ("img", "script") and a.get("src"): self.srcs.append(a["src"])
        if tag == "link" and a.get("href"): self.srcs.append(a["href"])


REQUIRED_IDS = ["jk-feat-date", "jk-feat-cat", "jk-feat-paper", "jk-feat-text", "jk-feat-acts",
                "jk-picker", "jk-drawer", "jk-q", "jk-random", "jk-gate", "jk-adult", "jk-leave", "jk-count", "jk-list",
                "jk-empty", "jk-more", "jk-modal", "jk-modal-kicker", "jk-close", "jk-modal-paper",
                "jk-modal-acts", "jk-again", "jk-sent-note", "jk-drawer-link"]


def main():
    data = {}
    for c in CATS:
        p = os.path.join(ROOT, "jokes/data", c + ".json")
        v = json.load(open(p, encoding="utf-8"))
        norm = [re.sub(r"[^a-z0-9 ]", "", x.lower()) for x in v]
        print("%s: %d jokes, %d dupes, max %d chars" % (c, len(v), len(norm) - len(set(norm)), max(len(x) for x in v)))
        if len(norm) != len(set(norm)): fail("%s has duplicate jokes" % c)
        if any(re.search(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]", x) for x in v): fail("%s has emoji" % c)
        if any(x != x.strip() for x in v): fail("%s has untrimmed jokes" % c)
        if len(v) < 100: fail("%s has fewer than 100 jokes (%d)" % (c, len(v)))
        data[c] = v
    total = sum(len(v) for v in data.values())
    if total < 400: fail("total joke count under 400 (%d)" % total)

    path = os.path.join(ROOT, "jokes.html")
    s = open(path, encoding="utf-8").read()
    if re.search(r"\{\{[A-Za-z_]+\}\}", s): fail("jokes.html has leftover template tokens")
    p = Ids(); p.feed(s)
    if 'class="jk-picker"' not in s: fail("jokes.html missing kind picker")
    for i in REQUIRED_IDS:
        if i not in p.ids: fail("jokes.html missing #" + i)
    m = re.search(r"window\.JOKES = (.*?);</script>", s, re.S)
    if not m: fail("window.JOKES not found")
    else:
        emb = json.loads(m.group(1).replace("<\\/", "</"))
        if emb != data: fail("embedded JOKES differs from data files")
    for need in ["/css/jokes.css?v=", "/js/jokes.js?v=", "/js/holiday.js?v=2", "/css/holiday.css?v=2",
                 "_vercel/insights/script.js", "img/og/jokes.jpg", "twitter:card",
                 str(total) + " jokes", "share card"]:
        if need not in s: fail("jokes.html missing " + need)
    js_src = open(os.path.join(ROOT, "js/jokes.js"), encoding="utf-8").read()
    for need in ["jokes.html?j=", "buildCard", "ll_jokes_saved", "ll_adult", "function shuffle", "ORDER[tab]",
                 "https://www.facebook.com/sharer/sharer.php?u=", "joke_share_fb", 'data-act="fb"']:
        if need not in js_src: fail("js/jokes.js missing " + need)
    for src in p.srcs:
        if src.startswith("/") and not src.startswith("/_vercel/"):
            f = os.path.join(ROOT, src.split("?")[0].lstrip("/"))
            if not os.path.isfile(f): fail("missing asset " + src)
    if 'id="jk-list"' in s and 'noscript' not in s: fail("noscript sample missing")
    print("jokes.html: %d ids, %d assets, %d KB" % (len(p.ids), len(p.srcs), round(len(s.encode()) / 1024)))

    idx = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    if 'href="/jokes.html"' not in idx or "share cards" not in idx: fail("index.html joke link not updated")
    sm = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    if "https://www.leonlink.net/jokes.html" not in sm: fail("sitemap missing jokes.html")

    # share card layout math for the longest jokes
    for c in CATS:
        longest = max(data[c], key=len)
        print("longest %s joke: %d chars | %s" % (c, len(longest), longest[:70]))

    if fails:
        print("\n%d check(s) failed." % len(fails)); sys.exit(1)
    print("\nAll joke checks passed.")


if __name__ == "__main__":
    main()

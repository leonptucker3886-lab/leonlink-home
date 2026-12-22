#!/usr/bin/env python3
"""Check that every share surface has a Facebook button and Facebook-ready meta tags.

Run: python3 scripts/check_facebook_ready.py
Exit code 1 on failure.
"""
import html
import json
import os
import re
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://www.leonlink.net"
SKIP_DIRS = {".git", "node_modules", "downloads", "android", "tmp_check", "tmp_q"}
SHARE_RE = re.compile(r"facebook\.com/sharer|twitter\.com/intent|wa\.me/?\?|navigator\.share|"
                      r"post-tools\.js|sharerow|share-card|id=\"share-dialog\"")
errs = []


def check(cond, msg):
    if not cond:
        errs.append(msg)


def read(rel):
    p = os.path.join(ROOT, rel)
    return open(p, encoding="utf-8").read() if os.path.isfile(p) else ""


def meta(s, key):
    m = re.search(r'<meta\s+(?:property|name)="' + re.escape(key) + r'"\s+content="([^"]*)"', s, re.I)
    if m:
        return html.unescape(m.group(1))
    m = re.search(r'<meta\s+content="([^"]*)"\s+(?:property|name)="' + re.escape(key) + r'"', s, re.I)
    return html.unescape(m.group(1)) if m else None


def check_surfaces():
    jokes = read("js/jokes.js")
    for n in ['data-act="fb"', "https://www.facebook.com/sharer/sharer.php?u=", "joke_share_fb", "fbHref"]:
        check(n in jokes, "js/jokes.js missing " + n)

    qj = read("js/quotes.js")
    for n in ["share-fb", "fbHref", "quote_share_fb", "facebook.com/sharer/sharer.php?u="]:
        check(n in qj, "js/quotes.js missing " + n)
    qh = read("quotes.html")
    quotes = json.load(open(os.path.join(ROOT, "quotes/data/quotes.json"), encoding="utf-8"))["quotes"]
    total = len(quotes)
    check(qh.count('data-act="fb"') == total, "quotes.html: Facebook link count %d != %d" % (qh.count('data-act="fb"'), total))
    check(qh.count('href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Fwww.leonlink.net%2Fquotes.html%3Fq%3D') == total,
          "quotes.html: Facebook links missing encoded quote URL")
    check('id="share-fb"' in qh, "quotes.html missing #share-fb in dialog")

    quiz = read("quizzes/quiz.js")
    for n in ['id="q-fb"', "https://www.facebook.com/sharer/sharer.php?u=", "quiz_share_facebook"]:
        check(n in quiz, "quizzes/quiz.js missing " + n)
    for slug in ("spirit-animal", "aura-color", "dog-type", "toxic-trait"):
        page = read("quizzes/%s.html" % slug)
        check("/quizzes/quiz.js?v=2" in page, "quizzes/%s.html not on quiz.js?v=2" % slug)

    pt = read("games/personality-test.html")
    for n in ['id="shareFB"', "https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}", "share_facebook"]:
        check(n in pt, "games/personality-test.html missing " + n)

    post = read("js/post-tools.js")
    for n in ["https://www.facebook.com/sharer/sharer.php?u=", "/journal/top-50-influential-people.html",
              "/journal/top-200-influential-people.html"]:
        check(n in post, "js/post-tools.js missing " + n)
    for rel in ("js/nav.js", "js/bottom-nav.js"):
        check('post-tools.js?v=2' in read(rel), rel + " not loading post-tools.js?v=2")
    for rel in ("journal/top-50-influential-people.html", "journal/top-200-influential-people.html"):
        s = read(rel)
        check('src="/js/post-tools.js?v=2"' in s, rel + " does not load post-tools.js")
        check('id="real-talk"' in s, rel + " missing share bar anchor")
        check("img/og/influential-%s.jpg" % ("100" if "top-50" in rel else "200") in s, rel + " wrong og:image")


def check_meta():
    pages = 0
    for root, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith("tmp")]
        for f in files:
            if not f.endswith(".html"):
                continue
            path = os.path.join(root, f)
            rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
            s = open(path, encoding="utf-8", errors="ignore").read()
            has_og = meta(s, "og:image") is not None
            if not (has_og or SHARE_RE.search(s)):
                continue
            pages += 1
            if not has_og:
                continue  # pages with share text only, no og setup yet
            title = meta(s, "og:title")
            desc = meta(s, "og:description")
            url = meta(s, "og:url")
            img = meta(s, "og:image") or ""
            check(bool(title), rel + ": missing og:title")
            check(bool(desc), rel + ": missing og:description")
            check(bool(url) and url.startswith(BASE + "/"), rel + ": missing or bad og:url")
            check(meta(s, "og:site_name") == "LeonLink", rel + ": missing og:site_name")
            check(bool(img) and img.startswith(BASE + "/"), rel + ": og:image must be an absolute leonlink.net URL")
            check(not img.lower().endswith(".svg"), rel + ": og:image is SVG (Facebook cannot read SVG)")
            check(meta(s, "og:image:width") is not None and meta(s, "og:image:height") is not None,
                  rel + ": missing og:image:width/height")
            check(bool(meta(s, "og:image:alt")), rel + ": missing og:image:alt")
            if img.startswith(BASE + "/"):
                local = os.path.join(ROOT, img[len(BASE) + 1:].split("?")[0])
                if not os.path.isfile(local):
                    errs.append(rel + ": og:image file missing: " + img)
                    continue
                try:
                    with Image.open(local) as im:
                        w, h = im.size
                except Exception:
                    errs.append(rel + ": og:image is not a raster image: " + img)
                    continue
                check(w >= 200 and h >= 200, rel + ": og:image too small (%dx%d)" % (w, h))
                check(meta(s, "og:image:width") == str(w) and meta(s, "og:image:height") == str(h),
                      rel + ": og:image width/height %sx%s != real %dx%d" %
                      (meta(s, "og:image:width"), meta(s, "og:image:height"), w, h))
            if meta(s, "twitter:card") is not None:
                check(meta(s, "twitter:card") == "summary_large_image", rel + ": twitter:card should be summary_large_image")
                check(meta(s, "twitter:image") == img, rel + ": twitter:image != og:image")
                check(bool(meta(s, "twitter:title")), rel + ": missing twitter:title")
                check(bool(meta(s, "twitter:description")), rel + ": missing twitter:description")
    return pages


def main():
    check_surfaces()
    pages = check_meta()
    if errs:
        print("FACEBOOK READY CHECK FAILED (%d issues):" % len(errs))
        for e in errs[:80]:
            print(" -", e)
        sys.exit(1)
    print("All Facebook-ready checks passed (%d pages with OG meta checked)." % pages)


if __name__ == "__main__":
    main()

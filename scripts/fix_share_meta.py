#!/usr/bin/env python3
"""Make Open Graph / Facebook share metadata complete on every page that has share links.

Adds missing og:image:width, og:image:height, og:image:alt, og:url, og:site_name,
twitter:image / twitter:title / twitter:description / twitter:image:alt.
Swaps SVG og:image files for raster JPG versions (Facebook does not accept SVG).
Safe to run again: it only fills gaps and fixes wrong dimensions.

Run: python3 scripts/fix_share_meta.py
"""
import html
import os
import re
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://www.leonlink.net"
SKIP_DIRS = {".git", "node_modules", "downloads", "android", "tmp_check", "tmp_q"}
SHARE_RE = re.compile(r"facebook\.com/sharer|twitter\.com/intent|wa\.me|navigator\.share|"
                      r"post-tools\.js|sharerow|share-card|id=\"share-dialog\"")

# SVG share cards that are just a raster image wrapped in <svg>. Use the JPG twin.
SVG_ALIASES = {}
for d in ("img/cards",):
    folder = os.path.join(ROOT, d)
    if not os.path.isdir(folder):
        continue
    for f in os.listdir(folder):
        if f.endswith(".svg"):
            name = f[:-4]
            if os.path.exists(os.path.join(folder, name + ".jpg")):
                SVG_ALIASES[BASE + "/" + d + "/" + f] = BASE + "/" + d + "/" + name + ".jpg"


def esc(s):
    return html.escape(s, quote=True)


def meta_content(s, key):
    m = re.search(r'<meta\s+(?:property|name)="' + re.escape(key) + r'"\s+content="([^"]*)"', s, re.I)
    if m:
        return m.group(1)
    m = re.search(r'<meta\s+content="([^"]*)"\s+(?:property|name)="' + re.escape(key) + r'"', s, re.I)
    return m.group(1) if m else None


def set_or_add_after(s, after_pat, attr, key, value):
    """Update an existing meta tag for key, or insert a new one after the anchor match."""
    esc_val = esc(str(value))
    pat = re.compile(r'(<meta\s+' + attr + r'="' + re.escape(key) + r'"\s+content=")[^"]*(")', re.I)
    if pat.search(s):
        return pat.sub(lambda m: m.group(1) + esc_val + m.group(2), s, count=1)
    pat2 = re.compile(r'(<meta\s+content=")[^"]*("\s+' + attr + r'="' + re.escape(key) + r'")', re.I)
    if pat2.search(s):
        return pat2.sub(lambda m: m.group(1) + esc_val + m.group(2), s, count=1)
    tag = '<meta %s="%s" content="%s">' % (attr, key, esc_val)
    m = re.search(after_pat, s, re.I | re.S)
    if m:
        return s[:m.end()] + tag + s[m.end():]
    if "</head>" in s:
        return s.replace("</head>", tag + "\n</head>", 1)
    return s


def ensure_meta(s, attr, key, value):
    if meta_content(s, key) is not None:
        return s
    tag = '<meta %s="%s" content="%s">' % (attr, key, esc(str(value)))
    if "</head>" in s:
        return s.replace("</head>", tag + "\n</head>", 1)
    return s


def local_image(url):
    if not url:
        return None
    if url.startswith(BASE + "/"):
        rel = url[len(BASE) + 1:]
    elif url.startswith("/") and not url.startswith("//"):
        rel = url[1:]
    else:
        return None
    rel = rel.split("?")[0]
    p = os.path.join(ROOT, rel)
    return p if os.path.isfile(p) else None


def raster_size(path):
    try:
        with Image.open(path) as im:
            return im.size
    except Exception:
        return None


def swap_missing_image(s):
    """Replace an og:image that points to a missing file with a real one (matching card, then root og.png)."""
    for prop in ("og:image", "twitter:image"):
        cur = meta_content(s, prop)
        if not cur:
            continue
        cur = html.unescape(cur)
        if local_image(cur):
            continue
        new = None
        if cur.startswith(BASE + "/"):
            relpath = cur[len(BASE) + 1:]
            name = os.path.basename(relpath)
            candidate = "img/cards/" + name
            if os.path.isfile(os.path.join(ROOT, candidate)):
                new = BASE + "/" + candidate
            elif os.path.isfile(os.path.join(ROOT, "og.png")):
                new = BASE + "/og.png"
        if new:
            s = re.sub(r'(<meta\s+property="' + prop + r'"\s+content=")[^"]*(")',
                       lambda m: m.group(1) + new + m.group(2), s, count=1)
            s = re.sub(r'(<meta\s+name="' + prop + r'"\s+content=")[^"]*(")',
                       lambda m: m.group(1) + new + m.group(2), s, count=1)
    return s


def process(path, rel):
    s = open(path, encoding="utf-8").read()
    orig = s

    # pocketforge pages have no OG tags at all
    if rel in ("pocketforge/index.html", "pocketforge/pocketforge.html"):
        desc = meta_content(s, "description") or "Build real apps on your phone, fully offline."
        s = ensure_meta(s, "property", "og:type", "website")
        s = ensure_meta(s, "property", "og:site_name", "LeonLink")
        s = ensure_meta(s, "property", "og:title", "PocketForge — Build Apps Offline")
        s = ensure_meta(s, "property", "og:description", desc)
        s = ensure_meta(s, "property", "og:url", BASE + "/pocketforge/")
        s = ensure_meta(s, "property", "og:image", BASE + "/img/og/pocketforge.jpg")
        s = ensure_meta(s, "name", "twitter:card", "summary_large_image")
        s = ensure_meta(s, "name", "twitter:title", "PocketForge — Build Apps Offline")
        s = ensure_meta(s, "name", "twitter:description", desc)
        s = ensure_meta(s, "name", "twitter:image", BASE + "/img/og/pocketforge.jpg")

    # skin page was missing its share image
    if rel == "journal/skins/broadsheet--why-we-procrastinate.html":
        s = ensure_meta(s, "property", "og:image", BASE + "/og.png")

    # SVG -> raster twin
    for prop in ("og:image", "twitter:image"):
        for attr in ("property", "name"):
            pat = re.compile(r'(<meta\s+' + attr + r'="' + re.escape(prop) + r'"\s+content=")([^"]*)(")', re.I)
            def repl(m):
                val = SVG_ALIASES.get(m.group(2), m.group(2))
                return m.group(1) + val + m.group(3)
            s = pat.sub(repl, s, count=1)
            pat2 = re.compile(r'(<meta\s+content=")([^"]*)("\s+' + attr + r'="' + re.escape(prop) + r'")', re.I)
            def repl2(m):
                val = SVG_ALIASES.get(m.group(2), m.group(2))
                return m.group(1) + val + m.group(3)
            s = pat2.sub(repl2, s, count=1)

    s = swap_missing_image(s)

    # og:url from canonical
    canon = re.search(r'<link\s+rel="canonical"\s+href="([^"]+)"', s, re.I)
    if canon and meta_content(s, "og:url") is None:
        s = ensure_meta(s, "property", "og:url", html.unescape(canon.group(1)))

    # fill missing title/description from the page head
    if meta_content(s, "og:title") is not None:
        if meta_content(s, "og:description") is None:
            d = meta_content(s, "description")
            if d:
                s = ensure_meta(s, "property", "og:description", html.unescape(d))
        if meta_content(s, "twitter:card") is not None and meta_content(s, "og:image") is not None:
            s = set_or_add_after(s, r'<meta\s+name="twitter:card"\s+content="[^"]*">', "name", "twitter:card", "summary_large_image")

    # dimensions + alt from the real image file
    img = meta_content(s, "og:image")
    if img:
        img_unesc = html.unescape(img)
        if img_unesc in SVG_ALIASES:
            img_unesc = SVG_ALIASES[img_unesc]
            s = set_or_add_after(s, r'<meta\s+property="og:image"\s+content="[^"]*">', "property", "og:image", img_unesc)
            img = img_unesc
        p = local_image(img_unesc)
        size = raster_size(p) if p else None
        if size:
            w, h = size
            anchor = r'<meta\s+property="og:image"\s+content="[^"]*">'
            s = set_or_add_after(s, anchor, "property", "og:image:width", w)
            s = set_or_add_after(s, anchor, "property", "og:image:height", h)
            if meta_content(s, "og:image:alt") is None:
                alt = html.unescape(meta_content(s, "og:title") or "")
                if not alt:
                    m = re.search(r"<title>(.*?)</title>", s, re.S | re.I)
                    alt = html.unescape(m.group(1)).strip() if m else "LeonLink"
                s = set_or_add_after(s, anchor, "property", "og:image:alt", alt)
        if meta_content(s, "og:site_name") is None:
            s = ensure_meta(s, "property", "og:site_name", "LeonLink")

    # echo OG tags into Twitter tags when a twitter card exists
    if meta_content(s, "twitter:card") is not None:
        for og_key, tw_key in (("og:title", "twitter:title"), ("og:description", "twitter:description"),
                               ("og:image", "twitter:image"), ("og:image:alt", "twitter:image:alt")):
            v = meta_content(s, og_key)
            if v and meta_content(s, tw_key) is None:
                s = ensure_meta(s, "name", tw_key, html.unescape(v))

    if s != orig:
        open(path, "w", encoding="utf-8").write(s)
        return True
    return False


def main():
    changed = []
    for root, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS and not d.startswith("tmp")]
        for f in files:
            if not f.endswith(".html"):
                continue
            path = os.path.join(root, f)
            rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
            s = open(path, encoding="utf-8", errors="ignore").read()
            has_og = 'property="og:' in s or 'name="og:' in s
            if not (has_og or SHARE_RE.search(s)):
                continue
            if process(path, rel):
                changed.append(rel)
    print("Updated %d pages." % len(changed))
    for c in changed:
        print(" ", c)
    return 0


if __name__ == "__main__":
    sys.exit(main())

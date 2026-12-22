#!/usr/bin/env python3
"""Apply generated OG images (img/og/*.jpg) and analytics tags to top pages.
Run after scripts/make_og.py. Safe to run again.
"""
import os, re, sys, html
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from make_og import MANIFEST

BASE = "https://www.leonlink.net"
ANALYTICS = ('<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>\n'
             '<script defer src="/_vercel/insights/script.js"></script>\n')

def esc(s):
    return html.escape(s, quote=True)

def set_meta(s, attr, key, value):
    """Replace content for meta with attr=key; return (new_s, found)."""
    pat = re.compile(r'(<meta\s+' + attr + r'="' + re.escape(key) + r'"\s+content=")[^"]*(")', re.I)
    if pat.search(s):
        return pat.sub(lambda m: m.group(1) + esc(value) + m.group(2), s, count=1), True
    pat2 = re.compile(r'(<meta\s+content=")[^"]*("\s+' + attr + r'="' + re.escape(key) + r'")', re.I)
    if pat2.search(s):
        return pat2.sub(lambda m: m.group(1) + esc(value) + m.group(2), s, count=1), True
    return s, False

def ensure_meta(s, attr, key, value, insert_before="</head>"):
    s, found = set_meta(s, attr, key, value)
    if found:
        return s
    tag = '<meta %s="%s" content="%s">\n' % (attr, key, esc(value))
    return s.replace(insert_before, tag + insert_before, 1)

def title_of(s):
    m = re.search(r"<title>(.*?)</title>", s, re.S | re.I)
    return html.unescape(m.group(1)).strip() if m else "LeonLink"

def desc_of(s):
    m = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', s, re.I)
    return html.unescape(m.group(1)).strip() if m else ""

changed = []
for spec in MANIFEST:
    path = os.path.join(ROOT, spec["page"])
    if not os.path.isfile(path):
        print("MISSING page", spec["page"]); continue
    s = open(path, encoding="utf-8").read()
    orig = s
    img = BASE + "/img/og/" + spec["slug"] + ".jpg"
    page_url = BASE + "/" + (spec["path"].lstrip("/") if spec.get("path") else spec["page"])
    if spec["page"] == "arcadeline/orbitfall/index.html":
        page_url = BASE + "/arcadeline/orbitfall/"

    s = ensure_meta(s, "property", "og:image", img)
    s = ensure_meta(s, "name", "twitter:image", img)
    og_path = os.path.join(ROOT, "img/og", spec["slug"] + ".jpg")
    try:
        w, h = Image.open(og_path).size
    except Exception:
        w, h = 1200, 630
    alt = spec.get("title") or title_of(s)
    s = ensure_meta(s, "property", "og:image:width", str(w))
    s = ensure_meta(s, "property", "og:image:height", str(h))
    s = ensure_meta(s, "property", "og:image:alt", alt)
    s = ensure_meta(s, "name", "twitter:image:alt", alt)
    s = ensure_meta(s, "property", "og:type", "website")
    s = ensure_meta(s, "property", "og:site_name", "LeonLink")
    s = ensure_meta(s, "name", "twitter:card", "summary_large_image")
    # only fill missing title/description/url (do not overwrite existing page-specific ones,
    # except the homepage which is handled in index.html itself)
    if spec["page"] != "index.html":
        s = ensure_meta(s, "property", "og:title", spec["title"])
        s = ensure_meta(s, "property", "og:description", spec.get("sub", "") or desc_of(s))
        s = ensure_meta(s, "property", "og:url", page_url)
        s = ensure_meta(s, "name", "twitter:title", spec["title"])
        s = ensure_meta(s, "name", "twitter:description", spec.get("sub", "") or desc_of(s))
    # analytics: add only if missing
    if "_vercel/insights/script.js" not in s:
        if "</head>" in s:
            s = s.replace("</head>", ANALYTICS + "</head>", 1)
    if s != orig:
        open(path, "w", encoding="utf-8").write(s)
        changed.append(spec["page"])

print("Updated", len(changed), "pages:")
for p in changed: print(" ", p)

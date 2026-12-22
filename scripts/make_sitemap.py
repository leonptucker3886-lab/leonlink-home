#!/usr/bin/env python3
"""Rebuild sitemap.xml from real public pages, with real lastmod dates.

Rules:
- Skip redirect/stub pages (meta refresh), noindex pages, and duplicates whose
  canonical points to another URL.
- Skip internal/private folders and files.
- Skip paths that vercel.json redirects away.
- lastmod = last git commit date for the file, or today if the file has
  uncommitted changes or is new.
"""
import glob
import json
import os
import re
import subprocess
from datetime import date
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://www.leonlink.net/"
TODAY = date.today().isoformat()

SKIP_PREFIXES = (
    "node_modules/", ".git/", "news/", "kids/", "kids-plan/",
    "journal/skins/", "linkline-beta/edit/", "linkline-beta/p/", "intro/",
)
SKIP_FILES = {
    "__llid.html", "account.html", "film-room.html", "square.html",
    "hub.html", "central-hub.html", "index-test.html", "dashboard.html",
    "profile-dashboard.html", "games/sun-n-fun-builder.html",
    "games/sun-n-fun-chapters.html", "pocketforge/pocketforge.html",
}
SKIP_PATTERNS = (
    re.compile(r"^google[0-9a-f]+\.html$"),
    re.compile(r"^games/redquiver/redquiver-v[\d.]+\.html$"),
)


def run_git(*args):
    try:
        p = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)
        return p.stdout if p.returncode == 0 else ""
    except Exception:
        return ""


def redirect_exclusions():
    """Files that vercel.json redirects to another URL (no host condition)."""
    out = set()
    headers_noindex = set()
    try:
        with open(os.path.join(ROOT, "vercel.json"), encoding="utf-8") as fh:
            cfg = json.load(fh)
    except Exception:
        return out, headers_noindex
    for r in cfg.get("redirects", []):
        if r.get("has"):
            continue
        src = r.get("source", "")
        if not src.startswith("/") or ":" in src or "*" in src:
            continue
        path = src.lstrip("/")
        if path.endswith("/"):
            path += "index.html"
        if path:
            out.add(path)
    for h in cfg.get("headers", []):
        src = h.get("source", "")
        if not src.startswith("/") or ":" in src or "*" in src:
            continue
        for item in h.get("headers", []):
            if item.get("key", "").lower() == "x-robots-tag" and "noindex" in item.get("value", "").lower():
                headers_noindex.add(src.lstrip("/"))
    return out, headers_noindex


def lastmod(path):
    status = run_git("status", "--porcelain", "--", path)
    if status.strip():
        return TODAY
    d = run_git("log", "-1", "--format=%cs", "--", path).strip()
    if re.match(r"^\d{4}-\d{2}-\d{2}$", d):
        return d
    return TODAY


def url_for(path):
    if path == "index.html":
        rel = ""
    elif path.endswith("/index.html"):
        rel = path[: -len("index.html")]
    else:
        rel = path
    return BASE + rel


def skipped_prefix(path):
    return any(path.startswith(p) for p in SKIP_PREFIXES)


def main():
    os.chdir(ROOT)
    redirects, header_noindex = redirect_exclusions()
    urls = []
    for path in sorted(glob.glob("**/*.html", recursive=True)):
        path = path.replace(os.sep, "/")
        if path.startswith(("node_modules/", ".git/")):
            continue
        if skipped_prefix(path) or path in SKIP_FILES or path in redirects or path in header_noindex:
            continue
        if any(p.search(path) for p in SKIP_PATTERNS):
            continue
        full = os.path.join(ROOT, path)
        try:
            with open(full, encoding="utf-8", errors="ignore") as fh:
                html = fh.read()
        except OSError:
            continue
        if re.search(r'http-equiv=["\']refresh["\']', html, re.I):
            continue
        if re.search(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', html, re.I):
            continue
        url = url_for(path)
        m = re.search(r'<link[^>]+rel=["\']canonical["\'][^>]+href=["\']([^"\']+)', html, re.I)
        if m and m.group(1).rstrip("/") != url.rstrip("/"):
            continue
        urls.append((url, lastmod(path), path))

    urls.sort(key=lambda item: item[0].replace(BASE, ""))
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for url, mod, _ in urls:
        lines.append(
            f"  <url><loc>{escape(url)}</loc><lastmod>{mod}</lastmod></url>"
        )
    lines.append("</urlset>")
    out_path = os.path.join(ROOT, "sitemap.xml")
    with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(lines) + "\n")
    print(f"Wrote {len(urls)} URLs to sitemap.xml")
    dates = {}
    for _, mod, _ in urls:
        dates[mod] = dates.get(mod, 0) + 1
    print("lastmod:", ", ".join(f"{k}={v}" for k, v in sorted(dates.items(), reverse=True)[:8]))


if __name__ == "__main__":
    main()

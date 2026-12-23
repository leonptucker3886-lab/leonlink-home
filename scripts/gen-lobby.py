#!/usr/bin/env python3
import json, re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
games = json.loads((root / "data" / "games.json").read_text(encoding="utf-8"))
lobby = root / "lobby" / "index.html"
s = lobby.read_text(encoding="utf-8")
n = len(games)

# Update the count in the title and description meta tags.
s = re.sub(r"Free Online Games — \d+ Browser Games", f"Free Online Games — {n} Browser Games", s)
s = re.sub(r'content="\d+ free browser games:', f'content="{n} free browser games:', s)

# Rebuild the JSON-LD block.
items = []
for i, g in enumerate(games, 1):
    url = g["href"] if g["href"].startswith("http") else "https://www.leonlink.net" + g["href"]
    img = g["image"] if g["image"].startswith("http") else "https://www.leonlink.net" + g["image"]
    items.append({"@type": "ListItem", "position": i, "item": {"@type": "VideoGame", "name": g["name"], "url": url, "image": img, "description": g["description"]}})
ld = {"@context": "https://schema.org", "@type": "ItemList", "name": "LeonLink browser games", "numberOfItems": n, "itemListElement": items}
import json as _json
block = "<!-- JSONLD:START -->\n<script type=\"application/ld+json\">" + _json.dumps(ld, ensure_ascii=False) + "</script>\n<!-- JSONLD:END -->"
s = re.sub(r"<!-- JSONLD:START -->.*?<!-- JSONLD:END -->", block, s, flags=re.S)

def card_html(g):
    img = g["image"]
    if img.endswith('.webp'):
        fallback = img[:-5] + '.jpg'
        art = '<span class="art"><picture><source srcset="' + img + '" type="image/webp"><img src="' + fallback + '" alt="' + g["alt"] + '" loading="lazy" decoding="async"></picture></span>'
    else:
        art = '<span class="art"><img src="' + img + '" alt="' + g["alt"] + '" loading="lazy" decoding="async"></span>'
    return ('<a class="card" data-cat="' + g["category"] + '" data-name="' + g["search"] + '" href="' + g["href"] + '">' + art + '<span class="meta"><b>' + g["name"] + '</b><small>' + g["description"] + '</small><span class="play">Play →</span></span></a>')

def replace_grid(text, grid_id, items):
    start = text.find('<div class="grid" id="' + grid_id + '">')
    if start == -1:
        raise RuntimeError(grid_id + ' not found')
    end = text.find('</div>', start)
    if end == -1:
        raise RuntimeError('closing div not found for ' + grid_id)
    prefix = text[:start + len('<div class="grid" id="' + grid_id + '">')]
    return prefix + ''.join(card_html(g) for g in items) + text[end:]

saga = [g for g in games if g.get("saga")]
non_casino = [g for g in games if g["category"] != "casino" and not g.get("saga")]
casino = [g for g in games if g["category"] == "casino"]
s = replace_grid(s, "all", non_casino)
s = replace_grid(s, "saga-grid", saga)
s = replace_grid(s, "casino-grid", casino)

lobby.write_text(s, encoding="utf-8")
print(f"Updated lobby for {n} games")
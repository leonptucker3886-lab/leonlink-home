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

lobby.write_text(s, encoding="utf-8")
print(f"Updated lobby for {n} games")
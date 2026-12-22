#!/usr/bin/env python3
"""Build journal/top-200-influential-people.html (ranks #101-200) from
journal/data/influential-101-200.json. Same layout and scores as Part 1.
Run: python3 scripts/build_influential_200.py"""
import html
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "journal/data/influential-101-200.json")
OUT = os.path.join(ROOT, "journal/top-200-influential-200.html")  # replaced below
OUT = os.path.join(ROOT, "journal/top-200-influential-people.html")
PART1 = "/journal/top-50-influential-people.html"
CANON = "https://www.leonlink.net/journal/top-200-influential-people.html"
OG_IMG = "https://www.leonlink.net/img/og/influential-200.jpg"
ANALYTICS = ('<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>\n'
             '<script defer src="/_vercel/insights/script.js"></script>')
SHARE_JS = '<script id="ll-pt" src="/js/post-tools.js?v=2" defer></script>'

STYLE = ("*{box-sizing:border-box}body{margin:0;background:#0a0d12;color:#e8e2d4;font:17px/1.65 Georgia,serif}"
         "header{position:sticky;top:0;background:#0a0d12ee;border-bottom:1px solid #2a2f3a;padding:12px 16px;font:600 .9rem system-ui}"
         "header a{color:#e8a33d;text-decoration:none;margin-right:16px}"
         "main{max-width:760px;margin:auto;padding:24px 18px 70px}"
         ".kick{font:700 .75rem system-ui;letter-spacing:.14em;text-transform:uppercase;color:#e8a33d}"
         "h1{font-size:clamp(2.2rem,8vw,3.4rem);line-height:1.05;margin:.3em 0}"
         "h2{color:#e8a33d;margin-top:1.6em;line-height:1.2}"
         ".card{background:#12161f;border:1px solid #2a2f3a;border-radius:14px;padding:16px;margin:16px 0}"
         ".mut{color:#a8a294}.bar{height:8px;background:#262c38;border-radius:99px;overflow:hidden}"
         ".bar i{display:block;height:100%;background:#e8a33d}.bar.b i{background:#5ec8d8}"
         "label{font:600 .8rem system-ui;color:#a8a294}"
         "input{width:100%;padding:12px;border-radius:10px;border:1px solid #2a2f3a;background:#12161f;color:#fff;font-size:16px}"
         ".chips{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}"
         ".chips button{padding:9px 13px;border-radius:999px;border:1px solid #e8a33d;background:transparent;color:#e8e2d4;font:700 .85rem system-ui;cursor:pointer}"
         ".chips button.on{background:#e8a33d;color:#171006}"
         "a{color:#5ec8d8}.src{font-size:.9rem;color:#a8a294}"
         "details{margin:8px 0}summary{cursor:pointer;color:#e8a33d}"
         ".dates{display:inline-block;margin-left:8px;padding:1px 8px;border:1px solid #2a2f3a;border-radius:999px;font:600 .78rem system-ui;color:#e8a33d;white-space:nowrap}")

CHIPS = [("", "All 100"), ("State", "Leaders"), ("Science", "Science"), ("Medicine", "Medicine"),
         ("Philosophy", "Thinkers"), ("Technology", "Technology"), ("Religion", "Religion"),
         ("Resistance", "Resistance"), ("Culture", "Culture"), ("Business", "Business")]

INTRO = (
    "Ranks 101 to 200 are where influence gets specialised. Nobody here founded a world religion. "
    "Nobody here drew the borders of a continent alone. Instead each changed one thing completely: "
    "the table of elements, the map of a cell, a bus seat, a guitar line, a market, a starting lineup. "
    "Same two scores as <a href=\"" + PART1 + "\">Part 1</a>: <b>impact</b> — how much of the world you live in "
    "exists because of them — and <b>how much of it they actually planned</b>. Some built their influence on purpose. "
    "Some noticed something and followed it. A few died before anyone agreed with them."
)

HOWTO = (
    "<b>How to read the scores.</b> Impact = reach × duration × how different the world looks without them. "
    "Intention = did they mean to change the world, or were they doing a job, asking a question, noticing mould? "
    "Both scores are judgment calls, argued over by historians — that argument is the point. Search, filter by kind, "
    "and argue back. Pairs share a card, as with the Wright brothers in Part 1."
)


def main():
    d = json.load(open(DATA, encoding="utf-8"))
    people = d["people"]
    total = len(people)

    cards = []
    for p in people:
        e = lambda s: html.escape(str(s), quote=True)
        imp, intent = p["impact"], p["intent"]
        cards.append(
            f'<article class="card person" data-f="{e(p["tags"])}">'
            f'<h3 style="margin:.2em 0">#{p["rank"]} {e(p["name"])} <span class="mut" style="font-size:.85rem">· {e(p["tags"])}</span><span class="dates">{e(p["dates"])}</span></h3>'
            f'<p>{e(p["desc"])}</p>'
            f'<label>Impact on society {imp}/10</label><div class="bar"><i style="width:{imp * 10}%"></i></div>'
            f'<label>How much they meant to do it {intent}/10</label><div class="bar b"><i style="width:{intent * 10}%"></i></div>'
            f'</article>'
        )

    chip_html = []
    for i, (f, label) in enumerate(CHIPS):
        cls = ' class="on"' if i == 0 else ""
        chip_html.append(f'<button{cls} data-f="{f}">{label}</button>')
    chips = "".join(chip_html)

    after = (
        '<h2>The pattern in the second hundred</h2>\n'
        '<p>Ranks 101–200 are specialists. The founders and conquerors in Part 1 changed everything at once; '
        'this half changed one field completely. Linnaeus named the living world. Mendeleev drew the map of matter. '
        'Lister and Semmelweis made surgery and childbirth survivable. Woolf and Kafka rebuilt what a novel can do '
        'inside one mind. Ali, Pelé and Jordan made sport a global language.</p>\n'
        '<p>Look at the blue bars again. The scientists and artists mostly score low or middle on intention. '
        'They were doing a job, noticing a mould, painting light, writing a poem — and the world reorganized around it. '
        'The rulers, the dictators and the business builders score high on both: they set out to remake things, and did. '
        'Between them sits a third group, the resisters — Tubman, Parks, Pankhurst, Ambedkar, Bonhoeffer — whose impact '
        'came from refusing to obey. Their blue bars run nearly the full length.</p>\n'
        '<p>And notice who fills this half: a woman who ruled China as emperor, a slave who led others out of slavery, '
        'a court lady in Japan who wrote the first novel, a physicist whose photograph unlocked DNA. The top 100 was not '
        'half as wide as history. The next 100 starts to correct the ledger.</p>\n'
        '<p class="src">Sources and further reading: Encyclopaedia Britannica biographies; Nobel Prize archive; '
        'Oxford Dictionary of National Biography; Stanford Encyclopedia of Philosophy; UNESCO and museum collections. '
        'Dates, membership counts and other figures are current estimates. As in Part 1, inclusion is not agreement: '
        'some people here are admired, some are warned about, and a few are both.</p>\n'
        '<p><a href="' + PART1 + '">← Back to Part 1: #1–100</a> · <a href="/blog.html">More on the blog</a></p>'
    )

    body = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>The Next 100 Most Influential People in History (#101–200) | LeonLink Blog</title>
<meta name="description" content="The long list continues: conquerors, scientists, writers, athletes and moguls ranked 101 to 200 by impact — and by how much of it they actually planned. Searchable, arguable, sourced.">
<link rel="canonical" href="{CANON}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="LeonLink">
<meta property="og:title" content="The Next 100 Most Influential People in History (#101–200)">
<meta property="og:description" content="Ranks 101 to 200: the specialists, the resisters and the builders — ranked by impact and by how much of it they planned. Searchable, arguable, sourced.">
<meta property="og:url" content="{CANON}">
<meta property="og:image" content="{OG_IMG}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The Next 100 Most Influential People in History — LeonLink Blog">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="The Next 100 Most Influential People in History (#101–200)">
<meta name="twitter:description" content="Ranks 101 to 200: the specialists, the resisters and the builders — ranked by impact and by how much of it they planned. Searchable, arguable, sourced.">
<meta name="twitter:image" content="{OG_IMG}">
<meta name="twitter:image:alt" content="The Next 100 Most Influential People in History — LeonLink Blog">
{ANALYTICS}
<link rel="icon" href="/favicon.png">
<style>{STYLE}</style>
<link rel="stylesheet" href="/css/holiday.css?v=2">
<script src="/js/holiday.js?v=2" defer></script>
</head>
<body>
<header><a href="/">LeonLink</a><a href="/blog.html">Blog</a><a href="/lobby/">Games</a><a href="{PART1}">Part 1: #1–100</a></header>
<main>
<p class="kick">Blog · History · The Long List · Part 2</p>
<h1>{html.escape(d["title"])}</h1>
<p>{INTRO}</p>
<p><b>Part 1:</b> <a href="{PART1}">The 100 Most Influential People in History (#1–100) →</a></p>
<div class="card">{HOWTO}</div>
<input id="q" type="search" placeholder="Search a name…" aria-label="Search names">
<div class="chips" id="chips">{chips}</div>
<div id="list">{''.join(cards)}</div>
{after}
<div id="real-talk"></div>
<p class="mut">— Leon</p>
<script>
const q=document.getElementById('q'),cards=[...document.querySelectorAll('.person')];let f='';
function run(){{const s=q.value.toLowerCase();cards.forEach(c=>c.style.display=(c.textContent.toLowerCase().includes(s)&&(!f||c.dataset.f.includes(f)))?'':'none')}}
q.oninput=run;document.querySelectorAll('#chips button').forEach(b=>b.onclick=()=>{{document.querySelectorAll('#chips button').forEach(x=>x.classList.remove('on'));b.classList.add('on');f=b.dataset.f;run()}});
</script>
</main>
{SHARE_JS}
</body>
</html>
'''
    open(OUT, "w", encoding="utf-8").write(body)
    print(f"Built {os.path.relpath(OUT, ROOT)}: {total} people, ranks {people[0]['rank']}–{people[-1]['rank']}, {len(body) // 1024} KB")


if __name__ == "__main__":
    main()

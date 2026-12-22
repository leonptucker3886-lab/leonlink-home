#!/usr/bin/env python3
"""Build visiting-room/clips.html from the clip list in scripts/make_clips.py."""
import os, sys, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from make_clips import CLIPS

def esc(s): return html.escape(s, quote=True)

cards = []
for c in CLIPS:
    slug = c["slug"]
    cards.append(f'''
  <article class="clip" id="{slug}">
    <div class="vidwrap">
      <video controls playsinline preload="none" poster="/visiting-room/clips/{slug}.jpg" aria-label="{esc(c['title'])}">
        <source src="/visiting-room/clips/{slug}.mp4" type="video/mp4">
        Your browser cannot play this video. <a href="/visiting-room/clips/{slug}.mp4">Download it</a>.
      </video>
    </div>
    <div class="meta">
      <h2>{esc(c['title'])}</h2>
      <p class="cap" id="cap-{slug}">{esc(c['caption'])}</p>
      <div class="acts">
        <button type="button" onclick="copyCap('cap-{slug}',this)">Copy caption</button>
        <a href="/visiting-room/clips/{slug}.mp4" download>Download clip</a>
        <a href="/visiting-room/{slug}.html">Read the story &rarr;</a>
      </div>
    </div>
  </article>''')

page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Visiting Room — Short Clips | LeonLink</title>
<meta name="description" content="The Visiting Room stories as vertical short clips for Reels, Shorts and X. Each one ends with the question. Free to watch and share.">
<link rel="canonical" href="https://www.leonlink.net/visiting-room/clips.html">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LeonLink">
<meta property="og:url" content="https://www.leonlink.net/visiting-room/clips.html">
<meta property="og:title" content="The Visiting Room — short clips">
<meta property="og:description" content="The stories in thirty seconds. Each clip ends with the question. Read the full story for the sources.">
<meta property="og:image" content="https://www.leonlink.net/img/og/visiting-room.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="The Visiting Room — short clips">
<meta name="twitter:description" content="The stories in thirty seconds. Each clip ends with the question.">
<meta name="twitter:image" content="https://www.leonlink.net/img/og/visiting-room.jpg">
<link rel="icon" href="/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Permanent+Marker&family=Caveat:wght@600;700&display=swap" rel="stylesheet">
<script>window.va=window.va||function(){{(window.vaq=window.vaq||[]).push(arguments);}};</script>
<script defer src="/_vercel/insights/script.js"></script>
<style>
:root{{--night:#0a0f16;--night2:#101722;--panel:#141c29;--line:#26334a;--ink:#f3ead8;--ink-dim:#c9bfa8;--gold:#e8a33d;--gold-ink:#241503;--red:#b3232a;--serif:Georgia,'Iowan Old Style','Times New Roman',serif;--sans:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;--marker:'Permanent Marker',cursive;--hand:'Caveat',cursive}}
*{{box-sizing:border-box;margin:0;padding:0}}
body{{background:var(--night);color:var(--ink);font:17px/1.6 var(--sans);-webkit-text-size-adjust:100%}}
a{{color:inherit}}
.wrap{{max-width:1060px;margin:0 auto;padding:0 20px}}
:focus-visible{{outline:3px solid var(--gold);outline-offset:2px;border-radius:4px}}
header{{position:sticky;top:0;z-index:30;background:rgba(10,15,22,.94);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}}
.nav{{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:58px;max-width:1060px;margin:0 auto;padding:8px 20px;flex-wrap:wrap}}
.logo{{font-family:var(--marker);font-size:21px;letter-spacing:.04em;color:var(--ink);text-decoration:none;transform:rotate(-1.5deg)}}
.logo b{{color:var(--gold);font-weight:400}}
.nav nav{{display:flex;gap:4px;flex-wrap:wrap}}
.nav nav a{{padding:9px 12px;border-radius:9px;font-weight:600;font-size:15px;color:var(--ink-dim);text-decoration:none;min-height:44px;display:inline-flex;align-items:center}}
.nav nav a:hover{{color:var(--ink);background:var(--panel)}}
.nav nav a.on{{color:var(--gold)}}
.hero{{padding:54px 0 22px}}
.eyebrow{{font-size:12px;font-weight:800;letter-spacing:.26em;color:var(--gold);text-transform:uppercase}}
h1{{font-family:var(--serif);font-weight:700;font-size:clamp(32px,6.4vw,50px);line-height:1.1;margin:10px 0 12px}}
.hero p.sub{{color:var(--ink-dim);max-width:40em;font-size:18px}}
.note{{margin-top:16px;border:1px solid var(--line);border-left:4px solid var(--gold);border-radius:0 12px 12px 0;background:var(--panel);padding:14px 18px;color:var(--ink-dim);font-size:15.5px;max-width:44em}}
.note b{{color:var(--ink)}}
.hero .back{{display:inline-block;margin-top:18px;border:1px solid var(--gold);color:var(--gold);border-radius:999px;padding:11px 18px;font-weight:700;text-decoration:none}}
.hero .back:hover{{background:var(--gold);color:var(--gold-ink)}}
.clips{{display:grid;gap:26px;margin:26px 0 40px}}
@media(min-width:860px){{.clips{{grid-template-columns:1fr 1fr}}}}
.clip{{border:1px solid var(--line);border-radius:14px;background:var(--night2);overflow:hidden;display:grid;grid-template-columns:minmax(0,240px) minmax(0,1fr);gap:0}}
@media(max-width:560px){{.clip{{grid-template-columns:1fr}}}}
.vidwrap{{background:#000;position:relative;aspect-ratio:9/16;max-height:560px}}
.vidwrap video{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000}}
.meta{{padding:18px 18px 20px;display:flex;flex-direction:column;gap:12px}}
.meta h2{{font-family:var(--serif);font-size:21px;line-height:1.25;font-weight:700}}
.cap{{color:var(--ink-dim);font-size:15px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px}}
.acts{{display:flex;gap:8px;flex-wrap:wrap;margin-top:auto}}
.acts button,.acts a{{appearance:none;border:1px solid var(--gold);background:transparent;color:var(--gold);font:700 14px var(--sans);border-radius:999px;padding:9px 14px;min-height:44px;display:inline-flex;align-items:center;text-decoration:none;cursor:pointer}}
.acts button:hover,.acts a:hover{{background:var(--gold);color:var(--gold-ink)}}
.acts a:first-of-type{{background:var(--gold);color:var(--gold-ink)}}
.acts a:first-of-type:hover{{background:#f2b355}}
footer{{border-top:1px solid var(--line);padding:32px 0 46px;color:var(--ink-dim);font-size:15px}}
footer .wrap{{display:flex;flex-wrap:wrap;gap:12px 24px;justify-content:space-between;align-items:center}}
footer nav{{display:flex;flex-wrap:wrap;gap:6px 18px}}
footer a{{text-decoration:none}}
footer a:hover{{color:var(--ink)}}
.sig{{font-family:var(--hand);font-size:21px;color:var(--ink)}}
</style>
</head>
<body>
<header><div class="nav">
  <a class="logo" href="/square.html">LEON<b>LINK</b></a>
  <nav>
    <a href="/square.html">The Square</a>
    <a class="on" href="/visiting-room.html">The Visiting Room</a>
    <a href="/visiting-room/clips.html" aria-current="page">Short clips</a>
    <a href="/blog.html">Read</a>
    <a href="/games.html">Play</a>
  </nav>
</div></header>
<main class="wrap">
  <section class="hero">
    <p class="eyebrow">The Visiting Room &middot; short clips</p>
    <h1>The stories, in thirty seconds.</h1>
    <p class="sub">Vertical clips for Reels, Shorts and X. Each one ends with the question. The full story has the sources.</p>
    <div class="note"><b>How to use these:</b> play one here, or download the MP4 and post it. Each card has a ready caption to copy. The audio is a quiet ambient bed. Keep the question in the post.</div>
    <a class="back" href="/visiting-room.html">Read the full stories &rarr;</a>
  </section>
  <section class="clips" aria-label="Short clips">
{''.join(cards)}
  </section>
</main>
<footer><div class="wrap">
  <div><span class="sig">&mdash; Leon</span><br>&copy; LeonLink &middot; <a href="mailto:info@leonlink.net">info@leonlink.net</a></div>
  <nav>
    <a href="/">The Square</a>
    <a href="/visiting-room.html">The Visiting Room</a>
    <a href="/blog.html">Blog</a>
    <a href="/games.html">Games</a>
    <a href="/all-pages.html">All pages</a>
    <a href="/terms.html">Terms</a>
  </nav>
</div></footer>
<script>
function copyCap(id, btn){{
  var t=document.getElementById(id).textContent;
  function done(){{var o=btn.textContent;btn.textContent='Caption copied';setTimeout(function(){{btn.textContent=o}},1800);
    try{{if(typeof window.va==='function')window.va('event',{{name:'clip_caption_copy'}})}}catch(e){{}}}}
  if(navigator.clipboard&&navigator.clipboard.writeText){{navigator.clipboard.writeText(t).then(done,function(){{fallback(t,done)}})}}
  else fallback(t,done);
}}
function fallback(t,done){{var ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();try{{document.execCommand('copy');done()}}catch(e){{}}document.body.removeChild(ta)}}
document.querySelectorAll('video').forEach(function(v){{
  v.addEventListener('play',function(){{
    document.querySelectorAll('video').forEach(function(o){{if(o!==v)o.pause()}});
    try{{if(typeof window.va==='function')window.va('event',{{name:'clip_play'}})}}catch(e){{}}
  }});
}});
</script>
</body>
</html>
'''
out = os.path.join(ROOT, "visiting-room", "clips.html")
open(out, "w", encoding="utf-8").write(page)
print("wrote visiting-room/clips.html", len(page), "bytes,", len(CLIPS), "clips")

#!/usr/bin/env python3
"""Build 1200x630 link-preview (Open Graph) images for top LeonLink pages.

Usage: python3 scripts/make_og.py
Reads art from the repo, writes JPEGs to img/og/. Fonts: scripts/fonts (Permanent Marker,
EB Garamond, Cinzel, Cinzel Decorative - all Google Fonts, OFL/Apache).
Deps: pip install pillow numpy (and cairosvg not needed). Run scripts/set_og.py after this.
"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "img", "og")
FONTS = os.environ.get("LL_FONTS") or (os.path.join(ROOT, "scripts", "fonts") if os.path.isdir(os.path.join(ROOT, "scripts", "fonts")) else "/tmp/llfonts")
W, H = 1200, 630

GOLD = (232, 163, 61)
RED = (179, 35, 42)
INK = (243, 234, 216)
DIM = (201, 191, 168)
NIGHT = (10, 15, 22)

def font(name, size, wght=None):
    path = name if os.path.isabs(name) else os.path.join(FONTS, name)
    f = ImageFont.truetype(path, size)
    if wght is not None:
        try:
            f.set_variation_by_axes([wght])
        except Exception:
            pass
    return f

def marker(size): return font("PermanentMarker-Regular.ttf", size)
def serif(size, wght=400): return font("EBGaramond.ttf", size, wght)
def cinzel(size, wght=700): return font("Cinzel.ttf", size, wght)
def deco(size): return font("CinzelDecorative-Bold.ttf", size)

def bg(theme="night"):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    v = y / H
    base = np.zeros((H, W, 3), dtype=np.float32)
    base[..., 0] = 12 * (1 - v) + 7 * v
    base[..., 1] = 17 * (1 - v) + 10 * v
    base[..., 2] = 26 * (1 - v) + 16 * v
    # soft radial glows
    def glow(cx, cy, rad, col, amt):
        d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / rad
        m = np.clip(1 - d, 0, 1) ** 2 * amt
        for i in range(3):
            base[..., i] += col[i] * m
    glow(W * 0.12, H * 0.08, 520, GOLD, 0.18)
    if theme == "crime":
        glow(W * 0.86, H * 0.1, 620, RED, 0.42)
        glow(W * 0.1, H * 0.95, 520, (90, 20, 20), 0.35)
    else:
        glow(W * 0.9, H * 0.95, 560, RED, 0.22)
    # vignette
    vx = np.clip(1.18 - 0.55 * ((x - W / 2) / (W / 2)) ** 2 - 0.65 * ((y - H / 2) / (H / 2)) ** 2, 0.35, 1.0)
    for i in range(3):
        base[..., i] *= vx
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB").convert("RGBA")

def draw_brand(d, x, y, size=34):
    f = marker(size)
    d.text((x, y), "LEON", font=f, fill=INK)
    w = d.textlength("LEON", font=f)
    d.text((x + w - 2, y), "LINK", font=f, fill=GOLD)

def tracked(d, xy, text, f, fill, tracking=3, anchor_center=False):
    total = sum(d.textlength(ch, font=f) + tracking for ch in text) - tracking
    x, y = xy
    if anchor_center:
        x -= total / 2
    for ch in text:
        d.text((x, y), ch, font=f, fill=fill)
        x += d.textlength(ch, font=f) + tracking
    return total

def wrap(d, text, f, maxw, maxlines=6):
    lines, cur = [], ""
    for word in text.split():
        test = (cur + " " + word).strip()
        if d.textlength(test, font=f) <= maxw or not cur:
            cur = test
        else:
            lines.append(cur); cur = word
    if cur: lines.append(cur)
    if len(lines) > maxlines:
        lines = lines[:maxlines - 1]
        last = lines[-1]
        while d.textlength(last + "…", font=f) > maxw and len(last) > 3:
            last = last[:-1].rstrip()
        lines.append(last + "…")
    return lines

def art_panel(img, art_path):
    panel_w = 600
    px, py = W - panel_w, 0
    try:
        art = Image.open(os.path.join(ROOT, art_path)).convert("RGB")
    except Exception as e:
        print("  ! art missing:", art_path, e); return
    # blurred, darkened cover fill
    a = art.width / art.height
    if a > panel_w / H:
        nh = H; nw = int(nh * a)
    else:
        nw = panel_w; nh = int(nw / a)
    cover = art.resize((max(nw, 1), max(nh, 1)), Image.LANCZOS)
    left = (cover.width - panel_w) // 2; top = (cover.height - H) // 2
    fill = cover.crop((left, top, left + panel_w, top + H)).filter(ImageFilter.GaussianBlur(22))
    fill = Image.eval(fill, lambda p: int(p * 0.42))
    img.paste(fill, (px, py))
    # contain foreground
    scale = min(panel_w / art.width, H / art.height)
    fw, fh = max(1, int(art.width * scale)), max(1, int(art.height * scale))
    fg = art.resize((fw, fh), Image.LANCZOS)
    fx = px + (panel_w - fw) // 2; fy = (H - fh) // 2
    img.paste(fg, (fx, fy))
    # blend left edge into the night background
    blend = Image.new("RGBA", (panel_w, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(blend)
    for i in range(190):
        al = int(255 * (1 - i / 190) ** 1.6)
        bd.line([(i, 0), (i, H)], fill=(8, 12, 19, al))
    img.alpha_composite(blend, (px, 0))
    # light bottom fade for finish
    grad = Image.new("RGBA", (panel_w, 160), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grad)
    for i in range(160):
        gd.line([(0, i), (panel_w, i)], fill=(5, 8, 13, int(210 * (i / 160) ** 1.5)))
    img.alpha_composite(grad, (px, H - 160))

def frame(d):
    d.rounded_rectangle([16, 16, W - 16, H - 16], radius=20, outline=(232, 163, 61, 54), width=2)

def build(spec):
    theme = spec.get("theme", "night")
    img = bg(theme)
    art = spec.get("art")
    if art:
        art_panel(img, art)
    d = ImageDraw.Draw(img, "RGBA")
    frame(d)

    has_art = bool(art)
    maxw = 492 if has_art else 980
    x0 = 64 if has_art else 110
    cx = x0 + (maxw / 2) if not has_art else x0
    align_center = not has_art

    # brand top
    if align_center:
        bf = marker(34)
        tw = d.textlength("LEON", font=bf) + d.textlength("LINK", font=bf) - 4
        draw_brand(d, (W - tw) / 2, 46, 34)
        y = 106
    else:
        draw_brand(d, x0, 48, 34)
        y = 106

    # kicker
    kf = cinzel(17, 800)
    ktext = spec["kicker"].upper()
    tracked(d, ((W / 2 - 40) if align_center else x0 + 2, y), ktext, kf, GOLD, tracking=3.2, anchor_center=align_center)
    y += 36
    # red rule
    if align_center:
        d.rectangle([W / 2 - 34, y, W / 2 + 34, y + 5], fill=RED)
    else:
        d.rectangle([x0, y, x0 + 64, y + 5], fill=RED)
    y += 28

    # title: pick largest size that fits
    title = spec["title"]
    chosen = None
    for size in (66, 62, 58, 54, 50, 46, 42, 38, 34):
        tf = serif(size, 700)
        lines = wrap(d, title, tf, maxw, 4)
        lh = int(size * 1.14)
        if len(lines) <= 4 and (len(lines) < 4 or size <= 50):
            chosen = (tf, lines, lh, size); break
    tf, lines, lh, size = chosen
    for ln in lines:
        if align_center:
            tw = d.textlength(ln, font=tf)
            d.text(((W - tw) / 2, y), ln, font=tf, fill=(255, 252, 244))
        else:
            d.text((x0, y), ln, font=tf, fill=(255, 252, 244))
        y += lh
    y += 14

    # sub
    sub = spec.get("sub", "")
    if sub:
        sf = serif(26, 400)
        slines = wrap(d, sub, sf, maxw, 3)
        for ln in slines:
            if align_center:
                tw = d.textlength(ln, font=sf)
                d.text(((W - tw) / 2, y), ln, font=sf, fill=DIM)
            else:
                d.text((x0, y), ln, font=sf, fill=DIM)
            y += 32
    # footer
    ff = cinzel(18, 700)
    footer = "leonlink.net" + spec.get("path", "")
    if align_center:
        tracked(d, (W / 2 - 40, 560), "LEONLINK.NET", ff, GOLD, tracking=3, anchor_center=True)
    else:
        d.text((x0, 560), "leonlink.net", font=serif(24, 700), fill=GOLD)
        tail = spec.get("path", "")
        if tail:
            d.text((x0 + d.textlength("leonlink.net", font=serif(24, 700)), 562), tail, font=serif(22, 400), fill=DIM)
    out = os.path.join(OUT, spec["slug"] + ".jpg")
    img.convert("RGB").save(out, "JPEG", quality=88, optimize=True, progressive=True)
    print("wrote", os.path.relpath(out, ROOT))

MANIFEST = [
    dict(slug="home", path="/", kicker="The Square · free inside", title="Free Personality Test, Games, Stories & Tools | LeonLink",
         sub="Take the 4-minute personality test. Plus free games, last interviews, stories and tools. No account.",
         art="img/hero-square-night.jpg", page="index.html"),
    dict(slug="personality-test", path="/games/personality-test.html", kicker="After Dark · free personality test",
         title="Free Personality Test — After Dark 16-Type Quiz | LeonLink",
         sub="32 story choices. One honest code. A painted card to match. No account, no ads.",
         art="img/og/art/personality.jpg", page="games/personality-test.html"),
    dict(slug="quizzes", path="/quizzes/", kicker="Know Thyself · free quizzes", title="Quizzes & Personality Tests — Know Thyself | LeonLink",
         sub="Spirit animal, aura color, dog type, toxic trait — plus the After Dark personality test. Free, no account.",
         art="img/quizzes/spirit-animal/wolf.jpg", page="quizzes/index.html"),
    dict(slug="quiz-spirit-animal", path="/quizzes/spirit-animal.html", kicker="Spirit animal · free quiz",
         title="What's Your Spirit Animal? — Free Quiz | LeonLink",
         sub="Twelve quick choices and the cards name the creature that walks beside you. Free, no account.",
         art="img/quizzes/spirit-animal/wolf.jpg", page="quizzes/spirit-animal.html"),
    dict(slug="quiz-aura-color", path="/quizzes/aura-color.html", kicker="Aura color · free quiz",
         title="What Color Is Your Aura? — Free Quiz | LeonLink",
         sub="Twelve quick choices. The cards name the color you're wearing this season. Free, no account.",
         art="img/quizzes/aura-color/blue.jpg", page="quizzes/aura-color.html"),
    dict(slug="quiz-dog-type", path="/quizzes/dog-type.html", kicker="Dog type · free quiz",
         title="What Kind of Dog Are You? — Free Quiz | LeonLink",
         sub="Doorbells, mud, favorite people. The pack tells you which dog you've been all along.",
         art="img/quizzes/dog-type/pitbull.jpg", page="quizzes/dog-type.html"),
    dict(slug="quiz-toxic-trait", path="/quizzes/toxic-trait.html", kicker="Toxic trait · free quiz",
         title="What's Your Toxic Trait? — Free Quiz | LeonLink",
         sub="First answer. Twelve awkward moments and the mirror shows what your friends already know.",
         art="img/quizzes/toxic-trait/ghost.jpg", page="quizzes/toxic-trait.html"),
    dict(slug="visiting-room", path="/visiting-room.html", kicker="The Visiting Room", theme="crime",
         title="The Visiting Room — Last Interviews & Confessions | LeonLink",
         sub="Last interviews, jailhouse confessions, and what death row chaplains hear in the last thirty minutes.",
         art="img/og/art/visiting-room.jpg", page="visiting-room.html"),
    dict(slug="tarots-plus", path="/games/tarots-plus.html", kicker="Know Thyself · free",
         title="Tarots+ — Tarot & Numerology, No Sign-Up | LeonLink",
         sub="A free 78-card tarot reader with no name and no sign-up.",
         art="img/cards/tarots-plus.jpg", page="games/tarots-plus.html"),
    dict(slug="the-loop", path="/games/the-loop.html", kicker="Know Thyself · free", title="The Loop — Know Thyself | LeonLink",
         sub="Honest choices. One direct answer: the loop you keep living in, and the one move out.",
         page="games/the-loop.html"),
    dict(slug="relationship-formula", path="/relationship-formula.html", kicker="The Relationship Formula",
         title="The Relationship Formula | LeonLink Blog",
         sub="Betrayal, the pilot who keeps crash-landing, and what a real apology requires.",
         art="img/cards/relformula.jpg", page="relationship-formula.html"),
    dict(slug="redquiver", path="/games/redquiver.html", kicker="LeonLink Games", title="REDQUIVER — Free Archery Duel RPG | LeonLink",
         sub="A dark fantasy archery duel at real range. Free in your browser.",
         art="img/cards/redquiver.jpg", page="games/redquiver.html"),
    dict(slug="sun-n-fun", path="/games/sun-n-fun.html", kicker="LeonLink Games", title="War Over Bunny Man — Cold Water | LeonLink",
         sub="Turn-based trailer park tactics at the Sun N Fun pond. Six of yours, eight of theirs.",
         art="img/cards/sunnfun.jpg", page="games/sun-n-fun.html"),
    dict(slug="started-from-a-baby", path="/started-from-a-baby.html", kicker="LeonLink Games · life sim",
         title="Started From a Baby — Life Sim",
         sub="Born a baby, die a legend — then play as your heir.",
         art="img/cards/lifesim.jpg", page="started-from-a-baby.html"),
    dict(slug="sootfather", path="/sootfather.html", kicker="LeonLink Games", title="Sootfather — a mafia chimney-sweep RPG | LeonLink Games",
         sub="A mafia chimney-sweep RPG. Take jobs from the Don, sweep turf, fight your way up.",
         art="img/cards/sootfather.jpg", page="sootfather.html"),
    dict(slug="huntline", path="/huntline.html", kicker="LeonLink Games", title="Huntline — a LeonLink game",
         sub="Weapon choices, scope aim, truck-bed round — and the Bunny Man shoots back.",
         art="img/cards/huntline.jpg", page="huntline.html"),
    dict(slug="slingin-turds", path="/slingin-turds.html", kicker="LeonLink Games", title="Flush Royale | LeonLink",
         sub="Fling googly-eyed turds at smug flies in toilet-paper forts. 18 levels.",
         art="img/cards/slinginturds.jpg", page="slingin-turds.html"),
    dict(slug="mushroom-good-boy", path="/games/mushroom-good-boy.html", kicker="LeonLink Games", title="Good Boy — Mushroom Saves Sun N Fun · LeonLink",
         sub="Mushroom saves Sun N Fun five times in one night. Nobody notices.",
         art="img/cards/mushroom-and-friends.jpg", page="games/mushroom-good-boy.html"),
    dict(slug="orbitfall", path="/arcadeline/orbitfall/", kicker="Arcadeline · daily challenge", title="Orbitfall — Free Arcade Space Game | LeonLink",
         sub="One seeded run a day. Same challenge for everyone. Share your score.",
         art="arcadeline/img/orbitfall.jpg", page="arcadeline/orbitfall/index.html"),
    dict(slug="neon-mini-golf", path="/arcadeline/neon-mini-golf.html", kicker="Arcadeline · free", title="Neon Mini Golf - Afterglow Casino and Arcade",
         sub="9 neon holes with bumpers and moving walls. Fewest strokes wins.",
         page="arcadeline/neon-mini-golf.html"),
    dict(slug="neon-centipede", path="/arcadeline/neon-centipede.html", kicker="Arcadeline · free", title="Neon Centipede - Afterglow Casino and Arcade",
         sub="Blast the centipede as it winds through the mushrooms. Every hit splits it.",
         page="arcadeline/neon-centipede.html"),
    dict(slug="torcs", path="/arcadeline/games/torcs-and-thrones/", kicker="Arcadeline · strategy", title="Torcs & Thrones — Gaul, 58 BC",
         sub="Gaul, 58 BC. Unite the tribes, keep your bloodline alive, outlast the legions.",
         art="arcadeline/img/cards/torcs.jpg", page="arcadeline/games/torcs-and-thrones/index.html"),
    dict(slug="games", path="/games.html", kicker="The Arcade", title="Afterglow · LeonLink games",
         sub="Arcade, casino, strategy, life sim and more. Free in your browser.",
         art="img/cards/arcadeline.jpg", page="games.html"),
    dict(slug="blog", path="/blog.html", kicker="The Blog", title="Essays on History, Science, Religion & Life | LeonLink",
         sub="History, science, religion, relationships — with sources and a vote at the end.",
         art="img/cards/borrowed-fire.jpg", page="blog.html"),
    dict(slug="ebooks", path="/ebooks.html", kicker="The Ebook Store", title="LeonLink Ebook Store: Hand-Picked Kindle Reads",
         sub="Thrillers, self-improvement, money, sci-fi and military history — by mood.",
         art="img/ebook-art.jpg", page="ebooks.html"),
    dict(slug="jokes", path="/jokes.html", kicker="The Joke Drawer · free", title="565 Dad Jokes, Pickup Lines & Dirty Jokes | LeonLink",
         sub="565 jokes in three drawers. Make a share card and make a friend groan. Free, no account.",
         page="jokes.html"),
    dict(slug="quotes", path="/quotes.html", kicker="The Human Condition · free", title="The Human Condition — Quotes by Type of Person | LeonLink",
         sub="80 sharp quotes. 46 people. Eight types. Painted cards and share cards for every one.",
         art="img/quotes-night.jpg", page="quotes.html"),
    dict(slug="poetry-corner", path="/poetry-corner.html", kicker="The Poetry Corner", title="The Poetry Corner — LeonLink",
         sub="Readers bring poems. Stonewall curates the ones that bleed true.",
         art="img/cards/poetrycorner.jpg", page="poetry-corner.html"),
    dict(slug="kids", path="/kids/", kicker="Kids Corner · free", title="Safe games for kids.",
         sub="Free, kid-safe games and sing-along songs. No ads, no login, no data.",
         art="img/mushroom-clearing.jpg", page="kids/index.html"),
    dict(slug="invoice-generator", path="/invoice-generator.html", kicker="Free tool · no account",
         title="Free Invoice Generator — No Account Needed | LeonLink",
         sub="Fill it in, print or save as PDF. No account needed, no forced watermark.",
         page="invoice-generator.html"),
    dict(slug="estimate-generator", path="/estimate-generator.html", kicker="Free tool · no account",
         title="Free Estimate Generator — No Account Needed | LeonLink",
         sub="A clean quote in two minutes. Print or save as PDF. No account.",
         page="estimate-generator.html"),
    dict(slug="before-after-viewer", path="/before-after-viewer.html", kicker="Free tool · no account",
         title="Free Before & After Photo Compare Tool | LeonLink",
         sub="Drag the slider, download the finished card. Photos never leave your device.",
         art="img/cards/t-beforeafter.jpg", page="before-after-viewer.html"),
    dict(slug="chimney-inspection-checklist", path="/chimney-inspection-checklist.html", kicker="Free tool · printable",
         title="Free Chimney Inspection Checklist (Printable) | LeonLink",
         sub="A printable Level 1 and Level 2 visual check, based on NFPA 211.",
         page="chimney-inspection-checklist.html"),
    dict(slug="qr-code-generator", path="/qr-code-generator.html", kicker="Free tool · no account",
         title="Free QR Code Generator — PNG or SVG Download | LeonLink",
         sub="Any link, text, Wi-Fi or phone number. Download PNG or SVG.",
         page="qr-code-generator.html"),
    dict(slug="influential-100", path="/journal/top-50-influential-people.html", kicker="Blog · History · The Long List",
         title="The 100 Most Influential People in History | LeonLink Blog",
         sub="Ranked by impact — and by how much of it they actually planned. Searchable, arguable, sourced.",
         art="img/cards/borrowed-fire.jpg", page="journal/top-50-influential-people.html"),
    dict(slug="influential-200", path="/journal/top-200-influential-people.html", kicker="Blog · History · The Long List · Part 2",
         title="The Next 100 Most Influential People (#101–200) | LeonLink",
         sub="Ranks 101 to 200: the specialists, the resisters and the builders. Searchable, arguable, sourced.",
         art="img/cards/abrahamic.jpg", page="journal/top-200-influential-people.html"),
    dict(slug="pocketforge", path="/pocketforge/", kicker="Free tool · no account",
         title="PocketForge — Build Apps Offline · LeonLink",
         sub="Build real apps on your phone, fully offline. 17 templates, design studio, editor and live preview.",
         art="img/hero-square-night.jpg", page="pocketforge/index.html"),
]

CRIME = [
    ("berkowitz-son-of-hope", "Son of Sam: Son of Hope for almost forty years | LeonLink",
     "Forty years, no parole to gain. At what point does a conversion stop being a con?"),
    ("btk-factor-x", "BTK ran his church council, then blamed Factor X",
     "Dennis Rader blamed a demon called Factor X. Demon, disease, or evil with a cover story?"),
    ("bundy-last-interview", "Bundy's last night: a preacher, not a reporter | LeonLink",
     "He blamed pornography to Dobson, then told the FBI the opposite the night before."),
    ("dahmer-baptized", "Dahmer baptized in prison. The pastor believed him",
     "May 10, 1994. If he truly repented, is he forgiven?"),
    ("death-row-chaplains", "What chaplains hear in the last thirty minutes on death row",
     "What Texas death row chaplains hear in the last thirty minutes."),
    ("karla-faye-tucker-face-to-face", "Karla Faye Tucker: Pope pleaded, Texas said no | LeonLink",
     "Karla Faye Tucker converted on death row. Texas executed her anyway."),
    ("kemper-locked-cell", "FBI man locked in with Ed Kemper. The buzzer was dead",
     "The buzzer didn't work. \"I could screw your head off,\" Kemper said."),
    ("last-meal-texas", "Brewer ordered a feast, ate none; Texas ended last meals",
     "Lawrence Brewer's uneaten feast, and one spiteful man taking something human away."),
    ("manson-im-the-pope", "\"I'm the pope.\" Manson never repented, never shut up.",
     "Manson's 1989 interview clips won't die. Because he's crazy — or because he was right?"),
    ("ridgway-forgiven-in-court", "One father forgave the Green River Killer, and he cried",
     "And the stone-faced killer wept. Was Robert Rule freeing himself?"),
    ("wuornos-last-interview", "Aileen Wuornos: 'The cops let me keep killing' | LeonLink",
     "Her final interview, filmed a day before her 2002 execution."),
]
for slug, title, sub in CRIME:
    MANIFEST.append(dict(slug="vr-" + slug, path="/visiting-room/" + slug + ".html", kicker="The Visiting Room",
                         theme="crime", title=title, sub=sub, page="visiting-room/" + slug + ".html"))

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    only = set(sys.argv[1:])
    for spec in MANIFEST:
        if only and spec["slug"] not in only:
            continue
        build(spec)

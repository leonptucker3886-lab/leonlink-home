#!/usr/bin/env python3
"""Build vertical 1080x1920 short clips for The Visiting Room stories.

Each clip: 6-7 text beats (hook, facts, quote, question, end card) with a
soft crossfade, gentle zoom and a quiet generated ambient bed.
Output: visiting-room/clips/<slug>.mp4 + visiting-room/clips/_meta.json

Usage: python3 scripts/make_clips.py [slug ...]
"""
import os, sys, json, math, wave, subprocess, tempfile, shutil, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import imageio_ffmpeg

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTDIR = os.path.join(ROOT, "visiting-room", "clips")
FONTS = os.environ.get("LL_FONTS") or (os.path.join(ROOT, "scripts", "fonts") if os.path.isdir(os.path.join(ROOT, "scripts", "fonts")) else "/tmp/llfonts")
W, H, FPS = 1080, 1920, 30
FADE = 0.5

GOLD = (232, 163, 61)
RED = (179, 35, 42)
INK = (243, 234, 216)
DIM = (201, 191, 168)
NIGHT = (8, 12, 19)
PAPER = (247, 238, 218)
PAPER_INK = (30, 38, 56)

def font(name, size, wght=None):
    f = ImageFont.truetype(os.path.join(FONTS, name), size)
    if wght is not None:
        try: f.set_variation_by_axes([wght])
        except Exception: pass
    return f

def marker(s): return font("PermanentMarker-Regular.ttf", s)
def serif(s, w=400): return font("EBGaramond.ttf", s, w)
def cinzel(s, w=700): return font("Cinzel.ttf", s, w)
def deco(s): return font("CinzelDecorative-Bold.ttf", s)

def background(seed=1):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    base = np.zeros((H, W, 3), dtype=np.float32)
    v = y / H
    base[..., 0] = 11 * (1 - v) + 6 * v
    base[..., 1] = 15 * (1 - v) + 8 * v
    base[..., 2] = 23 * (1 - v) + 13 * v
    def glow(cx, cy, rad, col, amt, power=2.0):
        d = np.sqrt(((x - cx) / rad) ** 2 + ((y - cy) / rad) ** 2)
        m = np.clip(1 - d, 0, 1) ** power * amt
        for i in range(3): base[..., i] += col[i] * m
    glow(W * 0.82, H * 0.12, 900, RED, 0.5, 2.2)
    glow(W * 0.12, H * 0.9, 820, (120, 76, 22), 0.3, 2.2)
    glow(W * 0.5, H * 0.45, 1100, (60, 45, 30), 0.12, 2.0)
    vx = np.clip(1.12 - 0.42 * ((x - W / 2) / (W / 2)) ** 2 - 0.3 * ((y - H / 2) / (H / 2)) ** 2, 0.45, 1.0)
    for i in range(3): base[..., i] *= vx
    rng = np.random.default_rng(seed)
    grain = rng.normal(0, 3.2, (H, W, 1)).astype(np.float32)
    base = np.clip(base + grain, 0, 255).astype(np.uint8)
    return Image.fromarray(base, "RGB").convert("RGBA")

def tracked(d, xy, text, f, fill, tracking=4, center=False):
    total = sum(d.textlength(ch, font=f) + tracking for ch in text) - tracking
    x, y = xy
    if center: x -= total / 2
    for ch in text:
        d.text((x, y), ch, font=f, fill=fill)
        x += d.textlength(ch, font=f) + tracking
    return total

def wrap(d, text, f, maxw, maxlines=12):
    lines, cur = [], ""
    for word in text.split():
        test = (cur + " " + word).strip()
        if d.textlength(test, font=f) <= maxw or not cur:
            cur = test
        else:
            lines.append(cur); cur = word
    if cur: lines.append(cur)
    if len(lines) > maxlines:
        lines = lines[:maxlines]
        lines[-1] = lines[-1].rstrip(".,;:") + "…"
    return lines

def fit(d, text, fontfn, maxw, sizes, maxlines=10):
    for s in sizes:
        f = fontfn(s)
        lines = wrap(d, text, f, maxw, maxlines)
        longest = max(d.textlength(l, font=f) for l in lines) if lines else 0
        if len(lines) <= maxlines and longest <= maxw:
            return f, lines, s
    f = fontfn(sizes[-1])
    return f, wrap(d, text, f, maxw, maxlines), sizes[-1]

def chrome(img, d, slug, idx, total):
    # gold hairline frame
    d.rounded_rectangle([38, 38, W - 38, H - 38], radius=30, outline=(232, 163, 61, 70), width=3)
    # brand header
    bf = marker(42)
    w1 = d.textlength("LEON", font=bf); w2 = d.textlength("LINK", font=bf)
    bx = (W - (w1 + w2 - 4)) / 2
    d.text((bx, 96), "LEON", font=bf, fill=INK); d.text((bx + w1 - 4, 96), "LINK", font=bf, fill=GOLD)
    tracked(d, (W / 2, 166), "THE VISITING ROOM", cinzel(25, 800), GOLD, tracking=7, center=True)
    # progress dots
    y = 1796
    n = total; gap = 26
    x0 = W / 2 - (n - 1) * gap / 2
    for i in range(n):
        c = GOLD if i == idx else (90, 84, 72)
        d.ellipse([x0 + i * gap - 5, y - 5, x0 + i * gap + 5, y + 5], fill=c)
    # footer
    d.text((W / 2, 1828), "Sources in the story. Conjecture is labeled.", font=serif(26, 400), fill=(150, 140, 120), anchor="ma")

def scene(beat, slug, idx, total, seed):
    img = background(seed)
    d = ImageDraw.Draw(img, "RGBA")
    style = beat.get("style", "body")
    text = beat["text"]
    if style == "end":
        chrome(img, d, slug, idx, total)
        f = marker(110)
        w1 = d.textlength("LEON", font=f); w2 = d.textlength("LINK", font=f)
        bx = (W - (w1 + w2 - 8)) / 2
        d.text((bx, 560), "LEON", font=f, fill=INK); d.text((bx + w1 - 8, 560), "LINK", font=f, fill=GOLD)
        d.rectangle([W / 2 - 70, 730, W / 2 + 70, 738], fill=RED)
        tf = deco(58)
        lines = wrap(d, "THE VISITING ROOM", tf, 900, 2)
        y = 800
        for ln in lines:
            d.text((W / 2, y), ln, font=tf, fill=(255, 250, 238), anchor="ma"); y += 74
        y += 46
        sf = serif(60, 600)
        for ln in wrap(d, text or "Read the full story.", sf, 880, 4):
            d.text((W / 2, y), ln, font=sf, fill=INK, anchor="ma"); y += 70
        y += 40
        uf = serif(46, 700)
        d.text((W / 2, y), "leonlink.net/visiting-room", font=uf, fill=GOLD, anchor="ma"); y += 66
        d.text((W / 2, y), "New stories in the square.", font=serif(34, 400), fill=DIM, anchor="ma")
        return img

    if style == "question":
        chrome(img, d, slug, idx, total)
        qf = serif(64, 700)
        lines = wrap(d, text, qf, 800, 12)
        lh = 78
        card_h = 150 + len(lines) * lh + 70
        top = (H - card_h) / 2 + 20
        d.rounded_rectangle([78, top, W - 78, top + card_h], radius=22, fill=PAPER + (250,))
        d.rounded_rectangle([78, top, W - 78, top + card_h], radius=22, outline=(120, 92, 40, 180), width=3)
        tracked(d, (W / 2, top + 46), "YOUR TAKE", cinzel(27, 800), (140, 26, 32), tracking=7, center=True)
        d.rectangle([W / 2 - 46, top + 92, W / 2 + 46, top + 97], fill=(140, 26, 32))
        y = top + 150
        for ln in lines:
            d.text((W / 2, y), ln, font=qf, fill=PAPER_INK, anchor="ma"); y += lh
        d.text((W / 2, top + card_h - 60), "Read the full story — leonlink.net/visiting-room", font=serif(29, 600), fill=(96, 78, 48), anchor="ma")
        return img

    if style == "quote":
        chrome(img, d, slug, idx, total)
        qf = serif(60, 400)
        try:
            qf.set_variation_by_axes([400])
        except Exception: pass
        lines = wrap(d, text, qf, 760, 14)
        lh = 76
        by = beat.get("by", "")
        card_h = 200 + len(lines) * lh + (74 if by else 60)
        top = max(280, (H - card_h) / 2)
        d.rounded_rectangle([72, top, W - 72, top + card_h], radius=20, fill=(18, 12, 16, 225))
        d.rounded_rectangle([72, top, W - 72, top + card_h], radius=20, outline=(232, 163, 61, 140), width=3)
        tracked(d, (W / 2, top + 40), beat.get("label", "IN HIS WORDS"), cinzel(25, 800), GOLD, tracking=7, center=True)
        d.rectangle([W / 2 - 40, top + 86, W / 2 + 40, top + 91], fill=RED)
        y = top + 132
        for ln in lines:
            d.text((W / 2, y), ln, font=qf, fill=(255, 244, 222), anchor="ma"); y += lh
        if by:
            d.text((W / 2, y + 26), by, font=serif(34, 600), fill=GOLD, anchor="ma")
        return img

    # hook / body
    chrome(img, d, slug, idx, total)
    if style == "hook":
        f, lines, size = fit(d, text, lambda s: serif(s, 700), 880, [96, 92, 88, 84, 80, 76, 70, 64, 58], 9)
        lh = int(size * 1.16)
        color = (255, 252, 244)
        label = "THE STORY"
    else:
        f, lines, size = fit(d, text, lambda s: serif(s, 400), 880, [72, 68, 64, 60, 56, 52, 48], 11)
        lh = int(size * 1.24)
        color = INK
        label = None
    block_h = len(lines) * lh
    top = (H - block_h) / 2 - 14
    if style == "hook":
        y = top - 84
        tracked(d, (W / 2, y), label, cinzel(26, 800), GOLD, tracking=8, center=True)
        d.rectangle([W / 2 - 52, y + 52, W / 2 + 52, y + 58], fill=RED)
        top += 8
    y = top
    for ln in lines:
        d.text((W / 2, y), ln, font=f, fill=color, anchor="ma"); y += lh
    return img

def make_audio(path, dur, base=55.0):
    sr = 44100
    n = int(dur * sr)
    t = np.arange(n, dtype=np.float64) / sr
    sig = np.zeros(n)
    lfo = 0.55 + 0.45 * np.sin(2 * np.pi * 0.045 * t - 0.7)
    lfo2 = 0.5 + 0.5 * np.sin(2 * np.pi * 0.03 * t)
    sig += 0.50 * np.sin(2 * np.pi * base * t) * lfo
    sig += 0.22 * np.sin(2 * np.pi * base * 1.5 * t + 0.4) * lfo2
    sig += 0.14 * np.sin(2 * np.pi * base * 2.0 * t + 1.1) * (1 - lfo * 0.5)
    sig += 0.06 * np.sin(2 * np.pi * base * 4.0 * t) * lfo2
    rng = np.random.default_rng(7)
    air = rng.normal(0, 1, n)
    # cheap low-pass
    k = np.ones(180) / 180
    air = np.convolve(air, k, mode="same")
    sig += 0.35 * air * lfo2
    # slow swells every ~5s
    swell = 0.8 + 0.2 * np.sin(2 * np.pi * 0.18 * t)
    sig *= swell
    # fades
    fi = int(1.2 * sr); fo = int(1.8 * sr)
    env = np.ones(n)
    env[:fi] = np.linspace(0, 1, fi)
    env[-fo:] = np.linspace(1, 0, fo)
    sig *= env
    peak = np.max(np.abs(sig)) or 1.0
    sig = sig / peak * 0.20
    pcm = (sig * 32767).astype(np.int16)
    with wave.open(path, "w") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())

def render_clip(clip):
    slug = clip["slug"]
    beats = clip["beats"]
    eff = []
    for i, b in enumerate(beats):
        dur = b.get("dur", 5.4)
        if i == 0: dur = b.get("dur", 4.6)
        eff.append(dur)
    total = sum(eff) - (len(beats) - 1) * FADE
    tmp = tempfile.mkdtemp(prefix="llclip-")
    try:
        scenes = []
        for i, b in enumerate(beats):
            im = scene(b, slug, i, len(beats), seed=100 + i + (hash(slug) % 97))
            p = os.path.join(tmp, "s%02d.png" % i)
            im.convert("RGB").save(p)
            scenes.append(p)
        wav = os.path.join(tmp, "audio.wav")
        make_audio(wav, total, base=clip.get("base", 55.0))
        ff = imageio_ffmpeg.get_ffmpeg_exe()
        cmd = [ff, "-y", "-hide_banner", "-loglevel", "error"]
        for i, p in enumerate(scenes):
            cmd += ["-loop", "1", "-framerate", str(FPS), "-t", "%.3f" % (eff[i] + 0.2), "-i", p]
        cmd += ["-i", wav]
        fc = []
        for i, d in enumerate(eff):
            frames = int(math.ceil((d + 0.2) * FPS))
            fc.append("[%d:v]scale=1188:2112,zoompan=z='min(1+0.00030*in,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=%dx%d:fps=%d,setsar=1,format=yuv420p[v%d]" % (i, W, H, FPS, i))
        prev = "v0"
        for k in range(len(scenes) - 1):
            off = sum(eff[:k + 1]) - (k + 1) * FADE
            outl = "vx%d" % k
            fc.append("[%s][v%d]xfade=transition=fade:duration=%.3f:offset=%.3f[%s]" % (prev, k + 1, FADE, off, outl))
            prev = outl
        fc.append("[%s]fade=t=in:st=0:d=0.35,fade=t=out:st=%.3f:d=0.7[vout]" % (prev, total - 0.7))
        audio_idx = len(scenes)
        cmd += ["-filter_complex", ";".join(fc), "-map", "[vout]", "-map", "%d:a" % audio_idx,
                "-c:v", "libx264", "-preset", "medium", "-crf", "27", "-pix_fmt", "yuv420p", "-r", str(FPS),
                "-c:a", "aac", "-b:a", "96k", "-t", "%.3f" % total, "-movflags", "+faststart",
                os.path.join(OUTDIR, slug + ".mp4")]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0:
            print("FFMPEG FAIL", slug, r.stderr[-800:]); return False
        mp4 = os.path.join(OUTDIR, slug + ".mp4")
        subprocess.run([ff, "-y", "-hide_banner", "-loglevel", "error", "-ss", "1.2", "-i", mp4,
                        "-frames:v", "1", "-q:v", "3", os.path.join(OUTDIR, slug + ".jpg")], capture_output=True)
        print("wrote clips/%s.mp4  %.1fs  %.2f MB" % (slug, total, os.path.getsize(mp4) / 1e6))
        return True
    finally:
        shutil.rmtree(tmp, ignore_errors=True)

CLIPS = [
 dict(slug="bundy-last-interview", title="17 hours before the chair, Bundy asked for a preacher — not a reporter", caption="17 hours before the chair, Ted Bundy asked for a preacher — not a reporter. The night before, he told the FBI the opposite. Was that a confession, or his last con? Read the full story: https://www.leonlink.net/visiting-room/bundy-last-interview.html", beats=[
   dict(style="hook", text="17 hours before the chair, Ted Bundy asked for a preacher — not a reporter.", dur=5.0),
   dict(style="body", text="January 23, 1989. Reporters are camped outside Florida State Prison. Bundy turns them all down and asks for one man: James Dobson.", dur=5.8),
   dict(style="body", text="Then Bundy gives him the sermon Dobson came for: violent pornography made him, he says. It started with magazines at 12 or 13.", dur=5.8),
   dict(style="body", text="Here is the part that gets shared less. The night before, Bundy told FBI profiler Bill Hagmaier pornography played a negligible role.", dur=6.0),
   dict(style="body", text="In a 1977 letter, he wrote he had barely ever picked up such a magazine.", dur=4.8),
   dict(style="question", text="Was that a confession, or Bundy's last con? And if a killer tells you what you already believe — do you believe him faster?", dur=6.2),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="dahmer-baptized", title="Dahmer was baptized in a prison whirlpool. The pastor believed him.", caption="May 10, 1994. Jeffrey Dahmer climbed into a prison whirlpool and was baptized. Pastor Roy Ratcliff has never backed off his verdict: the conversion was sincere. If he truly repented, is he forgiven? Read the full story: https://www.leonlink.net/visiting-room/dahmer-baptized.html", beats=[
   dict(style="hook", text="Jeffrey Dahmer was baptized in a prison whirlpool. The pastor believed him.", dur=5.0),
   dict(style="body", text="May 10, 1994. Columbia Correctional Institution, Wisconsin. The chaplain's wife sews him a white garment. Only his head sticks out of the water.", dur=6.0),
   dict(style="body", text="Pastor Roy Ratcliff asks him the only question that matters: why? Dahmer says he needs his sins washed away.", dur=5.6),
   dict(style="body", text="Ratcliff comes back every week. That November, another inmate beats Dahmer to death. Ratcliff does the funeral.", dur=5.8),
   dict(style="quote", label="THE PASTOR'S VERDICT", text="He has never backed off his verdict: the conversion was sincere.", by="Roy Ratcliff, on Jeffrey Dahmer", dur=5.2),
   dict(style="question", text="If Dahmer truly repented, is he forgiven? Or are some things past forgiving — and if so, who drew that line?", dur=6.2),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="btk-factor-x", title="BTK ran the church council. Then he blamed a demon called Factor X.", caption="Dennis Rader was a married city compliance officer and president of his church council. He also murdered ten people. Then he blamed a demon called Factor X. Demon, disease, or evil with a cover story? Read the full story: https://www.leonlink.net/visiting-room/btk-factor-x.html", beats=[
   dict(style="hook", text="BTK ran the church council. Then he blamed a demon called Factor X.", dur=5.0),
   dict(style="body", text="For thirty years, Wichita hunted BTK. Dennis Rader was married, a city compliance officer, and president of his church council.", dur=5.8),
   dict(style="body", text="He murdered ten people between 1974 and 1991. A floppy disk he mailed got traced to his church computer in 2005.", dur=5.8),
   dict(style="body", text="At sentencing he talked for nearly half an hour — still in love with his own story.", dur=5.2),
   dict(style="question", text="Demon, disease, or just evil with a good cover story? And how many more like him are sitting in a pew right now?", dur=6.2),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="kemper-locked-cell", title="The FBI man was locked in a cell with Ed Kemper. The buzzer didn't work.", caption="Robert Ressler helped invent criminal profiling. On his third visit with Ed Kemper, the hidden buzzer didn't work: \"I could screw your head off and place it on the table to greet the guard.\" Read the full story: https://www.leonlink.net/visiting-room/kemper-locked-cell.html", beats=[
   dict(style="hook", text="The FBI man was locked in a cell with Ed Kemper. The buzzer didn't work.", dur=5.0),
   dict(style="body", text="Robert Ressler helped invent criminal profiling. On his third visit with Kemper, he pressed the hidden buzzer. Nothing. He pressed again. Nothing.", dur=6.2),
   dict(style="quote", label="IN HIS WORDS", text="Relax. They're changing the shift... If I went apeshit in here, you'd be in a lot of trouble, wouldn't you? I could screw your head off and place it on the table to greet the guard.", by="Ed Kemper to Robert Ressler, as Ressler recounted it", dur=8.0),
   dict(style="body", text="Ressler talked his way through it. The guard came. He walked out shaken and unharmed.", dur=5.4),
   dict(style="question", text="Kemper understands himself better than anyone who ever studied him. Does that make him more dangerous — or the only honest one in the room?", dur=6.4),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="death-row-chaplains", title="\"You have six hours left.\" What chaplains hear in the last thirty minutes.", caption="Texas death row chaplain Richard Lopez sat with men on execution day and said it plain: you have six hours left. He says men who resisted for years surrendered at the end — even in the last thirty minutes. Read the full story: https://www.leonlink.net/visiting-room/death-row-chaplains.html", beats=[
   dict(style="hook", text="\"You have six hours left.\" What chaplains hear in the last thirty minutes.", dur=5.0),
   dict(style="body", text="Richard Lopez was a Catholic chaplain on Texas death row at Huntsville through the nineties.", dur=5.4),
   dict(style="body", text="On execution day he would sit with each man and say it plain: you have six hours left, anything you want to talk about?", dur=5.8),
   dict(style="body", text="He says men who resisted for years surrendered at the end — even in the last thirty minutes.", dur=5.6),
   dict(style="question", text="Last-minute repentance — real, or a scared man grabbing the only rope left? Does it matter, if it works?", dur=6.2),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="last-meal-texas", title="He ordered a feast, ate none of it, and Texas ended last meals forever.", caption="September 21, 2011. Lawrence Brewer's last meal request ended Texas custom last meals for everyone after him. He ate none of it. Was ending last meals justice, or spite? Read the full story: https://www.leonlink.net/visiting-room/last-meal-texas.html", beats=[
   dict(style="hook", text="He ordered a feast, ate none of it, and Texas ended last meals forever.", dur=5.0),
   dict(style="body", text="September 21, 2011. Lawrence Brewer, executed for the dragging death of James Byrd Jr.", dur=5.2),
   dict(style="body", text="His request: two chicken-fried steaks, a triple-meat bacon cheeseburger, a cheese omelet, fried okra, a pound of barbecue, three fajitas.", dur=6.4),
   dict(style="body", text="Then a meat lover's pizza, three root beers, a pint of Blue Bell ice cream, and peanut butter fudge with crushed peanuts.", dur=6.4),
   dict(style="body", text="He ate none of it. Texas stopped custom last meals for everyone after him.", dur=5.2),
   dict(style="question", text="Was ending last meals justice, or did one spiteful man get to take something human away from everyone after him?", dur=6.2),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="manson-im-the-pope", title="\"I'm the pope.\" Manson never repented, never converted, never shut up.", caption="In a 1989 interview, Charles Manson was asked about God: \"I'm the pope. I'm ten times the pope. I'm fifty times the pope.\" Why do his clips still pull millions of views? Read the full story: https://www.leonlink.net/visiting-room/manson-im-the-pope.html", beats=[
   dict(style="hook", text="\"I'm the pope.\" Manson never repented, never converted, never shut up.", dur=5.0),
   dict(style="body", text="In his 1989 interview with Penny Daniels, he is asked about God and answers like a man auditioning.", dur=5.6),
   dict(style="quote", label="IN HIS WORDS", text="We use the word God. God hooks all the other words up. I'm the pope. I'm ten times the pope. I'm fifty times the pope.", by="Charles Manson to Penny Daniels, 1989", dur=7.2),
   dict(style="body", text="Half of it is word salad. The other half sounds uncomfortably like things people say now, on the internet.", dur=5.6),
   dict(style="question", text="Why do Manson clips still pull millions of views — because he's crazy, or because pieces of what he said stopped sounding crazy?", dur=6.4),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="karla-faye-tucker-face-to-face", title="The Pope and Pat Robertson asked Texas to spare her. Texas said no.", caption="February 3, 1998. Karla Faye Tucker converted on death row, counseled other inmates, and drew pleas from the Pope and Pat Robertson. Texas executed her anyway. Read the full story: https://www.leonlink.net/visiting-room/karla-faye-tucker-face-to-face.html", beats=[
   dict(style="hook", text="The Pope and Pat Robertson asked Texas to spare her. Texas said no.", dur=5.0),
   dict(style="body", text="February 3, 1998. Karla Faye Tucker was about to become the first woman Texas had executed since the Civil War.", dur=5.8),
   dict(style="body", text="Fourteen years earlier she helped murder two people with a pickax during a drug-soaked break-in. She never denied it.", dur=5.8),
   dict(style="body", text="She converted in jail, counseled other inmates, and married her prison minister. Pat Robertson backed her.", dur=5.6),
   dict(style="question", text="If a person truly becomes someone else on death row, who exactly is the state executing — and does the answer change anything?", dur=6.4),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="ridgway-forgiven-in-court", title="Forty-eight families spoke. One father forgave the Green River Killer — and he cried.", caption="December 18, 2003. Robert Rule's daughter Linda was 16 when Gary Ridgway killed her. He stood up in court and forgave him. The stone-faced killer wept. Read the full story: https://www.leonlink.net/visiting-room/ridgway-forgiven-in-court.html", beats=[
   dict(style="hook", text="Forty-eight families spoke. One father forgave the Green River Killer — and he cried.", dur=5.0),
   dict(style="body", text="December 18, 2003. Gary Ridgway pleaded guilty to 48 murders to escape the death penalty.", dur=5.2),
   dict(style="body", text="Robert Rule's daughter Linda was 16 when Ridgway killed her. He worked as a store Santa Claus.", dur=5.4),
   dict(style="body", text="Ridgway, dry-eyed through hours of fury, took off his glasses and wiped tears.", dur=5.2),
   dict(style="question", text="Was Robert Rule freeing himself, or giving Ridgway something he never earned? Can it be both?", dur=6.2),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="wuornos-last-interview", title="The day before they executed Aileen Wuornos, she said the cops let her keep killing.", caption="October 8, 2002. In her final interview, Aileen Wuornos claimed police knew her after the first killing and let her kill the rest. That claim has never been substantiated. Read the full story: https://www.leonlink.net/visiting-room/wuornos-last-interview.html", beats=[
   dict(style="hook", text="The day before they executed Aileen Wuornos, she said the cops let her keep killing.", dur=5.2),
   dict(style="body", text="October 8, 2002. Filmmaker Nick Broomfield sits down with her one last time. She has stopped her appeals.", dur=5.6),
   dict(style="body", text="She claims police knew her after the first killing and let her kill the rest — to turn her into a serial killer worth books and movies.", dur=6.4),
   dict(style="body", text="That claim has never been substantiated. It is her claim, labeled as such.", dur=4.8),
   dict(style="question", text="Competent to die, or a woman the system found easier to execute than to understand? Who gets to decide which?", dur=6.2),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
 dict(slug="berkowitz-son-of-hope", title="Son of Sam says he's Son of Hope now. He's been saying it for almost forty years.", caption="David Berkowitz killed six people and wounded seven. He says he became a Christian in 1987 and has never had a parole board to perform for. At what point does a conversion stop being a con? Read the full story: https://www.leonlink.net/visiting-room/berkowitz-son-of-hope.html", beats=[
   dict(style="hook", text="Son of Sam says he's Son of Hope now. He's been saying it for almost forty years.", dur=5.0),
   dict(style="body", text="Summer of 1977. David Berkowitz killed six people and wounded seven. Sentence: over 300 years.", dur=5.2),
   dict(style="body", text="He says he became a Christian in 1987. He is never getting out either way. No parole board to perform for.", dur=5.6),
   dict(style="body", text="He spends decades counseling inmates and answering letters from troubled kids.", dur=5.2),
   dict(style="question", text="At what point does a conversion stop being a con — or does it never?", dur=6.0),
   dict(style="end", text="Read the full story.", dur=4.6),
 ]),
]

if __name__ == "__main__":
    os.makedirs(OUTDIR, exist_ok=True)
    only = set(sys.argv[1:])
    ok = 0
    for c in CLIPS:
        if only and c["slug"] not in only: continue
        if render_clip(c): ok += 1
    meta = [dict(slug=c["slug"], title=c["title"], caption=c["caption"]) for c in CLIPS]
    open(os.path.join(OUTDIR, "_meta.json"), "w", encoding="utf-8").write(json.dumps(meta, indent=1))
    print("done", ok, "clips")

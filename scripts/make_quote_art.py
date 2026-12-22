#!/usr/bin/env python3
"""Make custom painted-style tarot card art for each person in quotes/data/quotes.json.
Each card gets: night gradient tinted with the person's accent, gold starfield,
double gold frame, a category line emblem, a halo ring, and the person's monogram.
Run: python3 scripts/make_quote_art.py
Output: img/quotes/<slug>.jpg (880x1184)."""
import json, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "quotes/data/quotes.json")
OUT = os.path.join(ROOT, "img/quotes")
FONT = os.path.join(ROOT, "scripts/fonts/CinzelDecorative-Bold.ttf")
W, H, S = 880, 1184, 2
GOLD = (232, 163, 61)
GOLD_L = (246, 206, 138)
CREAM = (243, 234, 216)
NIGHT = (12, 20, 32)
INK = (16, 24, 36)


def hex2rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)


def _rgb(c):
    if isinstance(c, str):
        c = c.lstrip("#")
        return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
    return c


def rgb_mix(a, b, t):
    a, b = _rgb(a), _rgb(b)
    return tuple(int(round(a[i] * (1 - t) + b[i] * t)) for i in range(3))


def make_bg(accent, seed):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    x = (xx + 0.5) / W
    y = (yy + 0.5) / H
    top = np.array([19, 32, 49], np.float32)
    bot = np.array([6, 10, 17], np.float32)
    base = top[None, None, :] * (1 - y[..., None]) + bot[None, None, :] * y[..., None]
    acc = hex2rgb(accent)
    gold = np.array(GOLD, np.float32)
    d = np.sqrt(((x - 0.5) * 1.05) ** 2 + ((y - 0.345) * (H / W)) ** 2)
    base += (np.clip(1 - d / 0.62, 0, 1) ** 2.2)[..., None] * acc * 0.46
    d2 = np.sqrt(((x - 0.5) * 1.25) ** 2 + ((y - 0.80) * (H / W) * 1.45) ** 2)
    base += (np.clip(1 - d2 / 0.55, 0, 1) ** 2.5)[..., None] * gold * 0.12
    # soft watercolor blobs in the glow
    for _ in range(9):
        bx, by = rng.uniform(0.12, 0.88), rng.uniform(0.08, 0.62)
        br = rng.uniform(0.10, 0.26)
        bd = np.sqrt((x - bx) ** 2 + ((y - by) * (W / H)) ** 2) / br
        m = np.clip(1 - bd, 0, 1) ** 2 * rng.uniform(0.06, 0.18)
        base += m[..., None] * (acc * 0.5 + gold * 0.2)
    base += rng.normal(0, 3.0, (H, W, 1)).astype(np.float32)
    vig = np.clip(1.06 - 0.28 * ((xx - W / 2) / (W / 2)) ** 2 - 0.22 * ((yy - H / 2) / (H / 2)) ** 2, 0.40, 1.0)
    base *= vig[..., None]
    return Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")


class Art:
    def __init__(self, draw, accent):
        self.d = draw
        self.acc = accent

    def P(self, pts):
        return [(x * S, y * S) for x, y in pts]

    def poly(self, pts, fill=None, outline=GOLD, w=6):
        self.d.polygon(self.P(pts), fill=fill)
        if outline:
            p = self.P(pts)
            self.d.line(p + [p[0]], fill=outline, width=int(w * S), joint="curve")

    def line(self, pts, fill=GOLD, w=6):
        self.d.line(self.P(pts), fill=fill, width=int(w * S), joint="curve")

    def circle(self, cx, cy, r, fill=None, outline=GOLD, w=6):
        box = [(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S]
        self.d.ellipse(box, fill=fill, outline=outline, width=int(w * S))

    def arc(self, cx, cy, rx, ry, a0, a1, fill=GOLD, w=6):
        box = [(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S]
        self.d.arc(box, a0, a1, fill=fill, width=int(w * S))

    def ellipse_pts(self, cx, cy, rx, ry, deg=0, n=90):
        t = math.radians(deg)
        out = []
        for i in range(n + 1):
            a = 2 * math.pi * i / n
            x, y = rx * math.cos(a), ry * math.sin(a)
            out.append((cx + x * math.cos(t) - y * math.sin(t), cy + x * math.sin(t) + y * math.cos(t)))
        return out


def rot(pts, cx, cy, deg):
    t = math.radians(deg)
    out = []
    for x, y in pts:
        dx, dy = x - cx, y - cy
        out.append((cx + dx * math.cos(t) - dy * math.sin(t), cy + dx * math.sin(t) + dy * math.cos(t)))
    return out


def ornament(a):
    d = a.d
    # outer + inner rounded frames
    for inset, wdt, col in ((30, 5, GOLD), (46, 2, rgb_mix(GOLD, NIGHT, 0.35))):
        d.rounded_rectangle([inset * S, inset * S, (W - inset) * S, (H - inset) * S],
                            radius=(30 - inset // 3) * S, outline=col, width=int(wdt * S))
    # corner diamonds
    for cx, cy in ((30, 30), (W - 30, 30), (30, H - 30), (W - 30, H - 30)):
        a.poly([(cx, cy - 17), (cx + 17, cy), (cx, cy + 17), (cx - 17, cy)], fill=GOLD, outline=GOLD, w=3)
        a.circle(cx, cy, 4, fill=NIGHT, outline=None)
    # top and bottom centre diamonds
    for cy in (30, H - 30):
        a.poly([(440, cy - 11), (440 + 34, cy), (440, cy + 11), (440 - 34, cy)], fill=NIGHT, outline=GOLD, w=4)


def draw_sword(a):
    blade = [(440, 196), (464, 290), (462, 520), (418, 520), (416, 290)]
    guard = [(384, 518), (496, 518), (496, 538), (384, 538)]
    grip = [(428, 538), (452, 538), (452, 606), (428, 606)]
    for deg in (-36, 36):
        a.poly(rot(blade, 440, 420, deg), fill=rgb_mix(a.acc, NIGHT, 0.55), outline=GOLD, w=6)
        a.line(rot([(440, 230), (440, 512)], 440, 420, deg), fill=GOLD_L, w=3)
        a.poly(rot(guard, 440, 420, deg), fill=GOLD, outline=GOLD, w=3)
        a.poly(rot(grip, 440, 420, deg), fill=rgb_mix(a.acc, INK, 0.35), outline=GOLD, w=4)
        a.circle(*rot([(440, 618)], 440, 420, deg)[0], 17, fill=a.acc, outline=GOLD, w=4)
    a.poly([(440, 372), (470, 420), (440, 468), (410, 420)], fill=GOLD, outline=GOLD, w=3)
    for sx, sy in ((276, 280), (604, 280), (262, 520), (618, 520)):
        a.poly([(sx, sy - 12), (sx + 6, sy - 4), (sx + 14, sy), (sx + 6, sy + 4), (sx, sy + 12), (sx - 6, sy + 4), (sx - 14, sy), (sx - 6, sy - 4)], fill=CREAM, outline=None)


def draw_scroll(a):
    body = [(322, 300), (558, 300), (558, 520), (322, 520)]
    a.poly(body, fill=rgb_mix(CREAM, GOLD, 0.18), outline=GOLD, w=5)
    for sx in (292, 574):
        a.d.rounded_rectangle([sx * S, 276 * S, (sx + 28) * S, 544 * S], radius=12 * S,
                              fill=rgb_mix(a.acc, NIGHT, 0.3), outline=GOLD, width=int(5 * S))
        a.circle(sx + 14, 276, 14, fill=GOLD, outline=GOLD, w=3)
        a.circle(sx + 14, 544, 14, fill=GOLD, outline=GOLD, w=3)
    for i, yy in enumerate((338, 372, 406, 440, 474)):
        x0, x1 = (352, 528 if i != 4 else 470)
        a.line([(x0, yy), (x1, yy)], fill=rgb_mix(GOLD, INK, 0.35), w=5)
    # seal ribbon
    a.line([(520, 520), (560, 572)], fill=rgb_mix(a.acc, NIGHT, 0.2), w=12)
    a.line([(540, 520), (582, 566)], fill=rgb_mix(a.acc, NIGHT, 0.2), w=12)
    a.circle(550, 512, 22, fill=a.acc, outline=GOLD, w=5)
    a.circle(550, 512, 8, fill=GOLD, outline=None)
    for sx, sy in ((440, 216), (440, 608)):
        a.poly([(sx, sy - 13), (sx + 13, sy), (sx, sy + 13), (sx - 13, sy)], fill=GOLD, outline=None)


def draw_banner(a):
    a.line([(356, 200), (356, 600)], fill=GOLD, w=10)
    a.circle(356, 194, 16, fill=GOLD, outline=GOLD, w=3)
    flag = [(356, 226), (608, 252), (566, 348), (608, 444), (356, 470)]
    a.poly(flag, fill=rgb_mix(a.acc, NIGHT, 0.25), outline=GOLD, w=7)
    a.poly([(430, 286), (470, 340), (430, 394), (390, 340)], fill=CREAM, outline=GOLD, w=3)
    a.circle(430, 340, 15, fill=a.acc, outline=None)
    for yy in (300, 340, 380):
        a.line([(500, yy - 6), (556, yy)], fill=GOLD_L, w=4)
    a.diamond = None


def draw_crown(a):
    body = [(300, 500), (322, 462), (344, 326), (402, 428), (440, 262), (478, 428), (536, 326), (558, 462), (580, 500)]
    a.poly(body, fill=rgb_mix(a.acc, NIGHT, 0.25), outline=GOLD, w=7)
    a.d.rounded_rectangle([298 * S, 498 * S, 582 * S, 544 * S], radius=8 * S,
                          fill=rgb_mix(GOLD, INK, 0.3), outline=GOLD, width=int(6 * S))
    for cx, cy, r in ((344, 320, 17), (440, 254, 20), (536, 320, 17)):
        a.circle(cx, cy, r, fill=CREAM, outline=GOLD, w=4)
    for cx, col in ((372, CREAM), (440, a.acc), (508, CREAM)):
        a.circle(cx, 521, 12, fill=col, outline=GOLD_L, w=3)
    a.poly([(440, 372), (458, 398), (440, 424), (422, 398)], fill=CREAM, outline=GOLD, w=3)
    for sx, sy in ((262, 260), (618, 260), (240, 420), (640, 420)):
        a.poly([(sx, sy - 10), (sx + 10, sy), (sx, sy + 10), (sx - 10, sy)], fill=GOLD_L, outline=None)


def draw_columns(a):
    a.poly([(268, 372), (612, 372), (440, 236)], fill=rgb_mix(a.acc, NIGHT, 0.25), outline=GOLD, w=7)
    a.circle(440, 326, 26, fill=CREAM, outline=GOLD, w=4)
    a.poly([(440, 310), (447, 324), (462, 326), (451, 337), (454, 352), (440, 344), (426, 352), (429, 337), (418, 326), (433, 324)], fill=a.acc, outline=None)
    a.d.rectangle([256 * S, 372 * S, 624 * S, 404 * S], fill=rgb_mix(GOLD, INK, 0.35), outline=GOLD, width=int(6 * S))
    for cx in (318, 400, 482, 564):
        a.d.rectangle([(cx - 14) * S, 422 * S, (cx + 14) * S, 556 * S], fill=rgb_mix(a.acc, NIGHT, 0.45), outline=GOLD, width=int(5 * S))
        a.d.rounded_rectangle([(cx - 24) * S, 400 * S, (cx + 24) * S, 424 * S], radius=4 * S, fill=GOLD, outline=GOLD, width=int(3 * S))
        a.d.rounded_rectangle([(cx - 24) * S, 552 * S, (cx + 24) * S, 574 * S], radius=4 * S, fill=GOLD, outline=GOLD, width=int(3 * S))
        a.line([(cx - 5, 436), (cx - 5, 548)], fill=rgb_mix(GOLD, a.acc, 0.55), w=2)
    a.d.rectangle([238 * S, 574 * S, 642 * S, 600 * S], fill=rgb_mix(GOLD, INK, 0.4), outline=GOLD, width=int(5 * S))
    a.d.rectangle([220 * S, 600 * S, 660 * S, 628 * S], fill=rgb_mix(GOLD, INK, 0.5), outline=GOLD, width=int(5 * S))


def draw_atom(a):
    for deg, ele in ((0, 40), (60, 150), (120, 265)):
        pts = a.ellipse_pts(440, 414, 206, 76, deg)
        a.line(pts, fill=GOLD, w=6)
        t = math.radians(deg)
        ex, ey = 206 * math.cos(math.radians(ele)), 76 * math.sin(math.radians(ele))
        cx = 440 + ex * math.cos(t) - ey * math.sin(t)
        cy = 414 + ex * math.sin(t) + ey * math.cos(t)
        a.circle(cx, cy, 15, fill=CREAM, outline=GOLD, w=4)
    a.circle(440, 414, 34, fill=a.acc, outline=GOLD, w=5)
    a.circle(430, 402, 10, fill=CREAM, outline=None)
    for sx, sy, r in ((250, 250, 5), (630, 268, 4), (286, 570, 4), (610, 560, 5), (440, 190, 4)):
        a.circle(sx, sy, r, fill=GOLD_L, outline=None)


def draw_skyline(a):
    towers = [(292, 452, 344, 566), (352, 392, 398, 566), (406, 478, 438, 566), (446, 300, 498, 566), (506, 428, 546, 566), (554, 486, 590, 566)]
    for x0, y0, x1, y1 in towers:
        a.d.rectangle([x0 * S, y0 * S, x1 * S, y1 * S], fill=rgb_mix(a.acc, NIGHT, 0.6), outline=GOLD, width=int(5 * S))
        cols = max(1, (x1 - x0 - 14) // 16)
        rows = max(1, (y1 - y0 - 18) // 22)
        for r in range(rows):
            for c in range(cols):
                if (r * 3 + c * 5 + x0) % 4 == 0:
                    continue
                wx = x0 + 10 + c * 16
                wy = y0 + 12 + r * 22
                col = GOLD if (r + c + x0) % 3 else CREAM
                a.d.rectangle([wx * S, wy * S, (wx + 7) * S, (wy + 10) * S], fill=col)
    # tallest spire star
    a.line([(472, 300), (472, 258)], fill=GOLD, w=6)
    a.poly([(472, 236), (481, 256), (472, 266), (463, 256)], fill=CREAM, outline=None)
    # rising arc + arrow above
    a.line([(276, 400), (330, 352), (386, 372), (452, 290), (530, 244)], fill=GOLD_L, w=6)
    a.poly([(548, 232), (516, 240), (534, 262)], fill=GOLD_L, outline=None)
    # base ground line
    a.line([(262, 580), (618, 580)], fill=GOLD, w=6)


def draw_quill(a):
    # open book
    left = [(440, 420), (336, 392), (292, 544), (440, 580)]
    right = [(440, 420), (544, 392), (588, 544), (440, 580)]
    for pg in (left, right):
        a.poly(pg, fill=rgb_mix(CREAM, GOLD, 0.2), outline=GOLD, w=6)
    for i, yy in enumerate((442, 470, 498, 526)):
        a.line([(346, yy), (424, yy + 20)], fill=rgb_mix(GOLD, INK, 0.4), w=4)
        a.line([(534, yy), (456, yy + 20)], fill=rgb_mix(GOLD, INK, 0.4), w=4)
    a.line([(440, 420), (440, 580)], fill=GOLD, w=6)
    # quill feather
    feather = [(628, 588), (660, 500), (668, 392), (652, 282), (604, 216), (556, 246), (562, 330), (588, 430), (604, 520)]
    a.poly(feather, fill=rgb_mix(a.acc, NIGHT, 0.15), outline=GOLD, w=6)
    a.line([(628, 588), (616, 500), (604, 400), (596, 310), (590, 244)], fill=GOLD_L, w=4)
    for i in range(5):
        t0 = i / 5.0
        bx = 612 - 18 * t0
        by = 520 - 270 * t0
        a.line([(bx, by), (bx + 40 - 8 * t0, by - 26)], fill=GOLD_L, w=3)
        a.line([(bx, by), (bx - 42 + 8 * t0, by - 26)], fill=GOLD_L, w=3)
    a.poly([(648, 596), (668, 580), (676, 610)], fill=GOLD, outline=None)


def draw_ball(a):
    cx, cy, r = 440, 424, 150
    a.circle(cx, cy, r, fill=rgb_mix(a.acc, NIGHT, 0.35), outline=GOLD, w=8)
    a.line([(cx - r, cy), (cx + r, cy)], fill=GOLD, w=6)
    a.line([(cx, cy - r), (cx, cy + r)], fill=GOLD, w=6)
    a.arc(cx - 72, cy, 82, 146, 90, 270, fill=GOLD, w=6)
    a.arc(cx + 72, cy, 82, 146, -90, 90, fill=GOLD, w=6)
    a.circle(cx + 70, cy - 86, 18, fill=CREAM, outline=None)
    # laurel
    for side in (-1, 1):
        for i in range(7):
            ang = -68 + i * 21
            t = math.radians(ang)
            lx = cx + side * math.cos(t) * 212
            ly = cy + 46 + math.sin(t) * 212
            dx, dy = side * math.cos(t + 0.9), math.sin(t + 0.9)
            pts = [(lx - dx * 22, ly - dy * 22), (lx - dy * 9, ly + dx * 9), (lx + dx * 22, ly + dy * 22), (lx + dy * 9, ly - dx * 9)]
            a.poly(pts, fill=rgb_mix(a.acc, NIGHT, 0.1), outline=GOLD_L, w=3)
        a.arc(cx, cy + 46, 230, 230, 110 if side == 1 else 250, 160 if side == 1 else 290, fill=GOLD, w=5)
    a.poly([(440, 206), (456, 232), (440, 258), (424, 232)], fill=CREAM, outline=GOLD, w=3)


def draw_mic(a):
    # halo
    a.d.ellipse([(392) * S, (186) * S, (488) * S, (214) * S], outline=CREAM, width=int(6 * S))
    # sound arcs
    for rx in (64, 96):
        a.arc(440, 340, rx + 110, rx + 110, 135, 225, fill=GOLD_L, w=5)
        a.arc(440, 340, rx + 110, rx + 110, -45, 45, fill=GOLD_L, w=5)
    a.d.rounded_rectangle([384 * S, 238 * S, 496 * S, 438 * S], radius=54 * S,
                          fill=rgb_mix(a.acc, NIGHT, 0.4), outline=GOLD, width=int(7 * S))
    for yy in (278, 308, 338, 368, 398):
        a.line([(400, yy), (480, yy)], fill=GOLD_L, w=4)
    a.line([(440, 438), (440, 524)], fill=GOLD, w=10)
    a.arc(440, 360, 116, 128, 32, 148, fill=GOLD, w=7)
    a.d.rounded_rectangle([368 * S, 520 * S, 512 * S, 552 * S], radius=10 * S,
                          fill=rgb_mix(GOLD, INK, 0.3), outline=GOLD, width=int(6 * S))
    a.circle(440, 340, 22, fill=a.acc, outline=GOLD_L, w=4)


def draw_brush(a):
    # handle
    a.line([(596, 264), (492, 458)], fill=GOLD, w=22)
    a.line([(592, 258), (490, 450)], fill=GOLD_L, w=7)
    # ferrule
    a.line([(488, 464), (458, 520)], fill=CREAM, w=34)
    a.line([(482, 458), (452, 514)], fill=GOLD_L, w=4)
    # bristles
    brist = [(476, 508), (444, 512), (436, 552), (404, 594), (420, 622), (462, 600), (480, 560), (470, 534)]
    a.poly(brist, fill=rgb_mix(a.acc, NIGHT, 0.15), outline=GOLD, w=6)
    # paint swoosh
    a.line([(404, 600), (344, 592), (300, 548), (286, 500)], fill=a.acc, w=16)
    a.line([(404, 600), (344, 592), (300, 548), (286, 500)], fill=GOLD_L, w=4)
    for cx, cy, r in ((262, 470, 9), (300, 446, 6), (340, 626, 7), (368, 652, 5)):
        a.circle(cx, cy, r, fill=a.acc, outline=GOLD_L, w=2)
    # sparkle
    a.poly([(632, 190), (640, 208), (658, 216), (640, 224), (632, 242), (624, 224), (606, 216), (624, 208)], fill=CREAM, outline=None)
    a.poly([(300, 290), (306, 304), (320, 310), (306, 316), (300, 330), (294, 316), (280, 310), (294, 304)], fill=GOLD_L, outline=None)


EMBLEMS = {
    "sword": draw_sword, "scroll": draw_scroll, "banner": draw_banner, "crown": draw_crown,
    "columns": draw_columns, "atom": draw_atom, "skyline": draw_skyline, "quill": draw_quill,
    "ball": draw_ball, "mic": draw_mic, "brush": draw_brush,
}


def make_card(slug, p, seed):
    accent = p["accent"]
    art = p["emblem"]
    bg = make_bg(accent, seed)
    layer = bg.resize((W * S, H * S), Image.LANCZOS).convert("RGBA")
    d = ImageDraw.Draw(layer)
    rng = random.Random(seed * 7919 + 13)
    # starfield
    for _ in range(130):
        x, y = rng.uniform(46, W - 46), rng.uniform(46, H - 46)
        if 230 < x < 650 and 150 < y < 640:
            continue
        r = rng.choice((1.2, 1.6, 2.0, 2.6, 3.2))
        al = rng.randint(70, 190)
        col = rng.choice((CREAM, GOLD_L, GOLD))
        d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=col + (al,))
    # sparkle crosses
    for _ in range(7):
        x, y = rng.uniform(90, W - 90), rng.uniform(100, 700)
        if 250 < x < 630 and 170 < y < 630:
            continue
        s, r = rng.uniform(7, 13), 2.2
        for dx, dy in ((s, 0), (-s, 0), (0, s), (0, -s)):
            d.line([(x * S, y * S), ((x + dx) * S, (y + dy) * S)], fill=CREAM + (150,), width=int(2.4 * S))
        d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=CREAM + (210,))
    a = Art(d, accent)
    # medallion halo ring with tick marks
    a.circle(440, 410, 238, fill=None, outline=GOLD + (110,), w=2)
    a.circle(440, 410, 226, fill=None, outline=GOLD + (60,), w=1)
    for i in range(24):
        ang = math.radians(i * 15)
        x0, y0 = 440 + math.cos(ang) * 232, 410 + math.sin(ang) * 232
        x1, y1 = 440 + math.cos(ang) * 244, 410 + math.sin(ang) * 244
        a.line([(x0, y0), (x1, y1)], fill=GOLD + (120,), w=2)
    EMBLEMS[art](a)
    # monogram
    mono = p["mono"].upper()
    size = 150 if len(mono) <= 2 else (118 if len(mono) == 3 else 96)
    f = ImageFont.truetype(FONT, size * S)
    d.text((440 * S, 800 * S), mono, font=f, fill=GOLD_L, anchor="mm")
    # divider + small ornaments under the monogram
    a.line([(250, 900), (392, 900)], fill=GOLD + (190,), w=2)
    a.line([(488, 900), (630, 900)], fill=GOLD + (190,), w=2)
    a.poly([(440, 888), (454, 900), (440, 912), (426, 900)], fill=GOLD, outline=None)
    a.circle(418, 900, 4, fill=CREAM, outline=None)
    a.circle(462, 900, 4, fill=CREAM, outline=None)
    # bottom fixed ornament (the page overlays nothing here; keeps the card framed)
    a.poly([(440, 1030), (460, 1052), (440, 1074), (420, 1052)], fill=None, outline=GOLD + (150,), w=2)
    a.circle(394, 1052, 3, fill=GOLD + (170,), outline=None)
    a.circle(486, 1052, 3, fill=GOLD + (170,), outline=None)
    ornament(a)
    out = layer.convert("RGB").resize((W, H), Image.LANCZOS)
    path = os.path.join(OUT, slug + ".jpg")
    out.save(path, "JPEG", quality=86, optimize=True, progressive=True)
    return path


def main():
    data = json.load(open(DATA, encoding="utf-8"))
    os.makedirs(OUT, exist_ok=True)
    for i, (slug, p) in enumerate(data["people"].items()):
        path = make_card(slug, p, 101 + i * 17)
        print(slug.ljust(14), p["emblem"].ljust(8), round(os.path.getsize(path) / 1024), "KB")


if __name__ == "__main__":
    main()

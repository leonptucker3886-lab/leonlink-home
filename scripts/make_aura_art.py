#!/usr/bin/env python3
"""Build the seven painted aura-color images (880x1184) from swatch colors in
quizzes/data/aura-color.json. Run: python3 scripts/make_aura_art.py"""
import json, math, os
import numpy as np
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "quizzes/data/aura-color.json")
OUT = os.path.join(ROOT, "img/quizzes/aura-color")
W, H = 880, 1184
LW, LH = 220, 296

def hex2rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i+2], 16) for i in (0, 2, 4)], dtype=np.float32)

def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def fbm(rng, shape, scales=(6, 12, 24, 48), weights=(0.45, 0.3, 0.17, 0.08)):
    h, w = shape
    out = np.zeros(shape, dtype=np.float32)
    for sc, wt in zip(scales, weights):
        low = rng.normal(0, 1, (max(2, h // sc), max(2, w // sc))).astype(np.float32)
        im = Image.fromarray(((low - low.min()) / (low.max() - low.min() + 1e-6) * 255).astype(np.uint8))
        im = im.resize((w, h), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2))
        out += (np.asarray(im, dtype=np.float32) / 255.0 - 0.5) * 2 * wt
    return out

def make_orb(rgb, seed, out_path):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:LH, 0:LW].astype(np.float32)
    x = (xx + 0.5) / LW
    y = (yy + 0.5) / LH
    cx, cy, R = 0.5, 0.455, 0.40
    dx = x - cx
    dy = (y - cy) * (H / W)
    d = np.sqrt(dx * dx + dy * dy) / R
    ang = np.arctan2(dy, dx)
    light = np.minimum(255, rgb * 1.35 + 70)
    deep = rgb * 0.36 + np.array([16, 10, 26], dtype=np.float32)
    # base gradient: light from top-left, deep toward the rim
    t = np.clip(d * 0.92 + 0.20 * (dx * 0.7 + dy * 0.9) / R + 0.06, 0, 1.2)
    col = np.zeros((LH, LW, 3), dtype=np.float32)
    for c in range(3):
        col[..., c] = light[c] + (rgb[c] - light[c]) * sstep(0.0, 0.5, t)
        col[..., c] = col[..., c] + (deep[c] - col[..., c]) * sstep(0.42, 1.05, t)
    # watercolor blooms (cauliflower texture)
    for i in range(22):
        a = rng.uniform(0, 2 * math.pi)
        rr = rng.uniform(0, 0.68) ** 0.85
        bx, by = cx + math.cos(a) * rr * R, cy + math.sin(a) * rr * R * (W / H) * (H / W)
        br = rng.uniform(0.16, 0.5)
        bd = np.sqrt((x - bx) ** 2 + ((y - by) * (H / W)) ** 2) / (R * br)
        m = sstep(1.0, 0.62, bd) * rng.uniform(0.5, 1.0)
        k = rng.uniform(-0.32, 0.42)
        if k >= 0:   # lift toward light
            col += m[..., None] * k * (light - col) * 0.55
        else:        # deepen using water and pigment
            col *= (1 + m[..., None] * k * 0.55)
        # pigment ring at the bloom edge
        ring = np.exp(-((bd - 0.86) ** 2) / (2 * 0.09 ** 2)) * rng.uniform(0.08, 0.2)
        col *= (1 - ring[..., None] * 0.45)
    # inner light core
    core = np.exp(-((d / 0.46) ** 2)) * 0.6
    col += core[..., None] * (light - rgb) * 0.75
    # paper-grain texture + pigment granulation
    n1 = fbm(rng, (LH, LW))
    n2 = fbm(rng, (LH, LW), scales=(3, 7, 15), weights=(0.5, 0.32, 0.18))
    col *= (1 + n1[..., None] * 0.22)
    col += (n2[..., None] * 26)
    # rim light
    rim = np.exp(-((d - 0.985) ** 2) / (2 * 0.035 ** 2))
    col += rim[..., None] * light * 0.42
    inside = sstep(1.07, 0.9, d)
    # soft outer brush wisps
    wisp = (0.5 + 0.5 * np.cos(ang * 5 + seed)) ** 2 * np.exp(-((d - 1.16) ** 2) / (2 * 0.16 ** 2))
    # background + halo
    bg = np.zeros((LH, LW, 3), dtype=np.float32)
    bg[..., 0], bg[..., 1], bg[..., 2] = 8, 7, 12
    halo = np.clip(1 - d / 2.45, 0, 1) ** 2.5
    halo2 = np.clip(1 - d / 1.55, 0, 1) ** 2.2
    bg += halo[..., None] * rgb * 0.5 + halo2[..., None] * rgb * 0.34
    bg += wisp[..., None] * rgb * 0.34
    bg += (fbm(rng, (LH, LW), scales=(8, 18, 40))[..., None]) * 5
    img = bg * (1 - inside[..., None]) + np.clip(col, 0, 255) * inside[..., None]
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB").resize((W, H), Image.LANCZOS)
    arr = np.asarray(im, dtype=np.float32)
    # stars and gold flecks at full resolution
    yyf, xxf = np.mgrid[0:H, 0:W].astype(np.float32)
    core_r = W * 0.40
    dd = np.sqrt((xxf - W * 0.5) ** 2 + (yyf - H * 0.455) ** 2) / core_r
    def dot(img_arr, sx, sy, rad, colr, strength):
        x0, x1 = max(0, int(sx - rad * 4)), min(W, int(sx + rad * 4) + 1)
        y0, y1 = max(0, int(sy - rad * 4)), min(H, int(sy + rad * 4) + 1)
        if x1 <= x0 or y1 <= y0: return
        gx = xxf[y0:y1, x0:x1] - sx; gy = yyf[y0:y1, x0:x1] - sy
        m = np.exp(-(gx * gx + gy * gy) / (2 * rad * rad)) * strength
        img_arr[y0:y1, x0:x1] += m[..., None] * np.array(colr, dtype=np.float32)
    for i in range(120):
        sx, sy = rng.uniform(16, W - 16), rng.uniform(16, H - 16)
        if dd[int(sy), int(sx)] < 1.05 and rng.random() < 0.8: continue
        dot(arr, sx, sy, rng.uniform(1.0, 3.4), (245, 230, 198), rng.uniform(0.12, 0.5))
    for i in range(90):
        a = rng.uniform(0, 2 * math.pi); rr = rng.uniform(0, 0.95)
        sx = W * 0.5 + math.cos(a) * rr * core_r; sy = H * 0.455 + math.sin(a) * rr * core_r
        dot(arr, sx, sy, rng.uniform(0.9, 2.6), (255, 244, 214), rng.uniform(0.2, 0.65))
    # fine grain + vignette
    arr += rng.normal(0, 3.2, (H, W, 1)).astype(np.float32)
    vig = np.clip(1.1 - 0.32 * ((xxf - W / 2) / (W / 2)) ** 2 - 0.24 * ((yyf - H / 2) / (H / 2)) ** 2, 0.42, 1.0)
    arr *= vig[..., None]
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").save(out_path, "JPEG", quality=86, optimize=True, progressive=True)
    print(out_path, round(os.path.getsize(out_path) / 1024), "KB")

def main():
    d = json.load(open(DATA))
    for i, res in enumerate(d["results"]):
        make_orb(hex2rgb(res["swatch"]), 11 + i, os.path.join(OUT, res["art"]))

if __name__ == "__main__":
    main()

// Watercolor / hand-painted artwork: sunset washes, a castle on the hill,
// banner-lined stands, and two painted jousters. Procedural, no bitmaps.

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let cache = { W: 0, H: 0, dpr: 1, bg: null };

/* ---------------------------------------------------------------- colour */

function rgbOf(hex) {
  if (hex[0] !== '#') {
    const m = String(hex).match(/\d+/g) || [0, 0, 0];
    return { r: +m[0], g: +m[1], b: +m[2] };
  }
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
const hex2 = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
function rgba(hex, a) {
  const c = rgbOf(hex);
  return `rgba(${c.r},${c.g},${c.b},${a})`;
}
function mix(a, b, t) {
  const A = rgbOf(a);
  const B = rgbOf(b);
  return '#' + hex2(A.r + (B.r - A.r) * t) + hex2(A.g + (B.g - A.g) * t) + hex2(A.b + (B.b - A.b) * t);
}
const shade = (hex, t) => (t >= 0 ? mix(hex, '#fff4dd', t) : mix(hex, '#1a110c', -t));

/* ----------------------------------------------------------- brushwork */

function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
}

/** Two-bone limb drawn as one bent stroke (legs, arms). */
function limb(ctx, ax, ay, bx, by, l1, l2, bend, w, color) {
  let dx = bx - ax;
  let dy = by - ay;
  let d = Math.hypot(dx, dy) || 0.001;
  const maxd = l1 + l2 - 0.5;
  if (d > maxd) {
    const s = maxd / d;
    bx = ax + dx * s;
    by = ay + dy * s;
    dx = bx - ax;
    dy = by - ay;
    d = maxd;
  }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d;
  const uy = dy / d;
  const kx = ax + ux * a - uy * h * bend;
  const ky = ay + uy * a + ux * h * bend;
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(kx, ky, bx, by);
  ctx.stroke();
}

/** One translucent dab of pigment, optionally bled with a blur. */
function wash(g, x, y, rx, ry, color, alpha, b = 0, rot = 0) {
  g.save();
  g.globalAlpha = alpha;
  g.fillStyle = color;
  if (b) g.filter = `blur(${b}px)`;
  ell(g, x, y, rx, ry, rot);
  g.fill();
  g.restore();
}

function blobPath(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    const mx = (p[0] + q[0]) / 2;
    const my = (p[1] + q[1]) / 2;
    g.quadraticCurveTo(p[0], p[1], mx, my);
  }
  g.closePath();
}

/* ------------------------------------------------------------ backdrop */

function cloud(g, cx, cy, w, h) {
  const dark = ['#b9799a', '#a2719f', '#d98c86', '#8a6f9e'];
  const body = ['#fff1cf', '#ffe0ae', '#f7c193', '#eaa08e', '#d69aa0'];
  const lit = ['#fff6dc', '#ffdfa8', '#ffd09a'];
  g.save();
  g.filter = `blur(${Math.max(3, w * 0.07)}px)`;
  for (let i = 0; i < 6; i++) {
    g.globalAlpha = rnd(0.16, 0.3);
    g.fillStyle = dark[(Math.random() * dark.length) | 0];
    ell(g, cx + rnd(-w, w) * 0.5, cy + rnd(-h, h) * 0.3, w * rnd(0.22, 0.4), h * rnd(0.3, 0.5), rnd(-0.2, 0.2));
    g.fill();
  }
  g.restore();
  g.save();
  g.filter = `blur(${Math.max(1.2, w * 0.028)}px)`;
  for (let i = 0; i < 8; i++) {
    g.globalAlpha = rnd(0.3, 0.58);
    g.fillStyle = body[(Math.random() * body.length) | 0];
    ell(
      g,
      cx + rnd(-w, w) * 0.55,
      cy + rnd(-h, h) * 0.42,
      w * rnd(0.18, 0.34),
      h * rnd(0.32, 0.55),
      rnd(-0.2, 0.2)
    );
    g.fill();
  }
  for (let i = 0; i < 4; i++) {
    g.globalAlpha = rnd(0.24, 0.44);
    g.fillStyle = lit[(Math.random() * lit.length) | 0];
    ell(
      g,
      cx + rnd(-w, w) * 0.45,
      cy - h * rnd(0.18, 0.42),
      w * rnd(0.14, 0.26),
      h * rnd(0.15, 0.26),
      rnd(-0.15, 0.15)
    );
    g.fill();
  }
  g.restore();
}

function tree(g, x, baseY, r, col, b = 2) {
  g.save();
  g.filter = `blur(${b}px)`;
  for (let i = 0; i < 6; i++) {
    g.globalAlpha = rnd(0.5, 0.85);
    g.fillStyle = i % 3 === 0 ? shade(col, 0.16) : i % 3 === 1 ? col : shade(col, -0.22);
    ell(g, x + rnd(-r, r) * 0.7, baseY - r * 0.6 + rnd(-r, r) * 0.55, r * rnd(0.55, 0.95), r * rnd(0.5, 0.85));
    g.fill();
  }
  g.restore();
}

function castle(g, cx, baseY, H, W) {
  const u = H * 0.0015; // one paint unit
  g.save();
  g.filter = 'blur(0.7px)';
  const lit = g.createLinearGradient(cx - 26 * u, 0, cx + 26 * u, 0);
  lit.addColorStop(0, '#b9aec0');
  lit.addColorStop(0.45, '#8d82a0');
  lit.addColorStop(1, '#5f5774');
  const dark = '#4a4460';
  const roof = '#735568';

  const turret = (x, w, h, roofH) => {
    // body
    g.fillStyle = lit;
    g.fillRect(cx + x * u, baseY - h * u, w * u, h * u);
    // crenels
    const n = Math.max(2, Math.round(w / 4));
    const mw = (w / n) * 0.62;
    for (let i = 0; i < n; i++) {
      g.fillRect(cx + (x + (i * w) / n + (w / n - mw) / 2) * u, baseY - (h + 3) * u, mw * u, 3.4 * u);
    }
    if (roofH) {
      g.fillStyle = roof;
      g.beginPath();
      g.moveTo(cx + (x - 1.5) * u, baseY - (h + 3) * u);
      g.lineTo(cx + (x + w / 2) * u, baseY - (h + 3 + roofH) * u);
      g.lineTo(cx + (x + w + 1.5) * u, baseY - (h + 3) * u);
      g.closePath();
      g.fill();
      // little pennant
      g.strokeStyle = '#4a3524';
      g.lineWidth = Math.max(0.8, 1.1 * u);
      g.beginPath();
      g.moveTo(cx + (x + w / 2) * u, baseY - (h + 3 + roofH) * u);
      g.lineTo(cx + (x + w / 2) * u, baseY - (h + 11 + roofH) * u);
      g.stroke();
      g.fillStyle = '#a8323a';
      g.beginPath();
      g.moveTo(cx + (x + w / 2) * u, baseY - (h + 11 + roofH) * u);
      g.lineTo(cx + (x + w / 2 + 5) * u, baseY - (h + 9 + roofH) * u);
      g.lineTo(cx + (x + w / 2) * u, baseY - (h + 7 + roofH) * u);
      g.closePath();
      g.fill();
    }
    // shade side
    g.fillStyle = rgba(dark, 0.35);
    g.fillRect(cx + (x + w * 0.62) * u, baseY - h * u, w * 0.38 * u, h * u);
  };

  // curtain wall behind
  g.fillStyle = '#7d7391';
  g.fillRect(cx - 30 * u, baseY - 20 * u, 60 * u, 20 * u);
  g.fillStyle = rgba(dark, 0.4);
  g.fillRect(cx + 8 * u, baseY - 20 * u, 22 * u, 20 * u);
  turret(-31, 7, 24, 8);
  turret(24, 7, 26, 9);
  turret(-23, 11, 30, 0);
  turret(14, 11, 28, 0);
  turret(-9, 18, 40, 0);
  turret(-3.5, 7, 50, 12);
  // keep windows
  g.fillStyle = 'rgba(255,224,150,0.85)';
  g.fillRect(cx - 1 * u, baseY - 42 * u, 2 * u, 4 * u);
  g.fillRect(cx - 15 * u, baseY - 24 * u, 1.8 * u, 3.4 * u);

  // trees at the foot of the castle hill
  for (let i = 0; i < 9; i++) {
    tree(g, cx + rnd(-46, 46) * u, baseY + rnd(0, 4) * u, rnd(5, 9) * u, i % 2 ? '#5d6b47' : '#6f7a4c', 1.4);
  }
  g.restore();
}

function stand(g, x0, x1, topY, botY, stripeA, stripeB, W) {
  const w = x1 - x0;
  const h = botY - topY;
  // shadowed timber body
  g.save();
  g.fillStyle = 'rgba(78,50,32,0.86)';
  g.fillRect(x0, topY + h * 0.24, w, h * 0.76);
  g.fillStyle = 'rgba(44,28,18,0.45)';
  g.fillRect(x0, topY + h * 0.62, w, h * 0.38);
  g.restore();

  // crowd, dabbed in before the awning so the eave sits over their heads
  const cols = ['#a8323a', '#35598f', '#d9a441', '#f2e2c2', '#7a4a2c', '#4f6f4a', '#c9788a', '#e9c9a0', '#5b4a7a'];
  for (let r = 0; r < 3; r++) {
    const y = topY + h * (0.44 + r * 0.19);
    for (let x = x0 + 3; x < x1 - 2; x += rnd(W * 0.011, W * 0.02)) {
      const rr = rnd(W * 0.0042, W * 0.0078);
      g.save();
      g.globalAlpha = rnd(0.5, 0.88);
      g.fillStyle = cols[(Math.random() * cols.length) | 0];
      ell(g, x, y + rnd(-rr, rr), rr, rr * 1.1);
      g.fill();
      ell(g, x, y + rr * 1.7, rr * 1.15, rr * 0.95);
      g.fill();
      g.restore();
    }
  }
  // rails
  g.save();
  g.strokeStyle = 'rgba(54,34,20,0.4)';
  g.lineWidth = Math.max(1, W * 0.0022);
  for (let r = 0; r < 2; r++) {
    const y = topY + h * (0.57 + r * 0.19);
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x1, y);
    g.stroke();
  }
  g.restore();

  // striped awning
  const n = Math.max(4, Math.round(w / (W * 0.05)));
  const sw = w / n;
  g.save();
  for (let i = 0; i < n; i++) {
    g.globalAlpha = 0.93;
    g.fillStyle = i % 2 ? stripeA : stripeB;
    g.beginPath();
    g.moveTo(x0 + i * sw, topY);
    g.lineTo(x0 + (i + 1) * sw, topY);
    g.lineTo(x0 + (i + 1) * sw, topY + h * 0.26);
    g.quadraticCurveTo(x0 + (i + 0.5) * sw, topY + h * 0.36, x0 + i * sw, topY + h * 0.26);
    g.closePath();
    g.fill();
  }
  g.strokeStyle = 'rgba(58,38,26,0.4)';
  g.lineWidth = Math.max(1, W * 0.0026);
  g.beginPath();
  g.moveTo(x0, topY + h * 0.12);
  g.lineTo(x1, topY + h * 0.12);
  g.stroke();
  g.restore();
}

function pennant(g, x, topY, w, h, color, trim) {
  g.save();
  g.strokeStyle = '#4a3322';
  g.lineWidth = Math.max(1.2, w * 0.1);
  g.beginPath();
  g.moveTo(x, topY);
  g.lineTo(x, topY + h * 2.2);
  g.stroke();
  const gr = g.createLinearGradient(x, topY, x + w, topY + h);
  gr.addColorStop(0, shade(color, 0.16));
  gr.addColorStop(1, shade(color, -0.2));
  g.fillStyle = gr;
  g.globalAlpha = 0.94;
  g.beginPath();
  g.moveTo(x, topY);
  g.quadraticCurveTo(x + w * 0.55, topY - h * 0.12, x + w, topY + h * 0.08);
  g.quadraticCurveTo(x + w * 0.6, topY + h * 0.55, x + w * 0.94, topY + h);
  g.quadraticCurveTo(x + w * 0.5, topY + h * 0.72, x, topY + h * 0.98);
  g.closePath();
  g.fill();
  g.strokeStyle = rgba(trim, 0.85);
  g.lineWidth = Math.max(1, w * 0.07);
  g.stroke();
  // a simple charge dab
  g.fillStyle = rgba(trim, 0.82);
  ell(g, x + w * 0.45, topY + h * 0.46, w * 0.17, h * 0.18);
  g.fill();
  g.restore();
}

function checkBanner(g, x, topY, w, h, color, trim) {
  g.save();
  g.strokeStyle = '#4a3322';
  g.lineWidth = Math.max(1.2, w * 0.1);
  g.beginPath();
  g.moveTo(x, topY);
  g.lineTo(x, topY + h * 2.1);
  g.stroke();
  const step = w / 4;
  const rows = Math.ceil(h / step);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < 4; c++) {
      g.globalAlpha = 0.93;
      g.fillStyle = (r + c) % 2 ? color : trim;
      g.fillRect(x + c * step, topY + r * step, step + 0.4, step + 0.4);
    }
  }
  g.strokeStyle = 'rgba(58,38,26,0.5)';
  g.lineWidth = Math.max(1, w * 0.07);
  g.strokeRect(x, topY, w, rows * step);
  g.restore();
}

function tent(g, x, baseY, w, h, c1, c2) {
  // canvas body
  g.save();
  g.globalAlpha = 0.92;
  g.fillStyle = '#ead4aa';
  g.fillRect(x - w * 0.4, baseY - h * 0.46, w * 0.8, h * 0.46);
  g.fillStyle = 'rgba(90,60,36,0.28)';
  g.fillRect(x + w * 0.08, baseY - h * 0.46, w * 0.32, h * 0.46);
  // stripe
  g.fillStyle = rgba(c1, 0.85);
  g.fillRect(x - w * 0.14, baseY - h * 0.46, w * 0.16, h * 0.46);
  g.restore();
  // roof
  const n = 4;
  for (let i = 0; i < n; i++) {
    g.save();
    g.globalAlpha = 0.93;
    g.fillStyle = i % 2 ? c1 : c2;
    g.beginPath();
    g.moveTo(x, baseY - h);
    g.lineTo(x - w / 2 + (w / n) * i, baseY - h * 0.45);
    g.lineTo(x - w / 2 + (w / n) * (i + 1), baseY - h * 0.45);
    g.closePath();
    g.fill();
    g.restore();
  }
  g.save();
  g.strokeStyle = 'rgba(58,38,26,0.45)';
  g.lineWidth = Math.max(1, w * 0.02);
  g.beginPath();
  g.moveTo(x - w / 2, baseY - h * 0.45);
  g.lineTo(x + w / 2, baseY - h * 0.45);
  g.stroke();
  // pole and pennant
  g.strokeStyle = '#513624';
  g.lineWidth = Math.max(1.2, w * 0.025);
  g.beginPath();
  g.moveTo(x, baseY - h);
  g.lineTo(x, baseY - h - w * 0.2);
  g.stroke();
  g.fillStyle = c1;
  g.beginPath();
  g.moveTo(x, baseY - h - w * 0.2);
  g.lineTo(x + w * 0.16, baseY - h - w * 0.15);
  g.lineTo(x, baseY - h - w * 0.1);
  g.closePath();
  g.fill();
  g.restore();
}

/** Paper tooth and pigment grain, laid over the whole bake. */
function grain(g, W, H, alpha) {
  const n = 128;
  const gc = document.createElement('canvas');
  gc.width = n;
  gc.height = n;
  const gg = gc.getContext('2d');
  const id = gg.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = 150 + Math.random() * 105;
    id.data[i * 4] = v;
    id.data[i * 4 + 1] = v * 0.9;
    id.data[i * 4 + 2] = v * 0.74;
    id.data[i * 4 + 3] = Math.random() * 84;
  }
  gg.putImageData(id, 0, 0);
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = alpha;
  g.fillStyle = g.createPattern(gc, 'repeat');
  g.fillRect(0, 0, W, H);
  g.restore();
}

function paintBackdrop(W, H, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(W * dpr));
  c.height = Math.max(1, Math.round(H * dpr));
  const g = c.getContext('2d');
  g.scale(dpr, dpr);

  const hz = H * 0.5;

  /* ---------- sunset sky: wet-on-wet washes */
  const sky = g.createLinearGradient(0, 0, 0, hz * 1.04);
  sky.addColorStop(0, '#6f6296');
  sky.addColorStop(0.22, '#9d7aa8');
  sky.addColorStop(0.42, '#d98b8f');
  sky.addColorStop(0.62, '#f0a478');
  sky.addColorStop(0.82, '#f8c88a');
  sky.addColorStop(1, '#fbe3b0');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, hz * 1.05);

  wash(g, W * 0.18, H * 0.07, W * 0.55, H * 0.13, '#5f5590', 0.34, W * 0.05);
  wash(g, W * 0.86, H * 0.12, W * 0.45, H * 0.16, '#b06d98', 0.28, W * 0.05);
  wash(g, W * 0.5, H * 0.34, W * 0.7, H * 0.1, '#ffd89a', 0.34, W * 0.06);
  wash(g, W * 0.12, H * 0.3, W * 0.4, H * 0.1, '#f2a184', 0.24, W * 0.06);

  // clouds, bigger and darker toward the top of the sky
  const bands = [0.07, 0.14, 0.21, 0.28, 0.34];
  for (let i = 0; i < 11; i++) {
    const band = bands[i % bands.length];
    const cx = rnd(-0.08, 1.08) * W;
    const cy = band * H + rnd(-0.02, 0.03) * H;
    const w = W * rnd(0.16, 0.34);
    const h = (0.055 + (0.34 - band) * 0.11) * H * rnd(0.75, 1.15);
    cloud(g, cx, cy, w, h);
  }

  /* ---------- the low sun */
  const sx = W * 0.66;
  const sy = hz * 0.8;
  const glow = g.createRadialGradient(sx, sy, 1, sx, sy, H * 0.42);
  glow.addColorStop(0, 'rgba(255,247,214,0.95)');
  glow.addColorStop(0.14, 'rgba(255,220,140,0.62)');
  glow.addColorStop(0.45, 'rgba(246,170,110,0.22)');
  glow.addColorStop(1, 'rgba(246,170,110,0)');
  g.fillStyle = glow;
  ell(g, sx, sy, H * 0.42, H * 0.42);
  g.fill();
  wash(g, sx, sy, H * 0.05, H * 0.05, '#fff3c8', 0.96, 2);
  wash(g, sx, sy, H * 0.068, H * 0.068, '#ffb96e', 0.35, 5);

  /* ---------- far hills */
  const ridge = (baseY, amp, color, alpha, b, freq, phase) => {
    g.save();
    g.filter = `blur(${b}px)`;
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-20, hz + 8);
    for (let x = -20; x <= W + 20; x += 10) {
      const y =
        baseY - Math.abs(Math.sin(x * freq + phase)) * amp - Math.sin(x * freq * 2.3 + phase * 2) * amp * 0.28;
      g.lineTo(x, y);
    }
    g.lineTo(W + 20, hz + 8);
    g.closePath();
    g.fill();
    g.restore();
  };
  // a long hill that rises in the middle of the lists, carrying the castle
  ridge(hz - H * 0.024, H * 0.055, '#8a8a8f', 0.58, 2.2, 0.0038, 1.1);
  ridge(hz - H * 0.014, H * 0.04, '#6f7c62', 0.74, 1.4, 0.0052, 2.6);

  /* ---------- castle on the hill, framed in the gap between the stands */
  castle(g, W * 0.5, hz - H * 0.016, H, W);
  for (let i = 0; i < 18; i++) {
    const x = i < 11 ? rnd(W * 0.14, W * 0.48) : rnd(W * 0.52, W * 0.88);
    if (Math.abs(x - W * 0.5) < W * 0.085) continue;
    tree(g, x, hz + rnd(0, H * 0.008), rnd(0.028, 0.055) * W, i % 3 === 0 ? '#737d4b' : i % 3 === 1 ? '#5b6a44' : '#a1703f', 1.6);
  }

  /* ---------- the stands, left and right */
  stand(g, -4, W * 0.34, H * 0.385, hz, '#a8323a', '#f2dfb6', W);
  stand(g, W * 0.71, W + 4, H * 0.4, hz, '#35598f', '#f2dfb6', W);

  // crowd along the back rail between the stands
  for (let x = W * 0.35; x < W * 0.7; x += rnd(W * 0.012, W * 0.024)) {
    const y = hz - rnd(H * 0.012, H * 0.028);
    const rr = rnd(W * 0.004, W * 0.007);
    g.save();
    g.globalAlpha = rnd(0.4, 0.7);
    g.fillStyle = ['#8f3a3a', '#3d5480', '#c08a3e', '#d9c8a8', '#6d5236'][(Math.random() * 5) | 0];
    ell(g, x, y, rr, rr * 1.2);
    g.fill();
    g.restore();
  }

  /* ---------- banners over the stands */
  const leftBanners = [
    [0.03, 0.27, 0.062, 0.085, '#2f5aa8', '#e8c96a'],
    [0.085, 0.3, 0.055, 0.075, '#a8323a', '#f6ead0'],
    [0.14, 0.255, 0.06, 0.09, '#f2e6cc', '#a8323a'],
    [0.2, 0.31, 0.052, 0.07, '#2f5aa8', '#e8c96a'],
    [0.265, 0.28, 0.058, 0.08, '#d9a441', '#8f2233'],
  ];
  for (const [fx, fy, fw, fh, col, trim] of leftBanners) {
    pennant(g, W * fx, H * fy, W * fw, H * fh, col, trim);
  }
  checkBanner(g, W * 0.325, H * 0.33, W * 0.042, H * 0.062, '#2f5aa8', '#e8c96a');
  const rightBanners = [
    [0.745, 0.3, 0.058, 0.08, '#a8323a', '#f6ead0'],
    [0.81, 0.265, 0.06, 0.09, '#f2e6cc', '#2f5aa8'],
    [0.875, 0.29, 0.056, 0.078, '#2f5aa8', '#e8c96a'],
    [0.935, 0.25, 0.062, 0.092, '#d9a441', '#8f2233'],
  ];
  for (const [fx, fy, fw, fh, col, trim] of rightBanners) {
    pennant(g, W * fx, H * fy, W * fw, H * fh, col, trim);
  }

  /* ---------- pavilion tents on the far right and left corners */
  tent(g, W * 0.8, hz + H * 0.004, W * 0.12, H * 0.075, '#a8323a', '#f2dfb6');
  tent(g, W * 0.93, hz + H * 0.006, W * 0.15, H * 0.09, '#35598f', '#f2dfb6');
  tent(g, W * 0.06, hz + H * 0.006, W * 0.13, H * 0.07, '#35598f', '#f2dfb6');

  /* ---------- far grass edge, then the sandy lists */
  const turf = (y, color, alpha, b, amp) => {
    g.save();
    g.filter = `blur(${b}px)`;
    g.globalAlpha = alpha;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-10, hz + H * 0.03);
    for (let x = -10; x <= W + 10; x += 12) {
      g.lineTo(x, y + Math.sin(x * 0.05) * amp + Math.sin(x * 0.017 + 1.3) * amp * 1.2);
    }
    g.lineTo(W + 10, hz + H * 0.03);
    g.closePath();
    g.fill();
    g.restore();
  };
  turf(hz + H * 0.004, '#7e8a52', 0.88, 1.6, H * 0.003);
  turf(hz + H * 0.012, '#9a8a54', 0.7, 2.6, H * 0.004);

  const gs = g.createLinearGradient(0, hz, 0, H);
  gs.addColorStop(0, '#e7c28b');
  gs.addColorStop(0.35, '#dcae70');
  gs.addColorStop(0.7, '#cd9a5f');
  gs.addColorStop(1, '#b47f4e');
  g.fillStyle = gs;
  g.fillRect(0, hz + H * 0.006, W, H - hz);

  wash(g, W * 0.5, H * 0.6, W * 0.6, H * 0.03, '#f9d9a0', 0.42, 10);
  wash(g, W * 0.22, H * 0.64, W * 0.36, H * 0.035, '#f0b48f', 0.22, 12);
  wash(g, W * 0.82, H * 0.67, W * 0.36, H * 0.04, '#f3c39a', 0.22, 12);
  wash(g, W * 0.12, H * 0.93, W * 0.45, H * 0.07, '#9c6a40', 0.3, 14);
  wash(g, W * 0.9, H * 0.95, W * 0.45, H * 0.07, '#96643c', 0.32, 14);

  const pool = g.createRadialGradient(W * 0.56, H * 0.72, 4, W * 0.56, H * 0.72, W * 0.62);
  pool.addColorStop(0, 'rgba(255,235,180,0.52)');
  pool.addColorStop(0.5, 'rgba(255,215,150,0.18)');
  pool.addColorStop(1, 'rgba(255,215,150,0)');
  g.fillStyle = pool;
  g.fillRect(0, hz, W, H - hz);

  // wide brush strokes pulled along the lists
  for (let i = 0; i < 70; i++) {
    const y = rnd(hz + H * 0.035, H * 0.985);
    const depth = (y - hz) / (H - hz);
    const x = rnd(-W * 0.1, W);
    const len = rnd(W * 0.08, W * 0.3) * (0.5 + depth);
    g.save();
    g.globalAlpha = rnd(0.05, 0.15);
    g.strokeStyle = Math.random() < 0.5 ? '#8f5f3a' : '#ffe6b8';
    g.lineWidth = rnd(0.8, 2 + depth * 3.4);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + len * 0.5, y + rnd(-2.5, 2.5), x + len, y + rnd(-1.5, 1.5));
    g.stroke();
    g.restore();
  }
  for (let i = 0; i < 46; i++) {
    g.save();
    g.globalAlpha = rnd(0.08, 0.22);
    g.fillStyle = Math.random() < 0.5 ? '#7c5434' : '#f4d6a4';
    ell(g, rnd(0, W), rnd(H * 0.56, H * 0.985), rnd(1, 2.8), rnd(0.6, 1.5));
    g.fill();
    g.restore();
  }

  // grass tufts and wildflowers in the near corners
  for (let i = 0; i < 26; i++) {
    const left = i % 2 === 0;
    const x = left ? rnd(0, W * 0.16) : rnd(W * 0.84, W);
    const y = rnd(H * 0.78, H * 0.99);
    g.save();
    g.globalAlpha = rnd(0.35, 0.65);
    g.strokeStyle = i % 3 === 0 ? '#6f7d48' : '#8a8b4e';
    g.lineWidth = 1.4;
    g.lineCap = 'round';
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.moveTo(x + k * 2, y);
      g.quadraticCurveTo(x + k * 2 + rnd(-3, 3), y - 7, x + k * 2 + rnd(-5, 5), y - rnd(10, 18));
      g.stroke();
    }
    if (i % 4 === 0) {
      g.fillStyle = ['#e9b7c4', '#f4e0a2', '#c9a6e0'][(Math.random() * 3) | 0];
      ell(g, x + 4, y - 15, 2.4, 2.4);
      g.fill();
    }
    g.restore();
  }

  /* ---------- a bored monk's margin doodles, in brown ink */
  drawMarginalia(g, W, H);

  /* ---------- loose watercolor blooms and dry-brush edges */
  g.save();
  const bloomCols = ['#d98b8f', '#b9799a', '#f0a478', '#737d4b', '#d9a441', '#8f8a9e'];
  for (let i = 0; i < 16; i++) {
    const x = rnd(0, W);
    const y = rnd(H * 0.05, H * 0.95);
    const r = rnd(W * 0.045, W * 0.14);
    wash(g, x, y, r, r * rnd(0.35, 0.7), bloomCols[(Math.random() * bloomCols.length) | 0], rnd(0.035, 0.1), rnd(4, 13), rnd(-0.8, 0.8));
  }
  g.lineCap = 'round';
  for (let i = 0; i < 28; i++) {
    const y = rnd(H * 0.1, H * 0.92);
    const x = rnd(-W * 0.1, W);
    const len = rnd(W * 0.07, W * 0.22);
    g.strokeStyle = `rgba(255,246,220,${rnd(0.035, 0.11)})`;
    g.lineWidth = rnd(1, 4);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + len * 0.5, y + rnd(-7, 7), x + len, y + rnd(-5, 5));
    g.stroke();
  }
  g.restore();

  /* ---------- paper tooth over everything */
  grain(g, W, H, 0.5);

  return c;
}

export function prepare(W, H, dpr) {
  cache = { W, H, dpr, bg: paintBackdrop(W, H, dpr) };
}

/* --------------------------------------------------------------- scene */

export function drawArena(ctx, { W, H, t, scroll, groundY, zoom = 1, focus = null }) {
  // Cover the whole visible world rect, so pulling the camera back never
  // shows the edge of the painting.
  if (cache.bg) {
    const fx = focus ? focus.x : W / 2;
    const fy = focus ? focus.y : H / 2;
    ctx.drawImage(cache.bg, fx - fx / zoom, fy - fy / zoom, W / zoom, H / zoom);
  }

  // ---- speed streaks on the sand
  const top = groundY + H * 0.012;
  const bot = H * 0.985;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const seed = i * 97.13;
    const y = top + ((i * 41) % Math.max(1, bot - top));
    const depth = (y - top) / Math.max(1, bot - top);
    const len = 16 + (i % 5) * 20 + depth * 80;
    const sp = scroll * (0.5 + depth * 1.6);
    const x = (((seed * 7 - sp) % (W + 260)) + W + 260) % (W + 260) - 130;
    ctx.strokeStyle = `rgba(112,74,42,${0.05 + depth * 0.12})`;
    ctx.lineWidth = 1 + depth * 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  ctx.restore();

  // ---- the tilt barrier: weathered timber, washed colour, ink outline
  const fenceY = groundY - H * 0.006;
  const fh = H * 0.042;
  // shadow cast on the sand
  wash(ctx, W * 0.5, fenceY + fh * 0.5, W * 0.7, fh * 0.42, '#6b4528', 0.22, 0);

  const railTop = fenceY - fh;
  const rail = ctx.createLinearGradient(0, railTop, 0, fenceY + fh * 0.1);
  rail.addColorStop(0, '#b98a56');
  rail.addColorStop(0.45, '#96683f');
  rail.addColorStop(1, '#6f4a2c');
  ctx.fillStyle = rail;
  ctx.fillRect(0, railTop, W, fh + H * 0.006);
  ctx.fillStyle = 'rgba(255,236,196,0.28)';
  ctx.fillRect(0, railTop, W, Math.max(1.5, fh * 0.14));
  ctx.strokeStyle = 'rgba(58,36,22,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, railTop);
  ctx.lineTo(W, railTop);
  ctx.moveTo(0, fenceY + H * 0.004);
  ctx.lineTo(W, fenceY + H * 0.004);
  ctx.stroke();

  const spacing = Math.max(42, W * 0.12);
  const off = -((scroll * 0.55) % spacing);
  for (let i = -1; i * spacing + off < W + spacing; i++) {
    const x = i * spacing + off;
    const pw = Math.max(5, W * 0.014);
    const pt = railTop - H * 0.014;
    const post = ctx.createLinearGradient(x, 0, x + pw, 0);
    post.addColorStop(0, '#a87a4c');
    post.addColorStop(0.55, '#7d5533');
    post.addColorStop(1, '#5a3a22');
    ctx.fillStyle = post;
    ctx.beginPath();
    ctx.moveTo(x, pt + 3);
    ctx.lineTo(x + pw * 0.25, pt);
    ctx.lineTo(x + pw * 0.75, pt + 1);
    ctx.lineTo(x + pw, pt + 4);
    ctx.lineTo(x + pw, fenceY + fh * 0.66);
    ctx.lineTo(x, fenceY + fh * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(52,32,20,0.5)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // washed pennant on every post
    const pw2 = W * 0.036;
    const cols = ['#a8323a', '#35598f', '#d9a441', '#f2e6cc'];
    const col = cols[((i % 4) + 4) % 4];
    const wave = Math.sin(t * 2.4 + i) * 2.2;
    ctx.fillStyle = rgba(col, 0.92);
    ctx.beginPath();
    ctx.moveTo(x + pw * 0.4, pt + 1);
    ctx.quadraticCurveTo(x + pw * 0.4 + pw2 * 0.5, pt - 3 + wave * 0.5, x + pw * 0.4 + pw2, pt + 4 + wave);
    ctx.quadraticCurveTo(x + pw * 0.4 + pw2 * 0.55, pt + 9, x + pw * 0.4, pt + H * 0.016);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(58,36,22,0.42)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/* ----------------------------------------------------- manuscript margin */

function drawMarginalia(ctx, W, H) {
  const s = Math.max(0.55, Math.min(1.05, W / 420));
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = '#6b4a1c';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // snail in a helm, top left
  ctx.save();
  ctx.translate(W * 0.085, H * 0.095);
  ctx.scale(s, s);
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 3.4; a += 0.18) {
    const r = 1.8 + a * 2.1;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, 10);
  ctx.quadraticCurveTo(-4, 17, 12, 9);
  ctx.quadraticCurveTo(17, 6, 15, 1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-1, -4, 7, Math.PI, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, -11);
  ctx.quadraticCurveTo(6, -19, 13, -15);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, 7);
  ctx.lineTo(18, -9);
  ctx.stroke();
  ctx.restore();

  // rabbit with a lance, top right
  ctx.save();
  ctx.translate(W * 0.905, H * 0.1);
  ctx.scale(-s, s);
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-3, -5);
  ctx.quadraticCurveTo(-7, -21, -2, -22);
  ctx.quadraticCurveTo(1, -16, 0, -6);
  ctx.moveTo(3, -5);
  ctx.quadraticCurveTo(1, -21, 6, -22);
  ctx.quadraticCurveTo(8, -15, 6, -5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(11, 8, 6, -0.4, Math.PI * 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, 12);
  ctx.lineTo(20, -12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, -12);
  ctx.lineTo(26, -14);
  ctx.lineTo(22, -8);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

export function drawCrowdCheer(ctx, { W, H, t, power }) {
  if (!cache.bg || power <= 0) return;
  const baseY = H * 0.47;
  const cols = ['#a8323a', '#35598f', '#d9a441', '#f2e2c2'];
  ctx.save();
  for (let k = 0; k < cols.length; k++) {
    ctx.globalAlpha = Math.min(1, power) * 0.5;
    ctx.fillStyle = cols[k];
    ctx.beginPath();
    for (let x = k * 3; x < W; x += 13) {
      const bounce = Math.abs(Math.sin(t * 6 + x * 0.11 + k)) * 6 * power;
      const r = 3.2 + (x % 3) * 0.5;
      ctx.moveTo(x + r, baseY - bounce);
      ctx.arc(x, baseY - bounce, r, 0, TAU);
    }
    ctx.fill();
  }
  ctx.restore();
}

/* -------------------------------------------------------------- knight */

export const ART_H = 162;
export const LANCE_REACH = 118;

/** The player's own heraldry. */
export const HERO_PAL = {
  horse: '#4a3a33',
  horseDark: '#2a1f1a',
  cloth: '#8f2233',
  cloth2: '#e8c96a',
  plate: '#e3e8ee',
  plateDark: '#8d96a3',
  plume: '#f2d98a',
};

/* ------------------------------------------------- player heraldry style */

let heroStyle = { pal: HERO_PAL, barding: 0, charge: 'chevron' };

export function setHeroStyle(style = {}) {
  heroStyle = {
    pal: style.pal || HERO_PAL,
    barding: Math.max(0, Math.min(4, style.barding || 0)),
    charge: style.charge || 'chevron',
  };
}

/** A charge, drawn inside a shield roughly 22 wide and 30 tall. */
function drawCharge(ctx, id, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.6;
  if (id === 'cross') {
    ctx.fillRect(-1.6, -10, 3.2, 18);
    ctx.fillRect(-6, -4, 12, 3.2);
  } else if (id === 'saltire') {
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(6, 8);
    ctx.moveTo(6, -8);
    ctx.lineTo(-6, 8);
    ctx.stroke();
  } else if (id === 'chevron') {
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.lineTo(0, -7);
    ctx.lineTo(7, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, 9);
    ctx.lineTo(0, 0);
    ctx.lineTo(7, 9);
    ctx.stroke();
  } else if (id === 'roundel') {
    ctx.beginPath();
    ctx.arc(0, -1, 5.6, 0, TAU);
    ctx.fill();
  } else if (id === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-7, 6);
    ctx.lineTo(-7, -5);
    ctx.lineTo(-3.5, 0);
    ctx.lineTo(0, -7);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(7, -5);
    ctx.lineTo(7, 6);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'lion') {
    ctx.beginPath();
    ctx.ellipse(-1, 1, 4.8, 3.4, 0.18, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(4, -6, 3.1, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4, 3);
    ctx.lineTo(-8, 9);
    ctx.moveTo(2, 3);
    ctx.lineTo(6, 9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, -2);
    ctx.quadraticCurveTo(-11, -8, -8, -12);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, -1, 4.6, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw a mounted jouster in loose watercolor and brown ink.
 * Local units: ground at y=0, up is negative, facing +x, art height ~162.
 */
export function drawKnight(ctx, o) {
  const {
    x,
    y,
    k,
    facing = 1,
    pal: palArg,
    t = 0,
    gait = 0,
    couch = 0.7,
    lean = 0,
    down = 0,
    dim = 0,
    glow = 0,
    shieldOn = true,
  } = o;

  const isHero = palArg === HERO_PAL;
  const pal = isHero ? heroStyle.pal : palArg;

  // Watercolor set mixed from the heraldry: a lit tint, a pooled shade, ink.
  const c = pal.cloth;
  const C = {
    clothLit: shade(c, 0.2),
    cloth: c,
    clothMid: shade(c, -0.22),
    clothDeep: shade(c, -0.42),
    horseLit: shade(pal.horse, 0.18),
    horse: pal.horse,
    horseDark: pal.horseDark,
    plateLit: shade(pal.plate, 0.35),
    plate: pal.plate,
    plateMid: mix(pal.plate, pal.plateDark, 0.5),
    plateDark: pal.plateDark,
    ink: '#33231a',
    trim: pal.cloth2,
    plume: pal.plume,
  };
  const ink = (a = 0.5, w = 1.6, col = C.ink) => {
    ctx.strokeStyle = rgba(col, a);
    ctx.lineWidth = w;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
  };

  ctx.save();
  ctx.translate(x, y);

  // soft shadow pooled on the sand
  ctx.save();
  ctx.globalAlpha = 0.3 * (1 - dim * 0.45);
  ctx.fillStyle = '#3d2616';
  ell(ctx, 0, 3 * k, (60 + down * 20) * k, 8 * k);
  ctx.fill();
  ctx.restore();

  ctx.scale(facing * k, k);
  ctx.globalAlpha = 1 - dim * 0.55;
  ctx.rotate(-lean);
  ctx.translate(0, down * 30);
  if (down > 0) ctx.rotate(down * 0.5);

  const bob = Math.sin(gait * 2) * 2.2;

  /* ---------- tail
   */
  ctx.strokeStyle = C.horseDark;
  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-50, -74 + bob);
  ctx.quadraticCurveTo(-72, -60, -70, -26 + Math.sin(t * 6) * 5);
  ctx.stroke();
  ctx.strokeStyle = rgba(C.horseLit, 0.35);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-52, -74 + bob);
  ctx.quadraticCurveTo(-68, -62, -68, -34 + Math.sin(t * 6) * 5);
  ctx.stroke();

  /* ---------- legs (far pair first)
   */
  const legY = -52 + bob * 0.4;
  const stride = 21;
  const drawLeg = (hipX, ph, wide, color) => {
    const fx = hipX + Math.cos(ph) * stride;
    const fy = -Math.max(0, Math.sin(ph)) * 15;
    // painted limb: wide wash, then a lit edge, then ink
    limb(ctx, hipX, legY, fx, fy, 27, 28, 1, wide + 1.6, rgba(C.ink, 0.55));
    limb(ctx, hipX, legY, fx, fy, 27, 28, 1, wide, color);
    limb(ctx, hipX - 0.6, legY - 0.8, fx - 0.6, fy - 0.8, 27, 28, 1, wide * 0.32, rgba(shade(color, 0.35), 0.55));
    // hoof
    ctx.fillStyle = '#20171a';
    ell(ctx, fx, fy + 1, wide * 0.62, wide * 0.42);
    ctx.fill();
    // joint
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(hipX, legY, wide * 0.62, 0, TAU);
    ctx.fill();
  };
  drawLeg(-38, gait + 2.4, 5.6, C.horseDark);
  drawLeg(30, gait + 0.5, 5.6, C.horseDark);

  /* ---------- body
   */
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-52, -58 + bob);
    ctx.bezierCurveTo(-60, -84 + bob, -24, -94 + bob, 6, -89 + bob);
    ctx.bezierCurveTo(30, -85 + bob, 45, -78 + bob, 46, -62 + bob);
    ctx.bezierCurveTo(47, -42 + bob, 26, -34 + bob, 0, -34 + bob);
    ctx.bezierCurveTo(-26, -34 + bob, -48, -42 + bob, -52, -58 + bob);
    ctx.closePath();
  };
  const bodyGrad = ctx.createLinearGradient(0, -94 + bob, 0, -34 + bob);
  bodyGrad.addColorStop(0, C.horseLit);
  bodyGrad.addColorStop(0.5, C.horse);
  bodyGrad.addColorStop(1, C.horseDark);
  bodyPath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // pooled pigment on the belly, a lit sheen on the rump
  ctx.save();
  bodyPath();
  ctx.clip();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = C.horseDark;
  ell(ctx, -4, -36 + bob, 46, 12, -0.05);
  ctx.fill();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#fff0d2';
  ell(ctx, -20, -80 + bob, 26, 8, -0.16);
  ctx.fill();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = '#3a281c';
  ell(ctx, -32, -58 + bob, 16, 20, 0.2);
  ctx.fill();
  ctx.restore();
  bodyPath();
  ink(0.5, 1.7);
  ctx.stroke();

  /* ---------- caparison (heraldic cloth)
   */
  const clothPath = () => {
    ctx.beginPath();
    ctx.moveTo(-40, -84 + bob);
    ctx.lineTo(34, -82 + bob);
    ctx.quadraticCurveTo(40, -58 + bob, 33, -34 + bob);
    ctx.quadraticCurveTo(12, -28 + bob, -6, -33 + bob);
    ctx.quadraticCurveTo(-30, -30 + bob, -42, -38 + bob);
    ctx.quadraticCurveTo(-44, -62 + bob, -40, -84 + bob);
    ctx.closePath();
  };
  const clothGrad = ctx.createLinearGradient(-40, -86 + bob, 36, -30 + bob);
  clothGrad.addColorStop(0, C.clothLit);
  clothGrad.addColorStop(0.45, C.cloth);
  clothGrad.addColorStop(1, C.clothMid);
  clothPath();
  ctx.fillStyle = clothGrad;
  ctx.fill();
  ctx.save();
  clothPath();
  ctx.clip();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#fff2d8';
  ell(ctx, -14, -74 + bob, 22, 8, -0.1);
  ctx.fill();
  ctx.globalAlpha = 0.26;
  ctx.fillStyle = C.clothDeep;
  ell(ctx, 8, -32 + bob, 34, 9, -0.04);
  ctx.fill();
  ctx.restore();
  clothPath();
  ink(0.55, 1.5, C.clothDeep);
  ctx.stroke();
  // trim
  ctx.strokeStyle = rgba(C.trim, 0.95);
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-41, -42 + bob);
  ctx.quadraticCurveTo(-10, -30 + bob, 33, -40 + bob);
  ctx.stroke();
  // charge (a chevron)
  ctx.fillStyle = rgba(C.trim, 0.92);
  ctx.beginPath();
  ctx.moveTo(-6, -74 + bob);
  ctx.lineTo(8, -58 + bob);
  ctx.lineTo(2, -58 + bob);
  ctx.lineTo(-6, -66 + bob);
  ctx.lineTo(-14, -58 + bob);
  ctx.lineTo(-20, -58 + bob);
  ctx.closePath();
  ctx.fill();

  /* ---------- horse armour (Glow-purchased, player only)
   */
  if (isHero && heroStyle.barding > 0) {
    const lvl = heroStyle.barding;
    const trim2 = lvl >= 4 ? C.trim : C.plateDark;
    const armor = (pathFn) => {
      const ag = ctx.createLinearGradient(0, -88 + bob, 0, -44 + bob);
      ag.addColorStop(0, C.plateLit);
      ag.addColorStop(0.6, C.plate);
      ag.addColorStop(1, C.plateMid);
      pathFn();
      ctx.fillStyle = ag;
      ctx.fill();
      ctx.strokeStyle = rgba(trim2, lvl >= 4 ? 0.95 : 0.8);
      ctx.lineWidth = lvl >= 4 ? 2.4 : 1.6;
      ctx.stroke();
    };
    // peytral across the chest, kept low so the caparison still shows
    armor(() => {
      ctx.beginPath();
      ctx.moveTo(-21, -74 + bob);
      ctx.quadraticCurveTo(2, -80 + bob, 25, -72 + bob);
      ctx.quadraticCurveTo(29, -58 + bob, 19, -48 + bob);
      ctx.quadraticCurveTo(2, -43 + bob, -16, -48 + bob);
      ctx.quadraticCurveTo(-26, -58 + bob, -21, -74 + bob);
      ctx.closePath();
    });
    if (lvl >= 2) {
      // chanfron over the horse's face
      armor(() => {
        ctx.beginPath();
        ctx.moveTo(72, -124 + bob);
        ctx.quadraticCurveTo(94, -123 + bob, 100, -108 + bob);
        ctx.quadraticCurveTo(93, -99 + bob, 84, -102 + bob);
        ctx.lineTo(71, -110 + bob);
        ctx.closePath();
      });
    }
    if (lvl >= 3) {
      // crinet segments down the neck
      ctx.strokeStyle = C.plate;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const p = i / 3;
        ctx.beginPath();
        ctx.moveTo(33 + p * 35, -72 - p * 35 + bob);
        ctx.lineTo(46 + p * 32, -78 - p * 33 + bob);
        ctx.stroke();
      }
    }
  }

  /* ---------- near legs
   */
  drawLeg(-32, gait + 2.9, 6.8, C.horse);
  drawLeg(36, gait + 0.0, 6.8, C.horse);

  /* ---------- neck + head
   */
  const neckPath = () => {
    ctx.beginPath();
    ctx.moveTo(28, -70 + bob);
    ctx.bezierCurveTo(40, -92 + bob, 58, -112 + bob, 74, -120 + bob);
    ctx.lineTo(88, -104 + bob);
    ctx.bezierCurveTo(74, -96 + bob, 62, -84 + bob, 51, -62 + bob);
    ctx.closePath();
  };
  const neckGrad = ctx.createLinearGradient(40, -120 + bob, 60, -60 + bob);
  neckGrad.addColorStop(0, C.horseLit);
  neckGrad.addColorStop(1, C.horse);
  neckPath();
  ctx.fillStyle = neckGrad;
  ctx.fill();
  ink(0.5, 1.6);
  ctx.stroke();

  // head
  const headPath = () => {
    ctx.beginPath();
    ctx.moveTo(70, -124 + bob);
    ctx.quadraticCurveTo(92, -122 + bob, 100, -106 + bob);
    ctx.quadraticCurveTo(96, -94 + bob, 84, -96 + bob);
    ctx.lineTo(70, -104 + bob);
    ctx.closePath();
  };
  headPath();
  ctx.fillStyle = C.horse;
  ctx.fill();
  ink(0.5, 1.5);
  ctx.stroke();
  ctx.fillStyle = rgba(C.horseDark, 0.5);
  ell(ctx, 86, -100 + bob, 9, 4, 0.25);
  ctx.fill();
  // ears
  ctx.fillStyle = C.horse;
  ctx.beginPath();
  ctx.moveTo(68, -126 + bob);
  ctx.lineTo(71, -138 + bob);
  ctx.lineTo(77, -126 + bob);
  ctx.closePath();
  ctx.fill();
  ink(0.45, 1.2);
  ctx.stroke();
  // mane
  ctx.strokeStyle = C.horseDark;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const p = i / 4;
    ctx.beginPath();
    ctx.moveTo(34 + p * 36, -76 - p * 40 + bob);
    ctx.lineTo(26 + p * 36, -66 - p * 38 + bob);
    ctx.stroke();
  }
  // eye + bridle
  ctx.fillStyle = '#100b0d';
  ctx.beginPath();
  ctx.arc(84, -114 + bob, 1.9, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = C.trim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(92, -104 + bob);
  ctx.lineTo(84, -110 + bob);
  ctx.stroke();

  /* ---------- rider
   */
  const rz = bob * 0.7;
  // leg
  ctx.strokeStyle = C.plateDark;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -86 + rz);
  ctx.quadraticCurveTo(12, -76 + rz, 14, -62 + rz);
  ctx.stroke();
  ctx.fillStyle = '#241a1c';
  ell(ctx, 16, -58 + rz, 6, 4);
  ctx.fill();

  // torso
  const torsoGrad = ctx.createLinearGradient(-12, -130 + rz, 18, -86 + rz);
  torsoGrad.addColorStop(0, C.plateLit);
  torsoGrad.addColorStop(0.55, C.plate);
  torsoGrad.addColorStop(1, C.plateMid);
  const torsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(-10, -124 + rz);
    ctx.quadraticCurveTo(6, -130 + rz, 16, -118 + rz);
    ctx.quadraticCurveTo(18, -100 + rz, 8, -86 + rz);
    ctx.lineTo(-10, -88 + rz);
    ctx.quadraticCurveTo(-16, -106 + rz, -10, -124 + rz);
    ctx.closePath();
  };
  torsoPath();
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ink(0.5, 1.4);
  ctx.stroke();
  // tabard
  ctx.fillStyle = C.cloth;
  ctx.beginPath();
  ctx.moveTo(-2, -118 + rz);
  ctx.lineTo(14, -114 + rz);
  ctx.lineTo(10, -92 + rz);
  ctx.lineTo(-2, -94 + rz);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = rgba(C.clothLit, 0.45);
  ctx.fillRect(-1, -116 + rz, 6, 22);

  // arm to lance
  ctx.strokeStyle = rgba(C.ink, 0.55);
  ctx.lineWidth = 8.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -118 + rz);
  ctx.quadraticCurveTo(14, -112 + rz, 20, -104 + rz);
  ctx.stroke();
  ctx.strokeStyle = C.plate;
  ctx.lineWidth = 6.4;
  ctx.beginPath();
  ctx.moveTo(4, -118 + rz);
  ctx.quadraticCurveTo(14, -112 + rz, 20, -104 + rz);
  ctx.stroke();

  // shield (facing the opponent)
  if (shieldOn) {
    ctx.save();
    ctx.translate(26, -106 + rz);
    ctx.rotate(-0.12);
    const sg = ctx.createLinearGradient(-12, -14, 12, 15);
    sg.addColorStop(0, C.clothLit);
    sg.addColorStop(0.5, C.cloth);
    sg.addColorStop(1, C.clothMid);
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(-11, -14);
    ctx.lineTo(11, -14);
    ctx.quadraticCurveTo(13, 4, 0, 15);
    ctx.quadraticCurveTo(-13, 4, -11, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(C.trim, 0.95);
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = C.trim;
    drawCharge(ctx, isHero ? heroStyle.charge : 'cross', C.trim);
    ctx.restore();
  }

  // helmet
  const helmGrad = ctx.createLinearGradient(-4, -148 + rz, 18, -124 + rz);
  helmGrad.addColorStop(0, C.plateLit);
  helmGrad.addColorStop(0.6, C.plate);
  helmGrad.addColorStop(1, C.plateMid);
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.ellipse(6, -136 + rz, 11.5, 12.5, -0.1, 0, TAU);
  ctx.fill();
  ink(0.55, 1.4);
  ctx.stroke();
  ctx.fillStyle = rgba(C.plateDark, 0.85);
  ctx.fillRect(0, -137 + rz, 18, 3);
  ctx.fillStyle = '#0d0a0c';
  ctx.fillRect(9, -134 + rz, 8, 2.2);
  // plume
  ctx.strokeStyle = C.plume;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -146 + rz);
  ctx.quadraticCurveTo(-14, -150 + rz + Math.sin(t * 5) * 3, -28, -132 + rz + Math.sin(t * 5 + 1) * 4);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.trim;
  ctx.beginPath();
  ctx.moveTo(2, -143 + rz);
  ctx.quadraticCurveTo(-18, -140 + rz, -26, -124 + rz + Math.sin(t * 5 + 2) * 4);
  ctx.stroke();

  /* ---------- lance
   */
  const ang = (1 - couch) * 0.42;
  ctx.save();
  ctx.translate(20, -104 + rz);
  ctx.rotate(ang);
  const L = LANCE_REACH;
  // ink wash below the shaft
  ctx.strokeStyle = 'rgba(44,28,18,0.28)';
  ctx.lineWidth = 6.2;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(-52, 1.6);
  ctx.lineTo(L, 1.6);
  ctx.stroke();
  const grad = ctx.createLinearGradient(0, 0, L, 0);
  grad.addColorStop(0, '#6b4a2f');
  grad.addColorStop(0.72, '#c9a878');
  grad.addColorStop(1, '#efe3c8');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.lineTo(L, 0);
  ctx.stroke();
  // vamplate
  ctx.fillStyle = C.plate;
  ctx.beginPath();
  ctx.moveTo(4, -7);
  ctx.quadraticCurveTo(16, 0, 4, 8);
  ctx.lineTo(-2, 4);
  ctx.lineTo(-2, -4);
  ctx.closePath();
  ctx.fill();
  ink(0.45, 1.1);
  ctx.stroke();
  // pennon
  ctx.fillStyle = C.cloth;
  const wv = Math.sin(t * 7) * 4;
  ctx.beginPath();
  ctx.moveTo(L - 30, -2);
  ctx.quadraticCurveTo(L - 8, -12 + wv, L - 2, -4 + wv * 0.4);
  ctx.lineTo(L - 4, 0);
  ctx.closePath();
  ctx.fill();
  // steel tip
  ctx.fillStyle = '#f1f3f0';
  ctx.beginPath();
  ctx.moveTo(L, -2.6);
  ctx.lineTo(L + 10, 0);
  ctx.lineTo(L, 2.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/* ------------------------------------------------------------- effects */

export function drawSpark(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawBanner(ctx, { x, y, w, h, t, text, color = '#8f2233' }) {
  ctx.save();
  ctx.translate(x, y);
  const wave = Math.sin(t * 3) * 3;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(w * 0.5, wave, w, 0);
  ctx.lineTo(w, h);
  ctx.quadraticCurveTo(w * 0.5, h + wave, 0, h);
  ctx.closePath();
  ctx.fill();
  if (text) {
    ctx.fillStyle = 'rgba(255,240,210,0.92)';
    ctx.font = `600 ${Math.round(h * 0.5)}px ui-serif, Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1);
  }
  ctx.restore();
}

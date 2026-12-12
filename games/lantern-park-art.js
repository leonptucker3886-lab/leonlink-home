/* Lantern Park — the painting.
   Painted night ballparks, crowd, lights, wall, grass, the pitch, the swing,
   ball flight, fireworks. State lives in lantern-park.js. */
window.LLPArt = (function () {
  'use strict';
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var bg = null, grain = null, P = null;
  var stars = [], sparks = [], fireworks = [], motes = [];
  var swingT = 0, lastMode = '', lastBanner = '', shake = 0, flash = 0, crowdFlash = 0;
  var T = 0, RM = false;
  var S = null, view = null;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  var PAL = {
    lantern: { sky: ['#04070e', '#0a1624', '#182c3c', '#2c4555'], grass: ['#46743f', '#3a6435', '#2d5029'], dirt: ['#a06a3c', '#7a4c28'],
      wall: '#5b2f22', wallTop: '#7a4431', stands: ['#0b1420', '#101d2b', '#182838'], light: '#f4d79a', moon: '#fbf2d6',
      accent: '#e8a33d', water: null, curtain: null, cactus: null },
    harbor: { sky: ['#03080d', '#081a26', '#0e2c3c', '#1d4b5c'], grass: ['#3d6b52', '#315944', '#274a38'], dirt: ['#8f6039', '#6b4528'],
      wall: '#1f3a46', wallTop: '#2d5261', stands: ['#08141b', '#0d1e29', '#152a35'], light: '#cfeaf2', moon: '#e8f4f4',
      accent: '#66d7e8', water: '#0a2233', curtain: null, cactus: null },
    desert: { sky: ['#0b0612', '#2a1230', '#54243f', '#7a3d4c'], grass: ['#7d7a4c', '#6b6c41', '#585c36'], dirt: ['#b98552', '#8a5e3a'],
      wall: '#4a2a2e', wallTop: '#65383c', stands: ['#140d1c', '#1e1326', '#2a1a30'], light: '#ffd9b0', moon: '#ffe9c8',
      accent: '#ef9a5a', water: null, curtain: null, cactus: '#1c1420' },
    crown: { sky: ['#04060f', '#0a1230', '#182456', '#3a4270'], grass: ['#3a6440', '#305537', '#27462d'], dirt: ['#8f5a35', '#6a4226'],
      wall: '#4a3a1c', wallTop: '#6e5626', stands: ['#0b1020', '#111a2e', '#1a2540'], light: '#ffe0a4', moon: '#f6e7c2',
      accent: '#f0c76a', water: null, curtain: '#6d1622', cactus: null }
  };

  function build() {
    cv = document.getElementById('cv');
    if (!cv || !window.LLP) return;
    ctx = cv.getContext('2d');
    S = window.LLP.S; view = window.LLP.view;
    W = view.w || window.innerWidth; H = view.h || window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    P = PAL[(S.save && S.save.park) || 'lantern'] || PAL.lantern;
    seedSky();
    paintBackdrop();
    makeGrain();
    motes = [];
    for (var i = 0; i < 20; i++) motes.push({ x: rnd(0, W), y: rnd(H * 0.2, H * 0.7), s: rnd(0.6, 1.6), a: rnd(0.06, 0.2), sp: rnd(2, 8) });
  }

  function seedSky() {
    var r = rng(20261212);
    stars = [];
    for (var i = 0; i < 90; i++) stars.push({ x: r() * W, y: r() * H * 0.25, s: 0.4 + r() * 1.3, a: 0.15 + r() * 0.6, p: r() * 6.3 });
  }

  function wallY() { return H * 0.425; }
  function fieldTop() { return H * 0.40; }
  function plateY() { return H * 0.855; }

  function paintBackdrop() {
    bg = document.createElement('canvas');
    bg.width = Math.round(W * dpr); bg.height = Math.round(H * dpr);
    var c = bg.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var hy = H * 0.31;
    // sky
    var sg = c.createLinearGradient(0, 0, 0, hy + H * 0.1);
    sg.addColorStop(0, P.sky[0]); sg.addColorStop(0.45, P.sky[1]); sg.addColorStop(0.8, P.sky[2]); sg.addColorStop(1, P.sky[3]);
    c.fillStyle = sg; c.fillRect(0, 0, W, hy + H * 0.14);
    // stars
    var r = rng(99);
    for (var i = 0; i < 80; i++) {
      c.fillStyle = 'rgba(240,238,220,' + (0.12 + r() * 0.5) + ')';
      c.fillRect(r() * W, r() * H * 0.24, 1.2, 1.2);
    }
    // moon
    if (P.moon) {
      var mx = W * 0.74, my = H * 0.115, mr = Math.min(W, H) * 0.042;
      var mg = c.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.4);
      mg.addColorStop(0, 'rgba(250,244,220,.28)'); mg.addColorStop(1, 'rgba(250,244,220,0)');
      c.fillStyle = mg; c.beginPath(); c.arc(mx, my, mr * 3.4, 0, 7); c.fill();
      c.fillStyle = P.moon; c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill();
      c.fillStyle = 'rgba(0,0,0,.08)'; c.beginPath(); c.arc(mx - mr * 0.3, my + mr * 0.2, mr * 0.22, 0, 7); c.fill();
      c.beginPath(); c.arc(mx + mr * 0.35, my - mr * 0.28, mr * 0.14, 0, 7); c.fill();
    }
    // distant skyline / mesa / water
    if (P.water) {
      c.fillStyle = P.water; c.fillRect(0, hy - H * 0.02, W, H * 0.07);
      c.fillStyle = 'rgba(255,235,190,.18)';
      for (var wi = 0; wi < 18; wi++) c.fillRect(rnd(0, W), hy + rnd(-H * 0.01, H * 0.04), rnd(4, 18), 1.2);
    }
    if (P.cactus) {
      c.fillStyle = P.cactus;
      for (var ci = 0; ci < 7; ci++) {
        var cx = rnd(0, W), cy = hy, ch = rnd(16, 34);
        c.fillRect(cx, cy - ch, 4, ch);
        c.fillRect(cx - 7, cy - ch * 0.7, 4, 10);
        c.fillRect(cx + 7, cy - ch * 0.55, 4, 8);
      }
    }
    // stands
    var sx0 = -W * 0.05, sw = W * 1.1;
    var stg = c.createLinearGradient(0, H * 0.12, 0, hy + H * 0.07);
    stg.addColorStop(0, P.stands[2]); stg.addColorStop(0.6, P.stands[1]); stg.addColorStop(1, P.stands[0]);
    c.fillStyle = stg;
    c.beginPath(); c.moveTo(sx0, H * 0.13);
    c.quadraticCurveTo(W / 2, H * 0.07, sx0 + sw, H * 0.13);
    c.lineTo(sx0 + sw, hy + H * 0.05);
    c.quadraticCurveTo(W / 2, hy + H * 0.12, sx0, hy + H * 0.05);
    c.closePath(); c.fill();
    // crowd dots
    var crowdR = rng(4242);
    var tints = ['#c9bfa8', '#8fa1b3', '#b3232a', '#e8a33d', '#6f8fa4', '#d8d0bc'];
    for (var row = 0; row < 18; row++) {
      var ry = H * 0.145 + row * H * 0.0125;
      for (var col = 0; col < 70; col++) {
        var cx2 = -W * 0.03 + col * (W * 1.06 / 70) + (row % 2) * 3;
        var cy2 = ry + Math.sin((col / 70) * Math.PI) * -H * 0.012;
        if (crowdR() < 0.72) {
          c.fillStyle = tints[Math.floor(crowdR() * tints.length)];
          c.globalAlpha = 0.18 + crowdR() * 0.3;
          c.beginPath(); c.arc(cx2, cy2, 1 + crowdR() * 0.8, 0, 7); c.fill();
        }
      }
    }
    c.globalAlpha = 1;
    // stand tiers + rails
    for (var tier = 1; tier <= 3; tier++) {
      var ty = H * 0.145 + tier * H * 0.055;
      c.strokeStyle = 'rgba(200,190,165,.12)'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(0, ty); c.quadraticCurveTo(W / 2, ty - H * 0.03, W, ty); c.stroke();
    }
    c.strokeStyle = 'rgba(232,163,61,.22)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, hy + H * 0.015); c.quadraticCurveTo(W / 2, hy - H * 0.02, W, hy + H * 0.015); c.stroke();
    // light towers
    [0.1, 0.9].forEach(function (lx) {
      var x = W * lx, base = H * 0.13, top = H * 0.035;
      c.strokeStyle = 'rgba(140,150,160,.5)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, H * 0.28); c.lineTo(x, top + H * 0.03); c.stroke();
      c.save(); c.translate(x, top + H * 0.03); c.rotate(lx < 0.5 ? 0.18 : -0.18);
      var bw = Math.min(W * 0.12, H * 0.12), bh = H * 0.048;
      c.fillStyle = '#1a2430'; c.strokeStyle = '#3c4a58'; c.lineWidth = 1.4;
      c.beginPath(); c.rect(-bw / 2, -bh / 2, bw, bh); c.fill(); c.stroke();
      for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) {
        c.fillStyle = P.light; c.globalAlpha = 0.9;
        c.beginPath(); c.arc(-bw * 0.36 + i * bw * 0.24, -bh * 0.2 + j * bh * 0.4, bh * 0.11, 0, 7); c.fill();
      }
      c.restore();
      var gl = c.createRadialGradient(x, top + H * 0.035, 4, x, top + H * 0.035, W * 0.3);
      gl.addColorStop(0, 'rgba(255,225,170,.18)'); gl.addColorStop(1, 'rgba(255,225,170,0)');
      c.fillStyle = gl; c.fillRect(x - W * 0.3, 0, W * 0.6, H * 0.4);
    });
    // scoreboard
    var sbw = Math.min(W * 0.26, H * 0.24), sbh = sbw * 0.46;
    var sbx = W / 2 - sbw / 2, sby = H * 0.168;
    c.fillStyle = '#08111a'; c.strokeStyle = 'rgba(220,210,180,.25)'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(sbx, sby, sbw, sbh, 5); c.fill(); c.stroke();
    c.fillStyle = 'rgba(232,163,61,.85)';
    c.fillRect(sbx + sbw * 0.08, sby + sbh * 0.22, sbw * 0.2, sbh * 0.12);
    c.fillRect(sbx + sbw * 0.08, sby + sbh * 0.5, sbw * 0.3, sbh * 0.1);
    c.fillStyle = 'rgba(200,220,230,.5)';
    for (var si = 0; si < 4; si++) c.fillRect(sbx + sbw * (0.44 + si * 0.1), sby + sbh * 0.3, sbw * 0.06, sbh * 0.4);
    // crown banners / lanterns at the wall
    if (P.curtain) {
      [0.08, 0.92].forEach(function (bx) {
        c.fillStyle = P.curtain;
        c.beginPath(); c.moveTo(W * bx - W * 0.04, H * 0.24); c.lineTo(W * bx + W * 0.04, H * 0.24);
        c.lineTo(W * bx + W * 0.03, H * 0.42); c.lineTo(W * bx - W * 0.03, H * 0.42); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(240,200,110,.45)'; c.lineWidth = 2; c.stroke();
      });
    }
    // outfield wall
    var wy = wallY();
    c.beginPath();
    c.moveTo(-W * 0.02, wy + H * 0.03);
    c.quadraticCurveTo(W / 2, wy - H * 0.026, W * 1.02, wy + H * 0.03);
    c.lineTo(W * 1.02, wy + H * 0.105);
    c.quadraticCurveTo(W / 2, wy + H * 0.048, -W * 0.02, wy + H * 0.105);
    c.closePath();
    var wg = c.createLinearGradient(0, wy, 0, wy + H * 0.11);
    wg.addColorStop(0, P.wallTop); wg.addColorStop(1, P.wall);
    c.fillStyle = wg; c.fill();
    c.strokeStyle = 'rgba(255,240,210,.22)'; c.lineWidth = 1.2; c.stroke();
    // yellow home run line on top of the wall
    c.strokeStyle = 'rgba(240,210,110,.85)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-W * 0.02, wy + H * 0.032);
    c.quadraticCurveTo(W / 2, wy - H * 0.024, W * 1.02, wy + H * 0.032); c.stroke();
    // wall ads
    var adR = rng(31), adc = ['#c9bfa8', '#8fa1b3', '#b3232a', '#e8a33d', '#4a6a7a'];
    for (var ad = 0; ad < 12; ad++) {
      var ax = W * 0.1 + ad * W * 0.07;
      c.fillStyle = adc[ad % adc.length]; c.globalAlpha = 0.32;
      c.fillRect(ax, wy + H * 0.038 + Math.sin(ad) * 2, W * 0.05, H * 0.022);
    }
    c.globalAlpha = 1;
    // lower facade between stands and wall
    c.fillStyle = '#080f15';
    c.fillRect(0, hy + H * 0.06, W, H * 0.06);
    c.strokeStyle = 'rgba(190,200,205,.14)'; c.lineWidth = 1;
    for (var b = 0; b < 10; b++) {
      var bx = W * (0.04 + b * 0.1);
      c.beginPath(); c.moveTo(bx, hy + H * 0.06); c.lineTo(bx + W * 0.02, hy + H * 0.12); c.stroke();
    }
    c.strokeStyle = 'rgba(240,210,110,.7)'; c.lineWidth = 3;
    [0.035, 0.965].forEach(function (fx) {
      c.beginPath(); c.moveTo(W * fx, hy + H * 0.03); c.lineTo(W * fx, H * 0.22); c.stroke();
    });
    // light pools on the grass
    [0.14, 0.86].forEach(function (lx) {
      var pg = c.createRadialGradient(W * lx, wy + H * 0.14, 8, W * lx, wy + H * 0.14, W * 0.42);
      pg.addColorStop(0, 'rgba(255,235,190,.10)'); pg.addColorStop(1, 'rgba(255,235,190,0)');
      c.fillStyle = pg; c.fillRect(0, wy, W, H * 0.5);
    });
    // field grass
    var ft = fieldTop();
    c.beginPath();
    c.moveTo(-W * 0.05, wy + H * 0.06);
    c.quadraticCurveTo(W / 2, wy + H * 0.01, W * 1.05, wy + H * 0.06);
    c.lineTo(W * 1.05, H * 1.02); c.lineTo(-W * 0.05, H * 1.02); c.closePath();
    var gg = c.createLinearGradient(0, wy, 0, H);
    gg.addColorStop(0, P.grass[2]); gg.addColorStop(0.35, P.grass[1]); gg.addColorStop(1, P.grass[0]);
    c.fillStyle = gg; c.fill();
    // mow stripes (wedges from the plate)
    c.save(); c.clip();
    var px = W / 2, py = H * 1.06;
    for (var s = -9; s <= 9; s++) {
      if (s % 2 === 0) continue;
      var a0 = s / 10 * 0.9 - 0.06, a1 = (s + 1) / 10 * 0.9 - 0.06;
      c.fillStyle = 'rgba(255,255,255,.06)';
      c.beginPath(); c.moveTo(px, py);
      c.lineTo(px + Math.sin(a0) * W * 1.6, py - Math.cos(a0) * H * 1.3);
      c.lineTo(px + Math.sin(a1) * W * 1.6, py - Math.cos(a1) * H * 1.3);
      c.closePath(); c.fill();
    }
    c.restore();
    // infield dirt
    c.beginPath();
    c.ellipse(W / 2, H * 0.885, W * 0.62, H * 0.19, 0, Math.PI, 0);
    c.lineTo(W * 1.12, H * 1.02); c.lineTo(-W * 0.12, H * 1.02); c.closePath();
    var dg = c.createLinearGradient(0, H * 0.68, 0, H);
    dg.addColorStop(0, P.dirt[0]); dg.addColorStop(1, P.dirt[1]);
    c.fillStyle = dg; c.fill();
    c.strokeStyle = 'rgba(255,240,210,.16)'; c.lineWidth = 1.2;
    c.beginPath(); c.ellipse(W / 2, H * 0.885, W * 0.62, H * 0.19, 0, Math.PI, 0); c.stroke();
    // bases
    function base(bx, by, sz) {
      c.save(); c.translate(bx, by); c.rotate(Math.PI / 4);
      c.fillStyle = '#f6efdc'; c.globalAlpha = 0.9; c.fillRect(-sz / 2, -sz / 2, sz, sz); c.restore();
    }
    base(W / 2, H * 0.645, Math.min(W, H) * 0.019);
    base(W / 2 - W * 0.19, H * 0.735, Math.min(W, H) * 0.018);
    base(W / 2 + W * 0.19, H * 0.735, Math.min(W, H) * 0.018);
    // home plate
    c.save(); c.translate(W / 2, plateY()); c.fillStyle = '#f8f2e2'; c.globalAlpha = 0.92;
    var hp = Math.min(W, H) * 0.024;
    c.beginPath(); c.moveTo(-hp, -hp * 0.4); c.lineTo(hp, -hp * 0.4); c.lineTo(hp, hp * 0.3); c.lineTo(0, hp); c.lineTo(-hp, hp * 0.3); c.closePath(); c.fill(); c.restore();
    // mound + pitcher
    c.fillStyle = 'rgba(190,150,100,.55)';
    c.beginPath(); c.ellipse(W / 2, H * 0.540, W * 0.06, H * 0.013, 0, 0, 7); c.fill();
    c.fillStyle = '#0c1520';
    var ps = Math.min(W, H);
    c.beginPath(); c.arc(W / 2, H * 0.497, ps * 0.015, 0, 7); c.fill();
    c.beginPath(); c.moveTo(W / 2 - ps * 0.017, H * 0.507); c.lineTo(W / 2 + ps * 0.017, H * 0.507);
    c.lineTo(W / 2 + ps * 0.013, H * 0.532); c.lineTo(W / 2 - ps * 0.013, H * 0.532); c.closePath(); c.fill();
    c.fillRect(W / 2 - ps * 0.012, H * 0.53, ps * 0.008, ps * 0.016);
    c.fillRect(W / 2 + ps * 0.004, H * 0.53, ps * 0.008, ps * 0.016);
    c.fillStyle = '#1a2530'; c.beginPath(); c.arc(W / 2 + ps * 0.022, H * 0.512, ps * 0.009, 0, 7); c.fill();
    // outfield fielders (tiny silhouettes)
    c.fillStyle = 'rgba(8,14,20,.55)';
    [[0.26, 0.43], [0.62, 0.415], [0.78, 0.44], [0.47, 0.405]].forEach(function (f) {
      c.beginPath(); c.arc(W * f[0], H * f[1], 2.4, 0, 7); c.fill();
    });
    // vignette warm
    var vg = c.createRadialGradient(W / 2, H * 0.45, H * 0.2, W / 2, H * 0.55, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }

  function makeGrain() {
    grain = document.createElement('canvas');
    grain.width = W; grain.height = H;
    var g = grain.getContext('2d'), img = g.createImageData(W, H), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = 128 + (Math.random() * 2 - 1) * 26;
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 12;
    }
    g.putImageData(img, 0, 0);
  }

  function drawBall(x, y, r, spin, white) {
    // shadow / glow
    var gl = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 2.1);
    gl.addColorStop(0, 'rgba(255,245,220,.17)'); gl.addColorStop(1, 'rgba(255,245,220,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, 7); ctx.fill();
    var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
    g.addColorStop(0, '#fffdf6'); g.addColorStop(0.6, '#f2e8d4'); g.addColorStop(1, '#b9a888');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    // seams
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r * 0.98, 0, 7); ctx.clip();
    ctx.strokeStyle = '#b3232a'; ctx.lineWidth = Math.max(0.8, r * 0.1);
    for (var i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(x - r * 0.7 + i * r * 1.4, y + Math.sin(spin + i) * r * 0.2, r * 0.8, -0.9, 0.9);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(120,90,60,.35)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  }

  function drawReticle() {
    if (!S.reticle) return;
    var x = S.reticle.x, y = S.reticle.y;
    var r = 24 + (window.LLP.BATS ? 0 : 0);
    var pulse = 0.85 + 0.15 * Math.sin(T * 3.2);
    ctx.save();
    // soft ring
    var g = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 2.2);
    g.addColorStop(0, 'rgba(255,220,150,.16)'); g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.2, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,238,200,' + (0.75 * pulse) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(232,163,61,.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, 7); ctx.stroke();
    // cross
    ctx.strokeStyle = 'rgba(255,240,210,.7)'; ctx.lineWidth = 1.4;
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
      ctx.beginPath(); ctx.moveTo(x + d[0] * r * 0.7, y + d[1] * r * 0.7);
      ctx.lineTo(x + d[0] * r * 1.35, y + d[1] * r * 1.35); ctx.stroke();
    });
    ctx.restore();
  }

  function drawPitch() {
    if (S.mode !== 'pitch' || !S.pitch) return;
    var p = S.pitch;
    // trail
    for (var i = 1; i <= 4; i++) {
      var tt = Math.max(0, p.t - i * 0.03);
      var kk = clamp(tt / p.dur, 0, 1.1);
      var ee = kk * kk * (3 - 2 * kk);
      var tx = p.sx + (p.ex - p.sx) * ee + p.breakX * Math.pow(kk, 3);
      var ty = p.sy + (p.ey - p.sy) * ee + Math.sin(kk * Math.PI) * -8;
      var rr = (p.r0 + (p.r1 - p.r0) * Math.pow(clamp(kk, 0, 1), 1.7)) * (1 - i * 0.12);
      ctx.fillStyle = 'rgba(255,250,235,' + (0.16 - i * 0.03) + ')';
      ctx.beginPath(); ctx.arc(tx, ty, Math.max(1, rr), 0, 7); ctx.fill();
    }
    drawBall(p.x, p.y, p.r, p.t * 9, true);
  }

  function drawFlight() {
    if (S.mode !== 'flight' || !S.flight) return;
    var f = S.flight;
    var k = clamp(f.t / f.dur, 0, 1);
    var e = k;
    var x = f.plateX + (f.tx - f.plateX) * e;
    var yBase = f.plateY + (f.ty - f.plateY) * e;
    var arc = Math.sin(Math.PI * e) * (H * 0.17 + (f.power / 500) * H * 0.07);
    var y = yBase - arc;
    var r = 10 * (1 - 0.65 * e) + 1.5;
    // trail
    for (var i = 1; i < 7; i++) {
      var t2 = clamp(k - i * 0.018, 0, 1);
      var x2 = f.plateX + (f.tx - f.plateX) * t2;
      var y2 = f.plateY + (f.ty - f.plateY) * t2 - Math.sin(Math.PI * t2) * (H * 0.17 + (f.power / 500) * H * 0.07);
      ctx.fillStyle = 'rgba(255,245,220,' + (0.24 - i * 0.03) + ')';
      ctx.beginPath(); ctx.arc(x2, y2, Math.max(1, r * (1 - i * 0.08)), 0, 7); ctx.fill();
    }
    drawBall(x, y, r, e * 12);
    if (f.hr && k > 0.55) {
      ctx.fillStyle = 'rgba(255,235,190,' + (0.4 + 0.3 * Math.sin(T * 14)) + ')';
      ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, 7); ctx.fill();
    }
  }

  function drawBat() {
    if (S.mode === 'title' || S.mode === 'over') return;
    if (W < 560) return;
    var x0 = W * 0.94, y0 = H * 0.95;
    var swinging = swingT > 0;
    var ang = swinging ? -2.0 + (1 - swingT / 0.24) * 1.6 : -0.8;
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(ang);
    var bl = Math.min(W * 0.62, H * 0.3);
    var bw = bl * 0.17;
    var g = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    g.addColorStop(0, '#6a3f1e'); g.addColorStop(0.4, '#d9aa70'); g.addColorStop(0.62, '#c08a4e'); g.addColorStop(1, '#7a4a24');
    ctx.fillStyle = g;
    // tapered bat: thin handle, thick barrel
    ctx.beginPath();
    ctx.moveTo(-bw * 0.22, 0);
    ctx.quadraticCurveTo(-bw * 0.3, -bl * 0.34, -bw * 0.5, -bl * 0.72);
    ctx.quadraticCurveTo(-bw * 0.62, -bl * 0.9, -bw * 0.3, -bl);
    ctx.quadraticCurveTo(0, -bl * 1.06, bw * 0.3, -bl);
    ctx.quadraticCurveTo(bw * 0.62, -bl * 0.9, bw * 0.5, -bl * 0.72);
    ctx.quadraticCurveTo(bw * 0.3, -bl * 0.34, bw * 0.22, 0);
    ctx.closePath(); ctx.fill();
    // tape / knob
    ctx.fillStyle = '#2a1c10'; ctx.fillRect(-bw * 0.26, -bl * 0.16, bw * 0.52, bl * 0.16);
    ctx.fillStyle = '#c9a35b'; ctx.fillRect(-bw * 0.32, -bl * 0.22, bw * 0.64, bl * 0.045);
    ctx.strokeStyle = 'rgba(40,20,8,.5)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    if (swinging) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, swingT * 2);
      ctx.strokeStyle = 'rgba(255,220,160,.35)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(x0, y0, Math.min(W, H) * 0.4, -2.2, -0.6); ctx.stroke();
      ctx.restore();
    }
  }

  function spawnFireworks(x, y, n) {
    var cols = ['#ffd27a', '#ff8a5c', '#8fd3ff', '#f7f0d8', '#ff5fbf'];
    for (var i = 0; i < n; i++) {
      var a = rnd(0, Math.PI * 2), sp = rnd(40, 190);
      fireworks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(0.8, 1.8), c: cols[Math.floor(rnd(0, cols.length))], r: rnd(1.6, 3.4) });
    }
  }

  function drawFireworks(dt) {
    for (var i = fireworks.length - 1; i >= 0; i--) {
      var f = fireworks[i];
      f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 60 * dt; f.vx *= 0.99; f.life -= dt;
      if (f.life <= 0) { fireworks.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.3));
      ctx.fillStyle = f.c;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw(dt) {
    if (!ctx || !bg) return;
    dt = Math.min(0.05, dt || 0.016);
    T += dt;
    // mode transitions
    if (S.mode !== lastMode) {
      if (S.mode === 'flight') swingT = 0.24;
      lastMode = S.mode;
    }
    if (swingT > 0) swingT = Math.max(0, swingT - dt);
    // strike detection for fireworks
    var bm = document.getElementById('bannerMain');
    if (bm && bm.textContent === 'HOME RUN' && S.flight === null && S.mode === 'result') {
      var key = S.hr + ':' + S.out + ':' + S.longest;
      if (key !== lastBanner) {
        lastBanner = key;
        var fy = H * 0.26 + rnd(-H * 0.03, H * 0.05);
        spawnFireworks(W * rnd(0.25, 0.75), fy, 54);
        spawnFireworks(W * rnd(0.15, 0.35), fy + H * 0.05, 36);
        spawnFireworks(W * rnd(0.65, 0.85), fy + H * 0.02, 36);
        crowdFlash = 0.55; flash = 0.25; shake = 0.35;
      }
    }
    var sx = 0, sy = 0;
    if (shake > 0) { sx = rnd(-3, 3) * shake; sy = rnd(-2, 2) * shake; shake = Math.max(0, shake - dt * 2); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.translate(sx, sy);
    ctx.drawImage(bg, 0, 0, W, H);
    // crowd flash (camera flashes)
    if (crowdFlash > 0) {
      ctx.fillStyle = 'rgba(255,245,215,' + crowdFlash * 0.2 + ')';
      ctx.fillRect(0, 0, W, H * 0.45);
      crowdFlash = Math.max(0, crowdFlash - dt * 0.9);
    }
    // outfield lights shimmer
    if (!RM) {
      var sh = 0.02 * Math.sin(T * 5.1) + 0.012 * Math.sin(T * 9.3);
      ctx.fillStyle = 'rgba(255,210,140,' + Math.max(0, sh) + ')';
      ctx.fillRect(0, 0, W, H * 0.4);
    }
    // wind streaks
    if (S.event && (S.event.id === 'wind' || S.event.id === 'moon')) {
      ctx.strokeStyle = 'rgba(220,235,240,.18)'; ctx.lineWidth = 1;
      for (var i = 0; i < 7; i++) {
        var wy = H * 0.18 + i * H * 0.035;
        var wx = ((T * 40 + i * 90) % (W + 120)) - 60;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 40, wy); ctx.stroke();
      }
    }
    drawPitch();
    drawReticle();
    drawFlight();
    drawBat();
    drawFireworks(dt);
    // motes
    for (var m = 0; m < motes.length; m++) {
      var mo = motes[m];
      ctx.fillStyle = 'rgba(255,230,180,' + mo.a + ')';
      ctx.beginPath(); ctx.arc(mo.x + Math.sin(T * 0.4 + m) * 8, mo.y - ((T * mo.sp) % (H * 0.45)), mo.s, 0, 7); ctx.fill();
    }
    // flash
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,240,200,' + flash * 0.45 + ')'; ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - dt * 2);
    }
    // grain
    if (grain) { ctx.globalAlpha = 0.45; ctx.drawImage(grain, 0, 0, W, H); ctx.globalAlpha = 1; }
    // vignette
    var vg = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.26, W / 2, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(build, 0); });
  else setTimeout(build, 0);

  return { build: build, draw: draw };
})();

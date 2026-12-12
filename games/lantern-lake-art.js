/* Lantern Lake — the painting.
   Painted night lake, animated water, dock, angler, rod, line, spray, fireflies. */
window.LLArt = (function () {
  'use strict';
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var bg = null, grain = null, grainFull = null, moteSprite = null, dockLayer = null, vigLayer = null;
  var motes = [], farJumps = [], stars = [], shoot = null, snowflakes = [];
  var nextJump = 5, nextShoot = 12, moonX = 0, moonY = 0, moonR = 0;
  var P = null;

  var PAL = {
    lantern: { sky: ['#04070e', '#0a1624', '#182c3c', '#2c4555'], glow: ['rgba(248,235,204,.30)', 'rgba(226,199,150,.13)', 'rgba(120,150,175,.05)'],
      moon: '#fbf2d6', sea: 'rgba(206,196,168,.5)', ridges: ['#0d1926', '#0a1420', '#070f19'], rim: 'rgba(190,205,215,.10)',
      haze: ['rgba(116,146,168,0)', 'rgba(140,166,184,.20)', 'rgba(170,190,200,.30)'], tree: '#050b12',
      water: ['#1d303c', '#0d1e29', '#07131c', '#02080d'],
      wash: ['rgba(54,92,110,.16)', 'rgba(30,66,84,.20)', 'rgba(48,86,104,.13)', 'rgba(90,120,134,.08)', 'rgba(6,18,26,.28)'],
      path: 'rgba(247,233,196,', glint: '252,240,208', warm: '232,218,188', cool: '170,198,216', fish: '#12313f',
      mist: 0.10, motes: 14, aurora: 0, snow: 0, cabin: 1, lilies: 16, mp: [0.76, 0.155, 0.045] },
    marsh: { sky: ['#060f0c', '#0c1f18', '#20463a', '#5a6a3c'], glow: ['rgba(226,240,176,.22)', 'rgba(180,210,140,.12)', 'rgba(100,140,110,.05)'],
      moon: '#eef0c8', sea: 'rgba(190,196,150,.4)', ridges: ['#0c1a16', '#0a1612', '#07100d'], rim: 'rgba(190,220,180,.12)',
      haze: ['rgba(140,170,140,0)', 'rgba(160,190,150,.24)', 'rgba(190,205,160,.32)'], tree: '#05100b',
      water: ['#16261d', '#0b1a13', '#06110c', '#020806'],
      wash: ['rgba(70,110,80,.18)', 'rgba(40,80,60,.22)', 'rgba(60,100,70,.14)', 'rgba(110,140,100,.08)', 'rgba(4,14,9,.3)'],
      path: 'rgba(238,240,200,', glint: '232,242,190', warm: '226,232,180', cool: '168,206,176', fish: '#1c3a28',
      mist: 0.22, motes: 28, aurora: 0, snow: 0, cabin: 0, lilies: 26, mp: [0.70, 0.16, 0.05] },
    cove: { sky: ['#12060a', '#2a0e14', '#5c2020', '#a5502a'], glow: ['rgba(255,196,130,.32)', 'rgba(255,150,80,.16)', 'rgba(180,80,60,.06)'],
      moon: '#ffe0a8', sea: 'rgba(220,170,130,.5)', ridges: ['#1a0c10', '#160a0d', '#0f0608'], rim: 'rgba(255,190,140,.16)',
      haze: ['rgba(200,140,110,0)', 'rgba(210,150,110,.22)', 'rgba(230,170,120,.30)'], tree: '#0a0406',
      water: ['#4a231a', '#26120f', '#170a09', '#080405'],
      wash: ['rgba(160,80,50,.16)', 'rgba(120,50,40,.2)', 'rgba(200,120,70,.14)', 'rgba(220,160,110,.1)', 'rgba(20,6,6,.26)'],
      path: 'rgba(255,210,150,', glint: '255,220,170', warm: '244,196,140', cool: '196,150,140', fish: '#3c1a16',
      mist: 0.08, motes: 8, aurora: 0, snow: 0, cabin: 0, lilies: 6, mp: [0.62, 0.2, 0.055] },
    sound: { sky: ['#02060c', '#061422', '#123044', '#2f5d63'], glow: ['rgba(190,240,235,.22)', 'rgba(120,200,200,.12)', 'rgba(80,140,160,.06)'],
      moon: '#f2fbfa', sea: 'rgba(190,220,220,.45)', ridges: ['#0b1a24', '#09161f', '#061019'], rim: 'rgba(180,230,235,.16)',
      haze: ['rgba(140,190,200,0)', 'rgba(150,200,210,.2)', 'rgba(180,220,225,.28)'], tree: '#040c12',
      water: ['#16303a', '#0a1c26', '#06121a', '#02080c'],
      wash: ['rgba(60,120,130,.16)', 'rgba(40,90,110,.2)', 'rgba(80,150,150,.13)', 'rgba(140,200,200,.08)', 'rgba(4,14,20,.28)'],
      path: 'rgba(225,245,245,', glint: '225,248,248', warm: '220,240,240', cool: '170,210,220', fish: '#173642',
      mist: 0.16, motes: 6, aurora: 1, snow: 0.9, cabin: 0, lilies: 0, mp: [0.70, 0.13, 0.04] }
  };
  var RM = false;
  var T = 0;

  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var S = null, view = null;

  function build() {
    cv = document.getElementById('cv');
    if (!cv) return;
    ctx = cv.getContext('2d');
    S = window.LL.S; view = window.LL.view;
    W = view.w; H = view.h;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    P = PAL[(S.save && S.save.spot) || 'lantern'] || PAL.lantern;
    moonX = W * P.mp[0]; moonY = H * P.mp[1]; moonR = clamp(H * P.mp[2], 24, 52);
    bg = document.createElement('canvas');
    bg.width = Math.round(W * dpr); bg.height = Math.round(H * dpr);
    var bctx = bg.getContext('2d');
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintBackdrop(bctx);
    makeGrain();
    makeGrainLayer();
    makeMote();
    seedLife();
    cacheScenery();
  }

  function seedLife() {
    var r = rng(20261211), i;
    stars = [];
    for (i = 0; i < 110; i++) {
      stars.push({ x: r() * W, y: r() * (view.horizon * 0.92), s: 0.5 + r() * 1.3, a: 0.18 + r() * 0.7, f: 0.4 + r() * 2.2, p: r() * 6.28 });
    }
    motes = [];
    for (i = 0; i < P.motes; i++) {
      motes.push({ x: rnd(W * 0.02, W * 0.62), y: rnd(H * 0.58, H * 0.95), s: rnd(0.8, 2.1), a: rnd(0.25, 0.8), ph: rnd(0, 6.3), sp: rnd(0.12, 0.5) });
    }
    farJumps = []; 
  }

  function paintBackdrop(c) {
    var hor = view.horizon, moon;
    // sky wash
    var sky = c.createLinearGradient(0, 0, 0, hor + 4);
    sky.addColorStop(0, P.sky[0]);
    sky.addColorStop(0.42, P.sky[1]);
    sky.addColorStop(0.78, P.sky[2]);
    sky.addColorStop(1, P.sky[3]);
    c.fillStyle = sky; c.fillRect(0, 0, W, hor + 6);

    // bloom around the moon, low on the horizon
    var glow = c.createRadialGradient(moonX, moonY, moonR * 0.3, moonX, moonY, H * 0.62);
    glow.addColorStop(0, P.glow[0]);
    glow.addColorStop(0.22, P.glow[1]);
    glow.addColorStop(0.6, P.glow[2]);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = glow; c.fillRect(0, 0, W, hor + 40);

    // stars
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      c.globalAlpha = s.a * 0.8;
      c.fillStyle = '#fdf6df';
      c.beginPath(); c.arc(s.x, s.y, s.s * 0.7, 0, 6.284); c.fill();
    }
    c.globalAlpha = 1;

    // thin high cloud bands
    for (var k = 0; k < 4; k++) {
      var cy = hor * (0.14 + k * 0.11), cw = W * (0.5 + (k % 3) * 0.22), cx = ((k * 0.37) % 1) * W - cw * 0.2;
      var cg = c.createLinearGradient(cx, cy - 18, cx, cy + 18);
      cg.addColorStop(0, 'rgba(160,185,205,0)');
      cg.addColorStop(0.5, 'rgba(160,185,205,.075)');
      cg.addColorStop(1, 'rgba(160,185,205,0)');
      c.fillStyle = cg;
      c.beginPath(); c.ellipse(cx + cw / 2, cy, cw / 2, 15 + k * 4, 0, 0, 6.284); c.fill();
    }

    // moon
    var mg = c.createRadialGradient(moonX - moonR * 0.3, moonY - moonR * 0.3, moonR * 0.1, moonX, moonY, moonR * 1.5);
    mg.addColorStop(0, 'rgba(253,246,223,.95)');
    mg.addColorStop(0.34, 'rgba(246,231,193,.62)');
    mg.addColorStop(0.7, 'rgba(220,206,176,.12)');
    mg.addColorStop(1, 'rgba(220,206,176,0)');
    c.fillStyle = mg;
    c.beginPath(); c.arc(moonX, moonY, moonR * 1.55, 0, 6.284); c.fill();
    c.fillStyle = P.moon;
    c.beginPath(); c.arc(moonX, moonY, moonR, 0, 6.284); c.fill();
    // moon sea
    c.fillStyle = P.sea;
    c.beginPath(); c.arc(moonX - moonR * 0.28, moonY - moonR * 0.18, moonR * 0.22, 0, 6.284); c.fill();
    c.beginPath(); c.arc(moonX + moonR * 0.3, moonY + moonR * 0.24, moonR * 0.14, 0, 6.284); c.fill();
    c.beginPath(); c.arc(moonX + moonR * 0.1, moonY - moonR * 0.42, moonR * 0.09, 0, 6.284); c.fill();

    // mountain ridges
    ridge(c, hor + 2, H * 0.135, P.ridges[0], 7, 0.0016, 0.0062, 0.35);
    ridge(c, hor + 4, H * 0.095, P.ridges[1], 19, 0.0022, 0.0092, 0.5);
    ridge(c, hor + 6, H * 0.058, P.ridges[2], 43, 0.0031, 0.0135, 0.65);

    // moonlit rim on the nearest ridge
    c.strokeStyle = P.rim; c.lineWidth = 1.2;
    ridgePath(c, hor + 6, H * 0.058, 43, 0.0031, 0.0135, 0.65); c.stroke();

    // horizon haze
    var haze = c.createLinearGradient(0, hor - H * 0.07, 0, hor + 10);
    haze.addColorStop(0, P.haze[0]);
    haze.addColorStop(0.7, P.haze[1]);
    haze.addColorStop(1, P.haze[2]);
    c.fillStyle = haze; c.fillRect(0, hor - H * 0.07, W, H * 0.07 + 12);

    // treeline
    var r = rng(99117);
    c.fillStyle = P.tree;
    for (var x = -6; x < W + 8; x += 7) {
      var th = 7 + r() * 26 + Math.sin(x * 0.012) * 5;
      var tw = 4 + r() * 5;
      c.beginPath();
      c.moveTo(x, hor + 3);
      c.lineTo(x + tw / 2, hor + 3 - th);
      c.lineTo(x + tw, hor + 3);
      c.closePath(); c.fill();
    }
    c.fillStyle = 'rgba(4,9,15,.85)';
    c.fillRect(0, hor + 2, W, 3);

    // a far cabin, one warm window on the west shore
    if (P.cabin) {
      var cabX = W * 0.085, cabY = hor - 1;
      var cg2 = c.createRadialGradient(cabX, cabY - 5, 1, cabX, cabY - 5, 26);
      cg2.addColorStop(0, 'rgba(255,205,120,.5)');
      cg2.addColorStop(1, 'rgba(255,205,120,0)');
      c.fillStyle = cg2; c.beginPath(); c.arc(cabX, cabY - 5, 26, 0, 6.284); c.fill();
      c.fillStyle = '#03070c';
      c.beginPath(); c.moveTo(cabX - 13, cabY - 5); c.lineTo(cabX, cabY - 15); c.lineTo(cabX + 13, cabY - 5); c.closePath(); c.fill();
      c.fillRect(cabX - 10, cabY - 5, 20, 5);
      c.fillStyle = '#f6cd83'; c.fillRect(cabX - 3, cabY - 5, 4, 3);
    }

    // water base
    var wg = c.createLinearGradient(0, hor, 0, H);
    wg.addColorStop(0, P.water[0]);
    wg.addColorStop(0.14, P.water[1]);
    wg.addColorStop(0.5, P.water[2]);
    wg.addColorStop(1, P.water[3]);
    c.fillStyle = wg; c.fillRect(0, hor, W, H - hor);

    // broad watercolor washes, so the water is not one flat slab
    var washes = [
      [0.63, 0.66, 0.6, 0.2, P.wash[0]],
      [0.3, 0.86, 0.55, 0.22, P.wash[1]],
      [0.86, 0.52, 0.34, 0.16, P.wash[2]],
      [0.45, 0.5, 0.5, 0.14, P.wash[3]],
      [0.12, 0.62, 0.3, 0.3, P.wash[4]]
    ];
    for (var wi = 0; wi < washes.length; wi++) {
      var wa = washes[wi];
      var wx = wa[0] * W, wy = hor + wa[1] * (H - hor);
      c.save();
      c.translate(wx, wy); c.scale(wa[2] * W * 0.5, wa[3] * (H - hor));
      var wgd = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      wgd.addColorStop(0, wa[4]);
      wgd.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = wgd; c.beginPath(); c.arc(0, 0, 1, 0, 6.284); c.fill();
      c.restore();
    }

    // soft glow where the moon path starts; the live glints do the rest
    c.save();
    if ('filter' in c) c.filter = 'blur(26px)';
    var pathG = c.createLinearGradient(0, hor, 0, H);
    pathG.addColorStop(0, P.path + '.16)');
    pathG.addColorStop(0.5, P.path + '.06)');
    pathG.addColorStop(1, P.path + '0)');
    c.fillStyle = pathG;
    c.beginPath();
    c.moveTo(moonX - W * 0.006, hor);
    c.lineTo(moonX + W * 0.006, hor);
    c.lineTo(moonX + W * 0.06, H);
    c.lineTo(moonX - W * 0.06, H);
    c.closePath(); c.fill();
    c.filter = 'none';
    c.restore();

    // mirrored ridge and glow, held low in the water
    c.save();
    c.translate(0, hor * 2 + 10); c.scale(1, -1);
    ridge(c, hor + 2, H * 0.05, P.ridges[1], 19, 0.0022, 0.0092, 0.5);
    c.restore();
    c.save();
    c.translate(moonX, hor + 10); c.scale(1, 0.3);
    var hg = c.createRadialGradient(0, 0, 2, 0, 0, W * 0.2);
    hg.addColorStop(0, P.path + '.16)');
    hg.addColorStop(1, P.path + '0)');
    c.fillStyle = hg; c.beginPath(); c.arc(0, 0, W * 0.2, 0, 6.284); c.fill();
    c.restore();

    // mirrored shoreline: trees and haze held in the water
    var rref = rng(99117);
    c.fillStyle = 'rgba(5,12,17,.22)';
    for (var xr = -6; xr < W + 8; xr += 7) {
      var thr = 7 + rref() * 26 + Math.sin(xr * 0.012) * 5;
      var twr = 4 + rref() * 5;
      c.beginPath();
      c.moveTo(xr, hor + 4);
      c.lineTo(xr + twr / 2, hor + 4 + thr * 0.7);
      c.lineTo(xr + twr, hor + 4);
      c.closePath(); c.fill();
    }
    var hz2 = c.createLinearGradient(0, hor, 0, hor + (H - hor) * 0.1);
    hz2.addColorStop(0, P.path + '.10)');
    hz2.addColorStop(1, 'rgba(168,190,200,0)');
    c.fillStyle = hz2; c.fillRect(0, hor, W, (H - hor) * 0.1);

    // warm pool under the lantern, also softened into the backdrop
    var lx0 = (view ? view.anglerX : W * 0.145) - 44 * (view ? view.scale : 1);
    var lp = c.createLinearGradient(0, hor + (H - hor) * 0.55, 0, H);
    lp.addColorStop(0, 'rgba(240,170,70,0)');
    lp.addColorStop(1, 'rgba(240,170,70,.14)');
    c.save();
    if ('filter' in c) c.filter = 'blur(18px)';
    c.fillStyle = lp;
    c.beginPath();
    c.moveTo(lx0 - W * 0.02, hor + (H - hor) * 0.55);
    c.lineTo(lx0 + W * 0.02, hor + (H - hor) * 0.55);
    c.lineTo(lx0 + W * 0.1, H);
    c.lineTo(lx0 - W * 0.1, H);
    c.closePath(); c.fill();
    c.filter = 'none';
    c.restore();

    // lily pads, mostly right of the dock
    var pr = rng(3319);
    for (var li = 0; li < P.lilies; li++) {
      var lx = W * (0.35 + pr() * 0.52), ly = hor + (0.55 + pr() * 0.4) * (H - hor);
      var lr = 4 + pr() * 9;
      c.save(); c.translate(lx, ly); c.scale(1, 0.36 + pr() * 0.12);
      c.fillStyle = 'rgba(10,28,26,.8)';
      c.beginPath(); c.arc(0, 0, lr, 0.4, 6.0); c.fill();
      c.strokeStyle = 'rgba(150,190,180,.18)'; c.lineWidth = 0.7;
      c.beginPath(); c.arc(0, 0, lr, 0.4, 6.0); c.stroke();
      c.restore();
    }
    // floating leaves
    for (var fi = 0; fi < Math.round(P.lilies * 0.55); fi++) {
      var fx2 = W * (0.4 + pr() * 0.5), fy2 = hor + (0.5 + pr() * 0.45) * (H - hor);
      c.save(); c.translate(fx2, fy2); c.rotate(pr() * 6.28); c.scale(1, 0.4);
      c.fillStyle = 'rgba(86,72,44,.6)';
      c.beginPath(); c.ellipse(0, 0, 2 + pr() * 3, 1.4 + pr() * 2, 0, 0, 6.284); c.fill();
      c.restore();
    }
  }

  function ridgePath(c, base, amp, seed, f1, f2, bias) {
    var r = rng(seed * 7717 + 13);
    c.beginPath();
    c.moveTo(-10, base + 6);
    for (var x = -10; x <= W + 10; x += 9) {
      var n = r();
      var y = base - amp * (0.42 + bias * 0.4 * Math.sin(x * f1 + seed) + 0.38 * Math.sin(x * f2 + seed * 1.7)) - n * amp * 0.12;
      c.lineTo(x, y);
    }
    c.lineTo(W + 10, base + 6);
  }
  function ridge(c, base, amp, col, seed, f1, f2, bias) {
    ridgePath(c, base, amp, seed, f1, f2, bias);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }

  function makeGrain() {
    grain = document.createElement('canvas');
    grain.width = 128; grain.height = 128;
    var g = grain.getContext('2d');
    var img = g.createImageData(128, 128);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.random() * 255 | 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 16 + (Math.random() * 26 | 0);
    }
    g.putImageData(img, 0, 0);
  }

  function cacheScenery() {
    dockLayer = document.createElement('canvas');
    dockLayer.width = Math.round(W * dpr); dockLayer.height = Math.round(H * dpr);
    var dc = dockLayer.getContext('2d');
    dc.setTransform(dpr, 0, 0, dpr, 0, 0);
    var real = ctx;
    ctx = dc;
    drawDock();
    drawAngler();
    drawLanternBody();
    ctx = real;

    vigLayer = document.createElement('canvas');
    vigLayer.width = W; vigLayer.height = H;
    var vc = vigLayer.getContext('2d');
    var g = vc.createRadialGradient(W * 0.5, H * 0.58, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.72, 'rgba(0,0,0,.18)');
    g.addColorStop(1, 'rgba(0,0,0,.55)');
    vc.fillStyle = g; vc.fillRect(0, 0, W, H);
  }

  function makeGrainLayer() {
    grainFull = document.createElement('canvas');
    grainFull.width = W; grainFull.height = H;
    var g = grainFull.getContext('2d');
    var pat = g.createPattern(grain, 'repeat');
    g.fillStyle = pat; g.fillRect(0, 0, W, H);
  }
  function makeMote() {
    moteSprite = document.createElement('canvas');
    moteSprite.width = moteSprite.height = 64;
    var g = moteSprite.getContext('2d');
    var rad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rad.addColorStop(0, 'rgba(255,214,130,.95)');
    rad.addColorStop(0.32, 'rgba(255,214,130,.3)');
    rad.addColorStop(1, 'rgba(255,214,130,0)');
    g.fillStyle = rad; g.fillRect(0, 0, 64, 64);
  }

  // ---------- helpers ----------
  function fishBodyPath(L, hh) {
    ctx.beginPath();
    ctx.moveTo(-L * 0.46, 0);
    ctx.bezierCurveTo(-L * 0.32, -hh * 1.12, L * 0.14, -hh * 1.08, L * 0.4, -hh * 0.34);
    ctx.bezierCurveTo(L * 0.49, -hh * 0.13, L * 0.49, hh * 0.13, L * 0.4, hh * 0.42);
    ctx.bezierCurveTo(L * 0.14, hh * 1.02, -L * 0.32, hh * 0.9, -L * 0.46, 0);
    ctx.closePath();
  }
  function fishSil(x, y, len, dir, phase, alpha, col) {
    var L = len, hh = len * 0.24;
    ctx.save();
    ctx.translate(x, y); ctx.scale(dir, 1);
    ctx.globalAlpha = alpha; ctx.fillStyle = col;
    fishBodyPath(L, hh); ctx.fill();
    var tw = Math.sin(phase) * hh * 0.7;
    ctx.beginPath();
    ctx.moveTo(-L * 0.42, 0);
    ctx.lineTo(-L * 0.64, -hh * 1.35 + tw);
    ctx.lineTo(-L * 0.55, -hh * 0.12 + tw * 0.3);
    ctx.lineTo(-L * 0.64, hh * 1.35 + tw);
    ctx.closePath(); ctx.fill();
    // dorsal
    ctx.beginPath();
    ctx.moveTo(-L * 0.17, -hh * 0.92);
    ctx.quadraticCurveTo(-L * 0.02, -hh * 2.15, L * 0.16, -hh * 0.7);
    ctx.closePath(); ctx.fill();
    // pelvic
    ctx.beginPath();
    ctx.moveTo(-L * 0.04, hh * 0.5);
    ctx.lineTo(-L * 0.12, hh * 1.15);
    ctx.lineTo(L * 0.06, hh * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = 'rgba(225,242,242,.5)';
    ctx.beginPath(); ctx.arc(L * 0.31, -hh * 0.24, Math.max(1.1, len * 0.012), 0, 6.284); ctx.fill();
    ctx.restore();
  }

  function waterTop() { return view.horizon; }

  // ---------- main ----------
  function draw(ts) {
    if (!ctx) return;
    T = ts || 0;
    var s = S, v = view;
    ctx.save();
    if (!RM && s.shake > 0.3) {
      ctx.translate(Math.sin(T * 63) * s.shake * 0.5, Math.cos(T * 71) * s.shake * 0.35);
    }
    ctx.drawImage(bg, 0, 0, W, H);

    drawClouds();
    drawShoot();
    if (P.aurora) drawAurora();

    drawWater();

    // far fish, dim, moving
    drawAmbientFish();

    drawFarLife();

    drawLanternGlow();
    if (dockLayer) ctx.drawImage(dockLayer, 0, 0, W, H);
    drawRod();

    drawWaitingFish();
    drawFightFish();
    drawLandFish();
    drawLine();
    drawBobber();
    drawRings();
    drawAim();
    drawParticles();
    drawFireflies();
    drawSnow();
    drawReeds();
    if (vigLayer) ctx.drawImage(vigLayer, 0, 0, W, H);

    if (s.fight && s.fight.strain > 0.04) {
      var sa = clamp(s.fight.strain / 0.62, 0, 1) * 0.45;
      var rg = ctx.createRadialGradient(W * 0.5, H * 0.55, Math.min(W, H) * 0.32, W * 0.5, H * 0.55, Math.max(W, H) * 0.72);
      rg.addColorStop(0, 'rgba(160,30,30,0)');
      rg.addColorStop(1, 'rgba(170,32,32,' + sa.toFixed(3) + ')');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }
    if (s.flash > 0.01) {
      ctx.fillStyle = 'rgba(253,246,223,' + (s.flash * 0.5) + ')';
      ctx.fillRect(0, 0, W, H);
    }
        ctx.globalAlpha = 0.055;
    if (grainFull) ctx.drawImage(grainFull, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  function drawStars() {
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      if (st.y > view.horizon * 0.98) continue;
      var tw = RM ? 1 : 0.6 + 0.4 * Math.sin(T * st.f + st.p);
      ctx.globalAlpha = st.a * tw * 0.9;
      ctx.fillStyle = '#fdf6df';
      ctx.beginPath(); ctx.arc(st.x, st.y, st.s * 0.62, 0, 6.284); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawClouds() {
    var hor = view.horizon;
    for (var k = 0; k < 3; k++) {
      var cy = hor * (0.17 + k * 0.11);
      var cw = W * (0.5 + k * 0.16);
      var cx = ((k * 0.31 + T * (0.0028 + k * 0.001)) % 1.4) * W - cw * 0.35;
      var cg = ctx.createLinearGradient(0, cy - 13, 0, cy + 13);
      cg.addColorStop(0, 'rgba(170,195,214,0)');
      cg.addColorStop(0.5, 'rgba(170,195,214,.05)');
      cg.addColorStop(1, 'rgba(170,195,214,0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.ellipse(cx + cw / 2, cy, cw / 2, 9 + k * 3, 0, 0, 6.284); ctx.fill();
    }
  }

  function drawShoot() {
    if (RM) return;
    if (!shoot) {
      nextShoot -= 1 / 60;
      if (nextShoot <= 0) {
        nextShoot = rnd(26, 52);
        shoot = { x: rnd(W * 0.15, W * 0.85), y: rnd(H * 0.05, H * 0.22), life: 0, dur: 1.1, dx: rnd(-180, 180), dy: rnd(60, 120) };
      }
      return;
    }
    shoot.life += 1 / 60;
    var p = shoot.life / shoot.dur;
    if (p >= 1) { shoot = null; return; }
    var x = shoot.x + shoot.dx * p, y = shoot.y + shoot.dy * p;
    var a = Math.sin(p * Math.PI) * 0.8;
    var g = ctx.createLinearGradient(x, y, x - shoot.dx * 0.12, y - shoot.dy * 0.12);
    g.addColorStop(0, 'rgba(253,246,223,' + a + ')');
    g.addColorStop(1, 'rgba(253,246,223,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - shoot.dx * 0.12, y - shoot.dy * 0.12); ctx.stroke();
  }

  function drawWater() {
    var hor = view.horizon, wh = H - hor;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, hor, W, wh); ctx.clip();

    // sky colour held in the top of the water
    var band = ctx.createLinearGradient(0, hor, 0, hor + wh * 0.26);
    band.addColorStop(0, 'rgba(' + P.cool + ',0)');
    band.addColorStop(0.16, 'rgba(' + P.cool + ',.10)');
    band.addColorStop(1, 'rgba(' + P.cool + ',0)');
    ctx.fillStyle = band; ctx.fillRect(0, hor, W, wh * 0.26);

    // broken glints down the moon path
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 38; i++) {
      var p = i / 37;
      var y = hor + 5 + Math.pow(p, 1.45) * wh * 0.98;
      var d = (y - hor) / wh;
      var wob = Math.sin(T * 0.8 + i * 1.1) * (2 + d * 24) + Math.sin(T * 2.1 + i * 0.5) * (1 + d * 7);
      var w = W * (0.012 + d * 0.05) * (0.7 + 0.5 * Math.sin(i * 2.3));
      var a = (0.22 - d * 0.18) * (0.55 + 0.45 * Math.sin(T * 1.6 + i * 0.9));
      if (a <= 0.004) continue;
      ctx.fillStyle = 'rgba(' + P.glint + ',' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(moonX + wob, y, w, 0.9 + d * 2.6, 0, 0, 6.284);
      ctx.fill();
    }

    // lantern glints below the dock
    var lx = view.anglerX - 44 * view.scale;
    for (var j = 0; j < 18; j++) {
      var q = j / 17;
      var ly = view.anglerY + 6 + q * (H - view.anglerY);
      var la = (0.26 - q * 0.22) * (0.8 + 0.2 * Math.sin(T * 4.2 + j * 2));
      if (la <= 0.003) continue;
      ctx.fillStyle = 'rgba(244,182,86,' + la.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(lx + Math.sin(T * 1.5 + j) * (3 + q * 12), ly, (6 + q * 30) * 0.5, 1 + q * 1.6, 0, 0, 6.284);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // three layers of long wave strokes
    for (var lay = 0; lay < 3; lay++) {
      var r = rng(4471 + lay * 977);
      var count = lay === 0 ? 22 : lay === 1 ? 18 : 12;
      for (var k = 0; k < count; k++) {
        var base = r(), bx = r(), len = 0.03 + r() * 0.11, spd = 0.35 + r() * 1.5;
        var yy = hor + 8 + (lay === 0 ? base * 0.42 : lay === 1 ? 0.3 + base * 0.42 : 0.62 + base * 0.36) * wh;
        var depth = (yy - hor) / wh;
        var alpha = (0.05 + depth * 0.05) * (lay === 2 ? 1.25 : 1);
        var x = ((bx + T * 0.005 * spd * (0.6 + depth)) % 1.4 - 0.2) * W;
        var lw = W * len * (0.45 + depth * 1.7);
        var warm = Math.max(0, 1 - Math.abs((x + lw * 0.5) - moonX) / (W * 0.34));
        var cc = warm > 0 ? P.warm : P.cool;
        ctx.strokeStyle = 'rgba(' + cc + ',' + (alpha + warm * 0.05).toFixed(3) + ')';
        ctx.lineWidth = 0.6 + depth * 1.5;
        ctx.beginPath();
        ctx.moveTo(x, yy + Math.sin(T * 0.6 + k) * (1 + depth * 2));
        ctx.quadraticCurveTo(x + lw * 0.5, yy - 1.4 + Math.sin(T * 0.8 + k) * (1.2 + depth * 2), x + lw, yy + Math.sin(T * 0.6 + k + 2) * (1 + depth * 1.6));
        ctx.stroke();
      }
    }

    // mist hanging just above the water
    var mistA = P.mist * (1 + Math.sin(T * 0.23) * 0.35);
    var mg2 = ctx.createLinearGradient(0, hor - 4, 0, hor + wh * 0.2);
    mg2.addColorStop(0, 'rgba(180,200,210,' + mistA.toFixed(3) + ')');
    mg2.addColorStop(1, 'rgba(180,200,210,0)');
    ctx.fillStyle = mg2; ctx.fillRect(0, hor - 4, W, wh * 0.2 + 4);
    ctx.restore();
  }

  function drawAmbientFish() {
    var hor = view.horizon, wh = H - hor;
    if (!S.ambient) {
      S.ambient = [];
      for (var i = 0; i < 6; i++) {
        S.ambient.push({ x: rnd(0, W), y: hor + rnd(0.16, 0.82) * wh, d: Math.random() < 0.5 ? -1 : 1, sp: rnd(6, 20), len: rnd(18, 42), ph: rnd(0, 6) });
      }
    }
    for (var j = 0; j < S.ambient.length; j++) {
      var f = S.ambient[j];
      f.x += f.d * f.sp * (RM ? 0.4 : 1) * (1 / 60);
      if (f.x < -80) { f.x = W + 60; f.y = hor + rnd(0.1, 0.8) * wh; }
      if (f.x > W + 80) { f.x = -60; f.y = hor + rnd(0.1, 0.8) * wh; }
      var depth = (f.y - hor) / wh;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, hor, W, wh); ctx.clip();
      fishSil(f.x, f.y + Math.sin(T * 0.8 + f.ph) * 3, f.len * (0.55 + depth), f.d, T * 2.4 + f.ph, 0.2 + depth * 0.16, P.fish);
      ctx.restore();
    }
  }

  function drawFarLife() {
    nextJump -= 1 / 60;
    if (nextJump <= 0 && !RM) {
      nextJump = rnd(7, 15);
      var x = rnd(W * 0.3, W * 0.95), y = view.horizon + rnd(20, (H - view.horizon) * 0.4);
      farJumps.push({ x: x, y: y, t: 0 });
      if (window.LL && LL.AU && LL.AU.ready && !LL.S.save.muted) LL.AU.plip();
    }
    for (var i = farJumps.length - 1; i >= 0; i--) {
      var f = farJumps[i];
      f.t += 1 / 60;
      var p = f.t / 1.2;
      if (p >= 1) { farJumps.splice(i, 1); continue; }
      var a = Math.sin(p * Math.PI);
      ctx.strokeStyle = 'rgba(196,216,226,' + (0.28 * a) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(f.x, f.y, 8 + 34 * p, (8 + 34 * p) * 0.3, 0, 0, 6.284); ctx.stroke();
      ctx.fillStyle = 'rgba(220,235,240,' + (0.34 * a) + ')';
      for (var k = 0; k < 4; k++) {
        ctx.beginPath(); ctx.arc(f.x + Math.sin(k * 2 + p * 5) * 10, f.y - a * 8 - k * 2, 1, 0, 6.284); ctx.fill();
      }
    }
  }

  function drawDock() {
    var s = view.scale, dy = view.anglerY + 3, end = view.dockEnd;
    var left = 0;
    // posts and reflections
    var posts = [W * 0.035, W * 0.17, end - 10 * s];
    for (var i = 0; i < posts.length; i++) {
      var px = posts[i];
      ctx.fillStyle = '#04090e';
      ctx.fillRect(px - 4 * s, dy + 6, 8 * s, H - dy);
      var ref = ctx.createLinearGradient(0, dy + 8, 0, H);
      ref.addColorStop(0, 'rgba(2,6,10,.5)');
      ref.addColorStop(1, 'rgba(2,6,10,0)');
      ctx.fillStyle = ref;
      ctx.fillRect(px - 6 * s, dy + 12, 12 * s, H - dy);
    }
    // front face
    ctx.fillStyle = '#060b12';
    ctx.beginPath();
    ctx.moveTo(left, dy + 17 * s); ctx.lineTo(end, dy + 7 * s);
    ctx.lineTo(end, dy + 25 * s); ctx.lineTo(left, dy + 39 * s);
    ctx.closePath(); ctx.fill();
    // top surface
    var tg = ctx.createLinearGradient(0, dy - 8 * s, 0, dy + 20 * s);
    tg.addColorStop(0, '#16222e');
    tg.addColorStop(1, '#0a1219');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(left, dy + 12 * s); ctx.lineTo(end, dy + 2 * s);
    ctx.lineTo(end, dy + 9 * s); ctx.lineTo(left, dy + 19 * s);
    ctx.closePath(); ctx.fill();
    // planks
    ctx.strokeStyle = 'rgba(140,165,180,.16)'; ctx.lineWidth = 1;
    for (var x = 10; x < end; x += 22 * s) {
      var t = x / end;
      ctx.beginPath(); ctx.moveTo(x, dy + 12 * s - t * 10 * s); ctx.lineTo(x, dy + 19 * s - t * 10 * s); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(232,163,61,.16)';
    ctx.beginPath(); ctx.moveTo(left, dy + 12 * s); ctx.lineTo(end, dy + 2 * s); ctx.stroke();
    // bucket
    var bx = end - 34 * s, by = dy - 4 * s;
    ctx.fillStyle = '#0a1118'; ctx.strokeStyle = '#1b2b38'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(bx, by + 12 * s, 11 * s, 4 * s, 0, 0, 6.284); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - 10 * s, by); ctx.lineTo(bx - 8 * s, by + 12 * s); ctx.lineTo(bx + 8 * s, by + 12 * s); ctx.lineTo(bx + 10 * s, by); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx, by - 2 * s, 10 * s, Math.PI, 0); ctx.stroke();
    // tackle box
    ctx.fillStyle = '#0b141c';
    ctx.fillRect(end - 68 * s, dy - 10 * s, 20 * s, 12 * s);
    ctx.strokeStyle = 'rgba(232,163,61,.2)';
    ctx.strokeRect(end - 68 * s, dy - 10 * s, 20 * s, 3 * s);
  }

  function drawAngler() {
    var s = view.scale, x = view.anglerX, y = view.anglerY;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    var body = '#050a10';
    // legs
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-11, -42); ctx.lineTo(-2, -42); ctx.lineTo(-4, 0); ctx.lineTo(-13, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(2, -42); ctx.lineTo(11, -42); ctx.lineTo(13, 0); ctx.lineTo(4, 0); ctx.closePath(); ctx.fill();
    // boots
    ctx.beginPath(); ctx.ellipse(-8, 0, 8, 3.2, 0, 0, 6.284); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, 0, 8, 3.2, 0, 0, 6.284); ctx.fill();
    // torso
    ctx.beginPath();
    ctx.moveTo(-13, -44);
    ctx.quadraticCurveTo(-17, -78, -10, -95);
    ctx.lineTo(10, -95);
    ctx.quadraticCurveTo(16, -76, 12, -44);
    ctx.closePath(); ctx.fill();
    // coat tail
    ctx.beginPath(); ctx.moveTo(-12, -46); ctx.lineTo(-16, -30); ctx.lineTo(-4, -38); ctx.closePath(); ctx.fill();
    // arm to the rod
    ctx.strokeStyle = body; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(4, -88); ctx.lineTo(9, -66); ctx.stroke();
    // head
    ctx.beginPath(); ctx.arc(0, -108, 11, 0, 6.284); ctx.fill();
    // bandana + backwards cap
    ctx.fillStyle = '#661b1f';
    ctx.beginPath(); ctx.arc(0, -110, 11.4, Math.PI * 1.06, Math.PI * 1.94); ctx.fill();
    ctx.fillStyle = '#3d1114';
    ctx.beginPath(); ctx.ellipse(-9, -112, 6, 3.4, -0.4, 0, 6.284); ctx.fill();
    // bandana knot
    ctx.fillStyle = '#661b1f';
    ctx.beginPath(); ctx.moveTo(-11, -106); ctx.lineTo(-18, -101); ctx.lineTo(-12, -100); ctx.closePath(); ctx.fill();
    // rim light from the lantern
    ctx.strokeStyle = 'rgba(244,186,96,.72)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, -108, 11.4, -0.9, 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11, -95); ctx.quadraticCurveTo(15, -70, 11, -46); ctx.stroke();
    ctx.restore();
  }

  function drawRod() {
    var r = S.rod, s = view.scale;
    var ox = r.ox, oy = r.oy, mx = r.mid.x, my = r.mid.y, tx = r.tip.x, ty = r.tip.y;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#33424f'; ctx.lineWidth = 5.2 * s;
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(mx, my, lerp(mx, tx, 0.45), lerp(my, ty, 0.45)); ctx.stroke();
    ctx.strokeStyle = '#42566a'; ctx.lineWidth = 2.8 * s;
    ctx.beginPath(); ctx.moveTo(lerp(mx, tx, 0.45), lerp(my, ty, 0.45)); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
    // reel
    var rx = lerp(ox, mx, 0.62), ry = lerp(oy, my, 0.62) + 10 * s;
    ctx.fillStyle = '#1a2531';
    ctx.beginPath(); ctx.arc(rx, ry, 6.5 * s, 0, 6.284); ctx.fill();
    ctx.strokeStyle = 'rgba(232,163,61,.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(rx, ry, 6.5 * s, 0, 6.284); ctx.stroke();
    if (S.mode === 'fight' && S.fight && S.fight.hold) {
      var a = T * 16;
      ctx.strokeStyle = '#c3d2dd'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(a) * 5 * s, ry + Math.sin(a) * 5 * s); ctx.stroke();
    }
  }

  function drawLanternGlow() {
    var s = view.scale, x = view.anglerX - 44 * s, base = view.anglerY + 4 * s;
    var postTop = base - 118 * s;
    var fl = 0.88 + 0.08 * Math.sin(T * 6.3) + 0.04 * Math.sin(T * 17.7);
    var g = ctx.createRadialGradient(x, postTop + 12 * s, 2, x, postTop + 12 * s, 185 * s);
    g.addColorStop(0, 'rgba(255,198,108,' + (0.4 * fl) + ')');
    g.addColorStop(0.32, 'rgba(240,170,70,' + (0.14 * fl) + ')');
    g.addColorStop(1, 'rgba(240,170,70,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, postTop + 12 * s, 185 * s, 0, 6.284); ctx.fill();
  }

  function drawLanternBody() {
    var s = view.scale, x = view.anglerX - 44 * s, base = view.anglerY + 4 * s;
    var postTop = base - 118 * s;
    var fl = 0.95;
    // post
    ctx.strokeStyle = '#05090e'; ctx.lineWidth = 5 * s;
    ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, postTop + 6 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, postTop + 4 * s); ctx.lineTo(x + 14 * s, postTop + 4 * s); ctx.stroke();
    // lantern body
    var lx = x + 14 * s, ly = postTop + 10 * s;
    ctx.fillStyle = '#0a0f15';
    ctx.beginPath(); ctx.moveTo(lx - 7 * s, ly); ctx.lineTo(lx + 7 * s, ly); ctx.lineTo(lx + 5 * s, ly + 15 * s); ctx.lineTo(lx - 5 * s, ly + 15 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,206,120,' + (0.85 * fl) + ')';
    ctx.beginPath(); ctx.moveTo(lx - 4.2 * s, ly + 2.5 * s); ctx.lineTo(lx + 4.2 * s, ly + 2.5 * s); ctx.lineTo(lx + 3 * s, ly + 12 * s); ctx.lineTo(lx - 3 * s, ly + 12 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0a0f15';
    ctx.fillRect(lx - 6 * s, ly - 2 * s, 12 * s, 2.4 * s);
    ctx.beginPath(); ctx.moveTo(lx - 5 * s, ly + 15 * s); ctx.lineTo(lx + 5 * s, ly + 15 * s); ctx.lineTo(lx + 4 * s, ly + 17 * s); ctx.lineTo(lx - 4 * s, ly + 17 * s); ctx.closePath(); ctx.fill();
  }

  function drawLine() {
    var r = S.rod;
    if (S.mode === 'aim' || S.mode === 'cast') return;
    if (!S.bob.visible && S.mode !== 'land' && S.mode !== 'result') {
      // line hanging from the tip, swinging a little
      var sway = Math.sin(T * 1.3) * 5;
      var ex = r.tip.x + sway, ey = r.tip.y + 48;
      ctx.strokeStyle = 'rgba(214,226,236,.4)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(r.tip.x, r.tip.y); ctx.quadraticCurveTo(r.tip.x + sway * 0.5, r.tip.y + 22, ex, ey); ctx.stroke();
      drawFloat(ex, ey, 0.85, 0);
      return;
    }
    var bx = S.bob.x, by = S.bob.y - 2;
    var tension = S.fight ? S.fight.tension : 0;
    var sag = S.fight ? (1 - tension) * 16 - 4 : (S.mode === 'wait' || S.mode === 'bite' ? 26 : 10);
    var mx = (r.tip.x + bx) / 2 + Math.sin(T * 3) * tension * 3;
    var my = (r.tip.y + by) / 2 + Math.max(0, sag);
    ctx.strokeStyle = 'rgba(220,232,240,' + (0.45 + tension * 0.35) + ')';
    ctx.lineWidth = 1.05;
    ctx.beginPath(); ctx.moveTo(r.tip.x, r.tip.y); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke();
    if (S.fight) {
      ctx.strokeStyle = 'rgba(180,205,220,.25)';
      var lg = ctx.createLinearGradient(bx, by, bx, by + 66);
      lg.addColorStop(0, 'rgba(200,220,232,.35)');
      lg.addColorStop(1, 'rgba(200,220,232,0)');
      ctx.strokeStyle = lg;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + 20, by + 30, S.fight.fx, by + 60); ctx.stroke();
    }
  }

  function drawFloat(x, y, alpha, dip) {
    ctx.save();
    ctx.globalAlpha = alpha;
    var yy = y + dip * 8;
    // glow on the water
    var g = ctx.createRadialGradient(x, yy, 1, x, yy, 12);
    g.addColorStop(0, 'rgba(255,230,180,.28)');
    g.addColorStop(1, 'rgba(255,230,180,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, yy, 12, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#f3ead8';
    ctx.beginPath(); ctx.arc(x, yy, 4.2, 0, 6.284); ctx.fill();
    ctx.fillStyle = '#b3232a';
    ctx.beginPath(); ctx.arc(x, yy - 1.2, 3.1, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    ctx.strokeStyle = '#0e1720'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(x, yy - 4); ctx.lineTo(x, yy - 10); ctx.stroke();
    ctx.fillStyle = 'rgba(243,234,216,.85)';
    ctx.beginPath(); ctx.arc(x, yy - 10, 1.2, 0, 6.284); ctx.fill();
    ctx.restore();
  }

  function drawBobber() {
    if (!S.bob.visible) return;
    // strike ring
    if (S.mode === 'bite' && S.bite) {
      var p = S.bite.t / S.bite.win;
      ctx.strokeStyle = 'rgba(232,163,61,' + (0.9 - p * 0.7) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(S.bob.x, S.bob.y, 12 + p * 26, (12 + p * 26) * 0.34, 0, 0, 6.284); ctx.stroke();
    }
    var dip = S.bob.dip;
    if (S.mode === 'wait' || S.mode === 'bite') {
      ctx.strokeStyle = 'rgba(190,215,228,.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(S.bob.x, S.bob.y + 2, 14, 4.6, 0, 0, 6.284); ctx.stroke();
    }
    drawFloat(S.bob.x, S.bob.y, 1, dip);
  }

  function drawRings() {
    var rings = S.rings;
    ctx.save();
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      var a = Math.max(0, 1 - r.t / r.life) * 0.55;
      ctx.strokeStyle = 'rgba(202,222,232,' + a.toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.34, 0, 0, 6.284);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWaitingFish() {
    if (!S.bob.visible) return;
    if (S.mode !== 'wait' && S.mode !== 'bite') return;
    var p = 0;
    if (S.mode === 'wait') p = clamp(S.wait.t / Math.max(0.1, S.wait.biteAt), 0, 1);
    else p = 1;
    var r = lerp(W * 0.05, 18, p * p);
    var a = T * 0.7 + 2.4;
    var x = S.bob.x + Math.cos(a) * r;
    var y = S.bob.y + 44 + Math.sin(a) * r * 0.4;
    var len = lerp(32, 60, p);
    var al = 0.26 + p * 0.2;
    fishSil(x, y, len, Math.cos(a) < 0 ? -1 : 1, T * 3, al, '#1f4b5c');
    if (p > 0.6) {
      ctx.strokeStyle = 'rgba(190,220,232,' + (0.08 * p) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(S.bob.x, S.bob.y + 4, 22 + p * 14, (22 + p * 14) * 0.32, 0, 0, 6.284); ctx.stroke();
    }
  }

  function drawFightFish() {
    var f = S.fight;
    if (!f) return;
    var y = S.bob.y + 58;
    var phase = T * 8;
    if (f.state === 'jump') {
      var p = clamp((f.jump - 0.12) / 0.62, 0, 1);
      if (f.jump > 0.12 && f.jump < 0.8) {
        var jy = S.bob.y - Math.sin(p * Math.PI) * (86 + f.weight * 3);
        var rot = Math.cos(p * Math.PI) * 0.8;
        ctx.save();
        ctx.translate(f.fx, jy);
        ctx.rotate(rot * f.dir);
        fishSil(0, 0, 34 + Math.min(52, f.weight * 5), f.dir, phase, 0.82, '#0d1b25');
        ctx.strokeStyle = 'rgba(232,240,245,.55)'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(24, 2); ctx.stroke();
        ctx.restore();
        for (var i = 0; i < 8; i++) {
          var a = Math.random() * 6.28;
          ctx.fillStyle = 'rgba(220,238,245,.5)';
          ctx.beginPath();
          ctx.arc(f.fx + Math.cos(a) * 22, jy + Math.sin(a) * 16, 1.2, 0, 6.284);
          ctx.fill();
        }
      }
      return;
    }
    var len = 58 + Math.min(86, f.weight * 11);
    var wob = Math.sin(T * 9) * (f.state === 'thrash' ? 8 : 3);
    var fy = y + f.tension * 20;
    var glow = ctx.createRadialGradient(f.fx + wob, fy, 2, f.fx + wob, fy, len * 0.9);
    glow.addColorStop(0, 'rgba(112,168,186,.14)');
    glow.addColorStop(1, 'rgba(112,168,186,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(f.fx + wob, fy, len * 0.9, 0, 6.284); ctx.fill();
    fishSil(f.fx + wob, fy, len, f.dir, phase, 0.62, '#1b4351');
    // moonlight along the back
    ctx.save();
    ctx.translate(f.fx + wob, fy); ctx.scale(f.dir, 1);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = 'rgba(205,232,236,.75)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-len * 0.36, -len * 0.08);
    ctx.bezierCurveTo(-len * 0.24, -len * 0.27, len * 0.14, -len * 0.27, len * 0.34, -len * 0.08);
    ctx.stroke();
    ctx.restore();
    // wake and bubbles
    ctx.strokeStyle = 'rgba(190,220,232,.13)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(f.fx + wob, fy + len * 0.24, len * 0.62, len * 0.1, 0, 0, 6.284); ctx.stroke();
    // churn when the reel is turning
    if (f.hold && Math.random() < 0.25) {
      ctx.strokeStyle = 'rgba(200,220,230,.2)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(f.fx - f.dir * 18, y - 14, 16, 4, 0, 0, 6.284); ctx.stroke();
    }
  }

  function drawLandFish() {
    var a = S.landAnim;
    if (!a || (S.mode !== 'land' && S.mode !== 'result')) return;
    var p = clamp((a.t - 0.06) / 0.86, 0, 1);
    if (p >= 1) return;
    var y = a.y - Math.sin(p * Math.PI) * (70 + Math.min(90, a.weight * 6));
    var rot = Math.cos(p * Math.PI) * 0.9;
    var len = 64 + Math.min(80, a.weight * 8);
    ctx.save();
    ctx.translate(a.x, y);
    ctx.rotate(rot * a.dir);
    fishSil(0, 0, len, a.dir, T * 20, 0.9, '#1b4351');
    ctx.strokeStyle = 'rgba(225,240,242,.75)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-len * 0.36, -len * 0.06);
    ctx.bezierCurveTo(-len * 0.24, -len * 0.25, len * 0.14, -len * 0.25, len * 0.34, -len * 0.07);
    ctx.stroke();
    ctx.restore();
    for (var i = 0; i < 10; i++) {
      var ang = i * 0.62 + p * 5;
      var rr = 20 + p * 34;
      ctx.fillStyle = 'rgba(218,236,242,' + (0.55 * (1 - p)) + ')';
      ctx.beginPath();
      ctx.arc(a.x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.7, 1.4, 0, 6.284);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(210,230,238,' + (0.5 * (1 - p)) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(a.x, a.y, 26 + p * 60, (26 + p * 60) * 0.3, 0, 0, 6.284); ctx.stroke();
  }

  function drawAim() {
    if (S.mode !== 'aim') return;
    var r = S.rod, ax = S.aim.x, ay = S.aim.y;
    var mx = (r.tip.x + ax) / 2, my = Math.min(r.tip.y, ay) - (50 + 80 * S.aim.power);
    ctx.save();
    ctx.strokeStyle = 'rgba(232,163,61,.5)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 7]);
    ctx.beginPath(); ctx.moveTo(r.tip.x, r.tip.y); ctx.quadraticCurveTo(mx, my, ax, ay); ctx.stroke();
    ctx.setLineDash([]);
    var pulse = 1 + Math.sin(T * 5) * 0.06;
    ctx.strokeStyle = 'rgba(232,163,61,' + (S.aim.power > 0.68 ? 0.9 : 0.65) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(ax, ay, 26 * pulse, 26 * pulse * 0.34, 0, 0, 6.284); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(ax, ay, 13 * pulse, 13 * pulse * 0.34, 0, 0, 6.284); ctx.stroke();
    ctx.fillStyle = 'rgba(232,163,61,.9)';
    ctx.beginPath(); ctx.arc(ax, ay, 2.4, 0, 6.284); ctx.fill();
    // depth tick line
    ctx.strokeStyle = 'rgba(232,163,61,.22)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, view.anglerY); ctx.stroke();
    ctx.restore();
  }

  function drawParticles() {
    var ps = S.particles;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      var a = clamp(p.life / p.max, 0, 1) * 0.8;
      ctx.fillStyle = 'rgba(214,232,240,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.284); ctx.fill();
    }
  }

  function drawFireflies() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      var x = m.x + Math.sin(T * m.sp + m.ph) * 18;
      var y = m.y + Math.cos(T * m.sp * 1.3 + m.ph) * 12;
      var a = m.a * (0.5 + 0.5 * Math.sin(T * 2.2 + m.ph));
      var sz = m.s * 13;
      ctx.globalAlpha = a;
      if (moteSprite) ctx.drawImage(moteSprite, x - sz * 0.5, y - sz * 0.5, sz, sz);
    }
    ctx.restore();
  }

  function drawAurora() {
    var hor = view.horizon;
    var cols = ['rgba(110,255,190,', 'rgba(150,145,255,', 'rgba(120,220,255,'];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 3; i++) {
      var y = hor * (0.10 + i * 0.085), amp = 22 + i * 9, h = 90 + i * 34;
      var g = ctx.createLinearGradient(0, y - 30, 0, y + h);
      g.addColorStop(0, cols[i] + '0)');
      g.addColorStop(0.38, cols[i] + (0.34 + i * 0.05).toFixed(3) + ')');
      g.addColorStop(0.7, cols[i] + (0.15 + i * 0.03).toFixed(3) + ')');
      g.addColorStop(1, cols[i] + '0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      var x;
      for (x = -40; x <= W + 40; x += 22) {
        var ty = y + Math.sin(x * 0.0042 + T * 0.22 + i) * amp + Math.sin(x * 0.011 - T * 0.35 + i * 2) * amp * 0.45;
        if (x === -40) ctx.moveTo(x, ty); else ctx.lineTo(x, ty);
      }
      for (x = W + 40; x >= -40; x -= 22) {
        var by = y + h + Math.sin(x * 0.0035 - T * 0.18 + i) * amp * 1.4;
        ctx.lineTo(x, by);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawSnow() {
    if (!P.snow) return;
    if (!snowflakes.length) {
      for (var i = 0; i < 80; i++) snowflakes.push({ x: Math.random() * W, y: Math.random() * H, s: rnd(0.7, 2.2), v: rnd(12, 40), ph: rnd(0, 6.3) });
    }
    ctx.save();
    ctx.fillStyle = 'rgba(240,250,252,.7)';
    var dt = RM ? 0 : 1 / 60;
    for (var j = 0; j < snowflakes.length; j++) {
      var f = snowflakes[j];
      f.y += f.v * dt;
      f.x += Math.sin(T * 0.7 + f.ph) * 10 * dt;
      if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
      ctx.globalAlpha = 0.35 + (f.s / 2.2) * 0.45;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, 6.284); ctx.fill();
    }
    ctx.restore();
  }

  function drawReeds() {
    var s = view.scale;
    ctx.save();
    ctx.strokeStyle = 'rgba(3,7,11,.92)'; ctx.lineCap = 'round';
    var blades = [[W * 0.0, H, 1], [W * 0.04, H, 0.8], [W * 0.99, H, 1.15], [W * 0.93, H, 0.8], [W * 0.96, H, 0.55], [W * 0.07, H, 0.5]];
    for (var i = 0; i < blades.length; i++) {
      var b = blades[i];
      ctx.lineWidth = 3 * s * b[2];
      var h = (70 + i * 13) * s;
      var sway = Math.sin(T * 0.8 + i) * 8 * s;
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      ctx.quadraticCurveTo(b[0] + 12 * s + sway * 0.3, b[1] - h * 0.55, b[0] + 30 * s + sway, b[1] - h);
      ctx.stroke();
      ctx.lineWidth = 2 * s * b[2];
      ctx.beginPath();
      ctx.moveTo(b[0] + 14 * s, b[1]);
      ctx.quadraticCurveTo(b[0] + 20 * s + sway * 0.5, b[1] - h * 0.5, b[0] + 6 * s + sway * 1.4, b[1] - h * 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawVignette() {
    var g = ctx.createRadialGradient(W * 0.5, H * 0.58, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.72, 'rgba(0,0,0,.18)');
    g.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  if (window.LL) build();

  return { build: build, draw: draw };
})();

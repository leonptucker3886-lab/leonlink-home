/* Lantern Lanes — the painting.
   Painted night alleys, wood, brass lamps, pins, ball, aim line, pin action.
   State lives in lantern-lanes.js. */
window.LLNArt = (function () {
  'use strict';
  var cv, ctx, W = 0, H = 0, dpr = 1;
  var bg = null, grain = null, P = null, A = null;
  var stars = [], motes = [], sparks = [], fogPuffs = [];
  var lastStrike = 0, shake = 0, flash = 0;
  var RM = false;
  var CAM_Y = 7.2, CAM_Z = 2.7, FOCAL = 2.4, HORIZON = 0.17;
  var DECK_Y = 17.9, PIN_GAP = 0.58, PIN_ROW = 0.58, PIN_R = 0.115, BALL_R = 0.215, LANE_HALF = 1.05;
  var T = 0;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function proj(x, y) {
    var z = y + CAM_Y, s = FOCAL * H / z;
    return { x: W / 2 + x * s, y: H * HORIZON + CAM_Z * s, s: s, z: z };
  }

  function build() {
    cv = document.getElementById('cv');
    if (!cv || !window.LLN) return;
    ctx = cv.getContext('2d');
    S = window.LLN.S; view = window.LLN.view;
    W = view.w || window.innerWidth;
    H = view.h || window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    A = ALBY[(S.save && S.save.alley) || 'lantern'] || ALBY.lantern;
    var aspect = W / Math.max(1, H);
    FOCAL = 2.4 + clamp((aspect - 0.8) / 0.9, 0, 1) * 0.62;
    seedProps();
    paintBackdrop();
    makeGrain();
    spawnMotes();
  }
  var S = null, view = null;

  var ALBY = {
    lantern: { wall: ['#0a141f', '#0d1b28', '#050b11'], wood: ['#a46b38', '#c99155', '#7a4a24'],
      glow: 'rgba(240,190,110,.9)', lamp: '#f4d79a', moon: '#f8ecce', neon: null, curtain: null, fog: 0.12,
      ambient: 'rgba(8,18,28,.35)' },
    neon: { wall: ['#100b22', '#1a1036', '#080511'], wood: ['#5a4a88', '#8f7ac0', '#3a2f60'],
      glow: 'rgba(255,95,191,.9)', lamp: '#ffd0ef', moon: null, neon: ['#ff5fbf', '#42e8ff'], curtain: null, fog: 0.08,
      ambient: 'rgba(20,8,40,.42)' },
    fog: { wall: ['#08181a', '#0d2626', '#040d0e'], wood: ['#6c847f', '#a9c4bb', '#4a615d'],
      glow: 'rgba(160,230,215,.8)', lamp: '#d7f6ec', moon: '#d6f1e8', neon: null, curtain: null, fog: 0.34,
      ambient: 'rgba(8,22,24,.4)' },
    crown: { wall: ['#1b070c', '#2a0c12', '#0c0306'], wood: ['#8a4a30', '#cf9a62', '#5a2c1a'],
      glow: 'rgba(240,200,110,.9)', lamp: '#ffe3a8', moon: null, neon: null, curtain: '#6d1622', fog: 0.06,
      ambient: 'rgba(28,6,10,.42)' }
  };

  function seedProps() {
    var r = rng(20261212);
    stars = [];
    for (var i = 0; i < 70; i++) stars.push({ x: r() * W, y: r() * H * 0.2, s: 0.4 + r() * 1.2, a: 0.15 + r() * 0.5, p: r() * 6.3 });
    fogPuffs = [];
    for (var j = 0; j < 14; j++) fogPuffs.push({ x: rnd(-0.2, 1.2) * W, y: rnd(0.26, 0.62) * H, r: rnd(70, 190), a: rnd(0.03, 0.1), sp: rnd(4, 16) });
  }
  function spawnMotes() {
    motes = [];
    for (var i = 0; i < 26; i++) motes.push({ x: rnd(0, W), y: rnd(H * 0.18, H * 0.9), s: rnd(0.6, 1.8), a: rnd(0.08, 0.32), sp: rnd(2, 10), ph: rnd(0, 6.3) });
  }

  function paintBackdrop() {
    bg = document.createElement('canvas');
    bg.width = Math.round(W * dpr); bg.height = Math.round(H * dpr);
    var c = bg.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var wallTop = H * 0.24, wallBot = H * 0.44;
    // back wall
    var wg = c.createLinearGradient(0, 0, 0, H);
    wg.addColorStop(0, A.wall[2]); wg.addColorStop(0.36, A.wall[1]); wg.addColorStop(0.72, A.wall[0]); wg.addColorStop(1, A.wall[2]);
    c.fillStyle = wg; c.fillRect(0, 0, W, H);
    // wall panels
    var pw = W / 7;
    for (var i = 0; i < 8; i++) {
      c.fillStyle = 'rgba(255,255,255,' + (i % 2 ? 0.018 : 0.006) + ')';
      c.fillRect(i * pw, H * 0.04, pw * 0.94, H * 0.42);
      c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(i * pw, H * 0.04); c.lineTo(i * pw, H * 0.46); c.stroke();
    }
    // crown curtains
    if (A.curtain) {
      for (var s = 0; s < 2; s++) {
        var x0 = s === 0 ? 0 : W;
        var dir = s === 0 ? 1 : -1;
        c.fillStyle = A.curtain;
        c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + dir * W * 0.28, 0);
        c.quadraticCurveTo(x0 + dir * W * 0.2, H * 0.3, x0 + dir * W * 0.31, H * 0.52);
        c.lineTo(x0, H * 0.46); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(240,200,110,.35)';
        for (var f = 1; f < 6; f++) {
          c.beginPath(); c.moveTo(x0 + dir * W * 0.05 * f, 0);
          c.quadraticCurveTo(x0 + dir * W * 0.16 * f, H * 0.26, x0 + dir * W * 0.05 * f, H * 0.46); c.stroke();
        }
      }
    }
    // window
    if (A.moon) {
      var wx = W * 0.5, wy = H * 0.19, ww = Math.min(W * 0.3, H * 0.26), wh = ww * 1.15;
      c.save();
      c.beginPath(); c.moveTo(wx - ww / 2, wy + wh / 2); c.lineTo(wx - ww / 2, wy - wh / 3);
      c.arc(wx, wy - wh / 3, ww / 2, Math.PI, 0); c.lineTo(wx + ww / 2, wy + wh / 2); c.closePath();
      var sky = c.createLinearGradient(0, wy - wh / 2, 0, wy + wh / 2);
      sky.addColorStop(0, '#0a1725'); sky.addColorStop(1, '#17293a');
      c.fillStyle = sky; c.fill();
      c.clip();
      // moon
      c.fillStyle = A.moon; c.beginPath(); c.arc(wx + ww * 0.14, wy - wh * 0.12, ww * 0.19, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(wx + ww * 0.08, wy - wh * 0.16, ww * 0.035, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(wx + ww * 0.2, wy - wh * 0.04, ww * 0.025, 0, 7); c.fill();
      // stars
      var r = rng(77);
      for (var st = 0; st < 26; st++) {
        c.fillStyle = 'rgba(240,238,220,' + (0.2 + r() * 0.5) + ')';
        c.fillRect(wx - ww / 2 + r() * ww, wy - wh / 2 + r() * wh, 1.2, 1.2);
      }
      // hills
      c.fillStyle = '#0a1820';
      c.beginPath(); c.moveTo(wx - ww / 2, wy + wh / 2);
      for (var hx = 0; hx <= 9; hx++) c.lineTo(wx - ww / 2 + ww * hx / 9, wy + wh * 0.26 + Math.sin(hx * 1.7) * wh * 0.05);
      c.lineTo(wx + ww / 2, wy + wh / 2); c.closePath(); c.fill();
      c.restore();
      // frame
      c.strokeStyle = 'rgba(20,32,44,.9)'; c.lineWidth = Math.max(6, W * 0.016);
      c.beginPath(); c.moveTo(wx - ww / 2, wy + wh / 2); c.lineTo(wx - ww / 2, wy - wh / 3);
      c.arc(wx, wy - wh / 3, ww / 2, Math.PI, 0); c.lineTo(wx + ww / 2, wy + wh / 2); c.stroke();
      c.lineWidth = Math.max(2, W * 0.005); c.strokeStyle = 'rgba(160,170,170,.28)';
      c.beginPath(); c.moveTo(wx, wy - wh / 3 - ww / 2); c.lineTo(wx, wy + wh / 2); c.moveTo(wx - ww / 2, wy + wh * 0.04); c.lineTo(wx + ww / 2, wy + wh * 0.04); c.stroke();
      // window glow on wall
      var gl = c.createRadialGradient(wx, wy, 4, wx, wy, ww * 1.9);
      gl.addColorStop(0, 'rgba(220,235,230,.16)'); gl.addColorStop(1, 'rgba(220,235,230,0)');
      c.fillStyle = gl; c.fillRect(wx - ww * 2, wy - wh, ww * 4, wh * 2.6);
    }
    // neon strips
    if (A.neon) {
      var ns = [[0.06, 0.20, A.neon[0]], [0.94, 0.20, A.neon[1]]];
      ns.forEach(function (n) {
        c.save();
        c.shadowColor = n[2]; c.shadowBlur = 26;
        c.strokeStyle = n[2]; c.lineWidth = 3;
        c.beginPath(); c.moveTo(W * n[0] * 0.4, H * n[1] * 0.3); c.lineTo(W * n[0] * 0.55, H * n[1] * 1.55); c.stroke();
        c.globalAlpha = 0.5; c.lineWidth = 9; c.stroke();
        c.restore();
      });
    }
    // wainscot / lower wall
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, H * 0.42, W, H * 0.1);
    c.fillStyle = 'rgba(255,240,210,.05)'; c.fillRect(0, H * 0.42, W, 2);
    // ball return hoods at the sides
    [0, 1].forEach(function (side) {
      var bx = side ? W * 0.91 : W * 0.09;
      c.fillStyle = '#0a141c'; c.strokeStyle = 'rgba(255,220,170,.16)'; c.lineWidth = 1;
      c.beginPath(); c.roundRect(bx - W * 0.075, H * 0.36, W * 0.15, H * 0.14, 8); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.05)';
      c.beginPath(); c.roundRect(bx - W * 0.06, H * 0.375, W * 0.12, H * 0.018, 6); c.fill();
      // balls
      for (var k = 0; k < 2; k++) {
        c.fillStyle = ['#52202a', '#1d3350'][k];
        c.beginPath(); c.arc(bx - W * 0.035 + k * W * 0.07, H * 0.45, W * 0.022, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.28)';
        c.beginPath(); c.arc(bx - W * 0.042 + k * W * 0.07, H * 0.443, W * 0.007, 0, 7); c.fill();
      }
    });
    // hanging lamps
    var lampXs = [0.13, 0.87];
    lampXs.forEach(function (lx, i) {
      drawLamp(c, W * lx, H * 0.085 + (i % 2) * H * 0.01, Math.min(W, H) * 0.038, 1);
    });
    // glow pools on the wall
    var cg = c.createRadialGradient(W * 0.5, H * 0.22, 10, W * 0.5, H * 0.22, W * 0.7);
    cg.addColorStop(0, 'rgba(255,210,150,.06)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = cg; c.fillRect(0, 0, W, H * 0.5);
  }

  function drawLamp(c, x, y, r, alpha) {
    var len = y + r * 5.2;
    c.strokeStyle = 'rgba(180,160,130,.5)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y + r * 1.1); c.stroke();
    // glow
    var g = c.createRadialGradient(x, y + r * 2.3, r * 0.2, x, y + r * 2.3, r * 6);
    g.addColorStop(0, 'rgba(255,200,120,' + (0.3 * alpha) + ')');
    g.addColorStop(0.4, 'rgba(255,180,90,' + (0.1 * alpha) + ')');
    g.addColorStop(1, 'rgba(255,170,80,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y + r * 2.3, r * 6, 0, 7); c.fill();
    // brass frame
    c.fillStyle = '#4a3820'; c.strokeStyle = '#c9a35b'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(x - r * 0.75, y + r * 1.1); c.lineTo(x + r * 0.75, y + r * 1.1);
    c.lineTo(x + r * 0.95, y + r * 3.2); c.lineTo(x - r * 0.95, y + r * 3.2); c.closePath(); c.fill(); c.stroke();
    // glass
    var gg = c.createLinearGradient(x, y + r, x, y + r * 3.4);
    gg.addColorStop(0, 'rgba(255,240,200,.9)'); gg.addColorStop(0.5, 'rgba(255,206,130,.8)'); gg.addColorStop(1, 'rgba(230,160,70,.55)');
    c.fillStyle = gg;
    c.beginPath(); c.moveTo(x - r * 0.6, y + r * 1.4); c.lineTo(x + r * 0.6, y + r * 1.4);
    c.lineTo(x + r * 0.75, y + r * 3); c.lineTo(x - r * 0.75, y + r * 3); c.closePath(); c.fill();
    // flame
    c.fillStyle = 'rgba(255,255,235,.9)';
    c.beginPath(); c.ellipse(x, y + r * 2.25, r * 0.16, r * 0.42, 0, 0, 7); c.fill();
    // cap
    c.fillStyle = '#3a2a16'; c.beginPath(); c.moveTo(x - r * 0.8, y + r * 1.1); c.lineTo(x, y + r * 0.6); c.lineTo(x + r * 0.8, y + r * 1.1); c.closePath(); c.fill();
    c.strokeStyle = '#c9a35b'; c.beginPath(); c.moveTo(x - r * 0.85, y + r * 3.2); c.lineTo(x + r * 0.85, y + r * 3.2); c.stroke();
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

  function lanePoly(y0, y1, pad) {
    var a = proj(-LANE_HALF - pad, y0), b = proj(LANE_HALF + pad, y0);
    var c2 = proj(LANE_HALF + pad, y1), d = proj(-LANE_HALF - pad, y1);
    return [a, b, c2, d];
  }

  function drawLane() {
    // gutters
    var go = proj(-LANE_HALF, 0), gi = proj(-LANE_HALF, 19.6);
    var go2 = proj(LANE_HALF, 0), gi2 = proj(LANE_HALF, 19.6);
    var gw = 0.28;
    var gL = [proj(-LANE_HALF - gw, 0), go, gi, proj(-LANE_HALF - gw, 19.6)];
    var gR = [go2, proj(LANE_HALF + gw, 0), proj(LANE_HALF + gw, 19.6), gi2];
    [gL, gR].forEach(function (q) {
      ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y);
      for (var i = 1; i < 4; i++) ctx.lineTo(q[i].x, q[i].y);
      ctx.closePath();
      var g = ctx.createLinearGradient(0, q[0].y, 0, q[2].y);
      g.addColorStop(0, '#0a0f14'); g.addColorStop(1, '#1b232c');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(220,200,160,.12)'; ctx.lineWidth = 1; ctx.stroke();
    });
    // lane body
    var L = lanePoly(0, 19.6, 0);
    ctx.beginPath(); ctx.moveTo(L[0].x, L[0].y);
    for (var j = 1; j < 4; j++) ctx.lineTo(L[j].x, L[j].y);
    ctx.closePath();
    var lg = ctx.createLinearGradient(0, L[0].y, 0, L[2].y);
    lg.addColorStop(0, A.wood[0]); lg.addColorStop(0.35, A.wood[1]); lg.addColorStop(0.8, A.wood[0]); lg.addColorStop(1, A.wood[2]);
    ctx.fillStyle = lg; ctx.fill();
    ctx.save(); ctx.clip();
    // boards
    for (var b = -10; b <= 10; b++) {
      var x = b * (LANE_HALF / 10);
      var p0 = proj(x, 0), p1 = proj(x, 19.6);
      ctx.strokeStyle = b % 5 === 0 ? 'rgba(60,35,15,.28)' : 'rgba(60,35,15,.14)';
      ctx.lineWidth = b % 5 === 0 ? 1.6 : 0.8;
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    // grain streaks
    var r = rng(311);
    for (var gI = 0; gI < 70; gI++) {
      var gy = 1 + r() * 17.5, gx = -LANE_HALF + r() * LANE_HALF * 2;
      var pp = proj(gx, gy);
      ctx.strokeStyle = 'rgba(70,40,18,' + (0.05 + r() * 0.08) + ')';
      ctx.lineWidth = 0.7 + r() * 1.4;
      ctx.beginPath(); ctx.moveTo(pp.x - 18 - r() * 30, pp.y);
      ctx.quadraticCurveTo(pp.x, pp.y + (r() - 0.5) * 2, pp.x + 18 + r() * 30, pp.y); ctx.stroke();
    }
    // oil sheen
    var sh = ctx.createLinearGradient(proj(-1, 0).x, 0, proj(1, 0).x, 0);
    sh.addColorStop(0, 'rgba(255,240,210,0.02)'); sh.addColorStop(0.45, 'rgba(255,245,220,0.11)');
    sh.addColorStop(0.55, 'rgba(255,245,220,0.11)'); sh.addColorStop(1, 'rgba(255,240,210,0.02)');
    var top = proj(0, 12), bot = proj(0, 0);
    ctx.fillStyle = sh; ctx.fillRect(0, top.y, W, bot.y - top.y);
    // lamp reflections down the lane
    [0.13, 0.87].forEach(function (lx) {
      var lp = proj((lx - 0.5) * 2.3, 9);
      var rg = ctx.createLinearGradient(0, proj(0, 17).y, 0, proj(0, 1).y);
      rg.addColorStop(0, 'rgba(255,205,130,.10)'); rg.addColorStop(1, 'rgba(255,205,130,0)');
      ctx.fillStyle = rg;
      var wid = proj(0.12, 4).s;
      ctx.beginPath(); ctx.ellipse(lp.x, proj(0, 8).y, wid * 1.1, proj(0, 4).y - proj(0, 12).y, 0, 0, 7); ctx.fill();
    });
    // arrows
    for (var a = -3; a <= 3; a++) {
      var ax = a * 0.21, ay = 4.7;
      var pa = proj(ax, ay);
      var sc = proj(0, ay).s;
      ctx.fillStyle = 'rgba(50,28,12,.55)';
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y - sc * 0.09); ctx.lineTo(pa.x - sc * 0.035, pa.y + sc * 0.03); ctx.lineTo(pa.x + sc * 0.035, pa.y + sc * 0.03); ctx.closePath(); ctx.fill();
    }
    // approach dots
    for (var d = 0; d < 5; d++) {
      var dp = proj((d - 2) * 0.19, 2.1);
      ctx.fillStyle = 'rgba(40,22,10,.4)';
      ctx.beginPath(); ctx.arc(dp.x, dp.y, Math.max(1.4, proj(0, 2.1).s * 0.014), 0, 7); ctx.fill();
    }
    // foul line
    var f0 = proj(-LANE_HALF, 0.02), f1 = proj(LANE_HALF, 0.02);
    ctx.strokeStyle = 'rgba(230,210,170,.5)'; ctx.lineWidth = Math.max(2, H * 0.004);
    ctx.beginPath(); ctx.moveTo(f0.x, f0.y); ctx.lineTo(f1.x, f1.y); ctx.stroke();
    ctx.restore();
    // pin deck
    var pd = lanePoly(17.5, 20.8, 0.04);
    ctx.beginPath(); ctx.moveTo(pd[0].x, pd[0].y);
    for (var k = 1; k < 4; k++) ctx.lineTo(pd[k].x, pd[k].y);
    ctx.closePath();
    var pg = ctx.createLinearGradient(0, pd[0].y, 0, pd[2].y);
    pg.addColorStop(0, 'rgba(40,50,52,.85)'); pg.addColorStop(1, 'rgba(18,24,26,.95)');
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = 'rgba(220,210,180,.18)'; ctx.lineWidth = 1; ctx.stroke();
    // pit shadow behind
    var pit = proj(0, 21.6);
    var pitg = ctx.createLinearGradient(0, pit.y - 40, 0, pit.y + 30);
    pitg.addColorStop(0, 'rgba(0,0,0,.7)'); pitg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pitg; ctx.fillRect(0, pit.y - 40, W, 70);
  }

  function rackPins() {
    if (S.pins && S.pins.length) return S.pins;
    var out = [];
    var n = 0;
    for (var r = 0; r < 4; r++) for (var i = 0; i <= r; i++) {
      var id = n++;
      if (S.pinsLeft && !S.pinsLeft[id]) continue;
      out.push({ id: id, x: (i - r / 2) * PIN_GAP, y: DECK_Y + r * PIN_ROW, bx: (i - r / 2) * PIN_GAP, by: DECK_Y + r * PIN_ROW, vx: 0, vy: 0, down: false, tilt: 0 });
    }
    return out;
  }

  function pinPath(c, pw, ph) {
    c.moveTo(-pw * 0.42, 0);
    c.quadraticCurveTo(-pw * 0.58, -ph * 0.3, -pw * 0.24, -ph * 0.53);
    c.quadraticCurveTo(-pw * 0.14, -ph * 0.66, -pw * 0.27, -ph * 0.78);
    c.quadraticCurveTo(-pw * 0.4, -ph * 0.93, 0, -ph);
    c.quadraticCurveTo(pw * 0.4, -ph * 0.93, pw * 0.27, -ph * 0.78);
    c.quadraticCurveTo(pw * 0.14, -ph * 0.66, pw * 0.24, -ph * 0.53);
    c.quadraticCurveTo(pw * 0.58, -ph * 0.3, pw * 0.42, 0);
    c.closePath();
  }

  function drawPin(p, glow) {
    var pr = proj(p.x, p.y);
    pr.y -= Math.max(0, p.y - DECK_Y) * H * 0.026;
    var s = pr.s;
    var pw = 0.24 * s, ph = 0.54 * s;
    var tilt = p.down ? Math.max(0.85, p.tilt) : (p.tilt || 0);
    var baseY = pr.y;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.38)';
    ctx.beginPath(); ctx.ellipse(pr.x + pw * 0.2, baseY + ph * 0.03, pw * 0.62, ph * 0.09, 0, 0, 7); ctx.fill();
    // reflection
    if (tilt < 0.2) {
      ctx.save(); ctx.globalAlpha = 0.12; ctx.translate(pr.x, baseY); ctx.scale(1, -0.55);
      ctx.beginPath(); pinPath(ctx, pw, ph); ctx.fillStyle = '#fff4d8'; ctx.fill(); ctx.restore();
    }
    ctx.save();
    ctx.translate(pr.x, baseY);
    var dir = (p.vx || 0) >= 0 ? 1 : -1;
    if (tilt > 0.04) ctx.rotate(dir * tilt * 1.25);
    // body
    ctx.beginPath(); pinPath(ctx, pw, ph);
    var g = ctx.createLinearGradient(-pw * 0.5, 0, pw * 0.5, 0);
    g.addColorStop(0, '#d8c9ab'); g.addColorStop(0.35, '#fffaf0'); g.addColorStop(0.62, '#f5ead2'); g.addColorStop(1, '#c7b696');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(90,66,38,.35)'; ctx.lineWidth = Math.max(0.7, s * 0.0012); ctx.stroke();
    // red stripes (clipped)
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#b3232a';
    ctx.fillRect(-pw, -ph * 0.78, pw * 2, ph * 0.045);
    ctx.fillRect(-pw, -ph * 0.7, pw * 2, ph * 0.045);
    ctx.restore();
    // head shine
    ctx.fillStyle = 'rgba(255,255,255,.65)';
    ctx.beginPath(); ctx.ellipse(-pw * 0.13, -ph * 0.88, pw * 0.09, ph * 0.07, -0.3, 0, 7); ctx.fill();
    if (glow) {
      ctx.strokeStyle = 'rgba(255,205,110,.75)'; ctx.lineWidth = 1.6;
      ctx.shadowColor = 'rgba(240,180,70,.9)'; ctx.shadowBlur = 14; ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  function drawPins() {
    var list = rackPins();
    var rare = S.event && (S.event.id === 'moon' || S.event.id === 'golden' || S.event.id === 'perfect');
    list.slice().sort(function (a, b) { return b.y - a.y; }).forEach(function (p) { drawPin(p, rare && S.mode !== 'result'); });
  }

  function drawBall() {
    var b = S.ball;
    var showAim = (S.mode === 'aim' || S.mode === 'power') && !b;
    var bx, by, rot = 0, alpha = 1;
    if (b) { bx = b.x; by = b.y; rot = b.y / BALL_R; }
    else if (showAim) { bx = S.aim.x; by = aimBallY(); }
    else return;
    var br = proj(bx, by);
    var r = BALL_R * br.s;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.beginPath(); ctx.ellipse(br.x + r * 0.16, br.y + r * 0.16, r * 0.95, r * 0.36, 0, 0, 7); ctx.fill();
    // trail
    if (b && !b.done && !b.gutter) {
      for (var i = 1; i <= 6; i++) {
        var ty = by - i * 0.32;
        if (ty < 0.4) continue;
        var tp = proj(bx - b.vx * 0.02 * i, ty);
        ctx.fillStyle = 'rgba(255,235,200,' + (0.05 - i * 0.006) + ')';
        ctx.beginPath(); ctx.arc(tp.x, tp.y, r * (1 - i * 0.1), 0, 7); ctx.fill();
      }
    }
    // sphere
    var g = ctx.createRadialGradient(br.x - r * 0.32, br.y - r * 0.38, r * 0.08, br.x, br.y, r * 1.05);
    var cols = ballColors();
    g.addColorStop(0, cols[0]); g.addColorStop(0.5, cols[1]); g.addColorStop(1, cols[2]);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(br.x, br.y, r, 0, 7); ctx.fill();
    // swirl
    ctx.save();
    ctx.beginPath(); ctx.arc(br.x, br.y, r * 0.99, 0, 7); ctx.clip();
    ctx.translate(br.x, br.y); ctx.rotate(rot * 0.55);
    for (var k = 0; k < 3; k++) {
      ctx.strokeStyle = k === 1 ? 'rgba(255,240,210,.5)' : 'rgba(255,225,180,.28)';
      ctx.lineWidth = r * 0.09;
      ctx.beginPath(); ctx.ellipse(0, 0, r * (0.28 + k * 0.2), r * (0.85 - k * 0.14), 0.5 + k * 0.4, 0, 5.6); ctx.stroke();
    }
    ctx.restore();
    // holes
    var hx = br.x + r * 0.12, hy = br.y - r * 0.16;
    [[-0.18, -0.26, 0.055], [0.02, -0.3, 0.058], [0.2, -0.18, 0.05]].forEach(function (h) {
      ctx.fillStyle = 'rgba(6,6,10,.92)';
      ctx.beginPath(); ctx.ellipse(hx + r * h[0], hy + r * h[1], r * h[2], r * h[2] * 1.18, 0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,210,.22)'; ctx.lineWidth = 1; ctx.stroke();
    });
    // gloss
    ctx.fillStyle = 'rgba(255,250,235,.55)';
    ctx.beginPath(); ctx.ellipse(br.x - r * 0.36, br.y - r * 0.4, r * 0.18, r * 0.11, -0.6, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,210,.18)'; ctx.lineWidth = Math.max(1, r * 0.03);
    ctx.beginPath(); ctx.arc(br.x, br.y, r * 0.96, 0, 7); ctx.stroke();
    if (b && b.gutter) {
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.beginPath(); ctx.arc(br.x, br.y, r, 0, 7); ctx.fill();
    }
    if (S.mode === 'roll' && b && !b.done && Math.random() < 0.35) {
      sparks.push({ x: br.x + rnd(-r, r), y: br.y + r * 0.8, vx: rnd(-14, 14), vy: rnd(-20, -4), life: 0.4, c: 'rgba(255,220,160,.5)', r: rnd(0.6, 1.6) });
    }
  }

  function ballColors() {
    var id = S.save.ball || 'house';
    var map = {
      house: ['#b07a96', '#6d2c45', '#2a0d18'],
      comet: ['#ffdca6', '#c9752e', '#4a2108'],
      heron: ['#d6fff6', '#5d9c98', '#173a44'],
      lantern: ['#ffe6a6', '#d98a2a', '#4a2407'],
      ironwood: ['#9fb2c0', '#4a525e', '#14181f'],
      crown: ['#ffd9a8', '#a3202f', '#3a0710']
    };
    return map[id] || map.house;
  }

  function aimBallY() { return W / Math.max(1, H) > 1.15 ? 5.3 : 2.55; }

  function drawAim() {
    if (S.mode !== 'aim' && S.mode !== 'power') return;
    var hook = S.aim.hook / 3;
    // Doorman Glove assist: the guide line runs closer to the pins and
    // stays brighter, so the line genuinely shows more.
    var assist = (window.LLN && window.LLN.assistLevel) ? window.LLN.assistLevel()
      : (S.save.items && S.save.items.glove ? 1 : 0);
    var dots = 22 + 8 * assist;
    var yEnd = 16.6 + 1.15 * assist;
    var y0 = aimBallY();
    ctx.save();
    for (var i = 0; i < dots; i++) {
      var t = i / (dots - 1);
      var y = y0 + t * (yEnd - y0);
      var curve = hook * 0.95 * Math.pow(t, 1.9);
      var p = proj(clamp(S.aim.x + curve, -1.25, 1.25), y);
      var al = (0.55 + 0.2 * assist) * (1 - t * (0.65 - 0.2 * assist));
      ctx.fillStyle = 'rgba(255,214,140,' + al + ')';
      var rad = Math.max(1.1, p.s * 0.012);
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, 7); ctx.fill();
    }
    // pocket marker
    var pocket = proj(0.29, 18.2);
    ctx.strokeStyle = 'rgba(255,220,150,.4)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(pocket.x, pocket.y, 10, 0, 7); ctx.stroke();
    ctx.restore();
  }

  function drawEventGlow() {
    if (!S.event) return;
    var e = S.event.id;
    if (e === 'moon' || e === 'golden') {
      var g = ctx.createRadialGradient(W * 0.5, H * 0.4, 10, W * 0.5, H * 0.4, W * 0.6);
      g.addColorStop(0, 'rgba(255,205,110,.10)'); g.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    if (e === 'lights') {
      ctx.fillStyle = 'rgba(3,5,9,.22)'; ctx.fillRect(0, 0, W, H);
    }
  }

  function drawFog() {
    if (A.fog < 0.05) return;
    var amt = A.fog * (S.event && S.event.id === 'moon' ? 1.5 : 1);
    var g = ctx.createLinearGradient(0, H * 0.28, 0, H * 0.8);
    g.addColorStop(0, 'rgba(190,225,220,0)');
    g.addColorStop(0.45, 'rgba(190,225,220,' + (amt * 0.35) + ')');
    g.addColorStop(1, 'rgba(190,225,220,' + (amt * 0.55) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, H * 0.24, W, H * 0.7);
    ctx.save();
    fogPuffs.forEach(function (f) {
      var x = (f.x + T * f.sp) % (W + f.r * 2) - f.r;
      var gg = ctx.createRadialGradient(x, f.y, 1, x, f.y, f.r);
      gg.addColorStop(0, 'rgba(210,235,230,' + (f.a * amt * 2.2) + ')');
      gg.addColorStop(1, 'rgba(210,235,230,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 7); ctx.fill();
    });
    ctx.restore();
  }

  function drawSparks(dt) {
    for (var i = sparks.length - 1; i >= 0; i--) {
      var p = sparks[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.life -= dt;
      if (p.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function burstStrike() {
    for (var i = 0; i < 46; i++) {
      sparks.push({
        x: W * 0.5 + rnd(-W * 0.18, W * 0.18), y: H * 0.38 + rnd(-20, 20),
        vx: rnd(-160, 160), vy: rnd(-190, -20), life: rnd(0.6, 1.4),
        c: i % 3 === 0 ? 'rgba(255,235,190,.9)' : i % 3 === 1 ? 'rgba(240,180,80,.85)' : 'rgba(255,250,235,.8)',
        r: rnd(1, 2.6)
      });
    }
    shake = 0.5; flash = 0.5;
  }

  function draw(ts) {
    if (!ctx || !bg) return;
    T = ts;
    var dt = 1 / 60;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var sx = 0, sy = 0;
    if (shake > 0) { sx = rnd(-4, 4) * shake; sy = rnd(-3, 3) * shake; shake = Math.max(0, shake - dt * 1.8); }
    ctx.save();
    ctx.translate(sx, sy);
    ctx.drawImage(bg, 0, 0, W, H);
    // moon window shimmer / stars
    ctx.save();
    ctx.globalAlpha = 0.4;
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      ctx.fillStyle = 'rgba(240,240,225,' + (st.a * (0.6 + 0.4 * Math.sin(T * 0.8 + st.p))) + ')';
      ctx.fillRect(st.x, st.y + H * 0.03, st.s, st.s);
    }
    ctx.restore();
    drawLane();
    drawEventGlow();
    // pin reflection on polish
    drawPins();
    drawAim();
    drawBall();
    drawFog();
    drawSparks(dt);
    // dust motes
    for (var m = 0; m < motes.length; m++) {
      var mo = motes[m];
      var yy = mo.y - ((T * mo.sp) % (H * 0.7));
      ctx.fillStyle = 'rgba(255,225,180,' + mo.a + ')';
      ctx.beginPath(); ctx.arc(mo.x + Math.sin(T * 0.5 + mo.ph) * 9, yy, mo.s, 0, 7); ctx.fill();
    }
    // lamp flicker
    if (!RM) {
      var fl = 0.03 * Math.sin(T * 7.3) + 0.02 * Math.sin(T * 11.7);
      ctx.fillStyle = 'rgba(255,190,110,' + Math.max(0, fl) + ')';
      ctx.fillRect(0, 0, W, H * 0.5);
    }
    // flash
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,235,190,' + flash * 0.5 + ')';
      ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - dt * 2.2);
    }
    // grain + vignette
    if (grain) { ctx.globalAlpha = 0.5; ctx.drawImage(grain, 0, 0, W, H); ctx.globalAlpha = 1; }
    var vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // detect a strike for particles
    var banner = document.getElementById('bannerMain');
    if (banner && banner.textContent === 'STRIKE' && lastStrike !== S.frame + ':' + S.ballNo + ':' + (S.frames ? JSON.stringify(S.frames[S.frame].rolls) : '')) {
      lastStrike = S.frame + ':' + S.ballNo + ':' + (S.frames ? JSON.stringify(S.frames[S.frame].rolls) : '');
      burstStrike();
    }
  }

  // The engine may boot before this file is ready, so build the painting here too.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(build, 0); });
  else setTimeout(build, 0);

  return { build: build, draw: draw, proj: proj };
})();

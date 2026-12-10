/* APEXLINE renderer + input + sound. Pseudo-3D road on canvas, HTML HUD. */
(function () {
  'use strict';
  var C = RaceCore;
  var W = 1024, H = 640;
  var CAM_HEIGHT = 1000;
  var CAM_DEPTH = 0.84;   // fov ~100
  var ROAD_WIDTH = 2000;
  var DRAW_DIST = 220;
  var FOG = 5;

  function mk(tag) { return document.createElement(tag); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- sound: tiny synth, no files ---------- */
  function Sound() {
    var ctx = null, master = null, engineOsc = null, engineGain = null, windGain = null, on = true;
    function init() {
      if (ctx) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 700;
      engineOsc.connect(lp); lp.connect(engineGain); engineGain.connect(master);
      engineOsc.start();
      // wind: looped noise through a bandpass, gain follows speed
      var wlen = ctx.sampleRate * 2;
      var wbuf = ctx.createBuffer(1, wlen, ctx.sampleRate);
      var wd = wbuf.getChannelData(0);
      for (var wi = 0; wi < wlen; wi++) wd[wi] = Math.random() * 2 - 1;
      var wsrc = ctx.createBufferSource();
      wsrc.buffer = wbuf; wsrc.loop = true;
      var wbp = ctx.createBiquadFilter();
      wbp.type = 'bandpass'; wbp.frequency.value = 520; wbp.Q.value = 0.55;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      wsrc.connect(wbp); wbp.connect(windGain); windGain.connect(master);
      wsrc.start();
    }
    function resume() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); }
    function setSpeed(kmh, max, boosting) {
      if (!ctx || !on) {
        if (engineGain) engineGain.gain.value = 0;
        if (windGain) windGain.gain.value = 0;
        return;
      }
      var pct = clamp(kmh / Math.max(1, max), 0, 1.15);
      engineOsc.frequency.setTargetAtTime(48 + pct * 165 + (boosting ? 26 : 0), ctx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.05 + pct * 0.09, ctx.currentTime, 0.1);
      if (windGain) windGain.gain.setTargetAtTime(Math.pow(pct, 2.2) * 0.11 + (boosting ? 0.05 : 0), ctx.currentTime, 0.18);
    }
    function beep(freq, dur, type, vol) {
      if (!ctx || !on) return;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq;
      g.gain.value = vol == null ? 0.12 : vol;
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(master);
      o.start(); o.stop(ctx.currentTime + dur);
    }
    function burst(dur, vol) {
      if (!ctx || !on) return;
      var len = Math.floor(ctx.sampleRate * (dur || 0.25));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      var src = ctx.createBufferSource(), g = ctx.createGain(), bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8;
      g.gain.value = vol == null ? 0.5 : vol;
      src.buffer = buf; src.connect(bp); bp.connect(g); g.connect(master); src.start();
    }
    return {
      resume: resume,
      setOn: function (v) { on = !!v; if (!on && engineGain) engineGain.gain.value = 0; else resume(); },
      speed: setSpeed,
      beep: beep, burst: burst,
      stop: function () { if (engineGain) engineGain.gain.value = 0; if (windGain) windGain.gain.value = 0; }
    };
  }

  /* ---------- settings ---------- */
  var canvas = null, ctx = null, W0 = 0, H0 = 0, dpr = 1;
  var race = null, track = null, running = false, raf = 0, last = 0;
  var sound = Sound();
  var hooks = {};
  var input = { left: false, right: false, throttle: false, brake: false, boost: false };
  var touch = { steer: 0, throttle: false, brake: false, boost: false };
  var keys = {};
  var hud = {};
  var wheelAngle = 0, shake = 0, countdownShown = -1, finishedAt = 0;
  var spritesSeen = [];
  var quality = 'high';
  var grainPat = null;

  /* Dark ink grain, drawn from a small noise tile. Cheap to repeat each frame. */
  function makeGrain() {
    try {
      var c = mk('canvas');
      c.width = c.height = 140;
      var g = c.getContext('2d');
      var img = g.createImageData(140, 140);
      var d = img.data;
      for (var i = 0; i < d.length; i += 4) {
        var v = Math.random() * 255;
        d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = Math.random() * 30;
      }
      g.putImageData(img, 0, 0);
      grainPat = ctx.createPattern(c, 'repeat');
    } catch (e) { grainPat = null; }
  }

  function cacheHud() {
    ['hud-speed', 'hud-gear', 'hud-place', 'hud-lap', 'hud-time', 'hud-rpm', 'hud-nitro',
      'hud-speedbar', 'hud-count', 'hud-progress', 'hud-msg'].forEach(function (id) {
        hud[id] = document.getElementById(id);
      });
    hud.dots = document.getElementById('hud-dots');
  }

  function resize() {
    if (!canvas) return;
    var r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25);
    W0 = Math.max(320, Math.round(r.width));
    H0 = Math.max(240, Math.round(r.height));
    canvas.width = Math.round(W0 * dpr);
    canvas.height = Math.round(H0 * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    W = W0; H = H0;
  }

  /* ---------- projection ---------- */
  function project(p, camX, camY, camZ, depth) {
    p.camera = p.camera || {};
    p.screen = p.screen || {};
    var cx = p.world.x - camX;
    var cy = p.world.y - camY;
    var cz = p.world.z - camZ;
    var scale = depth / (Math.abs(cz) < 1 ? 1 : cz);
    p.screen.scale = scale;
    p.screen.x = Math.round(W / 2 + scale * cx * W / 2);
    p.screen.y = Math.round(H / 2 - scale * cy * H / 2);
    p.screen.w = Math.round(scale * ROAD_WIDTH * W / 2);
  }

  function poly(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
    ctx.closePath(); ctx.fill();
  }

  function fogMix(hex, fogHex, amount) {
    var a = parseInt(hex.slice(1), 16), b = parseInt(fogHex.slice(1), 16);
    var ar = a >> 16, ag = (a >> 8) & 255, ab = a & 255;
    var br = b >> 16, bg = (b >> 8) & 255, bb = b & 255;
    var r = Math.round(ar + (br - ar) * amount);
    var g = Math.round(ag + (bg - ag) * amount);
    var bl = Math.round(ab + (bb - ab) * amount);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function prep() {
    var pal = track.def.pal;
    var base = track.segments;
    // cached screen points per frame
    var playerZ = CAM_HEIGHT * CAM_DEPTH;
    var position = race.player.progress * C.SEG_LEN;
    var baseIdx = Math.floor(position / C.SEG_LEN) % base.length;
    var pSeg = base[(baseIdx + 1) % base.length];
    var playerY = pSeg.y;
    var camY = playerY + CAM_HEIGHT;
    var camX = race.player.lateral * ROAD_WIDTH;
    var x = 0;
    var dx = -base[baseIdx].curve * 0.5;
    var maxy = H;
    var segments = [];
    var pos = position;

    for (var n = 0; n < DRAW_DIST; n++) {
      var idx = (baseIdx + n) % base.length;
      var seg = base[idx];
      var p1 = { world: { x: x, y: seg.y, z: pos + n * C.SEG_LEN } };
      var p2 = { world: { x: x + dx, y: seg.y, z: pos + (n + 1) * C.SEG_LEN } };
      project(p1, camX, camY, pos, CAM_DEPTH);
      project(p2, camX, camY, pos, CAM_DEPTH);
      var fogAmt = clamp(Math.pow(n / DRAW_DIST, 1.6) * 2.2, 0, 1);
      segments.push({ seg: seg, idx: idx, p1: p1.screen, p2: p2.screen, fog: fogAmt, clip: maxy, curve: seg.curve });
      if (p2.screen.y < maxy) maxy = p2.screen.y;
      x += dx;
      dx += seg.curve * 0.9;
    }
    return { segments: segments, camY: camY, camX: camX, baseIdx: baseIdx, playerY: playerY, pos: pos, pal: pal };
  }

  function drawSky(view) {
    var pal = track.def.pal;
    var night = track.def.time === 'night' || track.def.time === 'storm';
    var g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    g.addColorStop(0, fogMix(pal.sky1, '#05070a', 0.22));
    g.addColorStop(1, fogMix(pal.sky2, '#05070a', 0.3));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H * 0.62);

    // stars at night
    if (track.def.time === 'night' || track.def.time === 'storm') {
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      var rnd = C.mulberry32(track.def.seed);
      for (var i = 0; i < 80; i++) {
        var sx = rnd() * W, sy = rnd() * H * 0.4;
        var tw = 0.5 + rnd() * 1.2;
        ctx.globalAlpha = 0.25 + rnd() * 0.6;
        ctx.fillRect(sx, sy, tw, tw);
      }
      ctx.globalAlpha = 1;
    }
    // sun / moon
    var sunX = W * 0.68 - view.camX * 0.02;
    var sunY = H * 0.22 + Math.sin(race.elapsed * 0.05) * 3;
    var sunR = H * 0.044;
    // ink halo: blood red at night, amber for day
    var haloR = night ? sunR * 4.2 : sunR * 2.8;
    var halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.7, sunX, sunY, haloR);
    if (night) {
      halo.addColorStop(0, 'rgba(163,22,33,.5)');
      halo.addColorStop(1, 'rgba(163,22,33,0)');
    } else {
      halo.addColorStop(0, 'rgba(255,150,70,.2)');
      halo.addColorStop(1, 'rgba(255,150,70,0)');
    }
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - haloR, sunY - haloR, haloR * 2, haloR * 2);

    var sg = ctx.createRadialGradient(sunX, sunY, sunR * 0.15, sunX, sunY, sunR);
    if (night) {
      sg.addColorStop(0, 'rgba(255,214,196,.98)');
      sg.addColorStop(0.7, 'rgba(222,96,76,.95)');
      sg.addColorStop(1, 'rgba(150,30,35,0)');
    } else {
      sg.addColorStop(0, 'rgba(255,244,214,.98)');
      sg.addColorStop(0.7, 'rgba(255,214,146,.95)');
      sg.addColorStop(1, 'rgba(255,170,90,0)');
    }
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();

    // slow cloud bands
    ctx.globalAlpha = night ? 0.16 : 0.3;
    ctx.fillStyle = night ? '#0d1524' : '#ffffff';
    var crnd = C.mulberry32(track.def.seed + 31);
    for (var ci = 0; ci < 7; ci++) {
      var cx = crnd() * W - view.camX * 0.008, cy = H * (0.06 + crnd() * 0.3);
      var cw2 = W * (0.16 + crnd() * 0.26);
      ctx.beginPath(); ctx.ellipse(cx, cy, cw2, H * 0.016, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // far ridge (lighter, slower parallax), then the near ridge
    var offFar = -view.camX * 0.008;
    ctx.fillStyle = fogMix(pal.far, pal.sky2, 0.42);
    ctx.beginPath();
    ctx.moveTo(0, H * 0.55);
    var rf = C.mulberry32(track.def.seed + 17);
    for (var fx = 0; fx <= W + 60; fx += 60) {
      ctx.lineTo(fx + offFar, H * 0.5 - H * (0.03 + rf() * 0.09));
    }
    ctx.lineTo(W, H * 0.62); ctx.lineTo(0, H * 0.62);
    ctx.closePath(); ctx.fill();
    if (night) {
      // distant town lights along the horizon
      var lrnd = C.mulberry32(track.def.seed + 47);
      for (var li = 0; li < 46; li++) {
        ctx.globalAlpha = 0.25 + lrnd() * 0.6;
        ctx.fillStyle = lrnd() < 0.75 ? '#ffd9a0' : '#bfe6ff';
        ctx.fillRect(lrnd() * W, H * (0.5 + lrnd() * 0.07), 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    // ridgeline, parallax to the road curve
    var off = -view.camX * 0.02;
    ctx.fillStyle = fogMix(pal.far, pal.fog, 0.35);
    ctx.beginPath();
    ctx.moveTo(0, H * 0.55);
    var r2 = C.mulberry32(track.def.seed + 5);
    for (var x = 0; x <= W + 40; x += 40) {
      var h = H * (0.06 + r2() * 0.13);
      ctx.lineTo(x + off, H * 0.52 - h);
    }
    ctx.lineTo(W, H * 0.62); ctx.lineTo(0, H * 0.62);
    ctx.closePath(); ctx.fill();
  }

  /* One continuous band along the road. No seams between segments. */
  function band(view, mult, color, fogNear) {
    var s = view.segments;
    ctx.fillStyle = color;
    ctx.beginPath();
    var started = false;
    for (var n = s.length - 1; n >= 0; n--) {
      var p = s[n].p1;
      var w = Math.max(0.2, p.w * mult);
      if (!started) { ctx.moveTo(p.x - w, p.y); started = true; }
      else ctx.lineTo(p.x - w, p.y);
    }
    for (var m = 0; m < s.length; m++) {
      var q = s[m].p1;
      var w2 = Math.max(0.2, q.w * mult);
      ctx.lineTo(q.x + w2, q.y);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawRoad(view) {
    var pal = track.def.pal;
    var s = view.segments;
    var horizonY = Math.max(0, s[s.length - 1].p1.y);

    // one flat ground fill
    ctx.fillStyle = fogMix(pal.grass, pal.fog, 0.5);
    ctx.fillRect(0, horizonY, W, H - horizonY);
    // thin ink-red line at the horizon, like a cut
    var hl = ctx.createLinearGradient(0, horizonY - 6, 0, horizonY + 10);
    hl.addColorStop(0, 'rgba(163,22,33,0)');
    hl.addColorStop(0.5, 'rgba(163,22,33,.22)');
    hl.addColorStop(1, 'rgba(163,22,33,0)');
    ctx.fillStyle = hl;
    ctx.fillRect(0, horizonY - 6, W, 16);

    // shoulder, then rumble, then tarmac as three continuous bands
    band(view, 1.5, fogMix(pal.grass, '#ffffff', 0.12));
    band(view, 1.19, fogMix(pal.rumble, pal.fog, 0.15));
    band(view, 1.0, fogMix(pal.road, pal.fog, 0.1));
    // wet-look sheen down the middle + a faint edge glow, like floodlights on tarmac
    band(view, 0.62, 'rgba(190,215,255,0.055)');
    band(view, 0.3, 'rgba(255,240,210,0.05)');
    band(view, 1.02, 'rgba(232,163,61,0.05)');

    // kerb stripes and lane markings, far to near
    for (var n = s.length - 1; n > 0; n--) {
      var a = s[n], b = s[n - 1];
      var y1 = a.p1.y, y2 = b.p1.y;
      if (y2 < -20 || y1 > H + 20) continue;
      var h = y2 - y1;
      if (h <= 0) continue;
      var r1 = a.p1.w, r2 = b.p1.w;
      if (r1 < 1) continue;
      var cx1 = a.p1.x, cx2 = b.p1.x;
      var fog = a.fog * 0.9;
      var even = a.idx % 2 === 0;
      if (even && r1 > 4) {
        var rw1 = r1 * 1.19, rw2 = r2 * 1.19;
        var kw1 = r1 * 0.17, kw2 = r2 * 0.17;
        var white = fogMix('#e9e2d0', pal.fog, fog);
        poly(cx1 - rw1, y1 - 1, cx1 - rw1 + kw1, y1 - 1, cx2 - rw2 + kw2, y2 + 1, cx2 - rw2, y2 + 1, white);
        poly(cx1 + rw1 - kw1, y1 - 1, cx1 + rw1, y1 - 1, cx2 + rw2, y2 + 1, cx2 + rw2 - kw2, y2 + 1, white);
      }
      if (r1 > 5 && (a.idx % 6 < 3)) {
        var lw1 = Math.max(0.7, r1 * 0.018), lw2 = Math.max(0.7, r2 * 0.018);
        var dash = fogMix('#e9e2d0', pal.fog, fog);
        poly(cx1 - lw1, y1, cx1 + lw1, y1, cx2 + lw2, y2, cx2 - lw2, y2, dash);
        if (r1 > 120) {
          var o1 = r1 * 0.5, o2 = r2 * 0.5;
          poly(cx1 - o1 - lw1 * 0.8, y1, cx1 - o1 + lw1 * 0.8, y1, cx2 - o2 + lw2 * 0.8, y2, cx2 - o2 - lw2 * 0.8, y2, fogMix('#bfb7a3', pal.fog, fog));
          poly(cx1 + o1 - lw1 * 0.8, y1, cx1 + o1 + lw1 * 0.8, y1, cx2 + o2 + lw2 * 0.8, y2, cx2 + o2 - lw2 * 0.8, y2, fogMix('#bfb7a3', pal.fog, fog));
        }
      }
    }
  }

  function drawSprite(sp, segment, view) {
    if (!segment) return;
    var pal = track.def.pal;
    var scale = (segment.p1.scale || 0);
    var screenW = scale * ROAD_WIDTH * W / 2;
    var x = segment.p1.x + scale * sp.offset * ROAD_WIDTH * W / 2;
    var y = segment.p1.y;
    var size = Math.max(2, screenW * 0.09 * sp.scale * 4);
    if (size < 1.2 || size > H) return;
    ctx.globalAlpha = 1 - segment.fog * 0.95;
    if (sp.type === 'tree') {
      ctx.fillStyle = fogMix('#2a1d12', pal.fog, segment.fog);
      ctx.fillRect(x - size * 0.09, y - size * 0.28, size * 0.18, size * 0.4);
      for (var tier = 0; tier < 3; tier++) {
        var tw2 = size * (0.66 - tier * 0.17), ty = y - size * (0.12 + tier * 0.5);
        ctx.fillStyle = fogMix(pal.tree, tier === 2 ? '#9fd8a8' : pal.fog, tier === 2 ? 0.22 : segment.fog);
        ctx.beginPath();
        ctx.moveTo(x, ty - size * 0.78);
        ctx.lineTo(x + tw2, ty);
        ctx.lineTo(x - tw2, ty);
        ctx.closePath(); ctx.fill();
      }
    } else if (sp.type === 'rock') {
      ctx.fillStyle = fogMix('#5a5852', pal.fog, segment.fog);
      ctx.beginPath(); ctx.ellipse(x, y, size * 0.45, size * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    } else if (sp.type === 'board') {
      ctx.fillStyle = fogMix('#1a1a22', pal.fog, segment.fog);
      ctx.fillRect(x - size * 0.5, y - size * 0.9, size, size * 0.62);
      ctx.fillStyle = fogMix('#e8a33d', pal.fog, segment.fog);
      ctx.fillRect(x - size * 0.4, y - size * 0.8, size * 0.8, size * 0.1);
      ctx.strokeStyle = fogMix('#f4f1e6', pal.fog, segment.fog);
      ctx.lineWidth = Math.max(1, size * 0.055);
      ctx.beginPath();
      ctx.moveTo(x - size * 0.22, y - size * 0.62); ctx.lineTo(x, y - size * 0.5); ctx.lineTo(x + size * 0.22, y - size * 0.62);
      ctx.moveTo(x - size * 0.22, y - size * 0.48); ctx.lineTo(x, y - size * 0.36); ctx.lineTo(x + size * 0.22, y - size * 0.48);
      ctx.stroke();
      ctx.fillStyle = fogMix('#1a1a22', pal.fog, segment.fog);
      ctx.fillRect(x - size * 0.03, y - size * 0.28, size * 0.06, size * 0.28);
    } else {
      // roadside post with a light for night tracks
      var night = track.def.time === 'night' || track.def.time === 'storm' || track.def.time === 'dusk';
      ctx.fillStyle = fogMix('#3a3a42', pal.fog, segment.fog);
      ctx.fillRect(x - size * 0.04, y - size * 1.1, size * 0.08, size * 1.1);
      if (night) {
        var gg = ctx.createRadialGradient(x, y - size * 1.1, 0, x, y - size * 1.1, size * 0.8);
        gg.addColorStop(0, 'rgba(255,225,150,.85)');
        gg.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = gg;
        ctx.fillRect(x - size * 0.8, y - size * 1.9, size * 1.6, size * 1.6);
        // light cone spilling onto the road
        ctx.fillStyle = 'rgba(255,220,150,.07)';
        ctx.beginPath();
        ctx.moveTo(x, y - size * 1.1);
        ctx.lineTo(x - size * 0.85, y + size * 0.12);
        ctx.lineTo(x + size * 0.85, y + size * 0.12);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawRivalCar(segment, color, fog, scale, car) {
    if (!segment) return;
    var w = (segment.p1.w || 40) * 0.42;
    if (w < 3) return;
    var x = segment.p1.x + (scale || 0) * segment.p1.w * 0.9;
    var y = segment.p1.y;
    var pic = car
      ? rearImg(Object.assign({ accent: '#d8a13a', livery: 'none', number: '', rim: '#c9c3b2', finish: 'gloss', glow: '#000000' }, car.paint), car.body, car.look)
      : rearImg({ color: color, accent: '#0b0d12', livery: 'none', finish: 'gloss' }, 'coupe');
    if (pic && w >= 16) {
      var cw = w * 1.25, ch = cw * 0.646;
      ctx.globalAlpha = Math.max(0.06, 1 - segment.fog * 0.9);
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.beginPath(); ctx.ellipse(x, y, cw * 0.44, ch * 0.09, 0, 0, Math.PI * 2); ctx.fill();
      var tg = ctx.createRadialGradient(x, y - ch * 0.34, 0, x, y - ch * 0.34, cw * 0.52);
      tg.addColorStop(0, 'rgba(255,60,40,.32)');
      tg.addColorStop(1, 'rgba(255,60,40,0)');
      ctx.fillStyle = tg;
      ctx.fillRect(x - cw * 0.52, y - ch * 0.86, cw * 1.04, ch * 1.04);
      ctx.drawImage(pic, x - cw / 2, y - ch * 0.92, cw, ch);
      ctx.globalAlpha = 1;
      return;
    }
    var h = w * 0.52;
    ctx.globalAlpha = Math.max(0.05, 1 - segment.fog * 0.9);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.beginPath(); ctx.ellipse(x, y, w * 0.62, w * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    // body
    ctx.fillStyle = color;
    ctx.fillRect(x - w / 2, y - h, w, h);
    // roof
    ctx.fillStyle = 'rgba(10,12,18,.85)';
    ctx.fillRect(x - w * 0.34, y - h * 1.28, w * 0.68, h * 0.4);
    // lights
    ctx.fillStyle = 'rgba(255,70,60,.95)';
    ctx.fillRect(x - w * 0.42, y - h * 0.72, w * 0.16, h * 0.18);
    ctx.fillRect(x + w * 0.26, y - h * 0.72, w * 0.16, h * 0.18);
    // wheels
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(x - w * 0.56, y - h * 0.3, w * 0.12, h * 0.34);
    ctx.fillRect(x + w * 0.44, y - h * 0.3, w * 0.12, h * 0.34);
    // glow
    var g = ctx.createRadialGradient(x, y - h * 0.3, 0, x, y - h * 0.3, w);
    g.addColorStop(0, 'rgba(255,60,40,.28)');
    g.addColorStop(1, 'rgba(255,60,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - w, y - h * 2, w * 2, h * 2);
    ctx.globalAlpha = 1;
  }

  function carColors() {
    var p = hooks.paint ? hooks.paint() : {};
    return {
      main: p.color || '#121a2b',
      accent: p.accent || '#d8a13a',
      rim: p.rim || '#c9c3b2',
      glow: p.glow || '#000',
      number: p.number || '',
      livery: p.livery || 'none',
      finish: p.finish || 'gloss'
    };
  }

  /* Rear art from ApexCarArt, cached per paint. Falls back to the drawn car. */
  var rearCache = {};
  function rearImg(paint, body, look) {
    if (!window.ApexCarArt) return null;
    var key = [body, paint.color, paint.accent, paint.livery, paint.number, paint.rim, paint.finish,
      look ? JSON.stringify(look) : ''].join('|');
    if (!rearCache[key]) {
      var img = new Image();
      img.src = window.ApexCarArt.rearURL(paint, body, look);
      rearCache[key] = img;
    }
    var pic = rearCache[key];
    return pic && pic.complete && pic.naturalWidth ? pic : null;
  }

  function bodyOf() {
    return (hooks.body && hooks.body()) || 'coupe';
  }

  function drawPlayerCar() {
    var col = carColors();
    var p = race.player;
    var baseW = Math.min(W * 0.36, H * 0.3);
    var bob = Math.sin(race.elapsed * 11) * (p.kmh / race.perf.topKmh) * 2 + p.jump * 26;
    var x = W / 2 + p.lateral * W * 0.26;
    var y = H * 0.73 + bob;
    var lean = clamp(-wheelAngle * 0.06 + (p.drift > 0 ? -0.03 : 0), -0.09, 0.09);
    var pic = rearImg(col, bodyOf(), hooks.look ? hooks.look() : null);
    if (pic) {
      var boostPulse = p.boosting > 0 ? 1.035 + Math.sin(race.elapsed * 31) * 0.008 : 1;
      var cw = baseW * 1.32 * boostPulse, ch = cw * 0.646;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(lean);
      if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 8, (Math.random() - 0.5) * shake * 6);
      if (col.glow && col.glow !== '#000000' && col.glow !== '#00000000') {
        var ug2 = ctx.createRadialGradient(0, ch * 0.2, 0, 0, ch * 0.2, cw * 0.7);
        ug2.addColorStop(0, col.glow + '88');
        ug2.addColorStop(1, col.glow + '00');
        ctx.fillStyle = ug2;
        ctx.fillRect(-cw * 0.7, -ch * 0.3, cw * 1.4, ch * 1.1);
      }
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.beginPath(); ctx.ellipse(0, ch * 0.42, cw * 0.42, ch * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      if (p.boosting > 0) {
        // nitrous flames licking out of the exhausts
        [-0.21, 0.21].forEach(function (fx) {
          var fl = ch * (0.34 + Math.random() * 0.3);
          var fg = ctx.createLinearGradient(0, ch * 0.34, 0, ch * 0.34 + fl);
          fg.addColorStop(0, 'rgba(190,240,255,.95)');
          fg.addColorStop(0.35, 'rgba(77,225,255,.75)');
          fg.addColorStop(1, 'rgba(77,225,255,0)');
          ctx.fillStyle = fg;
          ctx.beginPath();
          ctx.moveTo(cw * fx - cw * 0.045, ch * 0.34);
          ctx.lineTo(cw * fx, ch * 0.34 + fl);
          ctx.lineTo(cw * fx + cw * 0.045, ch * 0.34);
          ctx.closePath(); ctx.fill();
        });
      }
      ctx.drawImage(pic, -cw / 2, -ch * 0.92, cw, ch);
      if (keys.ArrowDown || keys.KeyS || input.brake || touch.brake) {
        var bg = ctx.createRadialGradient(0, -ch * 0.34, 0, 0, -ch * 0.34, cw * 0.55);
        bg.addColorStop(0, 'rgba(255,45,30,.5)');
        bg.addColorStop(1, 'rgba(255,45,30,0)');
        ctx.fillStyle = bg;
        ctx.fillRect(-cw * 0.55, -ch * 0.9, cw * 1.1, ch * 1.1);
      }
      ctx.restore();
      streaks(p);
      return;
    }
    var w = baseW, h = w * 0.34;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 8, (Math.random() - 0.5) * shake * 6);

    // underglow
    if (col.glow && col.glow !== '#000000' && col.glow !== '#00000000') {
      var ug = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.7);
      ug.addColorStop(0, col.glow + '88');
      ug.addColorStop(1, col.glow + '00');
      ctx.fillStyle = ug;
      ctx.fillRect(-w * 0.7, -h * 0.4, w * 1.4, h * 1.2);
    }
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.beginPath(); ctx.ellipse(0, h * 0.28, w * 0.56, h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    // body
    var bodyGrad = ctx.createLinearGradient(0, -h, 0, h * 0.4);
    bodyGrad.addColorStop(0, col.main);
    bodyGrad.addColorStop(0.55, shade(col.main, 1.18));
    bodyGrad.addColorStop(1, shade(col.main, 0.66));
    ctx.fillStyle = bodyGrad;
    roundRect(-w / 2, -h * 0.9, w, h * 1.15, h * 0.16);
    ctx.fill();
    // roof / glass
    ctx.fillStyle = 'rgba(12,16,24,.9)';
    roundRect(-w * 0.33, -h * 1.16, w * 0.66, h * 0.5, h * 0.1);
    ctx.fill();
    // livery
    drawLivery(ctx, col, w, h);
    // wing, above the roof line
    ctx.fillStyle = shade(col.main, 0.72);
    ctx.fillRect(-w * 0.4, -h * 1.44, w * 0.8, h * 0.1);
    ctx.fillRect(-w * 0.32, -h * 1.38, w * 0.05, h * 0.26);
    ctx.fillRect(w * 0.27, -h * 1.38, w * 0.05, h * 0.26);
    // tyres, on top of the body so they read from behind
    ctx.fillStyle = '#080a0f';
    ctx.fillRect(-w * 0.54, -h * 0.06, w * 0.14, h * 0.5);
    ctx.fillRect(w * 0.4, -h * 0.06, w * 0.14, h * 0.5);
    ctx.fillStyle = shade(col.rim, 0.9);
    ctx.fillRect(-w * 0.5, h * 0.32, w * 0.06, h * 0.06);
    ctx.fillRect(w * 0.44, h * 0.32, w * 0.06, h * 0.06);
    // lights
    ctx.fillStyle = 'rgba(255,60,45,.95)';
    ctx.fillRect(-w * 0.43, -h * 0.5, w * 0.24, h * 0.14);
    ctx.fillRect(w * 0.19, -h * 0.5, w * 0.24, h * 0.14);
    ctx.fillStyle = 'rgba(255,120,90,.35)';
    ctx.fillRect(-w * 0.43, -h * 0.36, w * 0.24, h * 0.05);
    ctx.fillRect(w * 0.19, -h * 0.36, w * 0.24, h * 0.05);
    // plate
    ctx.fillStyle = 'rgba(240,235,220,.9)';
    ctx.fillRect(-w * 0.1, -h * 0.24, w * 0.2, h * 0.1);
    ctx.restore();

    streaks(p);
  }

  function streaks(p) {
    var pct = p.kmh / race.perf.topKmh;
    if (pct > 0.55 || p.boosting > 0) {
      var n = p.boosting > 0 ? 22 : 9;
      ctx.strokeStyle = p.boosting > 0 ? 'rgba(120,220,255,.5)' : 'rgba(255,255,255,.16)';
      ctx.lineCap = 'round';
      for (var i = 0; i < n; i++) {
        // radial lines rushing past the edges of vision
        var ang = Math.random() * Math.PI * 2;
        var r0 = Math.min(W, H) * (0.34 + Math.random() * 0.3);
        var len = (30 + Math.random() * 90) * (p.boosting > 0 ? 1.7 : 1);
        var cx = W / 2, cy = H * 0.52;
        ctx.lineWidth = 1.4 + Math.random() * 1.8;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0 * 0.72);
        ctx.lineTo(cx + Math.cos(ang) * (r0 + len), cy + Math.sin(ang) * (r0 + len) * 0.72);
        ctx.stroke();
      }
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawLivery(c, col, w, h) {
    if (col.livery === 'none') return;
    c.save();
    c.beginPath(); c.rect(-w / 2, -h * 0.94, w, h * 1.2); c.clip();
    c.fillStyle = col.accent;
    if (col.livery === 'stripes') {
      c.fillRect(-w * 0.13, -h * 1.4, w * 0.07, h * 1.8);
      c.fillRect(w * 0.06, -h * 1.4, w * 0.07, h * 1.8);
    } else if (col.livery === 'center') {
      c.fillRect(-w * 0.05, -h * 1.4, w * 0.1, h * 1.8);
    } else if (col.livery === 'rally') {
      c.fillRect(-w * 0.5, -h * 0.1, w * 0.28, h * 0.35);
      c.fillRect(w * 0.24, -h * 0.1, w * 0.26, h * 0.35);
      c.fillRect(-w * 0.12, -h * 0.7, w * 0.14, h * 0.2);
    } else if (col.livery === 'splash') {
      for (var i = 0; i < 5; i++) {
        c.beginPath(); c.ellipse(-w * 0.4 + i * w * 0.19, -h * 0.5 + (i % 2) * h * 0.2, w * 0.12, h * 0.18, i, 0, Math.PI * 2); c.fill();
      }
    } else if (col.livery === 'checker') {
      for (var y = 0; y < 4; y++) for (var x = 0; x < 8; x++) {
        if ((x + y) % 2) continue;
        c.fillRect(-w / 2 + x * w / 8, -h * 0.9 + y * h * 0.22, w / 8, h * 0.22);
      }
    } else if (col.livery === 'fade') {
      var g = c.createLinearGradient(0, -h, 0, h * 0.3);
      g.addColorStop(0, col.accent + '00');
      g.addColorStop(1, col.accent);
      c.fillStyle = g;
      c.fillRect(-w / 2, -h, w, h * 1.3);
    } else if (col.livery === 'flames') {
      c.beginPath();
      c.moveTo(-w * 0.45, -h * 0.8);
      c.quadraticCurveTo(-w * 0.16, -h * 0.2, 0, -h * 0.8);
      c.quadraticCurveTo(w * 0.16, -h * 0.2, w * 0.45, -h * 0.8);
      c.quadraticCurveTo(w * 0.2, -h * 0.1, 0, -h * 0.3);
      c.quadraticCurveTo(-w * 0.2, -h * 0.1, -w * 0.45, -h * 0.8);
      c.fill();
    }
    c.restore();
    if (col.number) {
      c.fillStyle = 'rgba(250,246,235,.92)';
      c.beginPath(); c.arc(0, -h * 0.18, h * 0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#121a2b';
      c.font = '700 ' + Math.round(h * 0.26) + 'px system-ui';
      c.textAlign = 'center';
      c.fillText(String(col.number).slice(0, 2), 0, -h * 0.1);
    }
  }

  function shade(hex, mul) {
    if (!hex || hex[0] !== '#') return hex;
    var n = parseInt(hex.slice(1, 7), 16);
    var r = clamp(Math.round((n >> 16) * mul), 0, 255);
    var g = clamp(Math.round(((n >> 8) & 255) * mul), 0, 255);
    var b = clamp(Math.round((n & 255) * mul), 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function drawOpponents(view) {
    var p = race.player;
    var list = [];
    race.opponents.forEach(function (o) {
      var gap = o.progress - p.progress;
      if (gap < 0.5 || gap > DRAW_DIST * 0.95) return;
      var idx = Math.floor(gap);
      var seg = view.segments[idx];
      if (!seg) return;
      list.push({ o: o, seg: seg });
    });
    list.sort(function (a, b) { return b.seg.idx - a.seg.idx; });
    list.forEach(function (it) { drawRivalCar(it.seg, it.o.color, it.seg.fog, it.o.lateral, it.o.car); });
  }

  function drawSprites(view) {
    if (quality === 'low') return;
    // sprite list for visible segments, far to near
    var visible = {};
    for (var i = 0; i < view.segments.length; i++) visible[view.segments[i].idx] = view.segments[i];
    var list = [];
    track.sprites.forEach(function (sp) {
      var seg = visible[sp.seg];
      if (seg) list.push({ sp: sp, seg: seg });
    });
    list.sort(function (a, b) { return b.seg.idx - a.seg.idx; });
    list.forEach(function (it) { drawSprite(it.sp, it.seg, view); });
  }

  function drawAtmosphere() {
    var pal = track.def.pal;
    if (track.def.time === 'rain' || track.def.time === 'storm') {
      ctx.strokeStyle = 'rgba(200,220,255,.28)';
      ctx.lineWidth = 1.4;
      for (var i = 0; i < 90; i++) {
        var x = (Math.random() * W + race.elapsed * 220) % W;
        var y = (Math.random() * H + race.elapsed * 800) % H;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 18); ctx.stroke();
      }
    }
    if (track.def.time === 'storm' && Math.random() < 0.004) {
      ctx.fillStyle = 'rgba(220,235,255,.4)';
      ctx.fillRect(0, 0, W, H);
    }
    // vignette
    var g = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.2, W / 2, H * 0.55, H * 0.95);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function render() {
    var view = prep();
    var speedPct = race.perf ? clamp(race.player.kmh / race.perf.topKmh, 0, 1.15) : 0;
    var surge = race.player.boosting > 0 ? 1.6 : speedPct > 0.85 ? 0.7 : 0;
    ctx.save();
    if (surge && quality !== 'low') {
      ctx.translate((Math.random() - 0.5) * surge, (Math.random() - 0.5) * surge * 0.7);
    }
    drawSky(view);
    drawRoad(view);
    drawSprites(view);
    drawOpponents(view);
    if (quality !== 'low') drawAtmosphere();
    drawPlayerCar();
    // start lights
    if (!race.started) {
      var t = 3 - Math.floor(race.countdown);
      ctx.fillStyle = 'rgba(6,8,14,.35)';
      ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < 3; i++) {
        var on = i < (3 - Math.ceil(race.countdown));
        ctx.beginPath();
        ctx.arc(W / 2 + (i - 1) * W * 0.09, H * 0.36, Math.min(28, H * 0.035), 0, Math.PI * 2);
        ctx.fillStyle = on ? '#ff4d3d' : 'rgba(255,255,255,.16)';
        ctx.fill();
      }
    }
    if (Math.abs(race.player.lateral) > 1) {
      ctx.fillStyle = 'rgba(232,163,61,.10)';
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
    }
    // dark ink plate: pulls the whole scene down, then lays paper grain over it
    ctx.fillStyle = 'rgba(4,5,8,.24)';
    ctx.fillRect(0, 0, W, H);
    if (grainPat && quality !== 'low') {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = grainPat;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function fmtTime(s) {
    if (s == null) return '--:--';
    var m = Math.floor(s / 60), sec = s % 60;
    return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(2);
  }

  function updateHud() {
    if (!hud['hud-speed']) return;
    var p = race.player, pr = race.perf;
    hud['hud-speed'].textContent = Math.round(p.kmh);
    hud['hud-gear'].textContent = p.kmh < 1 ? 'N' : String(clamp(Math.floor(p.kmh / Math.max(30, pr.topKmh / 6)) + 1, 1, 6));
    hud['hud-place'].textContent = race.place + '/' + (race.opponents.length + 1);
    hud['hud-lap'].textContent = Math.min(p.lap, race.laps) + '/' + race.laps;
    hud['hud-time'].textContent = fmtTime(race.started ? race.elapsed : 0);
    var pct = clamp(p.kmh / pr.topKmh, 0, 1);
    if (hud['hud-rpm']) hud['hud-rpm'].style.width = Math.round(pct * 100) + '%';
    if (hud['hud-speedbar']) hud['hud-speedbar'].style.width = Math.round(pct * 100) + '%';
    var pip = '';
    for (var i = 0; i < pr.nitroMax; i++) {
      pip += '<i class="' + (i < Math.ceil(p.nitro) ? 'on' : '') + '"></i>';
    }
    hud['hud-nitro'].innerHTML = pip;
    var prog = clamp((p.progress % track.lengthSegs) / track.lengthSegs, 0, 1);
    hud['hud-progress'] && (hud['hud-progress'].style.width = Math.round(prog * 100) + '%');
    if (hud.dots) {
      var dots = '';
      race.opponents.forEach(function (o) {
        var op = clamp((o.progress % track.lengthSegs) / track.lengthSegs, 0, 1);
        dots += '<b style="left:' + (op * 100) + '%;background:' + o.color + '"></b>';
      });
      hud.dots.innerHTML = dots;
    }
    if (hud['hud-count']) {
      if (!race.started) {
        var n = Math.ceil(race.countdown);
        hud['hud-count'].textContent = n > 3 ? '3' : n > 0 ? String(n) : 'GO';
        hud['hud-count'].classList.add('on');
      } else {
        hud['hud-count'].classList.remove('on');
      }
    }
    var msg = '';
    if (p.boosting > 0) msg = 'NITRO';
    else if (p.offroad) msg = 'OFF TRACK';
    else if (p.drift > 0.6) msg = 'DRIFT';
    else if (p.airborne) msg = 'AIR';
    if (hud['hud-msg']) {
      hud['hud-msg'].textContent = msg;
      hud['hud-msg'].classList.toggle('on', !!msg);
    }
  }

  function readInput() {
    var steer = 0;
    if (keys.ArrowLeft || keys.KeyA || input.left) steer -= 1;
    if (keys.ArrowRight || keys.KeyD || input.right) steer += 1;
    steer += touch.steer;
    var throttle = keys.ArrowUp || keys.KeyW || input.throttle || touch.throttle;
    var brake = keys.ArrowDown || keys.KeyS || input.brake || touch.brake;
    var boost = keys.Space || keys.ShiftLeft || input.boost || touch.boost;
    return {
      steer: clamp(steer, -1, 1),
      throttle: !!throttle,
      brake: !!brake,
      boost: !!boost
    };
  }

  var acc = 0;
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    acc += dt;
    var inp = readInput();
    var steps = 0;
    while (acc >= C.STEP && steps < 5) {
      var before = race.started;
      C.step(race, inp, C.STEP);
      acc -= C.STEP;
      steps++;
      if (!before && race.started) sound.beep(880, 0.18, 'square', 0.16);
      race.events.forEach(function (ev) {
        if (ev.type === 'wall') { sound.burst(0.22, 0.5); shake = 1; }
        if (ev.type === 'bump') { sound.burst(0.12, 0.3); shake = 0.6; }
        if (ev.type === 'jump') sound.beep(320, 0.16, 'triangle', 0.1);
        if (ev.type === 'lap') sound.beep(660, 0.12, 'square', 0.1);
      });
      race.events.length = 0;
    }
    wheelAngle += (inp.steer - wheelAngle) * Math.min(1, dt * 8);
    shake = Math.max(0, shake - dt * 4);
    if (race.started) sound.speed(race.player.kmh, race.perf.topKmh, race.player.boosting > 0);
    render();
    updateHud();
    if (race.finished && !finishedAt) {
      finishedAt = now;
      sound.stop();
      sound.beep(1046, 0.3, 'square', 0.14);
      setTimeout(function () { sound.beep(1318, 0.4, 'square', 0.14); }, 180);
      setTimeout(function () {
        sound.beep(1568, 0.5, 'square', 0.12);
        if (hooks.onFinish) hooks.onFinish(C.finishRace(race));
      }, 480);
    }
  }

  function bindKeys() {
    window.addEventListener('keydown', function (e) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
      keys[e.code] = true;
    });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    window.addEventListener('blur', function () { keys = {}; });
  }

  window.ApexEngine = {
    init: function (c, h) {
      canvas = c; ctx = canvas.getContext('2d');
      hooks = h || {};
      cacheHud();
      makeGrain();
      bindKeys();
      window.addEventListener('resize', function () { resize(); });
      if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe(canvas);
      resize();
    },
    start: function (r, opts) {
      race = r; track = r.track;
      running = true; finishedAt = 0; shake = 0; acc = 0; last = performance.now();
      quality = (opts && opts.quality) || 'high';
      sound.setOn(!(opts && opts.muted));
      sound.resume();
      resize();
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    stop: function () {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      sound.stop();
    },
    pause: function (v) { running = !v; if (!v) { last = performance.now(); raf = requestAnimationFrame(frame); } },
    sound: sound,
    setTouch: function (v) { touch = Object.assign(touch, v || {}); },
    setInput: function (v) { input = Object.assign(input, v || {}); },
    keys: function () { return keys; },
    resize: resize,
    race: function () { return race; }
  };
})();

/* ALI'S OFF-GRID — The Silly Rabbit Job · engine */
(function () {
  'use strict';

  var D = window.AOG_DATA, STORY = window.AOG_STORY;
  var DAYS = STORY.DAYS, CLUES = STORY.CLUES, ENDING = STORY.ENDING;
  var T = 40, COLS = 34, ROWS = 21, WW = COLS * T, WH = ROWS * T;
  var BASE = { c0: 22, c1: 32, r0: 4, r1: 16 };
  var HQ = { x: 1160, y: 350, c: 28, r: 8, w: 2, h: 2, maxHp: 100 };
  var CORRAL = { c0: 22, c1: 24, r0: 12, r1: 14, x0: 880, y0: 480, x1: 1000, y1: 600, cx: 940, cy: 540 };
  var DEPOSIT = { x: 1092, y: 426 };
  var POND = { x: 185, y: 630, rx: 172, ry: 98 }; /* far pond: a real walk from camp */
  var PACK_CAP = 55, FLASH_CD = 16, FLASH_RADIUS = 148, GUN = D.GUN;
  var SAVE_KEY = 'aog_save_v1', SET_KEY = 'aog_settings_v1';
  var BUILD_MAP = {};
  D.BUILD.forEach(function (b) { BUILD_MAP[b.id] = b; });

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function tkey(c, r) { return c + ',' + r; }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  var E = {};
  ['game','minimap','objective','objKick','objTitle','objGoals','objHint','banner','toasts','placeHint','placeHintTxt',
   'placeCancel','bossBar','bossFill','flashBtn','flashCd','shootBtn','shootCd','startBtn','tipLine','buildBar','phasePill','hudScrap',
   'hudPack','hudWater','hudBuffalo','hudCampers','hudHQ','hudHQBar','chipPack','chipBuffalo','chipHQ','chipScrap',
   'chipWater','chipCampers','notesBtn','notesBadge','soundBtn','menuBtn','title','btnContinue','btnNew','btnHow',
   'btnTitleNotes','titleNotesCount','btnTitleSound','dialogue','dlgInner','dlgPortrait','dlgName','dlgText','dlgImgWrap',
   'dlgImg','dlgNext','dlgSkip','dlgCount','dlgBox','tutorial','btnTutGo','howto','btnHowX','btnHowDone','notes',
   'btnNotesX','btnNotesDone','notesList','menu','btnMenuX','btnResume','btnMenuHow','btnMenuNotes','btnMenuSound',
   'btnMenuTitle','diffRow','diffBlurb','fail','failStats','btnRetry','btnFailTitle','ending','endKick','endTitle',
   'endSub','endBody','endStats','btnEndNext','btnEndAgain','btnEndTitle','stage'].forEach(function (id) { E[id] = $(id); });
  var cv = E.game, ctx = cv.getContext('2d');
  var mm = E.minimap, mctx = mm.getContext('2d');
  var BANNER = E.banner.querySelector('.bn-k'), BANNER_T = E.banner.querySelector('.bn-t'), BANNER_S = E.banner.querySelector('.bn-s');

  /* ---------------- settings ---------------- */
  var settings = { sound: true, diff: 'normal' };
  try {
    var sv = JSON.parse(localStorage.getItem(SET_KEY) || 'null');
    if (sv) { settings.sound = sv.sound !== false; if (D.DIFFS[sv.diff]) settings.diff = sv.diff; }
  } catch (err) {}
  function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (err) {} }

  /* ---------------- state ---------------- */
  var G = null;
  function freshRun() {
    var diff = D.DIFFS[settings.diff] || D.DIFFS.normal;
    return {
      mode: 'title', day: 1, diff: settings.diff,
      supplies: D.START.supplies + diff.startBonus, water: D.START.water, pack: 0, packCap: PACK_CAP, buffalo: 0,
      buildings: [], occ: new Map(), hq: { x: HQ.x, y: HQ.y, hp: D.START.hqHp, maxHp: D.START.hqHp },
      claimed: false, clues: [], stats: { kills: 0, hauled: 0, built: 0, nights: 0 }, completed: false, tutorialSeen: false,
      caches: [], wild: [], pens: [], followers: [], creeps: [], shots: [], tracers: [], particles: [], floats: [],
      ali: { x: 1062, y: 452, tx: null, ty: null, hp: 100, maxHp: 100, face: 1, walkT: 0, moving: false, down: 0, inv: 0, lastHurt: 99, flashCd: 0, shotCd: 0, gunKick: 0, muzzle: 0, stuck: 0 },
      bunny: { x: 1012, y: 470, hp: 160, maxHp: 160, down: 0, atkT: 0, swing: 0, face: 1, chatT: 10, say: '', sayT: 0, stuck: 0 },
      cam: { x: 1060, y: 450, scale: 1 }, buildSel: null, hover: null, nightAlpha: 0, flashVfx: 0, flashRed: 0, shake: 0,
      accS: 0, accW: 0, night: null, gridDirty: true, tick: 0, boss: null, uid: 1, warnedFull: 0,
      hoverTile: null, prepT: 0, fmUsed: false, grit: 0, combo: 0, comboT: 0, bestCombo: 0, weather: 'clear', abCd: {hammer:0,whistle:0,surge:0,repair:0}, surgeT:0, whistleT:0, upgrades:{dogs:0,towers:0,walls:0}, lastTs: 0, paused: false, modalOpen: 0, soundMode: 'off'
    };
  }
  G = freshRun();

  /* ---------------- audio (all generated in the browser) ---------------- */
  var Sound = {
    ctx: null, master: null, musicG: null, sfxG: null, muted: !settings.sound, mode: 'off', step: 0, nextT: 0, noiseBuf: null,
    init: function () {
      if (this.ctx) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.8; this.master.connect(this.ctx.destination);
        this.musicG = this.ctx.createGain(); this.musicG.gain.value = 0.55; this.musicG.connect(this.master);
        this.sfxG = this.ctx.createGain(); this.sfxG.gain.value = 0.8; this.sfxG.connect(this.master);
        var len = Math.floor(this.ctx.sampleRate * 1.2), buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf; this.nextT = this.ctx.currentTime + 0.1;
      } catch (err) { this.ctx = null; }
    },
    unlock: function () { this.init(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
    setMuted: function (m) {
      this.muted = !!m; settings.sound = !this.muted; saveSettings();
      if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.03);
      updateSoundUI();
    },
    setMode: function (mode) {
      if (this.mode === mode) return;
      this.mode = mode; this.step = 0;
      if (this.ctx) this.nextT = this.ctx.currentTime + 0.08;
    },
    tone: function (freq, dur, vol, type, when, slideTo, dest) {
      if (!this.ctx) return; when = when || this.ctx.currentTime;
      var o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, when);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), when + dur);
      g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), when + Math.min(0.035, dur * 0.3));
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(g); g.connect(dest || this.sfxG); o.start(when); o.stop(when + dur + 0.04);
    },
    noise: function (dur, vol, freq, type, when, dest) {
      if (!this.ctx || !this.noiseBuf) return; when = when || this.ctx.currentTime;
      var s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      s.buffer = this.noiseBuf; f.type = type || 'lowpass'; f.frequency.value = freq || 800; f.Q.value = 0.8;
      g.gain.setValueAtTime(Math.max(0.0002, vol), when); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      s.connect(f); f.connect(g); g.connect(dest || this.sfxG); s.start(when, Math.random() * 0.5); s.stop(when + dur + 0.03);
    },
    play: function (name) {
      if (!this.ctx || this.muted) return;
      var t = this.ctx.currentTime, self = this;
      switch (name) {
        case 'click': this.tone(600, 0.06, 0.07, 'triangle', t); break;
        case 'select': this.tone(520, 0.06, 0.08, 'triangle', t); this.tone(780, 0.08, 0.06, 'sine', t + 0.04); break;
        case 'open': this.tone(420, 0.09, 0.07, 'sine', t); this.tone(640, 0.12, 0.06, 'sine', t + 0.06); break;
        case 'nope': this.tone(180, 0.13, 0.1, 'square', t, 120); break;
        case 'hammer': this.noise(0.07, 0.2, 460, 'lowpass', t); this.tone(150, 0.1, 0.14, 'triangle', t, 95); break;
        case 'build': this.noise(0.08, 0.22, 500, 'lowpass', t); this.tone(160, 0.1, 0.15, 'triangle', t, 100); this.tone(880, 0.14, 0.06, 'sine', t + 0.1); this.tone(1174, 0.2, 0.05, 'sine', t + 0.16); break;
        case 'pickup': this.tone(660, 0.09, 0.08, 'sine', t); this.tone(880, 0.11, 0.07, 'sine', t + 0.06); break;
        case 'deposit': [523, 659, 784, 1046].forEach(function (f, i) { self.tone(f, 0.2, 0.08, 'triangle', t + i * 0.065); }); break;
        case 'goal': [523, 659, 784].forEach(function (f, i) { self.tone(f, 0.24, 0.09, 'triangle', t + i * 0.08); }); break;
        case 'reward': [659, 784, 988, 1319].forEach(function (f, i) { self.tone(f, 0.3, 0.08, 'triangle', t + i * 0.09); }); break;
        case 'moo': this.tone(118, 0.5, 0.16, 'triangle', t, 88); this.tone(176, 0.38, 0.06, 'sine', t, 132); this.tone(118, 0.34, 0.07, 'triangle', t + 0.42, 100); break;
        case 'bark': this.noise(0.07, 0.12, 950, 'bandpass', t); this.tone(230, 0.09, 0.12, 'sawtooth', t, 120); break;
        case 'bite': this.noise(0.06, 0.1, 1400, 'bandpass', t); this.tone(170, 0.07, 0.1, 'square', t, 90); break;
        case 'tower': this.tone(760, 0.08, 0.045, 'sine', t, 1040); break;
        case 'flash': this.noise(0.3, 0.22, 4200, 'highpass', t); this.tone(1500, 0.55, 0.09, 'sine', t, 900); this.tone(920, 0.45, 0.06, 'triangle', t + 0.03); break;
        case 'shotgun': this.noise(0.18, 0.3, 900, 'lowpass', t); this.noise(0.08, 0.2, 3600, 'highpass', t); this.tone(150, 0.14, 0.18, 'square', t, 55); this.tone(72, 0.26, 0.2, 'triangle', t, 36); break;
        case 'hurt': this.tone(120, 0.14, 0.15, 'square', t, 70); this.noise(0.08, 0.11, 620, 'lowpass', t); break;
        case 'creepdie': this.noise(0.1, 0.13, 1200, 'bandpass', t); this.tone(200, 0.2, 0.11, 'sawtooth', t, 75); break;
        case 'dogdown': this.tone(540, 0.12, 0.09, 'triangle', t, 320); this.tone(360, 0.2, 0.08, 'triangle', t + 0.1, 210); break;
        case 'wave': this.tone(130, 0.55, 0.15, 'sawtooth', t, 110); this.tone(98, 0.7, 0.13, 'sawtooth', t + 0.45, 82); break;
        case 'dawn': [392, 523, 659, 784].forEach(function (f, i) { self.tone(f, 0.5, 0.08, 'sine', t + i * 0.13); }); break;
        case 'boss': this.tone(64, 1.1, 0.2, 'sawtooth', t, 48); this.noise(0.9, 0.22, 190, 'lowpass', t); break;
        case 'roar': this.noise(0.5, 0.2, 260, 'lowpass', t); this.tone(92, 0.5, 0.16, 'sawtooth', t, 55); break;
        case 'win': [523, 659, 784, 1046, 1319].forEach(function (f, i) { self.tone(f, 0.55, 0.09, 'triangle', t + i * 0.13); }); break;
      }
    },
    mnote: function (m, t, dur, type, vol) { if (this.ctx) this.tone(mtof(m), dur, vol, type, t, null, this.musicG); },
    stepDur: function () { return this.mode === 'night' ? 0.36 : this.mode === 'prep' ? 0.33 : 0.42; },
    scheduleStep: function (t) {
      var s = this.step, self = this;
      if (this.mode === 'prep') {
        var pat = [62, 66, 69, 74, 69, 66, 64, 69, 62, 64, 66, 69, 74, 69, 66, 64];
        if (s % 2 === 0) this.mnote(pat[(s >> 1) % 16], t, 0.42, 'triangle', 0.085);
        if (s % 8 === 0) this.mnote(s % 16 === 0 ? 38 : 45, t, 1.0, 'sine', 0.16);
        if (s % 4 === 2) this.noise(0.035, 0.025, 3000, 'highpass', t, this.musicG);
      } else if (this.mode === 'night') {
        var npat = [62, 65, 69, 64, 62, 60, 62, 65, 69, 67, 65, 64, 62, 60, 57, 60];
        if (s % 2 === 0) this.mnote(npat[(s >> 1) % 16], t, 0.6, 'triangle', 0.07);
        if (s % 4 === 0) this.mnote(38, t, 0.42, 'sine', 0.18);
        if (s % 8 === 4) this.mnote(50, t, 0.75, 'triangle', 0.06);
      } else if (this.mode === 'title') {
        if (s % 8 === 0) {
          var ch = [[50, 57, 62, 65], [45, 52, 57, 60], [48, 55, 60, 64], [43, 50, 55, 59]][(s >> 3) % 4];
          ch.forEach(function (m, i) { self.mnote(m, t + i * 0.07, 2.6, 'sine', 0.06); });
        }
      }
    },
    tick: function () {
      if (!this.ctx) return;
      if (this.muted || this.mode === 'off') { this.nextT = this.ctx.currentTime + 0.1; return; }
      var now = this.ctx.currentTime; if (this.nextT < now - 0.15) this.nextT = now + 0.05;
      var guard = 0;
      while (this.nextT < now + 0.25 && guard++ < 8) { this.scheduleStep(this.nextT); this.step++; this.nextT += this.stepDur(); }
    }
  };

  /* ---------------- grid, collision, paths ---------------- */
  function isFence(c, r) {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return true;
    if (c === 21 && r >= 3 && r <= 17 && r !== 9 && r !== 10) return true;
    if (c === 33 && r >= 3 && r <= 17) return true;
    if (r === 3 && c >= 21 && c <= 33) return true;
    if (r === 17 && c >= 21 && c <= 33) return true;
    return false;
  }
  function isHqTile(c, r) { return c >= HQ.c && c < HQ.c + HQ.w && r >= HQ.r && r < HQ.r + HQ.h; }
  function isCorralTile(c, r) { return c >= CORRAL.c0 && c <= CORRAL.c1 && r >= CORRAL.r0 && r <= CORRAL.r1; }
  function isPondPixel(x, y) { var dx = (x - POND.x) / (POND.rx + 4), dy = (y - POND.y) / (POND.ry + 4); return dx * dx + dy * dy < 0.92; }
  function isPondTile(c, r) { return isPondPixel(c * T + 20, r * T + 20); }
  function isStaticBlock(c, r) {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return true;
    return isFence(c, r) || isHqTile(c, r) || isCorralTile(c, r) || isPondTile(c, r);
  }
  function isBuildableCell(c, r) { return c >= BASE.c0 && c <= BASE.c1 && r >= BASE.r0 && r <= BASE.r1 && !isStaticBlock(c, r) && !(c === 27 && r === 10); }
  function tileBlocked(c, r, allowBuildings) {
    if (isStaticBlock(c, r)) return true;
    if (!allowBuildings && G.occ.has(tkey(c, r))) return true;
    return false;
  }
  function collides(x, y, rad, allowBuildings) {
    if (x < rad || y < rad || x > WW - rad || y > WH - rad) return true;
    var pts = [[0, 0], [rad, 0], [-rad, 0], [0, rad], [0, -rad], [rad * 0.72, rad * 0.72], [-rad * 0.72, rad * 0.72], [rad * 0.72, -rad * 0.72], [-rad * 0.72, -rad * 0.72]];
    for (var i = 0; i < pts.length; i++) {
      var px = x + pts[i][0], py = y + pts[i][1];
      if (tileBlocked(Math.floor(px / T), Math.floor(py / T), allowBuildings) || isPondPixel(px, py)) return true;
    }
    return false;
  }
  function moveCircle(e, dx, dy, rad, allowBuildings) {
    var ox = e.x, oy = e.y;
    if (!collides(e.x + dx, e.y, rad, allowBuildings)) e.x += dx;
    if (!collides(e.x, e.y + dy, rad, allowBuildings)) e.y += dy;
    return Math.abs(e.x - ox) + Math.abs(e.y - oy);
  }
  function isHqAdj(c, r) {
    return c >= HQ.c - 1 && c <= HQ.c + HQ.w && r >= HQ.r - 1 && r <= HQ.r + HQ.h && !isHqTile(c, r);
  }
  function freeSpotNear(x, y, r) {
    if (!collides(x, y, r, false)) return { x: x, y: y };
    for (var rad = 6; rad <= 48; rad += 6) {
      for (var a = 0; a < 12; a++) {
        var ang = a * Math.PI / 6, px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
        if (px < 18 || py < 18 || px > WW - 18 || py > WH - 18) continue;
        if (!collides(px, py, r, false)) return { x: px, y: py };
      }
    }
    return null;
  }
  function bfsPath(sc, sr, allowBuildings) {
    if (sc < 0 || sr < 0 || sc >= COLS || sr >= ROWS) return null;
    if (isHqAdj(sc, sr)) return [];
    var prev = new Int32Array(COLS * ROWS); prev.fill(-2);
    var start = sr * COLS + sc; prev[start] = -1;
    var q = [start], qi = 0, found = -1;
    while (qi < q.length && found < 0) {
      var cur = q[qi++], c = cur % COLS, r = (cur / COLS) | 0;
      var nb = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]];
      for (var k = 0; k < 4; k++) {
        var nc = nb[k][0], nr = nb[k][1];
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        var ni = nr * COLS + nc; if (prev[ni] !== -2) continue;
        if (tileBlocked(nc, nr, allowBuildings)) continue;
        prev[ni] = cur;
        if (isHqAdj(nc, nr)) { found = ni; break; }
        q.push(ni);
      }
    }
    if (found < 0) return null;
    var path = [], cur2 = found;
    while (cur2 !== -1 && cur2 !== start) { path.push({ c: cur2 % COLS, r: (cur2 / COLS) | 0 }); cur2 = prev[cur2]; }
    path.reverse();
    return path;
  }

  function findGridPath(sc, sr, tc, tr, allowBuildings) {
    if (sc < 0 || sr < 0 || sc >= COLS || sr >= ROWS || tc < 0 || tr < 0 || tc >= COLS || tr >= ROWS) return null;
    if (tileBlocked(sc, sr, allowBuildings) || tileBlocked(tc, tr, allowBuildings)) return null;
    if (sc === tc && sr === tr) return [];
    var prev = new Int32Array(COLS * ROWS); prev.fill(-2);
    var start = sr * COLS + sc, goal = tr * COLS + tc; prev[start] = -1;
    var q = [start], qi = 0;
    while (qi < q.length) {
      var cur = q[qi++], c = cur % COLS, r = (cur / COLS) | 0;
      var nb = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]];
      for (var k = 0; k < 4; k++) {
        var nc = nb[k][0], nr = nb[k][1]; if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        var ni = nr * COLS + nc; if (prev[ni] !== -2) continue;
        if (tileBlocked(nc, nr, allowBuildings)) continue;
        prev[ni] = cur; if (ni === goal) { qi = q.length; break; } q.push(ni);
      }
    }
    if (prev[goal] === -2) return null;
    var path = [], cur2 = goal;
    while (cur2 !== -1 && cur2 !== start) { path.push({ c: cur2 % COLS, r: (cur2 / COLS) | 0 }); cur2 = prev[cur2]; }
    path.reverse(); return path;
  }

  /* ---------------- free spots ---------------- */
  function canStand(x, y, r) { return !collides(x, y, r || 10, true); }
  function snapSpot(x, y, r) {
    if (canStand(x, y, r)) return { x: x, y: y };
    for (var rad = 22; rad <= 140; rad += 18) {
      for (var a = 0; a < 12; a++) {
        var ang = a * Math.PI / 6, px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
        if (canStand(px, py, r)) return { x: px, y: py };
      }
    }
    return { x: x, y: y };
  }
  function anyCreepNear(x, y, rad) {
    for (var i = 0; i < G.creeps.length; i++) { var e = G.creeps[i]; if (!e.dead && Math.hypot(e.x - x, e.y - y) < rad) return true; }
    return false;
  }

  /* ---------------- world objects ---------------- */
  var CACHE_SPOTS = [[792, 462], [688, 250], [506, 204], [360, 346], [432, 492], [142, 348], [630, 652], [764, 172]];
  var BUFF_SPOTS = [[405, 505], [360, 690], [120, 485], [78, 762], [455, 620], [250, 778]];
  function spawnCaches() {
    G.caches = [];
    var R = rng(9000 + G.day * 131);
    for (var i = 0; i < CACHE_SPOTS.length; i++) {
      var sp = CACHE_SPOTS[i], x = sp[0] + (R() * 2 - 1) * 20, y = sp[1] + (R() * 2 - 1) * 16;
      var p = snapSpot(x, y, 12);
      G.caches.push({ x: p.x, y: p.y, amt: 10 + Math.floor(G.day * 0.7) + (i % 3), seed: i });
    }
  }
  function makeWild(x, y, seed) {
    return { x: x, y: y, hx: x, hy: y, tx: x, ty: y, wait: 0.4 + Math.random() * 2, dir: 1, calm: 0, walkT: 0, moving: false, seed: seed || 0 };
  }
  function spawnWildBuffalo() {
    G.wild = []; G.followers = [];
    var R = rng(4000 + G.day * 97), idxs = [0, 1, 2, 3, 4, 5];
    for (var i = idxs.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), tmp = idxs[i]; idxs[i] = idxs[j]; idxs[j] = tmp; }
    for (var k = 0; k < 3; k++) {
      var sp = BUFF_SPOTS[idxs[k]], x = sp[0] + (R() * 2 - 1) * 14, y = sp[1] + (R() * 2 - 1) * 10, p = snapSpot(x, y, 14);
      G.wild.push(makeWild(p.x, p.y, k));
    }
  }
  function makePen() {
    var x = lerp(904, 976, Math.random()), y = lerp(506, 584, Math.random());
    return { x: x, y: y, hx: x, hy: y, tx: x, ty: y, wait: Math.random() * 2, dir: 1, calm: 0, walkT: 0, moving: false, seed: 0 };
  }
  function syncPens() {
    while (G.pens.length < G.buffalo) G.pens.push(makePen());
    while (G.pens.length > G.buffalo) G.pens.pop();
  }
  function countType(type) { var n = 0; for (var i = 0; i < G.buildings.length; i++) if (G.buildings[i].type === type) n++; return n; }
  function capBuffalo() { return D.START.buffaloCap + 3 * countType('trough'); }
  function goalCount(type) {
    if (type === 'campers') return countType('camper');
    if (type === 'dogs') return countType('dog');
    if (type === 'lanterns') return countType('lantern');
    if (type === 'troughs') return countType('trough');
    if (type === 'buffalo') return G.buffalo;
    return 0;
  }
  function goalsMet(day) {
    var goals = DAYS[day - 1].goals;
    for (var i = 0; i < goals.length; i++) if (goalCount(goals[i].type) < goals[i].n) return false;
    return true;
  }
  function nearTrough(x, y, rad) {
    for (var i = 0; i < G.buildings.length; i++) { var b = G.buildings[i]; if (b.type === 'trough' && Math.hypot(b.x - x, b.y - y) <= rad) return true; }
    return false;
  }
  function markCreepsRepath() { for (var i = 0; i < G.creeps.length; i++) G.creeps[i].repath = true; }
  function spawnDog(b) {
    b.dogName = pick(['Biscuit', 'Duchess', 'Tank', 'Pickles', 'Rusty', 'Mabel', 'Goose', 'Pepper']);
    b.dog = { x: b.x, y: b.y + 16, hp: 55, maxHp: 55, tx: b.x + 14, ty: b.y + 18, wait: 0.5, atkT: 0, rest: 0, face: 1, walkT: 0, moving: false, target: null, name: b.dogName };
  }
  function createBuilding(type, c, r, hp, silent) {
    var def = BUILD_MAP[type]; if (!def) return null;
    var key = tkey(c, r);
    if (G.occ.has(key) || !isBuildableCell(c, r)) return null;
    var b = { type: type, def: def, c: c, r: r, x: c * T + 20, y: r * T + 20, hp: hp == null ? def.hp : hp, maxHp: def.hp, cd: 0.2 + Math.random() * 0.3, incT: 0.4 + Math.random() * 2, id: G.uid++, flash: 0, dog: null, dogName: '' };
    G.occ.set(key, b); G.buildings.push(b);
    if (type === 'dog') spawnDog(b);
    markCreepsRepath();
    if (!silent) G.stats.built++;
    return b;
  }
  function removeBuilding(b) {
    var key = tkey(b.c, b.r); if (G.occ.get(key) === b) G.occ.delete(key);
    var i = G.buildings.indexOf(b); if (i >= 0) G.buildings.splice(i, 1);
    markCreepsRepath();
  }

  /* ---------------- canvas + background world ---------------- */
  var cw = 0, ch = 0, dpr = 1, BG = null, BGS = 1.25, anim = 0;
  var TAU = Math.PI * 2;
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function ell(c, x, y, rx, ry, fill, stroke, lw) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
  }
  function seg(c, x1, y1, x2, y2, col, lw, cap) {
    c.strokeStyle = col; c.lineWidth = lw || 2; c.lineCap = cap || 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function resizeCanvas() {
    var r = E.stage.getBoundingClientRect(); cw = Math.max(120, r.width); ch = Math.max(120, r.height); dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  }
  function drawPond(c) {
    c.save(); c.translate(POND.x, POND.y);
    ell(c, 0, 0, POND.rx + 18, POND.ry + 15, '#75694a'); ell(c, 0, 1, POND.rx + 9, POND.ry + 8, '#63583e');
    var g = c.createLinearGradient(-POND.rx, -POND.ry, POND.rx, POND.ry); g.addColorStop(0, '#3f9c94'); g.addColorStop(0.45, '#1f6e74'); g.addColorStop(1, '#0f3f50');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, POND.rx, POND.ry, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(6,26,40,.28)'; c.beginPath(); c.ellipse(18, 30, POND.rx * 0.72, POND.ry * 0.46, 0.06, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(190,244,232,.3)'; c.lineWidth = 3; c.beginPath(); c.ellipse(-24, -30, POND.rx * 0.6, POND.ry * 0.38, -0.1, 3.4, 5.9); c.stroke();
    c.strokeStyle = 'rgba(190,244,232,.18)'; c.lineWidth = 2; c.beginPath(); c.ellipse(42, 20, POND.rx * 0.5, POND.ry * 0.3, 0.05, 0.1, 2.6); c.stroke();
    c.strokeStyle = 'rgba(210,250,240,.2)'; c.lineWidth = 2; c.beginPath(); c.ellipse(-48, 0, POND.rx * 0.34, POND.ry * 0.2, -0.15, 3.5, 5.8); c.stroke();
    var pads = [[-110, -20, 13], [-78, 42, 10], [88, 50, 15], [128, 10, 11], [38, -40, 9], [-16, 72, 12]];
    pads.forEach(function (p, i) {
      var e = i === 2 ? '#4f8a48' : '#3e7d48'; c.fillStyle = e; c.strokeStyle = '#173b24'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(p[0], p[1], p[2], p[2] * 0.62, 0.1, 0.3, TAU - 0.2); c.lineTo(p[0], p[1]); c.closePath(); c.fill(); c.stroke();
      if (i === 0 || i === 2) { c.fillStyle = '#f6e3b4'; c.beginPath(); c.arc(p[0] + 3, p[1] - 2, 2.4, 0, TAU); c.fill(); }
    });
    var reeds = [[-164, -38], [-152, -8], [-128, -78], [-58, -94], [48, -96], [136, -72], [176, -18], [160, 66], [96, 94], [-52, 98], [-138, 58]];
    reeds.forEach(function (p, i) {
      c.strokeStyle = '#3d5a2a'; c.lineWidth = 2; for (var k = 0; k < 3; k++) { var dx = (k - 1) * 4; c.beginPath(); c.moveTo(p[0] + dx, p[1] + 6); c.quadraticCurveTo(p[0] + dx - 2, p[1] - 10, p[0] + dx + (k - 1) * 3, p[1] - 24 - (i % 3) * 4); c.stroke(); }
      c.fillStyle = '#6a4525'; c.beginPath(); c.ellipse(p[0], p[1] - 27, 2.3, 6, 0.1, 0, TAU); c.fill();
    });
    c.restore();
  }
  function drawPine(c, x, y, s, R) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = 'rgba(8,18,14,.32)'; c.beginPath(); c.ellipse(6, 2, 27, 10, 0, 0, TAU); c.fill();
    c.fillStyle = '#5d3c22'; c.strokeStyle = '#24160b'; c.lineWidth = 2; rr(c, -5, -18, 10, 22, 2); c.fill(); c.stroke();
    var layers = [[0, -8, 31, 34, '#143724'], [0, -35, 26, 32, '#1c4530'], [0, -60, 20, 30, '#25543a'], [0, -84, 13, 25, '#2e6243']];
    layers.forEach(function (L, i) {
      c.fillStyle = L[4]; c.strokeStyle = '#102a1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, L[1] - L[3]);
      c.lineTo(L[2], L[1] - 2); c.lineTo(L[2] * 0.45, L[1] - 5); c.lineTo(L[2] * 0.75, L[1] + 6); c.lineTo(0, L[1] + 2); c.lineTo(-L[2] * 0.75, L[1] + 6); c.lineTo(-L[2] * 0.45, L[1] - 5); c.lineTo(-L[2], L[1] - 2); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(140,200,140,.16)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-L[2] * 0.55, L[1] - 3); c.lineTo(-L[2] * 0.2, L[1] - L[3] * 0.7); c.stroke();
    });
    c.restore();
  }
  function drawPost(c, x, y) {
    c.fillStyle = 'rgba(8,16,12,.28)'; c.beginPath(); c.ellipse(x + 3, y + 9, 7, 3.4, 0, 0, TAU); c.fill();
    c.fillStyle = '#7b4c29'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 2; rr(c, x - 4.2, y - 11, 8.4, 21, 2.2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,216,150,.22)'; rr(c, x - 3, y - 9.5, 2.2, 16, 1); c.fill();
  }
  function fenceRun(c, x1, y1, x2, y2, bulbs) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    [-5, 5].forEach(function (off) {
      seg(c, x1 + nx * off, y1 + ny * off, x2 + nx * off, y2 + ny * off, '#2b1a0c', 6.8);
      seg(c, x1 + nx * off, y1 + ny * off, x2 + nx * off, y2 + ny * off, '#9d6a3d', 3.8);
      seg(c, x1 + nx * (off - 1.2), y1 + ny * (off - 1.2), x2 + nx * (off - 1.2), y2 + ny * (off - 1.2), 'rgba(255,220,160,.2)', 1.1);
    });
    var n = Math.max(1, Math.round(len / 38));
    if (bulbs) {
      c.strokeStyle = 'rgba(30,20,10,.75)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x1, y1 - 11);
      for (var b = 0; b < n; b++) { var mx = x1 + (b + 0.5) * dx / n, my = y1 + (b + 0.5) * dy / n - 5; c.quadraticCurveTo(mx, my + 5, x1 + (b + 1) * dx / n, y1 + (b + 1) * dy / n - 11); }
      c.stroke();
    }
    for (var i = 0; i <= n; i++) drawPost(c, x1 + dx * i / n, y1 + dy * i / n);
    if (bulbs) {
      for (var k = 0; k < n; k++) {
        var bx = x1 + (k + 0.5) * dx / n, by = y1 + (k + 0.5) * dy / n - 1;
        ell(c, bx, by, 3, 4.2, '#ffd98a', '#6b431f', 1.2); c.fillStyle = 'rgba(255,244,200,.7)'; c.beginPath(); c.arc(bx - 0.8, by - 1.2, 1.1, 0, TAU); c.fill();
      }
    }
  }
  function drawGateSign(c) {
    /* Painted-over chunk of concrete at the foot of the gate sign. It has been holding up the gate all along. */
    c.fillStyle = 'rgba(8,16,12,.32)'; c.beginPath(); c.ellipse(864, 366, 19, 7, 0, 0, TAU); c.fill();
    rr(c, 846, 342, 31, 24, 4); c.fillStyle = '#6c8f8a'; c.fill(); c.strokeStyle = '#22302e'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#8b9794'; c.beginPath(); c.moveTo(846, 356) ; c.lineTo(852, 344); c.lineTo(860, 344); c.lineTo(853, 363); c.closePath(); c.fill();
    c.fillStyle = 'rgba(123,224,210,.55)'; c.beginPath(); c.moveTo(867, 352); c.lineTo(860, 347); c.lineTo(860, 357); c.closePath(); c.fill(); c.beginPath(); c.moveTo(867, 352); c.lineTo(874, 347); c.lineTo(874, 357); c.closePath(); c.fill();
    c.fillStyle = '#8a5a33'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 2.2; rr(c, 855, 302, 10, 58, 2); c.fill(); c.stroke();
    c.fillStyle = '#f3dfb0'; c.strokeStyle = '#5d3a18'; c.lineWidth = 2.6; rr(c, 826, 286, 68, 30, 4); c.fill(); c.stroke();
    c.fillStyle = '#3a2512'; c.font = '700 14px Rye, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText("ALI'S", 860, 302);
    c.fillStyle = '#5d3a18'; c.beginPath(); c.arc(832, 291, 1.8, 0, TAU); c.arc(888, 291, 1.8, 0, TAU); c.arc(832, 311, 1.8, 0, TAU); c.arc(888, 311, 1.8, 0, TAU); c.fill();
    c.strokeStyle = '#5a3a1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(852, 286); c.lineTo(868, 286); c.stroke();
    c.fillStyle = '#ffd98a'; c.strokeStyle = '#5d3a18'; c.lineWidth = 1.4; c.beginPath(); c.arc(860, 279, 5, 0, TAU); c.fill(); c.stroke();
  }
  function buildBackground() {
    if (BG) return;
    BG = document.createElement('canvas'); BG.width = Math.round(WW * BGS); BG.height = Math.round(WH * BGS);
    var c = BG.getContext('2d'); c.scale(BGS, BGS); c.lineJoin = 'round'; c.lineCap = 'round';
    var R = rng(20261220), i, x, y;
    var g = c.createLinearGradient(0, 0, WW, WH); g.addColorStop(0, '#747b4f'); g.addColorStop(0.45, '#586b45'); g.addColorStop(1, '#3b543c'); c.fillStyle = g; c.fillRect(0, 0, WW, WH);
    for (i = 0; i < 70; i++) {
      var cols = ['rgba(150,140,80,.12)', 'rgba(28,68,46,.17)', 'rgba(180,150,85,.08)', 'rgba(35,80,64,.12)'], cc = cols[i % 4];
      c.fillStyle = cc; c.beginPath(); c.ellipse(R() * WW, R() * WH, 70 + R() * 180, 45 + R() * 110, R() * TAU, 0, TAU); c.fill();
    }
    for (i = 0; i < 1250; i++) {
      x = R() * WW; y = R() * WH; c.strokeStyle = 'rgba(' + (i % 3 === 0 ? '210,214,140' : '32,64,38') + ',' + (0.14 + R() * 0.2).toFixed(2) + ')'; c.lineWidth = 1.1; c.beginPath();
      for (var b = 0; b < 3; b++) { c.moveTo(x + b * 2.2 - 2, y); c.lineTo(x + b * 3.4 - 2 + (b - 1) * 1.8, y - 4 - R() * 3.5); } c.stroke();
    }
    for (i = 0; i < 75; i++) { x = R() * WW; y = R() * WH; c.fillStyle = ['#f4e1b1', '#f2c768', '#8ed4c8', '#f0a478'][i % 4]; c.beginPath(); c.arc(x, y, 1.4 + R() * 1.5, 0, TAU); c.fill(); }

    /* base pad */
    c.fillStyle = 'rgba(154,131,92,.93)'; rr(c, 846, 118, 494, 588, 22); c.fill();
    c.fillStyle = 'rgba(180,155,112,.35)'; rr(c, 878, 156, 418, 512, 16); c.fill();
    c.fillStyle = 'rgba(96,76,48,.2)'; rr(c, 1086, 396, 164, 38, 14); c.fill();
    c.save(); c.beginPath(); c.rect(BASE.c0 * T, BASE.r0 * T, (BASE.c1 - BASE.c0 + 1) * T, (BASE.r1 - BASE.r0 + 1) * T); c.clip();
    c.strokeStyle = 'rgba(60,45,26,.13)'; c.lineWidth = 1.2;
    for (var gc = BASE.c0; gc <= BASE.c1 + 1; gc++) { c.beginPath(); c.moveTo(gc * T, BASE.r0 * T); c.lineTo(gc * T, (BASE.r1 + 1) * T); c.stroke(); }
    for (var gr = BASE.r0; gr <= BASE.r1 + 1; gr++) { c.beginPath(); c.moveTo(BASE.c0 * T, gr * T); c.lineTo((BASE.c1 + 1) * T, gr * T); c.stroke(); }
    c.restore();
    for (i = 0; i < 110; i++) { x = 866 + R() * 466; y = 140 + R() * 558; c.strokeStyle = 'rgba(244,214,148,.22)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 7 + R() * 9, y + R() * 4 - 2); c.stroke(); }

    /* road to the gate */
    c.lineCap = 'round';
    c.strokeStyle = '#6c5434'; c.lineWidth = 68; c.beginPath(); c.moveTo(-30, 388); c.bezierCurveTo(230, 360, 520, 434, 880, 402); c.stroke();
    c.strokeStyle = '#a78759'; c.lineWidth = 58; c.beginPath(); c.moveTo(-30, 388); c.bezierCurveTo(230, 360, 520, 434, 880, 402); c.stroke();
    c.strokeStyle = 'rgba(214,184,130,.35)'; c.lineWidth = 36; c.beginPath(); c.moveTo(-30, 384); c.bezierCurveTo(230, 356, 520, 430, 880, 398); c.stroke();
    c.setLineDash([13, 18]); c.strokeStyle = 'rgba(86,64,38,.5)'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-30, 380); c.bezierCurveTo(230, 354, 520, 426, 880, 394); c.stroke(); c.beginPath(); c.moveTo(-30, 398); c.bezierCurveTo(230, 370, 520, 442, 880, 410); c.stroke(); c.setLineDash([]);
    for (i = 0; i < 34; i++) { var rx = 30 + R() * 800, ry = 385 + Math.sin(rx / 130) * 12 + (R() * 2 - 1) * 24; c.fillStyle = ['#8c7b60', '#6f6048', '#c4ad7e'][i % 3]; c.beginPath(); c.ellipse(rx, ry, 2 + R() * 3, 1.4 + R() * 2, R() * 3, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(116,92,58,.9)'; c.lineWidth = 40; c.beginPath(); c.moveTo(862, 402); c.bezierCurveTo(930, 418, 1010, 430, 1092, 426); c.stroke();
    c.strokeStyle = 'rgba(190,162,116,.55)'; c.lineWidth = 28; c.beginPath(); c.moveTo(862, 402); c.bezierCurveTo(930, 418, 1010, 430, 1092, 426); c.stroke();
    c.strokeStyle = 'rgba(116,92,58,.85)'; c.lineWidth = 26; c.beginPath(); c.moveTo(876, 406); c.bezierCurveTo(934, 444, 986, 498, 1010, 544); c.stroke();
    c.strokeStyle = 'rgba(186,158,112,.5)'; c.lineWidth = 16; c.beginPath(); c.moveTo(876, 406); c.bezierCurveTo(934, 444, 986, 498, 1010, 544); c.stroke();
    for (i = 0; i < 12; i++) { var t = i / 11; var sx = lerp(884, 1078, t), sy = lerp(404, 427, t) + (i % 2 ? 9 : -7); c.fillStyle = 'rgba(207,190,158,.6)'; c.beginPath(); c.ellipse(sx, sy, 7, 3.4, 0.1, 0, TAU); c.fill(); }

    drawPond(c);

    /* corral floor + picket back */
    c.fillStyle = 'rgba(139,121,84,.96)'; rr(c, 880, 480, 120, 120, 10); c.fill();
    c.fillStyle = 'rgba(180,157,110,.55)'; rr(c, 888, 488, 104, 104, 9); c.fill();
    for (i = 0; i < 34; i++) { x = 892 + R() * 92; y = 496 + R() * 92; c.strokeStyle = 'rgba(240,216,150,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 + R() * 7, y + R() * 4 - 2); c.stroke(); }
    c.fillStyle = '#b9c0b7'; c.strokeStyle = '#2c3532'; c.lineWidth = 2; rr(c, 956, 486, 30, 14, 4); c.fill(); c.stroke(); c.fillStyle = '#3c918c'; rr(c, 959, 487, 24, 4, 2); c.fill();
    fenceRun(c, 884, 484, 996, 484, false);
    fenceRun(c, 884, 492, 884, 532, false); fenceRun(c, 996, 492, 996, 532, false);

    /* perimeter fence + gate + sign */
    fenceRun(c, 856, 140, 1340, 140, true);
    fenceRun(c, 856, 700, 1340, 700, false);
    fenceRun(c, 1340, 134, 1340, 706, false);
    fenceRun(c, 860, 128, 860, 350, false);
    fenceRun(c, 860, 450, 860, 706, false);
    drawGateSign(c);
    /* gate posts */
    c.fillStyle = '#6b4224'; c.strokeStyle = '#24150a'; c.lineWidth = 2.5; rr(c, 850, 358, 20, 96, 4); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,215,150,.18)'; rr(c, 853, 362, 5, 88, 2); c.fill();
    c.fillStyle = '#ffd98a'; c.strokeStyle = '#5d3a18'; c.lineWidth = 1.6; c.beginPath(); c.arc(860, 452, 6, 0, TAU); c.fill(); c.stroke();

    /* pines around the wild edges */
    for (i = 0; i < 21; i++) { x = 22 + i * 39 + R() * 14; y = 62 + R() * 42 - (i % 3) * 5; drawPine(c, x, y, 0.58 + R() * 0.34, R); }
    for (i = 0; i < 15; i++) { x = 16 + i * 37 + R() * 12; if (x > 534 && x < 690) continue; y = 800 + R() * 28 - (i % 2) * 14; drawPine(c, x, y, 0.72 + R() * 0.36, R); }
    for (i = 0; i < 6; i++) { x = 8 + R() * 26; y = 148 + i * 33 + R() * 12; if (y > 348 && y < 468) continue; drawPine(c, x, y, 0.55 + R() * 0.3, R); }
    for (i = 0; i < 5; i++) { drawPine(c, 500 + i * 68 + R() * 22, 108 + R() * 14, 0.42 + R() * 0.22, R); }

    /* rocks + bushes in the wilds */
    [[606, 122, 18, 11], [744, 362, 15, 10], [96, 486, 20, 12], [526, 742, 16, 10], [720, 610, 12, 8], [252, 238, 15, 9]].forEach(function (p) {
      c.fillStyle = 'rgba(8,16,12,.3)'; c.beginPath(); c.ellipse(p[0] + 4, p[1] + 5, p[2] + 2, p[3] + 1, 0, 0, TAU); c.fill();
      c.fillStyle = '#7e8178'; c.strokeStyle = '#2c302b'; c.lineWidth = 2; c.beginPath(); c.ellipse(p[0], p[1], p[2], p[3], -0.15, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = 'rgba(230,230,215,.22)'; c.beginPath(); c.ellipse(p[0] - 4, p[1] - 3, p[2] * 0.48, p[3] * 0.4, -0.2, 0, TAU); c.fill();
    });
    [[460, 268, 1.0], [622, 416, 0.86], [312, 744, 1.0], [706, 334, 0.8], [84, 706, 0.82], [770, 550, 0.8], [598, 520, 0.7]].forEach(function (p) {
      c.fillStyle = 'rgba(8,18,12,.28)'; c.beginPath(); c.ellipse(p[0] + 5, p[1] + 6, 22 * p[2], 8 * p[2], 0, 0, TAU); c.fill();
      [[-10, 0, 15, 11, '#28543a'], [8, 1, 14, 10, '#1f4933'], [0, -7, 14, 11, '#326344']].forEach(function (l) { ell(c, p[0] + l[0] * p[2], p[1] + l[1] * p[2], l[2] * p[2], l[3] * p[2], l[4], '#133020', 1.8); });
    });
  }
  function drawCorralFront(c) {
    fenceRun(c, 884, 544, 884, 598, false); fenceRun(c, 996, 544, 996, 598, false); fenceRun(c, 884, 598, 996, 598, false);
  }

  /* ---------------- building and prop art ---------------- */
  function drawHQ(c) {
    c.save(); c.translate(G.hq.x, G.hq.y + 18);
    ell(c, 8, 34, 68, 17, 'rgba(6,14,10,.32)');
    /* porch steps + pallet */
    c.fillStyle = '#7b5a38'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 2.2; rr(c, -64, 22, 128, 15, 4); c.fill(); c.stroke();
    c.fillStyle = '#a27a4c'; rr(c, -58, 24, 116, 5, 2); c.fill();
    for (var i = 0; i < 7; i++) seg(c, -50 + i * 16, 25, -48 + i * 16, 37, 'rgba(60,38,18,.45)', 1.4);
    /* awning */
    c.fillStyle = '#f1ddb4'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 2.2; rr(c, -55, -69, 110, 14, 5); c.fill(); c.stroke();
    for (var s = 0; s < 8; s++) { c.fillStyle = s % 2 ? '#cf5b30' : '#f1ddb4'; c.beginPath(); c.moveTo(-53 + s * 13, -67); c.lineTo(-53 + s * 13 + 7, -67); c.lineTo(-51 + s * 13 + 7, -56); c.lineTo(-51 + s * 13 + 1, -56); c.closePath(); c.fill(); }
    seg(c, -53, -56, -55, -38, '#5d3c1d', 2.2); seg(c, 53, -56, 55, -38, '#5d3c1d', 2.2);
    /* chimney */
    c.fillStyle = '#9da6a1'; c.strokeStyle = '#26312e'; c.lineWidth = 2; rr(c, -47, -84, 9, 24, 2); c.fill(); c.stroke(); c.fillStyle = '#6f7a75'; rr(c, -50, -88, 15, 6, 2); c.fill(); c.stroke();
    /* roof */
    c.fillStyle = '#bcb198'; c.strokeStyle = '#2b2115'; c.lineWidth = 2.6; rr(c, -60, -62, 120, 15, 7); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,245,220,.28)'; rr(c, -54, -60, 104, 4, 2); c.fill();
    /* body */
    var body = c.createLinearGradient(0, -52, 0, 22); body.addColorStop(0, '#f0e4c8'); body.addColorStop(0.6, '#dfd0ae'); body.addColorStop(1, '#b9a883');
    c.fillStyle = body; c.strokeStyle = '#2b2115'; c.lineWidth = 2.8; rr(c, -59, -50, 118, 72, 13); c.fill(); c.stroke();
    /* stripes */
    c.save(); rr(c, -58, -50, 116, 71, 12); c.clip(); c.fillStyle = '#2c8c85'; c.fillRect(-60, -25, 120, 10); c.fillStyle = '#c9582c'; c.fillRect(-60, -15, 120, 3.4); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-60, -48, 120, 6); c.restore();
    /* solar panel on roof */
    c.fillStyle = '#244d76'; c.strokeStyle = '#13253a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(10, -66); c.lineTo(48, -72); c.lineTo(54, -60); c.lineTo(16, -54); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(170,220,255,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(24, -67); c.lineTo(29, -55); c.moveTo(36, -69); c.lineTo(42, -57); c.moveTo(16, -62); c.lineTo(51, -67); c.stroke();
    /* windows */
    [[-48, -43, 27, 21], [17, -43, 25, 21]].forEach(function (w) {
      c.fillStyle = '#ffd88b'; c.strokeStyle = '#4b3620'; c.lineWidth = 2.4; rr(c, w[0], w[1], w[2], w[3], 4); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(90,60,28,.7)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(w[0] + w[2] / 2, w[1]); c.lineTo(w[0] + w[2] / 2, w[1] + w[3]); c.moveTo(w[0], w[1] + w[3] / 2); c.lineTo(w[0] + w[2], w[1] + w[3] / 2); c.stroke();
      c.fillStyle = 'rgba(255,255,235,.55)'; c.beginPath(); c.moveTo(w[0] + 3, w[1] + 3); c.lineTo(w[0] + 10, w[1] + 3); c.lineTo(w[0] + 3, w[1] + 11); c.closePath(); c.fill();
    });
    /* door */
    c.fillStyle = '#d6c7a4'; c.strokeStyle = '#3d2a16'; c.lineWidth = 2.4; rr(c, -9, -45, 20, 58, 4); c.fill(); c.stroke();
    c.fillStyle = '#ffd88b'; c.strokeStyle = '#4b3620'; c.lineWidth = 1.8; rr(c, -5, -39, 12, 15, 2); c.fill(); c.stroke();
    c.fillStyle = '#e8b547'; c.beginPath(); c.arc(6, -13, 2, 0, TAU); c.fill();
    c.fillStyle = '#f4e0ba'; c.strokeStyle = '#6b4526'; c.lineWidth = 1.4; rr(c, -14, -57, 30, 10, 3); c.fill(); c.stroke(); c.fillStyle = '#3a2512'; c.font = '700 8px Barlow Condensed, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('OFF GRID', 1, -51.7);
    /* string lights along the eaves */
    c.strokeStyle = 'rgba(30,20,10,.75)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-57, -35); c.quadraticCurveTo(0, -26, 57, -35); c.stroke();
    for (var b = 0; b < 9; b++) { var t = (b + 0.5) / 9, lx = lerp(-57, 57, t), ly = -35 + 8 * 4 * t * (1 - t) * 0.95 + 2; ell(c, lx, ly, 2.6, 3.4, ['#ffd98a', '#ffb45e', '#8ee0d2'][b % 3], '#5d3a18', 1.1); }
    /* little front details: plant, gas can, hose */
    c.fillStyle = '#a85a34'; c.strokeStyle = '#381f10'; c.lineWidth = 1.8; rr(c, 46, 12, 10, 11, 2); c.fill(); c.stroke(); c.fillStyle = '#2d7a45'; c.beginPath(); c.ellipse(51, 8, 6, 6, 0, 0, TAU); c.fill(); c.strokeStyle = '#153a22'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#bf4a35'; c.strokeStyle = '#3b1a12'; c.lineWidth = 1.8; rr(c, 58, 15, 8, 12, 2); c.fill(); c.stroke();
    /* propped bike / pipes */
    c.strokeStyle = '#3b3b38'; c.lineWidth = 2.6; c.beginPath(); c.arc(-54, 38, 7, 0, TAU); c.stroke(); c.beginPath(); c.arc(-38, 38, 7, 0, TAU); c.stroke(); seg(c, -54, 38, -47, 25, '#c9582c', 2.4); seg(c, -47, 25, -38, 38, '#c9582c', 2.4); seg(c, -47, 25, -43, 24, '#2b2b28', 2);
    c.restore();
  }
  function drawBuilding(c, b, ghost) {
    c.save(); if (ghost) c.globalAlpha = 0.7; c.translate(b.x, b.y);
    ell(c, 3, 15, 21, 7, 'rgba(6,14,10,.28)');
    if (b.type === 'camper') {
      c.fillStyle = '#d7ccb0'; c.strokeStyle = '#2b2115'; c.lineWidth = 2.4; rr(c, -22, -34, 44, 44, 11); c.fill(); c.stroke();
      c.fillStyle = '#bdb195'; rr(c, -20, -40, 40, 9, 4); c.fill(); c.strokeStyle = '#2b2115'; c.lineWidth = 1.8; c.stroke();
      c.save(); rr(c, -21, -33, 42, 42, 10); c.clip(); c.fillStyle = '#2c8c85'; c.fillRect(-24, -15, 48, 7); c.fillStyle = '#c9582c'; c.fillRect(-24, -8, 48, 2.4); c.restore();
      c.fillStyle = '#ffd88b'; c.strokeStyle = '#4b3620'; c.lineWidth = 1.8; rr(c, -17, -28, 14, 11, 2.4); c.fill(); c.stroke(); rr(c, 4, -28, 12, 11, 2.4); c.fill(); c.stroke();
      c.fillStyle = '#d6c7a4'; c.strokeStyle = '#3d2a16'; c.lineWidth = 1.8; rr(c, -2, -29, 6, 32, 1.6); c.fill(); c.stroke();
      c.fillStyle = '#f0dcb2'; c.beginPath(); c.moveTo(-24, -34); c.lineTo(-16, -41); c.lineTo(-7, -34); c.closePath(); c.fill(); c.strokeStyle = '#2b2115'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#2a2926'; c.beginPath(); c.arc(-12, 9, 5.2, 0, TAU); c.fill(); c.beginPath(); c.arc(12, 9, 5.2, 0, TAU); c.fill(); c.fillStyle = '#9da6a1'; c.beginPath(); c.arc(-12, 9, 2, 0, TAU); c.fill(); c.beginPath(); c.arc(12, 9, 2, 0, TAU); c.fill();
      c.fillStyle = '#3b5f3e'; c.beginPath(); c.ellipse(-14, -12, 5, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#f4bd4c'; c.beginPath(); c.arc(-16, -13, 1.4, 0, TAU); c.arc(-12, -11, 1.4, 0, TAU); c.fill();
    } else if (b.type === 'dog') {
      c.fillStyle = '#b58656'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 2.2; rr(c, -15, -8, 30, 23, 2.4); c.fill(); c.stroke();
      c.fillStyle = '#a63d30'; c.beginPath(); c.moveTo(-20, -8); c.lineTo(0, -25); c.lineTo(20, -8); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,220,180,.25)'; c.lineWidth = 1.3; for (var r = 0; r < 3; r++) { c.beginPath(); c.moveTo(-14 + r * 4, -10 - r * 0.5); c.lineTo(0, -22 + r * 1.2); c.stroke(); }
      c.fillStyle = '#2b1a0c'; c.beginPath(); c.moveTo(-7, 15); c.lineTo(-7, 2); c.quadraticCurveTo(0, -6, 7, 2); c.lineTo(7, 15); c.closePath(); c.fill();
      c.fillStyle = '#f4e1b8'; c.font = '700 7px Barlow Condensed, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('GOOD', 0, -12);
      c.fillStyle = '#9da6a1'; c.strokeStyle = '#2c3532'; c.lineWidth = 1.4; rr(c, 18, 8, 11, 7, 2); c.fill(); c.stroke(); c.fillStyle = '#4ea6a6'; c.beginPath(); c.ellipse(23.5, 9.5, 3.6, 1.6, 0, 0, TAU); c.fill();
    } else if (b.type === 'lantern') {
      c.fillStyle = '#6b4526'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 2; rr(c, -3, -28, 6, 43, 2); c.fill(); c.stroke();
      c.fillStyle = '#8a5a33'; rr(c, -17, -29, 34, 4.5, 2); c.fill(); c.stroke();
      c.fillStyle = '#7e8178'; c.beginPath(); c.ellipse(0, 15, 10, 4, 0, 0, TAU); c.fill();
      c.fillStyle = '#ffe09a'; c.strokeStyle = '#3d2a16'; c.lineWidth = 2; rr(c, -7.5, -40, 15, 16, 3); c.fill(); c.stroke();
      c.fillStyle = '#c9582c'; c.beginPath(); c.moveTo(-10, -40); c.lineTo(0, -47); c.lineTo(10, -40); c.closePath(); c.fill(); c.strokeStyle = '#3d2a16'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = 'rgba(255,255,235,.75)'; c.beginPath(); c.arc(-2, -32, 3, 0, TAU); c.fill();
      c.strokeStyle = '#2b1a0c'; c.lineWidth = 1.4; seg(c, -15, -25, -15, -19, '#2b1a0c', 1.2); seg(c, 15, -25, 15, -19, '#2b1a0c', 1.2); ell(c, -15, -17, 3, 4, '#ffd98a', '#5d3a18', 1.2); ell(c, 15, -17, 3, 4, '#ffd98a', '#5d3a18', 1.2);
      c.strokeStyle = '#6b4526'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-3, -43); c.lineTo(-6, -51); c.moveTo(3, -43); c.lineTo(6, -51); c.stroke(); c.strokeStyle = '#d9c9a5'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6, -51); c.lineTo(0, -46); c.lineTo(6, -51); c.stroke();
    } else if (b.type === 'wall') {
      c.fillStyle = '#8c9a98'; c.strokeStyle = '#222c2c'; c.lineWidth = 2.4; rr(c, -19, -22, 38, 37, 3); c.fill(); c.stroke();
      for (var w = -12; w <= 12; w += 6) { seg(c, w, -20, w, 13, 'rgba(35,46,48,.5)', 1.4); seg(c, w + 1.3, -20, w + 1.3, 13, 'rgba(255,255,255,.16)', 1); }
      c.fillStyle = 'rgba(176,90,47,.55)'; c.beginPath(); c.ellipse(-9, 7, 7, 4, 0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(11, -13, 5, 7, -0.4, 0, TAU); c.fill();
      c.fillStyle = '#e2b13c'; c.fillRect(-18, 10, 36, 4.5); c.fillStyle = '#2c2a24'; c.font = '700 6px Barlow Condensed, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('KEEP OUT', 0, 13.8);
      c.fillStyle = '#4b5452'; [[-14, -18], [14, -18], [-14, 3], [14, 3]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 1.5, 0, TAU); c.fill(); });
    } else if (b.type === 'solar') {
      c.fillStyle = '#6b4526'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 2; rr(c, -15, -6, 5, 24, 1.5); c.fill(); c.stroke(); rr(c, 10, -6, 5, 24, 1.5); c.fill(); c.stroke();
      c.fillStyle = '#234c78'; c.strokeStyle = '#112438'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-23, -16); c.lineTo(14, -28); c.lineTo(23, -7); c.lineTo(-15, 5); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(160,220,255,.5)'; c.lineWidth = 1.1; for (var k = 0; k < 3; k++) { var tt = (k + 1) / 4; c.beginPath(); c.moveTo(lerp(-23, 14, tt), lerp(-16, -28, tt)); c.lineTo(lerp(-15, 23, tt), lerp(5, -7, tt)); c.stroke(); c.beginPath(); c.moveTo(lerp(-23, 23, tt), lerp(-16, -7, tt)); c.lineTo(lerp(14, -15, tt), lerp(-28, 5, tt)); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(-20, -17); c.lineTo(-8, -21); c.lineTo(-13, -12); c.closePath(); c.fill();
      c.fillStyle = '#3d4a48'; c.strokeStyle = '#18211f'; c.lineWidth = 1.8; rr(c, 13, 11, 13, 9, 2); c.fill(); c.stroke(); c.fillStyle = '#f4bd4c'; c.beginPath(); c.moveTo(20, 12); c.lineTo(17.5, 15.5); c.lineTo(19.5, 15.5); c.lineTo(18.5, 18.5); c.lineTo(22, 14.5); c.lineTo(20, 14.5); c.closePath(); c.fill();
    } else if (b.type === 'trough') {
      c.fillStyle = 'rgba(206,180,112,.75)'; c.beginPath(); c.ellipse(0, 13, 22, 8, 0, 0, TAU); c.fill();
      c.fillStyle = '#2b1a0c'; rr(c, -17, 3, 5, 13, 2); c.fill(); rr(c, 12, 3, 5, 13, 2); c.fill();
      c.fillStyle = '#aab4b1'; c.strokeStyle = '#2c3532'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-20, -8); c.lineTo(20, -8); c.lineTo(16, 9); c.lineTo(-16, 9); c.closePath(); c.fill(); c.stroke();
      ell(c, 0, -8, 20, 6, '#d5dcda', '#2c3532', 2); ell(c, 0, -7, 15, 4, '#3f9898');
      c.strokeStyle = 'rgba(210,250,245,.5)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(-4, -8, 8, 2, 0, 3.3, 5.7); c.stroke();
      c.fillStyle = '#f4bd4c'; c.strokeStyle = '#5d3a18'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -25); c.bezierCurveTo(5, -18, 7, -14, 4, -10); c.bezierCurveTo(1, -7, -4, -8, -4, -13); c.bezierCurveTo(-4, -17, -1, -21, 0, -25); c.closePath(); c.fill(); c.stroke();
    }
    if (b.flash > 0) { c.globalAlpha = Math.min(0.55, b.flash); c.fillStyle = '#fff'; rr(c, -23, -46, 46, 64, 8); c.fill(); }
    c.restore();
  }
  function drawCache(c, o) {
    c.save(); c.translate(o.x, o.y); ell(c, 3, 9, 18, 6, 'rgba(6,14,10,.28)');
    c.fillStyle = '#5b6563'; c.strokeStyle = '#222c2c'; c.lineWidth = 2; rr(c, -15, -3, 24, 14, 3); c.fill(); c.stroke();
    c.fillStyle = '#b9773d'; rr(c, -15, -3, 24, 4, 2); c.fill(); c.strokeStyle = '#3d2a16'; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = '#7f8a87'; c.strokeStyle = '#222c2c'; c.lineWidth = 1.8; c.beginPath(); c.arc(11, 5, 7, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#3b4341'; c.beginPath(); c.arc(11, 5, 2.6, 0, TAU); c.fill();
    c.fillStyle = '#e2b13c'; rr(c, -4, -11, 8, 8, 2); c.fill(); c.strokeStyle = '#6b4a16'; c.lineWidth = 1.2; c.stroke();
    c.restore();
  }

  /* ---------------- character art ---------------- */
  function drawAli(c, a, t) {
    c.save(); c.translate(a.x, a.y);
    ell(c, 2, 2, 14, 5, 'rgba(6,14,10,.32)');
    if (a.down > 0) {
      c.globalAlpha = 0.7; c.rotate(-1.15); c.translate(-10, 2);
      ell(c, 0, -8, 15, 10, '#1d1a1a', '#0c0a0a', 2); ell(c, 14, -12, 8, 7, '#c58a5c', '#2a1a10', 1.8); c.fillStyle = '#141313'; c.beginPath(); c.ellipse(10, -14, 8, 7, -0.3, 0, TAU); c.fill();
      c.globalAlpha = 1; c.fillStyle = '#ffe2a2'; c.font = '800 11px Barlow Condensed, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('zzz', 10, -28 - Math.sin(t * 3) * 2); c.restore(); return;
    }
    var bob = a.moving ? Math.abs(Math.sin(a.walkT * 11)) * 2.2 : Math.sin(t * 2.2) * 0.7;
    c.translate(0, -bob); c.scale(a.face < 0 ? -1 : 1, 1);
    var stride = a.moving ? Math.sin(a.walkT * 11) * 4 : 0;
    c.lineCap = 'round';
    seg(c, -5, -12, -5 - stride * 0.6, 0, '#241a12', 8.4); seg(c, 5, -12, 5 + stride * 0.6, 0, '#241a12', 8.4);
    seg(c, -5, -12, -5 - stride * 0.6, 0, '#2e7672', 5.4); seg(c, 5, -12, 5 + stride * 0.6, 0, '#2e7672', 5.4);
    ell(c, -5 - stride * 0.6, 1, 5, 3, '#5a3a21', '#22150c', 1.6); ell(c, 5 + stride * 0.6, 1, 5, 3, '#5a3a21', '#22150c', 1.6);
    if (G.pack > 0) {
      c.fillStyle = '#7a5a36'; c.strokeStyle = '#2a1a0c'; c.lineWidth = 1.8; rr(c, -17, -35, 13, 21, 4); c.fill(); c.stroke(); c.fillStyle = '#9d7448'; rr(c, -15, -32, 9, 5, 2); c.fill();
      if (G.pack >= G.packCap) { c.fillStyle = '#e9564e'; c.beginPath(); c.arc(-10.5, -37, 2.2, 0, TAU); c.fill(); }
    }
    c.fillStyle = '#1d1a1a'; c.strokeStyle = '#0c0a0a'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-8, -36); c.quadraticCurveTo(0, -39, 8, -36); c.lineTo(7, -14); c.lineTo(-7, -14); c.closePath(); c.fill(); c.stroke();
    /* back arm hangs at her side */
    c.strokeStyle = '#24150d'; c.lineWidth = 7.2; c.beginPath(); c.moveTo(-8, -33); c.lineTo(-12, -22); c.lineTo(-10, -15); c.stroke();
    c.strokeStyle = '#c58a5c'; c.lineWidth = 4.6; c.beginPath(); c.moveTo(-8, -33); c.lineTo(-12, -22); c.lineTo(-10, -15); c.stroke();
    ell(c, -10, -14, 3.4, 3.4, '#d9a13d', '#3b2a10', 1.4);
    /* front arm reaches for the shotgun */
    c.strokeStyle = '#24150d'; c.lineWidth = 7.2; c.beginPath(); c.moveTo(8, -33); c.lineTo(11, -24); c.lineTo(14, -29.5); c.stroke();
    c.strokeStyle = '#c58a5c'; c.lineWidth = 4.6; c.beginPath(); c.moveTo(8, -33); c.lineTo(11, -24); c.lineTo(14, -29.5); c.stroke();
    /* Ali's shotgun, held across her chest and pointing ahead */
    c.save();
    var kick = a.gunKick > 0 ? clamp(a.gunKick / 0.24, 0, 1) : 0;
    c.translate(-kick * 3.5, kick * 1.1);
    c.fillStyle = '#b0703a'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-13, -24); c.lineTo(-4, -30); c.lineTo(2, -27.6); c.lineTo(-5, -20.4); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,220,160,.32)'; c.beginPath(); c.moveTo(-10, -24.4); c.lineTo(-4, -29); c.lineTo(-1, -27.2); c.lineTo(-6.4, -22.4); c.closePath(); c.fill();
    seg(c, 2, -28.4, 34, -36.6, '#1b1a18', 5.2); seg(c, 2, -28.4, 34, -36.6, '#9aa19d', 2.8);
    seg(c, 2, -25.8, 34, -34.0, '#1b1a18', 5.2); seg(c, 2, -25.8, 34, -34.0, '#7d8480', 2.8);
    seg(c, 9, -31.6, 33.4, -36.5, 'rgba(255,246,216,.55)', 1.2);
    seg(c, 6, -27.9, 19, -31.2, '#a86a38', 5.8); seg(c, 6, -27.9, 19, -31.2, 'rgba(255,220,160,.34)', 1.8);
    seg(c, 32.5, -38.2, 33.4, -31.6, '#3a3a36', 2.6);
    c.restore();
    ell(c, 15, -30, 3.4, 3.4, '#d9a13d', '#3b2a10', 1.4);
    c.fillStyle = '#7a4d24'; c.strokeStyle = '#2a1a0c'; c.lineWidth = 1.4; rr(c, -8, -17, 16, 4.5, 1.6); c.fill(); c.stroke(); c.fillStyle = '#9b6a36'; rr(c, -11, -16, 5, 8, 1.6); c.fill(); c.stroke(); rr(c, 5.5, -16, 6, 7, 1.6); c.fill(); c.stroke();
    c.fillStyle = '#c58a5c'; c.fillRect(-2.6, -41, 5.2, 5);
    c.fillStyle = '#141313'; c.strokeStyle = '#070707'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-11, -44); c.quadraticCurveTo(-17, -33, -12, -22); c.quadraticCurveTo(-8, -24, -8, -32); c.lineTo(8, -32); c.quadraticCurveTo(8, -24, 13, -22); c.quadraticCurveTo(17, -33, 11, -44); c.quadraticCurveTo(0, -52, -11, -44); c.closePath(); c.fill(); c.stroke();
    ell(c, 0, -45, 8.6, 9.6, '#d39a6a', '#2a1a10', 1.8);
    c.fillStyle = '#171616'; c.beginPath(); c.moveTo(-10, -47); c.quadraticCurveTo(-7, -56, 1, -55); c.quadraticCurveTo(9, -55, 11, -46); c.quadraticCurveTo(5, -50, 0, -48); c.quadraticCurveTo(-5, -46, -10, -47); c.closePath(); c.fill();
    c.fillStyle = '#14181b'; c.strokeStyle = '#e2b13c'; c.lineWidth = 1; c.beginPath(); c.ellipse(-3.7, -45.3, 3.4, 2.9, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(3.7, -45.3, 3.4, 2.9, 0, 0, TAU); c.fill(); c.stroke(); seg(c, -0.4, -45.6, 0.4, -45.6, '#e2b13c', 1.1);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(-4.5, -46.3, 0.9, 0, TAU); c.arc(2.9, -46.3, 0.9, 0, TAU); c.fill();
    c.fillStyle = '#2a1a10'; c.beginPath(); c.arc(6.4, -41, 0.75, 0, TAU); c.fill();
    c.strokeStyle = '#6d3526'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-2.6, -39.2); c.quadraticCurveTo(0, -37.6, 2.8, -39.2); c.stroke();
    c.fillStyle = '#f4bd4c'; c.beginPath(); c.arc(-8.4, -42.5, 1, 0, TAU); c.arc(8.4, -42.5, 1, 0, TAU); c.fill();
    if (a.muzzle > 0) {
      var mk = clamp(a.muzzle / 0.1, 0, 1);
      c.save(); c.translate(35, -35.6); c.globalAlpha = mk;
      c.fillStyle = '#fff6d8'; c.beginPath(); c.moveTo(0, -1); c.lineTo(15, -6.5); c.lineTo(7.5, -0.6); c.lineTo(17, 3.6); c.lineTo(6.4, 2.4); c.lineTo(9.5, 8); c.lineTo(1.6, 3.4); c.lineTo(-2, 6.2); c.closePath(); c.fill();
      ell(c, 1, 0.4, 6, 4.2, '#ffd76a'); ell(c, 2.2, 0.6, 3.6, 2.4, '#fffdf0');
      c.restore();
    }
    if (a.inv > 0) { c.strokeStyle = 'rgba(123,224,210,' + (0.45 + 0.3 * Math.sin(t * 12)).toFixed(2) + ')'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -25, 18, 28, 0, 0, TAU); c.stroke(); }
    c.restore();
  }

  function drawBunny(c, b, t) {
    c.save(); c.translate(b.x, b.y);
    ell(c, 2, 3, 16, 6, 'rgba(6,14,10,.32)');
    if (b.down > 0) {
      c.globalAlpha = 0.72; c.rotate(1.05); c.translate(8, -2);
      ell(c, 0, -9, 16, 12, '#4c6a42', '#1a2414', 2); ell(c, 14, -16, 10, 9, '#efede2', '#1c1a16', 1.8); c.fillStyle = '#efede2'; c.strokeStyle = '#1c1a16'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(21, -31, 4, 14, 0.35, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(15, -32, 4, 14, -0.2, 0, TAU); c.fill(); c.stroke();
      c.globalAlpha = 1; c.fillStyle = '#ffe2a2'; c.font = '800 11px Barlow Condensed, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('...', 8, -32 - Math.sin(t * 3) * 2); c.restore(); return;
    }
    var hop = b.moving ? Math.abs(Math.sin(t * 9 + 0.6)) * 3.2 : Math.sin(t * 2) * 0.8;
    c.translate(0, -hop); c.scale(b.face < 0 ? -1 : 1, 1);
    var stride = b.moving ? Math.sin(t * 9 + 0.6) * 4.5 : 0;
    c.lineCap = 'round';
    seg(c, -5, -18, -5 - stride * 0.5, 1, '#172014', 9); seg(c, 5, -18, 5 + stride * 0.5, 1, '#172014', 9);
    seg(c, -5, -18, -5 - stride * 0.5, 1, '#4c6a42', 5.8); seg(c, 5, -18, 5 + stride * 0.5, 1, '#4c6a42', 5.8);
    ell(c, -5 - stride * 0.5, 2, 5.2, 3.2, '#3a2b1c', '#160e08', 1.6); ell(c, 5 + stride * 0.5, 2, 5.2, 3.2, '#3a2b1c', '#160e08', 1.6);
    /* back arm */
    seg(c, -9, -37, -14, -27, '#172014', 7); seg(c, -14, -27, -14, -21, '#172014', 7); seg(c, -9, -37, -14, -27, '#5b7c4c', 4.8); seg(c, -14, -27, -14, -21, '#5b7c4c', 4.8); ell(c, -14, -20, 3.5, 3.5, '#e9e6da', '#1c1a16', 1.5);
    /* torso */
    c.fillStyle = '#5d7c4e'; c.strokeStyle = '#1c2617'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -39); c.quadraticCurveTo(0, -42, 10, -39); c.lineTo(8, -17); c.lineTo(-8, -17); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#3d5c42'; c.strokeStyle = '#152015'; c.lineWidth = 1.8; rr(c, -8, -34, 16, 18, 3); c.fill(); c.stroke();
    seg(c, -7, -38, -6, -33, '#3d5c42', 3); seg(c, 7, -38, 6, -33, '#3d5c42', 3);
    c.fillStyle = '#f4bd4c'; c.beginPath(); c.arc(-6.2, -32.5, 1.5, 0, TAU); c.arc(6.2, -32.5, 1.5, 0, TAU); c.fill();
    c.fillStyle = '#4e6d45'; rr(c, -4.5, -27, 9, 7, 2); c.fill();
    c.fillStyle = '#e9e6da'; c.strokeStyle = '#1c1a16'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0, -53, 11.5, 12.5, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(0, -47.2, 6.2, 4.6, 0, 0, TAU); c.fill(); c.stroke();
    /* ears */
    c.save(); c.translate(-5.4, -62); c.rotate(-0.17); ell(c, 0, -13, 4.6, 16.5, '#efede2', '#1c1a16', 2.2); ell(c, 0, -13, 2.2, 11.5, '#dba29c', null, 0); c.fillStyle = '#efede2'; c.beginPath(); c.moveTo(-4.6, -19); c.lineTo(-1, -21); c.lineTo(-4.6, -15); c.closePath(); c.fill(); c.restore();
    c.save(); c.translate(5.4, -62); c.rotate(0.17); ell(c, 0, -13, 4.6, 16.5, '#efede2', '#1c1a16', 2.2); ell(c, 0, -13, 2.2, 11.5, '#dba29c', null, 0); c.restore();
    /* face */
    ell(c, -4.4, -54, 2.6, 3.4, '#0d0d0c'); ell(c, 4.4, -54, 2.6, 3.4, '#0d0d0c');
    if (G.nightAlpha > 0.2) { c.fillStyle = 'rgba(255,214,120,' + (0.55 + 0.35 * Math.sin(t * 3)).toFixed(2) + ')'; c.beginPath(); c.arc(-4, -53.6, 0.9, 0, TAU); c.arc(4.8, -53.6, 0.9, 0, TAU); c.fill(); }
    c.fillStyle = '#2a2320'; c.beginPath(); c.moveTo(-2.2, -48.2); c.lineTo(2.2, -48.2); c.lineTo(0, -46); c.closePath(); c.fill();
    c.strokeStyle = '#3a322c'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -46); c.lineTo(0, -44); c.moveTo(-3, -42.4); c.quadraticCurveTo(0, -40.9, 3, -42.4); c.stroke();
    c.strokeStyle = '#8b847a'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-8, -59); c.lineTo(-6, -56.5); c.lineTo(-7.4, -54); c.lineTo(-5.5, -51); c.moveTo(7, -60); c.lineTo(5.8, -57.5); c.lineTo(7.2, -55); c.moveTo(-2.5, -64); c.lineTo(-1.2, -61.5); c.stroke();
    /* front arm + hammer */
    var ang = b.swing > 0 ? lerp(-1.9, 0.55, clamp(1 - b.swing / 0.24, 0, 1)) : -0.75 + Math.sin(t * 2) * 0.04;
    seg(c, 9, -37, 14, -29, '#172014', 7); seg(c, 9, -37, 14, -29, '#5b7c4c', 4.8);
    c.save(); c.translate(14, -28); c.rotate(ang);
    seg(c, 0, 0, 22, 0, '#2a1a0c', 5.2); seg(c, 0, 0, 22, 0, '#a87544', 3);
    c.fillStyle = '#8c9a98'; c.strokeStyle = '#222c2c'; c.lineWidth = 1.8; rr(c, 19, -4.8, 8.5, 11, 2); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(20.5, -3.5, 2, 7);
    c.restore();
    ell(c, 14, -28, 3.6, 3.6, '#e9e6da', '#1c1a16', 1.5);
    c.restore();
  }

  function drawDog(c, d, t) {
    c.save(); c.translate(d.x, d.y);
    ell(c, 2, 2, 14, 5, 'rgba(6,14,10,.3)');
    if (d.rest > 0) {
      ell(c, 0, -6, 15, 7, '#b98550', '#2c1c0e', 1.8); ell(c, 11, -8, 6, 5.5, '#dcb078', '#2c1c0e', 1.6); ell(c, 18, -7, 4, 2.6, '#f0d8b0', '#2c1c0e', 1.3); ell(c, 8, -13, 4, 3, '#7a4d2a', '#2c1c0e', 1.3);
      c.fillStyle = '#ffe2a2'; c.font = '800 11px Barlow Condensed, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('z z', 6, -24 - Math.sin(t * 3) * 2); c.restore(); return;
    }
    var bob = d.moving ? Math.abs(Math.sin(d.walkT * 13)) * 1.6 : 0, wag = Math.sin(t * 10 + d.x * 0.05) * 0.9;
    c.translate(0, -bob); c.scale(d.face < 0 ? -1 : 1, 1);
    c.lineCap = 'round';
    c.strokeStyle = '#2c1c0e'; c.lineWidth = 4.8; c.beginPath(); c.moveTo(-11, -9); c.quadraticCurveTo(-18, -15 - wag * 5, -21, -9 - wag * 4); c.stroke(); c.strokeStyle = '#c99658'; c.lineWidth = 2.7; c.beginPath(); c.moveTo(-11, -9); c.quadraticCurveTo(-18, -15 - wag * 5, -20, -9 - wag * 4); c.stroke();
    seg(c, -8, -6, -9, 1, '#2c1c0e', 4.8); seg(c, -8, -6, -9, 1, '#b98550', 2.8); seg(c, 7, -6, 8, 1, '#2c1c0e', 4.8); seg(c, 7, -6, 8, 1, '#b98550', 2.8);
    ell(c, 0, -10, 13, 7.5, '#c99658', '#2c1c0e', 1.9); ell(c, -2, -12.5, 8, 3, 'rgba(255,236,196,.28)');
    c.strokeStyle = '#a9382d'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(5, -15); c.lineTo(9, -9); c.stroke();
    ell(c, 11, -15, 7, 6.4, '#cf9c5e', '#2c1c0e', 1.9); ell(c, 17, -13, 4.8, 3.3, '#f0d8b0', '#2c1c0e', 1.5);
    c.fillStyle = '#7a4d2a'; c.beginPath(); c.ellipse(7.5, -19, 3, 4.6, 0.45, 0, TAU); c.fill();
    c.fillStyle = '#1b130c'; c.beginPath(); c.arc(13, -16.5, 1.3, 0, TAU); c.fill(); c.beginPath(); c.ellipse(20.3, -13.8, 1.5, 1.1, 0, 0, TAU); c.fill();
    ell(c, 0, 0, 3, 1.4, '#2c1c0e'); ell(c, 11, 0, 3, 1.4, '#2c1c0e');
    c.restore();
  }

  function drawBuffalo(c, w, t, sc) {
    /* Actual water buffalo: slate-grey hide, no hump, long face, drooping ears,
       huge crescent horns sweeping back, cream "stockings", thin tufted tail. */
    c.save(); c.translate(w.x, w.y); if (sc && sc !== 1) c.scale(sc, sc);
    ell(c, 2, 4, 27, 7.5, 'rgba(6,14,10,.32)');
    var bob = w.moving ? Math.abs(Math.sin(w.walkT * 7)) * 1.6 : Math.sin(t * 1.7 + (w.seed || 0)) * 0.7;
    c.translate(0, -bob); c.scale(w.dir < 0 ? -1 : 1, 1); c.lineCap = 'round';
    /* legs: grey upper, cream stockings below the knee, dark hooves */
    for (var l = 0; l < 4; l++) {
      var lx = [-15, -6, 8, 16][l], stride = w.moving ? Math.sin(w.walkT * 7 + l * 1.8) * 3.4 : 0;
      seg(c, lx, -11, lx + stride * 0.6, -5, '#232a2e', 6.6); seg(c, lx, -11, lx + stride * 0.6, -5, '#454f54', 4.2);
      seg(c, lx + stride * 0.6, -5, lx + stride, 1, '#232a2e', 5.6); seg(c, lx + stride * 0.6, -5, lx + stride, 1, '#cfc4a8', 3.4);
      ell(c, lx + stride, 2, 3.8, 2.4, '#1b1f20', '#0d1011', 1.2);
    }
    /* thin tail, tuft at the end, swishing */
    var sw = Math.sin(t * 4 + (w.seed || 0)) * 3;
    c.strokeStyle = '#1c2225'; c.lineWidth = 3; c.beginPath(); c.moveTo(-21, -22); c.quadraticCurveTo(-27, -14, -26 + sw, -4); c.stroke();
    ell(c, -26 + sw, -2, 3, 5, '#14181a');
    /* body: flat back, slight dip, wet slate hide (darker low, sheen high) */
    var g = c.createLinearGradient(0, -34, 0, 2); g.addColorStop(0, '#5a666c'); g.addColorStop(0.5, '#414c51'); g.addColorStop(1, '#2b3338');
    c.fillStyle = g; c.strokeStyle = '#12181b'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-21, -24); c.quadraticCurveTo(-20, -33, -8, -33); c.quadraticCurveTo(4, -34.5, 14, -31);
    c.quadraticCurveTo(23, -28, 22, -18); c.quadraticCurveTo(21, -7, 12, -5); c.lineTo(-13, -5);
    c.quadraticCurveTo(-21, -7, -21, -24); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(215,232,234,.22)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, -29); c.quadraticCurveTo(0, -32, 15, -28); c.stroke();
    /* sparse hair + mud/water sheen low on the flank */
    c.strokeStyle = 'rgba(20,26,29,.5)'; c.lineWidth = 1.1;
    for (var hI = 0; hI < 5; hI++) { var hx = -14 + hI * 7; c.beginPath(); c.moveTo(hx, -13); c.lineTo(hx + 2, -8); c.stroke(); }
    c.fillStyle = 'rgba(84,70,48,.35)'; c.beginPath(); c.ellipse(-4, -7, 15, 3.6, 0, 0, TAU); c.fill();
    /* dewlap fold under the neck */
    c.fillStyle = '#39444a'; c.strokeStyle = '#12181b'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(14, -20); c.quadraticCurveTo(22, -12, 20, -4); c.quadraticCurveTo(15, -6, 13, -13); c.closePath(); c.fill(); c.stroke();
    /* far crescent horn (behind head): sweeps back over the neck */
    c.strokeStyle = '#141a1d'; c.lineWidth = 6.4; c.beginPath(); c.moveTo(24, -33); c.quadraticCurveTo(10, -46, -4, -42); c.stroke();
    c.strokeStyle = '#8d8272'; c.lineWidth = 4; c.beginPath(); c.moveTo(24, -33); c.quadraticCurveTo(10, -46, -4, -42); c.stroke();
    /* long head, held low */
    ell(c, 25, -22, 10, 11, '#465258', '#12181b', 2.2);
    c.fillStyle = '#4d595f'; c.strokeStyle = '#12181b'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(20, -30); c.quadraticCurveTo(34, -28, 37, -19); c.quadraticCurveTo(38, -11, 31, -9);
    c.quadraticCurveTo(23, -8, 20, -15); c.closePath(); c.fill(); c.stroke();
    /* broad grey-pink muzzle, nostrils, mouth */
    ell(c, 34, -13, 5.6, 4.6, '#7d7378', '#12181b', 1.8);
    c.fillStyle = '#1c1a1c'; c.beginPath(); c.ellipse(36.5, -14.5, 1.3, 1.7, 0.3, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(20,16,16,.65)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(31, -9.5); c.quadraticCurveTo(34, -8, 37, -9.5); c.stroke();
    /* drooping ear below the horn */
    c.fillStyle = '#39444a'; c.strokeStyle = '#12181b'; c.lineWidth = 1.7;
    c.beginPath(); c.ellipse(19, -24, 3.6, 6.4, -0.55, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = 'rgba(190,150,140,.5)'; c.beginPath(); c.ellipse(19.5, -23, 1.7, 3.8, -0.55, 0, TAU); c.fill();
    /* near crescent horn: the water-buffalo signature */
    c.strokeStyle = '#141a1d'; c.lineWidth = 7.4; c.beginPath(); c.moveTo(27, -31); c.quadraticCurveTo(14, -49, -6, -45); c.stroke();
    c.strokeStyle = '#a2987f'; c.lineWidth = 4.8; c.beginPath(); c.moveTo(27, -31); c.quadraticCurveTo(14, -49, -6, -45); c.stroke();
    c.strokeStyle = 'rgba(60,54,44,.55)'; c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(21, -38); c.lineTo(23, -35); c.moveTo(14, -43); c.lineTo(16, -40); c.moveTo(6, -45.5); c.lineTo(8, -42.5); c.stroke();
    /* eye */
    c.fillStyle = '#101314'; c.beginPath(); c.arc(28, -23, 1.7, 0, TAU); c.fill();
    c.fillStyle = '#f6efd9'; c.beginPath(); c.arc(28.6, -23.6, 0.65, 0, TAU); c.fill();
    c.restore();
  }

  function drawCreep(c, e, t) {
    c.save(); c.translate(e.x, e.y);
    var R = e.r, late = (G.nightAlpha || 0) > 0.2;
    ell(c, 2, 1, R * 0.95, R * 0.38, 'rgba(4,8,10,.36)');
    var sway = Math.sin(e.anim * 5 + e.id * 1.7) * 1.5;
    if (e.type === 'peeper') {
      c.lineCap = 'round'; seg(c, -5, -8, -6, 0, '#1a241f', 4.4); seg(c, 5, -8, 6, 0, '#1a241f', 4.4);
      c.fillStyle = '#36544c'; c.strokeStyle = '#0e1512'; c.lineWidth = 2; c.beginPath(); c.moveTo(-11, -2); c.quadraticCurveTo(-14, -23, 0, -28); c.quadraticCurveTo(14, -23, 11, -2); c.closePath(); c.fill(); c.stroke();
      ell(c, sway * 0.5, -28, 10, 10.5, '#416158', '#0e1512', 2); ell(c, 2 + sway * 0.5, -27, 6.5, 6.5, '#0f1715'); ell(c, 3 + sway * 0.5, -26, 4.2, 4.6, '#d9c7a8');
      c.fillStyle = late ? '#ffe36e' : '#3a2f1d'; c.beginPath(); c.arc(1.7 + sway * 0.5, -26.5, 1.1, 0, TAU); c.arc(5 + sway * 0.5, -26.5, 1.1, 0, TAU); c.fill();
      seg(c, -10, -18, -16, -9, '#0e1512', 5.4); seg(c, -10, -18, -16, -9, '#36544c', 3); seg(c, 10, -18, 16 + sway, -10, '#0e1512', 5.4); seg(c, 10, -18, 16 + sway, -10, '#36544c', 3); ell(c, -16.5, -8, 2.8, 3.2, '#d9c7a8', '#161310', 1.2); ell(c, 16.5 + sway, -9, 2.8, 3.2, '#d9c7a8', '#161310', 1.2);
    } else if (e.type === 'weirdo') {
      c.lineCap = 'round'; seg(c, -4, -11, -5 - sway, 0, '#231f2e', 5.4); seg(c, 4, -11, 5 + sway, 0, '#231f2e', 5.4);
      c.fillStyle = '#59405d'; c.strokeStyle = '#16101a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -33); c.lineTo(10, -33); c.lineTo(12, -8); c.lineTo(-12, -8); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#d9c69c'; c.fillRect(-3.3, -33, 6.6, 23); for (var s = 0; s < 5; s++) seg(c, -3.3, -29 + s * 4.4, 3.3, -29 + s * 4.4, '#8d3f3f', 1.4);
      c.fillStyle = '#c9582c'; c.beginPath(); c.moveTo(-3, -33); c.lineTo(0, -30.5); c.lineTo(3, -33); c.lineTo(3, -35); c.lineTo(0, -33); c.lineTo(-3, -35); c.closePath(); c.fill();
      seg(c, -9, -30, -16, -18, '#16101a', 5.8); seg(c, -16, -18, -17, -8 + sway, '#16101a', 5.8); seg(c, -9, -30, -16, -18, '#59405d', 3.2); seg(c, -16, -18, -17, -8 + sway, '#59405d', 3.2); seg(c, 9, -30, 16, -19, '#16101a', 5.8); seg(c, 16, -19, 18, -9 - sway, '#16101a', 5.8); seg(c, 9, -30, 16, -19, '#59405d', 3.2); seg(c, 16, -19, 18, -9 - sway, '#59405d', 3.2);
      ell(c, -17, -7 + sway, 3, 3.4, '#d9c7a8', '#161310', 1.3); ell(c, 18, -8 - sway, 3, 3.4, '#d9c7a8', '#161310', 1.3);
      c.fillStyle = '#2c2a2a'; c.strokeStyle = '#111'; c.lineWidth = 1.6; rr(c, -13, -50, 26, 4.4, 2); c.fill(); c.stroke(); rr(c, -7, -58, 14, 9, 3); c.fill(); c.stroke();
      ell(c, 0, -40, 8.6, 10, '#e9dfc2', '#161310', 2);
      ell(c, -3.4, -41.5, 2.9, 3.4, '#faf5e8', '#161310', 1.2); c.fillStyle = late ? '#ffcf5e' : '#221b12'; c.beginPath(); c.arc(-3, -41.2, 1.2, 0, TAU); c.fill();
      ell(c, 3.8, -41.8, 1.9, 2.2, '#221b12'); seg(c, 1, -35.5, 5.4, -36.5, '#3a2a1e', 1.5); seg(c, -6, -44.5, -1, -46, '#6b5b42', 1.2);
    } else if (e.type === 'lurker') {
      c.fillStyle = '#2e5650'; c.strokeStyle = '#0b1311'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0, -11, 17, 12, 0, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(-9, -21, 8, 7, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(8, -19, 7, 6, 0.2, 0, TAU); c.fill(); c.stroke();
      seg(c, -14, -14, -22, -4 + sway, '#0b1311', 6); seg(c, -14, -14, -22, -4 + sway, '#3b6b63', 3.4); seg(c, 14, -14, 23, -5 - sway, '#0b1311', 6); seg(c, 14, -14, 23, -5 - sway, '#3b6b63', 3.4);
      c.fillStyle = '#d9c7a8'; c.beginPath(); c.arc(-22, -3 + sway, 2.6, 0, TAU); c.arc(23, -4 - sway, 2.6, 0, TAU); c.fill();
      c.fillStyle = late ? '#8df5e4' : '#b8e6da'; c.beginPath(); c.arc(-3, -16, 2.2, 0, TAU); c.arc(7, -16, 2.2, 0, TAU); c.fill(); c.fillStyle = '#0b1311'; c.beginPath(); c.arc(-2.4, -16, 0.9, 0, TAU); c.arc(7.6, -16, 0.9, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(160,220,200,.32)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-9, -6); c.lineTo(-11, 1); c.moveTo(5, -5); c.lineTo(6, 2); c.stroke();
    } else if (e.type === 'scrapper') {
      seg(c, -7, -12, -9, 0, '#171c1a', 7); seg(c, 7, -12, 9, 0, '#171c1a', 7); seg(c, -7, -12, -9, 0, '#4f5a55', 4.2); seg(c, 7, -12, 9, 0, '#4f5a55', 4.2);
      c.fillStyle = '#54605d'; c.strokeStyle = '#141b1a'; c.lineWidth = 2; rr(c, -20, -36, 15, 20, 3); c.fill(); c.stroke(); seg(c, -12, -36, -12, -44, '#8f9a96', 2.6); seg(c, -9, -44, -6, -41, '#8f9a96', 2); seg(c, -19, -27, -6, -27, '#2b3432', 1.6);
      ell(c, 2, -21, 15, 15, '#6a5440', '#1c140c', 2.3);
      c.strokeStyle = 'rgba(240,210,150,.22)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -25, 9, 5, -0.1, 3.4, 5.8); c.stroke();
      ell(c, 2 + sway * 0.3, -41, 10, 8, '#9da6a1', '#26312e', 2.2); rr(c, -10 + sway * 0.3, -42, 24, 3.6, 2); c.fillStyle = '#6f7a75'; c.fill(); c.strokeStyle = '#26312e'; c.lineWidth = 1.4; c.stroke();
      ell(c, 5 + sway * 0.3, -35, 6, 5, '#d4b48c', '#1c140c', 1.6); c.fillStyle = late ? '#ffcc5c' : '#231b12'; c.beginPath(); c.arc(7 + sway * 0.3, -36, 1.2, 0, TAU); c.fill();
      seg(c, 14, -26, 22, -19, '#1c140c', 5.6); seg(c, 14, -26, 22, -19, '#6a5440', 3.2);
      ell(c, 24, -17, 6.5, 12, '#aab4b0', '#26312e', 2); ell(c, 24, -17, 4, 8.2, 'rgba(0,0,0,0)', '#4a5552', 1.4); ell(c, 24, -17, 1.8, 4, '#4a5552');
    } else if (e.type === 'long') {
      c.scale(1.55, 1.55);
      c.lineCap = 'round'; var st = e.moving ? Math.sin(e.anim * 4) * 5 : 0;
      seg(c, -9, -30, -11 - st, -3, '#1a1720', 8); seg(c, 9, -30, 11 + st, -3, '#1a1720', 8); seg(c, -9, -30, -11 - st, -3, '#443e50', 5); seg(c, 9, -30, 11 + st, -3, '#443e50', 5); ell(c, -11 - st, -2, 6, 3.6, '#1e1a22', '#0c0a10', 1.6); ell(c, 11 + st, -2, 6, 3.6, '#1e1a22', '#0c0a10', 1.6);
      c.fillStyle = '#3d3749'; c.strokeStyle = '#110e17'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-15, -66); c.quadraticCurveTo(0, -72, 15, -66); c.lineTo(19, -26); c.lineTo(-19, -26); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#2f2a3a'; c.beginPath(); c.moveTo(-3, -66); c.lineTo(0, -54); c.lineTo(3, -66); c.closePath(); c.fill(); c.strokeStyle = '#110e17'; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = '#8b7b52'; c.strokeStyle = '#2b2414'; c.lineWidth = 1.8; rr(c, -30, -64, 16, 24, 5); c.fill(); c.stroke(); seg(c, -24, -64, -22, -70, '#8b7b52', 3.2); c.fillStyle = '#d9c9a5'; rr(c, -27, -55, 10, 7, 2); c.fill(); c.fillStyle = '#4b3a20'; c.font = '700 5px Barlow Condensed, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('?', -22, -49.6);
      seg(c, -14, -61, -23, -42, '#110e17', 7.6); seg(c, -23, -42, -23 + sway, -22, '#110e17', 7.6); seg(c, -14, -61, -23, -42, '#443e50', 4.6); seg(c, -23, -42, -23 + sway, -22, '#443e50', 4.6); ell(c, -23 + sway, -19, 5, 5.6, '#d7c7a5', '#1a1410', 1.8);
      seg(c, 14, -61, 24, -41, '#110e17', 7.6); seg(c, 24, -41, 25 - sway, -21, '#110e17', 7.6); seg(c, 14, -61, 24, -41, '#443e50', 4.6); seg(c, 24, -41, 25 - sway, -21, '#443e50', 4.6); ell(c, 25 - sway, -18, 5, 5.6, '#d7c7a5', '#1a1410', 1.8);
      c.save(); c.translate(sway * 0.4, -76); c.rotate(sway * 0.01);
      c.fillStyle = '#221f2b'; c.strokeStyle = '#0c0a10'; c.lineWidth = 2; rr(c, -22, -3, 44, 5.4, 2.6); c.fill(); c.stroke(); rr(c, -10, -16, 20, 15, 6); c.fill(); c.stroke();
      ell(c, 0, 4, 9, 10, '#c9b99a', '#1a1410', 1.8);
      c.fillStyle = e.enraged ? '#ff6b4a' : '#ffbd5c'; c.beginPath(); c.arc(-3.4, 3.5, 2.2, 0, TAU); c.arc(3.6, 3.5, 2.2, 0, TAU); c.fill(); c.fillStyle = '#2a1a0c'; c.beginPath(); c.arc(-3, 3.6, 0.85, 0, TAU); c.arc(4, 3.6, 0.85, 0, TAU); c.fill(); seg(c, -3.4, 9.2, 3.8, 9.2, '#3a2a1c', 1.5);
      c.restore();
    }
    if (e.flash > 0) { c.globalAlpha = Math.min(0.55, e.flash * 4); ell(c, 0, -R * 0.9, R * 1.05, R * 1.25, '#fff'); c.globalAlpha = 1; }
    c.restore();
  }

  /* ---------------- render ---------------- */
  var darkCv = document.createElement('canvas'), darkCtx = darkCv.getContext('2d');
  var sfxLast = {};
  function sfx(name, gap) { var now = G.tick || 0; if (now - (sfxLast[name] == null ? -99 : sfxLast[name]) < (gap == null ? 0.08 : gap)) return; sfxLast[name] = now; Sound.play(name); }
  function getScale() { var s = Math.max(cw / WW, ch / WH) * 1.04; return clamp(s, 0.38, 1.5); }
  function addLight(L, x, y, r, s, col) { L.push({ x: x, y: y, r: r, s: s == null ? 1 : s, col: col || '255,214,140' }); }
  function drawHpBar(c, x, y, w, h, frac, col) {
    frac = clamp(frac, 0, 1); rr(c, x - w / 2 - 1, y - 1, w + 2, h + 2, 3); c.fillStyle = 'rgba(6,12,14,.82)'; c.fill();
    if (frac > 0) { rr(c, x - w / 2, y, w * frac, h, 2); c.fillStyle = col || '#7be0d2'; c.fill(); }
  }
  function bubbleLines(txt, maxW, font) {
    ctx.save(); ctx.font = font || '700 11px Barlow Condensed, Arial, sans-serif';
    var words = txt.split(' '), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = words[i]; } else cur = test;
    }
    if (cur) lines.push(cur); if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] = lines[2].slice(0, Math.max(0, lines[2].length - 2)) + '…'; }
    ctx.restore(); return lines;
  }
  function drawBubble(c, x, bottomY, txt) {
    if (!txt) return;
    var lines = bubbleLines(txt, 212, '700 15.5px Barlow Condensed, Arial, sans-serif');
    c.save(); c.font = '700 15.5px Barlow Condensed, Arial, sans-serif'; var w = 0;
    lines.forEach(function (l) { w = Math.max(w, c.measureText(l).width); });
    w = Math.max(64, w + 24); var lh = 18, h = lines.length * lh + 13;
    var bx = x - w / 2, by = bottomY - h;
    c.fillStyle = '#f7e8c8'; c.strokeStyle = '#3a2512'; c.lineWidth = 2; rr(c, bx, by, w, h, 8); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - 6, by + h - 1); c.lineTo(x, by + h + 6); c.lineTo(x + 6, by + h - 1); c.closePath(); c.fill(); c.strokeStyle = '#3a2512'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#f7e8c8'; c.fillRect(x - 5, by + h - 3, 10, 4);
    c.fillStyle = '#2b1c0e'; c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach(function (l, i) { c.fillText(l, x, by + 10 + i * lh); });
    c.restore();
  }
  function drawPlacementGround(c, t) {
    if (!G.buildSel) return;
    var cyc = 0.5 + 0.5 * Math.sin(t * 5);
    for (var r = BASE.r0; r <= BASE.r1; r++) for (var cc = BASE.c0; cc <= BASE.c1; cc++) {
      if (!isBuildableCell(cc, r) || G.occ.has(tkey(cc, r))) continue;
      c.fillStyle = 'rgba(123,224,210,' + (0.06 + 0.05 * cyc).toFixed(3) + ')'; c.fillRect(cc * T + 2, r * T + 2, T - 4, T - 4);
      c.strokeStyle = 'rgba(160,255,240,' + (0.3 + 0.25 * cyc).toFixed(2) + ')'; c.lineWidth = 1.4; c.strokeRect(cc * T + 2.5, r * T + 2.5, T - 5, T - 5);
    }
    var h = G.hoverTile;
    if (h && isBuildableCell(h.c, h.r)) {
      var ok = !G.occ.has(tkey(h.c, h.r)), bx = h.c * T + 20, by = h.r * T + 20;
      c.save(); c.setLineDash([7, 6]); c.lineWidth = 2;
      if (G.buildSel === 'lantern') { c.strokeStyle = 'rgba(255,214,130,.5)'; c.beginPath(); c.arc(bx, by, 190, 0, TAU); c.stroke(); }
      if (G.buildSel === 'trough') { c.strokeStyle = 'rgba(123,224,210,.45)'; c.beginPath(); c.arc(bx, by, 160, 0, TAU); c.stroke(); }
      if (G.buildSel === 'dog') { c.strokeStyle = 'rgba(244,189,76,.4)'; c.beginPath(); c.arc(bx, by, 170, 0, TAU); c.stroke(); }
      c.restore();
      c.fillStyle = ok ? 'rgba(123,224,210,.2)' : 'rgba(233,86,78,.28)'; c.fillRect(h.c * T + 2, h.r * T + 2, T - 4, T - 4);
      if (ok) drawBuilding(c, { type: G.buildSel, x: bx, y: by, flash: 0 }, true);
      else { seg(c, bx - 9, by - 9, bx + 9, by + 9, '#ff8a7a', 3.5); seg(c, bx + 9, by - 9, bx - 9, by + 9, '#ff8a7a', 3.5); }
    }
  }
  function drawDepositPad(c, t) {
    c.save(); c.fillStyle = 'rgba(244,189,76,.26)'; rr(c, 1080, 408, 40, 24, 8); c.fill(); c.strokeStyle = 'rgba(244,189,76,.8)'; c.lineWidth = 1.8; c.setLineDash([5, 4]); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(48,30,12,.88)'; c.font = '700 8.5px Barlow Condensed, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('UNLOAD', 1100, 420.5);
    if (G.pack > 0 && G.mode !== 'night') { var pr = 19 + Math.sin(t * 4) * 3; c.strokeStyle = 'rgba(123,224,210,' + (0.5 + 0.3 * Math.sin(t * 4)).toFixed(2) + ')'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(1100, 424, pr, pr * 0.72, 0, 0, TAU); c.stroke(); }
    c.restore();
  }
  function drawMinimap(t) {
    var W = mm.width, H = mm.height, sx = W / WW, sy = H / WH;
    mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, W, H);
    var g = mctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#4d5d3c'); g.addColorStop(1, '#2c4231'); mctx.fillStyle = g; mctx.fillRect(0, 0, W, H);
    mctx.fillStyle = 'rgba(154,131,92,.95)'; mctx.fillRect(846 * sx, 118 * sy, 494 * sx, 588 * sy);
    mctx.lineCap = 'round'; mctx.strokeStyle = '#a78759'; mctx.lineWidth = 7; mctx.beginPath(); mctx.moveTo(0, 388 * sy); mctx.quadraticCurveTo(440 * sx, 420 * sy, 880 * sx, 402 * sy); mctx.stroke();
    mctx.fillStyle = '#2a8488'; mctx.beginPath(); mctx.ellipse(POND.x * sx, POND.y * sy, POND.rx * sx, POND.ry * sy, 0, 0, TAU); mctx.fill();
    mctx.fillStyle = 'rgba(139,121,84,.95)'; mctx.fillRect(880 * sx, 480 * sy, 120 * sx, 120 * sy);
    mctx.strokeStyle = 'rgba(244,189,76,.55)'; mctx.lineWidth = 2; mctx.strokeRect(860 * sx, 140 * sy, (1340 - 860) * sx, (700 - 140) * sy);
    var i;
    for (i = 0; i < G.caches.length; i++) { var o = G.caches[i]; if (o.amt > 0) { mctx.fillStyle = '#ffe08a'; mctx.fillRect(o.x * sx - 2, o.y * sy - 2, 4, 4); } }
    for (i = 0; i < G.wild.length; i++) { var w = G.wild[i]; mctx.fillStyle = 'rgba(190,205,205,.8)'; mctx.beginPath(); mctx.arc(w.x * sx, w.y * sy, 3, 0, TAU); mctx.fill(); }
    for (i = 0; i < G.followers.length; i++) { var f = G.followers[i]; mctx.fillStyle = '#d8f7f2'; mctx.beginPath(); mctx.arc(f.x * sx, f.y * sy, 3, 0, TAU); mctx.fill(); }
    for (i = 0; i < G.pens.length; i++) { var p = G.pens[i]; mctx.fillStyle = '#9fd8d2'; mctx.beginPath(); mctx.arc(p.x * sx, p.y * sy, 2.4, 0, TAU); mctx.fill(); }
    var bcol = { camper: '#f1e1ba', dog: '#d69a58', lantern: '#ffd45a', wall: '#a6b0ad', solar: '#70b4ea', trough: '#7be0d2' };
    for (i = 0; i < G.buildings.length; i++) { var b = G.buildings[i]; mctx.fillStyle = bcol[b.type] || '#fff'; mctx.fillRect(b.x * sx - 3.5, b.y * sy - 3.5, 7, 7); }
    mctx.fillStyle = '#ffd76a'; mctx.strokeStyle = '#2b1a0c'; mctx.lineWidth = 1.4; mctx.fillRect(G.hq.x * sx - 8, G.hq.y * sy - 7, 16, 13); mctx.strokeRect(G.hq.x * sx - 8, G.hq.y * sy - 7, 16, 13);
    for (i = 0; i < G.creeps.length; i++) { var e = G.creeps[i]; if (e.dead) continue; mctx.fillStyle = e.def.boss ? '#ff4b3a' : '#ff7a62'; mctx.beginPath(); mctx.arc(e.x * sx, e.y * sy, e.def.boss ? 6 : 3.2, 0, TAU); mctx.fill(); if (e.def.boss) { mctx.strokeStyle = 'rgba(255,140,110,.8)'; mctx.lineWidth = 1.5; mctx.beginPath(); mctx.arc(e.x * sx, e.y * sy, 8 + Math.sin(t * 6) * 2, 0, TAU); mctx.stroke(); } }
    if (G.bunny && G.bunny.down <= 0) { mctx.fillStyle = '#ffb45e'; mctx.beginPath(); mctx.arc(G.bunny.x * sx, G.bunny.y * sy, 3.2, 0, TAU); mctx.fill(); }
    if (G.ali) { mctx.fillStyle = '#7be0d2'; mctx.strokeStyle = '#062a2a'; mctx.lineWidth = 1.6; mctx.beginPath(); mctx.arc(G.ali.x * sx, G.ali.y * sy, 4.6, 0, TAU); mctx.fill(); mctx.stroke(); mctx.strokeStyle = 'rgba(123,224,210,.55)'; mctx.lineWidth = 1.4; mctx.beginPath(); mctx.arc(G.ali.x * sx, G.ali.y * sy, 8 + Math.sin(t * 4) * 2, 0, TAU); mctx.stroke(); }
    if (G.flashVfx > 0) { mctx.strokeStyle = 'rgba(255,235,170,.8)'; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(G.ali.x * sx, G.ali.y * sy, FLASH_RADIUS * sx, 0, TAU); mctx.stroke(); }
    var sc = G.cam.scale || getScale(), hw = cw / (2 * sc), hh = ch / (2 * sc);
    mctx.strokeStyle = 'rgba(255,240,200,.7)'; mctx.lineWidth = 1.8; mctx.strokeRect((G.cam.x - hw) * sx, (G.cam.y - hh) * sy, hw * 2 * sx, hh * 2 * sy);
  }
  function render(t) {
    var sc = getScale(); G.cam.scale = sc;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cw, ch);
    var shx = 0, shy = 0; if (G.shake > 0.05) { shx = (Math.random() * 2 - 1) * G.shake; shy = (Math.random() * 2 - 1) * G.shake; }
    ctx.save(); ctx.translate(cw / 2 + shx, ch / 2 + shy); ctx.scale(sc, sc); ctx.translate(-G.cam.x, -G.cam.y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.drawImage(BG, 0, 0, WW, WH); drawAtmosphere(ctx,t);
    drawDepositPad(ctx, t);
    drawPlacementGround(ctx, t);
    var lights = [], i, o, b;
    addLight(lights, G.hq.x - 32, G.hq.y - 10, 175, 0.95); addLight(lights, G.hq.x + 28, G.hq.y - 10, 155, 0.9);
    addLight(lights, 860, 430, 150, 0.75); addLight(lights, 860, 284, 105, 0.55);
    if (G.mode === 'prep' || G.mode === 'night' || G.mode === 'dawn') addLight(lights, G.ali.x, G.ali.y - 16, 112, 0.72, '255,224,160');
    if (G.ali.muzzle > 0) addLight(lights, G.ali.x + G.ali.face * 32, G.ali.y - 33, 170, 1.0, '255,218,150');
    var L = [];
    for (i = 0; i < G.caches.length; i++) { o = G.caches[i]; if (o.amt > 0) (function (o) { L.push({ y: o.y + 2, f: function () { drawCache(ctx, o); var sp = 0.5 + 0.5 * Math.sin(t * 3 + o.seed * 1.7); ctx.save(); ctx.globalAlpha = 0.55 + 0.4 * sp; ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 1.5; seg(ctx, o.x + 8, o.y - 18 - sp * 2, o.x + 8, o.y - 11 - sp * 2, '#fff3c4', 1.5); seg(ctx, o.x + 4.5, o.y - 14.5 - sp * 2, o.x + 11.5, o.y - 14.5 - sp * 2, '#fff3c4', 1.5); ctx.restore(); } }); })(o); }
    for (i = 0; i < G.buildings.length; i++) { b = G.buildings[i];
      (function (b) {
        L.push({ y: b.y + 18, f: function () { drawBuilding(ctx, b); } });
        if (b.type === 'dog' && b.dog) { var d = b.dog; L.push({ y: d.y + 2, f: function () { drawDog(ctx, d, t); } }); }
        if (b.type === 'lantern') addLight(lights, b.x, b.y - 34, 190, 1.0, '255,208,120');
        if (b.type === 'camper') addLight(lights, b.x - 6, b.y - 22, 92, 0.62);
      })(b);
    }
    L.push({ y: G.hq.y + 24, f: function () { drawHQ(ctx); } });
    for (i = 0; i < G.creeps.length; i++) { var e = G.creeps[i]; if (e.dead) continue; (function (e) { L.push({ y: e.y + 1, f: function () { drawCreep(ctx, e, t); } }); })(e); }
    for (i = 0; i < G.wild.length; i++) { var w = G.wild[i]; (function (w) { L.push({ y: w.y + 3, f: function () { drawBuffalo(ctx, w, t, 1); } }); })(w); }
    for (i = 0; i < G.followers.length; i++) { var fw = G.followers[i]; (function (w) { L.push({ y: w.y + 3, f: function () { drawBuffalo(ctx, w, t, 1); } }); })(fw); }
    for (i = 0; i < G.pens.length; i++) { var pw = G.pens[i]; (function (w) { L.push({ y: w.y + 3, f: function () { drawBuffalo(ctx, w, t, 0.84); } }); })(pw); }
    L.push({ y: 604, f: function () { drawCorralFront(ctx); } });
    L.push({ y: G.ali.y + 1, f: function () { drawAli(ctx, G.ali, t); } });
    L.push({ y: G.bunny.y + 1, f: function () { drawBunny(ctx, G.bunny, t); } });
    L.sort(function (a, b2) { return a.y - b2.y; });
    for (i = 0; i < L.length; i++) L[i].f();
    for (i = 0; i < G.shots.length; i++) { var sh = G.shots[i]; ctx.save(); ctx.globalAlpha = 0.55; seg(ctx, sh.px, sh.py, sh.x, sh.y, '#ffd98a', 3, 'round'); ctx.globalAlpha = 1; ell(ctx, sh.x, sh.y, 4.4, 4.4, '#ffedb8', '#8a5a1e', 1.4); ell(ctx, sh.x - 1.2, sh.y - 1.2, 1.6, 1.6, '#ffffff'); ctx.restore(); }
    for (i = 0; i < G.particles.length; i++) { var p = G.particles[i], a = clamp(p.life / p.max, 0, 1);
      if (p.type === 'smoke') { ctx.save(); ctx.globalAlpha = a * 0.32; ell(ctx, p.x, p.y, p.size * (1.6 - a * 0.6), p.size * (1.3 - a * 0.5), '#dfe3dc'); ctx.restore(); }
      else { ctx.save(); ctx.globalAlpha = a; if (p.type === 'spark') { seg(ctx, p.x, p.y, p.x - p.vx * 0.03, p.y - p.vy * 0.03, p.col, p.size, 'round'); } else { ell(ctx, p.x, p.y, p.size, p.size, p.col); } ctx.restore(); }
    }
    ctx.restore();

    /* night + screen flashes */
    if (!darkCv.width || darkCv.width !== cv.width || darkCv.height !== cv.height) { darkCv.width = cv.width; darkCv.height = cv.height; }
    if (G.nightAlpha > 0.012) {
      darkCtx.setTransform(1, 0, 0, 1, 0, 0); darkCtx.clearRect(0, 0, darkCv.width, darkCv.height);
      darkCtx.fillStyle = 'rgba(4,9,26,' + (0.7 * G.nightAlpha).toFixed(3) + ')'; darkCtx.fillRect(0, 0, darkCv.width, darkCv.height);
      darkCtx.globalCompositeOperation = 'destination-out';
      darkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (i = 0; i < lights.length; i++) {
        var l = lights[i]; if (l.s <= 0) continue;
        var lx = (l.x - G.cam.x) * sc + cw / 2 + shx, ly = (l.y - G.cam.y) * sc + ch / 2 + shy, lr = l.r * sc;
        if (lx + lr < 0 || ly + lr < 0 || lx - lr > cw || ly - lr > ch) continue;
        var gr = darkCtx.createRadialGradient(lx, ly, 0, lx, ly, lr);
        gr.addColorStop(0, 'rgba(0,0,0,' + (0.95 * l.s).toFixed(3) + ')'); gr.addColorStop(0.5, 'rgba(0,0,0,' + (0.5 * l.s).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        darkCtx.fillStyle = gr; darkCtx.beginPath(); darkCtx.arc(lx, ly, lr, 0, TAU); darkCtx.fill();
      }
      if (G.flashVfx > 0) {
        var fr = FLASH_RADIUS * (0.55 + 0.45 * G.flashVfx / 0.55) * sc, fx = (G.ali.x - G.cam.x) * sc + cw / 2 + shx, fy = (G.ali.y - 14 - G.cam.y) * sc + ch / 2 + shy;
        var fg = darkCtx.createRadialGradient(fx, fy, 0, fx, fy, fr); fg.addColorStop(0, 'rgba(0,0,0,1)'); fg.addColorStop(0.75, 'rgba(0,0,0,.85)'); fg.addColorStop(1, 'rgba(0,0,0,0)'); darkCtx.fillStyle = fg; darkCtx.beginPath(); darkCtx.arc(fx, fy, fr, 0, TAU); darkCtx.fill();
      }
      darkCtx.globalCompositeOperation = 'source-over'; darkCtx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.drawImage(darkCv, 0, 0, cw, ch);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (G.flashRed > 0) { ctx.fillStyle = 'rgba(220,58,44,' + (0.26 * clamp(G.flashRed, 0, 1)).toFixed(3) + ')'; ctx.fillRect(0, 0, cw, ch); }
    if (G.flashVfx > 0) { ctx.fillStyle = 'rgba(255,248,220,' + (0.2 * clamp(G.flashVfx / 0.55, 0, 1)).toFixed(3) + ')'; ctx.fillRect(0, 0, cw, ch); }

    /* world-space overlays (dim them slightly at night: still readable) */
    ctx.save(); ctx.translate(cw / 2 + shx, ch / 2 + shy); ctx.scale(sc, sc); ctx.translate(-G.cam.x, -G.cam.y);
    for (i = 0; i < G.tracers.length; i++) { var trc = G.tracers[i], tfa = clamp(trc.t / trc.max, 0, 1); ctx.save(); ctx.globalAlpha = tfa * 0.85; seg(ctx, trc.x1, trc.y1, trc.x2, trc.y2, '#ffd98a', 4.2, 'round'); ctx.globalAlpha = tfa; seg(ctx, trc.x1, trc.y1, trc.x2, trc.y2, '#fffbe6', 1.6, 'round'); ctx.restore(); }
    if (G.flashVfx > 0) {
      var pr2 = FLASH_RADIUS * (0.55 + 0.45 * G.flashVfx / 0.55), pa = clamp(G.flashVfx / 0.55, 0, 1);
      ctx.save(); ctx.globalAlpha = pa; ctx.strokeStyle = '#fff3c0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(G.ali.x, G.ali.y - 10, pr2, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,220,140,.45)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(G.ali.x, G.ali.y - 10, pr2 * 0.86, 0, TAU); ctx.stroke(); ctx.restore();
    }
    if (G.mode === 'prep' || G.mode === 'night') {
      if (G.ali.tx != null && G.buildSel == null) { var ra = 10 + Math.sin(t * 6) * 2; ctx.save(); ctx.strokeStyle = 'rgba(123,224,210,.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(G.ali.tx, G.ali.ty, ra, ra * 0.6, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
      if (G.clickFx) { var cf = clamp(G.clickFx.t / 0.4, 0, 1); ctx.save(); ctx.globalAlpha = cf; ctx.strokeStyle = '#9ff2e6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(G.clickFx.x, G.clickFx.y, 16 - cf * 9, (16 - cf * 9) * 0.6, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
      for (i = 0; i < G.buildings.length; i++) { b = G.buildings[i]; if (b.hp < b.maxHp) drawHpBar(ctx, b.x, b.y - 46, 30, 4.5, b.hp / b.maxHp, b.hp / b.maxHp < 0.35 ? '#ff7a5c' : '#7be0d2'); if (b.type === 'dog' && b.dog && b.dog.rest > 0) { ctx.save(); ctx.fillStyle = '#ffe2a2'; ctx.font = '700 10px Barlow Condensed, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('resting', b.x, b.y + 38); ctx.restore(); } }
      for (i = 0; i < G.creeps.length; i++) { e = G.creeps[i]; if (e.dead) continue;
        if (!e.def.boss && e.hp < e.maxHp) drawHpBar(ctx, e.x, e.y - (e.type === 'scrapper' ? 57 : e.type === 'weirdo' ? 65 : 44), 26, 4, e.hp / e.maxHp, '#ff8f76');
        if (e.stun > 0) { for (var k = 0; k < 3; k++) { var ang = t * 5 + k * 2.094, rr2 = e.def.boss ? 30 : 15; ell(ctx, e.x + Math.cos(ang) * rr2, e.y - (e.def.boss ? 72 : 40) + Math.sin(ang) * 4, 2.4, 2.4, '#ffe37a', '#6b4a16', 1); } }
        if (e.type === 'long' && e.enraged) { ctx.save(); ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 9); ell(ctx, e.x, e.y - 46, 38, 44, 'rgba(255,84,56,.25)'); ctx.restore(); }
      }
    }
    for (i = 0; i < G.wild.length; i++) { var bw = G.wild[i]; if (bw.calm > 0) { var pg = 1 - bw.calm / 1.35; ctx.save(); ctx.strokeStyle = 'rgba(8,18,20,.7)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(bw.x, bw.y - 8, 26, -Math.PI / 2, Math.PI * 1.5); ctx.stroke(); ctx.strokeStyle = '#7be0d2'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(bw.x, bw.y - 8, 26, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(pg, 0, 1)); ctx.stroke(); ctx.restore(); } }
    if (G.bunny && G.bunny.sayT > 0 && G.bunny.say) { ctx.save(); ctx.globalAlpha = clamp(G.bunny.sayT / 0.35, 0, 1); drawBubble(ctx, clamp(G.bunny.x, G.cam.x - 260, G.cam.x + 260), G.bunny.y - 78, G.bunny.say); ctx.restore(); }
    if (G.bunny && G.bunny.down > 0) { ctx.save(); ctx.fillStyle = '#ffe2a2'; ctx.font = '800 11px Barlow Condensed, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('knocked down', G.bunny.x, G.bunny.y - 26); ctx.restore(); }
    for (i = 0; i < G.floats.length; i++) { var fl = G.floats[i], fa = clamp(fl.t / fl.max, 0, 1); ctx.save(); ctx.globalAlpha = Math.min(1, fa * 2.2); ctx.font = '800 15px Barlow Condensed, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,14,14,.85)'; ctx.strokeText(fl.txt, fl.x, fl.y); ctx.fillStyle = fl.col; ctx.fillText(fl.txt, fl.x, fl.y); ctx.restore(); }
    ctx.restore();
    drawMinimap(t);
  }

  /* ---------------- HUD, toasts, objectives ---------------- */
  var buildBtns = {}, dlg = { list: [], i: 0, done: null, open: false, full: '', shown: 0, typing: false, cps: 60 }, keys = {};
  var GOAL_LABEL = { campers: 'Campers', dogs: 'Watchdogs', lanterns: 'Lantern Towers', buffalo: 'Buffalo', troughs: 'Water Troughs' };
  function setHidden(el, hide) { el.classList.toggle('hidden', !!hide); }
  function showOverlay(el) { el.classList.remove('hidden'); G.modalOpen++; }
  function hideOverlay(el) { if (!el.classList.contains('hidden')) { el.classList.add('hidden'); G.modalOpen = Math.max(0, G.modalOpen - 1); } }
  function toast(msg, cls) {
    var el = document.createElement('div'); el.className = 'toast' + (cls ? ' ' + cls : ''); el.textContent = msg; E.toasts.appendChild(el);
    while (E.toasts.children.length > 3) E.toasts.removeChild(E.toasts.firstChild);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 380); }, 2300);
  }
  function banner(k, t, s) {
    BANNER.textContent = k || ''; BANNER_T.textContent = t || ''; BANNER_S.textContent = s || '';
    E.banner.classList.remove('show'); void E.banner.offsetWidth; E.banner.classList.add('show');
  }
  function goalLabel(type) { return GOAL_LABEL[type] || type; }
  function updateObjective() {
    if (!G) return; var day = DAYS[G.day - 1]; if (!day) return;
    E.objKick.textContent = 'DAY ' + G.day + ' · ' + (G.mode === 'night' ? 'NIGHT' : G.mode === 'dawn' ? 'DAWN' : 'PREP');
    E.objTitle.textContent = day.title;
    var html = '';
    day.goals.forEach(function (g) { var cur = goalCount(g.type), done = cur >= g.n; html += '<li class="' + (done ? 'done' : '') + '">' + goalLabel(g.type) + ' ' + Math.min(cur, 99) + '/' + g.n + '</li>'; });
    E.objGoals.innerHTML = html;
    E.objHint.textContent = G.mode === 'night' ? 'Hold the fence until sunrise.' : (G.claimed ? 'Camp goals complete. The bonus is banked. Start the night when you are ready.' : day.hint);
  }
  function canAfford(def) { return G.supplies >= def.cost.s && G.water >= def.cost.w; }
  function initBuildBar() {
    E.buildBar.innerHTML = '';
    D.BUILD.forEach(function (def, idx) {
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'bcard'; btn.setAttribute('data-b', def.id); btn.setAttribute('aria-pressed', 'false'); btn.title = def.desc;
      var cost = def.cost.s + ' scrap' + (def.cost.w ? ' · ' + def.cost.w + ' water' : '');
      btn.innerHTML = '<span class="bc-top"><svg class="ico" aria-hidden="true"><use href="#i-' + def.icon + '"/></svg><span class="bc-name">' + def.name + '</span><span class="hotkey">' + (idx + 1) + '</span></span><span class="bc-cost">' + cost + '</span>';
      btn.addEventListener('click', function (ev) { ev.preventDefault(); selectBuild(def.id); btn.blur(); });
      E.buildBar.appendChild(btn); buildBtns[def.id] = { el: btn, cost: btn.querySelector('.bc-cost'), def: def };
    });
  }
  function refreshBuildBar() {
    for (var id in buildBtns) { var o = buildBtns[id], ok = canAfford(o.def), sel = G.buildSel === id; o.el.classList.toggle('sel', sel); o.el.classList.toggle('cant', !ok); o.el.setAttribute('aria-pressed', sel ? 'true' : 'false'); o.cost.classList.toggle('no', !ok); }
  }
  function selectBuild(id) {
    if (!G || (G.mode !== 'prep' && G.mode !== 'night') || G.modalOpen > 0 || !BUILD_MAP[id]) return;
    if (G.buildSel === id) { deselectBuild(); Sound.play('click'); return; }
    var def = BUILD_MAP[id];
    if (!canAfford(def)) { Sound.play('nope'); toast('Not enough ' + (G.supplies < def.cost.s ? 'scrap.' : 'water.'), 'warn'); return; }
    G.buildSel = id; G.hoverTile = null; E.stage.classList.add('placing'); E.placeHint.classList.remove('hidden'); E.placeHintTxt.textContent = 'Place ' + def.name + ' — tap a glowing square';
    Sound.play('select'); refreshBuildBar();
  }
  function deselectBuild() {
    if (!G.buildSel) { E.stage.classList.remove('placing'); E.placeHint.classList.add('hidden'); return; }
    G.buildSel = null; G.hoverTile = null; E.stage.classList.remove('placing'); E.placeHint.classList.add('hidden'); refreshBuildBar();
  }
  function updateSoundUI() {
    var on = !Sound.muted;
    [E.soundBtn, E.btnTitleSound].forEach(function (el) {
      el.classList.toggle('muted', !on); el.textContent = on ? '♪' : '♪'; el.title = on ? 'Sound on' : 'Sound off';
      el.setAttribute('aria-label', on ? 'Sound on. Click to mute.' : 'Sound off. Click for sound.');
    });
    E.btnMenuSound.textContent = 'Sound: ' + (on ? 'On' : 'Off');
  }
  function toggleSound() { Sound.unlock(); Sound.setMuted(!Sound.muted); updateSoundUI(); Sound.play('click'); }
  function updateHUD() {
    if (!G) return;
    E.hudScrap.textContent = fmt(G.supplies); E.hudPack.textContent = Math.floor(G.pack) + '/' + G.packCap; E.hudWater.textContent = Math.floor(G.water);
    E.hudBuffalo.textContent = G.buffalo + '/' + capBuffalo(); E.hudCampers.textContent = countType('camper');
    var hq = Math.max(0, Math.ceil(G.hq.hp)); E.hudHQ.textContent = hq; E.hudHQBar.style.width = clamp(G.hq.hp / G.hq.maxHp * 100, 0, 100) + '%';
    E.chipPack.classList.toggle('has', G.pack > 0); E.chipPack.classList.toggle('full', G.pack >= G.packCap);
    E.chipHQ.classList.toggle('low', G.hq.hp / G.hq.maxHp < 0.35);
    var pill = E.phasePill, txt = 'TITLE', cls = 'day-pill';
    if (G.mode === 'prep') { txt = 'DAY ' + G.day + ' · PREP'; if (G.diff === 'cozy') cls += ' cozy'; }
    else if (G.mode === 'night') { txt = 'NIGHT ' + G.day; cls += ' night'; }
    else if (G.mode === 'dawn') { txt = 'DAY ' + G.day + ' · DAWN'; cls += ' night'; }
    else if (G.mode === 'fail') txt = 'CAMP LOST'; else if (G.mode === 'ending') txt = 'CHAPTER END';
    pill.textContent = txt; pill.className = cls;
    var night = G.mode === 'night', fb = E.flashBtn;
    fb.disabled = !(night && G.ali.flashCd <= 0 && G.ali.down <= 0);
    fb.classList.toggle('cooling', night && (G.ali.flashCd > 0 || G.ali.down > 0)); fb.classList.toggle('ready', night && G.ali.flashCd <= 0 && G.ali.down <= 0);
    E.flashCd.textContent = !night ? (G.mode === 'prep' ? 'NIGHT' : '—') : (G.ali.down > 0 ? 'DOWN' : G.ali.flashCd > 0 ? Math.ceil(G.ali.flashCd) + 's' : 'READY');
    var sb2 = E.shootBtn, canShoot = night && G.ali.shotCd <= 0 && G.ali.down <= 0;
    sb2.disabled = !canShoot;
    sb2.classList.toggle('cooling', night && (G.ali.shotCd > 0 || G.ali.down > 0)); sb2.classList.toggle('ready', canShoot);
    E.shootCd.textContent = !night ? (G.mode === 'prep' ? 'NIGHT' : '—') : (G.ali.down > 0 ? 'DOWN' : G.ali.shotCd > 0 ? (Math.ceil(G.ali.shotCd * 10) / 10).toFixed(1) + 's' : 'READY');
    var sb = E.startBtn; sb.disabled = G.mode !== 'prep' || G.modalOpen > 0;
    sb.textContent = G.mode === 'prep' ? 'START NIGHT' : G.mode === 'night' ? 'HOLD THE LINE' : G.mode === 'dawn' ? 'SUNRISE' : G.mode === 'fail' ? 'NIGHT LOST' : G.mode === 'ending' ? 'THE END' : 'START NIGHT';
    E.notesBadge.textContent = G.clues.length; E.titleNotesCount.textContent = '(' + G.clues.length + '/5)';
    refreshBuildBar();
  }
  function renderNotes() {
    var html = '';
    for (var i = 0; i < CLUES.length; i++) {
      var c = CLUES[i], open = G.clues.indexOf(i) >= 0;
      if (open) html += '<div class="note unlocked"><div class="nk">' + c.kicker + '</div><h4>' + c.title + '</h4><p>' + c.text + '</p>' + (c.img ? '<img src="' + c.img + '" alt="' + c.title + '">' : '') + '</div>';
      else html += '<div class="note locked"><div class="nk">CASE FILE ' + (i + 1) + '</div><h4>???</h4><p class="lockline">Locked. Keep the camp alive to learn more.</p></div>';
    }
    E.notesList.innerHTML = html;
  }

  /* ---------------- dialogue ---------------- */
  function playDialogue(list, onDone) {
    if (!list || !list.length) { if (onDone) onDone(); return; }
    if (dlg.open) return;
    dlg.list = list; dlg.i = 0; dlg.done = onDone || null; dlg.open = true; G.modalOpen++;
    for (var pi = 0; pi < list.length; pi++) { var psp = D.SPEAKERS[list[pi].w]; if (psp && psp.img) { var pre = new Image(); pre.src = psp.img; } }
    E.dialogue.classList.remove('hidden'); renderDlgLine(); Sound.play('open'); updateHUD();
  }
  function renderDlgLine() {
    var line = dlg.list[dlg.i], sp = D.SPEAKERS[line.w] || D.SPEAKERS.narr, isNarr = line.w === 'narr';
    E.dlgInner.classList.toggle('narr', isNarr); E.dlgBox.classList.toggle('narrbox', isNarr);
    E.dlgName.style.display = isNarr ? 'none' : ''; E.dlgName.textContent = sp.name || '';
    E.dlgPortrait.onerror = function () { E.dlgPortrait.classList.add('hide'); };
    if (!isNarr && sp.img) { if (E.dlgPortrait.getAttribute('src') !== sp.img) E.dlgPortrait.src = sp.img; E.dlgPortrait.alt = sp.name + ' portrait'; E.dlgPortrait.classList.remove('hide'); }
    else { E.dlgPortrait.classList.add('hide'); }
    if (line.img) { E.dlgImg.src = line.img; E.dlgImg.alt = line.alt || 'Case evidence'; E.dlgImgWrap.classList.remove('hidden'); }
    else { E.dlgImgWrap.classList.add('hidden'); E.dlgImg.removeAttribute('src'); }
    E.dlgText.classList.toggle('narr', isNarr); E.dlgText.textContent = '';
    dlg.full = line.t || ''; dlg.shown = 0; dlg.typing = true;
    E.dlgNext.textContent = dlg.i >= dlg.list.length - 1 ? 'Tap to finish ▸' : 'Tap to continue ▸';
    E.dlgCount.textContent = (dlg.i + 1) + ' / ' + dlg.list.length;
    E.dlgSkip.textContent = dlg.list.length > 2 ? 'Skip scene ▸▸' : 'Skip ▸▸';
  }
  function updateDlgTyping(dt) {
    if (!dlg.open || !dlg.typing) return;
    dlg.shown += dt * dlg.cps;
    if (dlg.shown >= dlg.full.length) { dlg.shown = dlg.full.length; dlg.typing = false; }
    E.dlgText.textContent = dlg.full.slice(0, Math.floor(dlg.shown));
  }
  function dlgAdvance() {
    if (!dlg.open) return;
    if (dlg.typing) { dlg.shown = dlg.full.length; dlg.typing = false; E.dlgText.textContent = dlg.full; return; }
    dlg.i++;
    if (dlg.i >= dlg.list.length) { closeDialogue(); return; }
    Sound.play('click'); renderDlgLine();
  }
  function closeDialogue() {
    if (!dlg.open) return;
    dlg.open = false; E.dialogue.classList.add('hidden'); G.modalOpen = Math.max(0, G.modalOpen - 1);
    var cb = dlg.done; dlg.done = null; dlg.list = []; updateHUD();
    if (cb) cb();
  }
  function skipDialogue() { if (dlg.open) closeDialogue(); }

  /* ---------------- notes, how-to, menu ---------------- */
  function openNotes() { renderNotes(); if (E.notes.classList.contains('hidden')) { showOverlay(E.notes); Sound.play('open'); } }
  function closeNotes() { hideOverlay(E.notes); updateHUD(); Sound.play('click'); }
  function openHow() { if (E.howto.classList.contains('hidden')) { showOverlay(E.howto); Sound.play('open'); } }
  function closeHow() { hideOverlay(E.howto); updateHUD(); Sound.play('click'); }
  function updateDiffUI() {
    E.diffRow.innerHTML = '';
    Object.keys(D.DIFFS).forEach(function (k) {
      var d = D.DIFFS[k], btn = document.createElement('button'); btn.type = 'button'; btn.className = 'diff-btn' + (settings.diff === k ? ' on' : ''); btn.textContent = d.label;
      btn.addEventListener('click', function () { setDifficulty(k); }); E.diffRow.appendChild(btn);
    });
    E.diffBlurb.textContent = D.DIFFS[settings.diff].blurb + ((G && (G.mode === 'prep' || G.mode === 'night')) ? ' Applies to new creeps from here on.' : '');
  }
  function setDifficulty(k) {
    if (!D.DIFFS[k] || settings.diff === k) return;
    settings.diff = k; saveSettings();
    if (G && G.mode !== 'title') { G.diff = k; if (G.mode === 'prep') { G.daySnap = snapshot(); saveGame(); } }
    updateDiffUI(); Sound.play('select');
  }
  function openMenu() {
    if (!G || (G.mode !== 'prep' && G.mode !== 'night' && G.mode !== 'dawn')) return;
    if (G.modalOpen > 0) return;
    G.paused = true; deselectBuild(); updateDiffUI(); updateSoundUI(); showOverlay(E.menu); Sound.play('open');
  }
  function resumeMenu() { if (E.menu.classList.contains('hidden')) return; hideOverlay(E.menu); G.paused = false; updateHUD(); Sound.play('click'); }
  function menuToTitle() { hideOverlay(E.menu); G.paused = false; goTitle(); }

  /* ---------------- save / snapshot ---------------- */
  function snapshot() {
    return { day: G.day, diff: G.diff, supplies: Math.floor(G.supplies), water: Math.floor(G.water), pack: Math.floor(G.pack), buffalo: G.buffalo, hqHp: G.hq.hp,
      clues: G.clues.slice(), stats: { kills: G.stats.kills, hauled: G.stats.hauled, built: G.stats.built, nights: G.stats.nights },
      buildings: G.buildings.map(function (b) { return { type: b.type, c: b.c, r: b.r, hp: b.hp }; }),
      tutorialSeen: !!G.tutorialSeen, fmUsed: !!G.fmUsed, grit: Math.floor(G.grit||0), upgrades: G.upgrades, bestCombo: G.bestCombo||0, claimed: !!G.claimed, completed: !!G.completed };
  }
  function readSave() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.day >= 1 && s.day <= 5 && s.hqHp > 0) return s; } catch (err) {}
    return null;
  }
  function saveGame() {
    if (!G || G.mode === 'title') return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); } catch (err) {}
  }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (err) {} }
  function loadInto(s) {
    var keepDiff = (s.diff && D.DIFFS[s.diff]) ? s.diff : 'normal';
    G = freshRun(); G.diff = keepDiff; settings.diff = keepDiff; saveSettings();
    G.day = s.day; G.supplies = s.supplies || 0; G.water = s.water || 0; G.pack = Math.min(s.pack || 0, PACK_CAP); G.buffalo = clamp(s.buffalo || 0, 0, 99);
    G.hq.hp = clamp(s.hqHp, 1, G.hq.maxHp); G.clues = (s.clues || []).filter(function (n) { return n >= 0 && n < CLUES.length; });
    G.stats = { kills: 0, hauled: 0, built: 0, nights: 0 }; if (s.stats) { for (var k in G.stats) if (typeof s.stats[k] === 'number') G.stats[k] = s.stats[k]; }
    G.tutorialSeen = !!s.tutorialSeen; G.fmUsed = !!s.fmUsed; G.grit = s.grit||0; if(s.upgrades) G.upgrades=s.upgrades; G.bestCombo=s.bestCombo||0; G.claimed = !!s.claimed; G.completed = !!s.completed;
    (s.buildings || []).forEach(function (b) { if (BUILD_MAP[b.type]) { var nb = createBuilding(b.type, b.c, b.r, b.hp, true); if (nb) nb.hp = clamp(b.hp, 1, nb.maxHp); } });
    updateSoundUI();
  }

  /* ---------------- day flow, title, ending ---------------- */
  function setTip(t) { if (E.tipLine) E.tipLine.textContent = t; }
  function unlockClue(idx, quiet) {
    if (idx < 0 || idx >= CLUES.length || G.clues.indexOf(idx) >= 0) return;
    G.clues.push(idx); if (!quiet) { toast('New case note: ' + CLUES[idx].title, 'good'); Sound.play('reward'); }
    updateHUD();
  }
  function unlockDayClues(day) {
    var arr = DAYS[day - 1].clues || [];
    for (var i = 0; i < arr.length; i++) { if (day === 5 && arr[i] === 4) continue; unlockClue(arr[i]); }
  }
  var savedZoom = 1;
  function snapCam() {
    var sc = getScale(); savedZoom = sc; var hw = cw / (2 * sc), hh = ch / (2 * sc);
    G.cam.x = HW_LIM(G.ali.x, hw); G.cam.y = HW_LIM(G.ali.y, hh);
    function HW_LIM(v, half) { return WW <= half * 2 ? WW / 2 : clamp(v, half, WW - half); }
  }
  function startNewRun() {
    if (dlg.open) return; Sound.unlock(); E.title.classList.add('hidden'); deselectBuild();
    G = freshRun(); G.diff = settings.diff; G.mode = 'prep'; G.day = 1; G.modalOpen = 0; G.paused = false; G.tutorialSeen = false;
    clearSave(); Sound.setMode('off'); updateSoundUI(); updateHUD();
    playDialogue(D.INTRO, function () { startDay(1, { skipPre: true }); });
  }
  function continueGame() {
    var s = readSave(); if (!s) return; if (dlg.open) return;
    Sound.unlock(); E.title.classList.add('hidden'); deselectBuild(); G.modalOpen = 0;
    loadInto(s);
    if (s.completed) { ending(); return; }
    var day = G.day; startDay(day, { skipPre: true, noStipend: true, fromLoad: true });
  }
  function startDay(day, opts) {
    opts = opts || {};
    G.supplies = Math.min(9999, G.supplies); if (G.water > 9999) G.water = 9999;
    G.day = clamp(day, 1, 5); G.mode = 'prep'; G.prepT = 0; G.duskWarned = false; G.paused = false; G.modalOpen = 0; G.night = null; G.boss = null;
    G.creeps = []; G.shots = []; G.tracers = []; G.floats = []; G.particles = []; G.buildSel = null; G.hoverTile = null;
    G.dawnT = 0; G.flashVfx = 0; G.flashRed = 0; G.shake = 0; G.tick = 0; G.hudT = 0; G.goalT = 0; G.lowWarned = false;
    G.accS = G.accS || 0; G.accW = G.accW || 0; G.warnedFull = 0; G.clickFx = null; G.dustT = 0; G.smokeT = 0; G.afterTut = null; G.daySnap = null; G.nightSnap = null;
    G.hq.x = HQ.x; G.hq.y = HQ.y; G.hq.maxHp = HQ.maxHp;
    var a = G.ali; a.x = 1094; a.y = 444; var ap = snapSpot(a.x, a.y, 11); a.x = ap.x; a.y = ap.y;
    a.tx = null; a.ty = null; a.path = null; a.pi = 0; a.hp = a.maxHp; a.down = 0; a.inv = 1.2; a.flashCd = 0; a.shotCd = 0; a.gunKick = 0; a.muzzle = 0; a.face = 1; a.moving = false; a.stuck = 0; a.lastHurt = 99; a.walkT = 0;
    var bn = G.bunny; var bp = snapSpot(1016, 474, 11); bn.x = bp.x; bn.y = bp.y; bn.hp = bn.maxHp; bn.down = 0; bn.atkT = 0; bn.swing = 0; bn.chatT = 1.2; bn.say = ''; bn.sayT = 0; bn.stuck = 0; bn.face = 1; bn.moving = false; bn.hx = bn.x; bn.hy = bn.y;
    G.followers = []; spawnCaches(); spawnWildBuffalo(); syncPens();
    E.bossBar.classList.add('hidden'); E.stage.classList.remove('placing'); E.placeHint.classList.add('hidden');
    G.cam.x = WW / 2; G.cam.y = WH / 2; snapCam();
    if (G.day > 1 && !opts.noStipend) {
      G.supplies += D.STIPEND.s; G.water += D.STIPEND.w;
      addFloat(G.hq.x - 24, G.hq.y - 62, '+' + D.STIPEND.s + ' scrap · +' + D.STIPEND.w + ' water', '#ffe6a8');
      toast('Day ' + G.day + ' supplies delivered: +' + D.STIPEND.s + ' scrap, +' + D.STIPEND.w + ' water.', 'good');
    }
    Sound.setMode('prep');
    saveGame(); G.daySnap = snapshot();
    updateObjective(); updateHUD();
    var dd = DAYS[G.day - 1];
    banner('DAY ' + G.day, dd.title, dd.blurb);
    if (!opts.skipPre && dd.pre && dd.pre.length) { Sound.setMode('off'); playDialogue(dd.pre, afterPreDialogue); }
    else afterPreDialogue();
  }
  function afterPreDialogue() {
    if (G.day === 1 && !G.tutorialSeen && !G.completed) { Sound.setMode('off'); showOverlay(E.tutorial); G.afterTut = enterPrep; updateHUD(); }
    else enterPrep();
  }
  function enterPrep() {
    if (G.mode === 'title' || G.mode === 'ending' || G.mode === 'fail') return;
    G.mode = 'prep'; G.modalOpen = 0; Sound.setMode('prep'); updateObjective(); updateHUD(); saveGame();
    if (!G.daySnap) G.daySnap = snapshot();
    setTip('Tap the ground to move Ali. Grab scrap and unload it at the trailer. Tap a build card, then a glowing square.');
  }
  function closeTutorial() {
    if (E.tutorial.classList.contains('hidden')) return;
    hideOverlay(E.tutorial); G.tutorialSeen = true; Sound.play('click');
    var f = G.afterTut; G.afterTut = null; if (f) f(); else updateHUD();
  }

  function startNight() {
    if (!G || G.mode !== 'prep' || G.modalOpen > 0 || dlg.open) return;
    deselectBuild(); Sound.unlock();
    G.mode = 'night'; G.lowWarned = false; G.weather=['clear','rain','fog','clear'][Math.floor(Math.random()*4)]; G.combo=0; G.comboT=0; setTimeout(function(){toast(G.weather==='rain'?'Rain tonight — creeps slog slower.':G.weather==='fog'?'Fog tonight — towers see shorter.':'Clear night — bonus Grit for holding.','warn');},600); G.creeps = []; G.shots = []; G.tracers = []; G.boss = null;
    var waves = DAYS[G.day - 1].waves;
    G.night = { t: 0, wi: 0, nextWaveAt: 1.5, spawnQ: [], totalWaves: waves.length, cleared: 0, bossSpawned: false, bossDead: false };
    Sound.setMode('night'); Sound.play('wave');
    banner('NIGHT ' + G.day, 'Hold the fence', 'They come from the road, the woods, and the creek');
    updateObjective(); updateHUD(); saveGame(); G.nightSnap = snapshot();
    setTip('Tap SHOOT (or press Space) to fire the shotgun. Tap FLASH (or press F) to stun creeps around Ali.');
    toast('Night ' + G.day + ' begins. Hold until sunrise.', 'warn');
  }
  function winNight() {
    if (G.mode !== 'night') return;
    G.mode = 'dawn'; G.dawnT = 1.8; G.stats.nights++; G.night = null; G.creeps = []; G.shots = []; G.tracers = []; G.boss = null; deselectBuild();
    if(G.weather==='clear'){G.grit=(G.grit||0)+8; toast('Clear-night bonus: +8 Grit.','good');} var cb = D.CLEAR_BONUS(G.day); G.supplies = Math.min(9999, G.supplies + cb.s); if (G.water < 9999) G.water = Math.min(9999, G.water + cb.w);
    addFloat(G.hq.x, G.hq.y - 74, 'Night bonus +' + cb.s + ' scrap · +' + cb.w + ' water', '#ffe6a8'); toast('Night ' + G.day + ' held! Bonus: +' + cb.s + ' scrap, +' + cb.w + ' water.', 'good');
    E.bossBar.classList.add('hidden'); Sound.setMode('off'); Sound.play('win');
    banner('SUNRISE', G.day >= 5 ? 'The fifth night is over' : 'Night ' + G.day + ' held', 'The fence is still standing');
    updateHUD(); updateObjective();
  }
  function finishDawn() {
    var day = G.day;
    playDialogue(DAYS[day - 1].post, function () {
      unlockDayClues(day);
      if (day >= 5) { ending(); return; }
      G.hq.hp = Math.min(G.hq.maxHp, G.hq.hp + 10); G.buildings.forEach(function(b){ b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.4); if (b.dog) b.dog.hp = Math.min(b.dog.maxHp || b.dog.hp, b.dog.hp + 30); }); toast('Morning repairs: camp patched up.', 'good'); G.claimed = false;
      startDay(day + 1, { skipPre: false });
    });
  }
  function ending() {
    hideOverlay(E.fail); hideOverlay(E.menu); hideOverlay(E.dialogue);
    G.mode = 'ending'; G.completed = true; G.paused = false; G.boss = null; E.bossBar.classList.add('hidden');
    unlockClue(4, true);
    Sound.setMode('off'); Sound.play('win');
    E.endKick.textContent = ENDING.kicker || 'END OF CHAPTER ONE'; E.endTitle.textContent = ENDING.title || 'THE SILLY RABBIT JOB'; E.endSub.textContent = ENDING.sub || '';
    E.endBody.innerHTML = (ENDING.paragraphs || []).map(function (p) { return '<p>' + p + '</p>'; }).join('');
    var stats = [['Nights held', G.stats.nights], ['Creeps sent packing', G.stats.kills], ['Scrap hauled', G.stats.hauled], ['Things built', G.stats.built], ['Difficulty', (D.DIFFS[G.diff] || D.DIFFS.normal).label]];
    E.endStats.innerHTML = stats.map(function (x) { return '<div class="stat"><b>' + x[1] + '</b>' + x[0] + '</div>'; }).join('');
    E.btnEndNext.textContent = ENDING.nextLabel || 'Next: Live or Let Die';
    saveGame(); updateHUD();
    if (E.ending.classList.contains('hidden')) { E.ending.classList.remove('hidden'); G.modalOpen = 1; }
  }
  function playAgain() {
    if (E.ending.classList.contains('hidden')) return;
    hideOverlay(E.ending); Sound.unlock(); clearSave();
    G = freshRun(); G.diff = settings.diff; G.tutorialSeen = true; G.mode = 'prep'; G.day = 1; G.modalOpen = 0; G.paused = false; G.completed = false;
    updateSoundUI(); startDay(1, { skipPre: true });
  }
  function endingToTitle() { hideOverlay(E.ending); goTitle(); }
  function failNight() {
    if (G.mode !== 'night') return;
    G.mode = 'fail'; G.creeps = []; G.boss = null; G.shots = []; G.tracers = []; E.bossBar.classList.add('hidden'); deselectBuild();
    Sound.setMode('off'); Sound.play('hurt'); updateHUD();
    E.failStats.innerHTML = '<div class="stat"><b>Day ' + G.day + '</b>Night lost</div><div class="stat"><b>' + G.stats.kills + '</b>Creeps sent packing</div><div class="stat"><b>' + countType('camper') + '</b>Campers</div><div class="stat"><b>' + countType('dog') + '</b>Watchdogs</div>';
    if (E.fail.classList.contains('hidden')) showOverlay(E.fail);
  }
  function retryNight() {
    if (G.mode !== 'fail') return;
    var snap = G.nightSnap || G.daySnap; hideOverlay(E.fail); Sound.unlock(); Sound.play('click');
    if (!snap) { goTitle(); return; }
    var d = snap.day; loadInto(snap); G.claimed = !!snap.claimed; startDay(d, { skipPre: true, noStipend: true, fromRetry: true });
  }
  function failToTitle() { hideOverlay(E.fail); goTitle(); }
  function goTitle() {
    dlg.open = false; dlg.list = []; dlg.done = null;
    ['dialogue', 'tutorial', 'howto', 'notes', 'menu', 'fail', 'ending'].forEach(function (id) { E[id].classList.add('hidden'); });
    var s = readSave();
    if (s) loadInto(s); else G = freshRun();
    G.mode = 'title'; G.modalOpen = 0; G.paused = false; G.night = null; G.boss = null; G.creeps = []; G.buildSel = null; G.afterTut = null;
    E.stage.classList.remove('placing'); E.placeHint.classList.add('hidden'); E.bossBar.classList.add('hidden');
    E.title.classList.remove('hidden');
    E.btnContinue.classList.toggle('hidden', !s);
    if (s) E.btnContinue.textContent = s.completed ? 'Continue · Chapter End' : 'Continue · Day ' + s.day + ' / 5';
    updateSoundUI(); updateHUD(); Sound.setMode('title');
  }

  /* ---------------- gameplay update: helpers, Ali, Bunny, buffalo, dogs, towers ---------------- */
  function addFloat(x, y, txt, col) { G.floats.push({ x: x, y: y, txt: txt, col: col || '#ffe6a8', t: 1.1, max: 1.1 }); if (G.floats.length > 44) G.floats.shift(); }
  function addParticles(x, y, n, col, spd, type) {
    for (var i = 0; i < n; i++) { var a = Math.random() * TAU, sp = spd * (0.4 + Math.random() * 0.8); G.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 18, life: 0.45 + Math.random() * 0.45, max: 0.9, col: col, size: 1.8 + Math.random() * 2.6, type: type || 'dot' }); if (G.particles.length > 280) G.particles.shift(); }
  }
  function updateVfx(dt) {
    var i;
    for (i = G.particles.length - 1; i >= 0; i--) { var p = G.particles[i]; p.life -= dt; if (p.life <= 0) { G.particles.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.type === 'smoke') { p.vx += 4 * dt; p.vy -= 2 * dt; } else { p.vy += 90 * dt; p.vx *= 0.985; } }
    for (i = G.floats.length - 1; i >= 0; i--) { var f = G.floats[i]; f.t -= dt; f.y -= 26 * dt; if (f.t <= 0) G.floats.splice(i, 1); }
    if (G.clickFx) { G.clickFx.t -= dt; if (G.clickFx.t <= 0) G.clickFx = null; }
    for (i = G.tracers.length - 1; i >= 0; i--) { G.tracers[i].t -= dt; if (G.tracers[i].t <= 0) G.tracers.splice(i, 1); }
    if (G.flashVfx > 0) G.flashVfx = Math.max(0, G.flashVfx - dt);
    if (G.flashRed > 0) G.flashRed = Math.max(0, G.flashRed - dt * 1.6);
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 14);
    for (i = 0; i < G.buildings.length; i++) if (G.buildings[i].flash > 0) G.buildings[i].flash = Math.max(0, G.buildings[i].flash - dt * 1.5);
    for (i = 0; i < G.creeps.length; i++) if (G.creeps[i].flash > 0) G.creeps[i].flash = Math.max(0, G.creeps[i].flash - dt * 1.8);
    var target = G.mode === 'night' ? 1 : 0; G.nightAlpha += (target - G.nightAlpha) * Math.min(1, dt * 2.4); if (G.nightAlpha < 0.004) G.nightAlpha = 0;
  }
  function updateAli(dt) {
    var a = G.ali;
    if (a.flashCd > 0) a.flashCd = Math.max(0, a.flashCd - dt);
    if (a.shotCd > 0) a.shotCd = Math.max(0, a.shotCd - dt);
    if (a.gunKick > 0) a.gunKick = Math.max(0, a.gunKick - dt);
    if (a.muzzle > 0) a.muzzle = Math.max(0, a.muzzle - dt);
    if (a.inv > 0) a.inv = Math.max(0, a.inv - dt);
    if (a.down > 0) {
      a.down -= dt; a.moving = false; a.tx = null; a.ty = null;
      if (a.down <= 0) { var sp0 = snapSpot(G.hq.x - 66, G.hq.y + 94, 11); a.x = sp0.x; a.y = sp0.y; a.path = null; a.hp = a.maxHp; a.inv = 2.4; Sound.play('goal'); toast('Ali is back on her feet.', 'good'); addFloat(a.x, a.y - 56, 'back up!', '#8ce0d5'); }
      return;
    }
    a.lastHurt += dt;
    if (a.hp < a.maxHp && a.lastHurt > 5) a.hp = Math.min(a.maxHp, a.hp + 5 * dt);
    var kx = 0, ky = 0;
    if (keys.KeyA || keys.ArrowLeft) kx -= 1; if (keys.KeyD || keys.ArrowRight) kx += 1; if (keys.KeyW || keys.ArrowUp) ky -= 1; if (keys.KeyS || keys.ArrowDown) ky += 1;
    if (kx || ky) {
      a.tx = null; a.ty = null; a.path = null; var kl = Math.hypot(kx, ky) || 1; kx /= kl; ky /= kl;
      var ks = 146 * dt, km = moveCircle(a, kx * ks, ky * ks, 11, true);
      a.moving = km > ks * 0.15; if (a.moving) { a.walkT += dt; if (Math.abs(kx) > 0.1) a.face = kx < 0 ? -1 : 1; }
    } else if (a.tx != null) {
      var wpx = a.tx, wpy = a.ty, finalLeg = true;
      if (a.path && a.pi < a.path.length) {
        var wp2 = a.path[a.pi]; wpx = wp2.c * T + 20; wpy = wp2.r * T + 20; finalLeg = false;
        if (Math.hypot(wpx - a.x, wpy - a.y) < 8) { a.pi++; a.stuck = 0; if (a.pi >= a.path.length) a.path = null; }
      }
      var dx = wpx - a.x, dy = wpy - a.y, dd = Math.hypot(dx, dy);
      if (dd < (finalLeg ? 5 : 1)) { if (finalLeg) { a.tx = null; a.ty = null; a.path = null; a.moving = false; a.stuck = 0; } }
      else {
        var sp = Math.min(dd, 136 * dt), mv = moveCircle(a, dx / dd * sp, dy / dd * sp, 11, true);
        a.moving = mv > sp * 0.2;
        if (a.moving) { a.walkT += dt; if (Math.abs(dx) > 1.5) a.face = dx < 0 ? -1 : 1; a.stuck = 0; }
        else { a.stuck += dt; if (a.stuck > 0.3) { a.tx = null; a.ty = null; a.path = null; a.moving = false; a.stuck = 0; } }
      }
    } else { a.moving = false; a.path = null; }
    /* pickup caches */
    for (var i = 0; i < G.caches.length; i++) {
      var o = G.caches[i]; if (o.amt <= 0) continue;
      if (Math.hypot(o.x - a.x, o.y - a.y) < 26) {
        var space = G.packCap - G.pack;
        if (space > 0) {
          var take = Math.min(space, o.amt); o.amt -= take; G.pack += take;
          addFloat(o.x, o.y - 22, '+' + take + ' scrap', '#ffe6a8'); sfx('pickup', 0.04); addParticles(o.x, o.y - 6, 4, '#ffe08a', 65);
          if (o.amt <= 0) o.gone = 20 + Math.random() * 8;
          if (G.pack >= G.packCap) { addFloat(a.x, a.y - 60, 'PACK FULL', '#ffd2c8'); toast('Pack full. Unload at the trailer porch.', 'warn'); }
          updateHUD();
        } else if (G.tick - (G.warnedFull || -9) > 2.4) { G.warnedFull = G.tick; sfx('nope', 0.5); toast('Pack full. Unload at the trailer porch.', 'warn'); }
      }
    }
    /* unload at trailer */
    if (G.pack > 0 && Math.hypot(a.x - DEPOSIT.x, a.y - DEPOSIT.y) < 52) {
      var amt = Math.floor(G.pack); G.pack = 0; G.supplies = Math.min(9999, G.supplies + amt); G.stats.hauled += amt;
      addFloat(a.x, a.y - 58, '+' + amt + ' scrap unloaded', '#ffe6a8'); addParticles(DEPOSIT.x, DEPOSIT.y - 4, 10, '#ffe08a', 85); Sound.play('deposit'); toast('Unloaded ' + amt + ' scrap into the stash.', 'good'); updateHUD();
      if (G.mode === 'prep') saveGame();
    }
    G.dustT -= dt; if (a.moving && G.dustT <= 0) { G.dustT = 0.17; G.particles.push({ x: a.x - a.face * 6, y: a.y + 2, vx: -a.face * 8 + (Math.random() - 0.5) * 10, vy: -8 - Math.random() * 8, life: 0.35, max: 0.35, col: 'rgba(214,196,160,.75)', size: 2.4, type: 'dot' }); }
  }
  function updateCaches(dt) {
    for (var i = 0; i < G.caches.length; i++) {
      var o = G.caches[i]; if (o.amt > 0) continue;
      o.gone -= dt;
      if (o.gone <= 0) { o.amt = 9 + Math.floor(G.day * 0.7) + (o.seed % 3); o.gone = 0; }
    }
  }

  var CHAT = [
    ["Tap the ground. I'll keep hammering.", "Scrap's out in the weeds. Haul it back to the porch.", "See that big one? Water buffalo. Walk up slow and calm it.", "You build. I'll watch the road."],
    ["Did you see a rabbit around here? ...Just asking.", "The crew's got questions. I've got a few of my own.", "That gatepost's sturdy. Real sturdy.", "Campers find scrap. Solar rigs find more."],
    ["Leon's following paper. I'm following the fence line.", "I was fifteen. I'm not fifteen anymore.", "If that rabbit walked off, I want to know who walked it.", "Keep the lantern towers fed with water."],
    ["I don't sleep much. Never did, after that night.", "Something long is coming. I can feel it in my teeth.", "Ali. If you know something...", "Big one tonight. Bigger than the others."],
    ["Last night. Then we settle it.", "The rabbit was the only thing that stayed still.", "I ain't going anywhere. Yet.", "Three lantern towers. Three dogs. Keep FLASH ready."]
  ];
  var NIGHT_CHAT = ["They're coming! Hold the line!", "Flash the big one! Stun him!", "I got your left side, Ali!", "Give it both barrels, Ali!", "They don't like the dogs!", "Keep that porch light burning!"];
  function updateBunny(dt) {
    var b = G.bunny; if (!b) return;
    b.swing = Math.max(0, b.swing - dt); if (b.sayT > 0) b.sayT -= dt; b.atkT = Math.max(0, b.atkT - dt);
    if (b.down > 0) { b.down -= dt; b.moving = false; if (b.down <= 0) { b.hp = b.maxHp; b.say = "I'm up. I'm up."; b.sayT = 2.2; addFloat(b.x, b.y - 84, 'up!', '#ffe6a8'); } return; }
    b.chatT -= dt;
    if (b.chatT <= 0 && b.sayT <= 0) {
      b.chatT = G.mode === 'night' ? 13 + Math.random() * 6 : 9 + Math.random() * 6;
      var pool = G.mode === 'night' ? NIGHT_CHAT : CHAT[G.day - 1], line = pool[0], tries = 0;
      do { line = pick(pool); tries++; } while (line === b.say && tries < 5);
      b.say = line; b.sayT = 3.4;
    }
    var target = null, td = 1e9, i, e;
    if (G.mode === 'night') { for (i = 0; i < G.creeps.length; i++) { e = G.creeps[i]; if (e.dead) continue; var d = Math.hypot(e.x - b.x, e.y - b.y); if (d < td && d < 230) { td = d; target = e; } } }
    if (target) {
      var dx = target.x - b.x, dy = target.y - b.y, dd = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 1.5) b.face = dx < 0 ? -1 : 1;
      if (dd > 42) {
        var sp = Math.min(dd - 38, 76 * dt), mv = moveCircle(b, dx / dd * sp, dy / dd * sp, 10, true);
        b.moving = mv > sp * 0.2; if (b.moving) b.walkT = (b.walkT || 0) + dt;
        if (!b.moving) b.stuck += dt; else b.stuck = 0;
        if (b.stuck > 0.5) { b.stuck = 0; b.atkT = 0.9; b.swing = 0.24; if (dd < 96) { sfx('hammer', 0.15); hurtCreep(target, 16, 'bunny'); addParticles(target.x, target.y - 16, 3, '#ffe6a8', 60); } }
      } else {
        b.moving = false; b.stuck = 0;
        if (b.atkT <= 0) { b.atkT = 0.95; b.swing = 0.24; sfx('hammer', 0.15); hurtCreep(target, 16, 'bunny'); addParticles(target.x, target.y - 16, 3, '#ffe6a8', 60); }
      }
    } else {
      var hx = b.hx == null ? G.hq.x - 140 : b.hx, hy = b.hy == null ? G.hq.y + 116 : b.hy, rdx = hx - b.x, rdy = hy - b.y, rd = Math.hypot(rdx, rdy);
      if (rd > 20) { var rsp = Math.min(rd - 16, 72 * dt), rm = moveCircle(b, rdx / rd * rsp, rdy / rd * rsp, 10, true); b.moving = rm > rsp * 0.2; if (b.moving) b.walkT = (b.walkT || 0) + dt; if (Math.abs(rdx) > 1.5) b.face = rdx < 0 ? -1 : 1; }
      else b.moving = false;
    }
  }

  /* ---------------- buffalo ---------------- */
  function updateWild(w, dt) {
    if (w.calm > 0) {
      w.moving = false;
      if (G.ali.down > 0 || Math.hypot(G.ali.x - w.x, G.ali.y - w.y) > 94) { w.calm = 0; addFloat(w.x, w.y - 36, '...', '#cfe6df'); return; }
      w.calm -= dt;
      if (w.calm <= 0) {
        w.calm = 0;
        if (G.buffalo + G.followers.length >= capBuffalo()) { addFloat(w.x, w.y - 36, 'Corral full', '#ffb3a8'); toast('The corral is full. Build a Water Trough for +3 spaces.', 'warn'); w.wait = 2; return; }
        var idx = G.wild.indexOf(w); if (idx >= 0) G.wild.splice(idx, 1);
        w.follow = true; w.moving = false; w.wait = 0; G.followers.push(w);
        Sound.play('moo'); addFloat(w.x, w.y - 38, 'Following you', '#8ce0d5'); toast('The buffalo is following you. Lead it to the corral.', 'good');
        if (G.followers.length === 1) setTip('Lead the buffalo into the corral pen, left of the trailer.');
      }
      return;
    }
    if (w.wait > 0) { w.wait -= dt; w.moving = false; return; }
    var dx = w.tx - w.x, dy = w.ty - w.y, dd = Math.hypot(dx, dy);
    if (dd < 5) {
      w.moving = false; var nx = w.hx + (Math.random() * 2 - 1) * 60, ny = w.hy + (Math.random() * 2 - 1) * 46, p = snapSpot(nx, ny, 14);
      w.tx = p.x; w.ty = p.y; w.wait = 1.4 + Math.random() * 3.2; return;
    }
    var sp = Math.min(dd, 15 * dt), mv = moveCircle(w, dx / dd * sp, dy / dd * sp, 14, true);
    w.moving = mv > sp * 0.2;
    if (w.moving) { w.walkT += dt; if (Math.abs(dx) > 1.2) w.dir = dx < 0 ? -1 : 1; }
    else { w.wait = 0.4; w.tx = w.x; w.ty = w.y; }
    if (G.ali.down <= 0 && Math.hypot(G.ali.x - w.x, G.ali.y - w.y) < 46) { w.calm = 1.35; w.wait = 0; w.tx = w.x; w.ty = w.y; w.moving = false; sfx('moo', 1.1); addFloat(w.x, w.y - 38, 'Hold still...', '#ffe6a8'); }
  }
  function updateFollower(w, i, dt) {
    var lead = i === 0 ? G.ali : G.followers[i - 1];
    var cdx = Math.max(CORRAL.x0 - w.x, 0, w.x - CORRAL.x1), cdy = Math.max(CORRAL.y0 - w.y, 0, w.y - CORRAL.y1);
    if (Math.hypot(cdx, cdy) < 36) {
      if (G.buffalo < capBuffalo()) {
        G.followers.splice(i, 1); G.buffalo++; G.pens.push(makePen()); Sound.play('moo');
        addFloat(CORRAL.cx, CORRAL.y0 - 8, 'Buffalo penned!', '#8ce0d5'); toast('Water buffalo penned (' + G.buffalo + '/' + capBuffalo() + '). +1 water every 6s.', 'good');
        addParticles(CORRAL.cx, CORRAL.cy - 10, 12, '#9fe8df', 90); updateHUD(); updateObjective(); if (G.mode === 'prep') saveGame();
        return;
      } else if (G.tick - (G.warnedFull || -9) > 2.4) { G.warnedFull = G.tick; toast('The corral is full. Build a Water Trough for +3 spaces.', 'warn'); }
    }
    if (G.ali.down > 0) { w.moving = false; return; }
    var dx = lead.x - w.x, dy = lead.y - w.y, dd = Math.hypot(dx, dy), stop = 40;
    if (dd > stop + 4) {
      var want = dd - stop, sp = Math.min(want, (dd > 140 ? 98 : 78) * dt), mv = moveCircle(w, dx / dd * sp, dy / dd * sp, 12, true);
      w.moving = mv > sp * 0.2;
      if (w.moving) { w.walkT += dt; if (Math.abs(dx) > 1.2) w.dir = dx < 0 ? -1 : 1; w.wait = 0; }
      else { w.wait += dt; if (w.wait > 0.55 && dd > 70) { var np = snapSpot(lead.x - 30, lead.y + 24, 12); if (np.x !== undefined) { w.x = np.x; w.y = np.y; w.wait = 0; w.tx = np.x; w.ty = np.y; addParticles(np.x, np.y, 4, 'rgba(214,196,160,.8)', 40); } else w.wait = 0; } }
    } else { w.moving = false; w.wait = 0; }
  }
  function updateBuffalo(dt) {
    var i;
    for (i = G.wild.length - 1; i >= 0; i--) updateWild(G.wild[i], dt);
    for (i = G.followers.length - 1; i >= 0; i--) updateFollower(G.followers[i], i, dt);
    for (i = 0; i < G.pens.length; i++) {
      var p = G.pens[i];
      if (p.wait > 0) { p.wait -= dt; p.moving = false; continue; }
      var dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
      if (d < 4) { p.moving = false; p.wait = 1 + Math.random() * 3; p.tx = lerp(906, 974, Math.random()); p.ty = lerp(510, 582, Math.random()); }
      else { var sp = Math.min(d, 14 * dt); p.x += dx / d * sp; p.y += dy / d * sp; p.moving = true; p.walkT += dt; if (Math.abs(dx) > 0.6) p.dir = dx < 0 ? -1 : 1; }
    }
  }

  /* ---------------- dogs, towers, shots, production ---------------- */
  function updateDogs(dt) {
    for (var i = 0; i < G.buildings.length; i++) {
      var b = G.buildings[i]; if (b.type !== 'dog' || !b.dog) continue;
      var d = b.dog, hx = b.x, hy = b.y + 14;
      if (d.hp <= 0) { if (d.rest > 0) { d.rest -= dt; d.moving = false; if (d.rest <= 0) { d.hp = d.maxHp; d.rest = 0; addFloat(d.x, d.y - 26, 'up!', '#ffe6a8'); sfx('bark', 0.2); } } continue; }
      d.atkT = Math.max(0, d.atkT - dt);
      var best = null, bd = 1e9;
      for (var c = 0; c < G.creeps.length; c++) { var e = G.creeps[c]; if (e.dead) continue; if (Math.hypot(e.x - hx, e.y - hy) < 178) { var dd2 = Math.hypot(e.x - d.x, e.y - d.y); if (dd2 < bd) { bd = dd2; best = e; } } }
      if (best && G.mode === 'night') {
        d.rest = 0;
        var dx = best.x - d.x, dy = best.y - d.y, dist2 = Math.hypot(dx, dy) || 1; if (Math.abs(dx) > 1.2) d.face = dx < 0 ? -1 : 1;
        if (dist2 > 27) {
          var sp = Math.min(dist2 - 23, 98 * dt), nx = d.x + dx / dist2 * sp, ny = d.y + dy / dist2 * sp;
          if (Math.hypot(nx - hx, ny - hy) <= 172) { var mv = moveCircle(d, nx - d.x, ny - d.y, 9, true); d.moving = mv > 0.01; if (d.moving) d.walkT += dt; }
          else d.moving = false;
        } else {
          d.moving = false;
          if (d.atkT <= 0) { d.atkT = 0.72; var boost = nearTrough(hx, hy, 160), dmg = (8 + G.day * 0.8) * (boost ? 1.25 : 1); hurtCreep(best, dmg, 'dog'); sfx('bite', 0.07); addParticles(best.x, best.y - 14, 2, '#ffe6a8', 60); addFloat(best.x + 8, best.y - 30, boost ? '-bites!' : '-bite', boost ? '#8ce0d5' : '#ffe6a8'); }
        }
      } else {
        var rdx = hx - d.x, rdy = hy - d.y, rd = Math.hypot(rdx, rdy);
        if (rd > 16) { d.rest = 0; var rsp = Math.min(rd - 12, 70 * dt), rm = moveCircle(d, rdx / rd * rsp, rdy / rd * rsp, 9, true); d.moving = rm > 0.01; if (d.moving) d.walkT += dt; if (Math.abs(rdx) > 1.2) d.face = rdx < 0 ? -1 : 1; }
        else { d.moving = false; d.rest = 1; }
        if (d.hp < d.maxHp) d.hp = Math.min(d.maxHp, d.hp + 4 * dt);
      }
    }
  }
  function hurtDog(b, dmg) {
    var d = b.dog; if (!d || d.hp <= 0) return;
    d.hp -= dmg;
    if (d.hp <= 0) { d.hp = 0; d.rest = 5.5; d.moving = false; Sound.play('dogdown'); addFloat(b.x, b.y - 32, 'knocked out', '#ffb3a8'); toast(b.dogName + ' the watchdog is down!', 'warn'); }
  }
  function updateTowers(dt) {
    for (var i = 0; i < G.buildings.length; i++) {
      var b = G.buildings[i]; if (b.type !== 'lantern') continue;
      b.cd -= dt;
      if (b.cd <= 0) {
        var best = null, bd = 1e9;
        for (var c = 0; c < G.creeps.length; c++) { var e = G.creeps[c]; if (e.dead) continue; var d = Math.hypot(e.x - b.x, e.y - b.y); if (d <= 192 && d < bd) { bd = d; best = e; } }
        if (best) { b.cd = 1.05; G.shots.push({ x: b.x, y: b.y - 34, px: b.x, py: b.y - 34, target: best, tx: best.x, ty: best.y - 12, sp: 435, dmg: 13 + G.day * 1.5, life: 1.5 }); Sound.play('tower'); }
        else b.cd = 0.1;
      }
    }
  }
  function updateShots(dt) {
    for (var i = G.shots.length - 1; i >= 0; i--) {
      var s = G.shots[i]; s.px = s.x; s.py = s.y; s.life -= dt;
      if (s.target && !s.target.dead) { s.tx = s.target.x; s.ty = s.target.y - 14; }
      var dx = s.tx - s.x, dy = s.ty - s.y, dd = Math.hypot(dx, dy), step = s.sp * dt;
      if (dd <= step + 6) { if (s.target && !s.target.dead) { hurtCreep(s.target, s.dmg, 'tower'); addParticles(s.tx, s.ty, 4, '#ffe08a', 70); } G.shots.splice(i, 1); continue; }
      s.x += dx / dd * step; s.y += dy / dd * step;
      if (s.life <= 0) G.shots.splice(i, 1);
    }
  }
  function updateProduction(dt) {
    if (G.mode === 'prep') { G.prepT = (G.prepT || 0) + dt; if (G.prepT > 300) { if (!G.duskWarned) { G.duskWarned = true; toast('Dusk. Campers, solar and buffalo rest — build, gather, or start the night.', 'warn'); } return; } }
    var i, b;
    for (i = 0; i < G.buildings.length; i++) {
      b = G.buildings[i];
      if (b.type === 'camper' || b.type === 'solar') {
        b.incT -= dt;
        if (b.incT <= 0) { b.incT = b.type === 'solar' ? 5 : 8; if (G.supplies < 9999) { G.supplies += 1; addFloat(b.x + (Math.random() * 14 - 7), b.y - 50, '+1', '#ffe08a'); } }
      }
    }
    if (G.buffalo > 0) {
      G.accW += dt * (G.buffalo / 6) * (1 + 0.2 * countType('trough'));
      var whole = Math.floor(G.accW);
      if (whole > 0) { G.accW -= whole; if (G.water < 9999) { G.water = Math.min(9999, G.water + whole); addFloat(CORRAL.cx + (Math.random() * 30 - 15), CORRAL.y0 - 4, '+' + whole + ' water', '#8ce0d5'); } }
    }
    G.smokeT -= dt;
    if (G.smokeT <= 0) { G.smokeT = 0.42; G.particles.push({ type: 'smoke', x: G.hq.x - 43 + Math.random() * 5, y: G.hq.y - 68, vx: 5 + Math.random() * 6, vy: -16 - Math.random() * 8, life: 2.4, max: 2.4, size: 4 + Math.random() * 3.4 }); }
  }
  function checkGoals(dt) {
    G.goalT -= dt; if (G.goalT > 0) return; G.goalT = 0.25;
    if (G.mode !== 'prep') return;
    if (!G.claimed && goalsMet(G.day)) {
      var r = DAYS[G.day - 1].reward; G.claimed = true; G.supplies += r.s; G.water += r.w;
      Sound.play('reward'); toast('Camp goals complete! +' + r.s + ' scrap, +' + r.w + ' water', 'good');
      addFloat(G.hq.x - 10, G.hq.y - 72, 'Goals complete!', '#ffe6a8'); addParticles(G.hq.x, G.hq.y - 36, 16, '#ffe08a', 120);
      saveGame(); updateHUD();
    }
    updateObjective();
  }

  /* ---------------- creeps, night waves, damage, flash ---------------- */
  function distToHq(e) {
    var x0 = HQ.c * T, y0 = HQ.r * T, x1 = x0 + HQ.w * T, y1 = y0 + HQ.h * T;
    var dx = Math.max(x0 - e.x, 0, e.x - x1), dy = Math.max(y0 - e.y, 0, e.y - y1);
    return Math.hypot(dx, dy);
  }
  function adjacentBuilding(e) {
    var best = null, bd = 54;
    for (var i = 0; i < G.buildings.length; i++) { var b = G.buildings[i], d = Math.hypot(b.x - e.x, b.y - e.y); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  function repathCreep(e) {
    var tc = clamp(Math.floor(e.x / T), 0, COLS - 1), tr = clamp(Math.floor(e.y / T), 0, ROWS - 1);
    var p = bfsPath(tc, tr, false); if (!p) p = bfsPath(tc, tr, true);
    e.path = p; e.pi = 0; e.repath = false; e.snagT = 0; e.target = null;
  }
  function spawnCreep(type, laneKey) {
    var def = D.CREEP[type]; if (!def) return null;
    var lane = D.LANES[laneKey] || D.LANES.road, diff = D.DIFFS[G.diff] || D.DIFFS.normal;
    var hp = Math.round(def.hp * D.HP_MUL[G.day - 1] * diff.hp);
    var e = { id: G.uid++, type: type, def: def, x: lane.x + (Math.random() * 2 - 1) * 16, y: lane.y + (Math.random() * 2 - 1) * 14, hp: hp, maxHp: hp,
      speed: def.speed, dmg: def.dmg * D.DMG_MUL[G.day - 1] * diff.dmg, r: def.r, lane: laneKey, path: null, pi: 0, repath: true, atkCd: 0.35, flash: 0, stun: 0,
      anim: Math.random() * 6, moving: false, target: null, dead: false, enraged: false, aliCd: 0.5, bnCd: 0.5, snagT: 0, attackT: 0, face: 1 };
    var p = snapSpot(e.x, e.y, 10); e.x = Math.max(18, Math.min(WW - 18, p.x)); e.y = Math.max(18, Math.min(WH - 18, p.y));
    G.creeps.push(e);
    if (def.boss) {
      G.boss = e; if (G.night) G.night.bossSpawned = true;
      E.bossBar.classList.remove('hidden'); E.bossFill.style.width = '100%'; sfx('boss', 0.2);
      banner('THE LONG WEIRDO', 'He walks like a fence gate in a windstorm', 'Keep FLASH ready for him');
      toast('The Long Weirdo is here! Flash him and focus your towers.', 'warn');
    }
    return e;
  }
  function hurtCreep(e, dmg, src) {
    if (!e || e.dead) return;
    if(src==='dog')dmg*=((G.upgrades&&G.upgrades.dogs)?1.15:1)*(G.whistleT>0?1.6:1); if(src==='tower')dmg*=((G.upgrades&&G.upgrades.towers)?1.15:1)*(G.surgeT>0?1.35:1); if(!e.def.boss && Math.random()<0.10){ dmg*=1.8; addFloat(e.x,e.y-58,'CRIT!','#ffd166'); }     e.hp -= dmg; e.flash = src === 'gun' ? 0.3 : 0.16;
    if (e.def.boss && !e.enraged && e.hp < e.maxHp * 0.45 && e.hp > 0) {
      e.enraged = true; e.speed *= 1.22; Sound.play('roar'); toast('The Long Weirdo is enraged! Keep FLASH ready.', 'warn'); banner('ENRAGED', 'The Long Weirdo', 'He is faster now'); G.shake = Math.max(G.shake, 5);
    }
    if (e.hp <= 0) killCreep(e, src);
  }
  function killCreep(e, src) {
    if (e.dead) return;
    e.dead = true; G.stats.kills++; G.combo=(G.comboT>0?G.combo+1:1); G.comboT=4; G.bestCombo=Math.max(G.bestCombo||0,G.combo); var gg=e.def.boss?25:(G.combo>=10?3:G.combo>=5?2:1); G.grit=(G.grit||0)+gg; if(G.combo>0&&G.combo%10===0){addFloat(e.x,e.y-70,G.combo+' COMBO +'+gg+' GRIT','#ffd166'); toast(G.combo+'-kill combo! Grit banked.','good');}
    addParticles(e.x, e.y - 16, e.def.boss ? 26 : 8, e.def.boss ? '#ffd7b0' : '#cfe0d2', e.def.boss ? 190 : 90);
    addFloat(e.x, e.y - (e.def.boss ? 84 : 34), e.def.boss ? 'DOWN!' : 'poof', '#ffe6a8');
    if (e.def.boss) {
      G.boss = null; E.bossBar.classList.add('hidden'); G.supplies = Math.min(9999, G.supplies + 15); if (G.water < 9999) G.water += 10;
      addFloat(e.x, e.y - 100, '+15 scrap · +10 water', '#ffe6a8'); toast('The Long Weirdo is face-down in the gravel!', 'good');
      Sound.play('reward'); banner('THE LONG WEIRDO IS DOWN', 'He walks no more', 'The rest are just weirdos'); G.shake = Math.max(G.shake, 6);
      updateHUD();
    } else sfx('creepdie', 0.06);
  }
  function hurtBuilding(b, dmg) {
    if (!b || b.hp <= 0) return;
    b.hp -= dmg; b.flash = 0.22;
    if (b.hp <= 0) {
      b.hp = 0; var nm = b.def.name; removeBuilding(b);
      addParticles(b.x, b.y - 14, 14, '#d9c29a', 115); sfx('creepdie', 0.12); toast(nm + ' broke!', 'warn'); updateObjective(); updateHUD();
    }
  }
  function hurtHq(dmg) {
    if (G.mode !== 'night') return;
    G.hq.hp -= dmg; G.flashRed = Math.min(1, G.flashRed + 0.5); G.shake = Math.max(G.shake, 3.2);
    if (G.hq.hp > 0 && G.hq.hp / G.hq.maxHp < 0.35 && !G.lowWarned) { G.lowWarned = true; toast('The trailer is taking heavy damage!', 'warn'); }
    if (G.hq.hp > 0 && G.hq.hp <= 25 && !G.fmUsed) { G.fmUsed = true; G.hq.hp = Math.min(G.hq.maxHp, G.hq.hp + 15); G.creeps.forEach(function(e){ e.stun = Math.max(e.stun, e.def.boss ? 1.6 : 2.9); }); banner('FIELD MARSHALL', 'Coffee can wait', 'Moss, gold stars, one steady hand on the fence'); toast('Field Marshall steadies the fence. +15 rig, creeps stunned. Once a run.', 'good'); Sound.play('flash'); }
    if (G.hq.hp <= 0) { G.hq.hp = 0; failNight(); }
  }
  function hurtAli(dmg) {
    var a = G.ali; if (!a || a.inv > 0 || a.down > 0 || G.mode !== 'night') return;
    a.hp -= dmg; a.lastHurt = 0; a.inv = 0.45; sfx('hurt', 0.12); addFloat(a.x, a.y - 62, '-' + Math.round(dmg), '#ff9c8a');
    if (a.hp <= 0) { a.hp = 0; a.down = 4.2; a.tx = null; a.ty = null; a.moving = false; deselectBuild(); Sound.play('dogdown'); addFloat(a.x, a.y - 64, 'knocked down!', '#ffb3a8'); toast('Ali is down! She will be up in a moment.', 'warn'); }
  }
  function hurtBunny(dmg) {
    var b = G.bunny; if (!b || b.down > 0) return;
    b.hp -= dmg; addFloat(b.x, b.y - 86, '-' + Math.round(dmg), '#ffbaa8');
    if (b.hp <= 0) { b.hp = 0; b.down = 6; b.swing = 0; b.moving = false; sfx('dogdown', 0.3); addFloat(b.x, b.y - 88, 'knocked down!', '#ffb3a8'); toast('Bunny Man is knocked down!', 'warn'); }
  }
  function doFlash() {
    if (!G || G.mode !== 'night' || G.ali.flashCd > 0 || G.ali.down > 0) return;
    Sound.unlock(); G.ali.flashCd = FLASH_CD; G.flashVfx = 0.55; Sound.play('flash');
    var hit = 0;
    for (var i = 0; i < G.creeps.length; i++) {
      var e = G.creeps[i]; if (e.dead) continue;
      if (Math.hypot(e.x - G.ali.x, e.y - G.ali.y) <= FLASH_RADIUS) { e.stun = Math.max(e.stun, e.def.boss ? 1.6 : 2.9); e.flash = 0.25; hit++; addFloat(e.x, e.y - (e.def.boss ? 82 : 48), 'STUNNED', '#fff3c0'); }
    }
    addParticles(G.ali.x, G.ali.y - 16, 16, '#fff3c0', 210, 'spark');
    if (hit) toast('Flash! ' + hit + ' creep' + (hit > 1 ? 's' : '') + ' stunned.', 'good'); else toast('Flash! No creeps in range.', 'warn');
    updateHUD();
  }
  function doShoot() {
    if (!G || G.mode !== 'night' || G.ali.shotCd > 0 || G.ali.down > 0 || G.modalOpen > 0) return;
    var a = G.ali, i, e, best = null, bd = 1e9;
    for (i = 0; i < G.creeps.length; i++) { e = G.creeps[i]; if (e.dead) continue; var d = Math.hypot(e.x - a.x, e.y - a.y); if (d <= GUN.range && d < bd) { bd = d; best = e; } }
    if (!best) { sfx('nope', 0.35); addFloat(a.x, a.y - 64, 'No creep in range', '#ffd2c8'); return; }
    Sound.unlock();
    a.shotCd = GUN.cd; a.gunKick = 0.24; a.muzzle = 0.1;
    var dx = best.x - a.x, dy = best.y - a.y, dd = Math.hypot(dx, dy) || 1, ux = dx / dd, uy = dy / dd;
    if (Math.abs(dx) > 2) a.face = dx < 0 ? -1 : 1;
    var dmg = Math.round(GUN.dmg + G.day * GUN.perDay);
    var bx0 = best.x, by0 = best.y, tx = bx0, ty = by0 - 14, mx = a.x + a.face * 32, my = a.y - 33, k, perpX = -uy, perpY = ux;
    for (k = 0; k < 7; k++) {
      var off = (Math.random() * 2 - 1) * 26;
      G.tracers.push({ x1: mx, y1: my, x2: tx + perpX * off, y2: ty + perpY * off, t: 0.13, max: 0.13 });
    }
    addParticles(tx, ty, 7, '#fff0c0', 150, 'spark'); addParticles(mx, my, 3, '#e6e2d8', 46, 'smoke');
    Sound.play('shotgun'); G.shake = Math.max(G.shake, 2.2);
    hurtCreep(best, dmg, 'gun'); best.flash = 0.3;
    if (!best.dead) { var kn = best.def.boss ? GUN.bossKnock : GUN.knock; moveCircle(best, ux * kn, uy * kn, best.r, false); }
    addFloat(bx0 + (Math.random() * 10 - 5), by0 - (best.def.boss ? 86 : 44), '-' + dmg, '#fff3c0');
    for (i = 0; i < G.creeps.length; i++) {
      e = G.creeps[i]; if (e.dead || e === best) continue;
      if (Math.hypot(e.x - bx0, e.y - by0) <= GUN.splash) {
        var sd = Math.round(dmg * GUN.splashMul);
        hurtCreep(e, sd, 'gun'); e.flash = 0.24;
        addFloat(e.x + (Math.random() * 8 - 4), e.y - (e.def.boss ? 86 : 44), '-' + sd, '#ffe2a2');
      }
    }
    updateHUD();
  }
  function creepAttackHq(e, dt) {
    e.moving = false;
    if (e.atkCd <= 0) {
      e.atkCd = e.def.atk; e.attackT = 0.22; hurtHq(e.dmg); sfx('hurt', 0.16);
      if (e.def.boss) {
        G.shake = Math.max(G.shake, 6); sfx('roar', 0.7);
        for (var i = 0; i < G.buildings.length; i++) { var b = G.buildings[i]; if (b.type === 'dog' && b.dog && b.dog.hp > 0 && Math.hypot(b.dog.x - e.x, b.dog.y - e.y) < 72) hurtDog(b, e.dmg * 0.4); }
      }
    }
  }
  function creepAttackBuilding(e, dt, b) {
    e.moving = false; var tx = b.x - e.x; if (Math.abs(tx) > 1.2) e.face = tx < 0 ? -1 : 1;
    if (e.atkCd <= 0) {
      e.atkCd = e.def.atk; e.attackT = 0.22; addParticles(b.x + (Math.random() * 18 - 9), b.y + (Math.random() * 10 - 5), 3, '#cdb692', 55);
      if (b.type === 'dog' && b.dog && b.dog.hp > 0 && Math.hypot(b.dog.x - e.x, b.dog.y - e.y) < 46) hurtDog(b, e.dmg * 0.4);
      hurtBuilding(b, e.dmg); sfx('hurt', 0.14);
    }
  }
  function updateCreeps(dt) {
    var i, j, e;
    for (i = 0; i < G.creeps.length; i++) {
      e = G.creeps[i]; if (e.dead) continue;
      e.anim += dt;
      if (e.stun > 0) { e.stun -= dt; e.moving = false; continue; }
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 1.8);
      /* if a crowd push wedged a creep into a blocked tile, pop it back out so it can never get stuck */
      if (collides(e.x, e.y, e.r, false)) { var ufp = freeSpotNear(e.x, e.y, e.r); if (ufp) { e.x = ufp.x; e.y = ufp.y; e.repath = true; } }
      e.atkCd = Math.max(0, e.atkCd - dt); e.aliCd = Math.max(0, e.aliCd - dt); e.bnCd = Math.max(0, e.bnCd - dt);
      if (e.attackT > 0) e.attackT = Math.max(0, e.attackT - dt);
      if (e.repath) repathCreep(e);
      if (G.mode !== 'night') continue;
      if (e.aliCd <= 0 && G.ali.down <= 0 && Math.hypot(e.x - G.ali.x, e.y - G.ali.y) < e.r + 22) { e.aliCd = 1.4; hurtAli(e.dmg * 0.6); }
      if (e.bnCd <= 0 && G.bunny.down <= 0 && Math.hypot(e.x - G.bunny.x, e.y - G.bunny.y) < e.r + 22) { e.bnCd = 1.4; hurtBunny(e.dmg * 0.75); }
      var cr = 13;
      if (!e.path) {
        if (distToHq(e) <= 26) { creepAttackHq(e, dt); continue; }
        var hdx = HQ.x - e.x, hdy = (HQ.y + 30) - e.y, hdd = Math.hypot(hdx, hdy) || 1, hsp = e.speed * dt;
        var hm = moveCircle(e, hdx / hdd * hsp, hdy / hdd * hsp, cr, false);
        e.moving = hm > hsp * 0.2; if (e.moving) e.snagT = 0; if (Math.abs(hdx) > 1.2) e.face = hdx < 0 ? -1 : 1;
        if (!e.moving) { e.snagT += dt; var ab2 = adjacentBuilding(e); if (ab2) creepAttackBuilding(e, dt, ab2); else if (e.snagT > 0.7) { e.snagT = 0; if (distToHq(e) <= 30) e.pi = 0; else repathCreep(e); } }
        continue;
      }
      if (e.pi >= e.path.length) { creepAttackHq(e, dt); continue; }
      var wp = e.path[e.pi], wb = G.occ.get(tkey(wp.c, wp.r));
      if (wb) {
        var bd0 = Math.hypot(wb.x - e.x, wb.y - e.y);
        if (bd0 <= e.r + 38) { creepAttackBuilding(e, dt, wb); continue; }
        var tdx = wb.x - e.x, tdy = wb.y - e.y, tdd = Math.hypot(tdx, tdy) || 1, tsp = e.speed * dt;
        var bmv = moveCircle(e, tdx / tdd * tsp, tdy / tdd * tsp, cr, false);
        e.moving = bmv > tsp * 0.2; if (Math.abs(tdx) > 1.2) e.face = tdx < 0 ? -1 : 1;
        if (!e.moving) { e.snagT += dt; if (e.snagT > 0.25) { var ab = adjacentBuilding(e); if (ab) creepAttackBuilding(e, dt, ab); else if (e.snagT > 0.8) { e.snagT = 0; repathCreep(e); } } }
        continue;
      }
      var cx = wp.c * T + 20, cy = wp.r * T + 20, dx = cx - e.x, dy = cy - e.y, dd = Math.hypot(dx, dy);
      if (dd < 12) { e.pi++; e.snagT = 0; e.moving = true; continue; }
      /* watchdog: if a creep stops making progress in a crowd, step it forward instead of jamming forever */
      if (e.ax == null) { e.ax = e.x; e.ay = e.y; e.stallT = 0; }
      if (Math.hypot(e.x - e.ax, e.y - e.ay) > 9) { e.ax = e.x; e.ay = e.y; e.stallT = 0; }
      else { e.stallT += dt; if (e.stallT > 1.1) { e.stallT = 0; e.ax = e.x; e.ay = e.y; if (e.pi + 1 < e.path.length) { e.pi++; e.snagT = 0; } else repathCreep(e); continue; } }
      var sp = Math.min(dd, e.speed * dt), mv = moveCircle(e, dx / dd * sp, dy / dd * sp, cr, false);
      e.moving = mv > sp * 0.2;
      if (e.moving) { e.snagT = 0; if (Math.abs(dx) > 1.2) e.face = dx < 0 ? -1 : 1; }
      else { e.snagT += dt; if (e.snagT > 0.24) { var ab3 = adjacentBuilding(e); if (ab3) creepAttackBuilding(e, dt, ab3); else if (e.snagT > 0.8) { e.snagT = 0; repathCreep(e); } } }
    }
    for (i = 0; i < G.creeps.length; i++) {
      var a = G.creeps[i]; if (a.dead || a.stun > 0) continue;
      for (j = i + 1; j < G.creeps.length; j++) {
        var b = G.creeps[j]; if (b.dead || b.stun > 0) continue;
        var ddx = b.x - a.x, ddy = b.y - a.y, ddd = Math.hypot(ddx, ddy), mn = (a.r + b.r) * 0.8;
        if (ddd > 0.01 && ddd < mn) {
          var push = (mn - ddd) * 0.22, ux = ddx / ddd, uy = ddy / ddd;
          var ax2 = clamp(a.x - ux * push, 20, WW - 20), ay2 = clamp(a.y - uy * push, 20, WH - 20);
          if (!collides(ax2, a.y, a.r, false)) a.x = ax2; if (!collides(a.x, ay2, a.r, false)) a.y = ay2;
          var bx2 = clamp(b.x + ux * push, 20, WW - 20), by2 = clamp(b.y + uy * push, 20, WH - 20);
          if (!collides(bx2, b.y, b.r, false)) b.x = bx2; if (!collides(b.x, by2, b.r, false)) b.y = by2;
        }
      }
    }
    if (G.creeps.length) G.creeps = G.creeps.filter(function (c) { return !c.dead; });
    if (G.boss) { if (G.boss.dead || G.boss.hp <= 0) { G.boss = null; E.bossBar.classList.add('hidden'); } else E.bossFill.style.width = clamp(G.boss.hp / G.boss.maxHp * 100, 0, 100) + '%'; }
  }
  function startNightWave(N) {
    if (N.wi >= N.totalWaves) return;
    var wave = DAYS[G.day - 1].waves[N.wi]; N.wi++; N.nextWaveAt = Infinity;
    if (!wave) return;
    for (var gi = 0; gi < wave.length; gi++) {
      var g = wave[gi], delay = g.delay || 0, inter = g.interval || 1.2;
      for (var k = 0; k < g.count; k++) N.spawnQ.push({ t: N.t + delay + k * inter, type: g.type, lane: g.lane });
    }
    N.spawnQ.sort(function (a, b) { return a.t - b.t; });
    sfx('wave', 1.2);
    if (N.wi === N.totalWaves) banner('FINAL WAVE', 'Wave ' + N.wi + ' of ' + N.totalWaves, G.day >= 5 ? 'The Long Weirdo is coming' : 'Hold the line');
    else toast('Wave ' + N.wi + ' of ' + N.totalWaves + ' incoming!', 'warn');
  }
  function updateNight(dt) {
    var N = G.night; if (!N || G.mode !== 'night') return;
    N.t += dt;
    while (N.spawnQ.length && N.spawnQ[0].t <= N.t) { var q = N.spawnQ.shift(); spawnCreep(q.type, q.lane); if (G.mode !== 'night') return; }
    if (N.wi < N.totalWaves && N.t >= N.nextWaveAt) startNightWave(N);
    if (N.wi > 0 && N.wi < N.totalWaves && N.spawnQ.length === 0 && G.creeps.length === 0 && N.nextWaveAt === Infinity) {
      N.nextWaveAt = N.t + 2.8; toast('Wave ' + N.wi + ' of ' + N.totalWaves + ' held.', 'good'); sfx('goal', 0.5);
      if (N.wi === N.totalWaves - 1) banner('LAST WAVE HELD', 'Hold on', 'Just a moment more');
    }
    if (N.wi >= N.totalWaves && N.spawnQ.length === 0 && G.creeps.length === 0) winNight();
  }
  function update(dt) {
    updateVfx(dt); overhaulTick(dt);
    if (G.mode === 'prep' || G.mode === 'night') {
      updateAli(dt); updateCaches(dt); updateBunny(dt); updateBuffalo(dt); updateDogs(dt); updateTowers(dt); updateShots(dt); updateProduction(dt);
      if (G.mode === 'night') { updateCreeps(dt); if (G.mode === 'night') updateNight(dt); }
      checkGoals(dt);
    } else if (G.mode === 'dawn') { G.dawnT -= dt; if (G.dawnT <= 0) { finishDawn(); } }
    if (G.mode === 'prep' || G.mode === 'night' || G.mode === 'dawn') {
      var sc = getScale(), hw = cw / (2 * sc), hh = ch / (2 * sc);
      var tx = G.ali.x, ty = G.ali.y; if (G.mode === 'dawn') { tx = G.hq.x; ty = G.hq.y + 10; }
      tx = WW <= hw * 2 ? WW / 2 : clamp(tx, hw, WW - hw); ty = WH <= hh * 2 ? WH / 2 : clamp(ty, hh, WH - hh);
      var k = Math.min(1, dt * 5); G.cam.x += (tx - G.cam.x) * k; G.cam.y += (ty - G.cam.y) * k;
    }
    G.hudT -= dt; if (G.hudT <= 0) { G.hudT = 0.12; updateHUD(); }
  }


  /* ===== v2 OVERHAUL: grit, combo, abilities, weather, upgrades, atmosphere ===== */
  var ABILITIES=[
    {id:'hammer',name:'Hammer Time',short:'Hammer',icon:'🔨',cost:10,cd:18,desc:'Ali slams creeps around her'},
    {id:'whistle',name:'Dog Whistle',short:'Whistle',icon:'🐕',cost:8,cd:24,desc:'Dogs rally + bite harder 12s'},
    {id:'surge',name:'Lantern Surge',short:'Surge',icon:'🏮',cost:12,cd:26,desc:'Towers fire fast 10s'},
    {id:'repair',name:'Field Repairs',short:'Repairs',icon:'🧰',cost:14,cd:20,desc:'Patch buildings + rig'}
  ];
  var UPGRADES=[
    {id:'dogs',name:'Sharper Dogs',short:'Dogs +15%',cost:35,desc:'+15% dog bite forever'},
    {id:'towers',name:'Brighter Lanterns',short:'Towers +15%',cost:35,desc:'+15% tower damage forever'},
    {id:'walls',name:'Reinforced Camp',short:'Rig +25',cost:35,desc:'+25 rig max, heal 25'}
  ];
  function overhaulTick(dt){
    if(!G) return;
    if(G.comboT>0){G.comboT-=dt; if(G.comboT<=0)G.combo=0;}
    for(var k in G.abCd) if(G.abCd[k]>0)G.abCd[k]=Math.max(0,G.abCd[k]-dt);
    if(G.surgeT>0)G.surgeT-=dt; if(G.whistleT>0)G.whistleT-=dt;
    if(G.mode==='night'&&G.weather==='rain') G.creeps.forEach(function(e){ if(!e.dead&&e.stun<=0){e.x-=Math.sin(e.anim)*dt*2;} });
    refreshAbilityBar();
  }
  function drawAtmosphere(c,t){
    c.save();
    // drifting fog bands + fireflies, painterly overlay
    for(var i=0;i<5;i++){var y=90+i*150+Math.sin(t*.18+i)*18;var g=c.createLinearGradient(0,y-36,0,y+36);g.addColorStop(0,'rgba(220,235,225,0)');g.addColorStop(.5,'rgba(220,235,225,'+(G.weather==='fog'?.20:.07)+')');g.addColorStop(1,'rgba(220,235,225,0)');c.fillStyle=g;c.fillRect(0,y-36,WW,72);}
    for(var j=0;j<42;j++){var fx=(j*173+Math.sin(t*.7+j)*26)%WW, fy=(j*97+Math.cos(t*.5+j*1.3)*20)%WH;c.globalAlpha=.35+.35*Math.sin(t*2+j);c.fillStyle='#ffe9a3';c.beginPath();c.arc(fx,fy,1.8,0,TAU);c.fill();}
    c.globalAlpha=1;
    if(G.mode==='night'&&G.weather==='rain'){c.strokeStyle='rgba(180,220,255,.35)';c.lineWidth=1.4;for(var r=0;r<70;r++){var rx=(r*211+t*420)%WW,ry=(r*131+t*620)%WH;c.beginPath();c.moveTo(rx,ry);c.lineTo(rx-5,ry+16);c.stroke();}}
    c.restore();
  }
  function useAbility(id){
    var ab=null; ABILITIES.forEach(function(a){if(a.id===id)ab=a;}); if(!ab||!G)return;
    if(G.mode!=='night'){toast('Abilities are for nightfall.','warn');return;}
    if(G.abCd[id]>0){toast(ab.name+' recharging…','warn');return;}
    if((G.grit||0)<ab.cost){toast('Need '+ab.cost+' Grit — kills earn it.','warn');return;}
    G.grit-=ab.cost; G.abCd[id]=ab.cd; Sound.unlock();
    if(id==='hammer'){G.shake=Math.max(G.shake,5);addParticles(G.ali.x,G.ali.y-10,26,'#ffd166',240,'spark');var hit=0;G.creeps.slice().forEach(function(e){if(!e.dead&&Math.hypot(e.x-G.ali.x,e.y-G.ali.y)<=150){hit++;e.stun=Math.max(e.stun,e.def.boss?.8:1.4);hurtCreep(e,e.def.boss?45:34,'hammer');}});toast('Hammer Time! '+hit+' creeps slammed.','good');}
    if(id==='whistle'){G.whistleT=12;toast('Dog Whistle! Every good dog rallies.','good');G.buildings.forEach(function(b){if(b.type==='dog'&&b.dog)addFloat(b.x,b.y-56,'RALLY!','#ffe6a8');});}
    if(id==='surge'){G.surgeT=10;toast('Lantern Surge! Towers blaze.','good');}
    if(id==='repair'){G.hq.hp=Math.min(G.hq.maxHp,G.hq.hp+18);G.buildings.forEach(function(b){b.hp=Math.min(b.maxHp,b.hp+b.maxHp*.35);if(b.dog)b.dog.hp=Math.min(b.dog.maxHp||b.dog.hp,(b.dog.hp||0)+20);});addFloat(G.hq.x,G.hq.y-80,'PATCHED +18','#7be0d2');toast('Field Repairs done.','good');}
    Sound.play('reward'); refreshAbilityBar(true); updateHUD();
  }
  function buyUpgrade(id){
    var up=null;UPGRADES.forEach(function(u){if(u.id===id)up=u;});if(!up)return;
    if(G.mode!=='prep'){toast('Upgrades are bought in prep, by daylight.','warn');return;}
    if(G.upgrades[id]){toast(up.name+' already bought.','warn');return;}
    if((G.grit||0)<up.cost){toast('Need '+up.cost+' Grit.','warn');return;}
    G.grit-=up.cost;G.upgrades[id]=1;
    if(id==='walls'){G.hq.maxHp+=25;G.hq.hp=Math.min(G.hq.maxHp,G.hq.hp+25);}
    toast(up.name+' — permanent.','good');Sound.play('reward');saveGame();refreshAbilityBar(true);updateHUD();
  }
  var abBarBuilt=false, abRefreshT=0;
  function refreshAbilityBar(force){
    var bar=document.getElementById('abilityBar'), hud=document.getElementById('gritHud'); if(!bar||!G)return;
    var now=performance.now(); if(!force&&now-abRefreshT<300)return; abRefreshT=now;
    if(!abBarBuilt){abBarBuilt=true;
      ABILITIES.forEach(function(ab){var b=document.createElement('button');b.type='button';b.className='ab-btn';b.id='ab-'+ab.id;b.title=ab.desc;b.addEventListener('click',function(){useAbility(ab.id);});bar.appendChild(b);});
      UPGRADES.forEach(function(up){var b=document.createElement('button');b.type='button';b.className='ab-btn up';b.id='up-'+up.id;b.title=up.desc;b.addEventListener('click',function(){buyUpgrade(up.id);});bar.appendChild(b);});
    }
    var small=mqSmall&&mqSmall.matches;
    ABILITIES.forEach(function(ab){var b=document.getElementById('ab-'+ab.id);if(!b)return;var cd=G.abCd[ab.id]||0;b.innerHTML='<span>'+ab.icon+' '+(small&&ab.short?ab.short:ab.name)+'</span><small>'+(cd>0?Math.ceil(cd)+'s':ab.cost+' grit')+'</small>';b.disabled=G.mode!=='night'||cd>0||(G.grit||0)<ab.cost;b.classList.toggle('ready',!b.disabled);});
    UPGRADES.forEach(function(up){var b=document.getElementById('up-'+up.id);if(!b)return;b.style.display=G.mode==='prep'?'':'none';b.innerHTML='<span>⬆ '+(small&&up.short?up.short:up.name)+'</span><small>'+(G.upgrades[up.id]?'owned':up.cost+' grit')+'</small>';b.disabled=!!G.upgrades[up.id]||(G.grit||0)<up.cost;});
    hud.textContent='GRIT '+(G.grit||0)+(G.combo>1?' · '+G.combo+' COMBO':'')+(G.mode==='night'?' · '+String(G.weather||'clear').toUpperCase():'');
    hud.style.display=(G.mode==='prep'||G.mode==='night')?'':'none';
    bar.style.display=(G.mode==='prep'||G.mode==='night')?'flex':'none';
  }
  document.addEventListener('keydown',function(ev){var k=ev.key.toLowerCase();if(k==='q')useAbility('hammer');if(k==='e')useAbility('whistle');if(k==='r')useAbility('surge');if(k==='t')useAbility('repair');});

  /* ---------------- input, building placement, boot ---------------- */
  function screenToWorld(ev) {
    var rect = cv.getBoundingClientRect(), sx = (ev.clientX - rect.left) * (cw / (rect.width || cw)), sy = (ev.clientY - rect.top) * (ch / (rect.height || ch));
    var sc = G.cam.scale || getScale();
    return { x: (sx - cw / 2) / sc + G.cam.x, y: (sy - ch / 2) / sc + G.cam.y, sx: sx, sy: sy };
  }
  function tryBuild(c, r) {
    if (!G || (G.mode !== 'prep' && G.mode !== 'night') || G.modalOpen > 0 || !G.buildSel) return false;
    var def = BUILD_MAP[G.buildSel]; if (!def) return false;
    if (!isBuildableCell(c, r) || G.occ.has(tkey(c, r))) { sfx('nope', 0.15); addFloat(c * T + 20, r * T + 12, 'No room', '#ffb3a8'); return false; }
    var bx = c * T + 20, by = r * T + 20;
    if (Math.hypot(bx - G.ali.x, by - G.ali.y) < 25 || Math.hypot(bx - G.bunny.x, by - G.bunny.y) < 25) { sfx('nope', 0.15); addFloat(bx, by - 8, 'Someone is standing here', '#ffb3a8'); return false; }
    if (!canAfford(def)) { Sound.play('nope'); toast('Not enough ' + (G.supplies < def.cost.s ? 'scrap.' : 'water.'), 'warn'); deselectBuild(); return false; }
    G.supplies -= def.cost.s; G.water -= def.cost.w;
    var b = createBuilding(G.buildSel, c, r, null, false);
    if (!b) { G.supplies += def.cost.s; G.water += def.cost.w; return false; }
    Sound.play('build'); addParticles(b.x, b.y - 4, 12, '#e7d4ae', 95); addFloat(b.x, b.y - 50, def.name + ' built', '#ffe6a8'); G.shake = Math.max(G.shake, 1.4);
    if (b.type === 'trough') addFloat(b.x, b.y - 64, '+3 corral space', '#8ce0d5');
    updateObjective(); updateHUD();
    if (G.mode === 'prep') saveGame();
    if (!canAfford(def)) { deselectBuild(); toast('Not enough scrap for another ' + def.name + '.', 'warn'); }
    return true;
  }
  function onPointerDown(ev) {
    if (!G || (G.mode !== 'prep' && G.mode !== 'night') || G.modalOpen > 0) return;
    if (ev.button !== undefined && ev.button !== 0) return;
    ev.preventDefault(); Sound.unlock();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    var w = screenToWorld(ev);
    if (G.buildSel) { var c = Math.floor(w.x / T), r = Math.floor(w.y / T); G.hoverTile = { c: c, r: r }; tryBuild(c, r); return; }
    if (G.ali.down > 0) return;
    var p = snapSpot(w.x, w.y, 11); G.ali.tx = p.x; G.ali.ty = p.y; G.ali.stuck = 0; G.clickFx = { x: w.x, y: w.y, t: 0.4 };
    var sc0 = clamp(Math.floor(G.ali.x / T), 0, COLS - 1), sr0 = clamp(Math.floor(G.ali.y / T), 0, ROWS - 1), tc0 = clamp(Math.floor(p.x / T), 0, COLS - 1), tr0 = clamp(Math.floor(p.y / T), 0, ROWS - 1);
    var gp = findGridPath(sc0, sr0, tc0, tr0, true); G.ali.path = gp && gp.length ? gp : null; G.ali.pi = 0;
  }
  function onPointerMove(ev) {
    if (!G) return;
    if (!G.buildSel || (G.mode !== 'prep' && G.mode !== 'night')) { G.hoverTile = null; return; }
    var w = screenToWorld(ev); G.hoverTile = { c: Math.floor(w.x / T), r: Math.floor(w.y / T) };
  }
  function onKeyDown(ev) {
    var code = ev.code;
    if (dlg.open) {
      if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') { ev.preventDefault(); dlgAdvance(); }
      else if (code === 'Escape') { ev.preventDefault(); skipDialogue(); }
      return;
    }
    if (!E.tutorial.classList.contains('hidden')) { if (code === 'Escape' || code === 'Enter') { ev.preventDefault(); closeTutorial(); } return; }
    if (!E.notes.classList.contains('hidden')) { if (code === 'Escape' || code === 'KeyC') { ev.preventDefault(); closeNotes(); } return; }
    if (!E.howto.classList.contains('hidden')) { if (code === 'Escape' || code === 'Enter') { ev.preventDefault(); closeHow(); } return; }
    if (!E.menu.classList.contains('hidden')) { if (code === 'Escape') { ev.preventDefault(); resumeMenu(); } return; }
    if (!E.ending.classList.contains('hidden')) return;
    if (G.mode === 'fail') { if (code === 'Escape') { ev.preventDefault(); failToTitle(); } else if (code === 'Enter' || code === 'KeyR') { ev.preventDefault(); retryNight(); } return; }
    if (G.mode === 'title') return;
    if ((code === 'Space' || code === 'Enter') && ev.target && (ev.target.tagName === 'BUTTON' || ev.target.tagName === 'A')) return;
    keys[code] = true;
    if (code.indexOf('Arrow') === 0 || code === 'Space') ev.preventDefault();
    if (code === 'Escape') { ev.preventDefault(); if (G.buildSel) deselectBuild(); else openMenu(); return; }
    if (code === 'KeyF') { doFlash(); return; }
    if (code === 'Space') { doShoot(); return; }
    if (code === 'KeyC') { openNotes(); return; }
    if (code === 'KeyM') { openMenu(); return; }
    if (/^Digit[1-6]$/.test(code)) { var def = D.BUILD[parseInt(code.slice(5), 10) - 1]; if (def) selectBuild(def.id); return; }
  }
  var mqSmall = window.matchMedia ? window.matchMedia('(max-width:760px)') : null;
  function layoutControls() {
    var small = mqSmall && mqSmall.matches;
    var bar = $('abilityBar'), hud = $('gritHud'), ctrl = $('dockCtrl'), actions = document.querySelector('.dock-actions');
    if (!bar || !hud || !ctrl || !actions) return;
    if (small) {
      if (bar.parentNode !== ctrl) ctrl.appendChild(bar);
      if (hud.parentNode !== actions) actions.insertBefore(hud, E.startBtn);
    } else {
      if (bar.parentNode !== E.stage) E.stage.appendChild(bar);
      if (hud.parentNode !== E.stage) E.stage.appendChild(hud);
    }
  }
  function onResize() { layoutControls(); resizeCanvas(); }
  function bindEvents() {
    if (mqSmall) { if (mqSmall.addEventListener) mqSmall.addEventListener('change', layoutControls); else if (mqSmall.addListener) mqSmall.addListener(layoutControls); }
    E.btnContinue.addEventListener('click', continueGame);
    E.btnNew.addEventListener('click', startNewRun);
    E.btnHow.addEventListener('click', function () { Sound.unlock(); openHow(); });
    E.btnTitleNotes.addEventListener('click', function () { Sound.unlock(); openNotes(); });
    E.btnTitleSound.addEventListener('click', toggleSound);
    E.soundBtn.addEventListener('click', toggleSound);
    E.btnMenuSound.addEventListener('click', toggleSound);
    E.menuBtn.addEventListener('click', function () { Sound.unlock(); openMenu(); });
    E.notesBtn.addEventListener('click', function () { Sound.unlock(); openNotes(); });
    E.btnTutGo.addEventListener('click', closeTutorial);
    E.btnHowX.addEventListener('click', closeHow); E.btnHowDone.addEventListener('click', closeHow);
    E.btnNotesX.addEventListener('click', closeNotes); E.btnNotesDone.addEventListener('click', closeNotes);
    E.btnMenuX.addEventListener('click', resumeMenu); E.btnResume.addEventListener('click', resumeMenu);
    E.btnMenuHow.addEventListener('click', openHow); E.btnMenuNotes.addEventListener('click', openNotes);
    E.btnMenuTitle.addEventListener('click', menuToTitle);
    E.btnRetry.addEventListener('click', retryNight); E.btnFailTitle.addEventListener('click', failToTitle);
    E.btnEndAgain.addEventListener('click', playAgain); E.btnEndTitle.addEventListener('click', endingToTitle);
    E.startBtn.addEventListener('click', function () { Sound.unlock(); startNight(); });
    E.flashBtn.addEventListener('click', function () { doFlash(); });
    E.shootBtn.addEventListener('click', function () { doShoot(); });
    E.placeCancel.addEventListener('click', function () { deselectBuild(); Sound.play('click'); });
    E.dlgSkip.addEventListener('click', function (ev) { ev.stopPropagation(); skipDialogue(); });
    E.dialogue.addEventListener('click', function () { dlgAdvance(); });
    E.howto.addEventListener('click', function (ev) { if (ev.target === E.howto) closeHow(); });
    E.notes.addEventListener('click', function (ev) { if (ev.target === E.notes) closeNotes(); });
    E.menu.addEventListener('click', function (ev) { if (ev.target === E.menu) resumeMenu(); });
    cv.addEventListener('pointerdown', onPointerDown, { passive: false });
    cv.addEventListener('pointermove', onPointerMove);
    cv.addEventListener('pointerleave', function () { if (G) G.hoverTile = null; });
    cv.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', function (ev) { keys[ev.code] = false; });
    window.addEventListener('blur', function () { keys = {}; });
    window.addEventListener('resize', onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
    var unlock = function () { Sound.unlock(); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }
  var lastTs = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = lastTs ? (ts - lastTs) / 1000 : 0; lastTs = ts; if (dt > 0.05) dt = 0.05; if (dt < 0) dt = 0;
    anim += dt; Sound.tick();
    if (!G || G.mode === 'title') return;
    if (dlg.open) updateDlgTyping(dt);
    else if (G.modalOpen === 0 && !G.paused) update(dt);
    render(anim);
  }
  function boot() {
    layoutControls(); resizeCanvas(); buildBackground(); initBuildBar(); E.placeHint.classList.add('hidden'); bindEvents(); updateSoundUI();
    goTitle();
    if (/[?&]debug/.test(location.search)) {
      window.__AOG = {
        get G() { return G; }, startNewRun: startNewRun, continueGame: continueGame, startNight: startNight, winNight: winNight, doFlash: doFlash, doShoot: doShoot, ending: ending,
        startDay: function (d) { startDay(d, { skipPre: true, noStipend: true }); }, enterPrep: enterPrep, skipDialogue: skipDialogue, closeTutorial: closeTutorial,
        grant: function (s, w) { G.supplies += s || 0; G.water += w || 0; updateHUD(); }, refresh: function () { G.daySnap = snapshot(); saveGame(); G.nightSnap = snapshot(); },
        addBuilding: function (type, c, r) { var b = createBuilding(type, c, r, null, false); updateHUD(); return !!b; },
        spawnCreep: function (type, lane) { return spawnCreep(type, lane || 'road'); }, damageHq: function (n) { if (G.mode === 'night') hurtHq(n); },
        skipNight: function () { if (G.mode === 'night') { G.creeps = []; G.night.spawnQ = []; G.night.wi = G.night.totalWaves; winNight(); } },
        snapshot: snapshot, loadInto: loadInto, readSave: readSave, state: function () { return snapshot(); }
      };
    }
    requestAnimationFrame(frame);
  }
  boot();
})();

/* Lantern Lake — game engine.
   State, save, sound, species, casting, bite, fight, landing, journal, tackle.
   Drawing lives in lantern-lake-art.js. */
window.LL = (function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function fmtPct(v) { return Math.round(clamp(v, 0, 1) * 100) + '%'; }

  var SAVE_KEY = 'lanternLake.v1';
  var DEF = { coins: 0, catches: 0, caught: {}, upg: { line: 0, reel: 0, lure: 0, lantern: 0 }, best: 0, muted: false, tips: 0 };

  var FISH = [
    { id: 'bluegill', name: 'Bluegill', rarity: 'Common', art: 'bluegill', value: 5, str: 0.55, wt: [0.25, 1.1], zones: ['shallow', 'mid'],
      hint: 'Shallows, near the reeds. It bites almost anything.', note: 'Small, stubborn, and always hungry.' },
    { id: 'perch', name: 'Yellow Perch', rarity: 'Common', art: 'perch', value: 7, str: 0.7, wt: [0.4, 1.8], zones: ['shallow', 'mid'],
      hint: 'Shallows and the drop-off edge.', note: 'A gold-barred school fish. The float twitches before it pulls.' },
    { id: 'bass', name: 'Largemouth Bass', rarity: 'Common', art: 'bass', value: 11, str: 0.95, wt: [1, 4.5], zones: ['mid', 'deep'],
      hint: 'The drop-off. Cast past the middle.', note: 'Hits hard and jumps hard. Give it slack in the air.' },
    { id: 'catfish', name: 'Channel Catfish', rarity: 'Uncommon', art: 'catfish', value: 15, str: 1.15, wt: [2, 9], zones: ['deep'],
      hint: 'Deep water, near the bottom. Fish slow.', note: 'Whiskers in the dark. Heavy, patient, strong.' },
    { id: 'trout', name: 'Rainbow Trout', rarity: 'Uncommon', art: 'trout', value: 17, str: 1.2, wt: [1.2, 6], zones: ['mid', 'deep'],
      hint: 'Cool water at the drop-off.', note: 'Quick and clean. It darts, then rests.' },
    { id: 'pike', name: 'Northern Pike', rarity: 'Rare', art: 'pike', value: 28, str: 1.5, wt: [3, 14], zones: ['deep'],
      hint: 'The deep, after midnight.', note: 'All teeth and long runs. Keep the tension steady.' },
    { id: 'carp', name: 'Golden Carp', rarity: 'Rare', art: 'carp', value: 38, str: 1.35, wt: [4, 12], zones: ['shallow', 'mid'],
      hint: 'Shallows, where the lantern light falls.', note: 'An old lake legend. It glows just under the surface.' },
    { id: 'eel', name: 'Moonfang Eel', rarity: 'Legendary', art: 'eel', value: 95, str: 1.85, wt: [5, 18], zones: ['deep'],
      hint: 'The deep, on a clear night. A bright lantern helps.', note: 'Nobody has landed two. Nobody has tried twice.' },
    { id: 'boot', name: 'Old Boot', rarity: 'Junk', art: 'boot', value: 2, str: 0.4, wt: [0.8, 2.2], zones: ['shallow', 'mid', 'deep'],
      hint: 'Anywhere. It finds you.', note: 'Size eleven. Still wet. Still not a fish.' }
  ];
  var BY_ID = {};
  FISH.forEach(function (f) { BY_ID[f.id] = f; });

  var ZONE_W = {
    shallow: { bluegill: 44, perch: 30, bass: 10, carp: 5, boot: 11 },
    mid: { bass: 32, perch: 18, catfish: 14, trout: 16, pike: 6, carp: 6, boot: 8 },
    deep: { catfish: 28, pike: 22, trout: 18, bass: 10, carp: 5, eel: 4, boot: 13 }
  };

  var UPGRADES = [
    { id: 'line', name: 'Line', desc: 'A wider safe zone and a slower climb to a snap.', costs: [45, 120, 260] },
    { id: 'reel', name: 'Reel', desc: 'Tires a fish faster. Shorter fights.', costs: [40, 110, 240] },
    { id: 'lure', name: 'Lure', desc: 'Fish find it sooner. Less waiting.', costs: [35, 100, 220] },
    { id: 'lantern', name: 'Lantern', desc: 'Rare fish come closer. Fewer boots.', costs: [55, 140, 300] }
  ];
  var MAXLVL = 3;

  function load() {
    var d = JSON.parse(JSON.stringify(DEF));
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        d = Object.assign(d, raw);
        d.upg = Object.assign({}, DEF.upg, raw.upg || {});
        d.caught = raw.caught || {};
        d.coins = Number(d.coins) || 0;
      }
    } catch (e) {}
    return d;
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.save)); } catch (e) {}
  }

  var S = {
    mode: 'title', t: 0, dt: 0, paused: false,
    save: load(),
    aim: { active: false, x: 0, y: 0, power: 0 },
    bob: { x: 0, y: 0, visible: false, dip: 0, hang: true, cast: 0 },
    cast: null,
    wait: { t: 0, biteAt: 2.5, nibble1: false, nibble2: false },
    bite: null,
    pending: null,
    fight: null,
    result: null,
    landT: 0,
    retryT: 0,
    rod: { ang: -0.56, bend: 0.04, ox: 0, oy: 0, tip: { x: 0, y: 0 }, mid: { x: 0, y: 0 } },
    particles: [],
    rings: [],
    shake: 0,
    flash: 0,
    hint: '',
    sub: '',
    toast: ''
  };

  var view = { w: 0, h: 0, horizon: 0, anglerX: 0, anglerY: 0, rodLen: 200, scale: 1, minX: 0, maxX: 0, minY: 0, maxY: 0, dockY: 0, dockEnd: 0 };

  var el = {};
  var AU = {
    ctx: null, master: null, muted: false, ready: false, amb: null,
    init: function () {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.noise = this.makeNoise(2);
      this.startAmbience();
      this.ready = true;
    },
    makeNoise: function (sec) {
      var c = this.ctx, len = Math.floor(c.sampleRate * sec), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    },
    startAmbience: function () {
      var c = this.ctx, self = this;
      var src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
      var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480; f.Q.value = 0.7;
      var g = c.createGain(); g.gain.value = 0.055;
      src.connect(f); f.connect(g); g.connect(this.master); src.start();
      this.amb = { f: f, g: g };
      var lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.value = 0.07; lg.gain.value = 190;
      lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      setInterval(function () {
        if (!self.ready || self.muted || document.hidden) return;
        if (Math.random() < 0.62) self.cricket();
      }, 2100);
      setInterval(function () {
        if (!self.ready || self.muted || document.hidden) return;
        if (Math.random() < 0.5) self.owl();
      }, 26000);
    },
    mute: function (m) {
      this.muted = m;
      if (this.master) this.master.gain.value = m ? 0 : 0.5;
    },
    env: function (node, peak, dur, at) {
      var g = this.ctx.createGain(), t = this.ctx.currentTime + (at || 0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      node.connect(g); g.connect(this.master);
      return { g: g, t: t, end: t + dur + 0.05 };
    },
    tone: function (type, f0, f1, dur, peak, at) {
      if (!this.ready) return;
      var c = this.ctx, o = c.createOscillator();
      o.type = type; o.frequency.setValueAtTime(f0, c.currentTime + (at || 0));
      o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), c.currentTime + (at || 0) + dur);
      var e = this.env(o, peak, dur, at);
      o.start(c.currentTime + (at || 0)); o.stop(e.end);
    },
    noiseHit: function (dur, peak, type, f0, f1, at) {
      if (!this.ready) return;
      var c = this.ctx, src = c.createBufferSource(); src.buffer = this.noise;
      var f = c.createBiquadFilter(); f.type = type || 'lowpass';
      f.frequency.setValueAtTime(f0, c.currentTime + (at || 0));
      f.frequency.exponentialRampToValueAtTime(Math.max(80, f1), c.currentTime + (at || 0) + dur);
      src.connect(f);
      var e = this.env(f, peak, dur, at);
      src.start(c.currentTime + (at || 0)); src.stop(e.end);
    },
    cricket: function () {
      var at = 0;
      for (var i = 0; i < 3; i++) { this.tone('triangle', 4300 + Math.random() * 300, 3900, 0.035, 0.018, at); at += 0.075; }
    },
    owl: function () {
      this.tone('sine', 340, 300, 0.5, 0.03, 0);
      this.tone('sine', 330, 280, 0.7, 0.026, 0.62);
    },
    plip: function () { this.tone('sine', 700, 260, 0.14, 0.12); },
    splash: function (s) {
      var v = s || 1;
      this.noiseHit(0.34 * v, 0.2 * v, 'lowpass', 1900, 380);
      this.noiseHit(0.16, 0.1 * v, 'bandpass', 900, 500);
      this.tone('sine', 180, 70, 0.22, 0.09 * v);
    },
    whoosh: function () { this.noiseHit(0.3, 0.11, 'bandpass', 1100, 260); },
    hook: function () { this.tone('square', 220, 120, 0.12, 0.07); this.noiseHit(0.2, 0.14, 'lowpass', 1400, 300); },
    tick: function () { this.tone('square', 1350, 1000, 0.018, 0.028); },
    hiss: function () { this.noiseHit(0.5, 0.06, 'bandpass', 2200, 1400); },
    snap: function () { this.noiseHit(0.18, 0.34, 'highpass', 2600, 1200); this.tone('sawtooth', 320, 60, 0.35, 0.12); },
    fail: function () { this.tone('sine', 190, 80, 0.45, 0.09); },
    catch: function () {
      var n = [523, 659, 784, 1047];
      for (var i = 0; i < n.length; i++) this.tone('sine', n[i], n[i], 0.34, 0.085, i * 0.1);
      this.splash(1.1);
    },
    level: function () { this.tone('triangle', 660, 990, 0.2, 0.07); this.tone('triangle', 990, 1320, 0.24, 0.06, 0.1); }
  };

  // ---------- layout ----------
  function layout() {
    var w = window.innerWidth, h = window.innerHeight;
    view.w = w; view.h = h;
    view.horizon = Math.round(h * 0.44);
    view.scale = clamp(Math.min(w / 430, h / 780), 0.72, 1.5);
    view.anglerX = clamp(w * 0.145, 48, 200);
    view.anglerY = Math.round(h * 0.815);
    view.dockY = view.anglerY;
    view.dockEnd = Math.round(w * 0.34);
    view.rodLen = clamp(Math.min(h * 0.26, w * 0.52), 140, 330);
    view.minY = Math.round(view.horizon + (h - view.horizon) * 0.14);
    view.maxY = Math.round(h * 0.86);
    view.minX = Math.round(clamp(view.anglerX + 66, w * 0.4, w * 0.6));
    view.maxX = Math.round(w * 0.95);
    var cv = $('cv');
    if (cv) {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      if (w * h > 500000) dpr = Math.min(dpr, 1.25);
      if (w * h > 1200000) dpr = Math.min(dpr, 1.1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
      var ctx = cv.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function rodGeom() {
    var s = view.scale, len = view.rodLen;
    var ox = view.anglerX + 7 * s, oy = view.anglerY - 62 * s;
    var ang = S.rod.ang;
    var wob = S.mode === 'fight' ? Math.sin(S.t * 34) * S.fight.tension * 0.02 : 0;
    var b = S.rod.bend + wob;
    var mx = ox + Math.cos(ang) * len * 0.55, my = oy + Math.sin(ang) * len * 0.55;
    var tx = mx + Math.cos(ang + b * 2.1) * len * 0.45;
    var ty = my + Math.sin(ang + b * 2.1) * len * 0.45;
    S.rod.ox = ox; S.rod.oy = oy; S.rod.mid.x = mx; S.rod.mid.y = my; S.rod.tip.x = tx; S.rod.tip.y = ty;
    return S.rod;
  }

  function zoneOf(power) { return power < 0.36 ? 'shallow' : power < 0.68 ? 'mid' : 'deep'; }
  function zoneName(z) { return z === 'shallow' ? 'Shallows' : z === 'mid' ? 'Drop-off' : 'The deep'; }
  function lvl(id) { return clamp(S.save.upg[id] | 0, 0, MAXLVL); }

  function pickFish(zone) {
    if (S.save.catches === 0) return BY_ID.bluegill;
    var base = ZONE_W[zone] || ZONE_W.mid, w = {}, total = 0, L = lvl('lantern'), k, f;
    for (k in base) { w[k] = base[k]; }
    if (L) {
      w.eel = (w.eel || 0) + 2 * L;
      w.pike = (w.pike || 0) + 2 * L;
      w.carp = (w.carp || 0) + 2 * L;
      w.boot = Math.max(2, (w.boot || 0) - 2 * L);
    }
    for (k in w) total += w[k];
    var r = Math.random() * total;
    for (k in w) { r -= w[k]; if (r <= 0) { f = BY_ID[k]; break; } }
    return f || BY_ID.bluegill;
  }

  // ---------- UI ----------
  function setMode(m) {
    S.mode = m;
    document.body.dataset.mode = m;
    if (m !== 'fight') hideStrike();
  }
  function setHint(main, sub) {
    if (S.hint !== main) { S.hint = main; if (el.hintMain) el.hintMain.textContent = main; }
    if (sub !== undefined && S.sub !== sub) { S.sub = sub; if (el.hintSub) el.hintSub.textContent = sub; }
  }
  function hideStrike() { if (el.strike) el.strike.classList.remove('on'); }
  function showStrike() { if (el.strike) el.strike.classList.add('on'); }

  function syncHud() {
    if (el.coins) el.coins.textContent = String(S.save.coins);
    if (el.tFound) el.tFound.textContent = foundCount() + ' of ' + FISH.length + ' found';
    if (el.tBest) el.tBest.textContent = S.save.best > 0 ? 'Best: ' + S.save.best.toFixed(2) + ' lb' : 'Best: none yet';
    if (el.soundBtn) {
      el.soundBtn.textContent = 'Sound';
      el.soundBtn.setAttribute('aria-pressed', S.save.muted ? 'false' : 'true');
      el.soundBtn.setAttribute('aria-label', S.save.muted ? 'Sound is off. Turn sound on.' : 'Sound is on. Turn sound off.');
    }
    if (el.tSound) el.tSound.textContent = S.save.muted ? 'Sound is off' : 'Sound is on';
  }
  function foundCount() { return FISH.filter(function (f) { return (S.save.caught[f.id] || {}).n > 0; }).length; }

  function flash(v) { S.flash = Math.max(S.flash, v || 0.5); }

  function syncFight() {
    if (!S.fight) return;
    var f = S.fight;
    if (el.stamBar) el.stamBar.style.width = fmtPct(f.stamina);
    if (el.lineBar) el.lineBar.style.width = fmtPct(f.distance);
    var band = tensionBand();
    if (el.railBand) {
      el.railBand.style.bottom = fmtPct(band.lo);
      el.railBand.style.height = fmtPct(band.hi - band.lo);
    }
    if (el.railMark) {
      var t = clamp(f.tension, 0, 1);
      el.railMark.style.bottom = fmtPct(t);
      el.railMark.classList.toggle('hot', f.tension > 0.9);
    }
  }
  function tensionBand() {
    var L = lvl('line');
    return { lo: clamp(0.3 - 0.02 * L, 0.2, 0.34), hi: clamp(0.78 + 0.03 * L, 0.78, 0.9) };
  }

  // ---------- flow ----------
  function startGame() {
    AU.init(); AU.mute(S.save.muted);
    if (el.title) el.title.classList.add('hidden');
    setMode('idle');
    setHint('Drag on the water to aim.', 'Release to cast. Far out is deep water.');
    S.bob.visible = false; S.bob.hang = true;
    S.save.tips = S.save.tips || 0;
    syncHud();
  }
  function backToTitle() {
    closeSheet();
    setMode('title');
    if (el.title) el.title.classList.remove('hidden');
    S.bob.visible = false; S.bob.hang = true;
    S.fight = null; S.pending = null; S.result = null;
    syncHud();
  }

  function beginAim(e) {
    if (S.mode !== 'idle') return;
    var p = pointer(e);
    if (p.y < view.minY - 10 || p.x < view.minX - 90) return;
    S.aim.active = true;
    aimMove(e);
    setMode('aim');
    setHint('Release to cast.', 'Pull back for a longer line. Far out is deeper.');
  }
  function aimMove(e) {
    if (!S.aim.active) return;
    var p = pointer(e);
    var x = clamp(p.x, view.minX, view.maxX);
    var y = clamp(p.y, view.minY, view.maxY);
    S.aim.x = x; S.aim.y = y;
    S.aim.power = clamp((view.dockY - y) / Math.max(1, view.dockY - view.minY), 0, 1);
    var z = zoneOf(S.aim.power);
    if (el.aimZone) el.aimZone.textContent = zoneName(z);
    if (el.aimDepth) el.aimDepth.textContent = Math.round(6 + S.aim.power * 26) + ' ft';
  }
  function endAim() {
    if (!S.aim.active) return;
    S.aim.active = false;
    castTo(S.aim.x, S.aim.y);
  }
  function pointer(e) {
    var t = e.touches && e.touches[0] ? e.touches[0] : e;
    return { x: t.clientX, y: t.clientY };
  }

  function castTo(x, y) {
    var gear = rodGeom();
    var from = { x: gear.tip.x, y: gear.tip.y };
    var dist = Math.hypot(x - from.x, y - from.y);
    S.cast = { from: from, to: { x: x, y: y }, t: 0, dur: clamp(0.42 + dist / 1600, 0.5, 0.95), power: S.aim.power };
    S.pending = { power: S.aim.power, zone: zoneOf(S.aim.power) };
    S.bob.visible = true; S.bob.hang = false; S.bob.x = from.x; S.bob.y = from.y; S.bob.dip = 0;
    S.rod.whip = 1;
    setMode('cast');
    setHint('Casting…', '');
    AU.whoosh();
  }

  function landCast() {
    var p = S.pending;
    S.bob.x = S.cast.to.x; S.bob.y = S.cast.to.y;
    S.cast = null;
    S.mode = 'wait';
    document.body.dataset.mode = 'wait';
    splashAt(S.bob.x, S.bob.y, 18, 0.9);
    AU.splash(0.9);
    S.wait.t = 0;
    S.wait.biteAt = Math.max(0.9, rnd(1.5, 3.0) - 0.17 * lvl('lure'));
    S.wait.nibble1 = false; S.wait.nibble2 = false;
    setHint('Watch the float.', 'Two small twitches come first. Do not strike a twitch.');
    if (p.zone === 'deep') setHint('Deep water.', 'Something big moves down there. Wait for the float to go under.');
  }

  function nibble() {
    S.bob.dip = 1;
    ring(S.bob.x, S.bob.y, 6, 30, 0.9);
    AU.plip();
  }

  function startBite() {
    S.bite = { t: 0, win: 1.0 };
    S.bob.dip = 1;
    splashAt(S.bob.x, S.bob.y, 26, 1.2);
    AU.splash(1.2); AU.plip();
    setMode('bite');
    showStrike();
    setHint('One tap.', 'Too slow and it spits the lure.');
  }

  function strike() {
    if (S.mode !== 'bite' || !S.bite) return;
    var sp = pickFish(S.pending.zone);
    var power = S.pending.power;
    var t = Math.pow(Math.random(), 0.8);
    var wt = +(lerp(sp.wt[0], sp.wt[1], t) * (0.85 + 0.35 * power)).toFixed(2);
    var strength = sp.str * rnd(0.92, 1.08);
    S.fight = {
      species: sp, power: power, weight: wt,
      stamina: 1, tension: 0.22, distance: 0.34, strain: 0,
      hold: false, inBand: false, state: 'calm', stateT: 1.8, warn: 0,
      str: strength, drain: 0.085 + 0.035 * (2 - strength),
      elapsed: 0, tickT: 0, jump: 0, fx: S.bob.x, fy: S.bob.y + 20, dir: Math.random() < 0.5 ? -1 : 1,
      maxTension: 0
    };
    S.bite = null; hideStrike();
    setMode('fight');
    showFightHud(true);
    flash(0.22); S.shake = 6;
    AU.hook(); AU.splash(0.8);
    setHint('Hold to reel.', 'Keep the needle in the gold. Let go to give slack.');
    syncFight();
  }

  function showFightHud(on) {
    if (el.fightHud) el.fightHud.classList.toggle('on', !!on);
    if (!on && el.railMark) { el.railMark.classList.remove('hot'); }
  }

  function nextState(f) {
    var r = Math.random() * 100;
    if (f.str < 0.8) return r < 62 ? 'calm' : r < 88 ? 'run' : 'thrash';
    if (f.str < 1.2) return r < 46 ? 'calm' : r < 74 ? 'run' : r < 91 ? 'thrash' : 'jump';
    return r < 32 ? 'calm' : r < 63 ? 'run' : r < 84 ? 'thrash' : 'jump';
  }
  function statePull(f) {
    if (f.warn > 0) return 0.16;
    if (f.state === 'calm') return 0.26;
    if (f.state === 'run') return 0.92;
    if (f.state === 'thrash') return 0.5 + Math.abs(Math.sin(f.elapsed * 7)) * 0.3;
    if (f.state === 'jump') return 0.02;
    return 0.3;
  }

  function fightUpdate(dt) {
    var f = S.fight;
    if (!f) return;
    var L = lvl('line'), R = lvl('reel');
    f.elapsed += dt;
    f.stateT -= dt;
    if (f.warn > 0) f.warn -= dt;
    if (f.stateT <= 0 && f.warn <= 0) {
      var n = nextState(f);
      f.state = n;
      f.dir = Math.random() < 0.5 ? -1 : 1;
      if (n === 'run') { f.warn = 0.42; f.stateT = rnd(1.1, 2.0); AU.hiss(); }
      else if (n === 'jump') { f.warn = 0.35; f.stateT = 1.0; f.jump = 0; AU.hiss(); }
      else { f.stateT = n === 'calm' ? rnd(1.4, 2.8) : rnd(0.9, 1.6); }
      if (n !== 'calm') { f.tickT = 9; }
    }
    if (f.state === 'jump') {
      f.jump += dt;
      if (f.jump > 0.18 && f.jump < 0.2) { splashAt(f.fx, S.bob.y, 22, 1.2); AU.splash(1.1); }
    }
    var pull = statePull(f);
    if (f.hold) f.tension += (0.18 + pull * 0.55) * (1 - 0.055 * L) * dt;
    else f.tension -= 0.6 * dt;
    if (f.state === 'jump' && f.jump > 0.12 && f.jump < 0.7) f.tension = Math.min(f.tension, 0.14);
    f.tension = clamp(f.tension, 0, 1);
    f.maxTension = Math.max(f.maxTension, f.tension);
    // strain: a short grace window above 0.94 before the line lets go
    if (f.tension > 0.94) f.strain += dt;
    else f.strain = Math.max(0, f.strain - dt * 1.6);

    var band = tensionBand();
    var inBand = f.tension >= band.lo && f.tension <= band.hi;
    f.inBand = inBand;
    if (inBand) {
      f.stamina -= f.drain * (1 + 0.16 * R) * dt;
      f.distance -= 0.02 * dt;
      if (f.hold) {
        f.tickT += dt;
        if (f.tickT > 0.085) { f.tickT = 0; AU.tick(); }
      }
    } else if (f.tension < band.lo) {
      f.stamina += 0.04 * dt;
      if (!f.hold) f.distance += 0.018 * dt;
    }
    if (f.hold) f.distance -= 0.04 * dt;
    if (f.state === 'run' && !f.hold) f.distance += (0.09 + 0.03 * f.str) * dt;
    f.distance = clamp(f.distance, 0, 1);
    f.stamina = clamp(f.stamina, 0, 1);

    // fish motion on screen
    if (f.state === 'run') {
      f.fx += f.dir * (110 + 70 * f.str) * dt;
      if (Math.random() < dt * 8) splashAt(f.fx, S.bob.y + 6, 2, 0.35);
    } else if (f.state === 'calm') {
      f.fx += Math.sin(f.elapsed * 1.6) * 22 * dt;
    } else if (f.state === 'thrash') {
      f.fx += Math.sin(f.elapsed * 9) * 90 * dt;
    }
    f.fx = clamp(f.fx, view.minX - 40, view.w - 20);
    S.bob.x = lerp(S.bob.x, f.fx, 1 - Math.pow(0.02, dt));
    S.bob.dip = clamp(f.tension * 0.8, 0, 1);

    // rod load + hint
    if (f.strain > 0.08) setHint('Give slack now.', 'The line is about to let go. Release.');
    else if (f.tension > band.hi + 0.1) setHint('Ease off.', 'The line is too tight. Let go for a breath.');
    else if (inBand) setHint('In the gold.', 'Hold steady. The fish is tiring.');
    else if (f.tension < band.lo) setHint(f.hold ? 'Reel faster.' : 'Reel.', 'Take up the slack to reach the gold.');
    if (f.state === 'run' && f.warn <= 0) setHint('It is running.', 'Give slack if the needle climbs.');
    if (f.state === 'jump') setHint('It is in the air.', 'Give slack while it jumps.');

    if (f.strain >= 0.62) { snapLine(); return; }
    if (f.distance >= 1) { escapeFish(); return; }
    if (f.stamina <= 0) { landFish(); return; }
    syncFight();
  }

  function endFightHud() { showFightHud(false); }

  function snapLine() {
    endFightHud();
    S.shake = 16; flash(0.5);
    splashAt(S.bob.x, S.bob.y, 20, 1.1);
    AU.snap(); if (navigator.vibrate) navigator.vibrate(60);
    setHint('Snap.', 'The line broke. The fish is still out there.');
    setMode('retry'); S.retryT = 1.6;
    S.bob.visible = true; S.bob.hang = false;
    S.fight = null;
  }
  function escapeFish() {
    endFightHud();
    S.shake = 8;
    AU.fail();
    setHint('It ran.', 'It spooled the line and was gone.');
    setMode('retry'); S.retryT = 1.5;
    S.bob.visible = false;
    S.fight = null;
  }

  function landFish() {
    var f = S.fight;
    var sp = f.species;
    var weight = f.weight;
    var prev = S.save.caught[sp.id] || { n: 0, best: 0 };
    var record = prev.n > 0 && weight > prev.best;
    var coins = Math.max(2, Math.round(sp.value * (0.6 + f.power * 0.6) * (0.85 + weight / Math.max(1, sp.wt[1]))));
    S.save.caught[sp.id] = { n: prev.n + 1, best: Math.max(prev.best, weight) };
    S.save.catches++;
    S.save.coins += coins;
    S.save.best = Math.max(S.save.best, weight);
    persist();
    S.result = { species: sp, weight: weight, coins: coins, record: record, first: prev.n === 0 };
    S.landAnim = { x: f.fx, y: S.bob.y, weight: weight, t: 0, dir: f.dir };
    endFightHud();
    setMode('land'); S.landT = 0;
    S.shake = 10; flash(0.35);
    splashAt(f.fx, S.bob.y, 40, 1.7);
    AU.catch();
    if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
    setHint('Landed.', sp.name + ' · ' + weight.toFixed(2) + ' lb');
    S.fight = null;
  }

  function showResult() {
    var r = S.result;
    if (!r) return;
    setMode('result');
    var sp = r.species;
    var html = '' +
      '<div class="resHead"><span class="kick">' + (r.first ? 'First of its kind' : r.record ? 'New lake record' : sp.rarity) + '</span>' +
      '<h2>' + sp.name + '</h2></div>' +
      '<div class="resArt"><img src="/img/cards/lantern-lake-' + sp.art + '.jpg" alt="Watercolor field-guide painting of a ' + sp.name + '" width="420" height="420"></div>' +
      '<p class="resNote">' + sp.note + '</p>' +
      '<div class="resStats"><div><b>' + r.weight.toFixed(2) + ' lb</b><small>weight</small></div>' +
      '<div><b>' + r.coins + '</b><small>coins</small></div>' +
      '<div><b>' + (S.save.caught[sp.id] || { n: 1 }).n + '</b><small>caught</small></div></div>' +
      '<div class="resBtns"><button class="btn gold" data-act="again">Cast again</button>' +
      '<button class="btn out" data-act="journal">Field journal</button></div>';
    openSheet(html, 'result');
    syncHud();
  }

  // ---------- effects ----------
  function splashAt(x, y, n, power) {
    power = power || 1;
    for (var i = 0; i < n; i++) {
      var a = rnd(-Math.PI * 0.92, -Math.PI * 0.08);
      var sp = rnd(40, 170) * power;
      S.particles.push({ x: x, y: y, vx: Math.cos(a) * sp * 0.6, vy: Math.sin(a) * sp, life: rnd(0.35, 0.95), max: 0.95, r: rnd(0.8, 2.6) * power, g: 260 });
    }
    ring(x, y, 4, 60 * power, 1.1);
    ring(x, y, 2, 34 * power, 0.8);
    S.shake = Math.max(S.shake, 2.5 * power);
  }
  function ring(x, y, r0, max, life) {
    S.rings.push({ x: x, y: y, r: r0, max: max, life: life, t: 0 });
  }

  function updateEffects(dt) {
    var i;
    for (i = S.particles.length - 1; i >= 0; i--) {
      var p = S.particles[i];
      p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0) S.particles.splice(i, 1);
    }
    for (i = S.rings.length - 1; i >= 0; i--) {
      var r = S.rings[i];
      r.t += dt; r.r = lerp(r.r, r.max, 1 - Math.pow(0.02, dt));
      if (r.t > r.life) S.rings.splice(i, 1);
    }
    S.shake *= Math.pow(0.001, dt);
    S.flash *= Math.pow(0.002, dt);
  }

  // ---------- update ----------
  function update(dt) {
    S.t += dt;
    S.dt = dt;
    if (S.paused) { rodGeom(); return; }
    updateEffects(dt);

    // rod easing
    var target = -0.56;
    if (S.mode === 'aim') target = -0.56 - S.aim.power * 0.52;
    else if (S.mode === 'cast') target = -0.16;
    else if (S.mode === 'fight') target = -0.16;
    else if (S.mode === 'bite') target = -0.34;
    S.rod.ang = lerp(S.rod.ang, target, 1 - Math.pow(0.0009, dt));
    var bendTarget = 0.14;
    if (S.mode === 'fight') bendTarget = 0.05 + S.fight.tension * 0.22;
    else if (S.mode === 'wait' || S.mode === 'bite') bendTarget = 0.09;
    S.rod.bend = lerp(S.rod.bend, bendTarget, 1 - Math.pow(0.02, dt));
    S.rod.whip = Math.max(0, S.rod.whip - dt * 2.4);
    rodGeom();

    if (S.mode === 'cast' && S.cast) {
      S.cast.t += dt;
      var p = clamp(S.cast.t / S.cast.dur, 0, 1), e = ease(p);
      var mx = (S.cast.from.x + S.cast.to.x) / 2;
      var my = Math.min(S.cast.from.y, S.cast.to.y) - (70 + 170 * S.cast.power);
      var it = 1 - e;
      S.bob.x = it * it * S.cast.from.x + 2 * it * e * mx + e * e * S.cast.to.x;
      S.bob.y = it * it * S.cast.from.y + 2 * it * e * my + e * e * S.cast.to.y;
      if (p >= 1) landCast();
    } else if (S.mode === 'wait') {
      S.wait.t += dt;
      var b = S.wait.biteAt;
      if (!S.wait.nibble1 && S.wait.t > b - 0.95) { S.wait.nibble1 = true; nibble(); }
      if (!S.wait.nibble2 && S.wait.t > b - 0.35) { S.wait.nibble2 = true; nibble(); }
      if (S.wait.t >= b) startBite();
    } else if (S.mode === 'bite') {
      S.bite.t += dt;
      if (S.bite.t > S.bite.win) {
        S.bite = null; hideStrike();
        setHint('It let go.', 'Too slow. It spat the lure.');
        S.bob.visible = false;
        setMode('retry'); S.retryT = 1.2; AU.fail();
      }
    } else if (S.mode === 'fight') {
      fightUpdate(dt);
    } else if (S.mode === 'land') {
      S.landT += dt;
      if (S.landAnim) S.landAnim.t += dt;
      if (S.landT > 1.05) showResult();
    } else if (S.mode === 'retry') {
      S.retryT -= dt;
      if (S.retryT <= 0) {
        setMode('idle');
        S.bob.visible = false; S.bob.hang = true;
        setHint('Drag on the water to aim.', 'Release to cast.');
      }
    }
    S.bob.dip = Math.max(0, S.bob.dip - dt * 1.4);
  }

  // ---------- sheets ----------
  function openSheet(html, cls) {
    if (!el.modal) return;
    S.paused = true;
    el.sheet.className = 'sheet ' + (cls || '');
    el.sheet.innerHTML = html;
    el.modal.classList.add('open');
    el.modal.setAttribute('aria-hidden', 'false');
    AU.init();
  }
  function closeSheet() {
    if (!el.modal) return;
    el.modal.classList.remove('open');
    el.modal.setAttribute('aria-hidden', 'true');
    S.paused = false;
    if (S.mode === 'result') resetToIdle();
  }

  function journalHTML() {
    var cards = FISH.map(function (f) {
      var c = S.save.caught[f.id] || { n: 0, best: 0 };
      var got = c.n > 0;
      return '<article class="jcard ' + (got ? '' : 'locked') + '">' +
        '<img src="/img/cards/lantern-lake-' + f.art + '.jpg" alt="' + (got ? 'Watercolor painting of a ' + f.name : 'Uncaught species, hidden') + '" loading="lazy" decoding="async" width="420" height="420">' +
        '<div class="jmeta"><span class="jtag">' + f.rarity + '</span>' +
        '<h3>' + (got ? f.name : 'Not yet caught') + '</h3>' +
        '<p>' + (got ? c.n + ' caught · best ' + c.best.toFixed(2) + ' lb' : f.hint) + '</p>' +
        (got ? '<small>' + f.note + '</small>' : '') +
        '</div></article>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Field journal</span><h2>What lives in Lantern Lake</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close journal">Close</button></div>' +
      '<p class="lede">' + foundCount() + ' of ' + FISH.length + ' found · ' + (S.save.catches ? S.save.catches + ' landed · biggest ' + S.save.best.toFixed(2) + ' lb' : 'no fish landed yet') + '.</p>' +
      '<div class="jgrid">' + cards + '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="tackle">Tackle box</button><button class="btn out quiet" data-act="reset">Start the journal over</button></div>';
  }

  function tackleHTML() {
    var rows = UPGRADES.map(function (u) {
      var L = lvl(u.id), maxed = L >= MAXLVL, cost = maxed ? 0 : u.costs[L], can = !maxed && S.save.coins >= cost;
      var pips = '';
      for (var i = 0; i < MAXLVL; i++) pips += '<i class="' + (i < L ? 'on' : '') + '"></i>';
      return '<div class="upRow"><div class="upTxt"><h3>' + u.name + ' <span class="pips">' + pips + '</span></h3><p>' + u.desc + '</p></div>' +
        (maxed ? '<span class="tagmax">Maxed</span>' : '<button class="btn ' + (can ? 'gold' : 'out') + ' sm" data-act="buy" data-id="' + u.id + '"' + (can ? '' : ' disabled') + '>' + cost + ' coins</button>') +
        '</div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Tackle box</span><h2>Spend what the lake gave you</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close tackle box">Close</button></div>' +
      '<p class="lede">You have <b>' + S.save.coins + ' coins</b>. Every fish pays. Nothing here costs real money.</p>' +
      '<div class="upList">' + rows + '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="journal">Field journal</button></div>';
  }

  function howHTML() {
    return '<div class="sheetHead"><div><span class="kick">How to fish</span><h2>Four moves, one lake</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close guide">Close</button></div>' +
      '<ol class="steps">' +
      '<li><b>Aim.</b> Drag on the water and let go. Far out means deeper water and bigger fish.</li>' +
      '<li><b>Wait.</b> The float twitches twice before a real bite. Do not strike a twitch.</li>' +
      '<li><b>Strike.</b> When the float goes under, tap once. Too slow and it lets go.</li>' +
      '<li><b>Fight.</b> Hold to reel. Let go to give slack. Keep the needle in the gold band. Too tight and the line snaps. In the gold, the fish tires.</li>' +
      '</ol>' +
      '<p class="lede">Nine things live in this lake. The journal remembers every one, and the tackle box turns coins into a better night.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="close">Back to the dock</button></div>';
  }

  function buy(id) {
    var u = UPGRADES.filter(function (x) { return x.id === id; })[0];
    if (!u) return;
    var L = lvl(id);
    if (L >= MAXLVL) return;
    var cost = u.costs[L];
    if (S.save.coins < cost) return;
    S.save.coins -= cost;
    S.save.upg[id] = L + 1;
    persist(); syncHud(); AU.level();
    el.sheet.innerHTML = tackleHTML();
  }

  // ---------- init ----------
  function bindInput() {
    var cv = $('cv');
    if (!cv) return;
    cv.addEventListener('pointerdown', function (e) {
      if (S.paused) return;
      e.preventDefault();
      cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
      if (S.mode === 'idle') beginAim(e);
      else if (S.mode === 'aim') aimMove(e);
      else if (S.mode === 'bite') strike();
      else if (S.mode === 'fight') { S.fight.hold = true; }
    }, { passive: false });
    cv.addEventListener('pointermove', function (e) {
      if (S.mode === 'aim') aimMove(e);
    });
    var up = function (e) {
      if (S.mode === 'aim') endAim();
      if (S.fight) S.fight.hold = false;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    window.addEventListener('pointerup', up);

    window.addEventListener('keydown', function (e) {
      if (e.repeat) return;
      var k = e.key;
      if (k === 'Escape') { if (el.modal.classList.contains('open')) closeSheet(); return; }
      if (k === ' ' || k === 'Enter') {
        if (S.paused) return;
        e.preventDefault();
        if (S.mode === 'title') startGame();
        else if (S.mode === 'bite') strike();
        else if (S.mode === 'fight') S.fight.hold = true;
        else if (S.mode === 'idle') {
          S.aim.active = true; S.aim.x = (view.minX + view.maxX) / 2; S.aim.y = lerp(view.minY, view.dockY, 0.35);
          S.aim.power = clamp((view.dockY - S.aim.y) / Math.max(1, view.dockY - view.minY), 0, 1);
          castTo(S.aim.x, S.aim.y);
        }
      }
    });
    window.addEventListener('keyup', function (e) {
      if ((e.key === ' ' || e.key === 'Enter') && S.fight) S.fight.hold = false;
    });
    window.addEventListener('resize', function () {
      layout(); if (window.LLArt) window.LLArt.build();
    });
  }

  function bindUi() {
    $('startBtn') && $('startBtn').addEventListener('click', startGame);
    $('journalBtn') && $('journalBtn').addEventListener('click', function () { if (S.mode !== 'fight') openSheet(journalHTML(), 'wide'); });
    $('journalBtn2') && $('journalBtn2').addEventListener('click', function () { openSheet(journalHTML(), 'wide'); });
    $('tackleBtn') && $('tackleBtn').addEventListener('click', function () { if (S.mode !== 'fight') openSheet(tackleHTML(), 'wide'); });
    $('howBtn') && $('howBtn').addEventListener('click', function () { openSheet(howHTML(), 'wide'); });
    $('menuBtn') && $('menuBtn').addEventListener('click', backToTitle);
    $('soundBtn') && $('soundBtn').addEventListener('click', toggleSound);
    $('tSound') && $('tSound').addEventListener('click', toggleSound);
    if (el.modal) {
      el.modal.addEventListener('click', function (e) {
        if (e.target === el.modal) { closeSheet(); return; }
        var b = e.target.closest('[data-act]');
        if (!b) return;
        var act = b.getAttribute('data-act');
        if (act === 'close') { closeSheet(); if (S.mode === 'result') { resetToIdle(); } }
        else if (act === 'again') { closeSheet(); resetToIdle(); }
        else if (act === 'journal') { el.sheet.innerHTML = journalHTML(); }
        else if (act === 'tackle') { el.sheet.innerHTML = tackleHTML(); }
        else if (act === 'buy') { buy(b.getAttribute('data-id')); }
        else if (act === 'reset') {
          if (window.confirm('Clear every fish, coin and upgrade?')) {
            S.save = JSON.parse(JSON.stringify(DEF));
            persist(); syncHud(); el.sheet.innerHTML = journalHTML();
          }
        }
      });
    }
  }
  function resetToIdle() {
    setMode('idle');
    S.bob.visible = false; S.bob.hang = true;
    setHint('Drag on the water to aim.', 'Release to cast. Far out is deep water.');
  }
  function toggleSound() {
    AU.init();
    S.save.muted = !S.save.muted;
    AU.mute(S.save.muted); persist(); syncHud();
    if (!S.save.muted) { AU.plip(); }
  }

  function init() {
    el.hintMain = $('hintMain'); el.hintSub = $('hintSub');
    el.coins = $('coins'); el.stamBar = $('stamBar'); el.lineBar = $('lineBar');
    el.railBand = $('railBand'); el.railMark = $('railMark');
    el.fightHud = $('fightHud'); el.modal = $('modal'); el.sheet = $('sheet');
    el.title = $('title'); el.soundBtn = $('soundBtn'); el.tSound = $('tSound');
    el.strike = $('strike'); el.aimZone = $('aimZone'); el.aimDepth = $('aimDepth');
    el.tFound = $('tFound'); el.tBest = $('tBest');
    AU.muted = !!S.save.muted;
    layout();
    bindInput(); bindUi();
    document.body.dataset.mode = 'title';
    syncHud();
    S.bob.visible = false;
  }

  var last = 0;
  function loop(ts) {
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;
    update(dt);
    if (window.LLArt) window.LLArt.draw(ts / 1000);
    requestAnimationFrame(loop);
  }

  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    init();
    requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return {
    S: S, view: view, FISH: FISH, UPGRADES: UPGRADES, AU: AU,
    tensionBand: tensionBand, foundCount: foundCount, syncHud: syncHud, zoneOf: zoneOf,
    startGame: startGame, strike: strike,
    api: {
      aimAt: function (x, y) { S.aim.active = true; setMode('aim'); S.aim.x = x; S.aim.y = y; S.aim.power = clamp((view.dockY - y) / Math.max(1, view.dockY - view.minY), 0, 1); },
      cast: function () { if (S.aim.active) { S.aim.active = false; castTo(S.aim.x, S.aim.y); } },
      hold: function (v) { if (S.fight) S.fight.hold = !!v; },
      skip: function () { S.retryT = 0; },
      reset: function () { S.save = JSON.parse(JSON.stringify(DEF)); persist(); syncHud(); }
    }
  };
})();

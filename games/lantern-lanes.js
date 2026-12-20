/* Lantern Lanes — game engine.
   State, save, sound, ten-pin scoring, ball physics, balls, alleys, events,
   relics, league nights, achievements, trophy room, sheets, download.
   The painting lives in lantern-lanes-art.js. */
window.LLN = (function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  var SAVE_KEY = 'lanternLanes.v1';
  var GAME_VERSION = '1.0.0';
  var DECK_Y = 17.9, PIN_GAP = 0.58, PIN_ROW = 0.58, PIN_R = 0.115, BALL_R = 0.215, LANE_HALF = 1.05;

  /* ---------- data ---------- */
  var BALLS = [
    { id: 'house', name: 'House Ball', art: 'house', cost: 0, power: 0.55, hook: 0.55, control: 0.55,
      blurb: 'The old maroon house ball. True enough for a first night.' },
    { id: 'comet', name: 'Brass Comet', art: 'comet', cost: 120, power: 0.62, hook: 0.82, control: 0.45,
      blurb: 'A copper ball with a comet streak. Big hook, little mercy.' },
    { id: 'heron', name: 'Blue Heron', art: 'heron', cost: 160, power: 0.52, hook: 0.46, control: 0.86,
      blurb: 'Feather-quiet and straight. The control ball.' },
    { id: 'lantern', name: 'Lantern Oil', art: 'lantern', cost: 240, power: 0.60, hook: 0.64, control: 0.68,
      blurb: 'Warm amber, like the lamps above the lane. Balanced.' },
    { id: 'ironwood', name: 'Ironwood', art: 'ironwood', cost: 320, power: 0.88, hook: 0.44, control: 0.50,
      blurb: 'Heavy, dark and mean. The pins move when it arrives.' },
    { id: 'crown', name: 'Crown Jewel', art: 'crown', cost: 0, win: 1, power: 0.72, hook: 0.70, control: 0.78,
      blurb: 'The house prize. Given to anyone who takes a league night.' }
  ];
  var BALL_BY = {}; BALLS.forEach(function (b) { BALL_BY[b.id] = b; });

  var ALLEYS = [
    { id: 'lantern', name: 'Lantern Lanes', tag: 'Warm maple · true line', em: 'HOUSE ONE',
      blurb: 'Brass lamps, old wood, a hard moon at the window. The home lane.', unlock: {},
      speed: 0, hook: 1, drift: 1, action: 0, coin: 1,
      pal: { sky: ['#05080d', '#0b1622', '#17293a'], wall: '#0e1b28', lane: ['#8a5a30', '#c08a4e', '#6a3f20'], glow: '#e8a33d', neon: null, moon: '#f7e8bd' },
      bonus: 'Balanced oil. No surprises.' },
    { id: 'neon', name: 'Neon Rail', tag: 'Arcade · loud pins', em: 'THE RAIL',
      blurb: 'A narrow city alley with neon under the rail. The pins fly here.', unlock: { strikes: 5 },
      speed: 0.2, hook: 1.15, drift: 1.1, action: 0.14, coin: 1.06,
      pal: { sky: ['#06060f', '#140b2a', '#2a1450'], wall: '#150f2b', lane: ['#4a3a72', '#8f7cb8', '#2c2350'], glow: '#ff5fbf', neon: '#42e8ff', moon: null },
      bonus: 'Lively pins, more hook, a little less true.' },
    { id: 'fog', name: 'Fog Alley', tag: 'Cold mist · slick wood', em: 'LOW CLOUD',
      blurb: 'The fog rolls down the lane and the oil will not hold. Trust your line.', unlock: { strikes: 12 },
      speed: -0.1, hook: 1.3, drift: 1.35, action: 0.05, coin: 1.14,
      pal: { sky: ['#04090b', '#0c1f1d', '#20403c'], wall: '#0b1a1b', lane: ['#567470', '#9dbdb4', '#33504e'], glow: '#9fe6d8', neon: null, moon: '#cfeae0' },
      bonus: 'Slicker wood. Strong hook, more drift.' },
    { id: 'crown', name: 'Crown Room', tag: 'Red velvet · fast lane', em: 'THE CROWN',
      blurb: 'One lane behind velvet ropes, kept for league winners. Fast and true.', unlock: { wins: 1 },
      speed: 0.25, hook: 0.95, drift: 0.85, action: 0.1, coin: 1.25,
      pal: { sky: ['#0c0508', '#22090f', '#4a1218'], wall: '#2a0c12', lane: ['#7a3a28', '#d09a64', '#4a2016'], glow: '#f0c76a', neon: null, moon: null, curtain: '#6d1622' },
      bonus: 'Fast, dry, and full of coins.' }
  ];
  var ALLEY_BY = {}; ALLEYS.forEach(function (a) { ALLEY_BY[a.id] = a; });

  var ITEMS = [
    { id: 'cork', name: 'Cork Knob', rarity: 'Common', note: 'A soft cork from an old ball. The line wanders less.', fx: 'drift', v: 0.88 },
    { id: 'rosin', name: 'Rosin Bag', rarity: 'Common', note: 'Sticky dust for a dry thumb. Better grip, more hook.', fx: 'hook', v: 1.1 },
    { id: 'towel', name: 'House Towel', rarity: 'Common', note: 'Worn thin, still useful. A coin for every pin.', fx: 'pincoin', v: 1 },
    { id: 'wax', name: 'Wax Paper', rarity: 'Uncommon', note: 'Saves a ball from the return belt. Keeps it steady.', fx: 'drift', v: 0.92 },
    { id: 'hook', name: 'Brass Hook', rarity: 'Uncommon', note: 'For a spare you thought you could not reach.', fx: 'hook', v: 1.18 },
    { id: 'glove', name: 'Doorman Glove', rarity: 'Uncommon', note: 'He let you in late once. The guide line shows more.', fx: 'assist', v: 1 },
    { id: 'ashtray', name: 'Silver Ashtray', rarity: 'Rare', note: 'From the lounge. Worth a little on every game.', fx: 'coinpct', v: 0.15 },
    { id: 'lucky', name: 'Lucky Pin', rarity: 'Rare', note: 'A cracked pin, kept for luck. More relics turn up.', fx: 'relic', v: 0.3 },
    { id: 'cat', name: 'Alley Cat Charm', rarity: 'Rare', note: 'A tin cat. The pins fall a little easier.', fx: 'action', v: 0.07 },
    { id: 'ring', name: 'The 300 Ring', rarity: 'Legendary', note: 'Somebody rolled perfect here. The ring remembers.', fx: 'multi', v: 1 },
    { id: 'first', name: 'The First Lantern', rarity: 'Legendary', note: 'The lamp they lit on opening night. Still warm.', fx: 'multi', v: 2 }
  ];
  var ITEM_BY = {}; ITEMS.forEach(function (i) { ITEM_BY[i.id] = i; });

  var EVENTS = [
    { id: 'lights', name: 'House Lights Dim', kind: 'normal', frames: 3, blurb: 'The lamps drop low. The line is easier to see.', fx: { drift: 0.75 } },
    { id: 'loose', name: 'Loose Rack', kind: 'normal', frames: 3, blurb: 'The pinsetter was in a hurry. They fall easy tonight.', fx: { action: 0.18 } },
    { id: 'lucky', name: 'Lucky Pin', kind: 'normal', frames: 2, blurb: 'One pin is feeling generous. A spare may come free.', fx: { lucky: 1 } },
    { id: 'oil', name: 'Fresh Oil', kind: 'normal', frames: 3, blurb: 'The lane was just dressed. Your hook bites harder.', fx: { hook: 1.45 } },
    { id: 'double', name: 'Double Night', kind: 'normal', frames: 3, blurb: 'The house pays double for every pin this frame.', fx: { coin: 2 } },
    { id: 'golden', name: 'The Golden Pin', kind: 'rare', frames: 2, blurb: 'One pin is solid gold. The house pays for it at once.', fx: { gold: 1 } },
    { id: 'perfect', name: 'A Perfect Line', kind: 'rare', frames: 2, blurb: 'The oil, the light, the wood line up. Strike luck is up.', fx: { strike: 1.35, action: 0.12 } },
    { id: 'moon', name: 'Moon Over the Lane', kind: 'rare', frames: 3, blurb: 'The moon clears the window. Every pin glows.', fx: { action: 0.25, relic: 0.2 } }
  ];
  var EVENT_BY = {}; EVENTS.forEach(function (e) { EVENT_BY[e.id] = e; });

  function achDefs() {
    var st = function () { return S.save.stats; };
    return [
      { id: 'firstStrike', name: 'First Blood', desc: 'Roll your first strike.', goal: 1, val: function () { return st().strikes; }, reward: 25 },
      { id: 'double', name: 'Double', desc: 'Two strikes in a row.', goal: 1, val: function () { return st().doubles; }, reward: 30 },
      { id: 'turkey', name: 'Turkey', desc: 'Three strikes in a row.', goal: 1, val: function () { return st().turkeys; }, reward: 60 },
      { id: 'spares10', name: 'Clean Up', desc: 'Roll 10 spares.', goal: 10, val: function () { return st().spares; }, reward: 40 },
      { id: 'strikes50', name: 'Lamp Lighter', desc: 'Roll 50 strikes.', goal: 50, val: function () { return st().strikes; }, reward: 100 },
      { id: 'pins500', name: 'Pin Money', desc: 'Knock down 500 pins.', goal: 500, val: function () { return st().pins; }, reward: 80 },
      { id: 'game150', name: 'House Regular', desc: 'Score 150 in one game.', goal: 1, val: function () { return S.save.stat150 ? 1 : 0; }, reward: 50 },
      { id: 'game200', name: 'Night Champion', desc: 'Score 200 in one game.', goal: 1, val: function () { return S.save.stat200 ? 1 : 0; }, reward: 120 },
      { id: 'clean', name: 'No Open Frames', desc: 'Finish a game without an open frame.', goal: 1, val: function () { return S.save.statClean ? 1 : 0; }, reward: 100 },
      { id: 'perfect', name: 'The 300 Ring', desc: 'Roll a perfect game.', goal: 1, val: function () { return S.save.stat300 ? 1 : 0; }, reward: 300 },
      { id: 'groove', name: 'In the Groove', desc: 'Roll 100 balls.', goal: 100, val: function () { return st().rolls; }, reward: 60 },
      { id: 'tourist', name: 'Four Shores', desc: 'Play in all four alleys.', goal: 4, val: function () { return Object.keys(S.save.alleys || {}).length; }, reward: 80 },
      { id: 'league', name: 'League Night', desc: 'Win a league night.', goal: 1, val: function () { return st().wins; }, reward: 90 },
      { id: 'collector', name: 'Cabinet Man', desc: 'Collect 5 relics.', goal: 5, val: function () { return Object.keys(S.save.items || {}).length; }, reward: 70 }
    ];
  }
  var ACHS = [];
  var TOUR_NAMES = ['Maggie Finch', 'Old Silas'];

  /* ---------- save ---------- */
  function baseSave() {
    return {
      v: 1, coins: 0, muted: false, alley: 'lantern', ball: 'house', owned: { house: 1 },
      alleys: { lantern: 1 }, items: {}, ach: {}, cups: { gold: 0, silver: 0, bronze: 0 },
      best: 0, bestGame: null, tourBest: 0, alleyBest: {}, records: [],
      stat150: 0, stat200: 0, stat300: 0, statClean: 0,
      stats: { rolls: 0, pins: 0, strikes: 0, spares: 0, doubles: 0, turkeys: 0, games: 0,
        events: 0, relics: 0, tournaments: 0, wins: 0, gutters: 0 }
    };
  }
  var S = {
    mode: 'title', save: null, view: { w: 0, h: 0 }, frame: 0, ballNo: 1,
    pinsLeft: new Array(10).fill(true), pins: [], ball: null,
    aim: { x: 0, hook: 0 }, power: { val: 0, dir: 1 },
    event: null, league: null, leagueCard: false, resultT: 0, pending: false, gameCoins: 0,
    streak: 0, frameStrikes: 0, frameSpares: 0, bannerT: 0, drag: null
  };

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { }
    var s = baseSave();
    if (raw) {
      try {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          Object.keys(s).forEach(function (k) { if (p[k] !== undefined) s[k] = p[k]; });
          s.stats = Object.assign({}, baseSave().stats, p.stats || {});
          s.cups = Object.assign({}, baseSave().cups, p.cups || {});
          s.owned = Object.assign({ house: 1 }, p.owned || {});
          s.alleys = Object.assign({ lantern: 1 }, p.alleys || {});
          s.items = p.items || {}; s.ach = p.ach || {};
          s.records = Array.isArray(p.records) ? p.records.slice(0, 8) : [];
          s.alleyBest = p.alleyBest || {};
          s.ball = BALL_BY[s.ball] ? s.ball : 'house';
          s.alley = ALLEY_BY[s.alley] ? s.alley : 'lantern';
          s.owned[s.ball] = 1; s.alleys[s.alley] = 1;
        }
      } catch (e) { }
    }
    return s;
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.save)); } catch (e) { }
  }
  S.save = load();

  /* ---------- audio ---------- */
  var AU = (function () {
    var ctx = null, master = null, muted = false;
    function init() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    }
    function tone(f, d, type, vol, slide) {
      if (!ctx || muted) return;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), ctx.currentTime + d);
      g.gain.value = 0; g.gain.linearRampToValueAtTime(vol || 0.12, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d);
      o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + d + 0.02);
    }
    function noise(d, vol, freq) {
      if (!ctx || muted) return;
      var len = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900;
      var g = ctx.createGain(); g.gain.value = vol || 0.2; g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d);
      src.connect(f); f.connect(g); g.connect(master); src.start();
    }
    return {
      init: init,
      mute: function (v) { muted = !!v; },
      click: function () { tone(520, 0.06, 'triangle', 0.07, -120); },
      coin: function () { tone(880, 0.09, 'triangle', 0.08); setTimeout(function () { tone(1320, 0.12, 'triangle', 0.07); }, 70); },
      roll: function () { noise(1.5, 0.16, 380); tone(70, 1.2, 'sine', 0.05, -20); },
      gutter: function () { noise(0.5, 0.1, 250); tone(120, 0.5, 'sine', 0.06, -60); },
      crash: function () {
        noise(0.5, 0.34, 2400);
        for (var i = 0; i < 5; i++) setTimeout(function () { noise(0.12, 0.12, 1800 + Math.random() * 1400); }, 30 + i * 55);
      },
      strike: function () {
        [392, 523, 659, 784].forEach(function (f, i) { setTimeout(function () { tone(f, 0.5, 'triangle', 0.1); }, i * 80); });
      },
      spare: function () { [440, 554].forEach(function (f, i) { setTimeout(function () { tone(f, 0.3, 'triangle', 0.09); }, i * 90); }); },
      relic: function () { [660, 880, 1100].forEach(function (f, i) { setTimeout(function () { tone(f, 0.35, 'sine', 0.08); }, i * 90); }); }
    };
  })();

  /* ---------- geometry / scoring ---------- */
  var PIN_POS = (function () {
    var out = [];
    for (var r = 0; r < 4; r++) {
      for (var i = 0; i <= r; i++) out.push({ x: (i - r / 2) * PIN_GAP, y: DECK_Y + r * PIN_ROW });
    }
    return out;
  })();

  function scoreGame(frames) {
    var totals = [], running = 0, complete = true;
    function nextRolls(fi, n) {
      var out = [];
      for (var i = fi + 1; i < 10 && out.length < n; i++) {
        var r = frames[i] && frames[i].rolls || [];
        for (var j = 0; j < r.length && out.length < n; j++) out.push(r[j]);
      }
      return out.length >= n ? out : null;
    }
    for (var f = 0; f < 10; f++) {
      var rolls = (frames[f] && frames[f].rolls) || [];
      var val = null;
      if (rolls.length === 0) { complete = false; }
      if (f < 9) {
        if (rolls[0] === 10) {
          var nx = nextRolls(f, 2);
          val = nx ? 10 + nx[0] + nx[1] : null;
        } else if (rolls.length >= 2) {
          if (rolls[0] + rolls[1] === 10) {
            var n1 = nextRolls(f, 1);
            val = n1 ? 10 + n1[0] : null;
          } else val = rolls[0] + rolls[1];
        }
      } else if (rolls.length >= 2) {
        var tenth = rolls[0] + rolls[1];
        if (rolls[0] === 10 || tenth === 10) {
          if (rolls.length >= 3) val = tenth + rolls[2];
        } else val = tenth;
      }
      if (val === null) { complete = false; totals.push(null); }
      else { running += val; totals.push(running); }
    }
    // total is the final score only when complete; mid-game it is the
    // running total of resolved frames, so callers must label it as such.
    return { totals: totals, running: running, total: totals[9] === null || totals[9] === undefined ? running : totals[9], complete: complete };
  }

  function frameMarks(f, i) {
    var rolls = f.rolls || [], marks = [];
    if (i < 9) {
      if (rolls[0] === 10) return ['X', ''];
      marks[0] = rolls.length ? (rolls[0] === 0 ? '–' : '' + rolls[0]) : '';
      if (rolls.length >= 2) {
        if (rolls[0] + rolls[1] === 10) marks[1] = '/';
        else marks[1] = rolls[1] === 0 ? '–' : '' + rolls[1];
      } else marks[1] = '';
      return marks;
    }
    for (var k = 0; k < 3; k++) {
      var v = rolls[k];
      if (v === undefined) { marks[k] = ''; continue; }
      var prev = rolls[k - 1];
      if (v === 10) marks[k] = 'X';
      else if (k > 0 && prev !== 10 && prev + v === 10) marks[k] = '/';
      else marks[k] = v === 0 ? '–' : '' + v;
    }
    return marks;
  }

  function frameHTML() {
    if (!S.frames) return '';
    if (S.leagueCard) {
      // League night is three frames, most pins wins (no strike/spare
      // bonus), so the strip shows league frames and a pin total rather
      // than an empty ten-frame game.
      var L = S.league || { frame: 0, total: 0 };
      var lh = '<span id="frameLine">League frame <b>' + Math.min(3, L.frame + 1) + '</b> of 3 · ball <b>' + S.ballNo + '</b> · <b>' + L.total + '</b> pins</span>';
      var cum = 0;
      for (var li = 0; li < 3; li++) {
        var lm = frameMarks(S.frames[li] || { rolls: [] }, li);
        var lr = (S.frames[li] && S.frames[li].rolls) || [];
        cum += lr.reduce(function (a, v) { return a + v; }, 0);
        lh += '<span class="fc' + (li === L.frame && !L.over ? ' cur' : '') + '"><b>' + (li + 1) + '</b>' +
          '<span class="m">' + (lm[0] || '·') + ' ' + (lm[1] || '') + '</span>' +
          '<span class="s">' + (lr.length ? cum : '') + '</span></span>';
      }
      return lh;
    }
    var sc = scoreGame(S.frames);
    var html = '<span id="frameLine">Frame <b>' + Math.min(10, S.frame + 1) + '</b> of 10 · ball <b>' + S.ballNo + '</b></span>';
    for (var i = 0; i < 10; i++) {
      var m = frameMarks(S.frames[i], i);
      html += '<span class="fc' + (i === S.frame ? ' cur' : '') + '"><b>' + (i + 1) + '</b>' +
        '<span class="m">' + (i < 9 ? (m[0] || '·') + ' ' + (m[1] || '') : (m[0] || '·') + ' ' + (m[1] || '') + ' ' + (m[2] || '')) + '</span>' +
        '<span class="s">' + (sc.totals[i] === null ? '' : sc.totals[i]) + '</span></span>';
    }
    return html;
  }

  /* ---------- bonuses ---------- */
  // Multiplicative relic effects (hook, drift): owned relics multiply
  // together, e.g. Cork Knob 0.88 x Wax Paper 0.92 = 0.8096 drift.
  // Summing them (the old bug) made two drift relics give x1.80.
  function relicMult(kind) {
    var total = 1;
    ITEMS.forEach(function (it) {
      if (!S.save.items[it.id]) return;
      if (it.fx === kind) total *= it.v;
    });
    return total;
  }
  // Additive relic effects (pincoin, coinpct, action, relic, assist).
  function relicBonus(kind) {
    var total = 0;
    ITEMS.forEach(function (it) {
      if (!S.save.items[it.id]) return;
      if (it.fx === kind) total += it.v;
      if (it.fx === 'multi') {
        if (kind === 'action') total += 0.04 * it.v;
        if (kind === 'relic') total += 0.1 * it.v;
        if (kind === 'coinpct') total += 0.06 * it.v;
      }
    });
    return total;
  }
  function ballNow() { return BALL_BY[S.save.ball] || BALLS[0]; }
  function alleyNow() { return ALLEY_BY[S.save.alley] || ALLEYS[0]; }
  function eventFx(key) {
    var mult = { hook: 1, coin: 1, drift: 1 };
    var e = S.event && EVENT_BY[S.event.id];
    if (e && e.fx && e.fx[key] !== undefined) return e.fx[key];
    return mult[key] !== undefined ? mult[key] : 0;
  }

  /* ---------- game flow ---------- */
  // One reset policy everywhere: aim and hook both reset at the start of
  // a game, a league night, and each new frame (game or league). Balls
  // within a frame keep the player's line so spares can be adjusted.
  function resetAim() { S.aim.x = 0; S.aim.hook = 0; }

  function startGame() {
    AU.init();
    hideTitle();
    S.frames = [];
    for (var i = 0; i < 10; i++) S.frames.push({ rolls: [] });
    S.frame = 0; S.ballNo = 1; S.pinsLeft = new Array(10).fill(true);
    S.pins = []; S.ball = null; S.streak = 0; S.gameCoins = 0;
    S.event = null; S.league = null; S.leagueCard = false; S.pending = false;
    resetAim();
    document.body.classList.remove('tour');
    S.save.alleys[S.save.alley] = 1;
    persist();
    maybeEvent();
    setMode('aim');
    syncHud();
    setHint('Drag to set your line. Tap Roll when ready.', true);
  }

  function newRack() { S.pinsLeft = new Array(10).fill(true); }

  function setMode(m) {
    S.mode = m;
    document.body.dataset.mode = m;
    var b = $('rollBtn');
    if (b) {
      b.classList.toggle('power', m === 'power');
      b.textContent = m === 'power' ? 'Set' : 'Roll';
    }
    if (m === 'aim') setHint('Drag to set your line. Tap Roll when ready.', true);
    else if (m === 'power') setHint('Tap Set to lock the power.', false);
    else if (m === 'roll') setHint('Down the lane…', false);
    else if (m === 'result') setHint('Tap to step up for the next ball.', false);
  }

  function setHint(main) {
    var el = $('hintBar');
    if (!el) return;
    if (S.mode === 'aim') {
      var hv = hookLabel();
      el.innerHTML = main + ' <span id="aimRead">' + (S.aim.x < -0.18 ? 'Left' : S.aim.x > 0.18 ? 'Right' : 'Centre') + ' · ' + hv + '</span>';
    } else el.textContent = main;
  }
  function hookLabel() {
    var h = S.aim.hook;
    if (h === 0) return 'Straight';
    if (h < 0) return h === -3 ? 'Hard left' : h === -2 ? 'Left' : 'Soft left';
    return h === 3 ? 'Hard right' : h === 2 ? 'Right' : 'Soft right';
  }

  function maybeEvent() {
    if (S.event) return;
    if (S.frame < 1 && !S.save.stats.games) return;
    var chance = 0.26;
    var rare = Math.random() < 0.08 && S.save.stats.games >= 1;
    var pool = EVENTS.filter(function (e) { return (e.kind === 'rare') === rare; });
    if (Math.random() > (rare ? 0.5 : chance)) return;
    var e = pick(pool);
    S.event = { id: e.id, left: e.frames };
    S.save.stats.events++;
    persist();
    toast(rare ? 'Rare alley event' : 'Alley event', e.name + ' — ' + e.blurb, rare);
    if (e.fx.gold) {
      pay(60, true);
      toast('The golden pin', 'The house pays you 60 coins.', true);
    }
    syncEvent();
  }
  function tickEvent() {
    if (!S.event) return;
    S.event.left--;
    if (S.event.left <= 0) {
      S.event = null;
      syncEvent();
      maybeEvent();
    } else syncEvent();
  }
  function syncEvent() {
    var el = $('eventChip');
    if (!el) return;
    if (!S.event) { el.className = ''; el.textContent = ''; return; }
    var e = EVENT_BY[S.event.id];
    el.className = 'on' + (e.kind === 'rare' ? ' rare' : '');
    el.textContent = e.name + ' · ' + S.event.left + ' frames';
  }

  function startPower() {
    if (S.mode !== 'aim') return;
    AU.init(); AU.click();
    S.power.val = 0; S.power.dir = 1;
    setMode('power');
  }
  function lockPower() {
    if (S.mode !== 'power') return;
    var p = clamp(S.power.val, 0.18, 1);
    AU.click();
    beginRoll(p);
  }

  function beginRoll(power) {
    var ball = ballNow(), alley = alleyNow();
    var hookF = (S.aim.hook / 3) * (0.26 + ball.hook * 0.3) * alley.hook * eventFx('hook') * relicMult('hook');
    S.ball = {
      x: S.aim.x, y: 0.35, vx: 0,
      speed: 6.8 + power * 3.1 + ball.power * 1.2 + alley.speed,
      hook: hookF,
      // Drift factor was 0.55: house-ball strikes were ~0.1% even on the best line.
      drift: (Math.random() - 0.5) * (1 - ball.control) * 0.30 * alley.drift * eventFx('drift') * relicMult('drift'),
      t: 0, done: false, gutter: false, power: power, bounces: 0
    };
    S.pins = [];
    PIN_POS.forEach(function (p, i) {
      if (!S.pinsLeft[i]) return;
      S.pins.push({ id: i, x: p.x, y: p.y, bx: p.x, by: p.y, vx: 0, vy: 0, down: false, tilt: 0, spin: 0, hit: 0 });
    });
    S.pending = false;
    S.resultT = 0;
    setMode('roll');
    AU.roll();
    syncHud();
  }

  function stepSim(dt) {
    var b = S.ball;
    if (!b) return;
    b.t += dt;
    if (!b.done) {
      b.vx += b.hook * 0.9 * dt;
      b.vx += b.drift * dt;
      b.x += b.vx * dt;
      b.y += b.speed * dt * 1.6;
      if (Math.abs(b.x) > LANE_HALF + BALL_R * 0.32 && !b.gutter && b.y < DECK_Y + 1.3) {
        b.gutter = true;
        b.x = Math.sign(b.x) * (LANE_HALF + 0.12);
        b.vx = 0; b.speed *= 0.55;
        AU.gutter();
      }
      if (b.gutter) { b.x = Math.sign(b.x) * (LANE_HALF + 0.12); b.vx = 0; }
    }
    // pins
    for (var i = 0; i < S.pins.length; i++) {
      var p = S.pins[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.x = clamp(p.x, -1.45, 1.45); p.y = clamp(p.y, 16.9, 20.6);
      p.vx *= Math.pow(0.16, dt); p.vy *= Math.pow(0.16, dt);
      if (p.vx * p.vx + p.vy * p.vy < 0.0004) { p.vx = 0; p.vy = 0; }
      var d0 = Math.hypot(p.x - p.bx, p.y - p.by);
      p.tilt = clamp(d0 / 0.42 + Math.hypot(p.vx, p.vy) / 4.2, 0, 1);
      if (d0 > 0.19 || p.tilt > 0.72) p.down = true;
      // ball collision
      if (!b.gutter && !b.done && b.y > DECK_Y - 0.9 && b.y < DECK_Y + 3.0) {
        var dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
        if (d < PIN_R + BALL_R * 0.92 && d > 0.0001) {
          var nx = dx / d, ny = dy / d;
          var impact = Math.max(2.6, (b.speed * Math.abs(ny)) * 1.1) * (1 + alleyNow().action + eventFx('action') + relicBonus('action'));
          // A Perfect Line (fx.strike 1.35): a modest extra pin-action
          // bump, fresh-rack balls only, so it helps strikes without
          // turning every spare attempt into a clear-out.
          var strikeFx = eventFx('strike');
          if (strikeFx > 1 && isFreshRackRoll()) impact *= 1 + (strikeFx - 1) * 0.3;
          p.vx += nx * impact * 0.7 + b.vx * 0.35;
          p.vy += Math.abs(ny) * impact * 1.25;
          p.down = true; p.hit++;
          b.vx = b.vx * 0.94 + nx * 0.3;
          b.speed *= 0.965;
          var push = (PIN_R + BALL_R * 0.92 - d) + 0.004;
          p.x += nx * push; p.y += ny * push;
          if (p.hit < 2) AU.crash();
        }
      }
    }
    // pin to pin
    for (var a = 0; a < S.pins.length; a++) {
      var A = S.pins[a];
      for (var c = a + 1; c < S.pins.length; c++) {
        var C = S.pins[c];
        var ddx = C.x - A.x, ddy = C.y - A.y, dd = Math.hypot(ddx, ddy);
        if (dd < PIN_R * 2 && dd > 0.0001) {
          var nnx = ddx / dd, nny = ddy / dd;
          var rel = (A.vx - C.vx) * nnx + (A.vy - C.vy) * nny;
          if (rel > 0) {
            var j = rel * 0.9;
            A.vx -= nnx * j; A.vy -= nny * j;
            C.vx += nnx * j * 0.92; C.vy += nny * j * 0.92;
            C.down = C.down || rel > 0.9;
            var ov = (PIN_R * 2 - dd) * 0.5;
            A.x -= nnx * ov; A.y -= nny * ov;
            C.x += nnx * ov; C.y += nny * ov;
          }
        }
      }
    }
    if (!b.done) {
      if (b.y > 21.3 || (b.gutter && b.y > 19.8)) { b.done = true; b.y = Math.min(b.y, 21.3); }
    }
    if (b.done && b.t > 3.4) finishRoll();
  }

  // Is this roll the first ball at a fresh rack of ten? Only clearing a
  // fresh rack is a strike. A gutter followed by ten, a 7-3 spare, and
  // a 10th-frame X-0-10 are spares; 10th-frame fill balls after X-X or
  // a spare are fresh racks, so clearing one is a strike.
  function isFreshRackRoll() {
    if (S.league && S.league.active) return S.ballNo === 1;
    if (S.frame < 9) return S.ballNo === 1;
    var rolls = (S.frames && S.frames[9] && S.frames[9].rolls) || [];
    if (S.ballNo === 1) return true;
    if (S.ballNo === 2) return rolls[0] === 10;
    return (rolls[0] === 10 && rolls[1] === 10) ||
      (rolls[0] !== 10 && rolls[0] + rolls[1] === 10);
  }
  function classifyRoll(fallen, allDown) {
    var fresh = isFreshRackRoll();
    return {
      fresh: fresh,
      strike: !!(fresh && allDown && fallen === 10),
      spare: !!(!fresh && allDown)
    };
  }

  function finishRoll() {
    if (!S.ball || S.ball.finished) return;
    S.ball.finished = true;
    var fallen = 0;
    S.pins.forEach(function (p) { if (p.down) fallen++; });
    var started = S.pins.length;
    if (eventFx('lucky') && fallen > 0 && fallen < started) {
      var give = S.pins.filter(function (p) { return !p.down; })[0];
      if (give) { give.down = true; give.tilt = 1; fallen++; toast('Lucky pin', 'One extra pin falls your way.', true); }
    }
    S.save.stats.rolls++;
    S.save.stats.pins += fallen;
    if (fallen === 0) S.save.stats.gutters++;
    var standing = new Array(10).fill(false);
    S.pins.forEach(function (p) { if (!p.down) standing[p.id] = true; });
    var allDown = standing.every(function (v) { return !v; });
    var kind = classifyRoll(fallen, allDown);
    payRoll(fallen, allDown, kind);
    showBanner(fallen, allDown, kind);
    // Only a true fresh-rack strike counts toward strike stats, the
    // streak (doubles/turkeys) and the 5/12-strike alley unlocks.
    // A spare conversion counts as a spare and ends any strike streak.
    if (kind.strike) { S.streak++; S.save.stats.strikes++; if (S.streak === 2) S.save.stats.doubles++; if (S.streak === 3) S.save.stats.turkeys++; }
    else S.streak = 0;
    if (kind.spare) S.save.stats.spares++;
    S.pinsLeft = standing;
    S.after = { fallen: fallen, allDown: allDown, strike: kind.strike, spare: kind.spare };
    if (S.league && S.league.active) leagueAfterRoll(fallen, allDown);
    else applyFrameRoll(fallen, allDown);
    checkAch();
    syncHud();
    if (S.mode === 'over') { S.resultT = 0; return; }
    S.resultT = 2.6;
    setMode('result');
  }

  function payRoll(fallen, allDown, kind) {
    var alley = alleyNow();
    var mult = alley.coin * (eventFx('coin') || 1) * (1 + relicBonus('coinpct'));
    var coins = fallen * (1 + relicBonus('pincoin')) * mult;
    // Strike bonus +10 (including 10th-frame fresh-rack strikes),
    // spare bonus +5.
    if (kind.strike) coins += 10 * mult;
    else if (kind.spare) coins += 5 * mult;
    coins = Math.round(coins);
    pay(coins, true);
    S.gameCoins += coins;
    if (kind.strike) {
      setTimeout(function () { AU.strike(); }, 420);
      maybeRelic(0.13);
    } else if (kind.spare) {
      maybeRelic(0.06);
    }
  }

  function showBanner(fallen, allDown, kind) {
    var main = '', sub = '';
    if (kind.strike) { main = 'STRIKE'; sub = 'All ten down'; }
    else if (kind.spare) { main = 'SPARE'; sub = 'Clean frame'; }
    else if (fallen === 0) { main = 'GUTTER'; sub = 'No pins'; }
    else { main = fallen + (fallen === 1 ? ' PIN' : ' PINS'); sub = S.ballNo === 1 ? 'Second ball coming' : 'Frame closed'; }
    var el = $('banner');
    if (!el) return;
    $('bannerMain').textContent = main;
    $('bannerSub').textContent = sub;
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    S.bannerT = 1.9;
    if (kind.strike) AU.strike(); else if (kind.spare) AU.spare();
  }

  function applyFrameRoll(fallen, allDown) {
    var f = S.frame, tenth = f === 9;
    var rolls = S.frames[f].rolls;
    rolls.push(fallen);
    var firstWasStrike = tenth && rolls.length > 1 && rolls[0] === 10;
    if (allDown) {
      if (!tenth) { advanceFrame(); return; }
      if (S.ballNo === 1) { newRack(); S.ballNo = 2; return; }
      if (S.ballNo === 2) { newRack(); S.ballNo = 3; return; }
      endGame(); return;
    }
    if (S.ballNo === 1) { S.ballNo = 2; return; }
    if (tenth && S.ballNo === 2 && firstWasStrike) { S.ballNo = 3; return; }
    if (tenth && S.ballNo === 3) { endGame(); return; }
    advanceFrame();
  }

  function advanceFrame() {
    S.frame++;
    if (S.frame >= 10) { endGame(); return; }
    S.ballNo = 1;
    newRack();
    tickEvent();
    maybeEvent();
    S.pins = [];
    resetAim();
    setMode('aim');
    syncHud();
  }

  function nextBall() {
    if (S.pending) return;
    S.pending = true;
    var el = $('banner'); if (el) el.classList.remove('on');
    if (S.mode === 'over' || S.mode === 'title') { S.pending = false; return; }
    S.ball = null; S.pins = [];
    if (S.league && S.league.active && S.league.over) { S.pending = false; return; }
    setMode('aim');
    syncHud();
    S.pending = false;
  }

  function endGame() {
    var sc = scoreGame(S.frames);
    var score = sc.total || 0;
    var strikes = 0, spares = 0, opens = 0;
    for (var i = 0; i < 10; i++) {
      var r = S.frames[i].rolls;
      if (r[0] === 10) strikes++;
      else if (r.length > 1 && r[0] + r[1] === 10) spares++;
      else opens++;
    }
    S.save.stats.games++;
    if (score > (S.save.best || 0)) { S.save.best = score; S.save.bestGame = { score: score, alley: S.save.alley }; }
    if (score >= 150) S.save.stat150 = 1;
    if (score >= 200) S.save.stat200 = 1;
    if (score >= 300) S.save.stat300 = 1;
    if (opens === 0) S.save.statClean = 1;
    S.save.alleyBest[S.save.alley] = Math.max(S.save.alleyBest[S.save.alley] || 0, score);
    S.save.records.push({ score: score, alley: S.save.alley, date: new Date().toISOString().slice(0, 10) });
    S.save.records.sort(function (a, b) { return b.score - a.score; });
    S.save.records = S.save.records.slice(0, 5);
    var bonus = 25; pay(bonus, true); S.gameCoins += bonus;
    persist(); checkAch(); syncHud();
    setMode('over');
    openSheet(gameResultHTML(score, strikes, spares, opens), 'result');
    AU.coin();
  }

  /* ---------- league ---------- */
  function startLeague() {
    closeSheet();
    AU.init();
    hideTitle();
    S.league = { active: true, over: false, frame: 0, total: 0, rivalTotals: [0, 0], result: null };
    S.leagueCard = true;
    S.frames = [];
    for (var i = 0; i < 10; i++) S.frames.push({ rolls: [] });
    S.frame = 0; S.ballNo = 1; S.event = null; S.pins = []; S.ball = null; S.streak = 0;
    resetAim();
    newRack();
    document.body.classList.add('tour');
    setMode('aim');
    syncHud();
    toast('League night', 'Three frames against Maggie and Silas. Most pins wins.', true);
  }

  function rivalFrame() {
    var first = Math.random() < 0.12 ? 10 : Math.floor(rnd(2, 9));
    var out = { rolls: [first], total: first };
    if (first < 10) {
      var rem = 10 - first;
      var v = Math.random() < 0.2 ? rem : Math.min(rem - 1, Math.floor(rnd(0, 5)));
      out.rolls.push(Math.max(0, v)); out.total += Math.max(0, v);
    }
    return out;
  }

  function leagueAfterRoll(fallen, allDown) {
    var L = S.league;
    L.total += fallen;
    // Record the roll so the strip/scorecard show the league frames.
    if (S.frames[L.frame]) S.frames[L.frame].rolls.push(fallen);
    S.frame = L.frame;
    if (S.ballNo === 1 && !allDown) { S.ballNo = 2; return; }
    for (var i = 0; i < 2; i++) {
      var rf = rivalFrame();
      L.rivalTotals[i] += rf.total;
    }
    L.frame++;
    S.frame = Math.min(2, L.frame);
    if (L.frame >= 3) { finishLeague(); return; }
    S.ballNo = 1; newRack(); S.pins = [];
    resetAim();
    setMode('aim');
    syncHud();
    toast('Frame ' + L.frame + ' done', 'You ' + L.total + ' · ' + TOUR_NAMES[0] + ' ' + L.rivalTotals[0] + ' · ' + TOUR_NAMES[1] + ' ' + L.rivalTotals[1], false);
  }

  function finishLeague() {
    var L = S.league;
    L.over = true; L.active = false;
    var scores = [L.total, L.rivalTotals[0], L.rivalTotals[1]];
    var better = scores.filter(function (v) { return v > L.total; }).length;
    var rank = better + 1;
    var prize = rank === 1 ? 150 : rank === 2 ? 80 : 40;
    var cup = rank === 1 ? 'gold' : rank === 2 ? 'silver' : 'bronze';
    S.save.cups[cup] = (S.save.cups[cup] || 0) + 1;
    S.save.stats.tournaments++;
    if (rank === 1) S.save.stats.wins++;
    S.save.tourBest = Math.max(S.save.tourBest || 0, L.total);
    pay(prize, true);
    if (rank === 1) maybeRelic(0.5);
    document.body.classList.remove('tour');
    persist(); checkAch(); syncHud();
    setMode('over');
    openSheet(leagueResultHTML(scores, rank, prize, cup), 'result');
    AU.strike();
  }

  function leaveLeague() {
    if (S.league) S.league = null;
    document.body.classList.remove('tour');
    closeSheet();
    backToTitle();
  }

  /* ---------- relics + achievements ---------- */
  function maybeRelic(chance) {
    chance = chance * (1 + relicBonus('relic') + eventFx('relic'));
    if (Math.random() > chance) return;
    // Drops always reroll to an unowned relic while any are missing.
    // Once the cabinet is full a duplicate has no effect, so the house
    // buys it back for coins instead of stacking a dead copy.
    var missing = ITEMS.filter(function (i) { return !S.save.items[i.id]; });
    if (!missing.length) {
      var dup = pick(ITEMS);
      var value = { Common: 25, Uncommon: 40, Rare: 70, Legendary: 150 }[dup.rarity] || 25;
      S.save.stats.relics++;
      pay(value, true);
      persist(); checkAch(); syncHud();
      AU.relic();
      toast('Relic duplicate', 'Another ' + dup.name + ' — the house buys it back for ' + value + ' coins.', true);
      return;
    }
    var it = pick(missing);
    S.save.items[it.id] = 1;
    S.save.stats.relics++;
    persist(); checkAch(); syncHud();
    AU.relic();
    toast('Relic found', it.name + ' — ' + it.note, true);
  }

  function checkAch() {
    ACHS.forEach(function (a) {
      if (S.save.ach[a.id]) return;
      if (a.val() >= a.goal) {
        S.save.ach[a.id] = 1;
        S.save.coins += a.reward;
        toast('Achievement', a.name + ' · +' + a.reward + ' coins', false);
        AU.coin();
      }
    });
    persist(); syncHud();
  }

  function pay(n, quiet) {
    S.save.coins += n;
    persist(); syncHud();
    if (!quiet) AU.coin();
  }

  /* ---------- UI ---------- */
  function syncHud() {
    var c = $('coins'); if (c) c.textContent = S.save.coins;
    var ab = $('alleyBtn'); if (ab) ab.textContent = alleyNow().name;
    var strip = $('strip'); if (strip) strip.innerHTML = frameHTML();
    var tg = $('tGames'); if (tg) tg.textContent = S.save.stats.games + (S.save.stats.games === 1 ? ' game' : ' games');
    var tb = $('tBest'); if (tb) tb.textContent = S.save.best ? 'Best: ' + S.save.best : 'Best: none yet';
    var ta = $('tAlleys'); if (ta) ta.textContent = Object.keys(S.save.alleys || {}).length + ' of 4 alleys';
    var ts = $('tSound'); if (ts) ts.textContent = S.save.muted ? 'Sound is off' : 'Sound is on';
    var sb = $('soundBtn'); if (sb) { sb.textContent = S.save.muted ? 'Muted' : 'Sound'; sb.setAttribute('aria-pressed', S.save.muted ? 'false' : 'true'); }
    if (S.league && S.league.active) {
      var tt = $('tourTime'); if (tt) tt.textContent = 'F' + Math.min(3, S.league.frame + 1) + '/3';
      var tsco = $('tourScore'); if (tsco) tsco.textContent = S.league.total;
      var tr = $('tourRivals'); if (tr) tr.textContent = TOUR_NAMES[0] + ' ' + S.league.rivalTotals[0] + ' · ' + TOUR_NAMES[1] + ' ' + S.league.rivalTotals[1];
    }
    var tu = $('tUpdates'); if (tu) tu.textContent = 'v' + GAME_VERSION;
  }

  function toast(kind, text, rare) {
    var box = $('toasts');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast' + (rare ? ' rare' : '');
    el.innerHTML = '<b>' + kind + '</b>' + text;
    box.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3800);
    while (box.children.length > 3) box.removeChild(box.firstChild);
  }

  /* ---------- sheets ---------- */
  var el = {};
  function openSheet(html, cls) {
    el.sheet.className = 'sheet' + (cls ? ' ' + cls : '');
    el.sheet.innerHTML = html;
    el.modal.classList.add('open');
    el.modal.setAttribute('aria-hidden', 'false');
    AU.click();
  }
  function closeSheet() {
    el.modal.classList.remove('open');
    el.modal.setAttribute('aria-hidden', 'true');
    if (S.mode === 'over') {
      var t = $('title'); if (t) t.classList.remove('hidden');
      S.mode = 'title'; document.body.dataset.mode = 'title';
      document.body.classList.remove('tour');
      S.league = null; S.ball = null; S.pins = [];
    }
  }

  function menuHTML() {
    var league = S.league && S.league.active;
    var cardSub;
    if (S.leagueCard) {
      var L = S.league || { frame: 3, total: (S.frames || []).slice(0, 3).reduce(function (a, f) { return a + (f.rolls || []).reduce(function (x, v) { return x + v; }, 0); }, 0) };
      cardSub = 'League night · frame ' + Math.min(3, L.frame + 1) + ' of 3 · ' + L.total + ' pins';
    } else {
      var msc = scoreGame(S.frames || []);
      var anyRolls = (S.frames || []).some(function (f) { return f.rolls && f.rolls.length; });
      cardSub = 'Frame ' + Math.min(10, S.frame + 1) + ' · ' +
        (!anyRolls ? 'no game yet' : msc.complete ? 'score ' + msc.total : 'running total ' + msc.running);
    }
    return '<div class="sheetHead"><div><span class="kick">The front desk</span><h2>Where to go</h2></div><button class="x" data-act="close" aria-label="Close menu">Close</button></div>' +
      '<div class="upList">' +
      row('Alleys', 'Four lanes · ' + Object.keys(S.save.alleys).length + ' of 4 open · ' + alleyNow().name, 'alleys', 'Open') +
      row('League night', 'Two rivals, three frames, cups for the top three.', 'league', 'Enter') +
      row('Trophy room', S.save.cups.gold + ' gold · ' + Object.keys(S.save.items).length + ' of ' + ITEMS.length + ' relics', 'trophy', 'Visit') +
      row('Achievements', achCount() + ' of ' + ACHS.length + ' earned', 'ach', 'Open') +
      row('Pro shop', S.save.coins + ' coins · ' + BALL_BY[S.save.ball].name, 'shop', 'Browse') +
      row('Scorecard', cardSub, 'card', 'Open') +
      row('How to bowl', 'Four moves: aim, hook, power, roll.', 'how', 'Read') +
      row('Updates and offline copy', 'Version ' + GAME_VERSION + ' · download the whole game as one file', 'updates', 'Open') +
      '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="title">Back to the title screen</button>' +
      (league ? '<button class="btn out" data-act="leaveLeague">Leave the league</button>' : '') + '</div>';
  }
  function row(title, sub, act, label) {
    return '<div class="upRow"><div class="upTxt"><h3>' + title + '</h3><p>' + sub + '</p></div><button class="btn out sm" data-act="' + act + '">' + label + '</button></div>';
  }
  function achCount() { return Object.keys(S.save.ach || {}).length; }

  function scorecardHTML() {
    if (S.leagueCard) {
      // League card: three frames, cumulative pins, no tenpin bonus.
      var L = S.league;
      var lhead = '<tr><th>Frame</th><th>1</th><th>2</th><th>3</th></tr>';
      var lm1 = '<tr class="r"><td>Ball 1</td>', lm2 = '<tr class="r"><td>Ball 2</td>', ltot = '<tr class="s"><td>Pins</td>';
      var cum = 0;
      for (var lf = 0; lf < 3; lf++) {
        var lm = frameMarks((S.frames && S.frames[lf]) || { rolls: [] }, lf);
        var lr = (S.frames && S.frames[lf] && S.frames[lf].rolls) || [];
        cum += lr.reduce(function (a, v) { return a + v; }, 0);
        lm1 += '<td>' + (lm[0] || '') + '</td>';
        lm2 += '<td>' + (lm[1] || '') + '</td>';
        ltot += '<td>' + (lr.length ? cum : '') + '</td>';
      }
      lm1 += '</tr>'; lm2 += '</tr>'; ltot += '</tr>';
      var rivals = L ? ' · ' + TOUR_NAMES[0] + ' ' + L.rivalTotals[0] + ' · ' + TOUR_NAMES[1] + ' ' + L.rivalTotals[1] : '';
      return '<div class="sheetHead"><div><span class="kick">League scorecard</span><h2>' + alleyNow().name + '</h2></div><button class="x" data-act="close">Close</button></div>' +
        '<p class="lede">League night · frame ' + Math.min(3, (L ? L.frame : 3) + 1) + ' of 3 · most pins wins, no strike bonus' + rivals + '</p>' +
        '<div class="scWrap"><table class="sc"><thead>' + lhead + '</thead><tbody>' + lm1 + lm2 + ltot + '</tbody></table></div>' +
        '<div class="resStats"><div><b>' + cum + '</b><small>pins</small></div><div><b>' + achCount() + '</b><small>achievements</small></div><div><b>' + (S.save.tourBest || 0) + '</b><small>best league</small></div></div>' +
        '<div class="jfoot"><button class="btn gold" data-act="close">Back to the lane</button><button class="btn out" data-act="trophy">Trophy room</button></div>';
    }
    var sc = scoreGame(S.frames || []);
    var head = '<tr><th>Frame</th>';
    for (var i = 1; i <= 10; i++) head += '<th' + (i === 10 ? ' class="ten"' : '') + '>' + i + '</th>';
    head += '</tr>';
    var m1 = '<tr class="r"><td>Ball 1</td>', m2 = '<tr class="r"><td>Ball 2</td>', tot = '<tr class="s"><td>Score</td>';
    for (var f = 0; f < 10; f++) {
      var m = frameMarks((S.frames && S.frames[f]) || { rolls: [] }, f);
      var cn = f === 9 ? ' class="ten"' : '';
      m1 += '<td' + cn + '>' + (m[0] || '') + '</td>';
      m2 += '<td' + cn + '>' + (m[1] || '') + '</td>';
      tot += '<td' + cn + '>' + (sc.totals[f] === null ? '' : sc.totals[f]) + '</td>';
    }
    head += '</tr>'; m1 += '</tr>'; m2 += '</tr>'; tot += '</tr>';
    var tenth = '';
    if (S.frames && S.frames[9] && S.frames[9].rolls.length >= 2) {
      var m3 = frameMarks(S.frames[9], 9);
      tenth = '<p class="lede" style="margin-top:10px">Tenth frame, third ball: <b>' + (m3[2] || '—') + '</b></p>';
    }
    return '<div class="sheetHead"><div><span class="kick">Scorecard</span><h2>' + alleyNow().name + '</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">' + (S.frames && S.frames[0] && S.frames[0].rolls.length ? 'Live game · frame ' + Math.min(10, S.frame + 1) + ' of 10' : 'No game in play yet. Step up when you are ready.') + '</p>' +
      '<div class="scWrap"><table class="sc"><thead>' + head + '</thead><tbody>' + m1 + m2 + tot + '</tbody></table></div>' + tenth +
      '<div class="resStats"><div><b>' + (sc.complete ? sc.total : sc.running) + '</b><small>' + (sc.complete ? 'total' : 'running total') + '</small></div><div><b>' + achCount() + '</b><small>achievements</small></div><div><b>' + S.save.best + '</b><small>best game</small></div></div>' +
      '<div class="jfoot"><button class="btn gold" data-act="close">Back to the lane</button><button class="btn out" data-act="trophy">Trophy room</button></div>';
  }

  function shopHTML() {
    var cards = BALLS.map(function (b) {
      var own = !!S.save.owned[b.id] || (b.win && S.save.stats.wins >= b.win);
      var cur = S.save.ball === b.id;
      var canBuy = b.cost > 0 && S.save.coins >= b.cost;
      var sub = own ? (cur ? 'In your bag' : 'Tap to use') : (b.win ? 'Win a league night' : b.cost + ' coins');
      return '<div class="pcard' + (cur ? ' cur' : '') + (own ? '' : ' lock') + '">' +
        '<img src="' + artURL(b.art) + '" alt="Painting of the ' + b.name + ' bowling ball" loading="lazy" width="512" height="512">' +
        '<div class="pb"><h3>' + b.name + '</h3><p>' + b.blurb + '</p>' +
        '<div class="stats3">' + bar('Power', b.power) + bar('Hook', b.hook) + bar('Control', b.control) + '</div>' +
        '<small>' + sub + '</small>' +
        (own && !cur ? '<button class="btn out sm" style="margin-top:8px;width:100%" data-act="useBall" data-id="' + b.id + '">Use this ball</button>' : '') +
        (!own && b.cost > 0 ? '<button class="btn gold sm" style="margin-top:8px;width:100%" data-act="buyBall" data-id="' + b.id + '"' + (canBuy ? '' : ' disabled') + '>Buy · ' + b.cost + '</button>' : '') +
        '</div></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Pro shop</span><h2>Six balls, one lane</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">Heavier balls hit harder. More hook bends late. More control keeps the line true. You have <b>' + S.save.coins + ' coins</b>.</p>' +
      '<div class="cardGrid">' + cards + '</div>' +
      '<div class="jfoot"><button class="btn gold" data-act="close">Back to the lane</button><button class="btn out" data-act="alleys">Alleys</button></div>';
  }
  function bar(label, v) {
    return '<span>' + label + '<i><em style="width:' + Math.round(v * 100) + '%"></em></i></span>';
  }

  function alleysHTML() {
    var cards = ALLEYS.map(function (a) {
      var open = alleyOpen(a), cur = S.save.alley === a.id;
      var best = S.save.alleyBest[a.id];
      var sub = !open ? unlockText(a) : best ? 'Best here ' + best : a.bonus;
      return '<button class="alleyCard' + (cur ? ' cur' : '') + (open ? '' : ' lock') + '" data-act="pickAlley" data-id="' + a.id + '"' + (open ? '' : ' disabled') + '>' +
        '<span class="av" style="--a0:' + a.pal.sky[0] + ';--a1:' + a.pal.sky[1] + ';--a2:' + a.pal.sky[2] + ';--lane1:' + a.pal.lane[1] + ';--lane2:' + a.pal.lane[2] + '">' +
        '<em>' + a.em + '</em><i></i><u></u>' + (a.pal.neon ? '<s style="position:absolute;left:8%;right:8%;top:30%;height:2px;background:' + a.pal.neon + ';box-shadow:0 0 14px ' + a.pal.neon + '"></s>' : '') + '</span>' +
        '<span class="ab"><h3>' + a.name + (cur ? ' <em class="here">HERE</em>' : '') + '</h3><p>' + a.blurb + '</p><small>' + sub + '</small></span></button>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Alleys</span><h2>Four lanes, one night</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">Every alley has its own wood, oil and light. Some pay more coins. Some lie to you.</p>' +
      '<div class="alleyGrid">' + cards + '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="trophy">Trophy room</button><button class="btn gold" data-act="close">Back to the lane</button></div>';
  }
  function alleyOpen(a) {
    if (a.unlock.strikes) return S.save.stats.strikes >= a.unlock.strikes;
    if (a.unlock.wins) return S.save.stats.wins >= a.unlock.wins;
    return true;
  }
  function unlockText(a) {
    if (a.unlock.strikes) return a.unlock.strikes + ' strikes to open · you have ' + S.save.stats.strikes;
    if (a.unlock.wins) return 'Win a league night to open';
    return '';
  }

  function trophyHTML() {
    var cups = S.save.cups, recs = (S.save.records || []).slice(0, 3);
    var best = recs.length ? '<div class="recList">' + recs.map(function (r, i) {
      return '<div class="recRow"><b>' + (i + 1) + '. ' + r.score + '</b><span>' + (ALLEY_BY[r.alley] ? ALLEY_BY[r.alley].name : 'Lane') + ' · ' + r.date + '</span></div>';
    }).join('') + '</div>' : '<p style="color:#8fa1b3;font-size:12.5px;margin:0 0 12px;line-height:1.45">No games yet. Roll one and the wall fills.</p>';
    var relics = ITEMS.map(function (it) {
      var n = S.save.items[it.id] || 0;
      return '<div class="relic' + (n ? '' : ' lock') + '">' + itemIcon(it.id) + '<b>' + (n ? it.name : '???') + '</b><small>' + (n ? '×' + n : it.rarity) + '</small></div>';
    }).join('');
    var alleys = ALLEYS.map(function (a) {
      var b = S.save.alleyBest[a.id];
      return '<div class="recRow"><b>' + a.name + '</b><span>' + (b ? b + ' pins' : 'no game') + '</span></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Trophy room</span><h2>The wall behind the counter</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">' + (cups.gold + cups.silver + cups.bronze) + ' cups · ' + Object.keys(S.save.items).length + ' of ' + ITEMS.length + ' relics · best league ' + (S.save.tourBest || 0) + ' pins</p>' +
      '<div class="room">' +
      '<div class="bigScore"><b>' + (S.save.best || 0) + '</b><small>best game</small></div>' +
      '<div class="shelf"><span class="cup"><i></i>' + cups.gold + ' gold</span><span class="cup s"><i></i>' + cups.silver + ' silver</span><span class="cup b"><i></i>' + cups.bronze + ' bronze</span></div>' +
      '<div class="roomHd"><span>Record wall</span><small>your three best games</small></div>' + best +
      '<h4>Relic cabinet</h4><div class="relics">' + relics + '</div>' +
      '<h4 style="margin-top:12px">Alley records</h4><div class="recList">' + alleys + '</div>' +
      '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="alleys">Alleys</button><button class="btn gold" data-act="close">Back to the lane</button></div>';
  }
  function itemIcon(id) {
    var P = {
      cork: '<circle cx="12" cy="12" r="7"/><path d="M9 9l6 6M15 9l-6 6"/>',
      rosin: '<path d="M7 8h10l-1 12H8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
      towel: '<rect x="5" y="7" width="14" height="10" rx="2"/><path d="M8 7v10M13 7v10"/>',
      wax: '<rect x="6" y="5" width="12" height="14" rx="2"/><path d="M9 5V3h6v2M9 12h6"/>',
      hook: '<path d="M8 4v8a4 4 0 0 0 8 0V8"/><circle cx="8" cy="4" r="1.6"/>',
      glove: '<path d="M8 11V6a1.5 1.5 0 0 1 3 0v4M11 10V5a1.5 1.5 0 0 1 3 0v5M14 10V7a1.5 1.5 0 0 1 3 0v7a5 5 0 0 1-5 5h-1a6 6 0 0 1-6-6v-3a1.5 1.5 0 0 1 3 0"/>',
      ashtray: '<ellipse cx="12" cy="14" rx="7" ry="3"/><path d="M7 14v3h10v-3M14 8l3-3M12 6h4"/>',
      lucky: '<path d="M12 3v18M12 6l-3 3M12 6l3 3M12 15l-3-3M12 15l3-3"/>',
      cat: '<path d="M5 9l2-4 3 2h4l3-2 2 4v6a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z"/><path d="M9 13h.01M15 13h.01M10 16h4"/>',
      ring: '<circle cx="12" cy="14" r="6"/><path d="M9 7l3-3 3 3-3 3z"/>',
      first: '<path d="M9 3h6v2H9zM8 5h8l1 14H7zM9.5 8h5v8h-5zM12 16v4"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (P[id] || P.lucky) + '</svg>';
  }

  function achHTML() {
    var rows = ACHS.map(function (a) {
      var got = !!S.save.ach[a.id], v = Math.min(a.goal, a.val()), p = Math.round(v / a.goal * 100);
      return '<div class="achRow' + (got ? ' got' : '') + '"><span class="achSeal">' + (got ? '✓' : p + '%') + '</span>' +
        '<div class="achTxt"><h3>' + a.name + '</h3><p>' + a.desc + '</p><div class="abar"><i style="width:' + p + '%"></i></div></div>' +
        '<small>' + (got ? 'EARNED<br>+' + a.reward : v + '/' + a.goal) + '</small></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Achievements</span><h2>Things done on the wood</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">' + achCount() + ' of ' + ACHS.length + ' earned. Each one pays coins when it lands.</p>' +
      '<div class="achList">' + rows + '</div>';
  }

  function leagueIntroHTML() {
    return '<div class="sheetHead"><div><span class="kick">Night league</span><h2>Three frames, two rivals</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<div class="tourBox"><h3>The rules</h3><p>Three frames. Two balls a frame. Most pins wins. No bonus for a strike, so every pin counts.</p>' +
      '<div class="tourBoard"><div class="trow you"><span>You</span><span>0</span></div><div class="trow"><span>' + TOUR_NAMES[0] + '</span><span>0</span></div><div class="trow"><span>' + TOUR_NAMES[1] + '</span><span>0</span></div></div></div>' +
      '<p class="lede">First place pays 150 coins and a gold cup. Second pays 80 and silver. Third pays 40 and bronze.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="startLeague">Start the league</button><button class="btn out" data-act="close">Not yet</button></div>';
  }

  function leagueResultHTML(scores, rank, prize, cup) {
    var all = [{ name: 'You', pts: scores[0], you: true }, { name: TOUR_NAMES[0], pts: scores[1] }, { name: TOUR_NAMES[1], pts: scores[2] }];
    all.sort(function (a, b) { return b.pts - a.pts; });
    var rows = all.map(function (r, i) {
      return '<div class="trow' + (r.you ? ' you' : '') + '"><span>' + (i + 1) + '. ' + r.name + '</span><span>' + r.pts + '</span></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">' + cup + ' cup</span><h2>' + (rank === 1 ? 'You took the night' : rank === 2 ? 'Second on the lane' : 'Third, and paid') + '</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<div class="resStats"><div><b>' + scores[0] + '</b><small>pins</small></div><div><b>' + prize + '</b><small>coins</small></div><div><b>' + rank + '</b><small>place</small></div></div>' +
      '<div class="tourBoard">' + rows + '</div>' +
      '<p class="lede" style="margin-top:10px">The cup is on the shelf. Your best league night is ' + (S.save.tourBest || 0) + ' pins.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="league">Race again</button><button class="btn out" data-act="trophy">Trophy room</button><button class="btn out" data-act="close">Back to the lane</button></div>';
  }

  function gameResultHTML(score, strikes, spares, opens) {
    return '<div class="sheetHead"><div><span class="kick">Game over</span><h2>' + (score >= 200 ? 'A night to keep' : score >= 120 ? 'The lane was kind' : 'The wood won this one') + '</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<div class="resStats"><div><b>' + score + '</b><small>score</small></div><div><b>' + strikes + '</b><small>strikes</small></div><div><b>' + spares + '</b><small>spares</small></div></div>' +
      '<p class="lede">' + S.gameCoins + ' coins earned on this game. Your best is ' + S.save.best + '.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="again">Roll again</button><button class="btn out" data-act="trophy">Trophy room</button><button class="btn out" data-act="title">Back to the title</button></div>';
  }

  function howHTML() {
    return '<div class="sheetHead"><div><span class="kick">How to bowl</span><h2>Four moves</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<ol class="steps">' +
      '<li><b>Aim.</b> Drag on the lane to move the ball across the foul line. The dotted line shows the curve.</li>' +
      '<li><b>Hook.</b> Tap the hook arrows. Left and right bend the ball late. A small hook into the pocket is the best line.</li>' +
      '<li><b>Power.</b> Tap Roll. The meter sweeps. Tap Set to lock the power you want.</li>' +
      '<li><b>Watch.</b> The pins do the rest. Tap the lane to step up again.</li>' +
      '</ol>' +
      '<p class="lede">Knock all ten on the first ball for a strike. Two balls for a spare. Ten frames. The tenth gives a bonus ball for a strike or spare.</p>' +
      '<p class="lede">Aim for the pocket: the gap between the head pin and the pin behind it on your hook side.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="close">Back to the lane</button></div>';
  }

  function updatesHTML() {
    var off = location.protocol === 'file:';
    var latest = window.LLN_VERSION || null;
    var newer = latest && latest.v !== GAME_VERSION;
    return '<div class="sheetHead"><div><span class="kick">Updates</span><h2>Take the lanes with you</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<div class="updRow"><span>Game version<br><b>' + GAME_VERSION + '</b><small style="color:#8a7a5c"> · ' + (off ? 'downloaded copy' : 'in your browser') + '</small></span>' +
      '<span style="font-size:11px;color:#8a7a5c">' + (latest ? 'site: ' + latest.v : '') + '</span></div>' +
      '<button class="btn gold" data-act="download">Download the offline copy</button>' +
      '<button class="btn out" data-act="check">Check for updates</button>' +
      '<div id="updState">' + (newer ? 'Version ' + latest.v + ' is on the site. Download it again.' : 'You are on version ' + GAME_VERSION + '.') + '</div>' +
      '<p class="updNote">The download is one HTML file. The game, the paintings and the sound are inside it. It opens with no internet and keeps its own save.</p>' +
      '<p class="updNote">' + (latest && latest.notes ? 'What is new: ' + latest.notes : 'What is new: four alleys, six balls, league nights, relics, events and a trophy room.') + '</p>';
  }

  function checkUpdates() {
    var out = $('updState');
    if (out) out.textContent = 'Checking the site…';
    var s = document.createElement('script');
    s.src = 'https://www.leonlink.net/games/lantern-lanes-version.js?t=' + Date.now();
    s.onload = function () {
      var v = window.LLN_VERSION;
      if (!out) return;
      if (v && v.v && v.v !== GAME_VERSION) out.innerHTML = 'Version <b>' + v.v + '</b> is out (you have ' + GAME_VERSION + '). Download the new copy.';
      else out.textContent = 'You are up to date on version ' + GAME_VERSION + '.';
    };
    s.onerror = function () { if (out) out.textContent = 'No connection. Your copy still plays.'; };
    document.head.appendChild(s);
  }

  function artURL(a) {
    if (window.LLN_IMG && window.LLN_IMG[a]) return window.LLN_IMG[a];
    return '/img/cards/lantern-lanes-' + a + '.jpg';
  }
  function blobDataURL(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); }; fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
  }
  function downloadOffline() {
    var out = $('updState');
    if (out) out.textContent = 'Packing art and sound…';
    var arts = BALLS.map(function (b) { return b.art; });
    var urls = ['/img/cards/lantern-lanes.jpg'].concat(arts.map(function (a) { return '/img/cards/lantern-lanes-' + a + '.jpg'; }));
    var imgMap = {};
    var jobs = urls.map(function (u) {
      return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u); return r.blob(); })
        .then(blobDataURL).then(function (d) { imgMap[u] = d; });
    });
    Promise.all(jobs).then(function () {
      return Promise.all([
        fetch('/games/lantern-lanes.html', { cache: 'no-cache' }).then(function (r) { return r.text(); }),
        fetch('/games/lantern-lanes.js', { cache: 'no-cache' }).then(function (r) { return r.text(); }),
        fetch('/games/lantern-lanes-art.js', { cache: 'no-cache' }).then(function (r) { return r.text(); }),
        fetch('/css/leon-style.css?v=1', { cache: 'no-cache' }).then(function (r) { return r.text(); }).catch(function () { return ''; })
      ]);
    }).then(function (parts) {
      var html = parts[0], js = parts[1], art = parts[2], css = parts[3];
      var artMap = {};
      arts.forEach(function (a) { artMap[a] = imgMap['/img/cards/lantern-lanes-' + a + '.jpg']; });
      html = html.replace('<link rel="stylesheet" href="/css/leon-style.css?v=1">', css ? '<style>' + css + '</style>' : '');
      html = html.replace('<script src="/games/lantern-lanes-version.js" defer></script>', '');
      var safe = function (s) { return s.replace(/<\/script/gi, '<\\/script'); };
      js = safe(js); art = safe(art);
      var bootJs = '<script>window.LLN_IMG=' + JSON.stringify(artMap) + ';window.LLN_OFFLINE=true;window.LLN_VERSION={v:' + JSON.stringify(GAME_VERSION) + ',date:"downloaded",notes:"Offline copy"};</script>\n<script>' + js + '</script>';
      html = html.replace('<script src="/games/lantern-lanes.js" defer></script>', function () { return bootJs; });
      html = html.replace('<script src="/games/lantern-lanes-art.js" defer></script>', function () { return '<script>' + art + '</script>'; });
      Object.keys(imgMap).forEach(function (u) { html = html.split(u).join(imgMap[u]); });
      var blob = new Blob([html], { type: 'text/html' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'lantern-lanes-' + GAME_VERSION + '.html';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
      if (out) out.textContent = 'Saved lantern-lanes-' + GAME_VERSION + '.html. Open it in any browser.';
    }).catch(function () { if (out) out.textContent = 'Could not build the download. Try again on the live page.'; });
  }

  function hideTitle() { var t = $('title'); if (t) t.classList.add('hidden'); }
  function backToTitle() {
    closeSheet();
    var t = $('title'); if (t) t.classList.remove('hidden');
    S.mode = 'title'; document.body.dataset.mode = 'title';
    document.body.classList.remove('tour');
    S.league = null; S.ball = null; S.pins = [];
    syncHud();
  }

  /* ---------- input ---------- */
  function setAimFromScreen(clientX) {
    if (!S.drag) return;
    var dx = clientX - S.drag.x0;
    S.aim.x = clamp(S.drag.aim0 + dx * (1.9 / Math.max(220, S.view.w)), -0.8, 0.8);
    setHint('Drag to set your line. Tap Roll when ready.', true);
  }

  function bindInput() {
    var cv = $('cv');
    if (cv) {
      cv.addEventListener('pointerdown', function (e) {
        if (S.mode === 'aim') { S.drag = { x0: e.clientX, aim0: S.aim.x }; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); }
        else if (S.mode === 'result') nextBall();
      });
      cv.addEventListener('pointermove', function (e) { if (S.mode === 'aim' && S.drag) setAimFromScreen(e.clientX); });
      var end = function () { S.drag = null; };
      cv.addEventListener('pointerup', end);
      cv.addEventListener('pointercancel', end);
    }
    var roll = $('rollBtn');
    if (roll) roll.addEventListener('click', function () {
      if (S.mode === 'aim') startPower();
      else if (S.mode === 'power') lockPower();
    });
    var hl = $('hookL'), hr = $('hookR');
    if (hl) hl.addEventListener('click', function () {
      if (S.mode !== 'aim') return;
      S.aim.hook = clamp(S.aim.hook - 1, -3, 3); AU.click(); setHint('Drag to set your line. Tap Roll when ready.', true);
    });
    if (hr) hr.addEventListener('click', function () {
      if (S.mode !== 'aim') return;
      S.aim.hook = clamp(S.aim.hook + 1, -3, 3); AU.click(); setHint('Drag to set your line. Tap Roll when ready.', true);
    });

    $('startBtn') && $('startBtn').addEventListener('click', startGame);
    $('alleysBtn2') && $('alleysBtn2').addEventListener('click', function () { AU.init(); openSheet(alleysHTML(), 'wide'); });
    $('leagueBtn2') && $('leagueBtn2').addEventListener('click', function () { AU.init(); openSheet(leagueIntroHTML(), 'wide'); });
    $('moreBtn') && $('moreBtn').addEventListener('click', function () { AU.init(); openSheet(menuHTML(), 'wide'); });
    $('alleyBtn') && $('alleyBtn').addEventListener('click', function () { if (S.mode !== 'roll') openSheet(alleysHTML(), 'wide'); });
    $('cardBtn') && $('cardBtn').addEventListener('click', function () { if (S.mode !== 'roll') openSheet(scorecardHTML(), 'wide'); });
    $('ballsBtn') && $('ballsBtn').addEventListener('click', function () { if (S.mode !== 'roll') openSheet(shopHTML(), 'wide'); });
    $('menuBtn') && $('menuBtn').addEventListener('click', function () { openSheet(menuHTML(), 'wide'); });
    $('tSound') && $('tSound').addEventListener('click', toggleSound);
    $('soundBtn') && $('soundBtn').addEventListener('click', toggleSound);
    $('tUpdates') && $('tUpdates').addEventListener('click', function () { AU.init(); openSheet(updatesHTML(), 'wide'); });
    $('modal') && $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) closeSheet(); });

    var sheet = $('sheet');
    if (sheet) sheet.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'close') { closeSheet(); return; }
      if (act === 'menu') { sheet.innerHTML = menuHTML(); return; }
      if (act === 'how') { sheet.innerHTML = howHTML(); return; }
      if (act === 'alleys') { sheet.innerHTML = alleysHTML(); return; }
      if (act === 'shop') { sheet.innerHTML = shopHTML(); return; }
      if (act === 'trophy') { sheet.innerHTML = trophyHTML(); return; }
      if (act === 'ach') { sheet.innerHTML = achHTML(); return; }
      if (act === 'card') { sheet.innerHTML = scorecardHTML(); return; }
      if (act === 'updates') { sheet.innerHTML = updatesHTML(); return; }
      if (act === 'league') { sheet.innerHTML = leagueIntroHTML(); return; }
      if (act === 'startLeague') { startLeague(); return; }
      if (act === 'leaveLeague') { leaveLeague(); return; }
      if (act === 'download') { downloadOffline(); return; }
      if (act === 'check') { checkUpdates(); return; }
      if (act === 'title') { backToTitle(); return; }
      if (act === 'again') { closeSheet(); startGame(); return; }
      if (act === 'pickAlley') {
        var id = b.getAttribute('data-id');
        if (ALLEY_BY[id] && alleyOpen(ALLEY_BY[id])) {
          S.save.alley = id; S.save.alleys[id] = 1; persist(); syncHud(); checkAch();
          if (window.LLNArt) window.LLNArt.build();
          closeSheet(); toast('Alley changed', ALLEY_BY[id].name + ' — ' + ALLEY_BY[id].bonus, false);
        }
        return;
      }
      if (act === 'useBall') {
        var bid = b.getAttribute('data-id');
        if (S.save.owned[bid] || (BALL_BY[bid] && BALL_BY[bid].win && S.save.stats.wins >= BALL_BY[bid].win)) {
          S.save.ball = bid; persist(); syncHud(); sheet.innerHTML = shopHTML();
        }
        return;
      }
      if (act === 'buyBall') {
        var b2 = BALL_BY[b.getAttribute('data-id')];
        if (b2 && b2.cost > 0 && S.save.coins >= b2.cost && !S.save.owned[b2.id]) {
          S.save.coins -= b2.cost; S.save.owned[b2.id] = 1; S.save.ball = b2.id;
          persist(); checkAch(); syncHud(); AU.coin(); sheet.innerHTML = shopHTML();
          toast('New ball', b2.name + ' is in your bag.', false);
        }
        return;
      }
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if ($('modal').classList.contains('open')) closeSheet(); return; }
      if (S.mode === 'aim') {
        if (e.key === 'ArrowLeft') { S.aim.x = clamp(S.aim.x - 0.06, -0.8, 0.8); setHint('Drag to set your line. Tap Roll when ready.', true); }
        if (e.key === 'ArrowRight') { S.aim.x = clamp(S.aim.x + 0.06, -0.8, 0.8); setHint('Drag to set your line. Tap Roll when ready.', true); }
        if (e.key === 'ArrowUp') { S.aim.hook = clamp(S.aim.hook + 1, -3, 3); setHint('Drag to set your line. Tap Roll when ready.', true); }
        if (e.key === 'ArrowDown') { S.aim.hook = clamp(S.aim.hook - 1, -3, 3); setHint('Drag to set your line. Tap Roll when ready.', true); }
      }
      if (e.key === ' ' || e.key === 'Enter') {
        if ($('modal').classList.contains('open')) return;
        e.preventDefault();
        if (S.mode === 'title') startGame();
        else if (S.mode === 'aim') startPower();
        else if (S.mode === 'power') lockPower();
        else if (S.mode === 'result') nextBall();
      }
    });
    window.addEventListener('resize', function () {
      layout();
      if (window.LLNArt) window.LLNArt.build();
    });
  }

  function toggleSound() {
    AU.init();
    S.save.muted = !S.save.muted;
    AU.mute(S.save.muted); persist(); syncHud();
    if (!S.save.muted) AU.click();
  }

  /* ---------- layout + loop ---------- */
  function layout() {
    S.view.w = window.innerWidth;
    S.view.h = window.innerHeight;
  }

  var last = 0;
  function update(dt) {
    if (S.mode === 'power') {
      S.power.val += S.power.dir * dt * 0.85;
      if (S.power.val >= 1) { S.power.val = 1; S.power.dir = -1; }
      if (S.power.val <= 0) { S.power.val = 0; S.power.dir = 1; }
      var fill = $('powerFill');
      if (fill) fill.style.width = Math.round(S.power.val * 100) + '%';
    }
    if (S.mode === 'roll') {
      var steps = Math.max(1, Math.ceil(dt / 0.008));
      var sub = dt / steps;
      for (var i = 0; i < steps; i++) stepSim(sub);
    }
    if (S.bannerT > 0) {
      S.bannerT -= dt;
      if (S.bannerT <= 0) { var b = $('banner'); if (b) b.classList.remove('on'); }
    }
    if (S.mode === 'result') {
      if (el.modal && el.modal.classList.contains('open')) return;
      S.resultT -= dt;
      if (S.resultT <= 0) nextBall();
    }
  }

  function loop(ts) {
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;
    update(dt);
    if (window.LLNArt) window.LLNArt.draw(ts / 1000);
    requestAnimationFrame(loop);
  }

  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    ACHS = achDefs();
    el.modal = $('modal'); el.sheet = $('sheet');
    var b = $('rollBtn'); if (b) b.textContent = 'Roll';
    AU.mute(S.save.muted);
    layout();
    bindInput();
    syncHud();
    document.body.dataset.mode = 'title';
    if (window.LLNArt) window.LLNArt.build();
    requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* ---------- public + test hooks ---------- */
  function apiAim(x, hook) {
    if (typeof x === 'number') S.aim.x = clamp(x, -0.8, 0.8);
    if (typeof hook === 'number') S.aim.hook = clamp(hook, -3, 3);
    setMode('aim'); setHint('Drag to set your line. Tap Roll when ready.', true); syncHud();
  }
  function apiRoll(power, hook, x) {
    if (typeof hook === 'number') S.aim.hook = clamp(hook, -3, 3);
    if (typeof x === 'number') S.aim.x = clamp(x, -0.8, 0.8);
    if (S.mode !== 'aim' && S.mode !== 'power' && S.mode !== 'result') startGame();
    if (S.mode === 'result') nextBall();
    beginRoll(clamp(typeof power === 'number' ? power : 0.8, 0.2, 1));
  }
  function apiComplete(knocked) {
    // Test helper: settle a roll with a chosen pin count.
    if (!S.ball) return false;
    var n = clamp(knocked | 0, 0, 10);
    var standing = 0;
    S.pins.forEach(function (p) { if (!p.down) standing++; });
    var take = Math.min(n, standing);
    S.pins.forEach(function (p) { if (take > 0 && !p.down) { p.down = true; p.tilt = 1; take--; } });
    S.ball.done = true; S.ball.finished = false;
    finishRoll();
    return true;
  }

  return {
    S: S, view: S.view, BALLS: BALLS, ALLEYS: ALLEYS, ITEMS: ITEMS, EVENTS: EVENTS, ACHS: ACHS,
    GAME_VERSION: GAME_VERSION, scoreGame: scoreGame,
    // Doorman Glove (fx 'assist'): read by the art guide line.
    assistLevel: function () { return relicBonus('assist'); },
    relicMult: relicMult, classifyRoll: classifyRoll,
    startGame: startGame, startLeague: startLeague, AU: AU,
    api: {
      reset: function () {
        S.save = baseSave(); persist(); syncHud(); S.frames = [];
        for (var i = 0; i < 10; i++) S.frames.push({ rolls: [] });
        S.frame = 0; S.ballNo = 1; S.pinsLeft = new Array(10).fill(true); S.league = null; S.leagueCard = false; resetAim();
        if (window.LLNArt) window.LLNArt.build();
      },
      start: startGame,
      coins: function (n) { S.save.coins = n | 0; persist(); syncHud(); },
      aim: apiAim,
      power: function () { startPower(); },
      lock: lockPower,
      roll: apiRoll,
      complete: apiComplete,
      next: nextBall,
      state: function () {
        return {
          mode: S.mode, frame: S.frame, ball: S.ballNo, aim: S.aim, event: S.event && S.event.id,
          pins: S.pins.map(function (p) { return p.down; }),
          score: S.frames ? scoreGame(S.frames).running : 0,
          scoreComplete: S.frames ? scoreGame(S.frames).complete : false,
          league: S.league && { frame: S.league.frame, total: S.league.total, rivals: S.league.rivalTotals, over: S.league.over }
        };
      },
      sheet: function (name) {
        var map = { menu: menuHTML, alleys: alleysHTML, shop: shopHTML, trophy: trophyHTML, ach: achHTML, card: scorecardHTML, updates: updatesHTML, how: howHTML, league: leagueIntroHTML };
        if (map[name]) openSheet(map[name](), 'wide');
      },
      close: closeSheet,
      alley: function (id) {
        if (!ALLEY_BY[id]) return;
        S.save.alley = id; S.save.alleys[id] = 1; persist(); syncHud(); checkAch();
        if (window.LLNArt) window.LLNArt.build();
      },
      ball: function (id) { if (BALL_BY[id]) { S.save.ball = id; S.save.owned[id] = 1; persist(); syncHud(); } },
      event: function (id) {
        if (!EVENT_BY[id]) return;
        S.event = { id: id, left: EVENT_BY[id].frames }; syncEvent();
      },
      endEvent: function () { S.event = null; syncEvent(); },
      relic: function (id) { if (ITEM_BY[id]) { S.save.items[id] = 1; persist(); checkAch(); syncHud(); } },
      findRelic: function () { maybeRelic(1); },
      league: startLeague,
      finishLeague: finishLeague,
      dropPins: function (n) {
        var c = 0; S.pins.forEach(function (p) { if (c < n) { p.down = true; c++; } });
      }
    }
  };
})();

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
  var GAME_VERSION = '1.1.1';
  function baseSave() {
    return {
      v: 2, coins: 0, catches: 0, landedFish: 0, caught: {}, upg: { line: 0, reel: 0, lure: 0, lantern: 0 },
      best: 0, muted: false, tips: 0, spot: 'lantern', spots: {}, unlockedSpots: { lantern: true }, items: {},
      stats: { casts: 0, snaps: 0, escapes: 0, relics: 0, events: 0, tournaments: 0, wins: 0, boots: 0, deep: 0 },
      ach: {}, cups: { gold: 0, silver: 0, bronze: 0 }, tourBest: 0, records: []
    };
  }
  var DEF = baseSave();

  var FISH = [
    { id: 'bluegill', name: 'Bluegill', rarity: 'Common', art: 'bluegill', value: 5, str: 0.55, wt: [0.25, 1.1], zones: ['shallow', 'mid'],
      hint: 'Shallows, near the reeds. It bites almost anything.', note: 'Small, stubborn, and always hungry.' },
    { id: 'perch', name: 'Yellow Perch', rarity: 'Common', art: 'perch', value: 7, str: 0.7, wt: [0.4, 1.8], zones: ['shallow', 'mid'],
      hint: 'Shallows and the drop-off edge.', note: 'A gold-barred school fish. The float twitches before it pulls.' },
    { id: 'bass', name: 'Largemouth Bass', rarity: 'Common', art: 'bass', value: 11, str: 0.95, wt: [1, 4.5], zones: ['shallow', 'mid', 'deep'],
      hint: 'Around the drop-off; they cruise the shallows too.', note: 'Hits hard and jumps hard. Give it slack in the air.' },
    { id: 'catfish', name: 'Channel Catfish', rarity: 'Uncommon', art: 'catfish', value: 15, str: 1.15, wt: [2, 9], zones: ['mid', 'deep'],
      hint: 'The drop-off and deep water, near the bottom. Fish slow.', note: 'Whiskers in the dark. Heavy, patient, strong.' },
    { id: 'trout', name: 'Rainbow Trout', rarity: 'Uncommon', art: 'trout', value: 17, str: 1.2, wt: [1.2, 6], zones: ['mid', 'deep'],
      hint: 'Cool water at the drop-off.', note: 'Quick and clean. It darts, then rests.' },
    { id: 'pike', name: 'Northern Pike', rarity: 'Rare', art: 'pike', value: 28, str: 1.5, wt: [3, 14], zones: ['mid', 'deep'],
      hint: 'The drop-off and the deep, after midnight.', note: 'All teeth and long runs. Keep the tension steady.' },
    { id: 'carp', name: 'Golden Carp', rarity: 'Rare', art: 'carp', value: 38, str: 1.35, wt: [4, 12], zones: ['shallow', 'mid'],
      hint: 'Shallows, where the lantern light falls.', note: 'An old lake legend. It glows just under the surface.' },
    { id: 'eel', name: 'Moonfang Eel', rarity: 'Legendary', art: 'eel', value: 95, str: 1.85, wt: [5, 18], zones: ['deep'],
      hint: 'The deep, on a clear night. A bright lantern helps.', note: 'Nobody has landed two. Nobody has tried twice.' },
    { id: 'boot', name: 'Old Boot', rarity: 'Junk', art: 'boot', value: 2, str: 0.4, wt: [0.8, 2.2], zones: ['shallow', 'mid', 'deep'],
      hint: 'Anywhere. It finds you.', note: 'Size eleven. Still wet. Still not a fish.' },
    { id: 'bream', name: 'Bronze Bream', rarity: 'Common', art: 'bream', value: 9, str: 0.75, wt: [0.5, 2.6], zones: ['shallow', 'mid'],
      hint: 'Reed Marsh, in the shallows.', note: 'A broad, patient fish the colour of old brass.' },
    { id: 'marshlight', name: 'Marshlight', rarity: 'Legendary', art: 'marshlight', value: 120, str: 1.7, wt: [3, 10], zones: ['mid', 'deep'],
      hint: 'Reed Marsh, after dark. Follow the glow.', note: 'It carries its own lantern. The marsh keeps it close.' },
    { id: 'redfish', name: 'Ember Redfish', rarity: 'Common', art: 'redfish', value: 12, str: 1.0, wt: [1.5, 5], zones: ['shallow', 'mid'],
      hint: 'Ember Cove, over the warm shallows.', note: 'Copper scales that hold the last light of the sun.' },
    { id: 'sturgeon', name: 'Sunfall Sturgeon', rarity: 'Legendary', art: 'sturgeon', value: 135, str: 1.9, wt: [15, 42], zones: ['mid', 'deep'],
      hint: 'Ember Cove, past the drop-off. Bring a strong line.', note: 'Older than the cove. It has seen every sunset.' },
    { id: 'whitefish', name: 'Frost Whitefish', rarity: 'Common', art: 'whitefish', value: 10, str: 0.85, wt: [0.7, 3], zones: ['shallow', 'mid', 'deep'],
      hint: 'Frozen Sound, under the ice.', note: 'Silver as the aurora and twice as cold.' },
    { id: 'aurora', name: 'Aurora Pike', rarity: 'Legendary', art: 'aurora', value: 140, str: 1.85, wt: [6, 22], zones: ['mid', 'deep'],
      hint: 'Frozen Sound, past the drop-off on a bright night.', note: 'Its flank runs green and violet when the sky does.' }
  ];
  var BY_ID = {};
  FISH.forEach(function (f) { BY_ID[f.id] = f; });

  var UPGRADES = [
    { id: 'line', name: 'Line', desc: 'A wider safe zone and a slower climb to a snap.', costs: [45, 120, 260] },
    { id: 'reel', name: 'Reel', desc: 'Tires a fish faster. Shorter fights.', costs: [40, 110, 240] },
    { id: 'lure', name: 'Lure', desc: 'Fish find it sooner. Less waiting.', costs: [35, 100, 220] },
    { id: 'lantern', name: 'Lantern', desc: 'Rare fish come closer. Fewer boots.', costs: [55, 140, 300] }
  ];
  var MAXLVL = 3;

  /* ---------- spots ---------- */
  var SPOTS = [
    { id: 'lantern', name: 'Lantern Lake', tag: 'Night · calm water', em: 'CLEAR NIGHT',
      blurb: 'The old dock and one warm lantern. The home water.', unlock: null,
      pal: ['#04070e', '#182c3c', '#2c4555'], moon: '#fbf2d6', glow: 'rgba(248,235,204,.35)', water: '#07131c', hill: '#0b1621',
      bonus: 'All-round fish. Good for the first night.',
      fish: { shallow: { bluegill: 44, perch: 30, bass: 10, carp: 5, boot: 11 },
              mid: { bass: 32, perch: 18, catfish: 14, trout: 16, pike: 6, carp: 6, boot: 8 },
              deep: { catfish: 28, pike: 22, trout: 18, bass: 10, eel: 4, boot: 13 } } },
    { id: 'marsh', name: 'Reed Marsh', tag: 'Dusk · warm mist', em: 'RISING MIST',
      blurb: 'Shallow channels, tall reeds, and a glow that is not the moon.', unlock: { type: 'catches', n: 5 },
      pal: ['#0a1512', '#20463a', '#5a6a3c'], moon: '#e9ecc0', glow: 'rgba(210,226,150,.3)', water: '#0a1a13', hill: '#0b1c17',
      bonus: 'Bream and the Marshlight. Fireflies all night.',
      fish: { shallow: { bream: 30, bluegill: 26, perch: 18, carp: 10, boot: 9 },
              mid: { bream: 26, bass: 16, perch: 14, catfish: 10, carp: 10, marshlight: 4, boot: 8 },
              deep: { catfish: 28, pike: 16, marshlight: 8, bass: 8, boot: 12 } } },
    { id: 'cove', name: 'Ember Cove', tag: 'Sunset · black rock', em: 'LAST LIGHT',
      blurb: 'Black cliffs hold the last heat. The water glows red.', unlock: { type: 'catches', n: 12 },
      pal: ['#1a0b10', '#4a1a18', '#a5502a'], moon: '#ffd9a0', glow: 'rgba(255,150,80,.35)', water: '#1a0c0c', hill: '#1a0e0e',
      bonus: 'Redfish in the shallows. The Sunfall Sturgeon far out.',
      fish: { shallow: { redfish: 38, bass: 16, bluegill: 10, carp: 8, boot: 15 },
              mid: { redfish: 30, bass: 14, trout: 12, pike: 12, sturgeon: 4, boot: 10 },
              deep: { sturgeon: 6, pike: 22, catfish: 18, trout: 12, eel: 6, boot: 10 } } },
    { id: 'sound', name: 'Frozen Sound', tag: 'Polar night · aurora', em: 'AURORA',
      blurb: 'Ice to the horizon. The sky moves. The water is still.', unlock: { type: 'wins', n: 1 },
      pal: ['#040a12', '#123044', '#2f5d63'], moon: '#eaf6f7', glow: 'rgba(150,220,210,.35)', water: '#071820', hill: '#0a1a22',
      bonus: 'Whitefish under the ice. Prize: the Aurora Pike.',
      fish: { shallow: { whitefish: 40, perch: 16, bluegill: 8, carp: 6, boot: 16 },
              mid: { whitefish: 30, trout: 18, perch: 12, pike: 10, aurora: 4, boot: 10 },
              deep: { aurora: 6, pike: 20, trout: 20, catfish: 16, eel: 6, boot: 10 } } }
  ];
  var SPOT_BY = {}; SPOTS.forEach(function (s) { SPOT_BY[s.id] = s; });

  /* ---------- relics ---------- */
  var ITEMS = [
    { id: 'cup', name: 'Tin Cup', rarity: 'Common', value: 6, note: 'Dented, but it still holds water.' },
    { id: 'spoon', name: 'Rusted Spoon', rarity: 'Common', value: 8, note: 'Someone fished this lake before you.' },
    { id: 'float', name: 'Glass Float', rarity: 'Common', value: 10, note: 'Green glass, worn smooth by the water.' },
    { id: 'key', name: 'Brass Key', rarity: 'Uncommon', value: 18, note: 'No door on this lake has a lock like it.' },
    { id: 'compass', name: 'Drowned Compass', rarity: 'Uncommon', value: 24, note: 'The needle points at the water, not north.', fx: 'items' },
    { id: 'chart', name: 'Old Chart', rarity: 'Uncommon', value: 28, note: 'Four shores, inked by a steady hand.' },
    { id: 'lure', name: 'Silver Lure', rarity: 'Rare', value: 40, note: 'Still sharp. Still bright. Rare fish like it.', fx: 'rare' },
    { id: 'moonstone', name: 'Moonstone', rarity: 'Rare', value: 55, note: 'Cold to the touch, even in a warm pocket.', fx: 'coins' },
    { id: 'bell', name: 'Drowned Bell', rarity: 'Rare', value: 60, note: 'No clapper. It rings anyway, some nights.' },
    { id: 'scale', name: 'Golden Scale', rarity: 'Legendary', value: 130, note: 'Too large for any fish you have seen.', fx: 'luck' },
    { id: 'lantern', name: 'The First Lantern', rarity: 'Legendary', value: 150, note: 'The lake gave it up. The light still burns.', fx: 'events' }
  ];
  var ITEM_BY = {}; ITEMS.forEach(function (i) { ITEM_BY[i.id] = i; });

  /* ---------- lake events ---------- */
  var EVENTS = [
    { id: 'fireflies', name: 'Firefly Bloom', kind: 'normal', dur: 55, blurb: 'The reeds fill with light. Rare fish come closer.', fx: { rare: 1.35 } },
    { id: 'mist', name: 'Rising Mist', kind: 'normal', dur: 50, blurb: 'The water hides old things. More relics tonight.', fx: { item: 1.7 } },
    { id: 'still', name: 'Still Water', kind: 'normal', dur: 45, blurb: 'No wind. The line is easy to hold.', fx: { band: 0.05 } },
    { id: 'shoal', name: 'Bait Shoal', kind: 'normal', dur: 50, blurb: 'Something is feeding. Bites come fast.', fx: { bite: 0.7 } },
    { id: 'meteor', name: 'Meteor Shower', kind: 'normal', dur: 50, blurb: 'Falling stars. Every fish pays a little more.', fx: { coin: 1.3 } },
    { id: 'halo', name: 'Moon Halo', kind: 'rare', dur: 40, blurb: 'The moon wears a ring. Rare fish rise for it.', fx: { rare: 2.4 } },
    { id: 'moonfang', name: 'The Moonfang Rises', kind: 'rare', dur: 35, blurb: 'One legendary fish is coming. The next bite is it.', fx: { legend: 1 } },
    { id: 'ghost', name: 'Ghost Boat', kind: 'rare', dur: 35, blurb: 'A lantern drifts past with no one in it. Relics and coins.', fx: { item: 2.2, coin: 1.25 } }
  ];
  var EVENT_BY = {}; EVENTS.forEach(function (e) { EVENT_BY[e.id] = e; });

  /* ---------- achievements ---------- */
  var ACHS = [
    { id: 'first', name: 'First Light', desc: 'Land your first fish.', goal: 1, val: function () { return landedFish(); }, reward: 25 },
    { id: 'ten', name: 'A Regular', desc: 'Land 10 fish.', goal: 10, val: function () { return landedFish(); }, reward: 60 },
    { id: 'thirty', name: 'Old Hand', desc: 'Land 30 fish.', goal: 30, val: function () { return landedFish(); }, reward: 120 },
    { id: 'boots', name: 'Cobbler', desc: 'Land 3 old boots.', goal: 3, val: function () { return S.save.stats.boots; }, reward: 30 },
    { id: 'deep', name: 'Deep Water', desc: 'Land a fish from the deep.', goal: 1, val: function () { return S.save.stats.deep; }, reward: 40 },
    { id: 'big', name: 'Big One', desc: 'Land a fish over 10 lb.', goal: 1, val: function () { return S.save.best >= 10 ? 1 : 0; }, reward: 80 },
    { id: 'legend', name: 'Legend of the Lake', desc: 'Land a legendary fish.', goal: 1, val: function () { return legendaryCount(); }, reward: 150 },
    { id: 'allfish', name: 'Complete Field Guide', desc: 'Catch all 14 fish species. The boot does not count.', goal: 14, val: foundCount, reward: 300 },
    { id: 'relic5', name: 'Beachcomber', desc: 'Find 5 relics.', goal: 5, val: function () { return S.save.stats.relics; }, reward: 60 },
    { id: 'relicall', name: 'Curator', desc: 'Find all 11 relics.', goal: 11, val: relicKinds, reward: 250 },
    { id: 'spotall', name: 'Grand Tour', desc: 'Fish all four spots.', goal: 4, val: spotsVisited, reward: 120 },
    { id: 'tour', name: 'Tournament Angler', desc: 'Finish a tournament.', goal: 1, val: function () { return S.save.stats.tournaments; }, reward: 40 },
    { id: 'cup', name: 'Silverware', desc: 'Win a tournament.', goal: 1, val: function () { return S.save.cups.gold; }, reward: 150 },
    { id: 'events', name: 'Storm Chaser', desc: 'Fish through 5 lake events.', goal: 5, val: function () { return S.save.stats.events; }, reward: 70 }
  ];

  var TOUR_DUR = 120;
  var TOUR_NAMES = ['Maggie Finch', 'Old Silas'];

  function load() {
    var d = baseSave();
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        var i, keys = ['coins', 'catches', 'best', 'muted', 'tips', 'spot', 'tourBest'];
        for (i = 0; i < keys.length; i++) if (raw[keys[i]] !== undefined) d[keys[i]] = raw[keys[i]];
        d.coins = Number(d.coins) || 0;
        d.catches = Number(d.catches) || 0;
        d.best = Number(d.best) || 0;
        d.tourBest = Number(d.tourBest) || 0;
        d.upg = Object.assign(baseSave().upg, raw.upg || {});
        d.caught = raw.caught || {};
        d.items = raw.items || {};
        d.spots = raw.spots || {};
        d.unlockedSpots = (raw.unlockedSpots && typeof raw.unlockedSpots === 'object') ? raw.unlockedSpots : {};
        d.stats = Object.assign(baseSave().stats, raw.stats || {});
        d.cups = Object.assign(baseSave().cups, raw.cups || {});
        d.ach = raw.ach || {};
        d.records = Array.isArray(raw.records) ? raw.records.slice(0, 8) : [];
        for (i = 0; i < SPOTS.length; i++) if (!d.spots[SPOTS[i].id]) d.spots[SPOTS[i].id] = { visits: 0, best: 0 };
        if (!SPOT_BY[d.spot]) d.spot = 'lantern';
        // Migration: landedFish excludes boots. Old saves only tracked the
        // combined total, so derive it once from total minus boots landed.
        if (raw.landedFish === undefined) d.landedFish = Math.max(0, d.catches - ((d.stats && d.stats.boots) || 0));
        else d.landedFish = Math.max(0, Number(raw.landedFish) || 0);
        // Migration: preserve every spot an old save had already opened
        // (by the old boot-inclusive catch count, cups, or having visited),
        // so excluding boots / resetting the journal never re-locks a shore.
        d.unlockedSpots.lantern = true;
        for (i = 0; i < SPOTS.length; i++) {
          var sp0 = SPOTS[i];
          if (!sp0.unlock) d.unlockedSpots[sp0.id] = true;
          else if (sp0.unlock.type === 'catches' && d.catches >= sp0.unlock.n) d.unlockedSpots[sp0.id] = true;
          else if (sp0.unlock.type === 'wins' && (d.cups.gold || 0) >= sp0.unlock.n) d.unlockedSpots[sp0.id] = true;
          else if ((d.spots[sp0.id] || {}).visits > 0) d.unlockedSpots[sp0.id] = true;
        }
      }
    } catch (e) {}
    return d;
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.save)); } catch (e) {}
  }

  var S = {
    mode: 'title', t: 0, dt: 0, paused: false, spot: 'lantern', enteredSpot: null,
    event: null, tour: null, haul: null,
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

  function spotData() { return SPOT_BY[S.save.spot] || SPOTS[0]; }
  function landedFish() {
    // Fish only; the Old Boot is junk, not a landed fish. Falls back to the
    // combined total minus boots for any save that predates landedFish.
    if (typeof S.save.landedFish === 'number') return S.save.landedFish;
    return Math.max(0, (S.save.catches || 0) - ((S.save.stats && S.save.stats.boots) || 0));
  }
  function speciesTotal() { return FISH.filter(function (f) { return f.id !== 'boot'; }).length; }
  function refreshUnlocks() {
    if (!S.save.unlockedSpots) S.save.unlockedSpots = {};
    SPOTS.forEach(function (sp) {
      if (!sp.unlock) S.save.unlockedSpots[sp.id] = true;
      else if (sp.unlock.type === 'catches' && landedFish() >= sp.unlock.n) S.save.unlockedSpots[sp.id] = true;
      else if (sp.unlock.type === 'wins' && (S.save.cups.gold || 0) >= sp.unlock.n) S.save.unlockedSpots[sp.id] = true;
    });
    return S.save.unlockedSpots;
  }
  function spotUnlocked(sp) {
    if (!sp.unlock) return true;
    if (S.save.unlockedSpots && S.save.unlockedSpots[sp.id]) return true;
    if (sp.unlock.type === 'catches') return landedFish() >= sp.unlock.n;
    if (sp.unlock.type === 'wins') return (S.save.cups.gold || 0) >= sp.unlock.n;
    return false;
  }
  function parseVersion(v) {
    var parts = String(v == null ? '' : v).trim().replace(/^v/i, '').split('.');
    var out = [0, 0, 0];
    for (var i = 0; i < 3; i++) { var n = parseInt(parts[i], 10); out[i] = isNaN(n) ? 0 : n; }
    return out;
  }
  function compareVersions(a, b) {
    var pa = parseVersion(a), pb = parseVersion(b);
    for (var i = 0; i < 3; i++) { if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1; }
    return 0;
  }
  function isNewerVersion(candidate, current) { return compareVersions(candidate, current) > 0; }
  function unlockText(sp) {
    if (!sp.unlock) return 'Open water';
    if (sp.unlock.type === 'catches') return 'Unlocks at ' + sp.unlock.n + ' fish landed';
    if (sp.unlock.type === 'wins') return 'Unlocks with 1 tournament win';
    return 'Locked';
  }
  function spotVisits(id) { return (S.save.spots[id] || {}).visits || 0; }
  function spotsVisited() { return SPOTS.filter(function (s) { return s.id === 'lantern' || spotVisits(s.id) > 0; }).length; }
  function legendaryCount() {
    return FISH.filter(function (f) { return f.rarity === 'Legendary' && (S.save.caught[f.id] || {}).n > 0; }).length;
  }
  function relicKinds() { return ITEMS.filter(function (it) { return S.save.items[it.id] > 0; }).length; }
  function itemBonus(kind) {
    var n = 0;
    ITEMS.forEach(function (it) { if (it.fx === kind && S.save.items[it.id]) n++; });
    return n;
  }
  function evFx() { return S.event ? (EVENT_BY[S.event.id] || {}).fx || {} : {}; }
  function legendForZone(zone) {
    var sd = spotData(), table = sd.fish[zone] || sd.fish.mid, k;
    for (k in table) if (BY_ID[k] && BY_ID[k].rarity === 'Legendary') return BY_ID[k];
    for (k in sd.fish.deep) if (BY_ID[k] && BY_ID[k].rarity === 'Legendary') return BY_ID[k];
    return BY_ID.eel;
  }

  function pickFish(zone) {
    var fx0 = evFx();
    // First-ever fish is a guaranteed Bluegill. It must not waste the
    // Moonfang: the guaranteed legendary stays armed for the next bite.
    if (landedFish() === 0) return BY_ID.bluegill;
    // The Moonfang promises ONE legendary: the next bite is it, then the
    // effect is consumed even though the event timer keeps running.
    if (fx0.legend && S.event && !S.event.legendUsed) {
      S.event.legendUsed = true;
      return legendForZone(zone);
    }
    var sd = spotData();
    var base = sd.fish[zone] || sd.fish.mid, w = {}, total = 0, L = lvl('lantern'), k, f, sp, sp2;
    for (k in base) {
      // Species zones are authoritative: a table entry outside its zones
      // never enters the pool, so tables and journal hints cannot drift.
      if (BY_ID[k] && BY_ID[k].zones && BY_ID[k].zones.indexOf(zone) < 0) continue;
      w[k] = base[k];
    }
    if (L) {
      for (k in w) { sp = BY_ID[k]; if (sp && (sp.rarity === 'Rare' || sp.rarity === 'Legendary')) w[k] *= 1 + 0.18 * L; }
      w.boot = Math.max(2, (w.boot || 0) - 2 * L);
    }
    var fx = evFx(), rareMul = 1;
    if (fx.rare) rareMul *= 1 + (fx.rare - 1) * 0.8;
    rareMul *= 1 + 0.05 * itemBonus('rare') + 0.03 * itemBonus('luck');
    if (rareMul !== 1) {
      for (k in w) { sp2 = BY_ID[k]; if (sp2 && (sp2.rarity === 'Rare' || sp2.rarity === 'Legendary')) w[k] *= rareMul; }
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
    if (el.tFound) el.tFound.textContent = foundCount() + ' of ' + speciesTotal() + ' found';
    if (el.tBest) el.tBest.textContent = S.save.best > 0 ? 'Best: ' + S.save.best.toFixed(2) + ' lb' : 'Best: none yet';
    if (el.tSpots) el.tSpots.textContent = spotsVisited() + ' of ' + SPOTS.length + ' spots';
    if (el.spotBtn) el.spotBtn.textContent = spotData().name;
    syncEventChip();
    if (el.soundBtn) {
      el.soundBtn.textContent = 'Sound';
      el.soundBtn.setAttribute('aria-pressed', S.save.muted ? 'false' : 'true');
      el.soundBtn.setAttribute('aria-label', S.save.muted ? 'Sound is off. Turn sound on.' : 'Sound is on. Turn sound off.');
    }
    if (el.tSound) el.tSound.textContent = S.save.muted ? 'Sound is off' : 'Sound is on';
  }
  function foundCount() { return FISH.filter(function (f) { return f.id !== 'boot' && (S.save.caught[f.id] || {}).n > 0; }).length; }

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
    var L = lvl('line'), pad = evFx().band || 0;
    return { lo: clamp(0.3 - 0.02 * L - pad, 0.16, 0.34), hi: clamp(0.68 + 0.03 * L + pad, 0.68, 0.94) }; // hi was 0.78: the fight could not be lost once hooked
  }

  // ---------- flow ----------
  function startGame() {
    AU.init(); AU.mute(S.save.muted);
    if (el.title) el.title.classList.add('hidden');
    enterSpot(S.save.spot, true);
    setMode('idle');
    setHint('Drag on the water to aim.', 'Release to cast. Far out is deep water.');
    S.bob.visible = false; S.bob.hang = true;
    S.save.tips = S.save.tips || 0;
    syncHud();
  }
  function backToTitle() {
    closeSheet();
    S.enteredSpot = null;
    if (S.tour) { S.tour = null; document.body.classList.remove('tour'); }
    S.event = null; S.bob.visible = false; S.bob.hang = true;
    syncEventChip();
    setMode('title');
    if (el.title) el.title.classList.remove('hidden');
    S.bob.visible = false; S.bob.hang = true;
    S.fight = null; S.pending = null; S.result = null;
    syncHud();
  }

  function enterSpot(id, quiet) {
    var sp = SPOT_BY[id];
    if (!sp || !spotUnlocked(sp)) sp = SPOT_BY.lantern;
    var changed = S.save.spot !== sp.id || S.spot !== sp.id;
    S.save.spot = sp.id; S.spot = sp.id;
    var rec = S.save.spots[sp.id] || { visits: 0, best: 0 };
    // One visit per entry: re-entering the shore you are already on (game
    // start, tournament start, picking the same spot) does not inflate it.
    if (S.enteredSpot !== sp.id) { rec.visits = (rec.visits || 0) + 1; S.enteredSpot = sp.id; }
    S.save.spots[sp.id] = rec;
    refreshUnlocks();
    persist();
    if (changed && window.LLArt) window.LLArt.build();
    syncHud();
    if (!quiet) {
      toast('Fishing spot', sp.name + ' · ' + sp.tag);
      checkAch();
    }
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
    if (S.tour && S.tour.t <= 0) return;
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
    S.save.stats.casts++;
    var biteMul = evFx().bite || 1;
    S.wait.biteAt = Math.max(0.9, (rnd(1.5, 3.0) - 0.17 * lvl('lure')) * biteMul);
    S.wait.nibble1 = false; S.wait.nibble2 = false;
    setHint('Watch the float.', 'Two small twitches come first. Do not strike a twitch.');
    if (p.zone === 'deep') setHint('Deep water.', 'Something big moves down there. Wait for the float to go under.');
    maybeEvent();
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

  function relicChance() {
    var c = 0.075 + 0.02 * itemBonus('items'), fx = evFx();
    if (fx.item) c *= fx.item;
    if (S.tour) c *= 0.6;
    return clamp(c, 0, 0.55);
  }

  function findRelic() {
    var pool = ITEMS.filter(function (it) {
      if (it.rarity === 'Legendary') return Math.random() < 0.25;
      return true;
    });
    var rar = { Common: 46, Uncommon: 30, Rare: 18, Legendary: 6 };
    var total = 0, i, w = [];
    for (i = 0; i < pool.length; i++) { w[i] = rar[pool[i].rarity] || 10; total += w[i]; }
    var r = Math.random() * total, pick = pool[0];
    for (i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { pick = pool[i]; break; } }
    var prev = S.save.items[pick.id] || 0;
    var fx = evFx();
    var coins = Math.max(4, Math.round(pick.value * (1 + 0.08 * itemBonus('coins')) * (fx.coin || 1)));
    S.save.items[pick.id] = prev + 1;
    S.save.stats.relics++;
    S.save.coins += coins;
    S.result = { kind: 'item', item: pick, coins: coins, first: prev === 0 };
    S.bite = null; S.fight = null; hideStrike(); endFightHud();
    persist(); syncHud();
    S.shake = 8; flash(0.3);
    splashAt(S.bob.x, S.bob.y, 26, 1.3);
    AU.catch();
    setHint('Something old.', pick.name + ' · ' + coins + ' coins');
    setMode('land'); S.landT = 0; S.landAnim = null;
    if (S.tour) { S.tour.score += 14; S.tour.catches++; }
    checkAch();
  }

  function earlyStrike() {
    // Striking a twitch (or spam-tapping through the wait) scares the fish
    // off and ends the cast. Only the real bite window can be struck.
    if (S.mode !== 'wait') return false;
    splashAt(S.bob.x, S.bob.y, 22, 1.0);
    AU.splash(0.9); AU.fail();
    if (navigator.vibrate) navigator.vibrate(40);
    setHint('Too soon.', 'You struck a twitch and scared it off. Wait for the float to go under.');
    S.bob.visible = false;
    hideStrike();
    setMode('retry'); S.retryT = 1.4;
    return true;
  }

  function strike() {
    if (S.mode === 'wait') { earlyStrike(); return; }
    if (S.mode !== 'bite' || !S.bite) return;
    if (Math.random() < relicChance()) { findRelic(); return; }
    var sp = pickFish(S.pending.zone);
    var power = S.pending.power;
    var t = Math.pow(Math.random(), 0.8);
    // Cast power shifts the fish within its species range; it can never
    // push the weight past the species maximum (or below the minimum).
    var wt = +clamp(lerp(sp.wt[0], sp.wt[1], clamp(t * (0.85 + 0.35 * power), 0, 1)), sp.wt[0], sp.wt[1]).toFixed(2);
    var strength = sp.str * rnd(0.92, 1.08);
    S.fight = {
      species: sp, power: power, weight: wt,
      stamina: 1, tension: 0.22, distance: 0.34, strain: 0,
      hold: false, inBand: false, state: 'calm', stateT: 1.8, warn: 0, zone: S.pending.zone,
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
    S.save.stats.snaps = (S.save.stats.snaps || 0) + 1;
    persist();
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
    S.save.stats.escapes = (S.save.stats.escapes || 0) + 1;
    persist();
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
    var fx = evFx();
    var coins = Math.max(2, Math.round(sp.value * (0.6 + f.power * 0.6) * (0.85 + weight / Math.max(1, sp.wt[1])) * (1 + 0.08 * itemBonus('coins')) * (fx.coin || 1) * (1 + 0.03 * itemBonus('luck'))));
    S.save.caught[sp.id] = { n: prev.n + 1, best: Math.max(prev.best, weight) };
    S.save.catches++;
    S.save.coins += coins;
    if (sp.id === 'boot') {
      // Junk: pays its coins and counts for Cobbler, but it is not a fish
      // species, does not count toward landed-fish unlocks/achievements,
      // and does not set weight records.
      S.save.stats.boots++;
    } else {
      S.save.landedFish = landedFish() + 1;
      S.save.best = Math.max(S.save.best, weight);
      if (f.zone === 'deep') S.save.stats.deep++;
      var rec = S.save.spots[S.save.spot] || { visits: 0, best: 0 };
      rec.best = Math.max(rec.best || 0, weight);
      S.save.spots[S.save.spot] = rec;
    }
    refreshUnlocks();
    if (sp.id !== 'boot') {
      S.save.records = (S.save.records || []).concat([{ id: sp.id, w: weight, spot: S.save.spot, t: Date.now() }])
        .sort(function (a, b) { return b.w - a.w; }).slice(0, 8);
    }
    var pts = Math.round(weight * 9 + (sp.rarity === 'Legendary' ? 60 : sp.rarity === 'Rare' ? 30 : sp.rarity === 'Uncommon' ? 14 : 6));
    if (S.tour) { S.tour.score += pts; S.tour.catches++; }
    persist();
    S.result = { kind: 'fish', species: sp, weight: weight, coins: coins, record: record, first: prev.n === 0, pts: pts };
    S.landAnim = { x: f.fx, y: S.bob.y, weight: weight, t: 0, dir: f.dir };
    endFightHud();
    setMode('land'); S.landT = 0;
    S.shake = 10; flash(0.35);
    splashAt(f.fx, S.bob.y, 40, 1.7);
    AU.catch();
    if (navigator.vibrate) navigator.vibrate([30, 40, 60]);
    setHint('Landed.', sp.name + ' · ' + weight.toFixed(2) + ' lb' + (S.tour ? ' · +' + pts : ''));
    S.fight = null;
    checkAch();
  }

  function artURL(art) {
    if (window.LL_IMG && window.LL_IMG[art]) return window.LL_IMG[art];
    return '/img/cards/lantern-lake-' + art + '.jpg';
  }

  function itemResultHTML(r) {
    var it = r.item;
    return '<div class="resHead"><span class="kick">' + (r.first ? 'First relic' : 'Relic found') + '</span><h2>' + it.name + '</h2></div>' +
      '<div class="resArt" style="width:118px"><div style="aspect-ratio:1/1;display:grid;place-items:center;border-radius:10px;background:#f2e5c6;border:1px solid #ddcda6"><svg viewBox="0 0 24 24" style="width:62%;height:62%;stroke:#8a5a18;fill:none;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round" aria-hidden="true">' + (ICONS[it.id] || ICONS.cup) + '</svg></div></div>' +
      '<p class="resNote">' + it.note + '</p>' +
      '<div class="resStats"><div><b>' + it.rarity + '</b><small>rarity</small></div>' +
      '<div><b>' + r.coins + '</b><small>coins</small></div>' +
      '<div><b>' + (S.save.items[it.id] || 1) + '</b><small>owned</small></div></div>' +
      '<div class="resBtns"><button class="btn gold" data-act="again">Cast again</button>' +
      '<button class="btn out" data-act="trophy">Trophy room</button></div>';
  }

  function showResult() {
    var r = S.result;
    if (!r) return;
    if (S.tour) { tourAfterCatch(); return; }
    setMode('result');
    if (r.kind === 'item') {
      openSheet(itemResultHTML(r), 'result');
      syncHud();
      return;
    }
    var sp = r.species;
    var html = '' +
      '<div class="resHead"><span class="kick">' + (r.first ? 'First of its kind' : r.record ? 'New lake record' : sp.rarity) + '</span>' +
      '<h2>' + sp.name + '</h2></div>' +
      '<div class="resArt"><img src="' + artURL(sp.art) + '" alt="Watercolor field-guide painting of a ' + sp.name + '" width="420" height="420"></div>' +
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
    if (S.paused) {
      // A sheet pauses casual play (bite window, event, fight), but the
      // tournament clock and rivals keep running: opening a sheet is
      // never a way to stop the clock.
      if (S.tour) tourUpdate(dt);
      rodGeom(); return;
    }
    updateEffects(dt);
    if (S.event) {
      S.event.t += dt;
      if (S.event.t >= S.event.dur) endEvent(); else syncEventChip();
    }
    if (S.tour) tourUpdate(dt);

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
      if (S.landT > 1.05) { if (S.tour) tourAfterCatch(); else showResult(); }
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
        '<img src="' + artURL(f.art) + '" alt="' + (got ? 'Watercolor painting of a ' + f.name : 'Uncaught species, hidden') + '" loading="lazy" decoding="async" width="420" height="420">' +
        '<div class="jmeta"><span class="jtag">' + f.rarity + '</span>' +
        '<h3>' + (got ? f.name : 'Not yet caught') + '</h3>' +
        '<p>' + (got ? c.n + ' caught · best ' + c.best.toFixed(2) + ' lb' : f.hint) + '</p>' +
        (got ? '<small>' + f.note + '</small>' : '') +
        '</div></article>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Field journal</span><h2>What lives in the four waters</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close journal">Close</button></div>' +
      '<p class="lede">' + foundCount() + ' of ' + speciesTotal() + ' fish species found' + (((S.save.caught.boot || {}).n > 0) ? ' · plus the old boot' : '') + ' · ' + (landedFish() ? landedFish() + ' fish landed · biggest ' + S.save.best.toFixed(2) + ' lb' : 'no fish landed yet') + '.</p>' +
      '<div class="jgrid">' + cards + '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="tackle">Tackle box</button><button class="btn out" data-act="spots">Fishing spots</button><button class="btn out quiet" data-act="reset">Start the journal over</button></div>';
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
      '<p class="lede">Four shores, fourteen fish, one old boot, and a shelf of things the water gave back. The journal remembers every one. The tackle box turns coins into a better night.</p>' +
      '<p class="lede">Watch for lake events: fireflies, mist, a moon halo. Rare events bring rare fish and relics. Tournaments run for two minutes against two other anglers.</p>' +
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

  // ---------- events ----------
  function maybeEvent() {
    if (S.event || S.tour) return;
    var normal = 0.10 + 0.02 * itemBonus('events'), rare = 0.022 + 0.01 * itemBonus('luck');
    var roll = Math.random();
    if (roll > normal + rare) return;
    var pool = EVENTS.filter(function (e) { return (roll < rare) === (e.kind === 'rare'); });
    if (!pool.length) return;
    startEvent(pool[Math.floor(Math.random() * pool.length)]);
  }
  function startEvent(ev) {
    if (!ev) return;
    S.event = { id: ev.id, t: 0, dur: ev.dur, legendUsed: false };
    S.save.stats.events++;
    persist();
    toast(ev.kind === 'rare' ? 'Rare lake event' : 'Lake event', ev.name + ' — ' + ev.blurb, ev.kind === 'rare');
    AU.level(); flash(0.16);
    syncEventChip(); checkAch();
  }
  function endEvent() {
    var ev = S.event ? EVENT_BY[S.event.id] : null;
    S.event = null;
    if (ev) toast('The lake settles', ev.name + ' has passed.');
    syncEventChip();
  }
  var chipText = '';
  function syncEventChip() {
    if (!el.eventChip) return;
    if (!S.event) { el.eventChip.classList.remove('on'); chipText = ''; return; }
    var ev = EVENT_BY[S.event.id], left = Math.max(0, Math.ceil(S.event.dur - S.event.t));
    var txt = ev.name + ' · ' + left + 's';
    if (txt === chipText) return;
    chipText = txt;
    el.eventChip.textContent = txt;
    el.eventChip.classList.add('on');
    el.eventChip.classList.toggle('rare', ev.kind === 'rare');
  }

  // ---------- tournament ----------
  function startTournament() {
    closeSheet();
    S.event = null; S.bob.visible = false; S.bob.hang = true;
    S.fight = null; S.result = null; S.tour = null;
    S.tour = {
      t: TOUR_DUR, dur: TOUR_DUR, score: 0, catches: 0,
      rivals: [
        { name: TOUR_NAMES[0], pts: 0, pace: 3.4 },
        { name: TOUR_NAMES[1], pts: 0, pace: 3.6 } // was 4.6: home-lake gold was ~19% for typical play
      ]
    };
    document.body.classList.add('tour');
    if (el.title) el.title.classList.add('hidden');
    enterSpot(S.save.spot, true);
    resetToIdle();
    AU.init(); AU.level();
    toast('Tournament', 'Two minutes. Every fish scores. Beat Maggie and Silas.');
    syncTourHud();
  }
  function tourUpdate(dt) {
    var t = S.tour;
    t.t -= dt;
    if (t.t <= 0) { endTournament(); return; }
    for (var i = 0; i < t.rivals.length; i++) {
      var r = t.rivals[i];
      r.pts += r.pace * dt * (0.7 + Math.random() * 0.6) * (1 + (t.dur - t.t) / t.dur * 0.3);
    }
    syncTourHud();
  }
  function syncTourHud() {
    if (!S.tour) return;
    var t = S.tour, secs = Math.max(0, Math.ceil(t.t));
    if (el.tourTime) el.tourTime.textContent = Math.floor(secs / 60) + ':' + ('0' + (secs % 60)).slice(-2);
    if (el.tourScore) el.tourScore.textContent = String(Math.round(t.score));
    if (el.tourRivals) el.tourRivals.textContent = t.rivals.map(function (r) { return r.name.split(' ')[0] + ' ' + Math.round(r.pts); }).join(' · ');
  }
  function tourAfterCatch() {
    S.result = null; S.landAnim = null;
    setMode('idle');
    S.bob.visible = false; S.bob.hang = true;
    if (S.tour) setHint('Tournament: ' + Math.round(S.tour.score) + ' points.', 'Cast again. ' + Math.ceil(S.tour.t) + ' seconds left.');
    syncTourHud();
  }
  function endTournament() {
    var t = S.tour;
    if (!t) return;
    var score = Math.round(t.score);
    var rivals = t.rivals.map(function (r) { return { name: r.name, pts: Math.round(r.pts) }; });
    var rank = 1 + rivals.filter(function (r) { return r.pts > score; }).length;
    var cupName = rank === 1 ? 'gold' : rank === 2 ? 'silver' : 'bronze';
    var prize = rank === 1 ? 90 : rank === 2 ? 50 : 25;
    S.save.coins += prize;
    S.save.cups[cupName] = (S.save.cups[cupName] || 0) + 1;
    S.save.stats.tournaments++;
    if (rank === 1) S.save.stats.wins++;
    S.save.tourBest = Math.max(S.save.tourBest || 0, score);
    refreshUnlocks();
    S.tour = null;
    document.body.classList.remove('tour');
    S.fight = null; showFightHud(false); hideStrike();
    setMode('idle');
    S.bob.visible = false; S.bob.hang = true;
    S.result = null; S.landAnim = null;
    persist(); syncHud(); checkAch();
    AU.catch(); flash(0.3);
    openSheet(tourResultHTML(score, rivals, rank, prize), 'wide');
  }

  // ---------- achievements ----------
  function achValue(a) { try { return a.val() || 0; } catch (e) { return 0; } }
  function checkAch() {
    var got = false;
    ACHS.forEach(function (a) {
      if (S.save.ach[a.id]) return;
      if (achValue(a) >= a.goal) {
        S.save.ach[a.id] = Date.now();
        S.save.coins += a.reward;
        got = true;
        toast('Achievement', a.name + ' · +' + a.reward + ' coins');
        AU.level();
      }
    });
    if (got) { persist(); syncHud(); }
  }
  function achCount() { return ACHS.filter(function (a) { return !!S.save.ach[a.id]; }).length; }

  // ---------- toast ----------
  function toast(label, text, rare) {
    if (!el.toasts) return;
    var d = document.createElement('div');
    d.className = 'toast' + (rare ? ' rare' : '');
    var b = document.createElement('b'); b.textContent = label;
    d.appendChild(b);
    d.appendChild(document.createTextNode(text));
    el.toasts.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, rare ? 5200 : 3600);
    while (el.toasts.children.length > 2) el.toasts.removeChild(el.toasts.firstChild);
  }

  // ---------- icons + sheets ----------
  var ICONS = {
    cup: '<path d="M6 4h12v3a6 6 0 0 1-12 0z"/><path d="M6 5H3v2a4 4 0 0 0 4 4"/><path d="M18 5h3v2a4 4 0 0 1-4 4"/><path d="M9 13h6l1 8H8z"/>',
    spoon: '<path d="M12 3s4 3.4 4 6.4a4 4 0 0 1-8 0C8 6.4 12 3 12 3z"/><path d="M12 13v8"/>',
    float: '<circle cx="12" cy="10" r="5"/><path d="M12 3v2M12 15v6M7 10h10"/>',
    key: '<circle cx="8" cy="9" r="4"/><path d="M11 12l9 9M17 18l2-2M14 15l2-2"/>',
    compass: '<circle cx="12" cy="12" r="8"/><path d="M15 9l-2 5-4 2 2-5z"/>',
    chart: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h5"/>',
    lure: '<path d="M12 3v6"/><path d="M9 9h6l-2 6h-2z"/><path d="M12 15v3"/><circle cx="12" cy="20" r="1.6"/>',
    moonstone: '<circle cx="12" cy="12" r="7"/><path d="M9 10a4 3 0 0 1 3-2"/>',
    bell: '<path d="M6 17h12c-1.5-2-2-4-2-7a4 4 0 0 0-8 0c0 3-.5 5-2 7z"/><path d="M10 20h4"/>',
    scale: '<path d="M12 3c4 3 7 6 7 10a7 7 0 0 1-14 0c0-4 3-7 7-10z"/><path d="M12 7v9M9 11h6"/>',
    lantern: '<path d="M9 3h6v2H9z"/><path d="M8 5h8l1 14H7z"/><path d="M9.5 8h5v8h-5z"/><path d="M12 16v4"/>'
  };
  function itemIcon(id) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[id] || ICONS.cup) + '</svg>'; }

  function menuHTML() {
    return '<div class="sheetHead"><div><span class="kick">The dock house</span><h2>Where to go</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close menu">Close</button></div>' +
      '<div class="upList">' +
      '<div class="upRow"><div class="upTxt"><h3>Fishing spots</h3><p>' + spotsVisited() + ' of ' + SPOTS.length + ' visited · ' + spotData().name + '</p></div><button class="btn gold sm" data-act="spots">Spots</button></div>' +
      '<div class="upRow"><div class="upTxt"><h3>Tournament</h3><p>Two minutes against Maggie and Silas. Cups go in the trophy room.</p></div><button class="btn out sm" data-act="tour">Enter</button></div>' +
      '<div class="upRow"><div class="upTxt"><h3>Trophy room</h3><p>' + S.save.cups.gold + (S.save.cups.gold === 1 ? ' gold cup' : ' gold cups') + ' · ' + relicKinds() + ' of ' + ITEMS.length + ' relics</p></div><button class="btn out sm" data-act="trophy">Visit</button></div>' +
      '<div class="upRow"><div class="upTxt"><h3>Achievements</h3><p>' + achCount() + ' of ' + ACHS.length + ' earned</p></div><button class="btn out sm" data-act="ach">Open</button></div>' +
      '<div class="upRow"><div class="upTxt"><h3>Field journal</h3><p>' + foundCount() + ' of ' + speciesTotal() + ' fish species found</p></div><button class="btn out sm" data-act="journal">Open</button></div>' +
      '<div class="upRow"><div class="upTxt"><h3>Tackle box</h3><p>' + S.save.coins + ' coins to spend</p></div><button class="btn out sm" data-act="tackle">Open</button></div>' +
      '<div class="upRow"><div class="upTxt"><h3>How to fish</h3><p>Four moves: aim, wait, strike, fight.</p></div><button class="btn out sm" data-act="how">Read</button></div>' +
      '<div class="upRow"><div class="upTxt"><h3>Updates and offline copy</h3><p>Version ' + GAME_VERSION + ' · download the whole game as one file</p></div><button class="btn out sm" data-act="updates">Open</button></div>' +
      '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="title">Back to the title screen</button></div>';
  }

  function spotsHTML() {
    var cards = SPOTS.map(function (sp) {
      var un = spotUnlocked(sp), cur = S.save.spot === sp.id;
      var st = '--s0:' + sp.pal[0] + ';--s1:' + sp.pal[1] + ';--s2:' + sp.pal[2] + ';--moon:' + sp.moon + ';--glow:' + sp.glow + ';--water:' + sp.water + ';--hill:' + sp.hill;
      var rec = S.save.spots[sp.id] || { visits: 0, best: 0 };
      var sub = !un ? unlockText(sp) : (rec.best > 0 ? 'Best here ' + rec.best.toFixed(2) + ' lb' : sp.bonus);
      return '<button class="spotCard' + (cur ? ' cur' : '') + (un ? '' : ' lock') + '" data-act="pickSpot" data-id="' + sp.id + '"' + (un ? '' : ' disabled') + '>' +
        '<span class="sc" style="' + st + '"><em>' + sp.em + '</em><s></s><i></i><u></u></span>' +
        '<span class="spotBody"><h3>' + sp.name + (cur ? ' <em>HERE</em>' : '') + '</h3><p>' + sp.blurb + '</p><small>' + sub + '</small></span></button>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Fishing spots</span><h2>Four shores, one night</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close spots">Close</button></div>' +
      '<p class="lede">Each shore has its own water, its own fish, and its own sky. Landed fish unlock the next one.</p>' +
      '<div class="spotGrid">' + cards + '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="journal">Field journal</button><button class="btn out" data-act="trophy">Trophy room</button></div>';
  }

  function trophyHTML() {
    var cups = S.save.cups || {}, recs = (S.save.records || []).filter(function (r) { return r && BY_ID[r.id] && r.id !== 'boot'; }).slice(0, 3);
    var mounts = recs.length ? '<div class="mounts">' + recs.map(function (r) {
      var f = BY_ID[r.id];
      return '<div class="mount"><img src="' + artURL(f.art) + '" alt="Painting of a ' + f.name + '" loading="lazy" width="420" height="420"><b>' + f.name + '</b><small>' + r.w.toFixed(2) + ' lb</small></div>';
    }).join('') + '</div>' : '<p style="color:#8fa1b3;font-size:12.5px;margin:0 0 12px;line-height:1.45">No record fish yet. Land one and the wall fills.</p>';
    var relics = ITEMS.map(function (it) {
      var n = S.save.items[it.id] || 0;
      return '<div class="relic' + (n ? '' : ' lock') + '">' + itemIcon(it.id) + '<b>' + (n ? it.name : '???') + '</b><small>' + (n ? '×' + n : it.rarity) + '</small></div>';
    }).join('');
    var spots = SPOTS.map(function (sp) {
      var rec = S.save.spots[sp.id] || { visits: 0, best: 0 };
      return '<div class="recRow"><b>' + sp.name + '</b><span>' + (rec.best > 0 ? rec.best.toFixed(2) + ' lb' : 'no record') + ' · ' + (rec.visits || 0) + ' visits</span></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Trophy room</span><h2>The wall above the tackle bench</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close trophy room">Close</button></div>' +
      '<p class="lede">' + (cups.gold + cups.silver + cups.bronze) + ' cups · ' + relicKinds() + ' of ' + ITEMS.length + ' relics · best tournament ' + (S.save.tourBest || 0) + ' points</p>' +
      '<div class="room">' +
      '<div class="shelf">' +
      '<span class="cup"><i></i>' + (cups.gold || 0) + ' gold</span>' +
      '<span class="cup s"><i></i>' + (cups.silver || 0) + ' silver</span>' +
      '<span class="cup b"><i></i>' + (cups.bronze || 0) + ' bronze</span>' +
      '</div>' +
      '<div class="roomHd"><span>Record wall</span><small>your three heaviest fish</small></div>' +
      mounts +
      '<h4>Relic cabinet</h4><div class="relics">' + relics + '</div>' +
      '<h4 style="margin-top:12px">Spot records</h4><div class="recList">' + spots + '</div>' +
      '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="spots">Fishing spots</button><button class="btn gold" data-act="close">Back to the dock</button></div>';
  }

  function achHTML() {
    var rows = ACHS.map(function (a) {
      var got = !!S.save.ach[a.id], v = Math.min(a.goal, achValue(a)), p = Math.round(v / a.goal * 100);
      return '<div class="achRow' + (got ? ' got' : '') + '"><span class="achSeal">' + (got ? '✓' : Math.floor(p) + '%') + '</span>' +
        '<div class="achTxt"><h3>' + a.name + '</h3><p>' + a.desc + '</p><div class="abar"><i style="width:' + p + '%"></i></div></div>' +
        '<small>' + (got ? 'EARNED<br>+' + a.reward : v + '/' + a.goal) + '</small></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Achievements</span><h2>Things done on the water</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close achievements">Close</button></div>' +
      '<p class="lede">' + achCount() + ' of ' + ACHS.length + ' earned. Each one pays coins when it lands.</p>' +
      '<div class="achList">' + rows + '</div>';
  }

  function tourIntroHTML() {
    return '<div class="sheetHead"><div><span class="kick">Night tournament</span><h2>Two minutes on the water</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close tournament">Close</button></div>' +
      '<div class="tourBox"><h3>Rules</h3><p>Every fish scores by its weight and rarity. Relics score 14. Land the most points before the clock runs out.</p>' +
      '<div class="tourBoard"><div class="trow you"><span>You</span><span>0</span></div><div class="trow"><span>Maggie Finch</span><span>0</span></div><div class="trow"><span>Old Silas</span><span>0</span></div></div></div>' +
      '<p class="lede">Entry is free. First place pays 90 coins and a gold cup. Second pays 50, third 25.</p>' +
      '<p class="updNote">Your tackle and line carry over. The fish are the same fish; the clock is the only new thing.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="startTour">Start the tournament</button><button class="btn out" data-act="close">Not yet</button></div>';
  }

  function tourResultHTML(score, rivals, rank, prize) {
    var all = [{ name: 'You', pts: score, you: true }].concat(rivals).sort(function (a, b) { return b.pts - a.pts; });
    var rows = all.map(function (r, i) {
      return '<div class="trow' + (r.you ? ' you' : '') + '"><span>' + (i + 1) + '. ' + r.name + '</span><span>' + r.pts + '</span></div>';
    }).join('');
    var head = rank === 1 ? 'Gold cup' : rank === 2 ? 'Silver cup' : 'Bronze cup';
    return '<div class="sheetHead"><div><span class="kick">' + head + '</span><h2>' + (rank === 1 ? 'You took the lake' : rank === 2 ? 'Second on the water' : 'Third, and paid') + '</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close results">Close</button></div>' +
      '<div class="resStats"><div><b>' + score + '</b><small>points</small></div><div><b>' + prize + '</b><small>coins</small></div><div><b>' + rank + '</b><small>place</small></div></div>' +
      '<div class="tourBoard">' + rows + '</div>' +
      '<p class="updNote">The cup goes on the shelf in the trophy room. Your best score is ' + (S.save.tourBest || 0) + '.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="startTour">Race again</button><button class="btn out" data-act="trophy">Trophy room</button><button class="btn out" data-act="close">Back to the dock</button></div>';
  }

  function updatesHTML() {
    var off = location.protocol === 'file:';
    var latest = window.LL_VERSION || null;
    var newer = latest && isNewerVersion(latest.v, GAME_VERSION);
    return '<div class="sheetHead"><div><span class="kick">Updates</span><h2>Take the lake with you</h2></div>' +
      '<button class="x" data-act="close" aria-label="Close updates">Close</button></div>' +
      '<div class="updRow"><span>Game version<br><b>' + GAME_VERSION + '</b><small style="color:#8a7a5c"> · ' + (off ? 'downloaded copy' : 'in your browser') + '</small></span>' +
      '<span style="font-size:11px;color:#8a7a5c">' + (latest ? 'site: ' + latest.v : '') + '</span></div>' +
      '<button class="btn gold" data-act="download">Download the offline copy</button>' +
      '<button class="btn out" data-act="check">Check for updates</button>' +
      '<div id="updState">' + (newer ? 'Version ' + latest.v + ' is on the site. Download it again.' : 'You are on version ' + GAME_VERSION + '.') + '</div>' +
      '<p class="updNote">The download is one HTML file. The game, the paintings and the sound are inside it. It opens with no internet and keeps its own save.</p>' +
      '<p class="updNote">The update check needs the internet. If a newer version is on the site, it says so here. The game itself never needs a connection.</p>' +
      '<p class="updNote">' + (latest && latest.notes ? 'What is new: ' + latest.notes : 'What is new: four fishing spots, tournaments, relics, lake events, achievements and a trophy room.') + '</p>';
  }

  function checkUpdates() {
    var out = document.getElementById('updState');
    if (out) out.textContent = 'Checking the site…';
    var s = document.createElement('script');
    s.src = 'https://www.leonlink.net/games/lantern-lake-version.js?t=' + Date.now();
    s.onload = function () {
      var v = window.LL_VERSION;
      if (!out) return;
      if (v && v.v && isNewerVersion(v.v, GAME_VERSION)) {
        out.innerHTML = 'Version <b>' + v.v + '</b> is out (you have ' + GAME_VERSION + '). Download the new copy.';
      } else {
        out.textContent = 'You are up to date on version ' + GAME_VERSION + '.';
      }
    };
    s.onerror = function () { if (out) out.textContent = 'No connection. Your copy still plays.'; };
    document.head.appendChild(s);
  }

  function blobDataURL(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
  }
  function downloadOffline() {
    var out = document.getElementById('updState');
    if (out) out.textContent = 'Packing art and sound…';
    var arts = [];
    FISH.forEach(function (f) { if (arts.indexOf(f.art) < 0) arts.push(f.art); });
    var urls = ['/img/cards/lantern-lake.jpg'].concat(arts.map(function (a) { return '/img/cards/lantern-lake-' + a + '.jpg'; }));
    var imgMap = {};
    var jobs = urls.map(function (u) {
      return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u); return r.blob(); })
        .then(blobDataURL).then(function (d) { imgMap[u] = d; });
    });
    Promise.all(jobs).then(function () {
      var page = fetch('/games/lantern-lake.html', { cache: 'no-cache' }).then(function (r) { return r.text(); });
      var js = fetch('/games/lantern-lake.js', { cache: 'no-cache' }).then(function (r) { return r.text(); });
      var art = fetch('/games/lantern-lake-art.js', { cache: 'no-cache' }).then(function (r) { return r.text(); });
      var css = fetch('/css/leon-style.css?v=1', { cache: 'no-cache' }).then(function (r) { return r.text(); }).catch(function () { return ''; });
      return Promise.all([page, js, art, css]);
    }).then(function (parts) {
      var html = parts[0], js = parts[1], art = parts[2], css = parts[3];
      var artMap = {};
      arts.forEach(function (a) { artMap[a] = imgMap['/img/cards/lantern-lake-' + a + '.jpg']; });
      html = html.replace('<link rel="stylesheet" href="/css/leon-style.css?v=1">', css ? '<style>' + css + '</style>' : '');
      // Truly offline: no Google Fonts request and no canonical/OG URLs
      // pointing back at the live site. System/serif fallbacks take over.
      html = html.replace(/<link[^>]+fonts\.googleapis\.com[^>]*>/gi, '');
      html = html.replace(/<link[^>]+rel=["']canonical["'][^>]*>/gi, '');
      html = html.replace(/<meta[^>]+property=["']og:(url|image)["'][^>]*>/gi, '');
      html = html.replace(/<link[^>]+rel=["']icon["'][^>]*>/gi, '');
      html = html.replace(/<script type=["']application\/ld\+json["'][\s\S]*?<\/script>/gi, '');
      html = html.replace('<script src="/games/lantern-lake-version.js" defer></script>', '');
      var safe = function (s) { return s.replace(/<\/script/gi, '<\\/script'); };
      js = safe(js); art = safe(art);
      var bootJs = '<script>window.LL_IMG=' + JSON.stringify(artMap) + ';window.LL_OFFLINE=true;window.LL_VERSION={v:' + JSON.stringify(GAME_VERSION) + ',date:"downloaded",notes:"Offline copy"};</script>\n<script>' + js + '</script>';
      html = html.replace('<script src="/games/lantern-lake.js" defer></script>', function () { return bootJs; });
      html = html.replace('<script src="/games/lantern-lake-art.js" defer></script>', function () { return '<script>' + art + '</script>'; });
      Object.keys(imgMap).forEach(function (u) { html = html.split(u).join(imgMap[u]); });
      var blob = new Blob([html], { type: 'text/html' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'lantern-lake-' + GAME_VERSION + '.html';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
      if (out) out.textContent = 'Saved lantern-lake-' + GAME_VERSION + '.html. Open it in any browser.';
    }).catch(function (e) {
      if (out) out.textContent = 'Could not build the download. Try again on the live page.';
    });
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
      else if (S.mode === 'wait') earlyStrike();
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
        else if (S.mode === 'wait') earlyStrike();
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
    $('tackleBtn') && $('tackleBtn').addEventListener('click', function () { if (S.mode !== 'fight') openSheet(tackleHTML(), 'wide'); });
    $('menuBtn') && $('menuBtn').addEventListener('click', function () { openSheet(menuHTML(), 'wide'); });
    $('spotBtn') && $('spotBtn').addEventListener('click', function () { if (S.mode !== 'fight') openSheet(spotsHTML(), 'wide'); });
    $('spotsBtn2') && $('spotsBtn2').addEventListener('click', function () { openSheet(spotsHTML(), 'wide'); });
    $('tourBtn2') && $('tourBtn2').addEventListener('click', function () { openSheet(tourIntroHTML(), 'wide'); });
    $('moreBtn') && $('moreBtn').addEventListener('click', function () { openSheet(menuHTML(), 'wide'); });
    $('tUpdates') && $('tUpdates').addEventListener('click', function () { openSheet(updatesHTML(), 'wide'); });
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
        else if (act === 'menu') { el.sheet.innerHTML = menuHTML(); }
        else if (act === 'how') { el.sheet.innerHTML = howHTML(); }
        else if (act === 'spots') { el.sheet.innerHTML = spotsHTML(); }
        else if (act === 'trophy') { el.sheet.innerHTML = trophyHTML(); }
        else if (act === 'ach') { el.sheet.innerHTML = achHTML(); }
        else if (act === 'updates') { el.sheet.innerHTML = updatesHTML(); }
        else if (act === 'tour') { el.sheet.innerHTML = tourIntroHTML(); }
        else if (act === 'startTour') { startTournament(); }
        else if (act === 'download') { downloadOffline(); }
        else if (act === 'check') { checkUpdates(); }
        else if (act === 'title') { backToTitle(); }
        else if (act === 'pickSpot') { enterSpot(b.getAttribute('data-id')); closeSheet(); resetToIdle(); }
        else if (act === 'buy') { buy(b.getAttribute('data-id')); }
        else if (act === 'reset') {
          if (window.confirm('Clear every fish, coin and upgrade? Spots stay open.')) {
            var keepCups = S.save.cups, keepSpots = S.save.spots;
            var keepUnlocked = refreshUnlocks();
            S.save = baseSave(); S.save.cups = keepCups; S.save.spots = keepSpots;
            S.save.unlockedSpots = keepUnlocked;
            S.save.spot = 'lantern'; S.spot = 'lantern'; S.enteredSpot = null;
            persist(); syncHud(); if (window.LLArt) window.LLArt.build();
            el.sheet.innerHTML = journalHTML();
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
    el.tFound = $('tFound'); el.tBest = $('tBest'); el.tSpots = $('tSpots');
    el.spotBtn = $('spotBtn'); el.eventChip = $('eventChip'); el.toasts = $('toasts');
    el.tourTime = $('tourTime'); el.tourScore = $('tourScore'); el.tourRivals = $('tourRivals');
    S.spot = S.save.spot;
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
    S: S, view: view, FISH: FISH, UPGRADES: UPGRADES, SPOTS: SPOTS, ITEMS: ITEMS, EVENTS: EVENTS, ACHS: ACHS,
    AU: AU, GAME_VERSION: GAME_VERSION,
    tensionBand: tensionBand, foundCount: foundCount, syncHud: syncHud, zoneOf: zoneOf,
    startGame: startGame, strike: strike, earlyStrike: earlyStrike, pickFish: pickFish, enterSpot: enterSpot, startTournament: startTournament,
    update: update, landedFish: landedFish, speciesTotal: speciesTotal, spotUnlocked: spotUnlocked, compareVersions: compareVersions, isNewerVersion: isNewerVersion,
    api: {
      aimAt: function (x, y) { S.aim.active = true; setMode('aim'); S.aim.x = x; S.aim.y = y; S.aim.power = clamp((view.dockY - y) / Math.max(1, view.dockY - view.minY), 0, 1); },
      cast: function () { if (S.aim.active) { S.aim.active = false; castTo(S.aim.x, S.aim.y); } },
      hold: function (v) { if (S.fight) S.fight.hold = !!v; },
      skip: function () { S.retryT = 0; },
      reset: function () {
        S.save = baseSave(); S.spot = 'lantern'; persist(); syncHud();
        if (window.LLArt) window.LLArt.build();
      },
      coins: function (n) { S.save.coins = n | 0; persist(); syncHud(); },
      catches: function (n) { S.save.catches = n | 0; S.save.landedFish = n | 0; refreshUnlocks(); persist(); syncHud(); checkAch(); },
      spot: function (id) { enterSpot(id); closeSheet(); resetToIdle(); },
      event: function (id) { startEvent(EVENT_BY[id]); },
      endEvent: function () { endEvent(); },
      relic: function (id) { S.save.items[id] = (S.save.items[id] || 0) + 1; S.save.stats.relics++; persist(); syncHud(); checkAch(); },
      findRelic: function () { findRelic(); },
      tournament: function () { startTournament(); },
      endTournament: function () { if (S.tour) { S.tour.t = 0.01; } },
      sheet: function (name) {
        var map = { menu: menuHTML, spots: spotsHTML, trophy: trophyHTML, ach: achHTML, tour: tourIntroHTML, updates: updatesHTML, journal: journalHTML };
        if (map[name]) openSheet(map[name](), 'wide');
      },
      state: function () { return { mode: S.mode, spot: S.save.spot, event: S.event && S.event.id, tour: S.tour && { t: S.tour.t, score: S.tour.score }, coins: S.save.coins }; }
    }
  };
})();

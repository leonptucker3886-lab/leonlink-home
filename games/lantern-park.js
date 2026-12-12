/* Lantern Park — game engine.
   State, save, sound, pitches, swing contact, distance, bats, ballparks,
   events, relics, derby nights, achievements, trophy room, sheets, download.
   The painting lives in lantern-park-art.js. */
window.LLP = (function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  var SAVE_KEY = 'lanternPark.v1';
  var GAME_VERSION = '1.0.0';
  var ROUND_OUTS = 10, ROUND_TIME = 90;

  /* ---------- data ---------- */
  var BATS = [
    { id: 'ash', name: 'Ash House Bat', art: 'ash', cost: 0, power: 0.55, control: 0.55, lift: 0.5,
      blurb: 'The old ash bat from the rack. Honest wood for a first night.' },
    { id: 'maple', name: 'Maple Whip', art: 'maple', cost: 160, power: 0.50, control: 0.85, lift: 0.48,
      blurb: 'Light, quick and straight. The contact bat.' },
    { id: 'birch', name: 'Birch Standard', art: 'birch', cost: 200, power: 0.62, control: 0.68, lift: 0.62,
      blurb: 'Pale birch with a taped grip. Easy to square up.' },
    { id: 'copper', name: 'Copper Barrel', art: 'copper', cost: 240, power: 0.66, control: 0.58, lift: 0.82,
      blurb: 'A copper-banded barrel. The ball leaves on a high line.' },
    { id: 'blackwood', name: 'Blackwood Slugger', art: 'blackwood', cost: 320, power: 0.90, control: 0.40, lift: 0.60,
      blurb: 'Heavy, dark and mean. Miss the middle and it stings.' },
    { id: 'crown', name: 'Crown Bat', art: 'crown', cost: 0, win: 1, power: 0.78, control: 0.74, lift: 0.72,
      blurb: 'The velvet-rail trophy bat. Given to a derby winner.' }
  ];
  var BAT_BY = {}; BATS.forEach(function (b) { BAT_BY[b.id] = b; });

  var PARKS = [
    { id: 'lantern', name: 'Lantern Park', tag: 'Home park · true night air', em: 'THE LANTERN',
      blurb: 'Brick wall, old scoreboard, one moon over centre field.', unlock: {},
      lf: 330, cf: 400, rf: 330, carry: 0, coin: 1,
      pal: { sky: ['#04070e', '#0a1624', '#182c3c'], grass: '#3f6b3a', grass2: '#35602f', dirt: '#8a5a33', wall: '#5c2f22', stands: '#101a26', light: '#f4d79a', moon: '#fbf2d6' },
      bonus: 'Fences 330 / 400 / 330. The honest yard.' },
    { id: 'harbor', name: 'Harbor Yard', tag: 'Salt air · short porch', em: 'THE HARBOR',
      blurb: 'A short left porch over the water. The wind can help or hurt.', unlock: { hr: 10 },
      lf: 315, cf: 390, rf: 350, carry: 4, coin: 1.08,
      pal: { sky: ['#040b10', '#0a1f2a', '#123848'], grass: '#39634a', grass2: '#2f563f', dirt: '#7d5236', wall: '#1f3a46', stands: '#0c1820', light: '#cfeaf2', moon: '#e8f4f4' },
      bonus: 'Short 315 ft porch to left. Good for pull hitters.' },
    { id: 'desert', name: 'Desert Sky', tag: 'Dry air · the ball carries', em: 'HIGH DESERT',
      blurb: 'Thin air, tall fences, and a sky full of stars.', unlock: { hr: 25 },
      lf: 350, cf: 420, rf: 350, carry: 22, coin: 1.15,
      pal: { sky: ['#0a0610', '#241028', '#4a1f3a'], grass: '#4f6b3c', grass2: '#435c33', dirt: '#9a6a42', wall: '#4a2a2e', stands: '#160f1c', light: '#ffd9b0', moon: '#ffe9c8' },
      bonus: 'Deep 420 ft centre, but the dry air adds carry.' },
    { id: 'crown', name: 'Crown Field', tag: 'Velvet rail · gold pays', em: 'THE CROWN',
      blurb: 'One park kept behind the velvet rail, for derby winners.', unlock: { wins: 1 },
      lf: 340, cf: 405, rf: 340, carry: 10, coin: 1.3,
      pal: { sky: ['#0c0508', '#22090f', '#4a1218'], grass: '#436336', grass2: '#39562e', dirt: '#8f5a35', wall: '#5e1720', stands: '#240d13', light: '#ffe0a4', moon: null },
      bonus: 'Deep fences, gold trim, and the best coin rate.' }
  ];
  var PARK_BY = {}; PARKS.forEach(function (p) { PARK_BY[p.id] = p; });

  var ITEMS = [
    { id: 'glove', name: 'Batting Glove', rarity: 'Common', note: 'Worn leather. The ring finds the ball a little easier.', fx: 'control', v: 8 },
    { id: 'tar', name: 'Pine Tar Rag', rarity: 'Common', note: 'Sticky grip. A truer swing, a little more carry.', fx: 'power', v: 8 },
    { id: 'cleat', name: 'Lucky Cleat', rarity: 'Common', note: 'One shoe, still dusty. The house pays a coin for it.', fx: 'coinpct', v: 0.12 },
    { id: 'rosin', name: 'Rosin Bag', rarity: 'Uncommon', note: 'Dry hands, calm swing. The contact ring grows.', fx: 'control', v: 10 },
    { id: 'wrist', name: 'Wrist Band', rarity: 'Uncommon', note: 'Faded team colours. Someone hit here before you.', fx: 'power', v: 12 },
    { id: 'cap', name: 'Groundskeeper Cap', rarity: 'Uncommon', note: 'Smells of cut grass. Fly balls carry a little more.', fx: 'carry', v: 12 },
    { id: 'coin', name: 'Lucky Coin', rarity: 'Rare', note: 'Heads every time. More coins on every home run.', fx: 'coinpct', v: 0.2 },
    { id: 'weight', name: 'Bat Weight', rarity: 'Rare', note: 'A doughnut for the on-deck circle. Warms the bat up.', fx: 'power', v: 18 },
    { id: 'ring', name: 'Slugger Ring', rarity: 'Rare', note: 'A ring from a old champion. Relics turn up more often.', fx: 'relic', v: 0.3 },
    { id: 'lantern', name: 'The First Lantern', rarity: 'Legendary', note: 'It lit the park on opening night. Still warm.', fx: 'multi', v: 2 },
    { id: 'scorecard', name: 'Old Scorecard', rarity: 'Legendary', note: 'Four home runs, one inning, no name. Yours now.', fx: 'multi', v: 1 }
  ];
  var ITEM_BY = {}; ITEMS.forEach(function (i) { ITEM_BY[i.id] = i; });

  var EVENTS = [
    { id: 'wind', name: 'Wind at Your Back', kind: 'normal', blurb: 'The flags turn out. Every fly ball carries 30 feet more.', fx: { power: 30 } },
    { id: 'juiced', name: 'Juiced Ball', kind: 'normal', blurb: 'The ball is livelier tonight. More carry, easier contact.', fx: { power: 20, control: 6 } },
    { id: 'thin', name: 'Thin Night Air', kind: 'normal', blurb: 'The ball jumps off the bat in the cool air.', fx: { carry: 18 } },
    { id: 'practice', name: 'Batting Practice', kind: 'normal', blurb: 'The cage is open. The contact ring is wider.', fx: { control: 14 } },
    { id: 'double', name: 'Double Pay Night', kind: 'normal', blurb: 'The house pays double for every home run.', fx: { coin: 2 } },
    { id: 'golden', name: 'The Golden Ball', kind: 'rare', blurb: 'One ball is gold. The house pays you at once.', fx: { gold: 75 } },
    { id: 'moon', name: 'Moon Shot', kind: 'rare', blurb: 'The moon is low and the air is thin. Everything carries.', fx: { power: 55, relic: 0.15 } },
    { id: 'perfect', name: 'Perfect Night', kind: 'rare', blurb: 'The lights are right and the park is loud. The ring is wide.', fx: { control: 20, power: 15, relic: 0.2 } }
  ];
  var EVENT_BY = {}; EVENTS.forEach(function (e) { EVENT_BY[e.id] = e; });

  function achDefs() {
    var st = function () { return S.save.stats; };
    return [
      { id: 'first', name: 'First One Out', desc: 'Hit your first home run.', goal: 1, val: function () { return st().hr; }, reward: 25 },
      { id: 'streak3', name: 'Heating Up', desc: 'Hit three home runs in a row.', goal: 1, val: function () { return S.save.streakBest >= 3 ? 1 : 0; }, reward: 40 },
      { id: 'round5', name: 'Five Spot', desc: 'Hit 5 in one round.', goal: 1, val: function () { return S.save.bestRound >= 5 ? 1 : 0; }, reward: 50 },
      { id: 'round10', name: 'Perfect Round', desc: 'Hit 10 in one round.', goal: 1, val: function () { return S.save.bestRound >= 10 ? 1 : 0; }, reward: 180 },
      { id: 'ft400', name: 'Four Hundred', desc: 'Hit one 400 feet.', goal: 1, val: function () { return S.save.longest >= 400 ? 1 : 0; }, reward: 60 },
      { id: 'ft450', name: 'Moon Shot', desc: 'Hit one 450 feet.', goal: 1, val: function () { return S.save.longest >= 450 ? 1 : 0; }, reward: 120 },
      { id: 'career25', name: 'Regular', desc: 'Hit 25 home runs.', goal: 25, val: function () { return st().hr; }, reward: 70 },
      { id: 'career100', name: 'Park Legend', desc: 'Hit 100 home runs.', goal: 100, val: function () { return st().hr; }, reward: 160 },
      { id: 'tourist', name: 'Four Parks', desc: 'Play in all four ballparks.', goal: 4, val: function () { return Object.keys(S.save.parks || {}).length; }, reward: 80 },
      { id: 'derby', name: 'Derby Night', desc: 'Win a derby night.', goal: 1, val: function () { return st().wins; }, reward: 90 },
      { id: 'relics5', name: 'Lucky Pockets', desc: 'Collect 5 relics.', goal: 5, val: function () { return Object.keys(S.save.items || {}).length; }, reward: 70 },
      { id: 'rounds10', name: 'Ten Rounds', desc: 'Play 10 rounds.', goal: 10, val: function () { return st().rounds; }, reward: 70 },
      { id: 'coins500', name: 'Gate Money', desc: 'Hold 500 coins.', goal: 500, val: function () { return S.save.coins; }, reward: 60 },
      { id: 'feet5k', name: 'Mile High', desc: 'Hit 5,000 feet of home runs.', goal: 5000, val: function () { return Math.round(st().feet); }, reward: 110 }
    ];
  }
  var ACHS = [];
  var RIVALS = ['Maggie Finch', 'Old Silas'];

  /* ---------- save ---------- */
  function baseSave() {
    return {
      v: 1, coins: 0, muted: false, park: 'lantern', bat: 'ash', owned: { ash: 1 },
      parks: { lantern: 1 }, items: {}, ach: {}, cups: { gold: 0, silver: 0, bronze: 0 },
      bestRound: 0, longest: 0, streakBest: 0, derbyBest: 0, parkBest: {}, records: [],
      stats: { rounds: 0, hr: 0, outs: 0, swings: 0, misses: 0, feet: 0, relics: 0, events: 0, derbies: 0, wins: 0 }
    };
  }
  var S = {
    mode: 'title', save: null, view: { w: 0, h: 0 },
    out: 0, hr: 0, longest: 0, streak: 0, roundCoins: 0, clock: ROUND_TIME,
    pitch: null, flight: null, reticle: { x: 0, y: 0 }, readyT: 0, resultT: 0,
    event: null, derby: null, bannerT: 0, roundOver: false, pending: false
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
          s.owned = Object.assign({ ash: 1 }, p.owned || {});
          s.parks = Object.assign({ lantern: 1 }, p.parks || {});
          s.items = p.items || {}; s.ach = p.ach || {};
          s.parkBest = p.parkBest || {}; s.records = Array.isArray(p.records) ? p.records.slice(0, 8) : [];
          s.bat = BAT_BY[s.bat] ? s.bat : 'ash';
          s.park = PARK_BY[s.park] ? s.park : 'lantern';
          s.owned[s.bat] = 1; s.parks[s.park] = 1;
        }
      } catch (e) { }
    }
    return s;
  }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.save)); } catch (e) { } }
  S.save = load();

  /* ---------- audio ---------- */
  var AU = (function () {
    var ctx = null, master = null, muted = false;
    function init() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    }
    function tone(f, d, type, vol, slide) {
      if (!ctx || muted) return;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + slide), ctx.currentTime + d);
      g.gain.value = 0; g.gain.linearRampToValueAtTime(vol || 0.1, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + d);
      o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + d + 0.02);
    }
    function noise(d, vol, freq) {
      if (!ctx || muted) return;
      var len = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900;
      var g = ctx.createGain(); g.gain.value = vol || 0.2; g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d);
      src.connect(f); f.connect(g); g.connect(master); src.start();
    }
    return {
      init: init, mute: function (v) { muted = !!v; },
      click: function () { tone(520, 0.06, 'triangle', 0.07, -120); },
      coin: function () { tone(880, 0.09, 'triangle', 0.08); setTimeout(function () { tone(1320, 0.12, 'triangle', 0.07); }, 70); },
      swing: function () { noise(0.16, 0.1, 1200); },
      crack: function () { noise(0.12, 0.4, 3200); tone(180, 0.16, 'triangle', 0.12, -60); },
      miss: function () { noise(0.2, 0.1, 700); tone(110, 0.2, 'sine', 0.05, -30); },
      cheer: function () { noise(1.2, 0.18, 1000); [523, 659, 784].forEach(function (f, i) { setTimeout(function () { tone(f, 0.5, 'triangle', 0.07); }, i * 90); }); },
      firework: function () { noise(0.5, 0.22, 2600); setTimeout(function () { noise(0.3, 0.12, 2000); }, 220); },
      out: function () { tone(220, 0.3, 'sine', 0.07, -60); },
      relic: function () { [660, 880, 1100].forEach(function (f, i) { setTimeout(function () { tone(f, 0.35, 'sine', 0.08); }, i * 90); }); }
    };
  })();

  /* ---------- helpers ---------- */
  function batNow() { return BAT_BY[S.save.bat] || BATS[0]; }
  function parkNow() { return PARK_BY[S.save.park] || PARKS[0]; }
  function eventFx(key) {
    var mult = { coin: 1 };
    var e = S.event && EVENT_BY[S.event.id];
    if (e && e.fx && e.fx[key] !== undefined) return e.fx[key];
    return mult[key] !== undefined ? mult[key] : 0;
  }
  function relicBonus(kind) {
    var total = 0;
    ITEMS.forEach(function (it) {
      if (!S.save.items[it.id]) return;
      if (it.fx === kind) total += it.v;
      if (it.fx === 'multi') {
        if (kind === 'power') total += 6 * it.v;
        if (kind === 'control') total += 4 * it.v;
        if (kind === 'relic') total += 0.12 * it.v;
        if (kind === 'coinpct') total += 0.08 * it.v;
      }
    });
    return total;
  }
  function fenceAt(park, s) {
    return s < 0 ? park.cf + (park.lf - park.cf) * (-s) : park.cf + (park.rf - park.cf) * s;
  }
  function clockText(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60);
  }

  /* ---------- round flow ---------- */
  function startRound() {
    AU.init();
    hideTitle();
    if (!S.derby) document.body.classList.remove('derby');
    S.out = 0; S.hr = 0; S.longest = 0; S.streak = 0; S.roundCoins = 0;
    S.clock = ROUND_TIME; S.roundOver = false; S.flight = null; S.pitch = null;
    S.reticle.x = S.view.w / 2; S.reticle.y = S.view.h * 0.62;
    S.save.parks[S.save.park] = 1;
    S.event = null; maybeEvent();
    persist(); syncHud();
    setMode('ready');
    S.readyT = 0.7;
    setHint('Track the pitch with the ring. Swing when it reaches you.');
  }

  function maybeEvent() {
    if (S.event) return;
    if (!S.save.stats.rounds) return;
    var rare = Math.random() < 0.09;
    if (Math.random() > (rare ? 0.55 : 0.4)) return;
    var e = pick(EVENTS.filter(function (x) { return (x.kind === 'rare') === rare; }));
    S.event = { id: e.id };
    S.save.stats.events++;
    persist(); syncEvent();
    toast(rare ? 'Rare park event' : 'Park event', e.name + ' — ' + e.blurb, rare);
    if (e.fx.gold) { pay(e.fx.gold, true); S.roundCoins += e.fx.gold; toast('The golden ball', 'The house pays you ' + e.fx.gold + ' coins.', true); }
  }
  function syncEvent() {
    var el = $('eventChip');
    if (!el) return;
    if (!S.event) { el.className = ''; el.textContent = ''; return; }
    var e = EVENT_BY[S.event.id];
    el.className = 'on' + (e.kind === 'rare' ? ' rare' : '');
    el.textContent = e.name + ' · this round';
  }

  function setMode(m) {
    S.mode = m;
    document.body.dataset.mode = m;
    var b = $('swingBtn');
    if (b) b.classList.toggle('wait', m !== 'pitch');
    if (m === 'ready') setHint('The pitcher is winding up…');
    else if (m === 'pitch') setHint('Drag the ring onto the ball. Swing when it arrives.');
    else if (m === 'flight') setHint('The ball is up…');
    else if (m === 'result') setHint('Tap to see the next pitch.');
    else if (m === 'over') setHint('Round over.');
  }
  function setHint(text) {
    var el = $('hintBar');
    if (el) el.innerHTML = text;
  }

  function launchPitch() {
    if (S.mode !== 'ready' || S.roundOver) return;
    var W = S.view.w, H = S.view.h;
    var speed = rnd(0.85, 1.2);
    var endX = W / 2 + rnd(-W * 0.13, W * 0.13);
    var endY = H * rnd(0.585, 0.635);
    var type = pick(['fast', 'fast', 'curve', 'slider']);
    S.pitch = {
      t: 0, dur: speed, sx: W / 2 + rnd(-12, 12), sy: H * 0.505,
      ex: endX, ey: endY, r0: 3.5, r1: 30, type: type,
      x: W / 2, y: H * 0.505, r: 3.5,
      breakX: type === 'curve' ? -W * 0.05 : type === 'slider' ? W * 0.05 : 0
    };
    setMode('pitch');
    AU.swing();
  }

  function swing() {
    if (S.mode !== 'pitch' || !S.pitch) return;
    var p = S.pitch, bat = batNow(), park = parkNow();
    var dist = Math.hypot(S.reticle.x - p.x, S.reticle.y - p.y);
    var rad = 54 + bat.control * 26 + relicBonus('control') + eventFx('control');
    S.pitch = null;
    S.save.stats.swings++;
    AU.swing();
    if (dist > rad) {
      S.save.stats.misses++;
      addOut('MISS', 'Swing and a miss');
      return;
    }
    var q = clamp(1 - dist / rad, 0, 1);
    var power = 260 + q * 140 + bat.power * 75 + bat.lift * 30 + park.carry +
      relicBonus('power') + eventFx('power') + rnd(-7, 7);
    var s = clamp((S.reticle.x - S.view.w / 2) / (S.view.w * 0.5), -1, 1) * 0.9;
    var fence = fenceAt(park, s);
    power = Math.round(power);
    var hr = power >= fence;
    S.flight = {
      t: 0, dur: 1.5 + Math.min(0.8, power / 600), power: power, s: s, hr: hr,
      quality: q, plateX: S.view.w / 2, plateY: S.view.h * 0.83,
      tx: S.view.w / 2 + s * S.view.w * 0.45,
      ty: S.view.h * (hr ? 0.345 : 0.415),
      apex: S.view.h * (0.1 + (1 - q) * 0.06)
    };
    S.save.stats.feet += hr ? power : 0;
    if (hr) {
      S.hr++; S.streak++;
      if (S.streak > S.save.streakBest) S.save.streakBest = S.streak;
      if (power > S.longest) S.longest = power;
      if (power > (S.save.longest || 0)) S.save.longest = power;
      var coins = Math.round((12 + Math.floor(power / 45) * 2 + Math.max(0, S.streak - 1) * 5) *
        park.coin * eventFx('coin') * (1 + relicBonus('coinpct')));
      pay(coins, true); S.roundCoins += coins;
      maybeRelic(0.11);
      AU.cheer(); setTimeout(function () { AU.firework(); }, 380);
    } else {
      S.streak = 0;
      S.out++;
      S.save.stats.outs++;
      AU.out();
    }
    if (hr) S.save.stats.hr++;
    setMode('flight');
    checkAch(); syncHud();
  }

  function addOut(main, sub) {
    S.out++;
    S.save.stats.outs++;
    S.streak = 0;
    S.save.stats.misses++;
    AU.miss(); AU.out();
    showBanner(main, sub);
    afterOutcome();
  }

  function afterOutcome() {
    S.resultT = 1.7;
    setMode('result');
    if (S.out >= ROUND_OUTS) S.roundOver = true;
    syncHud();
  }

  function nextPitch() {
    if (S.mode === 'over' || S.mode === 'title') return;
    if (S.roundOver) { endRound(); return; }
    if (S.clock <= 0) { endRound(); return; }
    S.pitch = null; S.flight = null;
    var b = $('banner'); if (b) b.classList.remove('on');
    setMode('ready');
    S.readyT = 0.55;
  }

  function endRound() {
    if (S.mode === 'over') return;
    if (S.out > 0 || S.hr > 0) {
      S.save.stats.rounds++;
      if (S.hr > (S.save.bestRound || 0)) S.save.bestRound = S.hr;
      S.save.parkBest[S.save.park] = Math.max(S.save.parkBest[S.save.park] || 0, S.hr);
      S.save.records.push({ hr: S.hr, park: S.save.park, date: new Date().toISOString().slice(0, 10) });
      S.save.records.sort(function (a, b) { return b.hr - a.hr; });
      S.save.records = S.save.records.slice(0, 5);
      var bonus = 20; pay(bonus, true); S.roundCoins += bonus;
    }
    persist(); checkAch(); syncHud();
    setMode('over');
    AU.coin();
    if (S.derby) finishDerby();
    else openSheet(roundResultHTML(), 'result');
  }

  /* ---------- derby ---------- */
  function startDerby() {
    closeSheet();
    S.derby = { active: true, rivals: RIVALS.slice(), scores: null };
    document.body.classList.add('derby');
    toast('Derby night', 'One round, ten outs. Most home runs wins.', true);
    startRound();
  }

  function rivalRound(rate) {
    var hr = 0, outs = 0;
    while (outs < ROUND_OUTS) {
      if (Math.random() < rate) hr++; else outs++;
    }
    return hr;
  }

  function finishDerby() {
    var d = S.derby;
    d.active = false;
    var scores = [S.hr, rivalRound(0.34), rivalRound(0.42)];
    d.scores = scores;
    var better = scores.filter(function (v) { return v > S.hr; }).length;
    var rank = better + 1;
    var prize = rank === 1 ? 150 : rank === 2 ? 80 : 40;
    var cup = rank === 1 ? 'gold' : rank === 2 ? 'silver' : 'bronze';
    S.save.cups[cup] = (S.save.cups[cup] || 0) + 1;
    S.save.stats.derbies++;
    if (rank === 1) S.save.stats.wins++;
    S.save.derbyBest = Math.max(S.save.derbyBest || 0, S.hr);
    pay(prize, true); S.roundCoins += prize;
    if (rank === 1) maybeRelic(0.5);
    persist(); checkAch(); syncHud();
    document.body.classList.remove('derby');
    S.derby = null;
    setMode('over');
    openSheet(derbyResultHTML(scores, rank, prize, cup), 'result');
    AU.cheer();
  }

  function leaveDerby() {
    S.derby = null;
    document.body.classList.remove('derby');
    backToTitle();
  }

  /* ---------- relics + achievements ---------- */
  function maybeRelic(chance) {
    chance = chance * (1 + relicBonus('relic') + eventFx('relic'));
    if (Math.random() > chance) return;
    var missing = ITEMS.filter(function (i) { return !S.save.items[i.id]; });
    var pool = missing.length ? missing : ITEMS;
    var it = pick(pool);
    S.save.items[it.id] = (S.save.items[it.id] || 0) + 1;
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
    S.save.coins += n; persist(); syncHud();
    if (!quiet) AU.coin();
  }

  /* ---------- UI ---------- */
  function syncHud() {
    var c = $('coins'); if (c) c.textContent = S.save.coins;
    var pb = $('parkBtn'); if (pb) pb.textContent = parkNow().name;
    var h = $('rbHr'); if (h) h.textContent = S.hr;
    var o = $('rbOuts'); if (o) o.textContent = S.out + '/' + ROUND_OUTS;
    var t = $('rbTime'); if (t) t.textContent = clockText(S.clock);
    var l = $('rbLong'); if (l) l.textContent = S.longest ? S.longest + ' ft' : '—';
    var tr = $('tRounds'); if (tr) tr.textContent = S.save.stats.rounds + (S.save.stats.rounds === 1 ? ' round' : ' rounds');
    var tb = $('tBest'); if (tb) tb.textContent = S.save.bestRound ? 'Best: ' + S.save.bestRound + ' HR' : 'Best: none yet';
    var an = $('aimNote'); if (an) an.innerHTML = 'Fences <b>' + parkNow().lf + ' · ' + parkNow().cf + ' · ' + parkNow().rf + ' ft</b>';
    var tp = $('tParks'); if (tp) tp.textContent = Object.keys(S.save.parks).length + ' of 4 parks';
    var ts = $('tSound'); if (ts) ts.textContent = S.save.muted ? 'Sound is off' : 'Sound is on';
    var sb = $('soundBtn'); if (sb) { sb.textContent = S.save.muted ? 'Muted' : 'Sound'; sb.setAttribute('aria-pressed', S.save.muted ? 'false' : 'true'); }
    var tu = $('tUpdates'); if (tu) tu.textContent = 'v' + GAME_VERSION;
    if (S.derby && S.derby.scores) {
      var dy = $('derbyYou'); if (dy) dy.textContent = S.derby.scores[0];
      var dr = $('derbyRivals'); if (dr) dr.textContent = RIVALS[0] + ' ' + S.derby.scores[1] + ' · ' + RIVALS[1] + ' ' + S.derby.scores[2];
    } else if (S.derby && S.derby.active) {
      var dy2 = $('derbyYou'); if (dy2) dy2.textContent = S.hr;
      var dr2 = $('derbyRivals'); if (dr2) dr2.textContent = RIVALS[0] + ' — · ' + RIVALS[1] + ' —';
    }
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
  function showBanner(main, sub) {
    var el = $('banner');
    if (!el) return;
    $('bannerMain').textContent = main;
    $('bannerSub').textContent = sub;
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    S.bannerT = 1.9;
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
    if (S.mode === 'over') backToTitle();
  }

  function menuHTML() {
    var derby = S.derby && S.derby.active;
    return '<div class="sheetHead"><div><span class="kick">The front office</span><h2>Where to go</h2></div><button class="x" data-act="close" aria-label="Close menu">Close</button></div>' +
      '<div class="upList">' +
      row('Ballparks', 'Four yards · ' + Object.keys(S.save.parks).length + ' of 4 open · ' + parkNow().name, 'parks', 'Open') +
      row('Derby night', 'Two rivals, one round, cups for the top three.', 'derby', 'Enter') +
      row('Trophy room', S.save.cups.gold + ' gold · ' + Object.keys(S.save.items).length + ' of ' + ITEMS.length + ' relics', 'trophy', 'Visit') +
      row('Achievements', achCount() + ' of ' + ACHS.length + ' earned', 'ach', 'Open') +
      row('Bat rack', S.save.coins + ' coins · ' + BAT_BY[S.save.bat].name, 'bats', 'Browse') +
      row('Round card', S.hr + ' home runs · ' + S.out + ' outs', 'board', 'Open') +
      row('How to swing', 'Three moves: track, aim, swing.', 'how', 'Read') +
      row('Updates and offline copy', 'Version ' + GAME_VERSION + ' · download the whole game as one file', 'updates', 'Open') +
      '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="title">Back to the title screen</button>' +
      (derby ? '<button class="btn out" data-act="leaveDerby">Leave the derby</button>' : '') + '</div>';
  }
  function row(title, sub, act, label) {
    return '<div class="upRow"><div class="upTxt"><h3>' + title + '</h3><p>' + sub + '</p></div><button class="btn out sm" data-act="' + act + '">' + label + '</button></div>';
  }
  function achCount() { return Object.keys(S.save.ach || {}).length; }

  function roundHTML() {
    return '<div class="sheetHead"><div><span class="kick">Round card</span><h2>' + parkNow().name + '</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">' + (S.mode === 'title' ? 'No round in play yet. Step in when you are ready.' : 'Round in play · ' + clockText(S.clock) + ' left') + '</p>' +
      '<div class="resStats"><div><b>' + S.hr + '</b><small>home runs</small></div><div><b>' + S.out + '</b><small>outs</small></div><div><b>' + (S.longest || 0) + '</b><small>longest ft</small></div></div>' +
      '<p class="lede">Ten outs or 90 seconds, whichever comes first. Every ball that is not a home run is an out.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="close">Back to the plate</button><button class="btn out" data-act="trophy">Trophy room</button></div>';
  }

  function batsHTML() {
    var cards = BATS.map(function (b) {
      var own = !!S.save.owned[b.id] || (b.win && S.save.stats.wins >= b.win);
      var cur = S.save.bat === b.id;
      var canBuy = b.cost > 0 && S.save.coins >= b.cost;
      var sub = own ? (cur ? 'In your hands' : 'Tap to use') : (b.win ? 'Win a derby night' : b.cost + ' coins');
      return '<div class="pcard' + (cur ? ' cur' : '') + (own ? '' : ' lock') + '">' +
        '<img src="' + artURL(b.art) + '" alt="Painting of the ' + b.name + ' baseball bat" width="512" height="512">' +
        '<div class="pb"><h3>' + b.name + '</h3><p>' + b.blurb + '</p>' +
        '<div class="stats3">' + bar('Power', b.power) + bar('Control', b.control) + bar('Lift', b.lift) + '</div>' +
        '<small>' + sub + '</small>' +
        (own && !cur ? '<button class="btn out sm" style="margin-top:8px;width:100%" data-act="useBat" data-id="' + b.id + '">Use this bat</button>' : '') +
        (!own && b.cost > 0 ? '<button class="btn gold sm" style="margin-top:8px;width:100%" data-act="buyBat" data-id="' + b.id + '"' + (canBuy ? '' : ' disabled') + '>Buy · ' + b.cost + '</button>' : '') +
        '</div></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Bat rack</span><h2>Six bats, one swing</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">Power sends it farther. Control widens the contact ring. Lift gets the ball in the air. You have <b>' + S.save.coins + ' coins</b>.</p>' +
      '<div class="cardGrid">' + cards + '</div>' +
      '<div class="jfoot"><button class="btn gold" data-act="close">Back to the plate</button><button class="btn out" data-act="parks">Ballparks</button></div>';
  }
  function bar(label, v) {
    return '<span>' + label + '<i><em style="width:' + Math.round(v * 100) + '%"></em></i></span>';
  }

  function parksHTML() {
    var cards = PARKS.map(function (p) {
      var open = parkOpen(p), cur = S.save.park === p.id;
      var best = S.save.parkBest[p.id];
      var sub = !open ? unlockText(p) : best !== undefined ? 'Best here ' + best + ' HR' : p.bonus;
      return '<button class="parkCard' + (cur ? ' cur' : '') + (open ? '' : ' lock') + '" data-act="pickPark" data-id="' + p.id + '"' + (open ? '' : ' disabled') + '>' +
        '<span class="pv" style="--p0:' + p.pal.sky[0] + ';--p1:' + p.pal.sky[1] + ';--p2:' + p.pal.sky[2] + ';--grass:' + p.pal.grass + '">' +
        '<em>' + p.em + '</em><i></i><u></u><b></b></span>' +
        '<span class="pb2"><h3>' + p.name + (cur ? ' <em class="here">HERE</em>' : '') + '</h3><p>' + p.blurb + '</p><small>' + sub + '</small></span></button>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Ballparks</span><h2>Four yards, one night</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">Every park has its own fences, air and pay. The short porch is not always where you think.</p>' +
      '<div class="parkGrid">' + cards + '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="trophy">Trophy room</button><button class="btn gold" data-act="close">Back to the plate</button></div>';
  }
  function parkOpen(p) {
    if (p.unlock.hr) return S.save.stats.hr >= p.unlock.hr;
    if (p.unlock.wins) return S.save.stats.wins >= p.unlock.wins;
    return true;
  }
  function unlockText(p) {
    if (p.unlock.hr) return p.unlock.hr + ' career home runs · you have ' + S.save.stats.hr;
    if (p.unlock.wins) return 'Win a derby night to open';
    return '';
  }

  function trophyHTML() {
    var cups = S.save.cups, recs = (S.save.records || []).slice(0, 3);
    var best = recs.length ? '<div class="recList">' + recs.map(function (r, i) {
      return '<div class="recRow"><b>' + (i + 1) + '. ' + r.hr + ' HR</b><span>' + (PARK_BY[r.park] ? PARK_BY[r.park].name : 'Park') + ' · ' + r.date + '</span></div>';
    }).join('') + '</div>' : '<p style="color:#8fa1b3;font-size:12.5px;margin:0 0 12px;line-height:1.45">No rounds yet. Step in and the wall fills.</p>';
    var relics = ITEMS.map(function (it) {
      var n = S.save.items[it.id] || 0;
      return '<div class="relic' + (n ? '' : ' lock') + '">' + itemIcon(it.id) + '<b>' + (n ? it.name : '???') + '</b><small>' + (n ? '×' + n : it.rarity) + '</small></div>';
    }).join('');
    var parks = PARKS.map(function (p) {
      var b = S.save.parkBest[p.id];
      return '<div class="recRow"><b>' + p.name + '</b><span>' + (b !== undefined ? b + ' HR' : 'no round') + '</span></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Trophy room</span><h2>The wall behind the dugout</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">' + (cups.gold + cups.silver + cups.bronze) + ((cups.gold + cups.silver + cups.bronze) === 1 ? ' cup' : ' cups') + ' · ' + Object.keys(S.save.items).length + ' of ' + ITEMS.length + ' relics · best derby ' + (S.save.derbyBest || 0) + ' HR</p>' +
      '<div class="room">' +
      '<div class="bigScore"><b>' + (S.save.bestRound || 0) + '</b><small>best round · home runs</small></div>' +
      '<div class="shelf"><span class="cup"><i></i>' + cups.gold + ' gold</span><span class="cup s"><i></i>' + cups.silver + ' silver</span><span class="cup b"><i></i>' + cups.bronze + ' bronze</span></div>' +
      '<div class="roomHd"><span>Long ball wall</span><small>longest ' + (S.save.longest || 0) + ' ft</small></div>' + best +
      '<h4>Relic cabinet</h4><div class="relics">' + relics + '</div>' +
      '<h4 style="margin-top:12px">Park records</h4><div class="recList">' + parks + '</div>' +
      '</div>' +
      '<div class="jfoot"><button class="btn out" data-act="parks">Ballparks</button><button class="btn gold" data-act="close">Back to the plate</button></div>';
  }
  function itemIcon(id) {
    var P = {
      glove: '<path d="M8 11V6a1.5 1.5 0 0 1 3 0v4M11 10V5a1.5 1.5 0 0 1 3 0v5M14 10V7a1.5 1.5 0 0 1 3 0v7a5 5 0 0 1-5 5h-1a6 6 0 0 1-6-6v-3a1.5 1.5 0 0 1 3 0"/>',
      tar: '<rect x="6" y="7" width="12" height="10" rx="2"/><path d="M9 7V5h6v2M9 11h6"/>',
      cleat: '<path d="M4 16h9l4-3 3 2v3H4z"/><path d="M7 16v-5h4l2 3M9 11V8"/>',
      rosin: '<path d="M7 8h10l-1 12H8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
      wrist: '<rect x="5" y="9" width="14" height="6" rx="3"/><path d="M9 9V7M15 9V7"/>',
      cap: '<path d="M5 14a7 7 0 0 1 14 0z"/><path d="M5 14h11a3 3 0 0 1 3 3H8"/><path d="M12 7v-2"/>',
      coin: '<circle cx="12" cy="12" r="7"/><path d="M12 8v8M9 10h4a2 2 0 0 1 0 4H9"/>',
      weight: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4"/>',
      ring: '<circle cx="12" cy="15" r="5"/><path d="M9 10l3-3 3 3-3 3z"/>',
      lantern: '<path d="M9 3h6v2H9zM8 5h8l1 14H7zM9.5 8h5v8h-5zM12 16v4"/>',
      scorecard: '<path d="M6 3h9l3 3v15H6z"/><path d="M15 3v3h3M9 11h6M9 15h4"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (P[id] || P.glove) + '</svg>';
  }

  function achHTML() {
    var rows = ACHS.map(function (a) {
      var got = !!S.save.ach[a.id], v = Math.min(a.goal, a.val()), p = Math.round(v / a.goal * 100);
      return '<div class="achRow' + (got ? ' got' : '') + '"><span class="achSeal">' + (got ? '✓' : p + '%') + '</span>' +
        '<div class="achTxt"><h3>' + a.name + '</h3><p>' + a.desc + '</p><div class="abar"><i style="width:' + p + '%"></i></div></div>' +
        '<small>' + (got ? 'EARNED<br>+' + a.reward : v + '/' + a.goal) + '</small></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">Achievements</span><h2>Things done at the plate</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<p class="lede">' + achCount() + ' of ' + ACHS.length + ' earned. Each one pays coins when it lands.</p>' +
      '<div class="achList">' + rows + '</div>';
  }

  function derbyIntroHTML() {
    return '<div class="sheetHead"><div><span class="kick">Derby night</span><h2>One round, two rivals</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<div class="tourBox"><h3>The rules</h3><p>One round, ten outs, 90 seconds. Every ball that is not a home run is an out. Most home runs wins.</p>' +
      '<div class="tourBoard"><div class="trow you"><span>You</span><span>0</span></div><div class="trow"><span>' + RIVALS[0] + '</span><span>0</span></div><div class="trow"><span>' + RIVALS[1] + '</span><span>0</span></div></div></div>' +
      '<p class="lede">First place pays 150 coins and a gold cup. Second pays 80 and silver. Third pays 40 and bronze.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="startDerby">Start the derby</button><button class="btn out" data-act="close">Not yet</button></div>';
  }

  function derbyResultHTML(scores, rank, prize, cup) {
    var all = [{ name: 'You', pts: scores[0], you: true }, { name: RIVALS[0], pts: scores[1] }, { name: RIVALS[1], pts: scores[2] }];
    all.sort(function (a, b) { return b.pts - a.pts; });
    var rows = all.map(function (r, i) {
      return '<div class="trow' + (r.you ? ' you' : '') + '"><span>' + (i + 1) + '. ' + r.name + '</span><span>' + r.pts + ' HR</span></div>';
    }).join('');
    return '<div class="sheetHead"><div><span class="kick">' + cup + ' cup</span><h2>' + (rank === 1 ? 'You took the night' : rank === 2 ? 'Second at the plate' : 'Third, and paid') + '</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<div class="resStats"><div><b>' + scores[0] + '</b><small>home runs</small></div><div><b>' + prize + '</b><small>coins</small></div><div><b>' + rank + '</b><small>place</small></div></div>' +
      '<div class="tourBoard">' + rows + '</div>' +
      '<p class="lede" style="margin-top:10px">The cup is on the shelf. Your best derby night is ' + (S.save.derbyBest || 0) + ' home runs.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="derby">Race again</button><button class="btn out" data-act="trophy">Trophy room</button><button class="btn out" data-act="close">Back to the plate</button></div>';
  }

  function roundResultHTML() {
    return '<div class="sheetHead"><div><span class="kick">Round over</span><h2>' + (S.hr >= 8 ? 'A night to keep' : S.hr >= 4 ? 'The park was kind' : 'The wall won this one') + '</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<div class="resStats"><div><b>' + S.hr + '</b><small>home runs</small></div><div><b>' + (S.longest || 0) + '</b><small>longest ft</small></div><div><b>' + S.roundCoins + '</b><small>coins</small></div></div>' +
      '<p class="lede">' + parkNow().name + ' · ' + S.out + ' outs. Your best round is ' + S.save.bestRound + ' home runs.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="again">Another round</button><button class="btn out" data-act="trophy">Trophy room</button><button class="btn out" data-act="title">Back to the title</button></div>';
  }

  function howHTML() {
    return '<div class="sheetHead"><div><span class="kick">How to swing</span><h2>Three moves</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<ol class="steps">' +
      '<li><b>Track.</b> The pitcher throws. The ball starts small and grows as it comes to you.</li>' +
      '<li><b>Aim.</b> Drag the ring on the screen onto the ball. Keep it there as the pitch breaks.</li>' +
      '<li><b>Swing.</b> Tap Swing when the ball reaches the ring. The closer the ring, the harder the contact.</li>' +
      '</ol>' +
      '<p class="lede">Every ball that is not a home run is an out. You get ten outs or 90 seconds. Home runs pay coins and add to your longest ball.</p>' +
      '<p class="lede">Pull the ball to the short porch. Every park has different fences, and the air matters.</p>' +
      '<div class="jfoot"><button class="btn gold" data-act="close">Back to the plate</button></div>';
  }

  function updatesHTML() {
    var off = location.protocol === 'file:';
    var latest = window.LLP_VERSION || null;
    var newer = latest && latest.v !== GAME_VERSION;
    return '<div class="sheetHead"><div><span class="kick">Updates</span><h2>Take the park with you</h2></div><button class="x" data-act="close">Close</button></div>' +
      '<div class="updRow"><span>Game version<br><b>' + GAME_VERSION + '</b><small style="color:#8a7a5c"> · ' + (off ? 'downloaded copy' : 'in your browser') + '</small></span>' +
      '<span style="font-size:11px;color:#8a7a5c">' + (latest ? 'site: ' + latest.v : '') + '</span></div>' +
      '<button class="btn gold" data-act="download">Download the offline copy</button>' +
      '<button class="btn out" data-act="check">Check for updates</button>' +
      '<div id="updState">' + (newer ? 'Version ' + latest.v + ' is on the site. Download it again.' : 'You are on version ' + GAME_VERSION + '.') + '</div>' +
      '<p class="updNote">The download is one HTML file. The game, the paintings and the sound are inside it. It opens with no internet and keeps its own save.</p>' +
      '<p class="updNote">' + (latest && latest.notes ? 'What is new: ' + latest.notes : 'What is new: four parks, six bats, derby nights, relics, events and a trophy room.') + '</p>';
  }

  function checkUpdates() {
    var out = $('updState');
    if (out) out.textContent = 'Checking the site…';
    var s = document.createElement('script');
    s.src = 'https://www.leonlink.net/games/lantern-park-version.js?t=' + Date.now();
    s.onload = function () {
      var v = window.LLP_VERSION;
      if (!out) return;
      if (v && v.v && v.v !== GAME_VERSION) out.innerHTML = 'Version <b>' + v.v + '</b> is out (you have ' + GAME_VERSION + '). Download the new copy.';
      else out.textContent = 'You are up to date on version ' + GAME_VERSION + '.';
    };
    s.onerror = function () { if (out) out.textContent = 'No connection. Your copy still plays.'; };
    document.head.appendChild(s);
  }

  function artURL(a) {
    if (window.LLP_IMG && window.LLP_IMG[a]) return window.LLP_IMG[a];
    return '/img/cards/lantern-park-' + a + '.jpg';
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
    var arts = BATS.map(function (b) { return b.art; });
    var urls = ['/img/cards/lantern-park.jpg'].concat(arts.map(function (a) { return '/img/cards/lantern-park-' + a + '.jpg'; }));
    var imgMap = {};
    var jobs = urls.map(function (u) {
      return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u); return r.blob(); })
        .then(blobDataURL).then(function (d) { imgMap[u] = d; });
    });
    Promise.all(jobs).then(function () {
      return Promise.all([
        fetch('/games/lantern-park.html', { cache: 'no-cache' }).then(function (r) { return r.text(); }),
        fetch('/games/lantern-park.js', { cache: 'no-cache' }).then(function (r) { return r.text(); }),
        fetch('/games/lantern-park-art.js', { cache: 'no-cache' }).then(function (r) { return r.text(); }),
        fetch('/css/leon-style.css?v=1', { cache: 'no-cache' }).then(function (r) { return r.text(); }).catch(function () { return ''; })
      ]);
    }).then(function (parts) {
      var html = parts[0], js = parts[1], art = parts[2], css = parts[3];
      var artMap = {};
      arts.forEach(function (a) { artMap[a] = imgMap['/img/cards/lantern-park-' + a + '.jpg']; });
      html = html.replace('<link rel="stylesheet" href="/css/leon-style.css?v=1">', css ? '<style>' + css + '</style>' : '');
      html = html.replace('<script src="/games/lantern-park-version.js" defer></script>', '');
      html = html.replace(/<link[^>]*fonts\.googleapis\.com[^>]*>/g, '');
      html = html.replace('<link rel="icon" href="/favicon.png" type="image/png">', '<link rel="icon" href="data:,">');
      var safe = function (s) { return s.replace(/<\/script/gi, '<\\/script'); };
      js = safe(js); art = safe(art);
      var bootJs = '<script>window.LLP_IMG=' + JSON.stringify(artMap) + ';window.LLP_OFFLINE=true;window.LLP_VERSION={v:' + JSON.stringify(GAME_VERSION) + ',date:"downloaded",notes:"Offline copy"};</script>\n<script>' + js + '</script>';
      html = html.replace('<script src="/games/lantern-park.js" defer></script>', function () { return bootJs; });
      html = html.replace('<script src="/games/lantern-park-art.js" defer></script>', function () { return '<script>' + art + '</script>'; });
      Object.keys(imgMap).forEach(function (u) { html = html.split(u).join(imgMap[u]); });
      var blob = new Blob([html], { type: 'text/html' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'lantern-park-' + GAME_VERSION + '.html';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
      if (out) out.textContent = 'Saved lantern-park-' + GAME_VERSION + '.html. Open it in any browser.';
    }).catch(function () { if (out) out.textContent = 'Could not build the download. Try again on the live page.'; });
  }

  function hideTitle() { var t = $('title'); if (t) t.classList.add('hidden'); }
  function backToTitle() {
    if (el.modal) { el.modal.classList.remove('open'); el.modal.setAttribute('aria-hidden', 'true'); }
    var t = $('title'); if (t) t.classList.remove('hidden');
    S.mode = 'title'; document.body.dataset.mode = 'title';
    document.body.classList.remove('derby');
    S.derby = null; S.pitch = null; S.flight = null;
    syncHud();
  }

  /* ---------- input ---------- */
  function setReticle(e) {
    var r = { x: clamp(e.clientX, S.view.w * 0.14, S.view.w * 0.86), y: clamp(e.clientY, S.view.h * 0.44, S.view.h * 0.72) };
    S.reticle.x = r.x; S.reticle.y = r.y;
  }
  function bindInput() {
    var cv = $('cv');
    if (cv) {
      cv.addEventListener('pointerdown', function (e) {
        if (S.mode === 'pitch') { setReticle(e); cv.setPointerCapture && cv.setPointerCapture(e.pointerId); }
        else if (S.mode === 'result') nextPitch();
      });
      cv.addEventListener('pointermove', function (e) { if (S.mode === 'pitch' && e.buttons) setReticle(e); });
    }
    var sb = $('swingBtn');
    if (sb) sb.addEventListener('click', function () {
      if (S.mode === 'pitch') swing();
      else if (S.mode === 'result') nextPitch();
    });
    $('startBtn') && $('startBtn').addEventListener('click', function () { S.derby = null; startRound(); });
    $('parksBtn2') && $('parksBtn2').addEventListener('click', function () { AU.init(); openSheet(parksHTML(), 'wide'); });
    $('derbyBtn2') && $('derbyBtn2').addEventListener('click', function () { AU.init(); openSheet(derbyIntroHTML(), 'wide'); });
    $('moreBtn') && $('moreBtn').addEventListener('click', function () { AU.init(); openSheet(menuHTML(), 'wide'); });
    $('parkBtn') && $('parkBtn').addEventListener('click', function () { if (S.mode !== 'flight') openSheet(parksHTML(), 'wide'); });
    $('boardBtn') && $('boardBtn').addEventListener('click', function () { openSheet(roundHTML(), 'wide'); });
    $('batsBtn') && $('batsBtn').addEventListener('click', function () { openSheet(batsHTML(), 'wide'); });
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
      if (act === 'parks') { sheet.innerHTML = parksHTML(); return; }
      if (act === 'bats') { sheet.innerHTML = batsHTML(); return; }
      if (act === 'trophy') { sheet.innerHTML = trophyHTML(); return; }
      if (act === 'ach') { sheet.innerHTML = achHTML(); return; }
      if (act === 'board') { sheet.innerHTML = roundHTML(); return; }
      if (act === 'updates') { sheet.innerHTML = updatesHTML(); return; }
      if (act === 'derby') { sheet.innerHTML = derbyIntroHTML(); return; }
      if (act === 'startDerby') { startDerby(); return; }
      if (act === 'leaveDerby') { leaveDerby(); return; }
      if (act === 'download') { downloadOffline(); return; }
      if (act === 'check') { checkUpdates(); return; }
      if (act === 'title') { backToTitle(); return; }
      if (act === 'again') { closeSheet(); S.derby = null; startRound(); return; }
      if (act === 'pickPark') {
        var id = b.getAttribute('data-id');
        if (PARK_BY[id] && parkOpen(PARK_BY[id])) {
          S.save.park = id; S.save.parks[id] = 1; persist(); syncHud(); checkAch();
          if (window.LLPArt) window.LLPArt.build();
          closeSheet(); toast('Park changed', PARK_BY[id].name + ' — ' + PARK_BY[id].bonus, false);
        }
        return;
      }
      if (act === 'useBat') {
        var bid = b.getAttribute('data-id');
        if (S.save.owned[bid] || (BAT_BY[bid] && BAT_BY[bid].win && S.save.stats.wins >= BAT_BY[bid].win)) {
          S.save.bat = bid; persist(); syncHud(); sheet.innerHTML = batsHTML();
        }
        return;
      }
      if (act === 'buyBat') {
        var b2 = BAT_BY[b.getAttribute('data-id')];
        if (b2 && b2.cost > 0 && S.save.coins >= b2.cost && !S.save.owned[b2.id]) {
          S.save.coins -= b2.cost; S.save.owned[b2.id] = 1; S.save.bat = b2.id;
          persist(); checkAch(); syncHud(); AU.coin(); sheet.innerHTML = batsHTML();
          toast('New bat', b2.name + ' is in the rack.', false);
        }
        return;
      }
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if ($('modal').classList.contains('open')) closeSheet(); return; }
      if (e.key === ' ' || e.key === 'Enter') {
        if ($('modal').classList.contains('open')) return;
        e.preventDefault();
        if (S.mode === 'title') { S.derby = null; startRound(); }
        else if (S.mode === 'pitch') swing();
        else if (S.mode === 'result') nextPitch();
      }
    });
    window.addEventListener('resize', function () {
      layout();
      if (window.LLPArt) window.LLPArt.build();
    });
  }
  function toggleSound() {
    AU.init();
    S.save.muted = !S.save.muted;
    AU.mute(S.save.muted); persist(); syncHud();
    if (!S.save.muted) AU.click();
  }

  /* ---------- layout + loop ---------- */
  function layout() { S.view.w = window.innerWidth; S.view.h = window.innerHeight; }

  var last = 0;
  function update(dt) {
    if (S.mode === 'ready') {
      S.readyT -= dt;
      if (S.readyT <= 0) launchPitch();
    }
    if (S.mode === 'pitch' || S.mode === 'ready') {
      S.clock -= dt;
      if (S.clock <= 0) { S.clock = 0; syncHud(); endRound(); return; }
      syncTime();
    }
    if (S.mode === 'pitch' && S.pitch) {
      var p = S.pitch;
      p.t += dt;
      var k = clamp(p.t / p.dur, 0, 1.15);
      var ease = k * k * (3 - 2 * k);
      p.x = p.sx + (p.ex - p.sx) * ease + p.breakX * Math.pow(k, 3);
      p.y = p.sy + (p.ey - p.sy) * ease + Math.sin(k * Math.PI) * -8;
      p.r = p.r0 + (p.r1 - p.r0) * Math.pow(clamp(k, 0, 1), 1.7);
      if (p.t > p.dur + 0.35) {
        S.pitch = null;
        setHint('You took the pitch. The pitcher resets.');
        S.readyT = 0.7;
        setMode('ready');
      }
    }
    if (S.mode === 'flight' && S.flight) {
      var f = S.flight;
      f.t += dt;
      if (f.t >= f.dur) {
        S.flight = null;
        if (f.hr) showBanner('HOME RUN', f.power + ' ft');
        else showBanner('OUT', f.power + ' ft');
        afterOutcome();
      }
    }
    if (S.bannerT > 0) {
      S.bannerT -= dt;
      if (S.bannerT <= 0) { var b = $('banner'); if (b) b.classList.remove('on'); }
    }
    if (S.mode === 'result') {
      if (el.modal && el.modal.classList.contains('open')) return;
      S.resultT -= dt;
      if (S.resultT <= 0) nextPitch();
    }
  }
  function syncTime() {
    var t = $('rbTime');
    if (t) t.textContent = clockText(S.clock);
  }

  function loop(ts) {
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
    last = ts;
    update(dt);
    if (window.LLPArt) window.LLPArt.draw(dt);
    requestAnimationFrame(loop);
  }

  var booted = false;
  function boot() {
    if (booted) return;
    booted = true;
    ACHS = achDefs();
    el.modal = $('modal'); el.sheet = $('sheet');
    AU.mute(S.save.muted);
    layout();
    S.reticle.x = S.view.w / 2; S.reticle.y = S.view.h * 0.62;
    bindInput();
    syncHud();
    document.body.dataset.mode = 'title';
    if (window.LLPArt) window.LLPArt.build();
    requestAnimationFrame(loop);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* ---------- public + test hooks ---------- */
  return {
    S: S, view: S.view, BATS: BATS, PARKS: PARKS, ITEMS: ITEMS, EVENTS: EVENTS, ACHS: ACHS,
    GAME_VERSION: GAME_VERSION, AU: AU,
    startRound: startRound, startDerby: startDerby,
    api: {
      reset: function () {
        S.save = baseSave(); persist(); syncHud();
        S.hr = 0; S.out = 0; S.longest = 0; S.derby = null; S.event = null; S.pitch = null; S.flight = null;
        if (window.LLPArt) window.LLPArt.build();
      },
      start: function () { S.derby = null; startRound(); },
      coins: function (n) { S.save.coins = n | 0; persist(); syncHud(); },
      aim: function (x, y) {
        S.reticle.x = clamp(x <= 1 ? x * S.view.w : x, S.view.w * 0.14, S.view.w * 0.86);
        S.reticle.y = clamp(y <= 1 ? y * S.view.h : y, S.view.h * 0.44, S.view.h * 0.72);
      },
      follow: function () {
        if (S.pitch) { S.reticle.x = S.pitch.x; S.reticle.y = S.pitch.y; }
      },
      pitch: function () { if (S.mode === 'ready') launchPitch(); },
      swing: function () { swing(); },
      next: nextPitch,
      state: function () {
        return {
          mode: S.mode, hr: S.hr, out: S.out, clock: Math.round(S.clock), longest: S.longest,
          reticle: S.reticle, pitch: S.pitch && { x: S.pitch.x, y: S.pitch.y, r: S.pitch.r, t: S.pitch.t },
          flight: S.flight && { power: S.flight.power, hr: S.flight.hr, s: S.flight.s },
          derby: S.derby, park: S.save.park, bat: S.save.bat
        };
      },
      fastOut: function () {
        if (S.roundOver) { endRound(); return; }
        addOut('MISS', 'Swing and a miss');
      },
      fastHR: function () {
        S.hr++; S.save.stats.hr++;
        S.streak++; if (S.streak > S.save.streakBest) S.save.streakBest = S.streak;
        S.longest = Math.max(S.longest, 410);
        S.save.longest = Math.max(S.save.longest, 410);
        S.save.stats.feet += 410;
        pay(20, true); S.roundCoins += 20;
        checkAch(); syncHud();
        afterOutcome();
      },
      park: function (id) {
        if (!PARK_BY[id]) return;
        S.save.park = id; S.save.parks[id] = 1; persist(); syncHud(); checkAch();
        if (window.LLPArt) window.LLPArt.build();
      },
      bat: function (id) { if (BAT_BY[id]) { S.save.bat = id; S.save.owned[id] = 1; persist(); syncHud(); } },
      event: function (id) { if (EVENT_BY[id]) { S.event = { id: id }; syncEvent(); } },
      endEvent: function () { S.event = null; syncEvent(); },
      relic: function (id) { if (ITEM_BY[id]) { S.save.items[id] = 1; persist(); checkAch(); syncHud(); } },
      findRelic: function () { maybeRelic(1); },
      derby: startDerby,
      sheet: function (name) {
        var map = { menu: menuHTML, parks: parksHTML, bats: batsHTML, trophy: trophyHTML, ach: achHTML, board: roundHTML, updates: updatesHTML, how: howHTML, derby: derbyIntroHTML };
        if (map[name]) openSheet(map[name](), 'wide');
      },
      close: closeSheet
    }
  };
})();

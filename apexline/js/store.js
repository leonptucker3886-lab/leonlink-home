/* APEXLINE save data, money, unlocks, achievements, Glow link. */
(function () {
  'use strict';
  var D = ApexData, C = RaceCore;
  var KEY = D.GAME.saveKey;

  function deep(o) { return JSON.parse(JSON.stringify(o)); }

  function defaultPaint() {
    return {
      color: '#121a2b', accent: '#d8a13a', finish: 'gloss',
      livery: 'none', number: '', rim: '#c9c3b2', glow: '#000000'
    };
  }

  function defaultCar(id) {
    var v = null;
    try { v = vehicleOf(id); } catch (e) { v = null; }
    return { id: id, paint: Object.assign(defaultPaint(), (v && v.paint) || {}), upgrades: {} };
  }

  function freshSave() {
    var s = {
      v: 2,
      created: Date.now(),
      driver: 'Driver',
      avatar: { skin: 1, hair: 0, suit: 0, trim: 0, helm: 0, style: 'helmet' },
      chrome: 18000,
      cars: { sable: defaultCar('sable') },
      active: 'sable',
      paints: ['#121a2b', '#3f4652', '#e9e2d0', '#d8a13a', '#c62828'],
      stats: {
        races: 0, wins: 0, podiums: 0, overtakes: 0, driftM: 0, jumps: 0,
        topSpeed: 0, km: 0, cleanWins: 0, noNitroWins: 0, streak: 0,
        bestStreak: 0, nitroRaces: 0, crashes: 0, maxedCars: 0,
        paintsOwned: 5, tracksSeen: [], reverseWins: 0, driftRaceBest: 0,
        jumpRaceBest: 0, seriesDone: 0, sideQuests: 0
      },
      career: {},
      achievements: {},
      quests: {},
      best: {},
      glow: { earned: 0, pending: 0, weekly: null },
      settings: { sound: true, quality: 'high', haptics: true, assist: true },
      admin: false,
      seenIntro: false
    };
    return s;
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { }
    if (!raw) return freshSave();
    try {
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || Array.isArray(d)) return freshSave();
      var base = freshSave();
      // shallow merge with nested fallbacks so old saves keep working
      Object.keys(base).forEach(function (k) {
        if (d[k] == null) d[k] = base[k];
      });
      // Sanitise shapes: a partial or hand-edited save must never crash the
      // garage or wipe progress. Unknown cars and bad types are dropped,
      // everything recognisable is kept.
      function plain(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
      function num(v, fallback) { v = Number(v); return isFinite(v) && v >= 0 ? v : fallback; }
      ['stats', 'settings', 'glow', 'avatar', 'cars', 'career', 'achievements', 'quests', 'best'].forEach(function (k) {
        d[k] = plain(d[k]);
      });
      ['stats', 'settings', 'glow', 'avatar'].forEach(function (k) {
        Object.keys(base[k]).forEach(function (kk) { if (d[k][kk] == null) d[k][kk] = base[k][kk]; });
      });
      d.chrome = num(d.chrome, base.chrome);
      if (typeof d.driver !== 'string' || !d.driver) d.driver = base.driver;
      Object.keys(base.stats).forEach(function (kk) {
        if (kk !== 'tracksSeen') d.stats[kk] = num(d.stats[kk], base.stats[kk]);
      });
      d.stats.tracksSeen = Array.isArray(d.stats.tracksSeen)
        ? d.stats.tracksSeen.filter(function (x) { return typeof x === 'string'; }) : [];
      d.glow.earned = num(d.glow.earned, 0);
      d.glow.pending = num(d.glow.pending, 0);
      if (typeof d.glow.weekly !== 'string') d.glow.weekly = null;
      d.paints = Array.isArray(d.paints)
        ? d.paints.filter(function (x) { return typeof x === 'string'; }) : base.paints.slice();
      base.paints.forEach(function (hex) { if (d.paints.indexOf(hex) < 0) d.paints.push(hex); });
      d.stats.paintsOwned = d.paints.length;
      Object.keys(d.career).forEach(function (sid) {
        var c = plain(d.career[sid]);
        c.done = num(c.done, 0);
        c.results = Array.isArray(c.results) ? c.results : [];
        c.claimed = !!c.claimed;
        d.career[sid] = c;
      });
      Object.keys(d.cars).forEach(function (cid) {
        var c = d.cars[cid];
        if (!vehicleOf(cid) || !c || typeof c !== 'object') { delete d.cars[cid]; return; }
        c.id = cid;
        c.paint = Object.assign(defaultPaint(), (vehicleOf(cid).paint || {}), plain(c.paint));
        c.upgrades = plain(c.upgrades);
        Object.keys(c.upgrades).forEach(function (pid) {
          c.upgrades[pid] = Math.max(0, Math.min(6, Math.floor(num(c.upgrades[pid], 0))));
        });
      });
      if (!Object.keys(d.cars).length) d.cars.sable = defaultCar('sable');
      /* cars gained stock identities (accent, livery, number, rims):
         hand them to owned cars whose paint was never customised */
      Object.keys(d.cars).forEach(function (cid) {
        var c = d.cars[cid], v = vehicleOf(cid);
        if (!c || !v || !c.paint) return;
        var stockish = (!c.paint.livery || c.paint.livery === 'none') && !c.paint.number &&
          (!c.paint.accent || c.paint.accent === '#d8a13a') &&
          (!c.paint.rim || c.paint.rim === '#c9c3b2');
        if (stockish) {
          ['accent', 'livery', 'number', 'rim', 'finish', 'glow'].forEach(function (k) {
            if (v.paint[k] != null) c.paint[k] = v.paint[k];
          });
        }
      });
      if (!d.cars[d.active]) d.active = Object.keys(d.cars)[0];
      d.v = 2;
      return d;
    } catch (e) {
      return freshSave();
    }
  }

  var save = load();
  var listeners = [];
  var pendingToasts = [];

  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { }
    listeners.forEach(function (fn) { try { fn(save); } catch (e) { } });
  }

  function car(id) { return save.cars[id] || null; }
  function owns(id) { return !!save.cars[id]; }
  function activeCarId() { return save.active; }
  function activeCar() { return save.cars[save.active] || save.cars.sable; }
  function vehicleOf(id) { return D.VEHICLES.filter(function (v) { return v.id === id; })[0]; }
  function paintOf(id) { var c = car(id); return c ? c.paint : defaultPaint(); }
  function upgradesOf(id) { var c = car(id); return c ? (c.upgrades || {}) : {}; }
  function perfOf(id) {
    var v = vehicleOf(id);
    return v ? C.perf(v, upgradesOf(id)) : null;
  }
  function activePerf() { return perfOf(save.active); }

  function upgradeCost(vehicleId, partId, level) {
    var v = vehicleOf(vehicleId);
    var part = D.UPGRADES.filter(function (p) { return p.id === partId; })[0];
    if (!v || !part || level >= 6) return 0;
    var base = part.cost[level] || 0;
    return Math.round(base * (D.CLASS_MULT[v.klass] || 1) * (1 - Math.min(0.25, (level) * 0.0)));
  }

  function buyUpgrade(vehicleId, partId) {
    var c = car(vehicleId); if (!c) return { ok: false, why: 'You do not own this car.' };
    var lvl = c.upgrades[partId] || 0;
    if (lvl >= 6) return { ok: false, why: 'Already at the top level.' };
    var cost = upgradeCost(vehicleId, partId, lvl);
    if (save.chrome < cost) return { ok: false, why: 'Not enough Chrome. You need ' + (cost - save.chrome).toLocaleString() + ' more.' };
    save.chrome -= cost;
    c.upgrades[partId] = lvl + 1;
    var title = D.ACHIEVEMENTS.filter(function (a) { return a.id === 'a12'; })[0];
    unlock('a12');
    if (allMaxed(c)) { save.stats.maxedCars = countMaxed(); unlock('a13'); }
    write();
    return { ok: true, level: lvl + 1 };
  }

  function allMaxed(c) {
    return D.UPGRADES.every(function (p) { return (c.upgrades[p.id] || 0) >= 6; });
  }
  function countMaxed() {
    return Object.keys(save.cars).filter(function (id) {
      var c = save.cars[id];
      return D.UPGRADES.every(function (p) { return (c.upgrades[p.id] || 0) >= 6; });
    }).length;
  }

  function maxCar(vehicleId) {
    var c = car(vehicleId); if (!c) return 0;
    var spent = 0;
    D.UPGRADES.forEach(function (p) {
      while ((c.upgrades[p.id] || 0) < 6) {
        var lvl = c.upgrades[p.id] || 0;
        var cost = upgradeCost(vehicleId, p.id, lvl);
        if (save.chrome < cost) break;
        save.chrome -= cost; spent += cost; c.upgrades[p.id] = lvl + 1;
      }
    });
    save.stats.maxedCars = countMaxed();
    write();
    return spent;
  }

  function buyCar(id) {
    var v = vehicleOf(id); if (!v) return { ok: false, why: 'No such car.' };
    if (owns(id)) return { ok: false, why: 'Already in your garage.' };
    if (v.prize && !save.achievements.a28) return { ok: false, why: 'Win every career series to earn this car.' };
    if (!canUnlockCar(v)) return { ok: false, why: 'Finish more career series first.' };
    if (save.chrome < v.price) return { ok: false, why: 'You need ' + (v.price - save.chrome).toLocaleString() + ' more Chrome.' };
    save.chrome -= v.price;
    save.cars[id] = defaultCar(id);
    save.active = id;
    if (Object.keys(save.cars).length >= 5) unlock('a14');
    if (Object.keys(save.cars).length >= 10) unlock('a15');
    write();
    return { ok: true };
  }

  function canUnlockCar(v) {
    if (save.admin) return true;
    // class gate: C needs 1 series, B needs 2, A needs 3, S needs 5
    var need = { D: 0, C: 1, B: 2, A: 3, S: 5 }[v.klass] || 0;
    return seriesDone() >= need;
  }

  function seriesDone() {
    return D.SERIES.filter(function (s) { return (save.career[s.id] && save.career[s.id].done) >= 3; }).length;
  }

  function selectCar(id) {
    if (!owns(id)) return false;
    save.active = id;
    write();
    return true;
  }

  function paintCar(id, patch) {
    var c = car(id); if (!c) return;
    Object.assign(c.paint, patch || {});
    if (!save.achievements.a16 && patch && patch.color) unlock('a16');
    if (patch && patch.livery && patch.livery !== 'none' && c.paint.number) unlock('a17');
    write();
  }

  function buyPaint(hex) {
    if (save.paints.indexOf(hex) >= 0) return { ok: true, owned: true };
    var cost = 4500;
    if (save.chrome < cost) return { ok: false, why: 'Paints cost ' + cost.toLocaleString() + ' Chrome.' };
    save.chrome -= cost;
    save.paints.push(hex);
    save.stats.paintsOwned = save.paints.length;
    write();
    return { ok: true };
  }

  function addChrome(n) { save.chrome = Math.max(0, save.chrome + Math.round(n)); write(); }

  /* ---------------- achievements ---------------- */
  var ACH = {
    a01: function () { return save.seenIntro; },
    a02: function () { return save.stats.races >= 1; },
    a03: function () { return save.stats.podiums >= 1; },
    a04: function () { return save.stats.wins >= 1; },
    a05: function () { return !!save.best.blackwater; },
    a06: function () { return !!save.best.harbor; },
    a07: function () { return !!save.best.neon; },
    a08: function () { return !!save.best.copper; },
    a09: function () { return !!save.best.pine; },
    a10: function () { return !!save.best.salt; },
    a11: function () { return !!save.best.gauntlet; },
    a12: function () { return Object.keys(save.cars).some(function (id) { return Object.keys(save.cars[id].upgrades || {}).length > 0; }); },
    a13: function () { return countMaxed() >= 1; },
    a14: function () { return Object.keys(save.cars).length >= 5; },
    a15: function () { return Object.keys(save.cars).length >= 10; },
    // a16 and a17 have no check: the paint and livery actions unlock them directly
    a18: function () { return save.stats.reverseWins >= 1; },
    a19: function () { return save.stats.driftRaceBest >= 500; },
    a20: function () { return save.stats.jumpRaceBest >= 3; },
    a21: function () { return save.stats.nitroRaces >= 1; },
    a22: function () { return seriesDone() >= 1; },
    a23: function () { return seriesDone() >= D.SERIES.length; },
    a24: function () { return save.stats.topSpeed >= 250; },
    a25: function () { return !!save.glow.linkedAt; },
    a26: function () { return sideQuestDone() >= 5; },
    a27: function () { return save.admin; },
    a28: function () { return seriesDone() >= D.SERIES.length; }
  };

  function unlock(id) {
    if (!id || save.achievements[id]) return null;
    var a = D.ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
    if (!a) return null;
    if (ACH[id] && !ACH[id]()) return null;
    save.achievements[id] = Date.now();
    var chrome = 750 + (a.glow || 0) * 120;
    save.chrome += chrome;
    if (a.glow > 0) awardGlow(a.glow, 'achievement:' + a.id);
    var toast = { kind: 'ach', name: a.name, note: a.note, glow: a.glow, chrome: chrome };
    pendingToasts.push(toast);
    if (window.ApexToast) window.ApexToast(toast);
    return toast;
  }

  function checkAchievements() {
    var got = [];
    D.ACHIEVEMENTS.forEach(function (a) {
      if (!save.achievements[a.id] && ACH[a.id] && ACH[a.id]()) {
        var t = unlock(a.id);
        if (t) got.push(t);
      }
    });
    write();
    return got;
  }

  function sideQuestDone() {
    return D.QUESTS.filter(function (q) { return save.quests[q.id] && save.quests[q.id].done; }).length;
  }

  function questProgress(q) {
    var v = save.stats[q.stat];
    if (q.stat === 'tracksSeen') v = (save.stats.tracksSeen || []).length;
    return Math.min(q.target, Math.round(v || 0));
  }

  function claimQuest(id) {
    var q = D.QUESTS.filter(function (x) { return x.id === id; })[0];
    if (!q) return { ok: false };
    if (save.quests[id] && save.quests[id].done) return { ok: false, why: 'Already claimed.' };
    if (questProgress(q) < q.target) return { ok: false, why: 'Not finished yet.' };
    save.quests[id] = { done: Date.now() };
    save.chrome += q.reward;
    save.stats.sideQuests = sideQuestDone();
    if (q.glow) awardGlow(q.glow, 'sidequest:' + id);
    unlock('a26');
    write();
    return { ok: true, chrome: q.reward, glow: q.glow };
  }

  /* ---------------- Glow ---------------- */
  var glowListeners = [];
  function glowUser() { return window.LLGlow && window.LLGlow.user ? window.LLGlow.user() : null; }
  function glowBalance() { return window.LLGlow && window.LLGlow.balance ? window.LLGlow.balance() : null; }
  function awardGlow(n, reason) {
    n = Math.round(n || 0);
    if (n <= 0) return;
    save.glow.earned += n;
    if (glowUser()) {
      window.LLGlow.delta(n, D.GAME.glowReason + ':' + (reason || 'race')).then(function (bal) {
        if (bal == null) save.glow.pending += n;
        write();
        glowListeners.forEach(function (f) { f(); });
      });
    } else {
      save.glow.pending += n;
    }
    write();
  }
  function flushGlow() {
    if (!glowUser() || save.glow.pending <= 0) return;
    var n = save.glow.pending;
    window.LLGlow.delta(n, D.GAME.glowReason + ':pending').then(function (bal) {
      if (bal != null) save.glow.pending = Math.max(0, save.glow.pending - n);
      write();
      glowListeners.forEach(function (f) { f(); });
    });
  }
  function markLinked() {
    if (!save.glow.linkedAt) save.glow.linkedAt = Date.now();
    save.glow.linked = true;
    unlock('a25');
    flushGlow();
    write();
    glowListeners.forEach(function (f) { f(); });
  }

  /* ---------------- race results ---------------- */
  function recordRace(result, ctx) {
    var s = save.stats;
    var tr = ctx.track;
    s.races++;
    if (result.place === 1) { s.wins++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); }
    else s.streak = 0;
    if (result.place <= 3) s.podiums++;
    if (result.clean && result.place === 1) s.cleanWins++;
    if (result.place === 1 && !result.usedNitro) s.noNitroWins++;
    if (result.usedNitro) s.nitroRaces++;
    s.overtakes += result.stats.overtakes || 0;
    s.driftM += result.stats.driftM || 0;
    s.jumps += result.stats.jumps || 0;
    s.topSpeed = Math.max(s.topSpeed, result.stats.topSpeed || 0);
    s.km += ctx.km || 0;
    s.driftRaceBest = Math.max(s.driftRaceBest, result.stats.driftM || 0);
    s.jumpRaceBest = Math.max(s.jumpRaceBest, result.stats.jumps || 0);
    if (tr && (s.tracksSeen || []).indexOf(tr.id) < 0) { s.tracksSeen = (s.tracksSeen || []).concat(tr.id); }
    if (result.place === 1 && tr && !ctx.reverse && (ctx.laps || result.laps || 0) >= (tr.laps || 0)) save.best[tr.id] = Math.min(save.best[tr.id] || 9999, result.time);
    if (result.place === 1 && ctx.reverse) s.reverseWins++;
    var payout = C.payoutFor(result, tr, ctx.difficulty);
    save.chrome += payout.chrome;
    if (result.place <= 3) awardGlow(C.glowFor(result, ctx.difficulty, tr, !!ctx.career), 'race:' + (tr ? tr.id : ''));
    if (ctx.career) {
      var seriesDef = D.SERIES.filter(function (x) { return x.id === ctx.career.seriesId; })[0];
      var c = save.career[ctx.career.seriesId] || { done: 0, results: [] };
      var prev = c.results[ctx.career.eventIndex];
      c.results[ctx.career.eventIndex] = prev ? Math.min(prev, result.place) : result.place;
      var passed = 0;
      seriesDef.events.forEach(function (ev, i) {
        if (c.results[i] && c.results[i] <= ev.place) passed++;
      });
      c.done = passed;
      if (c.done >= 3 && !c.claimed) {
        c.claimed = true;
        var series = D.SERIES.filter(function (x) { return x.id === ctx.career.seriesId; })[0];
        save.chrome += series.reward;
        awardGlow(series.glow, 'series:' + series.id);
        save.stats.seriesDone = seriesDone();
        result.seriesReward = series.reward;
        result.seriesGlow = series.glow;
      }
      save.career[ctx.career.seriesId] = c;
      s.seriesDone = seriesDone();
    }
    if (ctx.mode === 'weekly' && result.place <= 5) {
      // once per week
      var wk = String(C.weeklySeed());
      if (save.glow.weekly !== wk) {
        save.glow.weekly = wk;
        awardGlow(D.WEEKLY.payout[result.place - 1] || 1, 'weekly');
      }
    }
    write();
    var unlocked = checkAchievements();
    result.payout = payout;
    result.unlocked = unlocked;
    result.chromeTotal = save.chrome;
    return result;
  }

  /* ---------------- admin ---------------- */
  function adminUnlock(code) {
    if (String(code || '').trim().toUpperCase() !== D.GAME.adminCode) return false;
    save.admin = true;
    D.VEHICLES.forEach(function (v) {
      if (!save.cars[v.id]) save.cars[v.id] = defaultCar(v.id);
      if (!save.cars[v.id].upgrades) save.cars[v.id].upgrades = {};
      D.UPGRADES.forEach(function (p) { save.cars[v.id].upgrades[p.id] = 6; });
    });
    D.PAINT_COLORS.forEach(function (c) {
      if (save.paints.indexOf(c.hex) < 0) save.paints.push(c.hex);
    });
    save.chrome = Math.max(save.chrome, 5000000);
    save.stats.maxedCars = countMaxed();
    save.stats.paintsOwned = save.paints.length;
    D.ACHIEVEMENTS.forEach(function (a) {
      if (!save.achievements[a.id]) save.achievements[a.id] = Date.now();
    });
    write();
    return true;
  }

  function reset() {
    save = freshSave();
    write();
  }

  function set(patch) {
    Object.assign(save, patch || {});
    write();
  }

  window.ApexStore = {
    get: function () { return save; },
    save: write,
    onChange: function (fn) { listeners.push(fn); },
    onGlow: function (fn) { glowListeners.push(fn); },
    fresh: freshSave,
    reset: reset,
    set: set,
    car: car, owns: owns, activeCar: activeCar, activeCarId: activeCarId,
    vehicle: vehicleOf, paintOf: paintOf, upgradesOf: upgradesOf,
    perfOf: perfOf, activePerf: activePerf,
    upgradeCost: upgradeCost, buyUpgrade: buyUpgrade, maxCar: maxCar, maxed: allMaxed,
    buyCar: buyCar, selectCar: selectCar, canUnlockCar: canUnlockCar,
    paintCar: paintCar, buyPaint: buyPaint, addChrome: addChrome,
    checkAchievements: checkAchievements, unlock: unlock,
    questProgress: questProgress, claimQuest: claimQuest, sideQuestDone: sideQuestDone,
    recordRace: recordRace, seriesDone: seriesDone,
    glowUser: glowUser, glowBalance: glowBalance, awardGlow: awardGlow, markLinked: markLinked,
    flushGlow: flushGlow,
    adminUnlock: adminUnlock,
    defaultPaint: defaultPaint, defaultCar: defaultCar
  };
})();

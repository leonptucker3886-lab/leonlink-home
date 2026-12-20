/* REDQUIVER — game engine and UI. Book I of the Redquiver Cycle. */
(function () {
  "use strict";

  var D = (typeof window !== "undefined" && window.RQ_DATA) ? window.RQ_DATA : require("./data.js");
  var SAVE_KEY = "redquiver:v1";
  var VERSION = "1.9.0";
  if (typeof window !== "undefined") window.RQ_VERSION = VERSION;
  function fillVersion() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-rq-version]"), function (e) { e.textContent = e.textContent.indexOf("v") === 0 || e.parentNode.id === "btnDownload" ? (e.parentNode.id === "btnDownload" ? VERSION : "v" + VERSION) : VERSION; });
  }
  var lastUpdateCheck = 0, updateShown = false;
  function newerVersion(a, b) {
    var pa = String(a).split("."), pb = String(b).split(".");
    for (var i = 0; i < 3; i++) { var x = parseInt(pa[i] || "0", 10), y = parseInt(pb[i] || "0", 10); if (x !== y) return x > y; }
    return false;
  }
  function checkForUpdate() {
    var now = Date.now();
    if (updateShown || now - lastUpdateCheck < 60000 || typeof fetch !== "function") return;
    lastUpdateCheck = now;
    fetch("https://www.leonlink.net/games/redquiver/version.json?t=" + now, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.version && newerVersion(j.version, VERSION)) {
          updateShown = true;
          var b = document.getElementById("updateBanner");
          if (b) { b.textContent = "Redquiver v" + j.version + " is live — tap to reload fresh"; b.hidden = false; }
        }
      }).catch(function () { });
  }
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  var fmt = function (n) { return Math.round(n); };

  /* ============================================================
     STATE
     ============================================================ */
  function defaultState() {
    return {
      version: 1, started: false, marks: 50, cleared: [], quests: {}, choice: {},
      bows: ["hollow"], arrows: ["broadhead"], armors: ["leathers"], relics: ["thimble"],
      equip: { bow: "hollow", arrow: "broadhead", armor: "leathers", relic: "thimble", cloak: "crimson" },
      spell: "ember", cycle: 1, wins: 0, kills: 0, bestPit: 0, feats: {}, gore: true, sound: true, endingSeen: false, cacheFirstShot: 0, cacheWind: 0
    };
  }
  function loadState() {
    var d = defaultState();
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!raw || typeof raw !== "object") return d;
      var s = Object.assign(d, raw);
      s.equip = Object.assign({}, d.equip, raw.equip || {});
      s.quests = raw.quests || {}; s.choice = raw.choice || {}; s.feats = raw.feats || {};
      s.cleared = Array.isArray(raw.cleared) ? raw.cleared : [];
      ["bows", "arrows", "armors", "relics"].forEach(function (k) {
        if (!Array.isArray(s[k])) s[k] = d[k].slice();
        var starter = { bows: "hollow", arrows: "broadhead", armors: "leathers", relics: "thimble" }[k];
        if (s[k].indexOf(starter) < 0) s[k].push(starter);
      });
      if (s.bows.indexOf(s.equip.bow) < 0) s.equip.bow = "hollow";
      if (s.arrows.indexOf(s.equip.arrow) < 0) s.equip.arrow = "broadhead";
      if (s.armors.indexOf(s.equip.armor) < 0) s.equip.armor = "leathers";
      if (s.relics.indexOf(s.equip.relic) < 0) s.equip.relic = "thimble";
      if (!D.CLOAKS[s.equip.cloak]) s.equip.cloak = "crimson";
      if (!SPELLS[s.spell]) s.spell = "ember"; /* v1.7: last-armed spell preference carries in the save */
      if (typeof s.marks !== "number" || s.marks < 0) s.marks = 0;
      if (typeof s.cycle !== "number" || s.cycle < 1) s.cycle = 1;
      return s;
    } catch (e) { return d; }
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
  function hasSave() { try { var r = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); return !!(r && (r.started || (r.cleared && r.cleared.length))); } catch (e) { return false; } }
  function isOwned(kind, id) {
    var map = { bow: "bows", arrow: "arrows", armor: "armors", relic: "relics" };
    return S[map[kind]].indexOf(id) >= 0;
  }
  function ownList(kind) { return { bow: S.bows, arrow: S.arrows, armor: S.armors, relic: S.relics }[kind]; }
  function currentCombo() { return D.COMBOS[S.equip.bow + "|" + S.equip.arrow] || null; }
  function comboKey(bow, arrow) { return bow + "|" + arrow; }
  function nextStoryNode() {
    for (var i = 0; i < D.STORY.length; i++) if (S.cleared.indexOf(D.STORY[i].id) < 0) return D.STORY[i];
    return null;
  }
  function storyCleared(id) { return S.cleared.indexOf(id) >= 0; }
  function questCleared(id) { return !!(S.quests[id] && S.quests[id].cleared); }
  function isQuestUnlocked(q) { return storyCleared(q.after); }
  function questUnlockedCount() { return D.QUESTS.filter(isQuestUnlocked).length; }
  function clearedCount() { return S.cleared.filter(function (id) { return D.STORY.some(function (n) { return n.id === id; }); }).length; }
  function chapterUnlocked(ci) { return ci === 0 || D.STORY.some(function (n) { return n.chapter === ci - 1 && storyCleared(n.id); }); }
  function chapterDone(ci) { var ns = D.STORY.filter(function (n) { return n.chapter === ci; }); return ns.length > 0 && ns.every(function (n) { return storyCleared(n.id); }); }

  /* ============================================================
     BUILD / DAMAGE MATH
     ============================================================ */
  function sumBoons(boons) {
    var b = {};
    if (boons) Object.keys(boons).forEach(function (k) { b[k] = boons[k] || 0; });
    return b;
  }
  function getBuild(boons) {
    var bo = sumBoons(boons), armor = D.ARMORS[S.equip.armor], relic = D.RELICS[S.equip.relic];
    return {
      boons: bo,
      maxHp: armor.hp + (relic.hp || 0) + (bo.vitality || 0) * 22,
      armor: armor.armor + (relic.armor || 0) + (bo.carapace || 0) * 2,
      dodge: (armor.dodge || 0) + (relic.dodge || 0),
      crit: 0.05 + (relic.crit || 0) + (bo.hawk || 0) * 0.12,
      reflect: armor.reflect || 0,
      revive: armor.revive || 0,
      extraLives: bo.ward || 0,
      burnImmune: !!armor.burnImmune,
      enemyAccMod: armor.enemyAccMod || 0,
      leech: (bo.leech || 0) * 3,
      burnOnHit: bo.kindling || 0,
      bleedOnHit: bo.savage || 0,
      headBonus: (bo.fletcher || 0) * 0.25,
      regen: (bo.secondwind || 0) * 8,
      dmgBonus: (bo.whetstone || 0) * 4,
      ailing: relic.ailing || 0,
      healOnHead: relic.healOnHead || 0,
      firstShot: relic.firstShot || 0
    };
  }
  function mergeBurn() {
    var dmg = 0, turns = 0;
    for (var i = 0; i < arguments.length; i++) {
      var b = arguments[i];
      if (b) { dmg += b.dmg || 0; turns = Math.max(turns, b.turns || 0); }
    }
    return dmg > 0 && turns > 0 ? { dmg: dmg, turns: turns } : null;
  }
  function getShotProfile(bowId, arrowId, combo, build) {
    bowId = bowId || S.equip.bow; arrowId = arrowId || S.equip.arrow; combo = combo || D.COMBOS[bowId + "|" + arrowId] || null; build = build || getBuild();
    var bow = D.BOWS[bowId], ar = D.ARROWS[arrowId], c = combo || {};
    var burn = mergeBurn(bow.burn, ar.burn);
    if (burn) burn = { dmg: burn.dmg + (c.burnDmg || 0), turns: burn.turns + (c.burnTurns || 0) };
    else if (c.burnDmg) burn = { dmg: c.burnDmg, turns: 2 + (c.burnTurns || 0) };
    if (build.burnOnHit) burn = mergeBurn(burn, { dmg: 3 * build.burnOnHit, turns: 2 });
    return {
      bowId: bowId, arrowId: arrowId, style: bow.style, name: bow.name, arrowName: ar.name,
      dmg: bow.dmg + ar.dmg + (c.dmg || 0) + (build.dmgBonus || 0),
      pierce: clamp((bow.pierce || 0) + (ar.pierce || 0) + (c.pierce || 0), 0, 1),
      crit: (build.crit || 0) + (bow.crit || 0) + (ar.crit || 0) + (c.crit || 0),
      bleed: (bow.bleed || 0) + (ar.bleed || 0) + (c.bleed || 0) + (build.bleedOnHit || 0),
      burn: burn,
      stunChance: c.stunSet != null ? c.stunSet : (bow.stunChance || 0) + (ar.stunChance || 0) + (c.stunChance || 0),
      stunTurns: c.stunTurns || 1,
      rootOnHit: c.rootOnHit || 0,
      alwaysCrit: !!c.alwaysCrit,
      ignoreWind: Math.max(bow.ignoreWind || 0, ar.ignoreWind || 0),
      torsoMult: bow.torsoMult || 1, torsoBonus: ar.torsoBonus || 0, savageBonus: ar.savageBonus || 0,
      leech: (bow.leech || 0) + (build.leech || 0), healOnHead: build.healOnHead || 0,
      ailing: build.ailing || 0, firstShot: build.firstShot || 0, headBonus: build.headBonus || 0,
      fan: bow.fan || 0, shots: bow.shots || 1, speed: bow.speed || 1, shock: bow.shock || 0,
      comboName: combo ? c.name : null
    };
  }
  function tagsFromProfile(pr) {
    return { fire: !!pr.burn, storm: !!(pr.shock || pr.bowId === "stormstitch" || pr.arrowId === "stormglass"), thorn: pr.bowId === "thornwake", heavy: pr.bowId === "gravebreaker" || pr.bowId === "marrowbore", bleed: pr.bleed > 0 };
  }
  /* target: {armor, stunned, ailing}; opts: {firstShot, shaken, roll} */
  function calcShotDamage(profile, target, zone, opts) {
    opts = opts || {};
    var head = zone === "head";
    var crit = head || profile.alwaysCrit || (opts.roll != null ? opts.roll : Math.random()) < (profile.crit || 0);
    var mult = head ? 1.7 + (profile.headBonus || 0) : zone === "torso" ? (profile.torsoMult || 1) : 0.65;
    if (crit && !head) mult *= 1.5;
    var raw = profile.dmg * mult + (zone === "torso" ? (profile.torsoBonus || 0) : 0);
    if (profile.savageBonus && target.stunned) raw *= 1 + profile.savageBonus;
    if (profile.ailing && target.ailing) raw *= 1 + profile.ailing;
    if (opts.shaken) raw *= 0.75;
    if (opts.dmgScale) raw *= opts.dmgScale;
    var armorFactor = head ? 0.6 : zone === "torso" ? 1 : 0.5;
    var armorEff = (target.armor || 0) * armorFactor * (1 - (profile.pierce || 0));
    var dmg = Math.max(1, Math.round(raw - armorEff));
    if (profile.shock) dmg += Math.round(profile.shock * (opts.dmgScale || 1)); /* v1.9: Stormstitch shock is real (+12 on hit), not a dead stat */
    if (opts.firstShot && profile.firstShot) dmg += profile.firstShot;
    return { dmg: dmg, crit: crit, head: head, zone: zone, armorEff: armorEff, raw: raw };
  }
  function calcIncoming(enemy, player, zone, braced, hit, evaded, parried) {
    if (!hit || evaded) return { hit: false, evaded: !!evaded, zone: zone || "torso", dmg: 0, braced: !!braced };
    if (parried) return { hit: true, evaded: false, zone: zone || "torso", dmg: 0, braced: true, parried: true };
    var mult = zone === "head" ? 1.5 : zone === "torso" ? 1 : 0.75;
    var af = zone === "head" ? 0.35 : zone === "torso" ? 1 : 0.5;
    var dmg = Math.max(1, Math.round(enemy.dmg * mult - (player.armor || 0) * af));
    if (braced) dmg = Math.max(1, Math.ceil(dmg * (typeof braced === "number" ? braced : 0.45)));
    return { hit: true, evaded: false, zone: zone, dmg: dmg, braced: !!braced };
  }
  function makeEnemy(def, cycle, isPit) {
    var e = {};
    Object.keys(def).forEach(function (k) { e[k] = def[k]; });
    e.burn = def.burn ? { turns: def.burn.turns, dmg: def.burn.dmg } : null;
    e.enrage = def.enrage ? Object.assign({}, def.enrage) : null;
    if (!isPit && cycle > 1) {
      e.hp = Math.round(def.hp * (1 + 0.15 * (cycle - 1)));
      e.dmg = Math.round(def.dmg + (cycle - 1) * 1.3);
      e.acc = Math.min(0.93, def.acc + 0.01 * (cycle - 1));
    }
    e.maxHp = e.hp; e.bleed = 0; e.stun = 0; e.rootImmune = 0; e.enraged = false; e.dead = false;
    e.volley = Math.max(1, e.volley || 1); e.armor = e.armor || 0; e.dodge = e.dodge || 0; e.kind = e.kind || "archer";
    return e;
  }
  function makePitDef(wave) {
    var n = D.PIT_TEMPLATES.length;
    var t = D.PIT_TEMPLATES[(wave - 1 + Math.floor((wave - 1) / 8)) % n];
    var w = Math.max(1, wave);
    return {
      name: t.name, title: w % 5 === 0 ? "Pit Warden · Wave " + w : "Bone Pit · Wave " + w,
      hp: Math.round(t.baseHp + w * 14 + Math.pow(w, 1.35) * 3),
      dmg: t.baseDmg + Math.floor((w - 1) * 0.65),
      armor: Math.min(6, (t.armor || 0) + Math.floor((w - 1) / 4)),
      acc: Math.min(0.92, t.acc + w * 0.003),
      volley: (t.volley || 1) + (w % 5 === 0 && (t.volley || 1) === 1 ? 1 : 0),
      dodge: Math.min(0.35, t.dodge || 0), bowStyle: t.bowStyle || "longbow", palette: t.palette || "ash",
      helm: t.helm || "hood", kind: t.kind || "archer", bleed: t.bleed || 0,
      burn: t.burn ? { turns: t.burn.turns, dmg: t.burn.dmg } : null,
      stunChance: t.stunChance || 0, enrage: null, surrender: 0, trait: t.trait || "",
      boss: w % 5 === 0, mini: w % 5 === 0, pitWave: w,
      range: Math.min(76, (t.range || 38) + (w % 5 === 0 ? 10 : 0) + Math.floor(w / 6) * 2),
      elev: t.elev || 0, behavior: t.behavior || "strafe", terrain: t.terrain || "pit floor"
    };
  }
  /* Hit zones by height. Enemy is drawn facing left from B.ex with feet at B.groundY. */
  function zoneAt(enemy, y, S, groundY, pad) {
    var f = groundY; pad = pad || 0;
    if (enemy.kind === "rat") {
      if (y > f - 0.82 * S - pad && y < f - 0.42 * S) return "head";
      if (y >= f - 0.42 * S && y <= f - 0.15 * S) return "torso";
      if (y > f - 0.15 * S && y <= f + 3 + pad) return "legs";
      return null;
    }
    if (enemy.kind === "hound") {
      if (y > f - 0.72 * S - pad && y < f - 0.40 * S) return "head";
      if (y >= f - 0.40 * S && y <= f - 0.16 * S) return "torso";
      if (y > f - 0.16 * S && y <= f + 3 + pad) return "legs";
      return null;
    }
    var hc = f - 0.86 * S;
    if (Math.abs(y - hc) <= 0.12 * S + pad * 0.45) return "head";
    if (y >= f - 0.74 * S - pad && y <= f - 0.28 * S + pad * 0.4) return "torso";
    if (y > f - 0.28 * S && y <= f + 3 + pad) return "legs";
    return null;
  }
  function featsCount() { return Object.keys(S.feats || {}).length; }
  /* ---- v1.4 Long Shot: range, terrain, phases (pure, sim-tested) ---- */
  function rangeBand(range) { return range <= 28 ? "CLOSE" : range <= 45 ? "STANDARD" : range <= 62 ? "LONG" : "EXTREME"; }
  function rangePhysics(range) {
    var r = range || 38, f = clamp(0.55 + r / 70, 0.8, 1.6);
    /* v1.4.1 True Distance: the camera zooms OUT with range so 30 yards
       looks like 30 yards — small figures, a long field between them.
       Arrows fly slower on screen (speedScale) with gravity/wind scaled
       by speedScale^2, so the arc shape is unchanged but the flight
       takes visibly longer the further the shot. */
    var ss = clamp(36 / (r + 16), 0.60, 0.92);
    return { factor: f, gravity: 900 * f * ss * ss, windAccel: 230 * clamp(0.5 + r / 65, 0.75, 1.65) * ss * ss,
      camZoom: clamp(24 / (r + 10), 0.32, 0.70), speedScale: ss,
      enemyScale: clamp(1.04 - r * 0.0045, 0.70, 0.96),
      dmgBonus: range >= 65 ? 0.18 : range >= 50 ? 0.10 : range >= 40 ? 0.05 : 0,
      enemyAccMod: clamp((38 - r) * 0.0018, -0.07, 0.05) };
  }
  /* v1.4.2 Fair Aim: soft magnet for near-misses at real range. A shot
     that grazes just over the helm or just under the feet still counts —
     the thumb is not a bench rest. Head gets half the grace of legs. */
  function aimAssistPx(range) { return clamp(6 + Math.max(0, (range || 38) - 24) * 0.13, 6, 12); }
  function bossPhase(hp, maxHp) { var f = maxHp > 0 ? hp / maxHp : 0; return f <= 0.33 ? 3 : f <= 0.66 ? 2 : 1; }
  function isBossLike(e) { return !!(e && (e.boss || e.mini)); }

  /* ---- v1.7 Magic & Barricades (pure, sim-tested) ----
     Original dark-fantasy arena and roster, unchanged. Mana spells are
     armed on the next arrow only; stone/wood cover and a mid-field
     ruined wall are real, destructible obstacles. */
  var SPELLS = {
    ember: { id: "ember", name: "Ember Arc", cost: 25, col: "#ff8a3a", desc: "Burn 4x2 on hit · breaks barriers twice as fast" },
    frost: { id: "frost", name: "Frostbind", cost: 30, col: "#9fe1ff", desc: "65% root on hit: enemy loses its next shot" },
    storm: { id: "storm", name: "Stormcall", cost: 40, col: "#ffe27a", desc: "+35% damage · enemy dodge halved" },
    aegis: { id: "aegis", name: "Aegis Bloom", cost: 35, col: "#b9e38c", desc: "Heal 12 on hit · next enemy volley halved, then it fades" }
  };
  var MANA_START = 40, MANA_MAX = 100, MANA_HIT = 8, MANA_MISS = 3, MANA_TURN = 6, MANA_BARRIER = 4, MANA_SHATTER = 8, MANA_BLOCK = 2;
  function spellScale(id) { return id === "storm" ? 1.35 : 1; }
  function barrierDamage(base, spellId) { return Math.max(1, Math.round(base * (spellId === "ember" ? 2 : spellId === "storm" ? 1.25 : 1))); }
  function coverBlockChance(zone) { return zone === "head" ? 0.10 : zone === "legs" ? 0.60 : 0.35; }
  function barrierHpFor(id, chapter, wave, bossLike) {
    var base = id === "ruin" ? 72 : id === "ecover" ? 54 : 42;
    return base + (chapter || 0) * (id === "cover" ? 4 : 6) + Math.min(24, (wave || 0) * 2) + (bossLike && id !== "cover" ? 12 : 0);
  }

  /* ---- v1.8 The Enemy Learns (pure, sim-tested) ----
     Enemies were dumb: fixed accuracy, sine sway, no memory. Now they
     read the duel. Head-hunt and they guard the helm. Parry twice and
     they feint the draw. Hide behind your barricade and they shoot
     the barricade, or aim around it. Miss and they press. Every
     adaptation is telegraphed with a popup the first time it arms. */
  function enemyBrain(h) {
    h = h || {};
    var head = h.head || 0, torso = h.torso || 0, legs = h.legs || 0;
    var hits = head + torso + legs, misses = h.misses || 0;
    var parries = h.parries || 0, braces = h.braces || 0, volleys = h.volleys || 0;
    var coverBlocks = h.coverBlocks || 0, streak = h.streak || 0, turn = h.turn || 1;
    var b = { accMod: 0.05 + Math.min(0.04, Math.max(0, turn - 1) * 0.006), dmgMod: 2,
      headGuard: 0, torsoGuard: 0, dodgeMod: 0, feintChance: 0, parryWindow: 0.30,
      coverTargetChance: 0, swaySpdMod: 0, zoneWeights: { head: 0.20, torso: 0.58, legs: 0.22 }, labels: [] };
    if (hits > 0 && ((head >= 1 && head / hits >= 0.5) || (head >= 2 && head / hits >= 0.35))) { b.headGuard = 0.22; b.labels.push("IT GUARDS ITS HEAD"); }
    else if (torso >= 3 && hits > 0 && torso / hits >= 0.65) { b.torsoGuard = 0.10; b.labels.push("IT TURNS SIDE-ON"); }
    if (parries >= 2) { b.feintChance = 0.38; b.parryWindow = 0.20; b.labels.push("IT FEINTS THE DRAW"); }
    else if (parries === 1) { b.feintChance = 0.15; b.parryWindow = 0.25; }
    if (coverBlocks >= 1 || (volleys >= 2 && braces / Math.max(1, volleys) >= 0.8)) {
      b.coverTargetChance = 0.32; b.zoneWeights = { head: 0.30, torso: 0.34, legs: 0.36 };
      b.labels.push("IT AIMS AROUND YOUR COVER");
    }
    if (misses >= 2) { b.accMod += 0.04; b.dmgMod += 1; b.labels.push("IT PRESSES YOUR MISSES"); }
    if (hits >= 2) b.dodgeMod = 0.04;
    if (streak >= 3) { b.swaySpdMod = 0.35; b.dodgeMod = 0.09; b.labels.push("IT WON'T STAND STILL"); }
    if ((h.hpFrac != null && h.hpFrac <= 0.35)) { b.accMod += 0.03; b.dmgMod += 1; }
    return b;
  }
  /* Segment vs rectangle (Liang-Barsky): returns entry t in [0,1] or null. */
  function segRectT(x0, y0, x1, y1, r) {
    var dx = x1 - x0, dy = y1 - y0, t0 = 0, t1 = 1, p, q, i;
    var ps = [-dx, dx, -dy, dy], qs = [x0 - r.x, r.x + r.w - x0, y0 - r.y, r.y + r.h - y0];
    for (i = 0; i < 4; i++) { p = ps[i]; q = qs[i];
      if (p === 0) { if (q < 0) return null; }
      else { var t = q / p; if (p < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; } }
    }
    return t0;
  }

  /* ============================================================
     SOUND (all synthesized with Web Audio, no files)
     ============================================================ */
  var SFX = (function () {
    var ac = null, master = null, amb = null, on = true, localOn = false;
    function ctx() {
      if (!on) return null;
      if (!ac) {
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ac = new AC(); master = ac.createGain(); master.gain.value = 0.7; master.connect(ac.destination);
        } catch (e) { ac = null; }
      }
      if (ac && ac.state === "suspended") { try { ac.resume(); } catch (e) { } }
      return ac;
    }
    function noiseBuf(sec) {
      var n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      return b;
    }
    function env(g, t, a, peak, dec) {
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    }
    function noise(dur, type, freq, peak, dec, q, delay) {
      if (!ctx()) return; var t = ac.currentTime + (delay || 0);
      var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf(Math.max(0.02, dur)); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
      s.connect(f); f.connect(g); g.connect(master); env(g, t, 0.004, peak, dec); s.start(t); s.stop(t + dur + 0.08);
    }
    function tone(type, f0, f1, dur, peak, delay) {
      if (!ctx()) return; var t = ac.currentTime + (delay || 0);
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      o.connect(g); g.connect(master); env(g, t, 0.008, peak, dur); o.start(t); o.stop(t + dur + 0.06);
    }
    function unlock() {
      if (!ctx()) return; if (!amb) startAmbient(); if (master) master.gain.value = on ? 0.7 : 0;
    }
    function startAmbient() {
      if (!ac || amb) return;
      try {
        var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
        s.buffer = noiseBuf(4); s.loop = true; f.type = "lowpass"; f.frequency.value = 240; g.gain.value = 0.05;
        l.frequency.value = 0.07; lg.gain.value = 50; l.connect(lg); lg.connect(f.frequency);
        s.connect(f); f.connect(g); g.connect(master); s.start(); l.start(); amb = { s: s, l: l, g: g };
      } catch (e) { amb = null; }
    }
    var api = {
      unlock: unlock,
      setOn: function (v) { on = !!v; if (on) { unlock(); if (master) master.gain.value = 0.7; } else if (master) master.gain.value = 0; },
      isOn: function () { return on; },
      ui: function () { tone("triangle", 520, 600, 0.06, 0.06); },
      deny: function () { tone("square", 180, 120, 0.1, 0.05); },
      draw: function () { noise(0.22, "bandpass", 300, 0.05, 0.2, 2); tone("sawtooth", 80, 150, 0.2, 0.03); },
      shoot: function (id) {
        noise(0.16, "bandpass", 1300, 0.4, 0.14, 1.5);
        noise(0.07, "highpass", 3000, 0.25, 0.05, 0.8);
        tone("sine", id === "gravebreaker" ? 120 : id === "gorewing" ? 200 : 260, 70, 0.18, id === "gravebreaker" ? 0.45 : 0.22);
        if (id === "gorewing") { tone("sine", 240, 90, 0.16, 0.2, 0.05); tone("sine", 260, 80, 0.16, 0.2, 0.1); }
        if (id === "cinderhorn" || id === "stormstitch") noise(0.25, "highpass", 2500, 0.12, 0.25, 0.7, 0.03);
      },
      hit: function (zone, crit) {
        noise(0.1, "lowpass", 520, 0.6, 0.11, 1.2);
        tone("triangle", zone === "head" ? 150 : 110, 50, 0.14, 0.5);
        if (crit) { noise(0.08, "bandpass", 1800, 0.25, 0.08, 2); tone("square", 900, 520, 0.07, 0.05, 0.02); }
      },
      thunk: function () { noise(0.08, "lowpass", 380, 0.25, 0.07); tone("sine", 130, 70, 0.09, 0.14); },
      thud: function () { noise(0.1, "bandpass", 900, 0.16, 0.1, 2); },
      enemyDraw: function () { tone("sawtooth", 60, 90, 0.5, 0.07); noise(0.45, "bandpass", 220, 0.07, 0.4, 3); },
      enemyShoot: function () { noise(0.13, "bandpass", 1000, 0.28, 0.12, 1.5); tone("sine", 210, 65, 0.16, 0.16); },
      brace: function () { noise(0.12, "lowpass", 700, 0.4, 0.12); tone("triangle", 180, 120, 0.12, 0.3); },
      evade: function () { noise(0.18, "highpass", 2200, 0.16, 0.16); tone("sine", 700, 1000, 0.12, 0.06); },
      hurt: function () { noise(0.12, "lowpass", 420, 0.55, 0.14); tone("sawtooth", 150, 70, 0.18, 0.25); },
      dot: function (kind) { noise(0.12, kind === "burn" ? "highpass" : "bandpass", kind === "burn" ? 1800 : 700, 0.2, 0.15, 1.5); tone("sine", kind === "burn" ? 320 : 170, 90, 0.16, 0.14); },
      enrage: function () { tone("sawtooth", 90, 46, 0.9, 0.32); tone("sawtooth", 135, 60, 0.8, 0.16, 0.08); noise(0.8, "lowpass", 520, 0.22, 0.8); },
      finisher: function (kind) {
        noise(0.3, "lowpass", 360, 0.9, 0.35, 1.2);
        noise(0.18, "bandpass", 1400, 0.45, 0.18, 1.4, 0.04);
        tone("sine", 95, 32, 0.7, 0.75);
        tone("sawtooth", 66, 28, 0.9, 0.22, 0.03);
        if (kind === "fire" || kind === "burn") { noise(0.9, "highpass", 1700, 0.3, 0.85, 0.6, 0.08); tone("sine", 300, 80, 0.5, 0.25, 0.06); }
        if (kind === "storm") { noise(0.22, "highpass", 3200, 0.45, 0.2, 0.5); tone("square", 1800, 200, 0.28, 0.16, 0.02); tone("sine", 60, 30, 0.8, 0.4, 0.14); }
        if (kind === "thorn") { noise(0.45, "bandpass", 800, 0.3, 0.45, 3, 0.05); tone("triangle", 220, 110, 0.4, 0.25, 0.05); }
        if (kind === "bleed") { noise(0.7, "lowpass", 500, 0.28, 0.65, 1.5, 0.05); }
      },
      win: function () { [392, 523.25, 659.25, 783.99].forEach(function (f, i) { tone("triangle", f, f, 0.34, 0.12, i * 0.11); }); },
      lose: function () { [220, 196, 164.8, 110].forEach(function (f, i) { tone("sawtooth", f, f * 0.88, 0.42, 0.11, i * 0.16); }); },
      coin: function () { tone("triangle", 880, 1320, 0.1, 0.08); tone("triangle", 1320, 1760, 0.14, 0.06, 0.06); },
      feat: function () { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone("sine", f, f, 0.22, 0.08, i * 0.07); }); },
      heal: function () { tone("sine", 520, 780, 0.2, 0.08); }
    };
    return api;
  })();

  if (typeof document === "undefined") {
    module.exports = { D: D, calcShotDamage: calcShotDamage, calcIncoming: calcIncoming, getShotProfile: getShotProfile, makeEnemy: makeEnemy, makePitDef: makePitDef, zoneAt: zoneAt, aimAssistPx: aimAssistPx, rangeBand: rangeBand, rangePhysics: rangePhysics, bossPhase: bossPhase, SPELLS: SPELLS, spellScale: spellScale, barrierDamage: barrierDamage, coverBlockChance: coverBlockChance, barrierHpFor: barrierHpFor, enemyBrain: enemyBrain, segRectT: segRectT, MANA: { start: MANA_START, max: MANA_MAX, hit: MANA_HIT, miss: MANA_MISS, turn: MANA_TURN, barrier: MANA_BARRIER, shatter: MANA_SHATTER, block: MANA_BLOCK } };
    return;
  }

  var S = loadState();
  var UI = { tab: "hunt", loadCat: "bows", loadFrom: "camp", archCat: "books", archBook: null, storyGo: null, storyBack: null };
  var B = {
    visible: false, active: false, paused: false, over: false, state: "idle", id: 0, mode: null, node: null, quest: null,
    enemy: null, player: null, build: null, profile: null, combo: null, runBoons: {}, pit: null, boonsOpen: false,
    wind: 0, range: 38, elev: 0, terrain: "", eS: 100, eGroundY: 520, phase: 1, gusting: false, kitedThisTurn: false, closeBonusApplied: false, buffFirstShot: 0, turn: 1, shotsLeft: 0, shotIndex: 0, arrows: [], tracers: [], gibs: [], splats: [], popups: [], motes: [], timers: [],
    drag: null, braced: false, braceFactor: 0, windBase: 0, windupT: 0, windupMax: 1.3, enemyQueue: [], enemyHitsThisTurn: 0, shotsThisTurn: 0,
    finisherInfo: null, mana: MANA_START, armedSpell: null, shield: false, barriers: [], enemyCast: null, enemyCastCd: 0, chapter: 0, arenaKey: "", bg: null, W: 390, H: 700, dpr: 1, groundY: 520, S: 100, px: 62, ex: 328,
    time: 0, shake: 0, flash: 0, stats: { shots: 0, hits: 0, headshots: 0, damage: 0, maxHit: 0 },
    lastHit: null, surrenderResolved: false, playerDown: false, heldAimShown: false, introShown: false
  };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function paras(arr) { return arr.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join(""); }
  function roman(n) { var m = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"]; return m[n] || String(n); }
  var toastTimer = null;
  function toast(msg, tone) {
    var t = $("toast"); if (!t) return;
    t.textContent = msg; t.className = "on" + (tone ? " " + tone : "");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = ""; }, 2800);
  }
  function ovOpen(id) { $(id).hidden = false; }
  function ovClose(id) { $(id).hidden = true; }
  function closeAllOverlays() {
    ["ovStory", "ovLoadout", "ovArchive", "ovPause", "ovResult", "ovChoice", "ovBoons", "ovEnding", "ovHelp", "ovNewAdventure"].forEach(function (id) { var e = $(id); if (e) e.hidden = true; });
    if ($("finisher")) $("finisher").classList.remove("on");
  }
  function refreshSoundLabels() {
    var txt = "Sound: " + (S.sound ? "On" : "Off");
    if ($("btnTitleSound")) $("btnTitleSound").textContent = txt;
    if ($("campSound")) $("campSound").textContent = S.sound ? "SOUND ON" : "SOUND OFF";
    if ($("pauseSound")) $("pauseSound").textContent = txt;
  }
  function toggleSound() {
    S.sound = !S.sound; SFX.setOn(S.sound); save(); refreshSoundLabels(); if (S.sound) SFX.ui();
  }

  /* ============================================================
     SCREENS: title, camp, camp tabs
     ============================================================ */
  function showScreen(name) {
    ["title", "camp", "battle"].forEach(function (s) { var e = $(s); if (e) e.hidden = s !== name; });
    B.visible = name === "battle";
  }
  function refreshTitle() {
    var saved = hasSave();
    $("btnContinue").hidden = !saved;
    if ($("btnNewAdventure")) $("btnNewAdventure").hidden = !saved;
    $("btnPlay").hidden = saved;
    if (saved) $("btnContinue").textContent = S.endingSeen || !nextStoryNode() ? "Continue the Hunt · New Cycle+" : "Continue the Hunt · " + clearedCount() + "/" + D.STORY.length;
    refreshSoundLabels();
  }
  function enterTitle() {
    B.active = false; B.visible = false; closeAllOverlays(); showScreen("title"); refreshTitle(); $("title").scrollTop = 0;
  }
  function enterCamp(tab) {
    closeAllOverlays(); B.active = false; showScreen("camp");
    if (tab) UI.tab = tab;
    renderCamp(); drawHeroPreview();
    var c = $("camp"); c.scrollTop = 0;
  }
  function newGame() {
    S = defaultState(); S.started = true; save(); SFX.unlock(); SFX.ui(); enterCamp("hunt");
  }
  var naPending = null;
  function openNewAdventure() {
    naPending = null;
    $("naFresh").hidden = false; $("naKeep").hidden = false; $("naConfirm").hidden = true;
    $("naCancel").textContent = "Cancel";
    $("naBody").innerHTML = "<p>Your current hunt: <b>" + clearedCount() + "/" + D.STORY.length + "</b> story duels cleared, Cycle " + roman(S.cycle) + ", ◆ " + S.marks + " marks.</p><p>Choose how the next adventure begins. You will be asked to confirm before anything is overwritten.</p>";
    ovOpen("ovNewAdventure");
  }
  function naChoose(mode) {
    naPending = mode;
    $("naFresh").hidden = true; $("naKeep").hidden = true; $("naConfirm").hidden = false;
    $("naCancel").textContent = "Back";
    $("naBody").innerHTML = mode === "fresh"
      ? "<p><b>Fresh Adventure</b> overwrites your save completely: story, quests, gear, marks and feats all gone. This cannot be undone.</p>"
      : "<p><b>New Adventure+</b> overwrites story and side-quest progress, but keeps your whole collection, marks, feats and best Bone Pit depth. This cannot be undone.</p>";
  }
  function startNewAdventure() {
    if (!naPending) return;
    if (naPending === "fresh") {
      var sound = S.sound, gore = S.gore;
      S = defaultState(); S.sound = sound; S.gore = gore;
    } else {
      S = loadState();
      S.cleared = []; S.quests = {}; S.choice = {}; S.endingSeen = false;
    }
    S.started = true; naPending = null; save(); closeAllOverlays(); SFX.unlock(); SFX.ui(); enterCamp("hunt");
    toast("New Adventure begun. The trail starts again at Marrow's Rest.", "good");
  }
  function heroStatsHtml() {
    var b = getBuild({}), pr = getShotProfile();
    var out = ["<span>HP <b>" + b.maxHp + "</b></span>", "<span>ARM <b>" + b.armor + "</b></span>", "<span>DMG <b>" + pr.dmg + "</b></span>", "<span>CRIT <b>" + Math.round(pr.crit * 100) + "%</b></span>"];
    if (b.dodge > 0) out.push("<span>EVADE <b>" + Math.round(b.dodge * 100) + "%</b></span>");
    return out.join("");
  }
  function renderCamp() {
    $("campMarks").textContent = S.marks;
    $("campCycle").textContent = "Cycle " + roman(S.cycle) + (S.cycle > 1 ? " · New Cycle+" : "");
    $("heroStats").innerHTML = heroStatsHtml();
    var armor = D.ARMORS[S.equip.armor];
    $("heroArmor").innerHTML = "<b>" + esc(armor.name) + "</b> · " + esc(armor.trait);
    var c = currentCombo(), cc = $("comboCard");
    if (c) { cc.className = "comboCard perfect"; cc.innerHTML = "<b>Perfect Pair · " + esc(c.name) + "</b> — " + esc(c.desc); }
    else { cc.className = "comboCard"; cc.innerHTML = "<b>No Perfect Pair equipped.</b> Each bow has one arrow that unlocks its named combo. Open the Armory to try a pairing."; }
    $("questCount").textContent = Object.keys(S.quests).filter(function (k) { return S.quests[k] && S.quests[k].cleared; }).length + "/" + D.QUESTS.length;
    Array.prototype.forEach.call(document.querySelectorAll(".campTabs button"), function (b) { b.classList.toggle("on", b.getAttribute("data-tab") === UI.tab); });
    refreshSoundLabels();
    renderCampBody();
  }
  function renderCampBody() {
    var box = $("campBody");
    if (UI.tab === "hunt") box.innerHTML = renderHuntTab();
    else if (UI.tab === "quests") box.innerHTML = renderQuestsTab();
    else if (UI.tab === "pit") box.innerHTML = renderPitTab();
    else box.innerHTML = renderCanonTab();
  }
  function chapterNameOf(id) { var n = D.STORY.find(function (x) { return x.id === id; }); return n ? n.name : id; }
  function renderHuntTab() {
    var next = nextStoryNode(), html = "";
    if (S.cleared.filter(function (id) { return D.STORY.some(function (n) { return n.id === id; }); }).length >= D.STORY.length) {
      html += '<div class="newCycleCard"><b>The Cradle is silent.</b><small>Book I is finished. Start a New Cycle+ to hunt again with harder enemies and keep every bow, armor, relic, quest and feat. Marks from story duels are 25% higher in New Cycle+.</small><button class="btn gold sm" type="button" data-newcycle="1">Begin New Cycle+</button></div>';
    } else {
      html += '<p class="campLead">' + (S.cleared.length === 0 ? "Marrow's Rest is ash. Follow the Choir east. Tap Hunt on the next duel to ride out." : "The trail leads to the Cradle of Ribs. Pick up where you left it, or refight an old duel for a few marks.") + '</p>';
    }
    D.CHAPTERS.forEach(function (ch, ci) {
      var nodes = D.STORY.filter(function (n) { return n.chapter === ci; }), done = nodes.filter(function (n) { return storyCleared(n.id); }).length;
      var unlocked = chapterUnlocked(ci), isCur = unlocked && done < nodes.length;
      html += '<div class="chapterCard' + (isCur ? " cur" : "") + '" style="' + (unlocked ? "" : "opacity:.58") + '">';
      html += '<div class="chHead"><div class="chNum">' + ch.n + '</div><div class="chHeadTxt"><b>' + esc(ch.title) + '</b><small>' + esc(ch.sub) + '</small></div><span class="chCount">' + (unlocked ? done + " / " + nodes.length : "LOCKED") + '</span></div>';
      html += '<div class="chBlurb">' + esc(unlocked ? ch.blurb : "Clear the road ahead to open this chapter.") + '</div>';
      if (unlocked) {
        nodes.forEach(function (n) {
          var cleared = storyCleared(n.id), isNext = next && next.id === n.id;
          if (!cleared && !isNext) {
            html += '<div class="nodeRow locked"><span class="nodeDot">' + (n.idx + 1) + '</span><div class="nodeInfo"><b>' + esc(n.name) + '</b><small>' + esc(n.role) + '</small></div></div>';
            return;
          }
          html += '<div class="nodeRow ' + (isNext ? "next" : "cleared") + '"><span class="nodeDot">' + (cleared ? "✓" : (n.idx + 1)) + '</span><div class="nodeInfo"><b>' + esc(n.name) + '</b><small>' + esc(n.role) + " · " + (n.enemy.range || 38) + " yd" + (n.enemy.elev ? " · high ground" : "") + (cleared ? "" : " · Reward ◆" + storyRewardFor(n.id)) + '</small></div>';
          html += '<button class="nodeBtn' + (isNext ? " solid" : "") + '" type="button" data-story="' + n.id + '">' + (cleared ? "Refight" : "Hunt") + '</button></div>';
        });
      }
      html += '</div>';
    });
    return html;
  }
  function storyRewardFor(id, first) {
    var n = D.STORY.find(function (x) { return x.id === id; }); if (!n) return 0;
    var base = first === false ? 8 : n.reward;
    return S.cycle > 1 && first !== false ? Math.round(base * (1 + 0.25 * (S.cycle - 1))) : base;
  }
  function rewardChips(q) {
    var out = [];
    if (q.choice) {
      out.push("Spare him: ◆ " + q.reward.marks + " + " + D.RELICS[q.reward.relic].name);
      out.push("Finish him: ◆ " + q.killReward.marks + " + " + D.ARMORS[q.killReward.armor].name);
    } else {
      out.push("◆ " + q.reward.marks + " marks");
      if (q.reward.bow) out.push("Bow: " + D.BOWS[q.reward.bow].name);
      if (q.reward.armor) out.push("Armor: " + D.ARMORS[q.reward.armor].name);
      if (q.reward.relic) out.push("Relic: " + D.RELICS[q.reward.relic].name);
    }
    return out.map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("");
  }
  function renderQuestsTab() {
    var html = '<p class="campLead">Nine people need help. Each job is a duel with a reward you cannot buy. The canon history says Wren cleared all nine and spared Hob the Kind. You can test the other road.</p>';
    D.QUESTS.forEach(function (q) {
      var unlocked = isQuestUnlocked(q), cleared = questCleared(q.id), qs = S.quests[q.id] || null;
      html += '<div class="questCard ' + (cleared ? "cleared" : "") + (unlocked ? "" : " locked") + '">';
      html += '<div class="qHead"><div><small>' + esc(q.kicker) + '</small><b>' + esc(q.name) + '</b></div><span class="qState ' + (unlocked && !cleared ? "av" : "") + '">' + (cleared ? "Cleared" : unlocked ? "Job open" : "Locked") + '</span></div>';
      html += '<p><b>' + esc(q.npc) + '.</b> ' + esc(unlocked ? q.brief[0] : "Clear " + chapterNameOf(q.after) + " to hear this request.") + '</p>';
      if (unlocked) html += '<p><b>' + (q.enemy.range || 38) + ' yards</b> · ' + esc(q.enemy.terrain || "open ground") + (q.enemy.elev ? " · high ground" : "") + (q.enemy.mini ? " · mini-boss" : "") + '</p>';
      if (cleared) html += '<p><b>Choice made:</b> ' + (q.choice ? (qs.choice === "kill" ? "You finished Hob." : "You lowered your bow.") : "Cleared. The bow ate the name.") + '</p>';
      if (unlocked) {
        html += '<div class="qReward">' + (cleared ? "<span>Refight reward: ◆ 8 marks</span>" : rewardChips(q)) + '</div>';
        html += '<div class="qFoot"><small>' + (cleared ? "Cleared. You can fight it again for a small purse." : "Reward paid on first clear.") + '</small><button class="btn ' + (cleared ? "ghost" : "gold") + ' sm" type="button" data-quest="' + q.id + '">' + (cleared ? "Refight" : "Take the Job") + '</button></div>';
      }
      html += '</div>';
    });
    return html;
  }
  function renderPitTab() {
    var unlocked = storyCleared("c1s3");
    if (!unlocked) return '<div class="pitCard"><p class="kick">The Bone Pit</p><h3 style="font-family:var(--serif);font-size:22px;margin:4px 0 6px">The Pit is not open yet.</h3><p style="font-size:13px;line-height:1.55;color:var(--dim)">Clear Chapter I, The Low Fens, to open the trapdoor under Bellwood. Endless waves, stacking boons, one life per run.</p></div>';
    return '<div class="pitCard"><p class="kick">Endless Mode</p><h3 style="font-family:var(--serif);font-size:23px;margin:4px 0 6px">The Bone Pit</h3><p style="font-size:13px;line-height:1.6;color:var(--dim)">Fight wave after wave with your current loadout. After each wave, take one boon or bank your marks and leave. Health carries over. Death ends the run, but you keep what you earned.</p>' +
      '<div class="pitStatRow"><div class="pitStat"><b>' + S.bestPit + '</b><small>Best depth</small></div><div class="pitStat"><b>◆ ' + Math.round(pitMarksFor(3)) + '</b><small>Marks at wave 3</small></div><div class="pitStat"><b>◆ ' + Math.round(pitMarksFor(10)) + '</b><small>Marks at wave 10</small></div></div>' +
      '<p style="font-size:12px;line-height:1.55;color:#b9aa9a;margin-top:9px">Wave 5 and every fifth wave is a Pit Warden mini-boss: longer range, three phases, and a loot choice instead of a plain boon if you want it. Ranges and terrain change every wave — chargers close in, kiters fall back, perched foes shoot down at you. Boons only last for the run. A perfect pair and the right armor matter more here than anywhere else.</p>' +
      '<div class="qFoot"><small>Uses: ' + esc(D.BOWS[S.equip.bow].name) + " · " + esc(D.ARMORS[S.equip.armor].name) + '</small><button class="btn gold sm" type="button" data-enterpit="1">Enter the Bone Pit</button></div></div>';
  }
  function renderCanonTab() {
    var html = '<p class="campLead">The story is locked. Book I is this game. Four more games finish the cycle. Open the Canon Bible for every book, the seven lines of the Hollow Oath, the world and the people.</p><div class="canonCard">';
    D.ARCHIVE.books.forEach(function (bk) {
      html += '<div class="canonRow" data-openbook="' + bk.num + '" role="button" tabindex="0" style="cursor:pointer"><div class="canonNum">' + bk.num + '</div><div class="canonRowTxt"><b>' + esc(bk.title) + '</b><small>' + esc(bk.logline) + '</small></div><span class="status' + (bk.num === "I" ? "" : " later") + '">' + (bk.num === "I" ? "Playable" : "Canon") + '</span></div>';
    });
    html += '</div><button class="btn gold sm" type="button" data-openarchive="books" style="margin-top:10px">Open the Canon Bible</button>';
    return html;
  }

  /* ============================================================
     STORY OVERLAY
     ============================================================ */
  function openStoryOverlay(opts) {
    $("storyKick").textContent = opts.kick || "";
    $("storyTitle").textContent = opts.title || "";
    $("storyBody").innerHTML = opts.html || "";
    UI.storyGo = opts.onGo || null; UI.storyBack = opts.onBack || null;
    $("storyGo").textContent = opts.goLabel || "Draw Your Bow";
    $("storyBack").textContent = opts.backLabel || "Back";
    $("storyBack").hidden = !opts.showBack;
    ovOpen("ovStory");
    $("ovStory").scrollTop = 0;
  }
  function openNodeIntro(node) {
    var ch = D.CHAPTERS[node.chapter], prev = node.idx > 0 ? D.STORY[node.idx - 1] : null;
    var html = "";
    if (!prev || prev.chapter !== node.chapter) html += '<p>' + esc(ch.blurb) + '</p><p style="border-top:1px solid #3a2c42;margin-top:12px"></p>';
    html += paras(node.intro);
    html += '<p><b>' + (node.enemy.range || 38) + ' yards</b> · ' + esc(node.enemy.terrain || "open ground") + (node.enemy.elev ? " · the enemy holds high ground" : "") + (node.enemy.behavior === "charger" ? " · it will close the distance" : node.enemy.behavior === "kiter" ? " · it falls back when hit" : "") + (node.enemy.boss || node.enemy.mini ? " · boss phases at two-thirds and one-third health" : "") + '. Long shots drop and drift more — and hit harder.</p>';
    openStoryOverlay({
      kick: "Chapter " + ch.n + " · " + ch.title, title: node.introTitle, html: html,
      goLabel: "Draw Your Bow", showBack: true, backLabel: "Not yet",
      onGo: function () { ovClose("ovStory"); startStoryBattle(node, { direct: false }); },
      onBack: function () { ovClose("ovStory"); }
    });
  }

  /* ============================================================
     ARMORY
     ============================================================ */
  function itemData(kind, id) {
    return { bow: D.BOWS, arrow: D.ARROWS, armor: D.ARMORS, relic: D.RELICS, cloak: D.CLOAKS }[kind][id];
  }
  function itemChips(kind, it) {
    var out = [], pct = function (v) { return Math.round(v * 100) + "%"; };
    if (kind === "bow") {
      out.push("DMG " + it.dmg); out.push("SPEED " + it.speed.toFixed(2) + "×");
      if (it.shots > 1) out.push("ARROWS " + it.shots + "/turn");
      if (it.fan) out.push("FAN ×" + it.fan);
      if (it.pierce) out.push("PIERCE " + pct(it.pierce)); if (it.crit) out.push("CRIT +" + pct(it.crit));
      if (it.ignoreWind >= 1) out.push("NO WIND");
    } else if (kind === "arrow") {
      if (it.dmg) out.push("DMG +" + it.dmg); if (it.pierce) out.push("PIERCE " + pct(it.pierce));
      if (it.bleed) out.push("BLEED +" + it.bleed); if (it.crit) out.push("CRIT +" + pct(it.crit));
      if (it.burn) out.push("BURN " + it.burn.dmg + "×" + it.burn.turns);
      if (it.stunChance) out.push("STUN " + pct(it.stunChance)); if (it.ignoreWind) out.push("NO WIND");
    } else if (kind === "armor") {
      out.push("HP " + it.hp); out.push("ARMOR " + it.armor); if (it.dodge) out.push("EVADE " + pct(it.dodge)); if (it.reflect) out.push("REFLECT " + it.reflect); if (it.revive) out.push("CHEAT DEATH ×" + it.revive); if (it.burnImmune) out.push("FIREPROOF");
    }
    return out.map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("");
  }
  function comboFor(bowId, arrowId) { return D.COMBOS[comboKey(bowId, arrowId)] || null; }
  function loadStatsHtml() {
    var b = getBuild({}), pr = getShotProfile();
    var rows = [["Health", b.maxHp], ["Armor", b.armor], ["Shot damage", pr.dmg], ["Crit chance", Math.round(pr.crit * 100) + "%"]];
    if (b.dodge > 0) rows.push(["Evade", Math.round(b.dodge * 100) + "%"]);
    if (pr.bleed > 0) rows.push(["Bleed", "+" + pr.bleed]);
    if (pr.shock > 0) rows.push(["Shock", "+" + pr.shock]);
    if (pr.leech > 0) rows.push(["Leech", Math.round(pr.leech * 100) + "%"]);
    if (b.reflect > 0) rows.push(["Thorns", b.reflect]);
    if (rows.length % 2) rows.push(["Pierce", Math.round(pr.pierce * 100) + "%"]);
    return rows.map(function (r) { return "<span>" + esc(r[0]) + " <b>" + esc(r[1]) + "</b></span>"; }).join("");
  }
  function openLoadout(from) {
    UI.loadFrom = from || "camp"; UI.loadCat = "bows";
    renderLoadout(); ovOpen("ovLoadout"); $("ovLoadout").scrollTop = 0;
    setTimeout(function () { drawLoadPreview(); }, 30);
  }
  function closeLoadout() {
    ovClose("ovLoadout"); save();
    if (UI.loadFrom === "title") refreshTitle(); else { renderCamp(); drawHeroPreview(); }
  }
  function setLoadCat(cat) { UI.loadCat = cat; Array.prototype.forEach.call(document.querySelectorAll("#loadTabs button"), function (b) { b.classList.toggle("on", b.getAttribute("data-cat") === cat); }); renderLoadList(); }
  function renderLoadout() {
    $("loadMarks").textContent = S.marks;
    $("loadStats").innerHTML = loadStatsHtml();
    var c = currentCombo(), lc = $("loadCombo");
    if (c) { lc.className = "loadCombo perfect"; lc.innerHTML = "<b>Perfect Pair · " + esc(c.name) + "</b>" + esc(c.desc); }
    else {
      var key = Object.keys(D.COMBOS).find(function (k) { return k.split("|")[0] === S.equip.bow; });
      var partner = key ? D.ARROWS[key.split("|")[1]].name : "";
      lc.className = "loadCombo"; lc.innerHTML = "<b>No Perfect Pair equipped</b>" + (key && S.equip.bow !== "gorewing" || key ? "Pair this bow with " + esc(partner) + " for " + esc(D.COMBOS[key].name) + "." : "Try a named pairing.");
    }
    Array.prototype.forEach.call(document.querySelectorAll("#loadTabs button"), function (b) { b.classList.toggle("on", b.getAttribute("data-cat") === UI.loadCat); });
    renderLoadList();
  }
  function renderLoadList() {
    var cat = UI.loadCat, kind = { bows: "bow", arrows: "arrow", armors: "armor", relics: "relic", cloaks: "cloak" }[cat];
    var store = { bow: D.BOWS, arrow: D.ARROWS, armor: D.ARMORS, relic: D.RELICS, cloak: D.CLOAKS }[kind];
    var html = "";
    Object.keys(store).forEach(function (id) {
      var it = store[id];
      if (kind === "cloak") {
        var eqc = S.equip.cloak === id;
        html += '<div class="itemCard ' + (eqc ? "equipped" : "owned") + '" data-id="' + id + '"><div class="itxt"><span class="tagline">Oath color</span><b>' + esc(it.name) + '</b><p>Changes the color of Wren\'s cloak on the battlefield and in previews.</p></div><div class="iacts">' + (eqc ? '<span class="have">Worn</span>' : '<button type="button" data-act="equip">Wear</button>') + '</div></div>';
        return;
      }
      var owned = isOwned(kind, id), equipped = S.equip[kind] === id, price = it.price || 0, locked = !owned && !price;
      var cls = equipped ? "equipped" : owned ? "owned" : locked ? "locked" : "buyable";
      html += '<div class="itemCard ' + cls + '" data-id="' + id + '"><div class="itxt"><span class="tagline">' + esc(it.epithet || "") + '</span><b>' + esc(it.name) + '</b>';
      var chips = itemChips(kind, it); if (chips) html += '<div class="itemStats">' + chips + '</div>';
      html += '<p class="trait">' + esc(it.trait || "") + '</p><p>' + esc(it.desc || "") + '</p></div><div class="iacts">';
      if (equipped) html += '<span class="have">Equipped</span>';
      else if (owned) html += '<button type="button" data-act="equip">Equip</button>';
      else if (price > 0) html += '<button type="button" data-act="buy" ' + (S.marks < price ? "disabled" : "") + '>Buy ◆' + price + '</button>';
      else {
        var q = it.quest ? D.QUESTS.find(function (x) { return x.id === it.quest; }) : null;
        html += '<span class="lockNote">' + (q ? "Reward from side quest: " + esc(q.name) : "Locked") + '</span>';
      }
      html += '</div></div>';
    });
    $("loadList").innerHTML = html;
  }
  function equipItem(kind, id) {
    if (kind !== "cloak" && !isOwned(kind, id)) return;
    if (kind === "cloak" && !D.CLOAKS[id]) return;
    S.equip[kind] = id; S.started = true; save(); SFX.ui(); renderLoadout(); drawLoadPreview();
  }
  function buyItem(kind, id) {
    if (isOwned(kind, id)) { equipItem(kind, id); return; }
    var it = itemData(kind, id), price = it.price || 0;
    if (!price || S.marks < price) { SFX.deny(); toast("Not enough marks.", "bad"); return; }
    S.marks -= price; S.started = true; ownList(kind).push(id); S.equip[kind] = id; save();
    SFX.coin(); toast(it.name + " bought and equipped.", "good");
    checkGearFeats();
    renderLoadout(); drawLoadPreview();
  }
  function checkGearFeats() {
    if (S.bows.length >=8) awardFeat("armory");
    if (S.armors.length >= 8) awardFeat("wardrobe");
  }

  /* ============================================================
     CANON ARCHIVE
     ============================================================ */
  function openArchive(cat, bookNum) {
    UI.archCat = cat || "books"; UI.archBook = bookNum || null;
    Array.prototype.forEach.call(document.querySelectorAll("#archTabs button"), function (b) { b.classList.toggle("on", b.getAttribute("data-cat") === UI.archCat); });
    renderArchive(); ovOpen("ovArchive"); $("ovArchive").scrollTop = 0;
    if (bookNum) setTimeout(function () { var target = document.querySelector('[data-abook="' + bookNum + '"]'); if (target && target.scrollIntoView) target.scrollIntoView({ block: "start" }); }, 40);
  }
  function setArchCat(cat) { UI.archCat = cat; UI.archBook = null; Array.prototype.forEach.call(document.querySelectorAll("#archTabs button"), function (b) { b.classList.toggle("on", b.getAttribute("data-cat") === cat); }); renderArchive(); $("ovArchive").scrollTop = 0; }
  function renderArchive() {
    var A = D.ARCHIVE, box = $("archBody"), html = "";
    if (UI.archCat === "books") {
      A.books.forEach(function (bk) {
        html += '<div class="abook" data-abook="' + bk.num + '"><div class="abookHead"><span class="abookNum">BOOK ' + bk.num + '</span><b>' + esc(bk.title) + '</b><span class="abookStatus' + (bk.num === "I" ? "" : " later") + '">' + esc(bk.status) + '</span></div>';
        html += '<div class="logline">' + esc(bk.logline) + '</div>';
        html += '<span class="lab">Locked beats</span><ul>' + bk.beats.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + '</ul>';
        html += '<span class="lab">Ending</span><p>' + esc(bk.ending) + '</p>';
        if (bk.newStuff) html += '<span class="lab">What the next game adds</span><p>' + esc(bk.newStuff) + '</p>';
        if (bk.trueNotes) html += '<div class="trueNote"><b>Canon note:</b> ' + esc(bk.trueNotes) + '</div>';
        html += '</div>';
      });
    } else if (UI.archCat === "oath") {
      html += '<div class="oathLine"><span style="flex:1;font-family:var(--serif);font-size:18px;color:#fff3de">' + esc(A.oath.title) + '</span></div>';
      A.oath.lines.forEach(function (l, i) { html += '<div class="oathLine"><i>' + (i + 1) + '</i><p>' + esc(l) + '</p></div>'; });
      html += '<p style="font-size:12px;line-height:1.6;color:#b9aa9a;margin-top:10px">' + esc(A.oath.note) + '</p>';
    } else if (UI.archCat === "world") {
      html += '<div class="abook"><div class="abookHead"><b>' + esc(A.world.title) + '</b></div></div>';
      A.world.sections.forEach(function (s) { html += '<div class="aworld"><b>' + esc(s.h) + '</b><p>' + esc(s.p) + '</p></div>'; });
    } else {
      A.people.forEach(function (p) { html += '<div class="aperson"><b>' + esc(p.name) + '</b><small>' + esc(p.role) + '</small><p>' + esc(p.p) + '</p></div>'; });
    }
    box.innerHTML = html;
  }

  /* ============================================================
     QUEST + PIT INTROS
     ============================================================ */
  function pitMarksFor(waves) { return Math.round(waves * 8 + Math.floor(waves / 5) * 10); }
  function openQuestIntro(q) {
    var unlocked = isQuestUnlocked(q), cleared = questCleared(q.id);
    if (!unlocked) { SFX.deny(); toast("Clear " + chapterNameOf(q.after) + " first.", "bad"); return; }
    var rewards = "◆ " + q.reward.marks + " marks";
    if (q.reward.bow) rewards += " · " + D.BOWS[q.reward.bow].name;
    if (q.reward.armor) rewards += " · " + D.ARMORS[q.reward.armor].name;
    if (q.reward.relic) rewards += " · " + D.RELICS[q.reward.relic].name;
    if (q.choice) rewards = "Spare him: ◆ " + q.reward.marks + " + " + D.RELICS[q.reward.relic].name + "\nFinish him: ◆ " + q.killReward.marks + " + " + D.ARMORS[q.killReward.armor].name;
    var html = '<p><b>' + esc(q.npc) + '.</b></p>' + paras(q.brief) + '<p><b>' + (q.enemy.range || 38) + ' yards</b> · ' + esc(q.enemy.terrain || "open ground") + (q.enemy.elev ? " · high ground" : "") + (q.enemy.mini ? " · mini-boss, three phases" : "") + '</p><p style="margin-top:12px"><b>' + (cleared ? "Refight: ◆ 8 marks" : esc(rewards.replace(/\n/g, " · "))) + '</b></p>';
    openStoryOverlay({
      kick: q.kicker, title: q.name, html: html,
      goLabel: cleared ? "Fight Again" : "Take the Job", showBack: true, backLabel: "Not yet",
      onGo: function () { ovClose("ovStory"); startQuestBattle(q); },
      onBack: function () { ovClose("ovStory"); }
    });
  }
  function openPitIntro() {
    if (!storyCleared("c1s3")) { SFX.deny(); toast("Clear Chapter I first.", "bad"); return; }
    var html = paras([
      "A trapdoor under Bellwood opens onto old stairs. The air tastes of iron and salt. Somewhere below, something is dragging a chain and counting.",
      "Every wave is harder than the last. After each kill you may take one boon or leave with your marks. Health carries over. Boons vanish when the run ends.",
      "You keep your bow, arrows, armor and relic. Choose well."
    ]);
    openStoryOverlay({
      kick: "Endless Mode", title: "The Bone Pit", html: html, goLabel: "Go Down", showBack: true, backLabel: "Not today",
      onGo: function () { ovClose("ovStory"); startPitRun(); },
      onBack: function () { ovClose("ovStory"); }
    });
  }

  /* ============================================================
     BATTLE: setup, turns, HUD
     ============================================================ */
  var PARRY_WINDOW = 0.30;
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0x7fffffff; return h; }
  function windFor(s) { return Math.round((((hashStr(s) % 131) - 65) / 100) * 100) / 100; }
  function makeWind() { var w = Math.round((Math.random() * 1.3 - 0.65) * 100) / 100; return Math.abs(w) < 0.08 ? 0 : w; }
  function enemyX() { return B.enemy && B.enemy.x != null ? B.enemy.x : B.ex; }
  function makeSway() {
    var e = B.enemy || {}, ch = B.chapter || 0, W = B.W || 390;
    var amp = W * (0.036 + ch * 0.011) * (e.boss ? 0.6 : 1) * (e.kind === "rat" || e.kind === "hound" ? 1.25 : 1) * ((B.elev || 0) > 0.3 ? 0.55 : 1) * (e.behavior === "charger" ? 0.7 : 1);
    amp = Math.min(amp, W * 0.062) * (0.55 + 0.45 * rangePhysics(B.range).camZoom);
    var spd = 0.72 + ch * 0.15;
    if (B.mode === "pit") { spd = 0.74 + Math.min(1.3, (B.pit ? B.pit.wave : 1) * 0.028); amp = Math.min(W * 0.062, amp + 4); }
    if (e.boss) spd *= 0.8;
    return { amp: amp, spd: spd, phase: Math.random() * 6.283 };
  }

  function layoutRange() {
    var ph = rangePhysics(B.range);
    if (!B.baseS) B.baseS = B.S;
    if (!B.baseGroundY) B.baseGroundY = B.groundY;
    B.camZoom = ph.camZoom;
    B.S = B.baseS * ph.camZoom;
    B.eS = B.S * ph.enemyScale;
    B.hitPad = clamp(Math.min(B.baseS * 0.085 + Math.max(0, (B.range || 38) - 30) * 0.45, B.eS * 0.32), 7, 20);
    B.groundY = B.baseGroundY + (1 - ph.camZoom) * 26;
    B.eGroundY = B.groundY - (B.elev || 0) * 0.30 * B.baseS;
    B.px = B.W * 0.09;
    B.ex = B.W * (0.885 + clamp(((B.range || 38) - 24) / 48, 0, 1) * 0.045);
    if (B.enemy) { B.enemy.x = B.ex; B.enemy.feetY = B.eGroundY; }
  }
  function setRange(newRange, label) {
    var old = B.range;
    B.range = clamp(Math.round(newRange), 16, 78);
    if (B.range === old) return;
    layoutRange();
    if (label) popup(enemyX(), B.eGroundY - 1.28 * B.eS, label + " · " + B.range + " YD", "#ffd38a", 1.15);
    updateBattleHud();
  }
  function checkBossPhase() {
    var e = B.enemy;
    if (!isBossLike(e) || e.hp <= 0 || B.over) return;
    var target = bossPhase(e.hp, e.maxHp);
    while ((B.phase || 1) < target) {
      B.phase = (B.phase || 1) + 1;
      B.shake = Math.max(B.shake, 10); B.flash = Math.max(B.flash, 0.4); SFX.enrage();
      if (B.phase === 2) {
        e.dodge = Math.min(0.4, (e.dodge || 0) + 0.06);
        if (B.sway) B.sway.spd *= 1.35;
        popup(enemyX(), B.eGroundY - 1.34 * B.eS, "PHASE II — IT LEARNS YOU", "#ffcb6b", 1.7);
        /* v1.7: a boss/mini-boss casts back from Phase II, and raises a
           ward over its shattered barricade once. */
        var ward = (B.barriers || []).filter(function (b) { return b.id === "ecover"; })[0];
        if (ward && ward.hp <= 0) { ward.hp = Math.round(ward.maxHp * 0.6); ward.ward = true; popup(enemyX(), B.eGroundY - 1.05 * B.eS, "WARD RAISED — COVER RESTORED", "#c9a7ff", 1.5); }
      } else {
        e.dmg += e.boss ? 3 : 2;
        popup(enemyX(), B.eGroundY - 1.34 * B.eS, e.behavior === "kiter" ? "PHASE III — FINAL STAND" : "PHASE III — IT CLOSES IN", "#ff9a6b", 1.8);
        if (e.behavior !== "kiter") setRange(B.range - 10, null);
        else setRange(B.range + 6, null);
      }
    }
    updateBattleHud();
  }
  function gainMana(n) { B.mana = clamp((B.mana || 0) + n, 0, MANA_MAX); }
  function refreshBrain(announce) {
    if (!B.brainHist) return enemyBrain({});
    B.brainHist.turn = B.turn || 1;
    B.brainHist.streak = B.streak || 0;
    B.brainHist.hpFrac = B.enemy && B.enemy.maxHp ? B.enemy.hp / B.enemy.maxHp : 1;
    B.brain = enemyBrain(B.brainHist);
    if (announce && B.enemy && B.enemy.hp > 0) B.brain.labels.forEach(function (lb) {
      if (!B.brainSeen[lb]) { B.brainSeen[lb] = true; popup(enemyX(), B.eGroundY - 1.34 * B.eS, lb, "#ffd38a", 1.35); }
    });
    return B.brain;
  }
  function makeBarriers() {
    var wave = B.mode === "pit" && B.pit ? B.pit.wave : 0, boss = isBossLike(B.enemy);
    function mk(id, name, kind, frac, hFrac, wFrac) {
      var hp = barrierHpFor(id, B.chapter || 0, wave, boss);
      return { id: id, name: name, kind: kind, frac: frac, hFrac: hFrac, wFrac: wFrac, hp: hp, maxHp: hp, ward: false };
    }
    B.barriers = [
      mk("cover", "Your Barricade", "wood", 0.17, 0.46, 0.38),
      mk("ruin", "Ruined Wall", "ruin", 0.52, 0.52, 0.44),
      mk("ecover", "Enemy Barricade", "stone", 0.86, 0.56, 0.38)
    ];
  }
  function barrierRect(b) {
    var cx = B.px + (B.ex - B.px) * b.frac;
    var scale = b.id === "ecover" ? B.eS : B.S;
    var h = b.hFrac * scale, w = Math.max(16, scale * b.wFrac);
    var gy = b.id === "ecover" ? B.eGroundY : B.groundY;
    return { x: cx - w / 2, y: gy - h, w: w, h: h, cx: cx, gy: gy };
  }
  /* Real segment collision against live barriers. Your own barricade is
     excluded for your arrows: you shoot from behind it, over it. */
  function barrierHit(x0, y0, x1, y1, includeOwn) {
    var best = null;
    (B.barriers || []).forEach(function (b) {
      if (b.hp <= 0 || (!includeOwn && b.id === "cover")) return;
      var r = barrierRect(b), t = segRectT(x0, y0, x1, y1, r);
      if (t != null && (!best || t < best.t)) best = { b: b, r: r, t: t, x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t };
    });
    return best;
  }
  function damageBarrier(b, dmg, x, y) {
    if (!b || b.hp <= 0) return false;
    b.hp = Math.max(0, b.hp - dmg);
    var broke = b.hp <= 0;
    popup(x, y - 16, broke ? b.name.toUpperCase() + " SHATTERED" : b.name.toUpperCase() + " -" + dmg, broke ? "#ffe6a0" : "#d8c7a8", 1.05);
    SFX.thunk(); B.shake = Math.max(B.shake, broke ? 9 : 4);
    var cols = b.kind === "wood" ? ["#b99a6b", "#7d5836"] : ["#9a8f96", "#5d5468"];
    for (var i = 0; i < (broke ? 18 : 7); i++) pushGib({ kind: "dust", x: x, y: y, vx: (Math.random() - 0.5) * 160, vy: -30 - Math.random() * 120, size: 2 + Math.random() * 3, age: 0, life: 0.7, bounces: 0, g: 420, col: cols[i % 2] });
    updateBattleHud();
    return broke;
  }
  function selectSpell(id) {
    if (!SPELLS[id] || B.state !== "aim" || !B.active || B.over || B.paused) return;
    S.spell = id; save();
    if (B.armedSpell === id) { B.armedSpell = null; SFX.ui(); popup(B.px, B.groundY - 1.3 * B.S, SPELLS[id].name.toUpperCase() + " DISARMED", "#d8c7a8", 0.9); }
    else if ((B.mana || 0) < SPELLS[id].cost) { SFX.deny(); popup(B.px, B.groundY - 1.3 * B.S, "NEED " + SPELLS[id].cost + " MANA", "#9fe1ff", 1.0); }
    else { B.armedSpell = id; SFX.feat(); popup(B.px, B.groundY - 1.3 * B.S, SPELLS[id].name.toUpperCase() + " ARMED", SPELLS[id].col, 1.0); }
    updateBattleHud();
  }
  function initBattleFields() {
    B.timers = []; B.arrows = []; B.tracers = []; B.gibs = []; B.splats = []; B.popups = []; B.enemyQueue = [];
    B.drag = null; B.braced = false; B.braceFactor = 0; B.windupT = 0; B.windupMax = 1.3; B.enemyHitsThisTurn = 0; B.shotsThisTurn = 0;
    B.turn = 1; B.finisherInfo = null; B.playerDown = false; B.surrenderResolved = false; B.lastHit = null; B.questChoice = null; B.enemyShotsFired = 0;
    B.mana = MANA_START; B.armedSpell = null; B.shield = false; B.manaHitThisTurn = false; B.barriers = []; B.enemyCast = null; B.enemyCastCd = 0;
    B.streak = 0; B.brainHist = { head:0, torso:0, legs:0, misses:0, parries:0, braces:0, volleys:0, coverBlocks:0, streak:0, turn:1, hpFrac:1 }; B.brain = enemyBrain(B.brainHist); B.brainSeen = {}; B.feintArmed = false; B.phase = 1; B.gusting = false; B.kitedThisTurn = false; B.closeBonusApplied = false; B.parried = false; B.parryReflected = false; B._parryShown = false; B.sway = { amp: 0, spd: 0.7, phase: 0 };
    B.stats = { shots: 0, hits: 0, headshots: 0, damage: 0, maxHit: 0 }; B.shake = 0; B.flash = 0; B.time = 0; B.boonsOpen = false;
    B.introShown = true;
  }
  function startBattleCore(cfg) {
    closeAllOverlays();
    B.id++; B.visible = true; B.active = true; B.paused = false; B.over = false;
    initBattleFields();
    B.mode = cfg.mode; B.node = cfg.node || null; B.quest = cfg.quest || null; B.pit = cfg.pit || null;
    B.chapter = cfg.chapter || 0; B.runBoons = cfg.runBoons || {};
    B.build = getBuild(B.runBoons);
    B.player = {
      hp: cfg.startHp != null ? clamp(cfg.startHp, 1, B.build.maxHp) : B.build.maxHp, maxHp: B.build.maxHp,
      armor: B.build.armor, dodge: B.build.dodge, reflect: B.build.reflect,
      reviveLeft: B.build.revive, extraLives: B.build.extraLives, burnImmune: B.build.burnImmune,
      enemyAccMod: B.build.enemyAccMod, bleed: 0, burn: null, shaken: false, firstShotUsed: false
    };
    B.enemy = makeEnemy(cfg.enemyDef, S.cycle, cfg.mode === "pit");
    B.range = B.enemy.range || 38; B.elev = B.enemy.elev || 0; B.terrain = B.enemy.terrain || "";
    B.buffFirstShot = S.cacheFirstShot || 0;
    if (S.cacheFirstShot || S.cacheWind) { /* consumed below after wind is set */ }
    B.combo = currentCombo(); B.profile = getShotProfile();
    B.wind = cfg.wind != null ? cfg.wind : makeWind(); B.windBase = B.wind;
    if (S.cacheWind) { B.wind *= 0.5; B.windBase = B.wind; }
    if (S.cacheFirstShot || S.cacheWind) { S.cacheFirstShot = 0; S.cacheWind = 0; save(); }
    B.bg = null; B.arenaKey = "";
    showScreen("battle");
    resizeFight(); layoutRange(); makeBarriers(); B.sway = makeSway();
    B.state = "aim"; B.shotsLeft = B.profile.shots;
    updateBattleHud();
  }
  function startStoryBattle(node) {
    if (!node) return;
    startBattleCore({ mode: "story", node: node, chapter: node.chapter, enemyDef: node.enemy, wind: windFor(node.id) });
    SFX.unlock(); SFX.draw();
  }
  function startQuestBattle(q) {
    if (!q) return;
    startBattleCore({ mode: "quest", quest: q, chapter: q.arena, enemyDef: q.enemy, wind: windFor(q.id) });
    SFX.unlock(); SFX.draw();
  }
  function startPitRun() { B.pit = { wave: 1, cleared: 0, boons: {}, hp: null }; startPitWave(B.pit, null); }
  function startPitWave(pit, keepHp) {
    B.pit = pit;
    var def = makePitDef(pit.wave);
    var arena = (pit.wave - 1) % 4;
    startBattleCore({ mode: "pit", pit: pit, chapter: arena, enemyDef: def, wind: makeWind(), runBoons: pit.boons, startHp: keepHp != null ? keepHp : null });
    SFX.unlock(); SFX.draw();
  }
  function after(sec, fn) { B.timers.push({ t: sec, fn: fn, id: B.id }); }
  function later(ms, fn) { var id = B.id; setTimeout(function () { if (B.id === id) fn(); }, ms); }
  function processTimers(dt) {
    if (!B.timers.length) return;
    var due = [];
    for (var i = 0; i < B.timers.length; i++) { B.timers[i].t -= dt; if (B.timers[i].t <= 0) due.push(B.timers[i]); }
    B.timers = B.timers.filter(function (t) { return t.t > 0; });
    for (var j = 0; j < due.length; j++) {
      if (B.id !== due[j].id || !B.active || B.over) continue;
      due[j].fn();
      if (!B.active || B.over) return;
    }
  }

  function ammoText() {
    if (!B.profile) return "";
    if (B.profile.fan) return "Fan · 3 arrows in one draw";
    if (B.profile.shots > 1) return "Arrows left this turn: " + Math.max(0, B.shotsLeft) + " / " + B.profile.shots;
    return B.shotsLeft > 0 ? "Arrow ready" : "Arrow loose";
  }
  function windText() {
    var rg = (B.range || 38) + " YD · " + rangeBand(B.range || 38) + " · ";
    if (!B.profile) return rg + "WIND · CALM";
    if (B.profile.ignoreWind >= 1) return rg + "WIND IGNORED";
    var w = B.wind, half = B.profile.ignoreWind >= 0.5;
    if (Math.abs(w) < 0.05) return rg + "WIND · CALM" + (half ? " (HALF)" : "");
    return rg + "WIND " + (w > 0 ? "→" : "←") + " " + Math.abs(w).toFixed(2) + (half ? " · HALF" : "") + (B.gusting ? " · GUSTING" : "");
  }
  function hintText() {
    if (!B.active && B.state !== "finisher" && B.state !== "result" && B.state !== "defeat") return "";
    switch (B.state) {
      case "aim": if (B.armedSpell) return SPELLS[B.armedSpell].name + " armed — " + SPELLS[B.armedSpell].desc + ". Arc over the barricades and ruined wall, or break them. Pull back to cancel: no mana spent.";
        return B.player.shaken ? "SHAKEN: your next arrow deals 25% less. Lead the moving target." : (B.range || 38) + " yards" + (B.elev > 0.3 ? ", shooting uphill" : "") + (B.gusting ? ", gusting wind" : "") + ". Drag to aim — arc over cover or break it; the zoom reads BLOCKED. Tap a spell to arm it.";
      case "flying": return "Arrow in the air…";
      case "windup": return B.braced ? (B.parried ? "Perfect parry. First arrow turned aside; the rest cut by 55%." : "Braced early. Incoming hits cut by 40%.") : (B.windupT <= (B.brain ? B.brain.parryWindow : PARRY_WINDOW) ? "NOW! Tap BRACE to PARRY." : "Incoming! Tap BRACE as the timer ends to parry.");
      case "enemyResolve": return "Hold fast…";
      case "finisher": return "The bow drinks deep.";
      case "wait": return "…";
      case "defeat": return "The bow falls silent.";
      default: return "";
    }
  }
  function setBarWidth(el, val, max) { if (el) el.style.width = clamp(max > 0 ? (val / max) * 100 : 0, 0, 100) + "%"; }
  function updateBattleHud() {
    if (!B.enemy || !B.player) return;
    var e = B.enemy, p = B.player;
    $("hEnemyName").textContent = e.name;
    $("hEnemyArmor").textContent = "ARMOR " + e.armor;
    setBarWidth($("hEnemyHp"), Math.max(0, e.hp), e.maxHp);
    $("hEnemyHpTxt").textContent = Math.max(0, Math.ceil(e.hp)) + " / " + e.maxHp;
    var es = []; if (isBossLike(e) && B.phase > 1) es.push("PHASE " + (B.phase === 2 ? "II" : "III")); if (e.behavior === "charger") es.push("CLOSING IN"); if (e.behavior === "kiter") es.push("FALLS BACK"); if (e.enraged) es.push("ENRAGED"); if (e.bleed > 0) es.push("BLEED " + e.bleed); if (e.burn && e.burn.turns > 0) es.push("BURN " + e.burn.dmg + "×" + e.burn.turns); if (e.stun > 0) es.push("ROOTED " + e.stun); if (isBossLike(e) && B.phase >= 2) es.push("CASTS BACK"); if (B.brain && B.brain.labels.length) es.push(B.brain.labels[B.brain.labels.length - 1]); if (!es.length) es.push(e.trait || "");
    $("hEnemyStatus").textContent = es.join(" · ");
    $("hYouArmor").textContent = "ARMOR " + p.armor;
    setBarWidth($("hYouHp"), Math.max(0, p.hp), p.maxHp);
    $("hYouHpTxt").textContent = Math.max(0, Math.ceil(p.hp)) + " / " + p.maxHp;
    var ys = []; if (p.bleed > 0) ys.push("BLEED " + p.bleed); if (p.burn && p.burn.turns > 0) ys.push((p.burnImmune ? "FIRE +" : "BURN ") + (p.burnImmune ? 4 : p.burn.dmg + "×" + p.burn.turns)); if (p.shaken) ys.push("SHAKEN"); if (B.shield) ys.push("AEGIS UP"); if (B.armedSpell) ys.push(SPELLS[B.armedSpell].name.toUpperCase() + " ARMED");
    if (!ys.length) ys.push(D.ARMORS[S.equip.armor].name);
    $("hYouStatus").textContent = ys.join(" · ");
    $("hTurn").textContent = "TURN " + B.turn;
    $("hWind").textContent = windText();
    $("hCombo").textContent = B.combo ? B.combo.name.toUpperCase() : "NO PERFECT PAIR";
    $("hCombo").style.color = B.combo ? "" : "#a99a94";
    $("hCombo").style.borderColor = B.combo ? "" : "#3e3146";
    $("hBowName").textContent = B.profile ? D.BOWS[S.equip.bow].name + (B.combo ? " · " + B.combo.name : "") : "";
    $("hAmmo").textContent = ammoText();
    var stEl = $("hStreak");
    if (stEl) { stEl.textContent = B.streak >= 2 ? "STREAK ×" + B.streak + " · NEXT +" + Math.min(42, B.streak * 6) + "% DMG" : ""; stEl.hidden = B.streak < 2; }
    $("hHint").textContent = hintText();
    var mb = $("manaBar"); if (mb) mb.style.width = clamp(B.mana || 0, 0, MANA_MAX) + "%";
    var mt = $("manaTxt"); if (mt) mt.textContent = "MANA " + Math.floor(B.mana || 0) + (B.armedSpell ? " · " + SPELLS[B.armedSpell].name.toUpperCase() : " · tap a spell");
    Array.prototype.forEach.call(document.querySelectorAll("[data-spell]"), function (sbtn) {
      var sp = SPELLS[sbtn.getAttribute("data-spell")]; if (!sp) return;
      sbtn.classList.toggle("armed", B.armedSpell === sp.id);
      sbtn.classList.toggle("cant", (B.mana || 0) < sp.cost && B.armedSpell !== sp.id);
      sbtn.disabled = B.state !== "aim" || !B.active || B.over;
      sbtn.setAttribute("aria-pressed", B.armedSpell === sp.id ? "true" : "false");
    });
    var btn = $("braceBtn"), live = B.state === "windup" && !B.braced && B.active && !B.over;
    var canParry = live && B.windupT <= (B.brain ? B.brain.parryWindow : PARRY_WINDOW);
    btn.disabled = !live;
    btn.classList.toggle("live", live);
    btn.classList.toggle("now", canParry);
    btn.classList.toggle("braced", B.state === "windup" && B.braced);
    btn.classList.toggle("parried", B.state === "windup" && B.braced && B.parried);
    btn.querySelector("span").textContent = B.state === "windup" && B.braced ? (B.parried ? "PARRIED" : "BRACED") : canParry ? "PARRY!" : "BRACE";
    $("braceTxt").textContent = B.state === "windup" ? (B.braced ? (B.parried ? "perfect parry · first arrow turned aside" : "early brace · hits cut 40%") : (canParry ? "tap now · perfect parry" : "tap near the end to parry")) : "wait for the draw";
    if (B.state !== "windup") btn.querySelector("i").style.transform = "scaleX(0)";
  }

  function popup(x, y, txt, col, life) {
    if (!txt) return;
    B.popups.push({ x: x, y: y, txt: String(txt), col: col || "#fff", age: 0, life: life || 1.0 });
    if (B.popups.length > 30) B.popups.shift();
  }
  function healPlayer(n) {
    var p = B.player; if (!p || p.hp <= 0 || n <= 0) return 0;
    var before = p.hp; p.hp = Math.min(p.maxHp, p.hp + n); return p.hp - before;
  }

  function beginPlayerTurn(fresh) {
    if (!B.active || B.over) return;
    if (!fresh) {
      if (tickPlayerDotsStart()) return;
    }
    B.drag = null; B.braced = false; B.braceFactor = 0; B.player.braced = false;
    if (!fresh) {
      B.wind = clamp((B.windBase || 0) + (Math.random() - 0.5) * 0.18, -0.75, 0.75);
      B.gusting = Math.random() < 0.28;
      if (B.gusting) B.wind = clamp(B.wind + (B.wind >= 0 ? 1 : -1) * (0.16 + Math.random() * 0.16), -0.85, 0.85);
      B.kitedThisTurn = false;
      if (B.enemy && B.enemy.behavior === "charger" && B.enemy.hp > 0) {
        setRange(B.range - 7, "CLOSING IN");
        if (B.range <= 24 && !B.closeBonusApplied) { B.closeBonusApplied = true; B.enemy.dmg += 1; popup(enemyX(), B.eGroundY - 1.45 * B.eS, "TOO CLOSE — ITS SHOTS HIT HARDER", "#ff9a6b", 1.3); }
      }
    }
    if (!fresh) gainMana(MANA_TURN); /* surviving to a new turn feeds the bow */
    B.shotsLeft = B.profile.shots; B.shotIndex = 0; B.shotsThisTurn = 0; B.manaHitThisTurn = false; B.state = "aim";
    updateBattleHud();
  }
  /* returns true when it ends the duel */
  function tickPlayerDotsStart() {
    var p = B.player;
    if (p.bleed > 0) {
      var d = p.bleed; popup(B.px, B.groundY - 1.05 * B.S, "-" + d + " BLEED", "#ff9a9a"); SFX.dot("bleed");
      if (hurtPlayer(d, "bleed")) return true;
      p.bleed = Math.max(0, p.bleed - 1);
    }
    if (p.burn && p.burn.turns > 0) {
      var bd = p.burn.dmg;
      if (p.burnImmune) { var gained = healPlayer(4); popup(B.px, B.groundY - 1.15 * B.S, "+" + gained + " EMBERWEAVE", "#b9e6a0"); SFX.heal(); }
      else { popup(B.px, B.groundY - 1.15 * B.S, "-" + bd + " BURN", "#ffb45e"); SFX.dot("burn"); if (hurtPlayer(bd, "burn")) return true; }
      p.burn.turns--; if (p.burn.turns <= 0) p.burn = null;
    }
    updateBattleHud(); return false;
  }
  /* returns true when the player is finally down */
  function hurtPlayer(amount, src) {
    var p = B.player; if (!p || B.over) return true;
    if (amount > 0 && B.streak > 0) { if (B.streak >= 2) popup(B.px, B.groundY - 1.36 * B.S, "STREAK LOST", "#ffb0b0", 0.85); B.streak = 0; }
    p.hp -= amount; B.shake = Math.max(B.shake, 8); B.flash = Math.max(B.flash, 0.28);
    addSplat(B.px + (Math.random() * 14 - 7), B.groundY + 2, 0.18, "#5e0c15");
    if (p.hp <= 0) {
      if (p.reviveLeft > 0) { p.reviveLeft--; p.hp = 1; popup(B.px, B.groundY - 1.2 * B.S, "THE GRAVE SPITS YOU BACK", "#dfe9ff", 1.9); B.shake = 13; SFX.finisher("storm"); }
      else if (p.extraLives > 0) { p.extraLives--; p.hp = 1; popup(B.px, B.groundY - 1.2 * B.S, "DEATH'S IOU PAID", "#ffe1a8", 1.9); B.shake = 13; SFX.feat(); }
      else { p.hp = 0; updateBattleHud(); beginDefeat(src || "arrow"); return true; }
    }
    updateBattleHud(); return false;
  }

  /* ---- enemy turn ---- */
  function startEnemyTurn() {
    if (!B.active || B.over) return;
    if (tickEnemyDots()) return;
    var e = B.enemy;
    if (e.stun > 0) {
      e.stun--; if (e.stun === 0) e.rootImmune = 1; /* v1.9: immune to root the turn after being rooted */
      popup(enemyX(), B.eGroundY - 1.12 * B.eS, "ROOTED — loses the shot", "#b9e6a0", 1.2); updateBattleHud();
      B.state = "wait"; updateBattleHud();
      after(0.85, function () { B.turn++; beginPlayerTurn(false); });
      return;
    }
    e.rootImmune = 0; refreshBrain(true); B.feintArmed = Math.random() < (B.brain ? B.brain.feintChance : 0); B.state = "windup"; B.windupMax = Math.max(0.95, 1.32 - Math.min(0.22, (B.turn - 1) * 0.012) - Math.min(0.08, (B.turn - 1) * 0.01)); B.windupT = B.windupMax; B.braced = false; B.braceFactor = 0; B.player.braced = false; B.parried = false; B.parryReflected = false; B._parryShown = false; B.shotsLeft = 0; B.drag = null;
    updateBattleHud(); SFX.enemyDraw();
  }
  function braceNow() {
    if (B.state !== "windup" || B.braced || !B.active || B.over || B.paused) return;
    B.braced = true; B.player.braced = true; B.parried = B.windupT <= (B.brain ? B.brain.parryWindow : PARRY_WINDOW); if (B.brainHist) { B.brainHist.braces++; if (B.parried) B.brainHist.parries++; refreshBrain(false); } B.braceFactor = B.parried ? 0.45 : 0.60;
    SFX.brace();
    if (B.parried) { SFX.feat(); B.flash = Math.max(B.flash, 0.45); B.shake = Math.max(B.shake, 5); popup(B.px, B.groundY - 1.22 * B.S, "PERFECT PARRY", "#ffe6a0", 1.2); }
    else popup(B.px, B.groundY - 1.2 * B.S, "BRACED EARLY −40%", "#d8c7a8", 1.0);
    updateBattleHud();
  }
  /* returns true if battle state changed by death or surrender */
  function tickEnemyDots() {
    var e = B.enemy; if (e.hp <= 0) return false;
    var total = 0, last = null;
    if (e.bleed > 0) {
      var d = e.bleed * 3; e.hp = Math.max(0, e.hp - d); total += d; last = "bleed";
      popup(enemyX(), B.eGroundY - 1.06 * B.eS, "-" + d + " BLEED", "#ff9a9a"); SFX.dot("bleed");
      e.bleed = Math.max(0, e.bleed - 1);
    }
    if (e.burn && e.burn.turns > 0) {
      var bd = e.burn.dmg; e.hp = Math.max(0, e.hp - bd); total += bd; last = "burn";
      popup(enemyX(), B.eGroundY - 1.2 * B.eS, "-" + bd + " BURN", "#ffb45e", 1.05); SFX.dot("burn");
      e.burn.turns--; if (e.burn.turns <= 0) e.burn = null;
    }
    if (total <= 0) return false;
    B.lastHit = { zone: "dot", dot: last, tags: last === "burn" ? { fire: true } : { bleed: true }, bowId: S.equip.bow, arrowId: S.equip.arrow };
    updateBattleHud();
    if (e.surrender && !B.surrenderResolved && e.hp <= e.maxHp * e.surrender) { e.hp = 1; updateBattleHud(); triggerSurrender(); return true; }
    if (e.hp <= 0) { beginFinisher(B.lastHit); return true; }
    checkBossPhase(); checkEnrage();
    return false;
  }
  function fireEnemyVolley() {
    if (!B.active || B.over) return;
    var e = B.enemy, p = B.player, q = [];
    /* v1.7: bosses/mini-bosses cast back from Phase II, every third
       volley: Ember burns on hit, Frostbind shakes, Stormcall is
       surer and harder. A perfect parry still beats all of it. */
    B.enemyCast = null;
    if (isBossLike(e) && B.phase >= 2) {
      if ((B.enemyCastCd || 0) <= 0) {
        B.enemyCast = ["ember", "frost", "storm"][(B.turn || 1) % 3];
        B.enemyCastCd = 2;
        popup(enemyX(), B.eGroundY - 1.32 * B.eS, "IT CASTS — " + SPELLS[B.enemyCast].name.toUpperCase(), SPELLS[B.enemyCast].col, 1.3);
        SFX.enrage();
      } else B.enemyCastCd--;
    }
    var cast = B.enemyCast;
    var brain = refreshBrain(true);
    if (B.brainHist) B.brainHist.volleys++;
    for (var i = 0; i < e.volley; i++) {
      var evaded = Math.random() < p.dodge;
      var acc = e.acc + brain.accMod + (p.enemyAccMod || 0) + rangePhysics(B.range).enemyAccMod + (cast === "storm" ? 0.08 : 0);
      var hit = !evaded && Math.random() < clamp(acc, 0.15, 0.96);
      var zone = "torso";
      if (hit) { var r = Math.random(), zw = brain.zoneWeights; zone = r < zw.head ? "head" : r < zw.head + zw.torso ? "torso" : "legs"; }
      var foe = { dmg: e.dmg + brain.dmgMod + (cast === "storm" ? 2 : 0) };
      var res = calcIncoming(foe, p, zone, B.braced ? (B.braceFactor || 0.45) : false, hit, evaded, B.parried && i === 0); /* v1.9: parry turns the first arrow only; the rest land at braceFactor 0.45 */
      res.cast = cast;
      if (res.hit && !res.parried) {
        /* Your barricade is real cover: low shots thud into the wood. */
        var cover = (B.barriers || []).filter(function (b) { return b.id === "cover" && b.hp > 0; })[0];
        if (cover && Math.random() < coverBlockChance(zone) * (1 - brain.coverTargetChance)) /* v1.9: aiming around cover lowers the block chance */ { res.blocked = cover.id; res.dmg = 0; if (B.brainHist) B.brainHist.coverBlocks++; }
        else if (B.shield) res.dmg = Math.max(1, Math.ceil(res.dmg * 0.5));
      }
      q.push(res);
    }
    if (B.shield) { var aegisHeld = q.some(function (r) { return r.hit && !r.parried && !r.blocked; }); B.shield = false; /* v1.9: shield expires after one volley, hit or not */ popup(B.px, B.groundY - 1.3 * B.S, aegisHeld ? "AEGIS BLOOM HOLDS" : "AEGIS BLOOM FADES", "#b9e38c", 1.1); }
    B.enemyQueue = q; B.state = "enemyResolve"; B.enemyHitsThisTurn = 0; updateBattleHud(); SFX.enemyShoot();
    processEnemyShot();
  }
  function spawnEnemyTracer(res) {
    var S0 = B.S, x0 = enemyX() - 0.3 * B.eS, y0 = B.eGroundY - 0.6 * B.eS, x1 = B.px + 0.05 * S0, y1;
    if (!res.hit || res.evaded) { x1 = B.px - (res.evaded ? 0.4 : 0.18) * S0 - Math.random() * 18; y1 = B.groundY - (res.evaded ? 0.95 : 0.35) * S0 + Math.random() * 10; }
    else y1 = B.groundY - (res.zone === "head" ? 0.86 : res.zone === "torso" ? 0.52 : 0.16) * S0;
    if (res.blocked) { var bb = (B.barriers || []).filter(function (b) { return b.id === res.blocked; })[0]; if (bb) { var br = barrierRect(bb); x1 = br.cx + br.w / 2; y1 = br.y + br.h * 0.45; } }
    B.tracers.push({ x0: x0, y0: y0, x1: x1, y1: y1, t: 0, dur: 0.22 / rangePhysics(B.range).speedScale, miss: !res.hit || res.evaded, col: res.cast ? SPELLS[res.cast].col : res.hit ? "#ffd59a" : "#cfc3b6" });
  }
  function processEnemyShot() {
    if (!B.active || B.over) return;
    if (!B.enemyQueue.length) { finishEnemyTurn(); return; }
    var res = B.enemyQueue.shift(), e = B.enemy, p = B.player, S0 = B.S, SX = B.px, SY = B.groundY;
    spawnEnemyTracer(res); B.enemyShotsFired = (B.enemyShotsFired || 0) + 1;
    if (res.blocked) {
      var bb2 = (B.barriers || []).filter(function (b) { return b.id === res.blocked; })[0];
      if (bb2) { var br2 = barrierRect(bb2); damageBarrier(bb2, Math.max(5, Math.round(e.dmg * 1.4)), br2.cx + br2.w / 2, br2.y + br2.h * 0.45); }
      gainMana(MANA_BLOCK);
      popup(SX, SY - 1.08 * S0, "BLOCKED BY YOUR BARRICADE", "#d8c7a8", 1.0);
    } else if (res.parried) {
      popup(SX, SY - 1.08 * S0, "PARRIED", "#ffe6a0", 1.0); SFX.brace();
      if (!B.parryReflected && e.hp > 0) {
        B.parryReflected = true;
        var rf = 3; /* v1.9: parry reflect capped at 3 flat */
        e.hp = Math.max(0, e.hp - rf);
        popup(enemyX(), B.eGroundY - 1.05 * B.eS, "-" + rf + " PARRY", "#ffe6a0", 1.15); SFX.hit("torso", false); updateBattleHud();
        if (e.surrender && !B.surrenderResolved && e.hp <= e.maxHp * e.surrender) { e.hp = 1; updateBattleHud(); triggerSurrender(); return; }
        if (e.hp <= 0) { beginFinisher({ zone: "parry", tags: { thorn: true }, bowId: S.equip.bow, arrowId: S.equip.arrow }); return; }
        checkBossPhase(); checkEnrage();
      }
    } else if (res.evaded) {
      popup(SX, SY - 1.08 * S0, "EVADED", "#9fe1ff", 1.0); SFX.evade();
    } else if (!res.hit) {
      popup(SX, SY - 1.02 * S0, "MISS", "#d4c7b8", 0.9); SFX.thud(); addSplat(B.px - 0.2 * S0 - Math.random() * 12, SY + 2, 0.12, "#251c22");
    } else {
      SFX.hurt(); B.flash = Math.max(B.flash, 0.32); B.shake = Math.max(B.shake, 8);
      popup(SX, SY - 1.04 * S0, "-" + res.dmg + (res.braced ? " BRACED" : ""), res.braced ? "#b9e6a0" : "#ff9d9d", 1.05);
      if (p.shaken) { /* still shaken */ }
      B.enemyHitsThisTurn++;
      var dead = hurtPlayer(res.dmg, "arrow");
      if (dead) return;
      if (res.cast === "frost" || (e.stunChance > 0 && Math.random() < e.stunChance)) { p.shaken = true; popup(SX, SY - 1.28 * S0, (res.cast === "frost" ? "FROSTBIND — SHAKEN, next arrow −25%" : "SHAKEN — next arrow −25%"), "#ffd38a", 1.25); }
      if (p.reflect > 0 && e.hp > 0) {
        e.hp = Math.max(0, e.hp - p.reflect);
        popup(enemyX(), B.eGroundY - 1.05 * B.eS, "-" + p.reflect + " THORNS", "#b9e38c", 1.05); SFX.hit("torso", false); updateBattleHud();
        if (e.surrender && !B.surrenderResolved && e.hp <= e.maxHp * e.surrender) { e.hp = 1; updateBattleHud(); triggerSurrender(); return; }
        if (e.hp <= 0) { beginFinisher({ zone: "reflect", tags: { thorn: true }, bowId: S.equip.bow, arrowId: S.equip.arrow }); return; }
        checkBossPhase(); checkEnrage();
      }
    }
    updateBattleHud();
    after(0.22 / rangePhysics(B.range).speedScale + 0.1, processEnemyShot);
  }
  function finishEnemyTurn() {
    if (!B.active || B.over) return;
    var e = B.enemy, p = B.player;
    if (B.enemyHitsThisTurn > 0) {
      if (B.enemyCast === "ember" && !p.burnImmune) { p.burn = p.burn ? { turns: Math.max(p.burn.turns, 2), dmg: Math.max(p.burn.dmg, 3) } : { turns: 2, dmg: 3 }; popup(B.px, B.groundY - 1.42 * B.S, "EMBER ARC BURNS YOU", "#ff8a3a", 1.1); }
      if (e.bleed > 0) { p.bleed += e.bleed; popup(B.px, B.groundY - 1.3 * B.S, "+" + e.bleed + " BLEED", "#ff9a9a", 0.95); }
      if (e.burn) {
        if (p.burnImmune) popup(B.px, B.groundY - 1.32 * B.S, "EMBERWEAVE DRINKS THE FLAME", "#b9e6a0", 1.1);
        else p.burn = p.burn ? { turns: Math.max(p.burn.turns, e.burn.turns), dmg: Math.max(p.burn.dmg, e.burn.dmg) } : { turns: e.burn.turns, dmg: e.burn.dmg };
      }
    }
    B.enemyHitsThisTurn = 0; updateBattleHud();
    if (!B.active || B.over) return;
    B.state = "wait"; updateBattleHud();
    after(0.4, function () { B.turn++; beginPlayerTurn(false); });
  }

  /* ============================================================
     BATTLE: firing, arrows, hits
     ============================================================ */
  function launchOrigin() { return { x: B.px + 0.28 * B.S, y: B.groundY - 0.6 * B.S }; }
  function aimFromDrag(d) {
    if (!d) return null;
    /* v1.4.2 finer thumb control: a longer, slower drag for the same
       change in angle/power, so small thumb movements stop throwing
       the shot across the field. Full draw is still reachable. */
    var dx = Math.max(10, (d.x - d.sx) * 0.82), dy = clamp(d.y - d.sy, -190, 130) * (0.52 + 0.20 * (B.camZoom || 0.6));
    var len = Math.sqrt(dx * dx + dy * dy), power = clamp(len / 118, 0.16, 1);
    var speed = (400 + 380 * power) * (B.profile.speed || 1) * rangePhysics(B.range).speedScale;
    /* Steady for the first breath of the draw, then a gentler tremor. */
    var hold = clamp((((window.performance ? performance.now() : Date.now()) - (d.t0 || 0)) - 1200) / 3800, 0, 1);
    var sway = Math.sin(B.time * 5.1) * 0.016 * hold, ca = Math.cos(sway), sa = Math.sin(sway);
    var ux = dx / len, uy = dy / len;
    return { vx: (ux * ca - uy * sa) * speed, vy: (ux * sa + uy * ca) * speed, power: power, dx: dx, dy: dy, len: len, sway: sway };
  }
  function assistedCross(yAt) {
    var zone = zoneAt(B.enemy, yAt, B.eS, B.eGroundY, B.hitPad || 0);
    if (zone) return { zone: zone, y: yAt, assist: false };
    var assist = aimAssistPx(B.range), top = B.eGroundY - 0.98 * B.eS - (B.hitPad || 0) * 0.45, feet = B.eGroundY + 3 + (B.hitPad || 0);
    if (yAt >= top - assist * 0.5 && yAt < top) return { zone: "head", y: top + 2, assist: true };
    if (yAt > feet && yAt <= feet + assist) return { zone: "legs", y: B.eGroundY - 2, assist: true };
    return { zone: null, y: yAt, assist: false };
  }
  function traceShot(vx, vy, maxTime) {
    var o = launchOrigin(), x = o.x, y = o.y, dt = 0.006, pts = [], cross = null;
    var ph = rangePhysics(B.range), ax = B.wind * ph.windAccel * (1 - (B.profile.ignoreWind || 0)), crossX = enemyX() - 0.16 * B.eS;
    var steps = Math.ceil(maxTime / dt);
    for (var i = 0; i < steps; i++) {
      var px = x, py = y;
      vx += ax * dt; vy += ph.gravity * dt; x += vx * dt; y += vy * dt;
      var done = false;
      var bh = barrierHit(px, py, x, y, false);
      if (bh) { cross = { x: bh.x, y: bh.y, zone: null, blocked: bh.b.id, barrierName: bh.b.name }; done = true; }
      else if (!cross && px < crossX && x >= crossX) {
        var frac = (crossX - px) / ((x - px) || 1), yAt = py + (y - py) * frac;
        var ac = assistedCross(yAt);
        cross = { x: crossX, y: ac.y, zone: ac.zone, assist: ac.assist };
        done = true;
      }
      if (i % 5 === 0) pts.push({ x: x, y: y });
      if (done || y >= B.groundY + 2 || x > B.W + 40 || y < -240) break;
    }
    return { points: pts, cross: cross, end: { x: x, y: y } };
  }
  function fireFromDrag() {
    if (B.state !== "aim" || B.over || !B.active) return;
    var d = B.drag; B.drag = null; if (!d) return;
    var rawx = d.x - d.sx, rawy = d.y - d.sy; if (Math.sqrt(rawx * rawx + rawy * rawy) < 22) return; /* pulled back: shot cancelled, no arrow and no mana spent */
    var aim = aimFromDrag(d); if (!aim) return;
    var speed = Math.sqrt(aim.vx * aim.vx + aim.vy * aim.vy), baseAng = Math.atan2(aim.vy, aim.vx);
    var origin = launchOrigin(), count = B.profile.fan || 1, angs = count === 3 ? [-0.075, 0, 0.075] : [0];
    var shaken = B.player.shaken; B.player.shaken = false;
    /* v1.7: mana is spent only now, on the loose, and the spell rides
       the next arrow only (first of a fan / first of a multi-shot). */
    var spell = null;
    if (B.armedSpell && (B.mana || 0) >= SPELLS[B.armedSpell].cost) {
      spell = B.armedSpell; B.mana -= SPELLS[spell].cost; B.armedSpell = null;
      popup(origin.x, origin.y - 0.55 * B.S, SPELLS[spell].name.toUpperCase(), SPELLS[spell].col, 1.15); SFX.feat();
      if (spell === "aegis") { B.shield = true; popup(B.px, B.groundY - 1.25 * B.S, "AEGIS UP — land the arrow to heal", "#b9e38c", 1.2); SFX.heal(); } /* v1.9: heal lands with the arrow, not on loose */
    } else if (B.armedSpell) B.armedSpell = null;
    for (var i = 0; i < count; i++) {
      var ang = baseAng + angs[i];
      var baseScale = count > 1 ? 0.6 : (B.profile.shots > 1 && B.shotIndex > 0 ? 0.7 : 1);
      B.arrows.push({ owner: "player", x: origin.x + i * 1.5, y: origin.y + (i - 1) * 1.2, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, delay: i * 0.038, t: 0, rot: ang, resolved: false, dead: false, index: i, shaken: shaken, baseScale: baseScale, spell: i === 0 ? spell : null, dmgScale: baseScale * (i === 0 ? spellScale(spell) : 1) });
    }
    B.stats.shots += count; B.shotsLeft = Math.max(0, B.shotsLeft - 1); B.shotIndex++; B.shotsThisTurn++; B.state = "flying"; B.shake = Math.max(B.shake, 2);
    SFX.shoot(S.equip.bow); updateBattleHud();
  }
  function onPlayerArrowsDone() {
    if (B.state !== "flying") return;
    if (B.shotsLeft > 0) { B.state = "aim"; updateBattleHud(); }
    else { B.state = "wait"; updateBattleHud(); after(0.3, startEnemyTurn); }
  }
  function handleMiss(a) {
    if (B.brainHist) { B.brainHist.misses++; refreshBrain(true); }
    gainMana(MANA_MISS);
    if (B.streak > 0) { if (B.streak >= 2) popup(clamp(a.x, 40, B.W - 40), Math.min(a.y, B.groundY - 40) - 12, "STREAK LOST", "#ffb0b0", 0.95); B.streak = 0; updateBattleHud(); }
    var x = clamp(a.x, 26, B.W - 26), y = Math.min(a.y, B.groundY - 6);
    if (a.x > B.W - 12) { x = B.W - 34; y = B.groundY - 34; } else if (a.x < 12) { x = 34; y = B.groundY - 24; }
    if (y >= B.groundY - 4 || a.x > B.W) { y = B.groundY - 4; addSplat(x, B.groundY + 2, 0.09, "#1d161c"); }
    SFX.thud();
    if (B.gibs.length < 200) for (var i = 0; i < 3; i++) B.gibs.push({ kind: "dust", x: x, y: B.groundY, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 30, rot: 0, vr: 0, size: 2 + Math.random() * 2, age: 0, life: 0.45, bounces: 0, g: 160, col: "#b9aa99" });
    popup(x, y - 12 - (a.index || 0) * 10, "MISS", "#d4c8bb", 0.85);
  }
  function updateArrows(dt) {
    if (!B.arrows.length || B.state !== "flying") return;
    var steps = Math.max(1, Math.ceil(dt / 0.004)), h = dt / steps;
    for (var s = 0; s < steps && B.state === "flying"; s++) {
      var list = B.arrows;
      for (var i = 0; i < list.length; i++) {
        var a = list[i]; if (a.dead) continue;
        if (a.delay > 0) { a.delay -= h; continue; }
        var prevX = a.x, prevY = a.y;
        a.t += h; var ph2 = rangePhysics(B.range); a.vx += B.wind * ph2.windAccel * (1 - (B.profile.ignoreWind || 0)) * h; a.vy += ph2.gravity * h; a.x += a.vx * h; a.y += a.vy * h; a.rot = Math.atan2(a.vy, a.vx);
        if (!a.resolved) {
          var bh2 = barrierHit(prevX, prevY, a.x, a.y, false);
          if (bh2) {
            a.resolved = true; a.dead = true;
            var broke = damageBarrier(bh2.b, barrierDamage(B.profile.dmg * (a.baseScale || 1), a.spell), bh2.x, bh2.y);
            gainMana(MANA_BARRIER + (broke ? MANA_SHATTER : 0));
            if (B.streak > 0) { if (B.streak >= 2) popup(B.px, B.groundY - 1.36 * B.S, "STREAK LOST", "#ffb0b0", 0.85); B.streak = 0; }
            updateBattleHud();
            if (B.state !== "flying") break;
            continue;
          }
          var crossX = enemyX() - 0.16 * B.eS;
          if (prevX < crossX && a.x >= crossX) {
            var frac = (crossX - prevX) / ((a.x - prevX) || 1), yAt = prevY + (a.y - prevY) * frac;
            var ac2 = assistedCross(yAt), zone = ac2.zone; yAt = ac2.y;
            if (zone && B.enemy.hp > 0) {
              a.resolved = true; a.dead = true;
              resolvePlayerHit(zone, yAt, a);
              if (B.state !== "flying") break;
            }
          }
        }
        if (!a.dead && !a.resolved && B.elev > 0.3 && a.x > enemyX() - 0.55 * B.eS && a.x < enemyX() + 0.55 * B.eS && prevY < B.eGroundY + 2 && a.y >= B.eGroundY + 2) {
          a.dead = true; a.resolved = true; handleMiss(a); popup(a.x, B.eGroundY - 18, "INTO THE LEDGE", "#d8c7a8", 0.9);
        }
        if (!a.dead && (a.y >= B.groundY + 2 || a.x > B.W + 90 || a.y < -230 || a.x < -80)) {
          a.dead = true;
          if (!a.resolved) { a.resolved = true; handleMiss(a); }
        }
      }
      B.arrows = B.arrows.filter(function (x) { return !x.dead; });
      if (B.state !== "flying") break;
    }
    if (B.state === "flying" && B.arrows.length === 0) onPlayerArrowsDone();
  }
  function addSplat(x, y, r, col) {
    B.splats.push({ x: x, y: y, r: r || 0.2, age: 0, life: 14, col: col || "#6d0f18", seed: Math.random() * 6.28 });
    if (B.splats.length > 28) B.splats.shift();
  }
  function pushGib(o) { if (B.gibs.length < 340) B.gibs.push(o); }
  function spawnHitBlood(zone, y, dmg, crit) {
    if (!S.gore) {
      for (var d = 0; d < 4; d++) pushGib({ kind: "dust", x: enemyX() - 0.15 * B.eS, y: y, vx: (Math.random() - 0.3) * 90, vy: -20 - Math.random() * 40, size: 2 + Math.random() * 2, age: 0, life: 0.45, bounces: 0, g: 120, col: "#c9b9a6" });
      return;
    }
    var hx = enemyX() - 0.14 * B.eS, hy = y, n = crit ? 15 : 9;
    for (var i = 0; i < n; i++) {
      pushGib({ kind: "blood", x: hx + (Math.random() - 0.5) * 8, y: hy + (Math.random() - 0.5) * 12, vx: (Math.random() - 0.25) * 190, vy: -50 - Math.random() * 210, size: 1.6 + Math.random() * 2.6, age: 0, life: 0.7 + Math.random() * 0.7, bounces: 0, g: 900, col: Math.random() < 0.5 ? "#b31622" : "#7c0c18" });
    }
    if (crit) for (var b = 0; b < 2; b++) pushGib({ kind: "bone", x: hx, y: hy, vx: 40 + Math.random() * 100, vy: -120 - Math.random() * 100, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, size: 5 + Math.random() * 4, age: 0, life: 2.4, bounces: 0, g: 850, col: "#e9dfc8" });
  }
  function checkEnrage() {
    var e = B.enemy, en = e.enrage;
    if (!en || e.enraged || e.hp <= 0 || e.hp > e.maxHp * en.at) return;
    e.enraged = true;
    if (en.dmg) e.dmg += en.dmg; if (en.volley) e.volley = en.volley; if (en.armor) e.armor = Math.max(0, e.armor + en.armor); if (en.acc) e.acc += en.acc;
    popup(enemyX(), B.eGroundY - 1.32 * B.eS, en.text || "ENRAGED", "#ffcb6b", 1.9);
    B.shake = Math.max(B.shake, 11); B.flash = Math.max(B.flash, 0.4); SFX.enrage(); updateBattleHud();
  }
  function resolvePlayerHit(zone, y, arrow) {
    var e = B.enemy, p = B.player, pr = B.profile;
    if (B.brainHist && B.brainHist[zone] != null) B.brainHist[zone]++;
    var brainNow = refreshBrain(true);
    var dodgeChance = ((e.dodge || 0) + brainNow.dodgeMod + (zone === "head" ? brainNow.headGuard : zone === "torso" ? brainNow.torsoGuard : 0)) * (zone === "head" && !brainNow.headGuard ? 0.5 : 1) * (arrow && arrow.spell === "storm" ? 0.5 : 1);
    if (dodgeChance > 0 && Math.random() < dodgeChance) {
      popup(enemyX(), B.eGroundY - 1.08 * B.eS, "EVADED", "#9fe1ff", 1.0); SFX.evade();
      if (B.streak > 0) { if (B.streak >= 2) popup(B.px, B.groundY - 1.36 * B.S, "STREAK LOST", "#ffb0b0", 0.85); B.streak = 0; }
      var etags = tagsFromProfile(pr); if (arrow && arrow.spell === "ember") etags.fire = true; if (arrow && arrow.spell === "storm") etags.storm = true;
      B.lastHit = { zone: zone, evaded: true, tags: etags, bowId: S.equip.bow, arrowId: S.equip.arrow };
      updateBattleHud(); return;
    }
    var first = !p.firstShotUsed; p.firstShotUsed = true;
    var target = { armor: e.armor, stunned: e.stun > 0, ailing: e.bleed > 0 || !!(e.burn && e.burn.turns > 0) };
    var res = calcShotDamage(pr, target, zone, { firstShot: first, shaken: !!(arrow && arrow.shaken), dmgScale: arrow && arrow.dmgScale, roll: Math.random() });
    var streakBonus = Math.min(0.42, Math.max(0, B.streak || 0) * 0.06);
    var longBonus = rangePhysics(B.range).dmgBonus;
    var dmg = Math.max(1, Math.round(res.dmg * (1 + streakBonus + longBonus)));
    if (first && B.buffFirstShot) { dmg += B.buffFirstShot; popup(B.px, B.groundY - 1.32 * B.S, "FLETCHER'S CACHE +" + B.buffFirstShot, "#ffe6a0", 1.1); B.buffFirstShot = 0; }
    if (pr.leech > 0) { var h = healPlayer(Math.max(1, Math.round(dmg * pr.leech))); if (h > 0) popup(B.px, B.groundY - 1.18 * B.S, "+" + h, "#b9e6a0", 0.85); }
    if (zone === "head" && pr.healOnHead > 0) { var h2 = healPlayer(pr.healOnHead); if (h2 > 0) popup(B.px, B.groundY - 1.3 * B.S, "+" + h2 + " KNUCKLEBONE", "#b9e6a0", 0.9); }
    if (!B.manaHitThisTurn) { B.manaHitThisTurn = true; gainMana(MANA_HIT); } /* v1.9: hit mana once per turn, not per arrow */
    if (arrow && arrow.spell === "aegis") { var ah = healPlayer(12); if (ah > 0) popup(B.px, B.groundY - 1.25 * B.S, "+" + ah + " AEGIS BLOOM", "#b9e38c", 1.1); }
    e.hp = Math.max(0, e.hp - dmg);
    B.stats.hits++; if (zone === "head") B.stats.headshots++; B.stats.damage += dmg; B.stats.maxHit = Math.max(B.stats.maxHit, dmg);
    B.streak = (B.streak || 0) + 1; if (B.sway) B.sway.phase += 1.7 + Math.random() * 2.2; refreshBrain(true);
    if (B.streak === 3 || B.streak === 6 || B.streak === 10) { popup(B.px, B.groundY - 1.44 * B.S, B.streak === 3 ? "BLOODRUSH ×3" : B.streak === 6 ? "RED HOUR ×6" : "DEATHWISH ×10", "#ffe6a0", 1.25); SFX.feat(); }
    B.shake = Math.max(B.shake, zone === "head" ? 11 : 7);
    var htags = tagsFromProfile(pr); if (arrow && arrow.spell === "ember") htags.fire = true; if (arrow && arrow.spell === "storm") htags.storm = true;
    B.lastHit = { zone: zone, tags: htags, bowId: S.equip.bow, arrowId: S.equip.arrow };
    var yLabel = B.eGroundY - (zone === "head" ? 1.13 : zone === "torso" ? 0.82 : 0.36) * B.eS;
    var label = (longBonus >= 0.1 ? "LONG SHOT " : "") + (zone === "head" ? "HEADSHOT " : res.crit ? "CRIT " : zone === "legs" ? "GRAZE " : "");
    popup(enemyX() - 4, yLabel, label + "-" + dmg, res.head ? "#ffd27a" : res.crit ? "#ffe6a8" : "#fff0e0", 1.15);
    spawnHitBlood(zone, y, dmg, res.crit || res.head);
    SFX.hit(zone, res.crit || res.head);
    updateBattleHud();
    if (e.surrender && !B.surrenderResolved && e.hp <= e.maxHp * e.surrender) { e.hp = 1; updateBattleHud(); triggerSurrender(); return; }
    if (e.hp <= 0) { beginFinisher(B.lastHit); return; }
    if (pr.bleed > 0) { e.bleed = Math.max(e.bleed, pr.bleed); popup(enemyX() - 0.08 * B.eS, B.eGroundY - 1.3 * B.eS, "BLEED " + e.bleed, "#ff9a9a", 0.95); } /* v1.9: bleed refreshes, never stacks */
    if (pr.burn) { e.burn = mergeBurn(e.burn, pr.burn); popup(enemyX() + 0.06 * B.eS, B.eGroundY - 1.4 * B.eS, "+" + pr.burn.dmg + " BURN", "#ffb45e", 1.0); }
    if (arrow && arrow.spell === "ember") { e.burn = mergeBurn(e.burn, { dmg: 4, turns: 2 }); popup(enemyX(), B.eGroundY - 1.5 * B.eS, "EMBER ARC BURNS", "#ff8a3a", 1.05); }
    if (arrow && arrow.spell === "frost" && !e.rootImmune && Math.random() < 0.65) { e.stun = Math.max(e.stun, 1); popup(enemyX(), B.eGroundY - 1.5 * B.eS, "FROSTBIND — ROOTED", "#9fe1ff", 1.2); }
    else if (arrow && arrow.spell === "frost") popup(enemyX(), B.eGroundY - 1.5 * B.eS, "FROSTBIND SLIPS", "#9fe1ff", 0.95);
    var stunChance = e.rootImmune ? 0 : (pr.rootOnHit ? 0.5 : (pr.stunChance || 0)); /* v1.9: Meat Hook roots on half its hits; no root chains */
    if (stunChance > 0 && Math.random() < stunChance) {
      var turns = pr.rootOnHit || pr.stunTurns || 1; e.stun = Math.max(e.stun, turns);
      popup(enemyX(), B.eGroundY - 1.1 * B.eS, turns > 1 ? "ROOTED " + turns + " TURNS" : "ROOTED", "#b9e6a0", 1.15);
    }
    if (e.behavior === "kiter" && !B.kitedThisTurn && e.hp > 0) { B.kitedThisTurn = true; setRange(B.range + 5, "FALLS BACK"); }
    checkBossPhase(); checkEnrage(); updateBattleHud();
  }

  /* ============================================================
     FINISHERS AND GORE
     ============================================================ */
  function finisherFor(info, enemy) {
    var t = info.tags || {}, zone = info.zone, title, kind;
    if (zone === "dot" && info.dot === "burn") return { title: "ASHEN HOWL", kind: "burn", sub: "The bow eats the name: " + enemy.name + "." };
    if (zone === "dot" && info.dot === "bleed") return { title: "BLED DRY", kind: "bleed", sub: "The bow eats the name: " + enemy.name + "." };
    if (zone === "reflect") { title = "THORNED TO DEATH"; kind = "reflect"; }
    else if (zone === "legs") { title = t.bleed ? "HAMSTRUNG AND HOWLING" : "FOLDED LIKE PAPER"; kind = t.bleed ? "bleed" : "legs"; }
    else if (zone === "head") {
      if (t.storm) { title = "THUNDERSTRUCK"; kind = "storm"; }
      else if (t.thorn) { title = "CROWN OF THORNS"; kind = "thorn"; }
      else if (t.fire) { title = "CREMATED CROWN"; kind = "fire"; }
      else if (t.bleed) { title = "EYE SOCKET HARVEST"; kind = "skull"; }
      else if (t.heavy) { title = "HEAD NAILED TO THE GATE"; kind = "heavy"; }
      else { title = "SKULLSPLIT"; kind = "skull"; }
    } else {
      if (t.fire) { title = "BONFIRE OF RIBS"; kind = "fire"; }
      else if (t.storm) { title = "RIBLIGHTER"; kind = "storm"; }
      else if (t.thorn) { title = "HEART GARDEN"; kind = "thorn"; }
      else if (t.heavy) { title = "PINNED TO THE MAKER"; kind = "heavy"; }
      else if (t.bleed) { title = "RIBS OPENED LIKE A BOOK"; kind = "bleed"; }
      else { title = "HEART HARVEST"; kind = "heart"; }
    }
    var nm = enemy.name;
    if (enemy.name === "Saint Orrin the Unbroken") nm = "Corvane";
    return { title: title, kind: kind, sub: "The bow eats the name: " + nm + "." };
  }
  function gib(o) {
    o.age = 0; o.bounces = 0; o.g = o.g == null ? 820 : o.g; o.rot = o.rot || 0; o.vr = o.vr || 0; o.kind = o.kind || "gib"; pushGib(o);
  }
  function spawnGore(fin, e) {
    var S0 = B.eS || B.S, x = e.x, f = e.feetY || B.eGroundY || B.groundY, kind = fin.kind, hx = x - 0.08 * S0, hy = f - 0.86 * S0, tx = x - 0.04 * S0, ty = f - 0.54 * S0;
    var i, a, sp;
    addSplat(x, f + 3, 0.55, "#6f0e18"); addSplat(x - 0.32 * S0, f + 4, 0.3, "#5a0b14"); addSplat(x + 0.34 * S0, f + 5, 0.25, "#7a101b");
    if (!S.gore) {
      for (i = 0; i < 22; i++) { a = Math.random() * 6.28; sp = 20 + Math.random() * 80; gib({ kind: i % 3 ? "ash" : "ember", x: x, y: f - 0.5 * S0, vx: Math.cos(a) * sp, vy: -40 - Math.random() * 110, size: 2 + Math.random() * 3, age: 0, life: 1.4 + Math.random() * 1.4, g: i % 3 ? -18 : 20, col: i % 3 ? "#8c8380" : "#ffb14e" }); }
      return;
    }
    function blood(n, speed, up, cols) {
      for (var k = 0; k < n; k++) {
        var ang = Math.random() * 6.28, sp2 = speed * (0.3 + Math.random() * 0.8);
        gib({ kind: "blood", x: x + (Math.random() - 0.5) * 0.25 * S0, y: f - (0.25 + Math.random() * 0.55) * S0, vx: Math.cos(ang) * sp2, vy: -up * (0.2 + Math.random() * 0.9), size: 1.6 + Math.random() * 3.4, age: 0, life: 1.1 + Math.random() * 1.2, g: 900, col: (cols && Math.random() < 0.5) ? cols[1] : "#b31622" });
      }
    }
    function gibs(n, speed, up, size, col) {
      for (var k = 0; k < n; k++) {
        var ang = -Math.PI * Math.random(), sp2 = speed * (0.35 + Math.random() * 0.8);
        gib({ kind: "gib", x: x + (Math.random() - 0.5) * 0.3 * S0, y: f - (0.35 + Math.random() * 0.45) * S0, vx: Math.cos(ang) * sp2, vy: Math.sin(ang) * sp2 - up * 0.3, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 18, size: (size || 6) * (0.6 + Math.random() * 0.8), age: 0, life: 3.2, g: 800, col: col || "#8d1820" });
      }
    }
    function bones(n, speed, up, size) {
      for (var k = 0; k < n; k++) {
        var ang = -Math.PI * Math.random(), sp2 = speed * (0.4 + Math.random() * 0.8);
        gib({ kind: "bone", x: x, y: f - (0.3 + Math.random() * 0.5) * S0, vx: Math.cos(ang) * sp2, vy: Math.sin(ang) * sp2 - up * 0.25, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 20, size: (size || 10) * (0.6 + Math.random() * 0.8), age: 0, life: 3.6, g: 840, col: "#e8dcc4" });
      }
    }
    function embers(n) { for (var k = 0; k < n; k++) { var a2 = Math.random() * 6.28, sp3 = 30 + Math.random() * 150; gib({ kind: Math.random() < 0.3 ? "ash" : "ember", x: x + (Math.random() - 0.5) * 0.6 * S0, y: f - (0.2 + Math.random() * 0.9) * S0, vx: Math.cos(a2) * sp3, vy: -50 - Math.random() * 190, size: 1.8 + Math.random() * 3, age: 0, life: 1.3 + Math.random() * 1.6, g: Math.random() < 0.3 ? -22 : -45, col: Math.random() < 0.3 ? "#8b817d" : (Math.random() < 0.5 ? "#ffb14e" : "#ff6b2e") }); } }
    function sparks(n) { for (var k = 0; k < n; k++) { var a3 = Math.random() * 6.28, sp4 = 80 + Math.random() * 260; gib({ kind: "spark", x: x, y: f - 0.55 * S0, vx: Math.cos(a3) * sp4, vy: Math.sin(a3) * sp4 - 60, size: 10 + Math.random() * 14, age: 0, life: 0.35 + Math.random() * 0.45, g: 220, col: Math.random() < 0.5 ? "#cfeaff" : "#ffe28a" }); } }
    function vines(n) { for (var k = 0; k < n; k++) { var a4 = -Math.PI * (0.15 + Math.random() * 0.7), sp5 = 80 + Math.random() * 190; gib({ kind: "vine", x: x + (Math.random() - 0.5) * 0.3 * S0, y: f - 0.55 * S0, vx: Math.cos(a4) * sp5, vy: Math.sin(a4) * sp5 - 70, rot: a4, vr: (Math.random() - 0.5) * 5, size: (14 + Math.random() * 22) * (S0 / 110), age: 0, life: 2.2 + Math.random() * 1.2, g: 170, col: Math.random() < 0.5 ? "#6d8f45" : "#3e5d2e" }); } }
    if (kind === "skull") { blood(58, 300, 330); gibs(18, 280, 170, 7); bones(11, 240, 150, 10); gib({ kind: "skull", x: hx, y: hy, vx: -40 + Math.random() * 80, vy: -270, rot: 0, vr: 5, size: 0.42 * S0, age: 0, life: 5, g: 620, col: "#efe4cc" }); gib({ kind: "eye", x: hx - 0.05 * S0, y: hy - 0.03 * S0, vx: -180, vy: -250, rot: 0, vr: 13, size: 0.07 * S0, age: 0, life: 4.4, g: 560, col: "#f4efe2" }); gib({ kind: "eye", x: hx + 0.05 * S0, y: hy, vx: 170, vy: -230, rot: 0, vr: -12, size: 0.065 * S0, age: 0, life: 4.4, g: 560, col: "#f4efe2" }); }
    else if (kind === "heart") { blood(62, 310, 330); gibs(17, 270, 170, 7); bones(12, 230, 140, 10); gib({ kind: "heart", x: tx, y: ty, vx: 40 + Math.random() * 100, vy: -300, rot: 0, vr: 7, size: 0.27 * S0, age: 0, life: 5, g: 620, col: "#a31a24" }); }
    else if (kind === "heavy") { blood(76, 360, 390); gibs(24, 330, 210, 8); bones(16, 290, 180, 12); gib({ kind: "heart", x: tx, y: ty, vx: 20 + Math.random() * 90, vy: -360, rot: 0, vr: 9, size: 0.28 * S0, age: 0, life: 5, g: 620, col: "#a31a24" }); gib({ kind: "skull", x: hx, y: hy, vx: 150, vy: -300, rot: 0, vr: -6, size: 0.36 * S0, age: 0, life: 4.6, g: 600, col: "#efe4cc" }); }
    else if (kind === "fire" || kind === "burn") { blood(18, 190, 210, ["#3a1014", "#5e1016"]); gibs(12, 230, 180, 6, "#2d1b1b"); bones(10, 240, 150, 10); bones(1, 60, 80, 17); embers(58); gib({ kind: "skull", x: hx, y: hy, vx: 40, vy: -210, rot: 0, vr: 5, size: 0.34 * S0, age: 0, life: 4, g: 480, col: "#b7a793" }); }
    else if (kind === "storm") { blood(30, 260, 250); gibs(12, 260, 180, 6); bones(14, 280, 170, 11); sparks(54); gib({ kind: "eye", x: hx - 0.04 * S0, y: hy, vx: -150, vy: -230, rot: 0, vr: 12, size: 0.07 * S0, age: 0, life: 3.4, g: 500, col: "#f4efe2" }); gib({ kind: "eye", x: hx + 0.04 * S0, y: hy, vx: 150, vy: -210, rot: 0, vr: -11, size: 0.07 * S0, age: 0, life: 3.4, g: 500, col: "#f4efe2" }); embers(20); }
    else if (kind === "thorn") { blood(34, 240, 220); gibs(10, 220, 160, 6); bones(5, 180, 140, 9); vines(28); if (fin.title === "CROWN OF THORNS") { gib({ kind: "eye", x: hx - 0.04 * S0, y: hy, vx: -160, vy: -250, rot: 0, vr: 11, size: 0.065 * S0, age: 0, life: 4, g: 560, col: "#f4efe2" }); gib({ kind: "skull", x: hx, y: hy, vx: 60, vy: -240, rot: 0, vr: 4, size: 0.34 * S0, age: 0, life: 4.4, g: 600, col: "#e9dcc4" }); } else { gib({ kind: "heart", x: tx, y: ty, vx: 70, vy: -250, rot: 0, vr: 6, size: 0.25 * S0, age: 0, life: 4.5, g: 600, col: "#a31a24" }); } }
    else if (kind === "bleed") { blood(96, 250, 240); blood(20, 160, 120, ["#7c0c18", "#5a0a12"]); gibs(5, 150, 120, 5); addSplat(x, f + 3, 0.95, "#6a0d16"); }
    else if (kind === "reflect") { blood(36, 250, 230); gibs(12, 240, 160, 6); bones(5, 180, 130, 9); vines(20); }
    else if (kind === "legs") { blood(40, 250, 240); gibs(10, 230, 160, 6); bones(8, 220, 140, 9); }
    else { blood(46, 260, 260); gibs(12, 230, 150, 6); bones(6, 200, 130, 9); }
  }
  function beginFinisher(info) {
    if (B.over) return;
    B.over = true; B.active = false; B.timers = []; B.arrows = []; B.enemyQueue = []; B.tracers = []; B.braced = false; B.state = "finisher"; B.drag = null;
    var e = B.enemy; e.hp = 0; e.dead = true;
    var fin = finisherFor(info || {}, e); B.finisherInfo = fin;
    B.shake = 15; B.flash = 0.85;
    spawnGore(fin, e); updateBattleHud(); SFX.finisher(fin.kind);
    $("finName").textContent = fin.title; $("finSub").textContent = fin.sub; $("finisher").classList.add("on");
    var hold = e.boss ? 2.8 : 2.15;
    later(hold * 1000, function () { $("finisher").classList.remove("on"); onFinisherEnd(); });
  }
  function onFinisherEnd() {
    if (B.mode === "story") storyWin();
    else if (B.mode === "quest") questFinisherEnd();
    else if (B.mode === "pit") pitAfterWave();
  }

  /* ============================================================
     BATTLE: results, quests, pit, ending, pause
     ============================================================ */
  function noteScore() {
    try {
      if (window.LLProfile && typeof window.LLProfile.score === "function") window.LLProfile.score(clearedCount() * 100 + S.bestPit * 20 + Object.keys(S.feats).length * 10);
      if (window.LLProfile && typeof window.LLProfile.unlock === "function" && clearedCount() >= D.STORY.length) window.LLProfile.unlock("redquiver-book-one");
    } catch (e) {}
  }
  function grantFeat(id) {
    if (S.feats[id]) return null;
    var f = D.FEATS[id]; if (!f) return null;
    S.feats[id] = 1; S.marks += f.reward || 0;
    try { if (window.LLProfile && typeof window.LLProfile.unlock === "function") window.LLProfile.unlock(id); } catch (e) {}
    return { id: id, name: f.name, reward: f.reward || 0 };
  }
  function awardFeat(id) {
    var g = grantFeat(id);
    if (g) { save(); noteScore(); SFX.feat(); toast("Feat earned: " + g.name + " · +" + g.reward + " marks", "good"); }
    return g;
  }
  function showResultOverlay(o) {
    var ov = $("ovResult"), rs = ov.querySelector(".resultSheet"); if (rs) { rs.classList.toggle("win", !!o.win); rs.classList.toggle("lose", !o.win); }
    $("resKick").textContent = o.kicker || ""; $("resTitle").textContent = o.title || ""; $("resSub").textContent = o.sub || "";
    $("resBody").innerHTML = o.html || "";
    var rw = $("resRewards");
    rw.innerHTML = (o.rewards || []).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("");
    rw.hidden = !(o.rewards && o.rewards.length);
    var lootBox = $("resLoot");
    if (lootBox) {
      lootBox.innerHTML = "";
      if (o.loot && o.loot.length) {
        var lh = document.createElement("p"); lh.className = "lootHead"; lh.textContent = "Boss loot — take one:"; lootBox.appendChild(lh);
        o.loot.forEach(function (l) {
          var lb = document.createElement("button"); lb.type = "button"; lb.className = "btn ghost lootBtn"; lb.textContent = l.label;
          lb.addEventListener("click", function () {
            Array.prototype.forEach.call(lootBox.querySelectorAll("button"), function (x) { x.disabled = true; });
            lb.textContent = "Taken: " + l.label; SFX.coin(); if (l.fn) l.fn();
          });
          lootBox.appendChild(lb);
        });
      }
      lootBox.hidden = !(o.loot && o.loot.length);
    }
    var btns = $("resBtns"); btns.innerHTML = "";
    (o.buttons || []).forEach(function (b) {
      var el = document.createElement("button"); el.type = "button"; el.className = "btn " + (b.cls || "gold"); el.textContent = b.label;
      el.addEventListener("click", function () { if (el.disabled) return; el.disabled = true; SFX.ui(); if (b.fn) b.fn(); });
      btns.appendChild(el);
    });
    ovOpen("ovResult"); ov.scrollTop = 0;
  }

  function bossLootChoices() {
    return [
      { label: "◆ 45 marks", fn: function () { S.marks += 45; save(); toast("Boss loot: +45 marks.", "good"); } },
      { label: "Fletcher's Cache — next duel's first arrow +12", fn: function () { S.cacheFirstShot = 12; save(); toast("Cache saved for your next duel.", "good"); } },
      { label: "Wind Reader — next duel's wind halved", fn: function () { S.cacheWind = 1; save(); toast("Wind Reader saved for your next duel.", "good"); } }
    ];
  }
  function storyWin() {
    var node = B.node, next = nextStoryNode(), first = !storyCleared(node.id), wasNext = !!(next && next.id === node.id), feats = [];
    var marks = storyRewardFor(node.id, first);
    if (first) S.cleared.push(node.id);
    S.marks += marks; S.started = true; S.wins = (S.wins || 0) + 1; S.kills = (S.kills || 0) + 1;
    function g(id) { var x = grantFeat(id); if (x) feats.push(x); }
    if (S.wins >= 1) g("first_blood");
    if (B.lastHit && B.lastHit.zone === "head") g("skullsplit");
    if (B.combo) g("perfect_pair");
    if (node.id === "c2s7") g("bellbreaker");
    if (node.id === "c3s11") g("salt_and_ash");
    if (node.id === "c4s14") g("unbroken");
    if ((B.range || 0) >= 65) g("longshot");
    if (isBossLike(B.enemy) && B.phase >= 3) g("phasebreaker");
    save(); noteScore();
    var rewards = ["◆ " + marks + " marks" + (first ? "" : " (refight)")];
    if (first) rewards.push("Book I progress · " + clearedCount() + "/" + D.STORY.length);
    feats.forEach(function (f) { rewards.push("Feat: " + f.name + " · +" + f.reward + " marks"); });
    if (feats.length) { SFX.feat(); toast("Feat earned: " + feats.map(function (x) { return x.name; }).join(", "), "good"); }
    var ch = D.CHAPTERS[node.chapter], final = node.idx === D.STORY.length - 1;
    var sub = B.finisherInfo ? B.finisherInfo.title : "VICTORY";
    SFX.win();
    if (final) {
      showResultOverlay({
        win: true, kicker: "Chapter " + ch.n + " · " + ch.title, title: "THE CRADLE FALLS", sub: sub, html: paras(node.outro), rewards: rewards, loot: first && isBossLike(B.enemy) ? bossLootChoices() : null,
        buttons: [
          { label: "See What the Bow Wrote", cls: "gold", fn: function () { ovClose("ovResult"); openEnding(); } },
          { label: "Back to Camp", cls: "ghost", fn: function () { enterCamp("hunt"); } }
        ]
      });
      return;
    }
    var btns = [];
    if (wasNext && next) btns.push({ label: "Next Hunt", cls: "gold", fn: function () { ovClose("ovResult"); openNodeIntro(next); } });
    btns.push({ label: "Back to Camp", cls: btns.length ? "ghost" : "gold", fn: function () { enterCamp("hunt"); } });
    showResultOverlay({ win: true, kicker: "Chapter " + ch.n + " · " + ch.title, title: "VICTORY", sub: sub, html: paras(node.outro), rewards: rewards, loot: first && isBossLike(B.enemy) ? bossLootChoices() : null, buttons: btns });
  }

  function questFinisherEnd() { finishQuestWin(B.quest, B.questChoice || null); }
  function finishQuestWin(q, choiceOverride) {
    if (!q) return;
    var first = !questCleared(q.id), feats = [], rw = null, outcome = null, marks = 0;
    if (q.choice) {
      outcome = choiceOverride || (S.quests[q.id] && S.quests[q.id].choice) || "spare";
      if (first) { rw = outcome === "kill" ? q.killReward : q.reward; marks = rw.marks; S.choice[q.id] = outcome; S.quests[q.id] = { cleared: true, choice: outcome }; }
    } else if (first) { rw = q.reward; marks = rw.marks; S.quests[q.id] = { cleared: true }; }
    if (first) {
      S.marks += marks;
      if (rw) {
        if (rw.bow && !isOwned("bow", rw.bow)) S.bows.push(rw.bow);
        if (rw.armor && !isOwned("armor", rw.armor)) S.armors.push(rw.armor);
        if (rw.relic && !isOwned("relic", rw.relic)) S.relics.push(rw.relic);
        if (rw.feat) { var fx = grantFeat(rw.feat); if (fx) feats.push(fx); }
      }
    } else { marks = 8; S.marks += marks; }
    S.started = true; S.wins = (S.wins || 0) + 1; if (!q.choice || outcome === "kill") S.kills = (S.kills || 0) + 1;
    function g(id) { var x = grantFeat(id); if (x) feats.push(x); }
    g("side_hand");
    if (D.QUESTS.every(function (x) { return questCleared(x.id); })) g("good_neighbor");
    if ((B.range || 0) >= 65) g("longshot");
    if (isBossLike(B.enemy) && B.phase >= 3) g("phasebreaker");
    if (S.bows.length >= 8) g("armory"); if (S.armors.length >= 8) g("wardrobe");
    save(); noteScore();
    var rewards = ["◆ " + marks + " marks" + (first ? "" : " (refight)")];
    if (first && rw) {
      if (rw.bow) rewards.push("Bow unlocked: " + D.BOWS[rw.bow].name);
      if (rw.armor) rewards.push("Armor unlocked: " + D.ARMORS[rw.armor].name);
      if (rw.relic) rewards.push("Relic unlocked: " + D.RELICS[rw.relic].name);
    }
    feats.forEach(function (f) { rewards.push("Feat: " + f.name + " · +" + f.reward + " marks"); });
    if (feats.length) { SFX.feat(); toast("Feat earned: " + feats.map(function (x) { return x.name; }).join(", "), "good"); }
    SFX.win();
    var title, html, sub;
    if (q.choice && outcome === "kill") { title = "THE LETTER"; html = paras(q.killOutro); sub = "NO MERCY"; }
    else { title = (q.outroTitle || "JOB DONE").toUpperCase(); html = paras(q.outro); sub = q.choice ? "YOU LOWERED THE BOW" : (B.finisherInfo ? B.finisherInfo.title : "JOB DONE"); }
    showResultOverlay({
      win: true, kicker: q.kicker, title: title, sub: sub, html: html, rewards: rewards, loot: first && isBossLike(B.enemy) ? bossLootChoices() : null,
      buttons: [
        { label: "Back to Camp", cls: "gold", fn: function () { enterCamp("quests"); } },
        { label: "Open Armory", cls: "ghost", fn: function () { enterCamp("quests"); openLoadout("camp"); } }
      ]
    });
  }
  function triggerSurrender() {
    if (B.over || B.state === "choice") return;
    B.active = false; B.over = false; B.state = "choice"; B.timers = []; B.arrows = []; B.tracers = []; B.enemyQueue = []; B.drag = null; B.braced = false; B.surrenderResolved = true; B.questChoice = null;
    B.enemy.bleed = 0; B.enemy.burn = null;
    $("choiceBody").innerHTML = paras([
      "Hob drops his bow. The children come out one by one from behind the broken altar, thin and blinking.",
      "'I knew someone would come,' he says. 'I hoped it would be later.' He kneels in the ash and does not reach for the bow again.",
      "The Redquiver hums against your palm. It wants his name."
    ]);
    $("choiceSpare").textContent = "Spare him"; $("choiceKill").textContent = "Finish him";
    updateBattleHud(); ovOpen("ovChoice"); $("ovChoice").scrollTop = 0; SFX.ui();
  }
  function resolveHobChoice(kind) {
    ovClose("ovChoice"); var q = B.quest; if (!q) return;
    B.surrenderResolved = true; B.questChoice = kind === "kill" ? "kill" : "spare";
    if (kind === "spare") {
      B.over = true; B.active = false; B.state = "result"; B.enemy.hp = 1; B.enemy.dead = true; updateBattleHud();
      finishQuestWin(q, "spare");
    } else {
      B.over = false; B.active = true;
      var info = B.lastHit && B.lastHit.zone !== "dot" ? B.lastHit : { zone: "torso", tags: tagsFromProfile(B.profile), bowId: S.equip.bow, arrowId: S.equip.arrow };
      beginFinisher(info);
    }
  }

  function beginDefeat(src) {
    if (B.over) return;
    B.over = true; B.active = false; B.state = "defeat"; B.timers = []; B.arrows = []; B.enemyQueue = []; B.tracers = []; B.drag = null; B.braced = false; B.playerDown = true;
    addSplat(B.px, B.groundY + 2, 0.45, "#6d0f18"); SFX.lose(); updateBattleHud();
    var id = B.id, mode = B.mode;
    setTimeout(function () {
      if (B.id !== id) return;
      if (mode === "pit") endPitRun("fallen"); else showDefeatOverlay(src);
    }, 850);
  }
  function showDefeatOverlay(src) {
    closeAllOverlays(); B.state = "result"; B.over = true; B.active = false;
    var kicker = B.mode === "quest" ? B.quest.kicker : "Chapter " + D.CHAPTERS[B.chapter].n + " · " + D.CHAPTERS[B.chapter].title;
    var sub = src === "bleed" ? "Your wounds finish what the arrow began." : src === "burn" ? "The fire reaches your heart before the next beat." : B.enemy.name + " stands over you.";
    var html = "<p>The bow slips from your fingers. It does not touch the ground — it never does. You wake in the mud with your ribs aching and your pride worse. Nothing is lost but time.</p>";
    showResultOverlay({
      win: false, kicker: kicker, title: "THE BOW FALLS SILENT", sub: sub, html: html, rewards: [],
      buttons: [
        { label: "Try Again", cls: "gold", fn: function () { if (B.mode === "quest") startQuestBattle(B.quest); else startStoryBattle(B.node); } },
        { label: "Back to Camp", cls: "ghost", fn: function () { enterCamp(B.mode === "quest" ? "quests" : "hunt"); } }
      ]
    });
  }

  function shuffle(arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  function pickBoons(n) {
    var boons = (B.pit && B.pit.boons) || {};
    var pool = shuffle(D.BOONS.filter(function (b) { return (boons[b.id] || 0) < b.max; }));
    var out = pool.slice(0, n).map(function (b) { return { id: b.id, name: b.name, desc: b.desc }; });
    out.push({ id: "_breather", name: "Catch Breath", desc: "No boon. Heal 18 health and keep climbing." });
    return out;
  }
  function pitAfterWave() {
    var pit = B.pit; if (!pit) return;
    var cleared = pit.wave; pit.cleared = Math.max(pit.cleared || 0, cleared);
    S.bestPit = Math.max(S.bestPit, pit.cleared); S.started = true; S.wins = (S.wins || 0) + 1; S.kills = (S.kills || 0) + 1;
    pit.feats = pit.feats || []; var feats = [];
    function g(id) { var x = grantFeat(id); if (x) { feats.push(x); pit.feats.push(x.name); } }
    g("first_blood"); if (B.lastHit && B.lastHit.zone === "head") g("skullsplit"); if (B.combo) g("perfect_pair");
    if (pit.cleared >= 5) g("pit_walker"); if (pit.cleared >= 10) g("pit_king");
    if ((B.range || 0) >= 65) g("longshot");
    if (isBossLike(B.enemy) && B.phase >= 3) g("phasebreaker");
    save(); noteScore();
    var heal = 12 + (B.build.regen || 0), gained = 0, p = B.player;
    if (p.hp > 0) { var before = p.hp; p.hp = Math.min(p.maxHp, p.hp + heal); gained = p.hp - before; }
    pit.hp = p.hp;
    if (feats.length) SFX.feat();
    var choices = pickBoons(3);
    if (cleared % 5 === 0) {
      choices.unshift({ id: "_wardenpurse", name: "Warden's Purse (loot)", desc: "Take ◆35 marks right now instead of a boon. Banked even if you fall later." });
      choices.push({ id: "_wardencache", name: "Warden's Cache (loot)", desc: "No boon. Your first arrow next wave deals +12 damage." });
    }
    showBoonOverlay(cleared, gained, choices, feats);
  }
  function showBoonOverlay(wave, gained, choices, feats) {
    $("boonKick").textContent = "Bone Pit · Wave " + wave + " Cleared";
    $("boonText").innerHTML = "You catch your breath. <b>+" + gained + " health</b>. Take one boon, or bank your marks now.<br><small>Purse if you leave now: ◆ " + pitMarksFor(B.pit.cleared) + " marks</small>" + (feats && feats.length ? " · Feat: " + feats.map(function (f) { return esc(f.name); }).join(", ") : "");
    var list = $("boonList"); list.innerHTML = "";
    choices.forEach(function (c) {
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "boonCard"; btn.setAttribute("data-boon", c.id);
      btn.innerHTML = "<b>" + esc(c.name) + "</b><small>" + esc(c.desc) + "</small>";
      btn.addEventListener("click", function () { SFX.ui(); applyBoon(c.id); });
      list.appendChild(btn);
    });
    $("boonCash").textContent = "Bank ◆ " + pitMarksFor(B.pit.cleared) + " marks and leave";
    B.boonsOpen = true; ovOpen("ovBoons"); $("ovBoons").scrollTop = 0;
  }
  function applyBoon(id) {
    if (!B.pit) return;
    ovClose("ovBoons"); B.boonsOpen = false;
    var pit = B.pit;
    if (id === "_breather") pit.hp = Math.min(B.player.maxHp, B.player.hp + 18);
    else if (id === "_wardenpurse") { S.marks += 35; save(); pit.hp = B.player.hp; toast("Warden's Purse: +35 marks banked.", "good"); }
    else if (id === "_wardencache") { S.cacheFirstShot = 12; save(); pit.hp = B.player.hp; }
    else {
      pit.boons[id] = (pit.boons[id] || 0) + 1;
      var b2 = getBuild(pit.boons);
      pit.hp = Math.min(b2.maxHp, B.player.hp + (id === "vitality" ? 22 : 0));
    }
    pit.wave++;
    startPitWave(pit, pit.hp);
  }
  function cashOutPit() { if (B.pit) { SFX.coin(); endPitRun("banked"); } }
  function endPitRun(reason) {
    var pit = B.pit; if (!pit) return;
    B.boonsOpen = false; var cleared = pit.cleared || 0, marks = pitMarksFor(cleared);
    S.marks += marks; S.bestPit = Math.max(S.bestPit, cleared); S.started = true; save(); noteScore();
    B.active = false; B.over = true; B.state = "result"; B.timers = []; B.arrows = []; B.enemyQueue = []; closeAllOverlays();
    var feats = (pit.feats || []).map(function (n) { return "Feat: " + n; });
    var titles = { banked: "YOU CLIMB OUT", retreat: "YOU LEAVE THE PIT", fallen: "THE PIT KEEPS YOU" };
    var kicker = "Bone Pit · " + (reason === "banked" ? "Cash Out" : reason === "retreat" ? "Retreat" : "Run Ended");
    var html = reason === "fallen" ? "<p>The chain drags you under. Somewhere above, the trapdoor closes. You wake at the foot of the stairs with your purse heavier than your pride.</p>" : "<p>You climb the old stairs and push the trapdoor open. Bellwood's bells are still ringing. Your marks are safe.</p>";
    showResultOverlay({
      win: reason !== "fallen", kicker: kicker, title: titles[reason] || "RUN ENDED", sub: "Cleared " + cleared + " wave" + (cleared === 1 ? "" : "s"), html: html,
      rewards: ["◆ " + marks + " marks", "Best depth: " + S.bestPit + " wave" + (S.bestPit === 1 ? "" : "s")].concat(feats),
      buttons: [
        { label: "Back to Camp", cls: "gold", fn: function () { enterCamp("pit"); } },
        { label: "Enter the Pit Again", cls: "ghost", fn: function () { startPitRun(); } }
      ]
    });
  }

  function openEnding() {
    S.endingSeen = true; save(); noteScore();
    $("endingKick").textContent = D.FINALE.kicker; $("endingTitle").textContent = D.FINALE.title; $("endingBody").innerHTML = paras(D.FINALE.body);
    var later = D.ARCHIVE.books.filter(function (b) { return b.num !== "I"; });
    $("endingTease").innerHTML = "<b>" + esc(D.FINALE.tease) + "</b><p>" + esc(D.FINALE.next) + "</p><ul>" + later.map(function (b) { return "<li><b>Book " + b.num + " · " + esc(b.title) + "</b> — " + esc(b.logline) + "</li>"; }).join("") + "</ul>";
    closeAllOverlays(); ovOpen("ovEnding"); $("ovEnding").scrollTop = 0; SFX.win();
  }
  function beginNewCycle() {
    if (S.cleared.filter(function (id) { return D.STORY.some(function (n) { return n.id === id; }); }).length < D.STORY.length) { SFX.deny(); toast("Finish Book I first.", "bad"); return; }
    S.cycle++; S.cleared = []; S.endingSeen = true; S.started = true;
    var g = grantFeat("cycle_two"); save(); noteScore(); closeAllOverlays(); enterCamp("hunt");
    toast("New Cycle " + roman(S.cycle) + " begun. Enemies are stronger; story purses rise." + (g ? " Feat: " + g.name + " · +" + g.reward + " marks." : ""), "good");
    SFX.win(); SFX.feat();
  }

  function openPause() {
    if (!B.visible || B.over || B.boonsOpen || B.state === "result" || B.state === "choice") return;
    B.paused = true;
    $("pauseTitle").textContent = "Catch Your Breath";
    $("pauseText").textContent = B.mode === "pit" ? "Wave " + B.pit.wave + " of the Bone Pit. Leaving banks the waves you have cleared." : B.mode === "quest" ? "Side quest: " + B.quest.name + ". Leaving abandons the job." : "Chapter " + D.CHAPTERS[B.chapter].n + ": " + D.CHAPTERS[B.chapter].title + ". Leaving abandons this duel.";
    $("pauseFlee").textContent = B.mode === "pit" ? "Flee the Pit (bank marks)" : "Retreat to Camp";
    refreshSoundLabels(); ovOpen("ovPause");
  }
  function closePause() { B.paused = false; ovClose("ovPause"); }
  function pauseFlee() {
    ovClose("ovPause"); B.paused = false;
    if (B.mode === "pit") { endPitRun("retreat"); }
    else { B.active = false; B.over = true; B.timers = []; B.arrows = []; enterCamp(B.mode === "quest" ? "quests" : "hunt"); }
  }
  function openHelp() { ovOpen("ovHelp"); $("ovHelp").scrollTop = 0; }
  function closeHelp() { ovClose("ovHelp"); }

  /* ============================================================
     RENDER: palettes, bow drawing, archers, beasts
     ============================================================ */
  var PAL = {
    ash: { main: "#4d464e", dark: "#28222b", trim: "#9a8e82", glow: "#ffd38a", cloak: "#3a2f38" },
    red: { main: "#7a1c22", dark: "#3b0d12", trim: "#e0a35a", glow: "#ff9a4a", cloak: "#55111a" },
    bone: { main: "#857b66", dark: "#3e382d", trim: "#ece1c9", glow: "#f4e6c8", cloak: "#4a4138" },
    gold: { main: "#96712d", dark: "#46320f", trim: "#f4d78c", glow: "#ffe9a8", cloak: "#5c1b22" },
    teal: { main: "#2c5c5c", dark: "#113030", trim: "#8fd3c8", glow: "#a9f0e2", cloak: "#1d3f42" },
    ghost: { main: "#a3b1c6", dark: "#4b5670", trim: "#e8f1ff", glow: "#c4e4ff", cloak: "#58628a" }
  };
  var ARMOR_LOOK = {
    leathers: { main: "#4a3328", dark: "#281a17", trim: "#a67c4e" },
    boneplate: { main: "#b7ab90", dark: "#6e6553", trim: "#efe3c8" },
    emberweave: { main: "#3c1b20", dark: "#1f0e12", trim: "#ff8a3a" },
    mistcloak: { main: "#374b55", dark: "#1c2a32", trim: "#a9d6e0" },
    thornhide: { main: "#3d4b2c", dark: "#1f2a15", trim: "#a3c470" },
    gravewarden: { main: "#4c5059", dark: "#24272e", trim: "#b6c6c4" }
  };
  var BOW_LOOK = {
    hollow: { wood: "#8a5a2b", accent: "#b3232a", glow: "rgba(255,90,60,.35)" },
    widow: { wood: "#2f2a33", accent: "#b7a8c9", glow: "rgba(170,150,230,.25)" },
    cinderhorn: { wood: "#3a211a", accent: "#ff7a2e", glow: "rgba(255,122,46,.55)" },
    gravebreaker: { wood: "#2c2a2e", accent: "#9aa3ad", glow: "rgba(160,180,210,.2)" },
    thornwake: { wood: "#3f5a2e", accent: "#a7d16b", glow: "rgba(140,220,90,.4)" },
    marrowbore: { wood: "#cfc3a6", accent: "#d0342c", glow: "rgba(255,90,70,.25)" },
    stormstitch: { wood: "#7fa8c9", accent: "#ffe27a", glow: "rgba(160,220,255,.7)" },
    gorewing: { wood: "#5a1b20", accent: "#e8a33d", glow: "rgba(255,80,50,.35)" }
  };
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  /* Local units: x forward (flipped by facing), y down from feet. Grip at (0,0). */
  function drawBowAt(ctx, style, gx, gy, pose, look, pal) {
    ctx.save(); ctx.translate(gx, gy); ctx.lineCap = "round"; ctx.lineJoin = "round";
    var wood = look ? look.wood : (pal ? pal.main : "#6a4326");
    var acc = look ? look.accent : (pal ? pal.trim : "#e0b25a");
    var glow = look ? look.glow : (style === "flame" ? "#ff7a2e" : (style === "storm" ? "rgba(180,225,255,.7)" : null));
    function glowOn(col, blur) { if (col) { ctx.shadowColor = col; ctx.shadowBlur = blur; } }
    function glowOff() { ctx.shadowBlur = 0; ctx.shadowColor = "transparent"; }
    function str(nx, tx, ty, bx, by) { ctx.strokeStyle = "rgba(243,234,216,.88)"; ctx.lineWidth = 0.011; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(nx, 0); ctx.lineTo(bx, by); ctx.stroke(); }
    function arrow(nx, tipX, big, col) {
      ctx.strokeStyle = "#d8c7a8"; ctx.lineWidth = big ? 0.03 : 0.022; ctx.beginPath(); ctx.moveTo(nx, 0); ctx.lineTo(tipX, 0); ctx.stroke();
      ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.moveTo(tipX + 0.085, 0); ctx.lineTo(tipX + 0.005, -0.034); ctx.lineTo(tipX + 0.03, 0); ctx.lineTo(tipX + 0.005, 0.034); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col || acc; ctx.beginPath(); ctx.moveTo(nx + 0.012, 0); ctx.lineTo(nx + 0.088, -0.042); ctx.lineTo(nx + 0.102, 0); ctx.lineTo(nx + 0.088, 0.042); ctx.closePath(); ctx.fill();
    }
    function arc(hh, bulge, lw, col) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-0.03, -hh); ctx.quadraticCurveTo(-0.03 + bulge, 0, -0.03, hh); ctx.stroke(); }
    function grip(col) { ctx.fillStyle = col || acc; rr(ctx, -0.07, -0.075, 0.085, 0.15, 0.025); ctx.fill(); ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(-0.07, -0.022, 0.085, 0.012); ctx.fillRect(-0.07, 0.022, 0.085, 0.012); }
    function zig(pts, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w || 0.012; for (var k = 0; k < pts.length; k++) { ctx.beginPath(); ctx.moveTo(pts[k][0], pts[k][1]); ctx.lineTo(pts[k][2], pts[k][3]); ctx.lineTo(pts[k][4], pts[k][5]); ctx.stroke(); } }
    var nx = -0.02 - pose * 0.30, h, i;
    if (style === "heavy" || style === "arbalest" || style === "ballista") {
      var big = style === "ballista", arbal = style === "arbalest";
      var prodX = big ? 0.33 : 0.27, prodH = big ? 0.37 : 0.3;
      var bowCol = big ? "#d9cdb0" : (arbal ? "#8d949c" : "#5a4638");
      var catchX = prodX - 0.05 - pose * 0.30;
      ctx.fillStyle = "#2a1c18"; rr(ctx, -0.16, -0.03, prodX + 0.2, 0.06, 0.022); ctx.fill();
      ctx.fillStyle = acc; rr(ctx, -0.18, -0.04, 0.075, 0.08, 0.02); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(-0.08, -0.018); ctx.lineTo(prodX + 0.02, -0.018); ctx.stroke();
      glowOn(glow, 0.1);
      ctx.strokeStyle = bowCol; ctx.lineWidth = big ? 0.07 : 0.048; ctx.beginPath(); ctx.moveTo(prodX - 0.07, -prodH); ctx.quadraticCurveTo(prodX + 0.09, 0, prodX - 0.07, prodH); ctx.stroke();
      glowOff();
      ctx.strokeStyle = acc; ctx.lineWidth = 0.014; ctx.beginPath(); ctx.moveTo(prodX - 0.07, -prodH); ctx.quadraticCurveTo(prodX + 0.07, 0, prodX - 0.07, prodH); ctx.stroke();
      if (arbal) { ctx.fillStyle = "#b9c0c8"; ctx.beginPath(); ctx.arc(-0.03, 0.065, 0.06, 0, 6.29); ctx.fill(); ctx.fillStyle = "#2a2a30"; ctx.beginPath(); ctx.arc(-0.03, 0.065, 0.025, 0, 6.29); ctx.fill(); ctx.strokeStyle = "#2a2a30"; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(-0.03, 0.065); ctx.lineTo(0.02, 0.02); ctx.stroke(); }
      if (big) { ctx.fillStyle = "#efe4cc"; ctx.beginPath(); ctx.arc(prodX + 0.1, 0.075, 0.055, 0, 6.29); ctx.fill(); ctx.fillStyle = "#2a1c18"; ctx.beginPath(); ctx.arc(prodX + 0.085, 0.07, 0.016, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(prodX + 0.125, 0.07, 0.016, 0, 6.29); ctx.fill(); }
      str(catchX, prodX - 0.07, -prodH, prodX - 0.07, prodH);
      arrow(catchX, catchX + (big ? 0.5 : 0.42), big, look ? acc : "#e8a33d");
    } else if (style === "scatter") {
      nx = -0.02 - pose * 0.28;
      var rots = [-0.36, 0, 0.36];
      for (i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate(rots[i]); glowOn(glow, 0.06); arc(0.24, 0.25, 0.034, wood); glowOff(); arc(0.24, 0.235, 0.012, acc); ctx.restore();
        var ang = rots[i];
        str(nx, -0.03 + Math.sin(ang) * 0.24, -Math.cos(ang) * 0.24, -0.03 - Math.sin(ang) * 0.24, Math.cos(ang) * 0.24);
      }
      grip(); arrow(nx, nx + 0.42, false, look ? acc : "#e8a33d");
    } else {
      if (style === "shortbow") { h = 0.27; nx = -0.02 - pose * 0.28; }
      else h = 0.43;
      var bulge = style === "shortbow" ? 0.3 : 0.27;
      if (glow) glowOn(glow, 0.14);
      arc(h, bulge, style === "shortbow" ? 0.036 : 0.042, wood);
      glowOff();
      arc(h, bulge - 0.018, 0.014, acc);
      grip(style === "living" ? "#2f4a22" : null);
      if (style === "recurve") {
        ctx.strokeStyle = acc; ctx.lineWidth = 0.04; ctx.beginPath(); ctx.moveTo(-0.03, -h); ctx.quadraticCurveTo(0.02, -h - 0.08, 0.11, -h - 0.06); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-0.03, h); ctx.quadraticCurveTo(0.02, h + 0.08, 0.11, h + 0.06); ctx.stroke();
        glowOn(glow, 0.12); ctx.fillStyle = "#ffd27a"; for (i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(0.06 + i * 0.035, -0.16 + Math.sin(i * 2.1) * 0.14, 0.014, 0, 6.29); ctx.fill(); } ctx.beginPath(); ctx.arc(0.10, -h - 0.06, 0.025, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0.10, h + 0.06, 0.025, 0, 6.29); ctx.fill(); glowOff();
      } else if (style === "living") {
        ctx.fillStyle = "#8fbf58"; var th = [[0.12, -0.26], [0.2, -0.06], [0.19, 0.14], [0.1, 0.3], [0.03, -0.38]];
        for (i = 0; i < th.length; i++) { ctx.beginPath(); ctx.moveTo(th[i][0] - 0.03, th[i][1] - 0.025); ctx.lineTo(th[i][0] + 0.055, th[i][1] + (i % 2 ? -0.02 : 0.02)); ctx.lineTo(th[i][0] - 0.01, th[i][1] + 0.035); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = "#6d9f42"; ctx.beginPath(); ctx.ellipse(0.03, -h - 0.025, 0.06, 0.024, -0.5, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.ellipse(0.04, h + 0.025, 0.06, 0.024, 0.5, 0, 6.29); ctx.fill();
        ctx.fillStyle = "#b9e38c"; ctx.beginPath(); ctx.arc(0.02, -h - 0.04, 0.018, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0.03, h + 0.045, 0.018, 0, 6.29); ctx.fill();
      } else if (style === "storm") {
        glowOn(glow, 0.16); zig([[0.12, -0.3, 0.06, -0.2, 0.14, -0.1], [0.16, 0.02, 0.08, 0.12, 0.13, 0.2], [0.05, 0.33, 0.11, 0.4, 0.03, 0.48]], "#dff1ff", 0.014); glowOff();
        ctx.fillStyle = "#dff1ff"; ctx.beginPath(); ctx.arc(0.02, -h - 0.03, 0.022, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0.02, h + 0.03, 0.022, 0, 6.29); ctx.fill();
      } else if (style === "flame") {
        glowOn("#ff8a3a", 0.14); ctx.fillStyle = "#ffb15c"; for (i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(0.02 + (i % 2) * 0.04, -0.28 + i * 0.13, 0.015, 0, 6.29); ctx.fill(); } ctx.fillStyle = "#ffd27a"; ctx.beginPath(); ctx.arc(0.01, -h - 0.04, 0.028, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0.01, h + 0.04, 0.028, 0, 6.29); ctx.fill(); glowOff();
      }
      str(nx, -0.03, -h, -0.03, h);
      arrow(nx, nx + (style === "shortbow" ? 0.4 : 0.45), false, look ? acc : "#e8a33d");
    }
    ctx.restore();
  }

  function drawArcher(ctx, o) {
    var S0 = o.S, dir = o.facing || 1, pose = o.pose || 0, t = o.t || 0;
    if (o.enemy && o.kind === "rat") return drawRat(ctx, o);
    if (o.enemy && o.kind === "hound") return drawHound(ctx, o);
    var isE = !!o.enemy, pal = isE ? (PAL[o.palette] || PAL.ash) : null;
    var cloak = isE ? { c1: pal.cloak, c2: pal.dark, trim: pal.trim } : (o.cloak || D.CLOAKS.crimson);
    var armor = isE ? null : (ARMOR_LOOK[o.armorId] || ARMOR_LOOK.leathers);
    var main = isE ? pal.main : armor.main, dark = isE ? pal.dark : armor.dark, trim = isE ? pal.trim : armor.trim;
    var look = isE ? null : (BOW_LOOK[o.bowId] || BOW_LOOK.hollow);
    var style = isE ? (o.bowStyle || "longbow") : ((D.BOWS[o.bowId] || {}).style || "longbow");
    ctx.save(); ctx.translate(o.x, o.feetY); ctx.scale(dir * S0, S0); ctx.lineCap = "round"; ctx.lineJoin = "round";
    var sw = Math.sin(t * 1.7 + (o.seed || 0)) * 0.022;
    function glowOn(col, blur) { if (col) { ctx.shadowColor = col; ctx.shadowBlur = blur; } }
    function glowOff() { ctx.shadowBlur = 0; ctx.shadowColor = "transparent"; }

    // shadow
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(0, 0.015, 0.36, 0.065, 0, 0, 6.29); ctx.fill();

    // cloak behind the body
    var cg = ctx.createLinearGradient(0, -0.84, 0, -0.04); cg.addColorStop(0, cloak.c1); cg.addColorStop(1, cloak.c2);
    ctx.fillStyle = cg; ctx.beginPath(); ctx.moveTo(0.06, -0.8); ctx.bezierCurveTo(-0.1, -0.78, -0.26, -0.55, -0.36 + sw, -0.1); ctx.lineTo(-0.29 + sw, -0.05); ctx.quadraticCurveTo(-0.23 + sw, -0.19, -0.17 + sw * 0.5, -0.06); ctx.lineTo(-0.1 + sw * 0.4, -0.12); ctx.lineTo(-0.03, -0.5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = cloak.trim; ctx.lineWidth = 0.018; ctx.beginPath(); ctx.moveTo(0.02, -0.79); ctx.bezierCurveTo(-0.12, -0.74, -0.26, -0.5, -0.35 + sw, -0.1); ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,.28)"; ctx.lineWidth = 0.015; ctx.beginPath(); ctx.moveTo(-0.06, -0.62); ctx.quadraticCurveTo(-0.16, -0.45, -0.24 + sw, -0.2); ctx.stroke();

    // quiver on the back
    ctx.save(); ctx.translate(-0.17, -0.68); ctx.rotate(-0.25);
    ctx.fillStyle = "#3a251c"; rr(ctx, -0.045, -0.13, 0.09, 0.3, 0.022); ctx.fill();
    ctx.fillStyle = isE ? trim : "#b3232a";
    for (var q = 0; q < 3; q++) { ctx.save(); ctx.translate(-0.028 + q * 0.028, -0.13); ctx.beginPath(); ctx.moveTo(-0.018, 0); ctx.lineTo(0, -0.085); ctx.lineTo(0.018, 0); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.restore();

    // legs and boots
    var legCol = isE ? pal.dark : "#201620";
    ctx.strokeStyle = legCol; ctx.lineWidth = 0.1;
    ctx.beginPath(); ctx.moveTo(-0.05, -0.46); ctx.lineTo(-0.09, -0.24); ctx.lineTo(-0.11, -0.06); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.05, -0.46); ctx.lineTo(0.08, -0.24); ctx.lineTo(0.1, -0.06); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.09)"; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(-0.03, -0.42); ctx.lineTo(-0.07, -0.25); ctx.stroke();
    ctx.strokeStyle = "#0d0a0f"; ctx.lineWidth = 0.088; ctx.beginPath(); ctx.moveTo(-0.11, -0.045); ctx.lineTo(-0.01, -0.035); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0.1, -0.045); ctx.lineTo(0.0, -0.035); ctx.stroke();
    ctx.strokeStyle = isE ? trim : "#8a6440"; ctx.lineWidth = 0.018; ctx.beginPath(); ctx.moveTo(-0.1, -0.085); ctx.lineTo(-0.055, -0.08); ctx.stroke();

    // torso
    var tg = ctx.createLinearGradient(-0.1, -0.8, 0.12, -0.44); tg.addColorStop(0, main); tg.addColorStop(1, dark);
    ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(-0.115, -0.78); ctx.quadraticCurveTo(0, -0.85, 0.12, -0.78); ctx.lineTo(0.1, -0.48); ctx.lineTo(0.06, -0.42); ctx.lineTo(-0.09, -0.42); ctx.lineTo(-0.125, -0.48); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 0.014; ctx.beginPath(); ctx.moveTo(-0.09, -0.46); ctx.lineTo(-0.1, -0.76); ctx.stroke();
    // belt
    ctx.fillStyle = "#1b1217"; rr(ctx, -0.115, -0.505, 0.23, 0.05, 0.015); ctx.fill(); ctx.fillStyle = trim; rr(ctx, -0.02, -0.512, 0.06, 0.062, 0.012); ctx.fill();

    // armor detail
    if (!isE) {
      if (o.armorId === "boneplate") {
        ctx.strokeStyle = "rgba(70,60,46,.6)"; ctx.lineWidth = 0.016;
        for (var rb = 0; rb < 3; rb++) { ctx.beginPath(); ctx.moveTo(-0.075, -0.73 + rb * 0.062); ctx.quadraticCurveTo(0.0, -0.695 + rb * 0.062, 0.085, -0.73 + rb * 0.062); ctx.stroke(); }
        ctx.strokeStyle = trim; ctx.lineWidth = 0.018; ctx.beginPath(); ctx.moveTo(-0.07, -0.79); ctx.quadraticCurveTo(0.0, -0.76, 0.08, -0.79); ctx.stroke();
      } else if (o.armorId === "emberweave") {
        glowOn("#ff8a3a", 0.1); ctx.strokeStyle = "#ff9a4a"; ctx.lineWidth = 0.02;
        ctx.beginPath(); ctx.moveTo(-0.07, -0.72); ctx.lineTo(0.07, -0.56); ctx.moveTo(0.07, -0.72); ctx.lineTo(-0.07, -0.56); ctx.stroke(); glowOff();
        ctx.fillStyle = "#ffb15c"; ctx.beginPath(); ctx.arc(0, -0.64, 0.028, 0, 6.29); ctx.fill();
      } else if (o.armorId === "mistcloak") {
        ctx.fillStyle = "rgba(190,230,238,.22)"; ctx.beginPath(); ctx.moveTo(-0.1, -0.77); ctx.quadraticCurveTo(0.0, -0.62, 0.1, -0.74); ctx.lineTo(0.08, -0.52); ctx.quadraticCurveTo(0, -0.64, -0.09, -0.52); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = trim; ctx.lineWidth = 0.018; ctx.beginPath(); ctx.moveTo(-0.05, -0.58); ctx.lineTo(0.05, -0.66); ctx.stroke();
      } else if (o.armorId === "thornhide") {
        ctx.fillStyle = "#9cbf6a"; ctx.beginPath(); ctx.moveTo(-0.09, -0.72); ctx.lineTo(0.0, -0.79); ctx.lineTo(0.09, -0.72); ctx.lineTo(0.0, -0.74); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#2f3f21"; ctx.beginPath(); ctx.moveTo(-0.02, -0.62); ctx.lineTo(0.03, -0.56); ctx.lineTo(-0.04, -0.56); ctx.closePath(); ctx.fill();
      } else if (o.armorId === "gravewarden") {
        glowOn("rgba(150,220,210,.55)", 0.1); ctx.strokeStyle = "#a8d8cf"; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(0, -0.73); ctx.lineTo(0.05, -0.65); ctx.lineTo(0, -0.57); ctx.lineTo(-0.05, -0.65); ctx.closePath(); ctx.stroke(); glowOff();
        ctx.beginPath(); ctx.moveTo(-0.05, -0.65); ctx.lineTo(0.05, -0.65); ctx.stroke();
      } else {
        ctx.strokeStyle = "#8a6440"; ctx.lineWidth = 0.022; ctx.beginPath(); ctx.moveTo(-0.09, -0.77); ctx.lineTo(0.06, -0.5); ctx.stroke();
        ctx.strokeStyle = "rgba(255,220,180,.25)"; ctx.lineWidth = 0.01; ctx.beginPath(); ctx.moveTo(-0.07, -0.75); ctx.lineTo(0.07, -0.51); ctx.stroke();
      }
    } else {
      ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.moveTo(-0.1, -0.76); ctx.lineTo(0.11, -0.76); ctx.lineTo(0.08, -0.52); ctx.lineTo(-0.09, -0.52); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = trim; ctx.lineWidth = 0.018; ctx.beginPath(); ctx.moveTo(-0.06, -0.74); ctx.lineTo(0.07, -0.74); ctx.stroke();
      if (o.boss) { ctx.beginPath(); ctx.moveTo(0, -0.72); ctx.lineTo(0.04, -0.64); ctx.lineTo(0, -0.56); ctx.lineTo(-0.04, -0.64); ctx.closePath(); ctx.stroke(); }
    }

    // pauldrons
    ctx.fillStyle = dark; ctx.strokeStyle = trim; ctx.lineWidth = 0.016;
    ctx.beginPath(); ctx.ellipse(-0.105, -0.775, 0.07, 0.055, -0.25, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0.115, -0.775, 0.065, 0.052, 0.25, 0, 6.29); ctx.fill(); ctx.stroke();
    if (!isE && o.armorId === "thornhide") { ctx.fillStyle = "#9cbf6a"; for (var sp = 0; sp < 3; sp++) { ctx.beginPath(); ctx.moveTo(-0.16 + sp * 0.05, -0.81); ctx.lineTo(-0.14 + sp * 0.05, -0.9); ctx.lineTo(-0.115 + sp * 0.05, -0.81); ctx.closePath(); ctx.fill(); } }
    if (isE && o.boss) { ctx.fillStyle = trim; for (var bs = 0; bs < 3; bs++) { ctx.beginPath(); ctx.moveTo(0.085 + bs * 0.036, -0.79); ctx.lineTo(0.095 + bs * 0.036, -0.87); ctx.lineTo(0.115 + bs * 0.036, -0.79); ctx.closePath(); ctx.fill(); } }

    // neck and head
    ctx.fillStyle = isE ? dark : "#c79a78"; rr(ctx, -0.028, -0.86, 0.065, 0.085, 0.02); ctx.fill();
    if (!isE) {
      ctx.fillStyle = cloak.c1; ctx.beginPath(); ctx.arc(-0.008, -0.9, 0.112, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-0.04, -0.99); ctx.quadraticCurveTo(-0.17, -0.92, -0.1, -0.78); ctx.quadraticCurveTo(-0.02, -0.82, 0.02, -0.85); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d9ad86"; ctx.beginPath(); ctx.ellipse(0.036, -0.895, 0.062, 0.076, 0.05, 0, 6.29); ctx.fill();
      ctx.fillStyle = "rgba(40,12,18,.3)"; ctx.beginPath(); ctx.ellipse(0.03, -0.925, 0.064, 0.042, 0.05, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#1c1216"; ctx.beginPath(); ctx.arc(0.064, -0.9, 0.012, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "#8a5a48"; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(0.05, -0.856); ctx.lineTo(0.075, -0.86); ctx.stroke();
      ctx.strokeStyle = cloak.c2; ctx.lineWidth = 0.022; ctx.beginPath(); ctx.moveTo(0.048, -0.982); ctx.quadraticCurveTo(0.11, -0.955, 0.098, -0.89); ctx.stroke();
    } else {
      drawEnemyHead(ctx, o, pal, dir);
    }

    // arms and bow
    var isCross = style === "heavy" || style === "arbalest" || style === "ballista";
    var gx = isCross ? 0.3 : 0.34, gy = -0.67;
    var handX = isCross ? gx - 0.045 - pose * 0.26 : gx - 0.045 - pose * 0.25;
    var sleeve = isE ? pal.dark : dark;
    ctx.strokeStyle = sleeve; ctx.lineWidth = 0.075;
    ctx.beginPath(); ctx.moveTo(-0.07, -0.735); ctx.quadraticCurveTo(-0.02, -0.62, handX, gy + 0.01); ctx.stroke();
    drawBowAt(ctx, style, gx, gy, pose, look, pal);
    ctx.strokeStyle = sleeve; ctx.lineWidth = 0.078;
    ctx.beginPath(); ctx.moveTo(0.08, -0.735); ctx.quadraticCurveTo(0.2, -0.72, gx - 0.02, gy); ctx.stroke();
    ctx.strokeStyle = trim; ctx.lineWidth = 0.018; ctx.beginPath(); ctx.moveTo(gx - 0.092, gy - 0.03); ctx.lineTo(gx - 0.082, gy + 0.035); ctx.stroke();
    ctx.fillStyle = isE ? pal.dark : "#3a241c"; ctx.beginPath(); ctx.arc(gx - 0.008, gy, 0.037, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(handX, gy + 0.01, 0.034, 0, 6.29); ctx.fill();

    ctx.restore();
  }
  function drawEnemyHead(ctx, o, pal, dir) {
    var glowOn = function (col, blur) { ctx.shadowColor = col; ctx.shadowBlur = blur; };
    var glowOff = function () { ctx.shadowBlur = 0; ctx.shadowColor = "transparent"; };
    var eyes = function (y, x1, x2, r) { glowOn(pal.glow, 0.05); ctx.fillStyle = pal.glow; ctx.beginPath(); ctx.arc(x1, y, r || 0.015, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(x2, y, r || 0.015, 0, 6.29); ctx.fill(); glowOff(); };
    var hoodBase = function (col) {
      ctx.fillStyle = col || pal.dark; ctx.beginPath(); ctx.arc(-0.008, -0.9, 0.118, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-0.04, -0.99); ctx.quadraticCurveTo(-0.17, -0.92, -0.1, -0.78); ctx.quadraticCurveTo(-0.02, -0.82, 0.02, -0.85); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#150f18"; ctx.beginPath(); ctx.ellipse(0.035, -0.895, 0.06, 0.072, 0.05, 0, 6.29); ctx.fill();
      ctx.strokeStyle = pal.main; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(0.05, -0.978); ctx.quadraticCurveTo(0.112, -0.95, 0.098, -0.885); ctx.stroke();
    };
    var helm = o.helm || "hood";
    if (helm === "nun") {
      ctx.fillStyle = "#d8d0c0"; ctx.beginPath(); ctx.ellipse(0.015, -0.885, 0.095, 0.11, 0.03, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#17131a"; ctx.beginPath(); ctx.ellipse(0.035, -0.893, 0.06, 0.072, 0.05, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#1b1620"; ctx.beginPath(); ctx.moveTo(-0.1, -0.88); ctx.quadraticCurveTo(-0.12, -1.01, 0.0, -1.04); ctx.quadraticCurveTo(0.1, -1.02, 0.115, -0.93); ctx.quadraticCurveTo(0.02, -0.99, -0.085, -0.86); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.ellipse(0.062, -0.885, 0.018, 0.026, 0, 0, 6.29); ctx.fill();
      eyes(-0.9, 0.035, 0.072, 0.012);
    } else if (helm === "bell") {
      var bg = ctx.createLinearGradient(0, -1.06, 0, -0.84); bg.addColorStop(0, pal.trim); bg.addColorStop(1, pal.dark);
      ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(-0.115, -0.86); ctx.quadraticCurveTo(-0.105, -1.02, 0.01, -1.055); ctx.quadraticCurveTo(0.125, -1.02, 0.135, -0.86); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.dark; rr(ctx, -0.128, -0.875, 0.278, 0.045, 0.02); ctx.fill();
      ctx.fillStyle = pal.trim; rr(ctx, -0.12, -0.868, 0.262, 0.012, 0.005); ctx.fill();
      ctx.fillStyle = "#241a12"; ctx.beginPath(); ctx.arc(0.015, -0.825, 0.028, 0, 6.29); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.26)"; ctx.beginPath(); ctx.ellipse(-0.01, -0.9, 0.05, 0.04, 0.2, 0, 6.29); ctx.fill();
      eyes(-0.885, 0.03, 0.07, 0.012);
    } else if (helm === "mitre") {
      hoodBase(pal.dark);
      ctx.fillStyle = "#efe6d2"; ctx.beginPath(); ctx.ellipse(0.02, -0.975, 0.075, 0.022, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = pal.main; ctx.beginPath(); ctx.moveTo(-0.075, -0.985); ctx.lineTo(0.0, -1.2); ctx.lineTo(0.085, -0.985); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = pal.trim; ctx.lineWidth = 0.018; ctx.beginPath(); ctx.moveTo(-0.075, -0.985); ctx.lineTo(0.0, -1.2); ctx.lineTo(0.085, -0.985); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0.0, -1.2); ctx.lineTo(0.01, -0.985); ctx.stroke();
      glowOn(pal.glow, 0.08); ctx.fillStyle = pal.glow; ctx.beginPath(); ctx.arc(0.005, -1.04, 0.022, 0, 6.29); ctx.fill(); glowOff();
      eyes(-0.9, 0.035, 0.075, 0.014);
    } else if (helm === "crown") {
      hoodBase(pal.dark);
      ctx.fillStyle = pal.main; ctx.beginPath(); ctx.moveTo(-0.09, -0.965); ctx.lineTo(-0.108, -1.085); ctx.lineTo(-0.05, -1.01); ctx.lineTo(0.0, -1.13); ctx.lineTo(0.05, -1.01); ctx.lineTo(0.108, -1.085); ctx.lineTo(0.092, -0.965); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = pal.trim; ctx.lineWidth = 0.016; ctx.stroke();
      glowOn(pal.glow, 0.08); ctx.fillStyle = pal.glow; var cpts = [[-0.108, -1.085], [0.0, -1.13], [0.108, -1.085]]; for (var ci = 0; ci < 3; ci++) { ctx.beginPath(); ctx.arc(cpts[ci][0], cpts[ci][1], 0.016, 0, 6.29); ctx.fill(); } glowOff();
      eyes(-0.9, 0.035, 0.075, 0.015);
    } else if (helm === "veil") {
      hoodBase(pal.dark);
      ctx.fillStyle = "rgba(228,220,204,.82)"; ctx.beginPath(); ctx.moveTo(-0.03, -0.975); ctx.lineTo(0.1, -0.945); ctx.lineTo(0.11, -0.8); ctx.lineTo(0.07, -0.84); ctx.lineTo(0.035, -0.78); ctx.lineTo(0.0, -0.83); ctx.lineTo(-0.045, -0.82); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(40,32,40,.45)"; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(0.035, -0.94); ctx.lineTo(0.03, -0.81); ctx.moveTo(0.07, -0.93); ctx.lineTo(0.075, -0.83); ctx.stroke();
      eyes(-0.9, 0.03, 0.072, 0.014);
    } else if (helm === "skull") {
      ctx.fillStyle = "#e9dcc4"; ctx.beginPath(); ctx.arc(0.012, -0.91, 0.088, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#e9dcc4"; rr(ctx, 0.0, -0.855, 0.085, 0.06, 0.02); ctx.fill();
      ctx.fillStyle = "#1b141b"; ctx.beginPath(); ctx.ellipse(0.028, -0.915, 0.026, 0.03, 0.2, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.ellipse(0.075, -0.915, 0.02, 0.028, -0.1, 0, 6.29); ctx.fill();
      ctx.fillStyle = "#2a1c18"; ctx.beginPath(); ctx.moveTo(0.045, -0.888); ctx.lineTo(0.06, -0.862); ctx.lineTo(0.07, -0.888); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#4a3a32"; ctx.lineWidth = 0.012; for (var sk = 0; sk < 3; sk++) { ctx.beginPath(); ctx.moveTo(0.015 + sk * 0.024, -0.82); ctx.lineTo(0.015 + sk * 0.024, -0.798); ctx.stroke(); }
      eyes(-0.915, 0.028, 0.075, 0.011);
    } else if (helm === "antler") {
      hoodBase(pal.main);
      ctx.strokeStyle = "#ecdbb4"; ctx.lineWidth = 0.024; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(-0.04, -0.985); ctx.quadraticCurveTo(-0.11, -1.06, -0.1, -1.15); ctx.moveTo(-0.078, -1.04); ctx.lineTo(-0.16, -1.075); ctx.moveTo(-0.095, -1.1); ctx.lineTo(-0.06, -1.17); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0.05, -0.985); ctx.quadraticCurveTo(0.12, -1.05, 0.11, -1.15); ctx.moveTo(0.088, -1.04); ctx.lineTo(0.17, -1.08); ctx.moveTo(0.1, -1.1); ctx.lineTo(0.07, -1.17); ctx.stroke();
      eyes(-0.9, 0.035, 0.075, 0.017);
    } else if (helm === "twins") {
      ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.arc(-0.085, -0.955, 0.082, 0, 6.29); ctx.fill();
      ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.ellipse(-0.07, -0.955, 0.05, 0.058, 0, 0, 6.29); ctx.fill();
      eyes(-0.96, -0.09, -0.052, 0.011);
      hoodBase(pal.main);
      ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.ellipse(0.038, -0.895, 0.058, 0.07, 0.05, 0, 6.29); ctx.fill();
      eyes(-0.905, 0.025, 0.065, 0.012);
      ctx.strokeStyle = "rgba(30,20,28,.55)"; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(0.02, -0.895); ctx.lineTo(0.07, -0.9); ctx.stroke();
    } else {
      hoodBase(pal.dark);
      eyes(-0.9, 0.035, 0.075, 0.014);
    }
  }

  function drawRat(ctx, o) {
    var S0 = o.S, dir = o.facing || 1, pose = o.pose || 0, pal = PAL[o.palette] || PAL.ash;
    ctx.save(); ctx.translate(o.x, o.feetY); ctx.scale(dir * S0, S0); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(0, 0.015, 0.34, 0.06, 0, 0, 6.29); ctx.fill();
    // tail
    ctx.strokeStyle = "#8a6a60"; ctx.lineWidth = 0.036; ctx.beginPath(); ctx.moveTo(-0.2, -0.13); ctx.bezierCurveTo(-0.36, -0.08, -0.42, -0.22, -0.54, -0.06); ctx.stroke();
    // hind leg
    ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.ellipse(-0.1, -0.2, 0.17, 0.15, 0, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.ellipse(-0.07, -0.04, 0.1, 0.036, 0, 0, 6.29); ctx.fill();
    // body
    var bg = ctx.createLinearGradient(-0.2, -0.55, 0.2, -0.1); bg.addColorStop(0, pal.main); bg.addColorStop(1, pal.dark);
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, -0.34, 0.23, 0.235, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(235,225,205,.14)"; ctx.beginPath(); ctx.ellipse(0.06, -0.28, 0.14, 0.15, 0, 0, 6.29); ctx.fill();
    // fur tufts
    ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = 0.018; ctx.beginPath(); ctx.moveTo(-0.14, -0.42); ctx.lineTo(-0.19, -0.46); ctx.moveTo(-0.1, -0.28); ctx.lineTo(-0.15, -0.3); ctx.stroke();
    // front leg
    ctx.strokeStyle = pal.dark; ctx.lineWidth = 0.058; ctx.beginPath(); ctx.moveTo(0.12, -0.28); ctx.quadraticCurveTo(0.15, -0.18, 0.17, -0.05); ctx.stroke();
    ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.ellipse(0.18, -0.04, 0.08, 0.032, 0, 0, 6.29); ctx.fill();
    // quiver on back
    ctx.save(); ctx.translate(-0.2, -0.42); ctx.rotate(-0.5);
    ctx.fillStyle = "#3a251c"; rr(ctx, -0.04, -0.12, 0.08, 0.26, 0.02); ctx.fill(); ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.moveTo(-0.02, -0.12); ctx.lineTo(0, -0.2); ctx.lineTo(0.02, -0.12); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(0.02, -0.12); ctx.lineTo(0.04, -0.19); ctx.lineTo(0.05, -0.12); ctx.closePath(); ctx.fill();
    ctx.restore();
    // head
    ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.arc(-0.01, -0.74, 0.078, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0.1, -0.78, 0.07, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#b3747a"; ctx.beginPath(); ctx.arc(-0.01, -0.74, 0.042, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0.1, -0.78, 0.038, 0, 6.29); ctx.fill();
    ctx.fillStyle = pal.main; ctx.beginPath(); ctx.arc(0.14, -0.6, 0.16, 0, 6.29); ctx.fill();
    ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.ellipse(0.28, -0.55, 0.11, 0.075, 0.05, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#2a1a1e"; ctx.beginPath(); ctx.arc(0.38, -0.545, 0.022, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#f3ead8"; ctx.beginPath(); ctx.moveTo(0.3, -0.52); ctx.lineTo(0.32, -0.46); ctx.lineTo(0.335, -0.52); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(0.345, -0.515); ctx.lineTo(0.36, -0.46); ctx.lineTo(0.372, -0.52); ctx.closePath(); ctx.fill();
    ctx.shadowColor = "#ff4a3a"; ctx.shadowBlur = 0.05; ctx.fillStyle = "#ff6a52"; ctx.beginPath(); ctx.arc(0.19, -0.65, 0.024, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0.272, -0.618, 0.018, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
    ctx.strokeStyle = "rgba(235,225,205,.5)"; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(0.33, -0.54); ctx.lineTo(0.43, -0.57); ctx.moveTo(0.33, -0.53); ctx.lineTo(0.44, -0.52); ctx.stroke();
    // arms and bow
    ctx.strokeStyle = pal.dark; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.moveTo(0.08, -0.4); ctx.quadraticCurveTo(0.14, -0.36, 0.26, -0.42); ctx.stroke();
    drawBowAt(ctx, "shortbow", 0.34, -0.44, pose, null, pal);
    ctx.strokeStyle = pal.main; ctx.lineWidth = 0.055; ctx.beginPath(); ctx.moveTo(0.1, -0.42); ctx.quadraticCurveTo(0.2, -0.46, 0.33, -0.44); ctx.stroke();
    ctx.restore();
  }
  function drawHound(ctx, o) {
    var S0 = o.S, dir = o.facing || 1, pose = o.pose || 0, pal = PAL[o.palette] || PAL.teal, t = o.t || 0;
    ctx.save(); ctx.translate(o.x, o.feetY); ctx.scale(dir * S0, S0); ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(0, 0.015, 0.5, 0.065, 0, 0, 6.29); ctx.fill();
    var wag = Math.sin(t * 3) * 0.05;
    ctx.strokeStyle = pal.dark; ctx.lineWidth = 0.04; ctx.beginPath(); ctx.moveTo(-0.3, -0.38); ctx.quadraticCurveTo(-0.46, -0.5, -0.56, -0.4 + wag); ctx.stroke();
    ctx.fillStyle = "#9c7a5c"; ctx.beginPath(); ctx.moveTo(-0.56, -0.4 + wag); ctx.lineTo(-0.62, -0.44 + wag); ctx.lineTo(-0.56, -0.36 + wag); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pal.dark; ctx.lineWidth = 0.056;
    ctx.beginPath(); ctx.moveTo(-0.26, -0.32); ctx.lineTo(-0.31, -0.1); ctx.lineTo(-0.29, -0.04); ctx.moveTo(-0.16, -0.3); ctx.lineTo(-0.14, -0.08); ctx.lineTo(-0.13, -0.04); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0.13, -0.3); ctx.lineTo(0.15, -0.08); ctx.lineTo(0.16, -0.04); ctx.moveTo(0.24, -0.3); ctx.lineTo(0.3, -0.08); ctx.lineTo(0.33, -0.04); ctx.stroke();
    ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.ellipse(-0.26, -0.035, 0.075, 0.03, 0, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.ellipse(0.19, -0.035, 0.075, 0.03, 0, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.ellipse(0.35, -0.035, 0.075, 0.03, 0, 0, 6.29); ctx.fill();
    var bg = ctx.createLinearGradient(0, -0.52, 0, -0.14); bg.addColorStop(0, pal.main); bg.addColorStop(1, pal.dark);
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, -0.33, 0.34, 0.18, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "rgba(225,240,230,.12)"; ctx.beginPath(); ctx.ellipse(0.02, -0.25, 0.25, 0.085, 0, 0, 6.29); ctx.fill();
    // spines along the back
    for (var i = 0; i < 9; i++) {
      var bx = -0.27 + i * 0.062, top = -0.33 - 0.18 * Math.sqrt(Math.max(0, 1 - Math.pow(bx / 0.35, 2)));
      ctx.fillStyle = i % 2 ? pal.dark : "#141c1c"; ctx.beginPath(); ctx.moveTo(bx - 0.03, top + 0.015); ctx.lineTo(bx + 0.01, top - 0.085 - (i % 3) * 0.02); ctx.lineTo(bx + 0.035, top + 0.02); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(150,220,210,.35)"; ctx.lineWidth = 0.01; ctx.beginPath(); ctx.moveTo(bx + 0.01, top - 0.085 - (i % 3) * 0.02); ctx.lineTo(bx + 0.035, top + 0.02); ctx.stroke();
    }
    // neck and head
    ctx.strokeStyle = pal.main; ctx.lineWidth = 0.13; ctx.beginPath(); ctx.moveTo(0.22, -0.4); ctx.lineTo(0.34, -0.5); ctx.stroke();
    ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.moveTo(0.31, -0.62); ctx.lineTo(0.29, -0.72); ctx.lineTo(0.37, -0.65); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.main; ctx.beginPath(); ctx.ellipse(0.4, -0.55, 0.14, 0.105, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = pal.trim; ctx.beginPath(); ctx.ellipse(0.51, -0.51, 0.09, 0.058, 0.06, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#1d1418"; ctx.beginPath(); ctx.arc(0.59, -0.505, 0.026, 0, 6.29); ctx.fill();
    ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.ellipse(0.49, -0.45, 0.08, 0.03, 0.1, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#f3ead8"; for (var tt = 0; tt < 4; tt++) { ctx.beginPath(); ctx.moveTo(0.455 + tt * 0.028, -0.475); ctx.lineTo(0.467 + tt * 0.028, -0.515); ctx.lineTo(0.479 + tt * 0.028, -0.475); ctx.closePath(); ctx.fill(); }
    ctx.shadowColor = pal.glow; ctx.shadowBlur = 0.05; ctx.fillStyle = pal.glow; ctx.beginPath(); ctx.arc(0.41, -0.6, 0.022, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0.365, -0.595, 0.015, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
    // salt crust
    ctx.fillStyle = "rgba(235,240,238,.55)"; ctx.beginPath(); ctx.arc(0.47, -0.67, 0.022, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(0.23, -0.47, 0.015, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(-0.1, -0.49, 0.018, 0, 6.29); ctx.fill();
    // harness bow
    ctx.strokeStyle = "#b3232a"; ctx.lineWidth = 0.024; ctx.beginPath(); ctx.moveTo(0.2, -0.46); ctx.lineTo(0.44, -0.38); ctx.stroke();
    drawBowAt(ctx, "shortbow", 0.5, -0.4, pose, null, pal);
    ctx.restore();
  }

  /* ============================================================
     PREVIEWS AND LAYOUT
     ============================================================ */
  function drawHeroInto(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    var g = ctx.createRadialGradient(w * 0.5, h * 0.38, 6, w * 0.5, h * 0.5, w * 0.78); g.addColorStop(0, "#4a1a26"); g.addColorStop(0.55, "#1b0f18"); g.addColorStop(1, "#0d0810");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(0,0,0,.32)"; ctx.beginPath(); ctx.moveTo(w * 0.06, h); ctx.lineTo(w * 0.06, h * 0.42); ctx.quadraticCurveTo(w * 0.5, h * 0.08, w * 0.94, h * 0.42); ctx.lineTo(w * 0.94, h); ctx.closePath(); ctx.fill();
    var fg = ctx.createLinearGradient(0, h - 34, 0, h); fg.addColorStop(0, "#241019"); fg.addColorStop(1, "#0a0609"); ctx.fillStyle = fg; ctx.fillRect(0, h - 24, w, 24);
    ctx.strokeStyle = "rgba(232,163,61,.25)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, h - 24); ctx.lineTo(w, h - 24); ctx.stroke();
    ctx.fillStyle = "rgba(255,170,90,.7)"; for (var i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc((i * 47 + 13) % w, (h - 30) - ((i * 31 + 17) % (h - 60)), 1 + (i % 2) * 0.7, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = "rgba(10,6,10,.65)"; ctx.beginPath(); ctx.ellipse(w * 0.34, h - 20, 46, 7, 0, 0, 6.29); ctx.fill();
    drawArcher(ctx, { x: w * 0.34, feetY: h - 20, S: 106, facing: 1, cloak: D.CLOAKS[S.equip.cloak], armorId: S.equip.armor, bowId: S.equip.bow, pose: 0.35, t: 1.2, seed: 1 });
    var vg = ctx.createRadialGradient(w * 0.5, h * 0.5, h * 0.3, w * 0.5, h * 0.5, w * 0.82); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
  }
  function setupPreviewCanvas(cv) {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(150 * dpr) || cv.height !== Math.round(178 * dpr)) { cv.width = Math.round(150 * dpr); cv.height = Math.round(178 * dpr); }
    var ctx = cv.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return ctx;
  }
  function drawHeroPreview() { var cv = $("heroCv"); if (!cv) return; try { drawHeroInto(setupPreviewCanvas(cv), 150, 178); } catch (e) {} }
  function drawLoadPreview() { var cv = $("loadCv"); if (!cv) return; try { drawHeroInto(setupPreviewCanvas(cv), 150, 178); } catch (e) {} }

  function initMotes() {
    B.motes = [];
    for (var i = 0; i < 26; i++) B.motes.push({ x: Math.random() * B.W, y: Math.random() * B.H * 0.82, vx: (Math.random() - 0.5) * 10, vy: -6 - Math.random() * 22, size: 1 + Math.random() * 2.2, phase: Math.random() * 6.28, ember: Math.random() < 0.45, f: 0.5 + Math.random() });
  }
  function resizeFight() {
    var cv = $("fightCv"); if (!cv) return;
    var r = cv.getBoundingClientRect();
    B.W = Math.max(280, Math.round(r.width || window.innerWidth || 390));
    B.H = Math.max(420, Math.round(r.height || window.innerHeight || 700));
    B.dpr = Math.min(2, window.devicePixelRatio || 1);
    var cw = Math.round(B.W * B.dpr), ch = Math.round(B.H * B.dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    B.baseGroundY = B.H - clamp(B.H * 0.25, 124, 200);
    B.groundY = B.baseGroundY;
    B.baseS = Math.min(clamp(B.H * 0.2, 92, 150), B.W * 0.30);
    B.S = B.baseS;
    B.px = B.W * 0.09;
    layoutRange();
    B.bg = null; B.arenaKey = "";
    initMotes();
  }

  function seeded(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function buildBackground() {
    var key = B.W + "x" + B.H + "|" + B.chapter + "|" + Math.round(B.groundY);
    if (B.bg && B.arenaKey === key) return B.bg;
    var c = document.createElement("canvas"); c.width = Math.round(B.W * B.dpr); c.height = Math.round(B.H * B.dpr);
    var x = c.getContext("2d"); x.setTransform(B.dpr, 0, 0, B.dpr, 0, 0);
    drawScene(x, B.W, B.H, B.groundY, B.chapter);
    B.bg = c; B.arenaKey = key; return c;
  }
  function drawScene(ctx, W, H, gy, ch) {
    var i, x, rnd = seeded(9173 + ch * 31), skies = [["#050b12", "#102228", "#2c3f38"], ["#100609", "#361014", "#8a3d18"], ["#090c16", "#222a3a", "#7a7782"], ["#0c050e", "#2c0d1b", "#551a28"]][ch] || ["#0c050e", "#2c0d1b", "#551a28"];
    // sky
    var sg = ctx.createLinearGradient(0, 0, 0, gy + 10); sg.addColorStop(0, skies[0]); sg.addColorStop(0.62, skies[1]); sg.addColorStop(1, skies[2]); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, gy + 12);
    // stars
    for (i = 0; i < 46; i++) { x = rnd() * W; var sy = rnd() * gy * 0.62, ss = 0.5 + rnd() * 1.3; ctx.globalAlpha = 0.25 + rnd() * 0.55; ctx.fillStyle = "#efe4d2"; ctx.fillRect(x, sy, ss, ss); }
    ctx.globalAlpha = 1;
    if (ch === 0) {
      var mx = W * 0.72, my = gy * 0.34, mr = Math.min(W, H) * 0.155;
      var hg = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3.4); hg.addColorStop(0, "rgba(200,50,50,.34)"); hg.addColorStop(0.5, "rgba(120,25,35,.14)"); hg.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = hg; ctx.fillRect(0, 0, W, gy);
      var mg = ctx.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr); mg.addColorStop(0, "#f8e6c8"); mg.addColorStop(0.55, "#e0a274"); mg.addColorStop(1, "#a51f29"); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.29); ctx.fill();
      ctx.fillStyle = "rgba(110,30,30,.22)"; ctx.beginPath(); ctx.arc(mx - mr * 0.3, my - mr * 0.15, mr * 0.2, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(mx + mr * 0.25, my + mr * 0.25, mr * 0.14, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(mx + mr * 0.05, my - mr * 0.42, mr * 0.1, 0, 6.29); ctx.fill();
    } else if (ch === 1) {
      var fg1 = ctx.createRadialGradient(W * 0.56, gy, 8, W * 0.56, gy, gy * 1.0); fg1.addColorStop(0, "rgba(255,140,50,.55)"); fg1.addColorStop(0.4, "rgba(200,60,25,.22)"); fg1.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = fg1; ctx.fillRect(0, 0, W, gy + 10);
    } else if (ch === 2) {
      var sx = W * 0.25, sy2 = gy * 0.3, sr = Math.min(W, H) * 0.11;
      var hg2 = ctx.createRadialGradient(sx, sy2, sr * 0.6, sx, sy2, sr * 3); hg2.addColorStop(0, "rgba(230,225,215,.25)"); hg2.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = hg2; ctx.fillRect(0, 0, W, gy);
      var sg2 = ctx.createRadialGradient(sx - sr * 0.3, sy2 - sr * 0.3, sr * 0.1, sx, sy2, sr); sg2.addColorStop(0, "#f2eee4"); sg2.addColorStop(1, "#a7a5ad"); ctx.fillStyle = sg2; ctx.beginPath(); ctx.arc(sx, sy2, sr, 0, 6.29); ctx.fill();
    } else {
      var ex = W * 0.5, ey = gy * 0.25, er = Math.min(W, H) * 0.125;
      var hg3 = ctx.createRadialGradient(ex, ey, er * 0.8, ex, ey, er * 3.8); hg3.addColorStop(0, "rgba(230,60,60,.42)"); hg3.addColorStop(0.45, "rgba(140,20,40,.16)"); hg3.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = hg3; ctx.fillRect(0, 0, W, gy);
      ctx.fillStyle = "#07040a"; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 6.29); ctx.fill(); ctx.strokeStyle = "#e04a44"; ctx.lineWidth = 2.5; ctx.shadowColor = "#e04a44"; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 6.29); ctx.stroke(); ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
    }
    // horizon mist
    var mist = ctx.createLinearGradient(0, gy - 46, 0, gy + 14); mist.addColorStop(0, "rgba(170,170,175,0)"); mist.addColorStop(0.7, ch === 1 ? "rgba(190,110,70,.16)" : "rgba(170,185,185,.12)"); mist.addColorStop(1, "rgba(170,180,180,0)"); ctx.fillStyle = mist; ctx.fillRect(0, gy - 46, W, 64);

    if (ch === 0) {
      // low fen treeline and ruined Marrow's Rest
      ctx.fillStyle = "#0b1619"; ctx.beginPath(); ctx.moveTo(0, gy + 4); ctx.lineTo(0, gy - 26); for (i = 1; i <= 10; i++) ctx.lineTo(W * i / 10, gy - 20 - Math.sin(i * 1.7) * 9 - rnd() * 8); ctx.lineTo(W, gy + 4); ctx.closePath(); ctx.fill();
      // ruined tower + burnt roofs (left of centre, behind the player)
      ctx.fillStyle = "#060d10";
      ctx.beginPath(); ctx.moveTo(W * 0.03, gy); ctx.lineTo(W * 0.03, gy - 52); ctx.lineTo(W * 0.065, gy - 86); ctx.lineTo(W * 0.085, gy - 60); ctx.lineTo(W * 0.105, gy - 64); ctx.lineTo(W * 0.115, gy - 30); ctx.lineTo(W * 0.16, gy - 26); ctx.lineTo(W * 0.165, gy - 44); ctx.lineTo(W * 0.19, gy - 20); ctx.lineTo(W * 0.23, gy - 22); ctx.lineTo(W * 0.24, gy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#060d10"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W * 0.06, gy - 82); ctx.lineTo(W * 0.082, gy - 98); ctx.moveTo(W * 0.07, gy - 78); ctx.lineTo(W * 0.048, gy - 90); ctx.moveTo(W * 0.16, gy - 40); ctx.lineTo(W * 0.175, gy - 56); ctx.stroke();
      // smoke glow over the ruin
      var sm = ctx.createRadialGradient(W * 0.13, gy - 62, 2, W * 0.13, gy - 62, 46); sm.addColorStop(0, "rgba(255,130,50,.22)"); sm.addColorStop(1, "rgba(255,100,40,0)"); ctx.fillStyle = sm; ctx.fillRect(0, gy - 110, W * 0.35, 110);
      // dead trees
      for (i = 0; i < 6; i++) {
        var tx = W * (0.3 + i * 0.125) + rnd() * 10, th = 34 + rnd() * 34;
        ctx.strokeStyle = "#080f12"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, gy + 2); ctx.quadraticCurveTo(tx - 4, gy - th * 0.5, tx + 2, gy - th); ctx.stroke();
        ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(tx - 1, gy - th * 0.62); ctx.lineTo(tx - 13, gy - th * 0.82); ctx.moveTo(tx + 1, gy - th * 0.78); ctx.lineTo(tx + 12, gy - th * 0.96); ctx.moveTo(tx - 6, gy - th * 0.72); ctx.lineTo(tx - 7, gy - th * 0.9); ctx.stroke();
      }
      // reeds along the bank
      ctx.strokeStyle = "rgba(18,30,28,.9)"; ctx.lineWidth = 1.4;
      for (i = 0; i < 26; i++) { var rx = rnd() * W, rh = 10 + rnd() * 22; ctx.beginPath(); ctx.moveTo(rx, gy + 4); ctx.quadraticCurveTo(rx + rnd() * 6 - 3, gy - rh * 0.5, rx + rnd() * 10 - 5, gy - rh); ctx.stroke(); }
    } else if (ch === 1) {
      // burning Bellwood: rooftops, great abbey, gallows trees
      ctx.fillStyle = "#120a0d"; ctx.beginPath(); ctx.moveTo(0, gy + 4); ctx.lineTo(0, gy - 24);
      for (i = 0; i < 12; i++) { var bx = W * i / 12 + 8, bw = W / 12, bh = 16 + ((i * 7) % 5) * 5; ctx.lineTo(bx, gy - bh); ctx.lineTo(bx + bw * 0.45, gy - bh - 13); ctx.lineTo(bx + bw * 0.6, gy - bh - 6); ctx.lineTo(bx + bw * 0.72, gy - bh - 12); ctx.lineTo(bx + bw * 0.9, gy - bh); }
      ctx.lineTo(W, gy + 4); ctx.closePath(); ctx.fill();
      // cathedral
      var cx = W * 0.58;
      ctx.fillStyle = "#0a0609";
      ctx.beginPath(); ctx.moveTo(cx - 66, gy); ctx.lineTo(cx - 66, gy - 62); ctx.lineTo(cx - 40, gy - 78); ctx.lineTo(cx - 16, gy - 78); ctx.lineTo(cx - 16, gy - 102); ctx.lineTo(cx - 6, gy - 102); ctx.lineTo(cx + 2, gy - 146); ctx.lineTo(cx + 10, gy - 102); ctx.lineTo(cx + 20, gy - 102); ctx.lineTo(cx + 20, gy - 78); ctx.lineTo(cx + 46, gy - 78); ctx.lineTo(cx + 46, gy - 60); ctx.lineTo(cx + 70, gy - 60); ctx.lineTo(cx + 70, gy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#080508"; ctx.beginPath(); ctx.moveTo(cx - 30, gy - 78); ctx.lineTo(cx - 2, gy - 112); ctx.lineTo(cx + 26, gy - 78); ctx.closePath(); ctx.fill();
      // rose window
      var rg = ctx.createRadialGradient(cx, gy - 62, 2, cx, gy - 62, 22); rg.addColorStop(0, "rgba(255,190,90,.95)"); rg.addColorStop(0.5, "rgba(235,90,40,.6)"); rg.addColorStop(1, "rgba(180,40,30,0)"); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, gy - 62, 22, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "rgba(20,10,12,.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, gy - 62, 12, 0, 6.29); ctx.moveTo(cx - 17, gy - 62); ctx.lineTo(cx + 17, gy - 62); ctx.moveTo(cx, gy - 79); ctx.lineTo(cx, gy - 45); ctx.stroke();
      // flying buttresses
      ctx.strokeStyle = "#0a0609"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 48, gy - 66); ctx.quadraticCurveTo(cx - 62, gy - 48, cx - 64, gy); ctx.moveTo(cx + 52, gy - 64); ctx.quadraticCurveTo(cx + 62, gy - 44, cx + 64, gy); ctx.stroke();
      // bell tower window glows
      ctx.fillStyle = "rgba(255,170,80,.7)"; rr(ctx, cx - 2, gy - 98, 8, 15, 4); ctx.fill();
      // gallows trees on the left
      for (i = 0; i < 3; i++) {
        var gx = W * (0.12 + i * 0.12), gh = 54 + i * 12;
        ctx.strokeStyle = "#070509"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(gx, gy + 2); ctx.lineTo(gx + (i - 1) * 4, gy - gh); ctx.moveTo(gx + (i - 1) * 3, gy - gh + 6); ctx.lineTo(gx + 22, gy - gh); ctx.quadraticCurveTo(gx + 40, gy - gh - 4, gx + 46, gy - gh - 14); ctx.stroke();
        ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(gx + 30, gy - gh + 2); ctx.lineTo(gx + 30, gy - gh + 20); ctx.stroke(); ctx.fillStyle = "#070509"; ctx.beginPath(); ctx.ellipse(gx + 30, gy - gh + 28, 4, 9, 0, 0, 6.29); ctx.fill();
      }
      // embers in the air
      ctx.fillStyle = "rgba(255,160,80,.8)"; for (i = 0; i < 22; i++) { ctx.beginPath(); ctx.arc(rnd() * W, rnd() * gy * 0.8, 0.7 + rnd() * 1.3, 0, 6.29); ctx.fill(); }
      // smoke columns
      for (i = 0; i < 5; i++) { var sx2 = W * (0.1 + i * 0.2) + rnd() * 20, sh = 60 + rnd() * 60; ctx.fillStyle = "rgba(30,18,22,.28)"; ctx.beginPath(); ctx.ellipse(sx2, gy - 40 - sh * 0.4, 8 + i * 2, sh * 0.55, 0.15, 0, 6.29); ctx.fill(); }
    } else if (ch === 2) {
      // far mountains and the Cradle silhouette
      ctx.fillStyle = "#141a2a"; ctx.beginPath(); ctx.moveTo(0, gy + 2); ctx.lineTo(0, gy - 38); for (i = 1; i <= 8; i++) ctx.lineTo(W * i / 8, gy - 26 - Math.sin(i * 2.1 + 1) * 16 - rnd() * 10); ctx.lineTo(W, gy + 2); ctx.closePath(); ctx.fill();
      var kx = W * 0.8;
      ctx.fillStyle = "#0c111d"; ctx.beginPath(); ctx.moveTo(kx - 42, gy); ctx.lineTo(kx - 34, gy - 52); ctx.lineTo(kx - 22, gy - 58); ctx.lineTo(kx - 16, gy - 104); ctx.lineTo(kx - 6, gy - 96); ctx.lineTo(kx, gy - 148); ctx.lineTo(kx + 7, gy - 98); ctx.lineTo(kx + 15, gy - 108); ctx.lineTo(kx + 22, gy - 60); ctx.lineTo(kx + 36, gy - 54); ctx.lineTo(kx + 44, gy); ctx.closePath(); ctx.fill();
      // rib-like arches around the Cradle
      ctx.strokeStyle = "rgba(180,180,190,.2)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(kx - 34, gy - 44); ctx.quadraticCurveTo(kx - 62, gy - 66, kx - 54, gy - 96); ctx.moveTo(kx + 34, gy - 44); ctx.quadraticCurveTo(kx + 62, gy - 66, kx + 54, gy - 96); ctx.stroke();
      // salt haze
      ctx.fillStyle = "rgba(220,220,220,.12)"; ctx.beginPath(); ctx.ellipse(W * 0.5, gy - 6, W * 0.55, 16, 0, 0, 6.29); ctx.fill();
      // leaning gallows
      for (i = 0; i < 3; i++) {
        var px2 = W * (0.2 + i * 0.27), lean = (i - 1) * 14, ph = 78 + (i % 2) * 20;
        ctx.strokeStyle = "#0d0c12"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(px2, gy + 3); ctx.lineTo(px2 + lean, gy - ph); ctx.stroke();
        ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(px2 + lean * 0.92, gy - ph + 10); ctx.lineTo(px2 + lean + 30, gy - ph + 2); ctx.stroke();
        ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px2 + lean + 22, gy - ph + 4); ctx.lineTo(px2 + lean + 22, gy - ph + 25); ctx.stroke();
        ctx.fillStyle = "#0d0c12"; ctx.beginPath(); ctx.ellipse(px2 + lean + 22, gy - ph + 34, 4.5, 10, 0.1, 0, 6.29); ctx.fill();
        ctx.fillStyle = "rgba(235,232,225,.5)"; ctx.beginPath(); ctx.arc(px2 + lean + 5, gy - ph + 20, 1.4, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(px2 + lean + 7, gy - ph + 30, 1.2, 0, 6.29); ctx.fill();
      }
      // scattered bones on the salt
      ctx.strokeStyle = "rgba(225,220,205,.35)"; ctx.lineWidth = 2; for (i = 0; i < 12; i++) { var bxx = rnd() * W, byy = gy - 6 - rnd() * 22; ctx.beginPath(); ctx.moveTo(bxx, byy); ctx.lineTo(bxx + 8 + rnd() * 9, byy - 2 - rnd() * 3); ctx.stroke(); }
    } else {
      // Cradle of Ribs: enormous ribcage and broken arch
      for (var rb = 0; rb < 5; rb++) {
        var off = rb * 14, col = rb === 0 ? "#3c1d24" : "#2c141c", lw = 13 - rb * 1.8;
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-10 + off, gy + 6); ctx.bezierCurveTo(-10 + off, gy - 130 - rb * 6, W * 0.26 + off, gy * 0.2 + rb * 6, W * 0.38 + off, gy * 0.44); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W + 10 - off, gy + 6); ctx.bezierCurveTo(W + 10 - off, gy - 130 - rb * 6, W * 0.74 - off, gy * 0.2 + rb * 6, W * 0.62 - off, gy * 0.44); ctx.stroke();
        ctx.strokeStyle = "rgba(232,200,180,.12)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-10 + off - 2, gy + 4); ctx.bezierCurveTo(-10 + off - 2, gy - 128 - rb * 6, W * 0.26 + off - 2, gy * 0.2 + rb * 6, W * 0.38 + off - 2, gy * 0.44); ctx.stroke();
      }
      // spine of the fallen hart rising behind the arena
      ctx.fillStyle = "#200d15"; ctx.beginPath(); ctx.moveTo(W * 0.44, gy + 4); ctx.quadraticCurveTo(W * 0.47, gy * 0.44, W * 0.5, gy * 0.26); ctx.quadraticCurveTo(W * 0.53, gy * 0.44, W * 0.56, gy + 4); ctx.closePath(); ctx.fill();
      // ruined gothic arch
      var ax = W * 0.5, ay = gy - 4;
      ctx.strokeStyle = "#190b11"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(ax - 86, ay); ctx.lineTo(ax - 86, ay - 78); ctx.quadraticCurveTo(ax - 74, ay - 118, ax - 26, ay - 126); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax + 86, ay); ctx.lineTo(ax + 86, ay - 70); ctx.quadraticCurveTo(ax + 78, ay - 104, ax + 40, ay - 114); ctx.stroke();
      ctx.fillStyle = "#170a10"; ctx.beginPath(); ctx.moveTo(ax - 86, ay); ctx.lineTo(ax - 86, ay - 78); ctx.quadraticCurveTo(ax - 74, ay - 118, ax - 26, ay - 126); ctx.lineTo(ax - 30, ay - 104); ctx.quadraticCurveTo(ax - 66, ay - 92, ax - 72, ay); ctx.closePath(); ctx.fill();
      // rose window fragment
      ctx.fillStyle = "rgba(90,25,35,.5)"; ctx.beginPath(); ctx.arc(ax, ay - 96, 20, 0, 6.29); ctx.fill();
      ctx.strokeStyle = "rgba(232,170,90,.4)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(ax, ay - 96, 20, 0, 6.29); ctx.moveTo(ax - 20, ay - 96); ctx.lineTo(ax + 20, ay - 96); ctx.moveTo(ax, ay - 116); ctx.lineTo(ax, ay - 76); ctx.stroke();
      // candles
      for (i = 0; i < 16; i++) { var cndX = W * (0.08 + rnd() * 0.84), cndY = gy - 4 - rnd() * 16; ctx.fillStyle = "rgba(255,200,110,.85)"; ctx.beginPath(); ctx.arc(cndX, cndY, 1.1 + rnd() * 0.8, 0, 6.29); ctx.fill(); ctx.fillStyle = "rgba(255,180,90,.14)"; ctx.beginPath(); ctx.arc(cndX, cndY, 6, 0, 6.29); ctx.fill(); }
    }

    // ground
    var gg = ctx.createLinearGradient(0, gy, 0, H); gg.addColorStop(0, ch === 2 ? "#2c2b33" : "#1e1319"); gg.addColorStop(0.16, "#150e14"); gg.addColorStop(0.6, "#0e0910"); gg.addColorStop(1, "#070509");
    ctx.fillStyle = gg; ctx.fillRect(0, gy, W, H - gy);
    ctx.fillStyle = "rgba(232,190,130,.16)"; ctx.fillRect(0, gy, W, 1.5);
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(0, gy + 2, W, 3);
    // texture: cracks and stones
    var rnd2 = seeded(4411 + ch);
    for (i = 0; i < 26; i++) {
      var sx3 = rnd2() * W, sy3 = gy + 8 + rnd2() * (H - gy - 16), sw3 = 6 + rnd2() * 26;
      if (ch === 0) { ctx.fillStyle = "rgba(130,160,170,.10)"; ctx.beginPath(); ctx.ellipse(sx3, sy3, sw3, sw3 * 0.22, 0, 0, 6.29); ctx.fill(); ctx.strokeStyle = "rgba(210,170,130,.10)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(sx3, sy3, sw3, sw3 * 0.22, 0, 0, 6.29); ctx.stroke(); }
      else if (ch === 1) { ctx.fillStyle = rnd2() < 0.5 ? "rgba(60,35,30,.35)" : "rgba(255,120,50,.10)"; ctx.beginPath(); ctx.ellipse(sx3, sy3, sw3, sw3 * 0.2, 0, 0, 6.29); ctx.fill(); }
      else if (ch === 2) { ctx.fillStyle = "rgba(225,222,215,.10)"; ctx.beginPath(); ctx.ellipse(sx3, sy3, sw3 * 1.2, sw3 * 0.16, 0, 0, 6.29); ctx.fill(); ctx.strokeStyle = "rgba(225,222,215,.16)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx3 - sw3, sy3); ctx.lineTo(sx3 + sw3, sy3 + 2); ctx.stroke(); }
      else { ctx.fillStyle = "rgba(110,30,40,.14)"; ctx.beginPath(); ctx.ellipse(sx3, sy3, sw3, sw3 * 0.2, 0, 0, 6.29); ctx.fill(); }
    }
    for (i = 0; i < 16; i++) { var stx = rnd2() * W, sty = gy + 6 + rnd2() * (H - gy - 12); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(stx, sty, 2 + rnd2() * 5, 1 + rnd2() * 2, 0, 0, 6.29); ctx.fill(); }
    if (ch === 2) { ctx.strokeStyle = "rgba(235,232,225,.14)"; ctx.lineWidth = 1.2; for (i = 0; i < 8; i++) { var cxp = 20 + rnd2() * (W - 40), cyp = gy + 16 + rnd2() * (H - gy - 40); ctx.beginPath(); ctx.moveTo(cxp, cyp); ctx.lineTo(cxp + 14 + rnd2() * 30, cyp + 6); ctx.lineTo(cxp + 24 + rnd2() * 26, cyp - 4); ctx.stroke(); } }
    // wind-blown dust near the ground
    var dust = ctx.createLinearGradient(0, gy - 8, 0, gy + 30); dust.addColorStop(0, "rgba(200,190,180,0)"); dust.addColorStop(0.5, "rgba(200,190,180,.08)"); dust.addColorStop(1, "rgba(200,190,180,0)"); ctx.fillStyle = dust; ctx.fillRect(0, gy - 8, W, 40);
    // vignette
    var vg = ctx.createRadialGradient(W / 2, H * 0.42, Math.min(W, H) * 0.28, W / 2, H * 0.46, Math.max(W, H) * 0.72); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(0.72, "rgba(0,0,0,.3)"); vg.addColorStop(1, "rgba(0,0,0,.78)"); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  /* ============================================================
     RENDER: overlays, particles, battle frame, world update
     ============================================================ */
  function drawSplats(ctx) {
    for (var i = 0; i < B.splats.length; i++) {
      var sp = B.splats[i], a = clamp(1 - sp.age / sp.life, 0, 1); if (a <= 0) continue;
      var R = sp.r * B.S;
      ctx.save(); ctx.globalAlpha = a * 0.82; ctx.fillStyle = sp.col;
      ctx.beginPath(); ctx.ellipse(sp.x, Math.min(sp.y, B.groundY + 46), R, R * 0.3, 0, 0, 6.29); ctx.fill();
      for (var k = 0; k < 5; k++) {
        var ang = sp.seed + k * 1.7, dist = R * (0.7 + 0.25 * Math.sin(sp.seed * 3 + k));
        ctx.beginPath(); ctx.ellipse(sp.x + Math.cos(ang) * dist, Math.min(sp.y, B.groundY + 46) + Math.sin(ang) * dist * 0.22, R * 0.22 * (0.6 + 0.4 * Math.abs(Math.cos(k + sp.seed))), R * 0.07 + 1, 0, 0, 6.29); ctx.fill();
      }
      ctx.restore();
    }
  }
  function drawAtmosphere(ctx) {
    var i;
    for (i = 0; i < B.motes.length; i++) {
      var m = B.motes[i];
      var a = 0.2 + 0.45 * Math.abs(Math.sin(B.time * 0.9 + m.phase));
      ctx.globalAlpha = a; ctx.fillStyle = m.ember ? "#ffb15c" : "#d8cfc0";
      ctx.beginPath(); ctx.arc(m.x, m.y, m.size, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (Math.abs(B.wind) > 0.05 && (B.state === "aim" || B.state === "windup" || B.state === "flying")) {
      var sign = B.wind > 0 ? 1 : -1, len = 14 + Math.abs(B.wind) * 34, span = B.W + 130;
      ctx.strokeStyle = "rgba(236,224,204,.11)"; ctx.lineWidth = 1.3;
      for (i = 0; i < 5; i++) {
        var yy = B.groundY * (0.22 + i * 0.13) + Math.sin(B.time * 0.7 + i) * 7;
        var xx = ((B.time * B.wind * 70 + i * 103) % span + span) % span - 60;
        ctx.beginPath(); ctx.moveTo(xx, yy); ctx.quadraticCurveTo(xx + sign * len * 0.5, yy - 4, xx + sign * len, yy); ctx.stroke();
      }
    }
  }
  function drawGibs(ctx) {
    var list = B.gibs;
    for (var i = 0; i < list.length; i++) {
      var g = list[i], a = clamp(1 - g.age / g.life, 0, 1); if (a <= 0) continue;
      ctx.save(); ctx.globalAlpha = g.kind === "ash" ? a * 0.8 : a;
      if (g.kind === "blood") {
        ctx.fillStyle = g.col; ctx.beginPath(); ctx.ellipse(g.x, g.y, g.size * 1.5, g.size, Math.atan2(g.vy, g.vx), 0, 6.29); ctx.fill();
      } else if (g.kind === "dust" || g.kind === "ash") {
        ctx.fillStyle = g.col; ctx.beginPath(); ctx.arc(g.x, g.y, g.size, 0, 6.29); ctx.fill();
      } else if (g.kind === "ember") {
        ctx.fillStyle = g.col; ctx.shadowColor = "#ff8a3a"; ctx.shadowBlur = 6; ctx.beginPath(); ctx.arc(g.x, g.y, g.size * 0.8, 0, 6.29); ctx.fill(); ctx.shadowBlur = 0; ctx.shadowColor = "transparent";
      } else if (g.kind === "spark") {
        ctx.strokeStyle = g.col; ctx.lineWidth = 2; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - g.vx * 0.03, g.y - g.vy * 0.03); ctx.stroke();
      } else if (g.kind === "bone") {
        ctx.translate(g.x, g.y); ctx.rotate(g.rot); ctx.fillStyle = g.col; rr(ctx, -g.size * 0.7, -g.size * 0.16, g.size * 1.4, g.size * 0.32, g.size * 0.16); ctx.fill();
        ctx.beginPath(); ctx.arc(-g.size * 0.7, -g.size * 0.16, g.size * 0.26, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(-g.size * 0.7, g.size * 0.16, g.size * 0.26, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(g.size * 0.7, -g.size * 0.16, g.size * 0.26, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(g.size * 0.7, g.size * 0.16, g.size * 0.26, 0, 6.29); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-g.size * 0.4, 0); ctx.lineTo(g.size * 0.4, 0); ctx.stroke();
      } else if (g.kind === "skull") {
        ctx.translate(g.x, g.y); ctx.rotate(g.rot); var ks = g.size;
        ctx.fillStyle = g.col; ctx.beginPath(); ctx.arc(0, -ks * 0.06, ks * 0.45, 0, 6.29); ctx.fill();
        rr(ctx, -ks * 0.26, ks * 0.18, ks * 0.52, ks * 0.32, ks * 0.1); ctx.fill();
        ctx.fillStyle = "#1b141b"; ctx.beginPath(); ctx.arc(-ks * 0.17, -ks * 0.02, ks * 0.12, 0, 6.29); ctx.fill(); ctx.beginPath(); ctx.arc(ks * 0.17, -ks * 0.02, ks * 0.12, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, ks * 0.1); ctx.lineTo(-ks * 0.06, ks * 0.22); ctx.lineTo(ks * 0.06, ks * 0.22); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#4a3a32"; ctx.lineWidth = 1.2; for (var t = -1; t <= 1; t++) { ctx.beginPath(); ctx.moveTo(t * ks * 0.12, ks * 0.3); ctx.lineTo(t * ks * 0.12, ks * 0.46); ctx.stroke(); }
        ctx.strokeStyle = "rgba(70,50,40,.6)"; ctx.beginPath(); ctx.moveTo(ks * 0.12, -ks * 0.42); ctx.lineTo(ks * 0.22, -ks * 0.24); ctx.stroke();
      } else if (g.kind === "eye") {
        ctx.fillStyle = g.col; ctx.beginPath(); ctx.arc(g.x, g.y, g.size, 0, 6.29); ctx.fill(); ctx.fillStyle = "#8a2a2e"; ctx.beginPath(); ctx.arc(g.x + g.size * 0.15, g.y, g.size * 0.45, 0, 6.29); ctx.fill(); ctx.fillStyle = "#120c12"; ctx.beginPath(); ctx.arc(g.x + g.size * 0.2, g.y, g.size * 0.2, 0, 6.29); ctx.fill();
      } else if (g.kind === "heart") {
        ctx.translate(g.x, g.y); ctx.rotate(g.rot); var hs = g.size;
        ctx.fillStyle = g.col; ctx.beginPath(); ctx.moveTo(0, hs * 0.95); ctx.bezierCurveTo(-hs * 1.15, hs * 0.2, -hs * 0.95, -hs * 0.65, -hs * 0.36, -hs * 0.5); ctx.bezierCurveTo(-hs * 0.15, -hs * 0.82, 0, -hs * 0.56, 0, -hs * 0.46); ctx.bezierCurveTo(0, -hs * 0.56, hs * 0.15, -hs * 0.82, hs * 0.36, -hs * 0.5); ctx.bezierCurveTo(hs * 0.95, -hs * 0.65, hs * 1.15, hs * 0.2, 0, hs * 0.95); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(40,6,10,.55)"; ctx.lineWidth = Math.max(1.4, hs * 0.07); ctx.stroke();
        ctx.strokeStyle = "rgba(255,120,120,.4)"; ctx.lineWidth = Math.max(1.2, hs * 0.06); ctx.beginPath(); ctx.moveTo(-hs * 0.3, -hs * 0.22); ctx.quadraticCurveTo(-hs * 0.1, -hs * 0.02, -hs * 0.25, hs * 0.2); ctx.stroke();
        ctx.fillStyle = "#e2a3a3"; ctx.beginPath(); ctx.arc(hs * 0.08, -hs * 0.42, hs * 0.2, 0, 6.29); ctx.fill();
      } else if (g.kind === "vine") {
        ctx.translate(g.x, g.y); ctx.rotate(g.rot); ctx.strokeStyle = g.col; ctx.lineWidth = Math.max(2, g.size * 0.17); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-g.size * 0.5, 0); ctx.quadraticCurveTo(0, -g.size * 0.24, g.size * 0.5, 0); ctx.stroke();
        ctx.fillStyle = g.col; ctx.beginPath(); ctx.moveTo(0, -g.size * 0.12); ctx.lineTo(g.size * 0.14, -g.size * 0.38); ctx.lineTo(g.size * 0.2, -g.size * 0.06); ctx.closePath(); ctx.fill();
      } else {
        ctx.translate(g.x, g.y); ctx.rotate(g.rot); ctx.fillStyle = g.col;
        ctx.beginPath(); ctx.ellipse(0, 0, g.size, g.size * 0.72, 0.3, 0, 6.29); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.13)"; ctx.beginPath(); ctx.ellipse(-g.size * 0.25, -g.size * 0.22, g.size * 0.34, g.size * 0.2, 0.3, 0, 6.29); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, g.size, g.size * 0.72, 0.3, 0, 6.29); ctx.stroke();
      }
      ctx.restore();
    }
  }
  function drawArrowSprite(ctx, x, y, rot, look, big) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    var sc = big ? 1.25 : 1, trail = 0.62 * B.S * sc;
    var tg = ctx.createLinearGradient(-trail, 0, -0.1 * B.S, 0); tg.addColorStop(0, "rgba(255,220,170,0)"); tg.addColorStop(1, "rgba(255,225,185,.32)");
    ctx.strokeStyle = tg; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-trail, 0); ctx.lineTo(-0.1 * B.S, 0); ctx.stroke();
    ctx.strokeStyle = "#e8dcc0"; ctx.lineWidth = 2.4 * sc; ctx.beginPath(); ctx.moveTo(-0.24 * B.S, 0); ctx.lineTo(0.16 * B.S, 0); ctx.stroke();
    ctx.fillStyle = "#fff3de"; ctx.beginPath(); ctx.moveTo(0.24 * B.S, 0); ctx.lineTo(0.13 * B.S, -0.045 * B.S); ctx.lineTo(0.16 * B.S, 0); ctx.lineTo(0.13 * B.S, 0.045 * B.S); ctx.closePath(); ctx.fill();
    var ac = look ? look.accent : "#e8a33d";
    ctx.fillStyle = ac; ctx.beginPath(); ctx.moveTo(-0.24 * B.S, 0); ctx.lineTo(-0.32 * B.S, -0.05 * B.S); ctx.lineTo(-0.28 * B.S, 0); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-0.24 * B.S, 0); ctx.lineTo(-0.32 * B.S, 0.05 * B.S); ctx.lineTo(-0.28 * B.S, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawTracer(ctx, tr) {
    var k = clamp(tr.t / tr.dur, 0, 1.1), p = Math.min(1, k);
    var hx = lerp(tr.x0, tr.x1, p), hy = lerp(tr.y0, tr.y1, p);
    if (k > 0.72 && !tr.miss) hy -= Math.sin((k - 0.72) / 0.28 * Math.PI) * 5;
    var tp = Math.max(0, p - 0.5), tx = lerp(tr.x0, tr.x1, tp), ty = lerp(tr.y0, tr.y1, tp);
    ctx.save(); ctx.globalAlpha = clamp(1 - Math.max(0, k - 0.88) * 6, 0, 1);
    ctx.strokeStyle = tr.col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    var ang = Math.atan2(hy - ty, hx - tx); ctx.translate(hx, hy); ctx.rotate(ang); ctx.fillStyle = tr.miss ? "#d8cfc0" : "#fff1d6";
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-4, -3.6); ctx.lineTo(-2, 0); ctx.lineTo(-4, 3.6); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawPopups(ctx) {
    ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (var i = 0; i < B.popups.length; i++) {
      var p = B.popups[i], a = 1 - clamp((p.age - p.life * 0.55) / (p.life * 0.45), 0, 1); if (a <= 0) continue;
      var fs = p.txt.length > 15 ? clamp(B.S * 0.088, 9.5, 11.5) : clamp(B.S * 0.125, 11.5, 15.5);
      ctx.globalAlpha = a; ctx.font = "900 " + fs + "px system-ui, -apple-system, 'Segoe UI', sans-serif";
      var y = p.y - p.age * 30 - 10;
      ctx.lineWidth = 3.6; ctx.strokeStyle = "rgba(8,5,8,.88)"; ctx.strokeText(p.txt, p.x, y); ctx.fillStyle = p.col || "#fff"; ctx.fillText(p.txt, p.x, y);
    }
    ctx.restore();
  }

  /* v1.7 barricades: wood-and-iron in front of Wren, a broken stone
     ruin mid-field, stone-and-timber in front of the enemy. Same
     night/parchment/gold/blood palette as the original arena. */
  function drawBarriers(ctx) {
    (B.barriers || []).forEach(function (b) {
      var r = barrierRect(b), frac = clamp(b.hp / b.maxHp, 0, 1);
      ctx.save();
      // ground shadow / rubble bed
      ctx.fillStyle = "rgba(0,0,0,.42)";
      ctx.beginPath(); ctx.ellipse(r.cx, r.gy + 4, r.w * 0.72, 5, 0, 0, 6.29); ctx.fill();
      if (b.hp <= 0) {
        // shattered: a low rubble pile stays on the field
        var cols = b.kind === "wood" ? ["#5d4028", "#7d5836", "#3a2a1c"] : ["#4a4256", "#665c74", "#332c3e"];
        for (var i = 0; i < 7; i++) {
          var rw = r.w * (0.22 + (i % 3) * 0.08), rx = r.x + (i / 6) * r.w - rw / 2, rh = 4 + (i % 4) * 2.2;
          ctx.fillStyle = cols[i % 3]; rr(ctx, rx, r.gy - rh, rw, rh, 2); ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.lineWidth = 1; rr(ctx, rx, r.gy - rh, rw, rh, 2); ctx.stroke();
        }
        ctx.restore(); return;
      }
      if (b.kind === "wood") {
        // horizontal planks, two posts, diagonal brace, iron bands
        var rows = 4, rh2 = r.h / rows;
        for (var pi = 0; pi < rows; pi++) {
          var py = r.gy - rh2 * (pi + 1), inset = (pi % 2) * 2;
          var wg = ctx.createLinearGradient(r.x, py, r.x, py + rh2);
          wg.addColorStop(0, pi % 2 ? "#7d5836" : "#8a653e"); wg.addColorStop(1, pi % 2 ? "#54381f" : "#63452a");
          ctx.fillStyle = wg; rr(ctx, r.x + inset, py, r.w - inset * 2, rh2 - 1.5, 3); ctx.fill();
          ctx.strokeStyle = "rgba(12,7,8,.65)"; ctx.lineWidth = 1.3; rr(ctx, r.x + inset, py, r.w - inset * 2, rh2 - 1.5, 3); ctx.stroke();
          ctx.strokeStyle = "rgba(243,234,216,.16)"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(r.x + inset + 3, py + rh2 * 0.45); ctx.lineTo(r.x + r.w - inset - 3, py + rh2 * 0.38); ctx.stroke();
        }
        ctx.fillStyle = "#4a3220";
        ctx.fillRect(r.x + 1, r.y - 3, 5, r.h + 3); ctx.fillRect(r.x + r.w - 6, r.y - 3, 5, r.h + 3);
        ctx.strokeStyle = "#3a2818"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(r.x + 4, r.gy - 3); ctx.lineTo(r.x + r.w - 4, r.y + 5); ctx.stroke();
        ctx.fillStyle = "rgba(30,26,34,.92)";
        ctx.fillRect(r.x, r.y + r.h * 0.30, r.w, 3.5); ctx.fillRect(r.x, r.y + r.h * 0.68, r.w, 3.5);
        ctx.fillStyle = "#c9bfa8";
        [[0.18, 0.30], [0.82, 0.30], [0.18, 0.68], [0.82, 0.68]].forEach(function (n) { ctx.beginPath(); ctx.arc(r.x + r.w * n[0], r.y + r.h * n[1] + 1.7, 1.5, 0, 6.29); ctx.fill(); });
      } else {
        // stacked stone blocks; the ruin has a broken, notched top
        var srows = 4, srh = r.h / srows;
        for (var si = 0; si < srows; si++) {
          var sy = r.gy - srh * (si + 1), off = si % 2 ? -r.w * 0.16 : 0;
          for (var sj = -1; sj < 3; sj++) {
            var bx = r.x + off + sj * r.w * 0.52, bw2 = r.w * 0.50;
            if (bx + bw2 < r.x || bx > r.x + r.w) continue;
            var clipX = Math.max(bx, r.x), clipW = Math.min(bx + bw2, r.x + r.w) - clipX;
            if (clipW <= 2) continue;
            var top = sy;
            if (b.kind === "ruin" && si === srows - 1) top = sy + ((sj + 1) % 3) * srh * 0.34; /* broken skyline */
            var sg = ctx.createLinearGradient(clipX, top, clipX, sy + srh);
            sg.addColorStop(0, (si + sj) % 2 ? "#6b6076" : "#7a6e86"); sg.addColorStop(1, (si + sj) % 2 ? "#413a4c" : "#4c4359");
            ctx.fillStyle = sg; rr(ctx, clipX + 0.7, top, clipW - 1.4, sy + srh - top - 1.5, 2.5); ctx.fill();
            ctx.strokeStyle = "rgba(10,7,12,.6)"; ctx.lineWidth = 1.2; rr(ctx, clipX + 0.7, top, clipW - 1.4, sy + srh - top - 1.5, 2.5); ctx.stroke();
            ctx.fillStyle = "rgba(243,234,216,.14)"; ctx.fillRect(clipX + 2, top + 1.5, Math.max(0, clipW - 5), 2);
          }
        }
        if (b.kind === "stone") { /* timber cap on the enemy barricade */
          ctx.fillStyle = "#5d4028"; rr(ctx, r.x - 2, r.y - 5, r.w + 4, 6, 2.5); ctx.fill();
          ctx.strokeStyle = "rgba(12,7,8,.6)"; ctx.lineWidth = 1.2; rr(ctx, r.x - 2, r.y - 5, r.w + 4, 6, 2.5); ctx.stroke();
        } else { /* a fallen lintel leaning on the ruin */
          ctx.save(); ctx.translate(r.cx + r.w * 0.30, r.gy - 2); ctx.rotate(-0.62);
          ctx.fillStyle = "#584e66"; rr(ctx, -3.5, -r.h * 0.62, 7, r.h * 0.62, 2); ctx.fill();
          ctx.strokeStyle = "rgba(10,7,12,.55)"; ctx.lineWidth = 1.1; rr(ctx, -3.5, -r.h * 0.62, 7, r.h * 0.62, 2); ctx.stroke();
          ctx.restore();
        }
        // moss in the mortar
        ctx.fillStyle = "rgba(96,128,72,.5)";
        ctx.beginPath(); ctx.ellipse(r.x + r.w * 0.24, r.gy - r.h * 0.28, r.w * 0.13, 3, 0, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.ellipse(r.x + r.w * 0.74, r.gy - r.h * 0.58, r.w * 0.10, 2.4, 0, 0, 6.29); ctx.fill();
      }
      // cracks deepen as health falls
      if (frac < 0.66) {
        ctx.strokeStyle = "rgba(8,5,8,.85)"; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(r.cx - 3, r.y + 4); ctx.lineTo(r.cx + 2, r.y + r.h * 0.42); ctx.lineTo(r.cx - 2, r.gy - 4); ctx.stroke();
      }
      if (frac < 0.34) {
        ctx.beginPath(); ctx.moveTo(r.cx + r.w * 0.28, r.y + 7); ctx.lineTo(r.cx + 1, r.y + r.h * 0.58); ctx.lineTo(r.cx + r.w * 0.22, r.gy - 5); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(r.cx - r.w * 0.30, r.y + r.h * 0.3); ctx.lineTo(r.cx - 2, r.y + r.h * 0.52); ctx.stroke();
      }
      if (b.ward) { /* boss ward runes over the restored cover */
        ctx.strokeStyle = "rgba(201,167,255,.8)"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(r.cx, r.y + r.h * 0.48, r.w * 0.72, r.h * 0.58, 0, 0, 6.29); ctx.stroke();
        ctx.fillStyle = "rgba(201,167,255,.9)";
        for (var wi = 0; wi < 5; wi++) { var wa = B.time * 1.4 + wi * 1.257; ctx.beginPath(); ctx.arc(r.cx + Math.cos(wa) * r.w * 0.72, r.y + r.h * 0.48 + Math.sin(wa) * r.h * 0.58, 2, 0, 6.29); ctx.fill(); }
      }
      // HP bar
      var hbw = Math.max(34, r.w + 16);
      ctx.fillStyle = "rgba(8,5,8,.78)"; rr(ctx, r.cx - hbw / 2, r.y - 17, hbw, 6.5, 3); ctx.fill();
      ctx.strokeStyle = "rgba(232,163,61,.45)"; ctx.lineWidth = 0.8; rr(ctx, r.cx - hbw / 2, r.y - 17, hbw, 6.5, 3); ctx.stroke();
      ctx.fillStyle = frac > 0.34 ? "#d8b36a" : "#e05252";
      if (frac > 0) { rr(ctx, r.cx - hbw / 2 + 1, r.y - 16, Math.max(2, (hbw - 2) * frac), 4.5, 2); ctx.fill(); }
      ctx.restore();
    });
  }
  function drawAegis(ctx) {
    if (!B.shield || !B.player) return;
    ctx.save();
    var cx = B.px, cy = B.groundY - 0.52 * B.S;
    ctx.strokeStyle = "rgba(185,227,140,.75)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, 0.42 * B.S, 0.60 * B.S, 0, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = "rgba(185,227,140,.28)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(cx, cy, 0.42 * B.S, 0.60 * B.S, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = "rgba(220,245,202,.95)";
    for (var i = 0; i < 6; i++) { var a = B.time * 1.8 + i * 1.047; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 0.42 * B.S, cy + Math.sin(a) * 0.60 * B.S, 2.2, 0, 6.29); ctx.fill(); }
    ctx.restore();
  }
  function drawAimPreview(ctx) {
    if (!B.drag || B.state !== "aim") return;
    var d = B.drag, aim = aimFromDrag(d); if (!aim) return;
    /* v1.4.2 Fair Aim: the preview now shows most of the flight —
       longer the further the shot — fading as it goes. The target
       zoom (below) shows where the arrow will cross the enemy. */
    var previewT = clamp(0.42 + (B.range || 38) * 0.006, 0.55, 0.85);
    var tr = traceShot(aim.vx, aim.vy, previewT);
    ctx.save();
    var pts = tr.points, n = pts.length;
    for (var i = 0; i < n; i++) {
      var pt = pts[i], k = i / Math.max(1, n - 1);
      ctx.globalAlpha = 0.9 * (1 - k * 0.72);
      ctx.fillStyle = B.armedSpell ? SPELLS[B.armedSpell].col : "rgba(255,235,205,1)";
      ctx.strokeStyle = "rgba(10,6,10,.55)"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.0 - k * 1.4, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.6 - k * 1.2, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // pull indicator near the thumb
    ctx.strokeStyle = "rgba(232,163,61,.55)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d.sx, d.sy); ctx.lineTo(d.x, d.y); ctx.stroke();
    ctx.fillStyle = "rgba(232,163,61,.7)"; ctx.beginPath(); ctx.arc(d.sx, d.sy, 4.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "rgba(255,240,220,.55)"; ctx.beginPath(); ctx.arc(d.x, d.y, 11, 0, 6.29); ctx.stroke();
    // power pips above the bow hand
    var pw = aim.power, bx = B.px + 0.26 * B.S, by = B.groundY - 1.22 * B.S, bw = 0.64 * B.S;
    ctx.fillStyle = "rgba(10,7,12,.68)"; rr(ctx, bx, by, bw, 7, 3.5); ctx.fill(); ctx.fillStyle = pw > 0.85 ? "#e8a33d" : "#c9564f"; rr(ctx, bx, by, Math.max(5, bw * pw), 7, 3.5); ctx.fill();
    drawTargetZoom(ctx, aim);
    ctx.restore();
  }
  /* Target zoom inset: the enemy magnified with hit-zone bands, the
     projected crossing point of the current draw, and the wind read
     in plain arrows. This is the aim assist — you can see the shot
     you are about to loose, at phone size, before you loose it. */
  function drawTargetZoom(ctx, aim) {
    if (!B.enemy || B.enemy.dead) return;
    var w = 104, h = 142, x = B.W - w - 10, y = 112;
    if (B.W < 340) { w = 92; x = B.W - w - 8; }
    var full = traceShot(aim.vx, aim.vy, 2.2);
    ctx.save();
    ctx.fillStyle = "rgba(10,7,13,.82)"; rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = "rgba(232,163,61,.65)"; ctx.lineWidth = 1.4; rr(ctx, x, y, w, h, 10); ctx.stroke();
    ctx.textAlign = "center"; ctx.fillStyle = "#ffd38a"; ctx.font = "900 9.5px system-ui, sans-serif";
    ctx.fillText("TARGET · " + (B.range || 38) + " YD", x + w / 2, y + 14);
    // wind read: direction arrows, count = strength
    var wv = B.wind * (1 - (B.profile.ignoreWind || 0));
    var chev = Math.abs(wv) < 0.05 ? "CALM" : (wv > 0 ? "→" : "←").repeat(clamp(Math.round(Math.abs(wv) * 6), 1, 4)) + " " + Math.abs(B.wind).toFixed(2);
    ctx.fillStyle = B.gusting ? "#e8a33d" : "#bfe3ea"; ctx.font = "800 9.5px system-ui, sans-serif";
    ctx.fillText("WIND " + chev + (B.gusting ? " GUST" : ""), x + w / 2, y + 27);
    var feetY = y + h - 14, S0 = 96, cx = x + w / 2 + 10;
    ctx.save(); ctx.beginPath(); rr(ctx, x + 3, y + 32, w - 6, h - 36, 7); ctx.clip();
    // zone bands behind the figure
    var bands = [[0.98, 0.74, "rgba(179,35,42,.20)"], [0.74, 0.28, "rgba(232,163,61,.16)"], [0.28, 0.0, "rgba(191,227,234,.12)"]];
    for (var bi = 0; bi < bands.length; bi++) {
      ctx.fillStyle = bands[bi][2];
      ctx.fillRect(x + 3, feetY - bands[bi][0] * S0, w - 6, (bands[bi][0] - bands[bi][1]) * S0);
    }
    drawArcher(ctx, { x: cx, feetY: feetY, S: S0, facing: -1, enemy: true, palette: B.enemy.palette, helm: B.enemy.helm, bowStyle: B.enemy.bowStyle, kind: B.enemy.kind, boss: B.enemy.boss, pose: 0.22, t: B.time, seed: 2 });
    // enemy barricade silhouette in the zoom: low shots die on stone
    var ecover = (B.barriers || []).filter(function (b) { return b.id === "ecover" && b.hp > 0; })[0];
    if (ecover) {
      var cw2 = 17, ch2 = ecover.hFrac * S0, cx2 = cx - 0.30 * S0;
      ctx.fillStyle = "rgba(74,66,86,.94)"; rr(ctx, cx2 - cw2 / 2, feetY - ch2, cw2, ch2, 2.5); ctx.fill();
      ctx.strokeStyle = "rgba(232,163,61,.55)"; ctx.lineWidth = 1; rr(ctx, cx2 - cw2 / 2, feetY - ch2, cw2, ch2, 2.5); ctx.stroke();
      ctx.strokeStyle = "rgba(10,7,12,.6)";
      for (var rwi = 1; rwi < 4; rwi++) { ctx.beginPath(); ctx.moveTo(cx2 - cw2 / 2, feetY - ch2 * rwi / 4); ctx.lineTo(cx2 + cw2 / 2, feetY - ch2 * rwi / 4); ctx.stroke(); }
      ctx.fillStyle = "#5d4028"; rr(ctx, cx2 - cw2 / 2 - 1.5, feetY - ch2 - 4, cw2 + 3, 4.5, 2); ctx.fill();
    }
    // projected crossing marker
    if (full.cross) {
      var my = clamp(feetY - (B.eGroundY - full.cross.y) / Math.max(1, B.eS) * S0, y + 36, feetY + 4);
      var mx = cx - 0.16 * S0;
      var col = full.cross.blocked ? "#ff5a4d" : full.cross.zone === "head" ? "#ff5a4d" : full.cross.zone === "torso" ? "#ffd38a" : full.cross.zone === "legs" ? "#bfe3ea" : "#9a8f96";
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx, my, 8, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx - 12, my); ctx.lineTo(mx - 4, my); ctx.moveTo(mx + 4, my); ctx.lineTo(mx + 12, my);
      ctx.moveTo(mx, my - 12); ctx.lineTo(mx, my - 4); ctx.moveTo(mx, my + 4); ctx.lineTo(mx, my + 12); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, 6.29); ctx.fill();
      ctx.font = "900 9px system-ui, sans-serif"; ctx.fillText(full.cross.blocked ? "BLOCKED — ARC OR BREAK" : full.cross.zone ? full.cross.zone.toUpperCase() : "MISS", x + w / 2, y + h - 3);
    } else {
      ctx.fillStyle = "#9a8f96"; ctx.font = "900 9px system-ui, sans-serif";
      ctx.fillText(full.end.x < enemyX() ? "SHORT — MORE DRAW" : "LONG — EASE OFF", x + w / 2, y + h - 3);
    }
    ctx.restore();
    ctx.restore();
  }
  function drawRangeField(ctx) {
    if (!B.enemy) return;
    var x0 = B.px, x1 = enemyX(), gy = B.groundY, range = B.range || 38;
    ctx.save();
    /* v1.4.1 True Distance field: a long measured ground between the
       archers — perspective bands every 5 yards, flagged posts every 10,
       posts shrinking with distance, so the eye reads the yardage. */
    var depth = 58;
    // field trapezoid, widening toward the viewer
    ctx.beginPath();
    ctx.moveTo(x0 - 14, gy + 2); ctx.lineTo(x1 + 14, gy + 2);
    ctx.lineTo(x1 + 34, gy + depth); ctx.lineTo(x0 - 34, gy + depth); ctx.closePath();
    ctx.fillStyle = "rgba(214,190,150,.07)"; ctx.fill();
    ctx.strokeStyle = "rgba(243,234,216,.16)"; ctx.lineWidth = 1.2; ctx.stroke();
    // alternating 5-yard bands
    var band = 5, nb = Math.max(2, Math.round(range / band));
    for (var i = 0; i < nb; i++) {
      if (i % 2) continue;
      var t0 = i / nb, t1 = (i + 1) / nb;
      var ax = x0 + (x1 - x0) * t0, bx = x0 + (x1 - x0) * t1;
      ctx.beginPath();
      ctx.moveTo(ax, gy + 2); ctx.lineTo(bx, gy + 2);
      ctx.lineTo(bx + (bx - x0) / Math.max(1, x1 - x0) * 20, gy + depth);
      ctx.lineTo(ax + (ax - x0) / Math.max(1, x1 - x0) * 20 - 20, gy + depth);
      ctx.closePath(); ctx.fillStyle = "rgba(243,234,216,.045)"; ctx.fill();
    }
    // yard lines + flagged posts every 10 yards
    ctx.textAlign = "center";
    for (var yd = 0; yd <= range; yd += 5) {
      var t = yd / range, tx = x0 + (x1 - x0) * t;
      var major = yd % 10 === 0;
      ctx.strokeStyle = major ? "rgba(243,234,216,.34)" : "rgba(243,234,216,.15)";
      ctx.lineWidth = major ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(tx, gy + 2); ctx.lineTo(tx + (t - 0.5) * 26, gy + depth - 6); ctx.stroke();
      if (major && yd > 0 && yd < range) {
        var postH = 36 - t * 18;
        ctx.strokeStyle = "rgba(24,16,20,.92)"; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(tx, gy + 2); ctx.lineTo(tx, gy - postH); ctx.stroke();
        ctx.fillStyle = yd % 20 === 0 ? "#e8a33d" : "#b3232a";
        ctx.beginPath(); ctx.moveTo(tx, gy - postH);
        ctx.lineTo(tx + 13 - t * 4, gy - postH + 4.5);
        ctx.lineTo(tx, gy - postH + 9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(243,234,216,.78)"; ctx.font = "800 9px system-ui, sans-serif";
        ctx.fillText(yd + "", tx, gy + depth - 1);
      }
    }
    // distance label pill, mid-field on the ground
    var label = range + " YARDS" + (B.terrain ? " · " + String(B.terrain).toUpperCase() : "");
    ctx.font = "800 10px system-ui, sans-serif";
    var _mw = ctx.measureText ? ctx.measureText(label) : null, lw = ((_mw && _mw.width) || label.length * 6) + 18, lx = (x0 + x1) / 2;
    ctx.fillStyle = "rgba(12,8,12,.72)"; rr(ctx, lx - lw / 2, gy + 24, lw, 17, 8); ctx.fill();
    ctx.strokeStyle = "rgba(232,163,61,.5)"; ctx.lineWidth = 1; rr(ctx, lx - lw / 2, gy + 24, lw, 17, 8); ctx.stroke();
    ctx.fillStyle = "rgba(255,211,138,.95)"; ctx.fillText(label, lx, gy + 36);
    // wind pennant on a tall pole mid-field: read the gust before you draw
    var pxp = (x0 + x1) / 2, pTop = gy - 0.62 * (B.baseS || B.S);
    ctx.strokeStyle = "rgba(20,14,18,.9)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pxp, gy + 2); ctx.lineTo(pxp, pTop); ctx.stroke();
    var dir = B.wind >= 0 ? 1 : -1, fl = 12 + Math.abs(B.wind) * 34, wave = Math.sin(B.time * (B.gusting ? 14 : 6)) * (B.gusting ? 5 : 2.5);
    ctx.fillStyle = B.gusting ? "#e8a33d" : "#b3232a";
    ctx.beginPath(); ctx.moveTo(pxp, pTop); ctx.quadraticCurveTo(pxp + dir * fl * 0.55, pTop + 3 + wave, pxp + dir * fl, pTop + 7 + wave * 1.4);
    ctx.quadraticCurveTo(pxp + dir * fl * 0.5, pTop + 10 + wave, pxp, pTop + 13); ctx.closePath(); ctx.fill();
    // perch / ledge under a high-ground enemy
    if ((B.elev || 0) > 0.3) {
      var exx = enemyX(), top = B.eGroundY + 2, half = 0.85 * B.eS + 10;
      var lg = ctx.createLinearGradient(0, top, 0, gy + 6); lg.addColorStop(0, "#3a2c38"); lg.addColorStop(1, "#171017");
      ctx.fillStyle = lg; ctx.beginPath();
      ctx.moveTo(exx - half, top); ctx.lineTo(exx + half, top); ctx.lineTo(exx + half * 0.72, gy + 6); ctx.lineTo(exx - half * 0.45, gy + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(232,190,130,.35)"; ctx.fillRect(exx - half, top, half * 2, 2.5);
      ctx.strokeStyle = "rgba(0,0,0,.4)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(exx - half * 0.4, top + 8); ctx.lineTo(exx - half * 0.2, gy - 6); ctx.moveTo(exx + half * 0.35, top + 6); ctx.lineTo(exx + half * 0.45, gy - 10); ctx.stroke();
    }
    ctx.restore();
  }
  function drawBattle() {
    var cv = $("fightCv"); if (!cv) return;
    var ctx = cv.getContext("2d"); ctx.setTransform(B.dpr, 0, 0, B.dpr, 0, 0);
    var bg = buildBackground();
    var shx = 0, shy = 0; if (B.shake > 0.3) { shx = (Math.random() - 0.5) * B.shake; shy = (Math.random() - 0.5) * B.shake; }
    ctx.save(); ctx.translate(shx, shy);
    ctx.drawImage(bg, 0, 0, B.W, B.H);
    drawAtmosphere(ctx); drawRangeField(ctx); drawSplats(ctx);
    if (B.enemy && !B.enemy.dead) {
      var epose = B.state === "windup" ? clamp(1 - B.windupT / B.windupMax, 0, 1) : (B.state === "enemyResolve" ? 0.06 : 0.22);
      drawArcher(ctx, { x: B.enemy.x, feetY: B.eGroundY, S: B.eS, facing: -1, enemy: true, palette: B.enemy.palette, helm: B.enemy.helm, bowStyle: B.enemy.bowStyle, kind: B.enemy.kind, boss: B.enemy.boss, pose: epose, t: B.time, seed: 2 });
    }
    if (B.player) {
      var ppose = 0.14;
      if (B.state === "aim" && B.drag) { var pa = aimFromDrag(B.drag); ppose = pa ? 0.3 + pa.power * 0.7 : 0.3; }
      else if (B.state === "flying" || B.state === "finisher" || B.state === "wait") ppose = 0.05;
      ctx.save();
      if (B.playerDown) { ctx.translate(B.px, B.groundY); ctx.rotate(-1.25); ctx.translate(-B.px, -B.groundY); }
      drawArcher(ctx, { x: B.px + Math.sin(B.time * 1.5) * 0.8, feetY: B.groundY, S: B.S, facing: 1, cloak: D.CLOAKS[S.equip.cloak], armorId: S.equip.armor, bowId: S.equip.bow, pose: B.playerDown ? 0 : ppose, t: B.time, seed: 1 });
      ctx.restore();
    }
    drawBarriers(ctx); drawAegis(ctx);
    var look = BOW_LOOK[S.equip.bow] || BOW_LOOK.hollow;
    for (var i = 0; i < B.arrows.length; i++) { var a = B.arrows[i]; if (a.delay > 0 || a.dead) continue; drawArrowSprite(ctx, a.x, a.y, a.rot, a.spell ? { accent: SPELLS[a.spell].col } : look, B.profile && B.profile.fan > 0); }
    for (i = 0; i < B.tracers.length; i++) drawTracer(ctx, B.tracers[i]);
    drawGibs(ctx); drawPopups(ctx);
    if (B.state === "aim") drawAimPreview(ctx);
    ctx.restore();
    if (B.flash > 0.01) { ctx.fillStyle = "rgba(190,25,35," + (B.flash * 0.32) + ")"; ctx.fillRect(0, 0, B.W, B.H); }
    if (B.paused) { ctx.fillStyle = "rgba(5,4,8,.35)"; ctx.fillRect(0, 0, B.W, B.H); }
  }
  function updateBattle(dt) {
    dt = Math.min(dt, 0.05); if (B.paused) return;
    B.time += dt;
    if (B.shake > 0) B.shake = Math.max(0, B.shake - dt * 30);
    if (B.flash > 0) B.flash = Math.max(0, B.flash - dt * 2.4);
    if (B.enemy && !B.enemy.dead && B.sway && B.sway.amp > 0) {
      var swayK = (B.state === "windup" || B.state === "enemyResolve") ? 0.22 : (B.state === "aim" ? 0.45 : 1);
      var swaySpd = B.sway.spd * (1 + (B.brain ? B.brain.swaySpdMod : 0) + Math.min(0.25, Math.max(0, (B.turn || 1) - 1) * 0.03)); var swayOff = B.sway.amp * swayK * (0.68 * Math.sin(B.time * swaySpd + B.sway.phase) + 0.32 * Math.sin(B.time * swaySpd * 2.27 + B.sway.phase * 1.7));
      var swayLim = B.W - 0.4 * B.eS - 4;
      B.enemy.x = clamp(B.ex + swayOff, Math.max(B.px + 0.7 * B.S, B.ex - B.sway.amp), Math.min(swayLim, B.ex + B.sway.amp));
      B.enemy.feetY = B.eGroundY;
    }
    var i, m;
    for (i = 0; i < B.motes.length; i++) {
      m = B.motes[i]; m.x += (m.vx + B.wind * 46 * m.f) * dt; m.y += m.vy * dt;
      if (m.y < -10) { m.y = B.H * 0.82 + 8; m.x = Math.random() * B.W; }
      if (m.x < -12) m.x = B.W + 10; else if (m.x > B.W + 12) m.x = -10;
    }
    for (i = B.tracers.length - 1; i >= 0; i--) { B.tracers[i].t += dt; if (B.tracers[i].t > B.tracers[i].dur + 0.14) B.tracers.splice(i, 1); }
    for (i = B.popups.length - 1; i >= 0; i--) { B.popups[i].age += dt; if (B.popups[i].age > B.popups[i].life + 0.3) B.popups.splice(i, 1); }
    for (i = B.splats.length - 1; i >= 0; i--) { B.splats[i].age += dt; if (B.splats[i].age > B.splats[i].life) B.splats.splice(i, 1); }
    var list = B.gibs, gy = B.groundY;
    for (i = list.length - 1; i >= 0; i--) {
      var g = list[i]; g.age += dt; if (g.age > g.life) { list.splice(i, 1); continue; }
      var light = g.kind === "ash" || g.kind === "ember" || g.kind === "dust" || g.kind === "spark";
      if (!g.rest) {
        g.vy += (g.g == null ? 820 : g.g) * dt;
        if (light && g.kind !== "spark") g.vx += B.wind * 36 * dt;
        if (g.kind === "spark") { g.vx *= Math.pow(0.03, dt); g.vy *= Math.pow(0.03, dt); }
        g.x += g.vx * dt; g.y += g.vy * dt; g.rot += g.vr * dt;
      }
      if (!light && !g.rest && g.y >= gy - 1) {
        g.y = gy - 1;
        if (g.kind === "blood") { if (Math.random() < 0.3) addSplat(g.x, gy + 2, 0.03 + Math.random() * 0.03, "#7a0e18"); g.age = g.life; continue; }
        if (g.bounces < 2) { g.vy = -Math.abs(g.vy) * 0.3; g.vx *= 0.55; g.vr *= 0.5; g.bounces++; if (g.bounces === 1) addSplat(g.x, gy + 2, g.kind === "skull" ? 0.2 : (g.kind === "gib" ? 0.1 : 0.06), "#5e0c15"); }
        else { g.rest = true; g.vx = 0; g.vy = 0; g.vr = 0; g.age = Math.max(g.age, g.life - 1.1); }
      }
    }
    if (B.active && !B.over) {
      updateArrows(dt);
      if (B.active && !B.over) processTimers(dt);
      if (B.active && !B.over && B.state === "windup") {
        B.windupT -= dt;
        if (B.feintArmed && B.windupT <= (B.brain ? B.brain.parryWindow : PARRY_WINDOW) - 0.10) {
          /* v1.9: feint fires AFTER the NOW prompt, so prompt-tappers are caught:
             a parry already tapped is downgraded to an early brace (-40%). */
          B.feintArmed = false; B.windupT = 0.58; B.windupMax = Math.max(B.windupMax, 0.58); B._parryShown = false;
          if (B.braced && B.parried) { B.parried = false; B.braceFactor = 0.60; if (B.brainHist && B.brainHist.parries > 0) { B.brainHist.parries--; refreshBrain(false); } }
          popup(enemyX(), B.eGroundY - 1.3 * B.eS, "FEINT — HE HOLDS THE DRAW", "#ffd38a", 1.25); SFX.enemyDraw(); updateBattleHud();
        }
        var btn = $("braceBtn"); if (btn) { var fill = btn.querySelector("i"); if (fill) fill.style.transform = "scaleX(" + clamp(B.windupT / B.windupMax, 0, 1) + ")"; }
        if (!B._parryShown && B.windupT <= (B.brain ? B.brain.parryWindow : PARRY_WINDOW) && !B.braced) { B._parryShown = true; updateBattleHud(); }
        if (B.windupT <= 0) { updateBattleHud(); fireEnemyVolley(); }
      }
    }
  }

  /* ============================================================
     INPUT, EVENTS, BOOT
     ============================================================ */
  function closestEl(t, sel) { while (t && t.nodeType === 1) { if (t.matches && t.matches(sel)) return t; t = t.parentElement; } return null; }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }
  function canvasPos(e) {
    var cv = $("fightCv"), r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (B.W / (r.width || B.W)), y: (e.clientY - r.top) * (B.H / (r.height || B.H)) };
  }
  function onFightDown(e) {
    if (!B.visible || !B.active || B.paused || B.over || B.state !== "aim" || B.boonsOpen) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    SFX.unlock();
    var p = canvasPos(e);
    B.drag = { sx: p.x, sy: p.y, x: p.x, y: p.y, id: e.pointerId, t0: (window.performance ? performance.now() : Date.now()) };
    try { $("fightCv").setPointerCapture(e.pointerId); } catch (err) {}
    SFX.draw(); e.preventDefault();
  }
  function onFightMove(e) {
    if (!B.drag || e.pointerId !== B.drag.id || B.state !== "aim") return;
    var p = canvasPos(e);
    /* Smooth the thumb: jitter is filtered, intent is not. */
    B.drag.x += (p.x - B.drag.x) * 0.6; B.drag.y += (p.y - B.drag.y) * 0.6; e.preventDefault();
  }
  function onFightUp(e) {
    if (!B.drag || e.pointerId !== B.drag.id) return;
    if (e.type === "pointercancel") { B.drag = null; return; }
    var p = canvasPos(e); B.drag.x += (p.x - B.drag.x) * 0.6; B.drag.y += (p.y - B.drag.y) * 0.6;
    if (B.state === "aim" && B.active && !B.paused) fireFromDrag(); else B.drag = null;
    e.preventDefault();
  }
  function bindUI() {
    on($("btnPlay"), "click", function () { SFX.unlock(); SFX.ui(); newGame(); });
    on($("btnContinue"), "click", function () { SFX.unlock(); S = loadState(); SFX.ui(); enterCamp("hunt"); });
    on($("btnNewAdventure"), "click", function () { SFX.unlock(); S = loadState(); SFX.ui(); openNewAdventure(); });
    on($("naFresh"), "click", function () { SFX.ui(); naChoose("fresh"); });
    on($("naKeep"), "click", function () { SFX.ui(); naChoose("keep"); });
    on($("naConfirm"), "click", function () { startNewAdventure(); });
    on($("naCancel"), "click", function () { SFX.ui(); if (naPending) openNewAdventure(); else ovClose("ovNewAdventure"); });
    on($("updateBanner"), "click", function () {
      try { location.replace("https://www.leonlink.net/games/redquiver.html?rqv=" + Date.now()); }
      catch (e) { location.reload(); }
    });
    on($("btnTitleLoadout"), "click", function () { SFX.unlock(); S = loadState(); SFX.ui(); openLoadout("title"); });
    on($("btnTitleArchive"), "click", function () { SFX.unlock(); SFX.ui(); openArchive("books"); });
    on($("btnTitleSound"), "click", function () { SFX.unlock(); toggleSound(); });
    on($("btnTitleHelp"), "click", function () { SFX.ui(); openHelp(); });
    on($("campSound"), "click", function () { SFX.unlock(); toggleSound(); });
    on($("btnCampLoadout"), "click", function () { SFX.unlock(); SFX.ui(); openLoadout("camp"); });
    on($("btnCampTitle"), "click", function () { SFX.ui(); save(); enterTitle(); });
    on(document.querySelector(".campTabs"), "click", function (e) {
      var b = closestEl(e.target, "button[data-tab]"); if (!b) return; UI.tab = b.getAttribute("data-tab"); SFX.ui(); renderCamp(); $("camp").scrollTop = 0;
    });
    on($("campBody"), "click", function (e) {
      var t;
      if ((t = closestEl(e.target, "[data-story]"))) { var node = D.STORY.find(function (n) { return n.id === t.getAttribute("data-story"); }); if (node) { SFX.ui(); openNodeIntro(node); } return; }
      if ((t = closestEl(e.target, "[data-quest]"))) { var q = D.QUESTS.find(function (x) { return x.id === t.getAttribute("data-quest"); }); if (q) { SFX.ui(); openQuestIntro(q); } return; }
      if (closestEl(e.target, "[data-enterpit]")) { SFX.ui(); openPitIntro(); return; }
      if (closestEl(e.target, "[data-newcycle]")) { SFX.ui(); beginNewCycle(); return; }
      if (closestEl(e.target, "[data-openarchive]")) { SFX.ui(); openArchive("books"); return; }
      if ((t = closestEl(e.target, "[data-openbook]"))) { SFX.ui(); openArchive("books", t.getAttribute("data-openbook")); return; }
    });
    on($("storyGo"), "click", function () { SFX.ui(); if (UI.storyGo) UI.storyGo(); });
    on($("storyBack"), "click", function () { SFX.ui(); if (UI.storyBack) UI.storyBack(); else ovClose("ovStory"); });
    on(document, "click", function (e) {
      var c = closestEl(e.target, "[data-close]"); if (!c) return;
      var id = c.getAttribute("data-close"); SFX.ui();
      if (id === "ovLoadout") closeLoadout(); else if (id === "ovHelp") closeHelp(); else ovClose(id);
    });
    on($("loadTabs"), "click", function (e) { var b = closestEl(e.target, "button[data-cat]"); if (!b) return; SFX.ui(); setLoadCat(b.getAttribute("data-cat")); drawLoadPreview(); });
    on($("loadList"), "click", function (e) {
      var b = closestEl(e.target, "button[data-act]"); if (!b) return; var card = closestEl(b, ".itemCard"); if (!card) return;
      var id = card.getAttribute("data-id"), kind = { bows: "bow", arrows: "arrow", armors: "armor", relics: "relic", cloaks: "cloak" }[UI.loadCat];
      if (b.getAttribute("data-act") === "equip") equipItem(kind, id); else if (b.getAttribute("data-act") === "buy") buyItem(kind, id);
    });
    on($("archTabs"), "click", function (e) { var b = closestEl(e.target, "button[data-cat]"); if (!b) return; SFX.ui(); setArchCat(b.getAttribute("data-cat")); });
    on($("choiceSpare"), "click", function () { SFX.ui(); resolveHobChoice("spare"); });
    on($("choiceKill"), "click", function () { SFX.ui(); resolveHobChoice("kill"); });
    on($("boonCash"), "click", function () { cashOutPit(); });
    on($("endingCycle"), "click", function () { SFX.ui(); beginNewCycle(); });
    on($("endingCamp"), "click", function () { SFX.ui(); enterCamp("hunt"); });
    on($("endingArchive"), "click", function () { SFX.ui(); ovClose("ovEnding"); openArchive("books"); });
    on($("battleMenu"), "click", function () { SFX.ui(); openPause(); });
    on($("spellRow"), "click", function (e) { var b = closestEl(e.target, "button[data-spell]"); if (!b || b.disabled) return; SFX.unlock(); selectSpell(b.getAttribute("data-spell")); });
    on($("pauseResume"), "click", function () { SFX.ui(); closePause(); });
    on($("pauseSound"), "click", function () { SFX.unlock(); toggleSound(); });
    on($("pauseHelp"), "click", function () { SFX.ui(); openHelp(); });
    on($("pauseFlee"), "click", function () { SFX.ui(); pauseFlee(); });
    var cv = $("fightCv");
    on(cv, "pointerdown", onFightDown); on(cv, "pointermove", onFightMove);
    on(cv, "pointerup", onFightUp); on(cv, "pointercancel", onFightUp);
    on($("braceBtn"), "pointerdown", function (e) { e.preventDefault(); SFX.unlock(); braceNow(); });
    on($("braceBtn"), "click", function (e) { e.preventDefault(); braceNow(); });
    on(document, "keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") {
        if (!$("ovHelp").hidden) closeHelp();
        else if (!$("ovPause").hidden) closePause();
        else if (!$("ovStory").hidden && UI.storyBack) UI.storyBack();
        else if (!$("ovLoadout").hidden) closeLoadout();
        else if (!$("ovArchive").hidden) ovClose("ovArchive");
        else if (B.visible && !B.over && !B.boonsOpen && $("ovChoice").hidden && $("ovResult").hidden && $("ovEnding").hidden) openPause();
      } else if ((e.key === " " || e.key === "b" || e.key === "B") && B.visible && B.state === "windup" && !e.repeat) {
        var tag = (e.target && e.target.tagName) || ""; if (tag !== "BUTTON") { e.preventDefault(); SFX.unlock(); braceNow(); }
      }
    });
    var resizeTimer = null;
    function onResize() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (B.visible) resizeFight();
        if (!$("camp").hidden) drawHeroPreview();
        if (!$("ovLoadout").hidden) drawLoadPreview();
      }, 90);
    }
    window.addEventListener("resize", onResize); window.addEventListener("orientationchange", onResize);
    document.addEventListener("visibilitychange", function () { if (document.hidden && B.visible && B.active && !B.paused && !B.over && !B.boonsOpen) openPause(); });
  }

  var lastT = 0;
  function frame(t) {
    if (!lastT) lastT = t;
    var dt = (t - lastT) / 1000; lastT = t;
    if (!(dt > 0) || dt > 0.25) dt = 0.016;
    if (B.visible && B.enemy && B.player) {
      try { updateBattle(dt); drawBattle(); }
      catch (err) { if (!B._errLogged) { B._errLogged = true; try { console.error("redquiver render:", err); } catch (e2) {} } }
    }
    requestAnimationFrame(frame);
  }
  function init() {
    S = loadState(); SFX.setOn(S.sound); refreshSoundLabels(); bindUI(); fillVersion();
    showScreen("title"); refreshTitle(); checkForUpdate();
    document.addEventListener("visibilitychange", function () { if (!document.hidden) checkForUpdate(); });
    window.addEventListener("focus", checkForUpdate);
    requestAnimationFrame(frame);
    window.RQ = {
      get S() { return S; }, B: B, UI: UI, SFX: SFX,
      SPELLS: SPELLS, selectSpell: selectSpell,
      startStoryBattle: startStoryBattle, startQuestBattle: startQuestBattle, startPitRun: startPitRun,
      enterCamp: enterCamp, enterTitle: enterTitle, openNodeIntro: openNodeIntro, openLoadout: openLoadout,
      openArchive: openArchive, openEnding: openEnding, renderCamp: renderCamp,
      debug: {
        addMarks: function (n) { S.marks += n; save(); }, save: save, grantFeat: grantFeat,
        hit: function (zone, opts) { if (B.active && B.enemy && !B.over) resolvePlayerHit(zone || "torso", B.groundY - 0.5 * B.S, { shaken: false, firstShot: false }); },
        skipWindup: function () { if (B.state === "windup") { B.windupT = 0.001; } }
      }
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

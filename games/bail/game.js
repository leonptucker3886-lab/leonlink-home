/* April's Quest: Bail Money — engine.
   Side-view walker, promise-driven dialogue, turn-based scraps, and a
   pressure meter for selling. No build step. */
(function () {
  'use strict';
  var D = window.BAIL_DATA, ART = window.BAIL_ART;
  var API = (window.BAIL = {});
  var SAVE_KEY = 'll.bail.v1';

  /* ------------------------------------------------------------- utilities */
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function money(n) { return '$' + Math.round(n); }

  /* ----------------------------------------------------------------- state */
  function fresh() {
    return {
      v: 1, chapter: 1, zone: 'shoulder', x: 380, facing: 1,
      money: 0, hp: 42, maxhp: 42, vibe: 5, maxvibe: 5,
      atk: 7, def: 2, spd: 7, lvl: 1, xp: 0, cap: 4, tongue: 0,
      items: {}, flags: {}, perks: [], obj: 'Get to Walmart.',
      stolen: 0, goodboy: 0, mine: 0, wins: 0, sold: 0, soldValue: 0,
      defeated: {}, shops: {}, shopChapter: {},
      started: 0, ended: 0
    };
  }
  var S = fresh();
  API.S = S;

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { }
  }
  API.save = save;
  function load() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      var o = JSON.parse(raw);
      if (!o || o.v !== 1) return false;
      S = o;
      S.items = S.items || {}; S.flags = S.flags || {}; S.perks = S.perks || [];
      S.defeated = S.defeated || {}; S.shops = S.shops || {}; S.shopChapter = S.shopChapter || {};
      API.S = S;
      return true;
    } catch (e) { return false; }
  }
  function reset() {
    S = fresh(); API.S = S;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
  }

  function flag(k, v) {
    if (v === undefined) return S.flags[k] || 0;
    S.flags[k] = v;
    return v;
  }
  function cash(n) {
    S.money = Math.max(0, Math.round(S.money + n));
    hud();
    return S.money;
  }
  function charge(n) { if (S.money < n) return false; cash(-n); return true; }
  function count(id) { return S.items[id] || 0; }
  function capLeft() { return Math.max(0, S.cap - count('green') - count('cola')); }
  function give(id, n) {
    n = n || 1;
    if (D.items[id] && D.items[id].kind === 'gear') {
      if (flag('gear_' + id)) return false;
      flag('gear_' + id, 1);
      if (id === 'pack2') S.cap = Math.max(S.cap, 10);
      if (id === 'pack3') S.cap = Math.max(S.cap, 16);
      if (id === 'kicks') S.spd += 3;
      S.perks.push(id);
      hud(); save();
      return true;
    }
    if ((id === 'green' || id === 'cola') && n > 0 && capLeft() < n) {
      n = capLeft();
      if (!n) { toast('Fanny pack is full'); return false; }
    }
    S.items[id] = (S.items[id] || 0) + n;
    if (S.items[id] <= 0) delete S.items[id];
    hud(); return true;
  }
  function take(id, n) {
    n = n || 1;
    S.items[id] = Math.max(0, (S.items[id] || 0) - n);
    if (!S.items[id]) delete S.items[id];
    hud();
  }
  API.flag = flag; API.f = flag; API.cash = cash; API.charge = charge;
  API.give = give; API.take = take; API.count = count;
  API.scripts = D.scripts;
  API.debugBusy = function () { return busy; };
  API.debugSetBusy = function (v) { busy = v; };
  API.debugTarget = function () { return promptTarget ? { kind: promptTarget.kind, label: promptTarget.label } : null; };

  /* ---------------------------------------------------------------- chrome */
  var busy = false;
  function toast(text, kind) {
    var t = $('toast');
    t.textContent = text;
    t.className = 'toast on ' + (kind || '');
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.className = 'toast'; }, 2900);
  }
  API.toast = toast;

  function fade(on) {
    return new Promise(function (res) {
      var f = $('fade');
      f.classList.toggle('on', !!on);
      setTimeout(res, on ? 300 : 320);
    });
  }
  API.fade = fade;

  /* ------------------------------------------------------------------ HUD */
  function hud() {
    if (!$('money')) return;
    $('money').textContent = money(S.money);
    $('moneysub').textContent = S.money >= 500 ? 'GO GET HIM' : 'of $500 bail';
    var pct = clamp(S.hp / S.maxhp * 100, 0, 100);
    $('hpfill').style.width = pct + '%';
    $('hpfill').className = 'hpfill' + (pct < 34 ? ' low' : '');
    $('hptxt').textContent = Math.max(0, Math.round(S.hp)) + '/' + S.maxhp;
    $('lvl').textContent = 'LV ' + S.lvl;
    $('objsmall').textContent = S.obj || '';
    var bar = $('bailfill');
    if (bar) bar.style.width = clamp(S.money / 500 * 100, 0, 100) + '%';
    var ph = $('btnPhone');
    if (ph) ph.classList.toggle('ready', !!flag('phone'));
  }
  API.hud = hud;

  /* ----------------------------------------------------------------- input */
  var keys = {}, moveDir = 0, tapTarget = null;
  addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.l = 1; e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.r = 1; e.preventDefault(); }
    if (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') {
      if (!busy && !$('title').classList.contains('on')) { interact(); e.preventDefault(); }
    }
    if (e.key === 'Escape') closeTop();
    if (e.key === 'i' || e.key === 'I') { if (!busy) openBag(); }
  });
  addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = 0;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = 0;
  });

  function press(dir, on) {
    if (dir === 'l') keys.l = on ? 1 : 0;
    if (dir === 'r') keys.r = on ? 1 : 0;
    if (on) tapTarget = null;
  }
  API.press = press;

  /* ----------------------------------------------------------------- world */
  var scene = { canvas: null, ctx: null, w: 0, h: 0, k: 1, ground: 0 };
  var cam = 0, zone = null, actors = [], monsters = [], punters = [], promptTarget = null;
  var bgImg = null, last = 0, visits = {}, dust = [];

  var ZPOS = { strip: [1520, 1900, 2380], gas: [780, 1120], jail: [640], walmart: [900], field: [600] };

  function enterZone(id, x, opts) {
    zone = D.zones[id];
    S.zone = id; S.x = x == null ? zone.start : x;
    S.facing = 1;
    bgImg = ART.images['img:' + zone.bg] || null;
    actors = (zone.npcs || []).map(function (n) {
      return { who: n.id, x: n.x, label: n.label, script: n.script, kind: 'npc', bob: Math.random() * 6 };
    });
    visits[id] = (visits[id] || 0) + 1;
    monsters = [];
    punters = [];
    (zone.spawns || []).forEach(function (s, i) {
      var key = id + ':' + i + ':' + s.id;
      // Defeated spawns stay defeated: re-entering a zone is not a respawn,
      // so cash/XP can't be farmed by walking in and out. Running or losing
      // leaves the spawn live for a retry.
      if ((!s.cond || s.cond(API)) && !(S.defeated && S.defeated[key])) {
        monsters.push({ id: s.id, x: s.x, home: s.x, dir: Math.random() < .5 ? -1 : 1, bob: Math.random() * 6, live: true, key: key });
      }
    });
    if (flag('ch3')) spawnPunters(true);
    // Shops do NOT restock on zone entry (that was an infinite goods loop);
    // they refill when the story chapter advances. See shopStock().
    cam = clamp(S.x - viewW() * .42, 0, Math.max(0, zone.len - viewW()));
    hud();
    $('zonename').textContent = zone.name;
    $('zonesub').textContent = zone.sub || '';
    $('zonetag').classList.add('on');
    clearTimeout($('zonetag')._t);
    $('zonetag')._t = setTimeout(function () { $('zonetag').classList.remove('on'); }, 3200);
  }
  API.enterZone = enterZone;

  function spawnPunters(first) {
    var spots = ZPOS[S.zone] || [];
    var want = S.zone === 'strip' ? 2 : 1;
    spots.forEach(function (spot, i) {
      if (punters.length >= want) return;
      if (punters.some(function (p) { return Math.abs(p.x - spot) < 60; })) return;
      var c = pick(D.customers);
      punters.push({ who: c.id, data: c, x: spot, bob: Math.random() * 6, dir: 1, life: first ? 1e9 : 60 });
    });
  }

  function viewW() { return scene.w / scene.k; }
  function gx(x) { return (x - cam) * scene.k; }

  function resize() {
    var c = scene.canvas, r = c.getBoundingClientRect();
    var dpr = Math.min(2, devicePixelRatio || 1);
    scene.w = r.width; scene.h = r.height;
    c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr);
    scene.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.k = r.height / 700;
    scene.ground = 520 * scene.k;
    if (cam > Math.max(0, (zone ? zone.len : 0) - viewW())) cam = Math.max(0, (zone ? zone.len : 0) - viewW());
  }
  addEventListener('resize', resize);

  function draw(ts) {
    requestAnimationFrame(draw);
    var dt = Math.min(0.05, (ts - last) / 1000 || 0); last = ts;
    if (!scene.ctx || !zone) return;
    var ctx = scene.ctx, cw = scene.w, ch = scene.h;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#0b0d14'; ctx.fillRect(0, 0, cw, ch);

    /* background: one painted panorama, panned across the zone */
    if (bgImg && bgImg.width) {
      var bh = ch * 1.07, bw = bh * (bgImg.width / bgImg.height);
      var prog = zone.len > viewW() ? clamp(cam / Math.max(1, zone.len - viewW()), 0, 1) : .5;
      var bx = -(prog * Math.max(0, bw - cw));
      var by = ch - bh + 4;
      ctx.drawImage(bgImg, bx, by, bw, bh);
      // colour grade toward the scene's hour
      var tints = { shoulder: 'rgba(255,150,80,.10)', walmart: 'rgba(255,170,110,.08)', walmartin: 'rgba(120,190,220,.10)', strip: 'rgba(90,80,180,.16)', gas: 'rgba(20,80,110,.22)', jail: 'rgba(20,50,130,.26)', field: 'rgba(120,70,160,.18)' };
      ctx.fillStyle = tints[zone.bg] || 'rgba(0,0,0,0)';
      ctx.fillRect(0, 0, cw, ch);
      if (zone.bg === 'jail' || zone.bg === 'gas' || zone.bg === 'field') {
        var grd = ctx.createLinearGradient(0, 0, 0, ch);
        grd.addColorStop(0, 'rgba(5,10,26,.34)'); grd.addColorStop(.55, 'rgba(5,10,26,.06)'); grd.addColorStop(1, 'rgba(5,10,26,.4)');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, cw, ch);
      }
    }

    /* ground shadow band so the cast sits in the scene */
    var gd = ctx.createLinearGradient(0, scene.ground - 40 * scene.k, 0, ch);
    gd.addColorStop(0, 'rgba(8,10,16,0)'); gd.addColorStop(.45, 'rgba(8,10,16,.26)'); gd.addColorStop(1, 'rgba(8,10,16,.62)');
    ctx.fillStyle = gd; ctx.fillRect(0, 0, cw, ch);

    /* props behind the cast */
    (zone.props || []).forEach(function (p) {
      var im = ART.images['prop:' + p.t];
      if (!im || !im.width) return;
      var h = p.s * scene.k, w = h * (im.width / im.height);
      var x = gx(p.x) - w / 2;
      if (x > cw + 40 || x + w < -40) return;
      if (p.t !== 'fence' && p.t !== 'lights') {
        ctx.save();
        ctx.globalAlpha = .22; ctx.fillStyle = '#0a0806';
        ctx.beginPath(); ctx.ellipse(gx(p.x), scene.ground + 1, w * .3, 6 * scene.k, 0, 0, 7); ctx.fill();
        ctx.restore();
      }
      ctx.drawImage(im, x, scene.ground - h + (p.dy || 0), w, h);
    });

    /* punters + npcs + April, sorted by x for overlap */
    var cast = [];
    if (Math.abs(S.x - cam) > -999) cast.push({ x: S.x, kind: 'april' });
    actors.forEach(function (a) { cast.push({ x: a.x, kind: 'npc', a: a }); });
    punters.forEach(function (p) { cast.push({ x: p.x, kind: 'punter', p: p }); });
    monsters.forEach(function (m) { if (m.live) cast.push({ x: m.x, kind: 'mob', m: m }); });
    cast.sort(function (a, b) { return a.x - b.x; });
    cast.forEach(function (o) {
      if (o.kind === 'april') drawApril(ctx);
      else if (o.kind === 'npc') drawNpc(ctx, o.a.x, o.a.who, o.a);
      else if (o.kind === 'punter') drawNpc(ctx, o.p.x, o.p.who, o.p);
      else drawMob(ctx, o.m);
    });

    /* dust */
    for (var i = dust.length - 1; i >= 0; i--) {
      var d = dust[i]; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
      ctx.globalAlpha = Math.max(0, d.life) * .5;
      ctx.fillStyle = '#d8c7a4';
      ctx.beginPath(); ctx.arc(gx(d.x), scene.ground + d.y * scene.k, d.r * scene.k, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      if (d.life <= 0) dust.splice(i, 1);
    }

    /* soft focus edge + top shade */
    var vg = ctx.createRadialGradient(cw / 2, ch * .45, ch * .18, cw / 2, ch * .5, ch * .92);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
  }

  function drawApril(ctx) {
    var fr = 0, moving = Math.abs(S.speed || 0) > 1;
    if (moving) fr = 1 + (Math.floor(S.walkT * 7) % 3); else fr = 0;
    if (S.hurtT > 0) fr = 4;
    var im = ART.images['p:april:' + fr];
    if (!im || !im.width) return;
    var h = 196 * scene.k, w = h * (im.width / im.height);
    ctx.save();
    ctx.translate(gx(S.x), scene.ground + 2);
    if (S.facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(im, -w * .42, -h, w, h);
    ctx.restore();
    if (S.speed) {
      if (Math.random() < .25 && S.onGround) dust.push({ x: S.x - S.facing * 14, y: -2, vx: -S.facing * rnd(6, 24), vy: rnd(-18, -4), life: rnd(.25, .5), r: rnd(1.2, 2.6) });
    }
  }

  function drawNpc(ctx, x, who, a) {
    if (!who) who = 'cust1';
    var im = ART.images['p:' + who + ':0'];
    if (!im || !im.width) im = ART.images['p:cust1:0'];
    if (!im) return;
    var h = (who === 'mush' ? 105 : 186) * scene.k, w = h * (im.width / im.height);
    var bob = Math.sin((performance.now() / 900) + (a.bob || 0)) * 2 * scene.k;
    ctx.save();
    ctx.globalAlpha = .95;
    var sx = gx(x);
    if (x < cam - 80 || x > cam + viewW() + 80) { ctx.restore(); return; }
    ctx.translate(sx, scene.ground + 2 + bob);
    if (a.face < 0) ctx.scale(-1, 1);
    ctx.drawImage(im, -w * .42, -h, w, h);
    ctx.restore();
    // name tag
    if (a.kind === 'npc' && Math.abs(x - S.x) < 300) {
      ctx.font = '700 ' + Math.max(9, 9 * scene.k) + 'px Arial Narrow, sans-serif';
      ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,.5)';
      var label = a.label || who;
      var tw = ctx.measureText(label).width + 10 * scene.k;
      ctx.fillRect(sx - tw / 2, scene.ground - h - 16 * scene.k, tw, 13 * scene.k);
      ctx.fillStyle = '#ffeccb'; ctx.fillText(label, sx, scene.ground - h - 6 * scene.k);
    }
  }

  function drawMob(ctx, m) {
    var img = ART.images['img:' + D.enemies[m.id].img];
    var x = gx(m.x), y = scene.ground - 96 * scene.k + Math.sin((performance.now() / 420) + m.bob) * 4 * scene.k;
    var r = 40 * scene.k;
    if (x < -60 || x > scene.w + 60) return;
    ctx.save();
    var aura = ctx.createRadialGradient(x, y, r * .3, x, y, r * 1.8);
    aura.addColorStop(0, 'rgba(255,120,90,.22)'); aura.addColorStop(1, 'rgba(255,120,90,0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(x, y, r * 1.8, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
    if (img && img.width) { var d = r * 2.4; ctx.drawImage(img, x - d / 2, y - d / 2, d, d); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.strokeStyle = 'rgba(255,180,110,.55)'; ctx.lineWidth = 2 * scene.k; ctx.stroke();
    ctx.font = '800 ' + Math.max(8, 8.5 * scene.k) + 'px Arial Narrow, sans-serif';
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd9a8';
    ctx.fillText((D.enemies[m.id].tag || D.enemies[m.id].name).toUpperCase(), x, y + r + 14 * scene.k);
  }

  /* ----------------------------------------------------------- simulation */
  function tick(ts) {
    requestAnimationFrame(tick);
    var dt = Math.min(.05, (ts - (tick._l || ts)) / 1000); tick._l = ts;
    if (busy || !zone) { S.speed = 0; return; }
    var dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
    var target = null;
    if (!dir && tapTarget != null) {
      var d = tapTarget - S.x;
      if (Math.abs(d) > 12) dir = d > 0 ? 1 : -1; else tapTarget = null;
    }
    var spd = 250 + (S.spd - 7) * 6;
    S.speed = dir * spd;
    if (dir) {
      S.facing = dir;
      S.x = clamp(S.x + dir * spd * dt, 20, zone.len - 20);
      S.walkT = (S.walkT || 0) + dt;
    }
    if (S.hurtT > 0) S.hurtT -= dt;
    var vw = viewW();
    var targetCam = clamp(S.x - vw * .42, 0, Math.max(0, zone.len - vw));
    cam += (targetCam - cam) * Math.min(1, dt * 5);

    /* monsters wander and chase */
    monsters.forEach(function (m) {
      if (!m.live) return;
      var dx = S.x - m.x;
      var chase = Math.abs(dx) < 280 && Math.abs(dx) > 40;
      if (chase) { m.dir = dx > 0 ? 1 : -1; m.x += m.dir * 60 * dt; }
      else {
        m.x += m.dir * 26 * dt;
        if (Math.abs(m.x - m.home) > 90) m.dir *= -1;
      }
      if (Math.abs(dx) < 58 && !m.cool) {
        m.cool = 1;
        startEncounter(m);
      }
    });
    punters.forEach(function (p) { p.life -= dt; });
    punters = punters.filter(function (p) { return p.life > 0; });

    updatePrompt();
    checkExit();
  }

  function startEncounter(m) {
    if (busy) return;
    busy = true;
    m.live = false;
    var id = m.id;
    if (S.zone === 'shoulder' && id === 'hector' && !flag('firstFight')) {
      (async function () {
        try { await D.scripts.firstFight(API); } catch (e) { console.error(e); }
        S.defeated = S.defeated || {}; S.defeated[m.key] = 1;
        monsters = monsters.filter(function (x) { return x !== m; });
        document.getElementById('battle').classList.remove('on');
        busy = false; hud(); save();
      })();
      return;
    }
    var p = (async function () {
      var r = await battle(id, {});
      if (r !== 'win') m.live = true;
      else {
        S.defeated = S.defeated || {}; S.defeated[m.key] = 1;
        if (id === 'flamingo' && flag('flamingoQuest') && !flag('flamingosDone')) {
          flag('flamingoC', (flag('flamingoC') || 0) + 1);
          if (flag('flamingoC') >= 3) {
            flag('flamingosDone', 1);
            toast('Three flamingos handled. Tell Courtney.');
          } else toast('Flamingo down (' + flag('flamingoC') + '/3). Courtney will want to hear about it.');
        }
        if ((id === 'hector' || id === 'breakguy') && flag('gatorQuest') && !flag('gatorsDone')) {
          flag('gatorC', (flag('gatorC') || 0) + 1);
          if (flag('gatorC') >= 3) { flag('gatorsDone', 1); toast('Three suit guys handled. Marcus owes you.'); }
          else toast('Suit guy down (' + flag('gatorC') + '/3).');
        }
      }
      m.cool = 0;
      hud(); save();
      busy = false;
      await wait(250);
      if (m.live === false) monsters = monsters.filter(function (x) { return x !== m; });
    })();
    return p;
  }

  function checkExit() {
    var ex = nearestExit();
    if (ex && Math.abs(S.x - ex.x) < 46) {
      $('exitbtn').classList.add('on');
      $('exitbtn').textContent = 'Enter ' + ex.label;
      $('exitbtn').onclick = function () {
        if (busy) return;
        busy = true;
        var p = (async function () {
          await fade(true);
          enterZone(ex.to, ex.tx);
          resize();
          await fade(false);
          busy = false;
          await runEnter();
        })();
        return p;
      };
    } else $('exitbtn').classList.remove('on');
  }

  function nearestExit() {
    var best = null, bd = 1e9;
    (zone.exits || []).forEach(function (e) {
      if (e.cond && !e.cond(API)) return;
      var d = Math.abs(S.x - e.x);
      if (d < bd) { bd = d; best = e; }
    });
    return bd < 60 ? best : null;
  }

  /* -------------------------------------------------------------- prompts */
  function candidates() {
    var out = [];
    actors.forEach(function (a) {
      if (!a.script) return;
      if (a.who === 'bunny' && flag('bossDown')) return;
      if (a.who === 'bunny' && S.zone === 'strip' && flag('bunnyTax') && flag('ch4')) return;
      out.push({ x: a.x, label: a.label || a.who, kind: 'npc', a: a });
    });
    (zone.hotspots || []).forEach(function (h) {
      if (h.show && !h.show(API)) return;
      out.push({ x: h.x, label: h.label, kind: 'hot', h: h });
    });
    punters.forEach(function (p) {
      out.push({ x: p.x, label: 'Customer — ' + p.data.name, kind: 'punter', p: p });
    });
    return out;
  }

  function updatePrompt() {
    var best = null, bd = 118;
    candidates().forEach(function (c) {
      var d = Math.abs(c.x - S.x);
      if (d < bd) { bd = d; best = c; }
    });
    promptTarget = best;
    var el = $('prompt');
    if (!best) { el.classList.remove('on'); return; }
    el.classList.add('on');
    $('promptlbl').textContent = best.label;
    var x = clamp(gx(best.x), 90, scene.w - 90);
    el.style.transform = 'translate(' + x + 'px,' + (scene.ground - 230 * scene.k) + 'px) translate(-50%,-100%)';
  }

  function interact() {
    if (busy || !zone) return;
    if (promptTarget) {
      var t = promptTarget;
      if (t.kind === 'npc') {
        var npc = t.a, script = D.scripts[npc.script];
        if (script) run(function () { return script(API); });
      } else if (t.kind === 'punter') {
        run(function () { return sell(t.p); });
      } else if (t.kind === 'hot') {
        var h = t.h;
        run(async function () {
          if (h.once && flag('once_' + h.once)) return;
          if (h.once) flag('once_' + h.once, 1);
          if (typeof h.run === 'string') {
            if (h.run === 'cart') {
              if (/^cart[1-5]$/.test(h.id)) flag(h.id, 1);
              return D.cart(API);
            }
            var sc = D.scripts[h.run];
            if (sc) return sc(API);
            return;
          }
          return h.run(API);
        });
      }
      return;
    }
    var ex = nearestExit();
    if (ex) $('exitbtn').click();
  }
  API.interact = interact;

  function closeTop() {
    ['phone', 'bag', 'menu', 'help', 'shop', 'sell'].forEach(function (id) {
      var el = $(id);
      if (el && el.classList.contains('on')) el.classList.remove('on');
    });
    if ($('title').classList.contains('on')) return;
    if ($('dlg').classList.contains('on')) return;
    busy = false; hud();
  }

  function run(fn) {
    if (busy) return;
    busy = true;
    API.lastRun = { at: Date.now(), done: false };
    $('prompt').classList.remove('on');
    Promise.resolve()
      .then(fn)
      .catch(function (e) {
        console.error(e);
        toast('Something in the county broke');
      })
      .then(function () {
        busy = false;
        if (API.lastRun) API.lastRun.done = true;
        hud(); save();
        if (S.money >= 500 && !flag('richToast')) { flag('richToast', 1); toast('You have $500. Take it to Leon.'); }
      });
  }
  API.run = run;

  async function runEnter() {
    S = API.S;
    var fn = D.enter[zone.bg];
    if (fn) {
      busy = true;
      try { await fn(API); } catch (e) { console.error(e); }
      busy = false;
    }
    save();
  }

  /* expose for data scripts */
  function obj(t) { S.obj = t; hud(); save(); }
  API.obj = obj;

  API.travel = async function (to, x) {
    await fade(true);
    enterZone(to, x);
    resize();
    await fade(false);
    await runEnter();
  };
  API.actor = function (who, x, face) {
    actors.push({ who: who, x: x, face: face || -1, bob: 0, kind: 'npc' });
  };
  API.clearActors = function () { actors = []; };

  start();

  function start() {
    scene.canvas = $('view');
    scene.ctx = scene.canvas.getContext('2d');
    resize();
    requestAnimationFrame(draw);
    requestAnimationFrame(tick);
    bindStatic();
    ART.load(function (p) {
      var b = $('loadbar');
      if (b) b.style.width = Math.round(p * 100) + '%';
    }).then(function () {
      $('loadbar').style.width = '86%';
      if (load()) {
        $('btnContinue').hidden = false;
        $('btnContinue').textContent = 'Continue · ' + (D.zones[S.zone] ? D.zones[S.zone].name : 'the trip');
      }
      $('splash').classList.add('gone');
      $('title').classList.add('on');
      hud();
    });
  }

  API.newGame = async function () {
    reset();
    var keep = S; // fresh state
    $('title').classList.remove('on');
    await fade(true);
    enterZone('shoulder', 380);
    resize();
    await fade(false);
    try {
      if (matchMedia('(hover:none)').matches) toast('Hold the arrows to walk. Tap the street to walk there. USE to talk.');
    } catch (e) { }
    busy = true;
    try { await D.intro(API); } catch (e) { console.error(e); }
    busy = false;
    save();
    await wait(300);
    await runEnter();
  };

  API.continueGame = async function () {
    $('title').classList.remove('on');
    await fade(true);
    enterZone(S.zone, S.x);
    resize();
    await fade(false);
    hud();
    save();
  };

  /* ------------------------------------------------------------- dialogue */
  var NAMES = {
    april: 'APRIL', leon: 'LEON', officer: 'DEPUTY DARLENE', bunny: 'BUNNY MAN',
    courtney: 'COURTNEY', ali: 'ALI', marcus: 'MARCUS', clyde: 'CLYDE', mush: 'MUSHROOM',
    barb: 'BARB', clerk: 'ELECTRONICS', hector: 'HECTOR HATER', breakguy: 'GUY ON BREAK'
  };
  var dlgRes = null, typing = null, dlgFull = '', dlgAdvance = null;

  function portraitSrc(who) {
    if (ART.portrait[who]) return ART.portrait[who];
    if (D.enemies[who] && D.enemies[who].img) return '/img/bail/' + D.enemies[who].img + '.jpg';
    var fn = ART.people[who] || ART.people.cust1;
    return ART.uri(fn(0));
  }

  function dlgOpen(who, text, o) {
    o = o || {};
    busy = true;
    var d = $('dlg');
    d.classList.add('on');
    d.className = 'dlg on ' + (who ? 'speak' : 'narr');
    $('dlgName').textContent = who ? (NAMES[who] || who.toUpperCase()) : '';
    $('dlgName').className = 'nname ' + (who || '');
    var por = $('dlgPortrait');
    if (who) {
      por.src = portraitSrc(who);
      por.hidden = false;
    } else por.hidden = true;
    $('dlgChoices').innerHTML = '';
    $('dlgNext').classList.remove('on');
    dlgFull = text;
    var el = $('dlgText');
    el.textContent = '';
    el.classList.toggle('small', !!o.small);
    clearInterval(typing);
    var i = 0;
    typing = setInterval(function () {
      i += 1 + Math.floor(dlgFull.length / 70);
      el.textContent = dlgFull.slice(0, i);
      if (i >= dlgFull.length) {
        clearInterval(typing); typing = null;
        el.textContent = dlgFull;
        if (!o.choices) $('dlgNext').classList.add('on');
      }
    }, 18);
  }

  function dlgClose() {
    clearInterval(typing); typing = null;
    $('dlg').classList.remove('on');
  }

  function say(who, text, o) {
    return new Promise(function (res) {
      dlgOpen(who, text, o);
      dlgRes = res;
    });
  }
  API.say = say;
  API.narrate = function (t) { return say(null, t); };

  function ask(who, text, options) {
    return new Promise(function (res) {
      dlgOpen(who, text, {});
      clearInterval(typing); $('dlgText').textContent = text;
      $('dlgNext').classList.remove('on');
      var box = $('dlgChoices');
      box.innerHTML = '';
      options.forEach(function (label, i) {
        var b = document.createElement('button');
        b.className = 'choice';
        b.textContent = label;
        b.onclick = function () {
          dlgClose();
          res(i);
        };
        box.appendChild(b);
      });
    });
  }
  API.ask = ask;

  function advanceDialog() {
    if (!dlgRes) return;
    if (typing) {
      clearInterval(typing); typing = null;
      $('dlgText').textContent = dlgFull;
      $('dlgNext').classList.add('on');
      return;
    }
    if ($('dlgChoices').children.length) return;
    var r = dlgRes; dlgRes = null;
    dlgClose();
    r();
  }

  function card(kicker, title, sub) {
    return new Promise(function (res) {
      busy = true;
      var c = $('card');
      $('cardK').textContent = kicker || '';
      $('cardT').textContent = title;
      $('cardS').textContent = sub || '';
      c.classList.add('on');
      var done = false;
      function fin() {
        if (done) return; done = true;
        c.classList.remove('on');
        res();
      }
      c.onclick = fin;
      clearTimeout(c._t);
      c._t = setTimeout(fin, 3400);
    });
  }
  API.card = card;

  /* ---------------------------------------------------------------- shops */
  function storyChapter() {
    for (var c = 5; c >= 1; c--) if (flag('ch' + c)) return c;
    return 1;
  }
  function shopStock(id) {
    S.shops = S.shops || {}; S.shopChapter = S.shopChapter || {};
    var ch = storyChapter();
    if (!S.shops[id] || (S.shopChapter[id] || 0) < ch) {
      // First visit, or the story moved on: refill. Walking in and out of
      // the zone within a chapter changes nothing.
      S.shops[id] = {};
      D.shops[id].stock.forEach(function (s) { S.shops[id][s.id] = s.n; });
      S.shopChapter[id] = ch;
    } else if (!flag('shopRescue' + ch) && S.money < 6 && !count('green') && !count('cola') &&
               D.shops[id].stock.every(function (s) { return D.items[s.id].kind !== 'good' || !(S.shops[id][s.id] > 0); })) {
      // Anti-softlock, once per chapter: broke, holding nothing to sell, and
      // this shop is out of goods — one emergency refill of the goods only.
      flag('shopRescue' + ch, 1);
      D.shops[id].stock.forEach(function (s) { if (D.items[s.id].kind === 'good') S.shops[id][s.id] = s.n; });
    }
    return S.shops[id];
  }

  function shop(id) {
    return new Promise(function (res) {
      busy = true;
      var def = D.shops[id], stock = shopStock(id);
      $('shop').classList.add('on');
      $('shopTitle').textContent = def.name;
      $('shopSub').textContent = def.sub;
      $('shopLine').textContent = def.line || '';
      $('shopClose').onclick = function () { $('shop').classList.remove('on'); res(); };
      function render() {
        $('shopMoney').textContent = money(S.money);
        var box = $('shopList');
        box.innerHTML = '';
        def.stock.forEach(function (s) {
          var it = D.items[s.id];
          var left = stock[s.id] || 0;
          var owned = it.kind === 'gear' && flag('gear_' + s.id);
          var price = it.kind === 'good' ? it.buy : it.price;
          var row = document.createElement('div');
          row.className = 'srow' + (owned ? ' owned' : '');
          row.innerHTML = '<div class="snam"><b>' + esc(it.name) + '</b><small>' + esc(it.desc) + '</small></div>' +
            '<div class="sright"><span class="sprice">' + (owned ? 'OWNED' : money(price)) + '</span>' +
            '<span class="sleft">' + (it.kind === 'gear' ? '' : left + ' left') + '</span>' +
            '<button class="buy"' + (owned || left < 1 || S.money < price ? ' disabled' : '') + '>Buy</button></div>';
          var btn = row.querySelector('.buy');
          if (!owned) btn.onclick = function () {
            if (S.money < price || (stock[s.id] || 0) < 1) return;
            if (it.kind === 'good' && capLeft() < 1) { toast('Fanny pack is full — sell something first'); return; }
            charge(price);
            stock[s.id]--;
            give(s.id, 1);
            render();
            toast('Bought ' + it.name);
          };
          box.appendChild(row);
        });
      }
      render();
    });
  }
  API.shop = shop;

  /* ---------------------------------------------------------------- phone */
  function openPhone() {
    if (busy) return;
    if (!flag('phone')) { toast('Phone is dead. Walmart sells minutes.'); return; }
    busy = true;
    var p = $('phone');
    p.classList.add('on');
    var tab = 'case';
    function render() {
      document.querySelectorAll('#phoneTabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === tab); });
      var box = $('phoneBody');
      if (tab === 'case') {
        box.innerHTML = '<div class="pcard"><span class="pk">THE SITUATION</span><h3>' + esc(S.obj || '') + '</h3>' +
          '<div class="pbail"><i style="width:' + clamp(S.money / 500 * 100, 0, 100) + '%"></i></div>' +
          '<small>' + money(S.money) + ' of $500 bail · ' + (count('green') + count('cola')) + '/' + S.cap + ' goods in the fanny pack</small></div>' +
          '<div class="pcard"><span class="pk">GOOD TO KNOW</span><ul class="plist">' +
          '<li>Talk to people with E or USE. Everyone has a price.</li>' +
          '<li>Stop the needle in the green to sell high. Perfect is half again.</li>' +
          '<li>Mushroom helps in fights once he joins. He is a good boy.</li>' +
          '<li>You cannot lose the trip. You can only lose a little money.</li></ul></div>';
      } else if (tab === 'people') {
        box.innerHTML = '<div class="pcard"><span class="pk">MESSAGES</span>' +
          msg('Leon', 'April. Bail is $500. Do not do anything illegal. Okay do something a little illegal.', flag('phone')) +
          msg('Leon', 'Collect call. I am fine. The food is not food.', flag('leonCall1')) +
          msg('Courtney', 'Yard sale. I have a fanny pack and a taser. Do not ask about the taser.', flag('metCourtney')) +
          msg('Ali', 'Rule one: it is a unit of wellness. Rule two: the price is a feeling.', flag('metAli')) +
          msg('UNKNOWN', 'Rent is due. I know where you park. — B.', flag('bunnyTax')) + '</div>' +
          '<div class="pcard"><span class="pk">RULES</span><p class="ptext">The county jail does not take calls. Leon can only call out, and it is collect. Answer when it rings.</p></div>';
      } else {
        var mins = Math.floor((S.secs || 0) / 60);
        box.innerHTML = '<div class="pcard"><span class="pk">STATS</span><div class="pstats">' +
          '<div><b>' + S.lvl + '</b><small>level</small></div>' +
          '<div><b>' + S.wins + '</b><small>fights won</small></div>' +
          '<div><b>' + S.sold + '</b><small>deals made</small></div>' +
          '<div><b>' + mins + 'm</b><small>on the road</small></div>' +
          '<div><b>' + money(S.money) + '</b><small>cash</small></div>' +
          '<div><b>' + (S.perks.length) + '</b><small>upgrades</small></div></div></div>' +
          '<div class="pcard"><span class="pk">THE TRIP</span><p class="ptext">April\'s Quest: Bail Money. A Florida story about lettuce, warm soda, and one very good dog. Made by Leon &amp; Mushroom.</p></div>';
      }
    }
    function msg(who, text, on) {
      return on ? '<div class="msg"><b>' + who + '</b><p>' + esc(text) + '</p></div>' : '';
    }
    document.querySelectorAll('#phoneTabs button').forEach(function (b) {
      b.onclick = function () { tab = b.dataset.t; render(); };
    });
    $('phoneClose').onclick = closePhone;
    function closePhone() { p.classList.remove('on'); busy = false; hud(); }
    API.closePhone = closePhone;
    render();
  }
  API.openPhone = openPhone;

  /* ------------------------------------------------------------------ bag */
  function openBag() {
    if (busy && !$('bag').classList.contains('on')) return;
    $('bag').classList.add('on');
    renderBag();
  }
  function renderBag() {
    busy = true;
    var box = $('bagList');
    box.innerHTML = '';
    $('bagMoney').textContent = money(S.money);
    $('bagCap').textContent = (count('green') + count('cola')) + ' / ' + S.cap + ' goods';
    var any = false;
    Object.keys(S.items).forEach(function (id) {
      if (!S.items[id]) return;
      var it = D.items[id]; if (!it) return;
      any = true;
      var row = document.createElement('div');
      row.className = 'brow';
      row.innerHTML = '<div class="bnam"><b>' + esc(it.name) + ' <span class="bcount">x' + S.items[id] + '</span></b><small>' + esc(it.desc) + '</small></div>';
      var btn = document.createElement('button');
      btn.className = 'bbtn';
      btn.textContent = it.kind === 'good' ? 'SELL IT' : (it.battle ? 'USE' : 'GEAR');
      btn.onclick = function () {
        if (it.kind === 'good') { closeBag(); toast('Walk up to a customer on the strip to sell.'); return; }
        if (it.battle) {
          if (it.battle === 'heal' && S.hp >= S.maxhp) { toast('You are already whole.'); return; }
          if (it.battle === 'vibe' && S.vibe >= S.maxvibe) { toast('Vibe is full. Go sell something.'); return; }
          if (it.battle === 'damage') { toast('Save the spray for a fight.'); return; }
          take(id, 1);
          if (it.battle === 'heal') { S.hp = Math.min(S.maxhp, S.hp + it.pow); toast('+' + it.pow + ' HP'); }
          if (it.battle === 'vibe') { S.vibe = Math.min(S.maxvibe, S.vibe + it.pow); toast('+' + it.pow + ' vibe'); }
          renderBag(); hud(); save();
          return;
        }
        toast('That is gear. It is already on you.');
      };
      row.appendChild(btn);
      box.appendChild(row);
    });
    if (!any) box.innerHTML = '<p class="pempty">Empty. Buy something at Walmart, or round up more lettuce.</p>';
    $('bagClose').onclick = closeBag;
  }
  function closeBag() { $('bag').classList.remove('on'); busy = false; hud(); }
  API.openBag = openBag;

  /* ------------------------------------------------------------------ sell */
  function basePrice(item, zoneId) {
    var bonus = { strip: 4, gas: 7, jail: 11, walmart: 0, shoulder: 0, field: 6 }[zoneId] || 0;
    return Math.round(D.items[item].price + bonus + S.lvl * 1.5);
  }

  function sellPrice(item, mult) {
    var p = basePrice(item, S.zone) * mult;
    if (S.tongue) p *= 1.15;
    if (flag('gear_pack3')) p *= 1.1;
    return Math.max(1, Math.round(p));
  }

  function sell(cust) {
    return new Promise(function (res) {
      busy = true;
      API.lastSell = 'opened';
      var p = cust || { data: pick(D.customers) };
      var c = p.data;
      var item = c.want;
      if (!count(item)) item = count('green') ? 'green' : (count('cola') ? 'cola' : null);
      $('sell').classList.add('on');
      $('sellWho').textContent = c.name;
      $('sellArt').src = portraitSrc(c.id);
      $('sellLine').textContent = pick(c.lines);
      $('sellMeter').classList.remove('on');
      $('sellResult').textContent = '';

      function paint() {
        if (!item) {
          $('sellWant').textContent = 'You have nothing to sell.';
          $('sellPrice').textContent = '';
          $('sellDeal').disabled = true;
          $('sellSafe').disabled = true;
          $('sellSwitch').style.display = 'none';
          $('sellNext').style.display = 'none';
          $('sellDone').style.display = 'block';
          return;
        }
        var other = item === 'green' ? 'cola' : 'green';
        $('sellWant').innerHTML = 'Wants <b>' + D.items[item].short + '</b> · you have ' + count(item) + ' · base <b>' + money(basePrice(item, S.zone)) + '</b>';
        $('sellPrice').textContent = money(sellPrice(item, 1));
        $('sellDeal').disabled = !count(item);
        $('sellSafe').disabled = !count(item);
        $('sellSwitch').style.display = count(other) ? '' : 'none';
        $('sellSwitch').textContent = 'Offer ' + D.items[other].short + ' instead';
      }
      paint();

      $('sellSwitch').onclick = function () { item = item === 'green' ? 'cola' : 'green'; paint(); };

      function meter(mult) {
        return new Promise(function (res2) {
          var bar = $('sellMeter');
          bar.classList.add('on');
          $('sellResult').textContent = '';
          var marker = $('sellMarker');
          var x = 0, dir = 1, dead = false, lastTs = null;
          function frame(ts) {
            if (dead) return;
            var dt = lastTs == null ? 0 : Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
            lastTs = ts;
            x += dir * 87 * dt; /* 1.45%/frame at 60fps, now frame-rate independent */
            if (x > 100) { x = 200 - x; dir = -1; }
            if (x < 0) { x = -x; dir = 1; }
            marker.style.left = x + '%';
            requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
          function stop() {
            if (dead) return;
            dead = true;
            bar.classList.remove('on');
            var dist = Math.abs(x - 50);
            var m = dist <= 9 ? 1.5 : dist <= 22 ? 1.2 : 0.75;
            var label = dist <= 9 ? 'PERFECT' : dist <= 22 ? 'GOOD' : 'LOWBALLED';
            var total = sellPrice(item, m);
            take(item, 1);
            cash(total);
            S.sold = (S.sold || 0) + 1; S.soldValue = (S.soldValue || 0) + total;
            if (S.sold >= 3) { flag('sold3', 1); if (!flag('bunnyTax') && !flag('bossDown')) obj('A man with a lantern is waiting up the strip.'); }
            $('sellResult').innerHTML = '<b class="' + (m === 1.5 ? 'perf' : m === 1.2 ? 'good' : 'bad') + '">' + label + '</b> +' + money(total);
            paint();
            setTimeout(function () { res2(m); }, 420);
          }
          $('sellStop').onclick = stop;
          $('sellMeter').onclick = stop;
        });
      }

      $('sellDeal').onclick = async function () {
        $('sellDeal').disabled = true; $('sellSafe').disabled = true; $('sellSwitch').disabled = true;
        await meter();
        $('sellDeal').disabled = false; $('sellSafe').disabled = false; $('sellSwitch').disabled = false;
        finishOpts();
      };
      $('sellSafe').onclick = function () {
        if (!count(item)) return;
        var total = sellPrice(item, 1);
        take(item, 1); cash(total);
        S.sold = (S.sold || 0) + 1; S.soldValue = (S.soldValue || 0) + total;
        if (S.sold >= 3) { flag('sold3', 1); if (!flag('bunnyTax') && !flag('bossDown')) obj('A man with a lantern is waiting up the strip.'); }
        $('sellResult').innerHTML = '<b class="good">SOLD</b> +' + money(total);
        paint();
        finishOpts();
      };

      function finishOpts() {
        $('sellWho').textContent = count('green') + count('cola') ? 'Sale made' : 'Sold out';
        $('sellBtns').classList.add('after');
        $('sellDeal').style.display = 'none';
        $('sellSafe').style.display = 'none';
        $('sellNext').style.display = 'block';
        $('sellDone').style.display = 'block';
        if (S.sold >= 3 && !flag('bunnyTaunt') && !flag('bunnyTax') && !flag('bossDown')) {
          flag('bunnyTaunt', 1);
          $('sellLine').textContent = '"You are good at this." A voice behind you. A lantern clicks on.';
        }
      }
      $('sellNext').onclick = function () {
        var fresh = pick(D.customers);
        c = fresh; item = c.want;
        if (!count(item)) item = count('green') ? 'green' : (count('cola') ? 'cola' : null);
        $('sellWho').textContent = c.name;
        $('sellArt').src = portraitSrc(c.id);
        $('sellLine').textContent = pick(c.lines);
        $('sellResult').textContent = '';
        $('sellBtns').classList.remove('after');
        $('sellDeal').style.display = '';
        $('sellSafe').style.display = '';
        $('sellNext').style.display = 'none';
        $('sellDone').style.display = 'none';
        paint();
      };
      $('sellDone').onclick = function () {
        $('sell').classList.remove('on');
        if (p.life !== undefined) p.life = 0;
        setTimeout(function () { spawnPunters(false); }, 12000);
        save();
        res();
      };
      $('sellClose').onclick = function () {
        $('sell').classList.remove('on');
        if (p.life !== undefined) p.life = 0;
        save();
        res();
      };
    });
  }
  API.sell = sell;

  /* ---------------------------------------------------------------- battle */
  var B = null;

  function battle(id, opts) {
    opts = opts || {};
    if (S.hp < 1) S.hp = Math.max(1, Math.round(S.maxhp * .25));
    $('dlg').classList.remove('on');
    $('card').classList.remove('on');
    return new Promise(function (finish) {
      var def = D.enemies[id];
      var E = {
        id: id, name: def.name, img: def.img, portrait: def.portrait, lv: def.lv,
        maxhp: Math.round(def.hp * (opts.hpScale || 1)), hp: 0, atk: def.atk, def: def.def, spd: def.spd,
        xp: def.xp, cash: def.cash, charm: 0, stun: 0, charge: null, moves: def.moves, boss: !!def.boss, soft: !!opts.soft
      };
      E.hp = E.maxhp;
      if (E.soft) E.atk = Math.round(E.atk * .82);
      if (opts.tutorial) { E.maxhp = Math.round(E.maxhp * .7); E.hp = E.maxhp; E.atk = Math.round(E.atk * .72); E.cash = 9; }
      if (E.boss && flag('receipt')) E.atk = Math.round(E.atk * .9);
      B = { E: E, opts: opts, turn: 1, guard: 0, weak: 0, res: finish, mushMeter: 0 };
      busy = true;
      document.body.classList.add('inbattle');
      $('prompt').classList.remove('on');
      $('battle').classList.add('on');
      $('bEnemyImg').src = def.img ? ('/img/bail/' + def.img + '.jpg') : portraitSrc(def.portrait);
      var mimg = $('bmush').querySelector('img');
      if (mimg && !mimg.getAttribute('src')) mimg.src = portraitSrc('mush');
      $('bEnemyImg').classList.toggle('round', !def.img);
      $('baprilImg').src = ART.uri(ART.people.april(0));
      $('bmush').classList.toggle('on', !!flag('mushJoined'));
      $('bLog').innerHTML = '';
      blog(def.intro || E.name + ' blocks the road.');
      bUp();
      if (opts.duel) blog('Clyde cracks his neck. "Fair fight. No biting."');
      setTimeout(function () { playerTurn(); }, 320);
    });
  }
  API.battle = battle;

  function blog(t, cls) {
    var l = $('bLog');
    var d = document.createElement('p');
    if (cls) d.className = cls;
    d.innerHTML = t;
    l.appendChild(d);
    while (l.children.length > 3) l.removeChild(l.firstChild);
  }

  function bUp() {
    if (!B) return;
    var E = B.E;
    $('bEname').textContent = E.name;
    $('bElv').textContent = 'LV ' + E.lv + (E.boss ? ' · BOSS' : '');
    $('bEhp').style.width = clamp(E.hp / E.maxhp * 100, 0, 100) + '%';
    $('bEhpTxt').textContent = Math.max(0, E.hp) + '/' + E.maxhp;
    $('bEcharm').style.width = clamp(E.charm, 0, 100) + '%';
    $('bEcharmWrap').classList.toggle('full', E.charm >= 100);
    $('bA_Hp').style.width = clamp(S.hp / S.maxhp * 100, 0, 100) + '%';
    $('bA_HpTxt').textContent = Math.max(0, Math.round(S.hp)) + '/' + S.maxhp;
    $('bA_Vb').style.width = clamp(S.vibe / S.maxvibe * 100, 0, 100) + '%';
    $('bA_VbTxt').textContent = S.vibe + '/' + S.maxvibe;
    $('bMushMeter').style.width = clamp(B.mushMeter / 3 * 100, 0, 100) + '%';
    $('bTurn').textContent = 'TURN ' + B.turn;
    if ($('bAlv')) $('bAlv').textContent = 'LV ' + S.lvl;
    hud();
  }

  function bfloat(text, cls) {
    var d = document.createElement('span');
    d.className = 'bfloat ' + (cls || '');
    d.textContent = text;
    $('bFloat').appendChild(d);
    setTimeout(function () { d.remove(); }, 1100);
  }

  function hitFX(target, cls) {
    var el = target === 'april' ? $('bapril') : $('bEnemy');
    el.classList.add(cls || 'hit');
    setTimeout(function () { el.classList.remove(cls || 'hit'); }, 320);
  }

  function dmgCalc(atk, pow, def) {
    return Math.max(1, Math.round((atk * pow - def * 0.55) * rnd(.9, 1.12)));
  }

  function playerTurn() {
    if (!B) return;
    var E = B.E;
    if (E.hp <= 0) return win();
    if (S.hp <= 0) return lose();
    if (B.stunned) {
      B.stunned = 0;
      blog('April is still seeing double. She loses the turn.', 'bad');
      return setTimeout(enemyTurn, 650);
    }
    $('bCmd').classList.add('on');
    renderCmds();
  }

  function renderCmds() {
    var E = B.E, box = $('bCmd');
    var cmds = [
      { id: 'slap', n: 'SLAP', s: 'free · 1× atk', cost: 0 },
      { id: 'spray', n: 'VIBE SPRAY', s: '2 vibe · 1.4× + stun · no item used', cost: 2 },
      { id: 'talk', n: 'SWEET TALK', s: E.boss ? '1 vibe · bosses only soften' : '1 vibe · charm them out', cost: 1 },
      { id: 'guard', n: 'GUARD', s: 'half damage · +2 vibe', cost: 0 },
      { id: 'item', n: 'ITEM', s: 'bags, Pepper Spray, snacks', cost: 0 },
      { id: 'run', n: 'RUN', s: E.boss ? 'not from this' : 'maybe', cost: 0, dis: E.boss }
    ];
    if (flag('gear_tase')) cmds.splice(2, 0, { id: 'tase', n: 'TASE', s: '3 vibe · 1.9×, ignores guard', cost: 3 });
    box.innerHTML = '';
    cmds.forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'bcmd' + (c.id === 'run' ? ' dim' : '');
      b.innerHTML = '<b>' + c.n + '</b><small>' + c.s + '</small>';
      b.disabled = !!c.dis || S.vibe < c.cost;
      b.onclick = function () { choose(c.id); };
      box.appendChild(b);
    });
    var charmHint = $('bCharmHint');
    if (charmHint) charmHint.textContent = 'CHARM ' + Math.round(E.charm) + '%' + (E.boss ? ' (boss cap 50%)' : '');
  }

  async function choose(id) {
    if (!B) return;
    $('bCmd').classList.remove('on');
    var E = B.E;
    if (id === 'item') return itemMenu();
    if (id === 'guard') {
      B.guard = 1; S.vibe = Math.min(S.maxvibe, S.vibe + 2);
      blog('April guards. She has seen a lot of parking lots.', '');
      bUp();
      return setTimeout(enemyTurn, 500);
    }
    if (id === 'run') {
      var chance = .5 + (S.spd - E.spd) * .05;
      if (Math.random() < chance) {
        blog('April leaves. Quickly. With dignity.', 'good');
        await wait(500);
        return endBattle('run');
      }
      blog('She trips on a curb. Florida wins again.', 'bad');
      return setTimeout(enemyTurn, 650);
    }
    if (id === 'talk') {
      S.vibe -= 1;
      var add = 28 + S.lvl * 4 + (S.tongue ? 12 : 0);
      // Bosses cap at 50% charm: Sweet Talk softens them, it never talks a
      // boss out of the fight. Regular enemies still charm out at 100%.
      E.charm = Math.min(E.boss ? 50 : 100, E.charm + add);
      bfloat('+CHARM', 'charm');
      $('bEnemy').classList.add('charmed');
      setTimeout(function () { $('bEnemy').classList.remove('charmed'); }, 400);
      blog(pick(['April says something so reasonable the monster has to sit down.', 'April offers a warm Coke and a compliment.', 'April tilts her head and says, "Really?"', 'April mentions the economy. The monster nods.']), '');
      bUp();
      if (E.charm >= 100) {
        await wait(450);
        blog('<b>' + esc(E.name) + ' is charmed out.</b> They pay for the conversation.', 'good');
        var tip = Math.max(6, Math.round(E.cash * .8));
        cash(tip);
        bfloat('+' + money(tip), 'good');
        await wait(700);
        return endBattle('win', true);
      }
      return setTimeout(enemyTurn, 620);
    }
    if (id === 'slap' || id === 'spray' || id === 'tase') {
      var cost = id === 'spray' ? 2 : id === 'tase' ? 3 : 0;
      S.vibe = Math.max(0, S.vibe - cost);
      var pow = id === 'slap' ? 1 : id === 'spray' ? 1.4 : 1.9;
      var crit = Math.random() < (id === 'tase' ? .18 : .1);
      var d = dmgCalc(S.atk * (B.weak > 0 ? .75 : 1), pow, E.def);
      if (crit) d = Math.round(d * 1.6);
      E.hp -= d;
      $('bapril').classList.add('act');
      setTimeout(function () { $('bapril').classList.remove('act'); }, 300);
      hitFX('enemy');
      bfloat('-' + d, crit ? 'crit' : 'dmg');
      blog((id === 'slap' ? 'April slaps.' : id === 'spray' ? 'Vibe spray. Right in the feelings.' : 'The taser makes a sound like a bug zapper.') + (crit ? ' <b>CRITICAL.</b>' : '') + ' <b>' + d + '</b>', 'good');
      if (id === 'spray' && Math.random() < .4 && E.hp > 0) { E.stun = 1; blog('They are blinking a lot. Stunned.', ''); }
      bUp();
      if (E.hp <= 0) return setTimeout(win, 500);
      return setTimeout(enemyTurn, 600);
    }
  }

  function itemMenu() {
    var box = $('bCmd');
    box.classList.add('on');
    box.innerHTML = '';
    var list = [];
    if (count('bandage')) list.push({ id: 'bandage', n: 'Band-Aid', s: 'heal 22' });
    if (count('corndog')) list.push({ id: 'corndog', n: 'Corndog', s: 'heal 34' });
    if (count('energy')) list.push({ id: 'energy', n: 'Energy Drink', s: '+4 vibe' });
    if (count('spray')) list.push({ id: 'spray', n: 'Pepper Spray (item)', s: 'uses 1 · 18-23 damage + sure stun' });
    if (count('green')) list.push({ id: 'green', n: 'Throw Green', s: '14 damage · uses a bag' });
    if (count('cola')) list.push({ id: 'cola', n: 'Shake a Cola', s: 'heal 10 · uses a cola' });
    if (!list.length) { blog('The fanny pack is empty. Embarrassing.', 'bad'); return renderCmds(); }
    list.forEach(function (it) {
      var b = document.createElement('button');
      b.className = 'bcmd';
      b.innerHTML = '<b>' + it.n + '</b><small>' + it.s + ' · x' + count(it.id) + '</small>';
      b.onclick = function () { useItem(it.id); };
      box.appendChild(b);
    });
    var back = document.createElement('button');
    back.className = 'bcmd dim'; back.innerHTML = '<b>BACK</b><small>pick a move</small>';
    back.onclick = function () { renderCmds(); };
    box.appendChild(back);
  }

  async function useItem(id) {
    $('bCmd').classList.remove('on');
    var it = D.items[id];
    take(id, 1);
    if (it.battle === 'heal') { S.hp = Math.min(S.maxhp, S.hp + it.pow); bfloat('+' + it.pow, 'good'); blog('April uses ' + it.name + '. <b>+' + it.pow + ' HP</b>', 'good'); }
    if (it.battle === 'vibe') { S.vibe = Math.min(S.maxvibe, S.vibe + it.pow); bfloat('+' + it.pow + ' VIBE', 'charm'); blog('April drinks ' + it.name + '. Her eyes make a sound.', 'good'); }
    if (it.battle === 'damage') { var d = 18 + Math.round(rnd(0, 5)); B.E.hp -= d; hitFX('enemy'); bfloat('-' + d, 'dmg'); blog('Pepper spray to the face. <b>' + d + '</b>', 'good'); if (B.E.hp > 0) { B.E.stun = 1; blog('They are down a turn.', ''); } }
    if (id === 'green') { var gd = 14 + Math.round(rnd(0, 6)); B.E.hp -= gd; hitFX('enemy'); bfloat('-' + gd, 'dmg'); blog('April throws a bag of green. It is mostly lettuce. It still works. <b>' + gd + '</b>', 'good'); }
    if (id === 'cola') { S.hp = Math.min(S.maxhp, S.hp + 10); bfloat('+10', 'good'); blog('Warm cola. +10 HP. Do not think about it.', 'good'); }
    bUp();
    if (B.E.hp <= 0) return setTimeout(win, 450);
    setTimeout(enemyTurn, 600);
  }

  async function enemyTurn() {
    if (!B) return;
    var E = B.E;
    if (E.hp <= 0) return win();
    if (S.hp <= 0) return lose();
    if (E.stun > 0) {
      E.stun--;
      blog(esc(E.name) + ' is stunned. They wobble.', '');
      return afterEnemy();
    }
    var move = E.charge || pick(E.moves);
    if (move.t && !E.charge) {
      E.charge = move;
      blog('<b>' + esc(E.name) + '</b> winds up: ' + esc(move.n) + '.', 'warn');
      $('bEnemy').classList.add('wind');
      setTimeout(function () { $('bEnemy').classList.remove('wind'); }, 700);
      return afterEnemy();
    }
    E.charge = null;
    if (move.k === 'stun') {
      B.stunned = 1;
      blog(esc(E.name) + ' uses ' + esc(move.n) + '. April\'s ears ring.', 'bad');
      return afterEnemy();
    }
    if (move.k === 'steal') {
      var takeAmt = Math.min(S.money, 4 + E.lv * 2);
      if (takeAmt > 0) { cash(-takeAmt); bfloat('-' + money(takeAmt), 'bad'); blog(esc(E.name) + ' uses ' + esc(move.n) + ' and takes <b>' + money(takeAmt) + '</b>.', 'bad'); }
      else blog(esc(E.name) + ' tries to take your money. You have none. It is awkward for everyone.', '');
      return afterEnemy();
    }
    if (move.k === 'weaken') {
      B.weak = 3; blog(esc(E.name) + ' uses ' + esc(move.n) + '. April feels 25% worse. Her attack is down.', 'bad');
      bfloat('-ATK', 'bad');
      return afterEnemy();
    }
    if (move.k === 'vibedrain') {
      S.vibe = Math.max(0, S.vibe - 2); blog(esc(E.name) + ' shrieks. Vibe -2.', 'bad');
      return afterEnemy();
    }
    var d = dmgCalc(E.atk, move.p || 1, S.def);
    if (B.guard) { d = Math.max(1, Math.round(d * .45)); B.guard = 0; blog('April guards. It still hurts.', ''); }
    S.hp -= d;
    $('bapril').classList.add('hit');
    setTimeout(function () { $('bapril').classList.remove('hit'); }, 300);
    bfloat('-' + d, 'bad');
    blog('<b>' + esc(E.name) + '</b> uses ' + esc(move.n) + '. <b>' + d + '</b> damage.', 'bad');
    if (B.weak > 0) B.weak--;
    bUp();
    if (S.hp <= 0) return setTimeout(lose, 600);
    afterEnemy();
  }

  async function afterEnemy() {
    if (!B) return;
    bUp();
    if (flag('mushJoined') && B.turn % 2 === 0) {
      await wait(420);
      await mushAct();
    }
    B.turn++;
    if (B.E.hp <= 0) return win();
    setTimeout(playerTurn, 520);
  }

  async function mushAct() {
    var E = B.E;
    B.mushMeter = (B.mushMeter || 0) + 1;
    if (B.mushMeter >= 3) {
      B.mushMeter = 0;
      var big = 26 + S.lvl * 3;
      E.hp -= big;
      hitFX('enemy'); bfloat('-' + big, 'crit');
      blog('<b>MUSHROOM GOES FULL GOOD BOY.</b> ' + big + ' damage. Nobody knows how.', 'good');
      $('bmush').classList.add('act');
      setTimeout(function () { $('bmush').classList.remove('act'); }, 500);
      bUp(); return;
    }
    var roll = Math.random();
    if (roll < .3) { var d = 12 + S.lvl * 2; E.hp -= d; hitFX('enemy'); bfloat('-' + d, 'dmg'); blog('Mushroom bites a leg. <b>' + d + '</b>', 'good'); }
    else if (roll < .6) { E.stun = 1; blog('Mushroom barks once. The whole street hears it. Stunned.', 'good'); }
    else if (roll < .85) { S.hp = Math.min(S.maxhp, S.hp + 10); bfloat('+10', 'good'); blog('Mushroom leans on April. +10 HP. Good boy.', 'good'); }
    else { S.vibe = Math.min(S.maxvibe, S.vibe + 2); bfloat('+2 VIBE', 'charm'); blog('Mushroom does a spin. April feels better about everything.', 'good'); }
    $('bmush').classList.add('act');
    setTimeout(function () { $('bmush').classList.remove('act'); }, 450);
    bUp();
  }

  async function win(silentXP) {
    if (!B || B.done) return;
    B.done = true;
    $('bCmd').classList.remove('on');
    var E = B.E;
    $('bEnemy').classList.add('dead');
    blog('<b>WIN.</b> ' + esc(E.name) + ' has had enough.', 'good');
    var m = E.cash || 0;
    if (m) { cash(m); bfloat('+' + money(m), 'good'); }
    var xp = E.xp || 0;
    S.xp += xp;
    if (!silentXP) blog('+' + xp + ' XP · +' + money(m), '');
    if (Math.random() < .3) { give('bandage', 1); blog('They dropped a Band-Aid. Still sticky. You take it.', ''); }
    await wait(700);
    if (B.opts.boss) await wait(300);
    await checkLevel();
    endBattle('win');
  }

  async function checkLevel() {
    var need = [0, 24, 55, 100, 165, 250, 380, 540, 760];
    while (S.lvl < 8 && S.xp >= need[S.lvl]) {
      S.xp -= need[S.lvl];
      S.lvl++;
      S.maxhp += 8; S.hp = S.maxhp; S.atk += 2; S.def += 1; S.spd += 1;
      S.maxvibe += 2; S.vibe = S.maxvibe;
      $('bCmd').classList.remove('on');
      await levelCard();
    }
  }

  function levelCard() {
    return new Promise(function (res) {
      var picks = D.perks.slice().sort(function () { return Math.random() - .5; }).slice(0, 3);
      $('perk').classList.add('on');
      $('perkLv').textContent = 'LEVEL ' + S.lvl;
      $('perkSub').textContent = 'Max HP up. Attack up. Pick one more thing.';
      var box = $('perkList');
      box.innerHTML = '';
      picks.forEach(function (p) {
        var b = document.createElement('button');
        b.className = 'perkbtn';
        b.innerHTML = '<b>' + p.name + '</b><small>' + p.desc + '</small>';
        b.onclick = function () {
          p.apply(S);
          S.perks.push(p.id);
          $('perk').classList.remove('on');
          hud(); save();
          res();
        };
        box.appendChild(b);
      });
    });
  }

  async function lose() {
    if (!B || B.done) return;
    B.done = true;
    $('bCmd').classList.remove('on');
    blog('April sits down on the curb. The curb is warm. Everything is warm.', 'bad');
    await wait(800);
    endBattle('lose');
  }

  function endBattle(result, charmed) {
    if (!B) return;
    var res = B.res, wasTutorial = B.opts.tutorial, wasDuel = B.opts.duel || B.opts.noGameOver;
    B = null;
    if (result === 'win') S.wins = (S.wins || 0) + 1; /* tutorial, open-world, Clyde and boss alike */
    if (wasTutorial && result === 'win') { S.hp = S.maxhp; S.vibe = S.maxvibe; }
    if (wasDuel && result === 'lose') S.hp = Math.max(S.hp, Math.max(1, Math.round(S.maxhp * .25)));
    $('battle').classList.remove('on');
    $('bEnemy').classList.remove('dead');
    document.body.classList.remove('inbattle');
    busy = false;
    hud(); save();
    res(result);
  }

  API.healHalf = function () { S.hp = Math.min(S.maxhp, Math.round(S.hp + S.maxhp * .6)); S.vibe = S.maxvibe; hud(); bUp(); };
  API.loseToBoss = async function () {
    await fade(true);
    S.hp = S.maxhp; S.vibe = S.maxvibe;
    enterZone('jail', 1200); resize();
    await fade(false);
    toast('You wake up at the jail fence. Mushroom is licking your face.');
  };

  /* soft-loss for normal battles: you wake up poorer, not dead */
  var origLose = lose;
  lose = async function () {
    if (!B) return;
    var duel = B.opts.duel || B.opts.noGameOver;
    if (duel) return origLose();
    if (B.done) return;
    B.done = true;
    $('bCmd').classList.remove('on');
    blog('Everything goes soft at the edges.', 'bad');
    await wait(600);
    endBattle('lose');
    await fade(true);
    var lost = Math.round(S.money * .25);
    if (lost) cash(-lost);
    S.hp = S.maxhp; S.vibe = S.maxvibe;
    enterZone(S.zone, D.zones[S.zone].start); resize();
    await fade(false);
    toast(lost ? 'You wake up behind a dumpster. -' + money(lost) + '. Do not ask.' : 'You wake up behind a dumpster. Nothing left to take.');
  };

  /* ------------------------------------------------------------- bail/end */
  API.payBail = async function () {
    if (S.money < 500) { toast('You need $500. You have ' + money(S.money) + '.'); return; }
    charge(500);
    S.ended = 1;
    save();
    await D.ending(API);
  };

  API.endingScreen = async function () {
    await fade(true);
    busy = false;
    var e = $('ending');
    e.classList.add('on');
    var mins = Math.max(1, Math.round((S.secs || 0) / 60));
    $('endStats').innerHTML = '<div><b>' + mins + 'm</b><small>on the road</small></div>' +
      '<div><b>' + S.wins + '</b><small>fights won</small></div>' +
      '<div><b>' + S.sold + '</b><small>deals</small></div>' +
      '<div><b>' + S.lvl + '</b><small>level</small></div>';
    $('endAgain').onclick = function () { e.classList.remove('on'); reset(); location.reload(); };
    await fade(false);
  };

  /* ------------------------------------------------------------- bindings */
  function buzz(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) { }
  }

  function bindStatic() {
    $('dlg').onclick = advanceDialog;
    $('btnL').onpointerdown = function (e) {
      e.preventDefault();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { }
      buzz(6); press('l', 1);
    };
    $('btnL').onpointerup = $('btnL').onpointerleave = $('btnL').onpointercancel = function () { press('l', 0); };
    $('btnR').onpointerdown = function (e) {
      e.preventDefault();
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { }
      buzz(6); press('r', 1);
    };
    $('btnR').onpointerup = $('btnR').onpointerleave = $('btnR').onpointercancel = function () { press('r', 0); };
    $('btnE').onclick = function () { buzz(10); interact(); };
    $('btnBag').onclick = function () { openBag(); };
    $('btnPhone').onclick = function () { openPhone(); };
    $('walletbtn').onclick = function () { openPhone(); };
    $('btnHelp').onclick = function () { $('help').classList.add('on'); };
    $('helpClose').onclick = function () { $('help').classList.remove('on'); };
    $('btnMenu').onclick = function () { if (busy) return; $('menu').classList.add('on'); };
    $('menuClose').onclick = function () { $('menu').classList.remove('on'); };
    $('menuSave').onclick = function () { save(); toast('Saved. The county remembers.'); $('menu').classList.remove('on'); };
    $('menuTitle').onclick = function () { save(); $('menu').classList.remove('on'); $('title').classList.add('on'); $('btnContinue').hidden = false; $('btnContinue').textContent = 'Continue · ' + D.zones[S.zone].name; };
    $('menuRestart').onclick = function () {
      if (!confirm('Start the whole trip over? The current save goes away.')) return;
      reset(); location.reload();
    };
    $('btnNew').onclick = function () {
      var has = false;
      try { has = !!localStorage.getItem(SAVE_KEY); } catch (e) { }
      if (has && !confirm('Start the trip over? The saved trip will be lost.')) return;
      $('title').classList.remove('on'); API.newGame();
    };
    $('btnContinue').onclick = function () { $('title').classList.remove('on'); API.continueGame(); };
    $('btnHow').onclick = function () { $('help').classList.add('on'); };
    $('bagClose').onclick = closeBag;
    $('view').addEventListener('pointerdown', function (e) {
      if (busy) return;
      var r = $('view').getBoundingClientRect();
      var x = cam + (e.clientX - r.left) / scene.k;
      tapTarget = clamp(x, 20, D.zones[S.zone].len - 20);
    });
    addEventListener('keydown', function (e) {
      if ((e.key === 'e' || e.key === 'E') && $('title').classList.contains('on')) { }
    });
    var secs = setInterval(function () { if (!busy && zone) { S.secs = (S.secs || 0) + 1; } }, 1000);
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
  }
})();

/* APEXLINE boot, race lifecycle, input wiring, results. */
(function () {
  'use strict';
  var D = ApexData, S = ApexStore, C = RaceCore, UI = null;
  var lastCfg = null, paused = false, current = null;

  function $(id) { return document.getElementById(id); }
  function show(id, on) { var el = $(id); if (el) el.classList.toggle('on', !!on); }

  function init() {
    UI = window.ApexUI;
    UI.init();
    var saved = S.get();
    var engine = window.ApexEngine;
    engine.sound.setOn(saved.settings.sound);
    engine.init($('track-canvas'), {
      paint: function () {
        if (!current) return {};
        var p = S.paintOf(current.carId);
        return p;
      },
      body: function () {
        if (!current) return 'coupe';
        var v = S.vehicle(current.carId);
        return (v && v.body) || 'coupe';
      },
      look: function () {
        if (!current) return null;
        var v = S.vehicle(current.carId);
        return (v && v.look) || null;
      },
      onFinish: finishRace
    });
    wireControls();
    wirePause();
    updater.init();
    S.checkAchievements();
    UI.render();
  }

  /* ---------------- race ---------------- */
  function startRace(cfg) {
    // Career and weekly events run exactly as set: track, laps, rivals,
    // difficulty and layout cannot be softened from the setup sheet.
    if (cfg.career) {
      var series = D.SERIES.filter(function (x) { return x.id === cfg.career.seriesId; })[0];
      var ev = series && series.events[cfg.career.eventIndex];
      if (!ev) return;
      cfg = Object.assign({}, cfg, {
        trackId: ev.track, laps: ev.laps, rivals: ev.rivals, reverse: !!ev.reverse,
        diff: null, weekly: false, mode: 'career'
      });
      cfg.career = Object.assign({}, cfg.career, { target: ev.place });
    } else if (cfg.weekly) {
      var wkTrack = D.WEEKLY.trackRotate[C.weeklySeed() % D.WEEKLY.trackRotate.length];
      cfg = Object.assign({}, cfg, {
        trackId: wkTrack, laps: null, rivals: 6, reverse: false, diff: null, mode: 'weekly'
      });
    }
    var trackDef = D.TRACKS.filter(function (t) { return t.id === cfg.trackId; })[0];
    if (!trackDef) return;
    var fee = (cfg.career || cfg.rivals === 0) ? 0 : trackDef.entry; // solo time trial: no entry, no payout
    var save = S.get();
    if (fee && save.chrome < fee) {
      UI.toast({ name: 'Entry fee missing', note: 'You need C ' + (fee - save.chrome).toLocaleString() + ' more, or race a free road.' });
      return;
    }
    if (fee) S.addChrome(-fee);
    var carId = S.activeCarId();
    var car = S.car(carId);
    var vehicle = S.vehicle(carId);
    var perf = C.perf(vehicle, car.upgrades);
    var track = C.buildTrack(trackDef, { reverse: !!cfg.reverse });
    var race = C.createRace({
      track: track, vehicle: vehicle, upgrades: car.upgrades, perf: perf, stockPerf: C.perf(vehicle, {}),
      laps: cfg.laps || trackDef.laps, rivals: cfg.rivals == null ? 6 : cfg.rivals,
      difficulty: cfg.diff || trackDef.diff, reverse: !!cfg.reverse,
      assist: S.get().settings.assist,
      rivalNames: D.RIVAL_NAMES,
      rivalCars: D.VEHICLES.filter(function (x) { return x.klass === vehicle.klass && x.id !== vehicle.id; })
        .concat(D.VEHICLES.filter(function (x) { return x.klass !== vehicle.klass && x.id !== vehicle.id; }))
        .map(function (x) { return { body: x.body, paint: x.paint, look: x.look }; }),
      seed: (Date.now() % 99991), mode: cfg.mode
    });
    current = { cfg: cfg, race: race, carId: carId, trackDef: trackDef, fee: fee, startedAt: Date.now() };
    lastCfg = cfg;
    paused = false;
    show('race-screen', true);
    show('race-paused', false);
    UI.hideResults();
    document.body.style.overflow = 'hidden';
    var eng = window.ApexEngine;
    eng.setTouch({ steer: 0, throttle: false, brake: false, boost: false });
    eng.start(race, { quality: S.get().settings.quality, muted: !S.get().settings.sound });
    $('race-name').textContent = trackDef.name + (cfg.reverse ? ' · reverse' : '');
    $('race-mode').textContent = cfg.career ? 'Career' : cfg.weekly ? 'Weekly event' : 'Quick race';
  }

  function finishRace(result) {
    if (!current) return;
    var cfg = current.cfg, trackDef = current.trackDef, race = current.race;
    result.usedNitro = race.stats.nitroUsed > 0 || race.player.nitro < race.perf.nitroMax - 0.01;
    var ctx = {
      track: trackDef,
      difficulty: cfg.diff || trackDef.diff,
      reverse: !!cfg.reverse,
      mode: cfg.mode,
      career: cfg.career,
      laps: race.laps,
      km: race.player.totalKm
    };
    var out = S.recordRace(result, ctx);
    var s = S.get();
    var placeWord = ['1st', '2nd', '3rd'][result.place - 1] || result.place + 'th';
    var glowSent = S.glowUser() ? 'Sent to your Glow balance.' : 'Glow is held on this device until you sign in.';
    var html = '<div class="mx-auto max-w-md">' +
      '<p class="kick text-center">' + (cfg.career ? 'Career' : cfg.weekly ? 'Weekly event' : 'Quick race') + ' · ' + trackDef.name + '</p>' +
      '<div class="mt-2 text-center"><div class="place-big">' + placeWord + '<small> / ' + result.fieldSize + '</small></div>' +
      '<p class="muted">' + UI.fmtTime(result.time) + (result.bestLap ? ' · best lap ' + UI.fmtTime(result.bestLap) : '') + '</p></div>' +
      '<div class="card mt-3">' +
      '<div class="kv"><span class="dim">Chrome won</span><b class="text-gold">+ ' + result.payout.chrome.toLocaleString() + '</b></div>' +
      '<div class="kv"><span class="dim">Clean bonus</span><b>' + (result.clean ? 'Yes' : 'No') + '</b></div>' +
      '<div class="kv"><span class="dim">Overtakes</span><b>' + result.stats.overtakes + '</b></div>' +
      '<div class="kv"><span class="dim">Top speed</span><b>' + Math.round(result.stats.topSpeed) + ' km/h</b></div>' +
      (cfg.career ? '<div class="kv"><span class="dim">Target</span><b>' + 'P' + cfg.career.target + '</b></div>' : '') +
      (result.seriesReward ? '<div class="kv"><span class="dim">Series reward</span><b class="text-gold">+ ' + result.seriesReward.toLocaleString() + '</b></div>' : '') +
      '<div class="kv"><span class="dim">Chrome total</span><b>' + s.chrome.toLocaleString() + '</b></div></div>' +
      (result.payout && C.glowFor(result, ctx.difficulty, trackDef, !!cfg.career) > 0 ? '<p class="muted mt-2 text-center">' + C.glowFor(result, ctx.difficulty, trackDef, !!cfg.career) + ' Glow earned. ' + glowSent + '</p>' : '') +
      ((result.unlocked && result.unlocked.length) ? '<div class="card mt-3 border-gold/50"><p class="kick">New awards</p>' +
        result.unlocked.map(function (a) { return '<div class="mt-1 flex items-center justify-between gap-2"><b class="text-[14px]">' + a.name + '</b><span class="chip gold">Glow +' + (a.glow || 0) + '</span></div>'; }).join('') + '</div>' : '') +
      '<div class="mt-3 grid grid-cols-2 gap-2">' +
      '<button class="btn btn-gold" data-act="again">Race again</button>' +
      '<button class="btn" data-act="toGarage">Garage</button>' +
      (cfg.career ? '<button class="btn btn-line col-span-2" data-act="toCareer">Back to career</button>' : '<button class="btn btn-line col-span-2" data-act="toQuick">Another road</button>') +
      '</div></div>';
    UI.showResults(html);
    UI.toast({ name: placeWord + ' place', note: 'Chrome +' + result.payout.chrome.toLocaleString(), glow: C.glowFor(result, ctx.difficulty, trackDef, !!cfg.career) });
    wireResults();
  }

  function wireResults() {
    var box = $('results');
    if (!box || box.dataset.wired) return;
    box.dataset.wired = '1';
    box.addEventListener('click', function (e) {
      var el = e.target.closest('[data-act]');
      if (!el) return;
      var act = el.getAttribute('data-act');
      if (act === 'again') { leaveRace(); if (lastCfg) startRace(lastCfg); }
      if (act === 'toGarage') { leaveRace(); UI.go('garage'); }
      if (act === 'toCareer') { leaveRace(); UI.go('career'); }
      if (act === 'toQuick') { leaveRace(); UI.go('quick'); }
    });
  }

  function leaveRace() {
    window.ApexEngine.stop();
    show('race-screen', false);
    show('race-paused', false);
    UI.hideResults();
    document.body.style.overflow = '';
    current = null;
    UI.render();
  }

  /* ---------------- controls ---------------- */
  function wireControls() {
    var eng = window.ApexEngine;
    function bindHold(id, key) {
      var el = $(id);
      if (!el) return;
      function down(e) {
        e.preventDefault();
        el.classList.add('on');
        if (key === 'left') eng.setTouch({ steer: -1 });
        if (key === 'right') eng.setTouch({ steer: 1 });
        if (key === 'brake') eng.setTouch({ brake: true });
        if (key === 'boost') eng.setTouch({ boost: true });
        if (key === 'gas') eng.setTouch({ throttle: true });
      }
      function up(e) {
        e && e.preventDefault && e.preventDefault();
        el.classList.remove('on');
        if (key === 'left' || key === 'right') eng.setTouch({ steer: 0 });
        if (key === 'brake') eng.setTouch({ brake: false });
        if (key === 'boost') eng.setTouch({ boost: false });
        if (key === 'gas') eng.setTouch({ throttle: false });
      }
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', up);
    }
    bindHold('ctl-left', 'left');
    bindHold('ctl-right', 'right');
    bindHold('ctl-brake', 'brake');
    bindHold('ctl-nitro', 'boost');
    bindHold('ctl-gas', 'gas');

    document.addEventListener('keydown', function (e) {
      if (e.code === 'Escape' && current) togglePause();
      if (e.code === 'KeyP' && current) togglePause();
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') e.preventDefault();
    });
  }

  function wirePause() {
    var btn = $('stop-race');
    if (btn) btn.addEventListener('click', function () { togglePause(); });
    var quit = $('quit-race');
    if (quit) quit.addEventListener('click', function () { if (window.confirm('Leave the race? No reward is paid.')) leaveRace(); });
    var resume = $('resume-race');
    if (resume) resume.addEventListener('click', function () { togglePause(); });
  }

  function togglePause() {
    paused = !paused;
    show('race-paused', paused);
    window.ApexEngine.pause(paused);
    if (paused) window.ApexEngine.sound.stop();
  }

  /* ---------------- install + updates (Tarots+-style) ----------------
     Version lives in data.js (GAME.version); sw.js carries the same number
     as its cache version. Bump both together. Saves live in localStorage,
     which updates never touch. The offline bundle sets APEXLINE_OFFLINE
     and skips all of this. */
  var updater = (function () {
    var offlineBundle = !!window.APEXLINE_OFFLINE || !/^https?:$/.test(location.protocol);
    var deferredInstall = null;
    var swReg = null, updateReady = false, lastCheck = 0;
    var status = offlineBundle
      ? 'Offline download. Grab the newest bundle at leonlink.net/apexline.'
      : 'Checks itself for updates.';

    function isInstalled() {
      return document.documentElement.classList.contains('is-installed') ||
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: minimal-ui)').matches ||
        window.navigator.standalone === true;
    }
    function setStatus(text) {
      status = text;
      var el = $('apex-update-status');
      if (el) el.textContent = text;
    }
    function markInstalled() {
      document.documentElement.classList.add('is-installed');
      deferredInstall = null;
      var btn = $('apex-install-btn');
      if (btn) btn.style.display = 'none';
      var hint = $('apex-install-hint');
      if (hint) hint.textContent = '';
    }
    function banner() {
      var el = $('apex-update-banner');
      if (el) return el;
      el = document.createElement('div');
      el.id = 'apex-update-banner';
      el.setAttribute('role', 'alert');
      el.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(12px + env(safe-area-inset-top));' +
        'z-index:90;display:none;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;' +
        'background:#e8a33d;color:#241503;font:600 14px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.45)';
      el.innerHTML = '<span style="flex:1">A new version of Apexline is ready. ' +
        'Your garage, Chrome and progress stay put.</span>' +
        '<button id="apex-update-now" style="background:#241503;color:#f4f1e6;border:0;border-radius:10px;' +
        'padding:9px 12px;font:700 14px system-ui">Update now</button>' +
        '<button id="apex-update-later" style="background:transparent;color:#241503;' +
        'border:1px solid #241503;border-radius:10px;padding:8px 11px;font:700 14px system-ui">Later</button>';
      document.body.appendChild(el);
      var nowBtn = $('apex-update-now'), laterBtn = $('apex-update-later');
      if (nowBtn) nowBtn.addEventListener('click', function () {
        setStatus('Updating…');
        if (swReg && swReg.waiting) swReg.waiting.postMessage({ type: 'SKIP_WAITING' });
        else location.reload();
      });
      if (laterBtn) laterBtn.addEventListener('click', function () { el.style.display = 'none'; });
      return el;
    }
    function showUpdate() {
      updateReady = true;
      banner().style.display = 'flex';
      setStatus('A new version is ready. Tap Update now — your garage and Chrome stay put.');
    }
    function check(manual) {
      if (offlineBundle) { if (manual) setStatus(status); return Promise.resolve(false); }
      if (!('serviceWorker' in navigator)) {
        if (manual) setStatus('This browser does not support app updates — the page still works online.');
        return Promise.resolve(false);
      }
      var now = Date.now();
      if (!manual && now - lastCheck < 10000) return Promise.resolve(updateReady);
      lastCheck = now;
      var regPromise = swReg ? Promise.resolve(swReg)
        : navigator.serviceWorker.register('sw.js', { scope: './' });
      return regPromise.then(function (reg) {
        swReg = reg;
        return reg.update().then(function () {
          if (reg.waiting && navigator.serviceWorker.controller) { showUpdate(); return true; }
          if (manual && !updateReady) {
            setStatus('You are on the latest version (' + D.GAME.version + '). Checked just now.');
          }
          return updateReady;
        });
      }).catch(function () {
        if (manual) setStatus('Could not check — you may be offline. Apexline keeps working and will check again.');
        return false;
      });
    }
    function install() {
      if (offlineBundle) { setStatus(status); return; }
      if (isInstalled()) { markInstalled(); return; }
      if (deferredInstall) {
        deferredInstall.prompt();
        deferredInstall.userChoice.then(function (r) {
          deferredInstall = null;
          if (r && r.outcome === 'accepted') markInstalled();
          else setStatus('No problem — it stays free right here in the browser.');
        });
        return;
      }
      var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      setStatus(ios ? 'On iPhone: tap Share, then Add to Home Screen.'
        : 'In Chrome: menu (three dots), then Add to Home screen / Install app.');
    }
    function init() {
      if (isInstalled()) markInstalled();
      else if (navigator.getInstalledRelatedApps) {
        navigator.getInstalledRelatedApps().then(function (apps) {
          if (apps && apps.length) markInstalled();
        }).catch(function () { });
      }
      window.addEventListener('appinstalled', markInstalled);
      window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        if (isInstalled() || offlineBundle) return;
        deferredInstall = e;
        setStatus('Ready to install — tap Install and Apexline lives on your home screen.');
      });
      if (offlineBundle || !('serviceWorker' in navigator)) return;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (updateReady) location.reload();
      });
      navigator.serviceWorker.register('sw.js', { scope: './' }).then(function (reg) {
        swReg = reg;
        if (reg.waiting && navigator.serviceWorker.controller) showUpdate();
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdate();
          });
        });
        check(false); // boot check
      }).catch(function () { });
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') check(false); // foreground check
      });
      window.addEventListener('focus', function () { check(false); });
      setInterval(function () { check(false); }, 5 * 60 * 1000); // every 5 minutes
    }
    return {
      init: init, check: check, install: install, isInstalled: isInstalled,
      offlineBundle: offlineBundle,
      statusText: function () { return status; },
      updateReady: function () { return updateReady; }
    };
  })();
  window.ApexUpdater = updater;

  /* expose for UI */
  window.ApexApp = { startRace: startRace, leaveRace: leaveRace, init: init };

  var started = false;
  function startApp() {
    if (started) return;
    started = true;
    init();
  }

  function boot() {
    UI = window.ApexUI;
    // intro first, then the game
    if (window.ApexIntroDone) startApp();
    else window.addEventListener('apex-intro-done', startApp, { once: true });
    // never leave the player on a blank page if the intro cannot run
    setTimeout(startApp, 6500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

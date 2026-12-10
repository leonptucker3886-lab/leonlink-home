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
    S.checkAchievements();
    UI.render();
  }

  /* ---------------- race ---------------- */
  function startRace(cfg) {
    var trackDef = D.TRACKS.filter(function (t) { return t.id === cfg.trackId; })[0];
    if (!trackDef) return;
    var fee = cfg.career ? 0 : trackDef.entry;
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
      (result.payout && result.place <= 3 ? '<p class="muted mt-2 text-center">' + (result.place === 1 ? 4 : result.place === 2 ? 2 : 1) + ' Glow earned. ' + glowSent + '</p>' : '') +
      ((result.unlocked && result.unlocked.length) ? '<div class="card mt-3 border-gold/50"><p class="kick">New awards</p>' +
        result.unlocked.map(function (a) { return '<div class="mt-1 flex items-center justify-between gap-2"><b class="text-[14px]">' + a.name + '</b><span class="chip gold">Glow +' + (a.glow || 0) + '</span></div>'; }).join('') + '</div>' : '') +
      '<div class="mt-3 grid grid-cols-2 gap-2">' +
      '<button class="btn btn-gold" data-act="again">Race again</button>' +
      '<button class="btn" data-act="toGarage">Garage</button>' +
      (cfg.career ? '<button class="btn btn-line col-span-2" data-act="toCareer">Back to career</button>' : '<button class="btn btn-line col-span-2" data-act="toQuick">Another road</button>') +
      '</div></div>';
    UI.showResults(html);
    UI.toast({ name: placeWord + ' place', note: 'Chrome +' + result.payout.chrome.toLocaleString(), glow: result.place <= 3 ? (result.place === 1 ? 4 : result.place === 2 ? 2 : 1) : 0 });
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

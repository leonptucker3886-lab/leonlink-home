/* APEXLINE screens: home, garage, tune, paint, career, quests, awards, online, profile. */
(function () {
  'use strict';
  var D = ApexData, S = ApexStore, C = RaceCore;
  var UI = {};
  var view = { screen: 'home', carId: null, tab: 'overview', filter: 'all', setup: null, seriesOpen: null };
  var els = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) { return Math.round(n || 0).toLocaleString('en-US'); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtTime(s) {
    if (s == null || !isFinite(s)) return '--:--';
    var m = Math.floor(s / 60), sec = s - m * 60;
    return m + ':' + pad(Math.floor(sec)) + '.' + pad(Math.floor((sec % 1) * 100));
  }
  function glowLine() {
    var u = S.glowUser();
    if (u) {
      var b = S.glowBalance();
      return '<button class="chip gold cursor-pointer" data-act="glow">Glow ' + (b == null ? '...' : money(b)) + '</button>';
    }
    var p = S.get().glow.pending;
    return '<button class="chip cursor-pointer" data-act="glow">Glow <b class="text-gold">' + (p > 0 ? '+' + p : 'link') + '</b></button>';
  }

  /* ---------------- art ---------------- */
  /* Side-view car profiles. All numbers are in a 240 x 102 box, ground at y=86. */
  var CAR = {
    hatch: { nose: 28, hood: 56, cowl: 78, roofL: 88, roof: 30, roofR: 148, rear: 166, tail: 54, back: 214, wf: 64, wr: 180, wrad: 17 },
    sedan: { nose: 26, hood: 58, cowl: 76, roofL: 86, roof: 28, roofR: 150, rear: 170, tail: 56, back: 218, wf: 62, wr: 182, wrad: 17 },
    coupe: { nose: 24, hood: 59, cowl: 80, roofL: 92, roof: 30, roofR: 146, rear: 164, tail: 54, back: 218, wf: 62, wr: 182, wrad: 18 },
    muscle: { nose: 22, hood: 57, cowl: 78, roofL: 90, roof: 30, roofR: 148, rear: 166, tail: 55, back: 222, wf: 60, wr: 186, wrad: 19 },
    super: { nose: 20, hood: 64, cowl: 84, roofL: 98, roof: 40, roofR: 146, rear: 164, tail: 58, back: 222, wf: 58, wr: 184, wrad: 19 },
    hyper: { nose: 18, hood: 64, cowl: 86, roofL: 100, roof: 42, roofR: 148, rear: 166, tail: 58, back: 224, wf: 56, wr: 186, wrad: 20 },
    proto: { nose: 18, hood: 66, cowl: 88, roofL: 102, roof: 46, roofR: 146, rear: 162, tail: 60, back: 224, wf: 56, wr: 184, wrad: 19 },
    rally: { nose: 26, hood: 54, cowl: 78, roofL: 88, roof: 24, roofR: 148, rear: 166, tail: 52, back: 212, wf: 62, wr: 182, wrad: 20 },
    truck: { nose: 30, hood: 50, cowl: 82, roofL: 90, roof: 22, roofR: 158, rear: 176, tail: 50, back: 214, wf: 60, wr: 186, wrad: 21 },
    suv: { nose: 28, hood: 50, cowl: 80, roofL: 88, roof: 22, roofR: 160, rear: 178, tail: 50, back: 216, wf: 60, wr: 186, wrad: 21 },
    ev: { nose: 26, hood: 58, cowl: 80, roofL: 90, roof: 32, roofR: 150, rear: 168, tail: 56, back: 216, wf: 62, wr: 182, wrad: 18 }
  };

  function carSVG(paint, body, opts) {
    if (window.ApexCarArt) return window.ApexCarArt.side(paint, body, opts);
    opts = opts || {};
    var p = Object.assign({ color: '#121a2b', accent: '#d8a13a', livery: 'none', number: '', rim: '#c9c3b2', glow: '#000', finish: 'gloss' }, paint || {});
    var g = CAR[body] || CAR.coupe;
    var id = 'c' + Math.random().toString(36).slice(2, 8);
    var shine = p.finish === 'matte' ? 0.05 : p.finish === 'chrome' ? 0.55 : p.finish === 'metallic' ? 0.34 : 0.42;
    var dark = mixHex(p.color, '#000000', 0.52);
    var light = mixHex(p.color, '#ffffff', shine);
    var bottom = 84, belt = g.hood + 1, mid = (g.roofL + g.roofR) / 2;
    var outline = 'M' + (g.nose + 6) + ' ' + bottom +
      ' L' + g.nose + ' ' + (g.hood + 12) +
      ' Q' + (g.nose + 1) + ' ' + g.hood + ' ' + (g.nose + 16) + ' ' + (g.hood - 3) +
      ' L' + g.cowl + ' ' + (g.hood - 6) +
      ' L' + (g.roofL - 12) + ' ' + (g.roof + 9) +
      ' Q' + g.roofL + ' ' + g.roof + ' ' + (g.roofL + 14) + ' ' + g.roof +
      ' L' + (g.roofR - 14) + ' ' + g.roof +
      ' Q' + g.roofR + ' ' + g.roof + ' ' + (g.roofR + 12) + ' ' + (g.roof + 9) +
      ' L' + g.rear + ' ' + (g.tail - 5) +
      ' L' + (g.back - 16) + ' ' + g.tail +
      ' Q' + g.back + ' ' + g.tail + ' ' + g.back + ' ' + (g.tail + 9) +
      ' L' + g.back + ' ' + bottom + ' Z';
    var stripes = '';
    if (p.livery === 'stripes') stripes = '<rect x="0" y="' + (belt + 6) + '" width="240" height="5" fill="' + p.accent + '"/><rect x="0" y="' + (belt + 15) + '" width="240" height="5" fill="' + p.accent + '"/>';
    else if (p.livery === 'center') stripes = '<rect x="0" y="' + (belt + 8) + '" width="240" height="9" fill="' + p.accent + '"/>';
    else if (p.livery === 'rally') stripes = '<rect x="0" y="' + belt + '" width="42" height="' + (bottom - belt) + '" fill="' + p.accent + '"/><rect x="198" y="' + belt + '" width="42" height="' + (bottom - belt) + '" fill="' + p.accent + '"/>';
    else if (p.livery === 'splash') stripes = '<circle cx="68" cy="' + (belt + 13) + '" r="13" fill="' + p.accent + '" opacity=".9"/><circle cx="98" cy="' + (belt + 19) + '" r="6.5" fill="' + p.accent + '" opacity=".8"/><circle cx="152" cy="' + (belt + 12) + '" r="10" fill="' + p.accent + '" opacity=".85"/>';
    else if (p.livery === 'checker') stripes = '<g fill="' + p.accent + '">' + [0, 1, 2].map(function (r) { return [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (c) { return (r + c) % 2 ? '' : '<rect x="' + (34 + c * 20) + '" y="' + (belt + 3 + r * 7) + '" width="10" height="7"/>'; }).join(''); }).join('') + '</g>';
    else if (p.livery === 'fade') stripes = '<rect x="0" y="' + belt + '" width="240" height="' + (bottom - belt) + '" fill="url(#' + id + 'f)"/>';
    else if (p.livery === 'flames') stripes = '<path d="M204 82 q-20 -18 -44 -6 q-14 -14 -30 -2 q-12 -12 -26 -4 l0 14 z" fill="' + p.accent + '" opacity=".95"/>';
    var number = p.number ? '<circle cx="' + mid + '" cy="' + (belt + 12) + '" r="11" fill="#f4f1e6" opacity=".94"/><text x="' + mid + '" y="' + (belt + 17) + '" text-anchor="middle" font-family="system-ui" font-weight="800" font-size="13" fill="#121a2b">' + esc(String(p.number).slice(0, 2)) + '</text>' : '';
    var glow = p.glow && p.glow !== '#000000' ? '<ellipse cx="120" cy="88" rx="100" ry="10" fill="' + p.glow + '" opacity=".3"/>' : '';
    return '<svg viewBox="0 0 240 102" class="carart" role="img" aria-label="Car in ' + esc(p.color) + '">' +
      '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0.1" x2="0.2" y2="1">' +
      '<stop offset="0" stop-color="' + mixHex(p.color, '#ffffff', shine * 0.55) + '"/><stop offset=".4" stop-color="' + p.color + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0.4" y2="1">' +
      '<stop offset="0" stop-color="#b9cfe4" stop-opacity=".95"/><stop offset=".6" stop-color="#6b83a2" stop-opacity=".96"/><stop offset="1" stop-color="#2c3a51" stop-opacity=".98"/></linearGradient>' +
      '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + p.accent + '" stop-opacity="0"/><stop offset="1" stop-color="' + p.accent + '"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><path d="' + outline + '"/></clipPath>' +
      '</defs>' +
      glow +
      '<ellipse cx="120" cy="87" rx="99" ry="7" fill="#000" opacity=".5"/>' +
      '<path d="' + outline + '" fill="url(#' + id + 'b)"/>' +
      '<g clip-path="url(#' + id + 'c)">' + stripes + number + '</g>' +
      /* glass */
      '<path d="M' + (g.roofL + 4) + ' ' + belt + ' L' + (g.roofL + 16) + ' ' + (g.roof + 8) + ' L' + (mid - 5) + ' ' + (g.roof + 8) + ' L' + (mid - 5) + ' ' + belt + ' Z" fill="url(#' + id + 'g)"/>' +
      '<path d="M' + (mid + 5) + ' ' + (g.roof + 8) + ' L' + (g.roofR - 6) + ' ' + (g.roof + 8) + ' L' + (g.roofR + 6) + ' ' + belt + ' L' + (mid + 5) + ' ' + belt + ' Z" fill="url(#' + id + 'g)"/>' +
      '<path d="M' + mid + ' ' + (g.roof + 6) + ' L' + mid + ' ' + belt + '" stroke="' + dark + '" stroke-width="3" opacity=".9"/>' +
      '<path d="M' + (g.roofL + 4) + ' ' + belt + ' L' + (g.roofL + 16) + ' ' + (g.roof + 8) + ' L' + (g.roofR - 6) + ' ' + (g.roof + 8) + ' L' + (g.roofR + 6) + ' ' + belt + ' Z" fill="none" stroke="' + light + '" stroke-width="1" opacity=".35"/>' +
      /* body crease, bumpers, lights */
      '<path d="M' + (g.nose + 16) + ' ' + (g.hood + 3) + ' L' + (g.cowl + 4) + ' ' + (g.hood) + '" stroke="' + light + '" stroke-width="1.4" opacity=".5"/>' +
      '<path d="M' + g.back + ' ' + (g.tail + 14) + ' L' + g.back + ' ' + (bottom - 4) + '" stroke="' + dark + '" stroke-width="2" opacity=".6"/>' +
      '<rect x="' + (g.nose - 1) + '" y="' + (g.hood + 1) + '" width="16" height="8" rx="4" fill="#ffeec2"/>' +
      '<rect x="' + (g.back - 13) + '" y="' + (g.tail + 4) + '" width="13" height="8" rx="3" fill="#ff5f4b"/>' +
      '<rect x="' + (g.nose + 8) + '" y="' + (bottom - 5) + '" width="' + (g.back - g.nose - 16) + '" height="5" rx="2.5" fill="#0c1016" opacity=".45"/>' +
      '<rect x="' + (g.roofL - 10) + '" y="' + (belt - 3) + '" width="9" height="4" rx="2" fill="' + dark + '"/>' +
      /* wheels */
      '<circle cx="' + g.wf + '" cy="80" r="' + (g.wrad + 3) + '" fill="#080a0f"/>' +
      '<circle cx="' + g.wf + '" cy="80" r="' + g.wrad + '" fill="#151a22"/>' +
      '<circle cx="' + g.wf + '" cy="80" r="' + (g.wrad - 6) + '" fill="' + p.rim + '"/>' +
      '<circle cx="' + g.wf + '" cy="80" r="2.4" fill="#0b0d12"/>' +
      '<circle cx="' + g.wr + '" cy="80" r="' + (g.wrad + 3) + '" fill="#080a0f"/>' +
      '<circle cx="' + g.wr + '" cy="80" r="' + g.wrad + '" fill="#151a22"/>' +
      '<circle cx="' + g.wr + '" cy="80" r="' + (g.wrad - 6) + '" fill="' + p.rim + '"/>' +
      '<circle cx="' + g.wr + '" cy="80" r="2.4" fill="#0b0d12"/>' +
      '</svg>';
  }

  function mixHex(a, b, t) {
    function p(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join(''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
    var A = p(a || '#121a2b'), B = p(b || '#ffffff');
    return '#' + A.map(function (v, i) { return Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0'); }).join('');
  }

  function avatarSVG(av, size) {
    av = av || { skin: 1, hair: 0, suit: 0, trim: 0, helm: 0, style: 'helmet' };
    var skin = D.AVATAR.skin[av.skin % D.AVATAR.skin.length];
    var hair = D.AVATAR.hair[av.hair % D.AVATAR.hair.length];
    var suit = D.AVATAR.suit[av.suit % D.AVATAR.suit.length];
    var trim = D.AVATAR.trim[av.trim % D.AVATAR.trim.length];
    var helm = D.AVATAR.helm[av.helm % D.AVATAR.helm.length];
    var head = av.style === 'helmet'
      ? '<path d="M28 52a22 22 0 0 1 44 0v10a22 22 0 0 1-44 0z" fill="' + helm + '"/><path d="M30 50a22 22 0 0 1 40-8l-8 8-32 8z" fill="' + mixHex(helm, '#ffffff', .18) + '"/><rect x="32" y="48" width="36" height="14" rx="7" fill="#0c1420" opacity=".85"/><rect x="34" y="50" width="10" height="4" rx="2" fill="#8fd6ff" opacity=".7"/>'
      : '<circle cx="50" cy="52" r="21" fill="' + skin + '"/><path d="M29 48a21 21 0 0 1 42 0c-4-12-12-16-21-16s-17 5-21 16z" fill="' + hair + '"/><circle cx="42" cy="54" r="2.6" fill="#141821"/><circle cx="58" cy="54" r="2.6" fill="#141821"/><path d="M45 62q5 4 10 0" stroke="#8a5a4a" stroke-width="2" fill="none" stroke-linecap="round"/>';
    return '<svg viewBox="0 0 100 100" width="' + (size || 64) + '" height="' + (size || 64) + '" role="img" aria-label="Driver avatar">' +
      '<rect width="100" height="100" rx="22" fill="#0c1420"/>' +
      '<circle cx="50" cy="52" r="34" fill="#101a28"/>' +
      '<path d="M18 100q6-26 32-26t32 26z" fill="' + suit + '"/>' +
      '<path d="M32 100q4-20 18-20t18 20z" fill="' + trim + '" opacity=".9"/>' +
      '<path d="M42 78h16l4 8H38z" fill="#e9e2d0" opacity=".8"/>' +
      head + '</svg>';
  }

  function statBar(label, val, max, unit, cls) {
    var pct = Math.max(3, Math.min(100, (val / max) * 100));
    return '<div class="stat-row"><b>' + esc(label) + '</b><span class="bar ' + (cls || '') + '"><i style="width:' + pct.toFixed(0) + '%"></i></span><em>' + esc(unit) + '</em></div>';
  }

  /* ---------------- shared pieces ---------------- */
  function topbar() {
    var s = S.get();
    return '<div class="topbar"><div class="topbar-in">' +
      '<a href="/apexline/" class="brand">APEX<span>LINE</span></a>' +
      '<div class="ml-auto flex items-center gap-1.5">' +
      '<span class="chip gold" title="Chrome">C ' + money(s.chrome) + '</span>' + glowLine() +
      '</div></div></div>';
  }

  function nav() {
    var items = [
      ['home', 'Home', 'M3 10l7-7 7 7v9a2 2 0 0 1-2 2h-3v-6H8v6H5a2 2 0 0 1-2-2z'],
      ['garage', 'Garage', 'M4 17l2-6 2-4h8l2 4 2 6M6 17h12M8 13h8'],
      ['career', 'Career', 'M4 5h16v14H4zM8 5V3h8v2M8 10h8M8 14h5'],
      ['online', 'Online', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
      ['profile', 'You', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6']
    ];
    return '<nav class="nav"><div class="nav-in">' + items.map(function (it) {
      return '<a href="#/' + it[0] + '" class="' + (view.screen === it[0] || (view.screen === 'car' && it[0] === 'garage') ? 'on' : '') + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="18" height="18"><path d="' + it[2] + '"/></svg>' + it[1] + '</a>';
    }).join('') + '</div></nav>';
  }

  function sheet(html) {
    var s = document.getElementById('sheet');
    if (!s) return;
    s.innerHTML = '<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet-body card" role="dialog" aria-modal="true">' + html + '</div>';
    s.classList.add('on');
  }
  function closeSheet() {
    var s = document.getElementById('sheet');
    if (s) { s.classList.remove('on'); s.innerHTML = ''; }
  }

  /* ---------------- home ---------------- */
  function screenHome() {
    var s = S.get();
    var car = S.activeCar();
    var v = S.vehicle(car.id);
    var perf = S.activePerf();
    var nextSeries = D.SERIES.filter(function (x) { return !(s.career[x.id] && s.career[x.id].claimed); })[0];
    var wk = weekly();
    var quests = D.QUESTS.filter(function (q) { return !(s.quests[q.id] && s.quests[q.id].done); }).slice(0, 3);
    var unlockedAch = Object.keys(s.achievements).length;
    return '<div class="wrap">' +
      '<section class="card overflow-hidden p-0">' +
      '<div class="relative px-4 pt-4" style="background:radial-gradient(90% 80% at 70% 0%,#243653 0%,#141c29 70%)">' +
      '<div class="flex items-start justify-between gap-2">' +
      '<div><p class="kick">' + esc(v.klass + ' class') + ' · ' + esc(v.year) + '</p><h1 class="mt-1 text-[26px] leading-none">' + esc(v.name) + '</h1>' +
      '<p class="muted mt-1">' + esc(v.blurb) + '</p></div>' +
      '<div class="text-right"><span class="chip">' + esc(v.drive) + '</span><p class="mt-1 text-[12px] dim">' + Math.round(perf.topKmh) + ' km/h</p></div>' +
      '</div>' +
      '<div class="showroom mx-auto mt-2 max-w-[430px]">' + carSVG(car.paint, v.body, { look: v.look, label: v.name }) + '</div>' +
      '</div>' +
      '<div class="grid grid-cols-2 gap-2 p-3">' +
      '<button class="btn btn-gold" data-act="quick">Race now</button>' +
      '<button class="btn btn-line" data-act="go" data-arg="garage">Garage</button>' +
      '</div></section>' +

      '<div class="mt-3 grid grid-cols-3 gap-2">' +
      '<div class="card tight text-center"><p class="kick">Wins</p><b class="text-[22px]">' + s.stats.wins + '</b></div>' +
      '<div class="card tight text-center"><p class="kick">Series</p><b class="text-[22px]">' + S.seriesDone() + '/' + D.SERIES.length + '</b></div>' +
      '<div class="card tight text-center"><p class="kick">Awards</p><b class="text-[22px]">' + unlockedAch + '/' + D.ACHIEVEMENTS.length + '</b></div>' +
      '</div>' +

      '<section class="card mt-3">' +
      '<div class="panel-head"><h2 class="h2">Weekly Night Run</h2><span class="chip gold">Glow</span></div>' +
      '<p class="muted">' + esc(wk.track.name) + ' · ' + esc(wk.track.region) + '</p>' +
      '<div class="mt-2 flex items-center gap-2">' +
      '<button class="btn btn-gold flex-1" data-act="weekly">Enter the event</button>' +
      '<span class="chip">' + (s.glow.weekly === String(C.weeklySeed()) ? 'Done' : 'Open') + '</span></div>' +
      '</section>' +

      (nextSeries ? '<section class="card mt-3"><div class="panel-head"><h2 class="h2">Career</h2><button class="btn btn-sm btn-line" data-act="go" data-arg="career">All</button></div>' +
        '<p class="muted">Next up: <b class="text-ink">' + esc(nextSeries.name) + '</b> · ' + esc(nextSeries.note) + '</p>' +
        '<button class="btn btn-gold mt-2 w-full" data-act="series" data-arg="' + nextSeries.id + '">Open series</button></section>' : '') +

      '<section class="card mt-3"><div class="panel-head"><h2 class="h2">Side quests</h2><button class="btn btn-sm btn-line" data-act="go" data-arg="quests">All</button></div>' +
      quests.map(function (q) {
        var p = S.questProgress(q), pct = Math.round(p / q.target * 100);
        return '<div class="py-2"><div class="flex items-baseline justify-between gap-2"><b class="text-[14px]">' + esc(q.name) + '</b><span class="text-[12px] dim">' + p + '/' + q.target + '</span></div>' +
          '<div class="muted">' + esc(q.note) + '</div><div class="bar mt-1"><i style="width:' + pct + '%"></i></div></div>';
      }).join('') + '</section>' +

      '<p class="muted mt-4 text-center">Apexline is free. Chrome is earned by racing. Glow is LeonLink points and has no cash value.</p>' +
      '</div>';
  }

  function weekly() {
    var seed = C.weeklySeed();
    var t = D.TRACKS.filter(function (x) { return x.id === D.WEEKLY.trackRotate[seed % D.WEEKLY.trackRotate.length]; })[0];
    return { seed: seed, track: t };
  }

  /* ---------------- garage ---------------- */
  function screenGarage() {
    var s = S.get();
    var list = D.VEHICLES.filter(function (v) { return view.filter === 'all' || v.klass === view.filter; });
    return '<div class="wrap">' +
      '<div class="flex items-end justify-between gap-2"><div><p class="kick">Your garage</p><h1 class="text-[26px] leading-none">' + Object.keys(s.cars).length + ' cars</h1></div>' +
      '<span class="chip gold">C ' + money(s.chrome) + '</span></div>' +
      '<div class="tabs mt-3">' + ['all'].concat(D.CLASSES.map(function (c) { return c.id; })).map(function (k) {
        return '<button class="tab ' + (view.filter === k ? 'on' : '') + '" data-act="filter" data-arg="' + k + '">' + (k === 'all' ? 'All' : k) + '</button>';
      }).join('') + '</div>' +
      '<div class="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">' + list.map(function (v) {
        var owned = S.owns(v.id);
        var car = owned ? S.car(v.id) : S.defaultCar(v.id);
        var perf = C.perf(v, owned ? car.upgrades : {});
        return '<button class="card tight text-left ' + (owned ? '' : 'opacity-90') + '" data-act="car" data-arg="' + v.id + '">' +
          '<div class="flex items-center justify-between gap-2"><div><b class="text-[16px]">' + esc(v.name) + '</b><p class="muted">' + esc(v.klass + ' · ' + v.year + ' · ' + v.drive) + '</p></div>' +
          (owned ? '<span class="chip win">Owned</span>' : '<span class="chip">C ' + money(v.price) + '</span>') + '</div>' +
          '<div class="showroom mt-1">' + carSVG(car.paint, v.body, { small: true, look: v.look, label: v.name }) + '</div>' +
          '<div class="flex items-center justify-between text-[12px] dim"><span>' + perf.power + ' hp</span><span>' + Math.round(perf.topKmh) + ' km/h</span><span>' + perf.mass + ' kg</span></div>' +
          '</button>';
      }).join('') + '</div></div>';
  }

  function screenCar(id) {
    var v = S.vehicle(id);
    if (!v) return screenGarage();
    var s = S.get();
    var owned = S.owns(id);
    var car = owned ? S.car(id) : S.defaultCar(id);
    var perf = C.perf(v, car.upgrades);
    var tabs = ['overview', 'tune', 'paint'];
    var body = '';
    if (view.tab === 'overview') {
      body = '<div class="grid2 mt-3"><div class="card tight"><p class="kick">Power</p><b class="text-[20px]">' + perf.power + ' hp</b></div>' +
        '<div class="card tight"><p class="kick">0-100</p><b class="text-[20px]">' + perf.zeroTo100.toFixed(1) + 's</b></div>' +
        '<div class="card tight"><p class="kick">Top speed</p><b class="text-[20px]">' + Math.round(perf.topKmh) + '</b><small class="dim"> km/h</small></div>' +
        '<div class="card tight"><p class="kick">Weight</p><b class="text-[20px]">' + perf.mass + '</b><small class="dim"> kg</small></div></div>' +
        '<div class="card mt-3">' + statBar('Power', perf.power, 1150, perf.power + ' hp') + statBar('Grip', perf.grip, 1.1, (perf.grip * 100).toFixed(0) + '%', 'green') +
        statBar('Brakes', perf.brake, 1.15, (perf.brake * 100).toFixed(0) + '%', 'blue') + statBar('Handling', perf.handling, 1.1, Math.round(perf.handling * 100) + '') +
        statBar('Top', perf.topKmh, 360, Math.round(perf.topKmh) + '') + '</div>' +
        '<div class="card mt-3"><p class="kick">The car</p><p class="mt-1 text-[15px] leading-relaxed">' + esc(v.blurb) + '</p>' +
        '<div class="kv mt-2"><span class="dim">Drive</span><b>' + esc(v.drive) + '</b></div>' +
        '<div class="kv"><span class="dim">Class</span><b>' + esc(v.klass) + '</b></div>' +
        '<div class="kv"><span class="dim">Nitrous bottles</span><b>' + perf.nitroMax + '</b></div></div>';
    } else if (view.tab === 'tune') {
      body = '<div class="card mt-3">' + D.UPGRADES.map(function (u) {
        var lvl = (car.upgrades && car.upgrades[u.id]) || 0;
        var cost = S.upgradeCost(id, u.id, lvl);
        var pips = '';
        for (var i = 0; i < 6; i++) pips += '<i class="inline-block h-2 w-4 rounded-sm ' + (i < lvl ? 'bg-gold' : 'bg-[#223049]') + '"></i>';
        return '<div class="border-b border-line/70 py-2.5 last:border-0">' +
          '<div class="flex items-center justify-between gap-2"><b class="text-[14px]">' + esc(u.name) + '</b><span class="chip">' + lvl + '/6</span></div>' +
          '<p class="muted">' + esc(u.note) + '</p>' +
          '<div class="mt-1.5 flex items-center gap-1">' + pips + '<span class="ml-auto"></span>' +
          (lvl >= 6 ? '<span class="chip win">Maxed</span>' :
            '<button class="btn btn-sm btn-line" data-act="upgrade" data-arg="' + u.id + '">C ' + money(cost) + '</button>') +
          '</div></div>';
      }).join('') +
      '<div class="mt-3 grid grid-cols-2 gap-2"><button class="btn btn-line" data-act="maxcar">Max all I can</button>' +
      '<button class="btn" data-act="testdrive">Test drive</button></div></div>';
    } else {
      var p = car.paint;
      body = '<div class="card mt-3"><p class="kick">Paint</p>' +
        '<div class="mt-2 flex flex-wrap gap-2">' + D.PAINT_COLORS.map(function (c) {
          var ownedPaint = s.paints.indexOf(c.hex) >= 0;
          return '<button class="swatch ' + (p.color === c.hex ? 'on' : '') + ' relative" style="background:' + c.hex + '" data-act="color" data-arg="' + c.hex + '" aria-label="' + esc(c.name) + '" title="' + esc(c.name) + (ownedPaint ? '' : ' · C 4,500') + '">' +
            (ownedPaint ? '' : '<span class="absolute inset-0 grid place-items-center text-[10px] font-bold text-white/90">+</span>') + '</button>';
        }).join('') + '</div>' +
        '<div class="mt-2 flex items-center gap-2"><label class="chip">Custom <input type="color" id="customColor" value="' + p.color + '" class="ml-1 h-7 w-9 rounded border-0 bg-transparent p-0"></label>' +
        '<span class="muted">Finish</span><select id="finishSel" class="ml-auto rounded-lg border border-line bg-night2 px-2 py-1.5 text-[13px]">' +
        D.FINISHES.map(function (f) { return '<option value="' + f.id + '"' + (p.finish === f.id ? ' selected' : '') + '>' + esc(f.name) + '</option>'; }).join('') + '</select></div></div>' +

        '<div class="card mt-3"><p class="kick">Graphics</p><div class="grid grid-cols-4 gap-1.5">' +
        D.LIVERIES.map(function (l) {
          return '<button class="rounded-lg border px-1 py-2 text-[11px] font-bold ' + (p.livery === l.id ? 'border-gold text-gold' : 'border-line text-dim') + '" data-act="livery" data-arg="' + l.id + '">' + esc(l.name) + '</button>';
        }).join('') + '</div>' +
        '<div class="mt-3 flex items-center gap-2"><span class="chip">Accent <input type="color" id="accentColor" value="' + p.accent + '" class="ml-1 h-6 w-8 rounded border-0 bg-transparent p-0"></span>' +
        '<span class="chip">Number <input id="numberIn" inputmode="numeric" maxlength="2" value="' + esc(p.number) + '" class="ml-1 w-10 rounded bg-night px-1 py-0.5 text-center text-ink"></span></div></div>' +

        '<div class="card mt-3"><p class="kick">Rims &amp; glow</p>' +
        '<div class="mt-2 flex flex-wrap gap-2">' + D.RIMS.map(function (c) {
          return '<button class="swatch ' + (p.rim === c ? 'on' : '') + '" style="background:' + c + '" data-act="rim" data-arg="' + c + '" aria-label="rim colour"></button>';
        }).join('') + '</div>' +
        '<div class="mt-2 flex flex-wrap gap-2">' + D.GLOWS.map(function (c) {
          return '<button class="swatch ' + (p.glow === c ? 'on' : '') + '" style="background:' + c + '" data-act="glowpaint" data-arg="' + c + '" aria-label="underglow colour"></button>';
        }).join('') + '</div></div>' +
        '<div class="mt-3 flex gap-2"><button class="btn btn-gold flex-1" data-act="randompaint">Surprise me</button><button class="btn" data-act="stockpaint">Stock</button></div>';
    }

    return '<div class="wrap">' +
      '<button class="btn btn-sm mb-2" data-act="go" data-arg="garage">Back</button>' +
      '<section class="card overflow-hidden p-0"><div class="px-4 pt-4" style="background:radial-gradient(90% 90% at 60% 0%,#22334d 0%,#141c29 75%)">' +
      '<div class="flex items-start justify-between gap-2"><div><p class="kick">' + esc(v.klass) + ' class · ' + esc(v.year) + ' · ' + esc(v.drive) + '</p>' +
      '<h1 class="mt-1 text-[26px] leading-none">' + esc(v.name) + '</h1></div>' +
      (owned ? '<span class="chip win">Owned</span>' : '<span class="chip">C ' + money(v.price) + '</span>') + '</div>' +
      '<div class="showroom mt-2">' + carSVG(car.paint, v.body, { look: v.look, label: v.name }) + '</div></div>' +
      '<div class="grid grid-cols-2 gap-2 p-3">' +
      (owned ? '<button class="btn ' + (S.activeCarId() === id ? 'btn-line' : 'btn-gold') + '" data-act="select" data-arg="' + id + '" ' + (S.activeCarId() === id ? 'disabled' : '') + '>' + (S.activeCarId() === id ? 'Active car' : 'Drive this') + '</button>' +
        '<button class="btn" data-act="racecar" data-arg="' + id + '">Test drive</button>'
        : '<button class="btn btn-gold col-span-2" data-act="buy" data-arg="' + id + '">' + (v.prize ? 'Prize car · win every series' : 'Buy for C ' + money(v.price)) + '</button>') +
      '</div></section>' +
      '<div class="tabs mt-3">' + tabs.map(function (t) {
        return '<button class="tab ' + (view.tab === t ? 'on' : '') + '" data-act="tab" data-arg="' + t + '">' + t[0].toUpperCase() + t.slice(1) + '</button>';
      }).join('') + '</div>' + body + '</div>';
  }

  /* ---------------- quick race + setup ---------------- */
  function screenQuick() {
    return '<div class="wrap"><p class="kick">Quick race</p><h1 class="text-[26px] leading-none">Pick a road</h1>' +
      '<p class="muted mt-1">Every track is open. Rewards scale with difficulty.</p>' +
      '<div class="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">' + D.TRACKS.map(function (t) {
        var best = S.get().best[t.id];
        return '<button class="card tight text-left" data-act="track" data-arg="' + t.id + '">' +
          '<div class="flex items-start justify-between gap-2"><div><b class="text-[16px]">' + esc(t.name) + '</b><p class="muted">' + esc(t.region) + '</p></div>' +
          '<span class="chip">' + '●'.repeat(t.diff) + '<span class="opacity-30">' + '●'.repeat(5 - t.diff) + '</span></span></div>' +
          '<div class="mt-2 h-14 overflow-hidden rounded-lg border border-line" style="background:linear-gradient(180deg,' + t.pal.sky1 + ',' + t.pal.sky2 + ' 60%,' + t.pal.grass + ' 61%)">' +
          '<div class="h-full w-full" style="background:linear-gradient(180deg,transparent 55%,' + t.pal.road + ' 56%,' + t.pal.road + ' 78%,transparent 79%)"></div></div>' +
          '<div class="mt-1.5 flex items-center justify-between text-[12px] dim"><span>' + esc(t.time) + ' · ' + t.laps + ' laps</span><span>C ' + money(t.reward) + '</span></div>' +
          (best ? '<div class="text-[12px] text-gold">Best ' + fmtTime(best) + '</div>' : '') +
          '</button>';
      }).join('') + '</div></div>';
  }

  function openSetup(trackId, opts) {
    opts = opts || {};
    var t = D.TRACKS.filter(function (x) { return x.id === trackId; })[0];
    var car = S.activeCar();
    var v = S.vehicle(car.id);
    var perf = S.activePerf();
    var cfg;
    if (opts.keep) cfg = view.setup;
    else cfg = {
      trackId: trackId, laps: opts.laps || t.laps, rivals: opts.rivals == null ? 6 : opts.rivals,
      diff: opts.diff || t.diff, reverse: !!opts.reverse,
      career: opts.career || null, weekly: !!opts.weekly
    };
    if (!cfg) cfg = { trackId: trackId, laps: t.laps, rivals: 6, diff: t.diff, reverse: false, career: null };
    view.setup = cfg;
    var locked = !!(cfg.career || cfg.weekly);
    var maxWin = C.payoutFor({ place: 1, clean: true, laps: cfg.laps, fieldSize: cfg.rivals + 1 }, t, cfg.diff).chrome;
    var controls = locked
      ? '<div class="card tight mt-3 text-center"><p class="kick">' + (cfg.career ? 'Career event' : 'Weekly event') + '</p>' +
        '<p class="muted mt-1">' + cfg.laps + ' laps · ' + cfg.rivals + ' rivals · difficulty ' + cfg.diff +
        (cfg.reverse ? ' · reverse layout' : '') + '<br>Event settings are fixed.</p></div>'
      : '<div class="mt-3 grid grid-cols-2 gap-2">' +
      '<div class="card tight"><p class="kick">Laps</p><div class="mt-1 flex items-center justify-between"><button class="btn btn-sm" data-act="setopt" data-arg="laps-">-</button><b>' + cfg.laps + '</b><button class="btn btn-sm" data-act="setopt" data-arg="laps+">+</button></div></div>' +
      '<div class="card tight"><p class="kick">Rivals</p><div class="mt-1 flex items-center justify-between"><button class="btn btn-sm" data-act="setopt" data-arg="rivals-">-</button><b>' + cfg.rivals + '</b><button class="btn btn-sm" data-act="setopt" data-arg="rivals+">+</button></div></div>' +
      '<div class="card tight col-span-2"><p class="kick">Difficulty</p><div class="mt-1 flex gap-1">' + [1, 2, 3, 4, 5].map(function (d) {
        return '<button class="btn btn-sm flex-1 ' + (cfg.diff === d ? 'btn-gold' : '') + '" data-act="setopt" data-arg="diff' + d + '">' + d + '</button>';
      }).join('') + '</div></div>' +
      '<div class="card tight col-span-2 flex items-center justify-between"><div><p class="kick">Reverse layout</p><small class="muted">Same road, other way round.</small></div>' +
      '<button class="btn btn-sm ' + (cfg.reverse ? 'btn-gold' : '') + '" data-act="setopt" data-arg="reverse">' + (cfg.reverse ? 'On' : 'Off') + '</button></div>' +
      '</div>';
    sheet('<div class="flex items-start justify-between gap-2"><div><p class="kick">' + esc(t.region) + '</p><h2 class="h2">' + esc(t.name) + '</h2></div>' +
      '<button class="btn btn-sm" data-act="closeSheet">Close</button></div>' +
      '<p class="muted mt-1">' + esc(t.blurb) + '</p>' +
      '<div class="showroom mt-3">' + carSVG(car.paint, v.body, { look: v.look, label: v.name }) + '</div>' +
      '<div class="mt-2 text-[12px] dim">' + esc(v.name) + ' · ' + perf.power + ' hp · ' + Math.round(perf.topKmh) + ' km/h</div>' +
      (cfg.career ? '<p class="mt-2 chip gold">Career · target P' + cfg.career.target + '</p>' : '') +
      controls +
      '<button class="btn btn-gold mt-3 w-full" data-act="startRace">Start race</button>' +
      '<p class="muted mt-2 text-center">' + (cfg.rivals === 0
        ? 'Solo time trial · no entry fee, no Chrome or Glow'
        : (cfg.career ? 'No entry fee' : 'Entry C ' + money(t.entry)) + ' · win up to C ' + money(maxWin)) + '</p>');
  }

  /* ---------------- career ---------------- */
  function screenCareer() {
    var s = S.get();
    var open = view.seriesOpen;
    return '<div class="wrap"><p class="kick">Career</p><h1 class="text-[26px] leading-none">Six series</h1>' +
      '<p class="muted mt-1">Win each event in the target place or better. Three events finish a series.</p>' +
      '<div class="mt-3 space-y-2.5">' + D.SERIES.map(function (series, i) {
        var done = s.career[series.id] || { done: 0, results: [] };
        var prevDone = i === 0 || (s.career[D.SERIES[i - 1].id] && s.career[D.SERIES[i - 1].id].claimed);
        var locked = !prevDone && !s.admin;
        var isOpen = open === series.id || (open === null && !locked && done.done < 3);
        return '<section class="card ' + (locked ? 'opacity-60' : '') + '">' +
          '<button class="flex w-full items-start justify-between gap-2 text-left" data-act="series" data-arg="' + series.id + '">' +
          '<div><p class="kick">' + esc(series.class) + ' class</p><h2 class="h2">' + esc(series.name) + '</h2><p class="muted">' + esc(series.note) + '</p></div>' +
          '<span class="chip ' + (done.claimed ? 'win' : '') + '">' + (locked ? 'Locked' : done.done + '/3') + '</span></button>' +
          '<div class="mt-2 flex items-center gap-2">' + [0, 1, 2].map(function (n) {
            return '<span class="h-1.5 flex-1 rounded-full ' + (done.results[n] && done.results[n] <= series.events[n].place ? 'bg-gold' : 'bg-[#223049]') + '"></span>';
          }).join('') + '<span class="text-[12px] dim">C ' + money(series.reward) + '</span></div>' +
          (isOpen && !locked ? '<div class="mt-2 space-y-1.5">' + series.events.map(function (ev, n) {
            var t = D.TRACKS.filter(function (x) { return x.id === ev.track; })[0];
            var passed = done.results[n] && done.results[n] <= ev.place;
            return '<div class="flex items-center gap-2 rounded-lg border border-line bg-night2 px-2 py-1.5">' +
              '<div class="min-w-0 flex-1"><b class="block truncate text-[13px]">' + esc(ev.name) + '</b><small class="dim">' + esc(t.name) + ' · P' + ev.place + ' or better' + (ev.reverse ? ' · reverse' : '') + '</small></div>' +
              (passed ? '<span class="chip win">Done</span>' : '<button class="btn btn-sm btn-gold" data-act="careerRace" data-arg="' + series.id + ':' + n + '">Race</button>') +
              '</div>';
          }).join('') + (done.claimed ? '<p class="text-[12px] text-gold">Series complete. Reward paid.</p>' : '') + '</div>' : '') +
          '</section>';
      }).join('') + '</div></div>';
  }

  /* ---------------- quests ---------------- */
  function screenQuests() {
    var s = S.get();
    var done = S.sideQuestDone();
    return '<div class="wrap"><p class="kick">Side quests</p><h1 class="text-[26px] leading-none">' + done + ' of ' + D.QUESTS.length + ' done</h1>' +
      '<p class="muted mt-1">Extra work, paid in Chrome and a little Glow. Claim when the bar is full.</p>' +
      '<div class="mt-3 space-y-2">' + D.QUESTS.map(function (q) {
        var p = S.questProgress(q), claimed = !!(s.quests[q.id] && s.quests[q.id].done);
        var ready = p >= q.target && !claimed;
        return '<div class="card tight"><div class="flex items-start justify-between gap-2"><div><b class="text-[15px]">' + esc(q.name) + '</b><p class="muted">' + esc(q.note) + '</p></div>' +
          '<span class="chip ' + (claimed ? 'win' : ready ? 'gold' : '') + '">' + (claimed ? 'Claimed' : p + '/' + q.target) + '</span></div>' +
          '<div class="bar mt-2"><i style="width:' + Math.round(p / q.target * 100) + '%"></i></div>' +
          '<div class="mt-2 flex items-center justify-between"><span class="text-[12px] dim">C ' + money(q.reward) + ' · Glow +' + q.glow + '</span>' +
          (claimed ? '' : '<button class="btn btn-sm ' + (ready ? 'btn-gold' : '') + '" data-act="claim" data-arg="' + q.id + '" ' + (ready ? '' : 'disabled') + '>Claim</button>') +
          '</div></div>';
      }).join('') + '</div></div>';
  }

  /* ---------------- awards ---------------- */
  function screenAwards() {
    var s = S.get();
    var got = Object.keys(s.achievements).length;
    return '<div class="wrap"><p class="kick">Achievements</p><h1 class="text-[26px] leading-none">' + got + ' of ' + D.ACHIEVEMENTS.length + '</h1>' +
      '<div class="bar mt-2"><i style="width:' + Math.round(got / D.ACHIEVEMENTS.length * 100) + '%"></i></div>' +
      '<div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">' + D.ACHIEVEMENTS.map(function (a) {
        var on = !!s.achievements[a.id];
        return '<div class="card tight ' + (on ? 'border-gold/50' : 'opacity-70') + '"><div class="flex items-start gap-2">' +
          '<div class="grid h-9 w-9 flex-none place-items-center rounded-full border ' + (on ? 'border-gold text-gold' : 'border-line text-dim') + '">' + (on ? '★' : '·') + '</div>' +
          '<div><b class="text-[14px]">' + esc(a.name) + '</b><p class="muted">' + esc(a.note) + '</p>' +
          '<small class="' + (on ? 'text-gold' : 'dim') + '">' + (on ? 'Unlocked' : 'Locked') + (a.glow ? ' · Glow +' + a.glow : '') + '</small></div></div></div>';
      }).join('') + '</div></div>';
  }

  /* ---------------- online ---------------- */
  function screenOnline() {
    var s = S.get();
    var u = S.glowUser();
    var bal = S.glowBalance();
    var wk = weekly();
    var rows = weeklyBoard(wk.track);
    return '<div class="wrap"><p class="kick">Online</p><h1 class="text-[26px] leading-none">Glow Link</h1>' +
      '<section class="card mt-3">' +
      (u ? '<p class="muted">Signed in as <b class="text-ink">' + esc(u.email || 'account') + '</b></p>' +
        '<div class="kv"><span class="dim">Glow balance</span><b class="text-gold">' + (bal == null ? '...' : money(bal)) + '</b></div>' +
        '<div class="kv"><span class="dim">Glow earned in Apexline</span><b>' + money(s.glow.earned) + '</b></div>' +
        '<div class="kv"><span class="dim">Waiting to send</span><b>' + money(s.glow.pending) + '</b></div>' +
        '<button class="btn btn-line mt-2 w-full" data-act="glow">Manage account</button>'
        : '<p class="muted">Apexline uses your LeonLink Glow account. One sign-in, one balance across LeonLink and Afterglow. Win a podium to earn Glow.</p>' +
        '<button class="btn btn-gold mt-2 w-full" data-act="glow">Sign in to Glow</button>' +
        (s.glow.pending ? '<p class="mt-2 text-[12px] text-gold">' + s.glow.pending + ' Glow is waiting. It sends when you sign in.</p>' : '')) +
      '</section>' +

      '<section class="card mt-3"><div class="panel-head"><h2 class="h2">' + esc(D.WEEKLY.name) + '</h2><span class="chip gold">' + esc(wk.track.name) + '</span></div>' +
      '<p class="muted">' + esc(D.WEEKLY.note) + '</p>' +
      '<button class="btn btn-gold mt-2 w-full" data-act="weekly">Race this week</button></section>' +

      '<section class="card mt-3"><div class="panel-head"><h2 class="h2">This week\'s board</h2><span class="chip">Pace markers</span></div>' +
      '<div class="space-y-1">' + rows.map(function (r, i) {
        return '<div class="flex items-center gap-2 rounded-lg border border-line/70 px-2 py-1.5 ' + (r.you ? 'border-gold/60 bg-[#1a2333]' : '') + '">' +
          '<b class="w-5 text-[13px] text-dim">' + (i + 1) + '</b><span class="flex-1 text-[13px] ' + (r.you ? 'text-gold' : '') + '">' + esc(r.name) + '</span>' +
          '<span class="text-[13px] tabular-nums">' + fmtTime(r.time) + '</span></div>';
      }).join('') + '</div>' +
      '<p class="muted mt-2">Rival times are pace markers, not live players. Your own best time is real and saved on this device.</p></section>' +

      '<section class="card mt-3"><p class="kick">Your records</p>' + (D.TRACKS.filter(function (t) { return s.best[t.id]; }).map(function (t) {
        return '<div class="kv"><span class="dim">' + esc(t.name) + '</span><b>' + fmtTime(s.best[t.id]) + '</b></div>';
      }).join('') || '<p class="muted mt-1">No wins yet. Set a time.</p>') + '</section></div>';
  }

  function weeklyBoard(track) {
    var s = S.get();
    var seed = C.weeklySeed();
    var rnd = C.mulberry32(seed * 977 + track.seed);
    var base = track.km * 22 + 38;
    var list = [];
    var mine = s.best[track.id];
    for (var i = 0; i < 9; i++) {
      var t = base * (0.9 + rnd() * 0.32);
      list.push({ name: D.RIVAL_NAMES[(i + seed) % D.RIVAL_NAMES.length], time: t, you: false });
    }
    if (mine) list.push({ name: 'You', time: mine, you: true });
    list.sort(function (a, b) { return a.time - b.time; });
    return list.slice(0, 10);
  }

  /* ---------------- app: install + updates ---------------- */
  function appCard() {
    var up = window.ApexUpdater;
    var installed = up && up.isInstalled();
    var offline = !!(up && up.offlineBundle);
    var status = up ? up.statusText() : 'Checks itself for updates.';
    return '<section class="card mt-3"><div class="panel-head"><h2 class="h2">' +
      (installed ? 'Updates' : 'Install &amp; updates') + '</h2>' +
      '<span class="chip">v' + esc(D.GAME.version) + '</span></div>' +
      '<div class="kv"><span>Version</span><b>' + esc(D.GAME.version) + '</b></div>' +
      '<p class="muted mt-1" id="apex-update-status">' + esc(status) + '</p>' +
      '<p class="muted" id="apex-install-hint"></p>' +
      (offline ? '' :
        '<div class="mt-2 grid grid-cols-2 gap-2">' +
        '<button class="btn" data-act="checkUpdate">Check for updates</button>' +
        (installed ? '' : '<button class="btn btn-gold" id="apex-install-btn" data-act="installApp">Install on this device</button>') +
        '</div>') +
      '<p class="muted mt-2">Updates never touch your garage, Chrome or progress.</p></section>';
  }

  /* ---------------- profile ---------------- */
  function screenProfile() {
    var s = S.get();
    var av = s.avatar;
    function row(key, label) {
      var arr = D.AVATAR[key];
      return '<div><p class="kick mt-2">' + esc(label) + '</p><div class="mt-1 flex flex-wrap gap-1.5">' + arr.map(function (c, i) {
        return '<button class="swatch ' + (av[key] === i ? 'on' : '') + '" style="background:' + c + '" data-act="av" data-arg="' + key + ':' + i + '" aria-label="' + esc(label) + ' ' + (i + 1) + '"></button>';
      }).join('') + '</div></div>';
    }
    var unlockedAch = Object.keys(s.achievements).length;
    return '<div class="wrap"><p class="kick">Driver</p><h1 class="text-[26px] leading-none">' + esc(s.driver) + '</h1>' +
      '<section class="card mt-3"><div class="flex items-center gap-3">' + avatarSVG(av, 88) +
      '<div class="min-w-0 flex-1"><label class="kick" for="driverName">Name</label>' +
      '<input id="driverName" value="' + esc(s.driver) + '" maxlength="16" class="mt-1 w-full rounded-lg border border-line bg-night2 px-2 py-2 text-[15px]">' +
      '<div class="mt-1 flex gap-1"><button class="btn btn-sm btn-line flex-1" data-act="avstyle" data-arg="helmet">Helmet</button>' +
      '<button class="btn btn-sm flex-1 ' + (av.style === 'hair' ? 'btn-line' : '') + '" data-act="avstyle" data-arg="hair">No helmet</button></div></div></div>' +
      row('skin', 'Skin') + row('hair', 'Hair') + row('suit', 'Race suit') + row('trim', 'Trim') + row('helm', 'Helmet') +
      '<button class="btn btn-gold mt-3 w-full" data-act="saveAvatar">Save driver</button></section>' +

      '<section class="card mt-3"><div class="panel-head"><h2 class="h2">Record</h2><span class="chip">' + s.stats.races + ' races</span></div>' +
      '<div class="grid grid-cols-2 gap-2">' +
      [['Wins', s.stats.wins], ['Podiums', s.stats.podiums], ['Best streak', s.stats.bestStreak], ['Top speed', Math.round(s.stats.topSpeed) + ' km/h'],
      ['Distance', Math.round(s.stats.km) + ' km'], ['Overtakes', s.stats.overtakes], ['Awards', unlockedAch + '/' + D.ACHIEVEMENTS.length], ['Side quests', S.sideQuestDone() + '/' + D.QUESTS.length]]
        .map(function (r) { return '<div class="rounded-xl border border-line bg-night2 p-2"><p class="kick">' + esc(r[0]) + '</p><b class="text-[17px]">' + esc(r[1]) + '</b></div>'; }).join('') +
      '</div></section>' +

      '<section class="card mt-3"><div class="panel-head"><h2 class="h2">Settings</h2></div>' +
      '<div class="kv"><span>Sound</span><button class="btn btn-sm ' + (s.settings.sound ? 'btn-gold' : '') + '" data-act="toggle" data-arg="sound">' + (s.settings.sound ? 'On' : 'Off') + '</button></div>' +
      '<div class="kv"><span>Graphics</span><button class="btn btn-sm" data-act="toggle" data-arg="quality">' + (s.settings.quality === 'high' ? 'High' : 'Light') + '</button></div>' +
      '<div class="kv"><span>Driving assist</span><button class="btn btn-sm ' + (s.settings.assist ? 'btn-gold' : '') + '" data-act="toggle" data-arg="assist">' + (s.settings.assist ? 'On' : 'Off') + '</button></div>' +
      '<p class="muted mt-2">Assist keeps the car a little straighter on long corners. Turn it off for the full fight.</p></section>' +

      appCard() +

      '<section class="card mt-3"><div class="panel-head"><h2 class="h2">Admin</h2><span class="chip ' + (s.admin ? 'win' : '') + '">' + (s.admin ? 'On' : 'Off') + '</span></div>' +
      '<p class="muted">Test account. Unlocks every car, every part at level 6, every paint, and 5,000,000 Chrome.</p>' +
      '<div class="mt-2 flex gap-2"><input id="adminCode" placeholder="Admin code" class="min-w-0 flex-1 rounded-lg border border-line bg-night2 px-2 py-2 text-[14px]">' +
      '<button class="btn btn-line" data-act="admin">Unlock</button></div>' +
      '<button class="btn btn-sm mt-2 w-full" data-act="reset">Reset all progress</button></section>' +

      '<p class="muted mt-4 text-center">Apexline v' + D.GAME.version + ' · a LeonLink game · made for phones first</p></div>';
  }

  /* ---------------- render ---------------- */
  function render() {
    var html = '';
    switch (view.screen) {
      case 'home': html = screenHome(); break;
      case 'garage': html = screenGarage(); break;
      case 'car': html = screenCar(view.carId); break;
      case 'quick': html = screenQuick(); break;
      case 'career': html = screenCareer(); break;
      case 'quests': html = screenQuests(); break;
      case 'awards': html = screenAwards(); break;
      case 'online': html = screenOnline(); break;
      case 'profile': html = screenProfile(); break;
      default: html = screenHome();
    }
    els.app.innerHTML = topbar() + html + nav();
    if (els.toolbar) els.toolbar.classList.toggle('hidden', view.screen === 'car');
  }

  function go(screen, arg) {
    view.screen = screen;
    if (screen === 'car') { view.carId = arg; view.tab = 'overview'; }
    if (screen === 'career' && arg) view.seriesOpen = arg;
    render();
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#/' + screen + (screen === 'car' && arg ? '/' + arg : '')); } catch (e) { }
  }

  function toast(t) {
    var wrap = document.getElementById('toasts');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<b>' + esc(t.name) + ' <span class="g">' + (t.glow ? '+Glow ' + t.glow : '') + '</span></b><small>' + esc(t.note || '') + (t.chrome ? ' · +C ' + money(t.chrome) : '') + '</small>';
    wrap.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transform = 'translateY(-6px)'; }, 3200);
    setTimeout(function () { el.remove(); }, 3700);
  }

  function bind() {
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-act]');
      if (!el) return;
      var act = el.getAttribute('data-act');
      var arg = el.getAttribute('data-arg');
      var s = S.get();
      switch (act) {
        case 'go': go(arg); break;
        case 'car': go('car', arg); break;
        case 'filter': view.filter = arg; render(); break;
        case 'tab': view.tab = arg; render(); break;
        case 'quick': go('quick'); break;
        case 'track': openSetup(arg); break;
        case 'series':
          view.seriesOpen = view.seriesOpen === arg ? null : arg;
          go('career'); break;
        case 'weekly': {
          var wk = weekly();
          view.setup = null;
          openSetup(wk.track.id, { weekly: true });
          break;
        }
        case 'setopt': {
          if (!view.setup || view.setup.career || view.setup.weekly) break;
          var c = view.setup;
          if (arg === 'laps+' && c.laps < 5) c.laps++;
          if (arg === 'laps-' && c.laps > 1) c.laps--;
          if (arg === 'rivals+' && c.rivals < 9) c.rivals++;
          if (arg === 'rivals-' && c.rivals > 0) c.rivals--;
          if (arg === 'reverse') c.reverse = !c.reverse;
          if (arg.indexOf('diff') === 0) c.diff = parseInt(arg.slice(4), 10);
          openSetup(c.trackId, { keep: true });
          break;
        }
        case 'startRace': {
          var cfg = view.setup;
          if (!cfg) break;
          closeSheet();
          var s2 = S.get();
          if (s2.chrome < 0) break;
          window.ApexApp.startRace({
            trackId: cfg.trackId, laps: cfg.laps, rivals: cfg.rivals, diff: cfg.diff,
            reverse: cfg.reverse, career: cfg.career || null,
            weekly: !!cfg.weekly, mode: cfg.career ? 'career' : cfg.weekly ? 'weekly' : 'quick'
          });
          view.setup = null;
          break;
        }
        case 'careerRace': {
          var parts = arg.split(':'), seriesId = parts[0], n = parseInt(parts[1], 10);
          var series = D.SERIES.filter(function (x) { return x.id === seriesId; })[0];
          var ev = series.events[n];
          view.setup = null;
          openSetup(ev.track, {
            laps: ev.laps, rivals: ev.rivals, reverse: !!ev.reverse,
            career: { seriesId: seriesId, eventIndex: n, target: ev.place, seriesName: series.name }
          });
          break;
        }
        case 'select': if (S.selectCar(arg)) { toast({ name: 'Car selected', note: S.vehicle(arg).name }); render(); } break;
        case 'buy': {
          var r = S.buyCar(arg);
          if (!r.ok) toast({ name: 'Cannot buy yet', note: r.why });
          else { toast({ name: 'Car bought', note: S.vehicle(arg).name, chrome: S.vehicle(arg).price }); go('car', arg); }
          break;
        }
        case 'upgrade': {
          var rr = S.buyUpgrade(view.carId, arg);
          if (!rr.ok) toast({ name: 'No change', note: rr.why });
          else { toast({ name: 'Part fitted', note: D.UPGRADES.filter(function (u) { return u.id === arg; })[0].name + ' now level ' + rr.level }); render(); }
          break;
        }
        case 'maxcar': {
          var spent = S.maxCar(view.carId);
          toast({ name: spent ? 'Build finished' : 'Not enough Chrome', note: spent ? 'Chrome spent: ' + money(spent) : 'Win a few races first.' });
          render(); break;
        }
        case 'testdrive': case 'racecar':
          view.setup = null; openSetup(D.TRACKS[0].id); break;
        case 'color': {
          var paint = S.paintOf(view.carId);
          if (s.paints.indexOf(arg) < 0) {
            var bp = S.buyPaint(arg);
            if (!bp.ok) { toast({ name: 'Paint locked', note: bp.why }); break; }
          }
          S.paintCar(view.carId, { color: arg }); render(); break;
        }
        case 'livery': S.paintCar(view.carId, { livery: arg }); render(); break;
        case 'rim': S.paintCar(view.carId, { rim: arg }); render(); break;
        case 'glowpaint': S.paintCar(view.carId, { glow: arg }); render(); break;
        case 'stockpaint': S.paintCar(view.carId, S.defaultPaint()); render(); break;
        case 'randompaint': {
          var rnd = D.PAINT_COLORS[Math.floor(Math.random() * D.PAINT_COLORS.length)];
          S.paintCar(view.carId, {
            color: rnd.hex, accent: D.PAINT_COLORS[Math.floor(Math.random() * D.PAINT_COLORS.length)].hex,
            finish: D.FINISHES[Math.floor(Math.random() * D.FINISHES.length)].id,
            livery: D.LIVERIES[Math.floor(Math.random() * D.LIVERIES.length)].id,
            number: String(1 + Math.floor(Math.random() * 99)),
            rim: D.RIMS[Math.floor(Math.random() * D.RIMS.length)],
            glow: D.GLOWS[Math.floor(Math.random() * D.GLOWS.length)]
          });
          S.unlock('a17'); render(); break;
        }
        case 'av': {
          var pair = arg.split(':');
          s.avatar[pair[0]] = parseInt(pair[1], 10);
          S.save(); render(); break;
        }
        case 'avstyle': s.avatar.style = arg; S.save(); render(); break;
        case 'saveAvatar': {
          var nm = document.getElementById('driverName');
          if (nm) s.driver = (nm.value || 'Driver').slice(0, 16);
          S.save(); toast({ name: 'Driver saved', note: s.driver }); render(); break;
        }
        case 'claim': {
          var cr = S.claimQuest(arg);
          if (!cr.ok) toast({ name: 'Not yet', note: cr.why });
          else { toast({ name: 'Side quest done', note: 'Chrome +' + money(cr.chrome), glow: cr.glow }); render(); }
          break;
        }
        case 'toggle': {
          if (arg === 'sound') { s.settings.sound = !s.settings.sound; if (window.ApexEngine) ApexEngine.sound.setOn(s.settings.sound); }
          if (arg === 'quality') s.settings.quality = s.settings.quality === 'high' ? 'light' : 'high';
          if (arg === 'assist') s.settings.assist = !s.settings.assist;
          S.save(); render(); break;
        }
        case 'admin': {
          var code = document.getElementById('adminCode');
          if (S.adminUnlock(code ? code.value : '')) {
            toast({ name: 'Admin unlocked', note: 'Every car, every part, every paint.', chrome: 5000000 });
            S.checkAchievements(); render();
          } else toast({ name: 'Wrong code', note: 'Check the code and try again.' });
          break;
        }
        case 'reset':
          if (window.confirm('Reset all Apexline progress on this device?')) { S.reset(); go('home'); }
          break;
        case 'checkUpdate':
          if (window.ApexUpdater) window.ApexUpdater.check(true);
          break;
        case 'installApp':
          if (window.ApexUpdater) window.ApexUpdater.install();
          break;
        case 'glow':
          if (window.LLGlow) window.LLGlow.open();
          else toast({ name: 'Glow is offline', note: 'This build has no account link. The game still plays.' });
          break;
        case 'closeSheet': closeSheet(); break;
        default: break;
      }
    });

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.id || view.screen !== 'car') return;
      if (t.id === 'customColor') {
        if (S.get().paints.indexOf(t.value) < 0) { var r = S.buyPaint(t.value); if (!r.ok) { toast({ name: 'Paint locked', note: r.why }); return; } }
        S.paintCar(view.carId, { color: t.value }); render();
      }
      if (t.id === 'accentColor') { S.paintCar(view.carId, { accent: t.value }); render(); }
      if (t.id === 'finishSel') { S.paintCar(view.carId, { finish: t.value }); render(); }
      if (t.id === 'numberIn') {
        var n = t.value.replace(/\D/g, '').slice(0, 2);
        S.paintCar(view.carId, { number: n });
        if (n && S.paintOf(view.carId).livery !== 'none') S.unlock('a17');
        render();
      }
    });

    window.addEventListener('hashchange', function () {
      var h = location.hash.replace(/^#\/?/, '').split('/');
      if (!h[0] || h[0] === view.screen) return;
      if (['home', 'garage', 'quick', 'career', 'quests', 'awards', 'online', 'profile'].indexOf(h[0]) >= 0) { view.screen = h[0]; render(); }
      if (h[0] === 'car' && h[1]) go('car', h[1]);
    });
  }

  function init() {
    els.app = document.getElementById('app');
    els.toolbar = document.getElementById('game-toolbar');
    window.ApexToast = toast;
    bind();
    var h = location.hash.replace(/^#\/?/, '').split('/');
    if (h[0] === 'car' && h[1]) { view.screen = 'car'; view.carId = h[1]; }
    else if (['home', 'garage', 'quick', 'career', 'quests', 'awards', 'online', 'profile'].indexOf(h[0]) >= 0) view.screen = h[0];
    render();
    S.onGlow(function () { if (view.screen === 'online' || view.screen === 'home') render(); });
    if (window.LLGlow) {
      window.LLGlow.ready.then(function () {
        if (window.LLGlow.user()) S.markLinked();
        if (view.screen === 'online' || view.screen === 'home') render();
      });
    }
  }

  UI.init = init;
  UI.go = go;
  UI.render = render;
  UI.toast = toast;
  UI.openSetup = openSetup;
  UI.closeSheet = closeSheet;
  UI.showResults = function (html) {
    var box = document.getElementById('results');
    if (!box) return;
    box.innerHTML = html;
    box.classList.add('on');
  };
  UI.hideResults = function () {
    var box = document.getElementById('results');
    if (box) { box.classList.remove('on'); box.innerHTML = ''; }
  };
  UI.carSVG = carSVG;
  UI.avatarSVG = avatarSVG;
  UI.fmtTime = fmtTime;
  UI.weekly = weekly;
  window.ApexUI = UI;
})();

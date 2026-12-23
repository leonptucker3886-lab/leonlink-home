/* ============================================================
   SUN N FUN: RIDE THE SCHISM — engine
   A Sun N Fun musou. Team Leon vs Team Marcus.
   ============================================================ */
(function () {
  'use strict';

  var D = window.SNS;
  var WORLD = D.WORLD, TAU = Math.PI * 2;
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
  function angDiff(a, b) { var d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
  function fmtTime(sec) { sec = Math.max(0, Math.floor(sec)); var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function other(side) { return side === 'leon' ? 'marcus' : 'leon'; }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function mulberry32(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function polyFill(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }

  /* ============================================================
     SAVE
     ============================================================ */
  var SAVE_KEY = 'snf_schism_v1';
  function freshSave() { return { progress: {}, difficulty: 'normal', sound: true }; }
  function loadSave() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && typeof s === 'object') { var out = freshSave(); out.progress = s.progress || {}; out.difficulty = D.DIFFS[s.difficulty] ? s.difficulty : 'normal'; out.sound = s.sound !== false; return out; } } catch (e) {}
    return freshSave();
  }
  var save = loadSave();
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
  function progFor(id) {
    var p = save.progress[id];
    if (!p || typeof p !== 'object') p = save.progress[id] = { unlocked: 1, cleared: [], done: false };
    if (!Array.isArray(p.cleared)) p.cleared = [];
    p.unlocked = clamp(parseInt(p.unlocked, 10) || 1, 1, D.STAGES.length);
    return p;
  }

  /* ============================================================
     SOUND (all generated in the browser)
     ============================================================ */
  var Sound = (function () {
    var ac = null, master = null, mGain = null, timer = null, step = 0, noiseBuf = null;
    var muted = save.sound === false;
    function ensure() {
      if (!ac) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
        try {
          ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ac.destination);
          mGain = ac.createGain(); mGain.gain.value = 0.2; mGain.connect(master);
          noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        } catch (e) { ac = null; return false; }
      }
      if (ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
      return true;
    }
    function tone(f, dur, type, vol, slide, delay, dest) {
      if (!ac) return; var t = ac.currentTime + (delay || 0); var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(24, slide), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.04);
    }
    function noise(dur, vol, freq, delay, dest) {
      if (!ac || !noiseBuf) return; var t = ac.currentTime + (delay || 0); var src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = 0.85;
      var g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      src.connect(f); f.connect(g); g.connect(dest || master); src.start(t); src.stop(t + dur + 0.04);
    }
    function sfx(name) {
      if (muted || !ensure()) return;
      try {
        switch (name) {
          case 'click': tone(520, 0.06, 'triangle', 0.16, 680); break;
          case 'deny': tone(150, 0.09, 'square', 0.08, 110); break;
          case 'swing': noise(0.1, 0.13, 2200); break;
          case 'swingBig': noise(0.2, 0.2, 1300); tone(140, 0.14, 'sine', 0.08, 70); break;
          case 'hit': noise(0.055, 0.17, 900); tone(150, 0.065, 'square', 0.07, 75); break;
          case 'heavy': noise(0.2, 0.24, 650); tone(92, 0.2, 'sawtooth', 0.13, 46); break;
          case 'ko': tone(300, 0.07, 'triangle', 0.09, 150); noise(0.05, 0.07, 1600); break;
          case 'hurt': tone(170, 0.16, 'sawtooth', 0.15, 70); noise(0.1, 0.1, 420); break;
          case 'dodge': noise(0.14, 0.1, 3300); break;
          case 'skill': noise(0.24, 0.16, 850); tone(180, 0.24, 'sine', 0.13, 520); break;
          case 'bigSkill': noise(0.34, 0.24, 600); tone(95, 0.36, 'sawtooth', 0.15, 50); tone(420, 0.22, 'triangle', 0.08, 840, 0.04); break;
          case 'rabbit': tone(110, 0.5, 'sawtooth', 0.16, 55); noise(0.36, 0.2, 520); tone(330, 0.34, 'triangle', 0.1, 165, 0.04); break;
          case 'ride': noise(0.9, 0.28, 900); tone(70, 0.9, 'sawtooth', 0.19, 240); tone(440, 0.7, 'triangle', 0.13, 880, 0.05); noise(0.4, 0.16, 2800, 0.15); break;
          case 'ridePulse': noise(0.25, 0.16, 1500); tone(220, 0.22, 'sine', 0.1, 660); break;
          case 'capture': tone(440, 0.12, 'triangle', 0.16, 660); tone(660, 0.2, 'triangle', 0.14, 880, 0.1); break;
          case 'pickup': tone(660, 0.09, 'triangle', 0.13, 990); break;
          case 'heal': tone(520, 0.16, 'sine', 0.13, 880); tone(780, 0.2, 'sine', 0.09, 1040, 0.08); break;
          case 'boss': tone(65, 0.55, 'sawtooth', 0.2, 42); noise(0.4, 0.19, 350, 0.03); tone(330, 0.3, 'square', 0.07, 165, 0.1); break;
          case 'bossHit': noise(0.12, 0.2, 500); tone(120, 0.14, 'square', 0.1, 60); break;
          case 'telegraph': tone(280, 0.12, 'square', 0.045, 240); break;
          case 'boom': noise(0.35, 0.26, 420); tone(72, 0.34, 'sine', 0.2, 34); break;
          case 'victory': [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.28, 'triangle', 0.15, 0, i * 0.11); }); tone(1318, 0.5, 'triangle', 0.12, 0, 0.46); break;
          case 'defeat': [220, 196, 165, 131].forEach(function (f, i) { tone(f, 0.34, 'sawtooth', 0.11, f * 0.94, i * 0.17); }); break;
        }
      } catch (e) {}
    }
    var bassSeq = [55, 55, 65.4, 49, 55, 55, 73.4, 49];
    function musicStep() {
      if (muted || !ac) return;
      var s = step % 16, bar = Math.floor(step / 16) % 4;
      if (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14) tone(58, 0.16, 'sine', 0.3, 38, 0, mGain);
      if (s === 4 || s === 12) noise(0.13, 0.2, 1800, 0, mGain);
      if (s % 2 === 0) noise(0.03, 0.045, 6500, 0, mGain);
      if (s % 2 === 0) { var b = bassSeq[(s / 2 + bar * 2) % 8]; tone(b, 0.22, 'sawtooth', 0.11, b * 0.98, 0, mGain); }
      if (bar % 2 === 1 && (s === 0 || s === 6 || s === 10)) tone([220, 261.6, 196, 329.6][(s + bar) % 4], 0.34, 'triangle', 0.05, 0, 0, mGain);
      step++;
    }
    return {
      ensure: ensure, sfx: sfx,
      startMusic: function () { if (!ensure() || muted) return; if (timer) return; step = 0; timer = setInterval(musicStep, 60000 / 126 / 2); },
      stopMusic: function () { if (timer) { clearInterval(timer); timer = null; } },
      isMuted: function () { return muted; },
      setMuted: function (m) { muted = !!m; if (master && ac) { try { master.gain.setTargetAtTime(muted ? 0 : 0.55, ac.currentTime, 0.02); } catch (e) {} } if (!muted) ensure(); }
    };
  })();
  function updateSoundUI() {
    var m = Sound.isMuted();
    ['btnSoundTitle', 'btnSoundSelect', 'btnSoundWar', 'btnPauseSound'].forEach(function (id) { var el = $(id); if (el) { el.textContent = 'SOUND: ' + (m ? 'OFF' : 'ON'); el.classList.toggle('off', m); } });
  }
  function toggleSound() {
    var next = !Sound.isMuted(); Sound.setMuted(next); save.sound = !next; persist(); updateSoundUI();
    if (!next && G.screen === 'battle' && G.battle && G.battle.state === 'play') Sound.startMusic(); else if (next) Sound.stopMusic();
    Sound.sfx('click');
  }
  function buzz(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms || 14); } catch (e) {} } }

  /* ============================================================
     GLOBAL STATE + SCREENS
     ============================================================ */
  var G = { screen: 'title', selected: 'leon', battle: null, helpFrom: 'title', briefStage: 0 };
  var canvas = $('game'), ctx = canvas.getContext('2d');
  var VIEW = { w: 0, h: 0, dpr: 1, zoom: 1 };

  function emblemSVG(teamId, cls) {
    if (teamId === 'leon') return '<svg class="' + (cls || '') + '" viewBox="0 0 32 32" aria-hidden="true"><path d="M5.5 26.5 19 13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="m13.2 5.2 13.6 13.6-4.4 4.4L8.8 9.6z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 8.4 22.6 20" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.4"/></svg>';
    return '<svg class="' + (cls || '') + '" viewBox="0 0 32 32" aria-hidden="true"><path d="M11.4 14.4C9.6 9.6 10.2 4 12.4 3.4c2.2.6 2.7 6 2.1 10.6M20.6 14.4c1.8-4.8 1.2-10.4-1-11-2.2.6-2.7 6-2.1 10.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M10 15.8c0-2.8 2.5-4.6 6-4.6s6 1.8 6 4.6c0 4-2.2 8.8-6 11.6-3.8-2.8-6-7.6-6-11.6z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="13.1" cy="16.3" r="1.25" fill="#170c18"/><circle cx="18.9" cy="16.3" r="1.25" fill="#170c18"/><path d="M13.8 20.2c1.3-.9 3.1-.9 4.4 0" fill="none" stroke="#170c18" stroke-width="1.3" stroke-linecap="round"/></svg>';
  }
  function stageArtSVG(i) {
    var c = ['#d9fbff', '#f3c56a', '#ffd08a', '#ffe08a', '#bfe9ff'][i];
    var s = '<svg viewBox="0 0 100 100" aria-hidden="true">';
    s += '<circle cx="68" cy="24" r="15" fill="' + c + '" opacity=".82"/>';
    if (i === 0) s += '<path d="M4 68c14-10 26-8 40-2s24 8 52-4v20H4z" fill="#2aa4b4" opacity=".85"/><path d="M10 76c14-8 26-6 40 0s22 4 42-6" fill="none" stroke="#d9fbff" stroke-width="2.2" opacity=".7"/><path d="M16 54h44v8H16z" fill="#6b4a2c" stroke="#2b1a10" stroke-width="2"/><path d="M20 54v8M28 54v8M36 54v8M44 54v8M52 54v8" stroke="#2b1a10" stroke-width="1.6"/>';
    if (i === 1) { for (var t = 0; t < 3; t++) { var x = 18 + t * 24, y = 78; s += '<path d="M' + x + ' ' + y + 'l12-40 12 40z" fill="#1f4a42" stroke="#0c1c1d" stroke-width="2"/><path d="M' + x + ' ' + y + 'l12-40 12 40" fill="none" stroke="' + c + '" stroke-width="1.4" opacity=".55"/><rect x="' + (x + 10) + '" y="' + (y - 6) + '" width="4" height="8" fill="#3b2416"/>'; } }
    if (i === 2) s += '<rect x="16" y="40" width="26" height="24" rx="2" fill="#b07a3c" stroke="#2b1a10" stroke-width="2.4"/><path d="M16 50h26M29 40v24" stroke="#2b1a10" stroke-width="2"/><rect x="48" y="52" width="30" height="22" rx="2" fill="#8d5c2c" stroke="#2b1a10" stroke-width="2.4"/><path d="M48 61h30M63 52v22" stroke="#2b1a10" stroke-width="2"/><path d="M33 34c0-6 6-10 12-10M70 46c0-6 5-10 11-10" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>';
    if (i === 3) { s += '<path d="M50 14 22 44h56z" fill="#b23a45" stroke="#2b1018" stroke-width="2.4"/><path d="M50 14 38 44h24z" fill="#ffe3a0"/><rect x="48" y="44" width="4" height="32" fill="#4b2a18"/><path d="M18 24c22 8 44 8 66 0" fill="none" stroke="#ffd76a" stroke-width="2"/><g fill="#fff1b8"><circle cx="28" cy="28" r="2"/><circle cx="42" cy="31" r="2"/><circle cx="58" cy="31" r="2"/><circle cx="72" cy="28" r="2"/></g>'; }
    if (i === 4) s += '<ellipse cx="50" cy="68" rx="42" ry="20" fill="#1b5785" stroke="#a9dcff" stroke-width="2"/><ellipse cx="50" cy="68" rx="27" ry="11" fill="#d9f4ff" opacity=".32"/><path d="M42 56c-3-9-2-15 1-16 3 1 4 7 2 15M58 56c3-9 2-15-1-16-3 1-4 7-2 15" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>';
    s += '</svg>'; return s;
  }

  /* ---------- screen switching ---------- */
  function showScreen(name) {
    ['title', 'select', 'war'].forEach(function (n) { var el = $(n + 'Screen'); if (el) el.classList.toggle('hidden', n !== name); });
    $('battleUI').classList.add('hidden'); $('stageCard').classList.remove('on'); $('stageCard').classList.add('hidden');
    document.body.dataset.screen = name; G.screen = name;
    window.scrollTo(0, 0);
    if (name === 'title') { G.battle = null; Sound.stopMusic(); }
    if (name === 'select') renderSelect();
    if (name === 'war') renderWar();
  }
  function openSelect() { Sound.ensure(); Sound.sfx('click'); showScreen('select'); }
  function openWar(id) {
    if (id) G.selected = id;
    if (!D.GENERALS[G.selected]) G.selected = 'leon';
    Sound.sfx('click'); showScreen('war');
  }
  function openTitle() { Sound.sfx('click'); Sound.stopMusic(); if (G.battle) { G.battle = null; } hideModals(); showScreen('title'); }

  /* ---------- general select ---------- */
  function gCardHTML(id) {
    var g = D.GENERALS[id], team = D.TEAMS[g.faction], prog = progFor(id);
    var progTxt = prog.done ? 'CAMPAIGN COMPLETE' : (prog.cleared.length ? prog.cleared.length + ' / ' + D.STAGES.length + ' CLEARED' : 'NEW CAMPAIGN');
    var pips = ''; for (var i = 1; i <= 3; i++) pips += '<i class="' + (i <= g.difficulty ? 'on' : '') + '"></i>';
    var tags = g.tags.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
    return '<button class="g-card ' + team.id + (id === G.selected ? ' on' : '') + '" data-id="' + id + '" type="button" aria-pressed="' + (id === G.selected ? 'true' : 'false') + '">' +
      '<span class="g-art"><img src="' + g.img + '" alt="' + esc(g.name) + ', ' + esc(g.title) + '" loading="lazy"><span class="g-fac">TEAM ' + team.short + '</span></span>' +
      '<span class="g-picked">PICKED</span>' +
      '<span class="g-info">' +
        '<span class="g-role">' + esc(g.role.toUpperCase()) + ' · ' + team.name.toUpperCase() + '</span>' +
        '<span class="g-name-row"><b class="g-name">' + esc(g.name) + '</b><i class="g-title">' + esc(g.title) + '</i></span>' +
        '<span class="g-weapon">' + esc(g.weapon) + '</span>' +
        '<span class="g-tags">' + tags + '</span>' +
        '<span class="g-blurb">' + esc(g.blurb) + '</span>' +
        '<span class="g-foot"><span class="g-pips">DIFFICULTY ' + pips + '</span><span class="g-prog' + (prog.done ? ' done' : '') + '">' + progTxt + '</span></span>' +
      '</span>' +
    '</button>';
  }
  function renderSelect() {
    var html = '';
    ['leon', 'marcus'].forEach(function (teamId) {
      var team = D.TEAMS[teamId], ids = D.TEAM_ROSTER[teamId];
      html += '<div class="faction-col ' + teamId + '">' +
        '<div class="faction-head"><span class="faction-crest">' + emblemSVG(teamId) + '</span>' +
        '<div class="fh-copy"><b>' + team.name + '</b><small>' + team.motto + '</small><em>' + (teamId === 'leon' ? 'Glitter, blades and a very loud opinion.' : 'A mask on a stick and a parking spot for everybody.') + '</em></div>' +
        '<span class="faction-count">3 GENERALS</span></div>' +
        '<div class="faction-cards">' + ids.map(gCardHTML).join('') + '</div></div>';
    });
    $('generalPick').innerHTML = html;
    Array.prototype.forEach.call($('generalPick').querySelectorAll('.g-card'), function (btn) {
      btn.addEventListener('click', function () { selectGeneral(btn.dataset.id); });
    });
    updateSelectUI();
  }
  function selectGeneral(id) {
    if (!D.GENERALS[id]) return;
    G.selected = id; Sound.sfx('click');
    Array.prototype.forEach.call($('generalPick').querySelectorAll('.g-card'), function (b) {
      var on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    updateSelectUI();
  }
  function diffChipsHTML(where) {
    return D.DIFF_ORDER.map(function (id) {
      var d = D.DIFFS[id];
      return '<button class="diff-chip' + (save.difficulty === id ? ' on' : '') + '" type="button" data-diff="' + id + '" data-where="' + where + '" aria-pressed="' + (save.difficulty === id ? 'true' : 'false') + '">' + d.name + '</button>';
    }).join('');
  }
  function bindDiffChips(container) {
    Array.prototype.forEach.call(container.querySelectorAll('.diff-chip'), function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (save.difficulty === b.dataset.diff) return;
        save.difficulty = b.dataset.diff; persist(); Sound.sfx('click'); updateDiffUI();
      });
    });
  }
  function updateDiffUI() {
    $('diffChips').innerHTML = diffChipsHTML('select'); bindDiffChips($('diffChips'));
    $('warDiff').innerHTML = diffChipsHTML('war'); bindDiffChips($('warDiff'));
    var dn = $('warDiffNote'); if (dn) dn.textContent = D.DIFFS[save.difficulty].note + ' Change it any time before a battle.';
  }
  function updateSelectUI() {
    var g = D.GENERALS[G.selected], team = D.TEAMS[g.faction], prog = progFor(g.id);
    var where = prog.done ? 'CAMPAIGN COMPLETE · REPLAY ANY BATTLE' : 'TEAM ' + team.short + ' · ' + (prog.cleared.length ? 'BATTLE ' + (prog.unlocked) + ' OF ' + D.STAGES.length + ' NEXT' : 'NEW CAMPAIGN · 5 BATTLES');
    $('selectDetail').innerHTML = '<span class="sd-k">' + where + '</span>' +
      '<span class="sd-name">' + esc(g.name.toUpperCase()) + ' · ' + esc(g.weapon.toUpperCase()) + '</span>' +
      '<span class="sd-quote">' + esc(g.quote) + '</span>' +
      '<span class="sd-kit">' + esc(g.kit) + '</span>';
    $('btnTakeCommand').textContent = prog.cleared.length ? 'CONTINUE CAMPAIGN ▸' : 'TAKE COMMAND ▸';
    updateDiffUI();
  }

  /* ---------- war table ---------- */
  function bossesFor(stageIdx, playerSide) {
    var s = D.STAGES[stageIdx], en = D.ENEMY_ROSTER[playerSide], eSide = other(playerSide);
    if (s.bossSet === 'vanguard') return [{ vanguard: true, side: eSide, name: D.VANGUARDS[eSide].name, title: D.VANGUARDS[eSide].title, look: D.VANGUARDS[eSide].look }];
    if (s.bossSet === 'hand') return [{ gen: en.lieutenants[0], side: eSide }];
    if (s.bossSet === 'heart') return [{ gen: en.lieutenants[1], side: eSide }];
    if (s.bossSet === 'both') return [{ gen: en.lieutenants[0], side: eSide }, { gen: en.lieutenants[1], side: eSide }];
    return [{ gen: en.leader, side: eSide, leader: true }];
  }
  function bossNamesFor(stageIdx, playerSide) {
    return bossesFor(stageIdx, playerSide).map(function (b) { return b.vanguard ? 'the vanguard captain' : D.GENERALS[b.gen].name; });
  }
  function threatLabel(stageIdx, playerSide) {
    var arr = bossNamesFor(stageIdx, playerSide);
    if (arr.length === 1) return 'Defeat ' + (arr[0].charAt(0) === 't' ? arr[0] : 'General ' + arr[0]);
    return 'Defeat General ' + arr[0] + ' and General ' + arr[1];
  }
  function renderWar() {
    var g = D.GENERALS[G.selected], team = D.TEAMS[g.faction], prog = progFor(g.id), total = D.STAGES.length;
    $('warKicker').textContent = 'TEAM ' + team.short + ' · ' + g.name.toUpperCase() + "'S CAMPAIGN";
    $('warTitle').textContent = prog.done ? 'The park is whole. For now.' : (prog.cleared.length ? 'The war continues.' : 'The park is split.');
    var sub = '';
    if (prog.done) sub = g.name + ' has won all five battles for ' + team.name + '. Every battle is open for replay. Try another general and see the war from the other side of the crack.';
    else if (prog.cleared.length) sub = g.name + ' has won ' + prog.cleared.length + ' of ' + total + ' battles. The next fight is open. Replay any cleared battle, or pick a new general.';
    else sub = g.name + ' takes ' + team.name + ' into a five-battle war across Sun N Fun. Win a battle to open the next one.';
    $('warSub').textContent = sub;
    $('warGeneral').className = 'commander ' + team.id;
    $('warGeneral').innerHTML = '<img src="' + g.img + '" alt="' + esc(g.name) + '"><span><small>' + team.name.toUpperCase() + ' · ' + esc(g.title.toUpperCase()) + '</small><b>' + esc(g.name) + '</b><em>' + esc(g.weapon) + ' · ' + prog.cleared.length + ' / ' + total + ' battles won</em></span>';
    updateDiffUI();
    var html = D.STAGES.map(function (s, i) {
      var cleared = prog.cleared.indexOf(i) !== -1;
      var unlocked = i < prog.unlocked;
      var isNext = unlocked && !cleared && i === prog.unlocked - 1 && !prog.done;
      var cls = 'stage-card ' + team.id + (cleared ? ' cleared' : '') + (isNext ? ' next' : '') + (unlocked ? '' : ' locked');
      var badge = !unlocked ? 'LOCKED' : (cleared ? 'CLEARED' : (isNext ? 'NEXT' : 'OPEN'));
      var cta = !unlocked ? 'WIN THE PREVIOUS BATTLE' : (cleared ? 'REPLAY BATTLE ▸' : 'MARCH ▸');
      var goals = '<span>Rout ' + s.koGoal + ' enemies</span><span>Take ' + s.outposts.length + ' outposts</span><span>' + esc(threatLabel(i, g.faction)) + '</span>';
      return '<button class="' + cls + '" data-stage="' + i + '" type="button"' + (unlocked ? '' : ' disabled aria-disabled="true"') + '>' +
        '<span class="sc-top"><i>BATTLE 0' + s.num + '</i><em>' + badge + '</em></span>' +
        '<span class="sc-art t' + i + '"><span class="sc-num">' + s.num + '</span>' + stageArtSVG(i) + '</span>' +
        '<span class="sc-body"><b class="sc-title">' + esc(s.title) + '</b><small class="sc-place">' + esc(s.place) + '</small>' +
        '<span class="sc-goals">' + goals + '</span><span class="sc-cta">' + cta + '</span></span>' +
      '</button>';
    }).join('');
    $('warGrid').innerHTML = html;
    Array.prototype.forEach.call($('warGrid').querySelectorAll('.stage-card'), function (btn) {
      btn.addEventListener('click', function () { if (btn.disabled) return; openBrief(parseInt(btn.dataset.stage, 10)); });
    });
  }

  /* ---------- briefing ---------- */
  function openBrief(i) {
    var s = D.STAGES[i]; if (!s) return;
    var g = D.GENERALS[G.selected], team = D.TEAMS[g.faction], prog = progFor(g.id);
    if (i >= prog.unlocked) { Sound.sfx('deny'); return; }
    G.briefStage = i; Sound.sfx('click');
    var cleared = prog.cleared.indexOf(i) !== -1;
    var threat = threatLabel(i, g.faction);
    var bossHtml = bossesFor(i, g.faction).map(function (b) {
      if (b.vanguard) return esc(b.name);
      var bg = D.GENERALS[b.gen]; return esc(bg.name) + ' — ' + esc(bg.title);
    }).join('<br>');
    $('briefBody').innerHTML =
      '<div class="brief-top"><span class="brief-badge">' + stageArtSVG(i) + '</span><div>' +
        '<div class="brief-kicker">BATTLE 0' + s.num + ' OF 0' + D.STAGES.length + ' · ' + team.name.toUpperCase() + ' CAMPAIGN · ' + D.DIFFS[save.difficulty].name.toUpperCase() + '</div>' +
        '<h2 class="brief-title" id="briefTitle">' + esc(s.title) + '</h2>' +
        '<div class="brief-place">' + esc(s.place) + '</div>' +
      '</div></div>' +
      '<p class="brief-lore">' + esc(s.lore) + '</p>' +
      '<div class="brief-orders"><b>ORDERS:</b> ' + esc(s.orders) + '</div>' +
      '<div class="brief-meta">' +
        '<div><span>KO GOAL</span><b>' + s.koGoal + ' KOs</b></div>' +
        '<div><span>OUTPOSTS</span><b>Take ' + s.outposts.length + '</b></div>' +
        '<div><span>PAR TIME</span><b>' + fmtTime(s.par) + ' for S</b></div>' +
        '<div><span>WAR FOOTING</span><b>' + D.DIFFS[save.difficulty].name + '</b></div>' +
      '</div>' +
      '<div class="brief-orders" style="border-left-color:#ff6a5c;background:rgba(255,100,80,.08)"><b>TOP THREAT:</b> ' + esc(threat) + '<br><span style="color:#f1c9bf;font-weight:500;font-size:14.5px">' + bossHtml + '</span></div>' +
      '<p class="brief-allies">' + esc(s.allies) + '</p>' +
      '<div class="brief-talk"><img src="' + g.img + '" alt=""><div><b>' + esc(g.name.toUpperCase()) + ' · ' + esc(g.title.toUpperCase()) + '</b><p>' + esc(g.quote) + '</p></div></div>' +
      '<div class="brief-actions"><button class="btn gold" id="btnBriefGo" type="button">' + (cleared ? 'REPLAY BATTLE ▸' : 'BEGIN BATTLE ▸') + '</button><button class="btn ghost" id="btnBriefBack" type="button">‹ WAR TABLE</button></div>';
    $('briefModal').classList.remove('hidden');
    $('btnBriefGo').addEventListener('click', function () { Sound.sfx('click'); $('briefModal').classList.add('hidden'); startBattle(i); });
    $('btnBriefBack').addEventListener('click', function () { Sound.sfx('click'); $('briefModal').classList.add('hidden'); });
  }
  function hideModals() {
    ['briefModal', 'helpModal', 'pauseModal', 'resultModal', 'defeatModal', 'endingModal'].forEach(function (id) { var el = $(id); if (el) el.classList.add('hidden'); });
  }

  /* ---------- help / pause ---------- */
  function openHelp(from) {
    G.helpFrom = from || G.screen; Sound.ensure(); Sound.sfx('click');
    $('helpModal').classList.remove('hidden');
  }
  function closeHelp() {
    Sound.sfx('click'); $('helpModal').classList.add('hidden');
    if (G.helpFrom === 'pause') { $('pauseModal').classList.remove('hidden'); }
  }
  function openPause() {
    var b = G.battle; if (!b) return;
    if (b.state !== 'play' && b.state !== 'intro') return;
    b.pausedFrom = b.state; b.state = 'paused';
    Sound.sfx('click'); updateSoundUI();
    $('pauseSub').textContent = 'Battle 0' + b.stage.num + ' · ' + b.stage.title + ' · ' + b.diff.name + '. The horde can wait.';
    $('pauseModal').classList.remove('hidden');
  }
  function resumeBattle() {
    var b = G.battle; if (!b || b.state !== 'paused') return;
    b.state = b.pausedFrom || 'play'; b.pausedFrom = null; $('pauseModal').classList.add('hidden');
    Sound.sfx('click'); Sound.ensure(); if (b.state === 'play') Sound.startMusic(); lastTs = 0;
  }
  function quitToWar() {
    var b = G.battle; if (!b) return;
    Sound.sfx('click'); Sound.stopMusic(); hideModals(); G.battle = null; $('battleUI').classList.add('hidden');
    $('stageCard').classList.remove('on'); $('stageCard').classList.add('hidden');
    showScreen('war');
  }

  /* ============================================================
     BATTLE SETUP
     ============================================================ */
  var lastTs = 0, rafStarted = false;
  var keys = {};
  var input = { atkHeld: false, joyActive: false, joyId: null, joyX: 0, joyY: 0, joyCx: 0, joyCy: 0 };
  function mirrorX(x, side) { return side === 'leon' ? x : WORLD.w - x; }

  function buildRuntime(stageIdx) {
    var g = D.GENERALS[G.selected], side = g.faction, eSide = other(side), stage = D.STAGES[stageIdx], diff = D.DIFFS[save.difficulty];
    var sx = mirrorX(stage.start.x, side);
    var p = {
      kind: 'player', team: 'ally', isPlayer: true, gen: g, generalId: g.id, x: sx, y: stage.start.y,
      facing: side === 'leon' ? -0.55 : Math.PI + 0.55, r: 20, runPhase: 0, moving: false, swing: 0, hitFlash: 0,
      maxHp: Math.round(440 * g.hp), hp: 0, atk: 34 * g.atk * (1 + 0.045 * stageIdx), speed: 238 * g.speed,
      attackCd: 0, comboStep: 0, comboTimer: 0, dodgeCd: 0, dodgeTime: 0, dodgeVX: 0, dodgeVY: 0, dodgeAngle: 0,
      cd1: 0, cd2: 0, shieldTime: 0, invuln: 0.4, hurtGrace: 0, rideTimer: 0, ridePulse: 0, rideShock: 0, rideTick: 0,
      dashTime: 0, dashVX: 0, dashVY: 0, dashOpts: null, dashHit: null, dead: false, kx: 0, ky: 0, slow: 0,
      regenAcc: 0, afterimages: [], rideTrailT: 0, stepT: 0, lastHurt: -99
    };
    p.hp = p.maxHp;
    var B = {
      generalId: g.id, side: side, enemySide: eSide, stageIdx: stageIdx, stage: stage, diffId: save.difficulty, diff: diff,
      state: 'intro', introTimer: 1.8, pausedFrom: null, time: 0, ko: 0, combo: 0, comboMax: 0, comboTimer: 0, comboPop: 0,
      schism: 35, damageTaken: 0, captured: 0, outpostsReq: stage.outposts.length,
      phase: 'rout', bossSpawned: false, bossIntroTimer: 0, bosses: [], winStarted: false, resultShown: false, endTimer: 0,
      player: p, units: [], projectiles: [], pickups: [], effects: [], particles: [], floaters: [], telegraphs: [], shockwaves: [],
      radioQueue: [], radioTimer: 0, radioWait: 0, bannerTimer: 0, toastTimer: 0, spawnT: 0.4, allySpawnT: 1.0,
      camera: { x: sx, y: stage.start.y }, shake: 0, flash: 0, flashColor: '#ffffff',
      palAlly: D.PALETTES[side], palEnemy: D.PALETTES[eSide], theme: D.THEMES[stage.theme],
      playerBase: { x: sx, y: stage.start.y }, enemyBase: { x: mirrorX(stage.start.x, eSide), y: stage.start.y - 70 },
      bossPoint: { x: mirrorX(stage.bossPoint.x, side), y: stage.bossPoint.y },
      outposts: stage.outposts.map(function (o) { return { x: mirrorX(o.x, side), y: o.y, r: 118, name: o.name, owner: 'enemy', progress: 0, pulse: 0 }; }),
      showHint: 0, bans: {}, flashEl: $('hitFlash')
    };
    B.rift = buildRift(B);
    B.terrain = buildTerrain(B);
    return B;
  }

  function buildRift(B) {
    var rng = mulberry32(991 + B.stageIdx * 53), pts = [], y = 110, mid = WORLD.w / 2;
    while (y < WORLD.h - 70) {
      pts.push({ x: mid + rnd2(rng, -46, 46) + Math.sin(y * 0.011 + B.stageIdx) * 22, y: y });
      y += rnd2(rng, 60, 92);
    }
    var forks = [];
    for (var i = 0; i < 7; i++) {
      var base = pts[2 + Math.floor(rng() * (pts.length - 5))] || pts[0];
      var dir = rng() < 0.5 ? -1 : 1, fp = [{ x: base.x, y: base.y }], fy = base.y, fx = base.x;
      for (var k = 0; k < 4; k++) { fx += dir * rnd2(rng, 14, 36); fy += rnd2(rng, 14, 34); fp.push({ x: fx, y: fy }); }
      forks.push(fp);
    }
    return { pts: pts, forks: forks };
  }
  function rnd2(rng, a, b) { return a + rng() * (b - a); }

  /* ---------- unit creation ---------- */
  function spawnUnit(B, kind, team, x, y, opts) {
    opts = opts || {};
    var i = B.stageIdx, df = B.diff, hp, dmg, speed, r, range, atkBase;
    if (kind === 'grunt') {
      hp = 46 * (1 + 0.2 * i) * df.ehp; dmg = 8.5 * (1 + 0.085 * i) * df.edmg; speed = rnd(94, 124) * (1 + 0.018 * i); r = 15; range = 48; atkBase = rnd(0.95, 1.55);
    } else if (kind === 'archer') {
      hp = 35 * (1 + 0.2 * i) * df.ehp; dmg = 10 * (1 + 0.085 * i) * df.edmg; speed = 90 + i * 2; r = 14; range = 350; atkBase = rnd(1.9, 2.7);
    } else if (kind === 'brute') {
      hp = 128 * (1 + 0.21 * i) * df.ehp; dmg = 15 * (1 + 0.085 * i) * df.edmg; speed = 78 + i * 2; r = 23; range = 64; atkBase = rnd(1.5, 2.0);
    } else if (kind === 'general') {
      hp = 1500 + i * 160; dmg = 46 + i * 6; speed = 212; r = 25; range = 104; atkBase = 0.8;
    } else {
      hp = 100; dmg = 1; speed = 100; r = 30; range = 110; atkBase = 1.4;
    }
    var u = {
      kind: kind, team: team, x: x, y: y, r: r, facing: team === 'ally' ? -Math.PI / 2 : Math.PI / 2,
      kx: 0, ky: 0, hp: hp, maxHp: hp, dmg: dmg, speed: speed, atkBase: atkBase, atkCd: rnd(0.2, 1.1), atkRange: range,
      retarget: rnd(0.05, 0.5), target: null, targetKind: null, stun: 0, dead: false, deadTimer: 0, hitFlash: 0, swing: 0, swingDur: 0.22, swingSign: 1,
      runPhase: rnd(0, TAU), moving: false, isBoss: false, isGeneral: false, generalId: null, gen: null, phase: 1, abilityCd: rnd(2, 3.4),
      lastHitPlayer: -99, isVanguard: false, name: '', title: '', look: null, palette: null, weapon: 'sword', variant: Math.floor(rnd(0, 4)),
      dashTime: 0, dashVX: 0, dashVY: 0, bossIndex: 0, alive: true, spawnFx: 0
    };
    if (kind === 'grunt') { var wr = rnd(0, 1); u.weapon = wr < 0.5 ? 'sword' : wr < 0.8 ? 'spear' : 'club'; }
    if (kind === 'archer') u.weapon = 'bow';
    if (kind === 'brute') u.weapon = 'maul';
    for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) u[k] = opts[k];
    B.units.push(u);
    return u;
  }

  function makeAllyGeneral(B, genId, idx) {
    var g = D.GENERALS[genId];
    var px = B.playerBase.x + (B.side === 'leon' ? -1 : 1) * (idx === 0 ? 55 : 0), py = B.playerBase.y - (idx === 0 ? 72 : 135);
    var u = spawnUnit(B, 'general', 'ally', clamp(px, WORLD.left + 40, WORLD.w - WORLD.right - 40), clamp(py, WORLD.top + 40, WORLD.h - WORLD.bottom - 20), {
      isGeneral: true, generalId: genId, gen: g, name: g.name, title: g.title, look: g.look, r: 25, speed: 212, dmg: 46 + B.stageIdx * 6,
      hp: 1500 + B.stageIdx * 160, maxHp: 1500 + B.stageIdx * 160, atkBase: 0.8, facing: -Math.PI / 2, swingDur: 0.24, downCount: 0, lastHitFoe: -99
    });
    return u;
  }

  function enemySpawnPoints(B) {
    var pts = [
      { x: B.enemyBase.x, y: B.enemyBase.y - 40 }, { x: B.enemyBase.x - 120, y: B.enemyBase.y - 150 }, { x: B.enemyBase.x + 120, y: B.enemyBase.y - 110 },
      { x: 250, y: 360 }, { x: WORLD.w - 250, y: 360 }, { x: 420, y: 290 }, { x: WORLD.w - 420, y: 290 }
    ];
    B.outposts.forEach(function (op) { if (op.owner === 'enemy') pts.push({ x: op.x + rnd(-150, 150), y: op.y + rnd(-90, 90) }); });
    if (B.bossSpawned || B.phase !== 'rout') { pts.push({ x: B.bossPoint.x + 190, y: B.bossPoint.y + 80 }, { x: B.bossPoint.x - 190, y: B.bossPoint.y + 80 }, { x: B.bossPoint.x, y: B.bossPoint.y + 150 }); }
    return pts.filter(function (q) { return !inPond(B, q.x, q.y, 30); });
  }
  function allySpawnPoints(B) {
    var pts = [{ x: B.playerBase.x, y: B.playerBase.y - 20 }, { x: B.playerBase.x + (B.side === 'leon' ? 70 : -70), y: B.playerBase.y - 80 }, { x: B.playerBase.x - (B.side === 'leon' ? 70 : -70), y: B.playerBase.y - 50 }];
    B.outposts.forEach(function (op) { if (op.owner === 'ally') pts.push({ x: op.x + rnd(-60, 60), y: op.y + rnd(-40, 40) }); });
    return pts;
  }
  function inPond(B, x, y, pad) {
    if (B.stage.theme !== 'pond') return false;
    var dx = (x - WORLD.w / 2) / (505 + (pad || 0)), dy = (y - 500) / (228 + (pad || 0) * 0.5);
    return dx * dx + dy * dy < 1;
  }
  function clampPos(B, u) {
    var x = clamp(u.x, WORLD.left, WORLD.w - WORLD.right), y = clamp(u.y, WORLD.top, WORLD.h - WORLD.bottom);
    if (inPond(B, x, y, 0)) {
      if (u.isPlayer || u.isBoss) {
        var cx = WORLD.w / 2, cy = 500, dx = x - cx, dy = (y - cy) * (505 / 228), d = Math.sqrt(dx * dx + dy * dy) || 1;
        var nx = cx + dx / d * 510, ny = cy + (dy / d) * 233; x = nx; y = Math.max(ny, 740);
      } else { y = 738 + (u.y - 500) * 0.2; }
    }
    u.x = x; u.y = y;
  }
  function countTeam(B, team, includeBosses) {
    var n = 0;
    for (var i = 0; i < B.units.length; i++) { var u = B.units[i]; if (u.dead) continue; if (u.team !== team) continue; if (u.kind === 'boss' && includeBosses === false) continue; n++; }
    return n;
  }
  function spawnRandomGrunt(B, team, kind) {
    var pts = team === 'enemy' ? enemySpawnPoints(B) : allySpawnPoints(B);
    var p = B.player, best = null, tries = 0;
    while (tries < 6) { var q = pick(pts); if (team === 'ally' || dist(q.x, q.y, p.x, p.y) > 340) { best = q; break; } best = q; tries++; }
    if (!best) best = pts[0];
    var r = kind === 'brute' ? 28 : 26;
    var u = spawnUnit(B, kind || 'grunt', team, clamp(best.x + rnd(-r, r), WORLD.left + 10, WORLD.w - WORLD.right - 10), clamp(best.y + rnd(-r, r), WORLD.top + 10, WORLD.h - WORLD.bottom - 10));
    clampPos(B, u);
    return u;
  }
  function randomEnemyKind(B) {
    var r = Math.random();
    if (B.stageIdx === 0) return r < 0.78 ? 'grunt' : (r < 0.94 ? 'archer' : 'brute');
    return r < 0.68 ? 'grunt' : (r < 0.86 ? 'archer' : 'brute');
  }

  function initBattleUnits(B) {
    var i, k, j;
    B.outposts.forEach(function (op) {
      for (i = 0; i < 7; i++) { var ang = rnd(0, TAU), rr2 = rnd(18, 92); var u = spawnUnit(B, i === 0 ? 'brute' : (i === 1 ? 'archer' : 'grunt'), 'enemy', op.x + Math.cos(ang) * rr2, op.y + Math.sin(ang) * rr2); clampPos(B, u); }
    });
    for (i = 0; i < 22; i++) {
      var ang2 = rnd(0, TAU), rad = rnd(56, 215), ax = B.playerBase.x + Math.cos(ang2) * rad, ay = B.playerBase.y - 30 + Math.sin(ang2) * rad * 0.72;
      if (ax < WORLD.left + 30 || ax > WORLD.w - WORLD.right - 30) ax = B.playerBase.x + (B.side === 'leon' ? 1 : -1) * rnd(40, 190);
      var au = spawnUnit(B, i % 7 === 0 ? 'archer' : 'grunt', 'ally', clamp(ax, WORLD.left + 24, WORLD.w - WORLD.right - 24), clamp(ay, WORLD.top + 50, WORLD.h - WORLD.bottom - 16));
      clampPos(B, au);
    }
    var mates = D.TEAM_ROSTER[B.side].filter(function (id) { return id !== B.generalId; });
    mates.forEach(function (id, idx) { makeAllyGeneral(B, id, idx); });
    var target = B.stage.spawnTarget;
    while (countTeam(B, 'enemy', false) < target) spawnRandomGrunt(B, 'enemy', randomEnemyKind(B));
    var at = Math.max(18, B.stage.allyTarget - 4);
    while (countTeam(B, 'ally', false) < at) { var s = spawnUnit(B, 'grunt', 'ally', B.playerBase.x + (B.side === 'leon' ? 1 : -1) * rnd(20, 160), B.playerBase.y - rnd(10, 110)); clampPos(B, s); }
    B.showHint = 5.5;
  }

  /* ---------- start a battle ---------- */
  function startBattle(stageIdx) {
    hideModals(); Sound.ensure(); Sound.stopMusic();
    var b = buildRuntime(stageIdx); G.battle = b; window.__SNS_B = b;
    ['titleScreen', 'selectScreen', 'warScreen'].forEach(function (id) { $(id).classList.add('hidden'); });
    document.body.dataset.screen = 'battle'; G.screen = 'battle';
    $('battleUI').classList.add('hidden');
    initBattleUnits(b);
    setupSkillUI(b);
    clearRadio(b); clearBanner(b); clearToast(b);
    fitCanvas(); b.camSnap = true;
    var team = D.TEAMS[b.side];
    $('scKicker').textContent = 'BATTLE 0' + b.stage.num + ' OF 0' + D.STAGES.length + ' · ' + team.name.toUpperCase();
    $('scTitle').textContent = b.stage.title.toUpperCase();
    $('scSub').textContent = b.stage.place.toUpperCase() + ' · ' + b.diff.name.toUpperCase();
    var sc = $('stageCard'); sc.classList.remove('hidden'); void sc.offsetWidth; sc.classList.add('on');
    b.state = 'intro'; b.introTimer = 1.8; lastTs = 0;
    if (!rafStarted) { rafStarted = true; requestAnimationFrame(frame); }
  }

  /* ============================================================
     FX + UI MESSAGE HELPERS
     ============================================================ */
  function addEffect(B, o) { o.t = 0; if (!o.maxLife) o.maxLife = o.life || 0.3; if (B.effects.length > 190) B.effects.splice(0, 20); B.effects.push(o); return o; }
  function ringFX(B, x, y, r0, r1, life, color, width, fill) { addEffect(B, { type: 'ring', x: x, y: y, r0: r0, r: r0, r1: r1, t: 0, life: life || 0.4, maxLife: life || 0.4, color: color || '#ffe6a0', width: width || 6, fill: !!fill }); }
  function slashFX(B, x, y, angle, reach, half, color, life, width, kind) { addEffect(B, { type: 'slash', x: x, y: y, angle: angle, reach: reach, half: half, t: 0, life: life || 0.22, maxLife: life || 0.22, color: color || '#ffe6a0', width: width || 10, kind: kind || 'melee' }); }
  function trailFX(B, x, y, life, color, width) { addEffect(B, { type: 'trail', x: x, y: y, t: 0, life: life || 0.5, maxLife: life || 0.5, color: color || '#9ff3ff', width: width || 20 }); }
  function addFloat(B, x, y, text, color, size, opts) {
    opts = opts || {}; if (B.floaters.length > 64) B.floaters.shift();
    B.floaters.push({ x: x + rnd(-9, 9), y: y, text: String(text), color: color || '#fff6e0', size: size || 20, t: 0, life: opts.life || 0.8, vy: opts.vy || -56, heavy: !!opts.heavy });
  }
  function spark(B, x, y, n, color, speed, size) {
    speed = speed || 170; size = size || 3.2;
    for (var i = 0; i < n; i++) { if (B.particles.length > 330) break; var a = rnd(0, TAU), s = rnd(0.25, 1) * speed; B.particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rnd(0.25, 0.55), maxLife: 0.55, size: rnd(size * 0.6, size * 1.35), color: color, drag: 3.2, grav: 0 }); }
  }
  function dustPuff(B, x, y, n, color) {
    for (var i = 0; i < n; i++) { if (B.particles.length > 330) break; var a = rnd(0, TAU), s = rnd(10, 70); B.particles.push({ x: x + rnd(-8, 8), y: y + rnd(-5, 5), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 12, t: 0, life: rnd(0.4, 0.8), maxLife: 0.8, size: rnd(5, 11), color: color || 'rgba(210,190,160,.35)', drag: 2.4, grav: -8 }); }
  }
  function shake(B, amt) { B.shake = Math.min(22, Math.max(B.shake, amt)); }
  function flashScreen(B, color, amt) { B.flash = Math.max(B.flash, amt || 0.45); B.flashColor = color || '#ffffff'; }

  function showBanner(B, kicker, title, sub, cls, dur) {
    $('bannerK').textContent = kicker || ''; $('bannerT').textContent = title || ''; $('bannerS').textContent = sub || '';
    var el = $('banner'); el.className = 'on' + (cls ? ' ' + cls : ''); B.bannerTimer = dur || 2.7;
  }
  function clearBanner(B) { B.bannerTimer = 0; $('banner').className = ''; }
  function showToast(B, text, cls, dur) {
    var el = $('toast'); el.textContent = text; el.className = 'on' + (cls ? ' ' + cls : ''); B.toastTimer = dur || 1.9;
  }
  function clearToast(B) { B.toastTimer = 0; $('toast').className = ''; }
  function queueRadio(B, who, text, dur) { B.radioQueue.push({ who: who, text: text, dur: dur || 3.4 }); if (B.radioQueue.length > 5) B.radioQueue.shift(); }
  function clearRadio(B) { B.radioQueue = []; B.radioTimer = 0; B.radioWait = 0; var el = $('radio'); el.classList.remove('on'); }
  function allyLine(B, key) {
    var mates = D.TEAM_ROSTER[B.side].filter(function (id) { return id !== B.generalId; });
    var id = pick(mates); queueRadio(B, D.GENERALS[id].name, D.GENERALS[id].banter[key]);
  }
  function updateMessages(B, dt) {
    if (B.bannerTimer > 0) { B.bannerTimer -= dt; if (B.bannerTimer <= 0) $('banner').className = ''; }
    if (B.toastTimer > 0) { B.toastTimer -= dt; if (B.toastTimer <= 0) $('toast').className = ''; }
    if (B.radioTimer > 0) { B.radioTimer -= dt; if (B.radioTimer <= 0) { $('radio').classList.remove('on'); B.radioWait = 0.3; } }
    else if (B.radioQueue.length) {
      B.radioWait -= dt;
      if (B.radioWait <= 0) { var m = B.radioQueue.shift(); $('radioWho').textContent = m.who + ':'; $('radioText').textContent = m.text; $('radio').classList.add('on'); B.radioTimer = m.dur; }
    }
  }

  function setupSkillUI(B) {
    var g = B.player.gen;
    $('labS1').textContent = g.skill1.short; $('labS2').textContent = g.skill2.short;
    $('btnS1').setAttribute('aria-label', g.skill1.name); $('btnS2').setAttribute('aria-label', g.skill2.name);
    $('labS1').parentNode.classList.remove('cooling'); $('labS2').parentNode.classList.remove('cooling');
    $('cdS1').classList.remove('on'); $('cdS2').classList.remove('on'); $('cdDodge').classList.remove('on'); $('cdRide').classList.remove('on');
    $('btnRide').classList.remove('full'); $('btnRide').classList.remove('riding');
    var hint = '<span><b>WASD</b> MOVE</span><span><b>J / SPACE</b> ATTACK</span><span><b>Q</b> ' + esc(g.skill1.short) + '</span><span><b>E</b> ' + esc(g.skill2.short) + '</span><span><b>SHIFT</b> DODGE</span><span><b>R</b> RIDE SCHISM</span><span><b>ESC</b> PAUSE</span>';
    $('keyHints').innerHTML = hint;
  }

  /* ============================================================
     INPUT
     ============================================================ */
  function getMove() {
    var x = 0, y = 0;
    if (keys['KeyA'] || keys['ArrowLeft']) x -= 1; if (keys['KeyD'] || keys['ArrowRight']) x += 1;
    if (keys['KeyW'] || keys['ArrowUp']) y -= 1; if (keys['KeyS'] || keys['ArrowDown']) y += 1;
    x += input.joyX; y += input.joyY;
    var m = Math.sqrt(x * x + y * y); if (m > 1) { x /= m; y /= m; m = 1; }
    return { x: x, y: y, m: m };
  }
  function pressBtnVisual(id, on) { var el = $(id); if (el) el.classList.toggle('down', !!on); }

  function bindInput() {
    window.addEventListener('keydown', function (e) {
      var code = e.code; keys[code] = true;
      if (!$('helpModal').classList.contains('hidden')) { if (code === 'Escape') closeHelp(); return; }
      if (G.screen !== 'battle' || !G.battle) return;
      var b = G.battle;
      if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); if (b.state === 'paused') resumeBattle(); else openPause(); return; }
      if (b.state !== 'play') return;
      if (code === 'Space' || code === 'KeyJ') { e.preventDefault(); input.atkKb = true; }
      if (e.repeat) return;
      if (code === 'KeyK' || code === 'ShiftLeft' || code === 'ShiftRight') { e.preventDefault(); tryDodge(); }
      if (code === 'KeyQ') { e.preventDefault(); useSkill(1); }
      if (code === 'KeyE') { e.preventDefault(); useSkill(2); }
      if (code === 'KeyR') { e.preventDefault(); startRide(); }
    }, { passive: false });
    window.addEventListener('keyup', function (e) {
      keys[e.code] = false; if (e.code === 'Space' || e.code === 'KeyJ') input.atkKb = false;
    });
    window.addEventListener('blur', function () { keys = {}; input.atkKb = false; input.atkHeld = false; if (G.battle && G.battle.state === 'play') openPause(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && G.battle && G.battle.state === 'play') openPause(); });

    /* joystick */
    var stick = $('stick'), knob = $('knob');
    function joyMove(e) {
      var dx = e.clientX - input.joyCx, dy = e.clientY - input.joyCy, max = 44, m = Math.sqrt(dx * dx + dy * dy);
      if (m > max) { dx = dx / m * max; dy = dy / m * max; m = max; }
      input.joyX = dx / max; input.joyY = dy / max; knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
    }
    stick.addEventListener('pointerdown', function (e) {
      e.preventDefault(); var r = stick.getBoundingClientRect(); input.joyActive = true; input.joyId = e.pointerId;
      input.joyCx = r.left + r.width / 2; input.joyCy = r.top + r.height / 2; stick.classList.add('on');
      try { stick.setPointerCapture(e.pointerId); } catch (err) {}
      input.joyCx = e.clientX; input.joyCy = e.clientY; joyMove(e);
    });
    stick.addEventListener('pointermove', function (e) { if (!input.joyActive || e.pointerId !== input.joyId) return; e.preventDefault(); joyMove(e); });
    function joyEnd(e) { if (e.pointerId !== input.joyId) return; input.joyActive = false; input.joyId = null; input.joyX = 0; input.joyY = 0; knob.style.transform = ''; stick.classList.remove('on'); }
    stick.addEventListener('pointerup', joyEnd); stick.addEventListener('pointercancel', joyEnd);

    /* attack hold */
    var atkBtn = $('btnAtk');
    atkBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); input.atkHeld = true; pressBtnVisual('btnAtk', true); try { atkBtn.setPointerCapture(e.pointerId); } catch (err) {} });
    function atkUp() { input.atkHeld = false; pressBtnVisual('btnAtk', false); }
    atkBtn.addEventListener('pointerup', atkUp); atkBtn.addEventListener('pointercancel', atkUp); atkBtn.addEventListener('lostpointercapture', atkUp);
    function tapBtn(id, fn) {
      var el = $(id);
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault(); pressBtnVisual(id, true);
        if (G.battle && G.battle.state === 'play') fn();
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      });
      function up() { pressBtnVisual(id, false); }
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    }
    tapBtn('btnDodge', tryDodge); tapBtn('btnS1', function () { useSkill(1); }); tapBtn('btnS2', function () { useSkill(2); }); tapBtn('btnRide', startRide);
  }

  /* ============================================================
     TERRAIN PAINTING (once per battle, on an offscreen canvas)
     ============================================================ */
  function paintTree(c, x, y, r, dark, light, seed) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(r * .16, r * .22, r * 1.06, r * .82, 0, 0, TAU); c.fill();
    var n = 9;
    for (var k = 0; k < n; k++) {
      var a = k / n * TAU + seed, w = 0.24 + Math.abs(Math.sin(seed * 12.9898 + k * 78.233)) * 0.12;
      c.beginPath(); c.moveTo(Math.cos(a - w) * r * .5, Math.sin(a - w) * r * .5); c.lineTo(Math.cos(a) * r * 1.16, Math.sin(a) * r * 1.16); c.lineTo(Math.cos(a + w) * r * .5, Math.sin(a + w) * r * .5); c.closePath();
      c.fillStyle = k % 2 ? dark : light; c.globalAlpha = k % 2 ? 0.95 : 0.72; c.fill();
    }
    c.globalAlpha = 1; c.fillStyle = dark; c.beginPath(); c.arc(0, 0, r * .62, 0, TAU); c.fill();
    c.globalAlpha = .55; c.fillStyle = light; c.beginPath(); c.arc(-r * .13, -r * .15, r * .36, 0, TAU); c.fill(); c.restore();
  }
  function paintTrailer(c, x, y, w, h, tint, trim, lit) {
    c.save();
    c.fillStyle = 'rgba(0,0,0,.4)'; rr(c, x + 9, y + 12, w, h + 10, 12); c.fill();
    var g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, tint); g.addColorStop(.55, '#b9b1a4'); g.addColorStop(1, '#7d766e');
    c.fillStyle = g; rr(c, x, y, w, h, 10); c.fill(); c.strokeStyle = 'rgba(20,14,18,.7)'; c.lineWidth = 3; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, x + 7, y + 6, w - 14, 12, 5); c.fill();
    c.strokeStyle = trim; c.lineWidth = 4; c.globalAlpha = .85; c.beginPath(); c.moveTo(x + 12, y + h * .52); c.lineTo(x + w - 12, y + h * .52); c.stroke(); c.globalAlpha = 1;
    for (var i = 0; i < 3; i++) {
      var wx = x + 22 + i * ((w - 44) / 3), wy = y + h * .2, ww = (w - 64) / 3;
      c.fillStyle = '#1b1a24'; rr(c, wx, wy, ww, h * .26, 4); c.fill();
      c.fillStyle = lit ? 'rgba(255,214,120,.9)' : 'rgba(90,110,130,.5)'; rr(c, wx + 3, wy + 3, ww - 6, h * .26 - 6, 3); c.fill();
    }
    c.fillStyle = '#2b252e'; rr(c, x + w * .42, y + h * .58, w * .16, h * .36, 3); c.fill();
    c.fillStyle = '#d8b472'; c.beginPath(); c.arc(x + w * .55, y + h * .77, 2.4, 0, TAU); c.fill();
    c.fillStyle = '#121018'; c.beginPath(); c.arc(x + w * .22, y + h + 4, 12, 0, TAU); c.arc(x + w * .78, y + h + 4, 12, 0, TAU); c.fill();
    c.fillStyle = '#8b8496'; c.beginPath(); c.arc(x + w * .22, y + h + 4, 5, 0, TAU); c.arc(x + w * .78, y + h + 4, 5, 0, TAU); c.fill();
    c.restore();
  }
  function paintCrate(c, x, y, s, col, brace) {
    c.save(); c.translate(x, y); c.rotate(rnd(-0.16, 0.16));
    c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, -s / 2 + 5, -s / 2 + 6, s, s, 5); c.fill();
    c.fillStyle = col; rr(c, -s / 2, -s / 2, s, s, 4); c.fill(); c.strokeStyle = 'rgba(24,15,12,.75)'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = brace; c.lineWidth = 3; c.globalAlpha = .7; c.beginPath(); c.moveTo(-s / 2 + 6, -s / 2 + 6); c.lineTo(s / 2 - 6, s / 2 - 6); c.moveTo(s / 2 - 6, -s / 2 + 6); c.lineTo(-s / 2 + 6, s / 2 - 6); c.stroke(); c.restore();
  }
  function paintTent(c, x, y, r, c1, c2, seed) {
    c.save(); c.translate(x, y); c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(8, 10, r * 1.06, r * .84, 0, 0, TAU); c.fill();
    for (var k = 0; k < 8; k++) {
      var a0 = k / 8 * TAU + seed, a1 = (k + 1) / 8 * TAU + seed;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a0, a1); c.closePath(); c.fillStyle = k % 2 ? c1 : c2; c.fill();
    }
    c.strokeStyle = 'rgba(20,12,20,.55)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
    c.fillStyle = '#f6e3b4'; c.beginPath(); c.arc(0, 0, r * .1, 0, TAU); c.fill(); c.restore();
  }
  function paintFerris(c, x, y, r, col, glow) {
    c.save(); c.translate(x, y);
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 9; c.beginPath(); c.arc(6, 8, r, 0, TAU); c.stroke();
    c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(240,220,180,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r * .62, 0, TAU); c.stroke();
    for (var k = 0; k < 10; k++) {
      var a = k / 10 * TAU; c.strokeStyle = 'rgba(240,220,180,.36)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke();
      c.fillStyle = k % 2 ? glow : '#ff8d6b'; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 7, 0, TAU); c.fill(); c.strokeStyle = 'rgba(20,12,20,.7)'; c.lineWidth = 2; c.stroke();
    }
    c.fillStyle = '#f5dc9e'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.restore();
  }
  function paintStringLights(c, x0, y0, x1, y1, sag, bulbs, col) {
    c.save(); c.strokeStyle = 'rgba(20,14,18,.65)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1); c.stroke();
    for (var i = 1; i < bulbs; i++) {
      var t = i / bulbs, mt = 1 - t; var bx = mt * mt * x0 + 2 * mt * t * (x0 + x1) / 2 + t * t * x1, by = mt * mt * y0 + 2 * mt * t * ((y0 + y1) / 2 + sag) + t * t * y1;
      c.fillStyle = 'rgba(255,215,130,.16)'; c.beginPath(); c.arc(bx, by + 5, 11, 0, TAU); c.fill(); c.fillStyle = col || '#ffe29a'; c.beginPath(); c.arc(bx, by + 5, 4, 0, TAU); c.fill();
    }
    c.restore();
  }
  function paintPond(c, B) {
    c.save(); c.translate(WORLD.w / 2, 498);
    c.fillStyle = 'rgba(8,14,24,.55)'; c.beginPath(); c.ellipse(0, 8, 545, 252, 0, 0, TAU); c.fill();
    c.fillStyle = '#2a2c2c'; c.beginPath(); c.ellipse(0, 0, 528, 240, 0, 0, TAU); c.fill();
    var g = c.createRadialGradient(-120, -70, 20, 0, 0, 520); g.addColorStop(0, '#3b7ca6'); g.addColorStop(.42, '#1d5885'); g.addColorStop(1, '#0d2c4e');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 505, 224, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(160,220,255,.28)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 460, 196, 0, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(255,246,214,.2)'; c.beginPath(); c.ellipse(-60, -64, 110, 36, -.12, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,246,214,.5)'; c.beginPath(); c.ellipse(-70, -74, 46, 15, -.12, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(180,232,255,.35)'; c.lineWidth = 2.4; for (var r = 0; r < 6; r++) { c.beginPath(); c.ellipse(rnd(-160, 160), rnd(-70, 80), rnd(28, 90), rnd(6, 16), 0, 0, TAU); c.stroke(); }
    for (var i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#3b7d5a' : '#2f6a54'; c.beginPath(); c.ellipse(rnd(-380, 380), rnd(86, 196), rnd(12, 24), rnd(7, 13), rnd(0, 3), 0, TAU); c.fill(); }
    c.fillStyle = '#5d4a35'; c.save(); c.translate(360, 150); c.rotate(-.28); rr(c, -70, -14, 150, 28, 4); c.fill(); c.strokeStyle = '#2b1f15'; c.lineWidth = 2.5; for (var k = 0; k < 8; k++) { c.beginPath(); c.moveTo(-62 + k * 19, -13); c.lineTo(-62 + k * 19, 13); c.stroke(); } c.restore();
    for (var q = 0; q < 30; q++) { var a = q / 30 * TAU; var rx = Math.cos(a) * 500, ry = Math.sin(a) * 221; c.strokeStyle = q % 2 ? '#3e6d4d' : '#54795a'; c.lineWidth = 3; c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + rnd(-12, 12), ry - rnd(16, 34)); c.stroke(); }
    c.restore();
  }
  function paintCreek(c, B) {
    c.save();
    c.strokeStyle = 'rgba(12,24,24,.8)'; c.lineWidth = 100; c.lineCap = 'round'; c.beginPath(); c.moveTo(-40, 1210); c.bezierCurveTo(520, 1420, 860, 1120, 1300, 1190); c.bezierCurveTo(1720, 1260, 2070, 1420, 2660, 1190); c.stroke();
    var g = c.createLinearGradient(0, 1100, 0, 1450); g.addColorStop(0, '#236b7a'); g.addColorStop(.5, '#1c586a'); g.addColorStop(1, '#143f52');
    c.strokeStyle = g; c.lineWidth = 76; c.beginPath(); c.moveTo(-40, 1210); c.bezierCurveTo(520, 1420, 860, 1120, 1300, 1190); c.bezierCurveTo(1720, 1260, 2070, 1420, 2660, 1190); c.stroke();
    c.strokeStyle = 'rgba(150,230,235,.28)'; c.lineWidth = 3; c.setLineDash([28, 22]); c.beginPath(); c.moveTo(-40, 1202); c.bezierCurveTo(520, 1408, 860, 1110, 1300, 1180); c.bezierCurveTo(1720, 1250, 2070, 1408, 2660, 1180); c.stroke(); c.setLineDash([]);
    [660, 1900].forEach(function (bx) {
      c.save(); c.translate(bx, bx < 1300 ? 1250 : 1270); c.rotate(bx < 1300 ? .14 : -.1);
      c.fillStyle = 'rgba(0,0,0,.4)'; rr(c, -82, -30, 176, 76, 8); c.fill();
      c.fillStyle = '#6f4d2f'; rr(c, -86, -36, 176, 72, 8); c.fill(); c.strokeStyle = '#2a1a10'; c.lineWidth = 4; c.stroke();
      c.strokeStyle = 'rgba(30,18,10,.65)'; c.lineWidth = 2.5; for (var k = 0; k < 8; k++) { c.beginPath(); c.moveTo(-72 + k * 20, -32); c.lineTo(-72 + k * 20, 32); c.stroke(); }
      c.fillStyle = '#3d2a19'; rr(c, -90, -44, 12, 88, 4); c.fill(); rr(c, 78, -44, 12, 88, 4); c.fill(); c.restore();
    });
    c.restore();
  }
  function buildTerrain(B) {
    var W = WORLD.w, H = WORLD.h, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    var T = B.theme, rng = mulberry32(4401 + B.stageIdx * 131), i, k, j;
    /* ground base, split warm left and cool right */
    var g = x.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, T.leftA); g.addColorStop(.22, T.leftB); g.addColorStop(.45, '#241d2a'); g.addColorStop(.5, '#1c1726'); g.addColorStop(.55, '#241d2a'); g.addColorStop(.68, T.rightA); g.addColorStop(1, T.rightB);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    var lg = x.createRadialGradient(520, 880, 80, 520, 950, 1150); lg.addColorStop(0, 'rgba(255,196,96,.16)'); lg.addColorStop(1, 'rgba(255,196,96,0)'); x.fillStyle = lg; x.fillRect(0, 0, W, H);
    var rg = x.createRadialGradient(2080, 880, 80, 2080, 950, 1150); rg.addColorStop(0, 'rgba(255,90,110,.15)'); rg.addColorStop(1, 'rgba(255,90,110,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
    /* dirt patches */
    for (i = 0; i < 64; i++) {
      var px = rnd2(rng, 0, W), py = rnd2(rng, 170, H - 60), pr = rnd2(rng, 50, 190);
      x.save(); x.globalAlpha = rnd2(rng, 0.08, 0.18); x.fillStyle = T.dirt; x.beginPath(); x.ellipse(px, py, pr, pr * rnd2(rng, .4, .7), rnd2(rng, 0, 3), 0, TAU); x.fill(); x.restore();
    }
    /* grass tufts and tiny flowers */
    for (i = 0; i < 900; i++) {
      var gx = rnd2(rng, 12, W - 12), gy = rnd2(rng, 120, H - 20), left = gx < W / 2;
      x.strokeStyle = left ? T.grassL : T.grassR; x.globalAlpha = rnd2(rng, .25, .55); x.lineWidth = rnd2(rng, 1.4, 2.6); x.lineCap = 'round';
      for (k = 0; k < 3; k++) { x.beginPath(); x.moveTo(gx + k * 3 - 3, gy); x.lineTo(gx + k * 5 - 6 + rnd2(rng, -3, 3), gy - rnd2(rng, 6, 13)); x.stroke(); }
    }
    x.globalAlpha = 1;
    for (i = 0; i < 150; i++) {
      var fx = rnd2(rng, 40, W - 40), fy = rnd2(rng, 180, H - 40), lf = fx < W / 2;
      x.fillStyle = lf ? T.glow : '#ff9bd0'; x.globalAlpha = rnd2(rng, .25, .55); x.beginPath(); x.arc(fx, fy, rnd2(rng, 1.5, 3.4), 0, TAU); x.fill();
    }
    x.globalAlpha = 1;
    /* water */
    if (B.stage.theme === 'creek') paintCreek(x, B);
    if (B.stage.theme === 'pond') paintPond(x, B);
    /* paths keep the flow readable */
    var b0 = B.playerBase, bP = B.bossPoint, o0 = B.outposts[0], o1 = B.outposts[1], sgn = B.side === 'leon' ? 1 : -1;
    var paths = [
      [b0, { x: b0.x + sgn * 130, y: b0.y - 210 }, { x: o0.x - sgn * 70, y: o0.y + 180 }, o0],
      [o0, { x: (o0.x + o1.x) / 2, y: (o0.y + o1.y) / 2 - 60 }, o1],
      [o1, { x: (o1.x + bP.x) / 2 + sgn * 70, y: (o1.y + bP.y) / 2 + 70 }, bP],
      [b0, { x: (b0.x + bP.x) / 2 - sgn * 60, y: b0.y - 260 }, bP]
    ];
    function strokeTrail(pts, color, width, alpha, dash) {
      x.save(); x.globalAlpha = alpha; x.strokeStyle = color; x.lineWidth = width; x.lineCap = 'round'; x.lineJoin = 'round'; if (dash) x.setLineDash(dash);
      x.beginPath(); x.moveTo(pts[0].x, pts[0].y); for (var n = 1; n < pts.length - 1; n++) { var mx = (pts[n].x + pts[n + 1].x) / 2, my = (pts[n].y + pts[n + 1].y) / 2; x.quadraticCurveTo(pts[n].x, pts[n].y, mx, my); } var last = pts[pts.length - 1]; x.lineTo(last.x, last.y); x.stroke(); x.restore();
    }
    paths.forEach(function (pth) { strokeTrail(pth, 'rgba(14,10,12,.55)', 108, .62); });
    paths.forEach(function (pth) { strokeTrail(pth, T.dirt, 82, .88); });
    paths.forEach(function (pth) { strokeTrail(pth, T.dirtLight, 48, .45); });
    paths.forEach(function (pth) { strokeTrail(pth, 'rgba(255,236,190,.3)', 5, .5, [4, 30]); });
    /* bare rings around outposts */
    B.outposts.forEach(function (op) {
      x.save(); x.globalAlpha = .35; x.fillStyle = T.dirt; x.beginPath(); x.ellipse(op.x, op.y, 158, 132, 0, 0, TAU); x.fill();
      x.globalAlpha = .5; x.strokeStyle = T.dirtLight; x.lineWidth = 5; x.setLineDash([16, 18]); x.beginPath(); x.ellipse(op.x, op.y, 132, 112, 0, 0, TAU); x.stroke(); x.restore();
    });
    /* trailers and trees */
    var leftTint = '#c8c2b7', rightTint = '#b3aab8', leftTrim = '#d6a04a', rightTrim = '#b5544e';
    if (B.stage.theme !== 'pond') {
      for (i = 0; i < 6; i++) {
        var tx = 150 + i * 420 + rnd2(rng, -40, 40), tw = rnd2(rng, 190, 235), lit = rng() > .3;
        if (tx + tw > W - 40) tx = W - 40 - tw;
        paintTrailer(x, tx, rnd2(rng, 42, 70), tw, 82, tx + tw / 2 < W / 2 ? leftTint : rightTint, tx + tw / 2 < W / 2 ? leftTrim : rightTrim, lit);
      }
      for (i = 0; i < 4; i++) {
        var bx2 = 260 + i * 640 + rnd2(rng, -70, 70), bw = rnd2(rng, 180, 220);
        if (B.stage.theme === 'yard' || B.stage.theme === 'fair' || B.stage.theme === 'pines') paintTrailer(x, bx2, H - 124, bw, 76, bx2 + bw / 2 < W / 2 ? leftTint : rightTint, bx2 + bw / 2 < W / 2 ? leftTrim : rightTrim, rng() > .35);
      }
    }
    /* border treeline */
    var treeCount = B.stage.theme === 'pines' ? 20 : 13;
    for (i = 0; i < treeCount; i++) {
      var ax = 80 + i * ((W - 160) / (treeCount - 1)) + rnd2(rng, -38, 38), ay = rnd2(rng, 128, 176), ar = rnd2(rng, 42, 68), al = ax < W / 2;
      if (!(B.stage.theme === 'pond' && Math.abs(ax - W / 2) < 450 && ay > 80)) paintTree(x, ax, ay, ar, al ? '#12281f' : '#251533', al ? '#33653f' : '#5a3470', rnd2(rng, 0, 2));
    }
    for (i = 0; i < 12; i++) {
      var bx3 = 110 + i * 220 + rnd2(rng, -35, 35);
      if (B.stage.theme !== 'pond' || true) {
        var side = bx3 < W / 2;
        if (B.stage.theme === 'pines' || i % 2 === 0) paintTree(x, bx3, H - rnd2(rng, 130, 160), rnd2(rng, 40, 60), side ? '#12281f' : '#251533', side ? '#33653f' : '#5a3470', rnd2(rng, 0, 2));
      }
    }
    for (i = 0; i < 9; i++) {
      var ty = 300 + i * 175 + rnd2(rng, -30, 30);
      paintTree(x, rnd2(rng, 26, 54), ty, rnd2(rng, 42, 58), '#12281f', '#33653f', rnd2(rng, 0, 2));
      paintTree(x, W - rnd2(rng, 26, 54), ty + 50, rnd2(rng, 42, 58), '#251533', '#5a3470', rnd2(rng, 0, 2));
    }
    /* theme landmarks */
    if (B.stage.theme === 'pines') {
      [[210, 420, 88], [2380, 470, 92], [420, 1770, 84], [2180, 1780, 86], [1300, 250, 64], [1240, 1770, 76]].forEach(function (t, idx) { paintTree(x, t[0], t[1], t[2], idx % 2 ? '#251533' : '#12281f', idx % 2 ? '#5a3470' : '#33653f', idx * 1.7); });
    }
    if (B.stage.theme === 'yard') {
      var crateCols = ['#a9783c', '#8d5f2e', '#b88947', '#7c5630'];
      for (i = 0; i < 13; i++) { var cx = rnd2(rng, 100, 460), cy = rnd2(rng, 900, 1700); paintCrate(x, cx, cy, rnd2(rng, 36, 56), pick(crateCols), '#3a2614'); }
      for (i = 0; i < 13; i++) { var cx2 = rnd2(rng, W - 460, W - 100), cy2 = rnd2(rng, 320, 900); paintCrate(x, cx2, cy2, rnd2(rng, 36, 56), pick(crateCols), '#3a2614'); }
      for (i = 0; i < 8; i++) { paintCrate(x, rnd2(rng, 1050, 1500), rnd2(rng, 1290, 1360), rnd2(rng, 30, 42), pick(crateCols), '#3a2614'); }
      for (i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#5c6d7d' : '#87523a'; x.beginPath(); x.arc(rnd2(rng, 140, 420), rnd2(rng, 520, 820), 17, 0, TAU); x.fill(); x.strokeStyle = 'rgba(15,10,12,.7)'; x.lineWidth = 3; x.stroke(); }
      paintTrailer(x, 1010, 42, 290, 90, '#b9b3ad', '#d6a04a', true);
    }
    if (B.stage.theme === 'fair') {
      paintFerris(x, 190, 168, 108, '#ffd27a', '#ffe8a8');
      var tcols = [['#ffd05a', '#fff1c4'], ['#ff6a5c', '#ffe3b0'], ['#35d0c0', '#f6ead0'], ['#b46cff', '#ffe3c2']];
      for (i = 0; i < 6; i++) { var tc = tcols[i % 4]; paintTent(x, 470 + i * 330 + rnd2(rng, -30, 30), rnd2(rng, 126, 162), rnd2(rng, 44, 58), tc[0], tc[1], i * 0.6); }
      paintTent(x, 2380, 180, 82, '#ffd05a', '#fff1c4', 1.1); paintTent(x, 220, 1760, 84, '#ff6a5c', '#ffe3b0', 2.2);
      paintStringLights(x, 60, 210, 900, 210, 42, 13, '#ffe29a'); paintStringLights(x, 1700, 210, 2540, 210, 42, 13, '#ffd0c4');
      paintStringLights(x, 640, 500, 1180, 420, 26, 8, '#ffe29a'); paintStringLights(x, 1420, 430, 2000, 520, 26, 8, '#ffd0c4');
    }
    if (B.stage.theme === 'creek') {
      for (i = 0; i < 26; i++) { var rx = rnd2(rng, 40, W - 40), ry2 = rnd2(rng, 1120, 1410); if (Math.abs(ry2 - 1260) < 85) { x.strokeStyle = '#5a7b4c'; x.lineWidth = 3; x.beginPath(); x.moveTo(rx, ry2); x.lineTo(rx + rnd2(rng, -7, 7), ry2 - rnd2(rng, 14, 26)); x.stroke(); } }
      paintTrailer(x, 1120, 44, 250, 86, '#c2bcb2', '#d6a04a', true);
    }
    if (B.stage.theme === 'pond') {
      paintTrailer(x, 1010, 46, 240, 86, '#b9b3ad', '#d6a04a', true); paintTrailer(x, 1400, 52, 230, 84, '#b3aab8', '#b5544e', true);
      paintTent(x, 300, 520, 56, '#ffd05a', '#fff1c4', .4); paintTent(x, 2300, 520, 56, '#ff6a5c', '#ffe3b0', 1.4);
    }
    /* the crack itself, baked dark; the glow is drawn live */
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeStyle = 'rgba(6,4,12,.8)'; x.lineWidth = 26; x.beginPath(); B.rift.pts.forEach(function (p, n) { if (!n) x.moveTo(p.x, p.y); else x.lineTo(p.x, p.y); }); x.stroke();
    x.strokeStyle = 'rgba(20,16,40,.9)'; x.lineWidth = 12; x.beginPath(); B.rift.pts.forEach(function (p, n) { if (!n) x.moveTo(p.x, p.y); else x.lineTo(p.x, p.y); }); x.stroke();
    B.rift.forks.forEach(function (fp) { x.strokeStyle = 'rgba(8,6,16,.72)'; x.lineWidth = 6; x.beginPath(); fp.forEach(function (p, n) { if (!n) x.moveTo(p.x, p.y); else x.lineTo(p.x, p.y); }); x.stroke(); });
    x.restore();
    /* outer vignette */
    var vg = x.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, 'rgba(6,5,12,.55)'); vg.addColorStop(.14, 'rgba(6,5,12,0)'); vg.addColorStop(.86, 'rgba(6,5,12,0)'); vg.addColorStop(1, 'rgba(6,5,12,.6)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    var eg = x.createLinearGradient(0, 0, W, 0); eg.addColorStop(0, 'rgba(6,5,12,.5)'); eg.addColorStop(.06, 'rgba(6,5,12,0)'); eg.addColorStop(.94, 'rgba(6,5,12,0)'); eg.addColorStop(1, 'rgba(6,5,12,.5)'); x.fillStyle = eg; x.fillRect(0, 0, W, H);
    return c;
  }

  /* ============================================================
     COMBAT
     ============================================================ */
  function sfxThrottle(name, B) { var last = B.sfxAt && B.sfxAt[name] || 0; if (B.time - last > 0.075) { if (!B.sfxAt) B.sfxAt = {}; B.sfxAt[name] = B.time; Sound.sfx(name); } }
  function nearestEnemy(B, x, y, maxR) {
    var best = null, bd = maxR * maxR;
    for (var i = 0; i < B.units.length; i++) { var u = B.units[i]; if (u.dead || u.team !== 'enemy') continue; var d = dist2(x, y, u.x, u.y); if (d < bd) { bd = d; best = u; } }
    return best;
  }
  function addSchism(B, v) { if (B.player.rideTimer > 0) return; B.schism = clamp(B.schism + v, 0, 100); }
  function healPlayer(B, v) { var p = B.player; if (p.dead) return; p.hp = Math.min(p.maxHp, p.hp + v); }

  function dropPickup(B, x, y, type) {
    if (B.pickups.length > 36) B.pickups.shift();
    B.pickups.push({ x: clamp(x + rnd(-16, 16), WORLD.left + 20, WORLD.w - WORLD.right - 20), y: clamp(y + rnd(-12, 12), WORLD.top + 20, WORLD.h - WORLD.bottom - 20), type: type, life: 16, t: rnd(0, 6) });
  }

  function hitEnemy(B, e, dmg, opts) {
    opts = opts || {}; if (!e || e.dead) return 0;
    var crit = !opts.ally && Math.random() < (0.09 + (B.generalId === 'courtney' ? 0.08 : 0));
    var final = Math.max(1, Math.round(dmg * rnd(0.93, 1.07) * (crit ? 1.55 : 1)));
    if (opts.ally && e.isBoss) final = Math.max(1, Math.round(final * 0.06));
    e.hp -= final; e.hitFlash = 0.12; e.lastHitPlayer = B.time;
    if (!opts.ally) {
      B.combo++; B.comboTimer = 2.4; B.comboPop = 0.18; if (B.combo > B.comboMax) B.comboMax = B.combo;
      addSchism(B, 0.32 + (e.kind === 'boss' ? 0.28 : 0));
    }
    var kb = opts.knock || 0;
    if (e.isBoss) kb *= 0.08; else if (e.isGeneral) kb *= 0.3;
    if (kb) { var a = opts.fromX != null ? Math.atan2(e.y - opts.fromY, e.x - opts.fromX) : e.facing + Math.PI; e.kx += Math.cos(a) * kb; e.ky += Math.sin(a) * kb; }
    if (opts.stun) e.stun = Math.max(e.stun, e.isBoss ? Math.min(0.5, opts.stun * 0.38) : opts.stun);
    if (!opts.silent) {
      addFloat(B, e.x, e.y - e.r - 24, final, crit ? '#ffe66a' : (opts.ally ? '#c9efc0' : (opts.floatColor || '#fff4dc')), crit ? 27 : 18, { heavy: crit });
      spark(B, e.x + rnd(-6, 6), e.y - 8 + rnd(-8, 8), crit ? 6 : 3, opts.color || (e.isBoss ? '#ffe0b0' : '#ffe6b0'), 165, 3);
      if (!opts.ally) sfxThrottle('hit', B);
    } else spark(B, e.x, e.y - 6, 2, opts.color || '#cfe6ff', 110, 2.4);
    if (e.kind === 'boss' && !opts.ally) B.hitBossAt = B.time;
    if (e.hp <= 0) {
      if (opts.ally) { if (e.isBoss) e.hp = 1; else killUnit(B, e, false, opts); }
      else killUnit(B, e, true, opts);
    }
    return final;
  }

  function killUnit(B, u, byPlayer, opts) {
    if (u.dead) return;
    u.dead = true; u.hp = 0; u.swing = 0; u.stun = 0;
    var col = u.isBoss ? '#ffd76a' : (u.team === 'ally' ? B.palAlly.main : B.palEnemy.main);
    spark(B, u.x, u.y - 8, u.isBoss ? 30 : (u.kind === 'brute' ? 10 : 5), col, u.isBoss ? 320 : 180, u.isBoss ? 5 : 3.2);
    if (byPlayer && u.team === 'enemy') {
      B.ko++; B.combo++; B.comboTimer = 2.4; if (B.combo > B.comboMax) B.comboMax = B.combo;
      addSchism(B, 2.0); sfxThrottle('ko', B);
      if (u.isBoss) { u.deadTimer = 2.4; bossDown(B, u); }
      else {
        u.deadTimer = 0.55;
        if (Math.random() < 0.1) dropPickup(B, u.x, u.y, B.player.hp < B.player.maxHp * 0.82 ? 'heal' : 'schism');
        else if (Math.random() < 0.06) dropPickup(B, u.x, u.y, 'schism');
      }
    } else if (u.team === 'ally' && u.isGeneral) {
      u.deadTimer = 0.9; allyDown(B, u);
    } else {
      u.deadTimer = u.isBoss ? 1.8 : 0.5;
      if (u.isBoss) bossDown(B, u);
    }
  }

  function bossDown(B, u) {
    var taunt = u.taunts || D.VANGUARD_TAUNTS;
    u.hasFallen = true; u.abilityCd = 999; u.swing = 0;
    shake(B, 16); flashScreen(B, '#ffe6b0', .42);
    ringFX(B, u.x, u.y, 30, 360, .6, '#ffd76a', 16, true); ringFX(B, u.x, u.y, 20, 250, .45, '#fff6e0', 9, false);
    Sound.sfx('boss'); Sound.sfx('boom');
    showBanner(B, u.leader ? 'THE LEADER HAS FALLEN' : 'GENERAL FELLED', (u.name || 'OFFICER').toUpperCase(), u.title || '', 'red', 2.6);
    queueRadio(B, u.name || 'Captain', taunt.down, 3.4);
    healPlayer(B, B.player.maxHp * 0.18); addSchism(B, 16);
    dropPickup(B, u.x - 40, u.y + 10, 'heal'); dropPickup(B, u.x + 40, u.y + 10, 'heal'); dropPickup(B, u.x, u.y - 26, 'schism');
    if (B.outposts) B.outposts.forEach(function (op) { op.pulse = Math.max(op.pulse, 0.01); });
    var aliveBoss = B.bosses.some(function (b) { return !b.dead; });
    if (!aliveBoss && B.phase === 'boss' && !B.winStarted) { B.pendingWinAt = B.time + 0.9; }
  }

  function allyDown(B, u) {
    u.dead = true; u.hp = 0; u.deadTimer = rnd(7, 9.5); u.swing = 0;
    Sound.sfx('hurt'); showToast(B, u.name.toUpperCase() + ' IS DOWN', 'red', 2.0);
    queueRadio(B, u.name, pick(['I am down! Cover the lane!', 'I need a minute. Do not lose the park.', 'That is going to leave a mark.']), 2.8);
    spark(B, u.x, u.y - 8, 12, B.palAlly.main, 200, 3.4);
  }

  function hurtPlayer(B, raw, opts) {
    opts = opts || {}; var p = B.player; if (!p || p.dead || B.state !== 'play') return;
    if (p.invuln > 0 || p.rideTimer > 0 || p.dodgeTime > 0) return;
    if (!opts.pierceGrace && p.hurtGrace > 0) return;
    var armor = clamp((p.gen.armor || 0) + (p.shieldTime > 0 ? 0.55 : 0), 0, 0.72);
    var dmg = Math.max(1, Math.round(raw * (1 - armor) * rnd(0.92, 1.08)));
    p.hp -= dmg; B.damageTaken += dmg; p.hurtGrace = opts.pierceGrace ? 0.1 : 0.26; p.hitFlash = 0.14; p.lastHurt = B.time;
    if (!opts.keepCombo) { B.combo = 0; B.comboTimer = 0; }
    addSchism(B, 0.3);
    if (opts.fromX != null && !opts.noKnock) { var a = Math.atan2(p.y - opts.fromY, p.x - opts.fromX); var kb = (opts.knock || 130) * (p.shieldTime > 0 ? 0.25 : 1); p.kx += Math.cos(a) * kb; p.ky += Math.sin(a) * kb; }
    if (p.hp <= 0) { p.hp = 0; playerDown(B); return; }
    if (opts.boss || dmg > 16) { shake(B, 8); flashScreen(B, '#ff3a24', .26); Sound.sfx('hurt'); addFloat(B, p.x, p.y - 48, '-' + dmg, '#ff7a66', 24, { heavy: true }); }
    else { shake(B, 2.5); sfxThrottle('hurt', B); }
    if (p.hp < p.maxHp * 0.3 && !B.lowWarned) { B.lowWarned = true; allyLine(B, 'low'); showToast(B, 'LOW HEALTH — GRAB A GREEN ORB', 'red', 2.2); }
  }

  function playerDown(B) {
    var p = B.player; if (p.dead) return; p.dead = true; p.hp = 0; p.rideTimer = 0;
    B.state = 'lost'; B.endTimer = 1.35; B.resultShown = false; Sound.stopMusic(); Sound.sfx('defeat');
    shake(B, 14); flashScreen(B, '#ff2a1a', .45); spark(B, p.x, p.y - 10, 26, B.palAlly.main, 280, 4.5);
    ringFX(B, p.x, p.y, 20, 260, .55, '#ff5a4e', 12, true);
    $('combo').classList.remove('on');
  }

  /* ---------- player attack ---------- */
  function meleeSweep(B, x, y, facing, reach, half, dmg, opts) {
    opts = opts || {}; var n = 0;
    for (var i = 0; i < B.units.length; i++) {
      var e = B.units[i]; if (e.dead || e.team !== 'enemy') continue;
      var dx = e.x - x, dy = e.y - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > reach + e.r * 1.1) continue;
      if (d > 28 && Math.abs(angDiff(Math.atan2(dy, dx), facing)) > half + (e.r / Math.max(d, 40)) * 0.9) continue;
      hitEnemy(B, e, dmg, { fromX: x, fromY: y, knock: opts.knock || 120, stun: opts.stun || 0.08, color: opts.color }); n++;
    }
    return n;
  }
  function dealAoE(B, x, y, radius, dmg, opts) {
    opts = opts || {}; var n = 0;
    for (var i = 0; i < B.units.length; i++) {
      var e = B.units[i]; if (e.dead || e.team !== 'enemy') continue;
      if (dist2(x, y, e.x, e.y) > Math.pow(radius + e.r * 0.6, 2)) continue;
      hitEnemy(B, e, dmg, { fromX: x, fromY: y, knock: opts.knock || 260, stun: opts.stun || 0.2, color: opts.color, silent: opts.silent }); n++;
    }
    return n;
  }
  function firePlayerBullet(B, x, y, angle, speed, dmg, opts) {
    opts = opts || {};
    B.projectiles.push({ team: 'ally', byPlayer: true, x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: opts.life || 0.82, dmg: dmg, pierce: opts.pierce || 0, pierceLeft: opts.pierce || 0, r: opts.big ? 10 : 7, color: opts.color || '#ffe08a', big: !!opts.big, star: true, hit: new Set(), angle: angle });
  }
  function playerAttack(B) {
    var p = B.player, g = p.gen; if (B.state !== 'play' || p.dead || p.rideTimer > 0 || p.dodgeTime > 0 || p.dashTime > 0) return;
    if (p.attackCd > 0) return;
    var mv = getMove(), tgt = nearestEnemy(B, p.x, p.y, g.style === 'ranged' ? 560 : 330);
    if (tgt && (mv.m < 0.3 || dist(p.x, p.y, tgt.x, tgt.y) < (g.style === 'ranged' ? 560 : 215))) p.facing = Math.atan2(tgt.y - p.y, tgt.x - p.x);
    else if (mv.m > 0.2) p.facing = Math.atan2(mv.y, mv.x);
    var step = p.comboStep % g.combo.length, c = g.combo[step]; p.comboStep++;
    p.attackCd = (g.attackCd || 0.36) * (c.cdMul || 1); p.comboTimer = 0.95; p.swing = 0.24; p.swingDur = 0.24; p.swingReach = (c.reach || 180) * (g.reachMul || 1); p.swingHalf = c.half || 1.2; p.swingStep = step; p.swingSign = step % 2 ? -1 : 1;
    var col = B.palAlly.glow, fin = step === g.combo.length - 1;
    if (g.style === 'ranged') {
      var n = c.shots || 1;
      for (var i = 0; i < n; i++) {
        var a = p.facing + (n > 1 ? (i - (n - 1) / 2) * (c.spread || 0.3) : rnd(-0.025, 0.025));
        firePlayerBullet(B, p.x + Math.cos(p.facing) * 26, p.y + Math.sin(p.facing) * 26 - 8, a, 980 + rnd(-25, 25), p.atk * c.dmg, { pierce: c.pierce || 0, color: '#ffe08a', big: fin });
      }
      slashFX(B, p.x + Math.cos(p.facing) * 20, p.y + Math.sin(p.facing) * 20 - 8, p.facing, fin ? 96 : 66, 0.28, col, 0.13, fin ? 9 : 5, 'star');
      Sound.sfx('swing'); if (fin) { shake(B, 3); Sound.sfx('swingBig'); }
    } else {
      meleeSweep(B, p.x, p.y, p.facing, p.swingReach, p.swingHalf, p.atk * c.dmg, { knock: c.knock || 120, stun: c.stun || 0.08, color: col });
      slashFX(B, p.x, p.y - 4, p.facing, p.swingReach * 0.95, p.swingHalf * 0.95, col, fin ? 0.3 : 0.2, fin ? 17 : 10, fin ? 'heavy' : 'melee');
      if (fin) { Sound.sfx('swingBig'); shake(B, 4); } else Sound.sfx('swing');
    }
    if (c.lunge) { p.x += Math.cos(p.facing) * c.lunge; p.y += Math.sin(p.facing) * c.lunge; clampPos(B, p); }
    if (fin) dustPuff(B, p.x + Math.cos(p.facing) * 34, p.y + Math.sin(p.facing) * 34 + 8, 4, 'rgba(225,210,185,.32)');
  }

  /* ---------- dodge + dash ---------- */
  function tryDodge() {
    var B = G.battle; if (!B || B.state !== 'play') return; var p = B.player;
    if (p.dead || p.rideTimer > 0 || p.dodgeCd > 0 || p.dashTime > 0 || p.dodgeTime > 0) return;
    var mv = getMove(), a = mv.m > 0.15 ? Math.atan2(mv.y, mv.x) : p.facing;
    p.dodgeCd = 1.15; p.dodgeTime = 0.2; p.dodgeAngle = a; p.invuln = Math.max(p.invuln, 0.32); p.facing = a;
    p.dodgeVX = Math.cos(a) * 820; p.dodgeVY = Math.sin(a) * 820; p.comboStep = 0; p.attackCd = 0;
    p.afterimages.push({ x: p.x, y: p.y, t: 0, life: 0.3, facing: p.facing });
    Sound.sfx('dodge'); dustPuff(B, p.x, p.y + 10, 4, 'rgba(220,215,235,.32)');
  }
  function startDashAttack(B, angle, len, dur, opts) {
    var p = B.player; p.dashTime = dur; p.dashDur = dur; p.dashVX = Math.cos(angle) * len / dur; p.dashVY = Math.sin(angle) * len / dur; p.dashAngle = angle; p.dashOpts = opts; p.dashHit = new Set(); p.facing = angle; p.invuln = Math.max(p.invuln, dur + 0.1); p.attackCd = Math.max(p.attackCd, dur + 0.06);
  }

  /* ---------- skills ---------- */
  function spawnFriendlyBlast(B, x, y, delay, radius, dmg, opts) {
    opts = opts || {}; B.telegraphs.push({ team: 'ally', x: x, y: y, r: radius, t: 0, delay: delay, kind: opts.kind || 'blast', dmg: dmg, knock: opts.knock || 280, stun: opts.stun || 0.5, color: opts.color || '#ffd76a', done: false });
  }
  var SKILL_FN = {
    spin: function (B, p) { var col = B.palAlly.glow; dealAoE(B, p.x, p.y, 210, p.atk * 1.9, { knock: 430, stun: 0.4, color: col }); slashFX(B, p.x, p.y - 4, p.facing, 214, Math.PI, col, 0.3, 15, 'heavy'); ringFX(B, p.x, p.y, 30, 214, 0.34, col, 10, false); shake(B, 5); },
    slam: function (B, p) { var tx = clamp(p.x + Math.cos(p.facing) * 172, WORLD.left + 20, WORLD.w - WORLD.right - 20), ty = clamp(p.y + Math.sin(p.facing) * 172, WORLD.top + 20, WORLD.h - WORLD.bottom - 20), col = B.palAlly.glow; ringFX(B, tx, ty, 24, 245, 0.48, col, 16, true); ringFX(B, tx, ty, 10, 180, 0.36, '#fff6e0', 8, false); slashFX(B, tx, ty - 4, p.facing, 170, 1.5, col, 0.28, 20, 'heavy'); dealAoE(B, tx, ty, 242, p.atk * 3.0, { knock: 560, stun: 1.2, color: col }); dustPuff(B, tx, ty, 14, 'rgba(240,210,150,.45)'); shake(B, 9); flashScreen(B, col, 0.16); },
    supply: function (B, p) {
      var cands = []; for (var i = 0; i < B.units.length; i++) { var e = B.units[i]; if (!e.dead && e.team === 'enemy' && dist2(p.x, p.y, e.x, e.y) < 520 * 520) cands.push(e); }
      cands.sort(function (a, b) { return dist2(p.x, p.y, a.x, a.y) - dist2(p.x, p.y, b.x, b.y); });
      for (var k = 0; k < 4; k++) {
        var tx, ty; if (cands.length) { var t = cands[Math.min(cands.length - 1, k * 2)] || pick(cands); tx = t.x + rnd(-24, 24); ty = t.y + rnd(-20, 20); } else { var a = p.facing + (k - 1.5) * 0.36; tx = p.x + Math.cos(a) * rnd(130, 270); ty = p.y + Math.sin(a) * rnd(130, 270); }
        tx = clamp(tx, WORLD.left + 20, WORLD.w - WORLD.right - 20); ty = clamp(ty, WORLD.top + 20, WORLD.h - WORLD.bottom - 20);
        spawnFriendlyBlast(B, tx, ty, 0.42 + k * 0.07, 116, p.atk * 2.2, { kind: 'crate', knock: 300, stun: 0.7, color: '#7fe3c4' });
      }
      healPlayer(B, p.maxHp * 0.14); addSchism(B, 12); addFloat(B, p.x, p.y - 56, '+14% HP', '#9ff0b5', 19, { heavy: true });
      ringFX(B, p.x, p.y, 20, 160, 0.4, '#7fe3c4', 7, false); Sound.sfx('heal');
    },
    hook: function (B, p) { var col = B.palAlly.alt; startDashAttack(B, p.facing, 300, 0.28, { dmg: p.atk * 2.1, knock: 440, stun: 0.45, color: col, width: 46, endR: 130 }); slashFX(B, p.x, p.y - 4, p.facing, 180, 0.36, col, 0.24, 12, 'melee'); },
    fan: function (B, p) { for (var i = 0; i < 9; i++) { var a = p.facing + (i - 4) * 0.16; firePlayerBullet(B, p.x + Math.cos(p.facing) * 24, p.y + Math.sin(p.facing) * 24 - 8, a, 960 + rnd(-30, 30), p.atk * 1.25, { pierce: 2, color: '#ffe08a', big: i % 2 === 0 }); } slashFX(B, p.x + Math.cos(p.facing) * 18, p.y + Math.sin(p.facing) * 18 - 8, p.facing, 110, 0.7, '#ffe08a', 0.2, 12, 'star'); shake(B, 3); },
    barrage: function (B, p) {
      var cands = []; for (var i = 0; i < B.units.length; i++) { var e = B.units[i]; if (!e.dead && e.team === 'enemy' && dist2(p.x, p.y, e.x, e.y) < 640 * 640) cands.push(e); }
      cands.sort(function (a, b) { return dist2(p.x, p.y, a.x, a.y) - dist2(p.x, p.y, b.x, b.y); });
      var used = 0;
      for (var k = 0; k < 6; k++) {
        var tx, ty; if (k < cands.length && k < 3) { tx = cands[k].x + rnd(-34, 34); ty = cands[k].y + rnd(-28, 28); used++; } else { var a = p.facing + (k - 2.5) * 0.3; var d = 190 + (k % 3) * 115; tx = p.x + Math.cos(a) * d + rnd(-30, 30); ty = p.y + Math.sin(a) * d + rnd(-30, 30); }
        tx = clamp(tx, WORLD.left + 20, WORLD.w - WORLD.right - 20); ty = clamp(ty, WORLD.top + 20, WORLD.h - WORLD.bottom - 20);
        spawnFriendlyBlast(B, tx, ty, 0.52 + k * 0.06, 110, p.atk * 2.5, { kind: 'blast', knock: 320, stun: 0.6, color: '#ffd76a' });
      }
      Sound.sfx('swingBig');
    },
    roar: function (B, p) { var col = '#ffe0c2'; dealAoE(B, p.x, p.y, 308, p.atk * 2.3, { knock: 680, stun: 1.0, color: col }); slashFX(B, p.x, p.y - 4, p.facing, 310, Math.PI, col, 0.34, 22, 'heavy'); ringFX(B, p.x, p.y, 40, 330, 0.45, '#ff9a6a', 14, false); dustPuff(B, p.x, p.y, 14, 'rgba(255,200,160,.4)'); shake(B, 10); },
    rabbit: function (B, p) {
      var tx = clamp(p.x + Math.cos(p.facing) * 168, WORLD.left + 40, WORLD.w - WORLD.right - 40), ty = clamp(p.y + Math.sin(p.facing) * 168, WORLD.top + 40, WORLD.h - WORLD.bottom - 40);
      spawnFriendlyBlast(B, tx, ty, 0.18, 306, p.atk * 3.5, { kind: 'rabbit', knock: 640, stun: 1.6, color: '#fff1dc' });
      addEffect(B, { type: 'rabbit', x: tx, y: ty, t: 0, life: 0.85, maxLife: 0.85, color: '#fff1dc' });
      ringFX(B, tx, ty, 20, 330, 0.55, '#ffe8d2', 16, true); shake(B, 12); flashScreen(B, '#fff1dc', 0.24);
    },
    shield: function (B, p) { p.shieldTime = 4.2; dealAoE(B, p.x, p.y, 198, p.atk * 1.3, { knock: 470, stun: 0.28, color: '#8fd6c7' }); ringFX(B, p.x, p.y, 30, 210, 0.45, '#8fd6c7', 13, true); ringFX(B, p.x, p.y, 10, 150, 0.34, '#e6fff8', 7, false); addFloat(B, p.x, p.y - 58, 'TAILGATE UP', '#9ff3ee', 19, { heavy: true }); shake(B, 5); },
    charge: function (B, p) { startDashAttack(B, p.facing, 350, 0.26, { dmg: p.atk * 2.7, knock: 700, stun: 0.85, color: '#ffd0a0', width: 60, endR: 170 }); shake(B, 6); Sound.sfx('swingBig'); },
    triage: function (B, p) { healPlayer(B, p.maxHp * 0.28); ringFX(B, p.x, p.y, 24, 228, 0.48, '#9ff0b5', 12, true); dealAoE(B, p.x, p.y, 224, p.atk * 1.3, { knock: 290, stun: 0.35, color: '#9ff0b5' }); addFloat(B, p.x, p.y - 56, '+28% HP', '#a8ffc0', 21, { heavy: true }); spark(B, p.x, p.y - 10, 14, '#a8ffc0', 140, 4); Sound.sfx('heal'); },
    codeRed: function (B, p) { var col = '#ff9dba'; dealAoE(B, p.x, p.y, 292, p.atk * 2.3, { knock: 450, stun: 1.15, color: col }); healPlayer(B, p.maxHp * 0.1); ringFX(B, p.x, p.y, 30, 304, 0.5, col, 15, true); ringFX(B, p.x, p.y, 10, 210, 0.38, '#fff0f6', 8, false); addFloat(B, p.x, p.y - 56, 'CODE RED', '#ffc2d4', 19, { heavy: true }); shake(B, 8); flashScreen(B, col, 0.14); }
  };
  function useSkill(n) {
    var B = G.battle; if (!B || B.state !== 'play') return; var p = B.player, s = n === 1 ? p.gen.skill1 : p.gen.skill2; if (!s || p.dead || p.rideTimer > 0 || p.dodgeTime > 0 || p.dashTime > 0) return;
    if ((n === 1 ? p.cd1 : p.cd2) > 0) { Sound.sfx('deny'); return; }
    var tgt = nearestEnemy(B, p.x, p.y, 520); if (tgt) p.facing = Math.atan2(tgt.y - p.y, tgt.x - p.x);
    if (n === 1) p.cd1 = s.cd; else p.cd2 = s.cd;
    p.comboStep = 0; p.attackCd = Math.max(p.attackCd, 0.2); p.swing = 0.26; p.swingDur = 0.26; p.swingStep = 0;
    (SKILL_FN[s.id] || SKILL_FN.spin)(B, p, s);
    Sound.sfx(s.id === 'rabbit' ? 'rabbit' : (s.id === 'slam' || s.id === 'barrage' || s.id === 'codeRed' || s.id === 'supply' || s.id === 'roar') ? 'bigSkill' : 'skill');
    buzz(18);
  }

  /* ---------- RIDE THE SCHISM ---------- */
  function startRide() {
    var B = G.battle; if (!B || B.state !== 'play') return; var p = B.player;
    if (p.dead || p.rideTimer > 0) return;
    if (B.schism < 100) { Sound.sfx('deny'); showToast(B, 'SCHISM NOT FULL YET', 'red', 1.1); return; }
    p.rideTimer = D.RIDE_TIME; p.ridePulse = 0.05; p.rideShock = 0.5; p.invuln = D.RIDE_TIME + 0.7; p.hurtGrace = 0.7; p.comboStep = 0; p.attackCd = 0; p.dodgeTime = 0; p.dashTime = 0; p.kx = 0; p.ky = 0; B.schism = 100;
    Sound.sfx('ride'); flashScreen(B, '#bff6ff', 0.45); shake(B, 14);
    ringFX(B, p.x, p.y, 30, 340, 0.55, '#8ff3ff', 17, true); ringFX(B, p.x, p.y, 10, 225, 0.4, '#ffe08a', 10, false);
    showBanner(B, 'THE PARK SPLITS', 'RIDE THE SCHISM', p.gen.schism.name + ' · 8 SECONDS', 'schism', 2.5);
    allyLine(B, 'ride'); dustPuff(B, p.x, p.y, 14, 'rgba(160,236,255,.42)'); buzz(40);
  }

  /* ============================================================
     BATTLE UPDATE
     ============================================================ */
  function updatePlayer(B, dt) {
    var p = B.player, g = p.gen; if (p.dead) return;
    var mv = B.state === 'play' ? getMove() : { x: 0, y: 0, m: 0 };
    p.attackCd = Math.max(0, p.attackCd - dt); p.dodgeCd = Math.max(0, p.dodgeCd - dt); p.cd1 = Math.max(0, p.cd1 - dt); p.cd2 = Math.max(0, p.cd2 - dt);
    p.shieldTime = Math.max(0, p.shieldTime - dt); p.invuln = Math.max(0, p.invuln - dt); p.hurtGrace = Math.max(0, p.hurtGrace - dt);
    p.swing = Math.max(0, p.swing - dt); p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (p.comboTimer > 0) { p.comboTimer -= dt; if (p.comboTimer <= 0) p.comboStep = 0; }
    for (var ai = p.afterimages.length - 1; ai >= 0; ai--) { p.afterimages[ai].t += dt; if (p.afterimages[ai].t >= p.afterimages[ai].life) p.afterimages.splice(ai, 1); }
    if (g.regen && p.hp > 0 && p.hp < p.maxHp && B.time - p.lastHurt > 3.4) p.hp = Math.min(p.maxHp, p.hp + g.regen * dt);
    p.x += p.kx * dt; p.y += p.ky * dt; var kd = Math.exp(-7 * dt); p.kx *= kd; p.ky *= kd;

    /* ----- RIDING THE SCHISM ----- */
    if (p.rideTimer > 0) {
      p.rideTimer -= dt; p.swing = 0; p.moving = mv.m > 0.1;
      p.x += mv.x * p.speed * 1.86 * dt; p.y += mv.y * p.speed * 1.86 * dt;
      if (mv.m > 0.12) p.facing = Math.atan2(mv.y, mv.x);
      clampPos(B, p);
      B.schism = clamp(100 * Math.max(0, p.rideTimer) / D.RIDE_TIME, 0, 100);
      p.rideTrailT -= dt; if (p.rideTrailT <= 0) { p.rideTrailT = 0.035; trailFX(B, p.x, p.y + 10, 0.55, '#8ff3ff', rnd(24, 38)); if (Math.random() < 0.6) spark(B, p.x + rnd(-22, 22), p.y + rnd(-10, 16), 1, pick(['#8ff3ff', '#ffe08a', '#ffffff']), 100, 2.6); }
      if (p.afterimages.length < 14) p.afterimages.push({ x: p.x, y: p.y, t: 0, life: 0.22, facing: p.facing });
      if (mv.m > 0.1) p.runPhase += dt * 14;
      p.ridePulse -= dt;
      if (p.ridePulse <= 0) { p.ridePulse = 0.24; dealAoE(B, p.x, p.y, 156, p.atk * 0.6, { knock: 430, stun: 0.16, color: '#9ff3ff' }); ringFX(B, p.x, p.y, 40, 154, 0.28, '#8ff3ff', 5, false); }
      p.rideShock -= dt;
      if (p.rideShock <= 0) {
        p.rideShock = 1.22; dealAoE(B, p.x, p.y, 240, p.atk * 1.15, { knock: 580, stun: 0.32, color: '#ffe08a' });
        ringFX(B, p.x, p.y, 40, 242, 0.4, '#bfefff', 11, true); ringFX(B, p.x, p.y, 20, 164, 0.3, '#ffe08a', 6, false); spark(B, p.x, p.y - 4, 16, '#bff6ff', 290, 3.6);
        shake(B, 6); Sound.sfx('ridePulse'); flashScreen(B, '#bff6ff', 0.12);
      }
      if (p.rideTimer <= 0) {
        p.rideTimer = 0; B.schism = 0; p.invuln = Math.max(p.invuln, 0.34);
        dealAoE(B, p.x, p.y, 310, p.atk * 2.7, { knock: 700, stun: 0.95, color: '#ffe08a' });
        ringFX(B, p.x, p.y, 30, 322, 0.55, '#fff3c4', 19, true); ringFX(B, p.x, p.y, 10, 224, 0.4, '#8ff3ff', 10, false);
        dustPuff(B, p.x, p.y, 18, 'rgba(190,240,255,.45)'); shake(B, 16); flashScreen(B, '#fff1c2', 0.34);
        addFloat(B, p.x, p.y - 62, 'FAULT LINE', '#fff3c4', 26, { heavy: true, life: 1.2 }); Sound.sfx('boom');
      }
      return;
    }

    /* ----- dodge ----- */
    if (p.dodgeTime > 0) { p.dodgeTime -= dt; p.x += p.dodgeVX * dt; p.y += p.dodgeVY * dt; clampPos(B, p); p.moving = true; p.runPhase += dt * 8; return; }

    /* ----- dash attack ----- */
    if (p.dashTime > 0) {
      var o = p.dashOpts; p.dashTime -= dt; p.x += p.dashVX * dt; p.y += p.dashVY * dt; clampPos(B, p); p.moving = true; p.runPhase += dt * 16;
      trailFX(B, p.x, p.y + 6, 0.26, o.color || '#ffe08a', o.width || 40);
      if (p.afterimages.length < 14) p.afterimages.push({ x: p.x, y: p.y, t: 0, life: 0.2, facing: p.facing });
      for (var di = 0; di < B.units.length; di++) {
        var de = B.units[di]; if (de.dead || de.team !== 'enemy' || p.dashHit.has(de)) continue;
        if (dist(p.x, p.y, de.x, de.y) < 68 + de.r) { p.dashHit.add(de); hitEnemy(B, de, o.dmg, { fromX: p.x - Math.cos(p.dashAngle) * 30, fromY: p.y - Math.sin(p.dashAngle) * 30, knock: o.knock, stun: o.stun, color: o.color }); }
      }
      if (p.dashTime <= 0) {
        if (o.endR) { dealAoE(B, p.x, p.y, o.endR, p.atk * 0.85, { knock: o.knock * 0.7, stun: 0.35, color: o.color }); ringFX(B, p.x, p.y, 24, o.endR + 10, 0.36, o.color, 10, true); shake(B, 5); }
        p.dashOpts = null; p.dashHit = null;
      }
      return;
    }

    /* ----- normal movement ----- */
    var slow = p.swing > 0 ? 0.68 : 1, sp = p.speed * slow;
    p.x += mv.x * sp * dt; p.y += mv.y * sp * dt;
    if (mv.m > 0.12 && p.swing <= 0) p.facing = Math.atan2(mv.y, mv.x);
    clampPos(B, p);
    p.moving = mv.m > 0.1; if (p.moving) p.runPhase += dt * (9 + 6 * mv.m);
    if (mv.m > 0.1) { p.stepT -= dt; if (p.stepT <= 0) { p.stepT = 0.18; dustPuff(B, p.x - mv.x * 12, p.y + 10, 1, 'rgba(225,215,195,.26)'); } }
    if ((input.atkHeld || keys['KeyJ'] || keys['Space']) && p.attackCd <= 0) playerAttack(B);
  }

  function updateSpawns(B, dt) {
    B.spawnT -= dt; if (B.spawnT > 0) return; B.spawnT = 0.34;
    var eTarget = B.stage.spawnTarget - (B.phase === 'boss' || B.phase === 'bossIntro' ? 16 : 0);
    var ec = countTeam(B, 'enemy', false), i;
    if (ec < eTarget) { var ne = Math.min(2, eTarget - ec); for (i = 0; i < ne; i++) spawnRandomGrunt(B, 'enemy', randomEnemyKind(B)); }
    if (B.phase !== 'bossIntro') {
      var aTarget = B.stage.allyTarget + B.captured * 3;
      var ac = countTeam(B, 'ally', false);
      if (ac < aTarget) { var na = Math.min(2, aTarget - ac); for (i = 0; i < na; i++) spawnRandomGrunt(B, 'ally', Math.random() < 0.14 ? 'archer' : 'grunt'); }
    }
  }

  function updateOutposts(B, dt) {
    var p = B.player; if (p.dead) return;
    for (var oi = 0; oi < B.outposts.length; oi++) {
      var op = B.outposts[oi], i; if (op.owner === 'ally') { if (op.pulse > 0) op.pulse -= dt; continue; }
      var foes = 0, allies = 0, rr2 = (op.r + 6) * (op.r + 6);
      for (i = 0; i < B.units.length; i++) {
        var u = B.units[i]; if (u.dead) continue; if (dist2(u.x, u.y, op.x, op.y) > rr2) continue;
        if (u.team === 'enemy' && !u.isBoss) foes++; else if (u.team === 'ally' && !u.isGeneral) allies++;
      }
      var inP = dist2(p.x, p.y, op.x, op.y) < (op.r - 4) * (op.r - 4), rate = 0;
      op.contested = inP;
      if (inP) rate = (foes <= 1 ? 1 / 2.8 : 1 / 8.5) * (p.rideTimer > 0 ? 1.5 : 1);
      else if (allies > 0 && foes === 0) rate = 1 / 9;
      if (rate > 0) { op.progress = Math.min(1, op.progress + rate * dt); if (rate > 0.2 && Math.random() < dt * 8) spark(B, op.x + rnd(-60, 60), op.y + rnd(-40, 40), 1, B.palAlly.main, 60, 2.4); }
      else if (op.progress > 0) op.progress = Math.max(0, op.progress - 0.02 * dt);
      if (op.progress >= 1) captureOutpost(B, op);
    }
  }

  function captureOutpost(B, op) {
    op.owner = 'ally'; op.progress = 1; op.pulse = 1.2; B.captured++;
    var col = B.palAlly.main; ringFX(B, op.x, op.y, op.r + 20, op.r + 170, 0.6, col, 17, true); ringFX(B, op.x, op.y, 20, op.r + 70, 0.45, '#fff3d6', 8, false);
    spark(B, op.x, op.y, 26, col, 300, 4.2); shake(B, 7); flashScreen(B, col, 0.16); Sound.sfx('capture');
    healPlayer(B, B.player.maxHp * 0.2); addSchism(B, 24);
    showBanner(B, 'OUTPOST TAKEN', op.name.toUpperCase(), '+20% HEALTH · +24 SCHISM', '', 2.0);
    allyLine(B, 'capture');
    for (var k = 0; k < 5; k++) { var a = rnd(0, TAU), r = rnd(40, 120); var u = spawnUnit(B, 'grunt', 'ally', op.x + Math.cos(a) * r, op.y + Math.sin(a) * r); clampPos(B, u); }
  }

  function checkPhase(B, dt) {
    if (B.phase === 'rout' && B.ko >= B.stage.koGoal && B.captured >= B.outpostsReq && !B.bossSpawned) {
      B.phase = 'bossIntro'; B.bossIntroTimer = 1.55;
      showBanner(B, 'THE PARK HOLDS ITS BREATH', 'THE OTHER SIDE IS COMING', B.stage.bossSet === 'leader' ? 'The enemy leader steps onto the field.' : 'An enemy general enters the field.', 'red', 2.1);
      flashScreen(B, '#ffb27a', 0.16); Sound.sfx('telegraph');
    }
    if (B.phase === 'bossIntro') { B.bossIntroTimer -= dt; if (B.bossIntroTimer <= 0) { B.phase = 'boss'; B.bossSpawned = true; spawnBosses(B); } }
  }

  function spawnBosses(B) {
    var list = bossesFor(B.stageIdx, B.side); B.bosses = [];
    list.forEach(function (bd, idx) {
      var x = B.bossPoint.x + (list.length > 1 ? (idx === 0 ? -96 : 96) : 0), y = B.bossPoint.y + (list.length > 1 ? 36 : 0);
      var gen = null, name, title, look, isVanguard = false;
      if (bd.vanguard) { var v = D.VANGUARDS[bd.side]; name = v.name; title = v.title; look = v.look; isVanguard = true; }
      else { gen = D.GENERALS[bd.gen]; name = gen.name; title = gen.title; look = gen.look; }
      var u = spawnUnit(B, 'boss', 'enemy', x, y, { isBoss: true, gen: gen, generalId: gen ? gen.id : null, genId: gen ? gen.id : null, name: name, title: title, look: look, isVanguard: isVanguard, r: 31, speed: 132 + B.stageIdx * 8, atkBase: 1.3, atkRange: 118, facing: Math.PI / 2 });
      u.maxHp = u.hp = Math.round(B.stage.bossHp * B.diff.ehp);
      u.dmg = (B.stage.bossDmg || 1) * B.diff.edmg * (gen ? 1 : 0.86);
      u.abilityCd = rnd(1.9, 2.8); u.phase = 1; u.invuln = 0.7; u.bossIndex = idx; u.taunts = gen ? D.TAUNTS[gen.id] : D.VANGUARD_TAUNTS; u.skillColor = gen ? D.BOSS_SKILL_COLORS[gen.id] : '#ffb37a'; u.deadTimer = 0; u.leader = !!bd.leader;
      B.bosses.push(u);
      ringFX(B, u.x, u.y, 20, 250, 0.55, u.skillColor, 13, true); spark(B, u.x, u.y, 22, u.skillColor, 280, 4.2); dustPuff(B, u.x, u.y, 12, 'rgba(255,190,160,.35)');
    });
    Sound.sfx('boss'); shake(B, 12); flashScreen(B, '#ff8a6a', 0.28);
    var names = list.map(function (bd) { return bd.vanguard ? 'VANGUARD CAPTAIN' : D.GENERALS[bd.gen].name.toUpperCase(); });
    showBanner(B, list.length > 1 ? 'TWO GENERALS ENTER' : 'GENERAL ON THE FIELD', names.join('  &  '), list.length > 1 ? 'Defeat both enemy generals.' : 'Defeat ' + (list[0].vanguard ? 'the vanguard captain.' : 'General ' + D.GENERALS[first.gen].name + '.'), 'red', 2.9);
    var first = list[0], firstGen = first.gen;
    queueRadio(B, firstGen ? D.GENERALS[firstGen].name : D.VANGUARDS[first.side].name, (firstGen ? D.TAUNTS[firstGen] : D.VANGUARD_TAUNTS).spawn, 3.6);
    buildBossPanel(B);
  }

  function buildBossPanel(B) {
    var panel = $('bossPanel'); panel.innerHTML = ''; panel.classList.remove('hidden');
    B.bosses.forEach(function (u) {
      var row = document.createElement('div'); row.className = 'boss-row';
      row.innerHTML = '<div class="boss-top"><b>' + esc(u.name.toUpperCase()) + '</b><span>' + esc(u.title) + '</span><em>PHASE I</em></div><div class="boss-track"><i></i></div>';
      panel.appendChild(row); u._row = row; u._fill = row.querySelector('.boss-track i'); u._state = row.querySelector('em');
    });
  }

  /* ---------- projectiles ---------- */
  function fireProjectile(B, team, x, y, angle, speed, dmg, opts) {
    opts = opts || {};
    B.projectiles.push({ team: team, byPlayer: false, x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: opts.life || 0.95, dmg: dmg, pierce: opts.pierce || 0, pierceLeft: opts.pierce || 0, r: opts.r || 8, color: opts.color || (team === 'ally' ? '#ffe08a' : '#ff7a5c'), big: !!opts.big, star: !!opts.star, hit: new Set(), angle: angle });
  }
  function updateProjectiles(B, dt) {
    var p = B.player, i, j;
    for (i = B.projectiles.length - 1; i >= 0; i--) {
      var pr = B.projectiles[i]; pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
      if (pr.life <= 0 || pr.x < 20 || pr.x > WORLD.w - 20 || pr.y < 20 || pr.y > WORLD.h - 20) { B.projectiles.splice(i, 1); continue; }
      if (pr.team === 'ally') {
        var gone = false;
        for (j = 0; j < B.units.length; j++) {
          var e = B.units[j]; if (e.dead || e.team !== 'enemy' || pr.hit.has(e)) continue;
          var rr2 = e.r + pr.r; if (dist2(pr.x, pr.y, e.x, e.y - 6) > rr2 * rr2) continue;
          pr.hit.add(e);
          hitEnemy(B, e, pr.dmg, { ally: !pr.byPlayer, fromX: pr.x - pr.vx * 0.025, fromY: pr.y - pr.vy * 0.025, knock: pr.big ? 270 : 105, stun: pr.big ? 0.25 : 0.04, color: pr.color });
          spark(B, e.x, e.y - 8, 4, pr.color, 190, 3.2);
          if (pr.pierceLeft > 0) pr.pierceLeft--; else { gone = true; break; }
        }
        if (gone) B.projectiles.splice(i, 1);
      } else {
        if (!p.dead && p.invuln <= 0 && p.rideTimer <= 0 && p.dodgeTime <= 0) {
          var rp = p.r * 0.8 + pr.r; if (dist2(pr.x, pr.y, p.x, p.y - 6) < rp * rp) { hurtPlayer(B, pr.dmg, { fromX: pr.x - pr.vx * 0.03, fromY: pr.y - pr.vy * 0.03, knock: 100 }); B.projectiles.splice(i, 1); }
        }
      }
    }
  }
  function updatePickups(B, dt) {
    var p = B.player;
    for (var i = B.pickups.length - 1; i >= 0; i--) {
      var pk = B.pickups[i]; pk.life -= dt; pk.t += dt;
      var dx = p.x - pk.x, dy = p.y - 10 - pk.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (!p.dead && d < 210) { var pull = Math.min(1, (210 - d) / 90 + 0.35); pk.x += dx / d * 330 * pull * dt; pk.y += dy / d * 330 * pull * dt; }
      d = dist(p.x, p.y - 10, pk.x, pk.y);
      if (!p.dead && d < 42) {
        if (pk.type === 'heal') { if (p.hp < p.maxHp * 0.98) { healPlayer(B, p.maxHp * 0.16); addFloat(B, p.x, p.y - 56, '+16% HP', '#9ff0b5', 19, { heavy: true }); Sound.sfx('heal'); } else { addSchism(B, 8); addFloat(B, p.x, p.y - 56, '+8 SCHISM', '#9ff3ff', 18, { heavy: true }); Sound.sfx('pickup'); } }
        else { addSchism(B, 20); addFloat(B, p.x, p.y - 56, '+20 SCHISM', '#9ff3ff', 19, { heavy: true }); Sound.sfx('pickup'); }
        spark(B, pk.x, pk.y, 6, pk.type === 'heal' ? '#9ff0b5' : '#8ff3ff', 150, 3); B.pickups.splice(i, 1); continue;
      }
      if (pk.life <= 0) B.pickups.splice(i, 1);
    }
  }

  /* ---------- ordinary soldiers ---------- */
  function findTargetForMob(B, u) {
    var p = B.player, best = null, bd = 1e12, i, d;
    if (u.team === 'enemy') {
      if (!p.dead && p.rideTimer <= 0) { var w = dist(u.x, u.y, p.x, p.y) * 0.84; if (w < bd) { bd = w; best = { x: p.x, y: p.y, ref: p, kind: 'player' }; } }
      for (i = 0; i < B.units.length; i++) { var a = B.units[i]; if (a.dead || a.team !== 'ally') continue; d = dist(u.x, u.y, a.x, a.y); if (d < bd) { bd = d; best = { x: a.x, y: a.y, ref: a, kind: 'unit' }; } }
    } else {
      for (i = 0; i < B.units.length; i++) { var e = B.units[i]; if (e.dead || e.team !== 'enemy') continue; d = dist(u.x, u.y, e.x, e.y); if (d < bd) { bd = d; best = { x: e.x, y: e.y, ref: e, kind: 'unit' }; } }
      if (!best && B.phase !== 'boss') {
        var op = null, od = 1e12; for (i = 0; i < B.outposts.length; i++) { var o = B.outposts[i]; if (o.owner !== 'enemy') continue; d = dist(u.x, u.y, o.x, o.y); if (d < od) { od = d; op = o; } }
        if (op) best = { x: op.x, y: op.y, ref: null, kind: 'point' }; else best = { x: B.bossPoint.x, y: B.bossPoint.y, ref: null, kind: 'point' };
      }
    }
    return best;
  }
  function damageAllyUnit(B, target, raw, opts) {
    if (!target || target.dead || target.invuln > 0) return;
    var dmg = Math.max(1, Math.round(raw * (target.isGeneral ? 0.6 : 1)));
    target.hp -= dmg; target.hitFlash = 0.12;
    if (target.isGeneral) target.lastHurtAlly = B.time;
    if (target.hp <= 0) { target.hp = 0; killUnit(B, target, false, opts || {}); }
  }
  function updateMob(B, u, dt) {
    var p = B.player;
    if (u.retarget <= 0 || !u.target || (u.target.kind === 'unit' && u.target.ref && u.target.ref.dead) || (u.target.kind === 'player' && p.dead) || (u.target.kind === 'player' && p.rideTimer > 0)) {
      u.target = findTargetForMob(B, u); u.retarget = rnd(0.35, 0.75);
    }
    if (u.stun > 0) { u.moving = false; return; }
    var t = u.target; if (!t) { u.moving = false; return; }
    var dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
    /* enemies scatter when the player rides the Schism through them */
    if (u.team === 'enemy' && p.rideTimer > 0) {
      var px = u.x - p.x, py = u.y - p.y, pd = Math.sqrt(px * px + py * py) || 1;
      if (pd < 360) { u.x += px / pd * u.speed * 1.25 * dt; u.y += py / pd * u.speed * 1.25 * dt; u.facing = Math.atan2(py, px); u.moving = true; u.runPhase += dt * 11; if (Math.random() < dt * 1.4) addFloat(B, u.x, u.y - 34, '!', '#ffd0b0', 20); return; }
    }
    if (u.kind === 'archer') {
      if (d > 350) { u.x += ux * u.speed * dt; u.y += uy * u.speed * dt; u.moving = true; u.runPhase += dt * 8; }
      else if (d < 225) { u.x -= ux * u.speed * 0.9 * dt; u.y -= uy * u.speed * 0.9 * dt; u.moving = true; u.runPhase += dt * 8; }
      else u.moving = false;
      u.facing = Math.atan2(dy, dx);
      if (d < 450 && u.atkCd <= 0 && B.state === 'play') {
        u.atkCd = u.atkBase; u.swing = 0.22; u.swingSign *= -1;
        var sa = u.team === 'ally' ? Math.atan2(t.y - u.y, t.x - u.x) : Math.atan2(dy, dx);
        fireProjectile(B, u.team, u.x + Math.cos(sa) * 20, u.y - 8 + Math.sin(sa) * 20, sa, u.team === 'ally' ? 840 : 400, u.dmg, { color: u.team === 'ally' ? B.palAlly.glow : '#ff8a6a', r: 7, life: 0.95 });
      }
      return;
    }
    var atkDist = (u.kind === 'brute' ? 68 : 54) + (t.kind === 'player' ? 6 : 0);
    if (d > atkDist) { u.x += ux * u.speed * dt; u.y += uy * u.speed * dt; u.moving = true; u.runPhase += dt * 9; u.facing = Math.atan2(dy, dx); }
    else { u.moving = false; u.facing = Math.atan2(dy, dx); }
    if (d < atkDist + 20 && u.atkCd <= 0 && B.state === 'play') {
      u.atkCd = u.atkBase * rnd(0.86, 1.16); u.swing = 0.2; u.swingSign *= -1;
      var isBrute = u.kind === 'brute', slashCol = u.team === 'ally' ? B.palAlly.glow : (isBrute ? '#ffb27a' : '#ffc4aa');
      if (t.kind === 'player') {
        hurtPlayer(B, u.dmg, { fromX: u.x, fromY: u.y, knock: isBrute ? 240 : 105 });
      } else if (t.ref && !t.ref.dead) {
        if (u.team === 'enemy') damageAllyUnit(B, t.ref, u.dmg, { fromX: u.x, fromY: u.y });
        else hitEnemy(B, t.ref, u.dmg, { ally: true, fromX: u.x, fromY: u.y, knock: 55, stun: 0.05, color: slashCol });
      }
      slashFX(B, u.x, u.y - 4, u.facing, isBrute ? 76 : 50, 0.62, slashCol, 0.16, isBrute ? 8 : 5, 'melee');
    }
  }

  /* ---------- allied generals ---------- */
  function chooseAllyTarget(B, u) {
    var i, e, d, best = null, bd = 620 * 620;
    for (i = 0; i < B.bosses.length; i++) { e = B.bosses[i]; if (!e.dead) return { kind: 'unit', ref: e }; }
    for (i = 0; i < B.units.length; i++) { e = B.units[i]; if (e.dead || e.team !== 'enemy' || e.isBoss) continue; d = dist2(u.x, u.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
    if (best) return { kind: 'unit', ref: best };
    var op = null, od = 1e12; for (i = 0; i < B.outposts.length; i++) { var o = B.outposts[i]; if (o.owner !== 'enemy') continue; d = dist2(u.x, u.y, o.x, o.y); if (d < od) { od = d; op = o; } }
    if (op) return { kind: 'point', x: op.x, y: op.y };
    return { kind: 'point', x: B.bossPoint.x, y: B.bossPoint.y };
  }
  function updateAllyGeneral(B, u, dt) {
    if (u.retarget <= 0 || !u.target || (u.target.kind === 'unit' && u.target.ref && u.target.ref.dead)) { u.target = chooseAllyTarget(B, u); u.retarget = rnd(0.35, 0.65); }
    if (u.hp < u.maxHp && B.time - (u.lastHurtAlly || -99) > 3) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.035 * dt);
    if (u.stun > 0) { u.moving = false; return; }
    var t = u.target; if (!t) { u.moving = false; return; }
    if (t.kind === 'unit' && t.ref.dead) { u.target = null; return; }
    var gx = t.kind === 'unit' ? t.ref.x : t.x, gy = t.kind === 'unit' ? t.ref.y - 8 : t.y;
    var dx = gx - u.x, dy = gy - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
    u.facing = Math.atan2(dy, dx);
    var reachT = t.kind === 'unit' ? 92 + (t.ref.r || 18) * 0.6 : 42;
    if (d > reachT) { u.x += ux * u.speed * dt; u.y += uy * u.speed * dt; u.moving = true; u.runPhase += dt * 10; }
    else {
      u.moving = false;
      if (t.kind === 'unit' && u.atkCd <= 0 && B.state === 'play') {
        u.atkCd = u.atkBase; u.swing = 0.24; u.swingDur = 0.24; u.swingSign *= -1;
        var col = B.palAlly.glow, tunit = t.ref, j, k;
        if (u.gen.style === 'ranged') {
          var ang = Math.atan2(tunit.y - u.y, tunit.x - u.x);
          fireProjectile(B, 'ally', u.x + Math.cos(ang) * 24, u.y - 8 + Math.sin(ang) * 24, ang, 900, u.dmg, { color: '#ffe08a', r: 8, star: true });
          if (u.gen.id === 'courtney') { var a2 = ang + 0.15; fireProjectile(B, 'ally', u.x + Math.cos(a2) * 24, u.y - 8 + Math.sin(a2) * 24, a2, 900, u.dmg * 0.8, { color: '#ffe08a', r: 7, star: true }); }
          slashFX(B, u.x + Math.cos(ang) * 20, u.y - 8 + Math.sin(ang) * 20, ang, 72, 0.26, col, 0.12, 5, 'star');
          return;
        }
        for (j = 0; j < B.units.length; j++) {
          var e = B.units[j]; if (e.dead || e.team !== 'enemy') continue; if (dist(u.x, u.y, e.x, e.y) > 158 + e.r) continue;
          if (Math.abs(angDiff(Math.atan2(e.y - u.y, e.x - u.x), u.facing)) > 1.32) continue;
          hitEnemy(B, e, u.dmg, { ally: true, fromX: u.x, fromY: u.y, knock: 150, stun: 0.14, color: col });
        }
        slashFX(B, u.x, u.y - 6, u.facing, 170, 1.25, col, 0.22, 11, u.gen.id === 'leon' ? 'heavy' : 'melee');
        if (u.gen.id === 'leon' || u.gen.id === 'clyde' || u.gen.id === 'ali') spark(B, u.x + Math.cos(u.facing) * 64, u.y + Math.sin(u.facing) * 64, 3, col, 120, 2.6);
      }
    }
  }

  /* ---------- enemy bosses ---------- */
  function spawnEnemyTelegraph(B, u, x, y, r, delay, dmg, opts) {
    opts = opts || {};
    x = clamp(x, WORLD.left + r * 0.4, WORLD.w - WORLD.right - r * 0.4); y = clamp(y, WORLD.top + r * 0.4, WORLD.h - WORLD.bottom - r * 0.4);
    B.telegraphs.push({ team: 'enemy', x: x, y: y, r: r, t: 0, delay: delay, kind: opts.kind || 'blast', dmg: dmg, color: opts.color || '#ff8a5c', volleyCount: opts.volleyCount || 0, volleySpeed: opts.volleySpeed || 420, sx: u.x, sy: u.y - 10, src: u });
  }
  function castBossAbility(B, u) {
    if (u._phaseShift > 0) { u._phaseShift -= 0.4; return; }
    var p = B.player, id = u.gen ? u.gen.id : 'vanguard', col = u.skillColor || '#ff9a68', p2 = u.phase === 2;
    var dmg = (30 + B.stageIdx * 1.8) * (u.dmg || 1), dl = p2 ? 0.86 : 1.0, k, n, a, g;
    function tele(x, y, r, mult, d, kind) { spawnEnemyTelegraph(B, u, x, y, r, d || dl, dmg * (mult || 1), { color: col, kind: kind || 'blast' }); }
    if (id === 'marcus') {
      tele(p.x, p.y, 146, 1.0, 0, 'rabbit');
      a = Math.atan2(p.y - u.y, p.x - u.x);
      tele(p.x + Math.cos(a + 1.3) * 98, p.y + Math.sin(a + 1.3) * 98, 122, 0.9, dl + 0.16, 'rabbit');
      tele(p.x + Math.cos(a - 1.3) * 98, p.y + Math.sin(a - 1.3) * 98, 122, 0.9, dl + 0.16, 'rabbit');
      if (p2) tele(p.x, p.y, 186, 1.1, dl + 0.1, 'rabbit');
      Sound.sfx('rabbit');
    } else if (id === 'leon') {
      n = p2 ? 4 : 3; g = p2 ? 0.42 : 0;
      for (k = 0; k < n; k++) { a = g + k * TAU / n; tele(p.x + Math.cos(a) * 108, p.y + Math.sin(a) * 108, 110, 1.0, dl); }
      if (p2) tele(p.x, p.y, 156, 1.1, dl + 0.12);
    } else if (id === 'courtney') {
      spawnEnemyTelegraph(B, u, p.x, p.y, 142, dl, dmg, { color: col, kind: 'volley', volleyCount: p2 ? 7 : 5, volleySpeed: 430 });
      tele(p.x + (p2 ? 0 : 26), p.y + 14, 132, 0.95, dl + 0.2, 'volley');
      if (p2) { spawnEnemyTelegraph(B, u, p.x + 84, p.y - 46, 132, dl + 0.22, dmg * 0.95, { color: col, kind: 'volley', volleyCount: 5, volleySpeed: 430 }); }
    } else if (id === 'ali') {
      spawnEnemyTelegraph(B, u, p.x, p.y, 132, dl, dmg, { color: col, kind: 'crate' });
      for (k = 0; k < 3; k++) { a = k * TAU / 3 + rnd(0, 1); tele(p.x + Math.cos(a) * 152, p.y + Math.sin(a) * 152, 106, 0.9, dl + 0.08, 'crate'); }
      if (p2) tele(p.x, p.y, 164, 1.1, dl + 0.22, 'crate');
      Sound.sfx('whoosh');
    } else if (id === 'clyde') {
      a = Math.atan2(p.y - u.y, p.x - u.x);
      for (k = 1; k <= (p2 ? 5 : 4); k++) tele(u.x + Math.cos(a) * k * 108, u.y + Math.sin(a) * k * 108, 114, 1.0, dl - 0.12 + k * 0.075, 'charge');
      Sound.sfx('charge');
    } else if (id === 'april') {
      tele(p.x, p.y, 144, 1.0, dl);
      tele(p.x + 92, p.y - 72, 118, 0.9, dl + 0.14);
      tele(p.x - 92, p.y + 72, 118, 0.9, dl + 0.14);
      if (p2) tele(p.x, p.y, 168, 1.0, dl + 0.24);
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * (p2 ? 0.02 : 0.012));
      ringFX(B, u.x, u.y, 16, 130, 0.45, '#ff9dba', 8, false);
    } else {
      tele(p.x, p.y, 142, 1.0, dl); tele(p.x + 30, p.y + 12, 128, 0.9, dl + 0.18);
      if (p2) tele(p.x - 90, p.y + 40, 124, 0.95, dl + 0.26);
      Sound.sfx('telegraph');
    }
  }
  function updateBoss(B, u, dt) {
    var p = B.player; if (p.dead) return;
    if (u._phaseShift > 0) u._phaseShift = Math.max(0, u._phaseShift - dt);
    if (u.phase === 1 && u.hp <= u.maxHp * 0.5) {
      var taunt = u.taunts || D.VANGUARD_TAUNTS; u.phase = 2; u._phaseShift = 0.7;
      showBanner(B, 'PHASE II', u.name.toUpperCase() + ' IS NOT DONE', taunt.phase2 || '', 'red', 2.8);
      queueRadio(B, u.name, taunt.phase2 || '', 3.4); Sound.sfx('boss');
      ringFX(B, u.x, u.y, 30, 360, 0.6, u.skillColor || '#ffd76a', 16, true); shake(B, 10); flashScreen(B, '#ffb27a', 0.28);
      u.abilityCd = Math.min(u.abilityCd, 0.9); u.atkCd = Math.min(u.atkCd, 0.6); u.speed *= 1.1; u.dmg *= 1.06;
      if (u._state) { u._state.textContent = 'PHASE II'; u._row.classList.add('enraged'); }
    }
    if (u.stun > 0) { u.moving = false; return; }
    var dx = p.x - u.x, dy = p.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d; u.facing = Math.atan2(dy, dx);
    if (d > 126) { u.x += ux * u.speed * dt; u.y += uy * u.speed * dt; u.moving = true; u.runPhase += dt * 8; } else u.moving = false;
    if (d <= 138 && u.atkCd <= 0 && B.state === 'play') {
      u.atkCd = u.phase === 2 ? 1.05 : 1.38; u.swing = 0.28; u.swingDur = 0.28; u.swingSign *= -1;
      hurtPlayer(B, 24 * (u.dmg || 1), { fromX: u.x, fromY: u.y, knock: 330 });
      slashFX(B, u.x, u.y - 10, u.facing, 152, 1.3, u.skillColor || '#ffd0a0', 0.24, 14, 'heavy'); Sound.sfx('swingBig'); shake(B, 3);
    }
    if (u.abilityCd > 0) u.abilityCd -= dt;
    if (u.abilityCd <= 0 && B.state === 'play') { u.abilityCd = (u.phase === 2 ? 2.55 : 3.35) * rnd(0.9, 1.12); castBossAbility(B, u); }
  }

  /* ---------- telegraphs (both sides) ---------- */
  function updateTelegraphs(B, dt) {
    for (var i = B.telegraphs.length - 1; i >= 0; i--) {
      var t = B.telegraphs[i]; t.t += dt;
      if (t.t >= t.delay) { B.telegraphs.splice(i, 1); triggerTelegraph(B, t); }
    }
  }
  function triggerTelegraph(B, t) {
    var p = B.player, i, u, d;
    if (t.team === 'ally') {
      ringFX(B, t.x, t.y, t.r * 0.35, t.r, 0.36, t.color, 10, true); spark(B, t.x, t.y, 12, t.color, 240, t.kind === 'crate' ? 4.2 : 3.4); shake(B, 5); sfxOnce(B, 'boom', 0.06);
      dealAoE(B, t.x, t.y, t.r, t.dmg, { knock: t.knock, stun: t.stun, color: t.color });
      if (t.kind === 'crate') { dustPuff(B, t.x, t.y, 8, 'rgba(200,170,120,.4)'); ringFX(B, t.x, t.y, 10, t.r * 0.7, 0.3, '#d8b98a', 7, false); }
      if (t.kind === 'rabbit') addEffect(B, { type: 'rabbit', x: t.x, y: t.y, t: 0, life: 0.75, color: t.color, x2: t.x + rnd(-60, 60) });
      return;
    }
    /* enemy attack lands */
    d = dist(p.x, p.y, t.x, t.y);
    ringFX(B, t.x, t.y, t.r * 0.4, t.r, 0.38, t.color, 11, true); ringFX(B, t.x, t.y, 10, t.r * 0.72, 0.3, '#fff0dc', 6, false); spark(B, t.x, t.y, 14, t.color, 250, 3.8); shake(B, 6); sfxOnce(B, 'boom', 0.06);
    if (t.kind === 'crate') dustPuff(B, t.x, t.y, 10, 'rgba(200,170,120,.42)');
    if (t.kind === 'rabbit') addEffect(B, { type: 'rabbit', x: t.x, y: t.y, t: 0, life: 0.85, color: '#fff1dc', x2: t.x + rnd(-70, 70) });
    if (d < t.r + 12) hurtPlayer(B, t.dmg, { fromX: t.x, fromY: t.y, knock: 320 });
    for (i = 0; i < B.units.length; i++) {
      u = B.units[i]; if (u.dead || u.team !== 'ally' || u.isGeneral) continue;
      if (dist(u.x, u.y, t.x, t.y) < t.r) damageAllyUnit(B, u, t.dmg * 0.9, { fromX: t.x, fromY: t.y });
    }
    for (i = 0; i < B.bosses.length; i++) {
      u = B.bosses[i]; if (!u.dead && u.team === 'ally' && dist(u.x, u.y, t.x, t.y) < t.r) damageAllyUnit(B, u, t.dmg * 0.9, { fromX: t.x, fromY: t.y });
    }
    if (t.kind === 'volley' && t.volleyCount) {
      var sx = t.sx, sy = t.sy, src = t.src, base = src && !src.dead ? Math.atan2(p.y - src.y, p.x - src.x) : Math.atan2(p.y - sy, p.x - sx);
      for (i = 0; i < t.volleyCount; i++) { var ang = base + (i - (t.volleyCount - 1) / 2) * 0.17; fireProjectile(B, 'enemy', sx, sy, ang, t.volleySpeed, t.dmg * 0.42, { color: t.color, r: 8, life: 1.5, star: true }); }
      Sound.sfx('volley');
    }
  }

  /* ---------- unit loop ---------- */
  function updateUnits(B, dt) {
    for (var i = B.units.length - 1; i >= 0; i--) {
      var u = B.units[i];
      if (u.dead) {
        u.deadTimer -= dt;
        if (u.team === 'ally' && u.isGeneral) {
          if (u.deadTimer <= 0) {
            u.dead = false; u.hp = u.maxHp; u.stun = 0; u.kx = 0; u.ky = 0; u.atkCd = 0.7; u.retarget = 0; u.target = null; u.invuln = 1.6; u.hitFlash = 0;
            u.x = clamp(B.playerBase.x + rnd(-70, 70), WORLD.left + 20, WORLD.w - WORLD.right - 20); u.y = clamp(B.playerBase.y + rnd(-60, 50), WORLD.top + 20, WORLD.h - WORLD.bottom - 20);
            ringFX(B, u.x, u.y, 16, 140, 0.45, B.palAlly.glow, 9, false); spark(B, u.x, u.y, 12, B.palAlly.glow, 190, 3);
            showToast(B, u.name.toUpperCase() + ' IS BACK', 'good', 1.7); queueRadio(B, u.name, pick(['Back on my feet. Let us finish this.', 'Told you I needed a minute.', 'I am up. Keep moving.']), 2.8);
          }
        } else if (u.deadTimer <= 0) B.units.splice(i, 1);
        continue;
      }
      u.hitFlash = Math.max(0, u.hitFlash - dt); u.swing = Math.max(0, u.swing - dt); u.atkCd = Math.max(0, u.atkCd - dt); u.stun = Math.max(0, u.stun - dt); u.invuln = Math.max(0, u.invuln - dt); u.retarget = Math.max(0, u.retarget - dt);
      u.x += u.kx * dt; u.y += u.ky * dt; var kd = Math.exp(-7.5 * dt); u.kx *= kd; u.ky *= kd;
      if (u.isBoss) updateBoss(B, u, dt);
      else if (u.isGeneral) updateAllyGeneral(B, u, dt);
      else updateMob(B, u, dt);
      clampPos(B, u);
    }
  }
  function separateUnits(B) {
    var us = B.units, p = B.player, n = us.length, i, j;
    for (i = 0; i < n; i++) {
      var a = us[i]; if (a.dead) continue;
      for (j = i + 1; j < n; j++) {
        var b = us[j]; if (b.dead || a.team !== b.team) continue;
        var dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r - 4;
        if (dx > min || dx < -min || dy > min || dy < -min) continue;
        var d2 = dx * dx + dy * dy; if (d2 >= min * min || d2 < 0.01) continue;
        var d = Math.sqrt(d2), push = (min - d) * 0.5, ux = dx / d, uy = dy / d;
        var am = a.isBoss ? 2.2 : 1, bm = b.isBoss ? 2.2 : 1;
        a.x -= ux * push * (bm / (am + bm)) * 1.3; a.y -= uy * push * (bm / (am + bm)) * 1.3;
        b.x += ux * push * (am / (am + bm)) * 1.3; b.y += uy * push * (am / (am + bm)) * 1.3;
      }
    }
    if (!p.dead && p.rideTimer <= 0 && p.dodgeTime <= 0 && p.dashTime <= 0) {
      for (i = 0; i < n; i++) {
        var e = us[i]; if (e.dead || e.team !== 'enemy' || e.isBoss) continue;
        var ex = e.x - p.x, ey = e.y - p.y, md = p.r * 0.72 + e.r; if (ex > md || ex < -md || ey > md || ey < -md) continue;
        var ed2 = ex * ex + ey * ey; if (ed2 >= md * md || ed2 < 0.01) continue;
        var ed = Math.sqrt(ed2), ep = md - ed; e.x += ex / ed * ep * 0.55; e.y += ey / ed * ep * 0.55;
      }
    }
  }

  /* ---------- throttled sfx + effects + camera ---------- */
  function sfxOnce(B, name, gap) {
    B._sfxAt = B._sfxAt || {}; if ((B._sfxAt[name] || -9) + (gap || 0.06) > B.time) return; B._sfxAt[name] = B.time; Sound.sfx(name);
  }
  function updateEffects(B, dt) {
    var i;
    for (i = B.effects.length - 1; i >= 0; i--) { var e = B.effects[i]; e.t += dt; if (e.t >= e.life) B.effects.splice(i, 1); }
    for (i = B.particles.length - 1; i >= 0; i--) {
      var q = B.particles[i]; q.t += dt; if (q.t >= q.life) { B.particles.splice(i, 1); continue; }
      var dg = Math.exp(-(q.drag || 3) * dt); q.vx *= dg; q.vy = q.vy * dg + (q.grav || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    }
    for (i = B.floaters.length - 1; i >= 0; i--) { var f = B.floaters[i]; f.t += dt; f.y += f.vy * dt; f.vy *= Math.exp(-2.2 * dt); if (f.t >= f.life) B.floaters.splice(i, 1); }
    B.shake *= Math.exp(-6.5 * dt); if (B.shake < 0.15) B.shake = 0;
    B.flash = Math.max(0, B.flash - dt * 2.4);
    B.flashEl.style.opacity = B.flash > 0.004 ? (B.flash * 0.72).toFixed(3) : '0';
    if (B.flash > 0.004) B.flashEl.style.background = B.flashColor || '#fff';
  }
  function updateCamera(B, dt) {
    var p = B.player, c = B.camera, k = 1 - Math.exp(-6.5 * dt);
    if (B.camSnap) { c.x = p.x; c.y = p.y - 12; B.camSnap = false; return; }
    c.x = lerp(c.x, p.x, k); c.y = lerp(c.y, p.y - 12, k);
  }

  function updateBattle(B, dt) {
    B.time += dt;
    if (B.comboTimer > 0) { B.comboTimer -= dt; if (B.comboTimer <= 0) B.combo = 0; }
    updatePlayer(B, dt);
    updateOutposts(B, dt);
    updateSpawns(B, dt);
    updateUnits(B, dt);
    separateUnits(B);
    updateProjectiles(B, dt);
    updatePickups(B, dt);
    updateTelegraphs(B, dt);
    updateEffects(B, dt);
    updateMessages(B, dt);
    updateCamera(B, dt);
    checkPhase(B, dt);
    if (B.state === 'play' && B.pendingWinAt && B.time >= B.pendingWinAt && !B.winStarted) beginWin(B);
  }

  /* ============================================================
     DRAWING — figures
     ============================================================ */
  function hexRgb(h) {
    if (!h || h.charAt(0) !== '#') return [255, 255, 255]; h = h.slice(1); if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
  }
  function shade(h, k) { var c = hexRgb(h); return 'rgb(' + Math.min(255, Math.round(c[0] * k)) + ',' + Math.min(255, Math.round(c[1] * k)) + ',' + Math.min(255, Math.round(c[2] * k)) + ')'; }
  function rgba(h, a) { var c = hexRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  function drawHair(c, gear, s, hair, alt, main, skin) {
    c.fillStyle = hair;
    if (gear === 'cap') { c.beginPath(); c.arc(0, -55.5 * s, 9.9 * s, Math.PI, TAU); c.fill(); c.fillStyle = alt; rr(c, -10.4 * s, -57 * s, 20.8 * s, 3.6 * s, 1.6 * s); c.fill(); c.fillStyle = shade(alt, .7); rr(c, -3 * s, -62.5 * s, 6 * s, 3.4 * s, 1.4 * s); c.fill(); }
    else if (gear === 'capBandana') { c.beginPath(); c.arc(0, -56 * s, 9.9 * s, Math.PI, TAU); c.fill(); c.fillStyle = alt; rr(c, -10.2 * s, -58.4 * s, 20.4 * s, 4.2 * s, 1.8 * s); c.fill(); c.fillStyle = main; rr(c, 5 * s, -58 * s, 9 * s, 3.2 * s, 1.2 * s); c.fill(); c.fillStyle = hair; c.beginPath(); c.moveTo(-9 * s, -56 * s); c.quadraticCurveTo(-13 * s, -49 * s, -9 * s, -46 * s); c.quadraticCurveTo(-7 * s, -50 * s, -7.5 * s, -55 * s); c.fill(); }
    else if (gear === 'longHair') { c.beginPath(); c.arc(0, -55.4 * s, 10 * s, Math.PI * .95, TAU * .98); c.fill(); c.beginPath(); c.ellipse(-9.2 * s, -47 * s, 3.4 * s, 9.5 * s, .12, 0, TAU); c.fill(); c.beginPath(); c.ellipse(9.2 * s, -47 * s, 3.4 * s, 9.5 * s, -.12, 0, TAU); c.fill(); c.fillStyle = shade(hair, 1.3); c.beginPath(); c.ellipse(-3 * s, -58.6 * s, 4 * s, 2 * s, -.4, 0, TAU); c.fill(); }
    else if (gear === 'bald') { c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(-2 * s, -58 * s, 4.4 * s, 2.4 * s, -.5, 0, TAU); c.fill(); c.fillStyle = hair; c.beginPath(); c.ellipse(-8.6 * s, -50 * s, 2 * s, 4.2 * s, .2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(8.6 * s, -50 * s, 2 * s, 4.2 * s, -.2, 0, TAU); c.fill(); }
    else { c.beginPath(); c.arc(0, -55.2 * s, 9.9 * s, Math.PI * .92, TAU * 1.02); c.fill(); c.fillStyle = shade(hair, 1.25); c.beginPath(); c.ellipse(-2 * s, -59 * s, 4.6 * s, 2.2 * s, -.35, 0, TAU); c.fill(); c.fillStyle = hair; c.beginPath(); c.ellipse(-8 * s, -51.5 * s, 2.2 * s, 4 * s, .1, 0, TAU); c.fill(); c.beginPath(); c.ellipse(8 * s, -51.5 * s, 2.2 * s, 4 * s, -.1, 0, TAU); c.fill(); }
  }

  function drawHammer(c, s, len, col) {
    c.fillStyle = '#6b4526'; rr(c, -4 * s, -2 * s, len, 4 * s, 2 * s); c.fill();
    c.fillStyle = col || '#b9bec8'; rr(c, len - 6 * s, -10 * s, 15 * s, 20 * s, 3.4 * s); c.fill();
    c.strokeStyle = '#23242c'; c.lineWidth = 1.6 * s; c.stroke();
    c.fillStyle = '#f0c35c'; c.fillRect(len - 4 * s, -2 * s, 11 * s, 4 * s);
  }
  function drawBunnyMask(c, s, glow) {
    c.save(); c.shadowColor = glow || '#ffd76a'; c.shadowBlur = 12 * s;
    c.fillStyle = '#f5efe2'; c.strokeStyle = '#2a1a14'; c.lineWidth = 1.8 * s;
    /* ears */
    c.save(); c.translate(-3.6 * s, -7 * s); c.rotate(-.2); c.beginPath(); c.ellipse(0, -9 * s, 3.4 * s, 10.5 * s, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#f0b6bd'; c.beginPath(); c.ellipse(0, -9 * s, 1.5 * s, 6.2 * s, 0, 0, TAU); c.fill(); c.restore();
    c.save(); c.translate(3.6 * s, -7 * s); c.rotate(.2); c.fillStyle = '#f5efe2'; c.beginPath(); c.ellipse(0, -9 * s, 3.4 * s, 10.5 * s, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#f0b6bd'; c.beginPath(); c.ellipse(0, -9 * s, 1.5 * s, 6.2 * s, 0, 0, TAU); c.fill(); c.restore();
    /* head */
    c.fillStyle = '#f5efe2'; c.beginPath(); c.ellipse(0, 0, 9.4 * s, 8.6 * s, 0, 0, TAU); c.fill(); c.stroke();
    /* cracks */
    c.strokeStyle = 'rgba(40,24,18,.62)'; c.lineWidth = 1.1 * s; c.beginPath(); c.moveTo(-2 * s, -8 * s); c.lineTo(1 * s, -3 * s); c.lineTo(-2 * s, 0); c.lineTo(2 * s, 3 * s); c.stroke();
    /* eyes + nose */
    c.fillStyle = '#1c1014'; c.beginPath(); c.ellipse(-3.7 * s, -1 * s, 1.7 * s, 2.2 * s, .2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(3.7 * s, -1 * s, 1.7 * s, 2.2 * s, -.2, 0, TAU); c.fill();
    c.fillStyle = '#f08a9a'; c.beginPath(); c.ellipse(0, 2.5 * s, 1.5 * s, 1.1 * s, 0, 0, TAU); c.fill();
    c.strokeStyle = '#2a1a14'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(-2.6 * s, 4.8 * s); c.quadraticCurveTo(0, 6.6 * s, 2.6 * s, 4.8 * s); c.stroke();
    c.restore();
  }

  function drawWeapons(c, o, s, main, alt) {
    var kind = o.weapon || 'sword';
    var swinging = o.swing > 0, u = swinging ? 1 - clamp(o.swing / (o.swingDur || 0.24), 0, 1) : 0;
    var sweep = swinging ? (o.swingSign || 1) * (-0.9 + 1.95 * u) : 0;
    var f = o.facing || 0, ang = f + sweep;
    var hx = Math.cos(f) * 11 * s, hy = -30 * s + Math.sin(f) * 10 * s;
    var glow = o.pal ? (o.pal.glow || '#ffe08a') : '#ffe08a';
    function at(a, ox, oy) { c.save(); c.translate(hx + (ox || 0), hy + (oy || 0)); c.rotate(a); }
    if (kind === 'bow') {
      at(f + sweep * 0.25); c.strokeStyle = '#c79a54'; c.lineWidth = 2.8 * s; c.lineCap = 'round'; c.beginPath(); c.arc(-4 * s, 0, 19 * s, -0.85, 0.85); c.stroke();
      c.strokeStyle = 'rgba(245,236,214,.8)'; c.lineWidth = 1 * s; c.beginPath(); c.moveTo(9 * s, -14.2 * s); c.lineTo(9 * s, 14.2 * s); c.stroke(); c.restore();
    } else if (kind === 'maul') {
      at(ang); c.fillStyle = '#5a3a22'; c.fillRect(-4 * s, -2.8 * s, 32 * s, 5.6 * s); c.fillStyle = '#8b9099'; rr(c, 26 * s, -10 * s, 14 * s, 20 * s, 3 * s); c.fill(); c.strokeStyle = '#23252c'; c.lineWidth = 1.8 * s; c.stroke(); c.fillStyle = '#5f646d'; c.fillRect(30 * s, -10 * s, 2.4 * s, 20 * s); c.restore();
    } else if (kind === 'spear') {
      at(ang); c.fillStyle = '#8a5a2c'; c.fillRect(-8 * s, -1.8 * s, 44 * s, 3.6 * s); c.fillStyle = alt || '#d6a04a'; c.fillRect(30 * s, -3.4 * s, 4 * s, 6.8 * s);
      c.fillStyle = '#e2e8ec'; c.beginPath(); c.moveTo(36 * s, -4.4 * s); c.lineTo(50 * s, 0); c.lineTo(36 * s, 4.4 * s); c.closePath(); c.fill(); c.strokeStyle = 'rgba(10,8,14,.5)'; c.lineWidth = 1.2 * s; c.stroke(); c.restore();
    } else if (kind === 'club') {
      at(ang); c.fillStyle = '#6b4526'; c.fillRect(-3 * s, -2.4 * s, 19 * s, 4.8 * s); c.fillStyle = '#8a6a44'; c.beginPath(); c.arc(21 * s, 0, 6.6 * s, 0, TAU); c.fill(); c.strokeStyle = 'rgba(10,8,14,.55)'; c.lineWidth = 1.4 * s; c.stroke(); c.fillStyle = '#d6c9a8'; c.beginPath(); c.arc(22 * s, -3 * s, 1.3 * s, 0, TAU); c.fill(); c.beginPath(); c.arc(18 * s, 3 * s, 1.2 * s, 0, TAU); c.fill(); c.restore();
    } else {
      at(ang); c.fillStyle = '#4b3320'; c.fillRect(-4 * s, -2.6 * s, 10 * s, 5.2 * s); c.fillStyle = alt || '#d6a04a'; c.fillRect(4 * s, -5 * s, 4 * s, 10 * s);
      c.fillStyle = '#e8e3d8'; c.beginPath(); c.moveTo(8 * s, -3 * s); c.lineTo(34 * s, -1.6 * s); c.lineTo(38 * s, 0); c.lineTo(34 * s, 1.6 * s); c.lineTo(8 * s, 3 * s); c.closePath(); c.fill(); c.strokeStyle = 'rgba(10,8,14,.55)'; c.lineWidth = 1.2 * s; c.stroke(); c.restore();
    }
  }

  /* General weapons: drawn for each fighter after their portrait */
  function drawHeroWeaponR(c, id, hx, hy, ang, glow, swinging, off, t) {
    c.save(); c.translate(hx, hy); c.rotate(ang);
    c.lineCap = 'round'; c.lineJoin = 'round';
    var outl = '#16121a';
    if (swinging) { c.save(); c.globalCompositeOperation = 'lighter'; var gg = c.createRadialGradient(24, 0, 2, 24, 0, 34); gg.addColorStop(0, rgba(glow, .5)); gg.addColorStop(1, rgba(glow, 0)); c.fillStyle = gg; c.beginPath(); c.arc(24, 0, 34, 0, TAU); c.fill(); c.restore(); }
    if (id === 'leon') {
      /* twin forge blades */
      c.strokeStyle = outl; c.lineWidth = 5.4; c.beginPath(); c.moveTo(-7, 0); c.lineTo(4, 0); c.stroke();
      c.strokeStyle = '#c98d3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-7, 0); c.lineTo(4, 0); c.stroke();
      rr(c, 4, -7, 3.8, 14, 1.4); c.fillStyle = '#f0c35c'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1.6; c.stroke();
      c.beginPath(); c.moveTo(8, -4.4); c.lineTo(33, -3.8); c.lineTo(44, 0); c.lineTo(33, 3.8); c.lineTo(8, 4.4); c.closePath();
      c.fillStyle = '#c6ccd6'; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.2; c.stroke();
      c.beginPath(); c.moveTo(10, -3); c.lineTo(32, -2.4); c.lineTo(40, -0.4); c.lineTo(31, 0.4); c.lineTo(10, 0.6); c.closePath(); c.fillStyle = '#f1f5fa'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(13, -1.6); c.lineTo(31, -1.6); c.stroke();
    } else if (id === 'courtney') {
      /* giant Asian war fan */
      var R = 35, sp = 1.08, ri, ra;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -sp, sp); c.closePath();
      c.fillStyle = '#b3232a'; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.4; c.stroke();
      c.save(); c.clip();
      ra = c.createRadialGradient(0, 0, 5, 0, 0, R); ra.addColorStop(0, 'rgba(255,216,124,.92)'); ra.addColorStop(.45, 'rgba(255,190,95,.3)'); ra.addColorStop(1, 'rgba(60,10,12,.5)');
      c.fillStyle = ra; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -sp, sp); c.closePath(); c.fill();
      for (ri = -2; ri <= 2; ri++) {
        c.save(); c.rotate(ri * sp / 3.2); c.fillStyle = 'rgba(255,236,198,.88)';
        for (var pt = 0; pt < 5; pt++) { var pa = pt * TAU / 5; c.beginPath(); c.ellipse(Math.sin(pa) * .5, 25 + Math.cos(pa) * .5, 1.5, 2.4, -pa * .4, 0, TAU); c.fill(); }
        c.fillStyle = '#b3232a'; c.beginPath(); c.arc(0, 25, 1.7, 0, TAU); c.fill(); c.restore();
      }
      c.restore();
      for (ri = -4; ri <= 4; ri++) { var rb = ri * sp / 4.2; c.strokeStyle = 'rgba(28,12,12,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(rb) * (R - 4), Math.sin(rb) * (R - 4)); c.stroke(); }
      c.strokeStyle = glow; c.lineWidth = 3.8; c.beginPath(); c.arc(0, 0, R - 6.4, -sp, sp); c.stroke();
      c.strokeStyle = '#f0c35c'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(-sp) * (R + 2), Math.sin(-sp) * (R + 2)); c.moveTo(0, 0); c.lineTo(Math.cos(sp) * (R + 2), Math.sin(sp) * (R + 2)); c.stroke();
      c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fillStyle = '#f0c35c'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1.6; c.stroke();
      c.fillStyle = '#e04a3a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-6, 7 + Math.sin(t * 5) * 1.4); c.lineTo(-2, 4); c.lineTo(-3.6, 10.5); c.closePath(); c.fill();
    } else if (id === 'marcus') {
      /* fire axe */
      c.strokeStyle = outl; c.lineWidth = 6.4; c.beginPath(); c.moveTo(-10, 0); c.lineTo(37, 0); c.stroke();
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 3.8; c.beginPath(); c.moveTo(-10, 0); c.lineTo(35, 0); c.stroke();
      c.strokeStyle = '#d9c9a8'; c.lineWidth = 2.8; c.beginPath(); c.moveTo(-7.5, 0); c.lineTo(-1.5, 0); c.stroke();
      c.beginPath(); c.moveTo(26, -6); c.lineTo(41, -17.5); c.quadraticCurveTo(52, -11.5, 50, 0); c.quadraticCurveTo(52, 11.5, 41, 17.5); c.lineTo(26, 6); c.closePath();
      c.fillStyle = '#c6ccd6'; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.4; c.stroke();
      c.strokeStyle = '#f1f5fa'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(46.5, -12); c.quadraticCurveTo(51, 0, 46.5, 12); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(29, -4); c.lineTo(40, -11.5); c.stroke();
      c.beginPath(); c.moveTo(29, -7.5); c.lineTo(24, -15); c.lineTo(34, -11); c.closePath(); c.fillStyle = '#c6ccd6'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1.8; c.stroke();
      rr(c, 27, -4.4, 6.8, 8.8, 1.8); c.fillStyle = '#2a2018'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1.2; c.stroke();
    } else if (id === 'clyde') {
      /* sledgehammer */
      c.strokeStyle = outl; c.lineWidth = 6.6; c.beginPath(); c.moveTo(-8, 0); c.lineTo(46, 0); c.stroke();
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 4; c.beginPath(); c.moveTo(-8, 0); c.lineTo(44, 0); c.stroke();
      c.strokeStyle = '#d9c9a8'; c.lineWidth = 2.8; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-0.5, 0); c.stroke();
      rr(c, 40, -15, 20, 30, 4.6); c.fillStyle = '#b9c0ca'; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.6; c.stroke();
      rr(c, 54, -12, 4.6, 24, 1.8); c.fillStyle = '#f1f5fa'; c.fill();
      rr(c, 40, -15, 20, 5.4, 2.6); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
      c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(42, 3.6, 17, 4);
      c.beginPath(); c.arc(49, 0, 2.8, 0, TAU); c.fillStyle = '#2a2018'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1.2; c.stroke();
    } else if (id === 'ali') {
      /* grim reaper blade */
      c.strokeStyle = outl; c.lineWidth = 6.2; c.beginPath(); c.moveTo(-15, 0); c.lineTo(45, 0); c.stroke();
      c.strokeStyle = '#3d3142'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-15, 0); c.lineTo(43, 0); c.stroke();
      c.strokeStyle = '#b3232a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-6, 0); c.moveTo(18, 0); c.lineTo(22, 0); c.stroke();
      c.beginPath(); c.moveTo(41, -3.4); c.quadraticCurveTo(62, -18.5, 77, 3.4); c.quadraticCurveTo(62, -2.4, 47, 4.2); c.quadraticCurveTo(43.5, 1.8, 41, -3.4); c.closePath();
      c.fillStyle = '#c6ccd6'; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.4; c.stroke();
      c.strokeStyle = '#f4f8ff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(45, -4.6); c.quadraticCurveTo(63, -16, 75.4, 2.6); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(52, -5.6); c.quadraticCurveTo(62, -8.4, 69, -2.6); c.stroke();
      rr(c, 40, -4.2, 6, 8.4, 1.6); c.fillStyle = '#2a2018'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#b3232a'; c.beginPath(); c.moveTo(40, 3.4); c.lineTo(35.5, 12.5 + Math.sin(t * 5) * 1.7); c.lineTo(43, 7); c.closePath(); c.fill();
    } else if (id === 'april') {
      /* red medic crowbar */
      c.strokeStyle = outl; c.lineWidth = 8; c.beginPath(); c.moveTo(-4, 0); c.lineTo(29, 0); c.arc(29, -5.8, 5.8, Math.PI / 2, -Math.PI * 0.12, true); c.stroke();
      c.strokeStyle = '#b8392f'; c.lineWidth = 4.6; c.beginPath(); c.moveTo(-4, 0); c.lineTo(29, 0); c.arc(29, -5.8, 5.8, Math.PI / 2, -Math.PI * 0.12, true); c.stroke();
      c.strokeStyle = '#ff9a8a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-1.5, -1.4); c.lineTo(26.5, -1.4); c.stroke();
      c.strokeStyle = '#e6edf2'; c.lineWidth = 1.7; c.beginPath(); c.arc(29, -5.8, 6.2, Math.PI * 0.5, -Math.PI * 0.3, true); c.stroke();
    }
    c.restore();
  }

  /* The six generals: each body, outfit, hair and weapon follows the fighter's portrait */
  function drawHeroFigure(c, o, s, id, L, pal, flip, t) {
    var f = o.facing || 0, skin = L.skin || '#d3a077', hair = L.hair || '#2a1b12', main = L.main || '#555b66', alt = L.alt || '#ddb04c', pants = L.pants || '#241d20';
    var swinging = o.swing > 0, u = swinging ? 1 - clamp(o.swing / (o.swingDur || 0.24), 0, 1) : 0;
    var sweep = swinging ? (o.swingSign || 1) * (-0.9 + 1.95 * u) : 0;
    var ang = f + sweep, glow = pal.glow || '#ffe08a';
    var female = id === 'courtney' || id === 'ali' || id === 'april';
    var shW = female ? 10.4 : 12.2, waW = female ? 7.8 : 9.4;
    var hx = Math.cos(f) * 11 + Math.cos(ang) * 2.5, hy = -29 + Math.sin(f) * 7 + Math.sin(ang) * 2.5;
    var lhx = id === 'leon' ? -Math.cos(f) * 10 - Math.cos(ang) * 3 : -(shW + 3.4), lhy = id === 'leon' ? -29 - Math.sin(f) * 6 : -17.5;
    var outl = '#16121a';
    c.save(); c.scale(s, s);

    /* long hair, the hood and Beloved Rabbit sit behind the body */
    if (id === 'ali' || id === 'april') {
      c.fillStyle = hair; c.strokeStyle = outl; c.lineWidth = 2; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-5, -60); c.quadraticCurveTo(-13, -52, -12, -30); c.quadraticCurveTo(-10, -23, -6, -29); c.quadraticCurveTo(-4, -42, -4.6, -52); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(5, -60); c.quadraticCurveTo(13, -52, 12, -30); c.quadraticCurveTo(10, -23, 6, -29); c.quadraticCurveTo(4, -42, 4.6, -52); c.closePath(); c.fill(); c.stroke();
    } else if (id === 'courtney') {
      c.fillStyle = hair; c.beginPath(); c.moveTo(-1, -61); c.quadraticCurveTo(10, -61, 10, -49); c.quadraticCurveTo(10, -40, 7, -32); c.quadraticCurveTo(6.4, -44, 1.4, -52); c.closePath(); c.fill();
    } else if (id === 'clyde') {
      c.beginPath(); c.ellipse(0, -42, 12.6, 10.6, 0, 0, TAU); c.fillStyle = shade(main, .72); c.fill(); c.strokeStyle = outl; c.lineWidth = 2; c.stroke();
    } else if (id === 'marcus') {
      /* Beloved Rabbit: the Bunny Man mask on a stick, carried on his back */
      c.strokeStyle = '#6b4a2c'; c.lineWidth = 2.8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-9, -6); c.lineTo(6.6, -53); c.stroke();
      c.save(); c.translate(7.6, -55); c.rotate(.2); drawBunnyMask(c, 0.74, '#ffe08a'); c.restore();
    }

    /* legs and boots */
    c.fillStyle = outl; rr(c, -8.8, -17.4, 6.8, 17.4, 2.8); c.fill(); rr(c, 2.0, -17.4, 6.8, 17.4, 2.8); c.fill();
    c.fillStyle = pants; rr(c, -8.0, -17, 5.4, 16.4, 2.4); c.fill(); rr(c, 2.6, -17, 5.4, 16.4, 2.4); c.fill();
    c.fillStyle = '#231914'; rr(c, -8.8, -4.8, 7.6, 5, 2); c.fill(); rr(c, 2.0, -4.8, 7.6, 5, 2); c.fill();

    /* torso: each general has the build and outfit from their portrait */
    c.beginPath(); c.moveTo(-shW, -42); c.quadraticCurveTo(0, -47.4, shW, -42); c.lineTo(waW, -16.5); c.quadraticCurveTo(0, -14.2, -waW, -16.5); c.closePath();
    c.fillStyle = (id === 'marcus' || id === 'courtney' || id === 'ali') ? skin : main; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke();

    if (id === 'marcus') {
      /* scorpion tattoo on a bare chest */
      c.save(); c.translate(0.6, -31.5); c.fillStyle = '#231b1c'; c.strokeStyle = '#231b1c'; c.lineWidth = 1.4; c.lineCap = 'round';
      c.beginPath(); c.ellipse(-3.2, -0.8, 1.8, 2.8, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(3.2, -0.8, 1.8, 2.8, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(0, 0, 1.5, 1.9, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(0, -1.4); c.lineTo(0, 4.4); c.moveTo(0, -1.8); c.quadraticCurveTo(-3.4, -6.2, -7, -4); c.moveTo(0, -1.8); c.quadraticCurveTo(3.4, -6.2, 7, -4);
      c.moveTo(0, 4.4); c.quadraticCurveTo(5.2, 7.2, 3.4, 10.6); c.moveTo(0, 4.4); c.quadraticCurveTo(-5.2, 7.2, -3.4, 10.6); c.moveTo(-2.2, 2.4); c.lineTo(-5.4, 1); c.moveTo(2.2, 2.4); c.lineTo(5.4, 1); c.stroke(); c.restore();
    } else if (id === 'courtney' || id === 'ali') {
      /* black tank top */
      c.fillStyle = '#15131a'; c.strokeStyle = outl; c.lineWidth = 1.9; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-shW + 2.6, -43); c.lineTo(-shW + 5.2, -43); c.lineTo(-5.8, -35.4); c.lineTo(5.8, -35.4); c.lineTo(shW - 5.2, -43); c.lineTo(shW - 2.6, -43); c.lineTo(waW - 0.8, -16.9); c.lineTo(-waW + 0.8, -16.9); c.closePath(); c.fill(); c.stroke();
    } else if (id === 'leon') {
      /* dark forge vest open at the chest */
      c.fillStyle = skin; c.beginPath(); c.moveTo(-4.2, -45.6); c.lineTo(4.2, -45.6); c.lineTo(0, -32); c.closePath(); c.fill();
      c.fillStyle = main; c.strokeStyle = outl; c.lineWidth = 2; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-shW + 0.8, -42.4); c.lineTo(-2.8, -44.6); c.lineTo(0, -32); c.lineTo(-waW + 0.8, -16.9); c.lineTo(-shW + 3.4, -39.5); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(shW - 0.8, -42.4); c.lineTo(2.8, -44.6); c.lineTo(0, -32); c.lineTo(waW - 0.8, -16.9); c.lineTo(shW - 3.4, -39.5); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#c98d3a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -32); c.lineTo(0, -18); c.stroke();
    } else if (id === 'april') {
      /* coral top with white flowers and lace trim */
      var fl = [[-4.2, -30, '#ffe7df'], [4, -27.4, '#ffd2c6'], [-1.2, -23, '#fff1e8'], [4.6, -35, '#ffe0d4'], [-5.4, -36.4, '#ffd8cc']];
      c.fillStyle = skin; c.beginPath(); c.moveTo(-5, -46.6); c.lineTo(5, -46.6); c.lineTo(0, -38); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(30,16,18,.55)'; c.lineWidth = 2.1; c.beginPath(); c.moveTo(-6, -38.6); c.quadraticCurveTo(0, -36, 6, -38.6); c.stroke();
      for (var fi = 0; fi < fl.length; fi++) { var fx = fl[fi][0] + flip * 1.1, fy = fl[fi][1]; c.fillStyle = fl[fi][2]; for (var pa = 0; pa < 5; pa++) { c.beginPath(); c.arc(fx + Math.cos(pa * TAU / 5) * 1.5, fy + Math.sin(pa * TAU / 5) * 1.5, 0.95, 0, TAU); c.fill(); } c.fillStyle = '#f2a23c'; c.beginPath(); c.arc(fx, fy, 0.75, 0, TAU); c.fill(); }
    } else if (id === 'clyde') {
      /* olive hoodie: neck opening, drawstrings, pocket */
      c.fillStyle = '#141310'; c.beginPath(); c.moveTo(-4.8, -46.6); c.quadraticCurveTo(0, -43, 4.8, -46.6); c.closePath(); c.fill();
      c.strokeStyle = shade(main, .7); c.lineWidth = 1.6; c.beginPath(); c.moveTo(-4.8, -42); c.lineTo(-6, -30); c.moveTo(4.8, -42); c.lineTo(6, -30); c.stroke();
      c.strokeStyle = 'rgba(20,24,14,.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6.6, -22); c.lineTo(6.6, -22); c.stroke();
      c.fillStyle = '#d9c9a8'; c.beginPath(); c.arc(-4.8, -42, 1, 0, TAU); c.fill(); c.beginPath(); c.arc(4.8, -42, 1, 0, TAU); c.fill();
    }
    if (id === 'ali') {
      c.strokeStyle = '#3a3532'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-0.8, -35.6); c.quadraticCurveTo(-3.4, -32, -4, -28.4); c.moveTo(0.8, -35.6); c.quadraticCurveTo(3.4, -32, 4, -28.4); c.stroke();
      rr(c, -3.8, -26.2, 3.8, 4.6, 1.4); c.fillStyle = '#15161a'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1; c.stroke();
      rr(c, 0, -26.2, 3.8, 4.6, 1.4); c.fillStyle = '#15161a'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1; c.stroke();
    } else if (id === 'courtney') {
      c.strokeStyle = 'rgba(225,228,235,.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-4.6, -41.4); c.quadraticCurveTo(0, -35.4, 4.6, -41.4); c.stroke();
      c.beginPath(); c.arc(flip * .5, -35.4, 1, 0, TAU); c.fillStyle = '#e6e8ee'; c.fill();
    }
    if (!female) { c.fillStyle = '#c98d3a'; c.fillRect(-waW, -18.4, waW * 2, 2.4); c.fillStyle = '#1a0e06'; c.fillRect(-2, -18.9, 4, 3.4); }

    /* arms: hoodie sleeves for Clyde, bare arms for the others, as in their portraits */
    var sleeve = id === 'clyde' ? main : null, armW = female ? 4.6 : 5.4, armO = armW + 3.4;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = outl; c.lineWidth = armO; c.beginPath(); c.moveTo(-(shW - 2), -38); c.lineTo((-(shW - 2) + lhx) / 2 - 1.4, (-38 + lhy) / 2); c.lineTo(lhx, lhy); c.stroke();
    c.strokeStyle = sleeve || skin; c.lineWidth = armW; c.beginPath(); c.moveTo(-(shW - 2), -38); c.lineTo((-(shW - 2) + lhx) / 2 - 1.4, (-38 + lhy) / 2); c.lineTo(lhx, lhy); c.stroke();
    if (id === 'leon') { c.strokeStyle = 'rgba(24,18,20,.78)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-(shW - 0.4), -36); c.lineTo(-(shW - 4.6), -35.4); c.moveTo(-(shW - 0.6), -33.6); c.lineTo(-(shW - 4.8), -33); c.moveTo(-(shW - 1), -31.4); c.lineTo(-(shW - 4.4), -30.8); c.stroke(); }
    c.strokeStyle = outl; c.lineWidth = armO + 0.4; c.beginPath(); c.moveTo(shW - 2, -38); c.lineTo(hx, hy); c.stroke();
    c.strokeStyle = sleeve || skin; c.lineWidth = armW + 0.3; c.beginPath(); c.moveTo(shW - 2, -38); c.lineTo(hx, hy); c.stroke();
    if (id === 'marcus') { c.strokeStyle = 'rgba(24,18,20,.7)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(shW - 1.6, -35.4); c.lineTo(shW + 1.8, -34.6); c.moveTo(shW - 1, -32.8); c.lineTo(shW + 2.4, -32); c.stroke(); }
    c.fillStyle = skin; c.beginPath(); c.arc(hx, hy, 2.6, 0, TAU); c.fill(); c.beginPath(); c.arc(lhx, lhy, 2.6, 0, TAU); c.fill();

    /* neck + head */
    c.fillStyle = skin; c.strokeStyle = outl; c.lineWidth = 1.8; c.beginPath(); c.rect(-2.8, -46.6, 5.6, 4.8); c.fill(); c.stroke();
    var hr = female ? 8.7 : 9.2;
    c.beginPath(); c.arc(0, -52, hr, 0, TAU); c.fillStyle = skin; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.2; c.stroke();

    if (id === 'leon') {
      /* grey beard, red bandana, backwards black cap */
      c.fillStyle = hair; c.beginPath(); c.ellipse(0, -47.6, 6, 4.2, 0, 0, Math.PI); c.fill();
      c.fillStyle = '#1c1c21'; c.strokeStyle = outl; c.lineWidth = 2; c.beginPath(); c.arc(0, -54, hr + 0.9, Math.PI * 1.03, Math.PI * 1.97); c.lineTo(7, -56.6); c.quadraticCurveTo(0, -61, -7, -56.6); c.closePath(); c.fill(); c.stroke();
      rr(c, -16.2, -59.6, 10, 3.8, 1.9); c.fillStyle = '#1c1c21'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1.8; c.stroke();
      c.fillStyle = '#b3232a'; c.strokeStyle = '#5a1014'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8, -57); c.quadraticCurveTo(0, -54.8, 8, -57); c.lineTo(7.6, -53.6); c.quadraticCurveTo(0, -51.6, -7.6, -53.6); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#b3232a'; c.beginPath(); c.moveTo(-7.8, -56); c.lineTo(-13, -52.6); c.lineTo(-10.2, -56); c.closePath(); c.fill();
    } else if (id === 'clyde') {
      /* grey beard and black ball cap */
      c.fillStyle = hair; c.beginPath(); c.ellipse(0, -47.4, 7.8, 5.8, 0, 0, Math.PI); c.fill();
      c.fillStyle = skin; c.beginPath(); c.ellipse(flip * 1.2, -49.4, 2.8, 1.7, 0, 0, TAU); c.fill();
      c.fillStyle = '#1f1f24'; c.beginPath(); c.arc(0, -54.4, hr + 0.8, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(flip * 2.6, -58.4); c.quadraticCurveTo(flip * 15, -57.4, flip * 12.4, -54.2); c.lineTo(flip * 2, -53.4); c.closePath(); c.fill(); c.strokeStyle = outl; c.lineWidth = 2; c.stroke();
    } else if (id === 'marcus') {
      /* short brown hair and stubble */
      c.fillStyle = hair; c.beginPath(); c.arc(0, -54, hr + 0.2, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fill();
      c.fillStyle = 'rgba(90,58,34,.55)'; c.beginPath(); c.ellipse(0, -47.6, 7.6, 5, 0, 0, Math.PI); c.fill();
      c.fillStyle = 'rgba(20,14,10,.2)'; c.beginPath(); c.ellipse(-8.4, -50.4, 1.6, 4, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(8.4, -50.4, 1.6, 4, 0, 0, TAU); c.fill();
    } else if (id === 'courtney') {
      /* shaved side and dark sweep */
      c.fillStyle = 'rgba(30,22,20,.3)'; c.beginPath(); c.arc(-3.8, -51.6, 4.6, 0, TAU); c.fill();
      c.fillStyle = hair; c.strokeStyle = outl; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-8.2, -55.6); c.quadraticCurveTo(-5, -62.6, 4.2, -60.6); c.quadraticCurveTo(10.6, -58.6, 10, -51.8); c.quadraticCurveTo(14.4, -43, 10, -34.6); c.quadraticCurveTo(8, -40, 8.4, -47); c.quadraticCurveTo(5.4, -53.4, -0.8, -54.6); c.quadraticCurveTo(-4.6, -55.4, -8.2, -55.6); c.closePath(); c.fill(); c.stroke();
    } else if (id === 'ali' || id === 'april') {
      /* wavy hair over the top and down both sides */
      c.fillStyle = hair; c.strokeStyle = outl; c.lineWidth = 1.8; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-8.4, -52.6); c.quadraticCurveTo(-9, -61.4, 0, -62.4); c.quadraticCurveTo(9, -61.4, 8.4, -52.6); c.quadraticCurveTo(5.6, -57.2, 0, -58); c.quadraticCurveTo(-5.6, -57.2, -8.4, -52.6); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-8.2, -55); c.quadraticCurveTo(-12.6, -48.6, -9.8, -41); c.quadraticCurveTo(-12.2, -35.6, -8.8, -29); c.quadraticCurveTo(-4.4, -36, -6, -43.4); c.quadraticCurveTo(-4.2, -50, -5, -56); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(8.2, -55); c.quadraticCurveTo(12.6, -48.6, 9.8, -41); c.quadraticCurveTo(12.2, -35.6, 8.8, -29); c.quadraticCurveTo(4.4, -36, 6, -43.4); c.quadraticCurveTo(4.2, -50, 5, -56); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = rgba(hair, .55); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-10.2, -44); c.quadraticCurveTo(-9.4, -38, -10, -32.6); c.moveTo(10, -48.4); c.quadraticCurveTo(10.4, -41, 9.8, -35); c.stroke();
    }

    /* face */
    var ex = 2 * flip * 0.45;
    if (female) {
      c.fillStyle = '#1a110d'; c.beginPath(); c.ellipse(-2.8 + ex, -51.8, 1.5, 1.8, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(2.8 + ex, -51.8, 1.5, 1.8, 0, 0, TAU); c.fill();
      c.strokeStyle = '#120b08'; c.lineWidth = 1.2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-4.3 + ex, -52); c.lineTo(-5.4 + ex, -53); c.moveTo(4.3 + ex, -52); c.lineTo(5.4 + ex, -53); c.stroke();
      c.strokeStyle = '#2a1a10'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-4.2 + ex, -54.6); c.quadraticCurveTo(-2.8 + ex, -55.4, -1 + ex, -54.6); c.moveTo(1 + ex, -54.6); c.quadraticCurveTo(2.8 + ex, -55.4, 4.2 + ex, -54.6); c.stroke();
      c.fillStyle = id === 'april' ? '#c05a52' : '#b34a44'; c.beginPath(); c.ellipse(flip * 1, -47, 2.4, 1.35, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(130,74,52,.55)'; for (var fk = 0; fk < 4; fk++) { c.beginPath(); c.arc((flip * (1 + fk * .9)) - (fk % 2 ? 3 : 4.6), -49.4 - (fk % 2) * 1, 0.5, 0, TAU); c.fill(); }
      if (id === 'courtney') { c.strokeStyle = '#1c1516'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(flip * 3.2, -49.8); c.lineTo(flip * 3.2, -46.4); c.moveTo(flip * 2.2, -48.8); c.lineTo(flip * 4.2, -48.8); c.stroke(); }
      if (id === 'ali') { c.fillStyle = '#1c1516'; for (var sk = 0; sk < 2; sk++) { var sx = flip * (4 + sk * 2.2), sy = -49 - sk * 1.6, sr = 1.35 - sk * .3; c.beginPath(); for (var sn = 0; sn < 8; sn++) { var sna = sn * Math.PI / 4, rn = sn % 2 ? sr * .42 : sr; if (sn === 0) c.moveTo(sx + Math.cos(sna) * rn, sy + Math.sin(sna) * rn); else c.lineTo(sx + Math.cos(sna) * rn, sy + Math.sin(sna) * rn); } c.closePath(); c.fill(); } }
    } else {
      c.fillStyle = '#22150f'; c.beginPath(); c.arc(-3.2 + ex, -52.4, 1.25, 0, TAU); c.fill(); c.beginPath(); c.arc(3.2 + ex, -52.4, 1.25, 0, TAU); c.fill();
      c.fillStyle = '#4f7ea8'; c.beginPath(); c.arc(-3.1 + ex, -52.3, 0.52, 0, TAU); c.fill(); c.beginPath(); c.arc(3.3 + ex, -52.3, 0.52, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(30,18,12,.8)'; c.lineWidth = 1.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-4.4 + ex, -54.4); c.lineTo(-1.2 + ex, -53.6); c.moveTo(1.2 + ex, -53.6); c.lineTo(4.4 + ex, -54.4); c.stroke();
      if (id !== 'clyde') { c.fillStyle = 'rgba(30,18,12,.6)'; c.beginPath(); c.ellipse(flip * .8, -47.6, 2.2, .8, 0, 0, TAU); c.fill(); }
    }

    /* weapon in hand (a second blade for Leon, a ninja star for Courtney) */
    drawHeroWeaponR(c, id, hx, hy, ang, glow, swinging, false, t);
    if (id === 'leon') { var a2 = swinging ? f - sweep * 0.82 : f - 0.42; drawHeroWeaponR(c, id, lhx, lhy, a2, glow, swinging, true, t); }
    else if (id === 'courtney') {
      c.save(); c.translate(lhx, lhy); c.rotate(t * 8);
      c.beginPath(); for (var nk = 0; nk < 8; nk++) { var nr = nk % 2 ? 1.9 : 5.4, na = nk * Math.PI / 4; if (nk === 0) c.moveTo(Math.cos(na) * nr, Math.sin(na) * nr); else c.lineTo(Math.cos(na) * nr, Math.sin(na) * nr); } c.closePath();
      c.fillStyle = '#3c4250'; c.fill(); c.strokeStyle = '#f4f8ff'; c.lineWidth = 1.1; c.stroke(); c.restore();
    } else if (id === 'april') {
      rr(c, -15, -21, 8.4, 9.6, 2.2); c.fillStyle = '#f0d9b0'; c.fill(); c.strokeStyle = outl; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#c0392f'; c.fillRect(-12.4, -19.2, 2.1, 5.6); c.fillRect(-14.4, -17.4, 6, 2.1);
    }
    c.restore();
  }

  function drawFighter(c, o) {
    var s = o.scale || 1, L = o.look || {}, pal = o.pal || {}, x = o.x, y = o.y, t = o.time || 0, f = o.facing || 0;
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(5,4,10,.42)'; c.beginPath(); c.ellipse(0, 3 * s, 16 * s, 6.4 * s, 0, 0, TAU); c.fill();
    if (o.isPlayer) {
      c.save(); c.globalCompositeOperation = 'lighter'; var g0 = c.createRadialGradient(0, 3 * s, 2, 0, 3 * s, 34 * s); g0.addColorStop(0, rgba(pal.ring || '#ffd05a', .34)); g0.addColorStop(1, rgba(pal.ring || '#ffd05a', 0)); c.fillStyle = g0; c.beginPath(); c.ellipse(0, 3 * s, 36 * s, 15 * s, 0, 0, TAU); c.fill(); c.restore();
    }
    if (o.isBoss) {
      var bc = o.skillColor || '#ff8a5c';
      c.strokeStyle = rgba(bc, o.phase === 2 ? (.5 + .25 * Math.sin(t * 8)) : .62); c.lineWidth = 2.6 * s; c.beginPath(); c.ellipse(0, 3 * s, 25 * s, 11 * s, 0, 0, TAU); c.stroke();
      if (o.phase === 2) { c.save(); c.globalCompositeOperation = 'lighter'; var gb = c.createRadialGradient(0, 3 * s, 2, 0, 3 * s, 40 * s); gb.addColorStop(0, rgba(bc, .32)); gb.addColorStop(1, rgba(bc, 0)); c.fillStyle = gb; c.beginPath(); c.ellipse(0, 3 * s, 42 * s, 18 * s, 0, 0, TAU); c.fill(); c.restore(); }
    } else if (o.isGeneral) {
      c.strokeStyle = rgba(pal.ring || '#ffd05a', .66); c.lineWidth = 2.2 * s; c.beginPath(); c.ellipse(0, 3 * s, 21 * s, 9 * s, 0, 0, TAU); c.stroke();
    }
    if (o.invuln > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,245,210,' + (0.35 + 0.3 * Math.sin(t * 16)) + ')'; c.lineWidth = 2.4 * s; c.beginPath(); c.arc(0, -34 * s, 36 * s, 0, TAU); c.stroke(); c.restore(); }
    var bob = o.moving ? Math.abs(Math.sin(o.runPhase || 0)) * 2.4 * s : Math.sin(t * 2.2 + (o.seed || 0)) * 0.8 * s;
    var lp = o.moving ? Math.sin(o.runPhase || 0) * 3.4 * s : 0;
    c.translate(0, -bob);
    var flip = Math.cos(f) < 0 ? -1 : 1;
    var skin = L.skin || '#d3a077', hair = L.hair || '#2a1b12', main = L.main || '#555b66', alt = L.alt || '#ddb04c';
    var hid = o.generalId || (o.gen && o.gen.id) || null;
    if (hid && D.GENERALS[hid]) {
      /* the six generals are drawn from their portraits, each with their own build, outfit and weapon */
      drawHeroFigure(c, o, s, hid, D.GENERALS[hid].look, pal, flip, t);
      if (o.hitFlash > 0) { c.save(); c.globalAlpha = Math.min(.55, o.hitFlash * 4); c.fillStyle = '#fff'; rr(c, -13 * s, -58 * s, 26 * s, 46 * s, 10 * s); c.fill(); c.restore(); }
      if (o.stun > 0) { c.fillStyle = '#ffe08a'; for (var k = 0; k < 3; k++) { var a = t * 6 + k * TAU / 3; c.beginPath(); c.arc(Math.cos(a) * 11 * s, -68 * s + Math.sin(a) * 4 * s, 2.2 * s, 0, TAU); c.fill(); } }
      c.restore();
      return;
    }
    /* legs + boots */
    c.fillStyle = shade(main, .44);
    rr(c, -8.6 * s + lp, -16 * s, 6.4 * s, 16 * s, 2.6 * s); c.fill();
    rr(c, 2.2 * s - lp, -16 * s, 6.4 * s, 16 * s, 2.6 * s); c.fill();
    c.fillStyle = '#231914'; rr(c, -9.4 * s + lp, -4.6 * s, 8.2 * s, 5.2 * s, 2 * s); c.fill(); rr(c, 1.2 * s - lp, -4.6 * s, 8.2 * s, 5.2 * s, 2 * s); c.fill();
    /* cape */
    if (o.isPlayer || o.isBoss || o.isGeneral) {
      c.fillStyle = o.isBoss ? shade('#7d1d24', .9) : shade(pal.dark || '#2a2f2a', .82);
      c.beginPath(); c.moveTo(-13 * s, -43 * s); c.quadraticCurveTo(-21 * s, -22 * s, -15 * s - flip * 4 * s, -6 * s); c.lineTo(15 * s - flip * 4 * s, -6 * s); c.quadraticCurveTo(21 * s, -22 * s, 13 * s, -43 * s); c.closePath(); c.fill();
    }
    /* torso */
    c.fillStyle = main; rr(c, -12 * s, -42 * s, 24 * s, 27 * s, 7 * s); c.fill();
    c.strokeStyle = 'rgba(8,6,12,.55)'; c.lineWidth = 1.4 * s; c.stroke();
    c.fillStyle = alt; rr(c, -12 * s, -22 * s, 24 * s, 5.4 * s, 2 * s); c.fill();
    c.fillStyle = shade(alt, .72); c.beginPath(); c.arc(0, -19.3 * s, 3.2 * s, 0, TAU); c.fill();
    /* shoulders */
    c.fillStyle = shade(main, 1.24); rr(c, -16.5 * s, -43 * s, 8 * s, 11 * s, 4 * s); c.fill(); rr(c, 8.5 * s, -43 * s, 8 * s, 11 * s, 4 * s); c.fill();
    c.fillStyle = alt; rr(c, -15.5 * s, -43.5 * s, 6 * s, 3.4 * s, 1.6 * s); c.fill(); rr(c, 9.5 * s, -43.5 * s, 6 * s, 3.4 * s, 1.6 * s); c.fill();
    /* arms + hands */
    c.fillStyle = shade(main, 1.08); rr(c, -17.5 * s, -34 * s, 6.5 * s, 15 * s, 3.2 * s); c.fill(); rr(c, 11 * s, -34 * s, 6.5 * s, 15 * s, 3.2 * s); c.fill();
    c.fillStyle = skin; c.beginPath(); c.arc(-14.3 * s, -19.2 * s, 3.3 * s, 0, TAU); c.fill(); c.beginPath(); c.arc(14.3 * s, -19.2 * s, 3.3 * s, 0, TAU); c.fill();
    /* head */
    c.fillStyle = skin; c.beginPath(); c.arc(0, -52 * s, 9.6 * s, 0, TAU); c.fill(); c.strokeStyle = 'rgba(8,6,12,.5)'; c.lineWidth = 1.3 * s; c.stroke();
    drawHair(c, L.gear || 'shortHair', s, hair, alt, main, skin);
    /* face */
    var ex = 2.2 * s * flip;
    c.fillStyle = '#22150f'; c.beginPath(); c.arc(-3.4 * s + ex * 0.5, -52.6 * s, 1.35 * s, 0, TAU); c.fill(); c.beginPath(); c.arc(3.4 * s + ex * 0.5, -52.6 * s, 1.35 * s, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(30,18,12,.75)'; c.lineWidth = 1.3 * s; c.lineCap = 'round';
    if (o.isBoss || o.isGeneral) { c.beginPath(); c.moveTo(-5 * s + ex * 0.4, -55.4 * s); c.lineTo(-1.6 * s + ex * 0.4, -54.4 * s); c.moveTo(5 * s + ex * 0.4, -55.4 * s); c.lineTo(1.6 * s + ex * 0.4, -54.4 * s); c.stroke(); }
    c.fillStyle = 'rgba(30,18,12,.6)'; c.beginPath(); c.ellipse(ex * 0.5, -48.2 * s, 2.4 * s, 0.9 * s, 0, 0, TAU); c.fill();
    if (o.hitFlash > 0) { c.save(); c.globalAlpha = Math.min(.55, o.hitFlash * 4); c.fillStyle = '#fff'; rr(c, -15 * s, -63 * s, 30 * s, 50 * s, 11 * s); c.fill(); c.restore(); }
    drawWeapons(c, o, s, main, alt);
    if (o.stun > 0) { c.fillStyle = '#ffe08a'; for (var k = 0; k < 3; k++) { var a = t * 6 + k * TAU / 3; c.beginPath(); c.arc(Math.cos(a) * 11 * s, -70 * s + Math.sin(a) * 4 * s, 2.2 * s, 0, TAU); c.fill(); } }
    c.restore();
  }

  /* ============================================================
     DRAWING — world pieces
     ============================================================ */
  function mobLook(B, u) {
    var pal = u.team === 'ally' ? B.palAlly : B.palEnemy, v = u.variant || 0;
    var mains = u.team === 'ally' ? [pal.main, pal.alt, '#8a6a3a', pal.odd] : [pal.main, pal.alt, '#5a2a3a', '#7a3a2a'];
    var skins = ['#d3a077', '#c99b78', '#b98a67', '#e0b290', '#a97b58'];
    var gears = ['shortHair', 'cap', 'longHair', 'bald'];
    return { main: mains[v % mains.length], alt: u.kind === 'brute' ? '#ffd9a8' : (u.team === 'ally' ? '#f2e2bc' : pal.glow), hair: ['#2a1b12', '#4b3421', '#141318', '#6b5b4a'][v % 4], skin: skins[v % skins.length], gear: gears[(v + (u.kind === 'archer' ? 2 : 0)) % gears.length] };
  }
  function fighterOpts(B, u, isPlayer) {
    var pal = u.team === 'ally' ? B.palAlly : B.palEnemy;
    var look = u.look || (u.gen && u.gen.look) || mobLook(B, u);
    var sc = isPlayer ? 1.12 : u.isBoss ? 1.52 : u.isGeneral ? 1.2 : u.kind === 'brute' ? 1.1 : 0.92;
    var facing = isPlayer ? u.facing : u.facing;
    return {
      x: u.x, y: u.y, look: look, pal: pal, scale: sc, facing: facing, runPhase: u.runPhase, moving: u.moving,
      swing: u.swing, swingDur: u.swingDur, swingSign: u.swingSign, weapon: u.weapon, team: u.team,
      isBoss: !!u.isBoss, isGeneral: !!u.isGeneral, isPlayer: !!isPlayer, generalId: u.generalId || (u.gen && u.gen.id) || null,
      phase: u.phase || 1, invuln: u.invuln || 0, time: B.time, seed: u.variant || 0, hitFlash: u.hitFlash || 0, stun: u.stun || 0, skillColor: u.skillColor
    };
  }
  function drawRider(c, B, p) {
    var t = B.time, x = p.x, y = p.y;
    c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(0, -18, 4, 0, -8, 86); g.addColorStop(0, 'rgba(200,248,255,.55)'); g.addColorStop(.5, 'rgba(120,200,255,.22)'); g.addColorStop(1, 'rgba(120,200,255,0)');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, -8, 86, 64, 0, 0, TAU); c.fill();
    /* jagged crack trail behind the rider */
    var back = p.facing + Math.PI, len = 96 + 26 * Math.sin(t * 14);
    c.strokeStyle = 'rgba(215,250,255,.85)'; c.lineWidth = 4.2; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(0, 0);
    for (var i = 1; i <= 6; i++) { var fr = 1 - i / 6; c.lineTo(Math.cos(back) * len * fr + Math.sin(t * 31 + i * 2.1) * 13, Math.sin(back) * len * 0.72 * fr + Math.cos(t * 27 + i * 1.7) * 10); }
    c.stroke();
    c.strokeStyle = 'rgba(255,224,138,.7)'; c.lineWidth = 2; c.stroke();
    for (var k = 0; k < 5; k++) { var a = t * 7 + k * TAU / 5, rr2 = 40 + 8 * Math.sin(t * 9 + k); c.fillStyle = k % 2 ? '#ffe08a' : '#bff6ff'; c.beginPath(); c.arc(Math.cos(a) * rr2, -18 + Math.sin(a) * rr2 * 0.45, 3.4, 0, TAU); c.fill(); }
    c.restore();
    drawFighter(c, fighterOpts(B, p, true));
    c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .16 + .06 * Math.sin(t * 16); c.fillStyle = '#bff6ff'; c.beginPath(); c.ellipse(0, -40, 22, 44, 0, 0, TAU); c.fill(); c.restore();
  }
  function drawPlate(c, B, u) {
    var isBoss = u.isBoss, y = u.y - (isBoss ? 128 : 102);
    c.save(); c.textAlign = 'center'; c.lineJoin = 'round';
    var nm = (u.name || '').toUpperCase(), col = isBoss ? '#ffe4d6' : (B.palAlly.ring || '#ffd05a');
    c.font = '700 ' + (isBoss ? 17 : 13.5) + 'px "Barlow Condensed", Impact, sans-serif'; c.lineWidth = 4.5; c.strokeStyle = 'rgba(8,6,12,.86)'; c.strokeText(nm, u.x, y); c.fillStyle = col; c.fillText(nm, u.x, y);
    var bw = isBoss ? 124 : 76, bh = isBoss ? 7.5 : 5.5, by = y + 6;
    c.fillStyle = 'rgba(6,5,10,.78)'; rr(c, u.x - bw / 2, by, bw, bh, 3); c.fill();
    var f = clamp(u.hp / u.maxHp, 0, 1); c.fillStyle = isBoss ? (u.phase === 2 ? '#ffb054' : '#ff5a36') : (B.palAlly.ring || '#ffd05a'); rr(c, u.x - bw / 2 + 1, by + 1, Math.max(1, (bw - 2) * f), bh - 2, 2); c.fill();
    if (isBoss && u.title) { c.font = '700 10px "Barlow Condensed", sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(8,6,12,.86)'; var ti = u.title.toUpperCase() + (u.phase === 2 ? ' · ENRAGED' : ''); c.strokeText(ti, u.x, y + 22); c.fillStyle = u.phase === 2 ? '#ffd58a' : '#ffb9a6'; c.fillText(ti, u.x, y + 22); }
    c.restore();
  }
  function drawOutposts(c, B) {
    var sq = 0.72, t = B.time;
    for (var i = 0; i < B.outposts.length; i++) {
      var op = B.outposts[i], R = op.r, ally = op.owner === 'ally', ownerCol = ally ? (B.palAlly.ring || '#ffd05a') : '#ff6a52';
      c.save();
      c.lineWidth = 5; c.strokeStyle = rgba(ownerCol, .55); c.setLineDash(ally ? [] : [14, 10]); c.beginPath(); c.ellipse(op.x, op.y, R, R * sq, 0, 0, TAU); c.stroke(); c.setLineDash([]);
      var g = c.createRadialGradient(op.x, op.y, 10, op.x, op.y, R); g.addColorStop(0, rgba(ownerCol, ally ? .16 : .07)); g.addColorStop(1, rgba(ownerCol, 0)); c.fillStyle = g; c.beginPath(); c.ellipse(op.x, op.y, R, R * sq, 0, 0, TAU); c.fill();
      if (ally) {
        c.strokeStyle = rgba(B.palAlly.glow, .3 + .2 * Math.sin(t * 3)); c.lineWidth = 2; c.beginPath(); c.ellipse(op.x, op.y, R * (0.9 + 0.05 * Math.sin(t * 2)), R * sq * (0.9 + 0.05 * Math.sin(t * 2)), 0, 0, TAU); c.stroke();
        if (op.pulse > 0) { c.strokeStyle = rgba(B.palAlly.glow, Math.min(1, op.pulse * .7)); c.lineWidth = 8; var pr = (1.2 - op.pulse); c.beginPath(); c.ellipse(op.x, op.y, R + pr * 120, R * sq + pr * 86, 0, 0, TAU); c.stroke(); }
      }
      if (!ally && op.progress > 0) {
        c.lineCap = 'round'; c.strokeStyle = 'rgba(255,243,208,.95)'; c.lineWidth = 8; c.beginPath(); c.ellipse(op.x, op.y, R, R * sq, 0, -Math.PI / 2, -Math.PI / 2 + TAU * op.progress); c.stroke();
        c.strokeStyle = rgba(B.palAlly.main, .95); c.lineWidth = 4; c.beginPath(); c.ellipse(op.x, op.y, R, R * sq, 0, -Math.PI / 2, -Math.PI / 2 + TAU * op.progress); c.stroke();
      }
      /* flag pole + waving banner */
      var fx = op.x, fy = op.y + 6;
      c.strokeStyle = '#2a1c14'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 92); c.stroke();
      c.fillStyle = '#c9a15a'; c.beginPath(); c.arc(fx, fy - 96, 6, 0, TAU); c.fill();
      c.fillStyle = ally ? (B.palAlly.main || '#e3b34c') : '#a52a35';
      c.beginPath(); c.moveTo(fx + 3, fy - 92); c.quadraticCurveTo(fx + 28, fy - 92 + Math.sin(t * 3 + i) * 5, fx + 58, fy - 82 + Math.sin(t * 3 + 1 + i) * 4); c.lineTo(fx + 54, fy - 52); c.quadraticCurveTo(fx + 28, fy - 60 + Math.sin(t * 3 + i) * 4, fx + 3, fy - 60); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(8,6,12,.5)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = rgba(ally ? B.palAlly.glow : '#ffb9a0', .92); c.beginPath(); c.moveTo(fx + 29, fy - 86); c.lineTo(fx + 37, fy - 76); c.lineTo(fx + 29, fy - 66); c.lineTo(fx + 21, fy - 76); c.closePath(); c.fill();
      /* labels */
      c.textAlign = 'center'; c.font = '800 15px "Barlow Condensed", Impact, sans-serif'; c.lineWidth = 4.5; c.strokeStyle = 'rgba(6,5,10,.86)'; c.strokeText(op.name.toUpperCase(), op.x, op.y + 12); c.fillStyle = ally ? '#ffe9b0' : '#ffd2c2'; c.fillText(op.name.toUpperCase(), op.x, op.y + 12);
      var sub = ally ? 'HELD' : (op.progress > 0.01 ? 'CAPTURING ' + Math.round(op.progress * 100) + '%' : 'ENEMY OUTPOST');
      c.font = '700 11.5px "Barlow Condensed", sans-serif'; c.lineWidth = 3.5; c.strokeText(sub, op.x, op.y + 27); c.fillStyle = ally ? '#8ff0c0' : (op.progress > 0.01 ? '#fff3d0' : '#ff9c86'); c.fillText(sub, op.x, op.y + 27);
      if (!ally && op.contested) {
        var msg = 'HOLD THE RING'; c.font = '800 14px "Barlow Condensed", Impact, sans-serif'; var tw = c.measureText(msg).width + 26, py = op.y - 140 + Math.sin(t * 6) * 3;
        c.fillStyle = 'rgba(10,7,16,.86)'; rr(c, op.x - tw / 2, py - 13, tw, 22, 11); c.fill(); c.strokeStyle = rgba(B.palAlly.glow, .8); c.lineWidth = 1.6; c.stroke();
        c.fillStyle = B.palAlly.glow; c.fillText(msg, op.x, py + 3);
      }
      c.restore();
    }
  }
  function drawTelegraphs(c, B) {
    var sq = 0.72, t = B.time;
    for (var i = 0; i < B.telegraphs.length; i++) {
      var q = B.telegraphs[i], u = clamp(q.t / q.delay, 0, 1), col = q.color || (q.team === 'enemy' ? '#ff8a5c' : '#ffd76a');
      c.save();
      c.strokeStyle = rgba(col, .55 + .3 * Math.sin(t * 22 + i)); c.lineWidth = q.team === 'enemy' ? 4.5 : 3.5; c.beginPath(); c.ellipse(q.x, q.y, q.r, q.r * sq, 0, 0, TAU); c.stroke();
      c.fillStyle = rgba(col, .09 + .19 * u); c.beginPath(); c.ellipse(q.x, q.y, q.r, q.r * sq, 0, 0, TAU); c.fill();
      c.fillStyle = rgba(col, .16 + .22 * u); c.beginPath(); c.ellipse(q.x, q.y, Math.max(1, q.r * u), Math.max(1, q.r * u * sq), 0, 0, TAU); c.fill();
      c.strokeStyle = rgba('#fff6e6', u > 0.68 ? .85 : .3); c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y, Math.max(1, q.r * u), Math.max(1, q.r * u * sq), 0, 0, TAU); c.stroke();
      c.fillStyle = rgba('#fff6e6', .82); c.strokeStyle = rgba('#fff6e6', .85); c.lineWidth = 3; c.lineCap = 'round';
      if (q.kind === 'crate') { c.save(); c.translate(q.x, q.y); c.beginPath(); c.rect(-14, -10, 28, 20); c.stroke(); c.beginPath(); c.moveTo(-14, -10); c.lineTo(14, 10); c.moveTo(14, -10); c.lineTo(-14, 10); c.stroke(); c.restore(); }
      else if (q.kind === 'volley') { c.save(); c.translate(q.x, q.y); c.rotate(t * 0.7 + i); c.beginPath(); for (var vs = 0; vs < 8; vs++) { var vr = vs % 2 ? 7 : 19, va = vs * Math.PI / 4; if (vs === 0) c.moveTo(Math.cos(va) * vr, Math.sin(va) * vr); else c.lineTo(Math.cos(va) * vr, Math.sin(va) * vr); } c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.stroke(); c.restore(); }
      else if (q.kind === 'rabbit') { c.beginPath(); c.ellipse(q.x - 6, q.y - 9, 4, 12, -.3, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(q.x + 6, q.y - 9, 4, 12, .3, 0, TAU); c.stroke(); c.beginPath(); c.arc(q.x, q.y + 4, 9, 0, TAU); c.stroke(); }
      else if (q.kind === 'charge') { c.beginPath(); c.moveTo(q.x - 13, q.y - 8); c.lineTo(q.x - 1, q.y); c.lineTo(q.x - 13, q.y + 8); c.moveTo(q.x + 1, q.y - 8); c.lineTo(q.x + 13, q.y); c.lineTo(q.x + 1, q.y + 8); c.stroke(); }
      else { c.beginPath(); c.moveTo(q.x, q.y - 12); c.lineTo(q.x, q.y + 12); c.moveTo(q.x - 12, q.y); c.lineTo(q.x + 12, q.y); c.stroke(); }
      c.restore();
    }
  }
  function drawPickups(c, B) {
    for (var i = 0; i < B.pickups.length; i++) {
      var pk = B.pickups[i], bob = Math.sin(pk.t * 4 + i) * 4, heal = pk.type === 'heal', col = heal ? '#7af0b0' : '#8ff3ff';
      c.save(); c.translate(pk.x, pk.y + bob); c.globalAlpha = pk.life < 2 ? clamp(pk.life / 2, 0.2, 1) : 1;
      c.save(); c.globalCompositeOperation = 'lighter'; var g = c.createRadialGradient(0, 0, 2, 0, 0, 30); g.addColorStop(0, rgba(col, .5)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fill(); c.restore();
      c.fillStyle = 'rgba(5,4,10,.35)'; c.beginPath(); c.ellipse(0, 16 - bob, 13, 5, 0, 0, TAU); c.fill();
      if (heal) {
        c.fillStyle = '#f2fff7'; rr(c, -11, -11, 22, 22, 6); c.fill(); c.strokeStyle = '#1f7a4c'; c.lineWidth = 2.4; c.stroke();
        c.fillStyle = '#2fbf78'; rr(c, -3, -8, 6, 16, 1.5); c.fill(); rr(c, -8, -3, 16, 6, 1.5); c.fill();
      } else {
        c.save(); c.rotate(pk.t * 1.4); c.fillStyle = '#e8fcff'; c.beginPath(); c.moveTo(0, -13); c.lineTo(10, 0); c.lineTo(0, 13); c.lineTo(-10, 0); c.closePath(); c.fill(); c.strokeStyle = '#2a8fb0'; c.lineWidth = 2.2; c.stroke(); c.fillStyle = '#8ff3ff'; c.beginPath(); c.moveTo(0, -6); c.lineTo(5, 0); c.lineTo(0, 6); c.lineTo(-5, 0); c.closePath(); c.fill(); c.restore();
      }
      c.restore();
    }
  }
  function drawProjectiles(c, B) {
    c.save();
    for (var i = 0; i < B.projectiles.length; i++) {
      var pr = B.projectiles[i];
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba(pr.color, .55); c.lineWidth = pr.big ? 7 : 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(pr.x - pr.vx * 0.028, pr.y - pr.vy * 0.028); c.lineTo(pr.x, pr.y); c.stroke();
      if (pr.star) {
        /* spinning steel ninja star with a short gold trail */
        c.save(); c.translate(pr.x, pr.y); c.rotate((B.time || 0) * 22 * (pr.vx < 0 ? -1 : 1) + i);
        var so = pr.big ? 11 : 8, si = so * 0.45;
        c.beginPath(); for (var sn = 0; sn < 8; sn++) { var sr = sn % 2 ? si : so, sa = sn * Math.PI / 4; if (sn === 0) c.moveTo(Math.cos(sa) * sr, Math.sin(sa) * sr); else c.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr); } c.closePath();
        c.fillStyle = '#3c4250'; c.fill(); c.strokeStyle = '#f4f8ff'; c.lineWidth = 1.6; c.stroke();
        c.beginPath(); c.arc(0, 0, si * 0.5, 0, TAU); c.fillStyle = '#0d0f14'; c.fill();
        c.restore();
      } else {
        c.fillStyle = pr.color; c.beginPath(); c.arc(pr.x, pr.y, pr.big ? 7 : 4.2, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(pr.x, pr.y, pr.big ? 3 : 2, 0, TAU); c.fill();
      }
    }
    c.restore();
  }
  function drawEffects(c, B) {
    for (var i = 0; i < B.effects.length; i++) {
      var e = B.effects[i], u = clamp(e.t / e.life, 0, 1), inv = 1 - u;
      if (e.type === 'ring') {
        var r = lerp(e.r0, e.r1, 1 - inv * inv);
        c.save();
        if (e.fill) { c.fillStyle = rgba(e.color, .15 * inv); c.beginPath(); c.ellipse(e.x, e.y, r, r * 0.72, 0, 0, TAU); c.fill(); }
        c.strokeStyle = rgba(e.color, .88 * inv); c.lineWidth = Math.max(1, e.width * (1 - u * 0.65)); c.beginPath(); c.ellipse(e.x, e.y, r, r * 0.72, 0, 0, TAU); c.stroke(); c.restore();
      } else if (e.type === 'slash') {
        c.save(); c.translate(e.x, e.y); c.rotate(e.angle);
        if (e.kind === 'star') {
          c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
          c.strokeStyle = rgba(e.color, .55 * inv); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, e.reach * 0.72, -0.55, 0.55); c.stroke();
          var sr0 = 15 * (0.55 + 0.45 * inv) * (e.reach / 90 + 0.4);
          c.save(); c.translate(e.reach * 0.34, 0); c.rotate(u * 3 + e.angle * 2);
          c.beginPath(); for (var sn = 0; sn < 8; sn++) { var sr = sn % 2 ? sr0 * 0.42 : sr0, sa = sn * Math.PI / 4; if (sn === 0) c.moveTo(Math.cos(sa) * sr, Math.sin(sa) * sr); else c.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr); } c.closePath();
          c.fillStyle = rgba('#fff6e0', .85 * inv); c.fill(); c.strokeStyle = rgba(e.color, .9 * inv); c.lineWidth = 1.8; c.stroke(); c.restore();
        }
        else {
          c.lineCap = 'round'; c.strokeStyle = rgba(e.color, .86 * inv); c.lineWidth = e.width * (1 - u * 0.7); c.beginPath(); c.arc(0, 0, e.reach * 0.78, -e.half, e.half); c.stroke();
          c.strokeStyle = rgba('#fff6e6', .5 * inv); c.lineWidth = Math.max(1, e.width * 0.28); c.beginPath(); c.arc(0, 0, e.reach * 0.9, -e.half * 0.82, e.half * 0.82); c.stroke();
          if (e.kind === 'heavy') { c.strokeStyle = rgba(e.color, .32 * inv); c.lineWidth = e.width * 2.2 * (1 - u * 0.6); c.beginPath(); c.arc(0, 0, e.reach * 0.64, -e.half * 0.74, e.half * 0.74); c.stroke(); }
        }
        c.restore();
      } else if (e.type === 'trail') {
        c.save(); c.globalCompositeOperation = 'lighter'; var tr = e.width * (1 + u * 0.6); c.fillStyle = rgba(e.color, .28 * inv * inv); c.beginPath(); c.ellipse(e.x, e.y, tr, tr * 0.6, 0, 0, TAU); c.fill(); c.restore();
      } else if (e.type === 'rabbit') {
        var sc = 1 + u * 0.95, a = inv;
        c.save(); c.translate(e.x, e.y - 20 * sc); c.globalCompositeOperation = 'lighter';
        c.strokeStyle = rgba(e.color, .78 * a); c.fillStyle = rgba(e.color, .16 * a); c.lineWidth = 6 * (1 - u * 0.4);
        c.beginPath(); c.ellipse(-23 * sc, -48 * sc, 14 * sc, 40 * sc, -.22, 0, TAU); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(23 * sc, -48 * sc, 14 * sc, 40 * sc, .22, 0, TAU); c.fill(); c.stroke();
        c.beginPath(); c.arc(0, 0, 36 * sc, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = rgba(e.color, .95 * a); c.beginPath(); c.arc(-13 * sc, -5 * sc, 5.5 * sc, 0, TAU); c.fill(); c.beginPath(); c.arc(13 * sc, -5 * sc, 5.5 * sc, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(-14 * sc, 12 * sc); c.lineTo(-6 * sc, 20 * sc); c.lineTo(0, 13 * sc); c.lineTo(6 * sc, 20 * sc); c.lineTo(14 * sc, 12 * sc); c.stroke();
        c.restore();
      }
    }
  }
  function drawRiftLive(c, B) {
    var t = B.time, pts = B.rift.pts, ride = B.player.rideTimer > 0, pulse = .5 + .22 * Math.sin(t * 2.3), i, p;
    function path(list) { c.beginPath(); for (var n = 0; n < list.length; n++) { if (n === 0) c.moveTo(list[n].x, list[n].y); else c.lineTo(list[n].x, list[n].y); } }
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = rgba('#6a5cff', .10 + pulse * .08 + (ride ? .08 : 0)); c.lineWidth = 54; path(pts); c.stroke();
    c.strokeStyle = rgba('#7fe8ff', .16 + pulse * .10 + (ride ? .1 : 0)); c.lineWidth = 22; path(pts); c.stroke();
    c.strokeStyle = rgba('#fff2d0', .36 + pulse * .34 + (ride ? .2 : 0)); c.lineWidth = 3.2 + Math.sin(t * 7) * 0.8; path(pts); c.stroke();
    c.strokeStyle = rgba('#8fe9ff', .2 + pulse * .2); c.lineWidth = 2.2; for (i = 0; i < B.rift.forks.length; i++) { path(B.rift.forks[i]); c.stroke(); }
    if (ride) { c.strokeStyle = rgba('#ffe08a', .5 + .3 * Math.sin(t * 12)); c.lineWidth = 8; path(pts); c.stroke(); }
    for (i = 0; i < pts.length; i += 2) { p = pts[i]; c.fillStyle = rgba(i % 4 ? '#9ff3ff' : '#ffe08a', .26 + .24 * Math.sin(t * 3 + i)); c.beginPath(); c.arc(p.x + Math.sin(t * 1.6 + i) * 26, (p.y + t * 34) % WORLD.h, 2.4, 0, TAU); c.fill(); }
    c.restore();
  }

  /* ============================================================
     DRAWING — full frame
     ============================================================ */
  function drawBattle(B) {
    var c = ctx, w = VIEW.w, h = VIEW.h, zoom = VIEW.zoom, i;
    c.setTransform(VIEW.dpr, 0, 0, VIEW.dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    var halfW = w / (2 * zoom), halfH = h / (2 * zoom);
    var camX = WORLD.w <= halfW * 2 ? WORLD.w / 2 : clamp(B.camera.x, halfW, WORLD.w - halfW);
    var camY = WORLD.h <= halfH * 2 ? WORLD.h / 2 : clamp(B.camera.y + 30, halfH, WORLD.h - halfH);
    var shx = (Math.random() * 2 - 1) * B.shake, shy = (Math.random() * 2 - 1) * B.shake;
    c.save(); c.translate(w / 2 + shx, h / 2 + shy); c.scale(zoom, zoom); c.translate(-camX, -camY);
    var vx0 = camX - halfW - 90, vx1 = camX + halfW + 90, vy0 = camY - halfH - 120, vy1 = camY + halfH + 110;
    if (B.terrain) c.drawImage(B.terrain, 0, 0, WORLD.w, WORLD.h); else { c.fillStyle = '#1c1726'; c.fillRect(0, 0, WORLD.w, WORLD.h); }
    drawRiftLive(c, B);
    drawOutposts(c, B);
    drawTelegraphs(c, B);
    drawPickups(c, B);
    var p = B.player;
    if (p.afterimages.length) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (i = 0; i < p.afterimages.length; i++) { var af = p.afterimages[i], au = 1 - af.t / af.life; c.fillStyle = rgba(p.rideTimer > 0 ? '#8ff3ff' : (B.palAlly.glow || '#ffe08a'), 0.22 * au); c.beginPath(); c.ellipse(af.x, af.y - 14, 14, 27, 0, 0, TAU); c.fill(); }
      c.restore();
    }
    var list = [];
    for (i = 0; i < B.units.length; i++) { var u = B.units[i]; if (u.dead) continue; if (u.x < vx0 - 50 || u.x > vx1 + 50 || u.y < vy0 - 50 || u.y > vy1 + 60) continue; list.push(u); }
    if (!p.dead) list.push(p);
    list.sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      if (e === p) { if (p.rideTimer > 0) drawRider(c, B, p); else drawFighter(c, fighterOpts(B, p, true)); }
      else { drawFighter(c, fighterOpts(B, e, false)); if (e.isBoss || e.isGeneral) drawPlate(c, B, e); }
    }
    drawProjectiles(c, B);
    drawEffects(c, B);
    c.save();
    for (i = 0; i < B.particles.length; i++) { var q = B.particles[i], qu = 1 - q.t / q.life; c.globalAlpha = qu; c.fillStyle = q.color; c.beginPath(); c.arc(q.x, q.y, Math.max(0.6, q.size * (0.35 + 0.65 * qu)), 0, TAU); c.fill(); }
    c.restore();
    c.save(); c.textAlign = 'center'; c.lineJoin = 'round';
    for (i = 0; i < B.floaters.length; i++) {
      var f = B.floaters[i], fu = clamp(f.t / f.life, 0, 1), fa = fu < 0.72 ? 1 : 1 - (fu - 0.72) / 0.28;
      c.globalAlpha = clamp(fa, 0, 1); c.font = '800 ' + f.size + 'px ' + (f.heavy ? '"Anton", Impact, sans-serif' : '"Barlow Condensed", Impact, sans-serif');
      c.lineWidth = f.heavy ? 5 : 4; c.strokeStyle = 'rgba(8,6,12,.86)'; c.strokeText(f.text, f.x, f.y); c.fillStyle = f.color; c.fillText(f.text, f.x, f.y);
    }
    c.restore();
    c.restore();
    drawObjectiveArrow(c, B, camX, camY, halfW, halfH, w, h);
  }

  function fitCanvas() {
    var vw = window.innerWidth || document.documentElement.clientWidth || 1280, vh = window.innerHeight || document.documentElement.clientHeight || 720;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    VIEW.w = vw; VIEW.h = vh; VIEW.dpr = dpr; canvas.width = Math.max(1, Math.round(vw * dpr)); canvas.height = Math.max(1, Math.round(vh * dpr));
    var z = clamp(Math.min(vw / 760, vh / 760), 0.62, 1.05);
    z = Math.max(z, vw / WORLD.w * 1.02, vh / WORLD.h * 1.02);
    VIEW.zoom = z;
  }

  function frame(ts) {
    if (!G.battle || G.screen !== 'battle') { rafStarted = false; lastTs = 0; return; }
    var B = G.battle;
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)); lastTs = ts;
    if (B.state === 'intro') {
      B.time += dt; B.introTimer -= dt; updateCamera(B, dt); updateMessages(B, dt); updateEffects(B, dt);
      if (B.introTimer <= 0) startPlay(B);
    } else if (B.state === 'play') {
      updateBattle(B, dt);
    } else if (B.state === 'won') {
      B.time += dt; B.endTimer += dt; updateUnits(B, dt); separateUnits(B); updateProjectiles(B, dt); updateEffects(B, dt); updateMessages(B, dt); updateCamera(B, dt);
      if (!B.resultShown && B.endTimer >= 1.3) { B.resultShown = true; showResult(B); }
    } else if (B.state === 'lost') {
      B.time += dt; B.endTimer -= dt; updateUnits(B, dt); updateProjectiles(B, dt); updateEffects(B, dt); updateMessages(B, dt);
      if (!B.resultShown && B.endTimer <= 0) { B.resultShown = true; showDefeat(B); }
    }
    drawBattle(B);
    updateHUD(B);
    if (VIEW.w >= 900) updateMinimap(B);
    requestAnimationFrame(frame);
  }

  function startPlay(B) {
    if (!G.battle || G.battle !== B) return;
    B.state = 'play'; lastTs = 0;
    $('stageCard').classList.remove('on');
    setTimeout(function () { if (G.battle === B && B.state !== 'intro') $('stageCard').classList.add('hidden'); }, 460);
    $('battleUI').classList.remove('hidden');
    var g = B.player.gen, team = D.TEAMS[B.side];
    $('hudFace').src = g.img; $('hudFace').alt = g.name; $('hudName').textContent = g.name.toUpperCase(); $('hudRole').textContent = g.title.toUpperCase() + ' · TEAM ' + team.short;
    $('bossPanel').innerHTML = ''; $('bossPanel').classList.add('hidden');
    Sound.ensure(); Sound.startMusic();
    showBanner(B, 'BATTLE 0' + B.stage.num, 'TAKE THE FIELD', 'Rout ' + B.stage.koGoal + ' enemies · Take ' + B.outposts.length + ' outposts · Break the other side.', '', 2.7);
    var mates = D.TEAM_ROSTER[B.side].filter(function (id) { return id !== B.generalId; });
    if (mates.length) queueRadio(B, D.GENERALS[mates[0]].name, D.GENERALS[mates[0]].banter.start, 3.4);
    setTimeout(function () { if (G.battle === B && B.state === 'play') queueRadio(B, g.name, g.banter.start, 3.4); }, 2300);
  }

  /* ============================================================
     HUD + MINIMAP
     ============================================================ */
  function setCd(btnId, cdId, rem, active) {
    var btn = $(btnId), cd = $(cdId); if (!btn || !cd) return;
    if (active && rem > 0.05) { btn.classList.add('cooling'); cd.classList.add('on'); cd.textContent = rem >= 2 ? String(Math.ceil(rem)) : rem.toFixed(1); }
    else { btn.classList.remove('cooling'); cd.classList.remove('on'); cd.textContent = ''; }
  }
  function updateHUD(B) {
    var p = B.player, g = p.gen, i;
    var hpPct = clamp(p.hp / p.maxHp * 100, 0, 100);
    $('hpFill').style.width = hpPct.toFixed(1) + '%'; $('hpText').textContent = Math.max(0, Math.ceil(p.hp)) + ' / ' + Math.round(p.maxHp);
    $('hpBar').classList.toggle('low', hpPct < 30);
    var sb = $('schismBar'); sb.classList.toggle('full', p.rideTimer <= 0 && B.schism >= 100); sb.classList.toggle('riding', p.rideTimer > 0);
    $('schismFill').style.width = clamp(B.schism, 0, 100).toFixed(1) + '%';
    $('schismText').textContent = p.rideTimer > 0 ? 'RIDING THE SCHISM · ' + Math.ceil(p.rideTimer) + 's' : (B.schism >= 100 ? 'RIDE READY — PRESS R' : 'SCHISM ' + Math.floor(B.schism) + '%');
    var koPct = clamp(B.ko / B.stage.koGoal, 0, 1), capPct = clamp(B.captured / B.outpostsReq, 0, 1);
    if (B.phase === 'rout') {
      $('objKicker').textContent = 'PHASE 1 · BREAK THE PARK';
      $('objText').textContent = B.ko >= B.stage.koGoal ? (B.captured >= B.outpostsReq ? 'The other side is coming' : 'Take the outposts: ' + B.captured + ' / ' + B.outpostsReq) : ('Rout the horde: ' + Math.min(B.ko, B.stage.koGoal) + ' / ' + B.stage.koGoal + (B.captured >= B.outpostsReq ? ' · Outposts held' : ' · Outposts ' + B.captured + ' / ' + B.outpostsReq));
      $('objProgFill').style.width = ((koPct * 0.5 + capPct * 0.5) * 100).toFixed(1) + '%';
    } else if (B.phase === 'bossIntro') {
      $('objKicker').textContent = 'PHASE 2 · THE OTHER SIDE'; $('objText').textContent = 'Brace for the enemy general'; $('objProgFill').style.width = '100%';
    } else {
      $('objKicker').textContent = 'PHASE 2 · HUNT THE GENERAL';
      $('objText').textContent = B.bosses.length > 1 ? 'Defeat both enemy generals' : 'Defeat ' + (B.bosses[0] && B.bosses[0].isVanguard && !B.bosses[0].dead ? 'the vanguard captain' : 'the enemy general');
      $('objProgFill').style.width = '100%';
    }
    $('objProg').textContent = 'KO ' + B.ko + ' / ' + B.stage.koGoal + ' · OUTPOSTS ' + B.captured + ' / ' + B.outpostsReq;
    var en = 0, al = 1; for (i = 0; i < B.units.length; i++) { var u = B.units[i]; if (u.dead) continue; if (u.team === 'enemy') en += u.isBoss ? 8 : 1; else al += u.isGeneral ? 6 : 1; }
    $('moraleFill').style.width = (clamp(al / (al + en), 0.04, 0.96) * 100).toFixed(1) + '%';
    $('koNum').textContent = B.ko; $('timeNum').textContent = fmtTime(B.time);
    var ce = $('combo'), cn = $('comboNum'), cl = ce.querySelector('span');
    if (p.rideTimer > 0) { ce.classList.add('on'); ce.classList.add('ride'); cn.textContent = 'RIDE'; cl.textContent = 'RIDING THE SCHISM'; }
    else if (B.combo >= 2 && B.state === 'play') { ce.classList.add('on'); ce.classList.remove('ride'); cn.textContent = B.combo; cl.textContent = 'COMBO'; }
    else { ce.classList.remove('on'); ce.classList.remove('ride'); }
    for (i = 0; i < B.bosses.length; i++) {
      var b = B.bosses[i]; if (!b._fill) continue;
      b._fill.style.width = (b.dead ? 0 : clamp(b.hp / b.maxHp, 0, 1) * 100).toFixed(1) + '%';
      if (b._row) b._row.classList.toggle('phase2', b.phase === 2 && !b.dead);
      if (b._state) b._state.textContent = b.dead ? 'DOWN' : (b.phase === 2 ? 'PHASE II' : 'PHASE I');
    }
    var ok = B.state === 'play' && !p.dead;
    setCd('btnS1', 'cdS1', p.cd1, ok); setCd('btnS2', 'cdS2', p.cd2, ok);
    setCd('btnDodge', 'cdDodge', p.dodgeCd, ok);
    $('btnRide').classList.toggle('full', p.rideTimer <= 0 && B.schism >= 100); $('btnRide').classList.toggle('riding', p.rideTimer > 0);
  }
  function updateMinimap(B) {
    var cvs = $('minimap'); if (!cvs) return; var mc = cvs.getContext('2d'); if (!mc) return;
    var mw = cvs.width, mh = cvs.height, sx = mw / WORLD.w, sy = mh / WORLD.h, i;
    mc.clearRect(0, 0, mw, mh); mc.fillStyle = '#201812'; mc.fillRect(0, 0, mw, mh);
    mc.fillStyle = B.side === 'leon' ? 'rgba(227,179,76,.16)' : 'rgba(255,90,78,.16)'; mc.fillRect(0, 0, mw / 2, mh);
    mc.fillStyle = B.side === 'leon' ? 'rgba(255,90,78,.16)' : 'rgba(227,179,76,.16)'; mc.fillRect(mw / 2, 0, mw / 2, mh);
    mc.strokeStyle = 'rgba(150,238,255,.85)'; mc.lineWidth = 2; mc.beginPath();
    B.rift.pts.forEach(function (q, n) { if (!n) mc.moveTo(q.x * sx, q.y * sy); else mc.lineTo(q.x * sx, q.y * sy); }); mc.stroke();
    for (i = 0; i < B.outposts.length; i++) {
      var op = B.outposts[i], ox = op.x * sx, oy = op.y * sy;
      mc.fillStyle = op.owner === 'ally' ? (B.palAlly.main || '#e3b34c') : '#ff5a4e'; mc.strokeStyle = 'rgba(0,0,0,.65)'; mc.lineWidth = 1.5; mc.beginPath(); mc.arc(ox, oy, 15, 0, TAU); mc.fill(); mc.stroke();
      mc.strokeStyle = 'rgba(255,255,255,.6)'; mc.lineWidth = 1; mc.beginPath(); mc.arc(ox, oy, 15, 0, TAU); mc.stroke();
      if (op.owner === 'enemy' && op.progress > 0) { mc.strokeStyle = '#fff3d0'; mc.lineWidth = 2.4; mc.beginPath(); mc.arc(ox, oy, 19, -Math.PI / 2, -Math.PI / 2 + TAU * op.progress); mc.stroke(); }
    }
    for (i = 0; i < B.units.length; i++) {
      var u = B.units[i]; if (u.dead) continue; var ux = u.x * sx, uy = u.y * sy;
      if (u.isBoss) { mc.fillStyle = '#ff8a3c'; mc.strokeStyle = '#fff'; mc.lineWidth = 1.6; mc.beginPath(); mc.arc(ux, uy, 6, 0, TAU); mc.fill(); mc.stroke(); }
      else if (u.isGeneral) { mc.fillStyle = B.palAlly.main || '#ffd05a'; mc.strokeStyle = 'rgba(0,0,0,.6)'; mc.lineWidth = 1.2; mc.beginPath(); mc.arc(ux, uy, 3.6, 0, TAU); mc.fill(); mc.stroke(); }
      else { mc.globalAlpha = 0.85; mc.fillStyle = u.team === 'ally' ? '#ffe08a' : '#ff6156'; mc.beginPath(); mc.arc(ux, uy, 1.9, 0, TAU); mc.fill(); mc.globalAlpha = 1; }
    }
    var p = B.player, px = p.x * sx, py = p.y * sy;
    if (p.rideTimer > 0) { mc.strokeStyle = 'rgba(143,243,255,.8)'; mc.lineWidth = 3; mc.beginPath(); mc.arc(px, py, 12, 0, TAU); mc.stroke(); }
    mc.fillStyle = '#ffffff'; mc.strokeStyle = '#1a0e12'; mc.lineWidth = 2; mc.beginPath(); mc.arc(px, py, 5.6, 0, TAU); mc.fill(); mc.stroke();
    var halfW = VIEW.w / (2 * VIEW.zoom), halfH = VIEW.h / (2 * VIEW.zoom);
    var vx = WORLD.w <= halfW * 2 ? WORLD.w / 2 : clamp(B.camera.x, halfW, WORLD.w - halfW), vy = WORLD.h <= halfH * 2 ? WORLD.h / 2 : clamp(B.camera.y + 30, halfH, WORLD.h - halfH);
    mc.strokeStyle = 'rgba(255,255,255,.4)'; mc.lineWidth = 1.2; mc.strokeRect((vx - halfW) * sx, (vy - halfH) * sy, halfW * 2 * sx, halfH * 2 * sy);
  }

  /* ============================================================
     WIN / LOSE / ENDING
     ============================================================ */
  function beginWin(B) {
    if (B.winStarted) return; B.winStarted = true; B.state = 'won'; B.endTimer = 0; B.resultShown = false;
    var p = B.player; p.rideTimer = 0; p.dodgeTime = 0; p.dashTime = 0; p.kx = 0; p.ky = 0; p.invuln = 99;
    B.telegraphs.length = 0; B.projectiles = B.projectiles.filter(function (pr) { return pr.team === 'ally'; });
    clearBanner(B); clearToast(B);
    showBanner(B, 'VICTORY', 'THE FIELD IS YOURS', B.stage.resultLine || '', '', 2.6);
    Sound.stopMusic(); Sound.sfx('victory'); flashScreen(B, '#fff1c2', 0.3); shake(B, 8);
    ringFX(B, p.x, p.y, 30, 310, 0.6, B.palAlly.glow || '#ffe08a', 16, true); spark(B, p.x, p.y - 20, 26, B.palAlly.glow || '#ffe08a', 300, 4.2);
    $('combo').classList.remove('on');
  }

  function showResult(B) {
    var g = B.player.gen, team = D.TEAMS[g.faction], stage = B.stage, prog = progFor(g.id), total = D.STAGES.length;
    var firstClear = prog.cleared.indexOf(B.stageIdx) === -1;
    if (firstClear) prog.cleared.push(B.stageIdx);
    prog.cleared.sort(function (a, b) { return a - b; });
    prog.unlocked = clamp(Math.max(prog.unlocked, Math.min(total, B.stageIdx + 2)), 1, total);
    prog.done = prog.cleared.length >= total;
    persist();
    var par = stage.par, rank = B.time <= par ? 'S' : (B.time <= par * 1.5 ? 'A' : 'B');
    var rankWhy = rank === 'S' ? 'Under par. Clean work.' : (rank === 'A' ? 'Solid win. Beat ' + fmtTime(par) + ' for S.' : 'A win is a win. Take it.');
    var isFinal = B.stageIdx === total - 1, nextIdx = isFinal ? null : B.stageIdx + 1;
    var nextOpen = nextIdx != null && nextIdx < prog.unlocked;
    var nextLabel = isFinal ? 'SEE THE ENDING ▸' : (nextOpen ? 'NEXT BATTLE ▸' : 'WAR TABLE ▸');
    var nextChip = nextOpen ? '<div class="res-next"><span><i>UNLOCKED</i> Battle 0' + (nextIdx + 1) + ' · ' + esc(D.STAGES[nextIdx].title) + '</span></div>' : '';
    var doneChip = prog.done && !isFinal ? '<div class="res-next"><span><i>CAMPAIGN</i> All five battles cleared with ' + esc(g.name) + '</span></div>' : '';
    $('resultBody').innerHTML =
      '<span class="res-stamp">BATTLE 0' + stage.num + ' CLEARED · ' + esc(team.name.toUpperCase()) + '</span>' +
      '<h2 id="resTitle">' + esc(stage.title) + '</h2>' +
      '<div class="res-top"><div class="rank-box"><span>RANK</span><b>' + rank + '</b><small>' + esc(rankWhy) + '</small></div>' +
        '<div class="res-stats"><div><span>TIME</span><b>' + fmtTime(B.time) + '</b></div><div><span>PAR FOR S</span><b>' + fmtTime(par) + '</b></div>' +
        '<div><span>KO</span><b>' + B.ko + '</b></div><div><span>BEST COMBO</span><b>' + B.comboMax + '</b></div>' +
        '<div><span>DAMAGE TAKEN</span><b>' + Math.round(B.damageTaken) + '</b></div><div><span>OUTPOSTS</span><b>' + B.captured + ' / ' + B.outpostsReq + '</b></div></div></div>' +
      '<p class="res-line">' + esc(stage.resultLine || '') + '</p>' + nextChip + doneChip +
      '<div class="modal-actions"><button class="btn gold" id="btnResNext" type="button">' + nextLabel + '</button>' +
      '<button class="btn ghost" id="btnResAgain" type="button">REPLAY ▸</button><button class="btn ghost" id="btnResWar" type="button">WAR TABLE</button></div>' +
      '<p class="end-fine">' + (firstClear ? 'Progress saved.' : 'Replay cleared. Your campaign progress stays saved.') + '</p>';
    $('resultModal').classList.remove('hidden');
    $('btnResNext').addEventListener('click', function () {
      Sound.sfx('click'); $('resultModal').classList.add('hidden');
      if (isFinal) showEnding(B, g); else if (nextOpen) startBattle(nextIdx); else quitToWar();
    });
    $('btnResAgain').addEventListener('click', function () { Sound.sfx('click'); $('resultModal').classList.add('hidden'); startBattle(B.stageIdx); });
    $('btnResWar').addEventListener('click', function () { $('resultModal').classList.add('hidden'); quitToWar(); });
    if (isFinal) { Sound.sfx('victory'); }
  }

  function showEnding(B, g) {
    var team = D.TEAMS[g.faction], end = D.ENDINGS[g.faction], eSide = other(g.faction), eTeam = D.TEAMS[eSide], eEnd = D.ENDINGS[eSide];
    Sound.sfx('victory');
    $('endingBody').innerHTML =
      '<span class="k">' + esc((end.kicker || 'THE END') + ' · TEAM ' + team.short.toUpperCase() + ' VICTORY') + '</span>' +
      '<h2 id="endTitle">' + esc(end.title) + '</h2>' +
      '<div class="ending-banner ' + g.faction + '">' + emblemSVG(g.faction) + '</div>' +
      end.lines.map(function (l) { return '<p class="res-line" style="text-align:left">' + esc(l) + '</p>'; }).join('') +
      '<div class="end-grid"><div><b>' + esc(g.name.toUpperCase()) + ' · ' + esc(g.title.toUpperCase()) + '</b><span>' + esc(g.ending) + '</span></div>' +
      '<div><b>THE OTHER SIDE OF THE CRACK</b><span>Team ' + (eSide === 'leon' ? 'Leon' : 'Marcus') + ' has its own ending: ' + esc(eEnd.title) + '. Pick a Team ' + (eSide === 'leon' ? 'Leon' : 'Marcus') + ' general and fight the war from that side.</span></div></div>' +
      '<p class="end-line">' + esc(g.quote) + '</p>' +
      '<div class="modal-actions"><button class="btn gold" id="btnEndWar" type="button">WAR TABLE ▸</button><button class="btn ghost" id="btnEndSelect" type="button">PICK ANOTHER GENERAL</button><button class="btn ghost" id="btnEndTitle" type="button">TITLE</button></div>' +
      '<p class="end-fine">Campaign progress is saved on this device. All five battles with ' + esc(g.name) + ' are clear and open for replay.</p>';
    $('endingModal').classList.remove('hidden');
    $('btnEndWar').addEventListener('click', function () { $('endingModal').classList.add('hidden'); quitToWar(); });
    $('btnEndSelect').addEventListener('click', function () { Sound.sfx('click'); $('endingModal').classList.add('hidden'); hideModals(); showScreen('select'); });
    $('btnEndTitle').addEventListener('click', function () { $('endingModal').classList.add('hidden'); openTitle(); });
  }

  function showDefeat(B) {
    var g = B.player.gen, stage = B.stage, team = D.TEAMS[g.faction];
    $('defeatBody').innerHTML =
      '<span class="k">BATTLE 0' + stage.num + ' · DEFEAT · TEAM ' + esc(team.short.toUpperCase()) + '</span>' +
      '<h2 id="defTitle">The other side holds.</h2>' +
      '<p class="modal-lede">You went down at ' + esc(stage.place) + '. The crack is still humming. Heal up, change your angle, and go again.</p>' +
      '<div class="def-stats"><span><i>KO</i>' + B.ko + ' / ' + stage.koGoal + '</span><span><i>OUTPOSTS</i>' + B.captured + ' / ' + B.outpostsReq + '</span><span><i>TIME</i>' + fmtTime(B.time) + '</span><span><i>DIFFICULTY</i>' + esc(D.DIFFS[B.diffId].name) + '</span></div>' +
      '<p class="def-quote">"' + esc(g.banter.low) + '" — ' + esc(g.name) + '</p>' +
      '<div class="modal-actions"><button class="btn gold" id="btnDefRetry" type="button">TRY AGAIN ▸</button><button class="btn ghost" id="btnDefWar" type="button">WAR TABLE</button></div>' +
      '<p class="end-fine">Tip: hold the outpost ring to heal. Save the Schism gauge for the enemy general.</p>';
    $('defeatModal').classList.remove('hidden');
    $('btnDefRetry').addEventListener('click', function () { Sound.sfx('click'); $('defeatModal').classList.add('hidden'); startBattle(B.stageIdx); });
    $('btnDefWar').addEventListener('click', function () { $('defeatModal').classList.add('hidden'); quitToWar(); });
  }

  /* ---------- objective arrow ---------- */
  function drawObjectiveArrow(c, B, camX, camY, halfW, halfH, w, h) {
    if (B.state !== 'play') return;
    var p = B.player, tgt = null, i, d, bd;
    if (B.phase === 'boss') {
      bd = 1e12; for (i = 0; i < B.bosses.length; i++) { var b = B.bosses[i]; if (b.dead) continue; d = dist(p.x, p.y, b.x, b.y); if (d < bd) { bd = d; tgt = b; } }
    }
    if (!tgt && B.captured < B.outpostsReq) {
      bd = 1e12; for (i = 0; i < B.outposts.length; i++) { var op = B.outposts[i]; if (op.owner === 'ally') continue; d = dist(p.x, p.y, op.x, op.y); if (d < bd) { bd = d; tgt = { x: op.x, y: op.y }; } }
    }
    if (!tgt && B.ko < B.stage.koGoal) { var e = nearestEnemy(B, p.x, p.y, 6000); if (e) tgt = { x: e.x, y: e.y }; }
    if (!tgt && B.phase === 'rout') tgt = { x: B.bossPoint.x, y: B.bossPoint.y };
    if (!tgt) return;
    var zoom = VIEW.zoom, sx = w / 2 + (tgt.x - camX) * zoom, sy = h / 2 + (tgt.y - camY) * zoom;
    c.save(); c.lineJoin = 'round';
    if (sx > 76 && sx < w - 76 && sy > 150 && sy < h - 176) {
      c.translate(sx, sy - 82 + Math.sin(B.time * 5) * 6);
      c.fillStyle = '#ffe08a'; c.strokeStyle = 'rgba(20,10,8,.88)'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(0, 16); c.lineTo(-16, -8); c.lineTo(-5.5, -8); c.lineTo(-5.5, -22); c.lineTo(5.5, -22); c.lineTo(5.5, -8); c.lineTo(16, -8); c.closePath(); c.fill(); c.stroke();
    } else {
      var ang = Math.atan2(sy - h / 2, sx - w / 2), R = Math.min(w, h) * 0.33;
      c.translate(w / 2 + Math.cos(ang) * R, h / 2 + Math.sin(ang) * R * 0.82); c.rotate(ang);
      c.fillStyle = '#ffe08a'; c.strokeStyle = 'rgba(20,10,8,.88)'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(24, 0); c.lineTo(-13, -16); c.lineTo(-5, 0); c.lineTo(-13, 16); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  }

  /* ============================================================
     INIT
     ============================================================ */
  function bindStaticUI() {
    $('btnStart').addEventListener('click', openSelect);
    $('btnHowTitle').addEventListener('click', function () { openHelp('title'); });
    $('btnSoundTitle').addEventListener('click', toggleSound);
    $('btnSoundSelect').addEventListener('click', toggleSound);
    $('btnSoundWar').addEventListener('click', toggleSound);
    $('btnPauseSound').addEventListener('click', toggleSound);
    $('btnSelectTitle').addEventListener('click', openTitle);
    $('btnWarTitle').addEventListener('click', function () { Sound.stopMusic(); openTitle(); });
    $('btnTakeCommand').addEventListener('click', function () { Sound.sfx('click'); openWar(G.selected); });
    $('btnChangeGeneral').addEventListener('click', function () { Sound.sfx('click'); showScreen('select'); });
    $('btnBriefX').addEventListener('click', function () { Sound.sfx('click'); $('briefModal').classList.add('hidden'); });
    $('btnHelpX').addEventListener('click', closeHelp);
    $('btnHelpClose').addEventListener('click', closeHelp);
    $('btnResume').addEventListener('click', resumeBattle);
    $('btnPauseHow').addEventListener('click', function () { $('pauseModal').classList.add('hidden'); openHelp('pause'); });
    $('btnRestart').addEventListener('click', function () { var b = G.battle; if (!b) return; Sound.sfx('click'); $('pauseModal').classList.add('hidden'); startBattle(b.stageIdx); });
    $('btnQuit').addEventListener('click', quitToWar);
    $('btnPause').addEventListener('click', function () { if (G.battle && (G.battle.state === 'play' || G.battle.state === 'intro')) openPause(); });
    window.addEventListener('resize', function () { fitCanvas(); if (G.battle) G.battle.camSnap = true; });
    window.addEventListener('orientationchange', function () { setTimeout(function () { fitCanvas(); if (G.battle) G.battle.camSnap = true; }, 120); });
  }

  function init() {
    fitCanvas();
    bindStaticUI();
    bindInput();
    updateSoundUI();
    showScreen('title');
    renderSelect();
  }
  init();
})();

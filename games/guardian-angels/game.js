// GUARDIAN ANGEL — app, career, first-person runtime.
import * as THREE from './lib/three.module.js';
import {
  RANKS, SKILLS, ACHIEVEMENTS, OPS, SITE_GAME_ID, STRIKE_DEFS, ZONE_DEFS,
  defaultSave, normalizeSave, loadSave, writeSave, rankLabel, emblemSvg, skillEffects
} from './data.js';
import { World } from './world.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad2 = n => String(n).padStart(2, '0');
const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad2(s % 60); };
const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

let save = loadSave();
let screen = 'title';
let briefOp = 0;
let confirmCb = null;
const isTouch = { value: (window.matchMedia && matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 0 };
const ROLE_LABEL = { SF: 'Security Forces', CCT: 'Combat Controller', CRO: 'Combat Rescue Officer', SR: 'Special Reconnaissance' };
// Every care step uses a different hand action, so the phone is not just one held button.
const CARE_DO = {
  Tourniquet: 'hold', Dressing: 'hold', 'Chest seal': 'hold', Splint: 'hold', Cool: 'hold', Oxygen: 'hold', 'C-spine': 'hold', 'Keep still': 'hold', Calm: 'hold',
  'Check pulse': 'time', 'Check air': 'time', Pupils: 'time',
  Wrap: 'wrap', Sling: 'wrap', 'Keep warm': 'wrap', 'Warm wrap': 'wrap', Bandage: 'wrap', 'Dry wrap': 'wrap', Flotation: 'wrap', 'Warm hands': 'tap', Insulate: 'wrap',
  'Pad boot': 'tap', Airway: 'tap', 'Dry gear': 'tap', Strap: 'tap'
};
const actionType = btn => CARE_DO[btn] || 'hold';
const GESTURE_HINT = { hold: 'Hold', tap: 'Tap fast', wrap: 'Circle the button', time: 'Tap on gold' };
const gestureNeed = do_ => do_ === 'tap' ? 6 : do_ === 'time' ? 3 : 1;
const GRADE_RANK = { B: 1, A: 2, S: 3 };

/* =========================================================
   Sound: procedural ambience and effects, no audio files.
   ========================================================= */
const Sound = (() => {
  let ctx = null, master = null, noiseBuf = null, ambSrc = null, ambFilter = null, ambGain = null, ambStarted = false;
  let lastStep = 0;
  function buildNoise(c) {
    const len = Math.floor(c.sampleRate * 2.4), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2 + w * 0.25; }
    return buf;
  }
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } return ctx; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = save.settings.sound ? 0.55 : 0; master.connect(ctx.destination);
      noiseBuf = buildNoise(ctx);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function applyEnabled() { if (ctx && master) { try { master.gain.setTargetAtTime(save.settings.sound ? 0.55 : 0, ctx.currentTime, 0.04); } catch (e) {} } }
  function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = 0) {
    if (!ctx || !save.settings.sound) return;
    try {
      const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.04);
    } catch (e) {}
  }
  function noise(dur, type, freq, q, vol, when = 0, slideTo = 0) {
    if (!ctx || !save.settings.sound || !noiseBuf) return;
    try {
      const t = ctx.currentTime + when, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q || 0.7;
      if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    } catch (e) {}
  }
  function setAmbient(kind) {
    const c = ensure(); if (!c) return;
    try {
      if (!ambStarted) {
        ambSrc = c.createBufferSource(); ambSrc.buffer = noiseBuf; ambSrc.loop = true;
        ambFilter = c.createBiquadFilter(); ambGain = c.createGain(); ambGain.gain.value = 0.0001;
        ambSrc.connect(ambFilter); ambFilter.connect(ambGain); ambGain.connect(master); ambSrc.start(0); ambStarted = true;
      }
      const P = {
        dust: ['lowpass', 340, 0.5, 0.075], snow: ['bandpass', 760, 0.55, 0.075], rain: ['lowpass', 1400, 0.35, 0.16],
        embers: ['lowpass', 280, 0.6, 0.085], ash: ['lowpass', 420, 0.5, 0.04], quiet: ['lowpass', 180, 0.5, 0.018]
      }[kind] || ['lowpass', 200, 0.5, 0.0001];
      const t = c.currentTime;
      ambFilter.type = P[0]; ambFilter.frequency.setTargetAtTime(P[1], t, 0.4); ambFilter.Q.setTargetAtTime(P[2], t, 0.4);
      ambGain.gain.setTargetAtTime(save.settings.sound ? P[3] : 0.0001, t, 0.5);
    } catch (e) {}
  }
  function sfx(name) {
    if (!ctx || !save.settings.sound) return;
    switch (name) {
      case 'ui': tone(560, 0.06, 'triangle', 0.05); tone(820, 0.07, 'sine', 0.04, 0.04); break;
      case 'click': tone(640, 0.045, 'square', 0.035); break;
      case 'step': {
        const now = performance.now(); if (now - lastStep < 130) return; lastStep = now;
        noise(0.085, 'lowpass', 180 + Math.random() * 70, 0.9, 0.055); break;
      }
      case 'beep': tone(880, 0.07, 'square', 0.03); break;
      case 'warn': tone(460, 0.13, 'sawtooth', 0.055); tone(340, 0.18, 'sawtooth', 0.055, 0.13); break;
      case 'pickup': tone(523, 0.12, 'sine', 0.08); tone(784, 0.14, 'sine', 0.075, 0.09); tone(1046, 0.22, 'triangle', 0.06, 0.19); break;
      case 'deliver': tone(659, 0.11, 'sine', 0.07); tone(880, 0.12, 'sine', 0.07, 0.09); tone(1175, 0.25, 'triangle', 0.06, 0.19); break;
      case 'promote': [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.32, 'triangle', 0.075, i * 0.115)); noise(0.6, 'highpass', 2400, 0.5, 0.025, 0.3); break;
      case 'hurt': noise(0.18, 'lowpass', 360, 0.6, 0.18); tone(110, 0.2, 'triangle', 0.09, 0, 65); break;
      case 'boom': noise(0.55, 'lowpass', 260, 0.7, 0.34, 0, 70); tone(62, 0.45, 'sine', 0.24, 0, 30); break;
      case 'crash': noise(0.44, 'bandpass', 420, 0.65, 0.28); tone(80, 0.3, 'triangle', 0.12, 0, 45); break;
      case 'wave': noise(0.7, 'lowpass', 560, 0.5, 0.26, 0, 180); tone(130, 0.5, 'sine', 0.07, 0, 60); break;
      case 'zap': noise(0.16, 'highpass', 1800, 0.6, 0.3); tone(110, 0.4, 'sawtooth', 0.16, 0, 48); noise(0.3, 'lowpass', 300, 0.7, 0.22, 0.03); break;
      case 'shot': noise(0.085, 'bandpass', 1500, 0.7, 0.2); noise(0.15, 'lowpass', 220, 0.8, 0.16, 0, 80); tone(150, 0.08, 'square', 0.05, 0, 70); break;
      case 'allyShot': noise(0.07, 'bandpass', 1100, 0.8, 0.07); tone(130, 0.07, 'triangle', 0.025, 0, 70); break;
      case 'enemyShot': noise(0.11, 'bandpass', 820, 0.85, 0.085); tone(105, 0.1, 'sawtooth', 0.028, 0, 55); break;
      case 'whiz': noise(0.12, 'highpass', 2200, 0.9, 0.075, 0, 900); break;
      case 'hit': tone(1150, 0.045, 'square', 0.035, 0, 800); noise(0.05, 'bandpass', 2600, 0.9, 0.07); break;
      case 'kill': tone(520, 0.08, 'triangle', 0.055); tone(300, 0.16, 'sine', 0.05, 0.05, 150); break;
      case 'reload': noise(0.05, 'bandpass', 1800, 1.2, 0.09); noise(0.055, 'bandpass', 1150, 1.2, 0.1, 0.55); tone(700, 0.04, 'square', 0.03, 0.55); break;
      case 'empty': tone(220, 0.05, 'square', 0.035); break;
      case 'care': tone(660, 0.09, 'sine', 0.06); tone(880, 0.12, 'triangle', 0.055, 0.07); noise(0.13, 'bandpass', 1500, 0.8, 0.045); break;
      case 'swim': noise(0.24, 'lowpass', 520, 0.6, 0.055, 0, 170); break;
      default: tone(500, 0.06, 'triangle', 0.05);
    }
  }
  return { ensure, applyEnabled, setAmbient, sfx };
})();

function buzz(pattern) {
  if (!save.settings.haptics) return;
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
}

/* =========================================================
   Site achievements, profile, toasts, settings.
   ========================================================= */
function siteHas(tier) {
  try { if (window.LLAchievements) return window.LLAchievements.has(SITE_GAME_ID, tier); } catch (e) {}
  return !!save.earnedAch[tier];
}
function syncSiteAch() {
  try {
    if (!window.LLAchievements) return;
    window.LLAchievements.markPlayed(SITE_GAME_ID);
    let changed = false;
    for (const a of ACHIEVEMENTS) if (window.LLAchievements.has(SITE_GAME_ID, a.tier) && !save.earnedAch[a.tier]) { save.earnedAch[a.tier] = true; changed = true; }
    if (changed) writeSave(save);
  } catch (e) {}
}
function siteUnlock(tier) {
  let fresh = !save.earnedAch[tier];
  try { if (window.LLAchievements) fresh = window.LLAchievements.unlock(SITE_GAME_ID, tier) || fresh; } catch (e) {}
  if (!save.earnedAch[tier]) { save.earnedAch[tier] = true; writeSave(save); }
  if (fresh) {
    const a = ACHIEVEMENTS.find(x => x.tier === tier);
    toast(`<span class="dot">${tier[0].toUpperCase()}</span><span><b>Site achievement unlocked</b> · ${a ? a.name : tier} · +${a ? a.pts : 0} pts</span>`, 4200);
  }
  return fresh;
}
function toast(html, ms = 3000) {
  const box = $('toasts'); if (!box) return;
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = html; box.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 340); }, ms);
}

function syncSettingsUI() {
  document.querySelectorAll('.js-set-sound').forEach(b => b.classList.toggle('on', (b.dataset.v === '1') === save.settings.sound));
  document.querySelectorAll('.js-set-haptics').forEach(b => b.classList.toggle('on', (b.dataset.v === '1') === save.settings.haptics));
  document.querySelectorAll('.js-set-invert').forEach(b => b.classList.toggle('on', (b.dataset.v === '1') === save.settings.invertY));
  document.querySelectorAll('.js-set-quality').forEach(b => b.classList.toggle('on', b.dataset.v === save.settings.quality));
  document.querySelectorAll('.js-sens').forEach(r => { if (r.value !== String(save.settings.sensitivity)) r.value = save.settings.sensitivity; });
  document.querySelectorAll('.js-sens-val').forEach(el => el.textContent = Number(save.settings.sensitivity).toFixed(1));
  document.querySelectorAll('.js-toggle-sound .ico-on').forEach(el => el.style.display = save.settings.sound ? '' : 'none');
  document.querySelectorAll('.js-toggle-sound .ico-off').forEach(el => el.style.display = save.settings.sound ? 'none' : '');
}
function setSound(v) {
  save.settings.sound = !!v; Sound.ensure(); Sound.applyEnabled(); writeSave(save); syncSettingsUI();
  if (save.settings.sound) Sound.sfx('ui');
}
function setQuality(v) {
  save.settings.quality = v; writeSave(save); syncSettingsUI(); applyRendererQuality();
}

/* =========================================================
   Screen + modal helpers.
   ========================================================= */
function showScreen(name) {
  screen = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === name + '-screen'));
  const app = $('app'); if (app) app.dataset.screen = name;
  if (name !== 'game') $('game-screen').classList.remove('playing');
  if (name === 'title') resizeTitleCanvas();
}
function openModal(id) { const m = $(id); if (m) m.classList.add('open'); }
function closeModal(id) { const m = $(id); if (m) m.classList.remove('open'); }
function closeAllModals() { document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open')); }
function askConfirm(o) {
  $('confirm-kicker').textContent = o.kicker || 'Confirm';
  $('confirm-title').textContent = o.title || 'Are you sure?';
  $('confirm-text').textContent = o.text || '';
  $('confirm-yes').textContent = o.yes || 'Yes';
  $('confirm-no').textContent = o.no || 'Cancel';
  confirmCb = o.cb || null; openModal('modal-confirm');
}

/* =========================================================
   Title embers (2D canvas).
   ========================================================= */
let titleCtx = null, titleW = 0, titleH = 0, titleParts = [];
function resizeTitleCanvas() {
  const c = $('title-fx'); if (!c) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1); titleW = window.innerWidth; titleH = window.innerHeight;
  c.width = Math.round(titleW * dpr); c.height = Math.round(titleH * dpr);
  titleCtx = c.getContext('2d'); titleCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  titleParts = [];
  const n = titleW < 600 ? 26 : 44;
  for (let i = 0; i < n; i++) titleParts.push({ x: Math.random() * titleW, y: Math.random() * titleH, r: 0.7 + Math.random() * 2.2, s: 6 + Math.random() * 20, ph: Math.random() * 6.3, a: 0.14 + Math.random() * 0.4, warm: Math.random() < 0.75, dx: 10 + Math.random() * 20 });
}
function drawTitleFx(dt, t) {
  if (!titleCtx) return;
  titleCtx.clearRect(0, 0, titleW, titleH);
  titleCtx.save(); titleCtx.globalCompositeOperation = 'lighter';
  for (const p of titleParts) {
    if (!reduceMotion) { p.y -= p.s * dt; p.x += Math.sin(t * 0.55 + p.ph) * p.dx * dt; if (p.y < -12) { p.y = titleH + 12; p.x = Math.random() * titleW; } if (p.x < -10) p.x = titleW + 10; else if (p.x > titleW + 10) p.x = -10; }
    const fl = 0.72 + 0.28 * Math.sin(t * 2.1 + p.ph);
    titleCtx.fillStyle = p.warm ? `rgba(255,190,112,${(p.a * fl).toFixed(3)})` : `rgba(150,226,212,${(p.a * 0.7 * fl).toFixed(3)})`;
    titleCtx.beginPath(); titleCtx.arc(p.x, p.y, p.r, 0, 6.283); titleCtx.fill();
  }
  titleCtx.restore();
}

/* =========================================================
   Service record (hub), briefing, retirement, endings.
   ========================================================= */
function shortName(name) {
  const p = String(name).split(' ');
  while (p.length > 2 && /^(Capt\.|1st|2nd|Lt\.|Cmdr\.|Maj\.|A1C|Dr\.|Sgt\.)$/.test(p[0])) p.shift();
  return p.join(' ');
}

function hubNextHtml() {
  if (save.retired) {
    return `<div class="next-card retired"><div class="next-inner"><div class="next-top"><span class="chip">Honorably retired</span><span class="chip cool">${rankLabel(save.retiredRank != null ? save.retiredRank : save.rankIndex)}</span></div><h3 class="next-title">The watch is passed.</h3><p class="next-teaser">You retired as ${rankLabel(save.retiredRank != null ? save.retiredRank : save.rankIndex)}. Your record is complete. Return to active duty and keep climbing, stand the watch one more time, or begin a new career.</p><div class="next-actions"><button class="btn gold" data-reenlist type="button">Return to Active Duty</button><button class="btn ghost" data-ending="retire" type="button">View Retirement Ceremony</button></div></div></div>`;
  }
  if (save.rankIndex >= 9) {
    return `<div class="next-card"><div class="next-inner"><div class="next-num">09</div><div class="next-top"><span class="chip">Command Chief Master Sergeant</span><span class="chip cool">The top of the ladder</span></div><h3 class="next-title">The watch is yours.</h3><p class="next-teaser">You reached the top. Every deployment is open to replay below, and the team still follows the first one on the rope. Retire with honor when you are ready, or keep serving.</p><div class="next-actions"><button class="btn gold" data-ending="command" type="button">View the Ceremony</button><button class="btn ghost" data-retire-top type="button">Request Retirement</button></div></div></div>`;
  }
  const idx = save.rankIndex, cfg = OPS[idx], n = cfg.survivors.length, hosts = cfg.hostiles ? cfg.hostiles.length : 0, nSea = cfg.survivors.filter(s => s.water).length;
  return `<div class="next-card"><div class="next-inner"><div class="next-num">${pad2(idx + 1)}</div><div class="next-top"><span class="chip">${cfg.kicker}</span><span class="chip cool">Next: ${RANKS[idx + 1].code} ${RANKS[idx + 1].title}</span></div><h3 class="next-title">${cfg.title}</h3><div class="next-loc">${cfg.location} · ${cfg.time} · ${cfg.weather}</div><p class="next-teaser">${cfg.teaser}</p><div class="next-meta"><span class="task">Mission: ${cfg.task || 'Rescue'}</span><span>${n} survivor${n === 1 ? '' : 's'}</span>${nSea ? `<span>${nSea} in the sea</span>` : ''}<span>${hosts} hostile${hosts === 1 ? '' : 's'}</span><span>${cfg.hazardName}</span><span>Par ${fmtTime(cfg.par)}</span></div><div class="next-actions"><button class="btn gold" data-deploy="${idx}" type="button">Deploy · ${cfg.title}</button><button class="btn ghost" data-open-how type="button">How to Play</button></div></div></div>`;
}

function renderHub() {
  const r = save.rankIndex, rk = RANKS[r];
  $('hub-emblem').innerHTML = emblemSvg(r);
  $('hub-kicker').textContent = save.retired ? 'Honorably retired · Service record' : (r >= 9 ? 'Command Chief · Service record' : 'Service record');
  $('hub-rank-title').textContent = rankLabel(r);
  $('hub-rank-sub').textContent = rk.sub + (save.retired ? ' Retired honorably.' : '');
  $('hub-stats').innerHTML = [
    [(save.completed.length) + '/9', 'Deployments'], [save.totalRescues, 'Souls saved'], [save.totalScore.toLocaleString('en-US'), 'Career points'], [save.servicePoints, 'Service points']
  ].map(s => `<span class="hub-stat"><b>${s[0]}</b> ${s[1]}</span>`).join('');
  $('hub-next').innerHTML = hubNextHtml();

  const rows = [];
  for (let i = 0; i < OPS.length; i++) {
    const dest = RANKS[i + 1], op = OPS[i], done = save.completed.includes(i);
    const current = !done && i === save.rankIndex && save.rankIndex < 9 && !save.retired;
    const cls = current ? ' current' : done ? '' : ' locked';
    let side = '';
    if (current) side = `<span class="state now">Next</span><button class="replay" type="button" data-deploy="${i}">Go</button>`;
    else if (done) { const g = save.bestGrades && save.bestGrades[i]; side = (g ? `<span class="grade-pill g-${g}">${g}</span>` : '') + `<button class="replay" type="button" data-deploy="${i}" ${save.retired ? 'disabled' : ''}>Replay</button>`; }
    else side = `<span class="state">Locked</span>`;
    rows.push(`<div class="ladder-row${cls}"><div class="emb">${emblemSvg(i + 1)}</div><div class="info"><b>${dest.code} ${dest.title}</b><small>Op ${pad2(i + 1)} · ${op.title}</small></div><div style="display:flex;align-items:center;gap:6px;flex:none">${side}</div></div>`);
  }
  $('hub-ladder').innerHTML = rows.join('');

  $('hub-points').textContent = save.servicePoints;
  $('skill-grid').innerHTML = SKILLS.map(sk => {
    const lv = save.skills[sk.id], maxed = lv >= sk.max, can = !maxed && save.servicePoints > 0;
    const pips = Array.from({ length: sk.max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
    const label = maxed ? 'Mastered' : can ? `Upgrade · 1 pt` : 'Need 1 point';
    return `<div class="skill"><b>${sk.name}</b><div class="pips">${pips}</div><small>${sk.desc}</small><button type="button" data-skill="${sk.id}" ${can ? '' : 'disabled'}>${label}</button></div>`;
  }).join('');

  renderAchList();

  const rc = $('retire-card');
  if (r >= 5 && !save.retired) {
    rc.hidden = false;
    const top = r >= 9;
    $('retire-title').textContent = top ? 'Retire at the top' : 'Request retirement';
    $('retire-text').textContent = top ? 'You reached Command Chief Master Sergeant. You may retire with full honors now, or keep serving as long as you wish.' : `You have reached ${rankLabel(r)}. You may retire with honor now, or keep climbing toward Master, Senior Master, Chief, and Command Chief. You can return to active duty later from your record.`;
    $('btn-retire').textContent = top ? 'Retire as Command Chief' : 'Retire as ' + rk.short;
  } else rc.hidden = true;
  syncSettingsUI();
}

function renderAchList() {
  const box = $('ach-list'); if (!box) return;
  box.innerHTML = ACHIEVEMENTS.map(a => {
    const got = siteHas(a.tier) || save.earnedAch[a.tier];
    return `<div class="ach-row${got ? ' got' : ''}"><span class="medal ${a.tier}">${a.tier[0].toUpperCase()}</span><span><b>${a.name} · ${a.pts} pts</b><small>${a.desc}</small></span><span class="state">${got ? 'Earned' : 'Locked'}</span></div>`;
  }).join('');
}

function buySkill(id) {
  const sk = SKILLS.find(s => s.id === id); if (!sk) return;
  const lv = save.skills[id];
  if (lv >= sk.max || save.servicePoints < 1) return;
  save.skills[id] = lv + 1; save.servicePoints -= 1; writeSave(save); Sound.sfx('ui');
  renderHub();
  toast(`<span class="dot">+</span><span><b>${sk.name}</b> raised to level ${lv + 1}.</span>`, 2200);
}

function openBriefing(idx) {
  if (idx < 0 || idx > 8) return;
  if (save.retired) return;
  if (!save.completed.includes(idx) && idx > save.rankIndex) return;
  if (save.rankIndex >= 9 && !save.completed.includes(idx)) return;
  briefOp = idx; const cfg = OPS[idx];
  const promoting = idx === save.rankIndex && save.rankIndex < 9 && !save.completed.includes(idx);
  const nextR = RANKS[Math.min(9, save.rankIndex + 1)];
  const n = cfg.survivors.length, nSea = cfg.survivors.filter(s => s.water).length;
  $('brief-card').innerHTML = `<button class="modal-x" type="button" aria-label="Close briefing" data-close="modal-brief">×</button>
    <div class="kick">${cfg.kicker}</div>
    <h2 id="brief-title">${cfg.title}</h2>
    <div class="next-loc">${cfg.location} · ${cfg.time} · ${cfg.weather}</div>
    <div class="brief-meta"><span class="task">Mission: ${cfg.task || 'Rescue'}</span><span>${n} survivor${n === 1 ? '' : 's'}</span>${nSea ? `<span>${nSea} in the sea</span>` : ''}<span class="hot">${cfg.hostiles.length} hostile${cfg.hostiles.length === 1 ? '' : 's'}</span><span class="hot">${cfg.hazardName}</span><span>Par ${fmtTime(cfg.par)}</span><span>${promoting ? '+2–4 service points' : 'Replay · no promotion'}</span></div>
    ${cfg.story.map(p => `<p>${p}</p>`).join('')}
    <div class="brief-team brief-patients"><b>Who you are pulling out</b><div class="sv-list">${cfg.survivors.map(s => { const w = s.wound; return `<div class="sv-row"><span class="sv-name"><strong>${shortName(s.name)}</strong><small>${s.role}</small></span><span class="sv-wound"><b class="${s.water ? 'sea' : ''}">${s.water ? 'In the sea' : s.buried ? 'Buried' : 'Wound'} · ${w ? w.label + ' — ' + w.where : ''}</b><small>${s.buried ? 'Dig out → ' : ''}${w ? w.steps.map(st => st.btn).join(' → ') : ''}</small></span></div>`; }).join('')}</div></div>
    ${cfg.inspired ? `<div class="brief-real"><b>Inspired by real rescues</b>${cfg.inspired}</div>` : ''}
    <div class="brief-note">“${cfg.note}”</div>
    <div class="brief-radio"><b>Radio · ${cfg.radioIn.who}</b>${cfg.radioIn.text}</div>
    <div class="brief-count"><span><b>${n}</b> to bring home</span><span><b>${promoting ? nextR.code : 'Replay'}</b> ${promoting ? nextR.title : 'No promotion'}</span></div>
    <div class="modal-actions"><button class="btn gold" id="btn-brief-insert" type="button">Insert into ${cfg.title}</button><button class="btn ghost" type="button" data-close="modal-brief">Back</button></div>`;
  openModal('modal-brief');
  $('btn-brief-insert').onclick = () => { closeModal('modal-brief'); startMission(idx); };
}

function doRetire() {
  if (save.retired) { showEnding('retire'); return; }
  if (save.rankIndex < 5) return;
  save.retired = true; save.retiredRank = save.rankIndex; save.endingSeen = true; writeSave(save);
  Sound.sfx('promote'); showEnding('retire');
}
function requestRetire() {
  if (save.rankIndex < 5) return;
  const top = save.rankIndex >= 9;
  askConfirm({
    kicker: 'Retirement request', title: `Retire as ${rankLabel(save.rankIndex)}?`,
    text: top ? 'You reached the very top. You may retire now with full honors. You can still return to active duty later from your record.' : 'You have met the standard you set when you enlisted as an Airman Basic: retire no lower than Technical Sergeant. You may retire with honor now, or keep climbing toward Command Chief. You can return to active duty later from your record.',
    yes: 'Retire with honor', no: 'Keep serving', cb: doRetire
  });
}
function startNewCareerFlow() {
  askConfirm({
    kicker: 'New career', title: 'Start again as an Airman Basic?',
    text: 'This clears your rank, deployments, skills, and service points on this device. Your site achievements and settings stay. You will begin again at E-1 with Operation 01.',
    yes: 'Begin again', no: 'Keep my record', cb: startNewCareer
  });
}
function startNewCareer() {
  const settings = save.settings, ach = save.earnedAch;
  save = defaultSave(); save.settings = settings; save.earnedAch = ach; save.started = true; writeSave(save);
  try { if (window.LLAchievements) window.LLAchievements.markPlayed(SITE_GAME_ID); } catch (e) {}
  if (!save.earnedAch.bronze) siteUnlock('bronze');
  renderHub(); showScreen('hub'); openBriefing(0); Sound.sfx('ui');
}
function reenlist() {
  save.retired = false; save.retiredRank = null; writeSave(save); renderHub(); showScreen('hub');
  Sound.sfx('promote'); toast('<span class="dot">+</span><span><b>Back on active duty.</b> The team is glad to have you.</span>', 3200);
}

function endingStatsHtml() {
  const earned = ACHIEVEMENTS.filter(a => siteHas(a.tier) || save.earnedAch[a.tier]).length;
  return [`<span><b>${save.completed.length}/9</b> deployments</span>`, `<span><b>${save.totalRescues}</b> souls saved</span>`, `<span><b>${save.totalScore.toLocaleString('en-US')}</b> career points</span>`, `<span><b>${earned}/3</b> site medals</span>`].join('');
}

function showEnding(kind) {
  const r = kind === 'command' ? 9 : (save.retired && save.retiredRank != null ? save.retiredRank : save.rankIndex);
  const rk = RANKS[r];
  const kicker = $('ending-kicker'), title = $('ending-title'), copy = $('ending-copy'), quote = $('ending-quote'), btns = $('ending-btns');
  if (kind === 'command') {
    kicker.textContent = 'The watch is yours';
    title.innerHTML = `Command Chief<small>Master Sergeant</small>`;
    copy.textContent = 'You began as an Airman Basic with a rope, a med bag, and a promise. Nine deployments later, the whole team looks to you. You never asked to be carried. You carried.';
    quote.textContent = '“The top of the ladder is not a throne. It is the first rung, held steady so the next person can climb. No rank on the rope. No one left behind.”';
    btns.innerHTML = `<button class="btn gold" type="button" data-ending-action="record">Service Record</button><button class="btn ghost" type="button" data-ending-action="retire">Retire with Honor</button><button class="btn ghost" type="button" data-ending-action="new">New Career</button>`;
  } else {
    kicker.textContent = 'Honorably retired';
    title.innerHTML = `${rk.title}<small>${rk.code} · Pararescue · ${save.totalRescues} souls brought home</small>`;
    if (r === 5) copy.textContent = 'Technical Sergeant. You set one standard for yourself when you started: retire no lower than this. You met it. You carried the bag, you went back for the missing, and you brought them home.';
    else if (r >= 9) copy.textContent = 'Command Chief Master Sergeant. You retired at the very top, with the trust of every airman you led. You gave the job everything you had.';
    else copy.textContent = `You retired as ${rankLabel(r)}. You could have stopped at Technical Sergeant. You kept climbing because the team needed someone to follow. Then you knew when to step aside.`;
    quote.textContent = '“You do not have to reach the top to give everything you have. You gave it. That is enough. That others may live.”';
    btns.innerHTML = `<button class="btn gold" type="button" data-ending-action="reenlist">${r >= 9 ? 'Return to Active Duty' : 'Re-enlist'}</button><button class="btn ghost" type="button" data-ending-action="record">Service Record</button><button class="btn ghost" type="button" data-ending-action="new">New Career</button>`;
  }
  $('ending-stats').innerHTML = endingStatsHtml();
  save.endingSeen = true; writeSave(save);
  showScreen('ending');
}

/* =========================================================
   Renderer, input, HUD helpers.
   ========================================================= */
let renderer = null, scene = null, camera = null, world = null, game = null;
const glCanvas = $('gl');

function resolveQuality() {
  const q = save.settings.quality;
  if (q === 'high') return 'high'; if (q === 'saver') return 'saver';
  return isTouch.value ? 'medium' : 'high';
}
function initRenderer() {
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    glCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); showFatal('The 3D scene stopped.', 'The graphics context was lost. Reload the page to try the deployment again.'); });
    return true;
  } catch (e) {
    showFatal('The 3D scene could not start.', 'Your browser may have hardware acceleration turned off. Try a current version of Chrome, Safari, or Firefox with WebGL enabled.');
    return false;
  }
}
function showFatal(title, text) {
  $('fatal-title').textContent = title || 'The 3D scene could not start.';
  $('fatal-text').textContent = text || 'Try a current browser with WebGL enabled.';
  $('fatal').hidden = false;
}
function resizeRenderer() {
  if (!renderer) return;
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
  renderer.setSize(w, h, false);
  if (camera) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
}
function applyRendererQuality() {
  if (!renderer) return;
  const q = resolveQuality();
  const dpr = q === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : q === 'medium' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1;
  renderer.setPixelRatio(dpr);
  renderer.shadowMap.enabled = q !== 'saver';
  resizeRenderer();
  if (world) world.setQuality(q);
}

const input = { keys: new Set(), moveX: 0, moveY: 0, joyId: null, joyOx: 0, joyOy: 0, lookId: null, lookX: 0, lookY: 0, actHold: false, fireHold: false, mouseDown: false, pointerLock: false };
const touchLayer = $('touch-layer'), stickBase = $('stick-base'), stickKnob = $('stick-knob'), lookBase = $('look-base');
function resetJoystick() {
  input.joyId = null; input.moveX = 0; input.moveY = 0;
  if (stickKnob) stickKnob.style.transform = '';
  if (stickBase) { stickBase.classList.remove('moving'); stickBase.style.left = ''; stickBase.style.top = ''; }
}
function resetLook() { input.lookId = null; if (lookBase) lookBase.classList.remove('active'); }
function resetInput() {
  input.keys.clear(); input.actHold = false; input.fireHold = false; input.mouseDown = false; input.wrapLast = null; input.wrapAcc = 0; resetJoystick(); resetLook();
  const ab = $('action-btn'); if (ab) ab.classList.remove('holding');
  const fb = $('fire-btn'); if (fb) fb.classList.remove('holding');
}
function applyLook(dx, dy) {
  if (!game || (game.phase !== 'playing' && game.phase !== 'extracting')) return;
  const s = save.settings.sensitivity, inv = save.settings.invertY ? -1 : 1;
  game.yawTarget -= dx * s; game.pitchTarget -= dy * s * inv;
  game.pitchTarget = clamp(game.pitchTarget, -1.05, 1.05);
}
function stickStart(e) {
  input.joyId = e.pointerId; input.joyOx = e.clientX; input.joyOy = e.clientY;
  stickBase.style.left = e.clientX + 'px'; stickBase.style.top = e.clientY + 'px'; stickBase.classList.add('moving');
  stickKnob.style.transform = 'translate(0px,0px)';
}
function stickMove(e) {
  const dx = e.clientX - input.joyOx, dy = e.clientY - input.joyOy, max = 50;
  const len = Math.hypot(dx, dy); let kx = dx, ky = dy; if (len > max) { kx = dx / len * max; ky = dy / len * max; }
  stickKnob.style.transform = `translate(${kx.toFixed(1)}px,${ky.toFixed(1)}px)`;
  input.moveX = kx / max; input.moveY = -ky / max;
}
touchLayer.addEventListener('pointerdown', e => {
  Sound.ensure(); if (!game) return;
  if (e.pointerType === 'mouse') {
    e.preventDefault();
    if (!input.lookId) { input.lookId = e.pointerId; input.lookX = e.clientX; input.lookY = e.clientY; }
    if (document.pointerLockElement !== glCanvas) { try { const p = glCanvas.requestPointerLock && glCanvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) {} }
    return;
  }
  isTouch.value = true; document.body.classList.add('touch');
  if (e.clientX < window.innerWidth * 0.5 && input.joyId === null) stickStart(e);
  else if (input.lookId === null) {
    input.lookId = e.pointerId; input.lookX = e.clientX; input.lookY = e.clientY;
    lookBase.style.left = e.clientX + 'px'; lookBase.style.top = e.clientY + 'px'; lookBase.classList.add('active');
  }
  try { touchLayer.setPointerCapture(e.pointerId); } catch (_) {}
});
touchLayer.addEventListener('pointermove', e => {
  if (e.pointerId === input.joyId) { stickMove(e); return; }
  if (e.pointerId === input.lookId) {
    if (e.pointerType === 'mouse' && input.pointerLock) return;
    const dx = e.clientX - input.lookX, dy = e.clientY - input.lookY; input.lookX = e.clientX; input.lookY = e.clientY;
    const sc = e.pointerType === 'mouse' ? 0.0030 : 0.0035; applyLook(dx * sc, dy * sc * 0.88);
  }
});
function pointerEnd(e) { if (e.pointerId === input.joyId) resetJoystick(); if (e.pointerId === input.lookId) resetLook(); }
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => touchLayer.addEventListener(ev, pointerEnd));
document.addEventListener('mousemove', e => { if (input.pointerLock && game && (game.phase === 'playing' || game.phase === 'extracting')) applyLook(e.movementX * 0.0021, e.movementY * 0.0018); });
document.addEventListener('pointerlockchange', () => { input.pointerLock = document.pointerLockElement === glCanvas; });
glCanvas.addEventListener('contextmenu', e => e.preventDefault());
touchLayer.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('mousedown', e => { if (e.button === 0 && input.pointerLock) input.mouseDown = true; });
window.addEventListener('mouseup', e => { if (e.button === 0) input.mouseDown = false; });

window.addEventListener('keydown', e => {
  if (e.code === 'Escape') {
    if (screen === 'game' && game) {
      if (game.phase === 'paused') resumeGame();
      else if (game.phase === 'playing' || game.phase === 'extracting') pauseGame();
    } else {
      const m = document.querySelector('.modal.open'); if (m && ['modal-how', 'modal-confirm', 'modal-brief'].includes(m.id)) m.classList.remove('open');
    }
    return;
  }
  if (!game || screen !== 'game') return;
  if (e.code === 'KeyR' && !e.repeat && (game.phase === 'playing' || game.phase === 'extracting')) { e.preventDefault(); startReload(); return; }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyE', 'Space', 'KeyF'].includes(e.code)) {
    if (game.phase === 'playing' || game.phase === 'extracting') { e.preventDefault(); input.keys.add(e.code); Sound.ensure(); }
  }
});
window.addEventListener('keyup', e => { input.keys.delete(e.code); });
window.addEventListener('blur', () => {
  input.keys.clear(); input.actHold = false; input.fireHold = false; input.mouseDown = false;
  const fb = $('fire-btn'); if (fb) fb.classList.remove('holding');
  if (game && screen === 'game' && (game.phase === 'playing' || game.phase === 'extracting')) pauseGame(); else { resetJoystick(); resetLook(); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && game && screen === 'game' && (game.phase === 'playing' || game.phase === 'extracting')) pauseGame(); });

/* ---------- compass + world markers ---------- */
function buildCompass() {
  const track = $('compass-track'); if (!track || track.childElementCount) return;
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  let html = '';
  for (let copy = -1; copy <= 1; copy++) for (let deg = 0; deg < 360; deg += 15) {
    const major = deg % 45 === 0;
    html += `<div class="ctick${major ? ' major' : ''}${deg === 0 ? ' north' : ''}" style="left:${720 + copy * 720 + deg * 2}px">${major ? names[deg] : '·'}</div>`;
  }
  track.innerHTML = html;
}
const _mv = new THREE.Vector3(), _pv = new THREE.Vector3();
function positionMarker(el, wx, wy, wz, yOff = 0) {
  const w = window.innerWidth, h = window.innerHeight;
  _mv.set(wx, wy, wz).applyMatrix4(camera.matrixWorldInverse);
  const dist = Math.hypot(wx - game.x, wz - game.z);
  // Markers behind the player only clutter the controls; the compass arrow still points to them.
  if (_mv.z > -0.25) { el.classList.add('behind'); return dist; }
  el.classList.remove('behind');
  _pv.set(wx, wy, wz).project(camera); let px = (_pv.x * 0.5 + 0.5) * w, py = (-_pv.y * 0.5 + 0.5) * h;
  if (Math.abs(_pv.x) > 0.94 || Math.abs(_pv.y) > 0.9) { const l = Math.hypot(_pv.x, _pv.y) || 1; px = (0.5 + (_pv.x / l) * 0.94) * w; py = (0.5 - (_pv.y / l) * 0.9) * h; }
  px = clamp(px, 48, w - 48); py = clamp(py + yOff, 100, h - 148);
  el._mx = px; el._my = py;
  el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) translate(-50%,-50%)`;
  return dist;
}
// Nudge markers apart so labels never stack on top of each other on narrow screens.
function packMarkers(list) {
  const h = window.innerHeight, placed = [], items = [];
  for (const el of list) {
    if (!el || el.classList.contains('off') || el.classList.contains('behind') || el._mx == null) continue;
    items.push({ el, x: el._mx, y: el._my, hw: (el.offsetWidth || 56) / 2, hh: (el.offsetHeight || 36) / 2 });
  }
  if (!items.length) return;
  for (const it of items) {
    let x = it.x, y = it.y;
    for (let iter = 0; iter < 10; iter++) {
      let hitB = null;
      for (const b of placed) { if (Math.abs(x - b.x) < it.hw + b.hw - 3 && Math.abs(y - b.y) < it.hh + b.hh - 1) { hitB = b; break; } }
      if (!hitB) break;
      y = hitB.y + hitB.hh + it.hh + 2;
      if (y > h - 148) y = hitB.y - hitB.hh - it.hh - 2;
      y = clamp(y, 64, h - 148);
    }
    placed.push({ x, y, hw: it.hw, hh: it.hh });
    it.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`;
  }
}
function pendingNearest() {
  if (!game) return null; let best = null, bd = 1e9;
  for (const s of game.survivors) { if (s.state !== 'pending') continue; const d = Math.hypot(game.x - s.pos[0], game.z - s.pos[1]); if (d < bd) { bd = d; best = s; } }
  return best;
}
function pendingTarget() { const s = pendingNearest(); return s ? { x: s.pos[0], z: s.pos[1], s } : null; }
function updateCompassAndMarkers() {
  if (!game || !camera) return;
  camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const heading = (((-game.yaw * 180) / Math.PI) % 360 + 360) % 360;
  $('compass-track').style.transform = `translateX(${(-heading * 2).toFixed(1)}px)`;
  const target = game.carrying ? { x: game.cfg.lz.x, z: game.cfg.lz.z } : pendingTarget();
  const goal = $('compass-goal');
  if (target) {
    const dx = target.x - game.x, dz = target.z - game.z;
    const bearing = ((Math.atan2(dx, -dz) * 180 / Math.PI) % 360 + 360) % 360;
    const delta = ((bearing - heading + 540) % 360) - 180;
    goal.style.opacity = 1; goal.style.transform = `translateX(${clamp(delta * 2, -64, 64).toFixed(1)}px) rotate(45deg)`;
  } else goal.style.opacity = 0;

  const cfg = game.cfg, lzM = game.lzMarker;
  if (lzM) {
    lzM.classList.toggle('dim', !game.carrying); lzM.classList.toggle('active', !!game.carrying);
    const d = positionMarker(lzM, cfg.lz.x, world.lzY + 1.0, cfg.lz.z);
    const dist = lzM.querySelector('.m-dist'); if (dist) dist.textContent = Math.round(d) + 'm';
  }
  for (const m of game.markers) {
    const s = game.survivors[m.dataset.i];
    const show = s && s.state === 'pending';
    m.classList.toggle('off', !show); if (!show) continue;
    const wy = s.water ? (world.waterY || 0) + 0.72 : world.terrainY(s.pos[0], s.pos[1]) + 1.4;
    const dd = positionMarker(m, s.pos[0], wy, s.pos[1]);
    const dist = m.querySelector('.m-dist'); if (dist) dist.textContent = Math.round(dd) + 'm';
    const br = m.querySelector('.m-breath');
    if (br && s.breath != null) { const p = Math.max(0, Math.min(1, s.breath / 110)); br.classList.toggle('low', p < 0.36); br.firstElementChild.style.width = Math.round(p * 100) + '%'; }
  }
  if (game.combat) {
    for (const m of game.enemyMarkers) {
      const ei = +m.dataset.i, e = game.combat.enemies[ei];
      const show = e && e.state === 'alive';
      m.classList.toggle('off', !show); if (!show) continue;
      const dd = positionMarker(m, e.x, e.y + 2.15, e.z, ei === 0 ? -26 : ei === 1 ? 26 : ei === 2 ? -42 : 42);
      const bar = m.querySelector('.m-hp i'); if (bar) bar.style.width = Math.max(0, Math.round(e.hp / e.maxHp * 100)) + '%';
      const dist = m.querySelector('.m-dist'); if (dist) dist.textContent = Math.round(dd) + 'm';
    }
    packMarkers([game.lzMarker, ...game.markers.filter(m => !m.classList.contains('off')), ...game.enemyMarkers.filter(m => !m.classList.contains('off'))]);
  }
}
function buildMarkers() {
  const box = $('markers'); box.innerHTML = '';
  const lz = document.createElement('div'); lz.className = 'marker lz dim';
  lz.innerHTML = '<div class="m-ico"><svg viewBox="0 0 24 24"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg></div><div class="m-lbl">LZ</div><div class="m-dist"></div>';
  box.appendChild(lz); game.lzMarker = lz; game.markers = [];
  game.survivors.forEach(s => {
    const m = document.createElement('div'); m.className = 'marker victim' + (s.water ? ' water' : ''); m.dataset.i = s.i;
    const ico = s.water ? '<path d="M3 11c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 16c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>' : '<path d="M12 5v14M5 12h14"/>';
    m.innerHTML = '<div class="m-ico"><svg viewBox="0 0 24 24">' + ico + '</svg></div><div class="m-lbl"></div>' + (s.water ? '<div class="m-breath"><i></i></div>' : '') + '<div class="m-dist"></div>';
    m.querySelector('.m-lbl').textContent = shortName(s.name);
    box.appendChild(m); game.markers.push(m);
  });
  game.allyMarkers = []; game.enemyMarkers = [];
  (game.cfg.hostiles || []).forEach((h, i) => {
    const m = document.createElement('div'); m.className = 'marker hostile'; m.dataset.i = i;
    m.innerHTML = '<div class="m-ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg></div><div class="m-hp"><i></i></div><div class="m-dist"></div>';
    box.appendChild(m); game.enemyMarkers.push(m);
  });
}

/* ---------- radio + banner ---------- */
let radioTimer = null, radioQ = [], bannerTimer = null;
function showRadioNow(who, text, dur) {
  clearTimeout(radioTimer); $('radio-speaker').textContent = who; $('radio-text').textContent = text; $('radio').classList.add('on');
  radioTimer = setTimeout(() => { if (radioQ.length) { const n = radioQ.shift(); showRadioNow(n.who, n.text, n.dur); } else $('radio').classList.remove('on'); }, Math.max(1500, dur * 1000));
}
function say(who, text, dur = 4.5) { radioQ = []; showRadioNow(who, text, dur); }
function queueSay(who, text, dur = 4.5) { radioQ.push({ who, text, dur }); }
function prioritySay(who, text, dur = 2.4) {
  if (!$('radio').classList.contains('on')) { radioQ = []; showRadioNow(who, text, dur); }
  else radioQ.unshift({ who, text, dur });
}
function clearRadio() { clearTimeout(radioTimer); radioQ = []; $('radio').classList.remove('on'); }
function showBanner(text, kind = '', dur = 1.9) {
  const b = $('warning-banner'); b.textContent = text; b.className = 'on ' + kind; clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { b.className = kind; }, dur * 1000);
}
function hideBanner() { clearTimeout(bannerTimer); const b = $('warning-banner'); b.className = ''; }

/* =========================================================
   Mission runtime.
   ========================================================= */
let lastFrame = performance.now();
const actionBtn = $('action-btn');
actionBtn.addEventListener('pointerdown', e => {
  if (!game || game.phase !== 'playing') return;
  e.preventDefault(); e.stopPropagation(); input.actHold = true; input.actPulse = (input.actPulse || 0) + 1; input.wrapLast = null;
  actionBtn.classList.add('holding');
  try { actionBtn.setPointerCapture(e.pointerId); } catch (_) {}
  Sound.ensure();
});
actionBtn.addEventListener('pointermove', e => {
  if (!game || !input.actHold || game.phase !== 'playing') return;
  const r = actionBtn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const ang = Math.atan2(e.clientY - cy, e.clientX - cx);
  if (input.wrapLast != null) {
    let d = ang - input.wrapLast;
    while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    input.wrapAcc = (input.wrapAcc || 0) + Math.abs(d);
  }
  input.wrapLast = ang;
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => actionBtn.addEventListener(ev, () => { input.actHold = false; input.wrapLast = null; actionBtn.classList.remove('holding'); }));

const fireBtn = $('fire-btn');
fireBtn.addEventListener('pointerdown', e => {
  if (!game || game.phase !== 'playing') return;
  e.preventDefault(); e.stopPropagation(); Sound.ensure();
  if (game.carrying || game.targetIndex >= 0 || game.wantHold) { Sound.sfx('empty'); return; }
  input.fireHold = true; fireBtn.classList.add('holding');
  try { fireBtn.setPointerCapture(e.pointerId); } catch (_) {}
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => fireBtn.addEventListener(ev, () => { input.fireHold = false; fireBtn.classList.remove('holding'); }));

function setAction(show, progress = 0, s = null, act = null) {
  const ab = actionBtn;
  if (show) {
    ab.classList.add('show');
    const pct = Math.round(clamp(progress, 0, 1) * 100);
    ab.style.setProperty('--p', pct + '%');
    const lab = $('act-label'), sub = $('act-sub');
    let do_ = 'hold', label = 'Stabilize', aria = 'Hold to stabilize survivor', subTxt = pct > 0 ? pct + '%' : 'Hold';
    if (act && s) {
      do_ = act.do || 'hold';
      if (act.type === 'dig') {
        label = 'Dig out'; aria = 'Tap fast to dig out ' + shortName(s.name); subTxt = Math.min(act.taps, act.need) + '/' + act.need;
      } else {
        const st = s.wound.steps[s.step];
        label = (s.step + 1) + '/' + s.wound.steps.length + ' ' + st.btn;
        aria = (do_ === 'hold' ? 'Hold to ' : GESTURE_HINT[do_] + ' to ') + st.full.toLowerCase() + ' for ' + shortName(s.name);
        if (do_ === 'hold') subTxt = pct > 0 ? pct + '%' : 'Hold';
        else if (do_ === 'tap') subTxt = 'Tap ' + Math.min(act.taps, act.need) + '/' + act.need;
        else if (do_ === 'wrap') subTxt = pct > 0 ? 'Circle ' + pct + '%' : 'Circle';
        else if (do_ === 'time') subTxt = 'Hits ' + Math.min(act.hits, act.need) + '/' + act.need;
      }
    }
    if (ab.dataset.act !== do_) ab.dataset.act = do_;
    if (lab.textContent !== label) lab.textContent = label;
    if (sub.textContent !== subTxt) sub.textContent = subTxt;
    ab.setAttribute('aria-label', aria);
    ab.classList.toggle('hit', !!(s && game && game.act && game.act.goodT && game.time - game.act.goodT < 0.16));
    ab.classList.toggle('miss', !!(s && game && game.act && game.act.badT && game.time - game.act.badT < 0.2));
  } else {
    ab.classList.remove('show', 'holding', 'hit', 'miss'); ab.style.setProperty('--p', '0%'); ab.style.removeProperty('--sweep'); ab.dataset.act = 'hold'; input.actHold = false;
  }
}

let _carePopT = 0;
function showCarePop(txt, combo) {
  const el = $('care-pop'); if (!el) return;
  el.innerHTML = '<b>' + txt + '</b>' + (combo > 1 ? '<span>Streak ×' + combo + '</span>' : '');
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(_carePopT); _carePopT = setTimeout(() => el.classList.remove('on'), 1500);
}

let _treatKey = '';
function updateTreatCard() {
  const g = game, card = $('treat-card'), hud = $('hud'); if (!card || !hud || !g) return;
  const s = g.targetIndex >= 0 && g.survivors ? g.survivors[g.targetIndex] : null;
  const show = !!(s && s.state === 'pending' && ((s.wound && s.wound.steps) || s.buried));
  card.classList.toggle('on', show); hud.classList.toggle('treating', show);
  if (!show) { _treatKey = ''; return; }
  const key = s.i + ':' + (s.buried ? 'dug' : s.step);
  if (key !== _treatKey) {
    _treatKey = key;
    if (s.buried) {
      card.innerHTML = '<div class="tc-head"><span class="tc-name">' + shortName(s.name) + '</span><span class="tc-count">Trapped</span></div>' +
        '<div class="tc-wound"><i>Buried</i> ' + (s.buriedKind === 'rubble' ? 'Trapped under rubble' : 'Buried under snow') + '</div>' +
        '<div class="tc-now">Dig them out. Tap the gold button fast. <span class="tc-do">Tap fast</span></div>' +
        '<div class="tc-bar"><i></i></div>';
    } else {
      const at = actionType(s.wound.steps[s.step].btn);
      card.innerHTML = '<div class="tc-head"><span class="tc-name">' + shortName(s.name) + '</span><span class="tc-count">' + (s.water ? 'Sea rescue' : 'Care') + ' ' + (s.step + 1) + '/' + s.wound.steps.length + '</span></div>' +
        '<div class="tc-wound"><i>' + (s.water ? 'Rescue' : 'Wound') + '</i> ' + s.wound.label + ' — ' + s.wound.where + '</div>' +
        '<div class="tc-steps">' + s.wound.steps.map((st, k) => '<span class="tc-step' + (k < s.step ? ' done' : k === s.step ? ' cur' : '') + '">' + (k < s.step ? '✓ ' : '') + st.btn + '</span>').join('') + '</div>' +
        '<div class="tc-now">' + s.wound.steps[s.step].full + ' <span class="tc-do">' + GESTURE_HINT[at] + '</span></div>' +
        '<div class="tc-bar"><i></i></div>';
    }
  }
  const bar = card.querySelector('.tc-bar i'); if (bar) bar.style.width = Math.round(clamp(g.progress, 0, 1) * 100) + '%';
}

function hostilesLeft(g) { const c = g && g.combat; return c ? c.enemies.reduce((n, e) => n + (e.state === 'alive' ? 1 : 0), 0) : 0; }
function updateObjective() {
  if (!game) return;
  const g = game; let text = '';
  const allSafe = g.survivors.every(s => s.state === 'safe');
  if (g.phase === 'extracting') text = 'Extraction inbound — hold the LZ';
  else if (allSafe) {
    const left = hostilesLeft(g);
    text = (g.cfg.hotLz && left > 0) ? ('LZ HOT — clear ' + left + ' hostile' + (left === 1 ? '' : 's') + ' for Dustoff') : 'All survivors are aboard';
  }
  else if (g.carrying) text = (g.carrying.water ? 'Tow ' : 'Carry ') + shortName(g.carrying.name) + ' to the landing zone';
  else {
    const near = g.targetIndex >= 0 ? g.survivors[g.targetIndex] : null, p = near || pendingNearest();
    if (near && near.buried) text = 'Dig out ' + shortName(near.name) + ' — tap fast';
    else if (near && near.wound && near.wound.steps[near.step]) { const st = near.wound.steps[near.step]; text = 'Treat ' + shortName(near.name) + ' — ' + st.btn + ' (' + GESTURE_HINT[actionType(st.btn)] + ')'; }
    else if (p) text = p.buried ? `Find and dig out ${shortName(p.name)}` : p.water ? `Reach ${shortName(p.name)} in the water — keep them up` : `Reach ${shortName(p.name)} — treat the wound, then carry to the LZ`;
    else text = 'Reach the survivors';
  }
  const el = $('obj-text'); if (el.textContent !== text) el.textContent = text;
}
function setText(el, txt) { txt = String(txt); if (el.textContent !== txt) el.textContent = txt; }
function updateHudLive(dt) {
  const g = game; if (!g) return;
  g.hudT -= dt;
  if (g.hudT <= 0) {
    g.hudT = 0.14; updateObjective();
    const distEl = $('obj-dist'); let dtxt = '';
    const tg = g.carrying ? { x: g.cfg.lz.x, z: g.cfg.lz.z } : pendingTarget();
    if (tg) dtxt = (g.carrying ? 'Landing zone · ' : (tg.s && tg.s.water ? 'Swimmer · ' : 'Beacon · ')) + Math.round(Math.hypot(tg.x - g.x, tg.z - g.z)) + ' m';
    if (distEl.textContent !== dtxt) distEl.textContent = dtxt;
  }
  const hp = Math.max(0, g.health), hpp = Math.round(hp / g.maxHealth * 100);
  $('bar-health').style.width = hpp + '%'; setText($('val-health'), hpp);
  const spp = Math.round(clamp(g.stamina / g.maxStamina, 0, 1) * 100);
  $('bar-stamina').style.width = spp + '%'; setText($('val-stamina'), spp);
  const chip = $('carry-chip'), ct = g.carrying ? (g.carrying.water ? 'Tow: ' : 'Carry: ') + shortName(g.carrying.name) : '';
  if (ct) { if (!chip.classList.contains('on')) chip.classList.add('on'); if (chip.textContent !== ct) chip.textContent = ct; } else chip.classList.remove('on');
  g.fxDamage = Math.max(0, (g.fxDamage || 0) - dt * 1.35); $('fx-damage').style.opacity = Math.min(0.9, g.fxDamage).toFixed(2);
  g.fxTint = Math.max(0, (g.fxTint || 0) - dt * 2.2);
  const tint = $('fx-tint'); tint.style.background = g.fxTintColor || '#ff9a4a'; tint.style.opacity = g.fxTint.toFixed(2);
  $('fx-flash').style.opacity = Math.min(0.55, (world.flash || 0) * 0.6).toFixed(2);
  const cb = g.combat;
  if (cb) {
    const busy = !!g.carrying || g.targetIndex >= 0 || g.wantHold || g.phase !== 'playing';
    const fb = $('fire-btn'); if (fb) fb.classList.toggle('off', busy && !g.carrying);
    setText($('fire-sub'), cb.reload > 0 ? 'Reloading' : g.carrying ? 'Carrying' : (g.targetIndex >= 0 || g.wantHold) ? 'Hands busy' : cb.mag + ' rds');
    setText($('val-ammo'), cb.reload > 0 ? '--' : cb.mag);
    $('bar-ammo').style.width = Math.round((cb.reload > 0 ? clamp(1 - cb.reload / 1.45, 0, 1) : cb.mag / cb.magSize) * 100) + '%';
    const ret = $('reticle'); ret.classList.toggle('on', !!g.aiming && !g.carrying); ret.classList.toggle('hit', cb.hitT > 0); ret.classList.toggle('off', !!g.carrying);
    const hy = $('obj-hostile');
    if (hy) {
      const aliveN = hostilesLeft(g);
      let ht = '', hc = '';
      if (aliveN > 0) { ht = 'Hostiles: ' + aliveN; hc = 'hot'; }
      else if (cb.enemies.length) { ht = 'Area secure'; hc = 'good'; }
      setText(hy, ht); hy.className = hc;
    }
    const chip2 = $('care-chip');
    if (chip2) {
      const acc = g.careMax ? Math.round(g.careScore / g.careMax * 100) : 100;
      const on = g.careSteps > 0;
      chip2.classList.toggle('on', on);
      if (on) setText(chip2, (g.careCombo > 1 ? 'Streak ×' + g.careCombo + ' · ' : 'Care ') + acc + '%');
    }
  }
  updateTreatCard();
}

function disposeScene() {
  if (world) { try { world.dispose(); } catch (e) {} }
  if (scene) {
    scene.traverse(o => {
      if (o.isMesh || o.isPoints || o.isLineSegments || o.isSprite) {
        if (o.geometry && o.geometry.dispose) o.geometry.dispose();
        if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m && m.dispose) { try { m.dispose(); } catch (e) {} } }); }
      }
    });
  }
  world = null; scene = null; camera = null; game = null;
}
function cleanupMission() {
  resetInput(); clearRadio(); hideBanner();
  if (document.pointerLockElement === glCanvas && document.exitPointerLock) { try { document.exitPointerLock(); } catch (e) {} }
  $('game-screen').classList.remove('playing'); $('touch-hint').classList.remove('on');
  const ab = actionBtn; ab.classList.remove('show', 'holding'); ab.style.setProperty('--p', '0%');
  const tc = $('treat-card'); if (tc) tc.classList.remove('on'); $('hud').classList.remove('treating'); _treatKey = '';
  const fb = $('fire-btn'); if (fb) fb.classList.remove('holding', 'off');
  const ret = $('reticle'); if (ret) ret.classList.remove('on', 'hit', 'off');
  $('markers').innerHTML = '';
  disposeScene();
}
function exitToHub() {
  cleanupMission(); showScreen('hub'); renderHub(); Sound.setAmbient(null);
}

function startMission(idx) {
  const cfg = OPS[idx]; if (!cfg) return;
  closeAllModals(); Sound.ensure(); Sound.sfx('ui');
  if (!initRenderer()) return;
  cleanupMission();
  scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(cfg.theme.fog, cfg.theme.fogDensity);
  camera = new THREE.PerspectiveCamera(69, window.innerWidth / Math.max(1, window.innerHeight), 0.055, 900); camera.rotation.order = 'YXZ';
  const q = resolveQuality();
  renderer.toneMappingExposure = cfg.theme.exposure;
  renderer.setPixelRatio(q === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : q === 'medium' ? Math.min(window.devicePixelRatio || 1, 1.5) : 1);
  renderer.shadowMap.enabled = q !== 'saver';
  world = new World(cfg, renderer, scene, camera, { quality: q });
  world.onStrikeDetonate = onStrikeDetonate;
  resizeRenderer();
  const eff = skillEffects(save), sp = cfg.spawn;
  game = {
    idx, cfg, phase: 'playing', time: 0, damageTaken: 0, health: eff.maxHealth, maxHealth: eff.maxHealth, stamina: eff.maxStamina, maxStamina: eff.maxStamina,
    x: sp.x, z: sp.z, y: world.terrainY(sp.x, sp.z), yaw: sp.yaw, pitch: -0.035, yawTarget: sp.yaw, pitchTarget: -0.035,
    vx: 0, vz: 0, bobPhase: 0, bobAmp: 0, stepT: 0, sprinting: false, exhausted: false, carrying: null, carryIndex: -1,
    survivors: cfg.survivors.map((s, i) => ({ name: s.name, role: s.role, pos: s.pos, i, state: 'pending', water: !!s.water, buried: !!s.buried, buriedKind: s.buried || null, wound: s.wound || null, step: 0, breath: s.water ? 110 : 0, grabbed: false, woundSaid: false, shoutStage: 0 })), rescued: 0,
    targetIndex: -1, canAct: false, progress: 0, wantHold: false, tickSaid: -9,
    strikeTimer: Math.max(3.6, cfg.hazard.freq * 0.95), strikeIdx: 0, deliveryCooldown: 0, zoneTick: 0, inZone: -1, zoneMsgT: 0,
    lastHurt: -99, lastHurtSfx: 0, lastLowSay: -99, lowSaid: false, lastEdgeMsg: -99, shake: 0, fxDamage: 0, fxTint: 0, fxTintColor: '#ff9a4a',
    hudT: 0, hintT: 0, extractTimer: 0, pausedFrom: null, score: 0, grabDip: 0, careSteps: 0, hoists: 0, digs: 0, careScore: 0, careMax: 0, careCombo: 0, bestCombo: 0, act: null, carryWater: false, pendingRadio: { t: 4.2, who: 'Senior', text: cfg.radioIn.text, dur: 7.2 }
  };
  const cHost = cfg.hostiles || [];
  game.combat = {
    enemies: cHost.map((h, i) => ({ i, homeX: h.pos[0], homeZ: h.pos[1], swA: 0.4 + i * 1.3, swx: Math.cos(i * 1.9 + 0.5), swz: Math.sin(i * 1.9 + 0.5), x: h.pos[0], z: h.pos[1], y: world.terrainY(h.pos[0], h.pos[1]), hp: h.hp || 100, maxHp: h.hp || 100, state: 'alive', fireT: 2.1 + i * 0.85, burst: 0, burstT: 0, pendingHit: false, hitApplied: false, hitT: 0 })),
    mag: 24, magSize: 24, reload: 0, fireCd: 0, hitT: 0, kills: 0, killsPlayer: 0, shots: 0, hits: 0, chatterT: 0, cleared: false, contact: false
  };
  game.rifleKick = 0; game.firing = false; game.aiming = false;
  if (world.rigRifle) { world.setRigBusy(false); world.syncRig(); }
  buildMarkers(); updateObjective(); updateHudLive(0.2); updateCompassAndMarkers();
  $('hud-emblem').innerHTML = emblemSvg(save.rankIndex);
  $('hud-rank-code').textContent = RANKS[save.rankIndex].code + ' ' + RANKS[save.rankIndex].short;
  $('hud-op-name').textContent = `Op ${pad2(idx + 1)} · ${cfg.title}`;
  $('fx-damage').style.opacity = 0; $('fx-tint').style.opacity = 0; $('fx-flash').style.opacity = 0;
  clearRadio(); Sound.setAmbient(cfg.theme.particles.kind);
  document.body.classList.toggle('touch', isTouch.value);
  $('touch-hint').classList.remove('on');
  if (isTouch.value) { $('touch-hint').classList.add('on'); game.hintT = 6.5; }
  showScreen('game'); $('game-screen').classList.add('playing');
  try { if (window.LLAchievements) window.LLAchievements.markPlayed(SITE_GAME_ID); } catch (e) {}
  lastFrame = performance.now();
}

function updatePlayer(dt) {
  const g = game, k = input.keys, eff = skillEffects(save);
  const lk = Math.min(1, dt * 18); g.yaw += (g.yawTarget - g.yaw) * lk; g.pitch += (g.pitchTarget - g.pitch) * lk;
  let ix = 0, iy = 0;
  if (k.has('KeyW') || k.has('ArrowUp')) iy += 1;
  if (k.has('KeyS') || k.has('ArrowDown')) iy -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
  if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
  ix += input.moveX; iy += input.moveY;
  const im = Math.hypot(ix, iy); if (im > 1) { ix /= im; iy /= im; }
  const mag = Math.min(1, Math.hypot(ix, iy));
  const dz = 0.08, moveMag = mag <= dz ? 0 : (mag - dz) / (1 - dz);
  const hold = input.actHold || k.has('KeyE') || k.has('Space');
  g.wantHold = hold;
  // While your hands are on a survivor the view settles onto them, so you see the wound and each dressing go on.
  if (g.phase === 'playing' && !g.carrying && g.targetIndex >= 0) {
    const s = g.survivors[g.targetIndex];
    if (s) {
      // Aim at the wounded spot itself so the wound and each dressing stay in frame.
      let ax = s.pos[0], az = s.pos[1];
      const grp = world.survivorGroups && world.survivorGroups[s.i];
      if (!s.water && grp && s.wound) {
        const off = { thigh: [-0.52, 0.13], leg: [-0.78, 0.1], arm: [0.24, -0.34], chest: [0.08, 0.02], head: [0.6, 0.05] }[s.wound.region];
        if (off) { const ry = grp.rotation.y, c = Math.cos(ry), sn = Math.sin(ry); ax += off[0] * c + off[1] * sn; az += -off[0] * sn + off[1] * c; }
      }
      const dx = ax - g.x, dz = az - g.z, dd = Math.hypot(dx, dz) || 1;
      const wantPitch = s.water ? -0.3 : -0.6;
      g.pitchTarget += (wantPitch - g.pitchTarget) * Math.min(1, dt * 2.6);
      if (hold) {
        const wantYaw = Math.atan2(-dx / dd, -dz / dd);
        const dyaw = ((wantYaw - g.yawTarget + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        g.yawTarget += dyaw * Math.min(1, dt * 3.0);
      }
    }
  }
  const actNow = hold && g.targetIndex >= 0 && !g.carrying && g.phase === 'playing';
  const waterY = world.waterY;
  const depth = waterY != null ? Math.max(0, waterY - world.terrainY(g.x, g.z)) : 0;
  const inWater = depth > 0.06;
  g.waterCover = inWater && depth > 0.38;
  const floodY = world.floodY != null ? world.floodY : null;
  const fDepth = floodY != null ? Math.max(0, floodY - world.terrainY(g.x, g.z)) : 0;
  g.floodDepth = fDepth;
  let speed = 0, sprint = false;
  if (g.phase === 'playing' && !actNow) {
    speed = g.carrying ? 2.35 * eff.carryMult : 3.15;
    if (inWater) {
      speed *= 1 - 0.42 * Math.min(1, depth / 0.9);
      if (g.carrying) speed *= 0.8;
    }
    if (fDepth > 0.22) speed *= 1 - 0.42 * Math.min(1, fDepth / 0.9);
    const touchMove = Math.hypot(input.moveX, input.moveY) > 0.05;
    const shift = k.has('ShiftLeft') || k.has('ShiftRight');
    if (!g.carrying && !inWater && iy > 0.55 && mag > 0.86 && g.stamina > 1 && !g.exhausted && (touchMove || shift)) { sprint = true; speed = 5.0; }
  }
  const walkScale = g.carrying ? (0.45 + 0.55 * moveMag) : (0.35 + 0.65 * moveMag);
  const sy = Math.sin(g.yaw), cy = Math.cos(g.yaw);
  const wx = (-sy) * iy + cy * ix, wz = (-cy) * iy + (-sy) * ix;
  const tvx = wx * speed * walkScale, tvz = wz * speed * walkScale;
  const accel = 1 - Math.exp(-11 * dt);
  g.vx += (tvx - g.vx) * accel; g.vz += (tvz - g.vz) * accel;
  if (moveMag <= 0) { g.vx *= Math.exp(-13 * dt); g.vz *= Math.exp(-13 * dt); }
  if (actNow) { g.vx *= Math.exp(-24 * dt); g.vz *= Math.exp(-24 * dt); }
  let nx = g.x + g.vx * dt, nz = g.z + g.vz * dt;
  const b = world.bounds, nr = Math.hypot(nx, nz);
  if (nr > b) {
    nx *= b / nr; nz *= b / nr;
    const dot = g.vx * nx + g.vz * nz; if (dot > 0) { g.vx -= nx / b * dot; g.vz -= nz / b * dot; }
    if (g.time - g.lastEdgeMsg > 7) { g.lastEdgeMsg = g.time; queueSay('Senior', 'That is the edge of the search box. Stay close to the team.', 3.2); }
  }
  for (const c of world.colliders) {
    const dx = nx - c.x, dzc = nz - c.z, d = Math.hypot(dx, dzc), min = c.r + 0.42;
    if (d < min && d > 0.0001) {
      nx = c.x + dx / d * min; nz = c.z + dzc / d * min;
      const vn = g.vx * (dx / d) + g.vz * (dzc / d); if (vn < 0) { g.vx -= dx / d * vn; g.vz -= dzc / d * vn; }
    }
  }
  g.x = nx; g.z = nz; g.y = world.terrainY(nx, nz);
  if (sprint) { g.stamina -= 14 * dt; if (g.stamina <= 0) { g.stamina = 0; g.exhausted = true; } }
  else { g.stamina = Math.min(g.maxStamina, g.stamina + 19 * dt); if (g.exhausted && g.stamina >= 25) g.exhausted = false; }
  g.sprinting = sprint; const spd = Math.hypot(g.vx, g.vz); g.moving = moveMag > 0.12 && spd > 0.35;
  g.bobAmp += ((g.moving ? (sprint ? 0.085 : g.carrying ? 0.064 : 0.05) : 0) - g.bobAmp) * Math.min(1, dt * 8);
  g.bobPhase += dt * (sprint ? 11.2 : g.carrying ? 7.4 : 8.7) * (0.35 + 0.65 * Math.min(1, spd / 3.2));
  if (g.moving) {
    g.stepT -= dt * Math.max(0.8, spd * 0.52) * (inWater ? 0.55 : 1);
    if (g.stepT <= 0) { g.stepT = 1; Sound.sfx(inWater ? 'swim' : 'step'); }
  }
  g.shake = Math.max(0, (g.shake || 0) - dt * 3.0);
  const sh = g.shake, shX = (Math.random() - 0.5) * sh * 0.26, shY = (Math.random() - 0.5) * sh * 0.2, shR = (Math.random() - 0.5) * sh * 0.045;
  const bobY = Math.sin(g.bobPhase * 2) * g.bobAmp, bobX = Math.cos(g.bobPhase) * g.bobAmp * 0.6;
  const eye = 1.72 + (g.carrying ? -0.035 : 0) + (sprint ? -0.025 : 0);
  g.grabDip = Math.max(0, (g.grabDip || 0) - dt * 1.7);
  const dip = Math.sin(clamp(g.grabDip / 0.75, 0, 1) * Math.PI) * 0.3;
  let swimY = waterY != null && g.y < waterY + 0.06 ? Math.max(g.y + eye, waterY + 0.38) + Math.sin(g.time * 2.1) * 0.035 : g.y + eye;
  if (floodY != null && fDepth > 0.3) swimY = Math.max(swimY, floodY + 0.42 + Math.sin(g.time * 2.1) * 0.035);
  camera.position.set(g.x + bobX * 0.36 + shX, swimY + bobY * 0.8 + shY - dip, g.z);
  camera.rotation.set(g.pitch + shR * 0.2 - dip * 0.25, g.yaw, -ix * 0.016 + Math.sin(g.bobPhase) * g.bobAmp * 0.08 + shR + (g.carrying ? Math.sin(g.bobPhase) * 0.008 : 0) + (inWater ? Math.sin(g.time * 1.7) * 0.018 + dip * 0.5 : 0));
  world.setTowing(!!g.carrying && waterY != null && g.y < waterY - 0.32, g.carryIndex);
  const fovT = sprint ? 73 : g.carrying ? 66 : 69;
  if (Math.abs(camera.fov - fovT) > 0.03) { camera.fov += (fovT - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
}

/* ---------- hazards ---------- */
function scheduleStrike() {
  const g = game, h = g.cfg.hazard; if (!h || !h.types || !h.types.length) return;
  const eff = skillEffects(save), type = h.types[g.strikeIdx % h.types.length], def = STRIKE_DEFS[type] || STRIKE_DEFS.ember;
  const late = g.idx >= 7 ? 1.08 : 1;
  let x, z; const roll = Math.random(); const pending = g.survivors.filter(s => s.state === 'pending' && s.i !== g.targetIndex);
  if (pending.length && roll < 0.32) {
    const s = pending[(Math.random() * pending.length) | 0]; const sc = s.water ? 6.5 : 4.2; x = s.pos[0] + (Math.random() - 0.5) * sc; z = s.pos[1] + (Math.random() - 0.5) * sc;
  } else {
    const lead = g.waterCover ? 0 : Math.random() * 1.3; const sc = g.waterCover ? 8.5 : 6.5; x = g.x + g.vx * lead + (Math.random() - 0.5) * sc; z = g.z + g.vz * lead + (Math.random() - 0.5) * sc;
  }
  const lx = g.cfg.lz.x, lz = g.cfg.lz.z;
  if (Math.hypot(x - lx, z - lz) < 6.5) { const a = Math.atan2((x - lx) || 0.01, (z - lz) || 0.01); x = lx + Math.sin(a) * 8; z = lz + Math.cos(a) * 8; }
  const b = world.bounds - 1.6, r = Math.hypot(x, z); if (r > b) { x *= b / r; z *= b / r; }
  // In the sea a slow swimmer cannot outrun a ring: keep it clear of the player and of the swimmer being held.
  const wyS = world.waterY;
  if (wyS != null && world.terrainY(x, z) < wyS - 0.2) {
    const push = (cx, cz, minD) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz) || 0.01; if (d < minD) { x = cx + (dx / d) * minD; z = cz + (dz / d) * minD; } };
    push(g.x, g.z, g.carrying ? 4.8 : 3.6);
    const cur = g.carrying || (g.targetIndex >= 0 ? g.survivors[g.targetIndex] : null);
    if (cur) push(cur.pos[0], cur.pos[1], 3.4);
    const rr = Math.hypot(x, z); if (rr > b) { x *= b / rr; z *= b / rr; }
  }
  const warn = h.warn + eff.warnBonus;
  world.addStrike(x, z, type, warn, h.radius * late, h.damage);
  g.strikeIdx++;
  showBanner(def.toast, 'warn', Math.min(1.95, warn)); Sound.sfx('warn'); buzz([18, 40, 18]);
}
function onStrikeDetonate(info) {
  const g = game; if (!g || g.phase === 'done' || g.phase === 'failed') return;
  const d = Math.hypot(g.x - info.x, g.z - info.z), def = info.def || STRIKE_DEFS[info.type] || {};
  Sound.sfx(def.sfx || 'boom');
  const dn = clamp(1 - d / 42, 0, 1); g.shake = Math.max(g.shake, 0.22 + dn * 0.85);
  if (d < info.radius + 0.35 && (g.phase === 'playing' || g.phase === 'extracting')) {
    const k = 1 - 0.5 * clamp(d / info.radius, 0, 1);
    hurtPlayer(info.damage * k, info.type);
  }
}
function hurtPlayer(amount, source, opts = {}) {
  const g = game; if (!g || (g.phase !== 'playing' && g.phase !== 'extracting')) return;
  const gate = opts.gate !== false;
  if (gate && g.time - (g.lastHurt == null ? -99 : g.lastHurt) < 0.25) return;
  const eff = skillEffects(save); amount *= eff.hazardMult;
  g.health -= amount; g.damageTaken += amount; if (gate) g.lastHurt = g.time;
  if (opts.fx !== false) {
    g.fxDamage = Math.min(1, (g.fxDamage || 0) + 0.32 + amount / 42);
    const col = source === 'ice' ? '#9fd8ff' : source === 'fire' ? '#ff7a2a' : source === 'surf' ? '#46b9cf' : source === 'dust' ? '#c6935c' : '#ff9a4a';
    g.fxTint = Math.min(0.55, (g.fxTint || 0) + 0.26); g.fxTintColor = col;
  }
  if (gate && g.time - (g.lastHurtSfx == null ? -9 : g.lastHurtSfx) > 0.3) { g.lastHurtSfx = g.time; Sound.sfx('hurt'); buzz([26, 40, 26]); }
  if (g.health <= 0) { g.health = 0; failMission(); return; }
  if (g.health / g.maxHealth < 0.42 && g.time - (g.lastLowSay == null ? -99 : g.lastLowSay) > 16) {
    g.lastLowSay = g.time; const low = g.cfg.lines && g.cfg.lines.low;
    if (low) { if (g.carrying) queueSay(low.who, low.text, 3.8); else say(low.who, low.text, 3.8); }
  }
}
function updateHazards(dt) {
  const g = game; if (!g) return;
  if (g.phase === 'playing' || g.phase === 'extracting') {
    const h = g.cfg.hazard;
    if (h && h.types && h.types.length) {
      g.strikeTimer -= dt;
      if (g.strikeTimer <= 0) { scheduleStrike(); const pressure = 1 - Math.min(0.28, g.time * 0.0018); g.strikeTimer = Math.max(2.6, h.freq * pressure) * (0.86 + Math.random() * 0.3); }
    }
  }
  let inZ = -1;
  if (g.phase === 'playing') { for (let i = 0; i < world.zones.length; i++) { const zo = world.zones[i]; if (Math.hypot(g.x - zo.x, g.z - zo.z) < zo.r) { inZ = i; break; } } }
  if (inZ >= 0) {
    const zo = world.zones[inZ];
    if (g.inZone !== inZ) { g.inZone = inZ; showBanner((zo.def.label || 'HAZARD') + ' ZONE — MOVE OUT', 'warn', 1.5); Sound.sfx('warn'); }
    hurtPlayer((zo.def.dmg || 10) * dt, zo.kind, { gate: false, fx: g.zoneFxT == null || g.time - g.zoneFxT > 0.35 });
    if (g.zoneFxT == null || g.time - g.zoneFxT > 0.35) g.zoneFxT = g.time;
  } else g.inZone = -1;
  // High Water: the flood keeps rising. Deep water slows you and wears you down.
  if ((g.phase === 'playing' || g.phase === 'extracting') && world.floodY != null && g.floodDepth > 0.35) {
    const fx = g.floodFxT == null || g.time - g.floodFxT > 0.4;
    hurtPlayer((g.cfg.flood.dmg || 7) * dt, 'surf', { gate: false, fx });
    if (fx) { g.floodFxT = g.time; if (g.time - (g.floodWarnT || -99) > 6) { g.floodWarnT = g.time; showBanner('DEEP WATER — GET TO HIGH GROUND', 'warn', 1.5); } }
  }
  // Smoke Line: the fire front advances south. Get caught behind it and you burn.
  const ff = g.cfg.fireFront;
  if ((g.phase === 'playing' || g.phase === 'extracting') && ff && world.fireFrontZ != null) {
    const fz = world.fireFrontZ, inside = g.z < fz + 1.2;
    if (inside) {
      const fx = g.ffFxT == null || g.time - g.ffFxT > 0.35;
      hurtPlayer(ff.dmg * dt, 'fire', { gate: false, fx });
      if (fx) { g.ffFxT = g.time; if (g.time - (g.ffWarnT || -99) > 5) { g.ffWarnT = g.time; prioritySay('Senior', 'You are in the burn line! Get south, now!', 2.2); } }
    } else if (g.z - fz < (ff.warnAt || 8) && g.time - (g.ffWarnT || -99) > 7) {
      g.ffWarnT = g.time; showBanner('FIRE FRONT — MOVE SOUTH', 'warn', 1.6); Sound.sfx('warn');
    }
  }
}

/* ---------- combat: carbine, hostiles, and the airmen beside you ---------- */
const ROLE_COLOR = { SF: 0x8fc4ff, CCT: 0x8ff0e0, CRO: 0xffdf9a, SR: 0xc7e6a0 };
const _mz = new THREE.Vector3(), _mz2 = new THREE.Vector3();
let _lastKillBark = -99;

function primaryFireAllowed() {
  const g = game; if (!g || !g.combat) return false;
  return g.phase === 'playing' && !g.carrying && g.targetIndex < 0 && !g.wantHold;
}
function aimEnemy(assist) {
  const g = game; if (!g || !g.combat) return null;
  const cp = Math.cos(g.pitch), fx = -Math.sin(g.yaw) * cp, fy = Math.sin(g.pitch), fz = -Math.cos(g.yaw) * cp;
  const ox = g.x, oy = g.y + 1.72, oz = g.z;
  let best = null, bl = 1e9;
  for (const e of g.combat.enemies) {
    if (e.state !== 'alive') continue;
    const tx = e.x - ox, ty = (e.y + 1.15) - oy, tz = e.z - oz, along = tx * fx + ty * fy + tz * fz;
    if (along < 1.2) continue;
    const lat = Math.hypot(tx - fx * along, ty - fy * along, tz - fz * along);
    const tol = (assist ? 1.15 : 0.62) + along * 0.028;
    if (lat < tol && lat < bl) { bl = lat; best = { e, along, lat }; }
  }
  return best;
}
function startReload() {
  const g = game, c = g && g.combat; if (!c || c.reload > 0 || c.mag >= c.magSize || g.phase !== 'playing') return;
  c.reload = 1.45; input.fireHold = false; input.mouseDown = false; Sound.sfx('reload');
}
function damageEnemy(e, dmg, by) {
  if (!e || e.state !== 'alive') return;
  e.hp -= dmg; e.hitT = 0.14;
  const f = world.enemyGroups[e.i]; if (f) f.userData.hit = 0.14;
  if (e.hp <= 0) killEnemy(e, by);
}
function killEnemy(e, by) {
  const g = game, c = g.combat; if (e.state === 'dead') return;
  e.state = 'dead'; e.hp = 0; e.burst = 0; e.hitT = 0;
  const f = world.enemyGroups[e.i]; if (f) { f.userData.dead = true; f.userData.deadT = 0; }
  c.kills++; if (by === 'player') c.killsPlayer++;
  Sound.sfx('kill');
  if (by === 'player') toast('<span class="dot">✕</span><span><b>Hostile down</b> · ' + c.killsPlayer + ' by your carbine</span>', 1400);
  if (hostilesLeft(g) === 0) {
    c.cleared = true;
    showBanner('AREA SECURE', 'good', 2.2);
    if (g.phase === 'playing' && g.survivors.every(x => x.state === 'safe')) startExtraction();
  }
}
function startExtraction() {
  const g = game; if (!g || g.phase !== 'playing') return;
  g.phase = 'clearing'; g.clearingT = 1.25;
  const all = g.cfg.lines && g.cfg.lines.all; if (all) queueSay(all.who, all.text, 5.2);
  updateObjective();
}
function fireShot() {
  const g = game, c = g.combat;
  if (c.reload > 0 || c.fireCd > 0 || !primaryFireAllowed()) return;
  if (c.mag <= 0) { Sound.sfx('empty'); startReload(); return; }
  c.mag--; c.fireCd = 0.115; c.shots++; g.rifleKick = 1; Sound.sfx('shot');
  if (save.settings.haptics) { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
  g.pitchTarget = clamp(g.pitchTarget + 0.007 + Math.random() * 0.006, -1.05, 1.05);
  g.yawTarget += (Math.random() - 0.5) * 0.008; g.shake = Math.max(g.shake, 0.07);
  const assist = isTouch.value, aim = aimEnemy(assist);
  const cp = Math.cos(g.pitch), fx = -Math.sin(g.yaw) * cp, fy = Math.sin(g.pitch), fz = -Math.cos(g.yaw) * cp;
  world.getMuzzleWorld(_mz);
  let ex, ey, ez;
  if (aim) {
    const e = aim.e; ex = e.x; ey = e.y + 1.15; ez = e.z;
    c.hitT = 0.1; c.hits++; Sound.sfx('hit');
    world.spawnSparks(ex, ey, ez, 0xffc070, 8);
    world.spawnTracer(_mz.x, _mz.y, _mz.z, ex, ey, ez, 0xffe2a0, 0.014);
    damageEnemy(e, 34, 'player');
  } else {
    const spread = assist ? 1.4 : 0.8;
    ex = g.x + fx * 38 + (Math.random() - 0.5) * spread * 2;
    ey = g.y + 1.72 + fy * 38 + (Math.random() - 0.7) * spread;
    ez = g.z + fz * 38;
    const gy = world.terrainY(ex, ez); if (ey < gy + 0.3) { ey = gy + 0.12; world.spawnSparks(ex, ey, ez, 0xd8c4a0, 4); }
    world.spawnTracer(_mz.x, _mz.y, _mz.z, ex, ey, ez, 0xffe2a0, 0.014);
  }
  world.spawnFlash(_mz.x, _mz.y, _mz.z, 0xffd27a, 0.85, 0.085);
}
function enemyTracer(e) {
  const g = game, c = g.combat;
  world.fighterMuzzle('enemy', e.i, _mz2);
  if (e.pendingHit && !e.hitApplied) {
    e.hitApplied = true;
    world.spawnTracer(_mz2.x, _mz2.y, _mz2.z, g.x, g.y + 1.28, g.z, 0xff9a5a, 0.02);
    hurtPlayer(5 + g.idx * 0.45, 'bullet', { gate: true });
  } else {
    const a = Math.random() * 6.28, r = 0.7 + Math.random() * 1.2;
    world.spawnTracer(_mz2.x, _mz2.y, _mz2.z, g.x + Math.cos(a) * r, g.y + 1.2 + (Math.random() - 0.3) * 1.1, g.z + Math.sin(a) * r, 0xff9a5a, 0.02);
    if (Math.random() < 0.45) Sound.sfx('whiz');
  }
  world.spawnFlash(_mz2.x, _mz2.y, _mz2.z, 0xffb060, 0.75, 0.075);
}
function updateCombat(dt) {
  const g = game, c = g && g.combat; if (!c) return;
  if (c.fireCd > 0) c.fireCd -= dt;
  if (c.hitT > 0) c.hitT -= dt;
  if (c.chatterT > 0) c.chatterT -= dt;
  g.rifleKick = Math.max(0, g.rifleKick - dt * 9);
  if (c.reload > 0) { c.reload -= dt; if (c.reload <= 0) { c.reload = 0; c.mag = c.magSize; Sound.sfx('beep'); } }
  const active = g.phase === 'playing' || g.phase === 'extracting';
  if (!active) { g.firing = false; g.aiming = false; return; }
  if (!c.contact && g.time > 1.7) { c.contact = true; showBanner('CONTACT — RETURN FIRE', 'warn', 2.3); Sound.sfx('warn'); buzz([30, 40, 30]); }
  const wantFire = (input.fireHold || input.keys.has('KeyF') || input.mouseDown) && primaryFireAllowed();
  g.firing = wantFire; if (wantFire) fireShot();
  g.aiming = !g.carrying && !!aimEnemy(isTouch.value);
  const ff = g.cfg.fireFront, fzNow = world.fireFrontZ;
  for (const e of c.enemies) {
    if (e.state !== 'alive') continue;
    const sway = Math.sin(g.time * 0.55 + e.swA) * 0.85;
    e.x = e.homeX + e.swx * sway; e.z = e.homeZ + e.swz * sway; e.y = world.terrainY(e.x, e.z);
    const f = world.enemyGroups[e.i];
    if (f) { f.position.x = e.x; f.position.z = e.z; f.position.y = e.y; f.rotation.y = Math.atan2(-(g.x - e.x), -(g.z - e.z)); }
    // The fire front does not spare the shooters. Once the flames pass them, they are out of the fight.
    if (ff && fzNow != null && e.z < fzNow - 0.4) { world.spawnFlash(e.x, e.y + 1.0, e.z, 0xff8a3c, 2.4, 0.32); killEnemy(e, 'fire'); continue; }
    if (e.hitT > 0) e.hitT -= dt;
    if (!c.contact) continue;
    if (e.burst > 0) { e.burstT -= dt; if (e.burstT <= 0) { e.burstT = 0.085; e.burst--; enemyTracer(e); if (!game || game.phase === 'failed' || game.phase === 'done') return; } }
    e.fireT -= dt;
    if (e.fireT <= 0 && e.burst <= 0) {
      const dist = Math.hypot(g.x - e.x, g.z - e.z);
      e.fireT = 2.2 + Math.random() * 1.3 - (g.idx >= 6 ? 0.2 : 0);
      if (dist < 44) {
        e.burst = 3; e.burstT = 0; e.hitApplied = false;
        let p = 0.34 - dist * 0.006 - (g.moving ? 0.10 : 0) - (g.sprinting ? 0.10 : 0) - (g.carrying ? 0.04 : 0) - (g.waterCover ? 0.11 : 0);
        p = clamp(p, 0.05, 0.30);
        e.pendingHit = Math.random() < p;
        Sound.sfx('enemyShot');
      } else e.pendingHit = false;
    }
  }
}

/* ---------- interaction, carry, delivery ---------- */
function actionMeta(s) {
  if (s.buried) return { type: 'dig', do: 'tap', need: 8, label: 'Dig out', key: 'dig:' + s.i };
  const st = s.wound.steps[s.step];
  const do_ = actionType(st.btn);
  return { type: 'care', do: do_, need: gestureNeed(do_), label: st.btn, key: s.i + ':' + s.step };
}
function updateInteraction(dt) {
  const g = game; if (!g) return;
  if (g.phase !== 'playing') { setAction(false); world.setRigBusy(false); return; }
  if (g.deliveryCooldown > 0) g.deliveryCooldown -= dt;
  const eff = skillEffects(save);
  let best = -1, bd = 99;
  for (const s of g.survivors) { if (s.state !== 'pending') continue; const d = Math.hypot(g.x - s.pos[0], g.z - s.pos[1]); if (d < bd) { bd = d; best = s.i; } }
  g.targetIndex = (!g.carrying && bd < 2.15) ? best : -1;
  const s = g.targetIndex >= 0 ? g.survivors[g.targetIndex] : null;
  const stepT = Math.max(0.55, eff.stabilizeTime * 0.56);
  // Scared swimmers lose strength and shout while nobody is holding them.
  for (const w of g.survivors) {
    if (!w.water || w.state !== 'pending' || w.i === g.targetIndex) continue;
    w.breath = Math.max(0, w.breath - dt);
    if (w.breath <= 0) { failMission('drown', w); return; }
    const stage = w.breath < 20 ? 3 : w.breath < 44 ? 2 : w.breath < 75 ? 1 : 0;
    if (stage > w.shoutStage) {
      w.shoutStage = stage;
      if (stage === 1) prioritySay(w.name, '"Help! I can\'t hold on—!"', 2.4);
      else if (stage === 2) prioritySay(w.name, '"I\'m going under! Please—!"', 2.4);
      else { prioritySay('Senior', 'They are slipping under. Get to them now!', 2.8); }
    }
  }
  if (!s) {
    if (g.progress > 0) g.progress = Math.max(0, g.progress - dt * 0.6);
    g.act = null;
    setAction(false); world.setRigBusy(false);
    if (g.carrying && g.deliveryCooldown <= 0) {
      const dl = Math.hypot(g.x - g.cfg.lz.x, g.z - g.cfg.lz.z);
      if (dl < 4.0) deliverSurvivor();
    }
    return;
  }
  const keyHold = input.keys.has('KeyE') || input.keys.has('Space');
  const meta = actionMeta(s);
  if (!s.grabbed && s.water && g.wantHold) {
    // A panicked swimmer climbs on the rescuer and pulls them under (as in real surf rescues).
    s.grabbed = true; g.shake = Math.max(g.shake, 0.32); g.grabDip = 0.75;
    g.fxTint = Math.min(0.55, (g.fxTint || 0) + 0.3); g.fxTintColor = '#58c4d8';
    world.splashFx(s.pos[0], s.pos[1], 1.5); Sound.sfx('wave'); buzz([24, 36, 24]);
    say(s.name, '"Don\'t let me go—!"', 2.0);
    queueSay('Senior', 'They are climbing on you. Get behind them, get an arm under their arms, and talk them down.', 4.4);
  }
  if (!s.woundSaid && s.wound && !s.buried) { s.woundSaid = true; if (!s.water) queueSay('Senior', s.wound.radio, 4.8); }
  if (!g.act || g.act.key !== meta.key) {
    g.progress = 0;
    g.act = { key: meta.key, type: meta.type, do: meta.do, need: meta.need, label: meta.label, taps: 0, hits: 0, misses: 0, started: false, pulseSeen: input.actPulse || 0, goodT: -9, badT: -9 };
    if (meta.do === 'wrap') { input.wrapAcc = 0; input.wrapLast = null; }
  }
  const A = g.act;
  const pulse = (input.actPulse || 0) !== A.pulseSeen;
  if (pulse) A.pulseSeen = input.actPulse || 0;
  if (g.wantHold || pulse) A.started = true;
  // Advance by gesture type: hold, tap, circle, or time it.
  if (A.do === 'tap') {
    if (pulse) { A.taps++; g.progress = Math.min(1, A.taps / A.need); Sound.sfx('tap'); buzz(10); }
    if (keyHold) g.progress = Math.min(1, g.progress + dt / 1.5);
  } else if (A.do === 'hold') {
    if (g.wantHold || keyHold) { if (g.progress <= 0) Sound.sfx('beep'); g.progress += dt / stepT; }
    else if (g.progress > 0) g.progress = Math.max(0, g.progress - dt * 0.5);
  } else if (A.do === 'wrap') {
    if (keyHold) g.progress = Math.min(1, g.progress + dt / stepT);
    else if (input.actHold) g.progress = Math.max(g.progress, Math.min(1, (input.wrapAcc || 0) / (Math.PI * 2 * 3.2)));
    else if (g.progress > 0) g.progress = Math.max(0, g.progress - dt * 0.35);
  } else if (A.do === 'time') {
    if (keyHold) g.progress = Math.min(1, g.progress + dt / stepT);
    else if (pulse) {
      const sw = (g.time * 0.85) % 1;
      if (sw >= 0.10 && sw <= 0.25) { A.hits++; g.progress = Math.min(1, A.hits / A.need); A.goodT = g.time; Sound.sfx('beep'); buzz(14); }
      else { A.misses++; A.badT = g.time; Sound.sfx('empty'); buzz([10, 30]); }
    }
  }
  if (A.do === 'time') actionBtn.style.setProperty('--sweep', (((g.time * 0.85) % 1) * 360).toFixed(1) + 'deg');
  if (g.progress >= 1) {
    g.progress = 0;
    const perfect = A.misses === 0;
    if (A.type === 'dig') {
      s.buried = false; g.digs++;
      world.revealBuried(s.i);
      showBanner('UNCOVERED — START CARE', 'good', 1.6);
      Sound.sfx('care'); buzz([16, 30, 20]);
      g.act = null; g.hudT = 0;
    } else {
      s.step++;
      world.setTreatment(s.i, s.step);
      const px = s.pos[0], pz = s.pos[1], py = s.water ? (world.waterY || 0) + 0.5 : world.terrainY(px, pz) + 0.75;
      world.spawnFlash(px, py, pz, s.water ? 0x9fe8f4 : 0xd8efc2, 0.6, 0.22);
      if (s.water && s.step === 2) world.splashFx(px, pz, 0.9);
      g.careSteps++;
      g.careScore += perfect ? 100 : Math.max(40, 100 - A.misses * 25);
      g.careMax += 100;
      if (perfect) { g.careCombo++; g.bestCombo = Math.max(g.bestCombo || 0, g.careCombo); } else g.careCombo = 0;
      showCarePop((perfect ? 'PERFECT' : 'DONE') + ' · ' + A.label, perfect ? g.careCombo : 0);
      g.act = null;
      if (s.step < s.wound.steps.length) { Sound.sfx('care'); buzz([16, 26, 16]); g.hudT = 0; updateObjective(); }
      else { completeStabilize(); return; }
    }
  }
  world.setRigBusy(true);
  setAction(true, g.progress, s, g.act || { type: 'care', do: 'hold', need: 1, taps: 0, hits: 0, label: '' });
}
function completeStabilize() {
  const g = game, s = g.survivors[g.targetIndex]; if (!s) return;
  s.state = 'carrying'; g.carrying = s; g.carryIndex = s.i; g.progress = 0; g.targetIndex = -1; g.wantHold = false; g.carryWater = !!s.water; g.act = null;
  // Let go of the care button only. Keep the thumb stick and look finger live so the player can walk straight away.
  input.actHold = false; input.wrapLast = null; input.wrapAcc = 0; actionBtn.classList.remove('holding');
  setAction(false);
  world.setTreatment(s.i, s.wound ? s.wound.steps.length : 0);
  world.hideSurvivor(s.i); world.setCarryRig(true, s.i);
  Sound.sfx('pickup'); buzz([18, 30, 24]); g.shake = Math.max(g.shake, 0.12);
  if (s.water) { world.splashFx(s.pos[0], s.pos[1], 1.1); showBanner('STRAP ON — TOW TO SHORE', 'good', 1.9); }
  const ln = g.cfg.lines && g.cfg.lines.pickup; if (ln) say(ln.who, ln.text, 4.0);
  try { if (window.LLProfile) { window.LLProfile.unlock('ga_first_rescue'); window.LLProfile.score(25); } } catch (e) {}
  updateObjective(); g.hudT = 0;
}
function deliverSurvivor() {
  const g = game, s = g.survivors[g.carryIndex]; if (!s) { g.carrying = null; g.carryIndex = -1; return; }
  const wasWater = !!s.water;
  s.state = 'safe'; g.carrying = null; g.carryIndex = -1; g.carryWater = false; g.rescued++;
  world.setCarryRig(false); world.dropDelivered(s.i, g.yaw + Math.PI * 0.5); world.lzActive = true;
  world.setRigBusy(false); g.rifleKick = 0;
  g.deliveryCooldown = 0.7; g.shake = Math.max(g.shake, 0.1); g.health = Math.min(g.maxHealth, g.health + 8 + 2 * save.skills.endurance);
  Sound.sfx('deliver'); buzz([20, 30, 40]);
  if (wasWater) { g.hoists++; showBanner('HOISTED — ABOARD', 'good', 1.8); Sound.sfx('wave'); }
  const lines = (g.cfg.lines && g.cfg.lines.deliver) || []; const ln = lines[s.i]; if (ln) say(ln.who, ln.text, 4.2);
  const allSafe = g.survivors.every(x => x.state === 'safe');
  if (allSafe) {
    const left = hostilesLeft(g);
    if (g.cfg.hotLz && left > 0) {
      // Hot LZ: everyone is aboard, but Dustoff will not land until the shooting stops.
      const hot = g.cfg.lines && g.cfg.lines.hot; if (hot) say(hot.who, hot.text, 4.4);
      // The remaining hostiles push the landing zone so the player can see and engage them.
      if (g.combat) {
        const aliveE = g.combat.enemies.filter(e => e.state === 'alive');
        aliveE.forEach((e, k) => {
          const nx = g.cfg.lz.x + (k - (aliveE.length - 1) / 2) * 7, nz = g.cfg.lz.z - 15 - k * 2.5;
          e.homeX = nx; e.homeZ = nz; e.x = nx; e.z = nz; e.fireT = 1.5 + k * 0.7; e.burst = 0;
        });
      }
      showBanner('LZ HOT — CLEAR HOSTILES', 'warn', 2.0); Sound.sfx('warn'); buzz([24, 36, 24]);
    } else startExtraction();
  }
  updateObjective(); g.hudT = 0;
}

function missionGrade(g) {
  const safe = g.survivors.every(s => s.state === 'safe'); if (!safe) return 'B';
  const hpPct = g.health / g.maxHealth, acc = g.careMax ? g.careScore / g.careMax : 1;
  if (hpPct >= 0.88 && acc >= 0.999 && g.time <= g.cfg.par) return 'S';
  if (hpPct >= 0.65 && acc >= 0.75) return 'A';
  return 'B';
}

/* ---------- results, promotion, site achievements ---------- */
function finishMission() {
  const g = game; if (!g || g.phase === 'done') return;
  const grade = missionGrade(g);
  const prevBest = save.bestGrades && save.bestGrades[g.idx];
  const newBest = !prevBest || (GRADE_RANK[grade] || 0) > (GRADE_RANK[prevBest] || 0);
  g.phase = 'done'; resetInput(); clearRadio(); hideBanner(); setAction(false);
  $('game-screen').classList.remove('playing');
  const cfg = g.cfg, idx = g.idx, firstClear = !save.completed.includes(idx);
  const timeBonus = g.time <= cfg.par ? 1 : 0, prevRank = save.rankIndex;
  let promoted = false, points = 0;
  if (firstClear) {
    save.completed.push(idx); save.completed.sort((a, b) => a - b);
    points = 2 + timeBonus + (grade === 'S' ? 1 : 0);
    if (idx === prevRank && save.rankIndex < 9) { save.rankIndex += 1; promoted = true; }
    save.servicePoints += points;
  }
  const base = 100 + g.survivors.length * 150, healthBonus = Math.round(Math.max(0, g.health) / g.maxHealth * 80);
  const combatBonus = g.combat ? g.combat.kills * 35 : 0;
  g.score = base + timeBonus * 60 + healthBonus + combatBonus + (firstClear ? 0 : 40);
  save.totalRescues += g.survivors.length; save.totalScore += g.score; save.totalTime += g.time;
  if (!save.bestTimes[idx] || g.time < save.bestTimes[idx]) save.bestTimes[idx] = Math.round(g.time);
  if (!save.bestGrades) save.bestGrades = {};
  if (newBest) save.bestGrades[idx] = grade;
  save.commandChief = save.rankIndex >= 9;
  writeSave(save);

  const reachedCC = promoted && save.rankIndex >= 9;
  g.lastResultCC = reachedCC;
  try { siteUnlock('bronze'); if (g.survivors.length) siteUnlock('silver'); if (reachedCC) siteUnlock('gold'); } catch (e) {}
  try {
    if (window.LLProfile) {
      if (g.survivors.length) window.LLProfile.unlock('ga_first_rescue');
      if (reachedCC) window.LLProfile.unlock('ga_command_chief');
      window.LLProfile.score(g.score + (promoted ? 150 : 0));
    }
  } catch (e) {}
  if (promoted) { Sound.sfx('promote'); buzz([30, 40, 70]); } else Sound.sfx('deliver');
  showResultModal(g, { firstClear, promoted, points, timeBonus, reachedCC, grade, newBest });
}
function showResultModal(g, r) {
  const cfg = g.cfg, n = g.survivors.length, acc = Math.min(100, Math.round(g.health / g.maxHealth * 100));
  const rankNow = save.rankIndex, grade = r.grade || 'B', careAcc = g.careMax ? Math.round(g.careScore / g.careMax * 100) : 100;
  let html = `<button class="modal-x" type="button" aria-label="Close result" data-res="record">×</button>
    <div class="kick">${cfg.kicker}</div>
    <div class="result-stamp">${r.firstClear ? 'Deployment complete' : 'Replay complete'}</div>
    <h2 id="result-title">${r.promoted ? 'Promoted.' : 'Everyone is home.'}</h2>
    <div class="result-sub">${r.promoted ? 'You brought ' + n + ' home. The team saw it. The next stripe follows.' : '“' + cfg.note + '”'}</div>
    <div class="result-stats">
      <div class="result-stat"><b>${fmtTime(g.time)}</b><small>Mission time</small></div>
      <div class="result-stat"><b>${n}/${n}</b><small>Souls saved</small></div>
      <div class="result-stat"><b>${g.score}</b><small>Score</small></div>
      <div class="result-stat"><b>${r.firstClear ? '+' + r.points : '—'}</b><small>Service points</small></div>
      <div class="result-stat"><b>${acc}%</b><small>Health left</small></div>
      <div class="result-stat"><b>${r.timeBonus ? 'Under' : 'Over'}</b><small>Par ${fmtTime(cfg.par)}</small></div>
    </div>
    <div class="result-grade g-${grade}"><b>${grade}</b><span><strong>Mission grade${r.newBest && r.firstClear ? ' · New best' : r.newBest ? ' · New best' : ''}</strong><small>Health ${acc}%${g.careMax ? ' · Care accuracy ' + careAcc + '%' : ''}${g.bestCombo > 1 ? ' · Best streak ×' + g.bestCombo : ''} · ${r.timeBonus ? 'under' : 'over'} par</small></span></div>`;
  if (g.combat && g.combat.enemies.length) html += `<div class="result-combat"><b>${g.combat.kills}</b> hostile${g.combat.kills === 1 ? '' : 's'} neutralized · <b>${g.combat.killsPlayer}</b> by your carbine · <b>${g.combat.shots}</b> rounds fired</div>`;
  if (g.careSteps || g.hoists || g.digs) html += `<div class="result-combat result-care"><b>${g.careSteps}</b> care steps done${g.careMax ? ` · <b>${careAcc}%</b> care accuracy` : ''}${g.bestCombo > 1 ? ` · best streak ×<b>${g.bestCombo}</b>` : ''}${g.digs ? ` · <b>${g.digs}</b> dug out` : ''}${g.hoists ? ` · <b>${g.hoists}</b> pulled from the sea` : ''}</div>`;
  if (r.promoted) {
    const rk = RANKS[rankNow];
    html += `<div class="promo-box"><div class="emb">${emblemSvg(rankNow)}</div><div class="txt"><small>Effective immediately · +${r.points} service points</small><b>${rk.code} ${rk.title}</b><span>${rk.sub}</span></div></div>`;
  } else if (r.firstClear) {
    html += `<div class="promo-box retire-note"><div class="txt"><small>Replay clear</small><b>No promotion from a replay</b><span>+${r.points} service point${r.points === 1 ? '' : 's'} added. Deploy on your next open operation to climb one more step.</span></div></div>`;
  }
  if (r.promoted && rankNow >= 5 && rankNow < 9) html += `<div class="promo-box retire-note"><div class="txt"><small>Retirement now available</small><b>You may retire as ${RANKS[rankNow].title}</b><span>Open your service record to retire with honor, or keep climbing toward Command Chief.</span></div></div>`;
  html += `<p style="margin-top:11px;font-size:13.5px;line-height:1.6;color:#cbbda8">${r.reachedCC ? 'You reached the top. The whole team is waiting for you at the hangar. Take the watch when you are ready.' : r.promoted ? 'One more promise kept. Take a breath, check your gear, and look at what comes next.' : 'Replay clears still add to your career score. When you are ready, step back into the open deployment.'}</p>`;
  if (r.reachedCC) html += `<div class="modal-actions"><button class="btn gold" type="button" data-res="watch">Take the Watch</button><button class="btn ghost" type="button" data-res="record">Service Record</button></div>`;
  else html += `<div class="modal-actions"><button class="btn gold" type="button" data-res="record">Continue</button><button class="btn ghost" type="button" data-res="replay">Replay Operation</button></div>`;
  $('result-card').innerHTML = html; openModal('modal-result');
}
function failMission(reason = '', s = null) {
  const g = game; if (!g || g.phase === 'done' || g.phase === 'failed') return;
  g.phase = 'failed'; resetInput(); clearRadio(); hideBanner(); setAction(false);
  $('game-screen').classList.remove('playing');
  Sound.sfx('hurt');
  const n = g.survivors.length, home = g.survivors.filter(s => s.state === 'safe').length;
  const drowned = reason === 'drown' && s;
  $('result-card').innerHTML = `<button class="modal-x" type="button" aria-label="Close result" data-res="record">×</button>
    <div class="kick">${g.cfg.kicker}</div>
    <div class="result-stamp bad">${drowned ? 'Lost in the water' : 'Evacuated'}</div>
    <h2 id="result-title">${drowned ? 'You were too late.' : 'You went down.'}</h2>
    <div class="result-sub">“${g.cfg.note}”</div>
    <div class="result-stats">
      <div class="result-stat"><b>${fmtTime(g.time)}</b><small>Time on scene</small></div>
      <div class="result-stat"><b>${home}/${n}</b><small>Brought home</small></div>
      <div class="result-stat"><b>${g.cfg.hazardName.split(' ')[0]}</b><small>Hazard</small></div>
    </div>
    <p style="margin-top:11px;font-size:13.5px;line-height:1.6;color:#cbbda8">${drowned ? `${shortName(s.name)} went under before you could reach them. The sea does not wait. Get in the water sooner, calm them first, and get flotation under their arms.` : 'You were hurt before everyone was home. Nobody is left behind: your crew pulled you out and finished the rescue. Rest, breathe, and go again. The next step is still there.'}</p>
    <div class="modal-actions"><button class="btn gold" type="button" data-res="retry">Try Again</button><button class="btn ghost" type="button" data-res="record">Service Record</button></div>`;
  openModal('modal-result');
}

/* =========================================================
   Pause, frame step, main loop, boot.
   ========================================================= */
function pauseGame() {
  if (!game || (game.phase !== 'playing' && game.phase !== 'extracting')) return;
  game.pausedFrom = game.phase; game.phase = 'paused'; resetInput(); clearRadio(); hideBanner();
  $('game-screen').classList.remove('playing');
  if (document.pointerLockElement === glCanvas && document.exitPointerLock) { try { document.exitPointerLock(); } catch (e) {} }
  openModal('modal-pause');
}
function resumeGame() {
  if (!game || game.phase !== 'paused') return; closeModal('modal-pause');
  game.phase = game.pausedFrom || 'playing'; game.pausedFrom = null; lastFrame = performance.now(); resetInput();
  $('game-screen').classList.add('playing');
}
function stepGame(dt) {
  const g = game; if (!g) return;
  g.time += dt;
  if (g.pendingRadio) { g.pendingRadio.t -= dt; if (g.pendingRadio.t <= 0) { const pr = g.pendingRadio; g.pendingRadio = null; say(pr.who, pr.text, pr.dur); } }
  if (g.hintT > 0) { g.hintT -= dt; if (g.hintT <= 0) $('touch-hint').classList.remove('on'); }
  if (g.phase === 'playing' || g.phase === 'extracting') {
    updatePlayer(dt); updateCombat(dt);
    if (game && (game.phase === 'playing' || game.phase === 'extracting')) {
      updateHazards(dt);
      if (game && game.phase === 'playing') updateInteraction(dt); else setAction(false);
    }
  } else if (g.phase === 'clearing') {
    g.clearingT -= dt;
    g.vx *= Math.exp(-9 * dt); g.vz *= Math.exp(-9 * dt);
    const lk = Math.min(1, dt * 8); g.yaw += (g.yawTarget - g.yaw) * lk; g.pitch += (g.pitchTarget - g.pitch) * lk;
    camera.position.set(g.x, g.y + 1.72, g.z); camera.rotation.set(g.pitch, g.yaw, 0);
    if (g.clearingT <= 0) finishMission();
  }
  if (world) {
    world.update(dt, g.time);
    if (world.rigRifle) { const k = g.rifleKick || 0, rb = world.rifleBase; world.rigRifle.position.set(rb.x, rb.y - k * 0.012, rb.z + k * 0.055); world.rigRifle.rotation.x = rb.rx - k * 0.075; }
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastFrame) / 1000; lastFrame = now; if (!(dt > 0)) dt = 0.016; dt = Math.min(dt, 0.05);
  if (screen === 'title') { drawTitleFx(dt, now / 1000); return; }
  if (screen !== 'game' || !game || !renderer || !scene || !camera) return;
  if (game.phase === 'paused') return;
  stepGame(dt);
  if (!game || !renderer) return;
  renderer.render(scene, camera);
  updateCompassAndMarkers(); updateHudLive(dt);
}

function syncTitle() {
  const pr = $('btn-primary'), rec = $('btn-record');
  if (!save.started) { pr.textContent = 'Begin Career'; rec.hidden = true; }
  else { pr.textContent = save.retired ? 'View Service Record' : 'Continue Career'; rec.hidden = false; rec.textContent = 'New Career'; }
}

function init() {
  try { if (window.LLProfile && window.LLProfile.init) window.LLProfile.init(SITE_GAME_ID); } catch (e) {}
  buildCompass(); syncSettingsUI(); resizeTitleCanvas(); syncTitle(); renderHub();
  if (save.started) { try { if (window.LLAchievements) window.LLAchievements.markPlayed(SITE_GAME_ID); } catch (e) {} syncSiteAch(); }

  $('btn-primary').addEventListener('click', () => {
    Sound.ensure(); Sound.sfx('ui');
    if (!save.started) startNewCareer(); else { renderHub(); showScreen('hub'); }
  });
  $('btn-record').addEventListener('click', () => { Sound.ensure(); Sound.sfx('ui'); startNewCareerFlow(); });
  $('btn-how').addEventListener('click', () => { Sound.ensure(); Sound.sfx('ui'); openModal('modal-how'); });

  const hub = $('hub-screen');
  hub.addEventListener('click', e => {
    const t = e.target.closest('[data-deploy],[data-skill],[data-reenlist],[data-ending],[data-retire-top],[data-open-how]');
    if (!t) return; Sound.ensure(); Sound.sfx('click');
    if (t.hasAttribute('data-deploy')) { if (!save.retired) openBriefing(parseInt(t.dataset.deploy, 10)); }
    else if (t.dataset.skill) buySkill(t.dataset.skill);
    else if (t.hasAttribute('data-reenlist')) reenlist();
    else if (t.dataset.ending) { if (t.dataset.ending === 'command') showEnding('command'); else if (save.retired) showEnding('retire'); else requestRetire(); }
    else if (t.hasAttribute('data-retire-top')) requestRetire();
    else if (t.hasAttribute('data-open-how')) openModal('modal-how');
  });
  $('btn-hub-back').addEventListener('click', () => { Sound.sfx('click'); Sound.setAmbient(null); showScreen('title'); syncTitle(); });
  $('btn-hub-how').addEventListener('click', () => { Sound.ensure(); Sound.sfx('click'); openModal('modal-how'); });
  $('btn-new-career').addEventListener('click', () => { Sound.ensure(); Sound.sfx('click'); startNewCareerFlow(); });
  $('btn-retire').addEventListener('click', () => { Sound.ensure(); Sound.sfx('click'); requestRetire(); });

  document.addEventListener('click', e => {
    const c = e.target.closest('[data-close]'); if (!c) return;
    const m = $(c.dataset.close); if (m) m.classList.remove('open');
    if (c.dataset.close === 'modal-pause' && game && game.phase === 'paused') resumeGame();
  });
  $('confirm-no').addEventListener('click', () => { confirmCb = null; closeModal('modal-confirm'); });
  $('confirm-yes').addEventListener('click', () => { const cb = confirmCb; confirmCb = null; closeModal('modal-confirm'); if (cb) cb(); });

  document.querySelectorAll('.js-toggle-sound').forEach(b => b.addEventListener('click', () => { Sound.ensure(); setSound(!save.settings.sound); }));
  document.querySelectorAll('.js-set-sound').forEach(b => b.addEventListener('click', () => { Sound.ensure(); setSound(b.dataset.v === '1'); }));
  document.querySelectorAll('.js-set-haptics').forEach(b => b.addEventListener('click', () => { save.settings.haptics = b.dataset.v === '1'; writeSave(save); syncSettingsUI(); if (save.settings.haptics) buzz(20); }));
  document.querySelectorAll('.js-set-invert').forEach(b => b.addEventListener('click', () => { save.settings.invertY = b.dataset.v === '1'; writeSave(save); syncSettingsUI(); }));
  document.querySelectorAll('.js-set-quality').forEach(b => b.addEventListener('click', () => { Sound.ensure(); setQuality(b.dataset.v); }));
  document.querySelectorAll('.js-sens').forEach(r => r.addEventListener('input', () => { save.settings.sensitivity = clamp(Number(r.value) || 1, 0.5, 2); writeSave(save); syncSettingsUI(); }));

  $('btn-pause').addEventListener('click', e => { e.stopPropagation(); Sound.sfx('click'); pauseGame(); });
  $('btn-resume').addEventListener('click', resumeGame);
  $('btn-restart').addEventListener('click', () => { const idx = game ? game.idx : save.rankIndex; closeModal('modal-pause'); startMission(idx); });
  $('btn-abort').addEventListener('click', () => { closeModal('modal-pause'); exitToHub(); });

  $('result-card').addEventListener('click', e => {
    const b = e.target.closest('[data-res]'); if (!b || !game) return;
    const act = b.dataset.res, idx = game.idx; closeModal('modal-result');
    if (act === 'replay' || act === 'retry') startMission(idx);
    else if (act === 'watch') { exitToHub(); showEnding('command'); }
    else exitToHub();
  });
  $('ending-btns').addEventListener('click', e => {
    const b = e.target.closest('[data-ending-action]'); if (!b) return; Sound.ensure(); Sound.sfx('click');
    const act = b.dataset.endingAction;
    if (act === 'record') { renderHub(); showScreen('hub'); }
    else if (act === 'retire') doRetire();
    else if (act === 'reenlist') reenlist();
    else if (act === 'new') startNewCareerFlow();
  });

  window.addEventListener('resize', () => { resizeRenderer(); if (screen === 'title') resizeTitleCanvas(); });
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => Sound.ensure(), { passive: true, once: true }));
  lastFrame = performance.now(); requestAnimationFrame(frame);
}

init();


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
  const idx = save.rankIndex, cfg = OPS[idx], n = cfg.survivors.length;
  return `<div class="next-card"><div class="next-inner"><div class="next-num">${pad2(idx + 1)}</div><div class="next-top"><span class="chip">${cfg.kicker}</span><span class="chip cool">Next: ${RANKS[idx + 1].code} ${RANKS[idx + 1].title}</span></div><h3 class="next-title">${cfg.title}</h3><div class="next-loc">${cfg.location} · ${cfg.time} · ${cfg.weather}</div><p class="next-teaser">${cfg.teaser}</p><div class="next-meta"><span>${n} survivor${n === 1 ? '' : 's'}</span><span>${cfg.hazardName}</span><span>Par ${fmtTime(cfg.par)}</span><span>Earn 2–3 service points</span></div><div class="next-actions"><button class="btn gold" data-deploy="${idx}" type="button">Deploy · ${cfg.title}</button><button class="btn ghost" data-open-how type="button">How to Play</button></div></div></div>`;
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
    else if (done) side = `<span class="state done">Saved</span><button class="replay" type="button" data-deploy="${i}" ${save.retired ? 'disabled' : ''}>Replay</button>`;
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
  const n = cfg.survivors.length;
  $('brief-card').innerHTML = `<button class="modal-x" type="button" aria-label="Close briefing" data-close="modal-brief">×</button>
    <div class="kick">${cfg.kicker}</div>
    <h2 id="brief-title">${cfg.title}</h2>
    <div class="next-loc">${cfg.location} · ${cfg.time} · ${cfg.weather}</div>
    <div class="brief-meta"><span>${n} survivor${n === 1 ? '' : 's'}</span><span class="hot">${cfg.hazardName}</span><span>Par ${fmtTime(cfg.par)}</span><span>${promoting ? '+2–3 service points' : 'Replay · no promotion'}</span></div>
    ${cfg.story.map(p => `<p>${p}</p>`).join('')}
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

const input = { keys: new Set(), moveX: 0, moveY: 0, joyId: null, joyOx: 0, joyOy: 0, lookId: null, lookX: 0, lookY: 0, actHold: false, pointerLock: false };
const touchLayer = $('touch-layer'), stickBase = $('stick-base'), stickKnob = $('stick-knob'), lookBase = $('look-base');
function resetJoystick() {
  input.joyId = null; input.moveX = 0; input.moveY = 0;
  if (stickKnob) stickKnob.style.transform = '';
  if (stickBase) { stickBase.classList.remove('moving'); stickBase.style.left = ''; stickBase.style.top = ''; }
}
function resetLook() { input.lookId = null; if (lookBase) lookBase.classList.remove('active'); }
function resetInput() {
  input.keys.clear(); input.actHold = false; resetJoystick(); resetLook();
  const ab = $('action-btn'); if (ab) ab.classList.remove('holding');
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
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'KeyE', 'Space'].includes(e.code)) {
    if (game.phase === 'playing' || game.phase === 'extracting') { e.preventDefault(); input.keys.add(e.code); Sound.ensure(); }
  }
});
window.addEventListener('keyup', e => { input.keys.delete(e.code); });
window.addEventListener('blur', () => {
  input.keys.clear(); input.actHold = false;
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
function positionMarker(el, wx, wy, wz) {
  const w = window.innerWidth, h = window.innerHeight;
  _mv.set(wx, wy, wz).applyMatrix4(camera.matrixWorldInverse);
  let px, py;
  if (_mv.z < -0.2) {
    _pv.set(wx, wy, wz).project(camera); px = (_pv.x * 0.5 + 0.5) * w; py = (-_pv.y * 0.5 + 0.5) * h;
    if (Math.abs(_pv.x) > 0.94 || Math.abs(_pv.y) > 0.9) { const l = Math.hypot(_pv.x, _pv.y) || 1; px = (0.5 + (_pv.x / l) * 0.94) * w; py = (0.5 - (_pv.y / l) * 0.9) * h; }
  } else {
    const a = Math.atan2(_mv.x, -_mv.z); px = w * 0.5 + Math.sin(a) * w * 0.45; py = h * 0.5 - Math.cos(a) * h * 0.37;
  }
  px = clamp(px, 48, w - 48); py = clamp(py, 100, h - 148);
  el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) translate(-50%,-50%)`;
  return Math.hypot(wx - game.x, wz - game.z);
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
    const dd = positionMarker(m, s.pos[0], world.terrainY(s.pos[0], s.pos[1]) + 1.4, s.pos[1]);
    const dist = m.querySelector('.m-dist'); if (dist) dist.textContent = Math.round(dd) + 'm';
  }
}
function buildMarkers() {
  const box = $('markers'); box.innerHTML = '';
  const lz = document.createElement('div'); lz.className = 'marker lz dim';
  lz.innerHTML = '<div class="m-ico"><svg viewBox="0 0 24 24"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg></div><div class="m-lbl">LZ</div><div class="m-dist"></div>';
  box.appendChild(lz); game.lzMarker = lz; game.markers = [];
  game.survivors.forEach(s => {
    const m = document.createElement('div'); m.className = 'marker victim'; m.dataset.i = s.i;
    m.innerHTML = '<div class="m-ico"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div><div class="m-lbl"></div><div class="m-dist"></div>';
    m.querySelector('.m-lbl').textContent = shortName(s.name);
    box.appendChild(m); game.markers.push(m);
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
  e.preventDefault(); e.stopPropagation(); input.actHold = true; actionBtn.classList.add('holding');
  try { actionBtn.setPointerCapture(e.pointerId); } catch (_) {}
  Sound.ensure();
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => actionBtn.addEventListener(ev, () => { input.actHold = false; actionBtn.classList.remove('holding'); }));

function setAction(show, progress = 0, s = null) {
  const ab = actionBtn;
  if (show) {
    ab.classList.add('show');
    const pct = Math.round(clamp(progress, 0, 1) * 100);
    ab.style.setProperty('--p', pct + '%');
    const lab = $('act-label'), sub = $('act-sub');
    if (lab.textContent !== 'Stabilize') lab.textContent = 'Stabilize';
    const txt = pct > 0 ? pct + '%' : 'Hold';
    if (sub.textContent !== txt) sub.textContent = txt;
    ab.setAttribute('aria-label', s ? `Hold to stabilize ${shortName(s.name)}` : 'Hold to stabilize survivor');
  } else {
    ab.classList.remove('show', 'holding'); ab.style.setProperty('--p', '0%'); input.actHold = false;
  }
}

function updateObjective() {
  if (!game) return;
  const g = game; let text = '';
  if (g.phase === 'extracting' || g.survivors.every(s => s.state === 'safe')) text = 'All survivors are aboard';
  else if (g.carrying) text = `Carry ${shortName(g.carrying.name)} to the landing zone`;
  else { const p = pendingNearest(); text = p ? `Reach ${shortName(p.name)} — stabilize, then carry to the LZ` : 'Reach the survivors'; }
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
    if (tg) dtxt = (g.carrying ? 'Landing zone · ' : 'Beacon · ') + Math.round(Math.hypot(tg.x - g.x, tg.z - g.z)) + ' m';
    if (distEl.textContent !== dtxt) distEl.textContent = dtxt;
  }
  const hp = Math.max(0, g.health), hpp = Math.round(hp / g.maxHealth * 100);
  $('bar-health').style.width = hpp + '%'; setText($('val-health'), hpp);
  const spp = Math.round(clamp(g.stamina / g.maxStamina, 0, 1) * 100);
  $('bar-stamina').style.width = spp + '%'; setText($('val-stamina'), spp);
  const chip = $('carry-chip'), ct = g.carrying ? 'Carrying: ' + shortName(g.carrying.name) : '';
  if (ct) { if (!chip.classList.contains('on')) chip.classList.add('on'); if (chip.textContent !== ct) chip.textContent = ct; } else chip.classList.remove('on');
  g.fxDamage = Math.max(0, (g.fxDamage || 0) - dt * 1.35); $('fx-damage').style.opacity = Math.min(0.9, g.fxDamage).toFixed(2);
  g.fxTint = Math.max(0, (g.fxTint || 0) - dt * 2.2);
  const tint = $('fx-tint'); tint.style.background = g.fxTintColor || '#ff9a4a'; tint.style.opacity = g.fxTint.toFixed(2);
  $('fx-flash').style.opacity = Math.min(0.55, (world.flash || 0) * 0.6).toFixed(2);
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
    survivors: cfg.survivors.map((s, i) => ({ name: s.name, role: s.role, pos: s.pos, i, state: 'pending' })), rescued: 0,
    targetIndex: -1, canAct: false, progress: 0, wantHold: false, tickSaid: -9,
    strikeTimer: Math.max(3.6, cfg.hazard.freq * 0.95), strikeIdx: 0, deliveryCooldown: 0, zoneTick: 0, inZone: -1, zoneMsgT: 0,
    lastHurt: -99, lastHurtSfx: 0, lastLowSay: -99, lowSaid: false, lastEdgeMsg: -99, shake: 0, fxDamage: 0, fxTint: 0, fxTintColor: '#ff9a4a',
    hudT: 0, hintT: 0, extractTimer: 0, pausedFrom: null, score: 0, pendingRadio: { t: 0.8, who: cfg.radioIn.who, text: cfg.radioIn.text, dur: 7.2 }
  };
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
  const actNow = hold && g.targetIndex >= 0 && !g.carrying && g.phase === 'playing';
  let speed = 0, sprint = false;
  if (g.phase === 'playing' && !actNow) {
    speed = g.carrying ? 2.35 * eff.carryMult : 3.15;
    const touchMove = Math.hypot(input.moveX, input.moveY) > 0.05;
    const shift = k.has('ShiftLeft') || k.has('ShiftRight');
    if (!g.carrying && iy > 0.55 && mag > 0.86 && g.stamina > 1 && !g.exhausted && (touchMove || shift)) { sprint = true; speed = 5.0; }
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
  if (g.moving) { g.stepT -= dt * Math.max(0.8, spd * 0.52); if (g.stepT <= 0) { g.stepT = 1; Sound.sfx('step'); } }
  g.shake = Math.max(0, (g.shake || 0) - dt * 3.0);
  const sh = g.shake, shX = (Math.random() - 0.5) * sh * 0.26, shY = (Math.random() - 0.5) * sh * 0.2, shR = (Math.random() - 0.5) * sh * 0.045;
  const bobY = Math.sin(g.bobPhase * 2) * g.bobAmp, bobX = Math.cos(g.bobPhase) * g.bobAmp * 0.6;
  const eye = 1.72 + (g.carrying ? -0.035 : 0) + (sprint ? -0.025 : 0);
  camera.position.set(g.x + bobX * 0.36 + shX, g.y + eye + bobY + shY, g.z);
  camera.rotation.set(g.pitch + shR * 0.2, g.yaw, -ix * 0.016 + Math.sin(g.bobPhase) * g.bobAmp * 0.08 + shR + (g.carrying ? Math.sin(g.bobPhase) * 0.008 : 0));
  const fovT = sprint ? 73 : g.carrying ? 66 : 69;
  if (Math.abs(camera.fov - fovT) > 0.03) { camera.fov += (fovT - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
}

/* ---------- hazards ---------- */
function scheduleStrike() {
  const g = game, h = g.cfg.hazard; if (!h || !h.types || !h.types.length) return;
  const eff = skillEffects(save), type = h.types[g.strikeIdx % h.types.length], def = STRIKE_DEFS[type] || STRIKE_DEFS.ember;
  const late = g.idx >= 7 ? 1.08 : 1;
  let x, z; const roll = Math.random(); const pending = g.survivors.filter(s => s.state === 'pending');
  if (pending.length && roll < 0.32) {
    const s = pending[(Math.random() * pending.length) | 0]; x = s.pos[0] + (Math.random() - 0.5) * 4.2; z = s.pos[1] + (Math.random() - 0.5) * 4.2;
  } else {
    const lead = Math.random() * 1.3; x = g.x + g.vx * lead + (Math.random() - 0.5) * 6.5; z = g.z + g.vz * lead + (Math.random() - 0.5) * 6.5;
  }
  const lx = g.cfg.lz.x, lz = g.cfg.lz.z;
  if (Math.hypot(x - lx, z - lz) < 6.5) { const a = Math.atan2((x - lx) || 0.01, (z - lz) || 0.01); x = lx + Math.sin(a) * 8; z = lz + Math.cos(a) * 8; }
  const b = world.bounds - 1.6, r = Math.hypot(x, z); if (r > b) { x *= b / r; z *= b / r; }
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
}

/* ---------- interaction, carry, delivery ---------- */
function updateInteraction(dt) {
  const g = game; if (!g) return;
  if (g.phase !== 'playing') { setAction(false); return; }
  if (g.deliveryCooldown > 0) g.deliveryCooldown -= dt;
  const eff = skillEffects(save);
  let best = -1, bd = 99;
  for (const s of g.survivors) { if (s.state !== 'pending') continue; const d = Math.hypot(g.x - s.pos[0], g.z - s.pos[1]); if (d < bd) { bd = d; best = s.i; } }
  g.targetIndex = (!g.carrying && bd < 1.95) ? best : -1;
  const s = g.targetIndex >= 0 ? g.survivors[g.targetIndex] : null;
  if (s) {
    const near = bd < 1.95;
    if (g.wantHold && near) {
      if (g.progress <= 0) Sound.sfx('beep');
      g.progress += dt / Math.max(0.9, eff.stabilizeTime);
      if (g.progress >= 1) { completeStabilize(); return; }
      setAction(true, g.progress, s);
    } else {
      if (g.wantHold && !near && g.time - g.tickSaid > 2.5) { g.tickSaid = g.time; queueSay('Senior', 'Closer. Kneel beside them, then hold.', 2.3); }
      if (!g.wantHold) g.progress = Math.max(0, g.progress - dt * 0.5);
      setAction(true, g.progress, s);
    }
  } else { if (g.progress > 0) g.progress = 0; setAction(false); }
  if (g.carrying && g.deliveryCooldown <= 0) {
    const dl = Math.hypot(g.x - g.cfg.lz.x, g.z - g.cfg.lz.z);
    if (dl < 4.0) deliverSurvivor();
  }
}
function completeStabilize() {
  const g = game, s = g.survivors[g.targetIndex]; if (!s) return;
  s.state = 'carrying'; g.carrying = s; g.carryIndex = s.i; g.progress = 0; g.targetIndex = -1; g.wantHold = false;
  resetInput(); setAction(false);
  world.hideSurvivor(s.i); world.setCarryRig(true, s.i);
  Sound.sfx('pickup'); buzz([18, 30, 24]); g.shake = Math.max(g.shake, 0.12);
  const ln = g.cfg.lines && g.cfg.lines.pickup; if (ln) say(ln.who, ln.text, 4.0);
  try { if (window.LLProfile) { window.LLProfile.unlock('ga_first_rescue'); window.LLProfile.score(25); } } catch (e) {}
  updateObjective(); g.hudT = 0;
}
function deliverSurvivor() {
  const g = game, s = g.survivors[g.carryIndex]; if (!s) { g.carrying = null; g.carryIndex = -1; return; }
  s.state = 'safe'; g.carrying = null; g.carryIndex = -1; g.rescued++;
  world.setCarryRig(false); world.dropDelivered(s.i, g.yaw + Math.PI * 0.5); world.lzActive = true;
  g.deliveryCooldown = 0.7; g.shake = Math.max(g.shake, 0.1); g.health = Math.min(g.maxHealth, g.health + 8 + 2 * save.skills.endurance);
  Sound.sfx('deliver'); buzz([20, 30, 40]);
  const lines = (g.cfg.lines && g.cfg.lines.deliver) || []; const ln = lines[s.i]; if (ln) say(ln.who, ln.text, 4.2);
  const allSafe = g.survivors.every(x => x.state === 'safe');
  if (allSafe) {
    g.phase = 'clearing'; g.clearingT = 1.25;
    const all = g.cfg.lines && g.cfg.lines.all; if (all) queueSay(all.who, all.text, 5.2);
  }
  updateObjective(); g.hudT = 0;
}

/* ---------- results, promotion, site achievements ---------- */
function finishMission() {
  const g = game; if (!g || g.phase === 'done') return;
  g.phase = 'done'; resetInput(); clearRadio(); hideBanner(); setAction(false);
  $('game-screen').classList.remove('playing');
  const cfg = g.cfg, idx = g.idx, firstClear = !save.completed.includes(idx);
  const timeBonus = g.time <= cfg.par ? 1 : 0, prevRank = save.rankIndex;
  let promoted = false, points = 0;
  if (firstClear) {
    save.completed.push(idx); save.completed.sort((a, b) => a - b);
    points = 2 + timeBonus;
    if (idx === prevRank && save.rankIndex < 9) { save.rankIndex += 1; promoted = true; }
    save.servicePoints += points;
  }
  const base = 100 + g.survivors.length * 150, healthBonus = Math.round(Math.max(0, g.health) / g.maxHealth * 80);
  g.score = base + timeBonus * 60 + healthBonus + (firstClear ? 0 : 40);
  save.totalRescues += g.survivors.length; save.totalScore += g.score; save.totalTime += g.time;
  if (!save.bestTimes[idx] || g.time < save.bestTimes[idx]) save.bestTimes[idx] = Math.round(g.time);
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
  showResultModal(g, { firstClear, promoted, points, timeBonus, reachedCC });
}
function showResultModal(g, r) {
  const cfg = g.cfg, n = g.survivors.length, acc = Math.min(100, Math.round(g.health / g.maxHealth * 100));
  const rankNow = save.rankIndex;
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
    </div>`;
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
function failMission() {
  const g = game; if (!g || g.phase === 'done' || g.phase === 'failed') return;
  g.phase = 'failed'; resetInput(); clearRadio(); hideBanner(); setAction(false);
  $('game-screen').classList.remove('playing');
  Sound.sfx('hurt');
  const n = g.survivors.length, home = g.survivors.filter(s => s.state === 'safe').length;
  $('result-card').innerHTML = `<button class="modal-x" type="button" aria-label="Close result" data-res="record">×</button>
    <div class="kick">${g.cfg.kicker}</div>
    <div class="result-stamp bad">Evacuated</div>
    <h2 id="result-title">You went down.</h2>
    <div class="result-sub">“${g.cfg.note}”</div>
    <div class="result-stats">
      <div class="result-stat"><b>${fmtTime(g.time)}</b><small>Time on scene</small></div>
      <div class="result-stat"><b>${home}/${n}</b><small>Brought home</small></div>
      <div class="result-stat"><b>${g.cfg.hazardName.split(' ')[0]}</b><small>Hazard</small></div>
    </div>
    <p style="margin-top:11px;font-size:13.5px;line-height:1.6;color:#cbbda8">You were hurt before everyone was home. Nobody is left behind: your team pulled you out and finished the rescue. Rest, breathe, and go again. The next step is still there.</p>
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
    updatePlayer(dt); updateHazards(dt);
    if (g.phase === 'playing') updateInteraction(dt); else setAction(false);
  } else if (g.phase === 'clearing') {
    g.clearingT -= dt;
    g.vx *= Math.exp(-9 * dt); g.vz *= Math.exp(-9 * dt);
    const lk = Math.min(1, dt * 8); g.yaw += (g.yawTarget - g.yaw) * lk; g.pitch += (g.pitchTarget - g.pitch) * lk;
    camera.position.set(g.x, g.y + 1.72, g.z); camera.rotation.set(g.pitch, g.yaw, 0);
    if (g.clearingT <= 0) finishMission();
  }
  if (world) world.update(dt, g.time);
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


// TITAN RAMPAGE — game controller, camera, combat, HUD and UI.
import * as THREE from '../lib/three.module.js';
import {
  STAGES, GROUND_Y, MAX_HEALTH, TAU, clamp, lerp, damp, dampAngle, angleDiff, easeOutCubic
} from './config.js';
import { GameAudio } from './audio.js';
import { Effects } from './effects.js';
import { World, rectPoint, rectNearest, distToTower } from './world.js';
import { Ape } from './ape.js';
import { Actors } from './enemies.js';

const $ = (id) => document.getElementById(id);
const _t = new THREE.Vector3();
const _v = new THREE.Vector3();
const _focus = new THREE.Vector3();
const _zeroInput = { mx: 0, mz: 0, forward: 0, strafe: 0, jumpPressed: false, grabPressed: false };
const HINT_HTML = [
  '<kbd>W A S D</kbd><span>move</span> · <b>drag</b> to look around',
  '<kbd>F</kbd><span>beside a tower to <b>climb</b> it · <b>punch</b> the facade to shear it</span>',
  '<kbd>SPACE</kbd><span>jumps · press again in mid-air to <b>ground-slam</b></span>',
  '<span>Walk over bananas to heal · grab golden cores to fill <b>FURY</b> · press <kbd>Q</kbd> when it is full</span>',
  '<span>Helix HQ is shielded. Level the <b>eight towers</b> first.</span>'
];
const HINT_HTML_TOUCH = [
  '<kbd>STICK</kbd><span>move</span> · <b>drag</b> the screen to look around',
  '<kbd>GRAB</kbd><span>by a tower to <b>climb</b> it · <b>PUNCH</b> the wall to shear it</span>',
  '<kbd>JUMP</kbd><span>jumps · tap it again in the air to <b>ground-slam</b></span>',
  '<span>Bananas heal · gold cores fill <b>FURY</b> · tap <kbd>FURY</kbd> when full</span>',
  '<span>Helix HQ is shielded. Level the <b>eight towers</b> first.</span>'
];
const COMBO_WINDOW = 3.0;

function fmt(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fmtTime(s) { s = Math.max(0, Math.floor(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function loadNum(key, def) { try { const v = localStorage.getItem(key); return v === null ? def : v; } catch (e) { return def; } }
function saveVal(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* private mode */ } }

class Game {
  constructor() {
    this.canvas = $('game');
    this.isTouch = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.muted = loadNum('titanRampage.muted', '0') === '1';
    const savedQ = loadNum('titanRampage.quality', this.isTouch ? 'lite' : 'high');
    this.quality = savedQ === 'lite' ? 'lite' : 'high';
    this.lowQuality = this.quality === 'lite';
    this.pixelScale = 1; this._perfAcc = 0; this._perfN = 0;
    this.best = Math.max(0, Number(loadNum('titanRampage.best', '0')) || 0);
    document.body.classList.toggle('touch-mode', this.isTouch);

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: !this.lowQuality, powerPreference: 'high-performance', alpha: false });
    this.renderer.shadowMap.enabled = !this.lowQuality;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.lowQuality ? 1.25 : 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, 1, 0.4, 950);
    this.camera.position.set(-8, 8, 134);
    this.scene.add(this.camera);

    this.effects = new Effects(this.scene);
    this.world = new World(this.scene, this.effects, this.renderer.capabilities.getMaxAnisotropy(), this.lowQuality);
    this.world.hooks = {
      onCarSmash: (pos, car) => this.onCarSmash(pos, car),
      onShieldDown: (pos) => this.onShieldDown(pos),
      onShieldHit: (hq, pos) => this.onShieldHit(hq, pos)
    };
    this.ape = new Ape(this.scene, this.effects);
    this.ape.onAttackHit = (kind, mode) => this.resolveMelee(kind, mode);
    this.ape.onSlam = (pos) => this.resolveSlam(pos);
    this.ape.onLand = (strength, jumped) => this.onApeLand(strength, jumped);
    this.audio = new GameAudio();
    this.audio.setMuted(this.muted);
    this.actors = new Actors(this.scene, this.effects, this);

    this.el = {};
    for (const id of ['hud', 'vignette', 'flash', 'hud-stage', 'hud-score', 'hud-best', 'tower-pips', 'hud-towers', 'combo', 'combo-mult', 'combo-count', 'combo-bar', 'objective', 'objective-txt', 'boss-bar', 'boss-name', 'boss-pct', 'boss-fill', 'hp-num', 'hp-fill', 'hp-track', 'fury-fill', 'fury-txt', 'fury-key', 'fury-line', 'hint', 'context', 'context-key', 'context-txt', 'toast', 'stage-banner', 'banner-kicker', 'banner-title', 'banner-sub', 'markers', 'floaters', 'touch', 'screen-title', 'screen-how', 'screen-pause', 'screen-result', 'btn-sound', 'btn-pause', 'title-best', 'boot', 'boot-msg', 'minimap', 'tb-jump', 'tb-grab', 'tb-fury', 'tb-punch', 'tb-kick', 'joystick', 'stick', 'btn-start', 'btn-how', 'btn-how-close', 'btn-how-start', 'btn-how-back', 'btn-resume', 'btn-restart', 'btn-quit', 'result-kicker', 'result-title', 'result-sub', 'result-score', 'result-time', 'result-combo', 'result-best', 'result-primary', 'result-secondary', 'result-card', 'seg-sound', 'seg-quality']) {
      this.el[id] = $(id);
    }
    this.el.hpTrack = document.querySelector('.hp-track'); this.el.resultPrimary = $('btn-result-primary'); this.el.resultSecondary = $('btn-result-secondary'); this.el.resultCard = document.querySelector('#screen-result .result-card');
    this.mm = this.el.minimap.getContext('2d');

    // markers
    this.markers = [];
    for (let i = 0; i < 3; i++) {
      const m = document.createElement('div'); m.className = 'marker';
      m.innerHTML = '<span class="dia"></span><span class="label"></span><span class="dist"></span>';
      this.el.markers.appendChild(m);
      this.markers.push({ el: m, dia: m.children[0], label: m.children[1], dist: m.children[2] });
    }

    // state / runtime
    this.state = 'boot'; this.stageIndex = 0; this.stage = STAGES[0]; this.time = 0; this.stageTime = 0; this.now = 0; this.titleTime = 0;
    this.maxHealth = MAX_HEALTH;
    this.score = 0; this.health = MAX_HEALTH; this.rage = 0; this.furyT = 0; this.combo = 0; this.comboTimer = 0; this.stageBestMult = 1; this.runBestMult = 1;
    this.hitStop = 0; this.shake = 0; this.fovKick = 0; this.damageInvuln = 0; this.hqDelay = 0;
    this.flashT = 0; this.toastUntil = 0; this.bannerUntil = 0; this.hintUntil = 0; this.hintStep = 0; this.lastShieldMsg = -10;
    this.stageStartScore = 0; this.bestBeforeStage = this.best; this.newBestThisStage = false;
    this.floaters = []; this.cine = null; this.resultAction = 'next'; this.frame = 0;
    this.cam = { yaw: Math.PI, pitch: 0.19, zoom: 0, lastManual: -10 };
    this.camReady = false; this.titleRoarT = 4.5; this.curForward = 0; this._camPos = new THREE.Vector3(); this._target = new THREE.Vector3();
    this.keys = new Set(); this.edge = { jump: false, grab: false, fury: false };
    this.mousePunch = false; this.mouseKick = false; this.touchHold = { punch: false, kick: false };
    this.apeInput = { ..._zeroInput };
    this.joy = { active: false, id: null, x: 0, y: 0 };
    this.ptr = { id: null, drag: false, button: -1, lastX: 0, lastY: 0 };
    this.muted = this.audio.muted = this.muted;
    this.applyQuality(false);
    this.updateSoundButton();
    this.el['title-best'].textContent = fmt(this.best);
    this.el['hud-best'].textContent = fmt(this.best);

    this.bindUI();
    this.bindInput();
    if (this.isTouch) this.addTouchHowTo();
    this.onResize();
    window.addEventListener('resize', () => this.onResize());

    this.enterTitle(true);
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  // ================== QUALITY / AUDIO / UI HELPERS ==================
  applyPixelRatio() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.lowQuality ? 1.25 : 2);
    this.renderer.setPixelRatio(dpr * (this.lowQuality ? this.pixelScale : 1));
  }
  adaptQuality(frameMs) {
    // Lite mode lowers the render resolution on slow phones, and raises it again when there is headroom.
    if (!this.lowQuality || document.hidden) return;
    this._perfAcc += Math.min(frameMs, 100); this._perfN++;
    if (this._perfN < 40) return;
    const avg = this._perfAcc / this._perfN; this._perfAcc = 0; this._perfN = 0;
    let s = this.pixelScale;
    if (avg > 29 && s > 0.66) s = Math.max(0.65, s - 0.15);
    else if (avg < 19 && s < 1) s = Math.min(1, s + 0.1);
    if (s !== this.pixelScale) { this.pixelScale = s; this.applyPixelRatio(); }
  }
  applyQuality(persist = true) {
    const low = this.quality === 'lite';
    this.lowQuality = low;
    this.pixelScale = 1; this._perfAcc = 0; this._perfN = 0;
    this.renderer.shadowMap.enabled = !low;
    this.applyPixelRatio();
    if (this.world) {
      this.world.lowQuality = low;
      if (this.world.sun) {
        this.world.sun.castShadow = !low;
        const ms = low ? 1024 : 2048;
        if (this.world.sun.shadow.mapSize.x !== ms) {
          this.world.sun.shadow.mapSize.set(ms, ms);
          if (this.world.sun.shadow.map) { this.world.sun.shadow.map.dispose(); this.world.sun.shadow.map = null; }
        }
      }
    }
    if (persist) saveVal('titanRampage.quality', this.quality);
    this.updateSettingsUI();
  }
  updateSettingsUI() {
    const setSeg = (id, val) => { const seg = this.el[id]; if (!seg) return; for (const b of seg.children) b.classList.toggle('on', b.dataset.v === val); };
    setSeg('seg-sound', this.muted ? 'off' : 'on'); setSeg('seg-quality', this.quality);
  }
  updateSoundButton() { this.el['btn-sound'].classList.toggle('muted', this.muted); this.el['btn-sound'].setAttribute('aria-label', this.muted ? 'Unmute sound' : 'Mute sound'); }
  addTouchHowTo() {
    const grid = document.querySelector('#screen-how .how-grid');
    if (grid) {
      const item = document.createElement('div'); item.className = 'how-item how-touch';
      item.innerHTML = '<kbd>TOUCH</kbd><div><b>Touch controls</b><p>Left stick moves KONG. Drag empty space to look around. PUNCH and KICK attack. GRAB latches on or leaps off a tower. JUMP jumps; tap it again in the air to ground-slam. FURY unleashes when the meter is full.</p></div>';
      grid.insertBefore(item, grid.firstElementChild);
    }
    const tips = document.querySelector('#screen-how .how-tips');
    if (tips && tips.lastElementChild && tips.lastElementChild !== tips.firstElementChild) tips.insertBefore(tips.lastElementChild, tips.firstElementChild);
  }
  setMuted(m) {
    this.muted = !!m; this.audio.setMuted(this.muted); saveVal('titanRampage.muted', this.muted ? '1' : '0');
    this.updateSoundButton(); this.updateSettingsUI();
  }
  toggleMute() { this.setMuted(!this.muted); if (!this.muted) { this.audio.init(); this.audio.click(); } }
  setQuality(q) {
    if (q !== 'high' && q !== 'lite') return;
    this.quality = q; this.applyQuality(true);
    if (this.audio.ctx) this.audio.click();
  }
  saveBest() { if (this.score > this.best) { this.best = this.score; saveVal('titanRampage.best', String(this.best)); } }
  updateBestDom() { this.el['title-best'].textContent = fmt(this.best); this.el['hud-best'].textContent = fmt(this.best); }

  // ================== STATE MACHINE ==================
  setState(state) {
    this.state = state; document.body.dataset.state = state;
    const showHud = state === 'playing' || state === 'paused' || state === 'cinematic';
    this.el.hud.classList.toggle('hidden', !showHud);
    this.el.touch.classList.toggle('hidden', state !== 'playing');
    if (state === 'title') { this.el.hud.classList.add('hidden'); this.el.touch.classList.add('hidden'); }
  }
  show(el, on) { this.el[el].classList.toggle('hidden', !on); }

  enterTitle(first = false) {
    this.show('screen-pause', false); this.show('screen-result', false); this.show('screen-how', false); this.show('screen-title', true);
    this.el.hud.classList.add('hidden'); this.el.touch.classList.add('hidden'); this.el.hint.innerHTML = '';
    this.clearFloaters(); this.el.context.classList.add('hidden'); this.el.toast.classList.add('hidden');
    this.score = 0; this.health = MAX_HEALTH; this.rage = 0; this.furyT = 0; this.combo = 0; this.comboTimer = 0; this.stageBestMult = 1; this.runBestMult = 1;
    this.time = 0; this.titleTime = 0; this.titleRoarT = 4.6; this.stageIndex = 0; this.stage = STAGES[0];
    this.world.build(0); this.actors.clearAll();
    this.ape.reset(0, 88, 0, true); this.ape.fury = false;
    this.camReady = false; this.zoomTarget = 0; this.cam.zoom = 0;
    this.setState('title');
    this.updateBestDom();
    this.audio.setPaused(false); this.audio.setScene(first ? 'none' : 'title');
    this.updateTitleCamera(0, true);
  }

  startRun() {
    this.audio.init(); this.audio.resume(); this.audio.click();
    this.show('screen-how', false); this.show('screen-title', false); this.show('screen-result', false); this.show('screen-pause', false);
    this.score = 0; this.runBestMult = 1; this.stageBestMult = 1; this.bestBeforeStage = this.best;
    this.furyT = 0; this.rage = 0; this.combo = 0; this.comboTimer = 0; this.time = 0; this.now = 0;
    this.bestBeforeStage = this.best;
    this.loadStage(0);
    this.setState('playing');
    this.audio.setPaused(false); this.audio.setScene('game', 0);
    this.last = performance.now();
  }

  loadStage(index) {
    index = clamp(index, 0, STAGES.length - 1);
    this.stageIndex = index; const stage = this.stage = STAGES[index];
    this.world.build(index);
    this.actors.resetStage(index);
    this.ape.reset(0, 86, Math.PI, false); this.ape.fury = false;
    this.health = MAX_HEALTH; this.rage = 0; this.furyT = 0; this.combo = 0; this.comboTimer = 0; this.stageBestMult = 1;
    this.stageTime = 0; this.stageStartScore = this.score; this.bestBeforeStage = this.best; this.newBestThisStage = false;
    this.hitStop = 0; this.shake = 0; this.fovKick = 0; this.damageInvuln = 0; this.hqDelay = 0; this.flashT = 0; this.hintStep = 0; this.hintUntil = 0;
    this.toastUntil = 0; this.lastShieldMsg = -10; this.titleTime = 0;
    this.cam.yaw = Math.PI; this.cam.pitch = this.camera.aspect < 0.8 ? 0.24 : 0.19; this.cam.zoom = 0; this.cam.lastManual = -10; this.camReady = false;
    this.mousePunch = false; this.mouseKick = false; this.edge.jump = this.edge.grab = this.edge.fury = false; this.keys.clear(); this.touchHold.punch = this.touchHold.kick = false; this.joy.active = false; this.joy.x = this.joy.y = 0; this.el.stick.style.transform = '';
    this.el['hud-stage'].textContent = `${stage.name.toUpperCase()} · CITY 0${index + 1}`;
    this._lastScoreTxt = ''; this._lastHpTxt = ''; this._lastComboTxt = '';
    this.el.hint.innerHTML = ''; this.el.context.classList.add('hidden'); this.el.toast.classList.add('hidden');
    this.el.vignette.classList.remove('low', 'fury');
    this.buildPips(); this.refreshTowerHud(); this.updateBestDom();
    this.showBanner(stage);
    if (this.audio.ctx) { this.audio.setPaused(false); this.audio.setScene('game', index); this.audio.setIntensity(0.1 + index * 0.05); }
  }

  startNextStage() {
    this.show('screen-result', false);
    this.loadStage(this.stageIndex + 1);
    this.setState('playing');
    this.audio.setPaused(false); this.audio.setScene('game', this.stageIndex);
    this.last = performance.now();
  }
  restartCity() {
    this.show('screen-pause', false); this.show('screen-result', false);
    this.score = Math.max(0, this.stageStartScore);
    this.loadStage(this.stageIndex);
    this.setState('playing');
    this.audio.setPaused(false); this.audio.setScene('game', this.stageIndex);
    this.last = performance.now();
  }
  quitToTitle() {
    this.show('screen-pause', false); this.show('screen-result', false);
    this.saveBest(); this.audio.setPaused(false); this.audio.setScene('title');
    this.enterTitle(false);
    this.last = performance.now();
  }
  pauseGame() {
    if (this.state !== 'playing') return;
    this.setState('paused'); this.show('screen-pause', true); this.show('screen-how', false);
    this.audio.setPaused(true);
    this.keys.clear(); this.mousePunch = false; this.mouseKick = false; this.touchHold.punch = this.touchHold.kick = false; this.joy.active = false; this.joy.x = this.joy.y = 0; this.el.stick.style.transform = '';
    this.updateSettingsUI();
  }
  resumeGame() {
    if (this.state !== 'paused') return;
    this.show('screen-pause', false); this.setState('playing'); this.audio.setPaused(false); this.audio.click(); this.last = performance.now();
  }
  openHow() { this.show('screen-how', true); }
  closeHow() { this.show('screen-how', false); }

  // ================== STAGE EVENTS / SCORE ==================
  addScore(base, pos = null, label = null, opt = {}) {
    if (this.comboTimer > 0) this.combo++; else this.combo = 1;
    this.comboTimer = COMBO_WINDOW;
    const mult = 1 + Math.min(this.combo, 40) * 0.05;
    if (mult > this.stageBestMult) this.stageBestMult = mult;
    if (mult > this.runBestMult) this.runBestMult = mult;
    const gain = Math.round(base * mult);
    this.score += gain;
    if (this.score > this.best) { this.best = this.score; this.newBestThisStage = true; this.updateBestDom(); }
    if (pos && label) this.popupFloat(label + (opt.noScore ? '' : `  +${fmt(gain)}`), pos, opt.cls || 'good');
    else if (pos && opt.showScore) this.popupFloat(`+${fmt(gain)}`, pos, 'score');
    return gain;
  }

  addRage(amount, x = null, y = 0, z = 0) {
    if (this.furyT > 0) return;
    const was = this.rage;
    this.rage = clamp(this.rage + amount, 0, 100);
    if (was < 100 && this.rage >= 100) {
      const pos = x === null ? _v.copy(this.ape.position).setY(this.ape.position.y + 18).clone() : new THREE.Vector3(x, y, z);
      this.popupFloat('FURY READY', pos, 'fury');
      this.audio.pickup();
    }
  }

  tryFury() {
    if (this.state !== 'playing' || this.furyT > 0 || this.rage < 100) return;
    this.rage = 0; this.furyT = 10.0; this.ape.fury = true; this.audio.fury();
    const p = _v.copy(this.ape.position); p.y += 18; this.popupFloat('TITAN FURY', p.clone(), 'big');
    this.toast('TITAN FURY', 'DOUBLE DAMAGE FOR 10 SECONDS', 'dark', 2.2);
    this.shake = Math.max(this.shake, 0.55); this.flash('gold'); this.fovKick = 4;
    this.effects.ring(this.ape.position.clone().setY(GROUND_Y + 0.35), 16, 0xffb24a, 0.75);
    this.effects.sparks(p.clone().setY(this.ape.position.y + 10), 26, 0xffb24a, { speed: 15, size: [0.5, 1.3] });
  }

  flash(kind = 'red') {
    const f = this.el.flash; f.classList.remove('gold'); if (kind === 'gold') f.classList.add('gold');
    f.classList.add('on'); this.flashT = kind === 'gold' ? 0.22 : 0.13;
  }
  popupFloat(text, pos, cls = 'good') {
    if (!text || this.floaters.length > 26) { if (this.floaters.length) { const old = this.floaters.shift(); if (old.el.parentNode) old.el.parentNode.removeChild(old.el); } }
    const el = document.createElement('div'); el.className = `floater ${cls}`; el.textContent = text; this.el.floaters.appendChild(el);
    this.floaters.push({ el, pos: pos.clone(), life: cls === 'big' ? 1.5 : 1.05, max: cls === 'big' ? 1.5 : 1.05 });
  }
  clearFloaters() { for (const f of this.floaters) if (f.el.parentNode) f.el.parentNode.removeChild(f.el); this.floaters.length = 0; this.el.floaters.innerHTML = ''; }
  toast(title, sub = '', cls = '', dur = 2.6) {
    const t = this.el.toast; t.className = 'toast ' + cls; t.innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    this.toastUntil = this.now + dur;
  }
  showBanner(stage) {
    const b = this.el['stage-banner']; this.el['banner-kicker'].textContent = stage.tag; this.el['banner-title'].textContent = stage.name; this.el['banner-sub'].textContent = stage.blurb;
    b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    this.bannerUntil = this.now + 3.4;
  }
  setHint(html, dur = 6.5) {
    this.el.hint.innerHTML = `<span>${html}</span>`;
    this.hintUntil = this.now + dur;
  }

  buildPips() {
    const cont = this.el['tower-pips']; cont.innerHTML = '';
    const hq = this.world.hq;
    this.pipTowers = [...this.world.towers.filter(t => !t.isHQ), ...(hq ? [hq] : [])];
    this.pipEls = this.pipTowers.map(t => { const d = document.createElement('div'); d.className = 'pip' + (t.isHQ ? ' hq' : ''); cont.appendChild(d); return d; });
  }
  refreshTowerHud() {
    if (!this.pipTowers) return;
    let destroyed = 0;
    for (let i = 0; i < this.pipTowers.length; i++) {
      const t = this.pipTowers[i]; const el = this.pipEls[i];
      if (!t.isHQ && t.destroyed) destroyed++;
      el.classList.toggle('dead', t.destroyed); el.classList.toggle('on', !t.destroyed);
    }
    const reg = this.world.totalRegular();
    const repeat = this.world.remainingTowers();
    const hq = this.world.hq;
    this.el['hud-towers'].textContent = `${destroyed}/${reg}`;
    let text = 'CITY CLEARED';
    if (hq && !hq.destroyed) {
      if (hq.shieldUp) text = repeat > 0 ? `LEVEL THE ${repeat} TOWER${repeat === 1 ? '' : 'S'}` : 'THE SHIELD IS COLLAPSING';
      else text = 'BREAK HELIX HQ';
    }
    this.el['objective-txt'].textContent = text;
    this.el.objective.classList.toggle('exposed', !!(hq && !hq.shieldUp && !hq.destroyed));
    const showBoss = !!(hq && !hq.shieldUp && !hq.destroyed && this.state !== 'title');
    this.el['boss-bar'].classList.toggle('hidden', !showBoss);
    if (showBoss) { this.el['boss-name'].textContent = hq.name.toUpperCase(); this.updateBossBar(); }
  }
  updateBossBar() {
    const hq = this.world.hq; if (!hq) return;
    const pct = clamp(hq.hp / hq.maxHp, 0, 1);
    this.el['boss-fill'].style.width = `${(pct * 100).toFixed(1)}%`;
    this.el['boss-pct'].textContent = `${Math.ceil(pct * 100)}%`;
  }

  onCarSmash(pos, car) {
    if (this.state !== 'playing') return;
    const p = new THREE.Vector3(pos.x, GROUND_Y + 1.3, pos.z);
    this.effects.explosion(p, 0.85); this.audio.explosion(0.7);
    this.shake = Math.max(this.shake, 0.24);
    this.addScore(120, new THREE.Vector3(pos.x, GROUND_Y + 4.2, pos.z), 'CAR SMASHED', { cls: 'score' });
    this.addRage(2);
  }
  onShieldHit(hq, hitPoint) {
    if (this.state !== 'playing') return;
    this.audio.shield(); this.shake = Math.max(this.shake, 0.12);
    if (this.now - this.lastShieldMsg > 1.15) {
      this.lastShieldMsg = this.now;
      this.popupFloat('SHIELD HOLDING', hitPoint.clone().add(new THREE.Vector3(0, 3, 0)), 'shield');
      this.toast('SHIELD HOLDING', `LEVEL THE OTHER ${this.world.remainingTowers()} TOWER${this.world.remainingTowers() === 1 ? '' : 'S'} FIRST`, 'dark', 1.9);
    }
  }
  onShieldDown(pos) {
    if (this.state !== 'playing') return;
    this.audio.shieldDown(); this.audio.alarm();
    this.toast('HELIX HQ EXPOSED', 'THE SHIELD IS DOWN · FINISH IT', 'dark', 3.0);
    this.shake = Math.max(this.shake, 0.7);
    this.setHint(this.isTouch
      ? '<kbd>GRAB</kbd><span>climb <b>Helix HQ</b> and tear it down · or tap <kbd>JUMP</kbd> twice to slam it from the street</span>'
      : '<kbd>F</kbd><span>climb <b>Helix HQ</b> and tear it down · or slam it from the street</span>', 7.0);
    this.lastShieldMsg = -10;
    this.refreshTowerHud();
    if (this.audio.ctx) this.audio.setIntensity(0.95);
  }

  // ================== COMBAT ==================
  aimAssist(kind) {
    const ape = this.ape, w = this.world;
    const range = kind === 'kick' ? 12.6 : 11.6;
    let best = null, bestScore = Infinity;
    // enemy candidate
    const et = this.actors.nearestTarget(ape, range);
    if (et) {
      const ad = Math.abs(angleDiff(ape.facingYaw, et.yaw));
      best = { yaw: et.yaw, score: ad * 2.5 + 1 }; bestScore = best.score;
    }
    // building candidate
    for (const t of w.towers) {
      if (t.destroyed || t.activeSections === 0) continue;
      if (ape.position.y > t.topY - 1.6) continue;
      const nr = rectNearest(t, ape.position.x, ape.position.z);
      const reach = kind === 'kick' ? 11.0 : 9.6;
      if (nr.dist > reach) continue;
      const yaw = Math.atan2(nr.x - ape.position.x, nr.z - ape.position.z);
      const ad = Math.abs(angleDiff(ape.facingYaw, yaw));
      if (ad > 1.35 && nr.dist > 4.5) continue;
      const sc = ad * 2.5 + (nr.dist / reach) * 2.0;
      if (sc < bestScore) { bestScore = sc; best = { yaw, tower: t, score: sc }; }
    }
    if (best) {
      // if the enemy is only slightly behind, don't spin unless no tower conflict
      ape.facingYaw = best.yaw;
    }
  }
  tryStartAttack(kind) {
    if (this.state !== 'playing') return false;
    if (this.ape.anim.attack) return false;
    this.aimAssist(kind);
    if (this.ape.startAttack(kind)) {
      if (kind === 'kick') this.audio.kick(); else this.audio.punch();
      return true;
    }
    return false;
  }
  handleGrab() {
    const ape = this.ape; if (!ape) return;
    if (ape.mode === 'climb') {
      if (ape.leap()) { this.audio.land(0.6); this.shake = Math.max(this.shake, 0.12); }
      return;
    }
    const near = this.world.nearestTower(ape.position.x, ape.position.z, ape.mode === 'air' ? 7.6 : 5.4);
    if (!near) return;
    const t = near.tower;
    if (t.isHQ && t.shieldUp) {
      this.audio.shield();
      if (this.now - this.lastShieldMsg > 1.2) {
        this.lastShieldMsg = this.now;
        this.toast('SHIELD HOLDING', `LEVEL THE OTHER ${this.world.remainingTowers()} TOWER${this.world.remainingTowers() === 1 ? '' : 'S'} FIRST`, 'dark', 1.9);
      }
      return;
    }
    if (ape.position.y >= t.topY - 1.1 || t.topY - ape.position.y < 3.6) return;
    if (ape.latch(t)) {
      this.audio.click(); this.cam.yaw = ape.facingYaw; this.cam.lastManual = -10;
      this.shake = Math.max(this.shake, 0.08);
    }
  }
  resolveMelee(kind, mode) {
    if (this.state !== 'playing') return;
    const ape = this.ape, mult = ape.fury ? 2.0 : 1.0;
    if (mode === 'climb' && ape.climbTower) {
      const t = ape.climbTower;
      const p = rectPoint(t, ape.climbU);
      const hitY = clamp(ape.position.y + 8.4, GROUND_Y + 2.0, t.topY - 0.6);
      const hp = new THREE.Vector3(p.x + p.nx * 0.35, hitY, p.z + p.nz * 0.35);
      const dir = { x: -p.nx, z: -p.nz };
      const baseDmg = (kind === 'kick' ? 52 : 38) * mult;
      const res = this.world.damageTower(t, baseDmg, hp, dir);
      if (res && !res.blocked) {
        this.audio.impact(); this.shake = Math.max(this.shake, 0.32); this.fovKick = Math.max(this.fovKick, 1.6); this.hitStop = Math.max(this.hitStop, 0.03);
        this.effects.dust(hp, 4, 0xd2c2af, { radius: 1.2, size: [3.5, 7], alpha: 0.42, speed: 3, life: [0.5, 1.1] });
        this.addScore(26, null);
        if (!ape.fury) this.addRage(3);
        this.processTowerResult(t, res, hp, dir);
      }
      const enemyHits = this.actors.melee(ape, kind, mult);
      if (enemyHits > 0) { this.hitStop = Math.max(this.hitStop, 0.025); this.shake = Math.max(this.shake, 0.25); }
      return;
    }
    if (mode !== 'climb') {
      // pick the best reachable building (prefer the one we are facing)
      let target = null, bestScore = Infinity, targetNear = null;
      const reach = kind === 'kick' ? 11.2 : 9.8;
      for (const t of this.world.towers) {
        if (t.destroyed || t.activeSections === 0) continue;
        if (ape.position.y > t.topY - 1.5) continue;
        const nr = rectNearest(t, ape.position.x, ape.position.z);
        if (nr.dist > reach) continue;
        const yaw = Math.atan2(nr.x - ape.position.x, nr.z - ape.position.z);
        const ad = Math.abs(angleDiff(ape.facingYaw, yaw));
        if (ad > 1.25 && nr.dist > 4.2) continue;
        const sc = ad * 3 + nr.dist;
        if (sc < bestScore) { bestScore = sc; target = t; targetNear = nr; }
      }
      if (target) {
        const hp = new THREE.Vector3(targetNear.x, clamp(ape.position.y + 8.2, GROUND_Y + 2.0, target.topY - 0.6), targetNear.z);
        const dx = targetNear.x - ape.position.x, dz = targetNear.z - ape.position.z, dl = Math.hypot(dx, dz) || 1;
        const dir = { x: dx / dl, z: dz / dl };
        const res = this.world.damageTower(target, (kind === 'kick' ? 50 : 36) * mult, hp, dir);
        if (res) {
          if (!res.blocked) {
            this.audio.impact(); this.shake = Math.max(this.shake, 0.34); this.fovKick = Math.max(this.fovKick, 1.8); this.hitStop = Math.max(this.hitStop, 0.03);
            this.addScore(26, null);
            if (!ape.fury) this.addRage(3);
            this.processTowerResult(target, res, hp, dir);
          }
        }
      }
      const enemyHits = this.actors.melee(ape, kind, mult);
      if (enemyHits > 0) {
        this.audio.impact(); this.shake = Math.max(this.shake, 0.3); this.hitStop = Math.max(this.hitStop, 0.028); this.fovKick = Math.max(this.fovKick, 2.0);
        const p = _v.copy(ape.position); p.y += 9; this.effects.sparks(p, 6, 0xffc46b, { speed: 10, size: [0.35, 0.9] });
      }
    }
  }
  processTowerResult(tower, res, hp, dir) {
    for (const ev of res.events || []) this.handleTowerEvent(ev);
    if (this.ape.mode === 'climb' && this.ape.climbTower === tower) {
      const top = tower.topY;
      if (this.ape.position.y > top - 2.2) this.ape.dropFromTower(9.5);
    }
  }
  handleTowerEvent(ev) {
    const t = ev.tower, pos = ev.pos;
    if (ev.type === 'shear') {
      this.audio.smash(); this.shake = Math.max(this.shake, 0.85); this.hitStop = Math.max(this.hitStop, 0.055); this.fovKick = Math.max(this.fovKick, 3.2);
      const p = pos.clone(); p.y += 3;
      this.addScore(620, p, 'SECTION SHEARED');
      if (!this.ape.fury) this.addRage(9);
      this.effects.sparks(p, 18, 0xffc27a, { speed: 16, size: [0.4, 1.1] });
      if (Math.random() < 0.32) this.actors.dropPickup(t.x, t.z);
    } else if (ev.type === 'collapse') {
      this.audio.collapse(); this.shake = Math.max(this.shake, 1.45); this.hitStop = Math.max(this.hitStop, 0.11); this.fovKick = Math.max(this.fovKick, 5.5);
      const p = pos.clone(); p.y += 6;
      this.addScore(t.isHQ ? 6500 : 2600, p, t.isHQ ? 'HELIX HQ DESTROYED' : 'TOWER TOPPLED', { cls: 'big' });
      if (!this.ape.fury) this.addRage(16);
      if (Math.random() < 0.8) this.actors.dropPickup(t.x, t.z, Math.random() < 0.4 ? 'fury' : 'health');
      this.refreshTowerHud();
      this.saveBest();
      if (t.isHQ) { this.triggerClear(t); return; }
      if (this.world.remainingTowers() === 0 && this.world.hq && this.world.hq.shieldUp) {
        this.hqDelay = 0.9;
        this.el['objective-txt'].textContent = 'THE SHIELD IS COLLAPSING';
      }
    }
  }
  resolveSlam(pos) {
    if (this.state !== 'playing') return;
    const mult = this.ape.fury ? 2.0 : 1.0;
    this.audio.slam(); this.shake = Math.max(this.shake, 1.15); this.fovKick = Math.max(this.fovKick, 5.0); this.hitStop = Math.max(this.hitStop, 0.08); this.flash('gold');
    this.effects.shockwave(new THREE.Vector3(pos.x, GROUND_Y, pos.z), 17, 0xffe2ae);
    this.effects.debrisBurst(new THREE.Vector3(pos.x, GROUND_Y + 1, pos.z), 14, [0x8a8178, 0x6e665f, 0xb4a99a], { power: 15, up: 12, size: [0.4, 1.2], spread: 5 });
    const enemyHits = this.actors.groundSlam(pos, mult);
    // slam hurts nearby towers
    let towerHits = 0;
    for (const t of this.world.towers) {
      if (t.destroyed || t.activeSections === 0) continue;
      const d = distToTower(t, pos.x, pos.z);
      if (d < 9.5) {
        const nr = rectNearest(t, pos.x, pos.z);
        const hp = new THREE.Vector3(nr.x, clamp(pos.y + 3.5, GROUND_Y + 2.0, t.topY - 0.6), nr.z);
        const dx = nr.x - pos.x, dz = nr.z - pos.z, dl = Math.hypot(dx, dz) || 1;
        const res = this.world.damageTower(t, (kindDmgSlam(mult)), hp, { x: dx / dl, z: dz / dl });
        if (res) {
          if (!res.blocked) {
            towerHits++;
            this.addScore(26, null);
            this.processTowerResult(t, res, hp, { x: dx / dl, z: dz / dl });
            if (this.state !== 'playing') return;
          } else { towerHits++; }
        }
      }
    }
    if (enemyHits + towerHits > 0) {
      this.popupFloat('SHOCKWAVE', new THREE.Vector3(pos.x, GROUND_Y + 6, pos.z), 'score');
      if (!this.ape.fury) this.addRage(4);
    }
  }
  onApeLand(strength, jumped) {
    if (this.state !== 'playing') return;
    if (jumped) {
      this.effects.dust(new THREE.Vector3(this.ape.position.x, this.ape.position.y + 0.3, this.ape.position.z), 6, 0xd8c7b1, { radius: 2.4, size: [3.5, 7], alpha: 0.32, up: 1.2, speed: 3, life: [0.5, 1.1] });
      this.audio.land(0.3);
      return;
    }
    this.audio.land(strength); this.effects.dust(this.ape.position, 8 + Math.round(strength * 8), 0xd8c7b1, { radius: 3.2, size: [4, 9], alpha: 0.36 + strength * 0.08, up: 1.8, speed: 4 * (0.5 + strength), life: [0.6, 1.4] });
    this.shake = Math.max(this.shake, 0.25 + strength * 0.55);
    if (strength > 0.55) this.audio.impact();
  }
  onApeDown() {
    if (this.state !== 'playing') return;
    this.health = 0; this.saveBest();
    this.setState('cinematic');
    const dx = this.camera.position.x - this.ape.position.x, dz = this.camera.position.z - this.ape.position.z;
    this.cine = { type: 'death', t: 0, dur: 1.7, angle: Math.atan2(dx, dz) };
    this.clearFloaters(); this.el.context.classList.add('hidden'); this.el.toast.classList.add('hidden');
    this.audio.gameOver(); this.audio.setPaused(true);
    this.keys.clear(); this.mousePunch = false; this.mouseKick = false; this.touchHold.punch = this.touchHold.kick = false;
  }
  damageApe(amount, pos) {
    if (this.state !== 'playing' || this.health <= 0) return;
    if (this.damageInvuln > 0) return;
    const dmg = amount * (this.ape.fury ? 0.4 : 1);
    this.health = Math.max(0, this.health - dmg);
    this.damageInvuln = 0.24;
    this.shake = Math.max(this.shake, Math.min(0.6, 0.18 + dmg * 0.025));
    this.flash('red'); this.audio.hurt(); this.fovKick = Math.max(this.fovKick, 2.2);
    if (this.health <= 0) this.onApeDown();
  }
  triggerClear(hq) {
    if (this.state !== 'playing') return;
    const timeBonus = Math.max(0, 180 - Math.floor(this.stageTime)) * 6;
    const bonus = 1200 + Math.round(this.health * 12) + (this.stageIndex === STAGES.length - 1 ? 2000 : 0) + timeBonus;
    this.clearBonus = bonus; this.score += bonus; this.saveBest(); this.updateBestDom();
    this.setState('cinematic');
    const dx = this.camera.position.x - hq.x, dz = this.camera.position.z - hq.z;
    this.cine = { type: 'clear', t: 0, dur: 2.5, focus: new THREE.Vector3(hq.x, 12, hq.z), angle: Math.atan2(dx, dz) };
    this.clearFloaters(); this.el.context.classList.add('hidden'); this.el.toast.classList.add('hidden'); this.el.hint.innerHTML = '';
    this.audio.setPaused(true);
    this.keys.clear(); this.mousePunch = false; this.mouseKick = false; this.touchHold.punch = this.touchHold.kick = false; this.joy.active = false; this.joy.x = this.joy.y = 0; this.el.stick.style.transform = '';
    if (this.ape.mode === 'climb') this.ape.leap();
  }
  finishClear() {
    const final = this.stageIndex === STAGES.length - 1;
    this.newBestThisStage = this.score > this.bestBeforeStage && this.score > 0;
    this.state = final ? 'victory' : 'clear'; document.body.dataset.state = this.state;
    this.el.hud.classList.add('hidden'); this.el.touch.classList.add('hidden');
    this.audio.setPaused(false); this.audio.setScene('win'); this.audio.stageClear();
    const card = this.el.resultCard; card.classList.remove('victory', 'defeat'); if (final) card.classList.add('victory');
    this.el['result-kicker'].textContent = final ? 'WORLD TOUR COMPLETE' : 'CITY CLEARED';
    this.el['result-title'].textContent = final ? 'The tour is yours.' : `${this.stage.name} is rubble.`;
    this.el['result-sub'].textContent = final
      ? 'Three cities. Three Helix towers. One very large ape. The skyline will remember this.'
      : `The Helix response is already scrambling in ${STAGES[this.stageIndex + 1].name}. Catch your breath, then take the next skyline.`;
    this.el['result-score'].textContent = fmt(this.score);
    this.el['result-time'].textContent = fmtTime(this.stageTime);
    this.el['result-combo'].textContent = `x${this.runBestMult.toFixed(1)}`;
    this.el['result-best'].textContent = this.newBestThisStage ? `NEW BEST · ${fmt(this.best)}${bonusLine(this.clearBonus)}` : `BEST · ${fmt(this.best)}${bonusLine(this.clearBonus)}`;
    this.el.resultPrimary.innerHTML = final ? 'RAMPAGE AGAIN <span aria-hidden="true">→</span>' : 'NEXT CITY <span aria-hidden="true">→</span>';
    this.el.resultSecondary.textContent = 'MAIN MENU';
    this.resultAction = final ? 'again' : 'next';
    this.show('screen-result', true); this.resultPrimary && this.el.resultPrimary.focus({ preventScroll: true });
  }
  finishGameOver() {
    this.newBestThisStage = this.score > this.bestBeforeStage && this.score > 0;
    this.state = 'gameover'; document.body.dataset.state = 'gameover';
    this.el.hud.classList.add('hidden'); this.el.touch.classList.add('hidden');
    this.audio.setPaused(false); this.audio.setScene('none');
    const card = this.el.resultCard; card.classList.remove('victory'); card.classList.add('defeat');
    this.el['result-kicker'].textContent = 'KONG IS DOWN';
    this.el['result-title'].textContent = 'The city held. This time.';
    this.el['result-sub'].textContent = 'The army got lucky. The tour is not over. Go back in and make them pay for every block.';
    this.el['result-score'].textContent = fmt(this.score);
    this.el['result-time'].textContent = fmtTime(this.stageTime);
    this.el['result-combo'].textContent = `x${this.stageBestMult.toFixed(1)}`;
    this.el['result-best'].textContent = this.newBestThisStage ? `NEW BEST · ${fmt(this.best)}` : `BEST · ${fmt(this.best)}`;
    this.el.resultPrimary.textContent = 'RETRY CITY';
    this.el.resultSecondary.textContent = 'MAIN MENU';
    this.resultAction = 'retry';
    this.show('screen-result', true); this.el.resultPrimary.focus({ preventScroll: true });
  }
  onResultPrimary() {
    this.audio.click();
    if (this.resultAction === 'next') this.startNextStage();
    else if (this.resultAction === 'retry') this.restartCity();
    else { this.show('screen-result', false); this.score = 0; this.runBestMult = 1; this.loadStage(0); this.setState('playing'); this.audio.setScene('game', 0); this.last = performance.now(); }
  }

  // ================== INPUT ==================
  bindUI() {
    this.el['btn-start'].addEventListener('click', () => this.startRun());
    this.el['btn-how'].addEventListener('click', () => { this.audio.init(); this.audio.click(); this.openHow(); });
    this.el['btn-how-close'].addEventListener('click', () => this.closeHow());
    this.el['btn-how-back'].addEventListener('click', () => this.closeHow());
    this.el['btn-how-start'].addEventListener('click', () => this.startRun());
    this.el['screen-how'].addEventListener('click', (e) => { if (e.target === this.el['screen-how']) this.closeHow(); });
    this.el['btn-pause'].addEventListener('click', () => { this.audio.click(); this.pauseGame(); });
    this.el['btn-sound'].addEventListener('click', () => { this.toggleMute(); });
    this.el['btn-resume'].addEventListener('click', () => this.resumeGame());
    this.el['btn-restart'].addEventListener('click', () => { this.audio.click(); this.restartCity(); });
    this.el['btn-quit'].addEventListener('click', () => { this.audio.click(); this.quitToTitle(); });
    this.el.resultPrimary.addEventListener('click', () => this.onResultPrimary());
    this.el.resultSecondary.addEventListener('click', () => { this.audio.click(); this.quitToTitle(); });
    for (const seg of [this.el['seg-sound'], this.el['seg-quality']]) {
      seg.addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (!b) return; if (seg.id === 'seg-sound') this.setMuted(b.dataset.v === 'off'); else this.setQuality(b.dataset.v); });
    }
    // pause on tab hide
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'playing') this.pauseGame(); });
    window.addEventListener('blur', () => { if (this.state === 'playing') this.pauseGame(); });
    // audio unlock on first general gesture
    const unlock = () => { if (this.audio.ctx) this.audio.resume(); };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (this.state === 'playing') {
        if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); this.pauseGame(); return; }
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
        if (e.repeat) return;
        this.keys.add(code);
        if (code === 'Space') this.edge.jump = true;
        else if (code === 'KeyF') this.edge.grab = true;
        else if (code === 'KeyQ') this.edge.fury = true;
        else if (code === 'KeyJ') { /* held via keys set */ }
        return;
      }
      if (this.state === 'paused') {
        if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); this.resumeGame(); }
        return;
      }
      if (this.state === 'title') {
        if (!this.el['screen-how'].classList.contains('hidden')) { if (code === 'Escape') this.closeHow(); return; }
        if (code === 'Enter' || code === 'NumpadEnter') { e.preventDefault(); this.startRun(); }
        return;
      }
      if (['clear', 'victory', 'gameover'].includes(this.state)) {
        if (code === 'Enter') { e.preventDefault(); this.onResultPrimary(); }
        else if (code === 'Escape') { e.preventDefault(); this.quitToTitle(); }
      }
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.code); });

    const c = this.canvas;
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing') return;
      if (this.ptr.id !== null) return;
      e.preventDefault();
      this.ptr.id = e.pointerId; this.ptr.button = e.button; this.ptr.lastX = e.clientX; this.ptr.lastY = e.clientY;
      try { c.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (e.pointerType === 'touch' || e.pointerType === 'pen') { this.ptr.drag = true; }
      else if (e.button === 0) { this.ptr.drag = true; this.mousePunch = true; }
      else if (e.button === 2) { this.mouseKick = true; this.ptr.drag = false; }
      else this.ptr.drag = false;
    });
    const endPtr = (e) => {
      if (this.ptr.id !== e.pointerId) return;
      if (this.ptr.button === 0 && e.pointerType === 'mouse') this.mousePunch = false;
      if (this.ptr.button === 2 && e.pointerType === 'mouse') this.mouseKick = false;
      if (this.ptr.button === 0 && e.pointerType === 'touch') { /* touch drag only */ }
      this.ptr.id = null; this.ptr.drag = false; this.ptr.button = -1;
    };
    c.addEventListener('pointermove', (e) => {
      if (this.state !== 'playing' || this.ptr.id !== e.pointerId || !this.ptr.drag) return;
      const dx = e.clientX - this.ptr.lastX, dy = e.clientY - this.ptr.lastY;
      this.ptr.lastX = e.clientX; this.ptr.lastY = e.clientY;
      if (Math.abs(dx) + Math.abs(dy) < 0.01) return;
      this.cam.yaw -= dx * 0.0046;
      this.cam.pitch = clamp(this.cam.pitch + dy * 0.0032, 0.04, 0.9);
      this.cam.lastManual = this.time;
    });
    c.addEventListener('pointerup', endPtr);
    c.addEventListener('pointercancel', endPtr);
    c.addEventListener('lostpointercapture', endPtr);
    c.addEventListener('wheel', (e) => {
      if (this.state !== 'playing') return;
      e.preventDefault();
      this.cam.zoom = clamp(this.cam.zoom + e.deltaY * 0.018, -6, 18);
    }, { passive: false });

    // touch joystick
    const joyEl = this.el.joystick, stick = this.el.stick;
    const joyMove = (e) => {
      if (!this.joy.active || this.joy.id !== e.pointerId) return;
      const r = joyEl.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = (e.clientX - cx) / (r.width * 0.38), dy = (e.clientY - cy) / (r.height * 0.38);
      const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
      this.joy.x = dx; this.joy.y = -dy;
      stick.style.transform = `translate(${(dx * r.width * 0.29).toFixed(1)}px, ${(dy * r.height * 0.29).toFixed(1)}px)`;
    };
    joyEl.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing') return; e.preventDefault(); e.stopPropagation();
      this.joy.active = true; this.joy.id = e.pointerId;
      try { joyEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      joyMove(e);
    });
    joyEl.addEventListener('pointermove', joyMove);
    const joyEnd = (e) => {
      if (this.joy.id !== e.pointerId) return;
      this.joy.active = false; this.joy.id = null; this.joy.x = this.joy.y = 0; stick.style.transform = '';
    };
    joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd); joyEl.addEventListener('lostpointercapture', joyEnd);

    // touch action buttons
    for (const btn of this.el.touch.querySelectorAll('.tbtn')) {
      const act = btn.dataset.act;
      btn.addEventListener('pointerdown', (e) => {
        if (this.state !== 'playing') return; e.preventDefault(); e.stopPropagation();
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        btn.classList.add('down');
        if (act === 'punch' || act === 'kick') this.touchHold[act] = true;
        else if (act === 'jump') this.edge.jump = true;
        else if (act === 'grab') this.edge.grab = true;
        else if (act === 'fury') this.edge.fury = true;
      });
      const up = (e) => { btn.classList.remove('down'); if (act === 'punch' || act === 'kick') this.touchHold[act] = false; };
      btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('click', (e) => e.preventDefault());
    }
  }
  onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h); this.camera.updateProjectionMatrix();
  }
  updateInput() {
    const k = this.keys;
    let fwd = 0, str = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) fwd += 1; if (k.has('KeyS') || k.has('ArrowDown')) fwd -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) str += 1; if (k.has('KeyA') || k.has('ArrowLeft')) str -= 1;
    fwd += this.joy.y; str += this.joy.x;
    const l = Math.hypot(fwd, str); if (l > 1) { fwd /= l; str /= l; }
    this.curForward = fwd;
    const punchHeld = this.mousePunch || k.has('KeyJ') || this.touchHold.punch;
    const kickHeld = this.mouseKick || k.has('KeyK') || this.touchHold.kick;
    if (!this.ape.anim.attack) { if (kickHeld) this.tryStartAttack('kick'); else if (punchHeld) this.tryStartAttack('punch'); }
    if (this.edge.grab) this.handleGrab();
    if (this.edge.fury) this.tryFury();
    const Fx = Math.sin(this.cam.yaw), Fz = Math.cos(this.cam.yaw), Rx = -Math.cos(this.cam.yaw), Rz = Math.sin(this.cam.yaw);
    this.apeInput.forward = fwd; this.apeInput.strafe = str;
    this.apeInput.mx = Fx * fwd + Rx * str; this.apeInput.mz = Fz * fwd + Rz * str;
    this.apeInput.jumpPressed = this.edge.jump; this.apeInput.grabPressed = false;
    this.edge.jump = false; this.edge.grab = false; this.edge.fury = false;
  }

  // ================== CAMERAS ==================
  updateCamera(dt) {
    const ape = this.ape, cam = this.cam, camera = this.camera;
    const dTime = this.time - cam.lastManual;
    let wantYaw = null;
    if (ape.mode === 'climb' && dTime > 0.55) wantYaw = ape.facingYaw;
    else if (ape.mode === 'ground' && this.curForward > 0.15 && dTime > 1.0) wantYaw = ape.facingYaw;
    if (wantYaw !== null) cam.yaw = dampAngle(cam.yaw, wantYaw, ape.mode === 'climb' ? 2.8 : 1.7, dt);
    const aspect = camera.aspect, narrow = aspect < 0.82;
    const base = (ape.mode === 'climb' ? 39 : 36) + (narrow ? 7 : 0);
    const dist = clamp(base + cam.zoom, 22, 58);
    const target = this._target;
    target.set(ape.position.x, ape.position.y + (ape.mode === 'climb' ? 10.2 : 9.4), ape.position.z);
    if (ape.mode !== 'climb') { const la = 1.8 * ape.moveBlend; target.x += Math.sin(ape.facingYaw) * la; target.z += Math.cos(ape.facingYaw) * la; }
    const pitch = cam.pitch, horiz = dist * Math.cos(pitch), vert = dist * Math.sin(pitch) + 1.2;
    _v.set(target.x - Math.sin(cam.yaw) * horiz, Math.max(GROUND_Y + 2.2, target.y + vert), target.z - Math.cos(cam.yaw) * horiz);
    this.world.cameraClamp(target, _v, this._camPos);
    if (!this.camReady) { camera.position.copy(this._camPos); this.camReady = true; }
    else camera.position.lerp(this._camPos, 1 - Math.exp(-11 * dt));

    this.shake = Math.max(0, this.shake - dt * (2.0 + this.shake * 1.8));
    let sh = this.shake; if (this.reduceMotion) sh *= 0.25;
    const jx = sh > 0.002 ? (Math.random() - 0.5) * sh * 1.7 : 0, jy = sh > 0.002 ? (Math.random() - 0.5) * sh * 1.2 : 0, jz = sh > 0.002 ? (Math.random() - 0.5) * sh * 1.7 : 0;
    camera.position.x += jx; camera.position.y += jy; camera.position.z += jz;
    camera.lookAt(target.x + jx * 0.3, target.y + jy * 0.3, target.z + jz * 0.3);
    this.fovKick = damp(this.fovKick, 0, 7, dt);
    const tf = 56 + (narrow ? Math.min(12, (0.82 - aspect) * 30) : 0) + (ape.fury ? 2.5 : 0) + this.fovKick;
    camera.fov = damp(camera.fov, tf, 8, dt); camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  }
  updateTitleCamera(dt, snap = false) {
    const ape = this.ape, camera = this.camera;
    this.titleTime += dt;
    const t = this.titleTime;
    const w = window.innerWidth, h = window.innerHeight;
    const narrow = w <= 760 || (h < 500 && w < 980);
    let px, py, pz, lx, ly, lz;
    if (narrow) {
      const yaw = 0.06 + Math.sin(t * 0.08) * 0.2, range = 47;
      px = ape.position.x + Math.sin(yaw) * range; pz = ape.position.z + Math.cos(yaw) * range; py = 10.4 + Math.sin(t * 0.11) * 0.7;
      lx = ape.position.x; ly = 5.6; lz = ape.position.z - 7;
    } else {
      const yaw = 0.08 + Math.sin(t * 0.075) * 0.22, range = 43;
      px = ape.position.x - 8.2 + Math.sin(yaw) * range; pz = ape.position.z + Math.cos(yaw) * range; py = 8.4 + Math.sin(t * 0.1) * 0.8;
      lx = ape.position.x - 8.2; ly = 10.2; lz = ape.position.z - 9;
    }
    _v.set(px, py, pz);
    if (snap || !this.camReady) { camera.position.copy(_v); this.camReady = true; }
    else camera.position.lerp(_v, 1 - Math.exp(-2.8 * dt));
    camera.lookAt(lx, ly, lz);
    if (Math.abs(camera.fov - 54) > 0.05) { camera.fov = 54; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  }
  updateCineCamera(raw) {
    const c = this.cine, camera = this.camera, ape = this.ape;
    const t = c.t; const k = 1 - Math.exp(-(c.type === 'clear' ? 1.6 : 1.3) * raw);
    if (c.type === 'clear') {
      const f = c.focus, ang = c.angle + t * 0.2, rad = 82 - Math.min(10, t * 4), hgt = 33 + t * 3;
      _v.set(f.x + Math.sin(ang) * rad, hgt, f.z + Math.cos(ang) * rad);
      camera.position.lerp(_v, k);
      camera.lookAt(f.x, 12 + t * 2.2, f.z);
    } else {
      const f = ape.position, ang = c.angle + t * 0.07, rad = 44 + t * 5;
      _v.set(f.x + Math.sin(ang) * rad, ape.position.y + 17 + t * 4, f.z + Math.cos(ang) * rad);
      camera.position.lerp(_v, k);
      camera.lookAt(f.x, ape.position.y + 7, f.z);
    }
    camera.fov = damp(camera.fov, 53, 3, raw); camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  }

  // ================== LOOP ==================
  loop(now) {
    requestAnimationFrame(this.loop);
    const frameMs = Math.max(0.1, now - this.last);
    const raw = Math.min(0.05, Math.max(0.0001, frameMs / 1000)); this.last = now; this.now += raw; this.frame++;
    this.adaptQuality(frameMs);
    if (this.state === 'title') {
      this.time += raw;
      this.titleRoarT -= raw;
      if (this.titleRoarT <= 0) {
        if (this.ape.startRoar()) this.audio.roar();
        this.titleRoarT = 6.8;
      }
      this.ape.update(raw, _zeroInput, this.world);
      this.world.update(raw, this.time, this.ape, this.camera);
      this.effects.update(raw);
      this.updateTitleCamera(raw);
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.state === 'paused') { this.renderer.render(this.scene, this.camera); return; }
    if (this.state === 'playing') {
      let dt = raw;
      if (this.hitStop > 0) { this.hitStop -= raw; dt *= 0.1; }
      this.time += dt; this.stageTime += raw;
      this.damageInvuln = Math.max(0, this.damageInvuln - raw);

      // timers (real time)
      if (this.furyT > 0) {
        this.furyT -= raw;
        if (this.furyT <= 0) { this.furyT = 0; this.ape.fury = false; this.rage = 0; this.popupFloat('FURY FADES', _v.copy(this.ape.position).setY(this.ape.position.y + 17).clone(), 'info'); }
      }
      if (this.hqDelay > 0) { this.hqDelay -= raw; if (this.hqDelay <= 0) { this.hqDelay = 0; this.world.exposeHQ(); } }
      if (this.comboTimer > 0) { this.comboTimer -= raw; if (this.comboTimer <= 0) this.combo = 0; }

      this.updateInput();
      this.ape.update(dt, this.apeInput, this.world);
      if (this.state !== 'playing') { /* could have changed in melee? safe */ }
      if (this.state === 'playing') {
        this.actors.update(dt, this.ape, true);
        this.world.update(dt, this.time, this.ape, this.camera);
        this.effects.update(dt);
        this.postFrame(raw);
        this.updateCamera(dt);
        this.updateHud(raw);
      }
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.state === 'cinematic') {
      const dt = raw * 0.55;
      this.time += dt;
      this.cine.t += raw;
      this.ape.update(dt, _zeroInput, this.world);
      this.actors.update(dt, this.ape, false);
      this.world.update(dt, this.time, this.ape, this.camera);
      this.effects.update(dt);
      this.updateCineCamera(raw);
      this.updateHud(raw, true);
      this.renderer.render(this.scene, this.camera);
      if (this.cine.t >= this.cine.dur) { if (this.cine.type === 'clear') this.finishClear(); else this.finishGameOver(); }
      return;
    }
    // result / clear / victory / gameover: quiet living background
    this.time += raw;
    this.ape.idlePose(raw);
    this.world.update(raw, this.time, this.ape, this.camera);
    this.effects.update(raw * 0.6);
    this.renderer.render(this.scene, this.camera);
  }

  postFrame(raw) {
    // tutorial hints (touch players get button names instead of keys)
    const hints = this.isTouch ? HINT_HTML_TOUCH : HINT_HTML;
    if (this.stageIndex === 0) {
      const times = [0.7, 8.0, 16.0, 24.5, 33.5];
      if (this.hintStep < times.length && this.stageTime >= times[this.hintStep]) {
        if (this.ape.mode !== 'climb' || this.hintStep !== 1) this.setHint(hints[this.hintStep], 6.8);
        this.hintStep++;
      }
    } else if (this.hintStep === 0 && this.stageTime > 2.0) {
      this.setHint(hints[4], 6.5); this.hintStep = 1;
    }
    // audio intensity ramps as skyline falls
    if (this.audio.ctx && (this.frame & 31) === 0) {
      const destroyed = this.world.destroyedTowers();
      const exposed = this.world.hq && !this.world.hq.shieldUp && !this.world.hq.destroyed;
      this.audio.setIntensity(clamp(destroyed / 8 * 0.65 + (exposed ? 0.35 : 0) + (this.health < 35 ? 0.15 : 0), 0, 1));
    }
  }

  // ================== HUD ==================
  updateHud(raw, cinematic = false) {
    const now = this.now;
    // flash fade
    if (this.flashT > 0) { this.flashT -= raw; if (this.flashT <= 0) this.el.flash.classList.remove('on'); }
    // toast / banner / hint timers
    if (this.toastUntil && now > this.toastUntil) { this.el.toast.classList.add('hidden'); this.toastUntil = 0; }
    if (this.bannerUntil && now > this.bannerUntil) { this.el['stage-banner'].classList.add('hidden'); this.bannerUntil = 0; }
    if (this.hintUntil && now > this.hintUntil) { this.el.hint.innerHTML = ''; this.hintUntil = 0; }

    // score
    const st = fmt(this.score);
    if (st !== this._lastScoreTxt) { this.el['hud-score'].textContent = st; this._lastScoreTxt = st; }
    this.el['hud-best'].textContent = fmt(this.best);
    // health
    const hp = Math.ceil(this.health);
    const hps = String(hp);
    if (hps !== this._lastHpTxt) { this.el['hp-num'].textContent = hps; this._lastHpTxt = hps; }
    this.el['hp-fill'].style.width = `${clamp(this.health / MAX_HEALTH, 0, 1) * 100}%`;
    this.el.hpTrack.classList.toggle('low', this.health > 0 && this.health <= 30);
    this.el.vignette.classList.toggle('low', this.health > 0 && this.health <= 30 && !this.ape.fury);
    this.el.vignette.classList.toggle('fury', this.furyT > 0);
    // fury
    const fLine = this.el['fury-fill'].closest('.fury-line');
    if (this.furyT > 0) {
      this.el['fury-fill'].style.width = `${clamp(this.furyT / 10, 0, 1) * 100}%`;
      this.el['fury-txt'].textContent = `FURY ${Math.ceil(this.furyT)}s`;
      fLine.classList.add('active'); fLine.classList.remove('ready');
      this.el['fury-key'].textContent = 'Q';
    } else {
      this.el['fury-fill'].style.width = `${clamp(this.rage, 0, 100)}%`;
      const ready = this.rage >= 100;
      fLine.classList.toggle('ready', ready); fLine.classList.remove('active');
      const ft = ready ? 'READY' : `${Math.floor(this.rage)}%`;
      if (this._lastFuryTxt !== ft) { this.el['fury-txt'].textContent = ft; this._lastFuryTxt = ft; }
    }
    // combo
    const cOn = this.combo >= 2 && this.comboTimer > 0;
    this.el.combo.classList.toggle('on', cOn);
    if (cOn) {
      const mult = 1 + Math.min(this.combo, 40) * 0.05;
      const t1 = `x${mult.toFixed(1)}`, t2 = `${this.combo} HIT${this.combo === 1 ? '' : 'S'}`;
      if (t1 !== this._lastComboTxt) { this.el['combo-mult'].textContent = t1; this._lastComboTxt = t1; }
      this.el['combo-count'].textContent = t2;
      this.el['combo-bar'].style.transform = `scaleX(${clamp(this.comboTimer / COMBO_WINDOW, 0, 1)})`;
    }
    // boss bar
    const hq = this.world.hq;
    if (hq && !hq.shieldUp && !hq.destroyed && this.state !== 'title') this.updateBossBar();

    if (cinematic) { this.el.context.classList.add('hidden'); this.updateFloaters(raw); this.updateTouchLabels(); return; }

    // context prompt
    const ape = this.ape, ctx = this.el.context;
    let ctxKey = null, ctxTxt = '', ctxDanger = false;
    const grabKey = this.isTouch ? 'GRAB' : 'F';
    if (ape.mode === 'climb') { ctxKey = grabKey; ctxTxt = 'LEAP OFF'; }
    else {
      const near = this.world.nearestTower(ape.position.x, ape.position.z, 5.6);
      if (near) {
        const t = near.tower;
        if (t.isHQ && t.shieldUp) { ctxKey = '!'; ctxTxt = 'HELIX SHIELD HOLDS'; ctxDanger = true; }
        else if (ape.position.y < t.topY - 1.2 && t.topY - ape.position.y >= 3.6) { ctxKey = grabKey; ctxTxt = `CLIMB ${t.name.toUpperCase()}`; }
      }
    }
    if (ctxKey) {
      ctx.classList.remove('hidden'); ctx.classList.toggle('danger', ctxDanger);
      if (this._ctxKey !== ctxKey) { this.el['context-key'].textContent = ctxKey; this._ctxKey = ctxKey; }
      if (this._ctxTxt !== ctxTxt) { this.el['context-txt'].textContent = ctxTxt; this._ctxTxt = ctxTxt; }
    } else ctx.classList.add('hidden');

    this.updateTouchLabels();
    this.updateMarkers();
    this.updateFloaters(raw);
    if ((this.frame & 1) === 0) this.drawMinimap();
  }

  updateTouchLabels() {
    if (!this.isTouch) return;
    const a = this.ape;
    const jl = a.mode === 'climb' ? 'LEAP' : (a.mode === 'air' && !a.slamming ? 'SLAM' : 'JUMP');
    if (this._jl !== jl) { this.el['tb-jump'].textContent = jl; this.el['tb-jump'].classList.toggle('slam', jl === 'SLAM'); this._jl = jl; }
    const gl = a.mode === 'climb' ? 'LEAP' : 'GRAB';
    if (this._gl !== gl) { this.el['tb-grab'].textContent = gl; this._gl = gl; }
    this.el['tb-fury'].classList.toggle('ready', this.rage >= 100 && this.furyT <= 0);
  }

  projectToScreen(pos, out) {
    _t.copy(pos).project(this.camera);
    if (_t.z < -1 || _t.z > 1) return false;
    out.x = (_t.x * 0.5 + 0.5) * window.innerWidth; out.y = (-_t.y * 0.5 + 0.5) * window.innerHeight;
    return true;
  }
  updateMarkers() {
    const show = this.state === 'playing';
    const br = this.markers;
    if (!show) { for (const m of br) m.el.style.display = 'none'; return; }
    const ape = this.ape; const targets = [];
    const hq = this.world.hq;
    if (hq && !hq.destroyed) targets.push({ t: hq, cls: hq.shieldUp ? 'hq shield' : 'hq', label: hq.name.toUpperCase() });
    const regs = this.world.towers.filter(t => !t.isHQ && !t.destroyed)
      .map(t => ({ t, d: distToTower(t, ape.position.x, ape.position.z) }))
      .sort((a, b) => a.d - b.d).slice(0, 2);
    for (const r of regs) targets.push({ t: r.t, cls: '', label: r.t.name.toUpperCase() });
    for (let i = 0; i < br.length; i++) {
      const m = br[i], tg = targets[i];
      if (!tg) { m.el.style.display = 'none'; continue; }
      _v.set(tg.t.x, tg.t.topY + 3.2, tg.t.z);
      const p = this._screen || (this._screen = { x: 0, y: 0 });
      if (!this.projectToScreen(_v, p) || p.x < 30 || p.x > window.innerWidth - 30 || p.y < 30 || p.y > window.innerHeight - 30) { m.el.style.display = 'none'; continue; }
      m.el.style.display = 'flex';
      if (m.cls !== tg.cls) { m.el.className = 'marker ' + tg.cls; m.cls = tg.cls; }
      m.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%,-100%)`;
      if (m.labelTxt !== tg.label) { m.label.textContent = tg.label; m.labelTxt = tg.label; }
      const dist = Math.max(0, Math.round(distToTower(tg.t, ape.position.x, ape.position.z)));
      const dtxt = `${dist}m`;
      if (m.distTxt !== dtxt) { m.dist.textContent = dtxt; m.distTxt = dtxt; }
    }
  }
  updateFloaters(raw) {
    const p = this._screen || (this._screen = { x: 0, y: 0 });
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i]; f.life -= raw;
      if (f.life <= 0) { if (f.el.parentNode) f.el.parentNode.removeChild(f.el); this.floaters.splice(i, 1); continue; }
      const t = 1 - f.life / f.max;
      _v.copy(f.pos); _v.y += t * 2.8;
      if (!this.projectToScreen(_v, p)) { f.el.style.opacity = '0'; continue; }
      const sc = t < 0.12 ? 0.75 + t * 2.1 : 1;
      f.el.style.opacity = String(clamp(f.life * 3.5, 0, 1));
      f.el.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - t * 34).toFixed(1)}px) translate(-50%,-50%) scale(${sc.toFixed(2)})`;
    }
  }
  drawMinimap() {
    const ctx = this.mm, S = 176, C = 88, R = 85, k = 0.86;
    ctx.clearRect(0, 0, S, S);
    ctx.save(); ctx.beginPath(); ctx.arc(C, C, R, 0, TAU); ctx.clip();
    const grad = ctx.createRadialGradient(C, C, 10, C, C, R); grad.addColorStop(0, '#141e2c'); grad.addColorStop(1, '#080c13');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, S, S);
    // roads
    ctx.strokeStyle = 'rgba(255,255,255,.075)'; ctx.lineWidth = 5;
    for (const c of [-93, -31, 31, 93]) {
      ctx.beginPath(); ctx.moveTo(C + c * k, C - 104); ctx.lineTo(C + c * k, C + 104); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(C - 104, C + c * k); ctx.lineTo(C + 104, C + c * k); ctx.stroke();
    }
    // towers
    for (const t of this.world.towers) {
      const x = C + t.x * k, y = C + t.z * k, w = t.w * k, d = t.d * k;
      if (t.destroyed) {
        ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(x - w / 2, y - d / 2, w, d);
        ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - w / 3, y - d / 3); ctx.lineTo(x + w / 3, y + d / 3); ctx.moveTo(x + w / 3, y - d / 3); ctx.lineTo(x - w / 3, y + d / 3); ctx.stroke();
      } else if (t.isHQ) {
        if (t.shieldUp) { ctx.strokeStyle = 'rgba(55,213,232,.85)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(x, y, 13, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = t.shieldUp ? '#2a7f9c' : '#ff3fd4'; ctx.fillRect(-5.2, -5.2, 10.4, 10.4);
        ctx.strokeStyle = '#ffe1fa'; ctx.lineWidth = 1.2; ctx.strokeRect(-5.2, -5.2, 10.4, 10.4); ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(232,163,61,.88)'; ctx.fillRect(x - w / 2, y - d / 2, w, d);
        ctx.strokeStyle = 'rgba(255,231,182,.75)'; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2, y - d / 2, w, d);
      }
    }
    // pickups
    for (const p of this.actors.pickups) { ctx.fillStyle = p.type === 'health' ? '#ffd447' : '#ff7a3a'; ctx.beginPath(); ctx.arc(C + p.x * k, C + p.z * k, 2.3, 0, TAU); ctx.fill(); }
    // enemies
    for (const t of this.actors.tanks) { ctx.fillStyle = '#ff5648'; ctx.fillRect(C + t.group.position.x * k - 3, C + t.group.position.z * k - 3, 6, 6); }
    for (const c of this.actors.choppers) { ctx.fillStyle = '#ff9a5a'; ctx.beginPath(); ctx.moveTo(C + c.x * k, C + c.z * k - 4); ctx.lineTo(C + c.x * k + 3.5, C + c.z * k + 3); ctx.lineTo(C + c.x * k - 3.5, C + c.z * k + 3); ctx.closePath(); ctx.fill(); }
    for (const s of this.actors.soldiers) { if (s.state === 'active') { ctx.fillStyle = 'rgba(255,110,96,.8)'; ctx.beginPath(); ctx.arc(C + s.x * k, C + s.z * k, 1.7, 0, TAU); ctx.fill(); } }
    // ape arrow
    const ape = this.ape, ax = clamp(C + ape.position.x * k, 12, S - 12), ay = clamp(C + ape.position.z * k, 12, S - 12);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.PI - ape.facingYaw);
    ctx.fillStyle = '#fff6e2'; ctx.strokeStyle = '#241503'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, -7.5); ctx.lineTo(5.6, 5.6); ctx.lineTo(0, 2.6); ctx.lineTo(-5.6, 5.6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    // sweep
    const sweep = (this.time * 0.7) % TAU;
    const sg = ctx.createConicGradient ? ctx.createConicGradient(sweep, C, C) : null;
    if (sg) { sg.addColorStop(0, 'rgba(255,196,92,.14)'); sg.addColorStop(0.1, 'rgba(255,196,92,0)'); sg.addColorStop(1, 'rgba(255,196,92,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(C, C, R, 0, TAU); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(C, C, R - 1, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,214,.62)'; ctx.font = '800 9px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', C, 14);
  }
}

function kindDmgSlam(mult) { return 44 * mult; }
function bonusLine(bonus) { return bonus ? `  ·  CLEAR BONUS +${fmt(bonus)}` : ''; }

// ================== BOOT ==================
try {
  window.__titan = new Game();
  requestAnimationFrame(() => {
    const boot = document.getElementById('boot');
    if (boot) boot.classList.add('done');
    setTimeout(() => { if (boot && boot.parentNode) boot.parentNode.removeChild(boot); }, 700);
  });
} catch (err) {
  console.error(err);
  const msg = document.getElementById('boot-msg');
  if (msg) { msg.textContent = 'TITAN RAMPAGE could not start. WebGL may be off in this browser.'; msg.style.color = '#ffb4a4'; msg.style.letterSpacing = '.08em'; }
  window.__titanError = String(err && err.stack || err);
}

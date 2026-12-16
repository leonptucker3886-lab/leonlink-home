/* Courtney's Big Adventure — A Sun N Fun Story.
   A top-down story adventure in one file. No libraries. */
(function () {
'use strict';

/* ==========================================================================
   1. BASICS
   ========================================================================== */
const $ = s => document.querySelector(s);
const canvas = $('#game');
const ctx = canvas.getContext('2d');
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const IS_TOUCH = !!((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ((navigator.maxTouchPoints || 0) > 0 && window.innerWidth < 1024));
if (IS_TOUCH) document.body.classList.add('is-touch');

let W = 0, H = 0, DPR = 1, zoom = 1;
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  zoom = clamp(Math.min(W / 820, H / 640), 0.9, 1.45);
}

/* ==========================================================================
   2. SOUND (tiny synth, no files)
   ========================================================================== */
const SND_KEY = 'courtney_adventure_sound';
let soundOn = true;
try { soundOn = localStorage.getItem(SND_KEY) !== '0'; } catch (e) {}
let AC = null;
function ac() {
  if (!soundOn) return null;
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch (e) { return null; }
}
function tone(freq, dur, type, vol, slideTo, delay) {
  const c = ac(); if (!c) return;
  try {
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.03);
  } catch (e) {}
}
function noise(dur, vol, freq, type, delay) {
  const c = ac(); if (!c) return;
  try {
    const t = c.currentTime + (delay || 0);
    const len = Math.max(0.02, dur) * c.sampleRate;
    const buf = c.createBuffer(1, Math.ceil(len), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = freq || 900;
    const g = c.createGain(); g.gain.setValueAtTime(vol || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.02, dur));
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(t);
  } catch (e) {}
}
function sfx(name) {
  if (!soundOn) return;
  switch (name) {
    case 'click': tone(520, .06, 'triangle', .05); break;
    case 'shoot': noise(.09, .16, 800, 'highpass'); tone(150, .12, 'sawtooth', .12, 55); break;
    case 'focusShoot': noise(.06, .12, 1600, 'highpass'); tone(1100, .1, 'triangle', .06, 480); tone(190, .12, 'sawtooth', .07, 70); break;
    case 'dry': tone(320, .04, 'square', .04); break;
    case 'reload': tone(220, .05, 'square', .05); tone(300, .05, 'square', .05, 0, .11); break;
    case 'hit': tone(240, .07, 'square', .07, 120); break;
    case 'clank': tone(1050, .08, 'triangle', .08, 750); tone(1600, .12, 'triangle', .05, 1300, .02); break;
    case 'kill': tone(180, .12, 'square', .08, 90); tone(420, .16, 'triangle', .06, 780, .07); break;
    case 'pickup': tone(660, .1, 'sine', .08); tone(990, .14, 'sine', .08, 0, .08); break;
    case 'flamingo': [523, 659, 784, 1046].forEach((f, i) => tone(f, .22, 'sine', .08, 0, i * .06)); break;
    case 'hurt': tone(150, .2, 'sawtooth', .14, 65); noise(.12, .1, 400, 'lowpass'); break;
    case 'lock': noise(.06, .15, 2200, 'highpass'); [784, 988, 1318].forEach((f, i) => tone(f, .25, 'triangle', .08, 0, .05 + i * .07)); break;
    case 'focus': [392, 523, 659, 784].forEach((f, i) => tone(f, .28, 'triangle', .08, 0, i * .05)); break;
    case 'dash': noise(.16, .1, 700, 'bandpass'); break;
    case 'gate': tone(90, .5, 'sawtooth', .08, 55); noise(.35, .05, 300, 'lowpass'); break;
    case 'bossHit': tone(80, .2, 'sawtooth', .12, 45); noise(.1, .1, 600, 'lowpass'); break;
    case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, .4, 'triangle', .09, 0, i * .11)); break;
    case 'alert': tone(440, .09, 'square', .05, 660); break;
  }
}

/* ==========================================================================
   3. DOM
   ========================================================================== */
const hud = $('#hud'), objectiveEl = $('#objective'), objText = $('#objText');
const bossbar = $('#bossbar'), bossFill = $('#bossFill'), bossState = $('#bossState');
const toastEl = $('#toast'), promptEl = $('#prompt'), promptText = $('#promptText');
const dlgEl = $('#dialogue'), dlgBox = $('#dlgBox'), dlgPortrait = $('#dlgPortrait'), dlgImg = $('#dlgImg');
const dlgWho = $('#dlgWho'), dlgText = $('#dlgText');
const titleOv = $('#title'), pauseOv = $('#pauseOv'), deadOv = $('#deadOv'), endOv = $('#endOv');
const fadeEl = $('#fade'), zoneCard = $('#zoneCard');
const btnUse = $('#btnUse'), btnFocus = $('#btnFocus'), stickEl = $('#stick'), knobEl = $('#knob');
const hpFill = $('#hpFill'), hpText = $('#hpText'), ammoEl = $('#ammo'), focusFill = $('#focusFill'), focusText = $('#focusText'), focusWrap = $('#focusWrap');
const flamCount = $('#flamCount'), capCount = $('#capCount'), zoneTag = $('#zoneTag');
const sndPath = $('#sndPath');
const btnContinue = $('#btnContinue'), btnStart = $('#btnStart');

function setText(el, v) { if (el && el._v !== v) { el._v = v; el.textContent = v; } }
function setHTML(el, v) { if (el && el._h !== v) { el._h = v; el.innerHTML = v; } }

/* ==========================================================================
   4. WORLD DEFINITIONS
   ========================================================================== */
const ZONE_DEFS = [
  {
    id: 'park', name: 'Sun N Fun', tag: 'SUN N FUN', kicker: 'CHAPTER ONE', sub: 'Yard Sale Morning',
    time: 'golden', seed: 11, w: 2000, h: 1400, treeCount: 26,
    art: {
      base: '#3b573b', patch: ['#486646', '#324c34', '#547251', '#2c452f'],
      path: '#8a7f6a', pathEdge: '#4d4436', pathInner: '#9b907a',
      grass: '#6f8f4c', flower: ['#f1d27a', '#f0b3c8', '#f3ead8'], leaf: ['#7c6a3d', '#8a5a36', '#6d7c42']
    },
    paths: [{ w: 132, pts: [[230, 1140], [420, 1110], [570, 1005], [760, 880], [980, 760], [1220, 660], [1500, 590], [1750, 530], [1950, 500]] }],
    start: { x: 335, y: 1120 }, startFace: -0.5,
    spawns: { fromNext: { x: 1840, y: 505 } },
    pond: { x: 640, y: 505, rx: 160, ry: 88 },
    trailers: [
      { x: 90, y: 700, w: 250, h: 118, body: '#d8cfb8', trim: '#6f7f86', roof: '#5e6b72', doorX: .62, glow: true },
      { x: 36, y: 1186, w: 252, h: 116, body: '#d9c9a6', trim: '#7c5a41', roof: '#6f5a48', doorX: .72, glow: true },
      { x: 790, y: 198, w: 238, h: 112, body: '#cfc8b7', trim: '#586b67', roof: '#4e5e5b', doorX: .55, glow: false },
      { x: 1310, y: 236, w: 230, h: 106, body: '#dbcbb0', trim: '#7b4e3b', roof: '#6c4638', doorX: .45, glow: true },
      { x: 1568, y: 948, w: 238, h: 112, body: '#c8c0aa', trim: '#5a6077', roof: '#4e5468', doorX: .62, glow: true }
    ],
    props: [
      { type: 'table', x: 118, y: 1058, w: 98, h: 36, solid: true },
      { type: 'sign', x: 408, y: 1226, label: 'SUN N FUN', sub: 'YARD SALE · 1 ITEM LEFT', dir: 1 },
      { type: 'sign', x: 1810, y: 378, label: 'PINEY WOODS', sub: 'BUNNY MEN THIS WAY', dir: 1 }
    ],
    stringLights: [
      { pts: [[58, 1042], [205, 1016], [420, 1042]], pole: true },
      { pts: [[420, 700], [560, 664], [712, 704]], pole: true },
      { pts: [[1312, 368], [1475, 400], [1640, 372]], pole: true },
      { pts: [[1480, 1002], [1620, 962], [1770, 1004]], pole: true }
    ],
    solids: [],
    npcs: [{ id: 'leon', x: 470, y: 1042, name: 'Leon', portrait: '/img/sun-n-fun/leon.jpg', look: 'leon' }],
    flamingos: [{ id: 'z0_f0', x: 640, y: 340 }, { id: 'z0_f1', x: 1080, y: 990 }, { id: 'z0_f2', x: 1700, y: 430 }],
    enemies: [
      { id: 'z0_e0', type: 'goon', x: 830, y: 770 },
      { id: 'z0_e1', type: 'goon', x: 1120, y: 710 },
      { id: 'z0_e2', type: 'slinger', x: 1440, y: 640 },
      { id: 'z0_e3', type: 'goon', x: 1280, y: 840 }
    ],
    items: [
      { id: 'z0_i0', type: 'bandage', x: 540, y: 350 }, { id: 'z0_i1', type: 'caps', x: 470, y: 900 },
      { id: 'z0_i2', type: 'caps', x: 1280, y: 520 }, { id: 'z0_i3', type: 'bandage', x: 1760, y: 760 },
      { id: 'z0_i4', type: 'caps', x: 760, y: 1210 }
    ],
    gates: [{ id: 'z0_gate', x: 1920, y: 430, w: 44, h: 150, lock: { x: 1912, y: 505 } }],
    fence: { x: 1942, gapTop: 430, gapBot: 580 },
    exit: { x: 1912, y: 455, w: 62, h: 100, to: 1 }
  },
  {
    id: 'woods', name: 'Piney Woods', tag: 'PINEY WOODS', kicker: 'CHAPTER TWO', sub: 'The Bunny Trail',
    time: 'sunset', seed: 23, w: 2200, h: 1500, treeCount: 58,
    art: {
      base: '#324a2f', patch: ['#3d5838', '#2a4029', '#48633e', '#243a26'],
      path: '#826541', pathEdge: '#4b3a26', pathInner: '#96754d',
      grass: '#5e8244', flower: ['#f3d68c', '#e8a06a', '#f0c7c7'], leaf: ['#b5672f', '#c98a3c', '#8f4e28']
    },
    paths: [{ w: 112, pts: [[100, 1280], [300, 1235], [520, 1130], [760, 1010], [900, 930], [1090, 920], [1280, 880], [1460, 760], [1640, 620], [1800, 470], [1940, 340], [2040, 240], [2150, 215]] }],
    start: { x: 165, y: 1265 }, startFace: -0.4,
    spawns: { fromNext: { x: 2010, y: 232 } },
    creek: { x: 1087, w: 172, topTo: 840, gapTo: 994 },
    bridge: { x: 988, y: 838, w: 198, h: 158 },
    trailers: [],
    props: [
      { type: 'log', x: 330, y: 790, w: 140, h: 34, solid: true },
      { type: 'table', x: 420, y: 1344, w: 96, h: 32, solid: true },
      { type: 'stand', x: 1630, y: 150, w: 130, h: 112, solid: true },
      { type: 'sign', x: 250, y: 1382, label: 'SUN N FUN', sub: '<- BACK TO THE PARK', dir: -1 },
      { type: 'sign', x: 1848, y: 322, label: "BUNNY MAN'S FIELD", sub: 'KEEP OUT (HE MEANS IT) ->', dir: 1 }
    ],
    stringLights: [{ pts: [[436, 1300], [540, 1262], [664, 1296]], pole: true }],
    solids: [
      { t: 'r', x: 1001, y: 0, w: 172, h: 842 },
      { t: 'r', x: 1001, y: 992, w: 172, h: 508 }
    ],
    npcs: [{ id: 'marcus', x: 322, y: 1296, name: 'Marcus', portrait: '/img/sun-n-fun/marcus.jpg', look: 'marcus' }],
    flamingos: [{ id: 'z1_f0', x: 440, y: 700 }, { id: 'z1_f1', x: 1430, y: 1210 }, { id: 'z1_f2', x: 1650, y: 340 }],
    enemies: [
      { id: 'z1_e0', type: 'goon', x: 690, y: 1025 },
      { id: 'z1_e1', type: 'slinger', x: 800, y: 815 },
      { id: 'z1_e2', type: 'goon', x: 1330, y: 900 },
      { id: 'z1_e3', type: 'goon', x: 1540, y: 715 },
      { id: 'z1_e4', type: 'slinger', x: 1800, y: 430 },
      { id: 'z1_e5', type: 'brute', x: 1970, y: 338 }
    ],
    items: [
      { id: 'z1_i0', type: 'bandage', x: 650, y: 1082 }, { id: 'z1_i1', type: 'bandage', x: 1380, y: 1122 },
      { id: 'z1_i2', type: 'caps', x: 1260, y: 1010 }, { id: 'z1_i3', type: 'caps', x: 1620, y: 570 },
      { id: 'z1_i4', type: 'caps', x: 900, y: 1120 }, { id: 'z1_i5', type: 'bandage', x: 1850, y: 248 }
    ],
    gates: [{ id: 'z1_gate', x: 2100, y: 140, w: 44, h: 150, lock: { x: 2092, y: 215 } }],
    fence: { x: 2122, gapTop: 140, gapBot: 290 },
    exit: { x: 2090, y: 158, w: 66, h: 114, to: 2 },
    leftExit: { x0: 0, x1: 46, y0: 1120, y1: 1420, to: 0 }
  },
  {
    id: 'field', name: "Bunny Man's Field", tag: "BUNNY MAN'S FIELD", kicker: 'CHAPTER THREE', sub: 'The Main Event',
    time: 'night', seed: 37, w: 2000, h: 1500, treeCount: 24,
    art: {
      base: '#24352c', patch: ['#2d4335', '#1d2c25', '#354c3a', '#19271f'],
      path: '#6e5a3d', pathEdge: '#3d3121', pathInner: '#806a48',
      grass: '#4b6c46', flower: ['#f0d58a', '#e8a06a', '#d7c9e8'], leaf: ['#3a3223', '#4a3b25', '#5b4930']
    },
    paths: [{ w: 124, pts: [[100, 1330], [360, 1210], [610, 1080], [820, 880], [1000, 700], [1040, 610]] }],
    start: { x: 180, y: 1300 }, startFace: -0.55,
    spawns: { fromNext: { x: 200, y: 1290 } },
    arena: { x: 1040, y: 600, r: 340 },
    trailers: [],
    props: [
      { type: 'booth', x: 100, y: 1098, w: 120, h: 86, solid: true },
      { type: 'bleacher', x: 1460, y: 928, w: 230, h: 98, solid: true },
      { type: 'bale', x: 555, y: 610, w: 92, h: 52, solid: true },
      { type: 'bale', x: 1475, y: 492, w: 92, h: 52, solid: true },
      { type: 'bale', x: 770, y: 1190, w: 92, h: 52, solid: true },
      { type: 'stage', x: 720, y: 55, w: 640, h: 180 },
      { type: 'sign', x: 248, y: 1436, label: 'PINEY WOODS', sub: '<- BACK TO THE WOODS', dir: -1 }
    ],
    stringLights: [],
    arenaPoles: [-90, -45, 0, 45, 90, 170, 210, 245],
    solids: [{ t: 'r', x: 742, y: 84, w: 596, h: 140 }],
    npcs: [],
    flamingos: [{ id: 'z2_f0', x: 300, y: 1400 }, { id: 'z2_f1', x: 1640, y: 1150 }, { id: 'z2_f2', x: 1720, y: 330 }],
    enemies: [
      { id: 'z2_e0', type: 'goon', x: 610, y: 1090 },
      { id: 'z2_e1', type: 'slinger', x: 630, y: 860 },
      { id: 'z2_e2', type: 'goon', x: 760, y: 990 }
    ],
    items: [
      { id: 'z2_i0', type: 'bandage', x: 430, y: 1260 }, { id: 'z2_i1', type: 'bandage', x: 470, y: 1010 },
      { id: 'z2_i2', type: 'bandage', x: 1500, y: 1210 }, { id: 'z2_i3', type: 'bandage', x: 1760, y: 470 },
      { id: 'z2_i4', type: 'caps', x: 430, y: 1360 }, { id: 'z2_i5', type: 'caps', x: 860, y: 1120 },
      { id: 'z2_i6', type: 'caps', x: 1620, y: 760 }
    ],
    gates: [],
    boss: {
      id: 'z2_boss', x: 1040, y: 612, r: 30, phases: 3, hitsPerPhase: 4,
      lanterns: [{ x: 880, y: 540 }, { x: 1200, y: 540 }, { x: 1040, y: 690 }],
      addSpawns: [[840, 760], [1240, 760]]
    },
    leftExit: { x0: 0, x1: 46, y0: 1140, y1: 1480, to: 1 }
  }
];

function pathDist(paths, x, y) {
  let best = 1e9;
  for (const p of paths) {
    const pts = p.pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
      const dx = bx - ax, dy = by - ay;
      const l2 = dx * dx + dy * dy || 1;
      let t = ((x - ax) * dx + (y - ay) * dy) / l2;
      t = clamp(t, 0, 1);
      const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
      if (d < best) best = d;
    }
  }
  return best;
}
function pathHalfWidth(paths, x, y) {
  let bestD = 1e9, w = 100;
  for (const p of paths) {
    const pts = p.pts;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      let t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1);
      const d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
      if (d < bestD) { bestD = d; w = p.w; }
    }
  }
  return bestD <= w / 2 + 4 ? w : 0;
}
function blockedGround(def, x, y, m) {
  m = m || 0;
  if (def.pond) {
    const nx = (x - def.pond.x) / (def.pond.rx + 12 + m), ny = (y - def.pond.y) / (def.pond.ry + 12 + m);
    if (nx * nx + ny * ny < 1) return true;
  }
  if (def.creek) {
    if (Math.abs(x - def.creek.x) < def.creek.w / 2 + 14 + m) return true;
    if (def.bridge && x > def.bridge.x - 16 && x < def.bridge.x + def.bridge.w + 16 && y > def.bridge.y - 8 && y < def.bridge.y + def.bridge.h + 8) return true;
  }
  if (def.arena && dist(x, y, def.arena.x, def.arena.y) < def.arena.r + 22 + m) return true;
  return false;
}

function scatterTrees(def, z, count) {
  const trng = mulberry32(def.seed * 7 + 3);
  const avoid = [];
  const addC = (x, y, r) => avoid.push({ x, y, r });
  addC(def.start.x, def.start.y, 170);
  Object.keys(def.spawns || {}).forEach(k => addC(def.spawns[k].x, def.spawns[k].y, 140));
  (def.flamingos || []).forEach(f => addC(f.x, f.y, 88));
  (def.enemies || []).forEach(e => addC(e.x, e.y, 88));
  (def.items || []).forEach(it => addC(it.x, it.y, 52));
  (def.npcs || []).forEach(n => addC(n.x, n.y, 95));
  (def.props || []).forEach(p => {
    if (p.type === 'sign') addC(p.x, p.y, 52);
    else addC(p.x + p.w / 2, p.y + p.h / 2, Math.max(p.w, p.h) * 0.62 + 30);
  });
  (def.trailers || []).forEach(t => addC(t.x + t.w / 2, t.y + t.h / 2, Math.max(t.w, t.h) * 0.56 + 36));
  (def.gates || []).forEach(g => addC(g.x + g.w / 2, g.y + g.h / 2, 150));
  (def.boss ? def.boss.lanterns : []).forEach(l => addC(l.x, l.y, 65));
  if (def.boss) addC(def.boss.x, def.boss.y, 90);
  if (def.pond) addC(def.pond.x, def.pond.y, Math.max(def.pond.rx, def.pond.ry) + 62);
  if (def.arena) addC(def.arena.x, def.arena.y, def.arena.r + 100);
  const out = [];
  let tries = 0;
  while (out.length < count && tries < count * 70) {
    tries++;
    const x = 62 + trng() * (def.w - 124), y = 62 + trng() * (def.h - 124);
    const r = 25 + trng() * 13, v = trng() < 0.34 ? 'big' : 'pine';
    if (x < 235 && y > def.h - 360) continue;
    if (def.leftExit && y > def.leftExit.y0 - 50 && x < 220) continue;
    if (pathDist(def.paths, x, y) < 98) continue;
    if (def.creek && Math.abs(x - def.creek.x) < def.creek.w / 2 + 100) continue;
    if (blockedGround(def, x, y, 34)) continue;
    let bad = false;
    for (const a of avoid) { if (dist(x, y, a.x, a.y) < a.r + r * 0.4) { bad = true; break; } }
    if (bad) continue;
    for (const t of out) { if (dist(x, y, t.x, t.y) < 96) { bad = true; break; } }
    if ((def.trees || []).some(t => dist(x, y, t.x, t.y) < 80)) continue;
    if (bad) continue;
    out.push({ x, y, r, v, seed: trng() * 100 });
  }
  return out;
}

function prepareZone(def) {
  const z = Object.assign({}, def);
  z.def = def;
  const rng = mulberry32(def.seed);
  z.patches = [];
  for (let i = 0; i < 30; i++) {
    z.patches.push({
      x: rng() * def.w, y: rng() * def.h, rx: 70 + rng() * 170, ry: 40 + rng() * 110,
      c: def.art.patch[Math.floor(rng() * def.art.patch.length)], a: 0.24 + rng() * 0.28
    });
  }
  z.tufts = [];
  for (let i = 0; i < 240; i++) {
    const x = 40 + rng() * (def.w - 80), y = 40 + rng() * (def.h - 80);
    if (blockedGround(def, x, y, 4)) continue;
    if (pathDist(def.paths, x, y) < 64) continue;
    z.tufts.push({ x, y, s: 5 + rng() * 6, c: rng() < 0.5 ? def.art.grass : def.art.patch[1], f: rng() < 0.5 ? 1 : -1 });
  }
  z.flowers = [];
  for (let i = 0; i < 64; i++) {
    const x = 40 + rng() * (def.w - 80), y = 40 + rng() * (def.h - 80);
    if (blockedGround(def, x, y, 10) || pathDist(def.paths, x, y) < 68) continue;
    z.flowers.push({ x, y, c: def.art.flower[Math.floor(rng() * def.art.flower.length)], s: 2 + rng() * 2 });
  }
  z.leaves = [];
  for (let i = 0; i < 92; i++) {
    const x = 30 + rng() * (def.w - 60), y = 30 + rng() * (def.h - 60);
    if (blockedGround(def, x, y, 2)) continue;
    z.leaves.push({ x, y, r: 2 + rng() * 3.2, c: def.art.leaf[Math.floor(rng() * def.art.leaf.length)], rot: rng() * TAU });
  }
  z.fireflies = [];
  for (let i = 0; i < 24; i++) z.fireflies.push({ x: rng() * def.w, y: rng() * def.h, p: rng() * TAU, s: 0.4 + rng() * 0.6 });
  z.trees = (def.trees || []).slice().concat(scatterTrees(def, z, def.treeCount || 20));
  z.staticSolids = [];
  (def.solids || []).forEach(s => z.staticSolids.push(Object.assign({}, s)));
  (def.trailers || []).forEach(t => z.staticSolids.push({ t: 'r', x: t.x - 4, y: t.y - 4, w: t.w + 8, h: t.h + 20 }));
  (def.props || []).forEach(p => { if (p.solid) z.staticSolids.push({ t: 'r', x: p.x, y: p.y, w: p.w, h: p.h }); });
  z.trees.forEach(t => z.staticSolids.push({ t: 'c', x: t.x, y: t.y, r: t.r * 0.6 }));
  return z;
}
const ZONES = ZONE_DEFS.map(prepareZone);

/* ==========================================================================
   5. PROGRESS / SAVE
   ========================================================================== */
const SAVE_KEY = 'courtney_adventure_save_v2';
function newProgress() {
  return {
    v: 2, zone: 0, x: null, y: null, hp: 100, focus: 0, caps: 0,
    flamingos: {}, gates: {}, defeated: {}, taken: {}, talked: {},
    bossDefeated: false, completed: false, time: 0, shots: 0, hits: 0, deaths: 0
  };
}
let prog = newProgress();
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || o.v !== 2) return null;
    const base = newProgress();
    return Object.assign(base, o, {
      flamingos: o.flamingos || {}, gates: o.gates || {}, defeated: o.defeated || {},
      taken: o.taken || {}, talked: o.talked || {}
    });
  } catch (e) { return null; }
}
function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(prog)); } catch (e) {}
}
function saveGame() {
  if (!zone || !player || state === 'title' || state === 'dead') return;
  if (player.hp > 0 && (state === 'play' || state === 'pause' || state === 'dialogue' || state === 'ending')) {
    prog.x = Math.round(player.x); prog.y = Math.round(player.y); prog.hp = Math.max(1, Math.round(player.hp));
  }
  prog.zone = zoneIdx;
  writeSave();
}
function totalFlamingos() { return Object.keys(prog.flamingos).length; }
function localFlamingos(i) {
  const def = ZONE_DEFS[i];
  let n = 0;
  (def.flamingos || []).forEach(f => { if (prog.flamingos[f.id]) n++; });
  return n;
}

/* ==========================================================================
   6. RUNTIME STATE
   ========================================================================== */
const CLIP = 4, RELOAD_TIME = 1.05, FIRE_CD = 0.44, BULLET_SPEED = 1500;
const ENEMY_STATS = {
  goon: { hp: 2, r: 15, speed: 88, aggro: 410, dmg: 12 },
  slinger: { hp: 2, r: 15, speed: 72, aggro: 570, dmg: 10 },
  brute: { hp: 5, r: 22, speed: 60, aggro: 500, dmg: 18, chargeDmg: 22 },
  boss: { hp: 12, r: 30, speed: 34, aggro: 9999 }
};
let state = 'title';
let zoneIdx = 0, zone = null;
let bullets = [], jars = [], particles = [], floatTexts = [];
let cam = { x: 0, y: 0, shake: 0 };
let shakeT = 0, shakeMag = 0;
let dlg = null;
let toastTimer = 0, zoneCardTimer = 0;
let traveling = false;
let lastT = 0, now = 0;
let uiTick = 0;
let gameTime = 0;
const player = {
  x: 0, y: 0, vx: 0, vy: 0, r: 14, hp: 100, facing: 0, aim: 0, target: null,
  invuln: 0, dashT: 0, dashCd: 0, fireCd: 0, reloadT: 0, clip: CLIP, squirrel: 0, flash: 0,
  walkPhase: 0, moving: false, dead: false
};

function makeEnemy(e) {
  const st = ENEMY_STATS[e.type] || ENEMY_STATS.goon;
  return {
    id: e.id, kind: 'enemy', type: e.type, x: e.x, y: e.y, homeX: e.x, homeY: e.y,
    hp: st.hp, maxhp: st.hp, r: st.r, st, aggro: false, hurt: 0, dead: false,
    windup: 0, windCd: rnd(0.2, 1.0), throwCd: rnd(0.7, 1.5), chargeCd: rnd(1.0, 2.0),
    charging: 0, chargeDx: 0, chargeDy: 0, chargeRoll: 0, stun: 0, knockX: 0, knockY: 0,
    bob: rnd(0, 6), face: -1, strafeDir: Math.random() < 0.5 ? -1 : 1, strafeT: rnd(1, 2.5), persist: true
  };
}
function makeBoss(b) {
  return {
    id: b.id, kind: 'boss', x: b.x, y: b.y, homeX: b.x, homeY: b.y, r: b.r,
    phase: 0, phases: b.phases, hits: 0, hitsPerPhase: b.hitsPerPhase, hp: b.phases * b.hitsPerPhase, maxhp: b.phases * b.hitsPerPhase,
    shield: true, vulnerable: 0, active: false, started: false, defeated: false, invuln: 0,
    throwCd: 1.5, hurt: 0, bob: 0, knockX: 0, knockY: 0, face: -1, orbit: 0,
    lanternDefs: b.lanterns, addSpawns: b.addSpawns
  };
}

function enterZone(i, x, y) {
  zoneIdx = i; zone = ZONES[i];
  const def = ZONE_DEFS[i];
  bullets = []; jars = []; particles = []; floatTexts = [];
  zone.gates = (def.gates || []).map(g => ({
    id: g.id, x: g.x, y: g.y, w: g.w, h: g.h, open: !!prog.gates[g.id],
    anim: prog.gates[g.id] ? 1 : 0,
    lock: { x: g.lock.x, y: g.lock.y, r: 24, dead: !!prog.gates[g.id] }
  }));
  zone.flamingos = (def.flamingos || []).filter(f => !prog.flamingos[f.id]).map(f => ({
    id: f.id, kind: 'flamingo', x: f.x, y: f.y, r: 19, seed: Math.random() * 10, got: false
  }));
  zone.pickups = (def.items || []).filter(it => !prog.taken[it.id]).map(it => ({
    id: it.id, kind: 'pickup', type: it.type, x: it.x, y: it.y, r: 16, seed: Math.random() * 10
  }));
  zone.npcs = (def.npcs || []).map(n => Object.assign({ kind: 'npc', r: 17, talked: !!prog.talked[n.id] }, n));
  zone.enemies = (def.enemies || []).filter(e => !prog.defeated[e.id]).map(makeEnemy);
  zone.lanterns = [];
  zone.adds = [];
  zone.encounterStarted = false;
  zone.boss = (def.boss && !prog.bossDefeated) ? makeBoss(def.boss) : null;
  player.x = x; player.y = y; player.vx = 0; player.vy = 0; player.r = 14;
  player.hp = prog.hp > 0 ? prog.hp : 100;
  player.facing = def.startFace !== undefined ? def.startFace : -0.5;
  player.aim = player.facing; player.target = null; player.moving = false;
  player.invuln = 1.0; player.dashT = 0; player.dashCd = 0; player.dashDx = 0; player.dashDy = -1;
  player.fireCd = 0; player.reloadT = 0; player.clip = CLIP; player.squirrel = 0; player.dead = false;
  prog.zone = i; prog.x = Math.round(x); prog.y = Math.round(y); prog.hp = player.hp;
  cam.x = clamp(player.x - (W / zoom) / 2, 0, Math.max(0, def.w - W / zoom));
  cam.y = clamp(player.y - (H / zoom) / 2, 0, Math.max(0, def.h - H / zoom));
  cam.shake = 0; shakeT = 0; shakeMag = 0;
  mouse.down = false; fireHeld = false; keys = {}; touchMove.x = 0; touchMove.y = 0; releaseStick();
  refreshUI(true);
}

/* ==========================================================================
   7. DIALOGUE
   ========================================================================== */
const PORTRAITS = {
  'Courtney': '/img/sun-n-fun/courtney.jpg',
  'Leon': '/img/sun-n-fun/leon.jpg',
  'Marcus': '/img/sun-n-fun/marcus.jpg',
  'Bunny Man': '/img/sun-n-fun/bunny-man.jpg'
};
function L(who, text) { return { who, text }; }
function renderDialogue() {
  if (!dlg) return;
  const line = dlg.lines[dlg.i];
  const p = PORTRAITS[line.who];
  if (p) {
    if (dlgImg.getAttribute('src') !== p) dlgImg.src = p;
    dlgImg.alt = line.who + ' portrait';
    dlgPortrait.classList.remove('none');
  } else {
    dlgPortrait.classList.add('none');
  }
  setText(dlgWho, line.who || 'SUN N FUN');
  dlgText.textContent = line.text;
  const last = dlg.i >= dlg.lines.length - 1;
  const btn = document.querySelector('#dlgNext');
  if (btn) btn.textContent = last ? 'CLOSE' : 'CONTINUE';
}
function say(lines) {
  return new Promise(resolve => {
    dlg = { lines, i: 0, resolve };
    setState('dialogue');
    renderDialogue();
    dlgEl.classList.add('on');
  });
}
function advanceDialogue() {
  if (!dlg) return;
  if (dlg.i < dlg.lines.length - 1) {
    dlg.i++;
    renderDialogue();
    tone(520, .04, 'triangle', .025);
  } else {
    const resolve = dlg.resolve;
    dlg = null;
    dlgEl.classList.remove('on');
    setState('play');
    resolve();
  }
}

/* ==========================================================================
   8. INPUT
   ========================================================================== */
let keys = {};
let touchMove = { x: 0, y: 0 };
let fireHeld = false, stickPid = null;
let mouse = { x: 0, y: 0, down: false, active: false, last: -9999 };
const STICK_R = 42;

function updateStick(e) {
  const r = stickEl.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2);
  let dy = e.clientY - (r.top + r.height / 2);
  const len = Math.hypot(dx, dy);
  if (len > STICK_R) { dx = dx / len * STICK_R; dy = dy / len * STICK_R; }
  knobEl.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
  const nx = dx / STICK_R, ny = dy / STICK_R;
  const mag = Math.hypot(nx, ny);
  if (mag < 0.16) { touchMove.x = 0; touchMove.y = 0; }
  else { touchMove.x = nx; touchMove.y = ny; }
}
function releaseStick() {
  stickPid = null; touchMove.x = 0; touchMove.y = 0;
  if (knobEl) knobEl.style.transform = 'translate(0px,0px)';
}
stickEl.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (stickPid !== null) return;
  stickPid = e.pointerId;
  try { stickEl.setPointerCapture(e.pointerId); } catch (err) {}
  updateStick(e);
});
stickEl.addEventListener('pointermove', e => {
  if (e.pointerId !== stickPid) return;
  e.preventDefault(); updateStick(e);
});
function stickEnd(e) { if (e.pointerId === stickPid) releaseStick(); }
stickEl.addEventListener('pointerup', stickEnd);
stickEl.addEventListener('pointercancel', stickEnd);
stickEl.addEventListener('lostpointercapture', e => { if (e.pointerId === stickPid) releaseStick(); });

function bindTouchButton(el, onDown, onUp) {
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    if (onDown) onDown(e);
  });
  const up = e => { if (e.cancelable) e.preventDefault(); if (onUp) onUp(e); };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', e => e.preventDefault());
}
bindTouchButton($('#btnFire'), () => { fireHeld = true; }, () => { fireHeld = false; });
bindTouchButton($('#btnDash'), () => doDash());
bindTouchButton(btnFocus, () => tryFocus());
bindTouchButton(btnUse, () => interact());

window.addEventListener('keydown', e => {
  if (e.code === 'KeyM' && !e.repeat) { toggleSound(); return; }
  if (dlg) {
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); advanceDialogue(); }
    return;
  }
  if (state === 'play') {
    keys[e.code] = true;
    if (e.code === 'Space' || e.code === 'Tab' || e.code.indexOf('Arrow') === 0) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyE') interact();
    else if (e.code === 'KeyQ') tryFocus();
    else if (e.code === 'KeyR') startReload();
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') doDash();
    else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  } else if (state === 'pause') {
    if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { e.preventDefault(); togglePause(); }
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; mouse.last = performance.now();
  }
});
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
    if (e.button !== 0) return;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; mouse.last = performance.now();
    if (state === 'play') { mouse.down = true; e.preventDefault(); }
  }
});
window.addEventListener('pointerup', e => {
  if (e.pointerType === 'mouse' || e.pointerType === 'pen' || e.pointerType === undefined) mouse.down = false;
});
window.addEventListener('pointercancel', () => { mouse.down = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
dlgBox.addEventListener('click', e => { e.preventDefault(); advanceDialogue(); });
window.addEventListener('blur', () => {
  keys = {}; fireHeld = false; mouse.down = false; releaseStick();
  if (state === 'play') togglePause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state === 'play') togglePause();
    saveGame();
  }
});
window.addEventListener('beforeunload', saveGame);

/* ==========================================================================
   9. COLLISION HELPERS
   ========================================================================== */
function circleHitsRect(cx, cy, cr, r) {
  const nx = clamp(cx, r.x, r.x + r.w), ny = clamp(cy, r.y, r.y + r.h);
  const dx = cx - nx, dy = cy - ny;
  return dx * dx + dy * dy < cr * cr;
}
function circleHitsEllipse(cx, cy, cr, e) {
  const dx = cx - e.x, dy = cy - e.y;
  const rx = e.rx + cr * 0.82, ry = e.ry + cr * 0.82;
  return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) < 1;
}
function blockedAt(x, y, r) {
  if (!zone) return true;
  const def = ZONE_DEFS[zoneIdx];
  if (x < r + 16 || y < r + 16 || x > def.w - r - 16 || y > def.h - r - 16) return true;
  const solids = zone.staticSolids;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.t === 'r') { if (circleHitsRect(x, y, r, s)) return true; }
    else if (s.t === 'e') { if (circleHitsEllipse(x, y, r, s)) return true; }
    else { const dx = x - s.x, dy = y - s.y, rr = r + s.r; if (dx * dx + dy * dy < rr * rr) return true; }
  }
  for (let i = 0; i < zone.gates.length; i++) {
    const g = zone.gates[i];
    if (g.open) continue;
    if (x > g.x - r && x < g.x + g.w + r && y > g.y - r && y < g.y + g.h + r) return true;
  }
  return false;
}
function moveCircle(ent, dx, dy) {
  if (dx) { const nx = ent.x + dx; if (!blockedAt(nx, ent.y, ent.r)) ent.x = nx; }
  if (dy) { const ny = ent.y + dy; if (!blockedAt(ent.x, ny, ent.r)) ent.y = ny; }
}
function solidAtPoint(x, y) {
  if (!zone) return true;
  const solids = zone.staticSolids;
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.t === 'r') { if (x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return true; }
    else if (s.t === 'e') { const dx = (x - s.x) / s.rx, dy = (y - s.y) / s.ry; if (dx * dx + dy * dy < 1) return true; }
    else { const dx = x - s.x, dy = y - s.y; if (dx * dx + dy * dy < s.r * s.r) return true; }
  }
  for (let i = 0; i < zone.gates.length; i++) {
    const g = zone.gates[i];
    if (!g.open && x > g.x && x < g.x + g.w && y > g.y && y < g.y + g.h) return true;
  }
  return false;
}

/* ==========================================================================
   10. UI HELPERS
   ========================================================================== */
function setState(s) {
  state = s;
  document.body.classList.toggle('playing', s === 'play');
  if (s !== 'play' && s !== 'dialogue') { fireHeld = false; mouse.down = false; }
  refreshUI(true);
}
function setOverlay(which) {
  [titleOv, pauseOv, deadOv, endOv].forEach(o => o.classList.toggle('show', o === which));
}
function showTitle() {
  if (dlg) { dlg = null; dlgEl.classList.remove('on'); }
  setState('title');
  zone = null;
  setOverlay(titleOv);
  btnContinue.classList.toggle('hide', !loadSave());
  document.body.classList.remove('playing');
  refreshUI(true);
  titleOv.scrollTop = 0;
}
function showToast(msg, dur) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), (dur || 2.4) * 1000);
}
function showZoneCard() {
  const def = ZONE_DEFS[zoneIdx];
  setText($('#zoneKicker'), def.kicker);
  setText($('#zoneName'), def.name);
  setText($('#zoneSub'), def.sub);
  zoneCard.classList.remove('show');
  void zoneCard.offsetWidth;
  zoneCard.classList.add('show');
  clearTimeout(zoneCardTimer);
  zoneCardTimer = setTimeout(() => zoneCard.classList.remove('show'), 2800);
}
function screenShake(mag, time) {
  if (REDUCED) return;
  shakeMag = Math.max(shakeMag, mag);
  shakeT = Math.max(shakeT, time || 0.15);
}
function spawnParticles(x, y, color, n, speed, life, size, grav) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, sp = (speed || 160) * (0.35 + Math.random() * 0.65);
    particles.push({
      x: x + rnd(-4, 4), y: y + rnd(-4, 4), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: (life || 0.45) * rnd(0.65, 1.1), max: life || 0.45, c: color, r: (size || 3) * rnd(0.6, 1.15),
      grav: grav || 0
    });
  }
}
function addText(x, y, txt, color, size) {
  floatTexts.push({ x, y: y == null ? y : y, txt, c: color || '#fff3d2', size: size || 15, life: 0.95, max: 0.95 });
}

function updateHUD() {
  if (!zone) return;
  hpFill.style.width = clamp(player.hp, 0, 100).toFixed(1) + '%';
  setText(hpText, String(Math.max(0, Math.ceil(player.hp))));
  const sq = player.squirrel > 0;
  const showClip = sq ? CLIP : player.clip;
  if (ammoEl._clip !== showClip || ammoEl._sq !== sq) {
    ammoEl._clip = showClip; ammoEl._sq = sq;
    let html = '';
    for (let i = 0; i < CLIP; i++) html += '<i class="pip' + (i < showClip ? ' on' : '') + '"></i>';
    ammoEl.innerHTML = html;
  }
  ammoEl.classList.toggle('reloading', player.reloadT > 0 && !sq);
  if (sq) {
    focusFill.style.width = clamp(player.squirrel / 6 * 100, 0, 100).toFixed(1) + '%';
    setText(focusText, IS_TOUCH ? player.squirrel.toFixed(1) + 's' : 'FOCUS ' + player.squirrel.toFixed(1) + 's');
  } else {
    focusFill.style.width = clamp(prog.focus, 0, 100).toFixed(1) + '%';
    if (prog.focus >= 100) setText(focusText, IS_TOUCH ? 'READY' : 'SQUIRREL READY [Q]');
    else setText(focusText, 'FOCUS');
  }
  focusWrap.classList.toggle('ready', prog.focus >= 100 && !sq);
  focusWrap.classList.toggle('active', sq);
  btnFocus.classList.toggle('ready', prog.focus >= 100 && !sq);
  btnFocus.classList.toggle('active', sq);
  setText(flamCount, totalFlamingos() + '/9');
  setText(capCount, String(prog.caps));
}
function updateObjective() {
  if (!zone || state === 'title') { objectiveEl.classList.add('hide'); return; }
  const bossOn = !!(zone.boss && zone.boss.active && !zone.boss.defeated);
  if (bossOn) { objectiveEl.classList.add('hide'); return; }
  objectiveEl.classList.remove('hide');
  const local = localFlamingos(zoneIdx), all = totalFlamingos();
  let t = '';
  if (zoneIdx === 0) {
    const g = zone.gates[0];
    if (g && !g.open) t = local < 3 ? 'Find 3 flamingos (' + local + '/3) · Shoot the brass padlock on the east gate' : 'Shoot the brass padlock on the east gate';
    else t = local < 3 ? 'Gate open · ' + local + '/3 flamingos found here · Head east' : 'Head east through the gate to Piney Woods';
  } else if (zoneIdx === 1) {
    const g = zone.gates[0];
    if (g && !g.open) t = local < 3 ? 'Find 3 flamingos (' + local + '/3) · Shoot the padlock on the far gate' : 'Shoot the padlock on the far gate';
    else t = local < 3 ? 'Gate open · ' + local + '/3 flamingos found here · Head through' : 'Head through the gate to Bunny Man\'s field';
  } else {
    if (prog.bossDefeated) t = all < 9 ? 'Bunny Man is done · ' + all + '/9 flamingos home · Keep exploring' : 'Bunny Man is done · All 9 flamingos home';
    else t = local < 3 ? 'Find 3 flamingos (' + local + '/3) · Find Bunny Man in the field' : 'Find Bunny Man in the field';
  }
  setText(objText, t);
}
function updateBossbar() {
  const b = zone && zone.boss;
  const show = !!(b && b.active && !b.defeated && state !== 'title');
  bossbar.classList.toggle('hide', !show);
  if (!show) return;
  const total = b.phases * b.hitsPerPhase, done = b.phase * b.hitsPerPhase + b.hits;
  bossFill.style.width = clamp(done / total * 100, 0, 100) + '%';
  let s = '';
  if (b.invuln > 0) s = 'STAGGERED — EASE OFF';
  else if (b.shield) s = 'SHIELD UP — POP 3 LANTERNS';
  else s = 'OPEN FIRE — ' + Math.max(0, Math.ceil(b.vulnerable)) + 's';
  setText(bossState, s);
  bossbar.classList.toggle('open', !b.shield && b.invuln <= 0);
}
function nearestNpc(maxD) {
  if (!zone) return null;
  let best = null, bd = maxD || 86;
  for (const n of zone.npcs) {
    const d = dist(player.x, player.y, n.x, n.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
function updatePrompt() {
  if (!zone) { promptEl.classList.add('hide'); return; }
  const playing = state === 'play';
  let txt = '', canUse = false;
  if (playing) {
    const npc = nearestNpc(90);
    if (npc) { txt = 'Talk to ' + npc.name; canUse = true; }
    else {
      for (const g of zone.gates) {
        if (g.open || g.lock.dead) continue;
        if (dist(player.x, player.y, g.lock.x, g.lock.y) < 200) { txt = 'Shoot the brass padlock'; break; }
      }
    }
  }
  if (txt) { promptEl.classList.remove('hide'); setText(promptText, txt); } else promptEl.classList.add('hide');
  btnUse.classList.toggle('ready', canUse);
}
function refreshUI(force) {
  const inGame = !!zone && state !== 'title';
  hud.classList.toggle('hide', !inGame);
  if (zone) setText(zoneTag, ZONE_DEFS[zoneIdx].tag);
  updateHUD();
  updateObjective();
  updateBossbar();
  updatePrompt();
}
function updateSoundIcon() {
  $('#btnSound').classList.toggle('off', !soundOn);
  sndPath.setAttribute('d', soundOn
    ? 'M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zm-2.5-8.8v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z'
    : 'M4 9v6h4l5 4V5L8 9H4zm11.2 1.2 1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1z');
  $('#btnSound').setAttribute('aria-label', soundOn ? 'Mute sound' : 'Turn sound on');
}
function toggleSound() {
  soundOn = !soundOn;
  try { localStorage.setItem(SND_KEY, soundOn ? '1' : '0'); } catch (e) {}
  updateSoundIcon();
  if (soundOn) sfx('click');
}

/* ==========================================================================
   11. GAME FLOW
   ========================================================================== */
const INTRO = [
  L('', 'The war over Bunny Man is over. Mostly.'),
  L('', 'Sun N Fun is quiet again. Courtney is minding her own business at her yard sale. One item left on the table: a taser a man traded her for a chair. Do not ask.'),
  L('Bunny Boy', 'Boss says the war ain\'t over! Boss says bring the lady with the rifle!'),
  L('Courtney', 'Those are my flamingos. The one in the middle has my car keys.'),
  L('Courtney', 'Okay. Let\'s go get my birds.')
];
const BOSS_INTRO = [
  L('Bunny Man', 'Courtney. You brought a rifle to a yard sale.'),
  L('Courtney', 'You brought my flamingos to a field.'),
  L('Bunny Man', 'Fair. The war over me is finished. The war over your lawn birds is just starting.'),
  L('Courtney', 'They are not lawn birds. They are investments.'),
  L('Bunny Man', 'Then pop my lanterns, hot shot. Three of them. My shield stays up until you do.'),
  L('Courtney', 'Fine. I have four bullets and a bad attitude.')
];
function controlHint() {
  return IS_TOUCH
    ? 'Left stick moves. FIRE shoots. USE talks. Find 3 flamingos and shoot the padlock on the east gate.'
    : 'WASD moves. Mouse aims, click shoots. E talks. Find 3 flamingos and shoot the padlock on the east gate.';
}
function blurActive() { try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {} }

async function startNewGame() {
  if (traveling) return;
  sfx('click'); blurActive();
  prog = newProgress();
  dlg = null; dlgEl.classList.remove('on');
  hideOverlays();
  setState('play');
  enterZone(0, ZONE_DEFS[0].start.x, ZONE_DEFS[0].start.y);
  saveTick = 0;
  await say(INTRO);
  if (zoneIdx !== 0) return;
  saveGame(); refreshUI(true);
  showToast(controlHint(), 5);
}
function hideOverlays() { [titleOv, pauseOv, deadOv, endOv].forEach(o => o.classList.remove('show')); }
function continueGame() {
  const sv = loadSave();
  if (!sv) { startNewGame(); return; }
  sfx('click'); blurActive();
  prog = sv;
  const zi = clamp(Number(prog.zone) || 0, 0, ZONE_DEFS.length - 1);
  const def = ZONE_DEFS[zi];
  let sx = (typeof prog.x === 'number') ? prog.x : def.start.x;
  let sy = (typeof prog.y === 'number') ? prog.y : def.start.y;
  if (zi === 2 && !prog.bossDefeated) { /* allow saved arena position, trigger will re-fire */ }
  dlg = null; dlgEl.classList.remove('on');
  hideOverlays();
  setState('play');
  enterZone(zi, sx, sy);
  if (blockedAt(player.x, player.y, player.r)) { player.x = def.start.x; player.y = def.start.y; }
  saveTick = 0;
  refreshUI(true);
  showZoneCard();
  showToast('Welcome back, Courtney.', 2.2);
  saveGame();
}
function quitToTitle() {
  if (state === 'play' || state === 'pause' || state === 'dialogue') saveGame();
  hideOverlays();
  showTitle();
  sfx('click');
}
function togglePause() {
  if (state === 'play') {
    keys = {}; mouse.down = false; fireHeld = false; releaseStick();
    hideOverlays();
    setState('pause');
    setOverlay(pauseOv);
    setText($('#pauseSub'), ZONE_DEFS[zoneIdx].name + ' can wait. The flamingos cannot.');
    saveGame(); sfx('click'); blurActive();
  } else if (state === 'pause') {
    hideOverlays();
    setState('play');
    sfx('click'); blurActive();
  }
}
function restartZone() {
  const def = ZONE_DEFS[zoneIdx];
  hideOverlays();
  prog.hp = 100; player.hp = 100;
  dlg = null; dlgEl.classList.remove('on');
  setState('play');
  enterZone(zoneIdx, def.start.x, def.start.y);
  saveTick = 0;
  showToast('Chapter restarted.', 2.2);
  refreshUI(true); saveGame(); blurActive();
}
async function travel(tx, spawn) {
  if (traveling) return;
  traveling = true;
  setState('travel');
  keys = {}; mouse.down = false; fireHeld = false; releaseStick();
  fadeEl.classList.add('on');
  sfx('gate');
  await wait(430);
  const hpKeep = clamp(player.hp, 1, 100);
  enterZone(tx, spawn.x, spawn.y);
  player.hp = hpKeep; prog.hp = Math.round(hpKeep);
  saveTick = 0;
  saveGame();
  refreshUI(true);
  await wait(160);
  fadeEl.classList.remove('on');
  showZoneCard();
  traveling = false;
  setState('play');
  if (tx === 2) showToast('Bunny Man is somewhere in this field. Watch the lanterns.', 3.2);
  else if (tx === 1) showToast('The bridge is east. So is the big one with the trash lid.', 3);
  refreshUI(true);
}
function chooseSpawn(to, fromIdx) {
  const def = ZONE_DEFS[to];
  if (fromIdx > to) return def.spawns && def.spawns.fromNext ? def.spawns.fromNext : def.start;
  return def.spawns && def.spawns.fromPrev ? def.spawns.fromPrev : def.start;
}

function onPlayerDown() {
  player.dead = true;
  prog.deaths++;
  hideOverlays();
  setState('dead');
  setOverlay(deadOv);
  sfx('hurt'); screenShake(10, 0.35);
  const def = ZONE_DEFS[zoneIdx];
  prog.hp = 100; prog.x = def.start.x; prog.y = def.start.y; prog.zone = zoneIdx;
  writeSave();
  blurActive();
}
function revive() {
  hideOverlays();
  const def = ZONE_DEFS[zoneIdx];
  player.dead = false; prog.hp = 100; player.hp = 100;
  dlg = null; dlgEl.classList.remove('on');
  setState('play');
  enterZone(zoneIdx, def.start.x, def.start.y);
  saveTick = 0;
  showToast('Back on your feet. The flamingos are still out there.', 2.6);
  refreshUI(true); saveGame(); blurActive();
}

/* ==========================================================================
   12. INTERACTION / DIALOGUE WRITERS
   ========================================================================== */
function leonLines() {
  const g = zone.gates[0];
  if (!prog.talked.z0_leon) return [
    L('Leon', 'Courtney. The war is over and the Bunny Men are still stealing lawn ornaments. I would call that a peace dividend.'),
    L('Courtney', 'They took nine flamingos, Leon. Nine.'),
    L('Leon', 'I saw three go through the park. The rest went east, through the pines, to the field. Take Grandpa\'s .30-06. Four in the clip. Make them count.'),
    L('Leon', 'And Courtney? The east gate is padlocked. Shoot the brass lock. It is the only thing in this county that respects a rifle.')
  ];
  if (g && !g.open) return [L('Leon', 'East gate is still locked. Brass padlock. Big and shiny. You cannot miss it, and I have seen you shoot.')];
  return [L('Leon', 'Pines are east. The Bunny Men went that way. So did your flamingos. Mind the big one by the far gate.')];
}
function marcusLines() {
  const g = zone.gates[0];
  if (!prog.talked.z1_marcus) return [
    L('Marcus', 'Courtney. I heard you were out here collecting pink birds.'),
    L('Courtney', 'Collecting. Not negotiating.'),
    L('Marcus', 'Bridge is east. Big fella with a trash lid guards the far gate. He is slow. You are not.'),
    L('Courtney', 'That is the nicest thing anybody has said to me today.'),
    L('Marcus', 'If you see the Bunny Man, aim for his lanterns. He hates that.')
  ];
  if (g && !g.open) return [L('Marcus', 'Big fella is still up by the gate. Dash when he charges. Pop that padlock and keep moving.')];
  return [L('Marcus', 'Gate is open. His field is just past it. Watch the lanterns. And Courtney? Bring back all nine. I want to see the yard sale.')];
}
async function talkTo(npc) {
  if (state !== 'play') return;
  const lines = npc.id === 'leon' ? leonLines() : marcusLines();
  prog.talked[npc.id] = true; npc.talked = true;
  await say(lines);
  saveGame(); refreshUI(true);
}
function interact() {
  if (state !== 'play' || !zone) return;
  const npc = nearestNpc(92);
  if (npc) talkTo(npc);
}

/* ==========================================================================
   13. COMBAT
   ========================================================================== */
function angularDiff(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
function mouseWorld() { return { x: cam.x + mouse.x / zoom, y: cam.y + mouse.y / zoom }; }
function buildTargets() {
  const out = [];
  const sq = player.squirrel > 0;
  for (const g of zone.gates) {
    if (!g.open && !g.lock.dead) out.push({ ref: g.lock, x: g.lock.x, y: g.lock.y, r: 22, weight: 0.86, kind: 'lock' });
  }
  for (const e of zone.enemies) {
    if (e.dead) continue;
    out.push({ ref: e, x: e.x, y: e.y - 6, r: e.r + 9, weight: e.type === 'brute' ? 0.95 : 1, kind: 'enemy' });
  }
  const b = zone.boss;
  if (b && b.active && !b.defeated) {
    for (const l of zone.lanterns) {
      if (l.lit) out.push({ ref: l, x: l.x, y: l.y, r: 19, weight: 0.68, kind: 'lantern' });
    }
    if ((!b.shield || sq) && b.invuln <= 0) {
      out.push({ ref: b, x: b.x, y: b.y - 10, r: b.r + 12, weight: (b.shield && sq) ? 0.9 : 0.95, kind: 'boss' });
    }
  }
  return out;
}
function computeAim() {
  const targets = buildTargets();
  let target = null, aim = player.facing;
  if (mouse.active && !IS_TOUCH) {
    const mw = mouseWorld();
    const ma = Math.atan2(mw.y - (player.y - 6), mw.x - player.x);
    let bestScore = 1e9;
    for (const t of targets) {
      const d = dist(player.x, player.y - 6, t.x, t.y);
      if (d > 780) continue;
      const a = Math.atan2(t.y - (player.y - 6), t.x - player.x);
      const diff = Math.abs(angularDiff(a, ma));
      if (diff > 0.34) continue;
      const score = d + diff * 600;
      if (score < bestScore) { bestScore = score; target = t; }
    }
    aim = target ? Math.atan2(target.y - (player.y - 6), target.x - player.x) : ma;
  } else {
    let bestScore = 1e9;
    for (const t of targets) {
      const d = dist(player.x, player.y - 6, t.x, t.y);
      if (d > 760) continue;
      const score = d * t.weight + (t.kind === 'lantern' && zone.boss && zone.boss.shield ? 0 : 0);
      if (score < bestScore) { bestScore = score; target = t; }
    }
    if (target) aim = Math.atan2(target.y - (player.y - 6), target.x - player.x);
  }
  player.target = target;
  player.aim = aim;
}
function addFocus(n) {
  if (player.squirrel > 0) return;
  const before = prog.focus;
  prog.focus = clamp(prog.focus + n, 0, 100);
  if (before < 100 && prog.focus >= 100) {
    sfx('alert');
    showToast('Squirrel Shot ready. ' + (IS_TOUCH ? 'Tap SQUIRREL.' : 'Press Q.'), 2.2);
  }
}
function tryFocus() {
  if (state !== 'play' || !zone) return;
  if (player.squirrel > 0 || prog.focus < 100) return;
  player.squirrel = 6;
  prog.focus = 0;
  player.reloadT = 0; player.clip = CLIP;
  sfx('focus'); screenShake(4, 0.2);
  spawnParticles(player.x, player.y - 8, '#ffd071', 24, 260, 0.6, 3.5);
  addText(player.x, player.y - 40, 'SQUIRREL SHOT', '#ffe6ad', 18);
  showToast('Squirrel Shot. Six seconds of pure focus.', 2.2);
  refreshUI(true);
}
function startReload() {
  if (state !== 'play') return;
  if (player.squirrel > 0 || player.reloadT > 0 || player.clip >= CLIP) return;
  player.reloadT = RELOAD_TIME;
  sfx('reload');
}
function doDash() {
  if (state !== 'play' || player.dashCd > 0) return;
  let ix = 0, iy = 0;
  if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
  if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
  ix += touchMove.x; iy += touchMove.y;
  if (Math.abs(ix) + Math.abs(iy) < 0.1) { ix = Math.cos(player.facing); iy = Math.sin(player.facing); }
  const len = Math.hypot(ix, iy) || 1;
  player.dashDx = ix / len; player.dashDy = iy / len;
  player.dashT = 0.17; player.dashCd = 1.2;
  player.invuln = Math.max(player.invuln, 0.34);
  sfx('dash');
  spawnParticles(player.x, player.y + 4, 'rgba(232,222,200,.75)', 7, 110, 0.35, 3);
}
function attemptFire() {
  if (state !== 'play' || !zone) return;
  if (player.fireCd > 0 || player.reloadT > 0) return;
  const sq = player.squirrel > 0;
  if (!sq && player.clip <= 0) { startReload(); return; }
  computeAim();
  const t = player.target;
  const ox = player.x + Math.cos(player.aim) * 16, oy = player.y - 6 + Math.sin(player.aim) * 16;
  let tx = player.x + Math.cos(player.aim) * 760, ty = player.y - 6 + Math.sin(player.aim) * 760;
  if (t) {
    tx = t.x; ty = t.y;
    if (t.kind === 'enemy') {
      const tt = dist(ox, oy, tx, ty) / BULLET_SPEED;
      tx += (t.ref.vx || 0) * tt * 0.7; ty += (t.ref.vy || 0) * tt * 0.7;
    } else if (t.kind === 'boss') {
      const tt = dist(ox, oy, tx, ty) / BULLET_SPEED;
      tx += (t.ref.knockX || 0) * tt * 0.1; ty += (t.ref.knockY || 0) * tt * 0.1;
    }
  }
  const ang = Math.atan2(ty - oy, tx - ox);
  player.aim = ang;
  prog.shots++;
  if (!sq) {
    player.clip--;
    if (player.clip <= 0) player.reloadT = RELOAD_TIME;
  }
  player.fireCd = sq ? 0.19 : FIRE_CD;
  player.flash = 0.09;
  bullets.push({
    x: ox, y: oy, vx: Math.cos(ang) * BULLET_SPEED, vy: Math.sin(ang) * BULLET_SPEED,
    life: 0.56, r: 5, sq, dmg: sq ? 2 : 1, dead: false
  });
  spawnParticles(ox, oy, sq ? '#ffe39a' : '#ffe7c2', 4, 150, 0.16, 2.4);
  sfx(sq ? 'focusShoot' : 'shoot');
  if (!REDUCED) screenShake(sq ? 1.8 : 2.6, 0.07);
}
function damagePlayer(amount, sx, sy) {
  if (state !== 'play' || player.dead || player.invuln > 0 || player.dashT > 0) return;
  player.hp = Math.max(0, player.hp - amount);
  player.invuln = 0.9;
  if (sx !== undefined) {
    const a = Math.atan2(player.y - sy, player.x - sx);
    const nx = player.x + Math.cos(a) * 20, ny = player.y + Math.sin(a) * 20;
    if (!blockedAt(nx, player.y, player.r)) player.x = nx;
    if (!blockedAt(player.x, ny, player.r)) player.y = ny;
  }
  spawnParticles(player.x, player.y - 10, '#ff9a7e', 12, 190, 0.45, 3);
  addText(player.x, player.y - 30, '-' + amount, '#ffad9b', 17);
  screenShake(8, 0.24); sfx('hurt');
  refreshUI(true);
  if (player.hp <= 0) onPlayerDown();
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  if (e.persist !== false) prog.defeated[e.id] = true;
  const caps = e.type === 'brute' ? 3 : 1;
  prog.caps += caps;
  spawnParticles(e.x, e.y - 14, '#fff1cf', 14, 220, 0.55, 3.2);
  spawnParticles(e.x, e.y - 16, e.type === 'brute' ? '#8fb07a' : '#d8d2c4', 8, 160, 0.5, 3);
  addText(e.x, e.y - 34, '+' + caps + (caps > 1 ? ' CAPS' : ' CAP'), '#ffd071', 14);
  if (e.type === 'brute' && player.hp < 100) {
    const heal = Math.min(20, 100 - player.hp); player.hp += heal; prog.hp = Math.round(player.hp);
    addText(e.x, e.y - 54, '+' + heal + ' GRIT', '#a8e6a1', 14);
  }
  addFocus(12); sfx('kill'); screenShake(e.type === 'brute' ? 7 : 4, 0.16);
  refreshUI(true);
}
function hitEnemy(e, b) {
  if (e.dead) return;
  prog.hits++;
  e.hp -= b.dmg; e.hurt = 0.16; e.aggro = true;
  const a = Math.atan2(b.vy, b.vx);
  const k = e.type === 'brute' ? 55 : 190;
  e.knockX += Math.cos(a) * k; e.knockY += Math.sin(a) * k;
  spawnParticles(b.x, b.y, '#ffe5b0', 5, 140, 0.32, 2.6);
  addText(e.x + rnd(-5, 5), e.y - 30, String(b.dmg), b.sq ? '#ffe08a' : '#ffe9b8', b.sq ? 18 : 15);
  addFocus(7); sfx('hit'); screenShake(2.2, 0.08);
  if (e.hp <= 0) killEnemy(e);
}
function popLock(g, b) {
  if (g.lock.dead) return;
  prog.hits++;
  g.lock.dead = true; g.open = true; prog.gates[g.id] = true; g.anim = 0.001;
  spawnParticles(g.lock.x, g.lock.y, '#ffd071', 20, 250, 0.65, 3.6);
  spawnParticles(g.lock.x, g.lock.y, '#fff5dd', 10, 170, 0.45, 2.6);
  addText(g.lock.x, g.lock.y - 26, 'UNLOCKED', '#ffd071', 18);
  addFocus(15); sfx('lock'); screenShake(4, 0.2);
  showToast('Padlock popped. The gate is open.', 2.3);
  if (ZONE_DEFS[zoneIdx].exit) saveGame();
  refreshUI(true);
}
function collectFlamingo(f) {
  if (f.got) return;
  f.got = true; prog.flamingos[f.id] = true;
  spawnParticles(f.x, f.y - 20, '#ff7ab5', 24, 230, 0.7, 4);
  spawnParticles(f.x, f.y - 20, '#ffe6f0', 12, 150, 0.55, 3);
  addText(f.x, f.y - 42, '+1 FLAMINGO', '#ff9cc9', 18);
  sfx('flamingo'); addFocus(8);
  zone.flamingos = zone.flamingos.filter(x => x !== f);
  const all = totalFlamingos();
  if (all >= 9) showToast('Nine for nine. Every flamingo is accounted for.', 2.8);
  else showToast('Flamingo rescued. ' + all + ' of 9 home.', 2.2);
  saveGame(); refreshUI(true);
}
function collectPickup(it) {
  if (it.type === 'bandage') {
    if (player.hp >= 100) return;
    const before = player.hp; player.hp = Math.min(100, player.hp + 35);
    addText(player.x, player.y - 34, '+' + Math.round(player.hp - before) + ' GRIT', '#a8e6a1', 15);
  } else {
    prog.caps += 1;
    addText(player.x, player.y - 34, '+1 CAP', '#ffd071', 15);
  }
  prog.taken[it.id] = true;
  zone.pickups = zone.pickups.filter(x => x !== it);
  spawnParticles(it.x, it.y - 10, it.type === 'bandage' ? '#d8f0cf' : '#ffd071', 9, 150, 0.45, 2.6);
  sfx('pickup');
  saveGame(); refreshUI(true);
}

function spawnJar(x, y, angle, speed, dmg, fromBoss) {
  jars.push({
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 9,
    life: 4.2, spin: rnd(0, 6), dmg: dmg || 10, fromBoss: !!fromBoss, dead: false
  });
}
function relightLanterns() {
  if (!zone || !zone.boss) return;
  zone.lanterns = zone.boss.lanternDefs.map((l, i) => ({
    kind: 'lantern', id: 'lantern' + i, x: l.x, y: l.y, r: 17, lit: true, glow: Math.random() * 6
  }));
}
function popLantern(l, b) {
  if (!l.lit) return;
  l.lit = false; prog.hits++;
  spawnParticles(l.x, l.y, '#ffe093', 20, 250, 0.65, 3.6);
  spawnParticles(l.x, l.y, '#ffb347', 10, 170, 0.5, 2.8);
  addText(l.x, l.y - 26, 'POP!', '#ffe093', 19);
  addFocus(14); sfx('clank'); screenShake(3.5, 0.16);
  const boss = zone.boss;
  const lit = zone.lanterns.filter(x => x.lit).length;
  if (boss && lit === 0 && boss.shield) {
    boss.shield = false; boss.vulnerable = 6.8;
    showToast('Shield down. Hit the Bunny Man!', 2.3);
    sfx('alert'); addText(boss.x, boss.y - 52, 'NOW!', '#ffe9b8', 24); screenShake(6, 0.25);
  }
  refreshUI(true);
}
function bossNextPhase(b) {
  b.hits = 0;
  if (b.phase >= b.phases - 1) { defeatBoss(b); return; }
  b.phase++;
  b.shield = true; b.vulnerable = 0; b.invuln = 1.1;
  relightLanterns();
  for (let i = 0; i < 2; i++) {
    const sp = b.addSpawns[i] || [b.homeX - 200 + i * 400, b.homeY + 150];
    const add = makeEnemy({ id: 'add_' + b.phase + '_' + i + '_' + Math.random().toString(36).slice(2, 7), type: i === 1 ? 'slinger' : 'goon', x: sp[0], y: sp[1] });
    add.persist = false; add.aggro = true;
    zone.enemies.push(add);
  }
  addText(b.x, b.y - 56, 'PHASE ' + (b.phase + 1) + '/3', '#ffe9b8', 20);
  showToast('Bunny Man is rattled. He calls for backup!', 2.6);
  sfx('alert'); screenShake(7, 0.3);
  refreshUI(true);
}
function damageBoss(b, bl) {
  if (b.invuln > 0 || b.defeated) return;
  if (b.shield && !bl.sq) return;
  prog.hits++;
  b.hits += bl.dmg; b.hurt = 0.16;
  const a = Math.atan2(bl.vy, bl.vx);
  b.knockX += Math.cos(a) * 55; b.knockY += Math.sin(a) * 30;
  spawnParticles(bl.x, bl.y, '#ffe5b0', 8, 190, 0.4, 3.2);
  addText(b.x + rnd(-8, 8), b.y - 54, String(bl.dmg), bl.sq ? '#ffe08a' : '#ffe9b8', 21);
  addFocus(6); sfx('bossHit'); screenShake(4.5, 0.18);
  if (b.hits >= b.hitsPerPhase) bossNextPhase(b);
  refreshUI(true);
}
function defeatBoss(b) {
  if (b.defeated) return;
  b.defeated = true; b.active = false; b.shield = false; b.vulnerable = 0;
  prog.bossDefeated = true;
  zone.lanterns = []; jars = [];
  zone.enemies.forEach(e => { if (e.persist === false) e.dead = true; });
  spawnParticles(b.x, b.y - 20, '#ffd071', 42, 340, 0.95, 4.2);
  spawnParticles(b.x, b.y - 20, '#ff8fb8', 18, 240, 0.8, 3.4);
  addText(b.x, b.y - 58, 'OUT OF TRICKS', '#ffe9b8', 22);
  sfx('win'); screenShake(8, 0.35);
  refreshUI(true);
  saveGame();
  runBossOutro(b);
}
async function runBossOutro(b) {
  await wait(500);
  if (state !== 'play') return;
  const lines = [
    L('Bunny Man', 'Okay. Okay! Uncle. The war is over. It was over before this started. I just wanted the flamingos.'),
    L('Courtney', 'Why?'),
    L('Bunny Man', 'They make the field look like somebody lives here.'),
    L('Courtney', 'You need a hobby.'),
    L('Bunny Man', 'I have a yard sale.'),
    L('Courtney', 'You have a field.'),
    L('', 'The Bunny Men lower their lanterns. Somewhere in the trailer park, Leon puts the coffee on.')
  ];
  await say(lines);
  finishGame();
}

/* ==========================================================================
   14. UPDATE
   ========================================================================== */
function updateCamera(dt) {
  if (!zone) return;
  const def = ZONE_DEFS[zoneIdx];
  const vw = W / zoom, vh = H / zoom;
  let fx = player.x, fy = player.y - 8;
  const bz = zone.boss;
  if (bz && bz.started && !bz.defeated && def.arena) {
    // Frame the arena during the fight so Bunny Man never hides behind the boss bar.
    fx += (def.arena.x - fx) * .6; fy += ((def.arena.y - 70) - fy) * .6;
  }
  let tx = vw >= def.w ? (def.w - vw) / 2 : clamp(fx - vw / 2, 0, def.w - vw);
  let ty = vh >= def.h ? (def.h - vh) / 2 : clamp(fy - vh / 2, 0, def.h - vh);
  const k = Math.min(1, dt * 6.5);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  if (shakeT > 0) {
    shakeT -= dt;
    const f = clamp(shakeT / 0.18, 0, 1);
    cam.shake = shakeMag * f;
    if (shakeT <= 0) { cam.shake = 0; shakeMag = 0; }
  } else cam.shake = 0;
}
function checkZoneExits() {
  const def = ZONE_DEFS[zoneIdx];
  if (def.exit) {
    const g = zone.gates[0];
    if (g && g.open && player.x >= def.exit.x && player.x <= def.exit.x + def.exit.w + 45 && player.y >= def.exit.y && player.y <= def.exit.y + def.exit.h) {
      travel(def.exit.to, chooseSpawn(def.exit.to, zoneIdx));
      return true;
    }
  }
  if (def.leftExit) {
    const e = def.leftExit;
    if (player.x <= e.x1 && player.y >= e.y0 && player.y <= e.y1) {
      travel(e.to, chooseSpawn(e.to, zoneIdx));
      return true;
    }
  }
  return false;
}
function updatePlayer(dt) {
  player.fireCd = Math.max(0, player.fireCd - dt);
  player.flash = Math.max(0, player.flash - dt);
  player.dashCd = Math.max(0, player.dashCd - dt);
  player.invuln = Math.max(0, player.invuln - dt);
  if (player.reloadT > 0) {
    player.reloadT -= dt;
    if (player.reloadT <= 0) { player.reloadT = 0; player.clip = CLIP; tone(360, .05, 'square', .04); }
  }
  if (player.squirrel > 0) {
    player.squirrel -= dt;
    if (player.squirrel <= 0) {
      player.squirrel = 0; player.clip = CLIP;
      showToast('Squirrel Shot spent.', 1.7);
    }
  }
  let ix = 0, iy = 0;
  if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
  if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
  ix += touchMove.x; iy += touchMove.y;
  const ilen = Math.hypot(ix, iy);
  if (ilen > 1) { ix /= ilen; iy /= ilen; }
  const moving = Math.abs(ix) + Math.abs(iy) > 0.08;
  if (player.dashT > 0) {
    player.dashT -= dt;
    moveCircle(player, player.dashDx * 640 * dt, player.dashDy * 640 * dt);
    if (Math.random() < 0.6) spawnParticles(player.x, player.y + 6, 'rgba(230,218,190,.55)', 1, 35, 0.25, 2.5);
    if (player.dashT <= 0) { player.dashT = 0; }
    player.moving = false;
  } else {
    const sp = 206;
    moveCircle(player, ix * sp * dt, iy * sp * dt);
    player.moving = moving;
    if (moving) {
      player.facing = Math.atan2(iy, ix);
      player.walkPhase += dt * 11;
    }
  }
  if (state !== 'play') return;
  computeAim();
  if (keys['Space'] || fireHeld || mouse.down) attemptFire();
  if (state !== 'play') return;
  for (const f of zone.flamingos) {
    if (!f.got && dist(player.x, player.y, f.x, f.y) < 34) { collectFlamingo(f); break; }
  }
  for (const it of zone.pickups) {
    if (dist(player.x, player.y, it.x, it.y) < 30) { collectPickup(it); break; }
  }
  const def = ZONE_DEFS[zoneIdx];
  if (zone.boss && !zone.boss.started && !prog.bossDefeated && dist(player.x, player.y, zone.boss.homeX, zone.boss.homeY) < 380) {
    zone.boss.started = true;
    startBossEncounter();
    return;
  }
  if (checkZoneExits()) return;
  updateCamera(dt);
}
async function startBossEncounter() {
  if (zone.encounterStarted || !zone.boss || prog.bossDefeated) return;
  zone.encounterStarted = true;
  const b = zone.boss;
  const prevState = state;
  setState('play');
  await say(BOSS_INTRO);
  if (zoneIdx !== 2 || zone.boss !== b || b.defeated) return;
  b.started = true; b.active = true; b.shield = true; b.vulnerable = 0; b.invuln = 0;
  b.throwCd = 1.8; b.phase = 0; b.hits = 0; b.orbit = 0;
  relightLanterns();
  refreshUI(true);
  showToast('Pop the three lanterns to drop his shield.', 3.2);
  sfx('alert');
}
function updateEnemies(dt) {
  const list = zone.enemies;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.dead) continue;
    e.hurt = Math.max(0, e.hurt - dt);
    e.bob += dt * 4;
    const prevX = e.x, prevY = e.y;
    const dx = player.x - e.x, dy = player.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (!e.aggro && d < e.st.aggro) {
      e.aggro = true;
      addText(e.x, e.y - 38, '!', '#ffb45c', 22);
      if (e.type === 'brute' || i === 0) tone(440, .09, 'square', .04, 620);
    }
    if (e.aggro && d > 950) e.aggro = false;
    if (e.aggro && !player.dead) {
      const ux = dx / d, uy = dy / d;
      if (e.type === 'goon') {
        if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            if (d < 68 && player.invuln <= 0 && player.dashT <= 0) damagePlayer(e.st.dmg, e.x, e.y);
            spawnParticles(e.x + ux * 22, e.y - 10 + uy * 22, '#fff0cf', 5, 90, 0.25, 2.3);
            e.windCd = 1.05;
          }
        } else {
          e.windCd -= dt;
          if (d > 46) moveCircle(e, ux * e.st.speed * dt, uy * e.st.speed * dt);
          if (d < 60 && e.windCd <= 0) e.windup = 0.42;
        }
      } else if (e.type === 'slinger') {
        e.strafeT -= dt;
        if (e.strafeT <= 0) { e.strafeDir *= -1; e.strafeT = rnd(1.2, 2.2); }
        if (d < 170) moveCircle(e, -ux * e.st.speed * dt, -uy * e.st.speed * dt);
        else if (d > 300) moveCircle(e, ux * e.st.speed * dt, uy * e.st.speed * dt);
        else moveCircle(e, (-uy * e.strafeDir * e.st.speed * 0.62 + ux * 14) * dt, (ux * e.strafeDir * e.st.speed * 0.62 + uy * 14) * dt);
        e.throwCd -= dt;
        if (e.throwCd <= 0 && d < 620) {
          const a = Math.atan2(player.y - 8 - (e.y - 12), player.x - e.x);
          spawnJar(e.x + Math.cos(a) * 16, e.y - 12 + Math.sin(a) * 16, a + rnd(-0.05, 0.05), 248, e.st.dmg, false);
          e.throwCd = rnd(1.8, 2.4);
          tone(360, .12, 'triangle', .04, 200);
        }
      } else if (e.type === 'brute') {
        if (e.stun > 0) {
          e.stun -= dt;
        } else if (e.charging > 0) {
          e.charging -= dt;
          moveCircle(e, e.chargeDx * 440 * dt, e.chargeDy * 440 * dt);
          if (Math.random() < 0.5) spawnParticles(e.x, e.y + 10, 'rgba(222,204,166,.6)', 1, 45, 0.3, 2.4);
          let bonk = false;
          if (d < e.r + player.r + 8 && player.invuln <= 0 && player.dashT <= 0) {
            damagePlayer(e.st.chargeDmg, e.x - e.chargeDx * 24, e.y - e.chargeDy * 24);
            bonk = true;
          }
          if (e.charging <= 0) { e.charging = 0; e.stun = bonk ? 0.95 : 0.8; }
        } else {
          e.chargeCd -= dt;
          if (e.chargeRoll > 0) {
            e.chargeRoll -= dt;
            if (e.chargeRoll <= 0) { e.chargeRoll = 0; e.charging = 0.6; e.chargeCd = 2.5; sfx('dash'); }
          } else {
            if (d > 66) moveCircle(e, ux * e.st.speed * dt, uy * e.st.speed * dt);
            if (d < 290 && d > 70 && e.chargeCd <= 0) { e.chargeRoll = 0.72; e.chargeDx = ux; e.chargeDy = uy; }
          }
        }
      }
    }
    if (Math.abs(e.knockX) + Math.abs(e.knockY) > 3) {
      moveCircle(e, e.knockX * dt, e.knockY * dt);
      const kk = Math.exp(-9 * dt); e.knockX *= kk; e.knockY *= kk;
    } else { e.knockX = 0; e.knockY = 0; }
    if (dt > 0) { e.vx = clamp((e.x - prevX) / dt, -500, 500); e.vy = clamp((e.y - prevY) / dt, -500, 500); }
    else { e.vx = 0; e.vy = 0; }
    if (state !== 'play') return;
  }
}
function updateBoss(b, dt) {
  if (!b || !b.active || b.defeated) return;
  b.hurt = Math.max(0, b.hurt - dt);
  b.bob += dt * 2.2;
  if (b.invuln > 0) b.invuln = Math.max(0, b.invuln - dt);
  b.orbit += dt * 0.32;
  const tx = b.homeX + Math.cos(b.orbit) * 62, ty = b.homeY + Math.sin(b.orbit * 1.35) * 34;
  const k = Math.min(1, dt * 1.3);
  b.x += (tx - b.x) * k; b.y += (ty - b.y) * k;
  if (Math.abs(b.knockX) + Math.abs(b.knockY) > 2) {
    b.x += b.knockX * dt; b.y += b.knockY * dt;
    const kk = Math.exp(-10 * dt); b.knockX *= kk; b.knockY *= kk;
  } else { b.knockX = 0; b.knockY = 0; }
  b.x = clamp(b.x, b.homeX - 110, b.homeX + 110); b.y = clamp(b.y, b.homeY - 70, b.homeY + 70);
  b.face = player.x < b.x ? -1 : 1;
  if (b.shield) b.vulnerable = 0;
  else if (b.vulnerable > 0) {
    b.vulnerable -= dt;
    if (b.vulnerable <= 0) {
      b.vulnerable = 0; b.shield = true;
      relightLanterns();
      showToast('Shield back up. Pop the lanterns again.', 2.2);
      sfx('clank'); refreshUI(true);
    }
  }
  b.throwCd -= dt;
  if (b.throwCd <= 0 && b.invuln <= 0) {
    const count = b.phase === 0 ? 3 : b.phase === 1 ? 3 : 5;
    const speed = 190 + b.phase * 16;
    const base = Math.atan2((player.y - 8) - (b.y - 12), player.x - b.x);
    const spread = b.phase === 2 ? 0.19 : 0.24;
    for (let i = 0; i < count; i++) {
      const a = base + (i - (count - 1) / 2) * spread;
      spawnJar(b.x + Math.cos(base) * 26, b.y - 14 + Math.sin(base) * 26, a, speed, 10, true);
    }
    b.throwCd = b.phase === 0 ? 2.15 : b.phase === 1 ? 1.95 : 1.8;
    tone(360, .14, 'triangle', .05, 180);
  }
}
function checkBulletHit(b) {
  // jars first (shoot the jars out of the air)
  for (const j of jars) {
    if (j.dead) continue;
    if (dist(b.x, b.y, j.x, j.y) < j.r + b.r + 2) {
      j.dead = true; b.dead = true; prog.hits++;
      spawnParticles(j.x, j.y, '#f5e6c8', 9, 170, 0.35, 2.8);
      addText(j.x, j.y - 14, 'POP', '#fff1d0', 13);
      addFocus(2); sfx('clank');
      return;
    }
  }
  for (const e of zone.enemies) {
    if (e.dead) continue;
    if (dist(b.x, b.y, e.x, e.y - 6) < e.r + 9) {
      hitEnemy(e, b); b.dead = true; return;
    }
  }
  for (const g of zone.gates) {
    if (g.open || g.lock.dead) continue;
    if (dist(b.x, b.y, g.lock.x, g.lock.y) < 22) { popLock(g, b); b.dead = true; return; }
  }
  const boss = zone.boss;
  if (boss && boss.active && !boss.defeated) {
    for (const l of zone.lanterns) {
      if (!l.lit) continue;
      if (dist(b.x, b.y, l.x, l.y) < 21) { popLantern(l, b); b.dead = true; return; }
    }
    if (boss.invuln <= 0 && dist(b.x, b.y, boss.x, boss.y - 10) < boss.r + 13) {
      if (boss.shield && !b.sq) {
        b.dead = true; prog.hits++;
        spawnParticles(b.x, b.y, '#fff6dc', 8, 180, 0.3, 2.6);
        addText(b.x, b.y - 14, 'CLANG', '#fff1d0', 15);
        sfx('clank');
        if (!zone.shieldHintShown) { zone.shieldHintShown = true; showToast('His shield shrugs it off. Pop the three lanterns.', 2.6); }
        return;
      }
      damageBoss(boss, b); b.dead = true; return;
    }
  }
  if (solidAtPoint(b.x, b.y)) {
    b.dead = true;
    spawnParticles(b.x, b.y, b.sq ? '#ffe39a' : '#e8dcc2', 5, 110, 0.25, 2.2);
  }
}
function updateBullets(dt) {
  for (const b of bullets) {
    if (b.dead) continue;
    b.life -= dt;
    if (b.life <= 0) { b.dead = true; continue; }
    const steps = 2;
    for (let s = 0; s < steps && !b.dead; s++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
      checkBulletHit(b);
    }
  }
  bullets = bullets.filter(b => !b.dead);
}
function updateJars(dt) {
  for (const j of jars) {
    if (j.dead) continue;
    j.life -= dt; j.spin += dt * 9;
    j.x += j.vx * dt; j.y += j.vy * dt;
    if (j.life <= 0) { j.dead = true; continue; }
    if (dist(j.x, j.y, player.x, player.y - 6) < player.r + 7) {
      if (player.invuln <= 0 && player.dashT <= 0) damagePlayer(j.dmg, j.x, j.y);
      spawnParticles(j.x, j.y, '#f5e6c8', 8, 150, 0.35, 2.6);
      j.dead = true;
      if (state !== 'play') break;
      continue;
    }
    if (solidAtPoint(j.x, j.y)) {
      j.dead = true;
      spawnParticles(j.x, j.y, '#f5e6c8', 7, 130, 0.3, 2.4);
    }
  }
  jars = jars.filter(j => !j.dead);
}
function updateParticles(dt) {
  for (const p of particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const k = Math.pow(0.04, dt); p.vx *= k; p.vy *= k; p.vy += (p.grav || 0) * dt;
  }
  particles = particles.filter(p => p.life > 0);
  for (const t of floatTexts) { t.life -= dt; t.y -= 30 * dt; }
  floatTexts = floatTexts.filter(t => t.life > 0);
}
let saveTick = 0;
function update(dt) {
  if (state !== 'play' || !zone) return;
  prog.time += dt;
  updatePlayer(dt);
  if (state !== 'play') return;
  updateEnemies(dt);
  if (state !== 'play') return;
  updateBoss(zone.boss, dt);
  updateBullets(dt);
  updateJars(dt);
  if (state !== 'play') return;
  updateParticles(dt);
  updateCamera(dt);
  saveTick += dt;
  if (saveTick > 6) { saveTick = 0; saveGame(); }
}

/* ==========================================================================
   15. ENDING
   ========================================================================== */
function finishGame() {
  if (!zone) return;
  const total = totalFlamingos(), all = 9, missing = all - total;
  const acc = prog.shots > 0 ? Math.round(Math.min(1, prog.hits / prog.shots) * 100) : 0;
  const mm = Math.floor(prog.time / 60), ss = Math.floor(prog.time % 60);
  const timeStr = mm + ':' + String(ss).padStart(2, '0');
  let rank = 'C', note = 'The field is quiet. Some birds are still loose.';
  if (total >= 9 && prog.deaths === 0) { rank = 'S'; note = 'All nine birds, no dirt naps. Show-off.'; }
  else if (total >= 9) { rank = 'A'; note = 'All nine flamingos home. The county talks.'; }
  else if (total >= 6) { rank = 'B'; note = 'Good shooting. A few birds are still out there.'; }
  setText($('#endTitle'), total >= 9 ? 'Home Before Dark' : 'The Long Way Home');
  $('#endStory').textContent = total >= 9
    ? 'Nine pink flamingos. Three car keys. One very tired marksman. Courtney walks home with all of them and a story nobody at the yard sale will believe. The Bunny Men go back to their field. The war, everyone agrees, is over for real this time.'
    : 'The Bunny Man is out of tricks. Courtney heads home with ' + total + ' of 9 flamingos. ' + missing + (missing === 1 ? ' is' : ' are') + ' still loose in the county. She has a feeling they will turn up. They always do.';
  const stats = [
    ['Flamingos', total + ' / 9'], ['Time', timeStr], ['Bottle caps', String(prog.caps)],
    ['Accuracy', acc + '%'], ['Times down', String(prog.deaths)], ['Shots fired', String(prog.shots)]
  ];
  setHTML($('#endStats'), stats.map(s => '<div><span>' + s[0] + '</span><b>' + s[1] + '</b></div>').join(''));
  setText($('#endRank'), rank); setText($('#endRankNote'), note);
  prog.completed = true;
  hideOverlays();
  toastEl.classList.remove('show'); promptEl.classList.add('hide');
  setState('ending');
  setOverlay(endOv);
  btnFocus.classList.remove('active');
  sfx('win'); blurActive();
  saveGame();
  endOv.scrollTop = 0;
}
function keepExploring() {
  hideOverlays();
  setState('play');
  refreshUI(true);
  saveGame(); blurActive();
  const total = totalFlamingos();
  showToast(total >= 9 ? 'The county is yours, Courtney.' : 'A few flamingos are still out there. Go find them.', 2.6);
}

/* ==========================================================================
   16. BINDINGS
   ========================================================================== */
btnStart.addEventListener('click', startNewGame);
btnContinue.addEventListener('click', continueGame);
$('#btnPause').addEventListener('click', () => { if (state === 'play') togglePause(); });
$('#btnSound').addEventListener('click', toggleSound);
$('#btnResume').addEventListener('click', () => togglePause());
$('#btnRestartZone').addEventListener('click', restartZone);
$('#btnQuit').addEventListener('click', quitToTitle);
$('#btnRevive').addEventListener('click', revive);
$('#btnDeadQuit').addEventListener('click', quitToTitle);
$('#btnExplore').addEventListener('click', keepExploring);
$('#btnAgain').addEventListener('click', startNewGame);
$('#btnEndQuit').addEventListener('click', quitToTitle);

/* ==========================================================================
   17. DRAW HELPERS + GROUND
   ========================================================================== */
const INK = '#1b1915';
let view = { x0: 0, y0: 0, x1: 0, y1: 0 };
function vis(x, y, r) { return x + r > view.x0 && x - r < view.x1 && y + r > view.y0 && y - r < view.y1; }
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function ink(c, w) { c.strokeStyle = INK; c.lineWidth = w || 2.5; c.stroke(); }
function drawSpark(c, x, y, r, col) {
  c.save(); c.fillStyle = col || '#ffe9b8';
  c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * .28, y - r * .28); c.lineTo(x + r, y); c.lineTo(x + r * .28, y + r * .28);
  c.lineTo(x, y + r); c.lineTo(x - r * .28, y + r * .28); c.lineTo(x - r, y); c.lineTo(x - r * .28, y - r * .28); c.closePath(); c.fill(); c.restore();
}
function traceSmooth(c, pts) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const l = pts[pts.length - 1]; c.lineTo(l[0], l[1]);
}
function drawPond(c, p, t) {
  c.save();
  c.fillStyle = '#4b5336'; c.beginPath(); c.ellipse(p.x, p.y, p.rx + 28, p.ry + 28, 0, 0, TAU); c.fill();
  c.fillStyle = '#b5a271'; c.beginPath(); c.ellipse(p.x, p.y, p.rx + 13, p.ry + 13, 0, 0, TAU); c.fill();
  const g = c.createRadialGradient(p.x - 40, p.y - 24, 8, p.x, p.y, p.rx * 1.06);
  g.addColorStop(0, '#97b5a2'); g.addColorStop(.45, '#527b78'); g.addColorStop(1, '#2c4c55');
  c.fillStyle = g; c.beginPath(); c.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); c.fill(); ink(c, 2.6);
  c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.2)';
  for (let i = 0; i < 4; i++) {
    c.beginPath(); c.ellipse(p.x - 34 + Math.sin(t * .6 + i) * 7, p.y - 14 + i * 13, 24 + i * 22, 8 + i * 6, 0, Math.PI * 1.08, Math.PI * 1.82); c.stroke();
  }
  const pads = [[p.x + 58, p.y + 22, 15], [p.x + 84, p.y + 2, 11], [p.x - 72, p.y + 32, 13], [p.x - 30, p.y - 38, 9]];
  for (const pd of pads) {
    c.fillStyle = '#3f7b4c'; c.beginPath(); c.ellipse(pd[0], pd[1], pd[2], pd[2] * .62, -.4, .35, TAU - .25); c.lineTo(pd[0], pd[1]); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(20,30,20,.55)'; c.lineWidth = 1.4; c.stroke();
  }
  c.fillStyle = '#ffb4cb'; c.beginPath(); c.arc(pads[0][0] + 2, pads[0][1] - 2, 3.4, 0, TAU); c.fill();
  const reeds = [[p.x - 152, p.y - 38, 30], [p.x - 132, p.y - 62, 36], [p.x + 138, p.y - 40, 32], [p.x + 158, p.y + 8, 28], [p.x - 118, p.y + 66, 30]];
  for (const rd of reeds) {
    c.strokeStyle = '#4c6a3a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(rd[0], rd[1]); c.quadraticCurveTo(rd[0] + 4, rd[1] - rd[2] * .6, rd[0] + 2, rd[1] - rd[2]); c.stroke();
    c.fillStyle = '#6b4a2c'; c.beginPath(); c.ellipse(rd[0] + 2.5, rd[1] - rd[2] + 5, 3.2, 7, .12, 0, TAU); c.fill();
  }
  c.restore();
}
function drawCreekBridge(c, def, t) {
  const cr = def.creek; if (!cr) return;
  c.save(); c.lineCap = 'round';
  const segs = [[-60, cr.topTo], [cr.gapTo, def.h + 60]];
  for (const s of segs) {
    c.strokeStyle = '#3b3422'; c.lineWidth = cr.w + 26; c.beginPath(); c.moveTo(cr.x, s[0]); c.lineTo(cr.x, s[1]); c.stroke();
    c.strokeStyle = '#326067'; c.lineWidth = cr.w; c.beginPath(); c.moveTo(cr.x, s[0]); c.lineTo(cr.x, s[1]); c.stroke();
    c.strokeStyle = 'rgba(132,182,184,.42)'; c.lineWidth = cr.w * .44; c.beginPath(); c.moveTo(cr.x - 4, s[0]); c.lineTo(cr.x - 4, s[1]); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2.5; c.setLineDash([22, 34]); c.lineDashOffset = -t * 20;
    c.beginPath(); c.moveTo(cr.x - 12, s[0]); c.lineTo(cr.x - 12, s[1]); c.stroke(); c.setLineDash([]);
    for (let yy = Math.max(20, s[0] + 30); yy < Math.min(def.h, s[1]) - 20; yy += 96) {
      c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cr.x - 40 + Math.sin(yy + t) * 6, yy); c.quadraticCurveTo(cr.x - 12, yy + 7, cr.x + 18, yy); c.stroke();
    }
  }
  const br = def.bridge;
  if (br) {
    c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(br.x + 8, br.y + 12, br.w, br.h);
    const n = 9, pw = br.w / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? '#a27c4c' : '#8d6a3f'; c.fillRect(br.x + i * pw, br.y, pw + 1, br.h);
      c.strokeStyle = 'rgba(35,24,14,.55)'; c.lineWidth = 1.6; c.strokeRect(br.x + i * pw, br.y, pw, br.h);
      c.strokeStyle = 'rgba(40,26,14,.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(br.x + i * pw + pw * .3, br.y + 14); c.lineTo(br.x + i * pw + pw * .34, br.y + br.h - 18); c.stroke();
    }
    for (const ry of [br.y + 4, br.y + br.h - 4]) {
      c.fillStyle = '#5d4229'; rr(c, br.x - 9, ry - 5, br.w + 18, 10, 4); c.fill(); ink(c, 2.6);
    }
    for (const px of [br.x + 2, br.x + br.w / 2, br.x + br.w - 2]) for (const py of [br.y + 4, br.y + br.h - 4]) {
      c.fillStyle = '#4b3320'; c.beginPath(); c.arc(px, py, 5.5, 0, TAU); c.fill(); ink(c, 2);
    }
  }
  c.restore();
}
function drawArena(c, a, t) {
  c.save();
  const g = c.createRadialGradient(a.x, a.y, a.r * .15, a.x, a.y, a.r);
  g.addColorStop(0, '#80694a'); g.addColorStop(.68, '#67543a'); g.addColorStop(1, '#473a2b');
  c.fillStyle = g; c.beginPath(); c.arc(a.x, a.y, a.r, 0, TAU); c.fill(); ink(c, 5);
  c.strokeStyle = 'rgba(240,226,194,.34)'; c.lineWidth = 4; c.setLineDash([20, 14]); c.beginPath(); c.arc(a.x, a.y, a.r - 34, 0, TAU); c.stroke(); c.setLineDash([]);
  c.strokeStyle = 'rgba(240,226,194,.2)'; c.lineWidth = 3; c.beginPath(); c.arc(a.x, a.y, 122, 0, TAU); c.stroke();
  for (let i = 0; i < 8; i++) {
    const ang = i * Math.PI / 4; c.beginPath(); c.moveTo(a.x + Math.cos(ang) * 28, a.y + Math.sin(ang) * 28); c.lineTo(a.x + Math.cos(ang) * 72, a.y + Math.sin(ang) * 72); c.stroke();
  }
  c.beginPath(); c.arc(a.x, a.y, 16, 0, TAU); c.stroke();
  const rng = mulberry32(77);
  for (let i = 0; i < 26; i++) {
    const ang = rng() * TAU, rad = 96 + rng() * (a.r - 130); const px = a.x + Math.cos(ang) * rad, py = a.y + Math.sin(ang) * rad;
    c.strokeStyle = 'rgba(224,196,134,.24)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, py); c.lineTo(px + rng() * 16 - 8, py + rng() * 10 - 5); c.stroke();
  }
  c.restore();
}
function drawWindow(c, x, y, w, h, glow, t) {
  c.fillStyle = glow ? '#ffd88c' : '#9fb4b8'; rr(c, x, y, w, h, 3); c.fill();
  if (glow) {
    const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#fff0c2'); g.addColorStop(1, '#e9a64e'); c.fillStyle = g; c.fill();
  }
  ink(c, 2.4);
  c.strokeStyle = glow ? 'rgba(70,45,20,.7)' : 'rgba(20,25,25,.6)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); c.stroke();
  c.fillStyle = 'rgba(30,30,35,.35)'; rr(c, x - 3, y + h + 1, w + 6, 4, 2); c.fill();
}
function drawTrailer(c, tr, t, night) {
  const x = tr.x, y = tr.y, w = tr.w, h = tr.h;
  c.save();
  c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, x + 9, y + 13, w, h, 14); c.fill();
  c.fillStyle = '#5f5849'; rr(c, x + 4, y + h - 8, w - 8, 24, 6); c.fill(); ink(c, 2);
  c.fillStyle = tr.body; rr(c, x, y, w, h, 11); c.fill(); ink(c, 3);
  c.fillStyle = tr.roof; rr(c, x + 3, y + 3, w - 6, 21, 9); c.fill(); ink(c, 2.2);
  c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, x + 8, y + 6, w - 16, 4, 2); c.fill();
  c.fillStyle = tr.trim; c.fillRect(x + 2, y + 42, w - 4, 7);
  c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + 2, y + 49, w - 4, 2);
  c.strokeStyle = 'rgba(0,0,0,.1)'; c.lineWidth = 1.4;
  for (let i = 1; i < 5; i++) { const px = x + i * w / 5; c.beginPath(); c.moveTo(px, y + 54); c.lineTo(px, y + h - 12); c.stroke(); }
  const ww = w * .155, wh = h * .33, wy = y + 57;
  drawWindow(c, x + w * .14, wy, ww, wh, tr.glow, t);
  drawWindow(c, x + w * .38, wy, ww, wh, tr.glow, t + 1.4);
  const dw = w * .13, dx = x + w * (tr.doorX || .66) - dw / 2, dy = y + 23, dh = h - 31;
  c.fillStyle = tr.trim; rr(c, dx, dy, dw, dh, 4); c.fill(); ink(c, 2.4);
  c.fillStyle = tr.glow ? '#ffd889' : '#a6bbbd'; rr(c, dx + dw * .2, dy + 9, dw * .6, 15, 2); c.fill(); ink(c, 1.6);
  c.fillStyle = '#e8c15a'; c.beginPath(); c.arc(dx + dw - 4, dy + dh * .58, 2.2, 0, TAU); c.fill();
  c.fillStyle = '#83715a'; rr(c, dx - 7, y + h + 9, dw + 14, 11, 3); c.fill(); ink(c, 2);
  for (const fx of [dx - 20, dx + dw + 20]) {
    c.fillStyle = '#a9573a'; c.beginPath(); c.moveTo(fx - 6, y + h + 16); c.lineTo(fx + 6, y + h + 16); c.lineTo(fx + 4.5, y + h + 3); c.lineTo(fx - 4.5, y + h + 3); c.closePath(); c.fill(); ink(c, 1.5);
    c.fillStyle = '#4f8548'; c.beginPath(); c.arc(fx - 5, y + h - 2, 5, 0, TAU); c.arc(fx + 3, y + h - 5, 6, 0, TAU); c.arc(fx + 7, y + h + 2, 4, 0, TAU); c.fill();
  }
  if (tr.glow) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const gx of [x + w * .14 + ww / 2, x + w * .38 + ww / 2]) {
      const g = c.createRadialGradient(gx, wy + wh / 2, 4, gx, wy + wh / 2, 74); g.addColorStop(0, 'rgba(255,208,120,.22)'); g.addColorStop(1, 'rgba(255,190,90,0)');
      c.fillStyle = g; c.beginPath(); c.arc(gx, wy + wh / 2, 74, 0, TAU); c.fill();
    }
    c.restore();
  }
  c.restore();
}

/* ==========================================================================
   18. PROPS / SCENERY
   ========================================================================== */
function drawCrate(c, x, y, w, h) {
  c.fillStyle = '#8a6a42'; c.fillRect(x, y, w, h); ink(c, 2.2);
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + h); c.moveTo(x + w, y); c.lineTo(x, y + h); c.stroke();
}
function drawTable(c, p, t) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x + w / 2 + 4, y + h + 10, w * .55, 9, 0, 0, TAU); c.fill();
  c.fillStyle = '#5f452c'; c.fillRect(x + 8, y + 8, 7, h + 12); c.fillRect(x + w - 15, y + 8, 7, h + 12); ink(c, 1.8);
  c.fillStyle = '#c79a5b'; rr(c, x, y, w, h, 5); c.fill(); ink(c, 2.4);
  c.strokeStyle = 'rgba(60,38,18,.4)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + 6, y + h * .5); c.lineTo(x + w - 6, y + h * .5); c.stroke();
  c.fillStyle = '#f6ecd2'; c.save(); c.translate(x + w * .33, y + 3); c.rotate(-.08); c.fillRect(-16, -10, 32, 13); ink(c, 1.2);
  c.fillStyle = '#3a2a1a'; c.font = '700 6.6px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('TASER', 0, -1); c.restore();
  c.fillStyle = '#2c2c34'; rr(c, x + w * .62, y - 5, 22, 9, 3); c.fill(); ink(c, 1.5);
  c.fillStyle = '#e8a33d'; c.fillRect(x + w * .62 + 15, y - 6, 4, 3);
}
function drawLog(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, x + 6, y + 12, w, h, h / 2); c.fill();
  c.fillStyle = '#7a5738'; rr(c, x, y, w, h, h / 2); c.fill(); ink(c, 2.5);
  c.fillStyle = '#b58a5c'; c.beginPath(); c.ellipse(x + w - 8, y + h / 2, 8, h / 2 - 2, 0, 0, TAU); c.fill(); ink(c, 2);
  c.strokeStyle = 'rgba(50,32,16,.5)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x + w - 8, y + h / 2, 4, h / 4, 0, 0, TAU); c.stroke();
  c.strokeStyle = 'rgba(40,26,14,.3)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 14, y + 10); c.lineTo(x + w - 24, y + 12); c.moveTo(x + 20, y + h - 10); c.lineTo(x + w - 30, y + h - 9); c.stroke();
  c.fillStyle = '#5f8a4c'; c.beginPath(); c.ellipse(x + w * .35, y + 2, 18, 6, -.1, 0, TAU); c.fill();
}
function drawStand(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, x + 8, y + 12, w, h, 8); c.fill();
  c.fillStyle = '#6e5236'; c.fillRect(x + 10, y + 30, 8, h - 22); c.fillRect(x + w - 18, y + 30, 8, h - 22); ink(c, 2);
  for (let i = 0; i < 4; i++) { c.strokeStyle = '#8a6a45'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + w * .3, y + h); c.lineTo(x + w * .45, y + 42 + i * 10); c.moveTo(x + w * .7, y + h); c.lineTo(x + w * .55, y + 42 + i * 10); c.stroke(); }
  c.fillStyle = '#a27e50'; rr(c, x + 4, y + 26, w - 8, 26, 4); c.fill(); ink(c, 2.5);
  c.fillStyle = '#8a6a42'; rr(c, x - 2, y, w + 4, 20, 4); c.fill(); ink(c, 2.5);
  c.strokeStyle = 'rgba(40,26,14,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 6, y + 39); c.lineTo(x + w - 6, y + 39); c.stroke();
  c.fillStyle = '#7f8a72'; c.beginPath(); c.arc(x + w - 24, y + 30, 8, 0, TAU); c.fill(); ink(c, 1.6);
}
function drawBooth(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, x + 7, y + 11, w, h, 8); c.fill();
  c.fillStyle = '#b84a44'; rr(c, x, y + 12, w, h - 12, 6); c.fill(); ink(c, 2.6);
  c.fillStyle = '#d9c7a4'; rr(c, x + 12, y + 26, w - 24, h * .4, 4); c.fill(); ink(c, 2);
  c.fillStyle = '#2d3b40'; c.fillRect(x + 12, y + 43, w - 24, 5);
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f3e6cc' : '#b3232a'; c.beginPath(); c.moveTo(x + 2 + i * (w - 4) / 8, y + 22); c.lineTo(x + 2 + (i + 1) * (w - 4) / 8, y + 22); c.lineTo(x + 4 + (i + 1) * (w - 2) / 8, y + 6); c.lineTo(x + 4 + i * (w - 2) / 8, y + 6); c.closePath(); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - 3, y + 22); c.lineTo(x + w + 3, y + 22); c.stroke();
  c.fillStyle = '#fff3d6'; rr(c, x + w / 2 - 30, y + 32, 60, 16, 3); c.fill(); ink(c, 1.6);
  c.fillStyle = '#8f2428'; c.font = '800 10px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('TICKETS', x + w / 2, y + 44);
}
function drawBleacher(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, x + 8, y + 12, w, h, 6); c.fill();
  for (let r = 0; r < 4; r++) {
    const ry = y + r * (h / 4.4);
    c.fillStyle = r % 2 ? '#7f8a91' : '#737e86'; rr(c, x, ry, w, h / 5.4, 3); c.fill(); ink(c, 2);
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x + 6, ry + 3, w - 12, 2);
  }
  c.fillStyle = '#3d444a'; c.fillRect(x + 12, y - 8, 5, h + 10); c.fillRect(x + w - 17, y - 8, 5, h + 10); ink(c, 1.6);
  c.fillStyle = '#b3232a'; c.fillRect(x + w * .32, y - 4, 16, 12); c.fillStyle = '#f0e2c0'; c.fillRect(x + w * .63, y + 14, 13, 11);
}
function drawBale(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, x + 5, y + 8, w, h, 8); c.fill();
  c.fillStyle = '#c9a34f'; rr(c, x, y, w, h, 8); c.fill(); ink(c, 2.5);
  c.strokeStyle = 'rgba(110,80,30,.5)'; c.lineWidth = 1.5;
  for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x + i * w / 3, y + 5); c.lineTo(x + i * w / 3 + 3, y + h - 5); c.stroke(); }
  c.strokeStyle = '#6d4d2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w * .3, y); c.lineTo(x + w * .3, y + h); c.moveTo(x + w * .7, y); c.lineTo(x + w * .7, y + h); c.stroke();
  c.fillStyle = 'rgba(255,235,170,.4)'; c.fillRect(x + 6, y + 5, w - 12, 4);
}
function drawStage(c, p, t) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, x + 16, y + 30, w - 24, h - 6, 18); c.fill();
  c.fillStyle = '#4c5561'; rr(c, x + 26, y + 8, w - 52, 86, 8); c.fill(); ink(c, 3);
  for (let i = 0; i < 14; i++) { const lx = x + 38 + i * (w - 76) / 13; c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx, y + 14); c.lineTo(lx, y + 88); c.stroke(); }
  c.fillStyle = '#8f2428'; rr(c, x + w / 2 - 196, y + 10, 392, 60, 8); c.fill(); ink(c, 3);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#ffe7b5'; c.font = "400 31px 'Permanent Marker', Georgia, serif"; c.fillText("BUNNY MAN'S FIELD", x + w / 2, y + 33);
  c.font = '700 11px system-ui,sans-serif'; c.fillStyle = '#ffcf8a'; c.fillText('NO REFUNDS  ·  NO EXCEPTIONS', x + w / 2, y + 56);
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#6f5235'; rr(c, x, y + 86, w, h - 86, 10); c.fill(); ink(c, 3);
  for (let i = 1; i < 8; i++) { const px = x + i * w / 8; c.strokeStyle = 'rgba(20,14,8,.38)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, y + 90); c.lineTo(px, y + h - 4); c.stroke(); }
  c.fillStyle = 'rgba(255,230,180,.08)'; rr(c, x + 5, y + 88, w - 10, 16, 6); c.fill();
  c.fillStyle = '#4b3623'; rr(c, x + 8, y + h - 22, w - 16, 24, 5); c.fill(); ink(c, 2.5);
  for (const cx of [x + 6, x + w - 42]) {
    c.fillStyle = '#6a1f2a'; rr(c, cx, y + 86, 36, h - 42, 6); c.fill(); ink(c, 2.5);
    c.strokeStyle = 'rgba(20,10,12,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + 12, y + 92); c.lineTo(cx + 12, y + h - 30); c.moveTo(cx + 24, y + 92); c.lineTo(cx + 24, y + h - 30); c.stroke();
  }
  drawCrate(c, x + 48, y + h - 50, 32, 26); drawCrate(c, x + w - 82, y + h - 52, 34, 26);
  drawPole(c, x + 18, y + 122); drawPole(c, x + w - 18, y + 122);
  c.strokeStyle = '#201a13'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 18, y + 76); c.quadraticCurveTo(x + w / 2, y - 4, x + w - 18, y + 76); c.stroke();
  for (let i = 0; i < 13; i++) { const u = (i + 1) / 14, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u; const bx = a * (x + 18) + b * (x + w / 2) + d * (x + w - 18), by = a * (y + 76) + b * (y - 4) + d * (y + 76); drawBulb(c, bx, by + 6, t + i * .7, true); }
}
function drawSign(c, p) {
  const x = p.x, y = p.y;
  c.fillStyle = 'rgba(0,0,0,.24)'; c.beginPath(); c.ellipse(x + 4, y + 8, 26, 8, 0, 0, TAU); c.fill();
  c.fillStyle = '#6e5235'; c.fillRect(x - 4, y - 16, 8, 34); ink(c, 2);
  c.save(); c.translate(x, y - 40); c.rotate(-.025 * (p.dir || 1));
  const bw = 164, bh = 50;
  c.fillStyle = '#c79a5b'; rr(c, -bw / 2, -bh / 2, bw, bh, 5); c.fill(); ink(c, 3);
  c.fillStyle = 'rgba(0,0,0,.07)'; c.fillRect(-bw / 2 + 8, -8, bw - 16, 2); c.fillRect(-bw / 2 + 8, 18, bw - 16, 2);
  c.fillStyle = '#241c12'; c.textAlign = 'center'; c.font = '700 14px Georgia, serif'; c.fillText(p.label, 0, -3);
  c.font = '700 9.5px system-ui,sans-serif'; c.fillStyle = '#4a3520'; c.fillText((p.sub || '').replace(/->/g, '\u2192').replace(/<-/g, '\u2190'), 0, 13);
  c.fillStyle = '#d9c6a0'; for (const n of [[-bw / 2 + 8, -bh / 2 + 8], [bw / 2 - 8, -bh / 2 + 8], [-bw / 2 + 8, bh / 2 - 8], [bw / 2 - 8, bh / 2 - 8]]) { c.beginPath(); c.arc(n[0], n[1], 2, 0, TAU); c.fill(); }
  c.restore();
}
function drawPole(c, x, y) {
  c.fillStyle = 'rgba(0,0,0,.24)'; c.beginPath(); c.ellipse(x + 5, y + 5, 10, 4, 0, 0, TAU); c.fill();
  c.fillStyle = '#4c3826'; rr(c, x - 3.5, y - 48, 7, 54, 3); c.fill(); ink(c, 2);
  c.fillStyle = '#8a6a45'; rr(c, x - 5.5, y - 52, 11, 7, 3); c.fill(); ink(c, 1.8);
}
function drawBulb(c, x, y, t, big) {
  const tw = .72 + .28 * Math.sin(t * 3.1 + x * .07);
  const R = big ? 21 : 14;
  const gr = c.createRadialGradient(x, y, 1, x, y, R);
  gr.addColorStop(0, 'rgba(255,222,146,' + (.55 * tw) + ')'); gr.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
  c.fillStyle = '#ffe8ac'; c.beginPath(); c.arc(x, y, big ? 4.2 : 3.2, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(70,45,20,.65)'; c.lineWidth = 1.2; c.stroke();
}
function drawString(c, pts, t, big, withPoles) {
  if (withPoles !== false) { drawPole(c, pts[0][0], pts[0][1] + 42); drawPole(c, pts[pts.length - 1][0], pts[pts.length - 1][1] + 42); }
  for (let i = 0; i < pts.length - 1; i++) {
    const x1 = pts[i][0], y1 = pts[i][1], x2 = pts[i + 1][0], y2 = pts[i + 1][1];
    const len = Math.hypot(x2 - x1, y2 - y1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + Math.min(40, len * .16) * 1.3;
    c.strokeStyle = '#201a13'; c.lineWidth = 2; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, x2, y2); c.stroke();
    const n = Math.max(2, Math.round(len / 36));
    for (let k = 1; k < n; k++) {
      const u = k / n, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u;
      const bx = a * x1 + b * mx + d * x2, by = a * y1 + b * my + d * y2;
      c.strokeStyle = 'rgba(20,16,12,.8)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by + 4); c.stroke();
      drawBulb(c, bx, by + 6.5, t + k * .8, big);
    }
  }
}
function drawFenceGates(c, z, def, t) {
  if (!def.fence || !z.gates.length) return;
  const gate = z.gates[0];
  const x = gate.x + gate.w - 4, gapTop = gate.y, gapBot = gate.y + gate.h;
  for (const seg of [[0, gapTop], [gapBot, def.h]]) {
    const y0 = seg[0], y1 = seg[1]; if (y1 - y0 < 8) continue;
    c.save(); c.beginPath(); c.rect(x, y0, 26, y1 - y0); c.clip();
    c.fillStyle = 'rgba(160,170,165,.07)'; c.fillRect(x, y0, 26, y1 - y0);
    c.strokeStyle = 'rgba(198,208,202,.32)'; c.lineWidth = 1.2;
    for (let yy = y0 - 30; yy < y1 + 30; yy += 13) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 26, yy + 26); c.stroke(); c.beginPath(); c.moveTo(x + 26, yy); c.lineTo(x, yy + 26); c.stroke(); }
    c.restore();
    c.strokeStyle = '#2c3238'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
    c.strokeStyle = '#5b6470'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 1.2, y0); c.lineTo(x - 1.2, y1); c.stroke();
    for (let yy = y0 + 26; yy < y1 - 6; yy += 106) { c.fillStyle = '#3a4048'; rr(c, x - 4, yy - 6, 8, 12, 2); c.fill(); ink(c, 1.4); }
  }
  c.fillStyle = '#4a3a2b'; rr(c, x - 5, gapTop - 10, 12, 16, 3); c.fill(); ink(c, 2); rr(c, x - 5, gapBot - 6, 12, 16, 3); c.fill(); ink(c, 2);
}
function drawGateLeaves(c, z, t) {
  for (const g of z.gates) {
    if (g.anim < 1) g.anim = Math.min(1, g.anim + .06);
    const px = g.x + g.w - 2, topY = g.y + 2;
    c.save(); c.translate(px, topY); c.rotate(-g.anim * 1.42);
    const L = g.h - 4;
    c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, L); c.stroke();
    c.strokeStyle = '#b7894b'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, L); c.stroke();
    for (let yy = 16; yy < L - 6; yy += 22) {
      c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-6, yy); c.lineTo(6, yy); c.stroke();
      c.strokeStyle = '#8a6638'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-6, yy); c.lineTo(6, yy); c.stroke();
    }
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 12); c.lineTo(0, L * .55); c.stroke();
    c.restore();
    if (!g.lock.dead) {
      const lx = g.lock.x, ly = g.lock.y, pulse = (Math.sin(t * 4) + 1) / 2;
      c.strokeStyle = 'rgba(255,208,113,' + (.32 + .46 * pulse) + ')'; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.beginPath(); c.arc(lx, ly, 23 + pulse * 4, 0, TAU); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#d9d2c2'; c.lineWidth = 5.5; c.beginPath(); c.arc(lx, ly - 6, 7, Math.PI, 0); c.stroke(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
      const grd = c.createLinearGradient(lx - 10, ly - 4, lx + 10, ly + 14); grd.addColorStop(0, '#ffe6a3'); grd.addColorStop(1, '#c68a2e');
      c.fillStyle = grd; rr(c, lx - 11, ly - 4, 22, 19, 5); c.fill(); ink(c, 2.5);
      c.fillStyle = '#3a2a12'; c.beginPath(); c.arc(lx, ly + 3, 2.6, 0, TAU); c.fill(); c.fillRect(lx - 1.2, ly + 4, 2.4, 6);
      drawSpark(c, lx + 16, ly - 15, 3.5 + pulse * 2.2, 'rgba(255,236,175,.95)');
    }
  }
}
function drawLanternPoles(c, z, t) {
  if (!z.boss) return;
  for (const l of z.lanterns) {
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(l.x + 4, l.y + 46, 12, 5, 0, 0, TAU); c.fill();
    c.fillStyle = '#43372c'; rr(c, l.x - 3.5, l.y + 6, 7, 42, 3); c.fill(); ink(c, 2);
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(l.x, l.y + 8); c.quadraticCurveTo(l.x + 2, l.y - 14, l.x + 6, l.y - 10); c.stroke();
    c.strokeStyle = '#6f5a3e'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(l.x, l.y + 8); c.quadraticCurveTo(l.x + 2, l.y - 14, l.x + 6, l.y - 10); c.stroke();
  }
}
function drawTree(c, tr, t) {
  const r = tr.r, sway = Math.sin(t * .55 + tr.seed) * 1.8;
  c.fillStyle = 'rgba(0,0,0,.26)'; c.beginPath(); c.ellipse(tr.x + r * .28, tr.y + r * .55, r * .96, r * .42, 0, 0, TAU); c.fill();
  c.fillStyle = '#4a3524'; c.fillRect(tr.x - 4.5, tr.y + r * .05, 9, r * .62); ink(c, 2);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(tr.x - 4.5, tr.y + r * .05, 3.5, r * .62);
  const big = tr.v === 'big';
  const cols = big ? ['#284526', '#3a5d35', '#547a43'] : ['#274832', '#345f41', '#4a7851'];
  if (big) cols[1] = '#3c6138';
  const lobes = [[-r * .42, r * .08, r * .62, 0], [r * .42, r * .1, r * .6, 0], [0, -r * .34, r * .7, 0], [-r * .14, -r * .02, r * .52, 1], [r * .2, -r * .18, r * .44, 1], [-r * .08, -r * .46, r * .36, 2]];
  for (const l of lobes) { c.fillStyle = cols[l[3]]; c.beginPath(); c.arc(tr.x + l[0] + sway * (l[3] + 1) * .5, tr.y - r * .2 + l[1] + sway * .3, l[2], 0, TAU); c.fill(); }
  c.strokeStyle = 'rgba(15,25,15,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(tr.x - r * .3 + sway * .4, tr.y - r * .62, r * .3, Math.PI * 1.05, Math.PI * 1.8); c.stroke();
  c.fillStyle = 'rgba(255,235,170,.12)'; c.beginPath(); c.arc(tr.x - r * .22 + sway * .6, tr.y - r * .42, r * .2, 0, TAU); c.fill();
}
function drawTrees(c, z, t) {
  for (const tr of z.trees) if (vis(tr.x, tr.y, tr.r + 8)) drawTree(c, tr, t);
}

/* ==========================================================================
   19. GROUND + SMALL THINGS
   ========================================================================== */
function drawGround(c, z, def, t) {
  const a = def.art;
  c.fillStyle = a.base; c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  for (const p of z.patches) {
    if (!vis(p.x, p.y, p.rx + 10)) continue;
    c.globalAlpha = p.a; c.fillStyle = p.c; c.beginPath(); c.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  if (def.pond) drawPond(c, def.pond, t);
  if (def.creek) drawCreekBridge(c, def, t);
  if (def.arena) drawArena(c, def.arena, t);
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  for (const p of def.paths) {
    c.strokeStyle = a.pathEdge; c.lineWidth = p.w + 13; traceSmooth(c, p.pts); c.stroke();
    c.strokeStyle = a.path; c.lineWidth = p.w; traceSmooth(c, p.pts); c.stroke();
    c.strokeStyle = a.pathInner; c.globalAlpha = .5; c.lineWidth = p.w * .5; traceSmooth(c, p.pts); c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(28,22,14,.2)'; c.lineWidth = 2.5; c.setLineDash([16, 28]); traceSmooth(c, p.pts); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(255,245,220,.07)'; c.lineWidth = p.w - 14; traceSmooth(c, p.pts); c.stroke();
  }
  c.restore();
  for (const lf of z.leaves) {
    if (!vis(lf.x, lf.y, 6)) continue;
    c.save(); c.translate(lf.x, lf.y); c.rotate(lf.rot); c.globalAlpha = .72; c.fillStyle = lf.c; c.beginPath(); c.ellipse(0, 0, lf.r * 1.7, lf.r * .75, 0, 0, TAU); c.fill(); c.restore();
  }
  c.globalAlpha = 1;
  for (const tf of z.tufts) {
    if (!vis(tf.x, tf.y, 12)) continue;
    c.strokeStyle = tf.c; c.lineWidth = 1.8; c.lineCap = 'round';
    c.beginPath(); c.moveTo(tf.x, tf.y); c.lineTo(tf.x - tf.s * .55 * tf.f, tf.y - tf.s); c.moveTo(tf.x + 2, tf.y); c.lineTo(tf.x + 2 + tf.s * .2, tf.y - tf.s * 1.15); c.moveTo(tf.x + 4, tf.y); c.lineTo(tf.x + 4 + tf.s * .7 * tf.f, tf.y - tf.s * .8); c.stroke();
  }
  for (const fl of z.flowers) {
    if (!vis(fl.x, fl.y, 6)) continue;
    c.fillStyle = fl.c;
    for (let i = 0; i < 4; i++) { const ang = i * Math.PI / 2 + .3; c.beginPath(); c.arc(fl.x + Math.cos(ang) * fl.s, fl.y + Math.sin(ang) * fl.s, fl.s * .85, 0, TAU); c.fill(); }
    c.fillStyle = '#f1c24f'; c.beginPath(); c.arc(fl.x, fl.y, fl.s * .65, 0, TAU); c.fill();
  }
}
function drawFlamingo(c, f, t) {
  const x = f.x, y = f.y, bob = Math.sin(t * 2.2 + f.seed) * 2;
  c.save();
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x + 2, y + 2, 15, 6, 0, 0, TAU); c.fill();
  const pulse = .5 + .5 * Math.sin(t * 3 + f.seed);
  c.strokeStyle = 'rgba(255,130,185,' + (.3 + .25 * pulse) + ')'; c.lineWidth = 2.2; c.setLineDash([5, 5]); c.lineDashOffset = -t * 10; c.beginPath(); c.arc(x, y, 23 + pulse * 2, 0, TAU); c.stroke(); c.setLineDash([]);
  c.strokeStyle = '#5d6268'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 2, y - 12 + bob); c.lineTo(x - 2, y - 1); c.moveTo(x + 5, y - 12 + bob); c.lineTo(x + 5, y - 1); c.stroke();
  c.strokeStyle = '#3d4248'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 2, y - 1); c.lineTo(x - 6, y); c.moveTo(x + 5, y - 1); c.lineTo(x + 9, y); c.stroke();
  c.save(); c.translate(x, y - 22 + bob); c.rotate(-.08);
  c.fillStyle = '#ff5d9d'; c.beginPath(); c.ellipse(0, 0, 14, 10, 0, 0, TAU); c.fill(); ink(c, 2.4);
  c.fillStyle = '#ff93c0'; c.beginPath(); c.ellipse(-2, -3, 8.5, 4.5, -.2, 0, TAU); c.fill();
  c.fillStyle = '#e23f84'; c.beginPath(); c.moveTo(10, -3); c.lineTo(20, -8); c.lineTo(16, 0); c.lineTo(20, 5); c.lineTo(10, 4); c.closePath(); c.fill(); ink(c, 2);
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 9, y - 25 + bob); c.bezierCurveTo(x - 24, y - 32 + bob, x - 6, y - 40 + bob, x - 12, y - 50 + bob); c.stroke();
  c.strokeStyle = '#ff5d9d'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 9, y - 25 + bob); c.bezierCurveTo(x - 24, y - 32 + bob, x - 6, y - 40 + bob, x - 12, y - 50 + bob); c.stroke();
  c.fillStyle = '#ff6ba6'; c.beginPath(); c.arc(x - 12, y - 51 + bob, 7.5, 0, TAU); c.fill(); ink(c, 2.2);
  c.fillStyle = '#f7ead0'; c.beginPath(); c.moveTo(x - 18, y - 52 + bob); c.lineTo(x - 27, y - 47 + bob); c.lineTo(x - 17, y - 45 + bob); c.closePath(); c.fill(); ink(c, 1.8);
  c.fillStyle = '#241d1c'; c.beginPath(); c.moveTo(x - 24, y - 49 + bob); c.lineTo(x - 27, y - 47 + bob); c.lineTo(x - 23, y - 46 + bob); c.closePath(); c.fill();
  c.fillStyle = '#1c1817'; rr(c, x - 18, y - 56 + bob, 6.2, 4, 1.5); c.fill(); rr(c, x - 11, y - 56 + bob, 6.2, 4, 1.5); c.fill(); c.fillRect(x - 12.2, y - 55 + bob, 1.6, 1.2);
  drawSpark(c, x + 13, y - 50 + bob, 3.4 + pulse * 2.2, 'rgba(255,228,240,.95)');
  c.restore();
}
function drawPickup(c, it, t) {
  const bob = Math.sin(t * 2.6 + it.seed) * 2.2, x = it.x, y = it.y;
  c.save();
  c.fillStyle = 'rgba(0,0,0,.24)'; c.beginPath(); c.ellipse(x, y + 2, 12, 5, 0, 0, TAU); c.fill();
  if (it.type === 'caps') {
    c.fillStyle = 'rgba(255,209,113,.16)'; c.beginPath(); c.arc(x, y - 8 + bob, 17, 0, TAU); c.fill();
    c.fillStyle = '#c88a2e'; c.beginPath(); c.arc(x, y - 8 + bob, 9.5, 0, TAU); c.fill(); ink(c, 2);
    c.fillStyle = '#ffd071'; c.beginPath(); c.arc(x, y - 8 + bob, 7, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(90,55,10,.55)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y - 8 + bob, 4.2, 0, TAU); c.stroke();
    drawSpark(c, x + 10, y - 18 + bob, 3, 'rgba(255,240,190,.95)');
  } else {
    c.fillStyle = 'rgba(210,240,200,.14)'; c.beginPath(); c.arc(x, y - 8 + bob, 17, 0, TAU); c.fill();
    c.save(); c.translate(x, y - 8 + bob); c.rotate(-.3);
    c.fillStyle = '#f4eedf'; rr(c, -11, -6, 22, 12, 5); c.fill(); ink(c, 2);
    c.fillStyle = '#e6c9a8'; rr(c, -5, -6, 10, 12, 2); c.fill();
    c.fillStyle = '#c94848'; c.fillRect(-1, -4, 2, 8); c.fillRect(-4, -1, 8, 2);
    c.restore();
  }
  c.restore();
}
function drawNpc(c, n, t) {
  const x = n.x, y = n.y, bob = Math.sin(t * 1.8 + x) * 1.2;
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 2, 17, 6.5, 0, 0, TAU); c.fill();
  c.fillStyle = '#2d3039'; rr(c, -10, -16, 8, 17, 3); c.fill(); ink(c, 2); rr(c, 2, -16, 8, 17, 3); c.fill(); ink(c, 2);
  c.fillStyle = '#3b2a1d'; rr(c, -12, -3, 11, 6, 2); c.fill(); ink(c, 1.8); rr(c, 1, -3, 11, 6, 2); c.fill(); ink(c, 1.8);
  const leon = n.look === 'leon';
  c.fillStyle = leon ? '#22252b' : '#5b4a37'; rr(c, -15, -40 + bob * .3, 30, 28, 9); c.fill(); ink(c, 2.5);
  if (!leon) { c.fillStyle = '#7f8a68'; rr(c, -15, -40 + bob * .3, 8, 28, 5); c.fill(); ink(c, 1.8); rr(c, 7, -40 + bob * .3, 8, 28, 5); c.fill(); ink(c, 1.8); }
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -38); c.lineTo(0, -15); c.stroke();
  if (leon) { c.fillStyle = '#a8322a'; c.beginPath(); c.moveTo(-11, -40); c.lineTo(0, -29); c.lineTo(11, -40); c.closePath(); c.fill(); ink(c, 1.8); }
  c.fillStyle = '#b98a63'; rr(c, -15, -37 + bob * .3, 6, 22, 3); c.fill(); ink(c, 2); rr(c, 9, -37 + bob * .3, 6, 22, 3); c.fill(); ink(c, 2);
  c.fillStyle = '#d7a67c'; c.beginPath(); c.arc(0, -50 + bob * .4, 10.5, 0, TAU); c.fill(); ink(c, 2.4);
  c.fillStyle = '#2a211b'; c.beginPath(); c.arc(0, -30 + bob * .4, 9.5, .15, Math.PI - .15); c.closePath(); c.fill();
  if (leon) {
    c.fillStyle = '#b9a488'; c.beginPath(); c.arc(0, -22 + bob * .4, 10.5, .08, Math.PI - .08); c.closePath(); c.fill(); ink(c, 2);
    c.fillStyle = '#2a211b'; c.beginPath(); c.arc(0, -56 + bob * .4, 10, Math.PI, 0); c.closePath(); c.fill(); ink(c, 2);
    c.fillStyle = '#a8322a'; c.fillRect(-10.5, -56 + bob * .4, 21, 4.5); ink(c, 1.4);
    c.fillStyle = '#2b2e34'; rr(c, -5, -64 + bob * .4, 24, 4.5, 2); c.fill(); ink(c, 1.6);
  } else {
    c.fillStyle = '#3a2c22'; c.beginPath(); c.arc(0, -70 + bob * .4, 10.5, .08, Math.PI - .08); c.closePath(); c.fill(); ink(c, 2);
    c.fillStyle = '#4b3b2e'; c.beginPath(); c.arc(0, -64 + bob * .4, 10, Math.PI, 0); c.closePath(); c.fill(); ink(c, 1.8);
    c.fillStyle = '#3d3128'; rr(c, -3, -64 + bob * .4, 22, 4, 2); c.fill(); ink(c, 1.6);
  }
  c.fillStyle = '#1f1a17'; c.beginPath(); c.arc(-4, -51 + bob * .4, 1.5, 0, TAU); c.arc(4, -51 + bob * .4, 1.5, 0, TAU); c.fill();
  c.fillStyle = '#3a2a21'; c.beginPath(); c.arc(0, -23 + bob * .4, 10.3, .12, Math.PI - .12); c.closePath(); c.fill();
  c.fillStyle = '#b98a63'; c.beginPath(); c.arc(0, -20 + bob * .4, 3.2, 0, Math.PI); c.fill();
  c.restore();
  // name tag + talk bubble
  c.save(); c.translate(x, y);
  const label = n.name.toUpperCase(); c.font = '800 11px system-ui,sans-serif';
  const tw = c.measureText(label).width + 16;
  c.fillStyle = 'rgba(8,12,18,.86)'; rr(c, -tw / 2, -90, tw, 19, 9); c.fill(); c.strokeStyle = 'rgba(232,163,61,.55)'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#ffd88e'; c.textAlign = 'center'; c.fillText(label, 0, -76.5);
  const fy = -110 + Math.sin(t * 2.4) * 3;
  c.fillStyle = n.talked ? '#f3ead8' : '#e8a33d'; c.beginPath(); c.arc(0, fy, 12, 0, TAU); c.fill(); ink(c, 2);
  c.beginPath(); c.moveTo(-4, fy + 10); c.lineTo(0, fy + 17); c.lineTo(4, fy + 10); c.closePath(); c.fill(); ink(c, 1.8);
  c.fillStyle = n.talked ? '#3a332a' : '#241503'; c.font = '900 15px system-ui,sans-serif'; c.fillText(n.talked ? '\u2026' : '!', 0, fy + 5.5);
  c.restore();
}

/* ==========================================================================
   20. BUNNY MEN + LANTERNS
   ========================================================================== */
function drawBunnyMask(c, hx, hy, r, angry, cracks) {
  // ears
  for (const s of [-1, 1]) {
    c.save(); c.translate(hx + s * r * .52, hy - r * 1.28); c.rotate(s * .17);
    c.fillStyle = '#f1ece0'; c.beginPath(); c.ellipse(0, -r * .3, r * .28, r * .82, 0, 0, TAU); c.fill(); ink(c, 2.2);
    c.fillStyle = '#e2a5ad'; c.beginPath(); c.ellipse(0, -r * .25, r * .13, r * .52, 0, 0, TAU); c.fill();
    c.restore();
  }
  const g = c.createLinearGradient(hx - r, hy - r, hx + r, hy + r); g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#d8d2c4');
  c.fillStyle = g; c.beginPath(); c.arc(hx, hy, r, 0, TAU); c.fill(); ink(c, 2.6);
  c.fillStyle = '#17141a'; c.beginPath(); c.ellipse(hx - r * .38, hy - r * .1, r * .22, r * .3, .15, 0, TAU); c.ellipse(hx + r * .38, hy - r * .1, r * .22, r * .3, -.15, 0, TAU); c.fill();
  c.fillStyle = '#e7a3a9'; c.beginPath(); c.moveTo(hx - r * .1, hy + r * .18); c.lineTo(hx + r * .1, hy + r * .18); c.lineTo(hx, hy + r * .34); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,55,50,.75)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(hx - r * .5, hy - r * .7); c.lineTo(hx - r * .2, hy - r * .4); c.moveTo(hx + r * .55, hy - r * .55); c.lineTo(hx + r * .25, hy - r * .25); c.moveTo(hx + r * .1, hy + r * .55); c.lineTo(hx + r * .3, hy + r * .82); c.stroke();
  if (cracks) { c.beginPath(); c.moveTo(hx - r * .75, hy - r * .2); c.lineTo(hx - r * .45, hy - r * .05); c.lineTo(hx - r * .55, hy + r * .25); c.stroke(); }
  if (angry) { c.strokeStyle = '#1b1915'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(hx - r * .68, hy - r * .5); c.lineTo(hx - r * .2, hy - r * .3); c.moveTo(hx + r * .68, hy - r * .5); c.lineTo(hx + r * .2, hy - r * .3); c.stroke(); }
}
function drawEnemy(c, e, t) {
  const brute = e.type === 'brute', sc = brute ? 1.42 : 1;
  const jx = e.hurt > 0 ? (Math.random() - .5) * 4 : 0;
  c.save(); c.translate(e.x + jx, e.y);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, 3, 16 * sc, 6.5 * sc, 0, 0, TAU); c.fill();
  if (e.charging > 0) { c.strokeStyle = 'rgba(255,236,200,.35)'; c.lineWidth = 2.5; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-e.chargeDx * i * 12 - 12, -18 * sc - e.chargeDy * i * 8); c.lineTo(-e.chargeDx * i * 12 - 26, -18 * sc - e.chargeDy * i * 8); c.stroke(); } }
  c.scale(sc, sc);
  // legs
  const step = Math.sin(e.bob) * 2;
  c.fillStyle = '#2b2a2e'; rr(c, -10, -16 + step * .5, 8, 17, 3); c.fill(); ink(c, 2.2); rr(c, 2, -16 - step * .5, 8, 17, 3); c.fill(); ink(c, 2.2);
  c.fillStyle = '#3c2c1f'; rr(c, -12, -3 + step * .5, 11, 6, 2); c.fill(); ink(c, 1.8); rr(c, 1, -3 - step * .5, 11, 6, 2); c.fill(); ink(c, 1.8);
  // back arm
  c.fillStyle = brute ? '#3f4c33' : e.type === 'slinger' ? '#4f5b44' : '#7a5139'; rr(c, -19, -38, 8, 23, 4); c.fill(); ink(c, 2.2);
  // torso
  const col = brute ? '#3f4c33' : e.type === 'slinger' ? '#4f5b44' : '#7a5139';
  c.fillStyle = col; rr(c, -16, -41, 32, 29, 9); c.fill(); ink(c, 2.6);
  c.fillStyle = 'rgba(255,255,255,.09)'; rr(c, -12, -38, 10, 20, 4); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -14); c.stroke();
  if (e.type === 'slinger') {
    c.strokeStyle = '#2c2a24'; c.lineWidth = 5; c.beginPath(); c.moveTo(-11, -40); c.lineTo(11, -18); c.stroke();
    c.strokeStyle = '#e2c483'; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 4 - 1, -34 + i * 3.5); c.lineTo(i * 4 + 3, -31 + i * 3.5); c.stroke(); }
  }
  if (brute) { c.fillStyle = '#a8322a'; c.beginPath(); c.moveTo(-12, -42); c.lineTo(0, -31); c.lineTo(12, -42); c.closePath(); c.fill(); ink(c, 1.8); }
  // right arm + item
  if (e.type === 'goon') {
    c.save(); c.translate(11, -33); c.rotate(e.windup > 0 ? -.9 : -.2);
    c.fillStyle = '#7a5139'; rr(c, -4, -2, 8, 21, 4); c.fill(); ink(c, 2.2);
    c.strokeStyle = '#7b5735'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 15); c.lineTo(0, -15); c.stroke(); ink(c, 1.2);
    c.fillStyle = '#b3483b'; c.beginPath(); c.ellipse(0, -18, 9, 6, 0, 0, TAU); c.fill(); ink(c, 2.2);
    c.restore();
  } else if (e.type === 'slinger') {
    c.fillStyle = '#4f5b44'; rr(c, 9, -37, 8, 20, 4); c.fill(); ink(c, 2.2);
    c.fillStyle = '#efe1c4'; rr(c, 12, -47, 11, 13, 3); c.fill(); ink(c, 2);
    c.fillStyle = '#8a6a45'; rr(c, 13, -49, 9, 4, 1.5); c.fill(); ink(c, 1.4);
  } else {
    c.fillStyle = '#3f4c33'; rr(c, 9, -35, 10, 21, 4); c.fill(); ink(c, 2.2);
    // trash can lid
    const lg = c.createRadialGradient(-13, -26, 2, -14, -24, 22); lg.addColorStop(0, '#b9c0c4'); lg.addColorStop(1, '#666d72');
    c.fillStyle = lg; c.beginPath(); c.arc(-15, -25, 19, 0, TAU); c.fill(); ink(c, 2.8);
    c.strokeStyle = 'rgba(30,30,30,.5)'; c.lineWidth = 1.8; c.beginPath(); c.arc(-15, -25, 13, 0, TAU); c.stroke();
    c.fillStyle = '#3d4448'; rr(c, -19, -29, 8, 8, 3); c.fill(); ink(c, 1.5);
  }
  // head
  drawBunnyMask(c, 0, -49, 12.5, brute, brute || e.type === 'goon');
  if (e.type === 'slinger') { c.fillStyle = '#3a3229'; rr(c, -11, -52, 22, 4, 2); c.fill(); }
  if (e.hurt > 0) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(0, -30, 20, 34, 0, 0, TAU); c.fill(); }
  c.restore();
  // indicators
  if (e.aggro || e.hp < e.maxhp) {
    const bw = brute ? 46 : 30, bx = e.x - bw / 2, by = e.y - (brute ? 104 : 82);
    c.fillStyle = 'rgba(8,10,14,.82)'; rr(c, bx - 2, by - 2, bw + 4, 8, 4); c.fill();
    c.fillStyle = e.type === 'brute' ? '#ff8f5a' : '#ffd071'; rr(c, bx, by, bw * clamp(e.hp / e.maxhp, 0, 1), 4, 2); c.fill();
  }
  if (e.windup > 0) { c.fillStyle = '#ffb45c'; c.font = '900 22px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('!', e.x, e.y - 86); }
  if (e.type === 'brute') {
    if (e.chargeRoll > 0) {
      c.strokeStyle = 'rgba(255,96,74,.65)'; c.lineWidth = 3; c.setLineDash([9, 8]); c.beginPath(); c.moveTo(e.x, e.y - 26); c.lineTo(e.x + e.chargeDx * 190, e.y - 26 + e.chargeDy * 190); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#ff7a5c'; c.font = '900 20px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('!!', e.x, e.y - 112);
    }
    if (e.stun > 0) { for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; drawSpark(c, e.x + Math.cos(a) * 20, e.y - 96 + Math.sin(a) * 6, 4, '#ffe38a'); } }
  }
}
function drawBoss(c, b, t) {
  if (b.defeated) return;
  const sc = 1.62, jx = b.hurt > 0 ? (Math.random() - .5) * 5 : 0;
  c.save(); c.translate(b.x + jx, b.y);
  c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(0, 4, 27, 10, 0, 0, TAU); c.fill();
  if (b.active && !b.shield && b.invuln <= 0) {
    const pu = .5 + .5 * Math.sin(t * 8); c.strokeStyle = 'rgba(255,110,80,.6)'; c.lineWidth = 4; c.setLineDash([10, 6]); c.beginPath(); c.ellipse(0, 4, 36 + pu * 5, 15 + pu * 3, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  c.scale(sc, sc);
  c.fillStyle = '#2c2a28'; rr(c, -12, -17, 11, 19, 3); c.fill(); ink(c, 2.2); rr(c, 2, -17, 11, 19, 3); c.fill(); ink(c, 2.2);
  c.fillStyle = '#39302a'; rr(c, -14, -4, 14, 7, 2); c.fill(); ink(c, 1.8); rr(c, 1, -4, 14, 7, 2); c.fill(); ink(c, 1.8);
  // arms
  c.fillStyle = '#8f948a'; rr(c, -22, -40, 9, 24, 4); c.fill(); ink(c, 2.2); rr(c, 13, -40, 9, 24, 4); c.fill(); ink(c, 2.2);
  // overalls + tee
  c.fillStyle = '#9a9b8d'; rr(c, -19, -43, 38, 31, 10); c.fill(); ink(c, 2.6);
  c.fillStyle = '#59633f'; rr(c, -14, -31, 28, 20, 6); c.fill(); ink(c, 2.2);
  c.strokeStyle = '#4c5636'; c.lineWidth = 5; c.beginPath(); c.moveTo(-10, -42); c.lineTo(-7, -28); c.moveTo(10, -42); c.lineTo(7, -28); c.stroke();
  c.fillStyle = '#d9b25c'; rr(c, -10.5, -31, 6, 5, 1.5); c.fill(); rr(c, 4.5, -31, 6, 5, 1.5); c.fill();
  c.strokeStyle = 'rgba(40,40,25,.5)'; c.lineWidth = 1.6; rr(c, -6, -24, 12, 9, 2); c.stroke();
  // jar in hand
  c.fillStyle = '#efe1c4'; rr(c, 16, -38, 9, 12, 3); c.fill(); ink(c, 1.8); c.fillStyle = '#8a6a45'; rr(c, 17, -40, 7, 4, 1.5); c.fill();
  // head + beard + mask
  c.fillStyle = '#d2a177'; c.beginPath(); c.arc(0, -52, 16, 0, TAU); c.fill(); ink(c, 2.4);
  c.fillStyle = '#3a2b21'; c.beginPath(); c.arc(0, -43, 15, .08, Math.PI - .08); c.closePath(); c.fill(); ink(c, 2);
  c.fillStyle = '#42332a'; c.beginPath(); c.ellipse(0, -38, 9, 8, 0, 0, TAU); c.fill();
  drawBunnyMask(c, 0, -54, 15, false, true);
  if (b.hurt > 0) { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(0, -34, 25, 44, 0, 0, TAU); c.fill(); }
  c.restore();
  // shield bubble
  if (b.active && b.shield) {
    const pu = .5 + .5 * Math.sin(t * 3.2);
    c.save(); c.strokeStyle = 'rgba(255,214,130,' + (.38 + .22 * pu) + ')'; c.lineWidth = 3.5; c.setLineDash([14, 9]); c.lineDashOffset = t * 22;
    c.beginPath(); c.arc(b.x, b.y - 44, 62, 0, TAU); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(255,236,180,.14)'; c.lineWidth = 9; c.beginPath(); c.arc(b.x, b.y - 44, 62, 0, TAU); c.stroke(); c.restore();
  }
  if (b.invuln > 0) { c.fillStyle = '#ffe38a'; c.font = '900 20px system-ui,sans-serif'; c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const a = t * 6 + i * TAU / 3; c.fillText('*', b.x + Math.cos(a) * 32, b.y - 120 + Math.sin(a) * 8); } }
  if (!b.started && !b.active) {
    const fy = b.y - 140 + Math.sin(t * 2.4) * 4;
    c.fillStyle = '#e8a33d'; c.beginPath(); c.arc(b.x, fy, 14, 0, TAU); c.fill(); ink(c, 2.4);
    c.beginPath(); c.moveTo(b.x - 5, fy + 12); c.lineTo(b.x, fy + 20); c.lineTo(b.x + 5, fy + 12); c.closePath(); c.fill(); ink(c, 2);
    c.fillStyle = '#241503'; c.font = '900 18px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('!', b.x, fy + 7);
  }
}
function drawLantern(c, l, t) {
  if (!l.lit) return;
  const pu = .5 + .5 * Math.sin(t * 4 + l.glow);
  const gr = c.createRadialGradient(l.x, l.y, 2, l.x, l.y, 60);
  gr.addColorStop(0, 'rgba(255,214,120,' + (.5 + .25 * pu) + ')'); gr.addColorStop(.45, 'rgba(255,160,70,.22)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
  c.fillStyle = gr; c.beginPath(); c.arc(l.x, l.y, 60, 0, TAU); c.fill();
  // ears
  for (const s of [-1, 1]) {
    c.save(); c.translate(l.x + s * 5, l.y - 12); c.rotate(s * .16);
    c.fillStyle = '#ffd27f'; c.beginPath(); c.ellipse(0, -8, 3.4, 10, 0, 0, TAU); c.fill(); ink(c, 1.8);
    c.restore();
  }
  const lg = c.createRadialGradient(l.x - 4, l.y - 5, 2, l.x, l.y, 14); lg.addColorStop(0, '#fff6ce'); lg.addColorStop(.6, '#ffc35c'); lg.addColorStop(1, '#ef7f2e');
  c.fillStyle = lg; c.beginPath(); c.ellipse(l.x, l.y, 12.5, 14, 0, 0, TAU); c.fill(); ink(c, 2.4);
  c.fillStyle = 'rgba(50,25,10,.72)'; c.beginPath(); c.ellipse(l.x - 4, l.y - 1, 1.8, 2.6, 0, 0, TAU); c.ellipse(l.x + 4, l.y - 1, 1.8, 2.6, 0, 0, TAU); c.fill();
  c.fillStyle = '#a84f24'; c.fillRect(l.x - 4, l.y - 15, 8, 3.5); c.fillStyle = '#e8a33d'; c.fillRect(l.x - 2.5, l.y + 13, 5, 6);
  drawSpark(c, l.x + 17, l.y - 18, 3 + pu * 2.4, 'rgba(255,244,200,.95)');
}

/* ==========================================================================
   21. COURTNEY + EFFECTS
   ========================================================================== */
function drawPlayer(c, t) {
  const p = player, ang = p.aim, sq = p.squirrel > 0;
  c.save(); c.translate(p.x, p.y);
  if (sq) {
    const pu = .5 + .5 * Math.sin(t * 6);
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 42); g.addColorStop(0, 'rgba(255,215,130,.28)'); g.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, -8, 42, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,224,150,' + (.55 + .3 * pu) + ')'; c.lineWidth = 2.5; c.setLineDash([10, 6]); c.lineDashOffset = -t * 40; c.beginPath(); c.ellipse(0, 2, 27 + pu * 2, 12, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(0, 3, 15.5, 6.2, 0, 0, TAU); c.fill();
  if (p.invuln > 0 && p.dashT <= 0) c.globalAlpha = .58 + .42 * Math.sin(t * 42);
  const sw = p.moving || p.dashT > 0 ? Math.sin(p.walkPhase) * 3.2 : 0;
  // legs + boots
  c.fillStyle = '#1f2126'; rr(c, -10, -18 + sw * .5, 8.5, 18, 3.5); c.fill(); ink(c, 2.2); rr(c, 1.5, -18 - sw * .5, 8.5, 18, 3.5); c.fill(); ink(c, 2.2);
  c.fillStyle = '#2e2620'; rr(c, -12, -5 + sw * .5, 11, 7, 2.5); c.fill(); ink(c, 1.8); rr(c, .8, -5 - sw * .5, 11, 7, 2.5); c.fill(); ink(c, 1.8);
  c.strokeStyle = 'rgba(220,205,175,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-9, -2.5 + sw * .5); c.lineTo(-5, -1 + sw * .5); c.moveTo(4, -2.5 - sw * .5); c.lineTo(8, -1 - sw * .5); c.stroke();
  // left arm
  c.fillStyle = '#5d6845'; rr(c, -19, -40, 8, 23, 4); c.fill(); ink(c, 2.3);
  // jacket
  const jg = c.createLinearGradient(-15, -44, 15, -14); jg.addColorStop(0, '#78835a'); jg.addColorStop(1, '#596442');
  c.fillStyle = jg; rr(c, -15, -44, 30, 29, 10); c.fill(); ink(c, 2.6);
  c.fillStyle = '#22242a'; rr(c, -4.5, -44, 9, 21, 3); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -42); c.lineTo(0, -22); c.stroke();
  c.strokeStyle = 'rgba(20,25,15,.45)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-11, -25); c.lineTo(-5, -25); c.moveTo(5, -25); c.lineTo(11, -25); c.stroke();
  c.fillStyle = '#8b966a'; rr(c, -15, -42, 6, 10, 3); c.fill(); ink(c, 1.6); rr(c, 9, -42, 6, 10, 3); c.fill(); ink(c, 1.6);
  // rifle
  c.save(); c.translate(0, -33); c.rotate(ang);
  if (p.flash > 0) { c.save(); c.globalAlpha = clamp(p.flash / .09, 0, 1); drawSpark(c, 44, 0, 11 + p.flash * 90, '#fff0b8'); drawSpark(c, 38, 0, 6, '#ffffff'); c.restore(); }
  c.fillStyle = '#6f4d2f'; c.beginPath(); c.moveTo(-12, -3.5); c.lineTo(1, -3); c.lineTo(5, 2.5); c.lineTo(-9, 4); c.closePath(); c.fill(); ink(c, 2);
  c.strokeStyle = INK; c.lineWidth = 5.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, 0); c.lineTo(38, 0); c.stroke();
  c.strokeStyle = '#565c66'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(5, 0); c.lineTo(37, 0); c.stroke();
  c.fillStyle = '#7d5836'; rr(c, 8, -3, 15, 6, 2); c.fill(); ink(c, 1.7);
  c.fillStyle = '#262a31'; rr(c, 5, -10, 16, 5.5, 2.5); c.fill(); ink(c, 1.6);
  c.fillStyle = '#ffd071'; c.beginPath(); c.arc(20, -7.2, 1.6, 0, TAU); c.fill();
  c.fillStyle = '#3c4048'; rr(c, 22, 2.5, 6, 5, 1.5); c.fill(); ink(c, 1.4);
  c.restore();
  // trigger arm
  c.save(); c.translate(5, -35); c.rotate(ang * .55 + .3); c.fillStyle = '#66714c'; rr(c, -4, -1, 8, 19, 4); c.fill(); ink(c, 2.1); c.fillStyle = '#d7a67c'; c.beginPath(); c.arc(0, 17, 3.6, 0, TAU); c.fill(); ink(c, 1.5); c.restore();
  // head
  c.fillStyle = '#d9a47b'; c.beginPath(); c.arc(0, -53, 10.5, 0, TAU); c.fill(); ink(c, 2.4);
  c.fillStyle = 'rgba(150,110,80,.35)'; c.beginPath(); c.arc(-6.5, -52, 4.2, Math.PI * .55, Math.PI * 1.55); c.fill();
  c.fillStyle = '#231d19'; c.beginPath(); c.arc(0, -55, 11, Math.PI * 1.01, Math.PI * 1.99); c.quadraticCurveTo(9, -61, 12, -50.5); c.quadraticCurveTo(4, -57, -3.5, -57); c.quadraticCurveTo(-8, -55, -10, -50); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(15,12,10,.8)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -54, 10.5, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  c.fillStyle = '#1e1a17'; c.beginPath(); c.arc(-3.2, -52, 1.35, 0, TAU); c.arc(3.8, -52, 1.35, 0, TAU); c.fill();
  c.strokeStyle = '#1f1715'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(5.8, -53.5); c.lineTo(5.8, -46.5); c.moveTo(3.3, -50); c.lineTo(8.3, -50); c.stroke();
  c.strokeStyle = 'rgba(70,35,25,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-.5, -46); c.quadraticCurveTo(2, -44.5, 4.5, -46.2); c.stroke();
  c.restore();
}
function drawAimGuide(c, t) {
  if (state !== 'play' || !zone || player.dead) return;
  const sq = player.squirrel > 0, tg = player.target;
  if (tg) {
    const sx = player.x + Math.cos(player.aim) * 24, sy = player.y - 32 + Math.sin(player.aim) * 24;
    c.save(); c.strokeStyle = sq ? 'rgba(255,236,170,.4)' : 'rgba(255,220,150,.26)'; c.lineWidth = 1.5; c.setLineDash([3, 8]); c.beginPath(); c.moveTo(sx, sy); c.lineTo(tg.x, tg.y); c.stroke(); c.setLineDash([]);
    const rr2 = Math.max(15, tg.r + 7 + Math.sin(t * 5) * 1.5);
    c.strokeStyle = sq ? '#fff0b8' : '#ffd071'; c.lineWidth = 2.4; c.shadowColor = 'rgba(255,200,90,.8)'; c.shadowBlur = 8;
    c.beginPath(); c.arc(tg.x, tg.y, rr2, 0, TAU); c.stroke(); c.shadowBlur = 0;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t * .6 + Math.PI / 4; c.beginPath(); c.moveTo(tg.x + Math.cos(a) * (rr2 + 3), tg.y + Math.sin(a) * (rr2 + 3)); c.lineTo(tg.x + Math.cos(a) * (rr2 + 9), tg.y + Math.sin(a) * (rr2 + 9)); c.stroke(); }
    c.fillStyle = '#fff6dd'; c.beginPath(); c.arc(tg.x, tg.y, 2.2, 0, TAU); c.fill();
    c.restore();
  } else if (mouse.active && !IS_TOUCH) {
    const mw = mouseWorld();
    c.save(); c.strokeStyle = 'rgba(255,240,214,.75)'; c.lineWidth = 2;
    c.beginPath(); c.arc(mw.x, mw.y, 9, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(mw.x - 15, mw.y); c.lineTo(mw.x - 5, mw.y); c.moveTo(mw.x + 5, mw.y); c.lineTo(mw.x + 15, mw.y); c.moveTo(mw.x, mw.y - 15); c.lineTo(mw.x, mw.y - 5); c.moveTo(mw.x, mw.y + 5); c.lineTo(mw.x, mw.y + 15); c.stroke(); c.restore();
  }
}
function drawShots(c, t) {
  for (const b of bullets) {
    const tx = b.x - b.vx * .018, ty = b.y - b.vy * .018;
    c.save(); c.lineCap = 'round';
    if (b.sq) { c.strokeStyle = 'rgba(255,206,110,.28)'; c.lineWidth = 11; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke(); }
    c.strokeStyle = b.sq ? '#ffe08a' : '#fff0d2'; c.lineWidth = b.sq ? 4.2 : 2.8; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, b.y, b.sq ? 3.4 : 2.4, 0, TAU); c.fill(); c.restore();
  }
  for (const j of jars) {
    c.save(); c.strokeStyle = 'rgba(245,230,200,.22)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(j.x - j.vx * .05, j.y - j.vy * .05); c.lineTo(j.x, j.y); c.stroke();
    c.translate(j.x, j.y); c.rotate(j.spin);
    c.fillStyle = 'rgba(244,230,204,.92)'; rr(c, -6, -8, 12, 16, 4); c.fill(); ink(c, 2);
    c.fillStyle = 'rgba(255,255,255,.65)'; c.fillRect(-3.6, -5, 2.2, 9);
    c.fillStyle = j.fromBoss ? '#e8a33d' : '#8a6a45'; rr(c, -5.5, -11, 11, 4.5, 1.5); c.fill(); ink(c, 1.5);
    c.restore();
  }
  for (const p of particles) {
    c.globalAlpha = clamp(p.life / p.max, 0, 1); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
function drawFloatingTexts(c) {
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (const t of floatTexts) {
    c.globalAlpha = clamp(t.life / .35, 0, 1);
    c.font = '900 ' + t.size + 'px system-ui, sans-serif';
    c.strokeStyle = 'rgba(10,8,6,.85)'; c.lineWidth = 4; c.strokeText(t.txt, t.x, t.y);
    c.fillStyle = t.c; c.fillText(t.txt, t.x, t.y);
  }
  c.globalAlpha = 1; c.textAlign = 'left';
}
function drawAmbient(c, z, def, t) {
  if (def.time !== 'golden') {
    for (const ff of z.fireflies) {
      const x = ff.x + Math.sin(t * ff.s + ff.p) * 16, y = ff.y + Math.cos(t * ff.s * .7 + ff.p) * 10;
      if (!vis(x, y, 12)) continue;
      const a = .25 + .55 * (.5 + .5 * Math.sin(t * 2 * ff.s + ff.p));
      const g = c.createRadialGradient(x, y, 0, x, y, 10); g.addColorStop(0, 'rgba(255,236,150,' + a * .7 + ')'); g.addColorStop(1, 'rgba(255,236,150,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 10, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,248,200,' + a + ')'; c.beginPath(); c.arc(x, y, 1.9, 0, TAU); c.fill();
    }
  }
  if (def.time === 'night') {
    c.save();
    c.fillStyle = 'rgba(7,11,28,.15)'; c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(player.x, player.y - 14, 12, player.x, player.y - 14, 290);
    g.addColorStop(0, 'rgba(255,210,140,.13)'); g.addColorStop(.55, 'rgba(255,190,110,.05)'); g.addColorStop(1, 'rgba(255,190,110,0)');
    c.fillStyle = g; c.fillRect(player.x - 300, player.y - 310, 600, 600);
    c.restore();
  }
  if (def.time === 'golden') {
    c.save(); const g = c.createRadialGradient(view.x1, view.y0, 60, view.x1, view.y0, Math.max(view.x1 - view.x0, view.y1 - view.y0) * 1.1);
    g.addColorStop(0, 'rgba(255,190,110,.13)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0); c.restore();
  }
}

/* ==========================================================================
   22. SCENE + MAIN LOOP
   ========================================================================== */
function drawProps(c, z, def, t) {
  if (z.gates.length) drawFenceGates(c, z, def, t);
  for (const tr of (def.trailers || [])) {
    if (vis(tr.x + tr.w / 2, tr.y + tr.h / 2, Math.max(tr.w, tr.h) * .7 + 40)) drawTrailer(c, tr, t, def.time === 'night');
  }
  for (const p of (def.props || [])) {
    const cx = p.x + (p.w || 150) / 2, cy = p.y + (p.h || 60) / 2;
    if (!vis(cx, cy, (p.w || 170) + 60)) continue;
    if (p.type === 'table') drawTable(c, p, t);
    else if (p.type === 'sign') drawSign(c, p);
    else if (p.type === 'log') drawLog(c, p);
    else if (p.type === 'stand') drawStand(c, p);
    else if (p.type === 'booth') drawBooth(c, p);
    else if (p.type === 'bleacher') drawBleacher(c, p);
    else if (p.type === 'bale') drawBale(c, p);
    else if (p.type === 'stage') drawStage(c, p, t);
  }
  for (const s of (def.stringLights || [])) drawString(c, s.pts, t, def.time === 'night', true);
  if (def.arenaPoles && def.arena) {
    const a = def.arena;
    const poles = def.arenaPoles.map(d => {
      const ang = d * Math.PI / 180;
      return [a.x + Math.cos(ang) * (a.r + 44), a.y + Math.sin(ang) * (a.r + 44) - 8];
    });
    for (const p of poles) drawPole(c, p[0], p[1] + 46);
    for (let i = 0; i < poles.length - 1; i++) { if (i === 4) continue; drawString(c, [poles[i], poles[i + 1]], t, true, false); }
    drawString(c, [poles[poles.length - 1], poles[0]], t, true, false);
  }
  drawTrees(c, z, t);
  if (z.gates.length) drawGateLeaves(c, z, t);
  drawLanternPoles(c, z, t);
}
function render(ts) {
  if (!zone) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
  const def = ZONE_DEFS[zoneIdx], t = ts / 1000;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  view.x0 = cam.x - 80; view.y0 = cam.y - 80; view.x1 = cam.x + W / zoom + 80; view.y1 = cam.y + H / zoom + 80;
  const sx = cam.shake ? (Math.random() * 2 - 1) * cam.shake : 0, sy = cam.shake ? (Math.random() * 2 - 1) * cam.shake : 0;
  ctx.save(); ctx.scale(zoom, zoom); ctx.translate(-cam.x + sx / zoom, -cam.y + sy / zoom);
  drawGround(ctx, zone, def, t);
  drawProps(ctx, zone, def, t);
  const list = [];
  for (const f of zone.flamingos) if (vis(f.x, f.y, 50)) list.push({ y: f.y, fn: () => drawFlamingo(ctx, f, t) });
  for (const it of zone.pickups) if (vis(it.x, it.y, 40)) list.push({ y: it.y, fn: () => drawPickup(ctx, it, t) });
  for (const n of zone.npcs) if (vis(n.x, n.y, 130)) list.push({ y: n.y, fn: () => drawNpc(ctx, n, t) });
  for (const e of zone.enemies) if (!e.dead && vis(e.x, e.y, 100)) list.push({ y: e.y, fn: () => drawEnemy(ctx, e, t) });
  if (zone.boss && !zone.boss.defeated && vis(zone.boss.x, zone.boss.y, 140)) list.push({ y: zone.boss.y, fn: () => drawBoss(ctx, zone.boss, t) });
  for (const l of zone.lanterns) if (l.lit && vis(l.x, l.y, 70)) list.push({ y: l.y + 48, fn: () => drawLantern(ctx, l, t) });
  list.push({ y: player.y, fn: () => drawPlayer(ctx, t) });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) o.fn();
  drawAimGuide(ctx, t);
  drawShots(ctx, t);
  drawFloatingTexts(ctx);
  drawAmbient(ctx, zone, def, t);
  ctx.restore();
}
let raf = 0;
function frame(ts) {
  const dt = Math.min(.05, Math.max(.001, (ts - lastT) / 1000));
  lastT = ts; now = ts / 1000;
  if (state === 'play') update(dt);
  render(ts);
  if (zone) {
    updateHUD(); updatePrompt(); updateObjective(); updateBossbar();
  }
  raf = requestAnimationFrame(frame);
}
window.addEventListener('resize', () => {
  resize();
  if (zone) {
    const def = ZONE_DEFS[zoneIdx];
    cam.x = clamp(cam.x, 0, Math.max(0, def.w - W / zoom));
    cam.y = clamp(cam.y, 0, Math.max(0, def.h - H / zoom));
  }
});

function boot() {
  resize();
  updateSoundIcon();
  btnContinue.classList.toggle('hide', !loadSave());
  if (new URLSearchParams(location.search).has('debug')) {
    window.__CD = {
      get state() { return state; }, get zoneIdx() { return zoneIdx; }, get zone() { return zone; },
      get player() { return player; }, get prog() { return prog; },
      start() { startNewGame(); }, skip() { let n = 0; while (dlg && n++ < 80) advanceDialogue(); },
      tp(x, y) { player.x = x; player.y = y; updateCamera(1); },
      zoneAt(i, x, y) { hideOverlays(); enterZone(i, x, y); player.hp = 100; setState('play'); },
      popLanterns() { if (!zone || !zone.boss) return 0; let n = 0; for (const l of zone.lanterns) if (l.lit) { popLantern(l, {}); n++; } return n; },
      bossHits(n) { const b = zone && zone.boss; if (!b || !b.active || b.defeated) return null; for (let i = 0; i < (n || b.hitsPerPhase); i++) { if (b.defeated || !b.active) break; b.invuln = 0; damageBoss(b, { x: b.x, y: b.y - 10, vx: 1, vy: 0, dmg: 1, sq: false }); } return { phase: b.phase, hits: b.hits, defeated: b.defeated }; },
      fire() { player.fireCd = 0; attemptFire(); },
      killAll() { if (!zone) return; for (const e of zone.enemies.slice()) if (!e.dead) hitEnemy(e, { x: e.x, y: e.y, vx: 1, vy: 0, dmg: 99, sq: false }); },
      collectZone() { if (!zone) return; for (const f of zone.flamingos.slice()) collectFlamingo(f); },
      openGate() { if (!zone) return; for (const g of zone.gates) if (!g.open) popLock(g, {}); },
      hurt(n) { player.invuln = 0; damagePlayer(n || 100, player.x - 10, player.y); },
      end() { finishGame(); }, revive, save: saveGame, focus: tryFocus, dash: doDash
    };
  }
  requestAnimationFrame(frame);
}
boot();
})();

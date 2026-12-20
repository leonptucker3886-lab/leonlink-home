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
    case 'spark': tone(1250, .14, 'sawtooth', .06, 2400); noise(.08, .06, 2600, 'highpass'); break;
    case 'nova': tone(220, .35, 'triangle', .1, 880); noise(.22, .08, 900, 'bandpass'); break;
    case 'decoy': [784, 988, 784].forEach((f, i) => tone(f, .16, 'sine', .07, 0, i * .07)); break;
    case 'mend': [523, 659, 784].forEach((f, i) => tone(f, .3, 'sine', .06, 0, i * .09)); break;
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
    gates: [{ id: 'z2_gate', x: 1920, y: 430, w: 44, h: 150, lock: { x: 1912, y: 505 } }],
    fence: { x: 1942, gapTop: 430, gapBot: 580 },
    exit: { x: 1912, y: 455, w: 62, h: 100, to: 3 },
    boss: {
      id: 'z2_boss', x: 1040, y: 612, r: 30, phases: 3, hitsPerPhase: 4,
      lanterns: [{ x: 880, y: 540 }, { x: 1200, y: 540 }, { x: 1040, y: 690 }],
      addSpawns: [[840, 760], [1240, 760]]
    },
    leftExit: { x0: 0, x1: 46, y0: 1140, y1: 1480, to: 1 }
  }
  ,{
    id: 'creek', name: 'Creek Bend', tag: 'CREEK BEND', kicker: 'CHAPTER FOUR', sub: 'Ali and the Low Water',
    time: 'golden', seed: 41, w: 2200, h: 1500, treeCount: 44,
    art: { base:'#33513a', patch:['#3e5f43','#2a4530','#4a6d4a','#223c28'], path:'#8a7a58', pathEdge:'#4d4230', pathInner:'#9c8c68', grass:'#6d9452', flower:['#f1d27a','#bfe3ea','#f3ead8'], leaf:['#7c6a3d','#5d7c42','#8a5a36'] },
    paths: [{ w: 118, pts: [[110,1300],[340,1220],[560,1100],[760,960],[980,900],[1200,820],[1420,700],[1640,560],[1860,430],[2050,330],[2180,300]] }],
    start: { x: 180, y: 1270 }, startFace: -0.4,
    spawns: { fromNext: { x: 2030, y: 320 } },
    pond: { x: 620, y: 520, rx: 190, ry: 100 },
    trailers: [{ x: 1500, y: 1050, w: 240, h: 112, body:'#d5cdb4', trim:'#5a6b72', roof:'#4e5e66', doorX:.5, glow:true }],
    props: [
      { type:'stand', x:300, y:1080, w:130, h:112, solid:true },
      { type:'log', x:900, y:1180, w:150, h:34, solid:true },
      { type:'sign', x:250, y:1400, label:'BUNNY MAN\'S FIELD', sub:'<- BACK WEST', dir:-1 },
      { type:'sign', x:1930, y:210, label:'COUNTY FAIRGROUNDS', sub:'RIDES CLOSED · BUNNIES OPEN ->', dir:1 }
    ],
    stringLights: [{ pts:[[320,1040],[470,1000],[620,1040]], pole:true }],
    solids: [],
    npcs: [{ id:'ali', x:430, y:1160, name:'Ali', portrait:'/img/sun-n-fun/ali.jpg', look:'ali' }],
    flamingos: [{id:'z3_f0',x:560,y:330},{id:'z3_f1',x:1250,y:1150},{id:'z3_f2',x:1880,y:620}],
    enemies: [
      {id:'z3_e0',type:'runner',x:760,y:980},{id:'z3_e1',type:'tosser',x:980,y:760},
      {id:'z3_e2',type:'goon',x:1240,y:860},{id:'z3_e3',type:'runner',x:1480,y:680},
      {id:'z3_e4',type:'tosser',x:1720,y:520},{id:'z3_e5',type:'brute',x:1980,y:380}
    ],
    items: [
      {id:'z3_i0',type:'bandage',x:700,y:1120},{id:'z3_i1',type:'caps',x:1080,y:640},
      {id:'z3_i2',type:'bandage',x:1560,y:880},{id:'z3_i3',type:'caps',x:1840,y:760},
      {id:'z3_i4',type:'caps',x:420,y:760},{id:'z3_i5',type:'bandage',x:2040,y:520}
    ],
    gates: [{ id:'z3_gate', x:2120, y:230, w:44, h:150, lock:{x:2112,y:305} }],
    fence: { x:2142, gapTop:230, gapBot:380 },
    exit: { x:2110, y:255, w:66, h:100, to:4 },
    leftExit: { x0:0, x1:46, y0:1140, y1:1460, to:2 }
  },
  {
    id: 'fair', name: 'County Fairgrounds', tag: 'FAIRGROUNDS', kicker: 'CHAPTER FIVE', sub: 'Clyde Runs the Midway',
    time: 'sunset', seed: 53, w: 2200, h: 1500, treeCount: 20,
    art: { base:'#3d4a33', patch:['#48573c','#333f2b','#55663f','#2b3724'], path:'#97835e', pathEdge:'#55482f', pathInner:'#aa966e', grass:'#718c4a', flower:['#f3d68c','#e88ca0','#f0c7c7'], leaf:['#b5672f','#c98a3c','#8f4e28'] },
    paths: [{ w: 150, pts: [[110,1320],[420,1240],[720,1120],[1020,980],[1300,840],[1560,680],[1820,500],[2050,360],[2180,320]] }],
    start: { x: 180, y: 1290 }, startFace: -0.4,
    spawns: { fromNext: { x: 2030, y: 340 } },
    trailers: [],
    props: [
      { type:'booth', x:360, y:1040, w:130, h:92, solid:true },
      { type:'booth', x:880, y:760, w:130, h:92, solid:true },
      { type:'booth', x:1420, y:520, w:130, h:92, solid:true },
      { type:'bleacher', x:520, y:420, w:240, h:100, solid:true },
      { type:'bale', x:1180, y:1180, w:92, h:52, solid:true },
      { type:'table', x:1720, y:900, w:110, h:36, solid:true },
      { type:'sign', x:250, y:1420, label:'CREEK BEND', sub:'<- BACK WEST', dir:-1 },
      { type:'sign', x:1930, y:220, label:'LANTERN HOLLOW', sub:'LAST LIGHT ->', dir:1 }
    ],
    stringLights: [
      { pts:[[380,1000],[560,950],[740,1000]], pole:true },
      { pts:[[900,720],[1080,670],[1260,720]], pole:true },
      { pts:[[1440,480],[1620,430],[1800,480]], pole:true }
    ],
    solids: [],
    npcs: [{ id:'clyde', x:470, y:1160, name:'Clyde', portrait:'/img/sun-n-fun/clyde.jpg', look:'clyde' }],
    flamingos: [{id:'z4_f0',x:640,y:300},{id:'z4_f1',x:1120,y:1260},{id:'z4_f2',x:1960,y:760}],
    enemies: [
      {id:'z4_e0',type:'runner',x:700,y:1080},{id:'z4_e1',type:'tosser',x:940,y:900},
      {id:'z4_e2',type:'runner',x:1220,y:820},{id:'z4_e3',type:'tosser',x:1500,y:640},
      {id:'z4_e4',type:'brute',x:1780,y:500},{id:'z4_e5',type:'runner',x:1960,y:430}
    ],
    items: [
      {id:'z4_i0',type:'bandage',x:560,y:1220},{id:'z4_i1',type:'caps',x:1020,y:700},
      {id:'z4_i2',type:'bandage',x:1340,y:1020},{id:'z4_i3',type:'caps',x:1660,y:760},
      {id:'z4_i4',type:'caps',x:760,y:560},{id:'z4_i5',type:'bandage',x:2050,y:560}
    ],
    gates: [{ id:'z4_gate', x:2120, y:240, w:44, h:150, lock:{x:2112,y:315} }],
    fence: { x:2142, gapTop:240, gapBot:390 },
    exit: { x:2110, y:265, w:66, h:100, to:5 },
    leftExit: { x0:0, x1:46, y0:1160, y1:1480, to:3 }
  },
  {
    id: 'hollow', name: 'Lantern Hollow', tag: 'LANTERN HOLLOW', kicker: 'CHAPTER SIX', sub: 'The Last Yard Sale',
    time: 'night', seed: 67, w: 2000, h: 1500, treeCount: 36,
    art: { base:'#22332a', patch:['#2a4033','#1b2a21','#324c3a','#16241b'], path:'#6e5a3d', pathEdge:'#3d3121', pathInner:'#806a48', grass:'#47684a', flower:['#f0d58a','#d7c9e8','#e8a06a'], leaf:['#3a3223','#4a3b25','#5b4930'] },
    paths: [{ w: 124, pts: [[100,1330],[360,1210],[610,1080],[820,880],[1000,700],[1040,610]] }],
    start: { x: 180, y: 1300 }, startFace: -0.55,
    spawns: { fromNext: { x: 200, y: 1290 } },
    arena: { x: 1040, y: 600, r: 340 },
    trailers: [{ x: 150, y: 420, w: 240, h: 112, body:'#cfc4a8', trim:'#6f5a72', roof:'#55465e', doorX:.5, glow:true }],
    props: [
      { type:'booth', x:100, y:1098, w:120, h:86, solid:true },
      { type:'bleacher', x:1460, y:928, w:230, h:98, solid:true },
      { type:'bale', x:555, y:610, w:92, h:52, solid:true },
      { type:'bale', x:1475, y:492, w:92, h:52, solid:true },
      { type:'stage', x:720, y:55, w:640, h:180 },
      { type:'sign', x:248, y:1436, label:'FAIRGROUNDS', sub:'<- BACK WEST', dir:-1 }
    ],
    stringLights: [{ pts:[[160,1060],[320,1010],[480,1060]], pole:true }],
    arenaPoles: [-90,-45,0,45,90,170,210,245],
    solids: [{ t:'r', x:742, y:84, w:596, h:140 }],
    npcs: [{ id:'april', x:330, y:1160, name:'April', portrait:'/img/sun-n-fun/april.jpg', look:'april' }],
    flamingos: [{id:'z5_f0',x:300,y:1400},{id:'z5_f1',x:1640,y:1150},{id:'z5_f2',x:1720,y:330}],
    enemies: [
      {id:'z5_e0',type:'runner',x:610,y:1090},{id:'z5_e1',type:'tosser',x:630,y:860},
      {id:'z5_e2',type:'runner',x:760,y:990},{id:'z5_e3',type:'brute',x:520,y:760}
    ],
    items: [
      {id:'z5_i0',type:'bandage',x:430,y:1260},{id:'z5_i1',type:'bandage',x:470,y:1010},
      {id:'z5_i2',type:'bandage',x:1500,y:1210},{id:'z5_i3',type:'bandage',x:1760,y:470},
      {id:'z5_i4',type:'caps',x:430,y:1360},{id:'z5_i5',type:'caps',x:860,y:1120},
      {id:'z5_i6',type:'caps',x:1620,y:760}
    ],
    gates: [],
    boss: { id:'z5_boss', x:1040, y:612, r:32, phases:5, hitsPerPhase:4,
      lanterns:[{x:880,y:540},{x:1200,y:540},{x:1040,y:690}], addSpawns:[[840,760],[1240,760]] },
    leftExit: { x0:0, x1:46, y0:1140, y1:1480, to:4 }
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
const TOTAL_FLAM = ZONE_DEFS.reduce((a,d)=>a+(d.flamingos||[]).length,0);
const TREASURES = [
 ['Taser (One Item Left)','Traded for a chair. Do not ask.'],['Brass Padlock, Spare','Somebody in this county respects a rifle.'],['Yard-Sale Price Tag','Marked down from priceless.'],
 ['Creek Glass','Green as bottle light.'],['Marcus\'s Cap','He will deny losing it.'],['Trash-Lid Shield','Dented with intent.'],
 ['Lantern, Unlit','It remembers being brave.'],['Mason Jar, Empty','The war, in miniature.'],['Bunny Ear, Left','The other one is still out there.'],
 ['Ali\'s Wrench','She fixed the creek with this. Probably.'],['Low-Water Marker','The creek keeps its own ledger.'],['Pink Feather, Real','Not plastic. Courtney checks twice.'],
 ['Fair Ribbon, Blue','First place, something.'],['Clyde\'s Ledger','Every cap accounted for. Twice.'],['Midway Ticket Stub','Admit one. No refunds.'],
 ['April\'s Set List','Last song underlined three times.'],['Hollow Lantern','The last light in the hollow.'],['The Car Keys','They were in the middle flamingo all along.']
];
const TREASURE_SPOTS = [[300,420],[1500,1200],[900,300],[500,500],[1700,1000],[900,600],[420,700],[1700,900],[600,300],[900,420],[1600,1240],[420,900],[900,340],[1600,1100],[500,800],[520,520],[1700,1240],[760,420]];
ZONE_DEFS.forEach((d,zi)=>{ for(let i=0;i<3;i++){ const idx=zi*3+i; d.items.push({id:'tr'+idx,type:'treasure',treasure:idx,x:TREASURE_SPOTS[idx][0],y:TREASURE_SPOTS[idx][1]}); } });

/* ==========================================================================
   5. PROGRESS / SAVE
   ========================================================================== */
const SAVE_KEY = 'courtney_adventure_save_v2';
function newProgress() {
  return {
    v: 2, zone: 0, x: null, y: null, hp: 100, focus: 0, caps: 0,
    flamingos: {}, gates: {}, defeated: {}, taken: {}, talked: {},
    bossDefeated: false, bosses: {}, completed: false, time: 0, shots: 0, hits: 0, deaths: 0,
    treasures: {}, upgrades: {}, ach: {}, difficulty: 'county', loop: 0, unlocked: 0,
    visits: {}, dailyDone: '', quests: {}, eventSeen: {}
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
    const merged = Object.assign(base, o, {
      flamingos: o.flamingos || {}, gates: o.gates || {}, defeated: o.defeated || {},
      taken: o.taken || {}, talked: o.talked || {}, bosses: o.bosses || {},
      treasures: o.treasures || {}, upgrades: o.upgrades || {}, ach: o.ach || {},
      visits: o.visits || {}, quests: o.quests || {}, eventSeen: o.eventSeen || {}
    });
    if (o.bossDefeated && !merged.bosses.z2_boss) merged.bosses.z2_boss = true;
    return merged;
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
  boss: { hp: 12, r: 30, speed: 34, aggro: 9999 },
  runner: { hp: 2, r: 14, speed: 138, aggro: 460, dmg: 9 },
  tosser: { hp: 3, r: 15, speed: 80, aggro: 600, dmg: 12 }
};
const DIFF = {
  story: { name: 'Story', hp: 0.75, dmg: 0.6, caps: 1, glow: 400, bossHits: 3, bonusHp: 0 },
  county: { name: 'County', hp: 1, dmg: 1, caps: 1, glow: 700, bossHits: 4, bonusHp: 1 },
  nightmare: { name: 'Nightmare', hp: 1.5, dmg: 1.5, caps: 2, glow: 1400, bossHits: 6, bonusHp: 1 }
};
function diff() { return DIFF[prog.difficulty] || DIFF.county; }
function up(id) { return (prog.upgrades && prog.upgrades[id]) || 0; }
function clipSize() { return CLIP + up('clip'); }
function maxHp() { return 100 + up('vest') * 25; }
function moveSpeed() { return 206 * (1 + up('boots') * 0.12); }
function maxMana() { return 100 + up('flask') * 25; }
function manaRegen() { return 6 + up('charm') * 2; }
const SHOP = [
  { id: 'clip', name: 'Extended Clip', desc: '+1 round before reload', cost: 12, max: 2 },
  { id: 'boots', name: 'Creek Boots', desc: '+12% move speed', cost: 10, max: 2 },
  { id: 'vest', name: 'Yard-Sale Vest', desc: '+25 max grit', cost: 14, max: 2 },
  { id: 'focus', name: 'Squirrel Charm', desc: 'Focus builds 35% faster', cost: 10, max: 2 },
  { id: 'dash', name: 'Light Step', desc: 'Dash recharges 30% faster', cost: 8, max: 2 },
  { id: 'flask', name: 'Moonshine Flask', desc: '+25 max mana for spells', cost: 12, max: 2 },
  { id: 'charm', name: 'Creek Charm', desc: '+2 mana per second', cost: 10, max: 2 }
];
const ACH = [
  ['first-bird','First Bird Home','Rescue a flamingo',500],['nine','Nine for Nine','Rescue nine flamingos',900],
  ['eighteen','Every Bird in the County','Rescue all eighteen flamingos',2500],
  ['midboss','Field Cleared','Beat Bunny Man in his field',900],['final','Last Light','Beat Bunny Man in Lantern Hollow',1800],
  ['treasure6','Yard-Sale Eye','Find six treasures',700],['treasure18','The Whole Table','Find all eighteen treasures',2500],
  ['shopper','Caps Well Spent','Buy an upgrade',500],['nightmare','Nightmare County','Finish on Nightmare',3000],
  ['loop','County Loop','Start a New Game+ loop',900],['daily','Daily County','Finish a daily challenge',700],
  ['sharpshooter','Sharpshooter','Finish at 70% accuracy or better',1200]
];
let zoneEvent = null;
const EVENTS = [
  { id:'golden', name:'Golden Hour', desc:'Caps pay double in this chapter.' },
  { id:'squirrel', name:'Squirrel Weather', desc:'Focus builds twice as fast here.' },
  { id:'quiet', name:'Quiet Morning', desc:'Courtney catches her breath: +30 grit.' },
  { id:'patrol', name:'Bunny Patrol', desc:'Two extra Bunny Men are working this chapter. They pay caps.' },
  { id:'jarrain', name:'Jar Rain', desc:'Slingers throw faster. Their caps are worth double.' }
];
function grantAch(id) {
  if (!prog.ach) prog.ach = {};
  if (prog.ach[id]) return;
  const a = ACH.find(x => x[0] === id); if (!a) return;
  prog.ach[id] = Date.now();
  showToast('Achievement: ' + a[1] + ' (+' + a[3] + ' Glow signed in)', 3);
  sfx('flamingo');
  if (window.LLCollection && LLCollection.earnGlow) LLCollection.earnGlow(a[3], 'courtney achievement ' + id, 'courtney-ach-' + id);
  saveGame();
}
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
  backpedaling: false, firingRecent: false, lastFireT: -9,
  walkPhase: 0, moving: false, dead: false
};
/* Yard-sale witchery. Mana is separate from Focus so the two systems
   alternate instead of stacking on one bar. Spells never pop lanterns,
   locks, or the boss shield. */
const SPELLS = [
  { id: 'spark', name: 'Bottle-Rocket Spark', short: 'SPARK', unlock: 0, cost: 20, cd: 3, key: '1' },
  { id: 'nova', name: 'Lantern Nova', short: 'NOVA', unlock: 2, cost: 35, cd: 8, key: '2' },
  { id: 'decoy', name: 'Flamingo Decoy', short: 'DECOY', unlock: 3, cost: 30, cd: 12, key: '3' },
  { id: 'mend', name: 'Creek Mend', short: 'MEND', unlock: 5, cost: 45, cd: 30, key: '4' }
];
const magic = { mana: 100, delay: 0, cds: { spark: 0, nova: 0, decoy: 0, mend: 0 }, decoy: null, mendT: 0 };
function spellUnlocked(sp) { return Math.max(zoneIdx, prog.unlocked || 0) >= sp.unlock; }

function makeEnemy(e) {
  const st = ENEMY_STATS[e.type] || ENEMY_STATS.goon;
  /* County/Nightmare regulars take one extra hit from Chapter Two on, so a
     kited pack lives long enough to arrive. Chapter One stays gentle. */
  const bonusHp = zoneIdx >= 1 ? (diff().bonusHp || 0) : 0;
  const fullHp = Math.max(1, Math.round(st.hp * diff().hp * (1 + (prog.loop || 0) * 0.35))) + bonusHp;
  return {
    id: e.id, kind: 'enemy', type: e.type, x: e.x, y: e.y, homeX: e.x, homeY: e.y,
    hp: fullHp, maxhp: fullHp, r: st.r, st, aggro: false, hurt: 0, dead: false, rush: false,
    windup: 0, windCd: rnd(0.2, 1.0), throwCd: rnd(0.7, 1.5), chargeCd: rnd(1.0, 2.0),
    charging: 0, chargeDx: 0, chargeDy: 0, chargeRoll: 0, stun: 0, knockX: 0, knockY: 0, slowT: 0,
    lungeTele: 0, lungeT: 0, lungeCd: rnd(0.4, 1.2), lungeDx: 0, lungeDy: 0, lungeSpd: 380, lungeDur: 0.38, noCaps: false,
    bob: rnd(0, 6), face: -1, strafeDir: Math.random() < 0.5 ? -1 : 1, strafeT: rnd(1, 2.5), persist: true
  };
}
function makeBoss(b) {
  return {
    id: b.id, kind: 'boss', x: b.x, y: b.y, homeX: b.x, homeY: b.y, r: b.r,
    phase: 0, phases: b.phases, hits: 0, hitsPerPhase: diff().bossHits || b.hitsPerPhase,
    hp: b.phases * (diff().bossHits || b.hitsPerPhase), maxhp: b.phases * (diff().bossHits || b.hitsPerPhase),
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
    id: it.id, kind: 'pickup', type: it.type, treasure: it.treasure, x: it.x, y: it.y, r: 16, seed: Math.random() * 10
  }));
  zone.npcs = (def.npcs || []).map(n => Object.assign({ kind: 'npc', r: 17, talked: !!prog.talked[n.id] }, n));
  zone.enemies = (def.enemies || []).filter(e => !prog.defeated[e.id]).map(makeEnemy);
  zone.lanterns = [];
  zone.adds = [];
  zone.encounterStarted = false;
  zone.boss = (def.boss && !(prog.bosses && prog.bosses[def.boss.id])) ? makeBoss(def.boss) : null;
  player.x = x; player.y = y; player.vx = 0; player.vy = 0; player.r = 14;
  player.hp = prog.hp > 0 ? prog.hp : 100;
  player.facing = def.startFace !== undefined ? def.startFace : -0.5;
  player.aim = player.facing; player.target = null; player.moving = false;
  player.invuln = 1.0; player.dashT = 0; player.dashCd = 0; player.dashDx = 0; player.dashDy = -1;
  player.fireCd = 0; player.reloadT = 0; player.clip = clipSize(); player.squirrel = 0; player.dead = false;
  magic.decoy = null; magic.mendT = 0; magic.mana = Math.min(magic.mana, maxMana());
  prog.zone = i; prog.x = Math.round(x); prog.y = Math.round(y); prog.hp = player.hp;
  prog.unlocked = Math.max(prog.unlocked || 0, i);
  prog.visits = prog.visits || {}; prog.visits[def.id] = (prog.visits[def.id] || 0) + 1;
  /* The day's event for a chapter is fixed: re-entering cannot re-roll it,
     and its one-time benefits (Quiet heal, Patrol caps) pay only on the
     first entry that day. */
  const seedStr = def.id + '|' + new Date().toDateString() + '|' + (prog.loop || 0);
  let hh = 2166136261; for (let ci = 0; ci < seedStr.length; ci++) { hh ^= seedStr.charCodeAt(ci); hh = Math.imul(hh, 16777619); }
  zoneEvent = EVENTS[(hh >>> 0) % EVENTS.length];
  prog.eventSeen = prog.eventSeen || {};
  const firstEventEntry = !prog.eventSeen[seedStr];
  prog.eventSeen[seedStr] = true;
  if (zoneEvent.id === 'quiet' && firstEventEntry) { player.hp = Math.min(maxHp(), player.hp + 30); prog.hp = Math.round(player.hp); }
  if (zoneEvent.id === 'patrol' && firstEventEntry) {
    for (let pi = 0; pi < 2; pi++) {
      const amb = makeEnemy({ id: 'patrol_' + def.id + '_' + pi, type: pi ? 'tosser' : 'runner', x: clamp(x + (pi ? 420 : -420), 80, def.w - 80), y: clamp(y - 260, 80, def.h - 80) });
      amb.persist = false; zone.enemies.push(amb);
    }
  }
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

/* Spell buttons + mana bar, built here so the page shell stays untouched.
   Column sits above the FIRE cluster on phones; keys 1-4 on desktop. */
const spellBar = document.createElement('div');
spellBar.id = 'spellBar';
spellBar.setAttribute('aria-label', 'Spells');
spellBar.style.cssText = 'position:fixed;right:max(10px,env(safe-area-inset-right));bottom:212px;z-index:40;display:none;flex-direction:column;gap:8px;touch-action:none';
const spellBtns = {};
for (const sp of SPELLS) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'spell-btn'; b.dataset.spell = sp.id;
  b.setAttribute('aria-label', sp.name + ', ' + sp.cost + ' mana');
  b.style.cssText = 'width:58px;height:50px;border-radius:14px;border:2px solid rgba(255,210,140,.65);' +
    'background:rgba(24,16,38,.78);color:#ffe9c4;font:800 10px system-ui,sans-serif;letter-spacing:.04em;' +
    'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:0;cursor:pointer;' +
    '-webkit-tap-highlight-color:transparent;touch-action:none';
  b.innerHTML = '<span>' + sp.short + '</span><small style="font-weight:700;opacity:.85">' + sp.cost + ' mana</small>';
  bindTouchButton(b, () => castSpell(sp.id));
  spellBar.appendChild(b); spellBtns[sp.id] = b;
}
document.body.appendChild(spellBar);
const manaWrap = document.createElement('div');
manaWrap.id = 'manaWrap'; manaWrap.setAttribute('aria-label', 'Mana');
manaWrap.style.cssText = 'position:relative;height:9px;margin-top:3px;border-radius:5px;overflow:hidden;background:rgba(10,14,28,.75);border:1px solid rgba(140,170,255,.45)';
manaWrap.innerHTML = '<i id="manaFill" style="position:absolute;left:0;top:0;bottom:0;width:100%;background:linear-gradient(90deg,#5b7cff,#b48cff)"></i>' +
  '<span id="manaText" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:800 8px system-ui,sans-serif;color:#eef2ff;text-shadow:0 1px 2px #000">MANA</span>';
const statCol = document.querySelector('.stat-col');
if (statCol) statCol.appendChild(manaWrap); else if (hud) hud.appendChild(manaWrap);
const manaFill = manaWrap.querySelector('#manaFill'), manaText = manaWrap.querySelector('#manaText');
function updateMagicUI() {
  const show = !!zone && state === 'play';
  spellBar.style.display = show ? 'flex' : 'none';
  manaWrap.style.display = zone && state !== 'title' ? 'block' : 'none';
  if (!show) return;
  manaFill.style.width = clamp(magic.mana / maxMana() * 100, 0, 100).toFixed(1) + '%';
  setText(manaText, 'MANA ' + Math.floor(magic.mana) + '/' + maxMana());
  for (const sp of SPELLS) {
    const b = spellBtns[sp.id], unlocked = spellUnlocked(sp), cd = magic.cds[sp.id];
    b.style.display = unlocked ? 'flex' : 'none';
    if (!unlocked) continue;
    const ready = cd <= 0 && magic.mana >= sp.cost;
    b.style.opacity = ready ? '1' : '.45';
    b.style.borderColor = ready ? 'rgba(255,210,140,.9)' : 'rgba(255,210,140,.35)';
    const label = cd > 0 ? Math.ceil(cd) + 's' : sp.cost + ' mana';
    if (b._label !== label) { b._label = label; b.innerHTML = '<span>' + sp.short + '</span><small style="font-weight:700;opacity:.85">' + label + '</small>'; }
  }
}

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
    if (e.code === 'Digit1') castSpell('spark');
    else if (e.code === 'Digit2') castSpell('nova');
    else if (e.code === 'Digit3') castSpell('decoy');
    else if (e.code === 'Digit4') castSpell('mend');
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
  const sv = loadSave(); if (sv) prog = sv;
  const db = document.querySelector('#btnDiff');
  if (db) db.textContent = 'DIFFICULTY: ' + diff().name.toUpperCase();
  const row = document.querySelector('#chapterRow');
  if (row) {
    row.innerHTML = ZONE_DEFS.map((d,i)=>'<button type="button" data-ch="'+i+'"'+(i<=(prog.unlocked||0)?'':' disabled')+'>'+(i+1)+'. '+d.name+'</button>').join('');
    row.querySelectorAll('[data-ch]').forEach(b=>b.addEventListener('click',()=>{
      hideOverlays(); setState('play');
      const zi=Number(b.getAttribute('data-ch'));
      enterZone(zi, ZONE_DEFS[zi].start.x, ZONE_DEFS[zi].start.y);
      showZoneCard(); saveGame(); refreshUI(true);
    }));
  }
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
  hpFill.style.width = clamp(player.hp / maxHp() * 100, 0, 100).toFixed(1) + '%';
  setText(hpText, String(Math.max(0, Math.ceil(player.hp))));
  const sq = player.squirrel > 0;
  const showClip = sq ? clipSize() : player.clip;
  if (ammoEl._clip !== showClip || ammoEl._sq !== sq) {
    ammoEl._clip = showClip; ammoEl._sq = sq;
    let html = '';
    for (let i = 0; i < clipSize(); i++) html += '<i class="pip' + (i < showClip ? ' on' : '') + '"></i>';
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
  setText(flamCount, totalFlamingos() + '/' + TOTAL_FLAM);
  setText(capCount, String(prog.caps));
  updateMagicUI();
}
function updateObjective() {
  if (!zone || state === 'title') { objectiveEl.classList.add('hide'); return; }
  const bossOn = !!(zone.boss && zone.boss.active && !zone.boss.defeated);
  if (bossOn) { objectiveEl.classList.add('hide'); return; }
  objectiveEl.classList.remove('hide');
  const local = localFlamingos(zoneIdx), all = totalFlamingos(), def = ZONE_DEFS[zoneIdx];
  const g = zone.gates && zone.gates[0];
  let t = '';
  if (def.boss && !(prog.bosses && prog.bosses[def.boss.id])) {
    t = local < 3 ? 'Find 3 flamingos (' + local + '/3) \u00b7 Find Bunny Man' : 'Find Bunny Man';
  } else if (g && !g.open) {
    t = local < 3 ? 'Find 3 flamingos (' + local + '/3) \u00b7 Shoot the brass padlock on the east gate' : 'Shoot the brass padlock on the east gate';
  } else if (def.exit) {
    const next = ZONE_DEFS[def.exit.to];
    t = local < 3 ? 'Gate open \u00b7 ' + local + '/3 flamingos here \u00b7 Head east' : 'Head east to ' + (next ? next.name : 'the next chapter');
  } else {
    t = all < TOTAL_FLAM ? 'Bunny Man is done \u00b7 ' + all + '/' + TOTAL_FLAM + ' flamingos home \u00b7 Keep exploring' : 'Every flamingo home. The county is yours.';
  }
  if (zoneEvent) t += ' \u00b7 ' + zoneEvent.name;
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
  L('Bunny Boy', 'Boss says the war ain\'t over! Boss says bring the lady with the rifle! All eighteen birds, boss says!'),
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
    ? 'Left stick moves. FIRE shoots. USE talks. SPARK is your first spell. Find 3 flamingos and shoot the padlock on the east gate.'
    : 'WASD moves. Mouse aims, click shoots. E talks. Keys 1-4 cast spells as you learn them. Find 3 flamingos and shoot the padlock on the east gate.';
}
function blurActive() { try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {} }

async function startNewGame() {
  if (traveling) return;
  sfx('click'); blurActive();
  const keepDiff = prog.difficulty || 'county';
  prog = newProgress(); prog.difficulty = keepDiff;
  magic.mana = maxMana(); magic.delay = 0; magic.decoy = null; magic.mendT = 0;
  for (const sp of SPELLS) magic.cds[sp.id] = 0;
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
    renderShop();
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
  prog.hp = maxHp(); player.hp = maxHp(); magic.mana = maxMana();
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
  const hints = {1:'The bridge is east. So is the big one with the trash lid.',2:'Bunny Man is somewhere in this field. Watch the lanterns. New spell: Lantern Nova.',3:'Ali is at Creek Bend. Runners are fast. Dash sideways. New spell: Flamingo Decoy.',4:'Clyde runs the midway. Runners on the lanes, tossers in the booths.',5:'April has the last light. Five rounds of Bunny Man past the stage. New spell: Creek Mend.'};
  if (hints[tx]) showToast(hints[tx], 3.2);
  if (zoneEvent) setTimeout(() => showToast(zoneEvent.name + ': ' + zoneEvent.desc, 3), 3400);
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
  prog.hp = maxHp(); prog.x = def.start.x; prog.y = def.start.y; prog.zone = zoneIdx;
  writeSave();
  blurActive();
}
function revive() {
  hideOverlays();
  const def = ZONE_DEFS[zoneIdx];
  player.dead = false; prog.hp = maxHp(); player.hp = maxHp(); magic.mana = maxMana();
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
    L('Courtney', 'They took eighteen flamingos, Leon. Eighteen.'),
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
  return [L('Marcus', 'Gate is open. His field is just past it. Watch the lanterns. And Courtney? Bring back all eighteen. I want to see the yard sale.')];
}
function aliLines() {
  if (!prog.talked.ali) return [
    L('Ali', 'Courtney. Creek is low, Bunny Men are loud, and somebody stole the good lanterns again.'),
    L('Courtney', 'They stole nine more flamingos, Ali. There were eighteen. I had a system.'),
    L('Ali', 'Runners in the bend now. Fast little fellas. Dash sideways, not back. Tosser by the far bank throws like he means it.'),
    L('Courtney', 'And the fairgrounds?'),
    L('Ali', 'Clyde is running the midway like nothing happened. Tell him the creek says hi. Bring me three treasures from this bend and I will make it worth your caps.')
  ];
  const tr = [9,10,11].filter(i => prog.treasures && prog.treasures['tr'+i]).length;
  if (tr >= 3 && !(prog.quests && prog.quests.ali)) { prog.quests.ali = true; prog.caps += 8; return [L('Ali', 'Three treasures. Creek glass, my wrench, and a real feather. Eight caps, Courtney. Fair is fair.')]; }
  return [L('Ali', 'Fairgrounds gate is east. Brute by it has been practicing his charge. Let him miss.')];
}
function clydeLines() {
  if (!prog.talked.clyde) return [
    L('Clyde', 'Step right up. No refunds, no exchanges, flamingos not included.'),
    L('Courtney', 'Clyde. The Bunny Men are using your midway as a road.'),
    L('Clyde', 'Then they owe me rent. Runners on the lanes, tossers in the booths. Watch the string lights, they show you where the lanes bend.'),
    L('Courtney', 'Lantern Hollow after this.'),
    L('Clyde', 'April is there with the last light. Find three fair treasures and the midway pays eight caps. House rules.')
  ];
  const tr = [12,13,14].filter(i => prog.treasures && prog.treasures['tr'+i]).length;
  if (tr >= 3 && !(prog.quests && prog.quests.clyde)) { prog.quests.clyde = true; prog.caps += 8; return [L('Clyde', 'Ribbon, ledger, ticket stub. Eight caps. The midway honors its debts, Courtney.')]; }
  return [L('Clyde', 'East gate, brass lock, same as always. Some things in this county are reliable.')];
}
function aprilLines() {
  if (!prog.talked.april) return [
    L('April', 'You made it to the hollow. He is past the stage, Courtney. Five rounds of him this time.'),
    L('Courtney', 'He had three rounds in the field and lost.'),
    L('April', 'He has been practicing losing slower. Pop the lanterns every time his shield comes back. Squirrel Shot when the adds crowd you.'),
    L('Courtney', 'And after?'),
    L('April', 'After, we put every bird back where it belongs and nobody touches your yard sale again. Three hollow treasures and I will pay eight caps toward the celebration.')
  ];
  const tr = [15,16,17].filter(i => prog.treasures && prog.treasures['tr'+i]).length;
  if (tr >= 3 && !(prog.quests && prog.quests.april)) { prog.quests.april = true; prog.caps += 8; return [L('April', 'Set list, hollow lantern, and the car keys. Eight caps, and Courtney? The keys were the whole point.')]; }
  return [L('April', 'Stage is north. Lanterns first, pride second. Bring them all home.')];
}
async function talkTo(npc) {
  if (state !== 'play') return;
  const lines = npc.id === 'leon' ? leonLines() : npc.id === 'marcus' ? marcusLines() : npc.id === 'ali' ? aliLines() : npc.id === 'clyde' ? clydeLines() : aprilLines();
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
    if (!b.shield && b.invuln <= 0) {
      out.push({ ref: b, x: b.x, y: b.y - 10, r: b.r + 12, weight: 0.95, kind: 'boss' });
    }
  }
  return out;
}
/* They hunt as a pack. A close fight pulls in whoever is near (240px);
   getting shot from long range, or while Courtney backs straight up
   firing, brings the whole zone running. Aggro latches: no giving up. */
function packAggro(src, whole) {
  if (!zone) return;
  for (const o of zone.enemies) {
    if (o.dead || o.aggro) continue;
    if (whole || dist(src.x, src.y, o.x, o.y) <= 240) {
      o.aggro = true;
      addText(o.x, o.y - 38, '!', '#ffb45c', 20);
    }
  }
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
      if (d > (player.backpedaling ? 340 : 780)) continue;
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
      if (d > (player.backpedaling ? 340 : 760)) continue;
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
  prog.focus = clamp(prog.focus + n * (1 + up('focus') * 0.35) * (zoneEvent && zoneEvent.id === 'squirrel' ? 2 : 1), 0, 100);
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
  player.reloadT = 0; player.clip = clipSize();
  sfx('focus'); screenShake(4, 0.2);
  spawnParticles(player.x, player.y - 8, '#ffd071', 24, 260, 0.6, 3.5);
  addText(player.x, player.y - 40, 'SQUIRREL SHOT', '#ffe6ad', 18);
  showToast('Squirrel Shot. Six seconds of pure focus.', 2.2);
  refreshUI(true);
}
function castSpell(id) {
  if (state !== 'play' || !zone || player.dead) return false;
  const sp = SPELLS.find(x => x.id === id);
  if (!sp || !spellUnlocked(sp)) return false;
  if (magic.cds[id] > 0) return false;
  if (magic.mana < sp.cost) { showToast('Not enough mana for ' + sp.name + '.', 1.6); sfx('dry'); return false; }
  const boss = zone.boss && zone.boss.active && !zone.boss.defeated ? zone.boss : null;
  if (id === 'spark') {
    /* Instant hit on the auto-aim enemy (or nearest) within 420. Lanterns
       and locks are never targets; a shielded boss shrugs it off. */
    computeAim();
    let target = null;
    if (player.target && player.target.kind === 'enemy' && dist(player.x, player.y, player.target.ref.x, player.target.ref.y) <= 420) target = player.target.ref;
    if (!target) {
      let bd = 420;
      for (const e of zone.enemies) { if (e.dead) continue; const d = dist(player.x, player.y, e.x, e.y); if (d < bd) { bd = d; target = e; } }
    }
    if (!target && boss && dist(player.x, player.y, boss.x, boss.y) <= 420) {
      if (boss.shield || boss.invuln > 0) { showToast('His shield shrugs off the Spark. Pop the lanterns.', 2); sfx('clank'); return false; }
      target = boss;
    }
    if (!target) { showToast('Spark needs a target within reach.', 1.6); return false; }
    const a = Math.atan2(target.y - 6 - (player.y - 6), target.x - player.x);
    spawnParticles(target.x, target.y - 14, '#ffd071', 16, 240, 0.4, 3);
    spawnParticles(player.x, player.y - 16, '#ff9cc9', 8, 150, 0.35, 2.6);
    if (target === boss) damageBoss(boss, { x: boss.x, y: boss.y - 10, vx: Math.cos(a), vy: Math.sin(a), dmg: 1, sq: false });
    else {
      hitEnemy(target, { x: target.x, y: target.y - 6, vx: Math.cos(a), vy: Math.sin(a), dmg: 1, sq: false });
      if (!target.dead) { target.slowT = 2; target.knockX *= 0.3; target.knockY *= 0.3; addText(target.x, target.y - 48, 'SLOWED', '#9fd8ff', 13); }
    }
    sfx('spark');
  } else if (id === 'nova') {
    /* Close-range panic button: 2 damage and a hard shove inside 180,
       and it clears jars out of the air. Shielded boss takes nothing. */
    let hitAny = false;
    for (const e of zone.enemies.slice()) {
      if (e.dead || dist(player.x, player.y, e.x, e.y) > 180) continue;
      hitAny = true;
      const a = Math.atan2(e.y - player.y, e.x - player.x);
      hitEnemy(e, { x: e.x, y: e.y - 6, vx: Math.cos(a), vy: Math.sin(a), dmg: 2, sq: false });
      if (!e.dead) { e.knockX += Math.cos(a) * 240; e.knockY += Math.sin(a) * 240; }
    }
    const jarsBefore = jars.length;
    jars = jars.filter(j => dist(player.x, player.y, j.x, j.y) > 180);
    if (boss && dist(player.x, player.y, boss.x, boss.y) <= 180 && !boss.shield && boss.invuln <= 0) {
      damageBoss(boss, { x: boss.x, y: boss.y - 10, vx: boss.x - player.x, vy: boss.y - player.y, dmg: 1, sq: false });
      hitAny = true;
    }
    spawnParticles(player.x, player.y - 10, '#ffe093', 34, 330, 0.55, 3.6);
    addText(player.x, player.y - 44, 'LANTERN NOVA', '#ffe9b8', 17);
    if (!hitAny && jars.length === jarsBefore) showToast('Nova needs them close.', 1.6);
    screenShake(5, 0.2); sfx('nova');
  } else if (id === 'decoy') {
    magic.decoy = { x: player.x, y: player.y, t: 4 };
    spawnParticles(player.x, player.y - 12, '#ff9cc9', 18, 190, 0.5, 3);
    addText(player.x, player.y - 44, 'FLAMINGO DECOY', '#ff9cc9', 15);
    showToast('The Bunny Men go for the decoy. Bunny Man himself will not.', 2.4);
    sfx('decoy');
  } else if (id === 'mend') {
    if (player.hp >= maxHp()) { showToast('Grit is already full.', 1.6); return false; }
    if (magic.mendT > 0) return false;
    magic.mendT = 2; /* heals 20 over 2s; taking a hit breaks it */
    addText(player.x, player.y - 44, 'CREEK MEND', '#a8e6a1', 15);
    sfx('mend');
  }
  magic.mana -= sp.cost;
  magic.cds[id] = sp.cd;
  magic.delay = 2;
  refreshUI(true);
  return true;
}
function updateMagic(dt) {
  magic.delay = Math.max(0, magic.delay - dt);
  if (magic.delay <= 0) magic.mana = Math.min(maxMana(), magic.mana + manaRegen() * dt);
  for (const sp of SPELLS) magic.cds[sp.id] = Math.max(0, magic.cds[sp.id] - dt);
  if (magic.decoy) {
    magic.decoy.t -= dt;
    if (Math.random() < 0.25) spawnParticles(magic.decoy.x, magic.decoy.y - 18, '#ff9cc9', 1, 40, 0.4, 2.4);
    if (magic.decoy.t <= 0) magic.decoy = null;
  }
  if (magic.mendT > 0 && !player.dead) {
    magic.mendT -= dt;
    const heal = Math.min(10 * dt, maxHp() - player.hp);
    if (heal > 0) { player.hp += heal; prog.hp = Math.round(player.hp); }
    if (Math.random() < 0.5) spawnParticles(player.x, player.y - 14, '#a8e6a1', 1, 55, 0.45, 2.4);
    if (magic.mendT <= 0) { magic.mendT = 0; refreshUI(true); }
  }
}
function startReload() {
  if (state !== 'play') return;
  if (player.squirrel > 0 || player.reloadT > 0 || player.clip >= clipSize()) return;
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
  player.dashT = 0.17; player.dashCd = 1.2 * Math.pow(0.7, up('dash'));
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
  player.lastFireT = gameTime;
  player.flash = 0.09;
  bullets.push({
    x: ox, y: oy, vx: Math.cos(ang) * BULLET_SPEED, vy: Math.sin(ang) * BULLET_SPEED,
    /* Backpedal shots fall short at ~340px; strafing keeps full carry. */
    life: player.backpedaling ? 0.24 : 0.56, r: 5, sq, dmg: sq ? 2 : 1, dead: false
  });
  spawnParticles(ox, oy, sq ? '#ffe39a' : '#ffe7c2', 4, 150, 0.16, 2.4);
  spawnParticles(ox + Math.cos(ang) * 8, oy + Math.sin(ang) * 8, 'rgba(228,218,198,.38)', sq ? 2 : 3, 46, 0.34, 3.4, -22);
  sfx(sq ? 'focusShoot' : 'shoot');
  if (!REDUCED) screenShake(sq ? 1.8 : 2.6, 0.07);
}
function damagePlayer(amount, sx, sy) {
  if (state !== 'play' || player.dead || player.invuln > 0 || player.dashT > 0) return;
  amount = Math.round(amount * diff().dmg * (1 + (prog.loop || 0) * 0.2));
  if (magic.mendT > 0) { magic.mendT = 0; addText(player.x, player.y - 46, 'MEND BROKEN', '#ffad9b', 14); }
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
  const caps = e.noCaps ? 0 : (e.type === 'brute' ? 3 : 1) * diff().caps * ((zoneEvent && (zoneEvent.id === 'golden' || (zoneEvent.id === 'jarrain' && (e.type === 'slinger' || e.type === 'tosser')))) ? 2 : 1);
  prog.caps += caps;
  spawnParticles(e.x, e.y - 14, '#fff1cf', 14, 220, 0.55, 3.2);
  spawnParticles(e.x, e.y - 16, e.type === 'brute' ? '#8fb07a' : '#d8d2c4', 8, 160, 0.5, 3);
  if (caps > 0) addText(e.x, e.y - 34, '+' + caps + (caps > 1 ? ' CAPS' : ' CAP'), '#ffd071', 14);
  if (e.type === 'brute' && player.hp < maxHp()) {
    const heal = Math.min(20, maxHp() - player.hp); player.hp += heal; prog.hp = Math.round(player.hp);
    addText(e.x, e.y - 54, '+' + heal + ' GRIT', '#a8e6a1', 14);
  }
  addFocus(12); sfx('kill'); screenShake(e.type === 'brute' ? 7 : 4, 0.16);
  refreshUI(true);
}
function hitEnemy(e, b) {
  if (e.dead) return;
  prog.hits++;
  e.hp -= b.dmg; e.hurt = 0.16; e.aggro = true;
  packAggro(e, player.backpedaling || dist(player.x, player.y, e.x, e.y) > 420);
  const a = Math.atan2(b.vy, b.vx);
  const k = e.type === 'brute' ? 55 : 90;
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
  grantAch('first-bird'); if (all >= 9) grantAch('nine'); if (all >= TOTAL_FLAM) grantAch('eighteen');
  if (all >= TOTAL_FLAM) showToast('Every flamingo accounted for. All ' + TOTAL_FLAM + '.', 2.8);
  else showToast('Flamingo rescued. ' + all + ' of ' + TOTAL_FLAM + ' home.', 2.2);
  checkDaily(); saveGame(); refreshUI(true);
}
function collectPickup(it) {
  if (it.type === 'treasure') {
    prog.treasures = prog.treasures || {}; prog.treasures[it.id] = true;
    const tr = TREASURES[it.treasure] || ['Treasure',''];
    addText(player.x, player.y - 44, tr[0].toUpperCase(), '#ffd88e', 15);
    showToast('Treasure: ' + tr[0] + ' — ' + tr[1], 3);
    const tc = Object.keys(prog.treasures).length;
    if (tc >= 6) grantAch('treasure6'); if (tc >= 18) grantAch('treasure18');
  } else if (it.type === 'bandage') {
    if (player.hp >= maxHp()) return;
    const before = player.hp; player.hp = Math.min(maxHp(), player.hp + 35);
    addText(player.x, player.y - 34, '+' + Math.round(player.hp - before) + ' GRIT', '#a8e6a1', 15);
  } else {
    prog.caps += 1;
    addText(player.x, player.y - 34, '+1 CAP', '#ffd071', 15);
  }
  prog.taken[it.id] = true;
  zone.pickups = zone.pickups.filter(x => x !== it);
  spawnParticles(it.x, it.y - 10, it.type === 'bandage' ? '#d8f0cf' : it.type === 'treasure' ? '#ff9cc9' : '#ffd071', 9, 150, 0.45, 2.6);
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
    add.persist = false; add.aggro = true; add.noCaps = true; /* phase adds are pressure, not a cap farm */
    zone.enemies.push(add);
  }
  addText(b.x, b.y - 56, 'PHASE ' + (b.phase + 1) + '/' + b.phases, '#ffe9b8', 20);
  showToast('Bunny Man is rattled. He calls for backup!', 2.6);
  sfx('alert'); screenShake(7, 0.3);
  refreshUI(true);
}
function damageBoss(b, bl) {
  if (b.invuln > 0 || b.defeated) return;
  if (b.shield) return; /* nothing bypasses the shield: not Squirrel Shot, not spells */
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
  prog.bosses = prog.bosses || {};
  const bossDef = ZONE_DEFS[zoneIdx].boss;
  if (bossDef) prog.bosses[bossDef.id] = true;
  if (zoneIdx === 2) { prog.bossDefeated = true; grantAch('midboss'); }
  if (zoneIdx === ZONE_DEFS.length - 1) grantAch('final');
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
  if (zoneIdx >= ZONE_DEFS.length - 1) { finishGame(); return; }
  const mid = [
    L('Bunny Man', 'Wait. Wait wait. That was the field. The hollow is different. The hollow has rules.'),
    L('Courtney', 'You had nine more of my flamingos past this gate, did you not?'),
    L('Bunny Man', '...The creek took some. The fair took some. April has the last light and she is not even on my side.'),
    L('Courtney', 'East gate. Brass lock. I know how this works now.'),
    L('', 'Act Two: Creek Bend, the Fairgrounds, and Lantern Hollow. Nine more birds. One longer yard sale.')
  ];
  await say(mid);
  showToast('Chapter Four is east: Creek Bend. Shoot the brass padlock.', 3.4);
  saveGame(); refreshUI(true);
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
    if (player.reloadT <= 0) { player.reloadT = 0; player.clip = clipSize(); tone(360, .05, 'square', .04); }
  }
  if (player.squirrel > 0) {
    player.squirrel -= dt;
    if (player.squirrel <= 0) {
      player.squirrel = 0; player.clip = clipSize();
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
  updateMagic(dt);
  if (player.dashT > 0) {
    player.dashT -= dt;
    player.vx = player.dashDx * 640; player.vy = player.dashDy * 640;
    moveCircle(player, player.dashDx * 640 * dt, player.dashDy * 640 * dt);
    if (Math.random() < 0.6) spawnParticles(player.x, player.y + 6, 'rgba(230,218,190,.55)', 1, 35, 0.25, 2.5);
    if (player.dashT <= 0) { player.dashT = 0; }
    player.moving = false;
  } else {
    let sp = moveSpeed();
    /* Backing away while firing is slower; backing STRAIGHT away (input
       almost directly opposite the nearest Bunny Man) is 0.5x, cuts aim
       and bullet carry to ~340px, and they run you down (see
       updateEnemies). A diagonal back-strafe keeps full aim: that is the
       counterplay, and it is meant to be. */
    const firing = keys['Space'] || fireHeld || mouse.down;
    player.firingRecent = firing || (gameTime - player.lastFireT < 1.8);
    player.backpedaling = false;
    if (firing && moving && zone) {
      let near = null, nd = 1e9;
      for (const e of zone.enemies) {
        if (e.dead) continue;
        const d = dist(player.x, player.y, e.x, e.y);
        if (d < nd) { nd = d; near = e; }
      }
      if (near && nd > 1) {
        const away = (ix * (player.x - near.x) + iy * (player.y - near.y)) / nd;
        if (away > 0.8) {
          player.backpedaling = true;
          sp *= 0.5;
          if (!player.backHintShown) {
            player.backHintShown = true;
            showToast('Backing straight up: your shots fall short and they run you down. Strafe sideways.', 3.4);
          }
        } else if (away > 0.35) sp *= 0.7;
      }
    }
    player.vx = ix * sp; player.vy = iy * sp;
    moveCircle(player, ix * sp * dt, iy * sp * dt);
    player.moving = moving;
    if (moving) {
      player.facing = Math.atan2(iy, ix);
      player.walkPhase += dt * 11;
      if (Math.random() < 0.2) spawnParticles(player.x - ix * 6, player.y + 5, 'rgba(214,200,168,.4)', 1, 20, 0.32, 2.6, -6);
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
  if (zone.boss && !zone.boss.started && dist(player.x, player.y, zone.boss.homeX, zone.boss.homeY) < 380) {
    zone.boss.started = true;
    startBossEncounter();
    return;
  }
  if (checkZoneExits()) return;
  updateCamera(dt);
}
async function startBossEncounter() {
  if (zone.encounterStarted || !zone.boss) return;
  zone.encounterStarted = true;
  const b = zone.boss;
  const prevState = state;
  setState('play');
  if (zoneIdx === 2) await say(BOSS_INTRO);
  if (!zone || zone.boss !== b || b.defeated) return;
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
    e.slowT = Math.max(0, (e.slowT || 0) - dt);
    e.lungeCd = Math.max(0, (e.lungeCd || 0) - dt);
    e.bob += dt * 4;
    const prevX = e.x, prevY = e.y;
    /* Regular enemies go for the Flamingo Decoy; the boss ignores it. */
    const tgt = magic.decoy ? magic.decoy : player;
    const dx = tgt.x - e.x, dy = tgt.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    const pd = dist(player.x, player.y, e.x, e.y);
    const slowMul = e.slowT > 0 ? 0.7 : 1;
    let spd = e.st.speed * slowMul;
    /* Catch-up: shot at from far off (>260px), they come running, settling
       to normal speed at fighting distance. Pursuit floor: while Courtney
       backs straight up firing, they run at 260 (ranged 230 closing) until
       they are on her -- strafing sideways breaks both. */
    e.rush = false;
    if (e.aggro && player.firingRecent) {
      if (pd > 260) spd = Math.max(spd, Math.min(340, e.st.speed + (pd - 260) * 0.45) * slowMul);
      if (player.backpedaling && pd > 170 && e.type !== 'slinger' && e.type !== 'tosser') {
        spd = Math.max(spd, 260 * slowMul);
      }
      e.rush = spd > e.st.speed * 1.4;
      if (e.rush && Math.random() < 0.35) spawnParticles(e.x, e.y + 8, 'rgba(222,204,166,.5)', 1, 45, 0.3, 2.4);
    }
    if (!e.aggro && pd < e.st.aggro) {
      e.aggro = true;
      addText(e.x, e.y - 38, '!', '#ffb45c', 22);
      packAggro(e, false);
      if (e.type === 'brute' || i === 0) tone(440, .09, 'square', .04, 620);
    }
    /* Aggro latches (pack hunt): backing across the zone does not reset them. */
    if (e.aggro && !player.dead) {
      const ux = dx / d, uy = dy / d;
      if (e.type === 'goon' || e.type === 'runner') {
        if (e.lungeTele > 0) {
          /* Telegraphed lunge: direction locks, then it comes. Against a
             straight backpedal it comes faster and longer (520 for 0.5s);
             sidestepping the locked line still dodges it clean. */
          e.lungeTele -= dt;
          if (e.lungeTele <= 0) { e.lungeTele = 0; e.lungeT = e.lungeDur || 0.38; sfx('dash'); }
        } else if (e.lungeT > 0) {
          e.lungeT -= dt;
          moveCircle(e, e.lungeDx * (e.lungeSpd || 380) * (e.slowT > 0 ? 0.7 : 1) * dt, e.lungeDy * (e.lungeSpd || 380) * (e.slowT > 0 ? 0.7 : 1) * dt);
          if (Math.random() < 0.5) spawnParticles(e.x, e.y + 8, 'rgba(222,204,166,.55)', 1, 40, 0.28, 2.3);
          if (tgt === player && pd < 62 && player.invuln <= 0 && player.dashT <= 0) {
            damagePlayer(e.st.dmg, e.x, e.y);
            e.lungeT = 0; e.windCd = 1.05; e.lungeCd = 2.2;
          } else if (e.lungeT <= 0) { e.lungeT = 0; e.lungeCd = 1.6; }
        } else if (e.windup > 0) {
          e.windup -= dt;
          if (e.windup <= 0) {
            if (tgt === player && pd < 68 && player.invuln <= 0 && player.dashT <= 0) damagePlayer(e.st.dmg, e.x, e.y);
            spawnParticles(e.x + ux * 22, e.y - 10 + uy * 22, '#fff0cf', 5, 90, 0.25, 2.3);
            e.windCd = 1.05;
          }
        } else {
          e.windCd -= dt;
          if (d > 46) moveCircle(e, ux * spd * dt, uy * spd * dt);
          if (d < 60 && e.windCd <= 0) e.windup = 0.42;
          else if (d >= 110 && d <= 200 && e.windCd <= 0 && e.lungeCd <= 0) {
            const runDown = player.backpedaling && tgt === player;
            e.lungeTele = runDown ? 0.25 : 0.3;
            e.lungeSpd = runDown ? 520 : 380;
            e.lungeDur = runDown ? 0.5 : 0.38;
            e.lungeDx = ux; e.lungeDy = uy;
          }
        }
      } else if (e.type === 'slinger' || e.type === 'tosser') {
        e.strafeT -= dt;
        if (e.strafeT <= 0) { e.strafeDir *= -1; e.strafeT = rnd(1.2, 2.2); }
        if (d < 170) moveCircle(e, -ux * spd * dt, -uy * spd * dt);
        else if (d > 300) {
          const rsp = (player.backpedaling && player.firingRecent && pd > 170)
            ? Math.max(spd, 230 * slowMul) : spd;
          moveCircle(e, ux * rsp * dt, uy * rsp * dt);
        }
        else moveCircle(e, (-uy * e.strafeDir * spd * 0.62 + ux * 14) * dt, (ux * e.strafeDir * spd * 0.62 + uy * 14) * dt);
        e.throwCd -= dt;
        if (e.throwCd <= 0 && d < 620) {
          /* Lead the throw like Courtney's own aim does: straight-line
             retreat is no longer a dodge, strafing still is. */
          const flight = d / 248;
          const aimX = tgt.x + (tgt === player ? (player.vx || 0) * flight * 0.7 : 0);
          const aimY = tgt.y + (tgt === player ? (player.vy || 0) * flight * 0.7 : 0);
          const a = Math.atan2(aimY - 8 - (e.y - 12), aimX - e.x);
          spawnJar(e.x + Math.cos(a) * 16, e.y - 12 + Math.sin(a) * 16, a + rnd(-0.05, 0.05), 248, e.st.dmg, false);
          e.throwCd = rnd(1.8, 2.4) * (e.type === 'tosser' ? 0.75 : 1) * (zoneEvent && zoneEvent.id === 'jarrain' ? 0.7 : 1);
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
          if (pd < e.r + player.r + 8 && player.invuln <= 0 && player.dashT <= 0) {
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
            if (d > 66) moveCircle(e, ux * spd * dt, uy * spd * dt);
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
    const flight = dist(player.x, player.y, b.x, b.y) / speed;
    const base = Math.atan2((player.y + (player.vy || 0) * flight * 0.7 - 8) - (b.y - 12), (player.x + (player.vx || 0) * flight * 0.7) - b.x);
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
      if (boss.shield) {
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
  const total = totalFlamingos(), all = TOTAL_FLAM, missing = all - total;
  const acc = prog.shots > 0 ? Math.round(Math.min(1, prog.hits / prog.shots) * 100) : 0;
  const mm = Math.floor(prog.time / 60), ss = Math.floor(prog.time % 60);
  const timeStr = mm + ':' + String(ss).padStart(2, '0');
  const treasures = Object.keys(prog.treasures || {}).length;
  let rank = 'C', note = 'The hollow is quiet. Some birds are still loose.';
  if (total >= all && prog.deaths === 0) { rank = 'S'; note = 'All eighteen birds, no dirt naps. Show-off.'; }
  else if (total >= all) { rank = 'A'; note = 'All eighteen flamingos home. The county talks.'; }
  else if (total >= 12) { rank = 'B'; note = 'Good shooting. A few birds are still out there.'; }
  setText($('#endTitle'), total >= all ? 'Home Before Dark' : 'The Long Way Home');
  $('#endStory').textContent = total >= all
    ? 'Eighteen pink flamingos. One set of car keys. Six chapters of county. Courtney walks home with all of them, April puts the last light out, and Leon puts the coffee on. The Bunny Men go back to their field. The war, everyone agrees, is over for real this time.'
    : 'The Bunny Man is out of tricks. Courtney heads home with ' + total + ' of ' + all + ' flamingos. ' + missing + (missing === 1 ? ' is' : ' are') + ' still loose in the county. She has a feeling they will turn up. They always do.';
  const stats = [
    ['Flamingos', total + ' / ' + all], ['Treasures', treasures + ' / 18'], ['Time', timeStr],
    ['Bottle caps', String(prog.caps)], ['Accuracy', acc + '%'], ['Times down', String(prog.deaths)],
    ['Difficulty', diff().name + (prog.loop ? ' \u00b7 Loop ' + (prog.loop + 1) : '')], ['Shots fired', String(prog.shots)]
  ];
  setHTML($('#endStats'), stats.map(s2 => '<div><span>' + s2[0] + '</span><b>' + s2[1] + '</b></div>').join(''));
  setText($('#endRank'), rank); setText($('#endRankNote'), note);
  prog.completed = true;
  if (prog.difficulty === 'nightmare') grantAch('nightmare');
  if (acc >= 70) grantAch('sharpshooter');
  if (window.LLCollection && LLCollection.earnGlow) LLCollection.earnGlow(diff().glow, 'courtney finish ' + prog.difficulty, 'courtney-finish-' + prog.difficulty + '-loop' + (prog.loop || 0));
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
  showToast(total >= TOTAL_FLAM ? 'The county is yours, Courtney.' : 'A few flamingos are still out there. Go find them.', 2.6);
}

function startLoop() {
  const old = prog;
  prog = newProgress();
  prog.difficulty = old.difficulty; prog.upgrades = old.upgrades || {}; prog.ach = old.ach || {};
  prog.treasures = old.treasures || {}; prog.caps = old.caps || 0; prog.loop = (old.loop || 0) + 1;
  prog.unlocked = ZONE_DEFS.length - 1;
  grantAch('loop');
  hideOverlays(); setState('play');
  enterZone(0, ZONE_DEFS[0].start.x, ZONE_DEFS[0].start.y);
  player.hp = maxHp(); prog.hp = maxHp(); magic.mana = maxMana();
  showToast('County Loop ' + (prog.loop + 1) + ': tougher Bunny Men, double caps on Nightmare, upgrades kept.', 3.4);
  saveGame(); refreshUI(true);
}
function startDaily() {
  const sv = loadSave(); if (sv) prog = sv;
  const today = new Date().toDateString();
  let h = 2166136261; for (let i = 0; i < today.length; i++) { h ^= today.charCodeAt(i); h = Math.imul(h, 16777619); }
  const zi = (h >>> 0) % ZONE_DEFS.length;
  hideOverlays(); setState('play');
  enterZone(zi, ZONE_DEFS[zi].start.x, ZONE_DEFS[zi].start.y);
  showToast('Daily County: ' + ZONE_DEFS[zi].name + '. Clear its flamingos or boss for the daily mark.', 3.4);
  prog.dailyZone = zi; saveGame(); refreshUI(true);
}
function checkDaily() {
  const today = new Date().toDateString();
  if (prog.dailyDone === today || prog.dailyZone === undefined || prog.dailyZone === null) return;
  const zi = prog.dailyZone, def = ZONE_DEFS[zi];
  const birds = localFlamingos(zi) >= 3;
  const bossDone = !def.boss || (prog.bosses && prog.bosses[def.boss.id]);
  if (birds && bossDone) { prog.dailyDone = today; grantAch('daily'); showToast('Daily County complete.', 3); saveGame(); }
}
function buyUpgrade(id) {
  const item = SHOP.find(x => x.id === id); if (!item) return;
  prog.upgrades = prog.upgrades || {};
  const lvl = prog.upgrades[id] || 0;
  if (lvl >= item.max || prog.caps < item.cost) { sfx('clank'); return; }
  prog.caps -= item.cost; prog.upgrades[id] = lvl + 1;
  if (id === 'vest') { player.hp = Math.min(maxHp(), player.hp + 25); prog.hp = Math.round(player.hp); }
  if (id === 'clip') player.clip = clipSize();
  grantAch('shopper'); sfx('flamingo');
  showToast(item.name + ' level ' + (lvl + 1) + '. Caps left: ' + prog.caps, 2.6);
  saveGame(); renderShop(); refreshUI(true);
}
function renderShop() {
  const el = document.querySelector('#shopList'); if (!el) return;
  el.innerHTML = SHOP.map(item => {
    const lvl = up(item.id), maxed = lvl >= item.max, afford = prog.caps >= item.cost;
    return '<div class="shop-row"><div><b>' + item.name + ' ' + (lvl ? 'Lv' + lvl : '') + '</b><span>' + item.desc + '</span></div>' +
      '<button type="button" class="btn tiny gold" data-buy="' + item.id + '"' + (maxed || !afford ? ' disabled' : '') + '>' + (maxed ? 'MAX' : item.cost + ' caps') + '</button></div>';
  }).join('') + '<p class="panel-tip">Caps: ' + prog.caps + ' \u00b7 Treasures: ' + Object.keys(prog.treasures || {}).length + '/18 \u00b7 Achievements: ' + Object.keys(prog.ach || {}).length + '/' + ACH.length + ' \u00b7 ' + diff().name + (prog.loop ? ' Loop ' + (prog.loop + 1) : '') + (zoneEvent ? ' \u00b7 ' + zoneEvent.name : '') + '</p>';
  el.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyUpgrade(b.getAttribute('data-buy'))));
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
const btnLoopEl = document.querySelector('#btnLoop'); if (btnLoopEl) btnLoopEl.addEventListener('click', startLoop);
const btnDailyEl = document.querySelector('#btnDaily'); if (btnDailyEl) btnDailyEl.addEventListener('click', startDaily);
const btnDiffEl = document.querySelector('#btnDiff');
if (btnDiffEl) btnDiffEl.addEventListener('click', () => {
  const order = ['story','county','nightmare'];
  const sv = loadSave(); if (sv) prog = sv;
  prog.difficulty = order[(order.indexOf(prog.difficulty || 'county') + 1) % 3];
  btnDiffEl.textContent = 'DIFFICULTY: ' + diff().name.toUpperCase();
  writeSave(); sfx('click');
});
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
const _sprites = {};
function shadowSprite() {
  if (_sprites.sh) return _sprites.sh;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.6, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (_sprites.sh = cv);
}
function shadowEllipse(c, x, y, rx, ry, a) {
  if (rx <= 0 || ry <= 0) return;
  const prev = c.globalAlpha;
  c.globalAlpha = prev * (a || .34);
  c.drawImage(shadowSprite(), x - rx, y - ry, rx * 2, ry * 2);
  c.globalAlpha = prev;
}
function glowSprite(rgb) {
  const key = 'g' + rgb;
  if (_sprites[key]) return _sprites[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(.5, 'rgba(' + rgb + ',.38)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (_sprites[key] = cv);
}
function glowCircle(c, x, y, r, rgb, a) {
  const prev = c.globalAlpha;
  c.globalAlpha = prev * clamp(Number(a), 0, 1);
  c.drawImage(glowSprite(rgb), x - r, y - r, r * 2, r * 2);
  c.globalAlpha = prev;
}
function pathSamples(p, spacing) {
  const out = [], pts = p.pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    const n = Math.max(1, Math.round(len / spacing));
    const nx = -dy / len, ny = dx / len;
    for (let k = 0; k < n; k++) {
      const u = k / n;
      out.push({ x: ax + dx * u, y: ay + dy * u, nx, ny });
    }
  }
  return out;
}

/* ---------- pond ---------- */
function drawPondBase(c, p) {
  c.save();
  c.fillStyle = '#3d5a34'; c.beginPath(); c.ellipse(p.x, p.y, p.rx + 36, p.ry + 36, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(84,116,64,.5)'; c.beginPath(); c.ellipse(p.x - 6, p.y - 6, p.rx + 27, p.ry + 27, 0, 0, TAU); c.fill();
  c.fillStyle = '#6f6447'; c.beginPath(); c.ellipse(p.x, p.y, p.rx + 19, p.ry + 19, 0, 0, TAU); c.fill();
  const sand = c.createLinearGradient(p.x - p.rx, p.y - p.ry, p.x + p.rx, p.y + p.ry);
  sand.addColorStop(0, '#c2b07e'); sand.addColorStop(1, '#9c8a60');
  c.fillStyle = sand; c.beginPath(); c.ellipse(p.x, p.y, p.rx + 10, p.ry + 10, 0, 0, TAU); c.fill();
  const rng = mulberry32(909);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * TAU + rng() * .07;
    const rx = p.rx + 13 + rng() * 6, ry = p.ry + 13 + rng() * 6;
    const sx = p.x + Math.cos(a) * rx, sy = p.y + Math.sin(a) * ry, s = 4 + rng() * 5;
    c.fillStyle = 'rgba(30,26,18,.28)'; c.beginPath(); c.ellipse(sx + 1.5, sy + 2, s * 1.25, s * .85, a + .4, 0, TAU); c.fill();
    c.fillStyle = rng() < .5 ? '#a39a84' : '#857d6a';
    c.beginPath(); c.ellipse(sx, sy, s * 1.25, s * .85, a + .4, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,250,230,.24)'; c.beginPath(); c.ellipse(sx - s * .28, sy - s * .28, s * .62, s * .3, a, 0, TAU); c.fill();
  }
  const g = c.createRadialGradient(p.x - p.rx * .26, p.y - p.ry * .3, 8, p.x, p.y, p.rx * 1.06);
  g.addColorStop(0, '#a6c4b0'); g.addColorStop(.4, '#5d8984'); g.addColorStop(.8, '#345863'); g.addColorStop(1, '#223c49');
  c.fillStyle = g; c.beginPath(); c.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(16,32,36,.55)'; c.lineWidth = 7; c.beginPath(); c.ellipse(p.x, p.y, p.rx - 4, p.ry - 4, 0, 0, TAU); c.stroke();
  c.strokeStyle = 'rgba(180,222,210,.2)'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(p.x, p.y, p.rx - 9, p.ry - 9, 0, Math.PI * 1.05, Math.PI * 1.65); c.stroke();
  ink(c, 2.6);
  c.restore();
}
function drawPondLive(c, p, t) {
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const px = p.x - 54 + Math.sin(t * .6 + i * 1.7) * 8 + i * 25, py = p.y - 26 + i * 13;
    c.beginPath(); c.ellipse(px, py, 22 + i * 10, 6 + i * 3.4, 0, Math.PI * 1.08, Math.PI * 1.84); c.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const gx = p.x - 100 + i * 28 + Math.sin(t * 1.4 + i * 2.1) * 5, gy = p.y - 46 + ((i * 37) % 86);
    const al = .12 + .3 * (.5 + .5 * Math.sin(t * 2.2 + i * 1.3));
    c.strokeStyle = 'rgba(255,246,214,' + al.toFixed(3) + ')'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(gx - 6, gy); c.lineTo(gx + 6, gy); c.stroke();
  }
  const pads = [[p.x + 58, p.y + 22, 16], [p.x + 86, p.y + 2, 12], [p.x - 72, p.y + 32, 14], [p.x - 30, p.y - 38, 10], [p.x + 26, p.y + 46, 9]];
  for (let i = 0; i < pads.length; i++) {
    const pd = pads[i], bob = Math.sin(t * 1.1 + i * 1.9) * 1.1;
    c.save(); c.translate(pd[0], pd[1] + bob);
    c.fillStyle = 'rgba(12,34,32,.35)'; c.beginPath(); c.ellipse(2, 3, pd[2], pd[2] * .62, -.4, 0, TAU); c.fill();
    const pg = c.createLinearGradient(-pd[2], -pd[2] * .5, pd[2], pd[2] * .5); pg.addColorStop(0, '#5a9a5f'); pg.addColorStop(1, '#337045');
    c.fillStyle = pg; c.beginPath(); c.ellipse(0, 0, pd[2], pd[2] * .62, -.4, .35, TAU - .25); c.lineTo(0, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(18,40,22,.55)'; c.lineWidth = 1.4; c.stroke();
    c.strokeStyle = 'rgba(170,220,160,.32)'; c.lineWidth = 1.1;
    for (let k = 0; k < 4; k++) { const a = .7 + k * 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * pd[2] * .8, Math.sin(a) * pd[2] * .5); c.stroke(); }
    c.restore();
  }
  const fp = pads[0];
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + t * .12;
    c.fillStyle = i % 2 ? '#ffc9dc' : '#ff9fc0';
    c.beginPath(); c.ellipse(fp[0] + 3 + Math.cos(a) * 5, fp[1] - 4 + Math.sin(a) * 3.4, 4.4, 2.3, a, 0, TAU); c.fill();
  }
  c.fillStyle = '#ffe38a'; c.beginPath(); c.arc(fp[0] + 3, fp[1] - 4, 2.4, 0, TAU); c.fill();
  const reeds = [[p.x - 152, p.y - 38, 34], [p.x - 132, p.y - 62, 40], [p.x + 138, p.y - 40, 36], [p.x + 158, p.y + 8, 32], [p.x - 118, p.y + 66, 34], [p.x + 96, p.y - 72, 30]];
  for (let i = 0; i < reeds.length; i++) {
    const rd = reeds[i], sway = Math.sin(t * 1.3 + i * 1.4) * 3;
    c.strokeStyle = '#3d5a30'; c.beginPath(); c.moveTo(rd[0], rd[1]); c.quadraticCurveTo(rd[0] - 9, rd[1] - rd[2] * .45, rd[0] - 15, rd[1] - rd[2] * .7); c.quadraticCurveTo(rd[0] - 4, rd[1] - rd[2] * .4, rd[0], rd[1]); c.fill();
    c.strokeStyle = '#4c6a3a'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(rd[0], rd[1]); c.quadraticCurveTo(rd[0] + 4, rd[1] - rd[2] * .6, rd[0] + 2 + sway, rd[1] - rd[2]); c.stroke();
    c.fillStyle = '#6b4a2c'; c.beginPath(); c.ellipse(rd[0] + 2.5 + sway, rd[1] - rd[2] + 5, 3.4, 7.6, .12, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,220,170,.25)'; c.beginPath(); c.ellipse(rd[0] + 1.4 + sway, rd[1] - rd[2] + 3, 1.2, 4, .12, 0, TAU); c.fill();
  }
  c.restore();
}

/* ---------- creek + bridge ---------- */
function drawCreekBase(c, def) {
  const cr = def.creek; if (!cr) return;
  c.save();
  const segs = [[-40, cr.topTo], [cr.gapTo, def.h + 40]];
  for (const s of segs) {
    c.strokeStyle = '#2a3c24'; c.lineWidth = cr.w + 38; c.beginPath(); c.moveTo(cr.x, s[0]); c.lineTo(cr.x, s[1]); c.stroke();
    c.strokeStyle = '#4b4128'; c.lineWidth = cr.w + 24; c.beginPath(); c.moveTo(cr.x, s[0]); c.lineTo(cr.x, s[1]); c.stroke();
    c.strokeStyle = '#6e6247'; c.lineWidth = cr.w + 14; c.beginPath(); c.moveTo(cr.x, s[0]); c.lineTo(cr.x, s[1]); c.stroke();
    const wg = c.createLinearGradient(cr.x - cr.w / 2, 0, cr.x + cr.w / 2, 0);
    wg.addColorStop(0, '#1d3944'); wg.addColorStop(.16, '#2d5962'); wg.addColorStop(.42, '#4c878b'); wg.addColorStop(.6, '#5a969a'); wg.addColorStop(.82, '#31606a'); wg.addColorStop(1, '#1b3540');
    c.strokeStyle = wg; c.lineWidth = cr.w; c.beginPath(); c.moveTo(cr.x, s[0]); c.lineTo(cr.x, s[1]); c.stroke();
    c.strokeStyle = 'rgba(150,202,198,.25)'; c.lineWidth = 3; c.beginPath(); c.moveTo(cr.x - cr.w * .16, s[0]); c.lineTo(cr.x - cr.w * .16, s[1]); c.stroke();
  }
  const rng = mulberry32(def.seed * 5 + 1);
  for (let y = 18; y < def.h; y += 30) {
    if (y > cr.topTo && y < cr.gapTo) continue;
    for (const side of [-1, 1]) {
      if (rng() < .35) continue;
      const sx = cr.x + side * (cr.w / 2 + 7 + rng() * 7), sy = y + rng() * 12, s = 4 + rng() * 5;
      c.fillStyle = 'rgba(18,26,18,.3)'; c.beginPath(); c.ellipse(sx + 1, sy + 1.5, s * 1.2, s * .8, rng() * 2, 0, TAU); c.fill();
      c.fillStyle = rng() < .5 ? '#9a917c' : '#7c7563'; c.beginPath(); c.ellipse(sx, sy, s * 1.2, s * .8, rng() * 2, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,250,228,.22)'; c.beginPath(); c.ellipse(sx - s * .25, sy - s * .25, s * .55, s * .28, 0, 0, TAU); c.fill();
    }
  }
  c.restore();
}
function drawCreekLive(c, def, t) {
  const cr = def.creek, br = def.bridge; if (!cr) return;
  c.save(); c.lineCap = 'round';
  const segs = [[-40, cr.topTo], [cr.gapTo, def.h + 40]];
  for (const s of segs) {
    c.strokeStyle = 'rgba(196,236,230,.26)'; c.lineWidth = 3; c.setLineDash([18, 42]);
    c.lineDashOffset = -t * 34; c.beginPath(); c.moveTo(cr.x - 26, s[0]); c.lineTo(cr.x - 26, s[1]); c.stroke();
    c.lineDashOffset = -t * 26 - 34; c.beginPath(); c.moveTo(cr.x + 20, s[0]); c.lineTo(cr.x + 20, s[1]); c.stroke();
    c.lineDashOffset = -t * 18 - 70; c.lineWidth = 2; c.beginPath(); c.moveTo(cr.x + 2, s[0]); c.lineTo(cr.x + 2, s[1]); c.stroke(); c.setLineDash([]);
    const y0 = Math.max(20, s[0] + 20), y1 = Math.min(def.h - 20, s[1] - 20);
    const off = (t * 16) % 96;
    for (let yy = y0 + off; yy < y1; yy += 96) {
      const wob = Math.sin(yy * .04 + t * 1.5) * 5;
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(cr.x - 50 + wob, yy); c.quadraticCurveTo(cr.x - 18, yy + 8, cr.x + 20, yy); c.stroke();
    }
  }
  if (br) {
    for (const px of [br.x - 6, br.x + br.w + 6]) {
      for (let i = 0; i < 3; i++) {
        const o = (t * 28 + i * 24) % 76, al = .34 * (1 - o / 76);
        c.strokeStyle = 'rgba(232,248,244,' + al.toFixed(3) + ')'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(px - 16, br.y + 4 + o); c.quadraticCurveTo(px, br.y + 12 + o, px + 16, br.y + 4 + o); c.stroke();
      }
    }
  }
  c.restore();
}
function drawBridge(c, def, t) {
  const br = def.bridge; if (!br) return;
  c.save();
  c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, br.x + 10, br.y + 12, br.w, br.h, 6); c.fill();
  const n = 10, pw = br.w / n;
  for (let i = 0; i < n; i++) {
    const px = br.x + i * pw;
    const g = c.createLinearGradient(0, br.y, 0, br.y + br.h);
    g.addColorStop(0, i % 2 ? '#b58c58' : '#a17b4b'); g.addColorStop(.5, i % 2 ? '#a07b4a' : '#8c6a3f'); g.addColorStop(1, '#77592f');
    c.fillStyle = g; c.fillRect(px, br.y, pw + .6, br.h);
    c.strokeStyle = 'rgba(35,24,14,.6)'; c.lineWidth = 1.6; c.strokeRect(px, br.y, pw, br.h);
    c.strokeStyle = 'rgba(50,32,16,.22)'; c.lineWidth = 1.1;
    for (let k = 0; k < 3; k++) {
      const gx = px + pw * (.22 + k * .28), gy = br.y + 22 + k * 17;
      c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + 1.6, gy + br.h * .34); c.stroke();
    }
    c.fillStyle = 'rgba(30,22,14,.75)';
    for (const ny of [br.y + 14, br.y + br.h - 14]) { c.beginPath(); c.arc(px + pw * .5, ny, 1.5, 0, TAU); c.fill(); }
  }
  c.fillStyle = 'rgba(255,236,196,.12)'; c.fillRect(br.x, br.y + br.h * .42, br.w, 16);
  c.fillStyle = 'rgba(40,26,12,.14)'; c.fillRect(br.x, br.y + br.h * .62, br.w, 12);
  for (const ry of [br.y + 5, br.y + br.h - 5]) {
    const rg = c.createLinearGradient(0, ry - 6, 0, ry + 6); rg.addColorStop(0, '#85623d'); rg.addColorStop(1, '#4d3620');
    c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, br.x - 8, ry - 1, br.w + 24, 12, 5); c.fill();
    c.fillStyle = rg; rr(c, br.x - 12, ry - 6, br.w + 24, 12, 5); c.fill(); ink(c, 2.6);
    c.fillStyle = 'rgba(255,232,184,.18)'; rr(c, br.x - 8, ry - 4.5, br.w + 16, 2.4, 1.2); c.fill();
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(25,16,8,.6)'; c.beginPath(); c.arc(br.x + 14 + i * (br.w - 28) / 5, ry, 1.5, 0, TAU); c.fill(); }
  }
  for (const px of [br.x + 4, br.x + br.w / 2, br.x + br.w - 4]) for (const py of [br.y + 5, br.y + br.h - 5]) {
    const pg = c.createRadialGradient(px - 2, py - 2, 1, px, py, 7); pg.addColorStop(0, '#8f6d47'); pg.addColorStop(1, '#4b3320');
    c.fillStyle = pg; c.beginPath(); c.arc(px, py, 6.5, 0, TAU); c.fill(); ink(c, 2.2);
    c.fillStyle = 'rgba(255,236,194,.32)'; c.beginPath(); c.arc(px - 2, py - 2, 2, 0, TAU); c.fill();
  }
  for (const py of [br.y + 5, br.y + br.h - 5]) {
    c.strokeStyle = 'rgba(214,184,126,.6)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    c.moveTo(br.x + 4, py + 1); c.quadraticCurveTo(br.x + br.w * .25, py + 15, br.x + br.w / 2, py + 1);
    c.quadraticCurveTo(br.x + br.w * .75, py + 15, br.x + br.w - 4, py + 1); c.stroke();
  }
  c.restore();
}

/* ---------- boss arena ---------- */
function drawArenaBase(c, a) {
  c.save();
  c.fillStyle = 'rgba(44,60,38,.8)'; c.beginPath(); c.arc(a.x, a.y, a.r + 28, 0, TAU); c.fill();
  const g = c.createRadialGradient(a.x, a.y, a.r * .12, a.x, a.y, a.r);
  g.addColorStop(0, '#94795a'); g.addColorStop(.5, '#7b6447'); g.addColorStop(.84, '#62503a'); g.addColorStop(1, '#463929');
  c.fillStyle = g; c.beginPath(); c.arc(a.x, a.y, a.r, 0, TAU); c.fill(); ink(c, 5);
  const rng = mulberry32(77);
  for (let i = 0; i < 56; i++) {
    const ang = (i / 56) * TAU + rng() * .06, rad = a.r - 3 + rng() * 10;
    const px = a.x + Math.cos(ang) * rad, py = a.y + Math.sin(ang) * rad;
    if (rng() < .42) {
      c.strokeStyle = rng() < .5 ? '#c9a34f' : '#a9863c'; c.lineWidth = 1.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + (rng() - .5) * 18, py - 2 - rng() * 7); c.stroke();
      c.beginPath(); c.moveTo(px + 3, py + 2); c.lineTo(px + 8 + (rng() - .5) * 12, py - rng() * 5); c.stroke();
    } else {
      const s = 5 + rng() * 5;
      c.fillStyle = 'rgba(24,18,12,.3)'; c.beginPath(); c.ellipse(px + 1.5, py + 2, s * 1.25, s * .8, ang, 0, TAU); c.fill();
      c.fillStyle = rng() < .5 ? '#6e6252' : '#887a65'; c.beginPath(); c.ellipse(px, py, s * 1.25, s * .8, ang, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,244,214,.18)'; c.beginPath(); c.ellipse(px - s * .25, py - s * .25, s * .55, s * .28, ang, 0, TAU); c.fill();
    }
  }
  c.strokeStyle = 'rgba(244,229,196,.44)'; c.lineWidth = 5; c.setLineDash([24, 15]); c.beginPath(); c.arc(a.x, a.y, a.r - 38, 0, TAU); c.stroke(); c.setLineDash([]);
  c.strokeStyle = 'rgba(244,229,196,.26)'; c.lineWidth = 3.5; c.beginPath(); c.arc(a.x, a.y, 138, 0, TAU); c.stroke();
  c.strokeStyle = 'rgba(244,229,196,.32)'; c.lineWidth = 3; c.beginPath(); c.arc(a.x, a.y, 34, 0, TAU); c.stroke();
  for (let i = 0; i < 8; i++) {
    const ang = i * Math.PI / 4, inner = i % 2 ? 44 : 66, outer = i % 2 ? 98 : 130;
    c.beginPath(); c.moveTo(a.x + Math.cos(ang) * inner, a.y + Math.sin(ang) * inner); c.lineTo(a.x + Math.cos(ang) * outer, a.y + Math.sin(ang) * outer); c.stroke();
  }
  for (let i = 0; i < 46; i++) {
    const ang = rng() * TAU, rad = 54 + rng() * (a.r - 80); const px = a.x + Math.cos(ang) * rad, py = a.y + Math.sin(ang) * rad;
    if (rng() < .5) {
      c.strokeStyle = 'rgba(56,42,26,.34)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + rng() * 22 - 11, py + rng() * 10 - 5); c.stroke();
    } else {
      c.fillStyle = rng() < .5 ? 'rgba(40,30,20,.15)' : 'rgba(214,194,152,.12)';
      c.beginPath(); c.ellipse(px, py, 10 + rng() * 28, 5 + rng() * 12, rng() * 3, 0, TAU); c.fill();
    }
  }
  for (let i = 0; i < 80; i++) {
    const ang = rng() * TAU, rad = rng() * (a.r - 14); const px = a.x + Math.cos(ang) * rad, py = a.y + Math.sin(ang) * rad;
    c.fillStyle = rng() < .5 ? 'rgba(86,70,48,.6)' : 'rgba(206,186,146,.36)';
    c.beginPath(); c.ellipse(px, py, 1.4 + rng() * 1.9, 1 + rng() * 1.2, ang, 0, TAU); c.fill();
  }
  c.restore();
}

/* ---------- cached ground ---------- */
let groundCache = { idx: -1, cv: null };
function buildGround(def, z) {
  const cv = document.createElement('canvas');
  cv.width = def.w; cv.height = def.h;
  const c = cv.getContext('2d');
  const a = def.art, rng = mulberry32(def.seed * 131 + 7);
  c.fillStyle = a.base; c.fillRect(0, 0, def.w, def.h);
  for (const p of z.patches) {
    c.globalAlpha = p.a; c.fillStyle = p.c;
    c.beginPath(); c.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 120; i++) {
    const x = rng() * def.w, y = rng() * def.h, rx = 26 + rng() * 124, ry = 14 + rng() * 66;
    c.globalAlpha = .05 + rng() * .11;
    const pal = a.patch;
    c.fillStyle = rng() < .34 ? pal[0] : rng() < .5 ? pal[1] : rng() < .78 ? pal[2] : pal[3 % pal.length];
    c.beginPath(); c.ellipse(x, y, rx, ry, (rng() - .5) * .5, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  // grass blades
  const bladeCount = Math.round(def.w * def.h / 1500);
  c.lineCap = 'round';
  for (let i = 0; i < bladeCount; i++) {
    const x = rng() * def.w, y = rng() * def.h;
    if (pathDist(def.paths, x, y) < 64) continue;
    if (def.pond) { const nx = (x - def.pond.x) / (def.pond.rx + 10), ny = (y - def.pond.y) / (def.pond.ry + 10); if (nx * nx + ny * ny < 1) continue; }
    if (def.arena && dist(x, y, def.arena.x, def.arena.y) < def.arena.r + 2) continue;
    if (def.creek && Math.abs(x - def.creek.x) < def.creek.w / 2 + 2) continue;
    const len = 3.2 + rng() * 5.4, r = rng();
    c.strokeStyle = r < .42 ? a.grass : r < .7 ? a.patch[2] : r < .9 ? a.patch[1] : a.patch[0];
    c.globalAlpha = .2 + rng() * .36; c.lineWidth = .9 + rng() * .9;
    const lean = (rng() - .5) * 3.4;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * .35, y - len * .6, x + lean, y - len); c.stroke();
  }
  for (let i = 0; i < Math.round(def.w * def.h / 5500); i++) {
    const x = rng() * def.w, y = rng() * def.h;
    c.globalAlpha = .1 + rng() * .2; c.fillStyle = rng() < .5 ? '#2a2418' : '#c9bda0';
    c.beginPath(); c.ellipse(x, y, 1 + rng() * 2, .7 + rng() * 1.2, rng() * 3, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  if (def.pond) drawPondBase(c, def.pond);
  if (def.creek) drawCreekBase(c, def);
  // paths
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  for (const p of def.paths) {
    c.strokeStyle = 'rgba(22,18,12,.3)'; c.lineWidth = p.w + 24; traceSmooth(c, p.pts); c.stroke();
    c.strokeStyle = a.pathEdge; c.lineWidth = p.w + 14; traceSmooth(c, p.pts); c.stroke();
    c.strokeStyle = a.path; c.lineWidth = p.w; traceSmooth(c, p.pts); c.stroke();
    c.globalAlpha = .55; c.strokeStyle = a.pathInner; c.lineWidth = p.w * .62; traceSmooth(c, p.pts); c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,244,216,.1)'; c.lineWidth = p.w * .32; traceSmooth(c, p.pts); c.stroke();
    c.strokeStyle = 'rgba(52,40,26,.2)'; c.lineWidth = Math.max(2, p.w * .05); c.setLineDash([46, 26]); traceSmooth(c, p.pts); c.stroke(); c.setLineDash([]);
    for (const s of pathSamples(p, 16)) {
      const r = rng();
      if (r < .44) {
        const off = (rng() - .5) * (p.w - 18);
        const px = s.x + s.nx * off, py = s.y + s.ny * off, sr = 1.4 + rng() * 3;
        c.fillStyle = 'rgba(30,24,16,.28)'; c.beginPath(); c.ellipse(px + .8, py + 1, sr * 1.2, sr * .8, rng() * 3, 0, TAU); c.fill();
        c.fillStyle = rng() < .5 ? 'rgba(205,192,164,.72)' : 'rgba(120,106,84,.78)'; c.beginPath(); c.ellipse(px, py, sr, sr * .72, rng() * 3, 0, TAU); c.fill();
      } else if (r < .58) {
        const off = (rng() - .5) * (p.w - 26);
        const px = s.x + s.nx * off, py = s.y + s.ny * off;
        c.strokeStyle = 'rgba(46,36,24,.32)'; c.lineWidth = 1.3;
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + (rng() - .5) * 18, py + (rng() - .5) * 14); c.lineTo(px + (rng() - .5) * 24, py + (rng() - .5) * 20); c.stroke();
      } else if (r < .82) {
        for (const sd of [-1, 1]) {
          const ex = s.x + s.nx * sd * (p.w / 2 + 3), ey = s.y + s.ny * sd * (p.w / 2 + 3);
          c.strokeStyle = rng() < .5 ? a.grass : a.patch[2]; c.globalAlpha = .5 + rng() * .3; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(ex, ey + 2); c.lineTo(ex + (rng() - .5) * 7, ey - 4 - rng() * 5);
          c.moveTo(ex + 2, ey + 2); c.lineTo(ex + 3 + (rng() - .5) * 5, ey - 3 - rng() * 4);
          c.moveTo(ex - 2, ey + 2); c.lineTo(ex - 3 + (rng() - .5) * 5, ey - 2 - rng() * 4); c.stroke();
          c.globalAlpha = 1;
        }
      }
    }
  }
  c.restore();
  if (def.arena) drawArenaBase(c, def.arena);
  if (def.bridge) drawBridge(c, def, 0);
  // fallen leaves
  for (const lf of z.leaves) {
    c.save(); c.translate(lf.x, lf.y); c.rotate(lf.rot);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(1.2, 1.6, lf.r * 1.7, lf.r * .75, 0, 0, TAU); c.fill();
    c.globalAlpha = .82; c.fillStyle = lf.c; c.beginPath(); c.ellipse(0, 0, lf.r * 1.7, lf.r * .75, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(40,26,12,.45)'; c.lineWidth = .9; c.beginPath(); c.moveTo(-lf.r * 1.5, 0); c.lineTo(lf.r * 1.5, 0); c.stroke();
    c.fillStyle = 'rgba(255,240,200,.18)'; c.beginPath(); c.ellipse(-lf.r * .3, -lf.r * .25, lf.r * .8, lf.r * .22, 0, 0, TAU); c.fill();
    c.restore();
  }
  c.globalAlpha = 1;
  // grass tufts
  for (const tf of z.tufts) {
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(18,30,16,.35)'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(tf.x - 3, tf.y + 1.5); c.lineTo(tf.x + 7, tf.y + 1.5); c.stroke();
    c.strokeStyle = tf.c;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(tf.x, tf.y); c.quadraticCurveTo(tf.x - tf.s * .3 * tf.f, tf.y - tf.s * .5, tf.x - tf.s * .62 * tf.f, tf.y - tf.s);
    c.moveTo(tf.x + 2, tf.y); c.quadraticCurveTo(tf.x + 2 + tf.s * .1, tf.y - tf.s * .6, tf.x + 2 + tf.s * .22, tf.y - tf.s * 1.18);
    c.moveTo(tf.x + 4, tf.y); c.quadraticCurveTo(tf.x + 4 + tf.s * .4 * tf.f, tf.y - tf.s * .45, tf.x + 4 + tf.s * .72 * tf.f, tf.y - tf.s * .84);
    c.stroke();
    c.strokeStyle = 'rgba(255,240,190,.16)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(tf.x + 2, tf.y - 1); c.lineTo(tf.x + 2 + tf.s * .16, tf.y - tf.s * .9); c.stroke();
  }
  // wildflowers
  for (const fl of z.flowers) {
    c.strokeStyle = 'rgba(40,72,36,.7)'; c.lineWidth = 1.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(fl.x, fl.y + 3); c.quadraticCurveTo(fl.x + 1, fl.y - 2, fl.x, fl.y - 5); c.stroke();
    c.fillStyle = 'rgba(46,84,42,.8)'; c.beginPath(); c.ellipse(fl.x + 2.4, fl.y - 1, 2.6, 1.2, -.5, 0, TAU); c.fill();
    const fy = fl.y - 5;
    c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.arc(fl.x + .8, fy + 1, fl.s * 1.9, 0, TAU); c.fill();
    for (let i = 0; i < 5; i++) {
      const ang = i * TAU / 5 + .3;
      c.fillStyle = fl.c;
      c.beginPath(); c.ellipse(fl.x + Math.cos(ang) * fl.s * 1.15, fy + Math.sin(ang) * fl.s * 1.15, fl.s, fl.s * .72, ang, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(fl.x + Math.cos(ang) * fl.s * 1.15, fy + Math.sin(ang) * fl.s * 1.15, fl.s * .32, 0, TAU); c.fill();
    }
    c.fillStyle = '#f1c24f'; c.beginPath(); c.arc(fl.x, fy, fl.s * .7, 0, TAU); c.fill();
    c.fillStyle = '#b97724'; c.beginPath(); c.arc(fl.x, fy, fl.s * .28, 0, TAU); c.fill();
  }
  return cv;
}
function drawGround(c, z, def, t) {
  const a = def.art;
  c.fillStyle = a.base; c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  if (groundCache.idx !== zoneIdx || !groundCache.cv) groundCache = { idx: zoneIdx, cv: buildGround(def, z) };
  const gc = groundCache.cv;
  const sx = clamp(Math.floor(view.x0), 0, def.w), sy = clamp(Math.floor(view.y0), 0, def.h);
  const ex = clamp(Math.ceil(view.x1), 0, def.w), ey = clamp(Math.ceil(view.y1), 0, def.h);
  const sw = ex - sx, sh = ey - sy;
  if (sw > 0 && sh > 0) c.drawImage(gc, sx, sy, sw, sh, sx, sy, sw, sh);
  if (def.pond) drawPondLive(c, def.pond, t);
  if (def.creek) drawCreekLive(c, def, t);
}
/* ---------- trailer home ---------- */
function drawWindow(c, x, y, w, h, glow, t) {
  // frame shadow
  c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, x + 2.4, y + 3, w + 3, h + 3, 4); c.fill();
  // outer frame
  const fg = c.createLinearGradient(0, y - 3, 0, y + h + 3); fg.addColorStop(0, '#3a4048'); fg.addColorStop(1, '#22262c');
  c.fillStyle = fg; rr(c, x - 3, y - 3, w + 6, h + 6, 4); c.fill(); ink(c, 2.2);
  // glass
  c.fillStyle = glow ? '#ffd88c' : '#8fa9b0'; rr(c, x, y, w, h, 2.4); c.fill();
  if (glow) {
    const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#fff3cc'); g.addColorStop(.55, '#ffd483'); g.addColorStop(1, '#e09a42');
    c.fillStyle = g; rr(c, x, y, w, h, 2.4); c.fill();
    // curtains
    c.fillStyle = 'rgba(170,60,50,.55)';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * .3, y); c.quadraticCurveTo(x + w * .18, y + h * .5, x + w * .1, y + h); c.lineTo(x, y + h); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w * .7, y); c.quadraticCurveTo(x + w * .82, y + h * .5, x + w * .9, y + h); c.lineTo(x + w, y + h); c.closePath(); c.fill();
    // lamp silhouette
    c.fillStyle = 'rgba(90,50,20,.4)'; c.beginPath(); c.ellipse(x + w * .52, y + h * .62, w * .13, h * .2, 0, 0, TAU); c.fill(); c.fillRect(x + w * .5, y + h * .6, w * .04, h * .4);
  } else {
    // dark reflection with sky gradient
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#c4dbe0'); g.addColorStop(.4, '#7f9ba6'); g.addColorStop(1, '#47606e');
    c.fillStyle = g; rr(c, x, y, w, h, 2.4); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.32)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + w * .14, y + h * .8); c.lineTo(x + w * .5, y + h * .2); c.stroke(); c.beginPath(); c.moveTo(x + w * .3, y + h * .86); c.lineTo(x + w * .68, y + h * .26); c.stroke();
  }
  c.strokeStyle = 'rgba(20,25,25,.55)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.36)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 1.4, y + h * .5 - 1.4); c.lineTo(x + w / 2 - 1.4, y + h * .5 - 1.4); c.stroke();
  // sill with highlight
  c.fillStyle = '#2e343c'; rr(c, x - 5, y + h + 2, w + 10, 5, 2); c.fill(); ink(c, 1.6);
  c.fillStyle = 'rgba(255,235,200,.25)'; c.fillRect(x - 3, y + h + 2.6, w + 6, 1.3);
  // flower box under glowing windows
  if (glow && w > 20) {
    c.fillStyle = '#6e4c2c'; rr(c, x - 2, y + h + 6, w + 4, 7, 2); c.fill(); ink(c, 1.4);
    for (let i = 0; i < 5; i++) {
      const fx = x + 3 + i * (w - 6) / 4;
      c.fillStyle = i % 2 ? '#4f8548' : '#3f7240'; c.beginPath(); c.arc(fx - 2, y + h + 5, 3, 0, TAU); c.arc(fx + 2, y + h + 4.4, 2.6, 0, TAU); c.fill();
      c.fillStyle = i % 2 ? '#ff7aa8' : '#ffd071'; c.beginPath(); c.arc(fx, y + h + 2.6, 2, 0, TAU); c.fill();
    }
  }
}
function drawTrailer(c, tr, t, night) {
  let sp = tr._sp;
  if (!sp) {
    const pad = 40, w0 = Math.ceil(tr.w + pad * 2 + 16), h0 = Math.ceil(tr.h + pad * 2 + 16);
    const cv = document.createElement('canvas'); cv.width = w0 * 2; cv.height = h0 * 2;
    const x = cv.getContext('2d'); x.scale(2, 2); x.translate(pad + 8, pad + 10);
    paintTrailer(x, tr, 0, night);
    sp = tr._sp = { cv, ox: pad + 8, oy: pad + 10, w: w0, h: h0 };
  }
  c.drawImage(sp.cv, tr.x - sp.ox, tr.y - sp.oy, sp.w, sp.h);
}
function paintTrailer(c, tr, t, night) {
  const x = tr.x, y = tr.y, w = tr.w, h = tr.h;
  c.save();
  shadowEllipse(c, x + w / 2 + 6, y + h + 22, w * .56, 16, .46);
  // skirting
  const sk = c.createLinearGradient(0, y + h - 8, 0, y + h + 18); sk.addColorStop(0, '#5f5849'); sk.addColorStop(1, '#3d382e');
  c.fillStyle = sk; rr(c, x + 4, y + h - 6, w - 8, 22, 5); c.fill(); ink(c, 2);
  c.strokeStyle = 'rgba(0,0,0,.32)'; c.lineWidth = 1.2;
  for (let i = 1; i < 10; i++) { const sx = x + 4 + i * (w - 8) / 10; c.beginPath(); c.moveTo(sx, y + h - 4); c.lineTo(sx, y + h + 14); c.stroke(); }
  c.fillStyle = '#2a261f'; for (const vx of [x + w * .12, x + w * .84]) { rr(c, vx, y + h + 1, 18, 8, 2); c.fill(); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(vx + 3, y + h + 3 + k * 2); c.lineTo(vx + 15, y + h + 3 + k * 2); c.stroke(); } }
  // roof edge / gutter
  c.fillStyle = '#2d2f33'; rr(c, x - 4, y - 2, w + 8, 12, 5); c.fill(); ink(c, 2);
  c.fillStyle = 'rgba(255,255,255,.14)'; rr(c, x - 1, y, w + 2, 2.6, 1.3); c.fill();
  // body
  const bg = c.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, tr.body); bg.addColorStop(.55, tr.body); bg.addColorStop(1, 'rgba(30,26,20,.35)');
  c.fillStyle = bg; rr(c, x, y, w, h, 11); c.fill(); ink(c, 3);
  // corrugated siding
  c.strokeStyle = 'rgba(60,52,40,.16)'; c.lineWidth = 1.2;
  for (let sid = y + 40; sid < y + h - 16; sid += 9) { c.beginPath(); c.moveTo(x + 5, sid); c.lineTo(x + w - 5, sid); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,.14)'; rr(c, x + 4, y + 4, w - 8, 5, 2.5); c.fill();
  // roof cap
  const rg = c.createLinearGradient(0, y + 2, 0, y + 24); rg.addColorStop(0, tr.roof); rg.addColorStop(1, 'rgba(0,0,0,.3)');
  c.fillStyle = tr.roof; rr(c, x + 3, y + 3, w - 6, 22, 9); c.fill(); ink(c, 2.2);
  c.fillStyle = rg; rr(c, x + 3, y + 3, w - 6, 22, 9); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x + 14, y + 8); c.lineTo(x + w - 14, y + 8); c.stroke();
  for (let i = 1; i < 5; i++) { const rx = x + i * w / 5; c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(rx, y + 5); c.lineTo(rx, y + 23); c.stroke(); }
  // roof vent + antenna
  c.fillStyle = '#3c4046'; rr(c, x + w * .24, y - 1, 20, 6, 2); c.fill(); ink(c, 1.4);
  c.strokeStyle = '#2a2c30'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + w * .82, y + 2); c.lineTo(x + w * .82, y - 16); c.moveTo(x + w * .82 - 9, y - 10); c.lineTo(x + w * .82 + 9, y - 10); c.moveTo(x + w * .82 - 6, y - 14); c.lineTo(x + w * .82 + 6, y - 14); c.stroke();
  // trim stripe
  const tg = c.createLinearGradient(0, y + 40, 0, y + 49); tg.addColorStop(0, tr.trim); tg.addColorStop(1, 'rgba(0,0,0,.3)');
  c.fillStyle = tr.trim; c.fillRect(x + 2, y + 41, w - 4, 8);
  c.fillStyle = tg; c.fillRect(x + 2, y + 41, w - 4, 8);
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 3, y + 42, w - 6, 1.6);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 2, y + 49, w - 4, 2.2);
  // windows
  const ww = w * .155, wh = h * .33, wy = y + 56;
  drawWindow(c, x + w * .13, wy, ww, wh, tr.glow, t);
  drawWindow(c, x + w * .37, wy, ww, wh, tr.glow, t + 1.4);
  // small side vent / AC unit
  c.fillStyle = '#8b9096'; rr(c, x + w * .57, y + h - 32, 26, 17, 3); c.fill(); ink(c, 1.6);
  c.strokeStyle = 'rgba(40,44,48,.5)'; c.lineWidth = 1.1; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + w * .57 + 3, y + h - 28 + k * 3.4); c.lineTo(x + w * .57 + 23, y + h - 28 + k * 3.4); c.stroke(); }
  // door
  const dw = w * .14, dx = x + w * (tr.doorX || .66) - dw / 2, dy = y + 23, dh = h - 34;
  c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, dx + 3, dy + 3, dw, dh, 4); c.fill();
  const dg = c.createLinearGradient(dx, 0, dx + dw, 0); dg.addColorStop(0, tr.trim); dg.addColorStop(.5, tr.body); dg.addColorStop(1, tr.trim);
  c.fillStyle = tr.trim; rr(c, dx, dy, dw, dh, 4); c.fill(); ink(c, 2.4);
  c.fillStyle = 'rgba(30,26,20,.14)'; rr(c, dx + 4, dy + 5, dw - 8, dh * .36, 3); c.fill();
  rr(c, dx + 4, dy + dh * .5, dw - 8, dh * .44, 3); c.fill();
  // door window
  c.fillStyle = tr.glow ? '#ffdc94' : '#9fb4b8'; rr(c, dx + dw * .2, dy + 8, dw * .6, 16, 2.4); c.fill(); ink(c, 1.6);
  if (tr.glow) { const wl = c.createLinearGradient(dx, dy + 8, dx + dw, dy + 24); wl.addColorStop(0, '#fff2c8'); wl.addColorStop(1, '#e8a24a'); c.fillStyle = wl; rr(c, dx + dw * .2 + 1, dy + 9, dw * .6 - 2, 14, 2); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(dx + dw * .26, dy + 22); c.lineTo(dx + dw * .42, dy + 10); c.lineTo(dx + dw * .52, dy + 10); c.lineTo(dx + dw * .36, dy + 22); c.closePath(); c.fill();
  // handle + lock
  c.fillStyle = '#e8c15a'; rr(c, dx + dw - 8, dy + dh * .55, 4, 8, 2); c.fill(); ink(c, 1.1);
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(dx + dw - 6.4, dy + dh * .55 + 2, 1, 0, TAU); c.fill();
  // steps + handrail
  const sg = c.createLinearGradient(0, y + h + 4, 0, y + h + 24); sg.addColorStop(0, '#9a8a70'); sg.addColorStop(1, '#6a5d4a');
  c.fillStyle = sg; rr(c, dx - 8, y + h + 4, dw + 16, 9, 2.4); c.fill(); ink(c, 2);
  c.fillStyle = '#85715a'; rr(c, dx - 12, y + h + 13, dw + 24, 9, 2.4); c.fill(); ink(c, 2);
  c.fillStyle = 'rgba(255,236,200,.2)'; c.fillRect(dx - 5, y + h + 5.6, dw + 10, 1.6);
  // welcome mat
  c.fillStyle = '#6b3a2c'; rr(c, dx - 4, y + h + 23, dw + 8, 8, 2); c.fill(); ink(c, 1.4);
  c.strokeStyle = 'rgba(255,220,170,.3)'; c.lineWidth = 1; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(dx - 1 + k * (dw + 2) / 4, y + h + 24); c.lineTo(dx - 1 + k * (dw + 2) / 4, y + h + 30); c.stroke(); }
  // handrail
  c.strokeStyle = '#2f3238'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(dx + dw + 3, y + h - 20); c.lineTo(dx + dw + 3, y + h + 14); c.stroke();
  c.strokeStyle = '#9aa1a8'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(dx + dw + 3.4, y + h - 18); c.lineTo(dx + dw + 3.4, y + h + 12); c.stroke();
  // porch light
  c.fillStyle = '#fff0c0'; c.beginPath(); c.arc(dx + dw + 8, dy + 5, 3.4, 0, TAU); c.fill(); ink(c, 1.2);
  c.fillStyle = '#3a3d42'; rr(c, dx + dw + 5.4, dy, 5.2, 2.4, 1); c.fill();
  // potted plants by the steps
  for (const fx of [dx - 22, dx + dw + 20]) {
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(fx + 1.5, y + h + 19, 9, 4, 0, 0, TAU); c.fill();
    const pot = c.createLinearGradient(fx - 7, 0, fx + 7, 0); pot.addColorStop(0, '#c06a42'); pot.addColorStop(.5, '#a15a38'); pot.addColorStop(1, '#7d4228');
    c.fillStyle = pot; c.beginPath(); c.moveTo(fx - 7, y + h + 2); c.lineTo(fx + 7, y + h + 2); c.lineTo(fx + 5, y + h + 15); c.lineTo(fx - 5, y + h + 15); c.closePath(); c.fill(); ink(c, 1.5);
    c.fillStyle = '#d98a5c'; rr(c, fx - 8, y + h, 16, 4, 1.6); c.fill(); ink(c, 1.2);
    for (const [lx, ly, lr] of [[-5, -3, 5.4], [2, -6, 6.2], [6, -1, 4.6], [-1, -1, 4.4], [0, -10, 3.6]]) {
      const sway2 = Math.sin(t * .9 + fx) * .8;
      c.fillStyle = lr > 5 ? '#578a4c' : '#447140'; c.beginPath(); c.arc(fx + lx + sway2, y + h + ly, lr, 0, TAU); c.fill();
      c.fillStyle = 'rgba(170,214,140,.3)'; c.beginPath(); c.arc(fx + lx + sway2 - lr * .3, y + h + ly - lr * .3, lr * .32, 0, TAU); c.fill();
    }
    c.fillStyle = '#ff7aa8'; for (const [lx, ly] of [[-4, -6], [3, -9], [5, -4]]) { c.beginPath(); c.arc(fx + lx, y + h + ly, 2, 0, TAU); c.fill(); }
    c.fillStyle = '#ffe38a'; c.beginPath(); c.arc(fx - 4, y + h - 6, .9, 0, TAU); c.beginPath(); c.arc(fx + 3, y + h - 9, .9, 0, TAU); c.fill();
  }
  // window glow at night
  if (tr.glow) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const gx of [x + w * .13 + ww / 2, x + w * .37 + ww / 2]) {
      glowCircle(c, gx, wy + wh / 2, 86, '255,204,118', night ? .3 : .18);
      glowCircle(c, gx, wy + wh / 2, 34, '255,226,160', night ? .2 : .12);
    }
    glowCircle(c, dx + dw / 2, y + h + 8, 70, '255,200,120', night ? .18 : .1);
    c.restore();
  }
  c.restore();
}
/* ==========================================================================
   18. PROPS / SCENERY
   ========================================================================== */
function drawCrate(c, x, y, w, h) {
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#a38053'); g.addColorStop(1, '#7a5c39');
  c.fillStyle = g; rr(c, x, y, w, h, 3); c.fill(); ink(c, 2.2);
  c.strokeStyle = 'rgba(45,28,12,.4)'; c.lineWidth = 1.1;
  for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x + 3, y + i * h / 3); c.lineTo(x + w - 3, y + i * h / 3); c.stroke(); }
  c.beginPath(); c.moveTo(x + 4, y + 4); c.lineTo(x + w - 4, y + h - 4); c.moveTo(x + w - 4, y + 4); c.lineTo(x + 4, y + h - 4); c.stroke();
  c.fillStyle = '#3c2a18';
  for (const n of [[x + 5, y + 5], [x + w - 5, y + 5], [x + 5, y + h - 5], [x + w - 5, y + h - 5]]) { c.beginPath(); c.arc(n[0], n[1], 1.4, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(255,235,190,.16)'; c.fillRect(x + 3, y + 3, w - 6, 2.5);
}
function drawTable(c, p, t) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  shadowEllipse(c, x + w / 2 + 2, y + h + 14, w * .68, 14, .42);
  c.fillStyle = '#4d3621'; rr(c, x + 5, y + 4, 6, h + 24, 2); c.fill(); ink(c, 1.8); rr(c, x + w - 11, y + 4, 6, h + 24, 2); c.fill(); ink(c, 1.8);
  c.strokeStyle = '#4a3420'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 10, y + h + 16); c.lineTo(x + w - 10, y + h + 5); c.stroke();
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#dcae6b'); g.addColorStop(.55, '#c49456'); g.addColorStop(1, '#a27641');
  c.fillStyle = g; rr(c, x - 2, y, w + 4, h, 5); c.fill(); ink(c, 2.4);
  c.strokeStyle = 'rgba(70,45,20,.35)'; c.lineWidth = 1.2;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + 2, y + i * h / 4); c.lineTo(x + w - 2, y + i * h / 4); c.stroke(); }
  c.fillStyle = 'rgba(179,35,42,.82)'; rr(c, x + 9, y - 1, w * .4, h + 2, 2); c.fill();
  c.fillStyle = 'rgba(255,230,190,.25)'; c.fillRect(x + 11, y + 3, 3, h - 6);
  // lamp
  c.save(); c.translate(x + 11, y + 9);
  c.fillStyle = '#3b4350'; c.beginPath(); c.ellipse(0, 0, 8, 3.4, 0, 0, TAU); c.fill(); ink(c, 1.5);
  c.fillStyle = '#5c6774'; c.fillRect(-1.6, -18, 3.2, 18); c.strokeStyle = INK; c.lineWidth = 1.1; c.strokeRect(-1.6, -18, 3.2, 18);
  const ls = c.createLinearGradient(-11, -34, 11, -18); ls.addColorStop(0, '#f6e7c2'); ls.addColorStop(1, '#c9a76b');
  c.fillStyle = ls; c.beginPath(); c.moveTo(-7, -31); c.lineTo(7, -31); c.lineTo(11, -17); c.lineTo(-11, -17); c.closePath(); c.fill(); ink(c, 1.6);
  c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(0, -26, 3.2, 0, TAU); c.fill();
  c.restore();
  // books
  c.save(); c.translate(x + w - 15, y + 8);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ['#8f3b34', '#31506b', '#c39a45'][i]; rr(c, -11, -i * 6 - 6, 22, 6, 1.5); c.fill(); ink(c, 1.2);
    c.fillStyle = 'rgba(255,245,220,.7)'; c.fillRect(-9, -i * 6 - 4.5, 16, 1.4);
  }
  c.restore();
  // glass jar
  c.save(); c.translate(x + w * .6, y + 11);
  c.fillStyle = 'rgba(200,230,224,.55)'; rr(c, -6, -13, 12, 15, 3); c.fill(); ink(c, 1.4);
  c.fillStyle = '#c79a5b'; rr(c, -5.4, -16, 10.8, 4, 1.4); c.fill(); ink(c, 1.2);
  c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-4.4, -11, 2, 9);
  c.fillStyle = '#e8a33d'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-2 + i * 2.2, 0 + (i % 2), 1.3, 0, TAU); c.fill(); }
  c.restore();
  // toy ray gun
  c.save(); c.translate(x + w * .82, y + 17);
  c.fillStyle = '#2c2c34'; rr(c, -12, -8, 21, 9, 3); c.fill(); ink(c, 1.5);
  c.fillStyle = '#3c3d47'; rr(c, -7, 0, 7, 9, 2); c.fill(); ink(c, 1.3);
  c.fillStyle = '#e8a33d'; c.fillRect(7, -6, 5, 4);
  c.fillStyle = '#ffd071'; c.beginPath(); c.arc(-9, -4, 1.8, 0, TAU); c.fill();
  c.strokeStyle = '#b3232a'; c.lineWidth = 1.6; c.beginPath(); c.arc(-13, -5, 4, Math.PI * .5, Math.PI * 1.5); c.stroke();
  c.restore();
  // TASER sign on top of the goods
  c.save(); c.translate(x + w * .34, y - 8); c.rotate(-.07);
  c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, -15, -4, 36, 15, 2); c.fill();
  c.fillStyle = '#f6ecd2'; rr(c, -18, -6, 36, 15, 2); c.fill(); ink(c, 1.2);
  c.fillStyle = '#3a2a1a'; c.font = '700 7.8px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('TASER', 0, 4.4);
  c.fillStyle = '#b3232a'; c.beginPath(); c.arc(0, -6, 2.2, 0, TAU); c.fill();
  c.restore();
}
function drawLog(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h, rng = mulberry32(31);
  shadowEllipse(c, x + w / 2 + 3, y + h + 7, w * .6, 11, .42);
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#8f6844'); g.addColorStop(.55, '#775433'); g.addColorStop(1, '#5a3d25');
  c.fillStyle = g; rr(c, x, y, w, h, h / 2); c.fill(); ink(c, 2.5);
  c.strokeStyle = 'rgba(45,28,12,.36)'; c.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) { const ly = y + 7 + i * (h - 14) / 3; c.beginPath(); c.moveTo(x + 12, ly); c.quadraticCurveTo(x + w * .5, ly + (i % 2 ? 3 : -2), x + w - 20, ly + 1); c.stroke(); }
  c.fillStyle = 'rgba(255,226,180,.14)'; rr(c, x + 8, y + 3, w - 22, 4, 2); c.fill();
  const eg = c.createRadialGradient(x + w - 11, y + h / 2 - 2, 1, x + w - 8, y + h / 2, h / 2 - 1); eg.addColorStop(0, '#e2bd86'); eg.addColorStop(.7, '#b58a5c'); eg.addColorStop(1, '#8a633d');
  c.fillStyle = eg; c.beginPath(); c.ellipse(x + w - 8, y + h / 2, 8.5, h / 2 - 2, 0, 0, TAU); c.fill(); ink(c, 2);
  c.strokeStyle = 'rgba(70,44,20,.6)'; c.lineWidth = 1.2;
  for (const rr2 of [.36, .64]) { c.beginPath(); c.ellipse(x + w - 8, y + h / 2, 8.5 * rr2, (h / 2 - 2) * rr2, 0, 0, TAU); c.stroke(); }
  c.beginPath(); c.moveTo(x + w - 15, y + h / 2 - 3); c.lineTo(x + w - 8, y + h / 2); c.stroke();
  c.fillStyle = '#5c8a4a'; c.beginPath(); c.ellipse(x + w * .32, y + 2, 20, 7, -.08, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(x + w * .56, y + 3, 12, 5, .1, 0, TAU); c.fill();
  c.fillStyle = '#79a35e'; c.beginPath(); c.ellipse(x + w * .28, y + 1, 10, 3.4, -.1, 0, TAU); c.fill();
  for (let i = 0; i < 5; i++) { const tx = x + 16 + i * (w - 40) / 4; c.fillStyle = '#4e7a40'; c.beginPath(); c.ellipse(tx, y + h + 1, 2.4, 4.5, rng() * .6 - .3, 0, TAU); c.fill(); }
  // little mushrooms
  for (const mx of [x + 18, x + w - 34]) {
    c.fillStyle = '#efe3c8'; c.fillRect(mx - 1.2, y + h - 1, 2.4, 6);
    c.fillStyle = '#b8493b'; c.beginPath(); c.arc(mx, y + h - 1, 5, Math.PI, 0); c.fill(); ink(c, 1.2);
    c.fillStyle = '#f6e7dc'; c.beginPath(); c.arc(mx - 1.6, y + h - 3, 1, 0, TAU); c.arc(mx + 1.8, y + h - 2.2, .8, 0, TAU); c.fill();
  }
}
function drawStand(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  shadowEllipse(c, x + w / 2 + 3, y + h + 6, w * .58, 14, .44);
  c.fillStyle = '#5f452c'; c.fillRect(x + 10, y + 34, 8, h - 26); c.fillRect(x + w - 18, y + 34, 8, h - 26); ink(c, 2);
  c.fillStyle = '#4b3521'; c.fillRect(x + 12, y + h - 6, 4, 6); c.fillRect(x + w - 16, y + h - 6, 4, 6);
  for (let i = 0; i < 4; i++) { c.strokeStyle = '#8a6a45'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + w * .3, y + h); c.lineTo(x + w * .45, y + 44 + i * 10); c.moveTo(x + w * .7, y + h); c.lineTo(x + w * .55, y + 44 + i * 10); c.stroke(); }
  // shelf with goods
  const sg = c.createLinearGradient(0, y + 24, 0, y + 54); sg.addColorStop(0, '#b08a58'); sg.addColorStop(1, '#8a6a42');
  c.fillStyle = sg; rr(c, x + 4, y + 26, w - 8, 28, 4); c.fill(); ink(c, 2.5);
  c.strokeStyle = 'rgba(50,32,16,.34)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x + 8, y + 40); c.lineTo(x + w - 8, y + 40); c.stroke();
  c.fillStyle = 'rgba(255,235,190,.16)'; c.fillRect(x + 7, y + 28, w - 14, 2.4);
  // bottles and jars on shelf
  for (let i = 0; i < 4; i++) {
    const bx = x + 18 + i * (w - 44) / 3;
    c.fillStyle = i % 2 ? 'rgba(190,220,206,.8)' : 'rgba(232,196,140,.85)'; rr(c, bx, y + 29, 9, 14, 3); c.fill(); ink(c, 1.2);
    c.fillStyle = '#7a5139'; c.fillRect(bx + 2.4, y + 26, 4.2, 4);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(bx + 1.6, y + 31, 1.6, 8);
  }
  // counter & striped awning
  const ag = c.createLinearGradient(0, y, 0, y + 22); ag.addColorStop(0, '#a98459'); ag.addColorStop(1, '#87663e');
  c.fillStyle = ag; rr(c, x - 4, y, w + 8, 22, 4); c.fill(); ink(c, 2.5);
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? 'rgba(243,234,216,.55)' : 'rgba(179,35,42,.6)';
    rr(c, x - 1 + i * (w + 2) / 7, y + 2, (w + 2) / 7 - 2, 17, 3); c.fill();
  }
  c.fillStyle = 'rgba(255,240,205,.2)'; c.fillRect(x + 2, y + 2.5, w - 4, 2.4);
  c.strokeStyle = 'rgba(40,26,14,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 6, y + 21); c.lineTo(x + w - 6, y + 21); c.stroke();
  // produce crate under the shelf
  drawCrate(c, x + w * .5 - 26, y + h - 34, 52, 30);
  c.fillStyle = '#c94b3c'; c.beginPath(); c.arc(x + w * .5 - 14, y + h - 36, 6.5, 0, TAU); c.fill(); ink(c, 1.4);
  c.fillStyle = '#e0a53a'; c.beginPath(); c.arc(x + w * .5 - 1, y + h - 37, 6.5, 0, TAU); c.fill(); ink(c, 1.4);
  c.fillStyle = '#6d9a48'; c.beginPath(); c.arc(x + w * .5 + 12, y + h - 36, 6.5, 0, TAU); c.fill(); ink(c, 1.4);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x + w * .5 - 15.6, y + h - 38, 1.8, 0, TAU); c.arc(x + w * .5 - 2.6, y + h - 39, 1.8, 0, TAU); c.fill();
}
function drawBooth(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  shadowEllipse(c, x + w / 2 + 2, y + h + 8, w * .62, 14, .44);
  // posts
  c.fillStyle = '#5a3f29'; c.fillRect(x + 4, y + 22, 7, h - 22); c.fillRect(x + w - 11, y + 22, 7, h - 22); ink(c, 1.8);
  // body
  const g = c.createLinearGradient(0, y + 12, 0, y + h); g.addColorStop(0, '#c4564c'); g.addColorStop(1, '#93352f');
  c.fillStyle = g; rr(c, x, y + 12, w, h - 12, 6); c.fill(); ink(c, 2.6);
  c.strokeStyle = 'rgba(40,12,12,.32)'; c.lineWidth = 1.2;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + 4, y + 12 + i * (h - 12) / 4); c.lineTo(x + w - 4, y + 12 + i * (h - 12) / 4); c.stroke(); }
  // window
  c.fillStyle = '#efe2c6'; rr(c, x + 11, y + 26, w - 22, h * .4, 4); c.fill(); ink(c, 2);
  const wgl = c.createLinearGradient(x + 11, y + 26, x + w - 11, y + 26 + h * .4); wgl.addColorStop(0, 'rgba(180,220,230,.6)'); wgl.addColorStop(.45, 'rgba(180,220,230,.05)'); wgl.addColorStop(1, 'rgba(180,220,230,.3)');
  c.fillStyle = wgl; rr(c, x + 11, y + 26, w - 22, h * .4, 4); c.fill();
  c.fillStyle = '#2d3b40'; c.fillRect(x + 11, y + 42, w - 22, 6);
  c.fillStyle = '#f6ecd2'; rr(c, x + 17, y + 45, 22, 9, 1.5); c.fill();
  c.fillStyle = '#b3232a'; for (let i = 0; i < 3; i++) c.fillRect(x + 21 + i * 6, y + 47, 3, 5);
  // awning stripes
  for (let i = 0; i < 9; i++) {
    const sx1 = x + 2 + i * (w - 4) / 9, sx2 = x + 2 + (i + 1) * (w - 4) / 9;
    c.fillStyle = i % 2 ? '#f3e6cc' : '#b3232a';
    c.beginPath(); c.moveTo(sx1, y + 24); c.lineTo(sx2, y + 24); c.lineTo(sx2 + 2, y + 5); c.lineTo(sx1 + 2, y + 5); c.closePath(); c.fill();
  }
  for (let i = 0; i < 9; i++) {
    const sx = x + 2 + i * (w - 4) / 9;
    c.fillStyle = i % 2 ? '#e3d3b5' : '#9c2226';
    c.beginPath(); c.arc(sx + (w - 4) / 18, y + 24, (w - 4) / 18, 0, Math.PI); c.fill();
  }
  c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - 3, y + 24); c.lineTo(x + w + 3, y + 24); c.stroke();
  c.fillStyle = 'rgba(255,240,205,.22)'; c.beginPath(); c.moveTo(x + 2, y + 7); c.lineTo(x + w - 8, y + 7); c.lineTo(x + w - 6, y + 10); c.lineTo(x + 4, y + 10); c.closePath(); c.fill();
  // TICKETS sign
  c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, x + w / 2 - 28, y + 33, 60, 17, 3); c.fill();
  c.fillStyle = '#fff3d6'; rr(c, x + w / 2 - 30, y + 32, 60, 16, 3); c.fill(); ink(c, 1.6);
  c.fillStyle = '#8f2428'; c.font = '800 10px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('TICKETS', x + w / 2, y + 44);
  c.fillStyle = '#d9c7a4'; c.beginPath(); c.arc(x + w / 2 - 25.5, y + 40, 1.6, 0, TAU); c.arc(x + w / 2 + 25.5, y + 40, 1.6, 0, TAU); c.fill();
  // little pennant on roof
  c.strokeStyle = '#3d2a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 8, y + 5); c.lineTo(x + 8, y - 12); c.stroke();
  c.fillStyle = '#e8a33d'; c.beginPath(); c.moveTo(x + 8, y - 12); c.lineTo(x + 26, y - 7); c.lineTo(x + 8, y - 1); c.closePath(); c.fill(); ink(c, 1.4);
}
function drawBleacher(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  shadowEllipse(c, x + w / 2 + 3, y + h + 4, w * .56, 15, .44);
  c.fillStyle = '#3d444a'; c.fillRect(x + 12, y - 10, 6, h + 14); c.fillRect(x + w - 18, y - 10, 6, h + 14); ink(c, 1.6);
  c.fillStyle = '#4a5258'; c.fillRect(x + w * .5 - 3, y - 2, 5, h + 6);
  for (let r = 0; r < 4; r++) {
    const ry = y + r * (h / 4.4), rh = h / 5.4;
    const pg = c.createLinearGradient(0, ry, 0, ry + rh);
    pg.addColorStop(0, r % 2 ? '#8e99a0' : '#7f8a91'); pg.addColorStop(.6, r % 2 ? '#77828a' : '#6c777e'); pg.addColorStop(1, '#5a656c');
    c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, x + 3, ry + 5, w, rh, 3); c.fill();
    c.fillStyle = pg; rr(c, x, ry, w, rh, 3); c.fill(); ink(c, 2);
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x + 6, ry + 3, w - 12, 2.2);
    c.strokeStyle = 'rgba(30,36,40,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 8, ry + rh * .62); c.lineTo(x + w - 8, ry + rh * .62); c.stroke();
    c.fillStyle = 'rgba(24,28,32,.7)'; for (const bx of [x + 10, x + w - 10]) { c.beginPath(); c.arc(bx, ry + rh * .5, 1.9, 0, TAU); c.fill(); }
  }
  c.fillStyle = '#b3232a'; c.fillRect(x + w * .32, y - 4, 16, 12); c.fillStyle = '#f0e2c0'; c.fillRect(x + w * .63, y + 14, 13, 11);
  c.strokeStyle = INK; c.lineWidth = 1.2; c.strokeRect(x + w * .63, y + 14, 13, 11);
  c.fillStyle = '#2d4a6b'; c.fillRect(x + w * .25, y + 2, 14, 9);
  c.fillStyle = '#f6ecd2'; c.font = '700 6px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('GO', x + w * .32, y + 9);
  // pennant
  c.strokeStyle = '#2c3238'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w - 14, y - 6); c.lineTo(x + w - 14, y - 24); c.stroke();
  c.fillStyle = '#e8a33d'; c.beginPath(); c.moveTo(x + w - 14, y - 24); c.lineTo(x + w + 6, y - 19); c.lineTo(x + w - 14, y - 13); c.closePath(); c.fill(); ink(c, 1.4);
}
function drawBale(c, p) {
  const x = p.x, y = p.y, w = p.w, h = p.h, rng = mulberry32(Math.floor(x * 7 + y));
  shadowEllipse(c, x + w / 2 + 2, y + h + 3, w * .58, 11, .42);
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#d6af58'); g.addColorStop(.5, '#c59f4b'); g.addColorStop(1, '#a4823a');
  c.fillStyle = g; rr(c, x, y, w, h, 8); c.fill(); ink(c, 2.5);
  c.strokeStyle = 'rgba(110,80,30,.5)'; c.lineWidth = 1.3;
  for (let i = 0; i < 16; i++) {
    const sx = x + 6 + rng() * (w - 12), sy = y + 5 + rng() * (h - 10), a = (rng() - .5) * .6, l = 6 + rng() * 9;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); c.stroke();
  }
  c.strokeStyle = 'rgba(255,236,160,.4)'; c.lineWidth = 1.2;
  for (let i = 0; i < 9; i++) { const sx = x + 8 + rng() * (w - 16), sy = y + 6 + rng() * (h - 12); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 6 + rng() * 5, sy + (rng() - .5) * 4); c.stroke(); }
  c.strokeStyle = '#6d4d2a'; c.lineWidth = 3.2;
  c.beginPath(); c.moveTo(x + w * .3, y + 1); c.lineTo(x + w * .3, y + h - 1); c.moveTo(x + w * .7, y + 1); c.lineTo(x + w * .7, y + h - 1); c.stroke();
  c.strokeStyle = 'rgba(255,225,170,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + w * .3 - 1, y + 2); c.lineTo(x + w * .3 - 1, y + h - 2); c.moveTo(x + w * .7 - 1, y + 2); c.lineTo(x + w * .7 - 1, y + h - 2); c.stroke();
  c.fillStyle = 'rgba(255,235,170,.35)'; rr(c, x + 5, y + 4, w - 10, 4, 2); c.fill();
  // loose straw
  c.strokeStyle = '#c9a34f'; c.lineWidth = 1.5; c.lineCap = 'round';
  for (const lx of [x - 2, x + w - 2, x + w * .4]) { c.beginPath(); c.moveTo(lx, y + h - 4); c.lineTo(lx + (lx < x + w / 2 ? -8 : 8), y + h + 5); c.stroke(); }
}
function drawStage(c, p, t) {
  const x = p.x, y = p.y, w = p.w, h = p.h;
  shadowEllipse(c, x + w / 2 + 4, y + h - 6, w * .52, 30, .42);
  // back wall
  const bg = c.createLinearGradient(0, y + 8, 0, y + 96); bg.addColorStop(0, '#5a6572'); bg.addColorStop(1, '#3c4550');
  c.fillStyle = bg; rr(c, x + 26, y + 8, w - 52, 88, 8); c.fill(); ink(c, 3);
  for (let i = 0; i < 18; i++) { const lx = x + 38 + i * (w - 76) / 17; c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx, y + 14); c.lineTo(lx, y + 90); c.stroke(); }
  // curtain edges
  for (const cx of [x + 30, x + w - 62]) {
    const cg = c.createLinearGradient(cx, 0, cx + 32, 0); cg.addColorStop(0, '#6a1f2a'); cg.addColorStop(.5, '#8f2c38'); cg.addColorStop(1, '#5a1822');
    c.fillStyle = cg; c.beginPath(); c.moveTo(cx, y + 12); c.lineTo(cx + 32, y + 12); c.lineTo(cx + 26, y + 96); c.lineTo(cx + 4, y + 96); c.closePath(); c.fill(); ink(c, 2.4);
    c.strokeStyle = 'rgba(40,10,14,.4)'; c.lineWidth = 1.6;
    for (const fx of [cx + 9, cx + 18, cx + 25]) { c.beginPath(); c.moveTo(fx, y + 16); c.lineTo(fx - 2, y + 92); c.stroke(); }
    c.fillStyle = '#e8c15a'; c.beginPath(); c.ellipse(cx + 14, y + 58, 5, 9, 0, 0, TAU); c.fill(); ink(c, 1.2);
  }
  // banner
  c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, x + w / 2 - 192, y + 14, 392, 60, 8); c.fill();
  const bn = c.createLinearGradient(0, y + 10, 0, y + 70); bn.addColorStop(0, '#a32a2f'); bn.addColorStop(1, '#7f1e24');
  c.fillStyle = bn; rr(c, x + w / 2 - 196, y + 10, 392, 60, 8); c.fill(); ink(c, 3);
  c.strokeStyle = 'rgba(255,214,150,.5)'; c.lineWidth = 1.6; c.setLineDash([4, 4]); rr(c, x + w / 2 - 188, y + 15, 376, 50, 6); c.stroke(); c.setLineDash([]);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(0,0,0,.35)'; c.font = "400 31px 'Permanent Marker', Georgia, serif"; c.fillText("BUNNY MAN'S FIELD", x + w / 2 + 1.5, y + 34.5);
  c.fillStyle = '#ffe7b5'; c.fillText("BUNNY MAN'S FIELD", x + w / 2, y + 33);
  c.font = '700 11px system-ui,sans-serif'; c.fillStyle = '#ffcf8a'; c.fillText('NO REFUNDS  ·  NO EXCEPTIONS', x + w / 2, y + 56);
  c.textBaseline = 'alphabetic';
  // floor
  const fg = c.createLinearGradient(0, y + 86, 0, y + h); fg.addColorStop(0, '#7d603f'); fg.addColorStop(.5, '#6b5133'); fg.addColorStop(1, '#55402a');
  c.fillStyle = fg; rr(c, x, y + 86, w, h - 86, 10); c.fill(); ink(c, 3);
  for (let i = 1; i < 13; i++) { const px = x + i * w / 13; c.strokeStyle = 'rgba(20,14,8,.36)'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, y + 90); c.lineTo(px, y + h - 4); c.stroke(); }
  c.strokeStyle = 'rgba(255,230,180,.1)'; c.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) { const gy = y + 98 + (i % 5) * 16, gx = x + 30 + (i * 73) % (w - 80); c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + 30, gy + 1); c.stroke(); }
  c.fillStyle = 'rgba(255,230,180,.1)'; rr(c, x + 5, y + 88, w - 10, 15, 6); c.fill();
  c.fillStyle = 'rgba(24,15,8,.35)'; rr(c, x + 8, y + h - 20, w - 16, 18, 4); c.fill();
  c.fillStyle = '#4b3623'; rr(c, x + 8, y + h - 24, w - 16, 22, 5); c.fill(); ink(c, 2.5);
  c.fillStyle = 'rgba(255,225,180,.12)'; c.fillRect(x + 14, y + h - 21, w - 28, 2.4);
  // speakers
  for (const sx of [x + 56, x + w - 96]) {
    c.fillStyle = '#23262b'; rr(c, sx, y + 96, 40, 52, 4); c.fill(); ink(c, 2.2);
    for (const [cy, cr] of [[y + 112, 9], [y + 132, 12]]) {
      c.fillStyle = '#3d434c'; c.beginPath(); c.arc(sx + 20, cy, cr, 0, TAU); c.fill(); ink(c, 1.6);
      c.fillStyle = '#15171b'; c.beginPath(); c.arc(sx + 20, cy, cr * .45, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(sx + 16, cy - cr * .3, cr * .24, 0, TAU); c.fill();
    }
  }
  // amp + mic
  c.fillStyle = '#2c3037'; rr(c, x + w / 2 - 26, y + h - 54, 52, 26, 3); c.fill(); ink(c, 2);
  c.fillStyle = '#e8a33d'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + w / 2 - 17 + i * 11, y + h - 41, 2.6, 0, TAU); c.fill(); }
  c.strokeStyle = '#20232a'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x + w / 2 + 4, y + h - 56); c.lineTo(x + w / 2 + 18, y + h - 92); c.stroke();
  c.fillStyle = '#b9c0c4'; c.beginPath(); c.arc(x + w / 2 + 19, y + h - 94, 4.4, 0, TAU); c.fill(); ink(c, 1.4);
  drawCrate(c, x + 22, y + h - 44, 28, 24); drawCrate(c, x + w - 50, y + h - 46, 30, 24);
  drawPole(c, x + 18, y + 122); drawPole(c, x + w - 18, y + 122);
  // string of bulbs
  c.strokeStyle = '#201a13'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 18, y + 76); c.quadraticCurveTo(x + w / 2, y - 4, x + w - 18, y + 76); c.stroke();
  for (let i = 0; i < 15; i++) {
    const u = (i + 1) / 16, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u;
    const bx = a * (x + 18) + b * (x + w / 2) + d * (x + w - 18), by = a * (y + 76) + b * (y - 4) + d * (y + 76);
    c.strokeStyle = 'rgba(20,16,12,.8)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by + 3.5); c.stroke();
    drawBulb(c, bx, by + 6, t + i * .7, true);
  }
}
function drawSign(c, p) {
  const x = p.x, y = p.y;
  shadowEllipse(c, x + 4, y + 7, 30, 10, .42);
  const pg = c.createLinearGradient(x - 4, 0, x + 4, 0); pg.addColorStop(0, '#7d5f3d'); pg.addColorStop(1, '#57402a');
  c.fillStyle = pg; rr(c, x - 4.5, y - 18, 9, 36, 2); c.fill(); ink(c, 2);
  c.strokeStyle = 'rgba(30,18,8,.4)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 1, y - 14); c.lineTo(x - 1, y + 14); c.stroke();
  c.strokeStyle = '#5e8244'; c.lineWidth = 1.8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 4, y + 16); c.lineTo(x - 8, y + 8); c.moveTo(x + 4, y + 16); c.lineTo(x + 8, y + 10); c.stroke();
  c.save(); c.translate(x, y - 40); c.rotate(-.025 * (p.dir || 1));
  const bw = 164, bh = 50;
  c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, -bw / 2 + 4, -bh / 2 + 6, bw, bh, 5); c.fill();
  const wg = c.createLinearGradient(0, -bh / 2, 0, bh / 2); wg.addColorStop(0, '#d3a868'); wg.addColorStop(.5, '#c79a5b'); wg.addColorStop(1, '#a97f47');
  c.fillStyle = wg; rr(c, -bw / 2, -bh / 2, bw, bh, 5); c.fill(); ink(c, 3);
  c.strokeStyle = 'rgba(70,44,20,.32)'; c.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) { const gy = -bh / 2 + 11 + i * 9.5; c.beginPath(); c.moveTo(-bw / 2 + 8, gy); c.quadraticCurveTo(0, gy + (i % 2 ? 2.4 : -1.8), bw / 2 - 8, gy); c.stroke(); }
  c.fillStyle = 'rgba(255,236,196,.2)'; c.fillRect(-bw / 2 + 5, -bh / 2 + 3, bw - 10, 2.6);
  c.fillStyle = 'rgba(40,26,12,.18)'; c.fillRect(-bw / 2 + 4, bh / 2 - 6, bw - 8, 3);
  c.fillStyle = '#241c12'; c.textAlign = 'center'; c.font = '700 14px Georgia, serif'; c.fillText(p.label, 0, -3);
  c.font = '700 9.5px system-ui,sans-serif'; c.fillStyle = '#4a3520'; c.fillText((p.sub || '').replace(/->/g, '\u2192').replace(/<-/g, '\u2190'), 0, 13);
  for (const n of [[-bw / 2 + 8, -bh / 2 + 8], [bw / 2 - 8, -bh / 2 + 8], [-bw / 2 + 8, bh / 2 - 8], [bw / 2 - 8, bh / 2 - 8]]) {
    c.fillStyle = '#5a4631'; c.beginPath(); c.arc(n[0], n[1], 2.4, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,236,200,.4)'; c.beginPath(); c.arc(n[0] - .7, n[1] - .7, .9, 0, TAU); c.fill();
  }
  c.restore();
}
function drawPole(c, x, y) {
  shadowEllipse(c, x + 4, y + 4, 11, 5, .4);
  const g = c.createLinearGradient(x - 4, 0, x + 4, 0); g.addColorStop(0, '#6a4c30'); g.addColorStop(.5, '#553d27'); g.addColorStop(1, '#3f2d1c');
  c.fillStyle = g; rr(c, x - 3.5, y - 48, 7, 54, 3); c.fill(); ink(c, 2);
  c.strokeStyle = 'rgba(20,12,6,.35)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x - 1, y - 40); c.lineTo(x - 1, y + 2); c.moveTo(x + 1.5, y - 44); c.lineTo(x + 1.5, y - 10); c.stroke();
  c.strokeStyle = '#b79b6d'; c.lineWidth = 1.4; for (const ry of [y - 42, y - 39]) { c.beginPath(); c.moveTo(x - 3.6, ry); c.lineTo(x + 3.6, ry); c.stroke(); }
  const cg = c.createLinearGradient(x - 6, 0, x + 6, 0); cg.addColorStop(0, '#9a7850'); cg.addColorStop(1, '#6e5234');
  c.fillStyle = cg; rr(c, x - 6, y - 53, 12, 8, 3); c.fill(); ink(c, 1.8);
  c.fillStyle = 'rgba(255,236,196,.25)'; rr(c, x - 4.4, y - 51.6, 8.8, 2, 1); c.fill();
}
function drawBulb(c, x, y, t, big) {
  const tw = .72 + .28 * Math.sin(t * 3.1 + x * .07);
  const R = big ? 24 : 15, r = big ? 4.4 : 3.3;
  glowCircle(c, x, y, R, '255,196,100', (.42 * tw).toFixed(3));
  glowCircle(c, x, y, R * .45, '255,236,170', (.5 * tw).toFixed(3));
  c.fillStyle = '#3a2c1c'; rr(c, x - r * .62, y - r - 2.2, r * 1.24, 3.2, 1); c.fill();
  c.fillStyle = '#f2b655'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = '#ffe9ae'; c.beginPath(); c.arc(x, y, r * .74, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(80,48,18,.6)'; c.lineWidth = 1.1; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x - r * .34, y - r * .34, r * .24, 0, TAU); c.fill();
}
function drawString(c, pts, t, big, withPoles) {
  if (withPoles !== false) { drawPole(c, pts[0][0], pts[0][1] + 42); drawPole(c, pts[pts.length - 1][0], pts[pts.length - 1][1] + 42); }
  for (let i = 0; i < pts.length - 1; i++) {
    const x1 = pts[i][0], y1 = pts[i][1], x2 = pts[i + 1][0], y2 = pts[i + 1][1];
    const len = Math.hypot(x2 - x1, y2 - y1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + Math.min(40, len * .16) * 1.3;
    c.strokeStyle = 'rgba(20,16,12,.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, x2, y2); c.stroke();
    c.strokeStyle = 'rgba(210,186,142,.25)'; c.lineWidth = .9; c.beginPath(); c.moveTo(x1, y1 - 1); c.quadraticCurveTo(mx, my - 1, x2, y2 - 1); c.stroke();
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
    c.fillStyle = 'rgba(150,164,160,.08)'; c.fillRect(x, y0, 26, y1 - y0);
    c.strokeStyle = 'rgba(206,216,210,.36)'; c.lineWidth = 1.1;
    for (let yy = y0 - 30; yy < y1 + 30; yy += 9) {
      c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 26, yy + 26); c.stroke();
      c.beginPath(); c.moveTo(x + 26, yy); c.lineTo(x, yy + 26); c.stroke();
    }
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 2, y0); c.lineTo(x + 2, y1); c.stroke();
    c.restore();
    // top rail and bottom tension wire
    c.strokeStyle = '#2c3238'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
    c.strokeStyle = '#6a7480'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 1.3, y0); c.lineTo(x - 1.3, y1); c.stroke();
    c.strokeStyle = '#2c3238'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x + 25, y0); c.lineTo(x + 25, y1); c.stroke();
    c.strokeStyle = '#59636e'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 24, y0); c.lineTo(x + 24, y1); c.stroke();
    for (let yy = y0 + 16; yy < y1 - 6; yy += 106) {
      c.fillStyle = '#3a4048'; rr(c, x - 5.5, yy - 7, 11, 14, 3); c.fill(); ink(c, 1.5);
      c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, x - 4, yy - 5.5, 8, 2.4, 1.2); c.fill();
      c.fillStyle = '#8a939c'; c.beginPath(); c.arc(x, yy, 1.8, 0, TAU); c.fill();
    }
    // grass at the base
    c.strokeStyle = '#5e8244'; c.lineWidth = 1.6; c.lineCap = 'round';
    for (let yy = y0 + 12; yy < y1; yy += 58) { c.beginPath(); c.moveTo(x + 22, yy); c.lineTo(x + 31, yy - 8); c.moveTo(x - 3, yy + 20); c.lineTo(x - 10, yy + 12); c.stroke(); }
  }
  c.fillStyle = '#4a3a2b'; rr(c, x - 6, gapTop - 11, 14, 18, 3); c.fill(); ink(c, 2);
  rr(c, x - 6, gapBot - 7, 14, 18, 3); c.fill(); ink(c, 2);
  c.fillStyle = 'rgba(255,230,190,.18)'; rr(c, x - 4.5, gapTop - 9.5, 11, 2.6, 1.2); c.fill(); rr(c, x - 4.5, gapBot - 5.5, 11, 2.6, 1.2); c.fill();
}
function drawGateLeaves(c, z, t) {
  for (const g of z.gates) {
    if (g.anim < 1) g.anim = Math.min(1, g.anim + .06);
    const px = g.x + g.w - 2, topY = g.y + 2;
    c.save(); c.translate(px, topY); c.rotate(-g.anim * 1.42);
    const L = g.h - 4;
    // wooden gate leaf with planks
    c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, 2, 2, 12, L, 4); c.fill();
    for (let yy = 0; yy < L; yy += 24) {
      const pg = c.createLinearGradient(-7, 0, 7, 0); pg.addColorStop(0, '#c4965a'); pg.addColorStop(.5, '#b1844a'); pg.addColorStop(1, '#8a6436');
      c.fillStyle = pg; rr(c, -7, yy + 1, 14, Math.min(23, L - yy), 3); c.fill(); ink(c, 1.8);
      c.strokeStyle = 'rgba(60,38,16,.32)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-3, yy + 4); c.lineTo(-3, yy + 19); c.stroke();
    }
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, L); c.stroke();
    c.strokeStyle = '#8a6638'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, L); c.stroke();
    for (const yy of [16, L - 20]) {
      c.fillStyle = '#5a5f66'; rr(c, -8, yy - 4, 16, 8, 2); c.fill(); ink(c, 1.6);
      c.fillStyle = '#9aa3ab'; c.beginPath(); c.arc(-4, yy, 1.3, 0, TAU); c.arc(4, yy, 1.3, 0, TAU); c.fill();
    }
    c.restore();
    if (!g.lock.dead) {
      const lx = g.lock.x, ly = g.lock.y, pulse = (Math.sin(t * 4) + 1) / 2;
      c.strokeStyle = 'rgba(255,208,113,' + (.32 + .46 * pulse) + ')'; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.beginPath(); c.arc(lx, ly, 24 + pulse * 4, 0, TAU); c.stroke(); c.setLineDash([]);
      // chain
      c.strokeStyle = '#3c3c42'; c.lineWidth = 3.4; c.setLineDash([5, 3]); c.beginPath(); c.moveTo(lx - 26, ly + 2); c.quadraticCurveTo(lx - 12, ly + 10, lx, ly + 4); c.quadraticCurveTo(lx + 12, ly + 10, lx + 26, ly + 2); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#8a8f98'; c.lineWidth = 1.4; c.setLineDash([5, 3]); c.beginPath(); c.moveTo(lx - 26, ly + 1); c.quadraticCurveTo(lx - 12, ly + 9, lx, ly + 3); c.stroke(); c.setLineDash([]);
      // shackle
      c.strokeStyle = INK; c.lineWidth = 7.5; c.beginPath(); c.arc(lx, ly - 6, 7, Math.PI, 0); c.stroke();
      c.strokeStyle = '#d9d2c2'; c.lineWidth = 4.2; c.beginPath(); c.arc(lx, ly - 6, 7, Math.PI, 0); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.3; c.beginPath(); c.arc(lx - 1.4, ly - 6.6, 6.4, Math.PI * 1.15, Math.PI * 1.55); c.stroke();
      // body
      c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, lx - 9.5, ly - 2, 22, 20, 5); c.fill();
      const grd = c.createLinearGradient(lx - 10, ly - 4, lx + 10, ly + 14); grd.addColorStop(0, '#ffe9ac'); grd.addColorStop(.55, '#e8b458'); grd.addColorStop(1, '#b37927');
      c.fillStyle = grd; rr(c, lx - 11, ly - 4, 22, 19, 5); c.fill(); ink(c, 2.5);
      c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, lx - 8.4, ly - 2.4, 16, 3.4, 1.6); c.fill();
      c.fillStyle = '#3a2a12'; c.beginPath(); c.arc(lx, ly + 3, 2.8, 0, TAU); c.fill(); c.fillRect(lx - 1.3, ly + 4, 2.6, 6.4);
      c.strokeStyle = '#6a4a1c'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(lx - 6, ly + 11); c.lineTo(lx - 6, ly + 13); c.moveTo(lx + 6, ly + 11); c.lineTo(lx + 6, ly + 13); c.stroke();
      drawSpark(c, lx + 16, ly - 15, 3.5 + pulse * 2.2, 'rgba(255,236,175,.95)');
    }
  }
}
function drawLanternPoles(c, z, t) {
  if (!z.boss) return;
  for (const l of z.lanterns) {
    shadowEllipse(c, l.x + 4, l.y + 47, 15, 6, .42);
    const g = c.createLinearGradient(l.x - 4, 0, l.x + 4, 0); g.addColorStop(0, '#5c4a38'); g.addColorStop(.5, '#43372c'); g.addColorStop(1, '#2e251d');
    c.fillStyle = g; rr(c, l.x - 3.5, l.y + 6, 7, 42, 3); c.fill(); ink(c, 2);
    c.fillStyle = '#6f5a3e'; rr(c, l.x - 6, l.y + 42, 12, 6, 2); c.fill(); ink(c, 1.6);
    c.strokeStyle = 'rgba(20,12,6,.35)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(l.x - 1, l.y + 12); c.lineTo(l.x - 1, l.y + 40); c.stroke();
    c.strokeStyle = '#b79b6d'; c.lineWidth = 1.4; for (const ry of [l.y + 22, l.y + 25]) { c.beginPath(); c.moveTo(l.x - 3.8, ry); c.lineTo(l.x + 3.8, ry); c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = 4.4; c.beginPath(); c.moveTo(l.x, l.y + 8); c.quadraticCurveTo(l.x + 2, l.y - 15, l.x + 7, l.y - 10); c.stroke();
    c.strokeStyle = '#7a6446'; c.lineWidth = 2; c.beginPath(); c.moveTo(l.x, l.y + 8); c.quadraticCurveTo(l.x + 2, l.y - 15, l.x + 7, l.y - 10); c.stroke();
    c.fillStyle = '#8a7352'; c.beginPath(); c.arc(l.x + 7, l.y - 10, 2.6, 0, TAU); c.fill(); ink(c, 1.2);
    c.strokeStyle = 'rgba(30,22,14,.65)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(l.x + 6, l.y - 8); c.lineTo(l.x + 4, l.y - 16); c.stroke();
  }
}
const treeCache = new WeakMap();
function treeSprite(tr) {
  let sp = treeCache.get(tr); if (sp) return sp;
  const r = tr.r, pad = 12;
  const w = Math.ceil(r * 2.6 + pad * 2), h = Math.ceil(r * 2.4 + pad * 2);
  const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2;
  const x = cv.getContext('2d');
  const ox = w / 2, oy = pad + r * 1.3;
  x.scale(2, 2); x.translate(ox, oy);
  paintTree(x, { x: 0, y: 0, r: tr.r, v: tr.v, seed: tr.seed });
  sp = { cv, ox, oy, w, h }; treeCache.set(tr, sp); return sp;
}
function drawTree(c, tr, t) {
  const r = tr.r, sway = Math.sin(t * .55 + tr.seed) * 1.9;
  shadowEllipse(c, tr.x + r * .3, tr.y + r * .56, r * 1.5, r * .62, .46);
  const sp = treeSprite(tr);
  c.save(); c.translate(tr.x + sway * .4, tr.y + sway * .15); c.rotate(sway * .005); c.drawImage(sp.cv, -sp.ox, -sp.oy, sp.w, sp.h); c.restore();
}
function paintTree(c, tr) {
  const r = tr.r, sway = 0;
  const big = tr.v === 'big';
  const rng = mulberry32(Math.floor(tr.seed * 97) + 13);
  if (big) {
    const cols = ['#223f24', '#2f5230', '#3f683a', '#547f47'];
    const tg = c.createLinearGradient(tr.x - 8, 0, tr.x + 8, 0); tg.addColorStop(0, '#3a2919'); tg.addColorStop(.45, '#5d4129'); tg.addColorStop(1, '#33231a');
    c.fillStyle = tg; c.beginPath();
    c.moveTo(tr.x - 6.5, tr.y + r * .64); c.quadraticCurveTo(tr.x - 5.5, tr.y + r * .2, tr.x - 4.8, tr.y + r * .02);
    c.lineTo(tr.x + 4.8, tr.y + r * .02); c.quadraticCurveTo(tr.x + 5.5, tr.y + r * .2, tr.x + 6.5, tr.y + r * .64);
    c.closePath(); c.fill(); ink(c, 2.2);
    c.strokeStyle = '#3e2c1c'; c.lineWidth = 2.8; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(tr.x - 4, tr.y + r * .52); c.quadraticCurveTo(tr.x - r * .2, tr.y + r * .6, tr.x - r * .28, tr.y + r * .74);
    c.moveTo(tr.x + 4, tr.y + r * .52); c.quadraticCurveTo(tr.x + r * .2, tr.y + r * .6, tr.x + r * .28, tr.y + r * .74);
    c.stroke();
    c.strokeStyle = 'rgba(20,12,6,.42)'; c.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) { const bx = tr.x - 3.4 + rng() * 6.4; c.beginPath(); c.moveTo(bx, tr.y + r * .1 + i * r * .1); c.lineTo(bx + .7, tr.y + r * .22 + i * r * .1); c.stroke(); }
    c.fillStyle = '#2c2118'; c.beginPath(); c.ellipse(tr.x + 1, tr.y + r * .34, 2.4, 3.4, .3, 0, TAU); c.fill();
    c.fillStyle = cols[0]; c.beginPath(); c.ellipse(tr.x + sway * .3, tr.y - r * .22 + sway * .4, r * 1.06, r * .86, 0, 0, TAU); c.fill();
    const lobes = [
      [-r * .52, r * .02, r * .56, 1], [r * .5, r * .06, r * .58, 1], [r * .04, -r * .42, r * .62, 1],
      [-r * .2, -r * .08, r * .56, 2], [r * .28, -r * .18, r * .48, 2], [-r * .42, -r * .34, r * .42, 2],
      [-r * .06, -r * .52, r * .38, 3], [r * .24, -r * .46, r * .28, 3]
    ];
    for (const l of lobes) {
      const lx = tr.x + l[0] + sway * (l[3] * .35), ly = tr.y - r * .2 + l[1] + sway * .3;
      if (l[3] >= 2) {
        const lg = c.createRadialGradient(lx - l[2] * .3, ly - l[2] * .35, l[2] * .1, lx, ly, l[2]);
        lg.addColorStop(0, cols[Math.min(3, l[3])]); lg.addColorStop(1, cols[Math.max(0, l[3] - 1)]);
        c.fillStyle = lg; c.beginPath(); c.arc(lx, ly, l[2], 0, TAU); c.fill();
        c.strokeStyle = 'rgba(12,24,12,.22)'; c.lineWidth = 1.6; c.beginPath(); c.arc(lx, ly, l[2], Math.PI * .1, Math.PI * .8); c.stroke();
      } else {
        c.fillStyle = cols[l[3]]; c.beginPath(); c.arc(lx, ly, l[2], 0, TAU); c.fill();
      }
    }
    for (let i = 0; i < 18; i++) {
      const a = rng() * TAU, rad = rng() * r * .84;
      const fx = tr.x + Math.cos(a) * rad + sway * .5, fy = tr.y - r * .26 + Math.sin(a) * rad * .7 + sway * .3;
      c.fillStyle = i % 3 === 0 ? 'rgba(154,194,112,.42)' : i % 3 === 1 ? 'rgba(20,38,20,.34)' : 'rgba(92,134,72,.42)';
      c.beginPath(); c.ellipse(fx, fy, 3.2 + rng() * 2.8, 1.8 + rng() * 1.4, rng() * 3, 0, TAU); c.fill();
    }
    c.strokeStyle = 'rgba(196,224,156,.3)'; c.lineWidth = 2.4; c.beginPath(); c.arc(tr.x - r * .28 + sway * .5, tr.y - r * .56, r * .34, Math.PI * 1.02, Math.PI * 1.72); c.stroke();
  } else {
    const tg = c.createLinearGradient(tr.x - 6, 0, tr.x + 6, 0); tg.addColorStop(0, '#33251a'); tg.addColorStop(.5, '#523a26'); tg.addColorStop(1, '#2c2018');
    c.fillStyle = tg; rr(c, tr.x - 3.6, tr.y + r * .08, 7.2, r * .52, 2); c.fill(); ink(c, 1.9);
    c.strokeStyle = 'rgba(20,12,6,.4)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(tr.x - 1, tr.y + r * .14); c.lineTo(tr.x - 1, tr.y + r * .5); c.stroke();
    c.strokeStyle = '#3d2b1c'; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(tr.x - 3, tr.y + r * .52); c.lineTo(tr.x - r * .16, tr.y + r * .68); c.moveTo(tr.x + 3, tr.y + r * .52); c.lineTo(tr.x + r * .16, tr.y + r * .68); c.stroke();
    const tiers = [[.04, .62, '#264838'], [-.34, .56, '#2a5140'], [-.72, .42, '#305b47'], [-1.06, .28, '#37664e']];
    for (let ti = 0; ti < tiers.length; ti++) {
      const ty = tiers[ti][0], tw = tiers[ti][1], col = tiers[ti][2];
      const cx = tr.x + sway * (Math.abs(ty) + .2), cy = tr.y + r * ty, rad = r * tw;
      const g = c.createLinearGradient(cx - rad * .8, 0, cx + rad * .8, 0);
      g.addColorStop(0, col); g.addColorStop(.5, col); g.addColorStop(1, '#182c26');
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(cx + 3, cy + rad * .38, rad * .78, rad * .22, 0, 0, TAU); c.fill();
      c.fillStyle = g; c.beginPath();
      c.moveTo(cx, cy - rad * .82);
      c.lineTo(cx + rad * .56, cy - rad * .16); c.lineTo(cx + rad * .4, cy - rad * .02);
      c.lineTo(cx + rad * .86, cy + rad * .22); c.lineTo(cx + rad * .36, cy + rad * .2);
      c.lineTo(cx + rad * .44, cy + rad * .4); c.lineTo(cx, cy + rad * .32);
      c.lineTo(cx - rad * .44, cy + rad * .4); c.lineTo(cx - rad * .36, cy + rad * .2);
      c.lineTo(cx - rad * .86, cy + rad * .22); c.lineTo(cx - rad * .4, cy - rad * .02);
      c.lineTo(cx - rad * .56, cy - rad * .16); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(10,22,18,.42)'; c.lineWidth = 1.4; c.stroke();
      c.strokeStyle = 'rgba(156,202,156,.22)'; c.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const hy = cy + rad * (.02 + i * .1);
        c.beginPath(); c.moveTo(cx - rad * .44 + i * rad * .12, hy); c.lineTo(cx - rad * .14 + i * rad * .1, hy - rad * .2); c.stroke();
      }
      c.fillStyle = 'rgba(190,226,170,.16)';
      c.beginPath(); c.moveTo(cx - rad * .06, cy - rad * .74); c.lineTo(cx + rad * .18, cy - rad * .3); c.lineTo(cx - rad * .16, cy - rad * .34); c.closePath(); c.fill();
    }
  }
}
function drawTrees(c, z, t) {
  for (const tr of z.trees) if (vis(tr.x, tr.y, tr.r + 8)) drawTree(c, tr, t);
}
/* ==========================================================================
   19. FLAMINGOS / PICKUPS / NPCS
   ========================================================================== */
function drawFlamingo(c, f, t) {
  const x = f.x, y = f.y, bob = Math.sin(t * 2.2 + f.seed) * 2;
  c.save();
  const pulse = .5 + .5 * Math.sin(t * 3 + f.seed);
  // pink glow on ground
  c.save(); c.globalCompositeOperation = 'lighter';
  glowCircle(c, x, y - 16, 54, '255,110,170', (.1 + .07 * pulse).toFixed(3));
  c.restore();
  shadowEllipse(c, x + 2, y + 3, 22, 9, .42);
  c.strokeStyle = 'rgba(255,130,185,' + (.3 + .25 * pulse) + ')'; c.lineWidth = 2.2; c.setLineDash([5, 5]); c.lineDashOffset = -t * 10; c.beginPath(); c.arc(x, y, 24 + pulse * 2, 0, TAU); c.stroke(); c.setLineDash([]);
  // legs: one straight, one bent
  c.lineCap = 'round';
  c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 2, y - 12 + bob); c.lineTo(x - 3, y - 7); c.lineTo(x - 2, y - 1); c.stroke();
  c.strokeStyle = '#6b7077'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - 2, y - 12 + bob); c.lineTo(x - 3, y - 7); c.lineTo(x - 2, y - 1); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.moveTo(x + 5, y - 12 + bob); c.lineTo(x + 11, y - 7); c.lineTo(x + 6, y - 2); c.stroke();
  c.strokeStyle = '#6b7077'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 5, y - 12 + bob); c.lineTo(x + 11, y - 7); c.lineTo(x + 6, y - 2); c.stroke();
  c.fillStyle = 'rgba(40,44,48,.7)'; c.beginPath(); c.ellipse(x - 2, y - 6.6, 2.2, 1.5, 0, 0, TAU); c.ellipse(x + 10.6, y - 6.8, 2, 1.5, 0, 0, TAU); c.fill();
  // feet
  c.strokeStyle = '#3a3f45'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(x - 2, y - 1); c.lineTo(x - 8, y + 1.5); c.moveTo(x - 2, y - 1); c.lineTo(x - 3, y + 2); c.moveTo(x + 6, y - 2); c.lineTo(x + 12, y + .4); c.moveTo(x + 6, y - 2); c.lineTo(x + 6, y + 1.4); c.stroke();
  // body
  c.save(); c.translate(x, y - 23 + bob); c.rotate(-.08);
  const bg = c.createLinearGradient(-12, -10, 12, 10); bg.addColorStop(0, '#ff8fbe'); bg.addColorStop(.5, '#ff5d9d'); bg.addColorStop(1, '#e04082');
  c.fillStyle = bg; c.beginPath(); c.ellipse(0, 0, 15, 10.6, 0, 0, TAU); c.fill(); ink(c, 2.5);
  // tail feathers
  c.fillStyle = '#e23f84'; c.beginPath(); c.moveTo(10, -4); c.lineTo(21, -9); c.lineTo(17, -1); c.lineTo(22, 4); c.lineTo(10, 5); c.closePath(); c.fill(); ink(c, 2);
  c.strokeStyle = 'rgba(150,30,80,.4)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(12, -2); c.lineTo(18, -5); c.moveTo(12, 1); c.lineTo(18, 2); c.stroke();
  // wing with feather layers
  c.fillStyle = '#ff7ab0'; c.beginPath(); c.ellipse(-3, -2, 10, 6, -.2, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(190,52,106,.65)'; c.lineWidth = 1.4;
  c.beginPath(); c.arc(-2, -1, 7, .3, 1.6); c.stroke();
  c.beginPath(); c.arc(0, 0, 5.4, .35, 1.7); c.stroke();
  c.beginPath(); c.arc(2, 1, 3.6, .4, 1.8); c.stroke();
  c.fillStyle = 'rgba(255,220,236,.42)'; c.beginPath(); c.ellipse(-4, -5, 6.4, 2.6, -.25, 0, TAU); c.fill();
  c.restore();
  // neck S curve
  c.strokeStyle = INK; c.lineWidth = 8.4; c.beginPath(); c.moveTo(x - 9, y - 26 + bob); c.bezierCurveTo(x - 25, y - 32 + bob, x - 6, y - 40 + bob, x - 12, y - 51 + bob); c.stroke();
  const ng = c.createLinearGradient(x - 20, y - 40 + bob, x - 6, y - 40 + bob); ng.addColorStop(0, '#ff8fbe'); ng.addColorStop(1, '#f04a8e');
  c.strokeStyle = ng; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 9, y - 26 + bob); c.bezierCurveTo(x - 25, y - 32 + bob, x - 6, y - 40 + bob, x - 12, y - 51 + bob); c.stroke();
  c.strokeStyle = 'rgba(255,214,232,.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 12, y - 30 + bob); c.bezierCurveTo(x - 22, y - 34 + bob, x - 9, y - 40 + bob, x - 12, y - 48 + bob); c.stroke();
  // head
  const hg = c.createRadialGradient(x - 15, y - 55 + bob, 1, x - 12, y - 51 + bob, 9); hg.addColorStop(0, '#ff9bc6'); hg.addColorStop(1, '#f0508f');
  c.fillStyle = hg; c.beginPath(); c.arc(x - 12, y - 51 + bob, 7.8, 0, TAU); c.fill(); ink(c, 2.3);
  // beak
  c.fillStyle = '#f7ead0'; c.beginPath(); c.moveTo(x - 18, y - 53 + bob); c.quadraticCurveTo(x - 24, y - 51 + bob, x - 28, y - 47 + bob); c.lineTo(x - 17, y - 45 + bob); c.quadraticCurveTo(x - 15, y - 48 + bob, x - 18, y - 53 + bob); c.closePath(); c.fill(); ink(c, 1.8);
  c.fillStyle = '#241d1c'; c.beginPath(); c.moveTo(x - 23, y - 50 + bob); c.quadraticCurveTo(x - 26, y - 48.6 + bob, x - 28, y - 47 + bob); c.lineTo(x - 22.4, y - 46.2 + bob); c.closePath(); c.fill();
  // eye
  c.fillStyle = '#fff6f0'; c.beginPath(); c.arc(x - 14.6, y - 53.4 + bob, 2.5, 0, TAU); c.fill();
  c.fillStyle = '#1c1817'; c.beginPath(); c.arc(x - 15.2, y - 53.4 + bob, 1.5, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 15.7, y - 54 + bob, .55, 0, TAU); c.fill();
  c.strokeStyle = '#1c1817'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 18, y - 56 + bob); c.lineTo(x - 13, y - 55.6 + bob); c.stroke();
  c.fillStyle = 'rgba(240,90,150,.5)'; c.beginPath(); c.ellipse(x - 9.4, y - 49 + bob, 2.6, 1.5, .3, 0, TAU); c.fill();
  drawSpark(c, x + 13, y - 51 + bob, 3.4 + pulse * 2.2, 'rgba(255,228,240,.95)');
  drawSpark(c, x - 22, y - 68 - pulse * 3, 2.2, 'rgba(255,214,232,.8)');
  c.restore();
}
function drawPickup(c, it, t) {
  const bob = Math.sin(t * 2.6 + it.seed) * 2.2, x = it.x, y = it.y;
  c.save();
  shadowEllipse(c, x, y + 3, 15, 6, .4);
  if (it.type === 'caps') {
    const sw = .5 + .5 * Math.sin(t * 2.4 + it.seed);
    c.save(); c.globalCompositeOperation = 'lighter'; glowCircle(c, x, y - 8 + bob, 26, '255,205,110', (.22 + .1 * sw).toFixed(3)); c.restore();
    c.strokeStyle = 'rgba(255,220,140,' + (.18 + .2 * sw).toFixed(3) + ')'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y - 8 + bob, 15 + sw * 2, 0, TAU); c.stroke();
    const cy = y - 8 + bob;
    // crimped bottle cap
    c.fillStyle = '#9a631b'; c.beginPath();
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, rr2 = i % 2 ? 10.4 : 9.2; const px = x + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2; if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); }
    c.closePath(); c.fill();
    const cg = c.createRadialGradient(x - 3, cy - 3.4, 1, x, cy, 9); cg.addColorStop(0, '#fff0bd'); cg.addColorStop(.55, '#f0b554'); cg.addColorStop(1, '#b97d26');
    c.fillStyle = cg; c.beginPath(); c.arc(x, cy, 8.6, 0, TAU); c.fill(); ink(c, 1.9);
    c.strokeStyle = 'rgba(110,68,14,.6)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, cy, 5.6, 0, TAU); c.stroke();
    c.fillStyle = 'rgba(160,100,24,.65)'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .3; c.beginPath(); c.arc(x + Math.cos(a) * 6.6, cy + Math.sin(a) * 6.6, .7, 0, TAU); c.fill(); }
    c.fillStyle = '#fff8e0'; drawSpark(c, x, cy, 3.6 + sw * .8, '#fff4d0');
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, cy, 6.6, Math.PI * 1.05, Math.PI * 1.45); c.stroke();
    drawSpark(c, x + 11, y - 19 + bob, 3, 'rgba(255,240,190,.95)');
  } else if (it.type === 'treasure') {
    const sw = .5 + .5 * Math.sin(t * 3 + it.seed);
    c.save(); c.globalCompositeOperation = 'lighter'; glowCircle(c, x, y - 10 + bob, 34, '255,140,190', (.28 + .14 * sw).toFixed(3)); c.restore();
    c.save(); c.translate(x, y - 10 + bob); c.rotate(-.18 + Math.sin(t*2+it.seed)*.06);
    const tg2 = c.createLinearGradient(0,-12,0,12); tg2.addColorStop(0,'#ffe9f3'); tg2.addColorStop(1,'#f2a7c6');
    c.fillStyle = tg2; rr(c,-13,-11,26,22,4); c.fill(); ink(c,2.2);
    c.fillStyle = '#c9487a'; c.beginPath(); c.arc(-8,-6,2.6,0,TAU); c.fill(); ink(c,1.2);
    c.strokeStyle = 'rgba(120,40,80,.65)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-3,-4); c.lineTo(8,-4); c.moveTo(-3,1); c.lineTo(8,1); c.moveTo(-3,6); c.lineTo(4,6); c.stroke();
    c.restore();
    drawSpark(c, x + 13, y - 24 + bob, 3.4, 'rgba(255,220,240,.95)');
  } else {
    const sw = .5 + .5 * Math.sin(t * 2.2 + it.seed);
    c.save(); c.globalCompositeOperation = 'lighter'; glowCircle(c, x, y - 8 + bob, 26, '190,240,190', (.18 + .09 * sw).toFixed(3)); c.restore();
    c.strokeStyle = 'rgba(210,240,200,' + (.18 + .18 * sw).toFixed(3) + ')'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y - 8 + bob, 15 + sw * 2, 0, TAU); c.stroke();
    c.save(); c.translate(x, y - 8 + bob); c.rotate(-.3);
    const bg2 = c.createLinearGradient(0, -6, 0, 6); bg2.addColorStop(0, '#fbf5e6'); bg2.addColorStop(1, '#ded5c0');
    c.fillStyle = bg2; rr(c, -11, -6.5, 22, 13, 5.5); c.fill(); ink(c, 2);
    c.fillStyle = '#e6c9a8'; rr(c, -5, -6.5, 10, 13, 2); c.fill();
    c.strokeStyle = 'rgba(120,90,60,.4)'; c.lineWidth = .9; c.beginPath(); c.moveTo(-4, -2); c.lineTo(4, -2); c.moveTo(-4, 1); c.lineTo(4, 1); c.stroke();
    c.fillStyle = '#c94848'; c.fillRect(-1.2, -4.4, 2.4, 8.8); c.fillRect(-4.4, -1.2, 8.8, 2.4);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8.6, -4.4); c.lineTo(6, -4.4); c.stroke();
    c.restore();
    drawSpark(c, x + 10, y - 19 + bob, 2.8, 'rgba(235,255,230,.9)');
  }
  c.restore();
}
function drawNpc(c, n, t) {
  const x = n.x, y = n.y, leon = n.look === 'leon';
  const bob = Math.sin(t * 1.8 + x) * 1.1;
  c.save(); c.translate(x, y);
  shadowEllipse(c, 0, 4, 25, 10, .44);
  // legs
  const lg = c.createLinearGradient(-11, 0, 11, 0); lg.addColorStop(0, '#3a3e49'); lg.addColorStop(1, '#22252c');
  c.fillStyle = lg; rr(c, -10, -18, 8.5, 18, 3); c.fill(); ink(c, 2.1); rr(c, 2, -18, 8.5, 18, 3); c.fill(); ink(c, 2.1);
  c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-7.6, -15); c.lineTo(-7.6, -4); c.moveTo(4.4, -15); c.lineTo(4.4, -4); c.stroke();
  c.fillStyle = '#3b2a1d'; rr(c, -12, -4, 11, 7, 2.4); c.fill(); ink(c, 1.8); rr(c, 1, -4, 11, 7, 2.4); c.fill(); ink(c, 1.8);
  c.fillStyle = 'rgba(255,235,200,.2)'; rr(c, -11, -3, 9, 1.8, 1); c.fill(); rr(c, 2, -3, 9, 1.8, 1); c.fill();
  c.translate(0, bob * .4);
  // torso
  const tc = leon ? ['#33373f', '#1f2228'] : n.look === 'ali' ? ['#2e5f63', '#1e4247'] : n.look === 'clyde' ? ['#7a4a2b', '#55331d'] : n.look === 'april' ? ['#6b3a5e', '#47263f'] : ['#6a5741', '#4a3b2b'];
  const tg = c.createLinearGradient(-15, -42, 15, -12); tg.addColorStop(0, tc[0]); tg.addColorStop(1, tc[1]);
  c.fillStyle = tg; rr(c, -15, -42, 30, 29, 9); c.fill(); ink(c, 2.5);
  c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-11, -38); c.lineTo(-11, -19); c.stroke();
  if (!leon) {
    const vg = c.createLinearGradient(-15, 0, -6, 0); vg.addColorStop(0, '#8b9672'); vg.addColorStop(1, '#687350');
    c.fillStyle = vg; rr(c, -15, -42, 8, 29, 5); c.fill(); ink(c, 1.8); rr(c, 7, -42, 8, 29, 5); c.fill(); ink(c, 1.8);
    c.fillStyle = '#e3d6b8'; c.beginPath(); c.arc(-5, -15, 2.4, 0, TAU); c.fill(); ink(c, 1); c.beginPath(); c.arc(5, -15, 2.4, 0, TAU); c.fill(); ink(c, 1);
  } else {
    c.fillStyle = '#7c2a25'; c.beginPath(); c.moveTo(-11, -42); c.lineTo(0, -31); c.lineTo(11, -42); c.closePath(); c.fill(); ink(c, 1.8);
    c.fillStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.moveTo(-8, -40); c.lineTo(0, -33.4); c.lineTo(8, -40); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -32); c.lineTo(0, -14); c.stroke();
    c.fillStyle = '#c9c2b0'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(.8, -29 + i * 4.4, 1, 0, TAU); c.fill(); }
    c.fillStyle = '#2b2e34'; rr(c, -8, -17, 16, 4, 2); c.fill(); ink(c, 1.2);
  }
  // arms
  const skin = leon ? '#c2916a' : '#c99a70';
  c.strokeStyle = INK; c.lineWidth = 8.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-13, -37); c.lineTo(-17, -24); c.lineTo(-13, -15); c.stroke();
  c.beginPath(); c.moveTo(13, -37); c.lineTo(17, -24); c.lineTo(13, -15); c.stroke();
  c.strokeStyle = tc[0]; c.lineWidth = 5.6;
  c.beginPath(); c.moveTo(-13, -37); c.lineTo(-16.4, -26); c.stroke();
  c.beginPath(); c.moveTo(13, -37); c.lineTo(16.4, -26); c.stroke();
  c.strokeStyle = skin; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-16.4, -26); c.lineTo(-13, -16); c.stroke();
  c.beginPath(); c.moveTo(16.4, -26); c.lineTo(13, -16); c.stroke();
  c.fillStyle = skin; c.beginPath(); c.arc(-12.6, -14.6, 3.2, 0, TAU); c.fill(); ink(c, 1.4); c.beginPath(); c.arc(12.6, -14.6, 3.2, 0, TAU); c.fill(); ink(c, 1.4);
  // head
  const hg = c.createRadialGradient(-3, -53, 2, 0, -50, 12); hg.addColorStop(0, '#e8b78c'); hg.addColorStop(1, '#c0916a');
  c.fillStyle = hg; c.beginPath(); c.arc(0, -50, 10.6, 0, TAU); c.fill(); ink(c, 2.4);
  c.fillStyle = 'rgba(140,96,64,.3)'; c.beginPath(); c.ellipse(3, -46, 5, 2.4, 0, 0, TAU); c.fill();
  // ears
  c.fillStyle = '#c0916a'; c.beginPath(); c.arc(-10.6, -50, 2.7, 0, TAU); c.arc(10.6, -50, 2.7, 0, TAU); c.fill(); ink(c, 1.3);
  // eyes + brows
  c.fillStyle = '#fff6ea'; c.beginPath(); c.ellipse(-4, -51.4, 2.7, 2.1, 0, 0, TAU); c.ellipse(4, -51.4, 2.7, 2.1, 0, 0, TAU); c.fill();
  c.fillStyle = '#1f1a17'; c.beginPath(); c.arc(-3.7, -51.2, 1.4, 0, TAU); c.arc(4.3, -51.2, 1.4, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-4.2, -51.8, .55, 0, TAU); c.arc(3.8, -51.8, .55, 0, TAU); c.fill();
  c.strokeStyle = '#3a2b21'; c.lineWidth = 1.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-7, -55); c.lineTo(-1.4, -54.4); c.moveTo(1.6, -54.4); c.lineTo(7, -55); c.stroke();
  // nose
  c.strokeStyle = 'rgba(120,76,48,.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -50); c.quadraticCurveTo(1.6, -47.4, -1, -46.8); c.stroke();
  // mouth
  c.strokeStyle = 'rgba(80,38,28,.75)'; c.lineWidth = 1.5;
  if (leon) { c.beginPath(); c.moveTo(-3, -44); c.quadraticCurveTo(0, -43, 3, -44); c.stroke(); }
  else { c.beginPath(); c.moveTo(-3.4, -44.6); c.quadraticCurveTo(0, -42.6, 3.4, -44.6); c.stroke(); }
  // hair / hat / beard
  if (leon) {
    // beard
    const bd = c.createLinearGradient(0, -44, 0, -32); bd.addColorStop(0, '#c4b094'); bd.addColorStop(1, '#8f7b60');
    c.fillStyle = bd; c.beginPath(); c.moveTo(-10.4, -47); c.quadraticCurveTo(-11.6, -34, 0, -30); c.quadraticCurveTo(11.6, -34, 10.4, -47); c.quadraticCurveTo(6, -42, 0, -42); c.quadraticCurveTo(-6, -42, -10.4, -47); c.closePath(); c.fill(); ink(c, 2);
    c.strokeStyle = 'rgba(86,70,50,.45)'; c.lineWidth = 1;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 3.2, -39); c.lineTo(i * 2.6, -32.4); c.stroke(); }
    c.strokeStyle = 'rgba(80,38,28,.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-3.6, -43.6); c.quadraticCurveTo(0, -42.2, 3.6, -43.6); c.stroke();
    // hair sides
    c.fillStyle = '#2a211b'; c.beginPath(); c.arc(-8.4, -53, 4.2, .4, Math.PI * 1.6); c.fill(); c.beginPath(); c.arc(8.4, -53, 4.2, Math.PI * 1.4, Math.PI * 2.6); c.fill();
    // cap
    c.fillStyle = '#8f2a26'; c.beginPath(); c.ellipse(0, -58.6, 11.6, 5.6, 0, Math.PI, 0); c.fill(); ink(c, 2);
    c.fillStyle = '#7a211e'; c.beginPath(); c.ellipse(0, -58.4, 13.4, 2.8, 0, 0, TAU); c.fill(); ink(c, 1.8);
    c.fillStyle = '#2b2e34'; c.beginPath(); c.moveTo(4, -59); c.lineTo(22, -56.6); c.quadraticCurveTo(22, -53.6, 19, -53.4); c.lineTo(4, -56); c.closePath(); c.fill(); ink(c, 1.8);
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(-3, -61, 5, 1.6, -.1, 0, TAU); c.fill();
    c.fillStyle = '#f3ead8'; c.beginPath(); c.arc(0, -59.6, 1.4, 0, TAU); c.fill();
  } else {
    // short hair & stubble
    c.fillStyle = '#3a2c22'; c.beginPath(); c.arc(0, -54, 11, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(8, -58, 11, -49); c.closePath(); c.fill(); ink(c, 1.8);
    c.fillStyle = 'rgba(58,44,34,.45)'; c.beginPath(); c.ellipse(0, -43.6, 7.4, 3.4, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(58,44,34,.55)'; c.lineWidth = 1; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 2.2, -45); c.lineTo(i * 2, -41.4); c.stroke(); }
    // baseball cap
    c.fillStyle = '#4f6b46'; c.beginPath(); c.ellipse(0, -57.4, 11, 5.4, 0, Math.PI, 0); c.fill(); ink(c, 2);
    c.fillStyle = '#3f573a'; c.beginPath(); c.ellipse(8, -56.4, 7, 2.4, .12, 0, TAU); c.fill(); ink(c, 1.6);
    c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(-3.4, -60, 4.6, 1.5, -.1, 0, TAU); c.fill();
  }
  c.restore();
  // name tag + talk bubble
  c.save(); c.translate(x, y);
  const label = n.name.toUpperCase(); c.font = '800 11px system-ui,sans-serif'; c.textAlign = 'center';
  const tw = c.measureText(label).width + 18;
  c.fillStyle = 'rgba(8,12,18,.88)'; rr(c, -tw / 2, -96, tw, 20, 10); c.fill();
  c.strokeStyle = 'rgba(232,163,61,.6)'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#ffd88e'; c.fillText(label, 0, -82);
  const fy = -118 + Math.sin(t * 2.4) * 3;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(1, fy + 1.6, 13, 0, TAU); c.fill();
  const bub = c.createRadialGradient(-4, fy - 4, 1, 0, fy, 14);
  if (n.talked) { bub.addColorStop(0, '#fff8e8'); bub.addColorStop(1, '#d9cfb8'); } else { bub.addColorStop(0, '#ffd58a'); bub.addColorStop(1, '#d18e2a'); }
  c.fillStyle = bub; c.beginPath(); c.arc(0, fy, 12.4, 0, TAU); c.fill(); ink(c, 2);
  c.beginPath(); c.moveTo(-4, fy + 10); c.lineTo(0, fy + 17.4); c.lineTo(4, fy + 10); c.closePath(); c.fill(); ink(c, 1.8);
  c.fillStyle = n.talked ? '#3a332a' : '#241503'; c.font = '900 15px system-ui,sans-serif'; c.fillText(n.talked ? '\u2026' : '!', 0, fy + 5.5);
  c.restore();
}

/* ==========================================================================
   20. BUNNY MEN + LANTERNS
   ========================================================================== */
function drawBunnyMask(c, hx, hy, r, angry, cracks) {
  // ears
  for (const s of [-1, 1]) {
    c.save(); c.translate(hx + s * r * .52, hy - r * 1.26); c.rotate(s * .17);
    const eg = c.createLinearGradient(-r * .28, 0, r * .28, 0); eg.addColorStop(0, '#fffdf6'); eg.addColorStop(1, '#cfc8b8');
    c.fillStyle = eg; c.beginPath(); c.ellipse(0, -r * .3, r * .3, r * .86, 0, 0, TAU); c.fill(); ink(c, 2.2);
    c.fillStyle = '#e2a5ad'; c.beginPath(); c.ellipse(0, -r * .25, r * .14, r * .54, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(190,120,130,.55)'; c.beginPath(); c.ellipse(0, -r * .14, r * .07, r * .28, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-r * .1, -r * .66, r * .06, r * .18, .12, 0, TAU); c.fill();
    // fuzzy base tuft
    c.fillStyle = '#e9e4d8'; c.beginPath(); c.arc(-r * .16, -r * .02, r * .12, 0, TAU); c.arc(r * .16, -r * .02, r * .12, 0, TAU); c.fill();
    c.restore();
  }
  const g = c.createLinearGradient(hx - r, hy - r, hx + r, hy + r); g.addColorStop(0, '#fffdf6'); g.addColorStop(.62, '#efeadf'); g.addColorStop(1, '#cbc4b4');
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(hx + 1.4, hy + 2, r, 0, TAU); c.fill();
  c.fillStyle = g; c.beginPath(); c.arc(hx, hy, r, 0, TAU); c.fill(); ink(c, 2.6);
  // shading along the bottom
  c.fillStyle = 'rgba(90,84,74,.16)'; c.beginPath(); c.arc(hx, hy, r - 1.2, .25, Math.PI - .25); c.closePath(); c.fill();
  // center seam
  c.strokeStyle = 'rgba(110,102,90,.5)'; c.lineWidth = 1.2; c.setLineDash([2.4, 2]); c.beginPath(); c.moveTo(hx, hy - r * .9); c.lineTo(hx, hy - r * .42); c.stroke(); c.setLineDash([]);
  // eye holes with faint glint
  c.fillStyle = '#17141a';
  c.beginPath(); c.ellipse(hx - r * .38, hy - r * .1, r * .23, r * .31, .15, 0, TAU); c.ellipse(hx + r * .38, hy - r * .1, r * .23, r * .31, -.15, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,240,220,.28)'; c.beginPath(); c.arc(hx - r * .42, hy - r * .18, r * .07, 0, TAU); c.arc(hx + r * .34, hy - r * .18, r * .07, 0, TAU); c.fill();
  // stitched rim of eye holes
  c.strokeStyle = 'rgba(120,112,100,.55)'; c.lineWidth = 1; c.beginPath(); c.ellipse(hx - r * .38, hy - r * .1, r * .3, r * .38, .15, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(hx + r * .38, hy - r * .1, r * .3, r * .38, -.15, 0, TAU); c.stroke();
  // nose
  c.fillStyle = '#e7a3a9'; c.beginPath(); c.moveTo(hx - r * .1, hy + r * .16); c.lineTo(hx + r * .1, hy + r * .16); c.lineTo(hx, hy + r * .34); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(hx - r * .03, hy + r * .2, r * .04, r * .025, 0, 0, TAU); c.fill();
  // buck teeth
  c.fillStyle = '#fffdf4'; rr(c, hx - r * .13, hy + r * .38, r * .25, r * .2, r * .04); c.fill();
  c.strokeStyle = 'rgba(80,72,62,.7)'; c.lineWidth = 1; c.strokeRect(hx - r * .13, hy + r * .38, r * .25, r * .2);
  c.beginPath(); c.moveTo(hx, hy + r * .38); c.lineTo(hx, hy + r * .58); c.stroke();
  // whiskers
  c.strokeStyle = 'rgba(70,64,56,.6)'; c.lineWidth = 1.1; c.lineCap = 'round';
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    c.beginPath(); c.moveTo(hx + s * r * .3, hy + r * (.36 + i * .06)); c.quadraticCurveTo(hx + s * r * .62, hy + r * (.32 + i * .1), hx + s * r * .84, hy + r * (.34 + i * .16)); c.stroke();
  }
  // cracks
  c.strokeStyle = 'rgba(60,55,50,.8)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(hx - r * .75, hy - r * .2); c.lineTo(hx - r * .45, hy - r * .05); c.lineTo(hx - r * .55, hy + r * .25); c.stroke();
  if (cracks) {
    c.beginPath(); c.moveTo(hx + r * .7, hy + r * .3); c.lineTo(hx + r * .46, hy + r * .16); c.lineTo(hx + r * .54, hy - r * .06); c.stroke();
    c.beginPath(); c.moveTo(hx + r * .1, hy - r * .84); c.lineTo(hx + r * .22, hy - r * .6); c.lineTo(hx + r * .06, hy - r * .46); c.stroke();
  }
  if (angry) {
    c.strokeStyle = '#1b1915'; c.lineWidth = Math.max(2.2, r * .16); c.lineCap = 'round';
    c.beginPath(); c.moveTo(hx - r * .72, hy - r * .52); c.lineTo(hx - r * .18, hy - r * .28); c.moveTo(hx + r * .72, hy - r * .52); c.lineTo(hx + r * .18, hy - r * .28); c.stroke();
  }
}
function drawEnemy(c, e, t) {
  const brute = e.type === 'brute', slinger = e.type === 'slinger' || e.type === 'tosser', sc = brute ? 1.42 : e.type === 'runner' ? 0.92 : 1;
  const jx = e.hurt > 0 ? (Math.random() - .5) * 4 : 0;
  c.save(); c.translate(e.x + jx, e.y);
  shadowEllipse(c, 0, 4 * sc, 24 * sc, 10 * sc, .44);
  if (e.charging > 0) {
    c.strokeStyle = 'rgba(255,236,200,.32)'; c.lineWidth = 2.5;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-e.chargeDx * i * 12 - 12, -18 * sc - e.chargeDy * i * 8); c.lineTo(-e.chargeDx * i * 12 - 26, -18 * sc - e.chargeDy * i * 8); c.stroke(); }
  }
  if (e.rush && e.vx !== undefined) {
    /* Catch-up/pursuit sprint reads at a glance: speed streaks behind. */
    const vl = Math.hypot(e.vx, e.vy) || 1, rx = e.vx / vl, ry = e.vy / vl;
    c.strokeStyle = 'rgba(255,180,92,.45)'; c.lineWidth = 2.5; c.lineCap = 'round';
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-rx * i * 13, -20 * sc - ry * i * 9); c.lineTo(-rx * (i * 13 + 16), -20 * sc - ry * (i * 13 + 16)); c.stroke(); }
  }
  c.scale(sc, sc);
  const step = Math.sin(e.bob) * 2;
  const pants = brute ? '#3a3d33' : '#2f2e34';
  // legs
  const lg = c.createLinearGradient(-11, 0, 11, 0); lg.addColorStop(0, pants); lg.addColorStop(1, '#1c1b20');
  c.fillStyle = lg; rr(c, -10, -16 + step * .5, 8, 17, 3); c.fill(); ink(c, 2.2); rr(c, 2, -16 - step * .5, 8, 17, 3); c.fill(); ink(c, 2.2);
  c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-7.6, -13 + step * .5); c.lineTo(-7.6, -3 + step * .5); c.moveTo(4.4, -13 - step * .5); c.lineTo(4.4, -3 - step * .5); c.stroke();
  c.fillStyle = '#3c2c1f'; rr(c, -12, -3 + step * .5, 11, 6, 2); c.fill(); ink(c, 1.8); rr(c, 1, -3 - step * .5, 11, 6, 2); c.fill(); ink(c, 1.8);
  c.fillStyle = 'rgba(255,235,200,.2)'; rr(c, -10.6, -2.2 + step * .5, 8.4, 1.6, .8); c.fill(); rr(c, 2.4, -2.2 - step * .5, 8.4, 1.6, .8); c.fill();
  // back arm
  const col = brute ? '#3f4c33' : e.type === 'tosser' ? '#5b4470' : slinger ? '#4f5b44' : e.type === 'runner' ? '#8a3b32' : '#7a5139';
  const ag = c.createLinearGradient(-19, 0, -10, 0); ag.addColorStop(0, col); ag.addColorStop(1, 'rgba(0,0,0,.25)');
  c.fillStyle = col; rr(c, -19, -38, 8, 23, 4); c.fill(); ink(c, 2.2);
  c.fillStyle = 'rgba(0,0,0,.18)'; rr(c, -19, -38, 3, 23, 2); c.fill();
  // torso
  const tg = c.createLinearGradient(-16, -42, 16, -12); tg.addColorStop(0, col); tg.addColorStop(1, 'rgba(0,0,0,.34)');
  c.fillStyle = tg; rr(c, -16, -41, 32, 29, 9); c.fill(); ink(c, 2.6);
  c.fillStyle = 'rgba(255,255,255,.1)'; rr(c, -12, -38, 10, 19, 4); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -40); c.lineTo(0, -14); c.stroke();
  // belt
  c.fillStyle = '#2a2118'; rr(c, -15, -19, 30, 5, 2); c.fill();
  c.fillStyle = '#c9a34f'; rr(c, -3, -19.6, 6, 6, 1.5); c.fill(); ink(c, 1.1);
  if (brute) {
    // red bandana + shoulder pad + chains
    c.fillStyle = '#a8322a'; c.beginPath(); c.moveTo(-12, -42); c.lineTo(0, -30); c.lineTo(12, -42); c.closePath(); c.fill(); ink(c, 1.8);
    c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(-8, -40); c.lineTo(0, -33); c.lineTo(8, -40); c.closePath(); c.fill();
    c.fillStyle = '#6d7278'; c.beginPath(); c.arc(12, -38, 7, 0, TAU); c.fill(); ink(c, 2);
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(10.4, -40, 2.2, 0, TAU); c.fill();
    c.strokeStyle = '#b9c0c4'; c.lineWidth = 1.8; c.setLineDash([3, 2.4]); c.beginPath(); c.moveTo(-12, -34); c.quadraticCurveTo(-2, -26, 10, -30); c.stroke(); c.setLineDash([]);
  } else if (slinger) {
    // bandolier with jars
    c.strokeStyle = '#2c2a24'; c.lineWidth = 5.4; c.beginPath(); c.moveTo(-11, -40); c.lineTo(11, -18); c.stroke();
    c.strokeStyle = '#c9a34f'; c.lineWidth = 1.4; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 4 - 1, -34 + i * 3.5); c.lineTo(i * 4 + 3, -31 + i * 3.5); c.stroke(); }
    for (const [jx2, jy2] of [[-6, -32], [-1, -27], [4, -22]]) {
      c.fillStyle = '#efe1c4'; rr(c, jx2 - 3, jy2 - 4, 6, 7.4, 2); c.fill(); ink(c, 1.1);
      c.fillStyle = '#e58aa8'; c.fillRect(jx2 - 2, jy2 - 1, 4, 3.4);
    }
    // satchel at hip
    c.fillStyle = '#6b4a2c'; rr(c, 9, -20, 10, 10, 3); c.fill(); ink(c, 1.6);
    c.fillStyle = '#c9a34f'; c.beginPath(); c.arc(14, -15, 1.5, 0, TAU); c.fill();
  } else {
    // stitched patch + buttons
    c.fillStyle = '#a67c52'; rr(c, 3, -36, 9, 9, 2); c.fill(); ink(c, 1.2);
    c.strokeStyle = 'rgba(40,24,12,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(5, -33); c.lineTo(10, -33); c.moveTo(6, -31); c.lineTo(9, -31); c.stroke();
    c.fillStyle = '#d9c7a4'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(.8, -35 + i * 5, 1, 0, TAU); c.fill(); }
  }
  // right arm + item
  if (!slinger) {
    c.save(); c.translate(11, -33); c.rotate(e.windup > 0 ? -.9 : -.2);
    c.fillStyle = brute ? '#3f4c33' : '#7a5139'; rr(c, -4.4, -2, 8.8, 21, 4); c.fill(); ink(c, 2.2);
    if (e.type === 'goon' || e.type === 'runner') {
      // wooden bat with nails
      const bg = c.createLinearGradient(-3, 0, 4, 0); bg.addColorStop(0, '#9a7042'); bg.addColorStop(1, '#6e4c28');
      c.fillStyle = bg; c.beginPath(); c.moveTo(-1.8, 14); c.lineTo(1.8, 14); c.lineTo(4.6, -12); c.lineTo(-4.6, -12); c.closePath(); c.fill(); ink(c, 1.6);
      c.fillStyle = '#3a3b42'; for (const [nx2, ny2] of [[-2, -9], [2.4, -6], [-1, -3]]) { c.beginPath(); c.arc(nx2, ny2, 1.1, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(30,18,8,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-1.4, 10); c.lineTo(2, -9); c.stroke();
      c.fillStyle = '#d7a67c'; c.beginPath(); c.arc(0, 14, 3.4, 0, TAU); c.fill(); ink(c, 1.3);
    } else {
      // trash can lid shield
      const lg2 = c.createRadialGradient(-18, -30, 2, -15, -25, 24); lg2.addColorStop(0, '#cfd6da'); lg2.addColorStop(.6, '#9aa2a8'); lg2.addColorStop(1, '#575e64');
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.arc(-13.6, -22.4, 20, 0, TAU); c.fill();
      c.save(); c.translate(-15, -25);
      c.fillStyle = lg2; c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.fill(); ink(c, 2.8);
      c.strokeStyle = 'rgba(30,32,36,.5)'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 14.4, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1.4;
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); c.lineTo(Math.cos(a) * 13.6, Math.sin(a) * 13.6); c.stroke(); }
      c.fillStyle = '#3d4448'; rr(c, -4.4, -4.6, 8.8, 9, 3); c.fill(); ink(c, 1.5);
      c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 18.4, Math.PI * 1.1, Math.PI * 1.62); c.stroke();
      // dents
      c.fillStyle = 'rgba(40,44,48,.3)'; c.beginPath(); c.arc(7, 6, 2.4, 0, TAU); c.arc(-9, 7, 1.8, 0, TAU); c.fill();
      c.restore();
    }
    c.restore();
  } else {
    c.fillStyle = '#4f5b44'; rr(c, 9, -37, 8.4, 20, 4); c.fill(); ink(c, 2.2);
    c.fillStyle = 'rgba(255,255,255,.1)'; rr(c, 10.4, -35, 2.6, 15, 1.4); c.fill();
    // jar in hand with pink contents
    c.save(); c.translate(16, -40); c.rotate(-.2);
    const jg = c.createLinearGradient(-5, -8, 6, 6); jg.addColorStop(0, '#fbf2de'); jg.addColorStop(1, '#d9c9a8');
    c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, -4, -6, 12, 15, 4); c.fill();
    c.fillStyle = jg; rr(c, -6, -8, 12, 15, 4); c.fill(); ink(c, 2);
    c.fillStyle = '#e8799f'; c.beginPath(); rr(c, -5, -1.6, 10, 7.4, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-4, -6, 2, 10);
    c.fillStyle = '#8a6a45'; rr(c, -6, -11, 12, 4.4, 1.6); c.fill(); ink(c, 1.4);
    c.fillStyle = '#d7a67c'; c.beginPath(); c.arc(4, 6, 3.2, 0, TAU); c.fill(); ink(c, 1.2);
    c.restore();
  }
  // head
  drawBunnyMask(c, 0, -49, 12.5, brute, brute || e.type === 'goon');
  if (slinger) {
    // hood / bandana strap
    c.fillStyle = '#3a3229'; rr(c, -11.4, -52.4, 22.8, 4.4, 2.2); c.fill(); ink(c, 1.4);
    c.fillStyle = '#a8322a'; c.beginPath(); c.moveTo(11, -50.4); c.lineTo(18, -47); c.lineTo(16.4, -42.4); c.lineTo(10.6, -48); c.closePath(); c.fill(); ink(c, 1.3);
  }
  if (e.hurt > 0) {
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(0, -30, 20, 34, 0, 0, TAU); c.fill();
  }
  c.restore();
  // indicators
  if (e.aggro || e.hp < e.maxhp) {
    const bw = brute ? 46 : 30, bx = e.x - bw / 2, by = e.y - (brute ? 104 : 82);
    c.fillStyle = 'rgba(8,10,14,.86)'; rr(c, bx - 2.4, by - 2.4, bw + 4.8, 8.8, 4.4); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.stroke();
    const fw = bw * clamp(e.hp / e.maxhp, 0, 1);
    const hg = c.createLinearGradient(bx, 0, bx + bw, 0);
    if (e.type === 'brute') { hg.addColorStop(0, '#ff7a4a'); hg.addColorStop(1, '#ffb27a'); } else { hg.addColorStop(0, '#e8a33d'); hg.addColorStop(1, '#ffe08e'); }
    c.fillStyle = hg; rr(c, bx, by, fw, 4, 2); c.fill();
  }
  if (e.windup > 0) {
    c.fillStyle = '#ffb45c'; c.font = '900 22px system-ui,sans-serif'; c.textAlign = 'center';
    c.strokeStyle = 'rgba(12,8,6,.85)'; c.lineWidth = 5; c.strokeText('!', e.x, e.y - 88);
    c.fillText('!', e.x, e.y - 88);
  }
  if (e.lungeTele > 0) {
    c.strokeStyle = 'rgba(255,96,74,.7)'; c.lineWidth = 3; c.setLineDash([8, 7]);
    const lungeLen = (e.lungeSpd || 380) * (e.lungeDur || 0.38);
    c.beginPath(); c.moveTo(e.x, e.y - 22); c.lineTo(e.x + e.lungeDx * lungeLen, e.y - 22 + e.lungeDy * lungeLen); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#ff7a5c'; c.font = '900 20px system-ui,sans-serif'; c.textAlign = 'center';
    c.fillText('!!', e.x, e.y - 88);
  }
  if (e.slowT > 0) { c.fillStyle = 'rgba(140,200,255,.85)'; c.font = '800 11px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('SLOWED', e.x, e.y - 74); }
  if (e.type === 'brute') {
    if (e.chargeRoll > 0) {
      c.strokeStyle = 'rgba(255,96,74,.65)'; c.lineWidth = 3; c.setLineDash([9, 8]); c.beginPath(); c.moveTo(e.x, e.y - 26); c.lineTo(e.x + e.chargeDx * 190, e.y - 26 + e.chargeDy * 190); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#ff7a5c'; c.font = '900 20px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('!!', e.x, e.y - 114);
    }
    if (e.stun > 0) { for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; drawSpark(c, e.x + Math.cos(a) * 20, e.y - 98 + Math.sin(a) * 6, 4, '#ffe38a'); } }
  }
}
function drawBoss(c, b, t) {
  if (b.defeated) return;
  const sc = 1.62, jx = b.hurt > 0 ? (Math.random() - .5) * 5 : 0;
  c.save(); c.translate(b.x + jx, b.y);
  shadowEllipse(c, 0, 5, 42, 16, .5);
  if (b.active && !b.shield && b.invuln <= 0) {
    const pu = .5 + .5 * Math.sin(t * 8);
    c.strokeStyle = 'rgba(255,110,80,.6)'; c.lineWidth = 4; c.setLineDash([10, 6]); c.beginPath(); c.ellipse(0, 4, 38 + pu * 5, 16 + pu * 3, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  c.scale(sc, sc);
  // boots + legs
  c.fillStyle = '#2c2a28'; rr(c, -12, -17, 11, 19, 3); c.fill(); ink(c, 2.2); rr(c, 2, -17, 11, 19, 3); c.fill(); ink(c, 2.2);
  c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-9, -14); c.lineTo(-9, -2); c.moveTo(5, -14); c.lineTo(5, -2); c.stroke();
  const bt = c.createLinearGradient(0, -5, 0, 3); bt.addColorStop(0, '#4a3a2e'); bt.addColorStop(1, '#2b211a');
  c.fillStyle = bt; rr(c, -14, -4, 14, 7.4, 2.4); c.fill(); ink(c, 1.8); rr(c, 1, -4, 14, 7.4, 2.4); c.fill(); ink(c, 1.8);
  c.fillStyle = 'rgba(255,235,200,.2)'; rr(c, -12.4, -3.2, 10.6, 1.8, .9); c.fill(); rr(c, 2.6, -3.2, 10.6, 1.8, .9); c.fill();
  // arms (rolled shirt sleeves, hairy forearms)
  for (const s of [-1, 1]) {
    const ax = s < 0 ? -22 : 13;
    c.fillStyle = '#9a9b8d'; rr(c, ax, -42, 9.4, 15, 4); c.fill(); ink(c, 2.2);
    c.fillStyle = '#a6a798'; rr(c, ax - .6, -29, 10.6, 4.4, 2); c.fill(); ink(c, 1.4);
    c.fillStyle = '#c9976c'; rr(c, ax + .8, -25, 7.8, 13, 3.6); c.fill(); ink(c, 1.8);
    c.strokeStyle = 'rgba(90,56,32,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ax + 2.4, -21); c.lineTo(ax + 2.4, -16); c.moveTo(ax + 5.8, -22); c.lineTo(ax + 5.8, -15); c.stroke();
    c.fillStyle = '#d7a67c'; c.beginPath(); c.arc(ax + 4.6, -11.4, 4.2, 0, TAU); c.fill(); ink(c, 1.6);
  }
  // overalls over plaid shirt
  const tg = c.createLinearGradient(-19, -44, 19, -10); tg.addColorStop(0, '#a9aa9b'); tg.addColorStop(1, '#7c7e70');
  c.fillStyle = tg; rr(c, -19, -43, 38, 31, 10); c.fill(); ink(c, 2.6);
  c.strokeStyle = 'rgba(60,62,52,.24)'; c.lineWidth = 1.1;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-16, -41 + i * 3.4); c.lineTo(16, -41 + i * 3.4); c.stroke(); c.beginPath(); c.moveTo(-10 + i * 7, -42); c.lineTo(-10 + i * 7, -34); c.stroke(); }
  c.fillStyle = '#5c6844'; rr(c, -15, -32, 30, 21, 6); c.fill(); ink(c, 2.2);
  c.fillStyle = 'rgba(255,255,255,.1)'; rr(c, -12, -30, 11, 14, 3); c.fill();
  c.strokeStyle = '#4a5636'; c.lineWidth = 5; c.beginPath(); c.moveTo(-10, -43); c.lineTo(-7.4, -31); c.moveTo(10, -43); c.lineTo(7.4, -31); c.stroke();
  c.fillStyle = '#e0b55e'; rr(c, -11, -32.4, 6.4, 5.4, 1.6); c.fill(); rr(c, 4.6, -32.4, 6.4, 5.4, 1.6); c.fill(); ink(c, 1.1);
  c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(-7.8, -29.7, 1, 0, TAU); c.arc(7.8, -29.7, 1, 0, TAU); c.fill();
  // bib pocket with bunny patch
  c.strokeStyle = 'rgba(40,40,25,.5)'; c.lineWidth = 1.6; rr(c, -7, -25.4, 14, 10.4, 2); c.stroke();
  c.fillStyle = '#efe6d4'; c.beginPath(); c.arc(0, -20.4, 3.2, 0, TAU); c.fill();
  c.fillStyle = '#efe6d4'; c.beginPath(); c.ellipse(-1.8, -25.4, 1.1, 3, -.2, 0, TAU); c.ellipse(1.8, -25.4, 1.1, 3, .2, 0, TAU); c.fill();
  c.fillStyle = '#3a2c22'; c.beginPath(); c.arc(-1, -20.6, .6, 0, TAU); c.arc(1, -20.6, .6, 0, TAU); c.fill();
  // jar on belt
  c.fillStyle = '#6a4a2c'; rr(c, -19, -24, 38, 4.4, 2); c.fill();
  for (const jx2 of [-14, -9, 9, 14]) {
    c.fillStyle = '#f1e6cc'; rr(c, jx2 - 2.4, -21, 4.8, 6.4, 1.8); c.fill(); ink(c, 1);
    c.fillStyle = '#e8799f'; c.fillRect(jx2 - 1.6, -18.4, 3.2, 2.8);
  }
  // jar in raised hand
  c.save(); c.translate(23, -27); c.rotate(b.throwCd < .35 ? -.5 : -.1);
  c.fillStyle = '#f4ead2'; rr(c, -5, -8, 10, 13, 3.4); c.fill(); ink(c, 1.8);
  c.fillStyle = '#ffd071'; c.beginPath(); rr(c, -4.2, -3, 8.4, 6.6, 2.6); c.fill();
  c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-3.4, -6.4, 1.8, 9);
  c.fillStyle = '#8a6a45'; rr(c, -5, -10.4, 10, 4, 1.6); c.fill(); ink(c, 1.3);
  c.restore();
  // head: skin, beard, mask
  const hg = c.createRadialGradient(-4, -57, 2, 0, -52, 17); hg.addColorStop(0, '#e0b085'); hg.addColorStop(1, '#c09068');
  c.fillStyle = hg; c.beginPath(); c.arc(0, -52, 16, 0, TAU); c.fill(); ink(c, 2.4);
  // ears
  c.fillStyle = '#c09068'; c.beginPath(); c.arc(-15.6, -52, 3.4, 0, TAU); c.arc(15.6, -52, 3.4, 0, TAU); c.fill(); ink(c, 1.4);
  // beard
  const bd = c.createLinearGradient(0, -46, 0, -28); bd.addColorStop(0, '#5a4332'); bd.addColorStop(1, '#35261c');
  c.fillStyle = bd; c.beginPath(); c.moveTo(-14.4, -44); c.quadraticCurveTo(-19, -31, 0, -26); c.quadraticCurveTo(19, -31, 14.4, -44); c.quadraticCurveTo(7, -40, 0, -40); c.quadraticCurveTo(-7, -40, -14.4, -44); c.closePath(); c.fill(); ink(c, 2.2);
  c.strokeStyle = 'rgba(20,12,8,.45)'; c.lineWidth = 1.1;
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 3.4, -39); c.quadraticCurveTo(i * 3.8, -34, i * 3.1, -29.4 + Math.abs(i) * .8); c.stroke(); }
  c.fillStyle = 'rgba(150,122,96,.4)'; c.beginPath(); c.ellipse(-6, -34, 4.4, 2.4, .3, 0, TAU); c.fill();
  // mustache + mouth
  c.fillStyle = '#453327'; c.beginPath(); c.moveTo(-8, -45); c.quadraticCurveTo(0, -49, 8, -45); c.quadraticCurveTo(4, -42.4, 0, -44); c.quadraticCurveTo(-4, -42.4, -8, -45); c.closePath(); c.fill();
  // mask pushed up a little
  drawBunnyMask(c, 0, -54, 15, false, true);
  // phase eyes glow showing through the mask holes
  if (b.active && b.phase >= 1) {
    const al = b.phase === 2 ? .85 : .55;
    c.fillStyle = 'rgba(255,' + (b.phase === 2 ? 70 : 150) + ',50,' + al + ')';
    c.beginPath(); c.arc(-5.6, -55.6, 2.4, 0, TAU); c.arc(5.6, -55.6, 2.4, 0, TAU); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter';
    glowCircle(c, -5.6, -55.6, 9, '255,90,40', .35); glowCircle(c, 5.6, -55.6, 9, '255,90,40', .35);
    c.restore();
  }
  if (b.hurt > 0) { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(0, -34, 25, 44, 0, 0, TAU); c.fill(); }
  c.restore();
  // shield bubble
  if (b.active && b.shield) {
    const pu = .5 + .5 * Math.sin(t * 3.2);
    c.save();
    const sx2 = b.x, sy2 = b.y - 44;
    c.fillStyle = 'rgba(255,208,120,' + (.05 + .04 * pu) + ')'; c.beginPath(); c.arc(sx2, sy2, 62, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,214,130,' + (.5 + .24 * pu) + ')'; c.lineWidth = 3.6; c.setLineDash([14, 9]); c.lineDashOffset = t * 22;
    c.beginPath(); c.arc(sx2, sy2, 62, 0, TAU); c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(255,236,180,.2)'; c.lineWidth = 9; c.beginPath(); c.arc(sx2, sy2, 62, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,244,210,.34)'; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = t * 1.6 + i * TAU / 3;
      c.beginPath(); c.arc(sx2, sy2, 53, a, a + .6); c.stroke();
    }
    // hex-ish runes floating around
    for (let i = 0; i < 6; i++) {
      const a = -t * .8 + i * TAU / 6;
      drawSpark(c, sx2 + Math.cos(a) * 62, sy2 + Math.sin(a) * 62, 3.4 + pu * 1.4, 'rgba(255,232,170,.9)');
    }
    c.restore();
  }
  // vulnerable warning sparks
  if (b.active && !b.shield && b.invuln <= 0) {
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + i * TAU / 4;
      drawSpark(c, b.x + Math.cos(a) * 34, b.y - 118 + Math.sin(a) * 9, 4.4, 'rgba(255,196,110,.9)');
    }
  }
  if (b.invuln > 0) { c.fillStyle = '#ffe38a'; c.font = '900 20px system-ui,sans-serif'; c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const a = t * 6 + i * TAU / 3; c.fillText('*', b.x + Math.cos(a) * 32, b.y - 122 + Math.sin(a) * 8); } }
  if (!b.started && !b.active) {
    const fy = b.y - 144 + Math.sin(t * 2.4) * 4;
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(b.x + 1, fy + 1.6, 15, 0, TAU); c.fill();
    const bg2 = c.createRadialGradient(b.x - 5, fy - 5, 1, b.x, fy, 16); bg2.addColorStop(0, '#ffd58a'); bg2.addColorStop(1, '#d18e2a');
    c.fillStyle = bg2; c.beginPath(); c.arc(b.x, fy, 14, 0, TAU); c.fill(); ink(c, 2.4);
    c.beginPath(); c.moveTo(b.x - 5, fy + 12); c.lineTo(b.x, fy + 20); c.lineTo(b.x + 5, fy + 12); c.closePath(); c.fill(); ink(c, 2);
    c.fillStyle = '#241503'; c.font = '900 18px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('!', b.x, fy + 6.5);
  }
}
function drawLantern(c, l, t) {
  if (!l.lit) return;
  const pu = .5 + .5 * Math.sin(t * 4 + l.glow), fl = Math.sin(t * 11 + l.glow * 3) * .8;
  c.save();
  c.save(); c.globalCompositeOperation = 'lighter';
  glowCircle(c, l.x, l.y, 78, '255,166,74', (.26 + .12 * pu).toFixed(3));
  glowCircle(c, l.x, l.y, 40, '255,224,140', (.42 + .2 * pu).toFixed(3));
  c.restore();
  // hanging rope + tassel
  c.strokeStyle = '#5a4630'; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(l.x, l.y - 27); c.quadraticCurveTo(l.x + 4, l.y - 31, l.x + 8, l.y - 28); c.stroke();
  c.fillStyle = '#a8322a'; c.beginPath(); c.moveTo(l.x - 2, l.y + 17); c.lineTo(l.x + 2, l.y + 17); c.lineTo(l.x + 4, l.y + 25); c.lineTo(l.x, l.y + 22); c.lineTo(l.x - 4, l.y + 25); c.closePath(); c.fill(); ink(c, 1.2);
  // bunny ears
  for (const s of [-1, 1]) {
    c.save(); c.translate(l.x + s * 5.2, l.y - 12); c.rotate(s * .17);
    const eg = c.createLinearGradient(-3, 0, 3, 0); eg.addColorStop(0, '#fff0bc'); eg.addColorStop(1, '#f0a53c');
    c.fillStyle = eg; c.beginPath(); c.ellipse(0, -8.6, 3.6, 10.4, 0, 0, TAU); c.fill(); ink(c, 1.8);
    c.fillStyle = 'rgba(214,110,44,.7)'; c.beginPath(); c.ellipse(0, -8.2, 1.5, 6.4, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-1.2, -12, .9, 3, .15, 0, TAU); c.fill();
    c.restore();
  }
  // glass body
  const lg = c.createRadialGradient(l.x - 4 + fl * .4, l.y - 5, 1.5, l.x, l.y, 15);
  lg.addColorStop(0, '#fffbe0'); lg.addColorStop(.45, '#ffd478'); lg.addColorStop(.86, '#f08a34'); lg.addColorStop(1, '#c9631f');
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(l.x + 1.4, l.y + 2, 13.4, 14.8, 0, 0, TAU); c.fill();
  c.fillStyle = lg; c.beginPath(); c.ellipse(l.x, l.y, 12.5, 14, 0, 0, TAU); c.fill(); ink(c, 2.4);
  // inner flame
  c.fillStyle = 'rgba(255,252,224,' + (.75 + .2 * pu).toFixed(3) + ')';
  c.beginPath(); c.moveTo(l.x + fl * .6, l.y - 8); c.quadraticCurveTo(l.x + 4.4, l.y - 1, l.x + fl * .5, l.y + 5); c.quadraticCurveTo(l.x - 4.4, l.y - 1, l.x + fl * .6, l.y - 8); c.fill();
  c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(l.x - 3.4, l.y - 4.6, 2, 4.2, .35, 0, TAU); c.fill();
  // face
  c.fillStyle = 'rgba(50,25,10,.74)'; c.beginPath(); c.ellipse(l.x - 4.2, l.y - 1, 1.9, 2.7, 0, 0, TAU); c.ellipse(l.x + 4.2, l.y - 1, 1.9, 2.7, 0, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,236,180,.6)'; c.beginPath(); c.arc(l.x - 4.8, l.y - 1.8, .6, 0, TAU); c.arc(l.x + 3.6, l.y - 1.8, .6, 0, TAU); c.fill();
  c.fillStyle = 'rgba(150,66,26,.75)'; c.beginPath(); c.moveTo(l.x - 1.8, l.y + 3.4); c.lineTo(l.x + 1.8, l.y + 3.4); c.lineTo(l.x, l.y + 5); c.closePath(); c.fill();
  // dark cap and base
  c.fillStyle = '#5a3218'; rr(c, l.x - 4.6, l.y - 16, 9.2, 4.4, 1.6); c.fill(); ink(c, 1.2);
  c.fillStyle = '#e8a33d'; rr(c, l.x - 3, l.y + 12, 6, 6.4, 1.6); c.fill(); ink(c, 1.2);
  c.fillStyle = 'rgba(255,236,170,.4)'; c.fillRect(l.x - 2, l.y + 13, 1.4, 4);
  drawSpark(c, l.x + 17, l.y - 18, 3 + pu * 2.4, 'rgba(255,244,200,.95)');
  drawSpark(c, l.x - 16, l.y + 9, 2 + pu * 1.6, 'rgba(255,226,160,.8)');
  c.restore();
}
/* ==========================================================================
   21. COURTNEY + EFFECTS + ATMOSPHERE
   ========================================================================== */
function drawPlayer(c, t) {
  const p = player, ang = p.aim, sq = p.squirrel > 0;
  c.save(); c.translate(p.x, p.y);
  if (sq) {
    const pu = .5 + .5 * Math.sin(t * 6);
    c.save(); c.globalCompositeOperation = 'lighter';
    glowCircle(c, 0, -8, 58, '255,206,110', (.26 + .06 * pu).toFixed(3));
    c.restore();
    c.strokeStyle = 'rgba(255,224,150,' + (.55 + .3 * pu).toFixed(3) + ')'; c.lineWidth = 2.5; c.setLineDash([10, 6]); c.lineDashOffset = -t * 40;
    c.beginPath(); c.ellipse(0, 2, 28 + pu * 2, 12.5, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 3; i++) { const a = t * 2.4 + i * TAU / 3; drawSpark(c, Math.cos(a) * 25, -14 + Math.sin(a * 1.3) * 13, 2.6 + (i === 0 ? pu * 1.4 : 0), 'rgba(255,232,170,.85)'); }
  }
  // dash afterimages
  if (p.dashT > 0) {
    for (let i = 1; i <= 3; i++) {
      c.fillStyle = 'rgba(232,222,200,' + (.16 / i).toFixed(3) + ')';
      c.beginPath(); c.ellipse(-p.dashDx * i * 12, -24 - p.dashDy * i * 8, 13 - i * 2, 26 - i * 5, 0, 0, TAU); c.fill();
    }
  }
  shadowEllipse(c, 0, 4, 25, 9.6, .46);
  if (p.invuln > 0 && p.dashT <= 0) c.globalAlpha = .58 + .42 * Math.sin(t * 42);
  const moving = p.moving || p.dashT > 0;
  const sw = moving ? Math.sin(p.walkPhase) * 3.5 : 0;
  const bob = moving ? Math.abs(Math.sin(p.walkPhase)) * 1.3 : Math.sin(t * 2.1) * .7;
  // legs
  const jeans = c.createLinearGradient(-11, 0, 11, 0); jeans.addColorStop(0, '#3a4050'); jeans.addColorStop(.55, '#262a34'); jeans.addColorStop(1, '#171a21');
  c.fillStyle = jeans; rr(c, -10, -18 + sw * .5, 8.6, 18, 3.5); c.fill(); ink(c, 2.2); rr(c, 1.4, -18 - sw * .5, 8.6, 18, 3.5); c.fill(); ink(c, 2.2);
  c.strokeStyle = 'rgba(160,176,206,.28)'; c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(-7.4, -15 + sw * .5); c.lineTo(-7.2, -5 + sw * .5); c.moveTo(4.2, -15 - sw * .5); c.lineTo(4.4, -5 - sw * .5); c.stroke();
  // knee patches
  c.fillStyle = 'rgba(92,104,130,.55)'; rr(c, -8.2, -11 + sw * .5, 5, 4.4, 1.5); c.fill(); rr(c, 3, -11 - sw * .5, 5, 4.4, 1.5); c.fill();
  // boots
  const boot = c.createLinearGradient(0, -5, 0, 2); boot.addColorStop(0, '#402f23'); boot.addColorStop(1, '#241b15');
  c.fillStyle = boot; rr(c, -12.4, -5 + sw * .5, 11.6, 7.4, 2.5); c.fill(); ink(c, 1.8); rr(c, .8, -5 - sw * .5, 11.6, 7.4, 2.5); c.fill(); ink(c, 1.8);
  c.fillStyle = 'rgba(255,236,204,.24)'; rr(c, -11, -3.8 + sw * .5, 8.8, 1.8, .9); c.fill(); rr(c, 2.2, -3.8 - sw * .5, 8.8, 1.8, .9); c.fill();
  c.strokeStyle = '#c9a35e'; c.lineWidth = 1.1;
  c.beginPath(); c.moveTo(-9, -2.8 + sw * .5); c.lineTo(-5.6, -2.2 + sw * .5); c.moveTo(4.2, -2.8 - sw * .5); c.lineTo(7.6, -2.2 - sw * .5); c.stroke();
  // left arm (behind rifle)
  c.fillStyle = '#5d6845'; rr(c, -19.4, -41 + bob * .3, 8.6, 23, 4); c.fill(); ink(c, 2.3);
  c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, -19.4, -41 + bob * .3, 3, 23, 2); c.fill();
  c.fillStyle = '#4b5638'; rr(c, -20, -22 + bob * .3, 10, 4.4, 2); c.fill(); ink(c, 1.3);
  c.translate(0, -bob * .35);
  // jacket
  const jg = c.createLinearGradient(-15, -46, 15, -14); jg.addColorStop(0, '#8a9668'); jg.addColorStop(.5, '#6f7b52'); jg.addColorStop(1, '#4d5839');
  c.fillStyle = jg; rr(c, -15, -44, 30, 29, 10); c.fill(); ink(c, 2.6);
  c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, -12, -41, 8, 19, 4); c.fill();
  // shirt under jacket
  c.fillStyle = '#22242b'; rr(c, -5, -44, 10, 22, 3); c.fill();
  c.strokeStyle = 'rgba(160,170,190,.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -43); c.lineTo(0, -23); c.stroke();
  // lapels
  c.fillStyle = '#7d8960'; c.beginPath(); c.moveTo(-5, -44); c.lineTo(-11, -42); c.lineTo(-7.4, -32); c.closePath(); c.fill(); ink(c, 1.3);
  c.beginPath(); c.moveTo(5, -44); c.lineTo(11, -42); c.lineTo(7.4, -32); c.closePath(); c.fill(); ink(c, 1.3);
  // pockets + stitching
  c.strokeStyle = 'rgba(22,28,16,.5)'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(-11.6, -26); c.lineTo(-6, -26); c.moveTo(6, -26); c.lineTo(11.6, -26); c.stroke();
  c.strokeStyle = 'rgba(255,240,200,.2)'; c.lineWidth = 1; c.setLineDash([2.6, 2]);
  c.beginPath(); c.moveTo(-13.4, -21.4); c.lineTo(13.4, -21.4); c.stroke(); c.setLineDash([]);
  // belt buckle
  c.fillStyle = '#2a2118'; rr(c, -14, -19, 28, 4.6, 2); c.fill();
  c.fillStyle = '#e0b55e'; rr(c, -3.6, -19.6, 7.2, 5.8, 1.6); c.fill(); ink(c, 1.1);
  c.fillStyle = '#8a661f'; c.beginPath(); c.arc(0, -16.7, 1.3, 0, TAU); c.fill();
  // shoulder seams & collar strap
  c.fillStyle = '#87946a'; rr(c, -15, -42, 6.4, 10.4, 3); c.fill(); ink(c, 1.5); rr(c, 8.6, -42, 6.4, 10.4, 3); c.fill(); ink(c, 1.5);
  // red neckerchief
  c.fillStyle = '#a8322a'; c.beginPath(); c.moveTo(-8, -44); c.lineTo(0, -38); c.lineTo(8, -44); c.closePath(); c.fill(); ink(c, 1.5);
  c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(-5, -43); c.lineTo(0, -39.6); c.lineTo(5, -43); c.closePath(); c.fill();
  // rifle
  c.save(); c.translate(0, -33);
  const rt = p.reloadT > 0 ? Math.sin((1 - p.reloadT / RELOAD_TIME) * Math.PI) : 0;
  c.rotate(ang + .42 * rt);
  if (p.flash > 0) {
    c.save(); c.globalAlpha = clamp(p.flash / .09, 0, 1);
    const fg = c.createRadialGradient(48, 0, 1, 48, 0, 26 + p.flash * 90); fg.addColorStop(0, 'rgba(255,246,210,.95)'); fg.addColorStop(.4, 'rgba(255,214,130,.6)'); fg.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = fg; c.beginPath(); c.arc(48, 0, 26 + p.flash * 90, 0, TAU); c.fill();
    drawSpark(c, 46, 0, 12 + p.flash * 80, '#fff0b8'); drawSpark(c, 39, 0, 6, '#ffffff'); drawSpark(c, 46, 0, 4 + p.flash * 30, '#ffffff');
    c.restore();
  }
  // sling
  c.strokeStyle = '#3d2c1c'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(2, -3); c.quadraticCurveTo(16, 9, 30, 2.4); c.stroke();
  // stock
  const stg = c.createLinearGradient(-12, -4, 6, 4); stg.addColorStop(0, '#8a6238'); stg.addColorStop(.5, '#6f4d2f'); stg.addColorStop(1, '#4d3520');
  c.fillStyle = stg; c.beginPath(); c.moveTo(-13, -4); c.lineTo(1, -3.4); c.lineTo(6, 2.6); c.lineTo(-10, 4.6); c.closePath(); c.fill(); ink(c, 2);
  c.strokeStyle = 'rgba(30,18,8,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-9, -1.4); c.lineTo(-1, -.8); c.moveTo(-7, 2); c.lineTo(0, 1.8); c.stroke();
  c.fillStyle = '#2c2c34'; rr(c, -13.6, -4.4, 3.6, 9.4, 1.4); c.fill(); ink(c, 1.2);
  // barrel + receiver
  c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, 0); c.lineTo(40, 0); c.stroke();
  const bg = c.createLinearGradient(0, -3, 0, 3); bg.addColorStop(0, '#8a929e'); bg.addColorStop(.5, '#5a616b'); bg.addColorStop(1, '#363b43');
  c.strokeStyle = bg; c.lineWidth = 3; c.beginPath(); c.moveTo(5, 0); c.lineTo(39, 0); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = .9; c.beginPath(); c.moveTo(8, -1); c.lineTo(36, -1); c.stroke();
  // muzzle brake + front sight
  c.fillStyle = '#2b2f36'; rr(c, 37, -3.2, 5.4, 6.4, 1.4); c.fill(); ink(c, 1.2);
  c.fillStyle = '#1f2126'; c.fillRect(40.4, -2, 1.4, 4);
  c.fillStyle = '#3a3f48'; rr(c, 31, -6.6, 3, 4.4, 1); c.fill();
  // fore-end wood
  c.fillStyle = '#7d5836'; rr(c, 9, -3.4, 16, 6.8, 2); c.fill(); ink(c, 1.7);
  c.strokeStyle = 'rgba(30,18,8,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(11, -1); c.lineTo(23, -.6); c.moveTo(11, 1.5); c.lineTo(22, 1.6); c.stroke();
  // receiver + lever
  c.fillStyle = '#343943'; rr(c, 1, -3.6, 9, 7.2, 2); c.fill(); ink(c, 1.5);
  c.strokeStyle = '#4a505b'; c.lineWidth = 2.2; c.beginPath(); c.arc(5, 5, 4.4, -.4, Math.PI * .95); c.stroke();
  // scope
  c.fillStyle = '#22262d'; rr(c, 5, -10.4, 17, 5.6, 2.6); c.fill(); ink(c, 1.6);
  c.fillStyle = 'rgba(150,190,220,.5)'; rr(c, 7, -9.4, 10, 1.5, .7); c.fill();
  c.fillStyle = '#3c4048'; rr(c, 7, -5.4, 2.6, 2.4, .8); c.fill(); rr(c, 17.4, -5.4, 2.6, 2.4, .8); c.fill();
  c.fillStyle = '#ffd071'; c.beginPath(); c.arc(21.4, -7.6, 1.7, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(21, -8.1, .7, 0, TAU); c.fill();
  // magazine
  c.fillStyle = '#3c4048'; rr(c, 22, 2.6, 6.4, 5.2, 1.6); c.fill(); ink(c, 1.4);
  c.fillStyle = 'rgba(255,255,255,.14)'; rr(c, 23.2, 3.4, 4, 1.2, .5); c.fill();
  c.restore();
  // trigger arm
  c.save(); c.translate(5, -35); c.rotate(ang * .55 + .3);
  const sa = c.createLinearGradient(-4, 0, 4, 0); sa.addColorStop(0, '#7f8b5f'); sa.addColorStop(1, '#5a6543');
  c.fillStyle = sa; rr(c, -4.2, -1.4, 8.4, 15, 4); c.fill(); ink(c, 2.1);
  c.fillStyle = '#4b5638'; rr(c, -4.8, 11.4, 9.6, 3.6, 1.6); c.fill(); ink(c, 1.2);
  c.fillStyle = '#d7a67c'; rr(c, -3.2, 14.6, 6.4, 6.6, 2.6); c.fill(); ink(c, 1.5);
  c.strokeStyle = 'rgba(120,76,48,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-1.2, 17.4); c.lineTo(-1, 20); c.moveTo(1.2, 17.4); c.lineTo(1.2, 20); c.stroke();
  c.restore();
  // head
  const hg = c.createRadialGradient(-3, -56, 2, 0, -52, 13); hg.addColorStop(0, '#efc098'); hg.addColorStop(.7, '#d9a47b'); hg.addColorStop(1, '#b98660');
  c.fillStyle = hg; c.beginPath(); c.arc(0, -53, 10.6, 0, TAU); c.fill(); ink(c, 2.4);
  // ear
  c.fillStyle = '#c9976f'; c.beginPath(); c.ellipse(-10.2, -51.4, 2.8, 3.8, -.2, 0, TAU); c.fill(); ink(c, 1.2);
  // hair back + strands
  const hr = c.createLinearGradient(-11, -64, 11, -46); hr.addColorStop(0, '#3a2c22'); hr.addColorStop(.5, '#231d19'); hr.addColorStop(1, '#151110');
  c.fillStyle = hr; c.beginPath();
  c.arc(0, -55, 11.4, Math.PI * 1.01, Math.PI * 1.99);
  c.quadraticCurveTo(9.4, -61, 12.4, -50.4); c.quadraticCurveTo(7, -57.4, 2, -57.6); c.quadraticCurveTo(-5, -57.8, -10.6, -49.6); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(150,112,80,.45)'; c.lineWidth = 1.1; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-6, -62); c.quadraticCurveTo(0, -65, 6.4, -61.4); c.moveTo(-2, -64.4); c.quadraticCurveTo(3, -64.6, 7.6, -62.4); c.stroke();
  // ponytail swaying behind
  const ps = Math.sin(t * 4 + (moving ? p.walkPhase : 0)) * 2;
  c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(8.6, -58); c.quadraticCurveTo(17, -55 + ps, 15.4, -42 + ps * 1.4); c.stroke();
  c.strokeStyle = '#2a221d'; c.lineWidth = 5; c.beginPath(); c.moveTo(8.6, -58); c.quadraticCurveTo(17, -55 + ps, 15.4, -42 + ps * 1.4); c.stroke();
  c.strokeStyle = 'rgba(140,104,74,.4)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(10.4, -56.6); c.quadraticCurveTo(15.6, -54 + ps, 15, -45 + ps * 1.3); c.stroke();
  c.fillStyle = '#b3232a'; c.beginPath(); c.ellipse(10.6, -56.6, 3.4, 2.4, .5, 0, TAU); c.fill(); ink(c, 1);
  // face
  c.fillStyle = 'rgba(160,110,80,.32)'; c.beginPath(); c.arc(-6.6, -52.6, 4, Math.PI * .55, Math.PI * 1.55); c.fill();
  c.fillStyle = '#fff6ea'; c.beginPath(); c.ellipse(-3.4, -52.2, 2.5, 2, 0, 0, TAU); c.ellipse(3.9, -52.2, 2.5, 2, 0, 0, TAU); c.fill();
  c.fillStyle = '#1e1a17'; c.beginPath(); c.arc(-3.1, -52, 1.45, 0, TAU); c.arc(4.2, -52, 1.45, 0, TAU); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-3.6, -52.6, .6, 0, TAU); c.arc(3.7, -52.6, .6, 0, TAU); c.fill();
  // lashes + brows
  c.strokeStyle = '#1f1715'; c.lineWidth = 1.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-6.4, -54.6); c.lineTo(-1.8, -55); c.moveTo(2.4, -55); c.lineTo(7, -54.8); c.stroke();
  c.lineWidth = 1.1; c.beginPath(); c.moveTo(-5.8, -53.6); c.lineTo(-7.4, -54.8); c.moveTo(6.4, -53.6); c.lineTo(7.8, -54.8); c.stroke();
  // nose
  c.strokeStyle = 'rgba(120,76,48,.7)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(.4, -51.6); c.quadraticCurveTo(1.8, -49, -1, -48.4); c.stroke();
  // freckles
  c.fillStyle = 'rgba(150,92,60,.55)'; for (const [fx, fy] of [[-5.4, -49.4], [-3.8, -48.4], [5.8, -49.4], [4.4, -48.4], [.8, -49]]) { c.beginPath(); c.arc(fx, fy, .55, 0, TAU); c.fill(); }
  // mouth
  c.strokeStyle = 'rgba(110,48,38,.85)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-2.6, -46.2); c.quadraticCurveTo(.4, -44.6, 3.6, -46.4); c.stroke();
  c.fillStyle = 'rgba(210,120,110,.35)'; c.beginPath(); c.ellipse(-3.8, -47.2, 1.8, 1, .3, 0, TAU); c.fill();
  // hair fringe over forehead
  c.fillStyle = '#231d19'; c.beginPath(); c.moveTo(-10, -54.4); c.quadraticCurveTo(-6, -61.4, 1.4, -60.6); c.quadraticCurveTo(8.2, -60.8, 10.8, -54.4); c.quadraticCurveTo(6, -57.8, 1, -57.4); c.quadraticCurveTo(-4.6, -57.4, -10, -54.4); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(140,104,74,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -58.6); c.quadraticCurveTo(0, -60.4, 5.6, -58.6); c.stroke();
  c.restore();
}
function drawAimGuide(c, t) {
  if (state !== 'play' || !zone || player.dead) return;
  const sq = player.squirrel > 0, tg = player.target;
  if (tg) {
    const sx = player.x + Math.cos(player.aim) * 24, sy = player.y - 32 + Math.sin(player.aim) * 24;
    c.save();
    // tracer guide line
    c.strokeStyle = sq ? 'rgba(255,236,170,.46)' : 'rgba(255,220,150,.26)'; c.lineWidth = 1.5; c.setLineDash([3, 8]); c.beginPath(); c.moveTo(sx, sy); c.lineTo(tg.x, tg.y); c.stroke(); c.setLineDash([]);
    const rr2 = Math.max(15, tg.r + 7 + Math.sin(t * 5) * 1.5);
    // soft glow under reticle
    c.save(); c.globalCompositeOperation = 'lighter'; glowCircle(c, tg.x, tg.y, rr2 + 14, sq ? '255,232,160' : '255,196,96', .22); c.restore();
    c.strokeStyle = sq ? '#fff0b8' : '#ffd071'; c.lineWidth = 2.4; c.shadowColor = 'rgba(255,200,90,.8)'; c.shadowBlur = 8;
    c.beginPath(); c.arc(tg.x, tg.y, rr2, 0, TAU); c.stroke(); c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255,240,200,.5)'; c.lineWidth = 1.2; c.beginPath(); c.arc(tg.x, tg.y, rr2 - 4, 0, TAU); c.stroke();
    c.strokeStyle = sq ? '#fff0b8' : '#ffd071'; c.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t * .6 + Math.PI / 4; c.beginPath(); c.moveTo(tg.x + Math.cos(a) * (rr2 + 3), tg.y + Math.sin(a) * (rr2 + 3)); c.lineTo(tg.x + Math.cos(a) * (rr2 + 9), tg.y + Math.sin(a) * (rr2 + 9)); c.stroke(); }
    c.fillStyle = '#fff6dd'; c.beginPath(); c.arc(tg.x, tg.y, 2.2, 0, TAU); c.fill();
    c.restore();
  } else if (mouse.active && !IS_TOUCH) {
    const mw = mouseWorld();
    c.save(); c.strokeStyle = 'rgba(255,240,214,.78)'; c.lineWidth = 2;
    c.beginPath(); c.arc(mw.x, mw.y, 9, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(mw.x - 15, mw.y); c.lineTo(mw.x - 5, mw.y); c.moveTo(mw.x + 5, mw.y); c.lineTo(mw.x + 15, mw.y); c.moveTo(mw.x, mw.y - 15); c.lineTo(mw.x, mw.y - 5); c.moveTo(mw.x, mw.y + 5); c.lineTo(mw.x, mw.y + 15); c.stroke();
    c.fillStyle = 'rgba(255,236,190,.9)'; c.beginPath(); c.arc(mw.x, mw.y, 1.6, 0, TAU); c.fill();
    c.restore();
  }
}
function drawShots(c, t) {
  for (const b of bullets) {
    const tx = b.x - b.vx * .022, ty = b.y - b.vy * .022;
    c.save(); c.lineCap = 'round';
    if (b.sq) {
      c.strokeStyle = 'rgba(255,206,110,.28)'; c.lineWidth = 12; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
      c.strokeStyle = 'rgba(255,232,170,.55)'; c.lineWidth = 6; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
    } else {
      c.strokeStyle = 'rgba(255,214,150,.2)'; c.lineWidth = 7; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
    }
    c.strokeStyle = b.sq ? '#ffe08a' : '#fff0d2'; c.lineWidth = b.sq ? 4.2 : 2.8; c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(b.x, b.y, b.sq ? 3.6 : 2.4, 0, TAU); c.fill();
    c.restore();
  }
  for (const j of jars) {
    c.save(); c.strokeStyle = 'rgba(245,230,200,.22)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(j.x - j.vx * .05, j.y - j.vy * .05); c.lineTo(j.x, j.y); c.stroke();
    c.translate(j.x, j.y); c.rotate(j.spin);
    c.fillStyle = 'rgba(0,0,0,.2)'; rr(c, -5, -6.4, 12, 16, 4); c.fill();
    const jg = c.createLinearGradient(-6, -8, 6, 8); jg.addColorStop(0, '#fdf5e2'); jg.addColorStop(1, '#d6c6a4');
    c.fillStyle = jg; rr(c, -6, -8, 12, 16, 4); c.fill(); ink(c, 2);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-3.8, -5.4, 2.2, 10);
    c.fillStyle = j.fromBoss ? '#ffd071' : '#8a6a45'; rr(c, -5.5, -11.4, 11, 4.6, 1.6); c.fill(); ink(c, 1.5);
    c.strokeStyle = 'rgba(110,80,40,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, -2); c.lineTo(2, 2); c.moveTo(2, -2); c.lineTo(-2, 2); c.stroke();
    c.restore();
  }
  for (const p of particles) {
    const al = clamp(p.life / p.max, 0, 1);
    c.globalAlpha = al; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r * (0.6 + 0.4 * al), 0, TAU); c.fill();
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
  // warm light pools on the ground
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const s of (def.stringLights || [])) {
    for (const pt of s.pts) glowCircle(c, pt[0], pt[1] + 74, 120, '255,190,104', def.time === 'night' ? .15 : .1);
  }
  for (const tr of (def.trailers || [])) {
    if (!tr.glow) continue;
    glowCircle(c, tr.x + tr.w * .2, tr.y + tr.h + 6, 86, '255,198,116', .16);
    glowCircle(c, tr.x + tr.w * .44, tr.y + tr.h + 6, 86, '255,198,116', .14);
  }
  c.restore();
  if (!z._motes) {
    const rng = mulberry32(def.seed * 31 + 5);
    z._motes = [];
    for (let i = 0; i < 54; i++) z._motes.push({ x: rng() * def.w, y: rng() * def.h, p: rng() * TAU, s: .35 + rng() * .65, r: 1 + rng() * 1.9 });
  }
  if (def.time === 'golden') {
    // drifting pollen and seeds in the sun
    for (const m of z._motes) {
      const x = m.x + Math.sin(t * m.s * .8 + m.p) * 24, y = m.y + Math.cos(t * m.s * .6 + m.p * 1.3) * 15;
      if (!vis(x, y, 8)) continue;
      const a = .16 + .4 * (.5 + .5 * Math.sin(t * 1.6 * m.s + m.p));
      c.save(); c.globalCompositeOperation = 'lighter';
      glowCircle(c, x, y, m.r * 4.4, '255,238,180', (a * .5).toFixed(3));
      c.restore();
      c.fillStyle = 'rgba(255,244,204,' + a.toFixed(3) + ')'; c.beginPath(); c.arc(x, y, m.r, 0, TAU); c.fill();
    }
  } else if (def.time === 'sunset') {
    // glowing fireflies at dusk
    for (const ff of z.fireflies) {
      const x = ff.x + Math.sin(t * ff.s + ff.p) * 18, y = ff.y + Math.cos(t * ff.s * .7 + ff.p) * 11;
      if (!vis(x, y, 14)) continue;
      const a = .22 + .5 * (.5 + .5 * Math.sin(t * 2 * ff.s + ff.p));
      c.save(); c.globalCompositeOperation = 'lighter'; glowCircle(c, x, y, 13, '255,236,150', (a * .58).toFixed(3)); c.restore();
      c.fillStyle = 'rgba(255,248,200,' + a.toFixed(3) + ')'; c.beginPath(); c.arc(x, y, 1.9, 0, TAU); c.fill();
    }
    // drifting autumn leaves
    for (let i = 0; i < 14; i++) {
      const m = z._motes[i];
      const x = ((m.x + Math.sin(t * .5 + m.p) * 46 + t * 18 * m.s) % def.w + def.w) % def.w;
      const y = ((m.y + t * 24 * m.s + Math.sin(t * .9 + i) * 14) % def.h + def.h) % def.h;
      if (!vis(x, y, 12)) continue;
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.3 * m.s + m.p) * 1.1);
      c.fillStyle = ['#c98a3c', '#b5672f', '#d9a441', '#a8502a'][i % 4]; c.globalAlpha = .86;
      c.beginPath(); c.ellipse(0, 0, m.r * 2.8, m.r * 1.1, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(76,42,16,.55)'; c.lineWidth = .9; c.beginPath(); c.moveTo(-m.r * 2.6, 0); c.lineTo(m.r * 2.6, 0); c.stroke();
      c.restore();
    }
  } else {
    // fireflies at night
    for (const ff of z.fireflies) {
      const x = ff.x + Math.sin(t * ff.s + ff.p) * 16, y = ff.y + Math.cos(t * ff.s * .7 + ff.p) * 10;
      if (!vis(x, y, 14)) continue;
      const a = .25 + .55 * (.5 + .5 * Math.sin(t * 2 * ff.s + ff.p));
      c.save(); c.globalCompositeOperation = 'lighter'; glowCircle(c, x, y, 14, '255,236,150', (a * .62).toFixed(3)); c.restore();
      c.fillStyle = 'rgba(255,248,200,' + a.toFixed(3) + ')'; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill();
    }
    // cool night wash + warm light around Courtney
    c.save();
    c.fillStyle = 'rgba(8,14,40,.15)'; c.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
    c.globalCompositeOperation = 'lighter';
    glowCircle(c, player.x, player.y - 14, 310, '255,196,120', .16);
    glowCircle(c, player.x, player.y - 14, 120, '255,214,150', .1);
    c.restore();
  }
}
let gradeCache = { key: '', cv: null };
function drawGrade(c, def, t) {
  const key = def.time + ':' + W + 'x' + H;
  if (gradeCache.key !== key || !gradeCache.cv) {
    const cv = document.createElement('canvas'); cv.width = Math.max(1, W); cv.height = Math.max(1, H);
    const x = cv.getContext('2d');
    paintGrade(x, def.time);
    gradeCache = { key, cv };
  }
  c.drawImage(gradeCache.cv, 0, 0, W, H);
}
function paintGrade(c, time) {
  c.save();
  if (time === 'golden') {
    let g = c.createLinearGradient(W, 0, W * .25, H);
    g.addColorStop(0, 'rgba(255,184,96,.2)'); g.addColorStop(.5, 'rgba(255,170,80,.05)'); g.addColorStop(1, 'rgba(40,30,60,.07)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W * .92, -H * .1, 20, W * .92, -H * .1, Math.max(W, H) * .9);
    g.addColorStop(0, 'rgba(255,214,140,.22)'); g.addColorStop(.4, 'rgba(255,190,110,.07)'); g.addColorStop(1, 'rgba(255,190,110,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  } else if (time === 'sunset') {
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,128,64,.14)'); g.addColorStop(.55, 'rgba(190,80,70,.07)'); g.addColorStop(1, 'rgba(24,16,48,.24)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W * .08, H * .12, 20, W * .08, H * .12, Math.max(W, H) * .85);
    g.addColorStop(0, 'rgba(255,170,96,.22)'); g.addColorStop(.45, 'rgba(255,140,80,.06)'); g.addColorStop(1, 'rgba(255,140,80,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  } else {
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(10,16,52,.2)'); g.addColorStop(.6, 'rgba(12,18,48,.09)'); g.addColorStop(1, 'rgba(4,8,24,.24)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W * .86, H * .06, 10, W * .86, H * .06, Math.max(W, H) * .55);
    g.addColorStop(0, 'rgba(160,190,255,.2)'); g.addColorStop(.4, 'rgba(120,150,230,.06)'); g.addColorStop(1, 'rgba(120,150,230,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  c.restore();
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
function drawDecoy(c, t) {
  const d = magic.decoy; if (!d) return;
  const bob = Math.sin(t * 6) * 2, fade = clamp(d.t / 0.6, 0, 1);
  c.save(); c.translate(d.x, d.y); c.globalAlpha = 0.55 + 0.45 * fade;
  shadowEllipse(c, 0, 4, 22, 9, .4);
  glowCircle(c, 0, -22 + bob, 42, '255,140,190', .3);
  c.strokeStyle = '#8a4a62'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -2); c.lineTo(0, -16 + bob); c.stroke();
  c.fillStyle = '#ff8fb8'; c.beginPath(); c.ellipse(0, -26 + bob, 17, 11, -0.25, 0, TAU); c.fill(); ink(c, 2.2);
  c.strokeStyle = '#ff8fb8'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(12, -30 + bob); c.quadraticCurveTo(24, -44 + bob, 17, -52 + bob); c.stroke();
  c.fillStyle = '#ffb7d2'; c.beginPath(); c.arc(17, -53 + bob, 6, 0, TAU); c.fill(); ink(c, 1.8);
  c.fillStyle = '#2a1a20'; c.beginPath(); c.moveTo(22, -54 + bob); c.lineTo(31, -50 + bob); c.lineTo(22, -48 + bob); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-5, -29 + bob, 8, 4.5, -0.4, 0, TAU); c.fill();
  c.restore();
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
  if (magic.decoy) list.push({ y: magic.decoy.y, fn: () => drawDecoy(ctx, t) });
  list.push({ y: player.y, fn: () => drawPlayer(ctx, t) });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) o.fn();
  drawAimGuide(ctx, t);
  drawShots(ctx, t);
  drawFloatingTexts(ctx);
  drawAmbient(ctx, zone, def, t);
  ctx.restore();
  drawGrade(ctx, def, t);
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
      end() { finishGame(); }, revive, save: saveGame, focus: tryFocus, dash: doDash, cast: castSpell, magic: () => magic, zones: ZONE_DEFS.length, totalFlam: TOTAL_FLAM, prog: () => prog, event: () => zoneEvent, buy: buyUpgrade, loop: startLoop, daily: startDaily
    };
  }
  requestAnimationFrame(frame);
}
boot();
})();

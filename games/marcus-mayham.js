/* ============================================================
   BUNNY MAN JUDGEMENT DAY — A Sun N Fun Musou
   Mobile-first musou action RPG · LeonLink
   ============================================================ */
(function () {
'use strict';

/* ---------------- small helpers ---------------- */
var $ = function (id) { return document.getElementById(id); };
var TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function rndInt(a, b) { return Math.floor(rnd(a, b + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function dist(ax, ay, bx, by) { return Math.sqrt(dist2(ax, ay, bx, by)); }
function angDiff(a, b) { var d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  var m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
}
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function isTouchUI() {
  try { return matchMedia('(hover:hover) and (pointer:fine) and (min-width:900px)').matches ? false : true; } catch (e) { return true; }
}

/* ---------------- game data ---------------- */
var WORLD_W = 1900, WORLD_H = 1500, WORLD_PAD = 48;

var WEAPON_TIERS = [
  { min: 1, name: 'Trusty', tag: 'It has seen things.', tier: 0 },
  { min: 3, name: 'Rebar-Bound', tag: 'Leon welded a little hate into it.', tier: 1 },
  { min: 5, name: 'Chrome-Plated', tag: 'Shiny. Mean. Mostly legal.', tier: 2 },
  { min: 7, name: 'Rabbitbane', tag: 'The rabbits know its name.', tier: 3 },
  { min: 9, name: 'Judgement-Forged', tag: "Leon's masterpiece. Smells like victory and motor oil.", tier: 4 }
];
function weaponInfo(lv) {
  var out = WEAPON_TIERS[0];
  for (var i = 0; i < WEAPON_TIERS.length; i++) if (lv >= WEAPON_TIERS[i].min) out = WEAPON_TIERS[i];
  return out;
}
function weaponDisplay(lv, hero) {
  hero = hero || heroInfo();
  return weaponInfo(lv).name + ' ' + hero.weapon;
}
/* index = current weapon level; cost to go from level L to L+1 */
var FORGE_SCRAP = [0, 60, 120, 190, 280, 390, 520, 670, 840, 1030, 0];
var FORGE_STEEL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 0];
var MAX_WEAPON_LV = 10, MAX_LEVEL = 20;

var ATTR_INFO = [
  { id: 'might', ico: 'M', name: 'Might', desc: '+3% attack per point' },
  { id: 'grit', ico: 'G', name: 'Grit', desc: '+10 max HP and +2.2% armor per point' },
  { id: 'fury', ico: 'F', name: 'Fury', desc: '+6% Mayham gain and +3% skill damage per point' }
];

var PASSIVES = [
  { lv: 1, name: 'Opening Moves', desc: 'Three-hit combo and ROUT: a spin that clears a crowd.' },
  { lv: 2, name: 'Finisher', desc: 'Adds a fourth, full-circle spin to the basic combo.' },
  { lv: 3, name: 'Slam', desc: 'Unlocks SLAM: a leaping shockwave that stuns a crowd.' },
  { lv: 5, name: 'Thick Skin', desc: '+15% maximum health.' },
  { lv: 7, name: 'Heavy Hands', desc: '+20% damage to captains and Bunny Man. Your swings gain reach.' },
  { lv: 9, name: 'Mayham Mastery', desc: 'Mayham Mode lasts 2 extra seconds and heals 10% when triggered.' },
  { lv: 11, name: 'Old-School Swing', desc: 'ROUT and SLAM recharge 20% faster.' },
  { lv: 13, name: 'Scrap Sense', desc: '+25% scrap from battle wins and +10% critical hit chance.' },
  { lv: 15, name: 'Sun N Fun Legend', desc: '+15% attack. The whole park knows your name.' }
];

var CAST = {
  marcus: { name: 'Marcus', role: 'The Heavy', img: '/img/sun-n-fun/marcus.jpg' },
  leon: { name: 'Leon', role: 'Blacksmith', img: '/img/sun-n-fun/leon.jpg' },
  april: { name: 'April', role: 'Field Medic', img: '/img/sun-n-fun/april.jpg' },
  courtney: { name: 'Courtney', role: 'Star Thrower', img: '/img/sun-n-fun/courtney.jpg' },
  ali: { name: 'Ali', role: 'Supply Drop', img: '/img/sun-n-fun/ali.jpg' },
  clyde: { name: 'Clyde', role: 'Tailgate', img: '/img/sun-n-fun/clyde.jpg' },
  bunny: { name: 'Bunny Man', role: 'Cult Leader', img: '/img/sun-n-fun/bunny-man.jpg' },
  note: { name: 'A Note', role: 'From Bunny Man', img: '/img/sun-n-fun/bunny-man.jpg' },
  elmo: { name: 'Elmo', role: 'Old Man of the Woods', img: '/img/marcus-mayham/epilogue-elmo.svg' },
  narr: { name: 'Sun N Fun', role: 'Night', img: '/img/marcus-mayham/hero.jpg' }
};

var CREW = [
  { id: 'april', name: 'April', role: 'Field Medic', img: '/img/sun-n-fun/april.jpg',
    line: '"Hold still. You bleed on my boots, I charge extra."' },
  { id: 'courtney', name: 'Courtney', role: 'Star Thrower', img: '/img/sun-n-fun/courtney.jpg',
    line: '"Pick me and I\'ll throw the first stars myself."' },
  { id: 'ali', name: 'Ali', role: 'Supply Drop', img: '/img/sun-n-fun/ali.jpg',
    line: '"Pick me and the crates swing with me."' },
  { id: 'clyde', name: 'Clyde', role: 'Tailgate', img: '/img/sun-n-fun/clyde.jpg',
    line: '"Pick me and the tailgate comes with me."' }
];

var HEROES = [
  { id: 'marcus', name: 'Marcus', role: 'The Heavy', img: '/img/sun-n-fun/marcus.jpg',
    weapon: 'Fire Axe', q: 'Roughhouse', e: 'Woods Slam', musouWord: 'MAYHAM',
    kit: 'Wide axe swings and the hardest hits in the crew. +15% attack.',
    open: {
      lead: 'Tonight, Marcus lifts his fire axe and takes back the Woods Trail.',
      night: "Every night, birds make sounds in the dark trees. Every morning, people have messed with my stuff. Birds and people are out to get me. Now they have joined Bunny Man's cult. <b>They are all out to get me.</b>",
      reply: 'Fine. Just keep the forge hot and the beer cold.',
      camp: "\"Keep the forge hot, Leon. I'll bring the scrap.\"",
      replies: {
        2: "\"Wouldn't dream of it.\"",
        3: "\"Appreciate it. Keep it off the fish.\"",
        4: "\"We were never even, Clyde.\"",
        5: "\"I'll try to bleed quietly.\""
      }
    },
    look: { bare: true, shirt: '#1b171c', shirt2: '#0f0d11', skin: '#d7a17a', hair: '#5a3a22', beard: true, stubble: true, emblem: true, pants: '#262126', weapon: 'axe', band: '#ffb347' },
    mods: { atk: 1.15, hp: 1.0, speed: 1.0, crit: 0, musou: 1.0, skillCd: 1.0, spinDmg: 1.0, spinR: 1.0, slamDmg: 1.0 } },
  { id: 'leon', name: 'Leon', role: 'Blacksmith', img: '/img/sun-n-fun/leon.jpg',
    weapon: 'Twin Forge Blades', q: 'Anvil Spin', e: 'Quench Drop', musouWord: 'LACERATE',
    kit: 'Fastest in the crew. Swings two forge blades and strikes 25% faster.',
    open: {
      lead: 'Tonight, Leon takes both forge blades off the wall and heads for the Woods Trail.',
      night: "My rivals are cutting me out of chimney work. They took my jobs, then they joined Bunny Man's cult to run me out of Sun N Fun. <b>They want me out of chimney work for good.</b>",
      reply: "Fine. I'll keep the fire hot. Somebody else keeps the beer cold.",
      camp: "\"I'll keep the fire hot myself. I'll bring the scrap.\"",
      replies: {
        2: "\"Save one for the blade, Courtney.\"",
        3: "\"Bring the crate. I'll keep the dock clear.\"",
        4: "\"Even? Clyde, you still owe me for the last tailgate.\"",
        5: "\"I'll try to keep it to one bruise.\""
      }
    },
    look: { shirt: '#2e2922', shirt2: '#1c1815', skin: '#c99670', hair: '#6b5a48', beard: true, stubble: true, hairStyle: 'capBandana', armTattoo: true, emblem: false, pants: '#1e1c20', weapon: 'blades', dual: true, band: '#b3232a' },
    mods: { atk: 0.82, hp: 1.06, speed: 1.28, crit: 0, musou: 1.0, skillCd: 0.85, spinDmg: 1.05, spinR: 1.0, slamDmg: 1.18, atkCd: 0.74 } },
  { id: 'april', name: 'April', role: 'Field Medic', img: '/img/sun-n-fun/april.jpg',
    weapon: 'Medic Crowbar', q: 'Triage Spin', e: 'Shock Pad', musouWord: 'TRIAGE',
    kit: 'Field medic. Triage Spin heals 15% of her health, Shock Pad heals 6%, and she slowly heals when nobody hits her.',
    open: {
      lead: 'Tonight, April grabs her medic crowbar and walks the Woods Trail.',
      night: "People keep coming to my clinic. They want me in Bunny Man's cult. They leave rabbit masks on my cot and say the cult will not take no. <b>They are trying to get me in the cult.</b>",
      reply: "Fine. I'll patch the wounds. You keep the beer cold.",
      camp: "\"I'll bring the bandages. You keep the scrap coming.\"",
      replies: {
        2: "\"Drop three. I'll patch up whatever's left.\"",
        3: "\"Drop it near me. I'll keep everyone standing.\"",
        4: "\"I'll hold you to that shield, Clyde.\"",
        5: "\"I'll keep the medkit ready. Try to stay on your feet.\""
      }
    },
    look: { floral: true, shirt: '#d9776a', shirt2: '#b65a4e', skin: '#e6b696', hair: '#7a3320', beard: false, hairStyle: 'longWavy', female: true, freckles: true, lip: '#b34a44', emblem: false, pants: '#2a2028', weapon: 'crowbar', band: '#ff6f91' },
    mods: { atk: 0.94, hp: 1.0, speed: 1.04, crit: 0, musou: 1.1, skillCd: 1.0, spinDmg: 1.0, spinR: 1.0, slamDmg: 1.0, healOnQ: 0.15, healOnE: 0.06, regen: 0.008 } },
  { id: 'courtney', name: 'Courtney', role: 'Star Thrower', img: '/img/sun-n-fun/courtney.jpg',
    weapon: 'Giant War Fan', q: 'Fan Sweep', e: 'Starfall', musouWord: 'CRUSADE',
    kit: 'Fan and stars. Throws ninja stars from far away. Faster on her feet, a wider ROUT ring and +8% critical hit chance.',
    open: {
      lead: 'Tonight, Courtney opens her giant war fan and takes the high ground on the Woods Trail.',
      night: "I have haters. They want me gone. They joined Bunny Man's cult and now they wear rabbit masks and keep my name on a list. <b>My haters are out to get me.</b>",
      reply: "Fine. I'll take the high ground. Somebody keep the beer cold.",
      camp: "\"I'll bring the stars. You keep the scrap coming.\"",
      replies: {
        2: "\"I'll throw the first three. You keep moving.\"",
        3: "\"I'll watch the water from the high ground. Drop it when I wave.\"",
        4: "\"Keep that tailgate up. I'll do the rest from here.\"",
        5: "\"I'll stay on the roof. You won't have to patch me.\""
      }
    },
    look: { tank: true, shirt: '#17161a', shirt2: '#0d0c0f', skin: '#d9a67f', hair: '#1b1412', beard: false, hairStyle: 'undercut', female: true, freckles: true, mark: 'cross', lip: '#b34a44', emblem: false, pants: '#22242c', weapon: 'fan', band: '#58c9c2' },
    mods: { atk: 1.0, hp: 0.95, speed: 1.1, crit: 0.08, musou: 1.0, skillCd: 1.0, spinDmg: 1.1, spinR: 1.28, slamDmg: 0.95, ranged: true, atkCd: 1.05 } },
  { id: 'ali', name: 'Ali', role: 'Supply Drop', img: '/img/sun-n-fun/ali.jpg',
    weapon: 'Grim Reaper Blade', q: 'Crate Swing', e: 'Drop Zone', musouWord: 'ANNIHILATE',
    kit: 'Supply drop. Swings a grim reaper blade. Gains Mayham 25% faster. Crate Swing adds 20 Mayham.',
    open: {
      lead: 'Tonight, Ali lifts her grim reaper blade and heads out to the Woods Trail.',
      night: "Creeps keep showing up at my drop zone. They enlisted in Bunny Man's cult just to get at my crates. Now they wear rabbit masks and they are coming for me. <b>The creeps enlisted in the cult.</b>",
      reply: "Fine. I'll pack the crates. Just keep the beer cold.",
      camp: "\"I'll bring the crates. You keep the scrap coming.\"",
      replies: {
        2: "\"Three stars, then I'll drop a crate on the rest.\"",
        3: "\"I'll get the truck through. Keep the rabbits off my tail.\"",
        4: "\"Good. I'll drop a crate behind that tailgate.\"",
        5: "\"I'll drop the bandages in a crate. Stay on your feet.\""
      }
    },
    look: { tank: true, shirt: '#141318', shirt2: '#0b0a0e', skin: '#e3b596', hair: '#15121a', beard: false, hairStyle: 'longWavy', female: true, freckles: true, mark: 'stars', lip: '#b34a44', emblem: false, pants: '#1c1a22', weapon: 'scythe', band: '#9ff0b5' },
    mods: { atk: 0.98, hp: 1.05, speed: 1.0, crit: 0, musou: 1.25, skillCd: 1.0, spinDmg: 1.0, spinR: 1.0, slamDmg: 1.0, musouOnQ: 20 } },
  { id: 'clyde', name: 'Clyde', role: 'Tailgate', img: '/img/sun-n-fun/clyde.jpg',
    weapon: 'Sledgehammer', q: 'Tailgate Spin', e: 'Bumper Slam', musouWord: 'CALAMITY',
    kit: 'The wall. Swings a sledgehammer. +18% health. Tailgate Spin raises a damage shield for 3 seconds.',
    open: {
      lead: 'Tonight, Clyde picks up his sledgehammer and rolls out to the Woods Trail.',
      night: "I have rivals. They want my spot, my truck and my tailgate. They joined Bunny Man's cult to take it all. <b>My rivals are out to get me.</b>",
      reply: "Fine. I'll bring the tailgate. Somebody keep the beer cold.",
      camp: "\"I'll bring the tailgate. You keep the scrap coming.\"",
      replies: {
        2: "\"Nice throws. I'll hold the gate behind you.\"",
        3: "\"I'll keep the truck covered. Drop it right on time.\"",
        4: "\"Tailgate's up. Nobody gets past the bumper.\"",
        5: "\"I'll keep the shield up. You keep the bandages handy.\""
      }
    },
    look: { shirt: '#55603c', shirt2: '#3a442a', skin: '#c99b78', hair: '#8a7f72', beard: true, sleeves: true, hairStyle: 'cap', emblem: false, pants: '#23251f', weapon: 'sledge', band: '#6fe3d2' },
    mods: { atk: 0.96, hp: 1.18, speed: 0.98, crit: 0, musou: 1.0, skillCd: 1.0, spinDmg: 1.0, spinR: 1.08, slamDmg: 1.0, shieldOnQ: 3.2 } }
];
var heroOverride = null;
function heroInfo() {
  var id = heroOverride || (save && save.hero);
  for (var i = 0; i < HEROES.length; i++) if (HEROES[i].id === id) return HEROES[i];
  if (heroOverride) for (var j = 0; j < HEROES.length; j++) if (HEROES[j].id === heroOverride) return HEROES[j];
  return HEROES[0];
}

var CAPTAINS = {
  rocco: { name: 'Rocco Rye', title: 'The Torch of the Night Woods', special: 'slam', color: '#ff7a2e', scale: 1.3, hpMul: 0.92, dmgMul: 1.0,
    line: '"The woods look better burning!"' },
  dustdevil: { name: 'Dust Devil', title: 'Outrider of Ponderosa Road', special: 'sweep', color: '#ffb35a', scale: 1.18, hpMul: 0.82, dmgMul: 0.9,
    line: '"You\'ll never catch me!"' },
  mudflap: { name: 'Mudflap', title: 'Road Boss of the Clubhouse', special: 'slam', color: '#c98b4a', scale: 1.4, hpMul: 1.0, dmgMul: 1.05,
    line: '"Club\'s closed."' },
  gill: { name: 'Gill Gaff', title: 'Dock Rat', special: 'volley', color: '#58c9c2', scale: 1.16, hpMul: 0.82, dmgMul: 0.95,
    line: '"Get off my dock!"' },
  trixie: { name: 'Trixie Longears', title: 'Pond Shark', special: 'sweep', color: '#ff6f91', scale: 1.22, hpMul: 0.95, dmgMul: 1.0,
    line: '"I run these waters now, sweetheart."' },
  sinker: { name: "Ol' Sinker", title: 'The Anchor', special: 'slam', color: '#8fa9c2', scale: 1.5, hpMul: 1.12, dmgMul: 1.1,
    line: '"Heavy things sink. So do you."' },
  backspin: { name: 'Backspin', title: 'Clown Mouth Guard', special: 'volley', color: '#8fe05f', scale: 1.2, hpMul: 0.95, dmgMul: 1.0,
    line: '"Fore! Heads up!"' },
  cueball: { name: 'Cue Ball', title: 'Kingpin of Arcade Alley', special: 'slam', color: '#c79bff', scale: 1.34, hpMul: 1.0, dmgMul: 1.02,
    line: '"Eight ball says you\'re going down."' },
  windmill: { name: 'The Windmill', title: 'Hole 3 Final Boss', special: 'sweep', color: '#ffd45c', scale: 1.42, hpMul: 1.08, dmgMul: 1.05,
    line: '"Round and round you go."' },
  amp: { name: 'Amp', title: 'Feedback Fiend', special: 'volley', color: '#ff8c42', scale: 1.2, hpMul: 0.9, dmgMul: 1.0,
    line: '"Let\'s turn it up to eleven!"' },
  feedback: { name: 'Feedback', title: 'Stage Front Boss', special: 'sweep', color: '#ff5e9c', scale: 1.28, hpMul: 1.02, dmgMul: 1.02,
    line: '"You\'re not on the set list, pal."' },
  stagehand: { name: 'Stagehand', title: 'Rigger of the Light Rig', special: 'slam', color: '#77d5ff', scale: 1.38, hpMul: 1.05, dmgMul: 1.05,
    line: '"Watch the lights."' },
  encore: { name: 'Encore', title: 'The Showstopper', special: 'volley', color: '#ffb03b', scale: 1.42, hpMul: 1.18, dmgMul: 1.12,
    line: '"One more song. One more beating."' },
  bramble: { name: 'Bramble', title: 'Thorn of the Old Woods', special: 'sweep', color: '#8fd06a', scale: 1.22, hpMul: 0.95, dmgMul: 1.02,
    line: '"Lost, city boy?"' },
  briarpatch: { name: 'Briar Patch', title: 'Warden of the Ranger Post', special: 'volley', color: '#79c08a', scale: 1.28, hpMul: 1.05, dmgMul: 1.06,
    line: '"Ain\'t nobody past this post."' },
  mamahare: { name: 'Mama Hare', title: 'The Hollow Oak Bully', special: 'slam', color: '#e5a05a', scale: 1.5, hpMul: 1.14, dmgMul: 1.12,
    line: '"Mama\'s gonna teach you some manners."' },
  timber: { name: 'Timber', title: 'The Fallen Giant', special: 'slam', color: '#c79156', scale: 1.58, hpMul: 1.24, dmgMul: 1.16,
    line: '"Timberrrr!"' },
  bigthumper: { name: 'Big Thumper', title: 'Cult Enforcer', special: 'slam', color: '#ff6a3d', scale: 1.52, hpMul: 1.16, dmgMul: 1.15,
    line: '"Boss says hi."' },
  flop: { name: 'Flop', title: 'Court Jester of the Cult', special: 'sweep', color: '#ff9ad5', scale: 1.28, hpMul: 1.06, dmgMul: 1.08,
    line: '"Watch me pull a hammer out of my—"' },
  longshadow: { name: 'Longshadow', title: 'Keeper of the Longhouse', special: 'volley', color: '#9aa9ff', scale: 1.34, hpMul: 1.12, dmgMul: 1.12,
    line: '"You\'re a long way from your trailer."' },
  'itsgayassrichie': { name: "it'sGayassRichie", title: 'Cult Captain', special: 'slam', color: '#ff7a9a', scale: 1.28, hpMul: 0.95, dmgMul: 1.0, line: '"You heard me. Run it back."' },
  'iammeowmeow': { name: 'IAm Meowmeow', title: 'Cult Captain', special: 'sweep', color: '#ffb35a', scale: 1.22, hpMul: 0.9, dmgMul: 0.95, line: '"Meow means no."' },
  'taskforce': { name: 'TaskForce', title: 'Cult Captain', special: 'volley', color: '#58c9c2', scale: 1.3, hpMul: 1.0, dmgMul: 1.02, line: '"Task force? More like task failed."' },
  'debts': { name: 'Debts', title: 'Cult Captain', special: 'slam', color: '#c98b4a', scale: 1.34, hpMul: 1.05, dmgMul: 1.05, line: '"You owe me."' },
  'urex': { name: 'urEx', title: 'Cult Captain', special: 'sweep', color: '#ff6f91', scale: 1.2, hpMul: 0.88, dmgMul: 0.92, line: '"We are not getting back together."' },
  'twistedclown': { name: 'TwistedClown', title: 'Cult Captain', special: 'volley', color: '#8fe05f', scale: 1.26, hpMul: 0.96, dmgMul: 1.0, line: '"Honk."' },
  'juggarnaught': { name: 'Juggarnaught', title: 'Cult Captain', special: 'slam', color: '#c79bff', scale: 1.5, hpMul: 1.15, dmgMul: 1.12, line: '"Nothing stops this."' },
  'benzsogay': { name: 'BenzsoGay', title: 'Cult Captain', special: 'sweep', color: '#ffd45c', scale: 1.24, hpMul: 0.92, dmgMul: 0.98, line: '"Nice car. Mine is better."' },
  'ilovetits': { name: 'ILoveTits', title: 'Cult Captain', special: 'volley', color: '#ff8c42', scale: 1.18, hpMul: 0.9, dmgMul: 0.95, line: '"Eyes up here, champ."' },
  'smurfmeoften': { name: 'SmurfmeOften', title: 'Cult Captain', special: 'sweep', color: '#77d5ff', scale: 1.2, hpMul: 0.9, dmgMul: 0.95, line: '"Blue and bruised."' },
  'toottoot': { name: 'tootToot', title: 'Cult Captain', special: 'volley', color: '#ffb03b', scale: 1.22, hpMul: 0.94, dmgMul: 0.98, line: '"All aboard."' },
  'ugotnething': { name: 'ugotneThing', title: 'Cult Captain', special: 'slam', color: '#8fd06a', scale: 1.3, hpMul: 1.0, dmgMul: 1.0, line: '"You got nothing."' },
  'iknoitsridiculous': { name: 'iknoItsRidiculous', title: 'Cult Captain', special: 'sweep', color: '#79c08a', scale: 1.26, hpMul: 0.96, dmgMul: 1.0, line: '"I know. It is."' },
  'knockemout': { name: 'knockEmout', title: 'Cult Captain', special: 'slam', color: '#e5a05a', scale: 1.32, hpMul: 1.02, dmgMul: 1.02, line: '"One punch. That is all it takes."' },
  'meluvuwongtime': { name: 'meluvuwong time', title: 'Cult Captain', special: 'volley', color: '#9aa9ff', scale: 1.24, hpMul: 0.95, dmgMul: 0.98, line: '"Love you long time."' },
  bunny: { name: 'Bunny Man', title: 'Cult Leader', special: 'boss', color: '#ff4a2e', scale: 1.9, hpMul: 4.2, dmgMul: 1.3, boss: true,
    line: '"Dude. You brought a weapon to a rabbit fight?"' }
};

var STAGES = [
  {
    id: 'nightwoods', num: 1, title: 'Bird Sounds at Night', sub: 'Sun N Fun · The Woods Trail', est: '~1.5 min', theme: 'woods', mode: 'circles',
    desc: "Bunny Man's rabbit cult took the Woods Trail. He enlisted raiders from Ponderosa, Woodland and Blackburn trailer parks and gave every one of them a rabbit mask. Rocco Rye is holding the trail. Take it back.",
    routGoal: 80, routCaptain: null,
    keeps: [{ x: 1090, y: 560, name: 'Night Trail', cap: 'rocco' }],
    finalCaptain: null, boss: null, finalAt: { x: 1090, y: 500 },
    start: { x: 330, y: 1040 },
    spawns: [{ x: 1440, y: 270 }, { x: 800, y: 220 }, { x: 1520, y: 930 }, { x: 420, y: 310 }],
    scrap: 90, steel: 1, xp: 160,
    talks: [
      { who: 'leon', text: '"Rocco Rye is holding the woods trail. Big fella. Slow. Hit him anyway."' },
      { who: 'hero', text: '' }
    ],
    afterNote: '"Dude. You broke Rocco. He was my best torch guy. The cult is only getting started. — B."'
  },
  {
    id: 'ponderosa', num: 2, title: 'Ponderosa Rabbits', sub: 'Ponderosa Trailer Park · Cult Recruits', est: '~2.5 min', theme: 'ponderosa', mode: 'annihilate',
    desc: 'Bunny Man enlisted the raiders of Ponderosa Trailer Park and gave every one of them a rabbit mask. They took the clubhouse and started charging tolls on Sun N Fun Road. Dust Devil runs fast. Mudflap hits like a tow truck.',
    routGoal: 130, routCaptain: 'dustdevil',
    keeps: [{ x: 1180, y: 480, name: 'Ponderosa Clubhouse', cap: 'mudflap' }, { x: 1530, y: 1010, name: 'Ponderosa Trailer Row', cap: null }],
    finalCaptain: null, boss: null, finalAt: { x: 1180, y: 480 },
    start: { x: 330, y: 1190 },
    spawns: [{ x: 920, y: 250 }, { x: 1560, y: 300 }, { x: 1600, y: 1160 }, { x: 500, y: 300 }],
    scrap: 160, steel: 1, xp: 240,
    talks: [
      { who: 'courtney', text: '"Mudflap\'s at the clubhouse. Whoever goes in, don\'t let him corner you."' },
      { who: 'hero', text: '' }
    ],
    afterNote: '"Dude. Mudflap says you fight dirty. Ponderosa was my best chapter. — B."'
  },
  {
    id: 'woodland', num: 3, title: 'Woodland Rabbits', sub: 'Woodland Trailer Park · Cult Recruits', est: '~2.5 min', theme: 'woods', mode: 'circles',
    desc: 'Next stop: Woodland Trailer Park. Trixie Longears and her back-lot rats joined the rabbit cult and turned the trailers into a warren. They all wear rabbit masks now. Clear the Woodland gate and the back lots.',
    routGoal: 210, routCaptain: 'gill',
    keeps: [{ x: 1420, y: 980, name: 'Woodland Gate', cap: 'trixie' }, { x: 800, y: 470, name: 'Woodland Back Lots', cap: 'sinker' }],
    finalCaptain: null, boss: null, finalAt: { x: 1420, y: 980 },
    start: { x: 330, y: 1210 },
    spawns: [{ x: 1540, y: 300 }, { x: 420, y: 320 }, { x: 1620, y: 720 }, { x: 1080, y: 1260 }],
    scrap: 240, steel: 2, xp: 330,
    talks: [
      { who: 'ali', text: '"Watch the water. Trixie\'s at the gate, Ol\' Sinker\'s in the back lots."' },
      { who: 'hero', text: '' }
    ],
    afterNote: '"Dude. You wrecked my Woodland chapter. I mean, it\'s still there. But emotionally, wrecked. — B."'
  },
  {
    id: 'blackburn', num: 4, title: 'Blackburn Rabbits', sub: 'Blackburn Trailer Park · Cult Recruits', est: '~2.5 min', theme: 'ponderosa', mode: 'annihilate',
    desc: 'The Blackburn Trailer Park recruits are the meanest rabbits in the cult. Cue Ball holds the clubhouse, The Windmill guards the cult gate, and Backspin is laughing at the back row. Every one of them wears a rabbit mask.',
    routGoal: 195, routCaptain: null,
    keeps: [{ x: 1250, y: 430, name: 'Blackburn Cult Gate', cap: 'windmill' }, { x: 560, y: 470, name: 'Blackburn Clubhouse', cap: 'cueball' }, { x: 1480, y: 1060, name: 'Blackburn Back Row', cap: 'backspin' }],
    finalCaptain: null, boss: null, finalAt: { x: 1250, y: 430 },
    start: { x: 330, y: 1220 },
    spawns: [{ x: 900, y: 240 }, { x: 1580, y: 320 }, { x: 1600, y: 1180 }, { x: 850, y: 1250 }, { x: 480, y: 300 }],
    scrap: 330, steel: 2, xp: 430,
    talks: [
      { who: 'clyde', text: '"Three captains in Blackburn. Gate, clubhouse, back row. Meanest rabbits in the cult."' },
      { who: 'hero', text: '' }
    ],
    afterNote: '"Dude. You broke the windmill. The windmill! That thing was my cult shrine. — B."'
  },
  {
    id: 'stage', num: 5, title: 'Stage Fright', sub: "Sun N Fun · April's Stage", est: '~3 min', theme: 'stage', mode: 'circles',
    desc: "April's outdoor show is tonight, and the rabbit cult turned the stage into a fortress. Clear the front of the stage, the light rig, and the beer garden. Encore is waiting in the wings.",
    routGoal: 230, routCaptain: 'amp',
    keeps: [{ x: 1000, y: 520, name: 'Front of Stage', cap: 'feedback' }, { x: 1540, y: 520, name: 'Light Rig', cap: 'stagehand' }, { x: 1480, y: 1080, name: 'Beer Garden', cap: null }],
    finalCaptain: 'encore', boss: null, finalAt: { x: 1000, y: 470 },
    start: { x: 330, y: 1210 },
    spawns: [{ x: 900, y: 280 }, { x: 1600, y: 340 }, { x: 1620, y: 1000 }, { x: 900, y: 1260 }, { x: 480, y: 320 }],
    scrap: 430, steel: 2, xp: 550,
    talks: [
      { who: 'april', text: '"Show\'s tonight. Clear my stage and try not to bleed on it."' },
      { who: 'hero', text: '' }
    ],
    afterNote: '"Dude. You wrecked my encore. April says the show is back on. I\'m not invited. — B."'
  },
  {
    id: 'woods', num: 6, title: 'The Old Woods', sub: 'Beyond the Pond · Ranger Trail', est: '~3 min', theme: 'woods', mode: 'annihilate',
    desc: 'The cult fell back past Sun N Fun into the old woods. Bramble and his lookouts are hiding in the trees. Ranger Post, Hollow Oak, and Creek Bridge control the trail.',
    routGoal: 260, routCaptain: 'bramble',
    keeps: [{ x: 560, y: 470, name: 'Ranger Post', cap: 'briarpatch' }, { x: 1430, y: 940, name: 'Hollow Oak', cap: 'mamahare' }, { x: 1030, y: 430, name: 'Creek Bridge', cap: null }],
    finalCaptain: 'timber', boss: null, finalAt: { x: 1030, y: 400 },
    start: { x: 320, y: 1210 },
    spawns: [{ x: 900, y: 250 }, { x: 1560, y: 320 }, { x: 1620, y: 980 }, { x: 900, y: 1260 }, { x: 440, y: 300 }],
    scrap: 540, steel: 3, xp: 690,
    talks: [
      { who: 'bunny', text: '"Dude. Nice swing. Follow the lanterns. Judgement Day is waiting. — B."' },
      { who: 'leon', text: '"It\'s a trap. Probably. Keep swinging anyway."' }
    ],
    afterNote: '"Dude. Timber used to be a tree. You know what you did. — B."'
  },
  {
    id: 'warren', num: 7, title: 'Judgement Day', sub: "Bunny Man's Cult Stronghold", est: '~3.5 min', theme: 'warren', mode: 'circles',
    desc: 'The trail ends at a wall of bone, torchlight, and rabbit ears. Big Thumper, Flop, and Longshadow guard the gates. Bunny Man is waiting inside. Beat him, drag him to Leon\'s garage, and make him drink a beer. End this.',
    routGoal: 300, routCaptain: null,
    keeps: [{ x: 600, y: 470, name: 'Bone Gate', cap: 'bigthumper' }, { x: 1430, y: 500, name: 'Rabbit Court', cap: 'flop' }, { x: 1400, y: 1060, name: 'Longhouse', cap: 'longshadow' }],
    finalCaptain: null, boss: 'bunny', finalAt: { x: 1000, y: 360 },
    start: { x: 320, y: 1220 },
    spawns: [{ x: 950, y: 240 }, { x: 1620, y: 360 }, { x: 1600, y: 980 }, { x: 950, y: 1280 }, { x: 420, y: 300 }],
    scrap: 670, steel: 3, xp: 860,
    talks: [
      { who: 'april', text: '"Packed extra bandages. And a cold beer. Bring the rabbit home in one piece."' },
      { who: 'leon', text: '"I\'ll have the fire hot and a stool ready. Go make some mayham."' }
    ],
    afterNote: '"I am not reasonable. One on one. All of you. — B."'
  }
];

/* ---------------- custom non-campaign battles ---------------- */
var CUSTOM_MODES = {
  ctf: { id: 'ctf', name: 'Capture the Flag', short: 'CTF',
    desc: 'Steal the cult flag from their base and run it home. Stop their flag runner before he does the same.',
    objs: function (target) { return 'First to ' + target + ' flag capture' + (target > 1 ? 's' : ''); } },
  outposts: { id: 'outposts', name: 'Outpost Rush', short: 'Outposts',
    desc: 'Rout the raiders, take the two cult outposts, then clear the field.',
    objs: function () { return 'Rout raiders, take 2 outposts, clear the field'; } },
  annihilate: { id: 'annihilate', name: 'Annihilate', short: 'Annihilate',
    desc: 'Rout the raiders and beat the cult captain in the open field.',
    objs: function () { return 'Rout raiders and beat the captain'; } }
};
var CUSTOM_DIFFS = {
  easy: { id: 'easy', name: 'Easy', idx: 1, hp: 0.92, dmg: 0.9, carrierT: 6.0, desc: 'A real fight, with slower rabbits.' },
  normal: { id: 'normal', name: 'Normal', idx: 3, hp: 1.14, dmg: 1.1, carrierT: 4.6, desc: 'Harder rabbits. No slack.' },
  hard: { id: 'hard', name: 'Hard', idx: 5, hp: 1.42, dmg: 1.34, carrierT: 3.6, desc: 'Brutal rabbits. Watch your health.' }
};
var CUSTOM_FIELDS = {
  woods: { id: 'woods', name: 'The Woods Trail', sub: 'Sun N Fun · The Woods Trail', theme: 'woods',
    start: { x: 330, y: 1180 }, home: { x: 540, y: 1040 }, mid: { x: 1020, y: 900 }, away: { x: 1380, y: 470 },
    spawns: [{ x: 1440, y: 270 }, { x: 800, y: 220 }, { x: 1520, y: 930 }, { x: 420, y: 310 }],
    midName: 'Trail Clearing', awayName: 'Cult Camp', cap1: 'trixie', cap2: 'bramble' },
  ponderosa: { id: 'ponderosa', name: 'Ponderosa Trailer Park', sub: 'Ponderosa · Sun N Fun Road', theme: 'ponderosa',
    start: { x: 330, y: 1190 }, home: { x: 540, y: 1050 }, mid: { x: 980, y: 900 }, away: { x: 1380, y: 460 },
    spawns: [{ x: 920, y: 250 }, { x: 1560, y: 300 }, { x: 1600, y: 1160 }, { x: 500, y: 300 }],
    midName: 'Trailer Row', awayName: 'Ponderosa Clubhouse', cap1: 'mudflap', cap2: 'dustdevil' },
  stage: { id: 'stage', name: "April's Stage", sub: "Sun N Fun · April's Stage", theme: 'stage',
    start: { x: 330, y: 1210 }, home: { x: 540, y: 1060 }, mid: { x: 1220, y: 1020 }, away: { x: 1100, y: 510 },
    spawns: [{ x: 900, y: 280 }, { x: 1600, y: 340 }, { x: 1620, y: 1000 }, { x: 900, y: 1260 }, { x: 480, y: 320 }],
    midName: 'Beer Garden', awayName: 'Front of Stage', cap1: 'feedback', cap2: 'amp' },
  warren: { id: 'warren', name: "Bunny Man's Warren", sub: "The Warren · Cult Stronghold", theme: 'warren',
    start: { x: 320, y: 1220 }, home: { x: 540, y: 1080 }, mid: { x: 1000, y: 920 }, away: { x: 1000, y: 490 },
    spawns: [{ x: 950, y: 240 }, { x: 1620, y: 360 }, { x: 1600, y: 980 }, { x: 950, y: 1280 }, { x: 420, y: 300 }],
    midName: 'Bone Yard', awayName: 'Rabbit Court', cap1: 'flop', cap2: 'bigthumper' }
};
var CUSTOM_FIELD_ORDER = ['woods', 'ponderosa', 'stage', 'warren'];
var custom = { mode: 'ctf', hero: null, field: 'woods', diff: 'normal', captures: 2 };
function customModeLabel(mode) { return (CUSTOM_MODES[mode] || CUSTOM_MODES.ctf).name; }
function buildCustomStage(cfg) {
  cfg = cfg || custom;
  var mode = CUSTOM_MODES[cfg.mode] ? cfg.mode : 'ctf';
  var f = CUSTOM_FIELDS[cfg.field] || CUSTOM_FIELDS.woods;
  var d = CUSTOM_DIFFS[cfg.diff] || CUSTOM_DIFFS.normal;
  var target = clamp(parseInt(cfg.captures, 10) || 2, 1, 3);
  var modeDef = CUSTOM_MODES[mode];
  var stage = {
    id: 'custom-' + mode, custom: true, num: 8, title: modeDef.name, modeLabel: modeDef.name,
    sub: f.name + ' · ' + d.name, est: '~2.5 min', theme: f.theme, mode: mode,
    desc: modeDef.desc, field: cfg.field, diff: cfg.diff, diffIdx: d.idx, diffHp: d.hp, diffDmg: d.dmg,
    targetCaptures: target,
    start: { x: f.start.x, y: f.start.y },
    spawns: f.spawns.map(function (p) { return { x: p.x, y: p.y }; }),
    finalAt: { x: f.away.x, y: f.away.y },
    scrap: 0, steel: 0, xp: 0, talks: [], afterNote: ''
  };
  if (mode === 'ctf') {
    stage.routGoal = 0; stage.routCaptain = null; stage.finalCaptain = null; stage.boss = null;
    stage.keeps = [];
    stage.bases = [{ x: f.home.x, y: f.home.y, name: 'Sun N Fun Flag' }, { x: f.away.x, y: f.away.y, name: 'Cult Flag' }];
    stage.ctf = { home: { x: f.home.x, y: f.home.y }, away: { x: f.away.x, y: f.away.y }, captures: target };
  } else {
    stage.routGoal = 70 + d.idx * 20;
    stage.routCaptain = mode === 'annihilate' ? f.cap1 : null;
    stage.keeps = mode === 'outposts' ? [
      { x: f.mid.x, y: f.mid.y, name: f.midName, cap: f.cap1 },
      { x: f.away.x, y: f.away.y, name: f.awayName, cap: f.cap2 }
    ] : [];
    stage.finalCaptain = mode === 'annihilate' ? f.cap2 : null;
    stage.boss = null;
  }
  return stage;
}

/* ---------------- save + stats ---------------- */
var SAVE_KEY = 'mm_save_v1', SOUND_KEY = 'mm_sound_v1';
function freshSave() {
  return {
    v: 1, started: false, chapter: 0, hero: 'marcus', level: 1, xp: 0, points: 0,
    attr: { might: 0, grit: 0, fury: 0 }, scrap: 0, steel: 0, weaponLv: 1, done: false, epilogueSeen: false,
    stats: { kos: 0, time: 0, deaths: 0, bestCombo: 0, battles: 0 }
  };
}
var save = freshSave();
function loadSave() {
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    var r = JSON.parse(raw);
    if (!r || r.v !== 1) return;
    var f = freshSave();
    save = Object.assign(f, r);
    save.attr = Object.assign(f.attr, r.attr || {});
    var hid = 'marcus';
    for (var hi = 0; hi < HEROES.length; hi++) if (HEROES[hi].id === save.hero) hid = save.hero;
    save.hero = hid;
    save.stats = Object.assign(f.stats, r.stats || {});
    save.level = clamp(parseInt(save.level, 10) || 1, 1, MAX_LEVEL);
    save.weaponLv = clamp(parseInt(save.weaponLv, 10) || 1, 1, MAX_WEAPON_LV);
    save.chapter = clamp(parseInt(save.chapter, 10) || 0, 0, STAGES.length);
    save.points = Math.max(0, parseInt(save.points, 10) || 0);
    save.xp = Math.max(0, parseInt(save.xp, 10) || 0);
    save.scrap = Math.max(0, parseInt(save.scrap, 10) || 0);
    save.steel = Math.max(0, parseInt(save.steel, 10) || 0);
    ['might', 'grit', 'fury'].forEach(function (k) { save.attr[k] = Math.max(0, parseInt(save.attr[k], 10) || 0); });
  } catch (e) {}
}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
function hasProgress() { return !!(save.started || save.chapter > 0 || save.level > 1 || save.done); }
function xpNeed(level) { return 70 + level * 45; }
function weaponMultiplier(lv) { return 1 + 0.11 * (lv - 1); }
function learned(lv) { return save.level >= lv; }

/* Custom battles use a fixed reference build (Lv 6, weapon Lv 5, 2/2/2 training)
   so Easy/Normal/Hard mean the same thing on a fresh save and a finished one. */
var CUSTOM_REF = { level: 6, weaponLv: 5, attr: { might: 2, grit: 2, fury: 2 } };
function battleLevel() { return (battle && battle.isCustom) ? CUSTOM_REF.level : save.level; }
function deriveStats(useRef) {
  var lv = useRef ? CUSTOM_REF.level : save.level, hm = heroInfo().mods;
  var attr = useRef ? CUSTOM_REF.attr : save.attr;
  var weaponLv = useRef ? CUSTOM_REF.weaponLv : save.weaponLv;
  var atkBase = 18 + (lv - 1) * 1.15;
  var hp = 120 + (lv - 1) * 10;
  if (lv >= 5) hp *= 1.15;
  hp = hp * hm.hp + attr.grit * 10;
  var atkMul = 1 + 0.03 * attr.might;
  if (lv >= 15) atkMul *= 1.15;
  var atk = atkBase * weaponMultiplier(weaponLv) * atkMul * hm.atk;
  var def = Math.min(0.58, 0.022 * attr.grit + 0.006 * (lv - 1));
  var crit = 0.06 + (lv >= 13 ? 0.10 : 0) + (hm.crit || 0);
  return {
    maxHp: Math.round(hp), atk: atk, def: def, crit: crit,
    musouGain: (1 + 0.06 * attr.fury) * hm.musou,
    skillMul: 1 + 0.03 * attr.fury,
    reach: (lv >= 7) ? 9 : 0
  };
}
function forgeCost(lv) {
  if (lv >= MAX_WEAPON_LV) return null;
  return { scrap: FORGE_SCRAP[lv], steel: FORGE_STEEL[lv] };
}

/* ---------------- audio (generated in browser) ---------------- */
var Sound = (function () {
  var ctx = null, master = null, musicBus = null, noiseBuf = null;
  var on = true, timer = null, step = 0, mode = 'none';
  try { on = localStorage.getItem(SOUND_KEY) !== '0'; } catch (e) {}

  function ensure() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = on ? 0.6 : 0;
      master.connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.0;
      musicBus.connect(master);
      var len = Math.floor(ctx.sampleRate * 1.0);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; return false; }
    return true;
  }
  function resume() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
  }
  function tone(freq, dur, type, vol, slideTo, delay, bus) {
    if (!ctx || !on) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.2), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || master);
    o.start(t); o.stop(t + dur + 0.04);
  }
  function noise(dur, vol, freq, q, delay, type) {
    if (!ctx || !noiseBuf || !on) return;
    var t = ctx.currentTime + (delay || 0);
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.setValueAtTime(freq || 900, t); f.Q.value = q || 0.8;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.2), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.03);
  }
  function play(name) {
    if (!ctx || !on) return;
    switch (name) {
      case 'ui': tone(520, 0.07, 'square', 0.05, 720); break;
      case 'swing': noise(0.11, 0.16, 1400, 0.7); tone(220, 0.08, 'triangle', 0.05, 120); break;
      case 'hit': noise(0.07, 0.24, 700, 0.9); tone(110, 0.09, 'square', 0.12, 60); break;
      case 'heavy': noise(0.14, 0.34, 420, 0.8); tone(90, 0.2, 'sawtooth', 0.16, 40); break;
      case 'kill': noise(0.1, 0.2, 520, 0.7); tone(260, 0.13, 'triangle', 0.12, 520); break;
      case 'hurt': tone(160, 0.18, 'sawtooth', 0.22, 65); noise(0.1, 0.22, 300, 0.7); break;
      case 'dodge': noise(0.16, 0.14, 1700, 0.6); tone(600, 0.12, 'sine', 0.05, 1100); break;
      case 'skill': noise(0.3, 0.24, 900, 1.3); tone(300, 0.34, 'sawtooth', 0.12, 70); break;
      case 'slam': noise(0.32, 0.4, 180, 0.6, 0, 'lowpass'); tone(75, 0.4, 'sine', 0.36, 34); noise(0.18, 0.24, 1500, 0.7); break;
      case 'boom': noise(0.4, 0.42, 160, 0.6, 0, 'lowpass'); tone(62, 0.5, 'sine', 0.38, 30); break;
      case 'musou': tone(140, 0.65, 'sawtooth', 0.2, 520); tone(220, 0.7, 'triangle', 0.15, 880); noise(0.5, 0.24, 1100, 1.0); break;
      case 'ready': tone(660, 0.12, 'triangle', 0.1, 880); tone(990, 0.18, 'triangle', 0.1, 1320, 0.1); break;
      case 'capture': [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.28, 'triangle', 0.14, 0, i * 0.09); }); break;
      case 'officer': [392, 523, 659].forEach(function (f, i) { tone(f, 0.3, 'sawtooth', 0.09, 0, i * 0.08); }); noise(0.3, 0.15, 500, 0.7); break;
      case 'forge': noise(0.06, 0.3, 2400, 4.0); tone(1480, 0.24, 'triangle', 0.14, 1110); tone(2220, 0.3, 'sine', 0.08, 2960, 0.03); break;
      case 'level': [440, 554, 659, 880].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.12, 0, i * 0.1); }); break;
      case 'heal': tone(520, 0.22, 'sine', 0.12, 880); tone(880, 0.3, 'sine', 0.08, 1180, 0.12); break;
      case 'drop': noise(0.12, 0.2, 600, 0.8); tone(180, 0.2, 'triangle', 0.14, 90); break;
      case 'win': [392, 523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.42, 'triangle', 0.14, 0, i * 0.12); }); break;
      case 'lose': [330, 277, 220, 165].forEach(function (f, i) { tone(f, 0.42, 'sawtooth', 0.1, 0, i * 0.15); }); break;
    }
  }
  function musicStart(m) {
    mode = m || 'none';
    if (!ctx) return;
    if (mode === 'none') { if (musicBus) musicBus.gain.value = 0; if (timer) { clearInterval(timer); timer = null; } return; }
    if (musicBus) musicBus.gain.value = mode === 'battle' ? 0.42 : (mode === 'boss' ? 0.5 : 0.24);
    if (timer) return;
    step = 0;
    timer = setInterval(function () {
      if (!ctx || !on || mode === 'none') return;
      var t = ctx.currentTime + 0.04;
      var k = step % 16;
      if (mode === 'battle' || mode === 'boss') {
        var fast = mode === 'boss';
        var bass = fast ? [55, 55, 65.4, 55, 49, 49, 58.3, 49] : [55, 55, 65.4, 55, 73.4, 65.4, 49, 55];
        if (k % 2 === 0) {
          var bf = bass[(k / 2) % 8];
          if (musicBus) {
            var o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'sawtooth'; o.frequency.setValueAtTime(bf, t);
            g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
            o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.22);
          }
        }
        if (k % 4 === 0 || k === 6 || k === 11) {
          if (musicBus) {
            var ko = ctx.createOscillator(), kg = ctx.createGain();
            ko.type = 'sine'; ko.frequency.setValueAtTime(fast ? 120 : 100, t); ko.frequency.exponentialRampToValueAtTime(42, t + 0.13);
            kg.gain.setValueAtTime(0.0001, t); kg.gain.exponentialRampToValueAtTime(0.4, t + 0.008); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
            ko.connect(kg); kg.connect(musicBus); ko.start(t); ko.stop(t + 0.18);
          }
        }
        if (k === 4 || k === 12) {
          if (musicBus && noiseBuf) {
            var sn = ctx.createBufferSource(); sn.buffer = noiseBuf;
            var sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1700; sf.Q.value = 0.7;
            var sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(0.22, t + 0.008); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
            sn.connect(sf); sf.connect(sg); sg.connect(musicBus); sn.start(t); sn.stop(t + 0.14);
          }
        }
        if (k % 2 === 1 && musicBus && noiseBuf) {
          var hh = ctx.createBufferSource(); hh.buffer = noiseBuf;
          var hf = ctx.createBiquadFilter(); hf.type = 'highpass'; hf.frequency.value = 6500;
          var hg = ctx.createGain(); hg.gain.setValueAtTime(0.0001, t); hg.gain.exponentialRampToValueAtTime(0.07, t + 0.008); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
          hh.connect(hf); hf.connect(hg); hg.connect(musicBus); hh.start(t); hh.stop(t + 0.06);
        }
      } else {
        /* calm camp pad */
        var chords = [[110, 164.8, 220], [98, 146.8, 196], [123.5, 185, 246.9], [87.3, 130.8, 174.6]];
        if (k % 8 === 0) {
          var ch = chords[(step / 8) % 4];
          ch.forEach(function (f) {
            var o2 = ctx.createOscillator(), g2 = ctx.createGain();
            o2.type = 'sine'; o2.frequency.setValueAtTime(f, t);
            g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.06, t + 0.9); g2.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);
            o2.connect(g2); g2.connect(musicBus); o2.start(t); o2.stop(t + 3.5);
          });
        }
      }
      step++;
    }, 226);
  }
  return {
    resume: resume,
    play: play,
    music: function (m) { if (!ensure()) return; resume(); musicStart(m); },
    isOn: function () { return on; },
    setOn: function (v) {
      on = !!v;
      try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch (e) {}
      if (ensure()) { master.gain.value = on ? 0.6 : 0; if (on) resume(); }
    },
    toggle: function () { this.setOn(!on); return on; }
  };
})();

/* ============================================================
   SCREENS, TITLE, CUTSCENES, CAMP & FORGE
   ============================================================ */
var screen = 'title';
var cut = { queue: [], index: 0, onDone: null };
var openingHeroPick = false;
var campNoteTimer = null;

var LEON_LINES = [
  '"Bring me scrap and rabbit steel. I\'ll make that weapon mean something."',
  '"Rebar\'s cheap. Rebar\'s mean. Rebar\'s yours if you stop bleeding on my anvil."',
  '"Heard you cleared Ponderosa. Heard you hit like a truck. Let\'s make it official."',
  '"Woodland scrap is good steel. Told you I\'d make the trip worth it."',
  '"Blackburn steel, huh? Mean stuff. I\'ll make it meaner."',
  '"Rabbit steel from the old woods. Holds an edge. I\'m almost impressed."',
  '"Last one. Whatever you\'re carrying, I\'ll make it heavier."'
];

function updateSoundUI() {
  var on = Sound.isOn();
  var ts = $('btnSoundTitle'), cs = $('campSound'), ps = $('btnPauseSound');
  if (ts) { ts.textContent = on ? 'SOUND: ON' : 'SOUND: OFF'; ts.classList.toggle('off', !on); }
  if (cs) { cs.textContent = on ? '♪ ON' : '♪ OFF'; cs.classList.toggle('off', !on); }
  if (ps) ps.textContent = 'SOUND: ' + (on ? 'ON' : 'OFF');
}
function toggleSound() {
  Sound.toggle();
  if (Sound.isOn()) Sound.play('ui');
  updateSoundUI();
}
function campNote(msg) {
  var el = $('campNote');
  if (!el) {
    el = document.createElement('div'); el.id = 'campNote'; el.setAttribute('role', 'status'); document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(campNoteTimer);
  campNoteTimer = setTimeout(function () { el.classList.remove('on'); }, 2400);
}

/* ---------------- title ---------------- */
function updateTitle() {
  var has = hasProgress();
  var cont = $('btnContinue'), nw = $('btnNew');
  cont.classList.toggle('hidden', !has);
  cont.classList.remove('gold', 'ghost'); cont.classList.add('gold');
  nw.classList.remove('gold', 'ghost'); nw.classList.add(has ? 'ghost' : 'gold');
  nw.textContent = has ? (save.done ? 'PLAY AGAIN' : 'START OVER') : 'START CAMPAIGN';
  if (has && save.done) cont.textContent = 'AFTER THE BATTLE';
  else if (has) cont.textContent = 'CONTINUE CAMPAIGN';
  updateSoundUI();
}
function openTitle() {
  hideAllModals();
  openingHeroPick = false;
  heroOverride = null;
  if (battle) { battle.active = false; battle.paused = false; clearInputs(); }
  setScreen('title');
  Sound.music('camp');
  updateTitle();
  try { window.scrollTo(0, 0); } catch (e) {}
}
function setScreen(name) {
  screen = name;
  ['title', 'heroSelect', 'customSetup', 'camp', 'cutscene'].forEach(function (id) { $(id).classList.toggle('hidden', id !== name); });
  var inBattle = name === 'battle';
  $('battleUI').classList.toggle('hidden', !inBattle);
  if (!inBattle) {
    $('stageCard').classList.add('hidden'); $('stageCard').classList.remove('on');
    $('lowHp').classList.remove('on'); $('hitFlash').classList.remove('on');
  }
}
function hideAllModals() {
  ['howto', 'pause', 'result', 'defeat', 'ending'].forEach(function (id) { $(id).classList.add('hidden'); });
}

/* ---------------- cutscene ---------------- */
function playCutscene(queue, onDone) {
  cut.queue = queue || []; cut.index = 0; cut.onDone = onDone || null;
  if (!cut.queue.length) { finishCutscene(); return; }
  setScreen('cutscene');
  renderCutscene();
}
function renderCutscene() {
  var line = cut.queue[cut.index];
  var c = CAST[line.who] || CAST.narr;
  $('cutImg').src = line.img || c.img || '/img/marcus-mayham/hero.jpg';
  $('cutImg').alt = line.alt || c.name;
  $('cutBox').classList.toggle('wide', !!line.img);
  $('cutRole').textContent = c.role;
  $('cutWho').textContent = c.name;
  $('cutText').innerHTML = line.text;
  $('cutCount').textContent = (cut.index + 1) + ' / ' + cut.queue.length;
  $('cutNext').textContent = cut.index === cut.queue.length - 1 ? 'DONE ▸' : 'NEXT ▸';
  var box = $('cutBox');
  box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
  Sound.play('ui');
}
function nextCutscene() {
  if (screen !== 'cutscene') return;
  cut.index++;
  if (cut.index >= cut.queue.length) finishCutscene();
  else renderCutscene();
}
function finishCutscene() {
  var cb = cut.onDone; cut.onDone = null;
  if (cb) cb();
}
function startNewCampaign(force) {
  if (!force && hasProgress() && !window.confirm('Start over? Your levels, scrap, steel, and battle progress will be erased.')) return;
  save = freshSave();
  persist();
  Sound.resume();
  openHeroSelect();
}
function renderHeroPicker() {
  var html = '';
  HEROES.forEach(function (h) {
    html += '<button class="hero-pick hs-pick" type="button" data-hero="' + h.id + '">' +
      '<span class="hs-face"><img src="' + h.img + '" alt="' + esc(h.name) + '"><span class="hs-who"><b>' + esc(h.name) + '</b><i>' + esc(h.role) + '</i></span></span>' +
      '<span class="hs-weapon">' + esc(h.weapon) + '</span>' +
      '<span class="hs-kit">' + esc(h.kit) + '</span>' +
      '<span class="hs-moves"><span>' + esc(h.q) + '</span><span>' + esc(h.e) + '</span><span>' + esc(h.musouWord) + '</span></span>' +
      '</button>';
  });
  $('heroPickList').innerHTML = html;
}
function openHeroSelect() {
  hideAllModals();
  if (battle) { battle.active = false; battle.paused = false; clearInputs(); }
  heroOverride = null;
  openingHeroPick = true;
  renderHeroPicker();
  setScreen('heroSelect');
  Sound.music('camp');
  var c = $('heroSelect'); if (c) c.scrollTop = 0;
  try { window.scrollTo(0, 0); } catch (e) {}
}
function openingCutscene(hero) {
  var open = hero.open || HEROES[0].open;
  return [
    { who: 'narr', text: "Sun N Fun. The war over Bunny Man is over. <b>Until now.</b> He enlisted raiders from Ponderosa, Woodland and Blackburn trailer parks into a rabbit cult. Every one of them wears a rabbit mask. " + open.lead },
    { who: hero.id, text: open.night },
    { who: 'note', text: 'A note on the porch: <b>"THE CULT WANTS YOU, ' + hero.name.toUpperCase() + '. JUDGEMENT DAY IS COMING. — B."</b> Under it, a map of Sun N Fun with seven rabbit-eared pins.' },
    { who: 'leon', text: "One of us goes out each battle. Pick your fighter — every one of us has a weapon and two moves." },
    { who: hero.id, text: open.reply },
    { who: 'leon', text: "Wouldn't dream of it. <b>Now go pass judgement.</b>" }
  ];
}
function pickOpeningHero(id) {
  if (!openingHeroPick) return;
  var h = null;
  for (var i = 0; i < HEROES.length; i++) if (HEROES[i].id === id) h = HEROES[i];
  if (!h) return;
  save.hero = id; persist();
  openingHeroPick = false;
  Sound.resume(); Sound.play('ui');
  playCutscene(openingCutscene(h), function () {
    save.started = true; save.chapter = 0; persist();
    openCamp();
  });
}

/* ---------------- custom battle setup screen ---------------- */
function renderCustomSetup() {
  if (!custom.hero) custom.hero = save.hero || 'marcus';
  if (!CUSTOM_MODES[custom.mode]) custom.mode = 'ctf';
  if (!CUSTOM_FIELDS[custom.field]) custom.field = 'woods';
  if (!CUSTOM_DIFFS[custom.diff]) custom.diff = 'normal';
  custom.captures = clamp(parseInt(custom.captures, 10) || 2, 1, 3);
  var modeHtml = '';
  Object.keys(CUSTOM_MODES).forEach(function (id) {
    var m = CUSTOM_MODES[id], on = custom.mode === id;
    modeHtml += '<button class="cs-mode' + (on ? ' on' : '') + '" type="button" data-cs-mode="' + id + '" aria-pressed="' + on + '">' +
      '<b>' + esc(m.name) + '</b><span>' + esc(m.objs(custom.captures)) + '</span><i>' + esc(m.desc) + '</i></button>';
  });
  $('csModes').innerHTML = modeHtml;
  var heroHtml = '';
  HEROES.forEach(function (h) {
    var on = custom.hero === h.id;
    heroHtml += '<button class="hero-pick hs-pick' + (on ? ' on' : '') + '" type="button" data-cs-hero="' + h.id + '" aria-pressed="' + on + '">' +
      '<span class="hs-face"><img src="' + h.img + '" alt="' + esc(h.name) + '"><span class="hs-who"><b>' + esc(h.name) + '</b><i>' + esc(h.role) + '</i></span></span>' +
      '<span class="hs-weapon">' + esc(h.weapon) + '</span>' +
      '<span class="hs-moves"><span>' + esc(h.q) + '</span><span>' + esc(h.e) + '</span><span>' + esc(h.musouWord) + '</span></span>' +
      '</button>';
  });
  $('csHeroes').innerHTML = heroHtml;
  var fh = '';
  CUSTOM_FIELD_ORDER.forEach(function (id) {
    var f = CUSTOM_FIELDS[id], on = custom.field === id;
    fh += '<button class="cs-chip' + (on ? ' on' : '') + '" type="button" data-cs-field="' + id + '" aria-pressed="' + on + '">' + esc(f.name) + '</button>';
  });
  $('csFields').innerHTML = fh;
  var dh = '';
  ['easy', 'normal', 'hard'].forEach(function (id) {
    var d = CUSTOM_DIFFS[id], on = custom.diff === id;
    dh += '<button class="cs-chip' + (on ? ' on' : '') + '" type="button" data-cs-diff="' + id + '" aria-pressed="' + on + '">' + esc(d.name) + '</button>';
  });
  $('csDiffs').innerHTML = dh;
  var ch = '';
  [1, 2, 3].forEach(function (n) {
    var on = custom.captures === n;
    ch += '<button class="cs-chip' + (on ? ' on' : '') + '" type="button" data-cs-captures="' + n + '" aria-pressed="' + on + '">' + n + (n === 1 ? ' capture' : ' captures') + '</button>';
  });
  $('csCaptures').innerHTML = ch;
  $('csCapturesBlock').classList.toggle('hidden', custom.mode !== 'ctf');
  var h2 = HEROES[0];
  for (var i = 0; i < HEROES.length; i++) if (HEROES[i].id === custom.hero) h2 = HEROES[i];
  var f2 = CUSTOM_FIELDS[custom.field], d2 = CUSTOM_DIFFS[custom.diff], m2 = CUSTOM_MODES[custom.mode];
  $('csSummary').innerHTML = '<b>' + esc(h2.name) + '</b> · ' + esc(m2.name) + ' on <b>' + esc(f2.name) + '</b> · ' + esc(d2.name) + '. ' + esc(m2.objs(custom.captures)) + '. Everyone fights at Lv 6 with a Lv 5 weapon here — your campaign build does not carry in, and nothing carries back.';
  $('btnCustomStart').textContent = custom.mode === 'ctf' ? 'START CAPTURE THE FLAG ▸' : ('START ' + m2.name.toUpperCase() + ' ▸');
}
function openCustomSetup() {
  hideAllModals();
  if (battle) { battle.active = false; battle.paused = false; clearInputs(); }
  openingHeroPick = false;
  heroOverride = null;
  if (!custom.hero) custom.hero = save.hero || 'marcus';
  setScreen('customSetup');
  renderCustomSetup();
  Sound.music('camp');
  var c = $('customSetup'); if (c) c.scrollTop = 0;
  try { window.scrollTo(0, 0); } catch (e) {}
}
function startCustomBattle() {
  custom.captures = clamp(parseInt(custom.captures, 10) || 2, 1, 3);
  var diff = CUSTOM_DIFFS[custom.diff] || CUSTOM_DIFFS.normal;
  if (!CUSTOM_FIELDS[custom.field]) custom.field = 'woods';
  if (!CUSTOM_MODES[custom.mode]) custom.mode = 'ctf';
  if (!custom.hero) custom.hero = save.hero || 'marcus';
  var stage = buildCustomStage(custom);
  heroOverride = custom.hero;
  Sound.resume(); Sound.play('ui');
  startBattle(diff.idx, stage);
}

/* ---------------- camp ---------------- */
function computeAtk(weaponLv) {
  var lv = save.level;
  var atkBase = 18 + (lv - 1) * 1.15;
  var atkMul = 1 + 0.03 * save.attr.might;
  if (lv >= 15) atkMul *= 1.15;
  return atkBase * weaponMultiplier(weaponLv) * atkMul * heroInfo().mods.atk;
}
function openCamp() {
  hideAllModals();
  clearInputs();
  heroOverride = null;
  setScreen('camp');
  Sound.music('camp');
  renderCamp();
  var c = $('camp'); if (c) c.scrollTop = 0;
  try { window.scrollTo(0, 0); } catch (e) {}
}
function pressCut(who, text) {
  return { who: who, text: text };
}
function campTalkHTML(talks) {
  var html = '';
  (talks || []).forEach(function (t) {
    var c = CAST[t.who] || CAST.note;
    html += '<div class="talk"><img src="' + c.img + '" alt="' + esc(c.name) + '"><div><b>' + esc(c.name) + ' · ' + esc(c.role) + '</b><p>' + esc(t.text).replace(/&quot;/g, '"') + '</p></div></div>';
  });
  return html;
}
function renderCamp() {
  if (!save) return;
  var complete = save.chapter >= STAGES.length;
  var stage = complete ? null : STAGES[save.chapter];
  var st = deriveStats();
  var hi = heroInfo();
  $('campLevel').textContent = save.level;
  $('campScrap').textContent = fmt(save.scrap);
  $('campSteel').textContent = fmt(save.steel);
  updateSoundUI();

  var actions = $('briefActions');
  if (complete) {
    $('campKicker').textContent = "CAMP · LEON'S GARAGE";
    $('campHeading').textContent = 'Judgement Day Is Done';
    $('briefKicker').textContent = 'CAMPAIGN COMPLETE · 7 OF 7 BATTLES';
    $('briefTitle').textContent = 'The rabbit is asleep in the garage.';
    $('briefLoc').textContent = "Leon's garage · Sun N Fun";
    $('briefDesc').textContent = 'Bunny Man is beaten. The crew made him drink a beer in Leon\'s garage and told him to be reasonable. He is not. He demanded one-on-one combat with every one of them. Each one agreed. Reluctantly. That leads to a whole other game: Live or Let Die. Then the beer won, and Bunny Man fell asleep in Leon\'s garage.';
    $('briefObjs').innerHTML = '<span><b>✓</b>7 battles cleared</span><span><b>✓</b>Rabbit cult broken</span><span><b>✓</b>Bunny Man asleep</span>';
    $('briefThreat').textContent = 'Bunny Man (asleep)';
    $('briefReward').textContent = 'One cold beer';
    $('campTalk').innerHTML = campTalkHTML([
      pressCut('clyde', '"Oh no. Look. A fire broke out. We need to put it out."'),
      pressCut('leon', '"I\'ll do it. Quick, Ali, I need your shirt."'),
      pressCut('ali', '"Not today, Satan."'),
      pressCut('marcus', '"Ahh, come on."')
    ]);
    actions.innerHTML = '<button id="btnReplayFinal" class="btn ghost" type="button">REPLAY JUDGEMENT DAY</button><button id="btnWatchEnding" class="btn gold" type="button">WATCH ENDING ▸</button>' + (save.epilogueSeen ? '<button id="btnEpilogue" class="btn ghost" type="button">EPILOGUE: THE MASK ▸</button>' : '');
    $('btnReplayFinal').onclick = function () { Sound.play('ui'); startBattle(STAGES.length - 1); };
    $('btnWatchEnding').onclick = function () { Sound.play('ui'); playEnding(); };
    if ($('btnEpilogue')) $('btnEpilogue').onclick = function () { Sound.play('ui'); playEpilogue(function () { openCamp(); }); };
  } else {
    $('campKicker').textContent = 'CAMP · SUN N FUN';
    $('campHeading').textContent = 'Between Battles';
    $('briefKicker').textContent = 'BATTLE ' + (stage.num < 10 ? '0' : '') + stage.num + ' OF 07 · ' + stage.est;
    $('briefTitle').textContent = stage.title;
    $('briefLoc').textContent = stage.sub;
    $('briefDesc').textContent = stage.desc;
    var objs = '<span><b>1</b>Rout ' + stage.routGoal + ' raiders</span>';
    objs += '<span><b>2</b>Take ' + stage.keeps.length + ' outpost' + (stage.keeps.length > 1 ? 's' : '') + '</span>';
    if (stage.boss) objs += '<span><b>3</b>Defeat Bunny Man</span>';
    else if (stage.finalCaptain) objs += '<span><b>3</b>Defeat ' + esc(CAPTAINS[stage.finalCaptain].name) + '</span>';
    else if (stage.routCaptain || stage.keeps.some(function (k) { return k.cap; })) objs += '<span><b>3</b>Defeat the captains</span>';
    else objs += '<span><b>3</b>Clear the field</span>';
    $('briefObjs').innerHTML = objs;
    var names = [];
    if (stage.routCaptain) names.push(CAPTAINS[stage.routCaptain].name);
    stage.keeps.forEach(function (k) { if (k.cap) names.push(CAPTAINS[k.cap].name); });
    if (stage.finalCaptain) names.push(CAPTAINS[stage.finalCaptain].name);
    if (stage.boss) names.push('BUNNY MAN');
    $('briefThreat').textContent = names.join(' · ');
    $('briefReward').textContent = fmt(stage.xp) + ' XP · ' + fmt(stage.scrap) + ' scrap · ' + fmt(stage.steel) + ' steel';
    var talks = [];
    if (save.chapter > 0) talks.push(pressCut('note', STAGES[save.chapter - 1].afterNote));
    (stage.talks || []).forEach(function (t) {
      if (t.who === 'hero') {
        var reply = t.text || (hi.open.replies && hi.open.replies[stage.num]) || hi.open.camp || hi.open.reply;
        talks.push(pressCut(hi.id, reply));
      } else talks.push(t);
    });
    $('campTalk').innerHTML = campTalkHTML(talks);
    actions.innerHTML = '<button id="btnMarch" class="btn gold march" type="button">MARCH OUT — BATTLE ' + (stage.num < 10 ? '0' : '') + stage.num + ' ▸</button>';
    $('btnMarch').onclick = function () {
      Sound.resume(); Sound.play('ui');
      startBattle(save.chapter);
    };
  }

  renderHeroes();
  renderForge();
  renderRPG(st);
  renderCrew(stage, complete);
}

function renderHeroes() {
  var cur = heroInfo(), html = '';
  HEROES.forEach(function (h) {
    var on = h.id === cur.id;
    html += '<button class="hero-pick' + (on ? ' on' : '') + '" type="button" data-hero="' + h.id + '" aria-pressed="' + on + '">' +
      '<img src="' + h.img + '" alt="' + esc(h.name) + '"><span><b>' + esc(h.name) + '</b><i>' + esc(h.role) + '</i>' +
      '<em>' + esc(h.weapon) + '</em><small>' + esc(h.q) + ' · ' + esc(h.e) + '</small></span></button>';
  });
  $('heroList').innerHTML = html;
  $('heroKit').innerHTML = '<b>' + esc(cur.name) + ' · ' + esc(cur.weapon) + '</b> ' + esc(cur.kit) + ' Abilities: <b>' + esc(cur.q) + '</b> (ROUT) and <b>' + esc(cur.e) + '</b> (SLAM).';
}
function doHero(id) {
  var h = null;
  for (var i = 0; i < HEROES.length; i++) if (HEROES[i].id === id) h = HEROES[i];
  if (!h) return;
  if (save.hero === id) return;
  save.hero = id; persist();
  Sound.resume(); Sound.play('ui');
  renderCamp();
  campNote('Fighter: ' + h.name + ' · ' + h.weapon + ' · ' + h.q + ' & ' + h.e);
}

function renderForge() {
  var lv = save.weaponLv;
  var info = weaponInfo(lv);
  var nextInfo = lv < MAX_WEAPON_LV ? weaponInfo(lv + 1) : info;
  var cost = forgeCost(lv);
  var stNow = deriveStats();
  var atkNow = stNow.atk, atkNext = computeAtk(Math.min(MAX_WEAPON_LV, lv + 1));
  var hi = heroInfo();
  if ($('forgeHero')) $('forgeHero').textContent = hi.name.toUpperCase() + '\'S WEAPON · ' + hi.weapon.toUpperCase();
  $('weaponName').textContent = weaponDisplay(lv, hi);
  $('weaponTag').textContent = info.tag;
  $('weaponLv').textContent = lv;
  var pips = '';
  for (var i = 1; i <= MAX_WEAPON_LV; i++) pips += '<i class="' + (i <= lv ? 'on' : '') + '"></i>';
  $('weaponPips').innerHTML = pips;
  $('weaponFill').style.width = (lv / MAX_WEAPON_LV * 100) + '%';
  $('weaponNow').textContent = Math.round(atkNow);
  $('weaponNext').textContent = lv >= MAX_WEAPON_LV ? '—' : Math.round(atkNext);
  var nextLv = lv + 1;
  var bonus = '+11% attack';
  if (lv >= MAX_WEAPON_LV) bonus = 'Maxed out';
  else if (nextLv === 3) bonus = 'New tier: Rebar-Bound';
  else if (nextLv === 5) bonus = 'New tier: Chrome-Plated';
  else if (nextLv === 7) bonus = 'New tier: Rabbitbane';
  else if (nextLv === 9) bonus = 'New tier: Judgement-Forged';
  $('forgeBonus').textContent = bonus;
  var ch = clamp(save.chapter, 0, LEON_LINES.length - 1);
  var line = lv >= MAX_WEAPON_LV ? '"That is not a weapon anymore. That is a county ordinance."' : LEON_LINES[ch];
  $('leonLine').textContent = line;
  var btn = $('btnForge'), label = $('btnForgeLabel'), costEl = $('btnForgeCost'), note = $('forgeNote');
  if (!cost) {
    btn.disabled = true; label.textContent = 'FULLY FORGED'; costEl.textContent = 'Leon\'s finest work';
    note.textContent = 'Nothing left to add. It is, officially, a lot of weapon.';
    return;
  }
  var can = save.scrap >= cost.scrap && save.steel >= cost.steel;
  btn.disabled = !can;
  label.textContent = 'UPGRADE WEAPON';
  costEl.textContent = fmt(cost.scrap) + ' scrap' + (cost.steel ? ' + ' + cost.steel + ' steel' : '');
  if (!can) {
    var lack = [];
    if (save.scrap < cost.scrap) lack.push(fmt(cost.scrap - save.scrap) + ' more scrap');
    if (save.steel < cost.steel) lack.push((cost.steel - save.steel) + ' more steel');
    note.textContent = 'Leon needs ' + lack.join(' and ') + '. Go take it from the rabbits.';
  } else if (nextInfo.name !== info.name) {
    note.textContent = 'Forging this level makes a new weapon: ' + nextInfo.name + '. ' + nextInfo.tag;
  } else if (nextLv === 7) {
    note.textContent = 'Level 7 gives Rabbitbane. Reach (+9 on every swing) comes from your fighter hitting Lv 7, not the weapon.';
  } else {
    note.textContent = 'Every level adds +11% attack. Reach comes when your fighter hits Lv 7.';
  }
}
function doForge() {
  var lv = save.weaponLv, cost = forgeCost(lv);
  if (!cost || save.scrap < cost.scrap || save.steel < cost.steel) { Sound.play('ui'); return; }
  var before = weaponInfo(lv).name;
  save.scrap -= cost.scrap; save.steel -= cost.steel; save.weaponLv++;
  var after = weaponInfo(save.weaponLv);
  persist();
  Sound.resume(); Sound.play('forge');
  var card = $('forgeCard'); card.classList.remove('flash'); void card.offsetWidth; card.classList.add('flash');
  renderCamp();
  if (after.name !== before) campNote('New weapon: ' + after.name + ' · LV ' + save.weaponLv);
  else campNote('Weapon upgraded to LV ' + save.weaponLv + ' · Attack ' + Math.round(deriveStats().atk));
}
function doAttr(id) {
  if (save.points <= 0) return;
  var def = ATTR_INFO.filter(function (a) { return a.id === id; })[0];
  if (!def) return;
  save.points--; save.attr[id]++;
  persist();
  Sound.resume(); Sound.play('level');
  renderCamp();
  campNote(def.name + ' increased to ' + save.attr[id] + ' · ' + (save.points > 0 ? save.points + ' point' + (save.points > 1 ? 's' : '') + ' left' : 'No points left'));
}
function renderRPG(st) {
  var hero = heroInfo();
  if ($('rpgHero')) $('rpgHero').textContent = hero.name.toUpperCase() + ' · ' + hero.role.toUpperCase();
  if ($('rpgFace')) { $('rpgFace').src = hero.img; $('rpgFace').alt = hero.name + ', ' + hero.role; }
  if ($('skillHead')) $('skillHead').textContent = 'What ' + hero.name + ' brings';
  if ($('skillHeroNote')) $('skillHeroNote').textContent = hero.weapon + ' · ROUT: ' + hero.q + ' · SLAM: ' + hero.e;
  $('rpgLevel').textContent = save.level;
  $('pointsLeft').textContent = save.points;
  var need = xpNeed(save.level);
  if (save.level >= MAX_LEVEL) {
    $('xpFill').style.width = '100%'; $('xpText').textContent = 'MAX LEVEL';
  } else {
    $('xpFill').style.width = clamp(save.xp / need * 100, 0, 100) + '%';
    $('xpText').textContent = fmt(save.xp) + ' / ' + fmt(need) + ' XP';
  }
  $('statGrid').innerHTML =
    '<div><span>HEALTH</span><b>' + st.maxHp + '</b><small>current max</small></div>' +
    '<div><span>ATTACK</span><b>' + Math.round(st.atk) + '</b><small>per swing base</small></div>' +
    '<div><span>ARMOR</span><b>' + Math.round(st.def * 100) + '%</b><small>damage blocked</small></div>' +
    '<div><span>CRIT</span><b>' + Math.round(st.crit * 100) + '%</b><small>1.6× damage</small></div>' +
    '<div><span>MAYHAM</span><b>+' + Math.round((st.musouGain - 1) * 100) + '%</b><small>gauge gain</small></div>' +
    '<div><span>SKILLS</span><b>+' + Math.round((st.skillMul - 1) * 100) + '%</b><small>ROUT &amp; SLAM</small></div>';
  var ah = '';
  ATTR_INFO.forEach(function (a) {
    ah += '<div class="attr-row"><div class="attr-ico">' + a.ico + '</div><div class="attr-info"><b>' + a.name + '<i>×' + save.attr[a.id] + '</i></b><span>' + a.desc + '</span></div>' +
      '<button class="attr-plus" type="button" data-attr="' + a.id + '" aria-label="Add one point to ' + a.name + '"' + (save.points <= 0 ? ' disabled' : '') + '>+</button></div>';
  });
  $('attrList').innerHTML = ah;
  var sh = '';
  PASSIVES.forEach(function (p) {
    var ok = save.level >= p.lv;
    var pd = p.desc;
    if (p.lv === 1) pd = 'Three-hit combo and ROUT (' + hero.q + '): a spin that clears a crowd.';
    else if (p.lv === 3) pd = 'Unlocks SLAM (' + hero.e + '): a leaping shockwave that stuns a crowd.';
    sh += '<div class="skill-row' + (ok ? '' : ' locked') + '"><span class="lv">LV ' + p.lv + '</span><div><b>' + p.name + (ok ? ' <em>READY</em>' : '') + '</b><span>' + pd + '</span></div></div>';
  });
  $('skillList').innerHTML = sh;
}
function renderCrew(stage, complete) {
  var me = heroInfo().id, html = '';
  CREW.forEach(function (c) {
    var out = c.id === me;
    html += '<div class="crew-item' + (out ? ' out' : '') + '"><img src="' + c.img + '" alt="' + c.name + '"><div><b>' + c.name + '</b><i>' + c.role + (out ? ' · PLAYING NOW' : '') + '</i><span>' + c.line + '</span></div></div>';
  });
  $('crewList').innerHTML = html;
  var line;
  if (complete) line = '<b>Bunny Man is asleep in Leon\'s garage.</b> "Zzz. One on one. All of you. Zzz."';
  else if (save.chapter > 0) line = '<b>Bunny Man left a note:</b> ' + esc(STAGES[save.chapter - 1].afterNote);
  else line = '<b>Bunny Man left a promise:</b> "Seven battles. A rabbit mask for every raider. Judgement Day is coming. — B."';
  $('crewVillain').innerHTML = line;
}

/* ============================================================
   BATTLE STATE, WAVES, OUTPOSTS, HUD & INPUT
   ============================================================ */
var battle = null;
var canvas = null, ctx = null, dpr = 1, viewW = 0, viewH = 0, zoom = 0.75, camX = WORLD_W / 2, camY = WORLD_H / 2;
var bannerTimer = null, toastTimer = null, radioTimer = null, cardTimer = null, cardTimer2 = null;
var keys = {}, touchAtk = false, mouseAtk = false;
var stick = { id: null, dx: 0, dy: 0, cx: 0, cy: 0, max: 40 };
var hudAcc = 0, lastComboShown = -1, shakeT = 0, lastBossKey = '';

function showStageCard(stage) {
  var el = $('stageCard');
  if (stage.custom) {
    var fld = CUSTOM_FIELDS[stage.field] || CUSTOM_FIELDS.woods;
    $('scKicker').textContent = 'CUSTOM BATTLE · ' + fld.name.toUpperCase();
    $('scSub').textContent = stage.sub + ' · ' + (CUSTOM_MODES[stage.mode] || CUSTOM_MODES.ctf).name.toUpperCase();
  } else {
    $('scKicker').textContent = 'BATTLE ' + (stage.num < 10 ? '0' : '') + stage.num + ' · ' + stage.est;
    $('scSub').textContent = stage.sub + ' · ROUT ' + stage.routGoal + ' RAIDERS';
  }
  $('scTitle').textContent = stage.title;
  el.classList.remove('hidden', 'on');
  void el.offsetWidth;
  el.classList.add('on');
  clearTimeout(cardTimer); clearTimeout(cardTimer2);
  cardTimer = setTimeout(function () { el.classList.remove('on'); }, 1700);
  cardTimer2 = setTimeout(function () { el.classList.add('hidden'); }, 2200);
}

function startBattle(stageIdx, customStage) {
  Sound.resume();
  hideAllModals();
  var isCustom = !!customStage;
  var stage = isCustom ? customStage : STAGES[stageIdx];
  heroOverride = isCustom ? (custom.hero || save.hero || 'marcus') : null;
  var st = deriveStats(isCustom);
  var p = {
    x: stage.start.x, y: stage.start.y, r: 17, h: 58, facing: -Math.PI / 2,
    hp: st.maxHp, maxHp: st.maxHp, iframe: 0, hurtT: 0,
    attackCd: 0, chainT: 0, chainStep: -1, chain: 0,
    musou: 0, musouT: 0, musouDur: 6, musouPulse: 0, musouReadyCue: false,
    dodgeCd: 0, dashT: 0, dashDx: 0, dashDy: 0,
    skill1Cd: 0, skill2Cd: 0, spinT: 0, slamT: 0, slamX: 0, slamY: 0, slamFxDone: true,
    walkT: 0, moving: false, shieldT: 0, dead: false, dustT: 0
  };
  battle = {
    active: true, paused: false, over: false, won: false, stageIdx: stageIdx, stage: stage, isCustom: isCustom,
    diffHp: stage.diffHp || 1, diffDmg: stage.diffDmg || 1, time: 0,
    phase: 'rout', phaseKos: 0, routGoal: stage.routGoal || 0, kos: 0, combo: 0, comboTimer: 0, maxCombo: 0,
    damageTaken: 0, scrapEarned: 0, steelEarned: 0, keepsCaptured: 0,
    keeps: [], enemies: [], particles: [], floaters: [], slashes: [], rings: [], projectiles: [], queued: [], drops: [],
    boss: null, finalSpawned: false, routCapSpawned: false,
    spawnT: 0.2, keepTrickleT: 0, keepPulseT: 0, bossAddT: 12,
    player: p, stats: st, ground: null, hintT: stageIdx === 0 ? 9 : 0, endT: 0,
    aoeId: 0, slowT: 0, hitStop: 0, ui: { dodgeCool: false, s1Cool: false, s2Cool: false }
  };
  if (stage.mode === 'ctf') initCTF(stage);
  else stage.keeps.forEach(function (k, i) {
    battle.keeps.push({ idx: i, x: k.x, y: k.y, r: 78, name: k.name, cap: k.cap || null, captured: false, progress: 0, guards: false, trickleT: 1.5 });
  });
  camX = p.x + 120; camY = p.y - 80;
  battle.ground = buildGround(stage);
  resizeCanvas();

  clearTimeout(bannerTimer); clearTimeout(toastTimer); clearTimeout(radioTimer);
  ['banner', 'toast', 'radio', 'combo'].forEach(function (id) { $(id).classList.remove('on'); });
  $('bossBar').classList.add('hidden'); lastBossKey = '';
  $('battleHint').classList.toggle('hidden', isCustom || stageIdx !== 0);
  $('minimapWrap').style.display = '';
  $('btnQuitCamp').textContent = isCustom ? 'QUIT TO SETUP' : 'QUIT TO CAMP';
  setScreen('battle');
  clearInputs();
  showStageCard(stage);
  Sound.music('battle');
  spawnInitialWave();
  syncHUD();
  if (isCustom) {
    showBanner('CUSTOM BATTLE', stage.title.toUpperCase(), (CUSTOM_FIELDS[stage.field] || CUSTOM_FIELDS.woods).name + ' · ' + (stage.diff || 'normal').toUpperCase(), 2200, false);
    setTimeout(function () {
      if (battle && battle.active && !battle.over && battle.isCustom && battle.phase === 'ctf') radio('leon', 'Grab the cult flag at their base. Bring it home. Stop their flag runner.');
    }, 2400);
  }
  if (!isCustom && stageIdx === 0) setTimeout(function () { if (battle && battle.active && !battle.over) radio(heroInfo().id === 'leon' ? 'marcus' : 'leon', 'Left stick moves. Hold ATTACK. Follow the gold arrow.'); }, 2400);
  lastTs = 0;
  requestAnimationFrame(frame);
}

function demoji() {}

/* ---------------- enemy creation ---------------- */
function makeEnemy(kind, x, y, opts) {
  opts = opts || {};
  var s = battle.stageIdx;
  var e = {
    kind: kind, x: clamp(x, WORLD_PAD, WORLD_W - WORLD_PAD), y: clamp(y, WORLD_PAD, WORLD_H - WORLD_PAD), r: 14, h: 40,
    hp: 30, maxHp: 30, dmg: 6, speed: 90, reach: 54, face: 1, bob: Math.random() * TAU,
    state: 'chase', t: 0, windMax: 0.56, aimAng: 0, atkT: rnd(0.3, 1.4), specialT: rnd(3.2, 6), summonT: rnd(7, 10),
    stunT: 0, hitT: 0, kbx: 0, kby: 0, dead: false, superArmor: false, keepIdx: (opts.keepIdx == null ? -1 : opts.keepIdx),
    guard: !!opts.guard, drop: opts.drop !== false, capKey: opts.capKey || null, cfg: null,
    bossPhase: 1, invulnT: 0, enraged: false, summoned: 0, hitFlash: 0
  };
  if (kind === 'grunt') {
    e.hp = 46 + s * 22; e.dmg = 9 + s * 1.9; e.speed = 96 + s * 5; e.r = 14; e.h = 40; e.reach = 54; e.windMax = 0.52; e.atkT = rnd(0.3, 1.3);
  } else if (kind === 'runner') {
    e.hp = 32 + s * 14; e.dmg = 8 + s * 1.6; e.speed = 158 + s * 6; e.r = 12; e.h = 35; e.reach = 48; e.windMax = 0.38; e.atkT = rnd(0.25, 1.0);
  } else if (kind === 'slinger') {
    e.hp = 38 + s * 18; e.dmg = 9 + s * 1.8; e.speed = 80 + s * 2.5; e.r = 13; e.h = 40; e.reach = 260; e.windMax = 0.76; e.atkT = rnd(0.8, 1.9); e.superArmor = false;
  } else if (kind === 'brute') {
    e.hp = 140 + s * 56; e.dmg = 16 + s * 2.7; e.speed = 72 + s * 2.5; e.r = 22; e.h = 57; e.reach = 66; e.windMax = 0.74; e.atkT = rnd(0.5, 1.4); e.superArmor = true;
  } else if (kind === 'captain' || kind === 'boss') {
    var cfg = CAPTAINS[opts.capKey] || CAPTAINS.rocco;
    var baseCap = 300 + s * 120;
    e.cfg = cfg; e.kind = cfg.boss ? 'boss' : 'captain'; e.capKey = opts.capKey; e.superArmor = true;
    e.hp = Math.round(baseCap * cfg.hpMul); e.maxHp = e.hp;
    e.dmg = (14 + s * 2.3) * cfg.dmgMul; e.speed = (cfg.boss ? 92 : 100) + s * 3.5;
    e.r = cfg.boss ? 31 : 23; e.h = 58 * cfg.scale; e.reach = cfg.boss ? 104 : 76; e.windMax = 0.58; e.atkT = rnd(0.35, 1.0); e.specialT = rnd(2.2, 3.8);
    e.scale = cfg.scale; e.name = cfg.name; e.title = cfg.title; e.special = cfg.special; e.color = cfg.color;
  }
  if (!e.cfg) e.maxHp = e.hp;
  if (battle && battle.isCustom) {
    var dmHp = battle.diffHp || 1, dmDmg = battle.diffDmg || 1;
    e.hp *= dmHp; if (e.maxHp) e.maxHp *= dmHp; e.dmg *= dmDmg;
  }
  e.hp = Math.max(1, Math.round(e.hp)); e.maxHp = Math.max(1, Math.round(e.maxHp || e.hp));
  battle.enemies.push(e);
  return e;
}
function spawnAt(kind, x, y, opts) { return makeEnemy(kind, x, y, opts); }
function aliveCount() {
  var n = 0, es = battle.enemies;
  for (var i = 0; i < es.length; i++) if (!es[i].dead) n++;
  return n;
}
function aliveRegularCount() {
  var n = 0, es = battle.enemies;
  for (var i = 0; i < es.length; i++) if (!es[i].dead && es[i].kind !== 'captain' && es[i].kind !== 'boss') n++;
  return n;
}
function livingOfficers() {
  var out = [], es = battle.enemies;
  for (var i = 0; i < es.length; i++) if (!es[i].dead && (es[i].kind === 'captain' || es[i].kind === 'boss')) out.push(es[i]);
  return out;
}
function farSpawnPoint(minDist) {
  var pts = battle.stage.spawns, p = battle.player, best = null, bd = -1;
  for (var i = 0; i < pts.length; i++) {
    var d = dist(pts[i].x, pts[i].y, p.x, p.y);
    if (d >= minDist && d > bd && dist2(pts[i].x, pts[i].y, camX, camY) > 420 * 420) { bd = d; best = pts[i]; }
  }
  if (!best) { for (var j = 0; j < pts.length; j++) { var d2 = dist(pts[j].x, pts[j].y, p.x, p.y); if (d2 > bd) { bd = d2; best = pts[j]; } } }
  return best || { x: 900, y: 250 };
}
function rollKind() {
  var s = battle.stageIdx;
  var r = Math.random();
  if (s === 0) { return r < 0.78 ? 'grunt' : (r < 0.94 ? 'runner' : 'brute'); }
  if (r < 0.58) return 'grunt';
  if (r < 0.76) return 'runner';
  if (r < 0.90) return 'slinger';
  return 'brute';
}
function spawnInitialWave() {
  var pts = battle.stage.spawns;
  for (var i = 0; i < pts.length; i++) {
    var n = i === 0 ? 6 : 4;
    for (var j = 0; j < n; j++) {
      var e = spawnAt(i === 0 ? 'grunt' : rollKind(), pts[i].x + rnd(-45, 45), pts[i].y + rnd(-45, 45));
    }
  }
}

function spawnWaveLogic(dt) {
  if (battle.over) return;
  var s = battle.stageIdx, p = battle.player;
  if (battle.phase === 'rout') {
    /* officer shows up late in the rout */
    if (battle.stage.routCaptain && !battle.routCapSpawned && battle.phaseKos >= Math.floor(battle.routGoal * 0.62)) {
      battle.routCapSpawned = true;
      var sp = farSpawnPoint(460);
      var cap = spawnAt('captain', sp.x, sp.y, { capKey: battle.stage.routCaptain });
      for (var g = 0; g < 4; g++) spawnAt('runner', sp.x + rnd(-46, 46), sp.y + rnd(-46, 46));
      officerBanner(cap);
      return;
    }
    var target = Math.min(36 + s * 3, 52);
    battle.spawnT -= dt;
    if (battle.spawnT <= 0) {
      battle.spawnT = 0.44;
      var regs = aliveRegularCount();
      if (regs < target && aliveCount() < 70) {
        var batch = Math.min(6, target - regs);
        var pt = farSpawnPoint(360);
        for (var i = 0; i < batch; i++) {
          var a = Math.random() * TAU, rr = rnd(10, 54);
          spawnAt(rollKind(), pt.x + Math.cos(a) * rr, pt.y + Math.sin(a) * rr);
        }
      }
    }
  } else if (battle.phase === 'keeps') {
    battle.spawnT -= dt;
    if (battle.spawnT <= 0) {
      battle.spawnT = 2.4;
      if (aliveRegularCount() < 8 && aliveCount() < 62) {
        var pt2 = farSpawnPoint(420);
        var n2 = rndInt(2, 3);
        for (var j = 0; j < n2; j++) spawnAt(rollKind(), pt2.x + rnd(-36, 36), pt2.y + rnd(-36, 36));
      }
    }
  } else if (battle.phase === 'ctf') {
    battle.spawnT -= dt;
    if (battle.spawnT <= 0) {
      battle.spawnT = 2.4;
      if (aliveRegularCount() < 9 && aliveCount() < 48) {
        var pt2c = farSpawnPoint(420);
        var n2c = rndInt(1, 3);
        for (var jc = 0; jc < n2c; jc++) spawnAt(rollKind(), pt2c.x + rnd(-36, 36), pt2c.y + rnd(-36, 36));
      }
    }
  } else if (battle.phase === 'finish') {
    battle.spawnT -= dt;
    if (battle.spawnT <= 0) {
      battle.spawnT = 2.1;
      if (aliveRegularCount() < 8 && aliveCount() < 26) {
        var pt3 = farSpawnPoint(380);
        for (var k = 0; k < 3; k++) spawnAt(rollKind(), pt3.x + rnd(-30, 30), pt3.y + rnd(-30, 30));
      }
    }
  }
}

function officerBanner(cap) {
  showBanner(cap.kind === 'boss' ? 'FINAL BOSS' : 'OFFICER APPEARS', cap.name, cap.title, 2300, cap.kind === 'boss');
  radio(cap.capKey || 'bunny', cap.cfg.line.replace(/^"|"$/g, ''));
  Sound.play('officer');
}

/* ---------------- phases ---------------- */
function beginKeeps() {
  if (!battle || battle.over || battle.phase !== 'rout') return;
  battle.phase = 'keeps';
  battle.keepTrickleT = 0;
  showBanner('PHASE 2', 'TAKE THE OUTPOSTS', 'Clear the ring. Hold it gold.', 2300, false);
  radio('leon', 'Outposts are open. Clear the ring, hold it gold. Each one patches you up.');
  Sound.play('officer');
  var s = battle.stageIdx;
  battle.keeps.forEach(function (k) {
    if (k.guards) return;
    k.guards = true;
    var count = 6 + Math.min(2, s);
    for (var i = 0; i < count; i++) {
      var a = Math.random() * TAU, rr = rnd(30, 106);
      spawnAt('grunt', k.x + Math.cos(a) * rr, k.y + Math.sin(a) * rr, { keepIdx: k.idx, guard: true });
    }
    for (var j = 0; j < 2; j++) {
      var a2 = Math.random() * TAU, rr2 = rnd(40, 104);
      spawnAt('runner', k.x + Math.cos(a2) * rr2, k.y + Math.sin(a2) * rr2, { keepIdx: k.idx, guard: true });
    }
    if (s >= 1) {
      var a3 = Math.random() * TAU, rr3 = rnd(56, 104);
      spawnAt('brute', k.x + Math.cos(a3) * rr3, k.y + Math.sin(a3) * rr3, { keepIdx: k.idx, guard: true });
    }
    if (s >= 2) {
      var a4 = Math.random() * TAU, rr4 = rnd(64, 108);
      spawnAt('slinger', k.x + Math.cos(a4) * rr4, k.y + Math.sin(a4) * rr4, { keepIdx: k.idx, guard: true });
    }
    if (k.cap) {
      var c = spawnAt('captain', k.x, k.y + 18, { capKey: k.cap, keepIdx: k.idx, guard: true });
      officerBanner(c);
    }
  });
}

function beginFinish() {
  if (!battle || battle.over || battle.phase === 'finish' || battle.phase === 'done') return;
  battle.phase = 'finish';
  var stage = battle.stage;
  if (!battle.finalSpawned) {
    battle.finalSpawned = true;
    var fa = stage.finalAt || { x: 1000, y: 400 };
    if (stage.boss) {
      var boss = spawnAt('boss', fa.x, fa.y, { capKey: stage.boss, drop: true });
      battle.boss = boss;
      officerBanner(boss);
      Sound.music('boss');
    } else if (stage.finalCaptain) {
      var fc = spawnAt('captain', fa.x, fa.y, { capKey: stage.finalCaptain });
      officerBanner(fc);
    } else if (livingOfficers().length > 0) {
      showBanner('ONE MORE OFFICER', 'FINISH THE CAPTAINS', 'No rabbit leaves standing.', 1900, false);
    }
  }
  if (livingOfficers().length === 0) winBattle();
}

function captureKeep(k) {
  if (k.captured) return;
  k.captured = true; k.progress = 1; battle.keepsCaptured++;
  var p = battle.player, st = battle.stats;
  p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.18);
  if (p.musouT <= 0) p.musou = clamp(p.musou + 25 * st.musouGain, 0, 100);
  battle.scrapEarned += 25;
  battle.rings.push({ x: k.x, y: k.y, r: 78, life: 0.9, max: 0.9, color: '#ffd76a', type: 'capture' });
  floater(k.x, k.y - 50, 'OUTPOST SECURED', '#ffe08a', 1.5, true);
  showToast('OUTPOST SECURED · ' + k.name + '  +25 SCRAP', 'good');
  radio(heroInfo().id, pick(['Outpost is ours.', 'One more ring for the rabbits to cry about.', 'That ring is ours now.']));
  Sound.play('capture');
  if (battle.keeps.every(function (x) { return x.captured; })) {
    setTimeout(function () { if (battle && battle.active && !battle.over && battle.phase === 'keeps') beginFinish(); }, 650);
  }
}

function updateKeeps(dt) {
  if (battle.phase !== 'keeps') return;
  var p = battle.player, es = battle.enemies;
  for (var ki = 0; ki < battle.keeps.length; ki++) {
    var k = battle.keeps[ki];
    if (k.captured) continue;
    /* guards trickle in while you approach, then the ring is yours to hold */
    var near = dist2(p.x, p.y, k.x, k.y) < 660 * 660;
    var playerNearRing = !p.dead && dist2(p.x, p.y, k.x, k.y) < (k.r + 70) * (k.r + 70);
    k.trickleT -= dt;
    if (near && !playerNearRing && k.trickleT <= 0) {
      k.trickleT = 5.0;
      var nearCount = 0;
      for (var q = 0; q < es.length; q++) if (!es[q].dead && es[q].kind !== 'captain' && es[q].kind !== 'boss' && dist2(es[q].x, es[q].y, k.x, k.y) < 240 * 240) nearCount++;
      if (nearCount < 2 && aliveCount() < 58) {
        for (var g = 0; g < 2; g++) {
          var ang = Math.random() * TAU, rr = k.r + 76 + Math.random() * 26;
          spawnAt(rollKind(), k.x + Math.cos(ang) * rr, k.y + Math.sin(ang) * rr, { keepIdx: k.idx, guard: true });
        }
      }
    }
    /* captain alive check */
    var capAlive = false;
    if (k.cap) {
      for (var c = 0; c < es.length; c++) if (!es[c].dead && es[c].keepIdx === k.idx && es[c].kind === 'captain') { capAlive = true; break; }
    }
    /* enemies inside the ring + player inside */
    var inside = 0;
    for (var i = 0; i < es.length; i++) {
      var e = es[i];
      if (e.dead || e.kind === 'captain' || e.kind === 'boss') continue;
      if (dist2(e.x, e.y, k.x, k.y) < (k.r + 4) * (k.r + 4)) inside++;
    }
    var playerIn = !p.dead && dist2(p.x, p.y, k.x, k.y) < (k.r - 4) * (k.r - 4);
    k.ringClear = inside === 0;
    k.playerIn = playerIn;
    k.capAlive = capAlive;
    if (!capAlive && inside === 0 && playerIn) {
      k.progress += dt / 2.6;
      if (Math.random() < dt * 8) spawnSpark(k.x + rnd(-40, 40), k.y + rnd(-40, 40), '#ffd76a', 1);
      if (k.progress >= 1) captureKeep(k);
    } else if (!playerIn && !p.dead && k.progress > 0) {
      k.progress = Math.max(0, k.progress - dt * 0.2);
    }
  }
}

/* ---------------- capture the flag (custom battles) ---------------- */
function initCTF(stage) {
  var c = stage.ctf;
  var d = CUSTOM_DIFFS[stage.diff] || CUSTOM_DIFFS.normal;
  battle.phase = 'ctf';
  battle.ctf = {
    home: { x: c.home.x, y: c.home.y, r: 80, name: 'Sun N Fun Flag' },
    away: { x: c.away.x, y: c.away.y, r: 80, name: 'Cult Flag' },
    target: clamp(parseInt(c.captures, 10) || 2, 1, 3),
    score: { player: 0, enemy: 0 },
    homeAtBase: true, enemyHasHome: false, playerHasAway: false,
    carrier: null, carrierT: d.carrierT, warnT: 0
  };
}
function ctfCarrierDelay() {
  var d = CUSTOM_DIFFS[battle.stage.diff] || CUSTOM_DIFFS.normal;
  return Math.max(3.2, d.carrierT);
}
function spawnFlagRunner() {
  if (!battle || !battle.ctf || battle.over) return;
  var ctf = battle.ctf;
  var e = spawnAt('runner', ctf.away.x + rnd(-26, 26), ctf.away.y + rnd(18, 46));
  e.flagRunner = true; e.carrying = false;
  e.hp = Math.round(e.hp * 1.7); e.maxHp = e.hp; e.speed += 10;
  e.name = 'Flag Runner'; e.title = 'Cult Flag Runner'; e.color = '#ff5a3a'; e.drop = false;
  ctf.carrier = e;
  showToast('FLAG RUNNER HEADS FOR YOUR FLAG!', 'red');
  radio('bunny', pick(['Go get their flag, boys!', 'Snatch it and run!', 'Dude. Nobody guards their flag?']));
  Sound.play('officer');
  battle.rings.push({ x: ctf.away.x, y: ctf.away.y, r: ctf.away.r, life: 0.5, max: 0.5, color: '#ff5a3a', type: 'capture' });
}
function moveFlagRunner(e, dt) {
  if (!battle || !battle.ctf || battle.over) return;
  var ctf = battle.ctf;
  e.state = 'chase'; e.spName = null; e.walk = 1;
  var tx = e.carrying ? ctf.away.x : ctf.home.x;
  var ty = e.carrying ? ctf.away.y : ctf.home.y;
  var dx = tx - e.x, dy = ty - e.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
  e.face = dx < 0 ? -1 : 1;
  e.x = clamp(e.x + dx / d * e.speed * dt, WORLD_PAD, WORLD_W - WORLD_PAD);
  e.y = clamp(e.y + dy / d * e.speed * dt, WORLD_PAD, WORLD_H - WORLD_PAD);
  if (!e.carrying) {
    if (ctf.homeAtBase && dist2(e.x, e.y, ctf.home.x, ctf.home.y) < (ctf.home.r - 16) * (ctf.home.r - 16)) {
      ctf.homeAtBase = false; ctf.enemyHasHome = true; e.carrying = true;
      showBanner('YOUR FLAG IS TAKEN', 'STOP THE FLAG RUNNER', 'Kill him before he reaches the cult base.', 2000, true);
      radio('bunny', pick(['Run, rabbit, run!', 'Dude. They left the flag wide open.', 'Bring it home, boys!']));
      Sound.play('officer');
      battle.rings.push({ x: ctf.home.x, y: ctf.home.y, r: ctf.home.r, life: 0.5, max: 0.5, color: '#ff5a3a', type: 'capture' });
    }
  } else if (dist2(e.x, e.y, ctf.away.x, ctf.away.y) < (ctf.away.r - 16) * (ctf.away.r - 16)) {
    enemyFlagScore(e);
  }
}
function enemyFlagScore(e) {
  var ctf = battle && battle.ctf; if (!ctf || battle.over) return;
  ctf.score.enemy++;
  ctf.enemyHasHome = false; ctf.homeAtBase = true; ctf.carrier = null;
  if (e) { e.dead = true; e.carrying = false; }
  ctf.carrierT = ctfCarrierDelay();
  battle.rings.push({ x: ctf.away.x, y: ctf.away.y, r: ctf.away.r, life: 0.7, max: 0.7, color: '#ff5a3a', type: 'capture' });
  floater(ctf.away.x, ctf.away.y - 60, 'CULT CAPTURE', '#ff9272', 1.6, true);
  showBanner('THE CULT SCORED', ctf.score.player + ' — ' + ctf.score.enemy, 'Get your flag back. Run theirs home.', 2000, true);
  radio('bunny', pick(['Haha! Rabbit wins!', 'Dude. That was too easy.', 'One more and this is over!']));
  Sound.play('officer'); shakeCam(8, 0.3);
  if (ctf.score.enemy >= ctf.target) {
    loseBattle('DEFEAT', 'THE CULT TOOK THE FLAG', 'They reached ' + ctf.target + ' capture' + (ctf.target > 1 ? 's' : '') + ' first.');
  }
}
function updateCTF(dt) {
  if (!battle || battle.phase !== 'ctf' || !battle.ctf) return;
  var ctf = battle.ctf, p = battle.player;
  if (ctf.warnT > 0) ctf.warnT -= dt;
  /* flag runner died */
  if (ctf.carrier && ctf.carrier.dead) {
    if (ctf.enemyHasHome) {
      ctf.enemyHasHome = false; ctf.homeAtBase = true;
      showToast('YOUR FLAG IS BACK!', 'good');
      floater(ctf.home.x, ctf.home.y - 60, 'FLAG RETURNED', '#9ff0b5', 1.2, true);
      battle.rings.push({ x: ctf.home.x, y: ctf.home.y, r: ctf.home.r, life: 0.5, max: 0.5, color: '#ffd76a', type: 'capture' });
      Sound.play('capture');
    }
    ctf.carrier = null;
    ctf.carrierT = ctfCarrierDelay();
  }
  if (battle.over || p.dead) return;
  /* grab the cult flag */
  if (!ctf.playerHasAway && dist2(p.x, p.y, ctf.away.x, ctf.away.y) < (ctf.away.r - 10) * (ctf.away.r - 10)) {
    ctf.playerHasAway = true;
    floater(p.x, p.y - 84, 'CULT FLAG TAKEN', '#ffb79f', 1.4, true);
    showToast('RUN IT HOME! YOUR FLAG MUST BE AT BASE', 'good');
    Sound.play('capture');
    battle.rings.push({ x: p.x, y: p.y, r: 70, life: 0.5, max: 0.5, color: '#ffd76a', type: 'capture' });
  }
  /* deliver the cult flag to the Sun N Fun base */
  if (ctf.playerHasAway && dist2(p.x, p.y, ctf.home.x, ctf.home.y) < (ctf.home.r - 10) * (ctf.home.r - 10)) {
    if (ctf.homeAtBase) {
      ctf.score.player++; ctf.playerHasAway = false;
      battle.rings.push({ x: ctf.home.x, y: ctf.home.y, r: ctf.home.r, life: 0.7, max: 0.7, color: '#ffd76a', type: 'capture' });
      floater(ctf.home.x, ctf.home.y - 60, 'CAPTURED!', '#ffe08a', 1.6, true);
      showBanner('FLAG CAPTURED', ctf.score.player + ' — ' + ctf.score.enemy, 'First to ' + ctf.target + ' captures wins.', 2000, false);
      Sound.play('capture');
      for (var k = 0; k < 10; k++) spawnSpark(ctf.home.x + rnd(-40, 40), ctf.home.y - rnd(10, 60), '#ffd76a', 2, -70);
      if (ctf.score.player >= ctf.target) { winBattle(); return; }
    } else if (ctf.warnT <= 0) {
      ctf.warnT = 2.4;
      showToast('YOUR FLAG IS STOLEN — STOP THE RUNNER FIRST', 'red');
      Sound.play('ui');
    }
  }
  /* the cult sends a new flag runner while your flag is home */
  if (!ctf.carrier && ctf.homeAtBase) {
    ctf.carrierT -= dt;
    if (ctf.carrierT <= 0) spawnFlagRunner();
  }
}

/* ---------------- target + HUD ---------------- */
function getTarget() {
  if (!battle || !battle.active) return null;
  var p = battle.player, es = battle.enemies, i;
  if (battle.phase === 'ctf' && battle.ctf) {
    var ctf = battle.ctf;
    if (ctf.enemyHasHome && ctf.carrier && !ctf.carrier.dead) return { x: ctf.carrier.x, y: ctf.carrier.y, kind: 'flagcarrier', e: ctf.carrier };
    if (ctf.playerHasAway) return { x: ctf.home.x, y: ctf.home.y, kind: 'flag', base: ctf.home };
    return { x: ctf.away.x, y: ctf.away.y, kind: 'flag', base: ctf.away };
  }
  if (battle.phase === 'keeps') {
    var bk = null, bd = 1e9;
    for (i = 0; i < battle.keeps.length; i++) {
      var k = battle.keeps[i];
      if (k.captured) continue;
      var d = dist2(p.x, p.y, k.x, k.y);
      if (d < bd) { bd = d; bk = k; }
    }
    return bk ? { x: bk.x, y: bk.y, kind: 'keep', keep: bk } : null;
  }
  if (battle.phase === 'finish') {
    for (i = 0; i < es.length; i++) if (!es[i].dead && es[i].kind === 'boss') return { x: es[i].x, y: es[i].y, kind: 'officer', e: es[i] };
    if (battle.stage.finalCaptain) {
      for (i = 0; i < es.length; i++) if (!es[i].dead && es[i].capKey === battle.stage.finalCaptain) return { x: es[i].x, y: es[i].y, kind: 'officer', e: es[i] };
    }
    var bo = null, bd2 = 1e9;
    for (i = 0; i < es.length; i++) {
      if (es[i].dead || (es[i].kind !== 'captain' && es[i].kind !== 'boss')) continue;
      var d2 = dist2(p.x, p.y, es[i].x, es[i].y);
      if (d2 < bd2) { bd2 = d2; bo = es[i]; }
    }
    return bo ? { x: bo.x, y: bo.y, kind: 'officer', e: bo } : null;
  }
  if (battle.phase === 'rout') {
    for (i = 0; i < es.length; i++) if (!es[i].dead && es[i].kind === 'captain') return { x: es[i].x, y: es[i].y, kind: 'officer', e: es[i] };
  }
  return null;
}

function updateObjectiveUI() {
  var k = $('objKicker'), t = $('objText'), pr = $('objProg'), pf = $('objProgFill');
  if (!battle) return;
  if (battle.phase === 'rout') {
    var cap = null, es = battle.enemies;
    for (var i = 0; i < es.length; i++) if (!es[i].dead && es[i].kind === 'captain') { cap = es[i]; break; }
    k.textContent = cap ? 'OFFICER ON THE FIELD' : 'ROUT THE RAIDERS';
    t.textContent = cap ? (cap.name + ' · ' + cap.title) : 'Clear the outer line';
    pr.textContent = battle.phaseKos + ' / ' + battle.routGoal + ' routed';
    pf.style.width = clamp(battle.phaseKos / battle.routGoal * 100, 0, 100) + '%';
  } else if (battle.phase === 'ctf' && battle.ctf) {
    var ctf = battle.ctf;
    k.textContent = 'CAPTURE THE FLAG · ' + ctf.score.player + ' — ' + ctf.score.enemy;
    if (ctf.playerHasAway) {
      t.textContent = ctf.homeAtBase ? 'Run the cult flag to your base' : 'Your flag is stolen. Free it first!';
      pr.textContent = ctf.homeAtBase ? 'DELIVER IT HOME' : 'STOP THE FLAG RUNNER';
    } else if (ctf.enemyHasHome) {
      t.textContent = 'Stop the runner and get your flag back';
      pr.textContent = 'YOUR FLAG IS STOLEN';
    } else {
      t.textContent = 'Grab the cult flag at their base';
      pr.textContent = ctf.score.player + ' / ' + ctf.target + ' CAPTURES';
    }
    pf.style.width = clamp(ctf.score.player / ctf.target * 100, 0, 100) + '%';
  } else if (battle.phase === 'keeps') {
    var tg = getTarget();
    k.textContent = 'TAKE THE OUTPOSTS · ' + battle.keepsCaptured + ' / ' + battle.keeps.length;
    if (!tg) { t.textContent = 'All outposts secured'; pr.textContent = ''; pf.style.width = '100%'; return; }
    var kp = tg.keep;
    t.textContent = kp.name;
    if (kp.capAlive) { pr.textContent = 'DEFEAT THE CAPTAIN FIRST'; pf.style.width = (kp.progress * 100) + '%'; }
    else if (!kp.ringClear) { pr.textContent = 'CLEAR THE RING'; pf.style.width = (kp.progress * 100) + '%'; }
    else if (kp.playerIn) { pr.textContent = 'HOLDING… ' + Math.floor(kp.progress * 100) + '%'; pf.style.width = (kp.progress * 100) + '%'; }
    else { pr.textContent = 'STAND IN THE RING' + (kp.progress > 0 ? ' · ' + Math.floor(kp.progress * 100) + '%' : ''); pf.style.width = (kp.progress * 100) + '%'; }
  } else if (battle.phase === 'finish') {
    var tg2 = getTarget();
    if (tg2 && tg2.e) {
      var e = tg2.e;
      k.textContent = e.kind === 'boss' ? 'FINAL BOSS' : 'DEFEAT THE CAPTAIN';
      t.textContent = e.name + ' · ' + e.title;
      pr.textContent = e.kind === 'boss' ? ('PHASE ' + e.bossPhase + ' · ' + Math.ceil(e.hp / e.maxHp * 100) + '%') : (Math.ceil(e.hp / e.maxHp * 100) + '% HEALTH');
      pf.style.width = clamp(e.hp / e.maxHp * 100, 0, 100) + '%';
    } else {
      k.textContent = 'FINISH THEM'; t.textContent = 'No rabbit leaves standing'; pr.textContent = 'Almost done'; pf.style.width = '100%';
    }
  } else {
    k.textContent = 'BATTLE CLEARED'; t.textContent = 'The rabbits are running'; pr.textContent = ''; pf.style.width = '100%';
  }
}

function currentOfficer() {
  if (!battle) return null;
  var es = battle.enemies, p = battle.player, best = null, bd = 1e9, i;
  for (i = 0; i < es.length; i++) if (!es[i].dead && es[i].kind === 'boss') return es[i];
  for (i = 0; i < es.length; i++) {
    var e = es[i];
    if (e.dead || e.kind !== 'captain') continue;
    var d = dist(e.x, e.y, p.x, p.y);
    var active = d < 470 || e.hitT > 0 || e.state === 'special' || e.state === 'windup' || (e.state === 'recover' && d < 540);
    if (active && d < bd) { bd = d; best = e; }
  }
  return best;
}

function syncBossBar() {
  var bar = $('bossBar'), off = currentOfficer();
  if (!off) { bar.classList.add('hidden'); lastBossKey = ''; return; }
  bar.classList.remove('hidden');
  var key = off.capKey + '|' + off.name;
  if (lastBossKey !== key) {
    lastBossKey = key;
    $('bossName').textContent = off.name.toUpperCase();
    $('bossTitle').textContent = off.title.toUpperCase();
    bar.classList.toggle('boss', off.kind === 'boss');
  }
  $('bossFill').style.width = clamp(off.hp / off.maxHp * 100, 0, 100) + '%';
  var stateTxt;
  if (off.kind === 'boss') stateTxt = 'PHASE ' + off.bossPhase + (off.invulnT > 0 ? ' · ROAR' : '');
  else if (off.state === 'special' || off.state === 'windup') stateTxt = off.spName ? off.spName.toUpperCase() + '!' : 'WINDING UP';
  else if (off.stunT > 0) stateTxt = 'STUNNED';
  else stateTxt = 'CAPTAIN · ' + Math.ceil(off.hp / off.maxHp * 100) + '%';
  $('bossState').textContent = stateTxt;
}

function syncHUD() {
  if (!battle) return;
  var p = battle.player, st = battle.stats, hero = heroInfo();
  if ($('hudName')) $('hudName').textContent = hero.name.toUpperCase();
  if ($('hudFace')) { $('hudFace').src = hero.img; $('hudFace').alt = hero.name; }
  $('hudLevel').textContent = 'LV ' + battleLevel();
  $('hpFill').style.width = clamp(p.hp / p.maxHp * 100, 0, 100) + '%';
  $('hpText').textContent = Math.max(0, Math.ceil(p.hp)) + ' / ' + p.maxHp;
  $('hpFill').parentNode.classList.toggle('low', p.hp / p.maxHp < 0.3);
  var musouPct, isMayham = p.musouT > 0;
  if (isMayham) musouPct = clamp(p.musouT / p.musouDur * 100, 0, 100);
  else musouPct = clamp(p.musou, 0, 100);
  $('musouFill').style.width = musouPct + '%';
  var ready = !isMayham && p.musou >= 100;
  $('musouBar').classList.toggle('full', ready);
  var mw = (hero.musouWord || 'MAYHAM');
  $('musouText').textContent = isMayham ? (mw + ' MODE!') : (ready ? (mw + ' READY!') : (mw + ' ' + Math.floor(p.musou) + '%'));
  if ($('keyMusouHint')) $('keyMusouHint').innerHTML = '<b>R</b> ' + esc(mw);
  $('koNum').textContent = fmt(battle.kos);
  $('timeNum').textContent = fmtTime(battle.time);
  updateObjectiveUI();
  syncBossBar();
  /* combo */
  var showCombo = battle.combo >= 3;
  $('combo').classList.toggle('on', showCombo);
  if (battle.combo !== lastComboShown) {
    $('comboNum').textContent = battle.combo;
    var cEl = $('combo');
    if (showCombo) { cEl.classList.remove('pop'); void cEl.offsetWidth; cEl.classList.add('pop'); }
    lastComboShown = battle.combo;
  }
  /* touch buttons */
  var bD = $('btnDodge'), b1 = $('btnSkill1'), b2 = $('btnSkill2'), bM = $('btnMusou');
  setCool(bD, $('cdDodge'), p.dodgeCd);
  setCool(b1, $('cdSkill1'), p.skill1Cd);
  var unlocked2 = battleLevel() >= 3;
  b2.classList.toggle('locked', !unlocked2);
  if (unlocked2) setCool(b2, $('cdSkill2'), p.skill2Cd);
  else { b2.classList.remove('cooling'); $('cdSkill2').classList.remove('on'); $('cdSkill2').textContent = ''; }
  bM.classList.toggle('full', ready);
  var mwBtn = (hero.musouWord || 'MAYHAM');
  var musouLabel = bM.querySelector('.tl');
  if (musouLabel) musouLabel.textContent = mwBtn;
  if (isMayham) {
    bM.classList.add('cooling');
    $('cdMusou').textContent = Math.ceil(p.musouT);
    $('cdMusou').classList.add('on');
  } else {
    bM.classList.remove('cooling');
    $('cdMusou').classList.remove('on');
  }
  /* low HP vignette */
  $('lowHp').classList.toggle('on', battle.active && !battle.over && p.hp / p.maxHp < 0.3 && p.hp > 0);
}
function setCool(btn, cdEl, cd) {
  if (cd > 0.05) {
    btn.classList.add('cooling');
    cdEl.textContent = Math.ceil(cd);
    cdEl.classList.add('on');
  } else {
    btn.classList.remove('cooling');
    cdEl.classList.remove('on');
  }
}

function showBanner(kicker, title, sub, dur, red) {
  var el = $('banner');
  $('bannerK').textContent = kicker || '';
  $('bannerT').textContent = title || '';
  $('bannerS').textContent = sub || '';
  el.classList.toggle('red', !!red);
  el.classList.add('on');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(function () { el.classList.remove('on'); }, dur || 2100);
}
function showToast(msg, cls) {
  var el = $('toast');
  el.textContent = msg;
  el.className = cls || '';
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.classList.remove('on'); }, 1900);
}
function radio(who, text) {
  if (!battle || !battle.active) return;
  var c = CAST[who] || { name: who };
  $('radioWho').textContent = c.name + ':';
  $('radioText').textContent = text;
  var el = $('radio'); el.classList.add('on');
  clearTimeout(radioTimer);
  radioTimer = setTimeout(function () { el.classList.remove('on'); }, 3400);
}

/* ============================================================
   INPUT
   ============================================================ */
function clearInputs() {
  keys = {}; touchAtk = false; mouseAtk = false;
  stick.id = null; stick.dx = 0; stick.dy = 0;
  var kn = $('knob'); if (kn) kn.style.transform = '';
  var st = $('stick'); if (st) st.classList.remove('on');
  ['btnAtk', 'btnDodge', 'btnSkill1', 'btnSkill2', 'btnMusou'].forEach(function (id) { var e = $(id); if (e) e.classList.remove('down'); });
}
function moveStick(x, y) {
  var dx = x - stick.cx, dy = y - stick.cy, len = Math.sqrt(dx * dx + dy * dy), max = stick.max || 40;
  if (len > max) { dx *= max / len; dy *= max / len; }
  $('knob').style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
  stick.dx = dx / max; stick.dy = dy / max;
}
function inputVec() {
  var dx = 0, dy = 0;
  if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
  if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
  dx += stick.dx; dy += stick.dy;
  var len = Math.sqrt(dx * dx + dy * dy);
  if (len > 1) { dx /= len; dy /= len; len = 1; }
  return { x: dx, y: dy, len: len };
}
function bindHold(el, down, up) {
  if (!el) return;
  el.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (screen !== 'battle' || !battle || battle.paused || battle.over || battle.player.dead) return;
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    el.classList.add('down'); down();
  });
  function end() { el.classList.remove('down'); up(); }
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
}
function bindTap(el, fn) {
  if (!el) return;
  el.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (screen !== 'battle' || !battle || battle.paused || battle.over || battle.player.dead) return;
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    el.classList.add('down'); setTimeout(function () { el.classList.remove('down'); }, 110);
    fn();
  });
}
function initInput() {
  window.addEventListener('keydown', function (e) {
    var c = e.code;
    if (c === 'Space' || c === 'ArrowUp' || c === 'ArrowDown' || c === 'ArrowLeft' || c === 'ArrowRight') {
      if (screen === 'battle' || screen === 'cutscene') e.preventDefault();
    }
    if (e.repeat) return;
    keys[c] = true;
    if (screen === 'cutscene') {
      if (c === 'Enter' || c === 'Space') nextCutscene();
      return;
    }
    if (screen !== 'battle' || !battle) return;
    if (c === 'Escape' || c === 'KeyP') {
      if (!$('pause').classList.contains('hidden')) resumeBattle(); else pauseBattle();
      return;
    }
    if (!battle.active || battle.paused || battle.over || battle.player.dead) return;
    if (c === 'KeyQ') trySkill1();
    else if (c === 'KeyE') trySkill2();
    else if (c === 'KeyR') tryMusou();
    else if (c === 'KeyK' || c === 'ShiftLeft' || c === 'ShiftRight') tryDodge();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () {
    clearInputs();
    if (screen === 'battle' && battle && battle.active && !battle.paused && !battle.over) pauseBattle();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      clearInputs();
      if (screen === 'battle' && battle && battle.active && !battle.paused && !battle.over) pauseBattle();
    }
  });
  /* mouse attack on desktop */
  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (screen === 'battle' && battle && battle.active && !battle.paused && !battle.over && !battle.player.dead) { mouseAtk = true; e.preventDefault(); }
  });
  window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse') mouseAtk = false; });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  /* joystick */
  var st = $('stick');
  st.addEventListener('pointerdown', function (e) {
    if (screen !== 'battle' || !battle || battle.paused || battle.over || battle.player.dead) return;
    e.preventDefault();
    stick.id = e.pointerId;
    try { st.setPointerCapture(e.pointerId); } catch (err) {}
    var r = st.getBoundingClientRect();
    stick.cx = r.left + r.width / 2; stick.cy = r.top + r.height / 2; stick.max = r.width * 0.31;
    st.classList.add('on');
    moveStick(e.clientX, e.clientY);
  });
  st.addEventListener('pointermove', function (e) {
    if (stick.id !== e.pointerId) return;
    e.preventDefault();
    moveStick(e.clientX, e.clientY);
  });
  function endStick(e) {
    if (stick.id !== e.pointerId) return;
    stick.id = null; stick.dx = 0; stick.dy = 0;
    $('knob').style.transform = ''; st.classList.remove('on');
  }
  st.addEventListener('pointerup', endStick); st.addEventListener('pointercancel', endStick); st.addEventListener('lostpointercapture', endStick);
  bindHold($('btnAtk'), function () { touchAtk = true; }, function () { touchAtk = false; });
  bindTap($('btnDodge'), tryDodge);
  bindTap($('btnSkill1'), trySkill1);
  bindTap($('btnSkill2'), trySkill2);
  bindTap($('btnMusou'), tryMusou);
}

/* ============================================================
   GAME LOOP, PLAYER COMBAT
   ============================================================ */
var lastTs = 0, camShake = 0;
function shakeCam(amt, dur) { camShake = Math.max(camShake, amt); if (dur) battle && (battle.shakeDur = Math.max(battle.shakeDur || 0, dur)); }

function frame(ts) {
  requestAnimationFrame(frame);
  if (!battle || screen !== 'battle') { lastTs = 0; return; }
  if (!lastTs) lastTs = ts;
  var dt = Math.min(0.033, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  if (battle.paused) return;
  if (!battle.active) return;
  updateBattle(dt);
  renderBattle(dt);
}

function updateBattle(dt) {
  if (battle.over) {
    updateOver(dt);
    return;
  }
  battle.time += dt;
  if (battle.hintT > 0) {
    battle.hintT -= dt;
    if (battle.hintT <= 0) $('battleHint').classList.add('hidden');
  }
  updatePlayer(dt);
  updateEnemies(dt);
  updateProjectiles(dt);
  updateQueued(dt);
  updateKeeps(dt);
  updateCTF(dt);
  spawnWaveLogic(dt);
  if (battle.comboTimer > 0) { battle.comboTimer -= dt; if (battle.comboTimer <= 0) battle.combo = 0; }
  if (battle.phase === 'rout' && battle.phaseKos >= battle.routGoal) {
    if (battle.stage.mode === 'annihilate' && battle.isCustom) beginFinish(); else beginKeeps();
  }
  if (battle.phase === 'finish' && livingOfficers().length === 0) winBattle();
  updateFx(dt);
  /* remove dead enemies */
  var es = battle.enemies, w = 0;
  for (var i = 0; i < es.length; i++) { if (!es[i].dead) es[w++] = es[i]; }
  es.length = w;
  battle.enemies = es;
  hudAcc += dt;
  if (hudAcc >= 0.075) { hudAcc = 0; syncHUD(); }
}

function updateOver(dt) {
  var es = battle.enemies, p = battle.player;
  updateFx(dt);
  for (var i = 0; i < es.length; i++) {
    var e = es[i]; if (e.dead) continue;
    if (e.kbx || e.kby) {
      e.x = clamp(e.x + e.kbx * dt, WORLD_PAD, WORLD_W - WORLD_PAD);
      e.y = clamp(e.y + e.kby * dt, WORLD_PAD, WORLD_H - WORLD_PAD);
      var kd = Math.exp(-7 * dt); e.kbx *= kd; e.kby *= kd;
    }
    if (e.hitT > 0) e.hitT -= dt;
    if (e.invulnT > 0) e.invulnT -= dt;
  }
  if (battle.endT > 0) {
    battle.endT -= dt;
    if (battle.endT <= 0 && !battle.endShown) {
      battle.endShown = true;
      battle.active = false;
      if (battle.won) showResult(); else showDefeat();
    }
  }
}

function autoFace(maxDist) {
  var p = battle.player, es = battle.enemies, best = null, bd = maxDist * maxDist;
  for (var i = 0; i < es.length; i++) {
    var e = es[i]; if (e.dead) continue;
    var d = dist2(p.x, p.y, e.x, e.y);
    if (d < bd) { bd = d; best = e; }
  }
  if (best) { p.facing = Math.atan2(best.y - p.y, best.x - p.x); return best; }
  return null;
}

function updatePlayer(dt) {
  var p = battle.player, es = battle.enemies;
  function tick(v) { return v > 0 ? v - dt : 0; }
  p.iframe = tick(p.iframe); p.hurtT = tick(p.hurtT); p.attackCd = tick(p.attackCd);
  p.dodgeCd = tick(p.dodgeCd); p.skill1Cd = tick(p.skill1Cd); p.skill2Cd = tick(p.skill2Cd);
  p.spinT = tick(p.spinT); p.shieldT = tick(p.shieldT);
  if (p.chainT > 0) { p.chainT -= dt; if (p.chainT <= 0) { p.chainStep = -1; p.chain = 0; } }
  if (p.dead) return;
  var hm = heroInfo().mods;
  var iv = inputVec(), st = battle.stats, speed = 214 * (p.musouT > 0 ? 1.16 : 1) * hm.speed;
  if (battle.ctf && battle.ctf.playerHasAway) speed *= 0.86;
  if (hm.regen && p.hp > 0 && p.hp < p.maxHp && p.hurtT <= 0) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * hm.regen * dt);

  if (p.musouT > 0) {
    p.musouT -= dt;
    p.musouPulse -= dt;
    if (p.musouPulse <= 0) { p.musouPulse = 0.33; musouPulse(); }
    if (Math.random() < dt * 19) spawnSpark(p.x + rnd(-34, 34), p.y + rnd(-36, 18), pick(['#ffd76a', '#ff8a2a', '#fff1c0']), 1, -40);
    if (p.musouT <= 0) { p.musouT = 0; p.musou = 0; toastMaybe('Mayham over. Shake it off.'); }
  }

  if (p.dashT > 0) {
    p.dashT -= dt;
    var ds = 760 * dt;
    p.x = clamp(p.x + p.dashDx * ds, WORLD_PAD, WORLD_W - WORLD_PAD);
    p.y = clamp(p.y + p.dashDy * ds, WORLD_PAD, WORLD_H - WORLD_PAD);
    p.facing = Math.atan2(p.dashDy, p.dashDx);
    if (Math.random() < dt * 50) { spawnDust(p.x, p.y + 10, '#d7b98a'); }
    battle.particles.push({ x: p.x, y: p.y - 24, vx: 0, vy: 0, life: 0.16, max: 0.16, r: 18, color: '#ffcf5c', kind: 'after' });
  } else if (p.slamT > 0) {
    p.slamT -= dt;
    var tt = 1 - Math.max(0, p.slamT) / p.slamDur;
    p.x = lerp(p.slamSx, p.slamX, tt); p.y = lerp(p.slamSy, p.slamY, tt);
    if (p.slamT <= 0) { p.x = p.slamX; p.y = p.slamY; }
  } else if (iv.len > 0.12) {
    p.moving = true;
    p.x = clamp(p.x + iv.x * speed * dt, WORLD_PAD, WORLD_W - WORLD_PAD);
    p.y = clamp(p.y + iv.y * speed * dt, WORLD_PAD, WORLD_H - WORLD_PAD);
    p.facing = Math.atan2(iv.y, iv.x);
    p.walkT += dt;
    p.dustT -= dt;
    if (p.dustT <= 0) { p.dustT = 0.16; spawnDust(p.x - iv.x * 12 + rnd(-5, 5), p.y + 10 + rnd(-2, 2), '#cbb58f'); }
    if (p.musouT > 0) p.attackCd = Math.min(p.attackCd, 0.08);
  } else {
    p.moving = false;
  }
  if (p.hurtT > 0) { /* knockback feel handled in hurtPlayer */ }

  /* basic attack (hold) */
  if ((touchAtk || mouseAtk || keys['KeyJ'] || keys['Space']) && p.attackCd <= 0 && p.slamT <= 0 && p.musouT <= 0 && p.dashT <= 0) {
    doBasicAttack();
  }
}

function toastMaybe(msg) { $('toast').textContent = msg; $('toast').className = 'on'; clearTimeout(toastTimer); toastTimer = setTimeout(function () { $('toast').classList.remove('on'); }, 1500); }

function gainMusou(v) {
  var p = battle.player;
  if (p.musouT > 0) return;
  var was = p.musou;
  p.musou = clamp(p.musou + v, 0, 100);
  if (was < 100 && p.musou >= 100) {
    Sound.play('ready');
    showToast((heroInfo().musouWord || 'MAYHAM') + ' READY — HIT THE FLAME!', 'good');
    battle.rings.push({ x: p.x, y: p.y, r: 70, life: 0.5, max: 0.5, color: '#ffd76a', type: 'capture' });
  }
}

function doBasicAttack() {
  var p = battle.player, st = battle.stats, es = battle.enemies, i;
  var hm = heroInfo().mods;
  if (hm.ranged) { doRangedAttack(hm); return; }
  var tgt = autoFace(185);
  if (!tgt) {
    var iv = inputVec();
    if (iv.len > 0.2) p.facing = Math.atan2(iv.y, iv.x);
  }
  if (p.chainT <= 0) { p.chainStep = -1; p.chain = 0; }
  p.chainStep++;
  var maxStep = battleLevel() >= 2 ? 3 : 2;
  if (p.chainStep > maxStep) p.chainStep = 0;
  var step = p.chainStep, isFin = (maxStep === 3 && step === 3);
  var mult = isFin ? 1.75 : [0.86, 0.96, 1.1][step];
  var range = (isFin ? 116 : 95) + st.reach * (isFin ? 1 : 0.6) + (isFin ? 12 : 0);
  var half = isFin ? Math.PI : 1.02;
  p.chainT = 0.95;
  p.attackCd = (isFin ? 0.4 : 0.265) * (hm.atkCd || 1);
  if (isFin) p.spinT = 0.32;
  battle.slashes.push({ x: p.x, y: p.y, ang: p.facing, range: range, half: half, life: isFin ? 0.26 : 0.17, max: isFin ? 0.26 : 0.17, step: isFin ? 3 : step, dir: (p.chain % 2 ? 1 : -1) });
  p.chain++;
  var hitAny = 0;
  for (i = 0; i < es.length; i++) {
    var e = es[i]; if (e.dead) continue;
    var dx = e.x - p.x, dy = e.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > range + e.r) continue;
    if (!isFin) {
      var ang = Math.atan2(dy, dx);
      if (Math.abs(angDiff(ang, p.facing)) > half + (e.r / Math.max(40, d)) + 0.12) continue;
    }
    hurtEnemy(e, st.atk * mult * (isFin ? st.skillMul : 1), { heavy: isFin, kb: isFin ? 360 : 150, src: 'basic', stun: isFin ? 0.25 : 0 });
    hitAny++;
  }
  if (isFin) { Sound.play('heavy'); shakeCam(5, 0.16); spawnDust(p.x, p.y + 8, '#d7b98a', 3); }
  else Sound.play('swing');
  if (hitAny && Math.random() < 0.75) Sound.play('hit');
}

function doRangedAttack(hm) {
  var p = battle.player, st = battle.stats;
  var tgt = autoFace(560);
  if (!tgt) {
    var iv = inputVec();
    if (iv.len > 0.2) p.facing = Math.atan2(iv.y, iv.x);
  }
  if (p.chainT <= 0) { p.chainStep = -1; p.chain = 0; }
  p.chainStep++;
  var maxStep = battleLevel() >= 2 ? 3 : 2;
  if (p.chainStep > maxStep) p.chainStep = 0;
  var step = p.chainStep, isFin = (maxStep === 3 && step === 3);
  var mult = isFin ? 1.75 : [0.86, 0.96, 1.1][step];
  var ang = p.facing;
  var sx = p.x + Math.cos(ang) * 24, sy = p.y - 34 + Math.sin(ang) * 24;
  var speed = isFin ? 1010 : 940;
  battle.projectiles.push({
    x: sx, y: sy, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
    r: isFin ? 8 : 6, dmg: st.atk * mult * (isFin ? st.skillMul : 1), life: isFin ? 0.72 : 0.62, max: 0.62,
    color: isFin ? '#fff0b0' : '#ffd76a', ang: ang, spin: 0, dead: false, friendly: true,
    pierce: isFin ? 3 : 1, hits: [], heavy: isFin, kb: isFin ? 360 : 150, stun: isFin ? 0.25 : 0
  });
  battle.slashes.push({ x: p.x, y: p.y, ang: ang, range: 58, half: 0.14, life: 0.1, max: 0.1, step: 9, dir: 1 });
  p.chainT = 0.95;
  p.attackCd = (isFin ? 0.44 : 0.29) * (hm.atkCd || 1);
  spawnSpark(sx, sy, '#ffe08a', isFin ? 4 : 2, -20);
  if (isFin) { Sound.play('heavy'); shakeCam(4, 0.12); } else Sound.play('swing');
}

function tryDodge() {
  var p = battle.player;
  if (!battle || !battle.active || battle.paused || battle.over || p.dead || p.dodgeCd > 0 || p.slamT > 0) return;
  var iv = inputVec(), dx = iv.x, dy = iv.y;
  if (iv.len < 0.15) { dx = Math.cos(p.facing); dy = Math.sin(p.facing); }
  var len = Math.sqrt(dx * dx + dy * dy) || 1; dx /= len; dy /= len;
  p.dodgeCd = 1.25; p.dashT = 0.2; p.dashDx = dx; p.dashDy = dy; p.iframe = Math.max(p.iframe, 0.36);
  p.attackCd = Math.max(p.attackCd, 0.1);
  Sound.play('dodge');
  spawnDust(p.x, p.y + 8, '#e9d3aa', 4);
}

function trySkill1() {
  if (!battle || !battle.active || battle.paused || battle.over) return;
  var p = battle.player, st = battle.stats, es = battle.enemies, hero = heroInfo(), hm = hero.mods;
  if (p.dead || p.skill1Cd > 0 || p.slamT > 0 || p.musouT > 0) return;
  autoFace(235);
  p.skill1Cd = 7 * (battleLevel() >= 11 ? 0.8 : 1) * hm.skillCd;
  p.spinT = 0.42; p.attackCd = Math.max(p.attackCd, 0.34); p.chainT = 0; p.chainStep = -1;
  var radius = hm.ranged ? 300 * hm.spinR : (134 + (st.reach > 0 ? 6 : 0)) * hm.spinR;
  battle.slashes.push({ x: p.x, y: p.y, ang: p.facing, range: radius, half: Math.PI, life: 0.36, max: 0.36, step: 9, dir: 1 });
  battle.rings.push({ x: p.x, y: p.y, r: radius, life: 0.38, max: 0.38, color: '#ffd76a', type: 'spin' });
  var any = 0, dmg = st.atk * 1.65 * st.skillMul * hm.spinDmg;
  for (var i = 0; i < es.length; i++) {
    var e = es[i]; if (e.dead) continue;
    if (dist2(p.x, p.y, e.x, e.y) < (radius + e.r) * (radius + e.r)) {
      hurtEnemy(e, dmg, { heavy: true, kb: 430, src: 'skill', stun: 0.55 }); any++;
    }
  }
  if (hm.healOnQ) {
    var healQ = Math.round(p.maxHp * hm.healOnQ);
    p.hp = Math.min(p.maxHp, p.hp + healQ);
    floater(p.x, p.y - 82, '+' + healQ + ' PATCHED UP', '#9ff0b5', 1.1, true);
  }
  if (hm.musouOnQ) gainMusou(hm.musouOnQ * st.musouGain);
  if (hm.shieldOnQ) { p.shieldT = Math.max(p.shieldT, hm.shieldOnQ); showToast('TAILGATE SHIELD UP', 'good'); }
  floater(p.x, p.y + 18, hero.q.toUpperCase() + '!', '#ffe08a', 0.75, true);
  Sound.play('skill');
  if (any) Sound.play('heavy');
  shakeCam(7, 0.2);
}

function trySkill2() {
  if (!battle || !battle.active || battle.paused || battle.over) return;
  var p = battle.player, st = battle.stats, hero = heroInfo(), hm = hero.mods;
  if (p.dead || p.slamT > 0 || p.musouT > 0) return;
  if (battleLevel() < 3) { showToast(hero.e.toUpperCase() + ' UNLOCKS AT LV 3', 'red'); Sound.play('ui'); return; }
  if (p.skill2Cd > 0) return;
  var tgt = autoFace(hm.ranged ? 520 : 250);
  var tx, ty;
  if (tgt) { tx = clamp(tgt.x, WORLD_PAD, WORLD_W - WORLD_PAD); ty = clamp(tgt.y, WORLD_PAD, WORLD_H - WORLD_PAD); }
  else {
    var iv = inputVec();
    if (iv.len > 0.2) p.facing = Math.atan2(iv.y, iv.x);
    tx = p.x + Math.cos(p.facing) * 112; ty = p.y + Math.sin(p.facing) * 112;
  }
  var dx = tx - p.x, dy = ty - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, maxD = hm.ranged ? 480 : 175;
  if (d > maxD) { tx = p.x + dx / d * maxD; ty = p.y + dy / d * maxD; }
  tx = clamp(tx, WORLD_PAD, WORLD_W - WORLD_PAD); ty = clamp(ty, WORLD_PAD, WORLD_H - WORLD_PAD);
  p.facing = Math.atan2(ty - p.y, tx - p.x);
  p.skill2Cd = 11 * (battleLevel() >= 11 ? 0.8 : 1) * hm.skillCd; p.chainT = 0; p.chainStep = -1;
  if (hm.ranged) {
    battle.queued.push({ type: 'slam', x: tx, y: ty, r: 150, t: 0.3, dur: 0.3, dmg: st.atk * 2.3 * st.skillMul * hm.slamDmg, stun: 1.25 });
    battle.rings.push({ x: tx, y: ty, r: 150, life: 0.3, max: 0.3, color: '#ffd76a', type: 'capture' });
  } else {
    p.slamSx = p.x; p.slamSy = p.y; p.slamX = tx; p.slamY = ty; p.slamDur = 0.24; p.slamT = 0.24;
    battle.queued.push({ type: 'slam', x: tx, y: ty, r: 130, t: 0.24, dur: 0.24, dmg: st.atk * 2.3 * st.skillMul * hm.slamDmg, stun: 1.25 });
  }
  if (hm.healOnE) {
    var healE = Math.round(p.maxHp * hm.healOnE);
    p.hp = Math.min(p.maxHp, p.hp + healE);
    floater(p.x, p.y - 82, '+' + healE + ' PATCHED UP', '#9ff0b5', 1.1, true);
  }
  Sound.play('skill');
}

function tryMusou() {
  if (!battle || !battle.active || battle.paused || battle.over) return;
  var p = battle.player;
  if (p.dead || p.musouT > 0) return;
  var mw = (heroInfo().musouWord || 'MAYHAM');
  if (p.musou < 100) { showToast(mw + ' GAUGE IS NOT FULL', 'red'); Sound.play('ui'); return; }
  var dur = 6 + (battleLevel() >= 9 ? 2 : 0);
  p.musouDur = dur; p.musouT = dur; p.musouPulse = 0.02; p.iframe = Math.max(p.iframe, 0.7);
  p.chainT = 0; p.chainStep = -1; p.attackCd = Math.max(p.attackCd, 0.1);
  if (battleLevel() >= 9) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.10);
  battle.rings.push({ x: p.x, y: p.y, r: 160, life: 0.55, max: 0.55, color: '#ffd76a', type: 'musou' });
  var mw2 = (heroInfo().musouWord || 'MAYHAM');
  showBanner(mw2 + ' MODE', pick(['RAISE SOME ' + mw2, 'NO RABBITS LEFT', 'WRECKING CREW']), 'Move through them. Your weapon does the rest.', 1500, false);
  Sound.play('musou'); shakeCam(9, 0.32);
}

function musouPulse() {
  var p = battle.player, st = battle.stats, es = battle.enemies;
  var rad = 140 + st.reach;
  battle.rings.push({ x: p.x, y: p.y, r: rad, life: 0.32, max: 0.32, color: '#ffb347', type: 'musou' });
  battle.slashes.push({ x: p.x, y: p.y, ang: p.facing + rnd(-0.5, 0.5), range: rad, half: Math.PI, life: 0.3, max: 0.3, step: 9, dir: (Math.floor(battle.time * 5) % 2 ? 1 : -1) });
  var any = 0, dmg = st.atk * 1.06 * st.skillMul;
  for (var i = 0; i < es.length; i++) {
    var e = es[i]; if (e.dead) continue;
    if (dist2(p.x, p.y, e.x, e.y) < (rad + e.r) * (rad + e.r)) {
      hurtEnemy(e, dmg, { heavy: Math.random() < 0.3, kb: 250, src: 'musou', stun: 0.18 }); any++;
    }
  }
  Sound.play('swing');
  if (any) shakeCam(4, 0.1);
}

function hurtEnemy(e, dmg, opts) {
  if (!battle || !e || e.dead || battle.over) return 0;
  if (e.invulnT > 0) return 0;
  opts = opts || {};
  var p = battle.player, st = battle.stats;
  var crit = Math.random() < st.crit;
  if ((e.kind === 'captain' || e.kind === 'boss') && battleLevel() >= 7) dmg *= 1.2;
  if ((e.kind === 'captain' || e.kind === 'boss') && e.stunT > 0) dmg *= 1.15;
  if (crit) dmg *= 1.6;
  dmg = Math.max(1, dmg);
  e.hp -= dmg; e.hitT = 0.1; e.hitFlash = 0.12;
  battle.combo++; battle.comboTimer = 2.8;
  if (battle.combo > battle.maxCombo) battle.maxCombo = battle.combo;
  gainMusou((opts.heavy ? 3.2 : 1.55) * st.musouGain * (e.kind === 'boss' ? 1.6 : 1));
  var dx = e.x - p.x, dy = e.y - p.y, len = Math.sqrt(dx * dx + dy * dy) || 1;
  var kb = opts.kb || 140;
  if (e.superArmor) kb *= (opts.heavy ? 0.38 : 0.12);
  e.kbx += dx / len * kb; e.kby += dy / len * kb;
  if (opts.stun && e.kind !== 'boss') {
    e.stunT = Math.max(e.stunT, opts.stun * (e.kind === 'captain' ? 0.55 : 1));
    if (e.kind === 'captain' && (e.state === 'windup' || e.state === 'special')) { e.state = 'chase'; e.spName = null; e.t = 0; }
  }
  floater(e.x + rnd(-9, 9), e.y - (e.h * 0.62), fmt(dmg) + (crit ? '!' : ''), crit ? '#fff3a0' : (opts.heavy ? '#ffcf5c' : '#fff1d6'), crit ? 1.18 : 0.9, false, crit);
  spawnSpark(e.x, e.y - e.h * 0.45, crit ? '#ffe08a' : '#ffb347', crit ? 5 : 2);
  if (e.hp <= 0) killEnemy(e, opts);
  else if (e.kind === 'boss') bossPhaseCheck(e);
  return dmg;
}

function killEnemy(e, opts) {
  if (e.dead) return;
  e.dead = true;
  battle.kos++; battle.phaseKos++;
  var p = battle.player, st = battle.stats;
  var x = e.x, y = e.y - e.h * 0.45;
  for (var i = 0; i < 7; i++) spawnSpark(x + rnd(-10, 10), y + rnd(-12, 12), pick(['#ffd76a', '#ff8a2a', '#fff0c0', '#e8432e']), 1);
  if (e.kind === 'grunt' || e.kind === 'runner' || e.kind === 'slinger') {
    if (Math.random() < 0.62) { battle.scrapEarned += 1; floater(x, y - 20, '+1', '#ffd76a', 0.62, false, false, true); }
    if (Math.random() < 0.5) Sound.play('kill');
  } else if (e.kind === 'brute') {
    battle.scrapEarned += 3;
    floater(x, y - 26, '+3 scrap', '#ffd76a', 0.85, false, false, true);
    Sound.play('kill');
  } else if (e.kind === 'captain') {
    battle.scrapEarned += 25; battle.steelEarned += 1;
    floater(x, y - 34, '+25 scrap  +1 steel', '#ffe08a', 1.5, true);
    showBanner('OFFICER DEFEATED', e.name, e.title, 1700, false);
    radio(heroInfo().id, pick(['Stay down.', 'Tell Bunny Man I\'m coming.', 'That\'s one less rabbit.']));
    Sound.play('officer'); shakeCam(8, 0.25);
    for (var c = 0; c < 5; c++) spawnSpark(x + rnd(-34, 34), y + rnd(-22, 22), '#ffd76a', 2);
  } else if (e.kind === 'boss') {
    battle.scrapEarned += 100; battle.steelEarned += 3;
    floater(x, y - 50, '+100 scrap  +3 steel', '#ffe08a', 1.9, true);
    showBanner('BUNNY MAN DEFEATED', 'JUDGEMENT DAY IS WON', 'Drag him to Leon\'s garage.', 2200, false);
    radio('bunny', pick(['Okay! Okay! You got me!', 'Dude. My ears are ringing. Literally.']));
    Sound.play('officer'); shakeCam(14, 0.5);
    battle.rings.push({ x: x, y: y, r: 60, life: 0.8, max: 0.8, color: '#ffd76a', type: 'musou' });
    for (var b = 0; b < 12; b++) spawnSpark(x + rnd(-44, 44), y + rnd(-30, 30), '#ffd76a', 2);
  }
  /* small heal + musou on officer kill */
  if (e.kind === 'captain' || e.kind === 'boss') {
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * (e.kind === 'boss' ? 0.12 : 0.06));
    if (p.musouT <= 0) gainMusou(12);
  }
}

function hurtPlayer(amount, sx, sy, opts) {
  if (!battle || battle.over || !battle.active) return;
  var p = battle.player, st = battle.stats;
  if (p.dead) return;
  opts = opts || {};
  if (p.iframe > 0) {
    if (opts.dodgeMsg) floater(p.x, p.y - 66, 'DODGE', '#b7f3ff', 0.65, true);
    return;
  }
  var dmg = amount * (1 - st.def);
  if (p.shieldT > 0) dmg *= 0.35;
  if (p.musouT > 0) dmg *= 0.6;
  dmg = Math.max(1, Math.round(dmg));
  p.hp -= dmg; p.iframe = 0.52; p.hurtT = 0.26;
  battle.damageTaken += dmg;
  battle.combo = 0; battle.comboTimer = 0;
  var dx = p.x - sx, dy = p.y - sy, l = Math.sqrt(dx * dx + dy * dy) || 1;
  p.x = clamp(p.x + dx / l * 28, WORLD_PAD, WORLD_W - WORLD_PAD);
  p.y = clamp(p.y + dy / l * 28, WORLD_PAD, WORLD_H - WORLD_PAD);
  var hf = $('hitFlash'); hf.classList.add('on'); setTimeout(function () { hf.classList.remove('on'); }, 130);
  shakeCam(7, 0.2);
  if (dmg > 0) {
    Sound.play('hurt');
    floater(p.x, p.y - 68, '-' + dmg, '#ff8068', 1.05, true, false, false, true);
    spawnSpark(p.x, p.y - 34, '#ff6a4a', 6);
    gainMusou(1.6);
  }
  if (p.hp <= 0) playerDown();
}

function updateQueued(dt) {
  var q = battle.queued, p = battle.player, st = battle.stats, es = battle.enemies;
  for (var i = 0; i < q.length; i++) {
    var it = q[i]; if (it.done) continue;
    it.t -= dt;
    if (it.t > 0) continue;
    it.done = true;
    if (it.type === 'slam') {
      var any = 0;
      for (var j = 0; j < es.length; j++) {
        var e = es[j]; if (e.dead) continue;
        if (dist2(it.x, it.y, e.x, e.y) < (it.r + e.r) * (it.r + e.r)) {
          hurtEnemy(e, it.dmg, { heavy: true, kb: 520, src: 'skill', stun: it.stun }); any++;
        }
      }
      battle.rings.push({ x: it.x, y: it.y, r: it.r, life: 0.46, max: 0.46, color: '#ffcf5c', type: 'slam' });
      battle.rings.push({ x: it.x, y: it.y, r: it.r * 0.6, life: 0.3, max: 0.3, color: '#fff0c0', type: 'slam' });
      for (var k = 0; k < 12; k++) { var a = Math.random() * TAU; spawnDust(it.x + Math.cos(a) * rnd(20, 90), it.y + Math.sin(a) * rnd(20, 70), '#d7b98a', 1); }
      for (var s = 0; s < 8; s++) spawnSpark(it.x + rnd(-40, 40), it.y + rnd(-24, 24), '#ffe08a', 2, -90);
      floater(it.x, it.y - 40, heroInfo().e.toUpperCase() + '!', '#ffe08a', 0.95, true);
      if (any) shakeCam(11, 0.3);
      Sound.play('slam');
    } else if (it.type === 'bolt') {
      var tgt = it.target;
      if (tgt && !tgt.dead) {
        hurtEnemy(tgt, it.dmg, { heavy: false, kb: 190, src: 'ally' });
        battle.rings.push({ x: tgt.x, y: tgt.y - tgt.h * 0.3, r: 24, life: 0.24, max: 0.24, color: '#b7f3ff', type: 'bolt' });
      }
      spawnSpark(it.x, it.y - 24, '#b7f3ff', 4);
      Sound.play('hit');
    } else if (it.type === 'crate') {
      p.x = p.x; /* crate lands on Marcus wherever he is when it hits */
      var heal = Math.round(p.maxHp * 0.22);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      if (p.musouT <= 0) gainMusou(35 * st.musouGain);
      battle.rings.push({ x: p.x, y: p.y, r: 58, life: 0.55, max: 0.55, color: '#9ff0b5', type: 'capture' });
      floater(p.x, p.y - 82, '+' + heal + ' · ALI\'S CRATE', '#9ff0b5', 1.35, true);
      Sound.play('drop');
      for (var c = 0; c < 6; c++) spawnSpark(p.x + rnd(-24, 24), p.y - rnd(6, 44), '#ffd76a', 1, -50);
    }
  }
  if (q.length > 30) { var w = 0; for (var m = 0; m < q.length; m++) if (!q[m].done) q[w++] = q[m]; q.length = w; }
}

/* ============================================================
   ENEMY AI, OFFICER SPECIALS, PROJECTILES & FX
   ============================================================ */
function startSpecial(e) {
  var p = battle.player, sp;
  if (e.kind === 'boss') {
    var pool = e.bossPhase === 1 ? ['slam', 'sweep'] : (e.bossPhase === 2 ? ['slam', 'sweep', 'volley'] : ['sweep', 'volley', 'slam', 'slam']);
    sp = pick(pool);
  } else sp = e.special || 'slam';
  e.specialKind = sp; e.state = 'special'; e.aimAng = e.ang; e.invulnT = 0;
  if (sp === 'slam') {
    e.tx = clamp(p.x, WORLD_PAD, WORLD_W - WORLD_PAD); e.ty = clamp(p.y, WORLD_PAD, WORLD_H - WORLD_PAD);
    e.spR = e.kind === 'boss' ? (112 + (e.bossPhase - 1) * 14) : 98;
    e.spDur = e.t = e.kind === 'boss' ? (e.bossPhase === 3 ? 0.82 : 0.92) : 1.0;
    e.spName = 'SLAM';
  } else if (sp === 'sweep') {
    e.spR = e.kind === 'boss' ? (156 + (e.bossPhase - 1) * 20) : 140;
    e.spDur = e.t = e.kind === 'boss' ? (e.bossPhase === 3 ? 0.72 : 0.82) : 0.9;
    e.spName = 'SWEEP';
  } else {
    e.spCount = e.kind === 'boss' ? (e.bossPhase >= 3 ? 9 : 7) : 3;
    e.spDur = e.t = e.kind === 'boss' ? 0.8 : 0.85;
    e.spName = 'VOLLEY';
  }
}

function executeSpecial(e) {
  var p = battle.player, sp = e.specialKind, k;
  if (sp === 'slam') {
    var hit = dist(p.x, p.y, e.tx, e.ty) < e.spR + 6;
    battle.rings.push({ x: e.tx, y: e.ty, r: e.spR, life: 0.5, max: 0.5, color: '#ff5a3a', type: 'slam' });
    battle.rings.push({ x: e.tx, y: e.ty, r: e.spR * 0.55, life: 0.32, max: 0.32, color: '#ffd2a0', type: 'slam' });
    for (k = 0; k < 8; k++) { var a = Math.random() * TAU; spawnDust(e.tx + Math.cos(a) * rnd(20, e.spR * 0.8), e.ty + Math.sin(a) * rnd(20, e.spR * 0.7), '#d7b98a', 1); }
    shakeCam(e.kind === 'boss' ? 12 : 8, 0.3);
    Sound.play(e.kind === 'boss' ? 'boom' : 'slam');
    if (hit && !p.dead) hurtPlayer(e.dmg * (e.kind === 'boss' ? 1.22 : 1.32), e.tx, e.ty, { dodgeMsg: p.dashT > 0 });
  } else if (sp === 'sweep') {
    battle.rings.push({ x: e.x, y: e.y, r: e.spR, life: 0.46, max: 0.46, color: '#ff5a3a', type: 'slam' });
    battle.slashes.push({ x: e.x, y: e.y, ang: e.aimAng, range: e.spR, half: Math.PI, life: 0.34, max: 0.34, step: -1, dir: 1, enemy: true });
    shakeCam(e.kind === 'boss' ? 10 : 6, 0.22);
    Sound.play('heavy');
    if (!p.dead && dist(p.x, p.y, e.x, e.y) < e.spR + p.r * 0.4) hurtPlayer(e.dmg * (e.kind === 'boss' ? 1.08 : 1.22), e.x, e.y, { dodgeMsg: p.dashT > 0 });
  } else {
    var count = e.spCount || 3, spread = e.kind === 'boss' ? 0.62 : 0.28, base = e.aimAng;
    for (k = 0; k < count; k++) {
      var off = count === 1 ? 0 : (-spread + k * (spread * 2 / (count - 1)));
      spawnProjectile(e, base + off, e.dmg * 0.8, e.kind === 'boss' ? 270 : 315, e.kind === 'boss');
    }
    Sound.play(e.kind === 'boss' ? 'skill' : 'swing');
  }
  e.state = 'recover';
  e.t = e.kind === 'boss' ? (e.bossPhase === 3 ? 0.55 : 0.72) : 0.82;
  e.specialT = e.kind === 'boss' ? (e.bossPhase === 1 ? 4.1 : (e.bossPhase === 2 ? 3.4 : 2.7)) : rnd(4.2, 5.8);
  e.spName = null;
}

function spawnProjectile(e, ang, dmg, speed, boss) {
  battle.projectiles.push({
    x: e.x + Math.cos(ang) * (e.r + 6), y: e.y + Math.sin(ang) * (e.r + 6) - 12,
    vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: boss ? 11 : 9, dmg: dmg,
    life: 2.5, max: 2.5, color: boss ? '#ffb13d' : '#ff7a4a', ang: ang, spin: rnd(0, TAU), dead: false
  });
}

function bossSummonAdds(boss, n, pool) {
  var base = Math.random() * TAU;
  for (var i = 0; i < n; i++) {
    if (aliveCount() >= 56) break;
    var ang = base + i / n * TAU + rnd(-0.25, 0.25), rr = rnd(105, 170);
    spawnAt(pick(pool), boss.x + Math.cos(ang) * rr, boss.y + Math.sin(ang) * rr);
  }
}

function bossPhaseCheck(boss) {
  var f = boss.hp / boss.maxHp, want = f <= 0.33 ? 3 : (f <= 0.66 ? 2 : 1);
  if (want <= boss.bossPhase) return;
  boss.bossPhase = want; boss.invulnT = 0.95; boss.state = 'chase'; boss.t = 0; boss.spName = null;
  boss.kbx = 0; boss.kby = 0; boss.atkT = 0.7; boss.specialT = 1.1; boss.stunT = 0;
  battle.rings.push({ x: boss.x, y: boss.y, r: 190, life: 0.65, max: 0.65, color: '#ff5a3a', type: 'slam' });
  shakeCam(12, 0.4); Sound.play('boom');
  showBanner('BUNNY MAN', want === 2 ? 'THE GLOVES COME OFF' : 'SILLY RABBIT, SILLY RABBIT', want === 2 ? 'Phase 2 · He is done playing.' : 'Phase 3 · Last stand.', 2000, true);
  radio('bunny', want === 2 ? 'Dude! You\'re messing up my overalls!' : pick(['ALRIGHT! NO MORE MISTER NICE RABBIT!', 'I\'m telling Leon!', 'Silly rabbit, this is my house!']));
  for (var k = 0; k < 10; k++) spawnSpark(boss.x + rnd(-46, 46), boss.y - rnd(10, 70), '#ffb13d', 1, -70);
  bossSummonAdds(boss, 4, want === 2 ? ['runner', 'grunt', 'grunt'] : ['runner', 'brute', 'grunt']);
}

function updateEnemies(dt) {
  var es = battle.enemies, p = battle.player, i, j, e;
  for (i = 0; i < es.length; i++) {
    e = es[i]; if (e.dead) continue;
    if (e.hitT > 0) e.hitT -= dt;
    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.invulnT > 0) e.invulnT -= dt;
    if (e.stunT > 0) e.stunT -= dt;
    if (e.kbx || e.kby) {
      e.x = clamp(e.x + e.kbx * dt, WORLD_PAD, WORLD_W - WORLD_PAD);
      e.y = clamp(e.y + e.kby * dt, WORLD_PAD, WORLD_H - WORLD_PAD);
      var kd = Math.exp(-7.5 * dt); e.kbx *= kd; e.kby *= kd;
    }
  }
  if (battle.over) return;
  for (i = 0; i < es.length; i++) {
    e = es[i]; if (e.dead) continue;
    var dx = p.x - e.x, dy = p.y - e.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ang = Math.atan2(dy, dx);
    e.face = dx < 0 ? -1 : 1; e.dist = d; e.ang = ang; e.walk = 0;
    if (p.dead || e.invulnT > 0) continue;
    if (e.stunT > 0) { e.state = 'chase'; e.spName = null; continue; }
    if (e.flagRunner) { moveFlagRunner(e, dt); continue; }
    if (e.atkT > 0) e.atkT -= dt;
    if (e.specialT > 0) e.specialT -= dt;
    var ux = dx / d, uy = dy / d;

    if (e.state === 'chase') {
      if (e.kind === 'boss') {
        e.summonT -= dt;
        if (e.summonT <= 0) {
          e.summonT = e.bossPhase === 1 ? 13 : (e.bossPhase === 2 ? 10.5 : 8.5);
          bossSummonAdds(e, e.bossPhase === 1 ? 4 : 5, e.bossPhase === 1 ? ['grunt', 'grunt', 'runner'] : (e.bossPhase === 2 ? ['runner', 'slinger', 'grunt'] : ['runner', 'brute', 'slinger']));
          battle.rings.push({ x: e.x, y: e.y, r: 105, life: 0.42, max: 0.42, color: '#ff5a3a', type: 'spin' });
          radio('bunny', pick(['Get \'em, boys!', 'Fresh rabbits! Step right up!', 'Dude. Somebody stop this guy.']));
        }
      }
      var isOff = e.kind === 'captain' || e.kind === 'boss';
      if (e.kind === 'slinger') {
        e.walk = 1;
        if (d > e.reach + 20) { e.x = clamp(e.x + ux * e.speed * dt, WORLD_PAD, WORLD_W - WORLD_PAD); e.y = clamp(e.y + uy * e.speed * dt, WORLD_PAD, WORLD_H - WORLD_PAD); }
        else if (d < e.reach - 95) { e.x = clamp(e.x - ux * e.speed * 1.15 * dt, WORLD_PAD, WORLD_W - WORLD_PAD); e.y = clamp(e.y - uy * e.speed * 1.15 * dt, WORLD_PAD, WORLD_H - WORLD_PAD); }
        else { e.x = clamp(e.x - uy * e.speed * 0.4 * dt + ux * 20 * dt * Math.sin(e.bob), WORLD_PAD, WORLD_W - WORLD_PAD); e.y = clamp(e.y + ux * e.speed * 0.4 * dt, WORLD_PAD, WORLD_H - WORLD_PAD); }
        if (e.atkT <= 0 && d < e.reach + 100) {
          e.state = 'windup'; e.attackKind = 'shot'; e.t = e.windMax; e.aimAng = ang; e.spName = 'SLING';
        }
      } else {
        if (isOff && e.specialT <= 0 && d < 440) { startSpecial(e); continue; }
        var stopDist = e.reach + p.r - 12;
        if (d > stopDist) {
          e.walk = 1;
          var mvx = ux * e.speed * dt, mvy = uy * e.speed * dt;
          /* slight zigzag for runners so they are harder to line up */
          if (e.kind === 'runner') { mvx += -uy * Math.sin(e.bob * 0.7) * 26 * dt; mvy += ux * Math.sin(e.bob * 0.7) * 26 * dt; }
          e.x = clamp(e.x + mvx, WORLD_PAD, WORLD_W - WORLD_PAD); e.y = clamp(e.y + mvy, WORLD_PAD, WORLD_H - WORLD_PAD);
        } else if (e.atkT <= 0) {
          e.state = 'windup'; e.attackKind = 'melee'; e.windMax = e.kind === 'boss' ? 0.55 : (e.kind === 'captain' ? 0.62 : e.windMax);
          e.t = e.windMax; e.aimAng = ang; e.spName = isOff ? 'SWING' : null;
        }
      }
    } else if (e.state === 'windup') {
      e.t -= dt;
      if (e.t <= 0) {
        if (e.attackKind === 'shot') {
          spawnProjectile(e, e.aimAng, e.dmg * 0.9, e.kind === 'captain' ? 330 : 305, e.kind === 'captain');
          e.state = 'recover'; e.t = 0.44; e.atkT = e.kind === 'captain' ? rnd(1.5, 2.4) : rnd(1.3, 2.1); e.spName = null;
          Sound.play('swing');
        } else {
          var reach = e.reach + p.r + 6;
          battle.slashes.push({ x: e.x, y: e.y, ang: e.aimAng, range: reach, half: 0.95, life: 0.2, max: 0.2, step: -1, dir: 1, enemy: true });
          if (!p.dead && dist(p.x, p.y, e.x, e.y) < reach + 4 && Math.abs(angDiff(Math.atan2(p.y - e.y, p.x - e.x), e.aimAng)) < 1.2) {
            hurtPlayer(e.dmg, e.x, e.y, { dodgeMsg: p.dashT > 0 });
          }
          e.state = 'recover';
          e.t = (e.kind === 'captain' || e.kind === 'boss') ? 0.62 : (e.kind === 'runner' ? 0.36 : 0.52);
          e.atkT = (e.kind === 'captain' || e.kind === 'boss') ? rnd(0.85, 1.5) : rnd(0.9, 1.7);
          e.spName = null;
          Sound.play('swing');
        }
      }
    } else if (e.state === 'special') {
      e.t -= dt;
      if (e.t <= 0) executeSpecial(e);
    } else if (e.state === 'recover') {
      e.t -= dt;
      if (e.t <= 0) { e.state = 'chase'; e.spName = null; }
    }
  }
  /* push enemies out of the player's body */
  for (i = 0; i < es.length; i++) {
    e = es[i]; if (e.dead) continue;
    var pdx = e.x - p.x, pdy = e.y - p.y, pd = Math.sqrt(pdx * pdx + pdy * pdy) || 0.01, minP = e.r + p.r - 2;
    if (pd < minP) {
      var push = minP - pd;
      e.x = clamp(e.x + pdx / pd * push, WORLD_PAD, WORLD_W - WORLD_PAD);
      e.y = clamp(e.y + pdy / pd * push, WORLD_PAD, WORLD_H - WORLD_PAD);
    }
  }
  /* enemy vs enemy separation */
  for (i = 0; i < es.length; i++) {
    var a = es[i]; if (a.dead) continue;
    for (j = i + 1; j < es.length; j++) {
      var b = es[j]; if (b.dead) continue;
      var ddx = b.x - a.x, ddy = b.y - a.y, minD2 = (a.r + b.r) * 0.84;
      if (Math.abs(ddx) > minD2 || Math.abs(ddy) > minD2) continue;
      var dd2 = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dd2 >= minD2) continue;
      if (dd2 < 0.001) { ddx = Math.random() - 0.5; ddy = Math.random() - 0.5; dd2 = Math.sqrt(ddx * ddx + ddy * ddy) || 0.01; }
      var ov = minD2 - dd2, nx = ddx / dd2, ny = ddy / dd2;
      if (a.superArmor && !b.superArmor) { b.x += nx * ov * 0.85; b.y += ny * ov * 0.85; }
      else if (b.superArmor && !a.superArmor) { a.x -= nx * ov * 0.85; a.y -= ny * ov * 0.85; }
      else { a.x -= nx * ov * 0.42; a.y -= ny * ov * 0.42; b.x += nx * ov * 0.42; b.y += ny * ov * 0.42; }
      a.x = clamp(a.x, WORLD_PAD, WORLD_W - WORLD_PAD); a.y = clamp(a.y, WORLD_PAD, WORLD_H - WORLD_PAD);
      b.x = clamp(b.x, WORLD_PAD, WORLD_W - WORLD_PAD); b.y = clamp(b.y, WORLD_PAD, WORLD_H - WORLD_PAD);
    }
  }
}

function updateProjectiles(dt) {
  var prs = battle.projectiles, p = battle.player, es = battle.enemies;
  if (!prs.length) return;
  for (var i = 0; i < prs.length; i++) {
    var pr = prs[i]; if (pr.dead) continue;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt; pr.spin += dt * 9;
    if (pr.friendly) {
      for (var e = 0; e < es.length; e++) {
        var en = es[e]; if (en.dead) continue;
        if (pr.hits && pr.hits.indexOf(en) !== -1) continue;
        if (dist2(pr.x, pr.y, en.x, en.y - en.h * 0.42) < (pr.r + en.r + 10) * (pr.r + en.r + 10)) {
          hurtEnemy(en, pr.dmg, { heavy: pr.heavy, kb: pr.kb, src: 'basic', stun: pr.stun || 0 });
          if (pr.hits) pr.hits.push(en);
          spawnSpark(pr.x, pr.y, '#ffe08a', 3);
          Sound.play('hit');
          pr.pierce = (pr.pierce || 1) - 1;
          if (pr.pierce <= 0) { pr.dead = true; break; }
        }
      }
    } else {
      if (Math.random() < dt * 26) spawnSpark(pr.x, pr.y, pr.color, 1, 0);
      if (!p.dead && !battle.over && dist2(pr.x, pr.y, p.x, p.y) < (pr.r + p.r - 5) * (pr.r + p.r - 5)) {
        hurtPlayer(pr.dmg, pr.x - pr.vx * 0.08, pr.y - pr.vy * 0.08, { dodgeMsg: true });
        pr.dead = true;
      }
    }
    if (pr.life <= 0 || pr.x < 20 || pr.x > WORLD_W - 20 || pr.y < 20 || pr.y > WORLD_H - 20) pr.dead = true;
  }
  var w = 0; for (var j = 0; j < prs.length; j++) if (!prs[j].dead) prs[w++] = prs[j]; prs.length = w;
}

/* ---------------- FX helpers + update ---------------- */
function spawnSpark(x, y, color, n, vy) {
  if (!battle) return;
  n = n || 1;
  if (battle.particles.length > 170) return;
  for (var i = 0; i < n; i++) {
    var a = Math.random() * TAU, sp = rnd(50, 190);
    battle.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: (vy == null ? -Math.abs(Math.sin(a) * sp) - 30 : vy + rnd(-30, 20)), r: rnd(2, 4.6), color: color, life: rnd(0.22, 0.5), max: 0.5, kind: 'spark' });
  }
}
function spawnDust(x, y, color, n) {
  if (!battle) return;
  n = n || 1;
  if (battle.particles.length > 170) return;
  for (var i = 0; i < n; i++) {
    battle.particles.push({ x: x + rnd(-8, 8), y: y + rnd(-5, 5), vx: rnd(-22, 22), vy: rnd(-34, -8), r: rnd(7, 14), color: color || '#cbb58f', life: rnd(0.3, 0.55), max: 0.55, kind: 'dust' });
  }
}
function floater(x, y, text, color, life, big, isCrit, isScrap, isHurt) {
  if (!battle) return;
  if (battle.floaters.length > 48) battle.floaters.shift();
  battle.floaters.push({ x: x, y: y, text: text, color: color || '#fff1d6', life: life || 0.9, max: life || 0.9, big: !!big, crit: !!isCrit, scrap: !!isScrap, hurt: !!isHurt, vx: rnd(-10, 10), vy: -46, size: big ? 22 : (isCrit ? 26 : 19) });
}
function updateFx(dt) {
  var i, arr, w;
  arr = battle.particles;
  for (i = 0; i < arr.length; i++) {
    var pt = arr[i]; pt.life -= dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    if (pt.kind === 'spark') { pt.vy += 320 * dt; pt.vx *= Math.exp(-2 * dt); }
    else { pt.vx *= Math.exp(-3 * dt); pt.vy *= Math.exp(-2.5 * dt); }
  }
  w = 0; for (i = 0; i < arr.length; i++) if (arr[i].life > 0) arr[w++] = arr[i]; arr.length = w;
  arr = battle.floaters;
  for (i = 0; i < arr.length; i++) {
    var f = arr[i]; f.life -= dt; f.y += f.vy * dt; f.x += f.vx * dt; f.vy *= Math.exp(-2.2 * dt);
  }
  w = 0; for (i = 0; i < arr.length; i++) if (arr[i].life > 0) arr[w++] = arr[i]; arr.length = w;
  arr = battle.slashes;
  for (i = 0; i < arr.length; i++) arr[i].life -= dt;
  w = 0; for (i = 0; i < arr.length; i++) if (arr[i].life > 0) arr[w++] = arr[i]; arr.length = w;
  arr = battle.rings;
  for (i = 0; i < arr.length; i++) arr[i].life -= dt;
  w = 0; for (i = 0; i < arr.length; i++) if (arr[i].life > 0) arr[w++] = arr[i]; arr.length = w;
  camShake *= Math.exp(-9 * dt); if (camShake < 0.05) camShake = 0;
}

function playerDown() {
  if (!battle || battle.over) return;
  var p = battle.player;
  p.dead = true; p.hp = 0; p.musouT = 0;
  battle.over = true; battle.won = false; battle.endT = 1.3; battle.endShown = false;
  battle.combo = 0; clearInputs();
  showBanner('DOWN', heroInfo().name.toUpperCase() + ' IS DOWN', 'The rabbits got you. This time.', 1600, true);
  Sound.play('lose'); Sound.music('none'); shakeCam(9, 0.3);
}
function loseBattle(kicker, title, sub) {
  if (!battle || battle.over) return;
  battle.over = true; battle.won = false; battle.endT = 1.2; battle.endShown = false;
  battle.combo = 0; clearInputs();
  $('bossBar').classList.add('hidden'); $('combo').classList.remove('on'); $('lowHp').classList.remove('on');
  showBanner(kicker || 'DEFEAT', title || 'DEFEAT', sub || '', 1900, true);
  Sound.play('lose'); Sound.music('none'); shakeCam(9, 0.3);
}
function winBattle() {
  if (!battle || battle.over) return;
  battle.over = true; battle.won = true; battle.endT = 1.2; battle.endShown = false; battle.phase = 'done';
  var p = battle.player; p.iframe = 99; p.musouT = 0;
  clearInputs();
  $('bossBar').classList.add('hidden'); $('combo').classList.remove('on'); $('lowHp').classList.remove('on');
  showBanner('VICTORY', 'BATTLE CLEARED', battle.stage.title, 1750, false);
  Sound.play('win'); Sound.music('none'); shakeCam(6, 0.2);
}

/* ============================================================
   STAGE GROUND ART (pre-rendered per battle)
   ============================================================ */
var THEMES = {
  garage: { base: '#3d2b20', base2: '#2a1c15', path: '#75512f', pathEdge: '#4d311b', grass: '#4f4a2a', accent: '#ff8a2a', accent2: '#ffcf5c', dark: '#190f0a' },
  ponderosa: { base: '#30232b', base2: '#1d1520', path: '#6e4c48', pathEdge: '#432c30', grass: '#3c3a2b', accent: '#ff4f8b', accent2: '#6fdcff', dark: '#120c14' },
  pond: { base: '#203432', base2: '#122321', path: '#77633f', pathEdge: '#4a3c25', grass: '#31503f', accent: '#6fe3d2', accent2: '#ffd76a', dark: '#0b1616', water: '#1d5563', water2: '#2d7b86' },
  funzone: { base: '#201b34', base2: '#131024', path: '#56407f', pathEdge: '#34264f', grass: '#1f5a50', accent: '#ff5fd2', accent2: '#59f0c2', dark: '#0b0917' },
  stage: { base: '#28202c', base2: '#17131c', path: '#5f4b3c', pathEdge: '#392c25', grass: '#2d3c2c', accent: '#ffb13d', accent2: '#ff5e9c', dark: '#0e0b12' },
  woods: { base: '#19281b', base2: '#0f1b12', path: '#665233', pathEdge: '#3e301d', grass: '#2a4626', accent: '#f6d36a', accent2: '#8fdd6c', dark: '#08110a' },
  warren: { base: '#2f1d17', base2: '#1a100d', path: '#61412c', pathEdge: '#3a2519', grass: '#3c2b1e', accent: '#ff5a2e', accent2: '#ffcf5c', dark: '#120907' }
};

function hexA(hex, a) {
  var h = String(hex).replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  var n = parseInt(h, 16);
  if (isNaN(n)) return 'rgba(255,150,60,' + a + ')';
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}
function gRR(c, x, y, w, h, r, fill, stroke, lw) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
function gEll(c, x, y, rx, ry, fill, stroke, lw, rot) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
function gGlow(c, x, y, r, color, a) {
  var gr = c.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, hexA(color, a)); gr.addColorStop(0.55, hexA(color, a * 0.35)); gr.addColorStop(1, hexA(color, 0));
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function gText(c, txt, x, y, size, color, align, weight, font) {
  c.font = (weight || 800) + ' ' + size + 'px ' + (font || '"Barlow Condensed","Arial Narrow",sans-serif');
  c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(txt, x, y);
}
function gTrailer(c, x, y, w, h, rot, body, stripe, win, dark) {
  c.save(); c.translate(x, y); c.rotate(rot || 0);
  c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.ellipse(8, 12, w * 0.52, h * 0.5, 0, 0, TAU); c.fill();
  gRR(c, -w / 2, -h / 2, w, h, 10, body, '#140c08', 4);
  gRR(c, -w / 2 + 8, -h / 2 + 9, w - 16, h * 0.19, 4, stripe);
  var n = Math.max(2, Math.floor(w / 110));
  for (var i = 0; i < n; i++) {
    var wx = -w / 2 + 26 + i * ((w - 64) / n) + (w - 64) / n * 0.16, ww = (w - 64) / n * 0.58;
    gRR(c, wx, -h * 0.12, ww, h * 0.3, 4, win, '#140c08', 3);
    gGlow(c, wx + ww / 2, h * 0.03, ww * 1.3, win, 0.22);
  }
  gRR(c, w / 2 - 44, -h * 0.05, 24, h * 0.5, 3, dark || '#2a1c12', '#140c08', 3);
  gEll(c, -w * 0.26, h / 2 - 2, 17, 12, '#120c09', '#080504', 3); gEll(c, w * 0.26, h / 2 - 2, 17, 12, '#120c09', '#080504', 3);
  c.restore();
}
function gTree(c, x, y, r, tint, dark) {
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + r * 0.22, y + r * 0.55, r * 0.95, r * 0.55, 0, 0, TAU); c.fill();
  c.fillStyle = '#2a1c12'; c.fillRect(x - r * 0.12, y - r * 0.1, r * 0.24, r * 0.65);
  gEll(c, x - r * 0.32, y - r * 0.22, r * 0.62, r * 0.58, dark || '#16301c', '#0a140c', 3, -0.3);
  gEll(c, x + r * 0.32, y - r * 0.2, r * 0.64, r * 0.6, dark || '#16301c', '#0a140c', 3, 0.3);
  gEll(c, x, y - r * 0.55, r * 0.72, r * 0.68, tint || '#204027', '#0a140c', 3, 0);
  gEll(c, x - r * 0.18, y - r * 0.72, r * 0.38, r * 0.26, hexA('#8fd06a', 0.18), null, 0, -0.3);
}
function gTorch(c, x, y, color, scale) {
  scale = scale || 1;
  gGlow(c, x, y, 110 * scale, color || '#ff9a2e', 0.34);
  c.fillStyle = '#24140c'; c.fillRect(x - 4, y - 4, 8, 30 * scale);
  gEll(c, x, y - 12 * scale, 8 * scale, 14 * scale, color || '#ffb13d', null, 0);
  gEll(c, x, y - 8 * scale, 4.5 * scale, 8 * scale, '#fff0c0', null, 0);
}
function gBanner(c, x, y, color, h, w) {
  h = h || 70; w = w || 34;
  c.strokeStyle = '#2a1a10'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
  c.beginPath(); c.moveTo(x + 2, y - h + 6); c.lineTo(x + w, y - h + 6); c.lineTo(x + w - 8, y - h + 6 + (h - 14) / 2); c.lineTo(x + w, y - 12); c.lineTo(x + 2, y - 12); c.closePath();
  c.fillStyle = color; c.fill(); c.strokeStyle = '#1a0b06'; c.lineWidth = 3; c.stroke();
  /* rabbit ears sigil */
  c.fillStyle = 'rgba(255,240,210,.8)';
  c.beginPath(); c.ellipse(x + w * 0.42, y - h * 0.62, 4, 11, -0.2, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(x + w * 0.66, y - h * 0.62, 4, 11, 0.2, 0, TAU); c.fill();
  c.beginPath(); c.arc(x + w * 0.54, y - h * 0.42, 8, 0, TAU); c.fill();
}
function distToSeg(px, py, ax, ay, bx, by) {
  var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
  var t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

function buildGround(stage) {
  var s = 0.7, cv = document.createElement('canvas');
  cv.width = Math.round(WORLD_W * s); cv.height = Math.round(WORLD_H * s);
  var c = cv.getContext('2d'); c.scale(s, s);
  var th = THEMES[stage.theme] || THEMES.garage, rng = mulberry32(stage.num * 7919 + 31);
  var g = c.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  g.addColorStop(0, th.base); g.addColorStop(0.55, th.base2); g.addColorStop(1, th.base);
  c.fillStyle = g; c.fillRect(0, 0, WORLD_W, WORLD_H);
  /* large tonal blotches */
  for (var i = 0; i < 150; i++) {
    var bx = rng() * WORLD_W, by = rng() * WORLD_H, br = 26 + rng() * 110;
    var col = rng() < 0.5 ? th.grass : th.path;
    c.fillStyle = hexA(col, 0.05 + rng() * 0.08);
    c.beginPath(); c.ellipse(bx, by, br, br * (0.45 + rng() * 0.35), rng() * TAU, 0, TAU); c.fill();
  }
  /* small ground marks */
  for (i = 0; i < 420; i++) {
    var mx = 40 + rng() * (WORLD_W - 80), my = 40 + rng() * (WORLD_H - 80), kind = rng();
    if (kind < 0.45) {
      c.strokeStyle = hexA(th.grass, 0.34); c.lineWidth = 2; c.lineCap = 'round';
      for (var b = 0; b < 3; b++) { c.beginPath(); c.moveTo(mx + b * 4 - 4, my); c.lineTo(mx + b * 5 - 6, my - 9 - rng() * 6); c.stroke(); }
    } else if (kind < 0.8) {
      c.fillStyle = hexA('#000000', 0.2 + rng() * 0.14); c.beginPath(); c.ellipse(mx, my, 3 + rng() * 6, 2 + rng() * 3, rng() * 3, 0, TAU); c.fill();
    } else {
      c.fillStyle = hexA(th.accent2, 0.10 + rng() * 0.12); c.beginPath(); c.arc(mx, my, 1.4 + rng() * 2, 0, TAU); c.fill();
    }
  }

  paintPaths(c, stage, th, rng);
  paintThemeGround(c, stage, th, rng);

  /* outpost / flag base clearings */
  (stage.keeps || []).concat(stage.bases || []).forEach(function (k) {
    gEll(c, k.x, k.y, 122, 96, hexA('#d7b98a', 0.09), hexA('#d7b98a', 0.16), 3);
    gEll(c, k.x, k.y, 88, 68, hexA('#d7b98a', 0.08), null, 0);
  });
  /* forge wagon near camp */
  gForgeWagon(c, 200, 1352, th, stage.start);
  /* dark edges */
  var vg = c.createRadialGradient(WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.24, WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.44)');
  c.fillStyle = vg; c.fillRect(0, 0, WORLD_W, WORLD_H);
  /* border */
  c.strokeStyle = 'rgba(6,4,3,.82)'; c.lineWidth = 56; c.strokeRect(4, 4, WORLD_W - 8, WORLD_H - 8);
  c.strokeStyle = hexA(th.accent2, 0.16); c.lineWidth = 3; c.strokeRect(32, 32, WORLD_W - 64, WORLD_H - 64);
  for (i = 0; i < 22; i++) {
    var px = 40 + i * ((WORLD_W - 80) / 21);
    c.fillStyle = 'rgba(8,5,4,.72)'; c.fillRect(px - 6, 8, 12, 34); c.fillRect(px - 6, WORLD_H - 42, 12, 34);
  }
  for (i = 0; i < 17; i++) {
    var py = 60 + i * ((WORLD_H - 120) / 16);
    c.fillStyle = 'rgba(8,5,4,.72)'; c.fillRect(8, py - 6, 34, 12); c.fillRect(WORLD_W - 42, py - 6, 34, 12);
  }
  return cv;
}

function paintPaths(c, stage, th, rng) {
  var keeps = stage.keeps || [], bases = stage.bases || [];
  var pts = [stage.start].concat(keeps); if (stage.finalAt) pts.push(stage.finalAt);
  var segs = [];
  for (var i = 0; i < keeps.length; i++) segs.push([stage.start, keeps[i]]);
  for (var a = 0; a < keeps.length; a++) for (var b = a + 1; b < keeps.length; b++) segs.push([keeps[a], keeps[b]]);
  if (stage.finalAt) keeps.forEach(function (k) { segs.push([k, stage.finalAt]); });
  bases.forEach(function (bz) { segs.push([stage.start, bz]); });
  if (bases.length > 1) segs.push([bases[0], bases[1]]);
  function strokeSeg(sg, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(sg[0].x, sg[0].y);
    var mx = (sg[0].x + sg[1].x) / 2 + (sg[1].y - sg[0].y) * 0.06, my = (sg[0].y + sg[1].y) / 2 - (sg[1].x - sg[0].x) * 0.06;
    c.quadraticCurveTo(mx, my, sg[1].x, sg[1].y); c.stroke();
  }
  segs.forEach(function (sg) { strokeSeg(sg, 92, hexA(th.pathEdge, 0.55)); });
  segs.forEach(function (sg) { strokeSeg(sg, 68, hexA(th.path, 0.68)); });
  segs.forEach(function (sg) { strokeSeg(sg, 48, hexA('#e6c690', 0.07)); });
  /* tire ruts along the main route */
  c.save(); c.setLineDash([26, 22]); c.lineCap = 'round';
  segs.forEach(function (sg) {
    c.strokeStyle = hexA('#1a0f09', 0.26); c.lineWidth = 4;
    [-13, 13].forEach(function (off) {
      c.beginPath(); c.moveTo(sg[0].x + off, sg[0].y + off * 0.3);
      var mx = (sg[0].x + sg[1].x) / 2 + (sg[1].y - sg[0].y) * 0.06 + off, my = (sg[0].y + sg[1].y) / 2 - (sg[1].x - sg[0].x) * 0.06 + off * 0.3;
      c.quadraticCurveTo(mx, my, sg[1].x + off, sg[1].y + off * 0.3); c.stroke();
    });
  });
  c.restore();
}

function gForgeWagon(c, x, y, th, start) {
  gGlow(c, x + 40, y - 20, 150, '#ff8a2a', 0.25);
  gRR(c, x - 62, y - 46, 132, 72, 10, '#2e2119', '#120b07', 4);
  gRR(c, x - 44, y - 68, 78, 34, 6, '#3b2a20', '#120b07', 4);
  gRR(c, x + 10, y - 60, 44, 22, 4, '#ffb13d', '#120b07', 3);
  gGlow(c, x + 32, y - 46, 70, '#ffb13d', 0.45);
  c.fillStyle = '#17100c'; c.beginPath(); c.arc(x - 34, y + 28, 17, 0, TAU); c.fill(); c.beginPath(); c.arc(x + 40, y + 28, 17, 0, TAU); c.fill();
  c.strokeStyle = '#6f6254'; c.lineWidth = 5; c.beginPath(); c.arc(x - 34, y + 28, 8, 0, TAU); c.stroke(); c.beginPath(); c.arc(x + 40, y + 28, 8, 0, TAU); c.stroke();
  gText(c, 'LEON\'S FORGE', x, y + 52, 15, hexA('#ffe0a6', 0.8), 'center', 800);
}

function paintThemeGround(c, stage, th, rng) {
  var i, x, y, a;
  if (stage.theme === 'garage') {
    /* garage */
    gEll(c, 1090, 310, 330, 110, 'rgba(0,0,0,.35)', null, 0);
    gRR(c, 880, 120, 420, 285, 6, '#3c2a1e', '#120a06', 6);
    c.beginPath(); c.moveTo(860, 130); c.lineTo(1090, 40); c.lineTo(1320, 130); c.closePath(); c.fillStyle = '#2a1c14'; c.fill(); c.strokeStyle = '#120a06'; c.lineWidth = 6; c.stroke();
    gRR(c, 950, 232, 280, 172, 4, '#1b100a', '#120a06', 6);
    var gg = c.createLinearGradient(950, 232, 1230, 404); gg.addColorStop(0, 'rgba(255,160,60,.42)'); gg.addColorStop(1, 'rgba(255,110,30,.08)');
    c.fillStyle = gg; c.fillRect(956, 238, 268, 160);
    gGlow(c, 1090, 330, 240, '#ff9a2e', 0.26);
    gRR(c, 1048, 180, 86, 36, 5, '#24160e', '#ffcf5c', 2);
    gText(c, 'MARCUS\'S GARAGE', 1091, 199, 20, '#ffd76a', 'center', 900);
    /* tool bench + anvil silhouette inside bay */
    gRR(c, 980, 330, 70, 52, 4, '#2b1a10', '#0e0704', 3); gRR(c, 1140, 320, 70, 22, 4, '#3a2a20', '#0e0704', 3);
    gTorch(c, 920, 470, '#ffb13d', 1.1); gTorch(c, 1260, 470, '#ffb13d', 1.1);
    /* trailers and props */
    gTrailer(c, 230, 360, 300, 104, 0.03, '#b9b2a0', '#7a3a2a', '#ffd58a');
    gTrailer(c, 610, 150, 250, 92, -0.05, '#a8a89c', '#3d5a6a', '#ffd58a');
    gTrailer(c, 1650, 700, 250, 92, 1.25, '#b6a78f', '#74452e', '#ffcf7a');
    gTrailer(c, 300, 720, 230, 86, -0.12, '#9d9c90', '#5a3a34', '#ffd58a');
    /* scrap piles + tires */
    for (i = 0; i < 5; i++) { gEll(c, 1400 + i * 34, 880 + (i % 2) * 20, 26, 12, '#17100c', '#070403', 3, 0.3); }
    gRR(c, 690, 980, 60, 44, 8, '#3a3a3c', '#0e0b0a', 4); gRR(c, 1560, 300, 70, 36, 6, '#433e38', '#0e0b0a', 4);
    gGlow(c, 1540, 1000, 150, '#ff7a2a', 0.18);
  } else if (stage.theme === 'ponderosa') {
    /* clubhouse */
    gEll(c, 1180, 300, 330, 110, 'rgba(0,0,0,.4)', null, 0);
    gRR(c, 950, 140, 460, 205, 6, '#2a2030', '#0f0a14', 6);
    gRR(c, 950, 130, 460, 44, 6, '#3b2b42', '#0f0a14', 6);
    gRR(c, 1110, 250, 140, 95, 4, '#150e18', '#0f0a14', 5); gGlow(c, 1180, 295, 150, '#ff4f8b', 0.3);
    gRR(c, 1010, 200, 100, 56, 4, '#ffd58a', '#140c10', 4); gRR(c, 1250, 200, 100, 56, 4, '#ffd58a', '#140c10', 4);
    gRR(c, 1060, 88, 240, 44, 6, '#170f1c', '#0b0710', 5);
    gText(c, 'PONDEROSA', 1180, 111, 32, '#ff6aa8', 'center', 900, '"Anton",Impact,sans-serif');
    gGlow(c, 1180, 112, 190, '#ff4f8b', 0.3);
    gTorch(c, 900, 430, '#ff4f8b', 1.0); gTorch(c, 1460, 430, '#6fdcff', 1.0);
    /* trailers */
    gTrailer(c, 250, 350, 300, 104, 0.02, '#8d8597', '#c2436a', '#ffd58a');
    gTrailer(c, 1630, 300, 270, 96, 1.3, '#9c8ea0', '#396d86', '#ffcf7a');
    gTrailer(c, 1640, 1190, 250, 92, 0.06, '#87808f', '#7a4a8c', '#ffd58a');
    gTrailer(c, 680, 130, 230, 86, -0.04, '#8d8597', '#c2436a', '#ffd58a');
    /* neon poles + string light dots */
    [[620, 640, '#6fdcff'], [760, 800, '#ff4f8b'], [1400, 760, '#6fdcff'], [1050, 1120, '#ff5fd2'], [480, 1030, '#6fdcff']].forEach(function (p) {
      gGlow(c, p[0], p[1], 100, p[2], 0.25); gEll(c, p[0], p[1], 7, 7, '#fff0c0', p[2], 4);
    });
    for (i = 0; i < 16; i++) { x = 560 + i * 34; y = 330 + Math.sin(i * 0.8) * 18; gGlow(c, x, y, 22, i % 2 ? '#ffcf5c' : '#ff7a9c', 0.6); gEll(c, x, y, 4, 4, '#fff0c0', null, 0); }
    gRR(c, 420, 760, 120, 62, 8, '#2a1c24', '#0d080f', 4); gGlow(c, 480, 750, 100, '#ffb13d', 0.3);
  } else if (stage.theme === 'pond') {
    /* ponds */
    function pond(px, py, rx, ry) {
      gEll(c, px, py, rx + 28, ry + 24, '#2c4a3c', hexA('#0b1616', 0.8), 5);
      gEll(c, px, py, rx, ry, th.water, '#0e2428', 5);
      gEll(c, px - rx * 0.16, py - ry * 0.18, rx * 0.72, ry * 0.6, hexA(th.water2, 0.6), null, 0);
      gEll(c, px + rx * 0.24, py + ry * 0.2, rx * 0.3, ry * 0.12, hexA('#bfeef0', 0.16), null, 0);
      for (var k = 0; k < 5; k++) { gEll(c, px + (rng() - 0.5) * rx * 1.3, py + (rng() - 0.5) * ry * 1.1, 12 + rng() * 16, 5 + rng() * 5, hexA('#5fae8a', 0.8), null, 0, rng()); }
      for (k = 0; k < 24; k++) {
        var ang = rng() * TAU, ex = px + Math.cos(ang) * (rx + 14 + rng() * 16), ey = py + Math.sin(ang) * (ry + 12 + rng() * 14);
        c.strokeStyle = hexA('#7f9a52', 0.7); c.lineWidth = 2.5; c.beginPath(); c.moveTo(ex, ey + 4); c.lineTo(ex + (rng() - 0.5) * 10, ey - 20 - rng() * 14); c.stroke();
      }
    }
    pond(430, 610, 150, 96); pond(1640, 680, 165, 145); pond(1120, 760, 74, 48);
    /* piers */
    c.save(); c.translate(1520, 850); c.rotate(-0.75); gRR(c, -10, -90, 46, 220, 4, '#6a4b2e', '#1c110a', 4); for (i = 0; i < 9; i++) { c.strokeStyle = hexA('#22140c', 0.55); c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -80 + i * 24); c.lineTo(36, -80 + i * 24); c.stroke(); } c.restore();
    c.save(); c.translate(760, 560); c.rotate(0.45); gRR(c, -10, -70, 42, 170, 4, '#6a4b2e', '#1c110a', 4); c.restore();
    gEll(c, 1560, 760, 42, 16, '#5a3a22', '#1c110a', 4, -0.6); gEll(c, 1560, 760, 26, 8, '#2a170d', null, 0, -0.6);
    /* trees and bank */
    [[180, 420, 56], [640, 250, 60], [900, 190, 50], [1750, 300, 60], [250, 1020, 52], [700, 1180, 48], [1760, 1150, 56], [1320, 1260, 50]].forEach(function (t) { gTree(c, t[0], t[1], t[2], '#21443a', '#10241f'); });
    gGlow(c, 1090, 140, 180, '#9fe8ff', 0.08);
  } else if (stage.theme === 'funzone') {
    /* checkered turf */
    for (i = 0; i < 6; i++) for (var j = 0; j < 5; j++) {
      if ((i + j) % 2 === 0) { gRR(c, 392 + i * 54, 540 + j * 42, 54, 42, 0, hexA('#2b7a6a', 0.22)); }
    }
    /* neon winding borders */
    c.save(); c.lineCap = 'round';
    [[ '#ff5fd2', [[100, 250], [360, 300], [520, 640], [300, 840], [130, 1100]]], ['#59f0c2', [[1800, 260], [1560, 340], [1450, 700], [1640, 900], [1760, 1240]]], ['#ffd45c', [[640, 1240], [840, 1040], [1240, 1120], [1480, 980]]]].forEach(function (ln) {
      c.strokeStyle = hexA(ln[0], 0.18); c.lineWidth = 22; c.beginPath(); c.moveTo(ln[1][0][0], ln[1][0][1]); for (var q = 1; q < ln[1].length; q++) c.lineTo(ln[1][q][0], ln[1][q][1]); c.stroke();
      c.strokeStyle = ln[0]; c.lineWidth = 5; c.beginPath(); c.moveTo(ln[1][0][0], ln[1][0][1]); for (q = 1; q < ln[1].length; q++) c.lineTo(ln[1][q][0], ln[1][q][1]); c.stroke();
    });
    c.restore();
    /* giant windmill behind Hole 3 */
    gGlow(c, 1250, 280, 200, '#ffd45c', 0.2);
    c.beginPath(); c.moveTo(1215, 360); c.lineTo(1285, 360); c.lineTo(1268, 190); c.lineTo(1232, 190); c.closePath(); c.fillStyle = '#3c2d55'; c.fill(); c.strokeStyle = '#120b1e'; c.lineWidth = 5; c.stroke();
    for (i = 0; i < 4; i++) { c.save(); c.translate(1250, 195); c.rotate(i * Math.PI / 2 + 0.35); gRR(c, -14, -92, 28, 88, 8, i % 2 ? '#ff5fd2' : '#ffd45c', '#120b1e', 5); c.restore(); }
    gEll(c, 1250, 195, 15, 15, '#ffe9a8', '#120b1e', 5);
    /* arcade */
    gRR(c, 330, 210, 390, 205, 8, '#261d3f', '#0e0918', 6);
    gRR(c, 360, 280, 330, 70, 5, '#120d21', '#0e0918', 5); c.fillStyle = '#0f0a1a'; c.fillRect(370, 290, 310, 50);
    gText(c, 'ARCADE', 525, 302, 36, '#59f0c2', 'center', 900, '"Anton",Impact,sans-serif'); gGlow(c, 525, 300, 200, '#59f0c2', 0.24);
    for (i = 0; i < 6; i++) { gGlow(c, 390 + i * 54, 240 + (i % 2) * 10, 34, i % 2 ? '#ff5fd2' : '#ffd45c', 0.4); gEll(c, 390 + i * 54, 240 + (i % 2) * 10, 8, 8, '#fff0c0', '#1c1030', 3); }
    /* mini golf holes + flags */
    [[860, 760, '#59f0c2'], [1180, 800, '#ff5fd2'], [600, 1040, '#ffd45c'], [1660, 720, '#59f0c2']].forEach(function (h) {
      gEll(c, h[0], h[1], 46, 30, hexA('#0c1a18', 0.6), hexA(h[2], 0.7), 4); gEll(c, h[0], h[1], 9, 6, '#060404', null, 0);
      c.strokeStyle = '#ffe9c4'; c.lineWidth = 3; c.beginPath(); c.moveTo(h[0] + 14, h[1] - 4); c.lineTo(h[0] + 14, h[1] - 42); c.stroke();
      c.fillStyle = h[2]; c.beginPath(); c.moveTo(h[0] + 14, h[1] - 42); c.lineTo(h[0] + 42, h[1] - 33); c.lineTo(h[0] + 14, h[1] - 24); c.closePath(); c.fill();
    });
    /* clown at Clown Mouth */
    gGlow(c, 1650, 1250, 180, '#ff5fd2', 0.2);
    gEll(c, 1660, 1255, 120, 96, '#e9dcc4', '#140c1c', 6);
    gEll(c, 1622, 1232, 18, 22, '#1a1020', null, 0); gEll(c, 1698, 1232, 18, 22, '#1a1020', null, 0);
    gEll(c, 1660, 1266, 22, 18, '#e8432e', '#140c1c', 4);
    gEll(c, 1660, 1302, 64, 32, '#801a1a', '#140c1c', 6); gEll(c, 1660, 1294, 50, 16, '#e8432e', null, 0);
    for (i = 0; i < 5; i++) { c.fillStyle = '#ffe9c4'; c.beginPath(); c.arc(1602 + i * 29, 1294, 8, 0, Math.PI); c.fill(); }
    [[1640, 1190, '#ff5fd2'], [1710, 1180, '#59f0c2']].forEach(function (h) { gEll(c, h[0], h[1], 64, 26, null, h[2], 5, -0.4); });
  } else if (stage.theme === 'stage') {
    /* beams */
    [[820, 160, '#ffb13d'], [1000, 150, '#ff5e9c'], [1180, 160, '#59f0c2']].forEach(function (b) {
      c.save(); var gr = c.createLinearGradient(b[0], b[1], b[0], 760); gr.addColorStop(0, hexA(b[2], 0.25)); gr.addColorStop(1, hexA(b[2], 0));
      c.fillStyle = gr; c.beginPath(); c.moveTo(b[0] - 22, b[1]); c.lineTo(b[0] + 22, b[1]); c.lineTo(b[0] + 190, 760); c.lineTo(b[0] - 190, 760); c.closePath(); c.fill(); c.restore();
    });
    /* stage */
    gEll(c, 1000, 250, 380, 130, 'rgba(0,0,0,.42)', null, 0);
    gRR(c, 670, 86, 660, 275, 8, '#1d1424', '#0a0610', 6);
    gRR(c, 700, 112, 600, 160, 5, '#2a1b34', '#0a0610', 5);
    gText(c, 'APRIL', 1000, 165, 84, '#ffb13d', 'center', 900, '"Anton",Impact,sans-serif'); gText(c, 'LIVE TONIGHT', 1000, 232, 30, '#ffe1aa', 'center', 800);
    gGlow(c, 1000, 190, 280, '#ff8a2a', 0.22);
    gRR(c, 660, 330, 680, 42, 5, '#3a2740', '#0a0610', 6);
    for (i = 0; i < 7; i++) { gGlow(c, 700 + i * 100, 342, 42, i % 2 ? '#ffb13d' : '#ff5e9c', 0.42); }
    /* speakers */
    [[640, 250], [1360, 250]].forEach(function (s) {
      gRR(c, s[0] - 32, s[1] - 44, 72, 178, 6, '#161018', '#070409', 5); gEll(c, s[0] + 4, s[1] + 6, 24, 24, '#241922', '#070409', 4); gEll(c, s[0] + 4, s[1] + 72, 24, 24, '#241922', '#070409', 4);
    });
    /* light rig tower */
    c.strokeStyle = '#241a22'; c.lineWidth = 8; c.beginPath(); c.moveTo(1610, 300); c.lineTo(1610, 650); c.moveTo(1690, 300); c.lineTo(1690, 650); c.moveTo(1610, 340); c.lineTo(1690, 450); c.moveTo(1690, 340); c.lineTo(1610, 450); c.moveTo(1580, 650); c.lineTo(1720, 650); c.stroke();
    gRR(c, 1574, 260, 152, 52, 6, '#1a1219', '#08050a', 5); [[1598, '#ffb13d'], [1636, '#ff5e9c'], [1674, '#59f0c2'], [1706, '#ffb13d']].forEach(function (l) { gGlow(c, l[0], 286, 34, l[1], 0.7); gEll(c, l[0], 286, 9, 9, '#fff0c0', null, 0); });
    /* bonfire */
    gGlow(c, 420, 770, 190, '#ff8a2a', 0.36);
    for (i = 0; i < 6; i++) { c.save(); c.translate(420, 770); c.rotate(i / 6 * Math.PI); gRR(c, -46, -6, 92, 12, 5, '#3a2416', '#0e0704', 4); c.restore(); }
    gEll(c, 420, 760, 30, 42, '#ff8a2a', null, 0, 0.2); gEll(c, 420, 766, 16, 26, '#ffe08a', null, 0, -0.2);
    /* beer garden tables */
    [[1300, 1180], [1660, 1190], [1280, 960], [1680, 900]].forEach(function (t) { gEll(c, t[0], t[1], 34, 20, '#4a3220', '#130b07', 4); gEll(c, t[0], t[1] - 5, 30, 17, '#6a4a2c', '#130b07', 3); });
    /* barrier posts */
    for (i = 0; i < 5; i++) { gEll(c, 760 - i * 60, 640 + i * 22, 9, 16, '#2a1c22', '#0a0610', 3); gEll(c, 1240 + i * 60, 640 + i * 22, 9, 16, '#2a1c22', '#0a0610', 3); }
  } else if (stage.theme === 'woods') {
    /* creek + bridge behind Creek Bridge keep */
    c.save(); c.strokeStyle = '#1f4b55'; c.lineWidth = 64; c.lineCap = 'round'; c.beginPath(); c.moveTo(760, 240); c.bezierCurveTo(900, 200, 1140, 300, 1300, 250); c.stroke();
    c.strokeStyle = hexA('#7fd6d9', 0.3); c.lineWidth = 22; c.beginPath(); c.moveTo(800, 236); c.bezierCurveTo(930, 205, 1120, 290, 1260, 250); c.stroke(); c.restore();
    c.save(); c.translate(1030, 262); c.rotate(-0.04); gRR(c, -56, -44, 112, 88, 6, '#6e5132', '#1a100a', 5); for (i = 0; i < 7; i++) { c.strokeStyle = hexA('#24160c', 0.55); c.lineWidth = 3; c.beginPath(); c.moveTo(-50 + i * 16, -42); c.lineTo(-50 + i * 16, 42); c.stroke(); } c.restore();
    /* ranger cabin */
    gRR(c, 430, 280, 230, 135, 5, '#3f2c1d', '#120a06', 6); c.beginPath(); c.moveTo(410, 290); c.lineTo(545, 218); c.lineTo(680, 290); c.closePath(); c.fillStyle = '#2a1c12'; c.fill(); c.strokeStyle = '#120a06'; c.lineWidth = 6; c.stroke();
    gRR(c, 520, 330, 50, 82, 4, '#1c110a', '#120a06', 4); gRR(c, 474, 312, 36, 32, 3, '#ffd58a', '#120a06', 4); gGlow(c, 492, 328, 60, '#ffcf7a', 0.3);
    gText(c, 'RANGER POST', 545, 262, 19, '#ffd76a', 'center', 900);
    /* big hollow oak near Hollow Oak */
    gTree(c, 1650, 880, 128, '#274b2e', '#122516'); gEll(c, 1650, 930, 34, 46, '#1a120c', '#0a0604', 4); gGlow(c, 1650, 930, 46, '#ffb13d', 0.25);
    /* scattered trees, avoiding objectives and paths */
    var protectedPts = (stage.keeps || []).concat(stage.bases || []).concat([stage.start, stage.finalAt]);
    var segs = [];
    (stage.keeps || []).forEach(function (k) { segs.push([stage.start, k]); });
    (stage.bases || []).forEach(function (k) { segs.push([stage.start, k]); });
    for (i = 0; i < 70; i++) {
      x = 90 + rng() * (WORLD_W - 180); y = 90 + rng() * (WORLD_H - 180);
      var ok = true;
      for (var p = 0; p < protectedPts.length; p++) if (protectedPts[p] && dist(x, y, protectedPts[p].x, protectedPts[p].y) < 235) { ok = false; break; }
      if (!ok) continue;
      for (var s2 = 0; s2 < segs.length; s2++) if (distToSeg(x, y, segs[s2][0].x, segs[s2][0].y, segs[s2][1].x, segs[s2][1].y) < 95) { ok = false; break; }
      if (!ok) continue;
      gTree(c, x, y, 48 + rng() * 34, rng() < 0.5 ? '#244a2b' : '#1f4126', '#102113');
    }
    /* ferns, rocks, fog, fireflies */
    for (i = 0; i < 30; i++) { gGlow(c, 100 + rng() * 1700, 100 + rng() * 1300, 140 + rng() * 60, '#cfe8d0', 0.035); }
    for (i = 0; i < 26; i++) { x = 90 + rng() * 1720; y = 90 + rng() * 1320; gGlow(c, x, y, 22, '#f6d36a', 0.5); gEll(c, x, y, 2.6, 2.6, '#fff0b0', null, 0); }
    [[820, 580, 28], [1320, 620, 34], [600, 1100, 30], [1700, 1260, 32]].forEach(function (r) { gEll(c, r[0], r[1], r[2], r[2] * 0.62, '#3a403c', '#101411', 4, 0.2); });
  } else if (stage.theme === 'warren') {
    /* skull gate */
    gGlow(c, 1000, 180, 360, '#ff5a2e', 0.2);
    for (i = 0; i < 2; i++) { c.save(); c.translate(1000 + (i ? 148 : -148), 130); c.rotate(i ? 0.2 : -0.2); gEll(c, 0, -110, 66, 190, '#e7d9bc', '#170e0a', 7); gEll(c, 0, -110, 28, 128, '#b56a62', null, 0); c.restore(); }
    gEll(c, 1000, 190, 156, 130, '#e7d9bc', '#170e0a', 8);
    gEll(c, 944, 180, 38, 46, '#140b08', '#0a0504', 5); gEll(c, 1056, 180, 38, 46, '#140b08', '#0a0504', 5);
    gGlow(c, 944, 182, 36, '#ff4a2e', 0.8); gGlow(c, 1056, 182, 36, '#ff4a2e', 0.8);
    gEll(c, 1000, 246, 22, 16, '#140b08', null, 0);
    for (i = 0; i < 7; i++) { gRR(c, 918 + i * 25, 282, 19, 38, 3, '#e7d9bc', '#170e0a', 4); }
    gRR(c, 880, 322, 240, 26, 4, '#2a1a12', '#0a0504', 5);
    /* throne steps behind boss */
    gRR(c, 870, 356, 260, 20, 3, '#3a2218', '#0e0705', 4); gRR(c, 900, 342, 200, 16, 3, '#4a2b1c', '#0e0705', 4);
    for (i = 0; i < 7; i++) { gRR(c, 860 + i * 42, 120, 14, 26, 2, '#170e0a'); }
    /* banners and torches */
    [[260, 260, '#c22a20'], [560, 170, '#c22a20'], [1440, 170, '#c22a20'], [1740, 260, '#c22a20'], [250, 980, '#8f1e18'], [1700, 1010, '#8f1e18']].forEach(function (b) { gBanner(c, b[0], b[1], b[2], 84, 40); });
    [[760, 320], [1240, 320], [320, 560], [1640, 560], [900, 880], [1500, 1260], [560, 1260]].forEach(function (t) { gTorch(c, t[0], t[1], '#ff7a2a', 1.25); });
    /* spikes & bone piles */
    for (i = 0; i < 26; i++) {
      x = 80 + rng() * 1740; y = 80 + (rng() < 0.5 ? 40 + rng() * 70 : WORLD_H - 120 + rng() * 60);
      var nearK = false; stage.keeps.forEach(function (k) { if (dist(x, y, k.x, k.y) < 200) nearK = true; }); if (nearK) continue;
      c.fillStyle = '#d9c8a8'; c.strokeStyle = '#170e0a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 9, y + 22); c.lineTo(x, y - 30); c.lineTo(x + 9, y + 22); c.closePath(); c.fill(); c.stroke();
    }
    for (i = 0; i < 14; i++) { x = 120 + rng() * 1640; y = 140 + rng() * 1220; gEll(c, x, y, 16 + rng() * 12, 5 + rng() * 3, '#cbb894', '#1a100c', 2.5, rng() * 3); }
  }
}

/* ============================================================
   BATTLE RENDERING
   ============================================================ */
var HAMMER_LOOKS = [
  { head: '#aeb8c0', edge: '#e6edf2', glow: '#ffcf5c' },
  { head: '#bcc4c8', edge: '#f4f8fa', glow: '#ffd76a' },
  { head: '#cfe4f2', edge: '#ffffff', glow: '#8fe8ff' },
  { head: '#eba94b', edge: '#ffe6aa', glow: '#ff7a2a' },
  { head: '#ffe08a', edge: '#fff8dc', glow: '#ff5a1f' }
];

function resizeCanvas() {
  if (!canvas) return;
  var w = window.innerWidth, h = window.innerHeight;
  viewW = w; viewH = h;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  if (w >= 900) zoom = clamp(Math.min(w / 1280, h / 800), 0.82, 1.08);
  else zoom = clamp(Math.min(w / 520, h / 840), 0.62, 1.02);
}

function renderBattle(dt) {
  if (!battle || !ctx) return;
  var p = battle.player;
  /* camera */
  var shift = (viewH > viewW * 1.15) ? viewH * 0.07 : 0;
  var tx = p.x + Math.cos(p.facing) * 12, ty = p.y + shift / zoom;
  var hw = viewW / 2 / zoom, hh = viewH / 2 / zoom;
  var cx = hw * 2 >= WORLD_W ? WORLD_W / 2 : clamp(tx, hw, WORLD_W - hw);
  var cy = hh * 2 >= WORLD_H ? WORLD_H / 2 : clamp(ty, hh, WORLD_H - hh);
  var k = 1 - Math.exp(-dt * 8.5);
  camX += (cx - camX) * k; camY += (cy - camY) * k;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0c0806'; ctx.fillRect(0, 0, viewW, viewH);
  var shx = camShake > 0.05 ? (Math.random() * 2 - 1) * camShake : 0;
  var shy = camShake > 0.05 ? (Math.random() * 2 - 1) * camShake : 0;
  ctx.save();
  ctx.translate(viewW / 2 + shx, viewH / 2 + shy);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  if (battle.ground) ctx.drawImage(battle.ground, 0, 0, WORLD_W, WORLD_H);
  else { ctx.fillStyle = '#2b1e15'; ctx.fillRect(0, 0, WORLD_W, WORLD_H); }

  drawWorldGround();

  /* entities sorted back-to-front by y */
  var list = [], es = battle.enemies;
  for (var i = 0; i < es.length; i++) if (!es[i].dead) list.push(es[i]);
  list.push(p);
  list.sort(function (a, b) { return a.y - b.y; });
  for (i = 0; i < list.length; i++) {
    if (list[i] === p) drawMarcus(ctx, p); else drawEnemy(ctx, list[i]);
  }
  drawSlashes();
  drawRings();
  drawProjectiles();
  drawParticles();
  drawFloaters();
  ctx.restore();

  /* screen-space bits */
  if (p.musouT > 0 && !p.dead) {
    var mg = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.22, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.7);
    mg.addColorStop(0, 'rgba(255,150,40,0)'); mg.addColorStop(1, 'rgba(255,110,25,.22)');
    ctx.fillStyle = mg; ctx.fillRect(0, 0, viewW, viewH);
  }
  drawEdgeArrow(tx, ty);
  drawMinimap(dt);
}

function drawFlagIcon(c, x, y, color) {
  var wv = Math.sin(battle.time * 5) * 3;
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = '#1a0c06'; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 2, y + 34); c.lineTo(x - 2, y - 28); c.stroke();
  c.strokeStyle = '#f4e6c8'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 2, y + 32); c.lineTo(x - 2, y - 28); c.stroke();
  c.beginPath(); c.moveTo(x, y - 28); c.quadraticCurveTo(x + 16, y - 24 + wv, x + 30, y - 18 + wv * 0.5); c.lineTo(x + 24, y - 6 + wv * 0.4); c.quadraticCurveTo(x + 12, y - 8, x, y - 10); c.closePath();
  c.fillStyle = color; c.fill(); c.strokeStyle = '#1a0c06'; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = 'rgba(255,246,224,.75)'; c.beginPath(); c.arc(x + 10, y - 17 + wv * 0.4, 3, 0, TAU); c.fill();
  c.restore();
}

function drawWorldGround() {
  var c = ctx, p = battle.player, k, i;
  /* outpost rings */
  for (i = 0; i < battle.keeps.length; i++) {
    k = battle.keeps[i];
    var captured = k.captured, rout = battle.phase === 'rout' && !captured;
    c.save();
    if (captured) {
      c.fillStyle = hexA('#ffcf5c', 0.075); c.beginPath(); c.arc(k.x, k.y, k.r, 0, TAU); c.fill();
    } else if (!rout) {
      var pul = 0.5 + 0.5 * Math.sin(battle.time * 5 + k.idx * 1.7);
      c.strokeStyle = hexA('#ff8a3a', 0.26 + 0.3 * pul); c.lineWidth = 3;
      c.beginPath(); c.arc(k.x, k.y, k.r + 9 + pul * 4, 0, TAU); c.stroke();
      c.fillStyle = hexA('#ff5a2a', 0.05 + 0.04 * pul); c.beginPath(); c.arc(k.x, k.y, k.r, 0, TAU); c.fill();
    }
    c.beginPath(); c.arc(k.x, k.y, k.r, 0, TAU);
    c.lineWidth = captured ? 4 : 3;
    c.strokeStyle = captured ? '#ffd76a' : (rout ? 'rgba(222,112,86,.5)' : '#ff6a45');
    if (rout) c.setLineDash([10, 10]);
    c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(k.x, k.y, k.r - 12, 0, TAU);
    c.strokeStyle = captured ? 'rgba(255,215,100,.28)' : 'rgba(255,130,90,.18)'; c.lineWidth = 2; c.stroke();
    if (k.progress > 0 && !captured) {
      c.beginPath(); c.arc(k.x, k.y, k.r, -Math.PI / 2, -Math.PI / 2 + k.progress * TAU);
      c.strokeStyle = '#ffd76a'; c.lineWidth = 7; c.lineCap = 'round'; c.stroke();
      /* bright cap at progress head */
      var pa = -Math.PI / 2 + k.progress * TAU;
      gGlow(c, k.x + Math.cos(pa) * k.r, k.y + Math.sin(pa) * k.r, 20, '#fff0c0', 0.6);
    }
    /* center sigil */
    c.save(); c.translate(k.x, k.y); c.rotate(Math.PI / 4);
    c.fillStyle = captured ? hexA('#ffd76a', 0.7) : hexA('#ff6a45', 0.55);
    c.strokeStyle = 'rgba(8,5,4,.7)'; c.lineWidth = 2.5;
    c.fillRect(-9, -9, 18, 18); c.strokeRect(-9, -9, 18, 18); c.restore();
    /* labels */
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.font = '800 16px "Barlow Condensed","Arial Narrow",sans-serif';
    c.lineWidth = 5; c.strokeStyle = 'rgba(8,5,4,.88)'; c.strokeText(k.name.toUpperCase(), k.x, k.y + k.r + 22);
    c.fillStyle = captured ? '#ffe08a' : '#ffe6cf'; c.fillText(k.name.toUpperCase(), k.x, k.y + k.r + 22);
    var stTxt = captured ? 'SECURED' : (rout ? 'HELD BY THE WARREN' : (k.capAlive ? 'DEFEAT THE CAPTAIN FIRST' : (!k.ringClear ? 'CLEAR THE RING' : (k.playerIn ? 'HOLDING… ' + Math.floor(k.progress * 100) + '%' : 'STAND IN THE RING'))));
    c.font = '700 11.5px "Barlow Condensed","Arial Narrow",sans-serif';
    c.lineWidth = 4; c.strokeStyle = 'rgba(8,5,4,.85)'; c.strokeText(stTxt, k.x, k.y + k.r + 38);
    c.fillStyle = captured ? '#ffd76a' : (k.playerIn && !k.capAlive && k.ringClear ? '#fff3b0' : '#ffb79f'); c.fillText(stTxt, k.x, k.y + k.r + 38);
    c.restore();
  }

  /* capture-the-flag bases and flags */
  if (battle.phase === 'ctf' && battle.ctf) {
    var ctf = battle.ctf;
    [ { b: ctf.home, col: '#ffd76a', colA: '#ffcf5c', name: 'SUN N FUN FLAG', status: ctf.enemyHasHome ? 'STOLEN!' : (ctf.playerHasAway ? 'YOUR BASE' : 'AT HOME') },
      { b: ctf.away, col: '#ff6a45', colA: '#ff5a3a', name: 'CULT FLAG', status: ctf.playerHasAway ? 'YOU HAVE IT!' : 'AT THEIR BASE' } ].forEach(function (it, bi) {
      var b = it.b, pul = 0.5 + 0.5 * Math.sin(battle.time * 5 + bi * 1.7);
      c.fillStyle = hexA(it.colA, 0.06 + 0.05 * pul); c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill();
      c.strokeStyle = hexA(it.col, 0.35 + 0.4 * pul); c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, b.r + 8 + pul * 4, 0, TAU); c.stroke();
      c.lineWidth = 4; c.strokeStyle = it.col; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.stroke();
      c.beginPath(); c.arc(b.x, b.y, b.r - 12, 0, TAU); c.strokeStyle = hexA(it.col, 0.22); c.lineWidth = 2; c.stroke();
      if (bi === 0 ? ctf.homeAtBase : !ctf.playerHasAway) drawFlagIcon(c, b.x, b.y - 8, bi === 0 ? '#ffd76a' : '#ff6a45');
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.font = '800 16px "Barlow Condensed","Arial Narrow",sans-serif';
      c.lineWidth = 5; c.strokeStyle = 'rgba(8,5,4,.88)'; c.strokeText(it.name, b.x, b.y + b.r + 22);
      c.fillStyle = '#ffe6cf'; c.fillText(it.name, b.x, b.y + b.r + 22);
      c.font = '700 11.5px "Barlow Condensed","Arial Narrow",sans-serif';
      c.lineWidth = 4; c.strokeStyle = 'rgba(8,5,4,.85)'; c.strokeText(it.status, b.x, b.y + b.r + 38);
      c.fillStyle = it.col; c.fillText(it.status, b.x, b.y + b.r + 38);
    });
  }

  /* target beacon */
  var tg = getTarget();
  if (tg) {
    if (tg.kind === 'keep' || tg.kind === 'flag') {
      var kk = tg.kind === 'flag' ? tg.base : tg.keep;
      if (kk && (tg.kind === 'flag' || !kk.captured)) {
        var bob = Math.sin(battle.time * 5) * 5;
        c.save(); c.translate(kk.x, kk.y - kk.r - 32 + bob);
        c.fillStyle = '#ffd76a'; c.strokeStyle = '#2a1005'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(0, 14); c.lineTo(-12, -4); c.lineTo(0, 2); c.lineTo(12, -4); c.closePath(); c.fill(); c.stroke();
        c.restore();
        gGlow(c, kk.x, kk.y, 120, tg.kind === 'flag' ? '#ffd76a' : '#ffcf5c', 0.07);
      }
    } else if ((tg.kind === 'officer' || tg.kind === 'flagcarrier') && tg.e) {
      var oe = tg.e, bob2 = Math.sin(battle.time * 6) * 4;
      gGlow(c, oe.x, oe.y, 90, tg.kind === 'flagcarrier' ? '#ff5a3a' : '#ffcf5c', 0.12);
      c.save(); c.translate(oe.x, oe.y - oe.h - 34 + bob2);
      c.fillStyle = '#ffd76a'; c.strokeStyle = '#2a1005'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, 12); c.lineTo(-11, -4); c.lineTo(0, 2); c.lineTo(11, -4); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
  }

  /* enemy attack telegraphs */
  var es = battle.enemies;
  for (i = 0; i < es.length; i++) {
    var e = es[i]; if (e.dead) continue;
    if (e.state === 'special') {
      var pr = clamp(1 - e.t / e.spDur, 0, 1);
      if (e.specialKind === 'slam') {
        c.fillStyle = 'rgba(255,60,30,' + (0.08 + 0.2 * pr) + ')'; c.beginPath(); c.arc(e.tx, e.ty, e.spR, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,120,75,' + (0.65 + 0.35 * pr) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(e.tx, e.ty, e.spR, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(255,230,190,.72)'; c.lineWidth = 3; c.beginPath(); c.arc(e.tx, e.ty, e.spR * (1 - pr * 0.72), 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(255,150,100,.55)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(e.tx - 16, e.ty); c.lineTo(e.tx + 16, e.ty); c.moveTo(e.tx, e.ty - 16); c.lineTo(e.tx, e.ty + 16); c.stroke();
      } else if (e.specialKind === 'sweep') {
        c.fillStyle = 'rgba(255,60,30,' + (0.06 + 0.16 * pr) + ')'; c.beginPath(); c.arc(e.x, e.y, e.spR, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,120,75,' + (0.65 + 0.35 * pr) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(e.x, e.y, e.spR, 0, TAU); c.stroke();
        c.strokeStyle = 'rgba(255,210,160,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(e.x, e.y, Math.max(8, e.spR * pr), 0, TAU); c.stroke();
      } else {
        var half = e.kind === 'boss' ? 0.62 : 0.28;
        c.fillStyle = 'rgba(255,90,40,' + (0.07 + 0.15 * pr) + ')'; c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, 380, e.aimAng - half, e.aimAng + half); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(255,160,95,.5)'; c.lineWidth = 2.5; c.stroke();
      }
    } else if (e.state === 'windup') {
      var pr2 = clamp(1 - e.t / e.windMax, 0, 1);
      if (e.attackKind === 'shot') {
        c.save(); c.setLineDash([9, 9]); c.strokeStyle = 'rgba(255,105,65,' + (0.25 + 0.35 * pr2) + ')'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + Math.cos(e.aimAng) * 360, e.y + Math.sin(e.aimAng) * 360); c.stroke(); c.restore();
      } else {
        var rr = e.reach + p.r + 6;
        c.fillStyle = 'rgba(255,70,40,.07)'; c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, rr * (0.55 + 0.45 * pr2), e.aimAng - 0.9, e.aimAng + 0.9); c.closePath(); c.fill();
        c.strokeStyle = e.spName ? 'rgba(255,110,65,' + (0.5 + 0.4 * pr2) + ')' : 'rgba(255,95,55,' + (0.3 + 0.3 * pr2) + ')';
        c.lineWidth = e.spName ? 4 : 2.5; c.beginPath(); c.arc(e.x, e.y, rr, e.aimAng - 0.95, e.aimAng + 0.95); c.stroke();
      }
    }
  }

  /* queued AoEs, volley reticles, supply crate */
  for (i = 0; i < battle.queued.length; i++) {
    var it = battle.queued[i]; if (it.done) continue;
    var qpr = clamp(1 - it.t / Math.max(0.01, it.dur), 0, 1);
    if (it.type === 'slam') {
      c.fillStyle = 'rgba(255,200,90,' + (0.06 + 0.1 * qpr) + ')'; c.beginPath(); c.arc(it.x, it.y, it.r, 0, TAU); c.fill();
      c.strokeStyle = '#ffd76a'; c.lineWidth = 4; c.beginPath(); c.arc(it.x, it.y, it.r, 0, TAU); c.stroke();
      c.save(); c.translate(it.x, it.y); c.rotate(battle.time * 2.2); c.setLineDash([18, 14]); c.strokeStyle = 'rgba(255,235,180,.8)'; c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, it.r * (1.05 - 0.35 * qpr), 0, TAU); c.stroke(); c.restore();
    } else if (it.type === 'bolt') {
      c.strokeStyle = 'rgba(160,240,255,' + (0.35 + 0.5 * qpr) + ')'; c.lineWidth = 2.5;
      c.beginPath(); c.arc(it.x, it.y, 34 - 16 * qpr, 0, TAU); c.stroke();
      c.save(); c.setLineDash([12, 10]); c.globalAlpha = 0.25 + 0.35 * qpr; c.beginPath(); c.moveTo(it.x, it.y - 330); c.lineTo(it.x, it.y); c.stroke(); c.restore();
    } else if (it.type === 'crate') {
      var cy = it.y - 230 * (1 - qpr);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(it.x, it.y, 34 * (0.5 + 0.5 * qpr), 15 * (0.5 + 0.5 * qpr), 0, 0, TAU); c.fill();
      c.save(); c.translate(it.x, cy - 18); c.rotate((1 - qpr) * 0.5);
      gRR(c, -25, -25, 50, 50, 5, '#c98d45', '#2a1508', 4); c.strokeStyle = '#6f471f'; c.lineWidth = 5; c.beginPath(); c.moveTo(-25, -25); c.lineTo(25, 25); c.moveTo(25, -25); c.lineTo(-25, 25); c.stroke();
      c.restore();
      gText(c, 'ALI', it.x, cy - 46, 15, '#9ff0b5', 'center', 900);
    }
  }
}

/* ---------------- Player weapons ---------------- */
function drawHeroWeapon(c, hid, hx, hy, ang, T, swinging) {
  c.save(); c.translate(hx, hy); c.rotate(ang);
  c.lineCap = 'round'; c.lineJoin = 'round';
  var outl = '#080506';
  if (hid === 'leon') {
    /* twin forge blades */
    if (swinging) { c.save(); c.globalCompositeOperation = 'lighter'; gGlow(c, 34, 0, 40, T.glow, 0.55); c.restore(); }
    c.strokeStyle = outl; c.lineWidth = 6; c.beginPath(); c.moveTo(-9, 0); c.lineTo(5, 0); c.stroke();
    c.strokeStyle = '#c98d3a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-9, 0); c.lineTo(5, 0); c.stroke();
    gRR(c, 5, -8, 4.4, 16, 1.6, T.edge, outl, 1.8);
    c.beginPath(); c.moveTo(9, -5); c.lineTo(40, -4.4); c.lineTo(53, 0); c.lineTo(40, 4.4); c.lineTo(9, 5); c.closePath();
    c.fillStyle = T.head; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.4; c.stroke();
    c.beginPath(); c.moveTo(11, -3.4); c.lineTo(39, -2.8); c.lineTo(48, -0.4); c.lineTo(38, 0.4); c.lineTo(11, 0.6); c.closePath();
    c.fillStyle = T.edge; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(14, -1.8); c.lineTo(36, -1.8); c.stroke();
  } else if (hid === 'courtney') {
    /* giant folding war fan */
    if (swinging) { c.save(); c.globalCompositeOperation = 'lighter'; gGlow(c, 26, 0, 46, T.glow, 0.45); c.restore(); }
    var R = 42, spread = 1.08, ri, ra;
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -spread, spread); c.closePath();
    c.fillStyle = '#b3232a'; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.6; c.stroke();
    c.save(); c.clip();
    ra = c.createRadialGradient(0, 0, 6, 0, 0, R); ra.addColorStop(0, 'rgba(255,214,120,.9)'); ra.addColorStop(0.45, 'rgba(255,190,95,.28)'); ra.addColorStop(1, 'rgba(60,10,12,.5)');
    c.fillStyle = ra; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, -spread, spread); c.closePath(); c.fill();
    for (ri = -2; ri <= 2; ri++) {
      c.save(); c.rotate(ri * spread / 3.2); c.fillStyle = 'rgba(255,235,196,.86)';
      for (var pt = 0; pt < 5; pt++) { var pa2 = pt * TAU / 5; c.beginPath(); c.ellipse(Math.sin(pa2) * 0.55, 30 + Math.cos(pa2) * 0.55, 1.6, 2.6, -pa2 * 0.4, 0, TAU); c.fill(); }
      c.fillStyle = '#b3232a'; c.beginPath(); c.arc(0, 30, 1.8, 0, TAU); c.fill(); c.restore();
    }
    c.restore();
    for (ri = -4; ri <= 4; ri++) {
      var rb = ri * spread / 4.2;
      c.strokeStyle = 'rgba(28,12,12,.55)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(rb) * (R - 5), Math.sin(rb) * (R - 5)); c.stroke();
    }
    c.strokeStyle = T.edge; c.lineWidth = 4.2; c.beginPath(); c.arc(0, 0, R - 7.5, -spread, spread); c.stroke();
    c.strokeStyle = '#f0c35c'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(-spread) * (R + 2), Math.sin(-spread) * (R + 2)); c.moveTo(0, 0); c.lineTo(Math.cos(spread) * (R + 2), Math.sin(spread) * (R + 2)); c.stroke();
    gEll(c, 0, 0, 4.4, 4.4, '#f0c35c', outl, 1.8);
    c.fillStyle = '#e04a3a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-7, 8 + Math.sin(battle.time * 5) * 1.5); c.lineTo(-2, 5); c.lineTo(-4, 12); c.closePath(); c.fill();
  } else if (hid === 'marcus') {
    /* fire axe */
    if (swinging) { c.save(); c.globalCompositeOperation = 'lighter'; gGlow(c, 44, 0, 40, T.glow, 0.65); c.restore(); }
    c.strokeStyle = outl; c.lineWidth = 7.2; c.beginPath(); c.moveTo(-12, 0); c.lineTo(45, 0); c.stroke();
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 4.2; c.beginPath(); c.moveTo(-12, 0); c.lineTo(43, 0); c.stroke();
    c.strokeStyle = '#d9c9a8'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-2, 0); c.stroke();
    c.beginPath(); c.moveTo(32, -7); c.lineTo(50, -21); c.quadraticCurveTo(63, -14, 61, 0); c.quadraticCurveTo(63, 14, 50, 21); c.lineTo(32, 7); c.closePath();
    c.fillStyle = T.head; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.8; c.lineJoin = 'round'; c.stroke();
    c.strokeStyle = T.edge; c.lineWidth = 3; c.beginPath(); c.moveTo(57, -14.5); c.quadraticCurveTo(62.5, 0, 57, 14.5); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.beginPath(); c.moveTo(36, -5); c.lineTo(49, -14); c.stroke();
    gRR(c, 34, -5, 8, 10, 2, '#2a2018', outl, 1.4);
    c.beginPath(); c.moveTo(36, -9); c.lineTo(30, -18); c.lineTo(42, -13); c.closePath(); c.fillStyle = T.head; c.fill(); c.strokeStyle = outl; c.lineWidth = 2; c.stroke();
  } else if (hid === 'clyde') {
    /* sledgehammer */
    if (swinging) { c.save(); c.globalCompositeOperation = 'lighter'; gGlow(c, 52, 0, 44, T.glow, 0.65); c.restore(); }
    c.strokeStyle = outl; c.lineWidth = 7.4; c.beginPath(); c.moveTo(-10, 0); c.lineTo(56, 0); c.stroke();
    c.strokeStyle = '#8a5a2b'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(-10, 0); c.lineTo(54, 0); c.stroke();
    c.strokeStyle = '#d9c9a8'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-1, 0); c.stroke();
    gRR(c, 48, -18, 24, 36, 5.5, T.head, outl, 3);
    gRR(c, 65, -14.5, 5.5, 29, 2.2, T.edge, null, 0);
    gRR(c, 48, -18, 24, 6.4, 3, 'rgba(255,255,255,.22)', null, 0);
    gRR(c, 48, 4, 24, 5, 2, 'rgba(0,0,0,.28)', null, 0);
    gEll(c, 59, 0, 3.4, 3.4, '#2a2018', outl, 1.4);
  } else if (hid === 'ali') {
    /* grim reaper blade */
    if (swinging) { c.save(); c.globalCompositeOperation = 'lighter'; gGlow(c, 62, 4, 46, T.glow, 0.55); c.restore(); }
    c.strokeStyle = outl; c.lineWidth = 7; c.beginPath(); c.moveTo(-18, 0); c.lineTo(54, 0); c.stroke();
    c.strokeStyle = '#3d3142'; c.lineWidth = 3.8; c.beginPath(); c.moveTo(-18, 0); c.lineTo(52, 0); c.stroke();
    c.strokeStyle = '#b3232a'; c.lineWidth = 3.8; c.beginPath(); c.moveTo(-12, 0); c.lineTo(-7, 0); c.moveTo(22, 0); c.lineTo(27, 0); c.stroke();
    c.beginPath(); c.moveTo(49, -4); c.quadraticCurveTo(74, -22, 92, 4); c.quadraticCurveTo(74, -3, 56, 5); c.quadraticCurveTo(52, 2, 49, -4); c.closePath();
    c.fillStyle = T.head; c.fill(); c.strokeStyle = outl; c.lineWidth = 2.8; c.stroke();
    c.strokeStyle = T.edge; c.lineWidth = 2.8; c.beginPath(); c.moveTo(54, -5.4); c.quadraticCurveTo(75, -19, 90, 3); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(62, -6.6); c.quadraticCurveTo(74, -10, 82, -3); c.stroke();
    gRR(c, 48, -5, 7, 10, 2, '#2a2018', outl, 1.4);
    c.fillStyle = '#b3232a'; c.beginPath(); c.moveTo(47, 4); c.lineTo(42, 15 + Math.sin(battle.time * 5) * 2); c.lineTo(51, 8); c.closePath(); c.fill();
  } else if (hid === 'april') {
    /* red medic crowbar */
    c.strokeStyle = outl; c.lineWidth = 9; c.beginPath(); c.moveTo(-5, 0); c.lineTo(35, 0); c.arc(35, -7, 7, Math.PI / 2, -Math.PI * 0.88, true); c.stroke();
    c.strokeStyle = '#b8392f'; c.lineWidth = 5.2; c.beginPath(); c.moveTo(-5, 0); c.lineTo(35, 0); c.arc(35, -7, 7, Math.PI / 2, -Math.PI * 0.88, true); c.stroke();
    c.strokeStyle = '#ff9a8a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-2, -1.6); c.lineTo(32, -1.6); c.stroke();
    c.strokeStyle = '#e6edf2'; c.lineWidth = 2; c.beginPath(); c.arc(35, -7, 7.4, Math.PI * 0.5, -Math.PI * 0.3, true); c.stroke();
  } else {
    c.strokeStyle = outl; c.lineWidth = 6; c.beginPath(); c.moveTo(-10, 0); c.lineTo(40, 0); c.stroke();
  }
  c.restore();
}

/* ---------------- Player fighter ---------------- */
function drawMarcus(c, p) {
  var HERO = heroInfo(), LK = HERO.look, hid = HERO.id, female = !!LK.female;
  var T = HAMMER_LOOKS[clamp(weaponInfo(save.weaponLv).tier, 0, 4)];
  var slamPr = p.slamT > 0 ? clamp(1 - p.slamT / 0.34, 0, 1) : 0;
  var hop = p.slamT > 0 ? Math.sin(slamPr * Math.PI) * 32 : 0;
  var moving = p.moving || p.musouT > 0;
  var bob = moving ? Math.abs(Math.sin(p.walkT * 11)) * 2.4 : Math.sin(battle.time * 2.2) * 0.9;
  var fdir = Math.cos(p.facing) >= 0 ? 1 : -1;
  var shR = p.slamT > 0 ? 26 * (1 - hop / 70) : 25;
  c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(p.x, p.y + 4, shR, shR * 0.42, 0, 0, TAU); c.fill();

  if (p.musouT > 0 && !p.dead) {
    gGlow(c, p.x, p.y - 26, 84, '#ffb43c', 0.4);
    c.save(); c.translate(p.x, p.y - 28); c.rotate(battle.time * 5);
    c.strokeStyle = 'rgba(255,215,100,.7)'; c.lineWidth = 4; c.setLineDash([22, 16]);
    c.beginPath(); c.arc(0, 0, 52, 0, TAU); c.stroke(); c.restore();
  }

  c.save();
  c.translate(p.x, p.y - hop - bob);
  c.scale(1.12, 1.12);
  if (p.iframe > 0 && p.dashT <= 0 && !p.dead) c.globalAlpha = 0.72 + 0.28 * Math.sin(battle.time * 46);
  if (p.dead) c.globalAlpha = 0.42;

  /* dash streaks */
  if (p.dashT > 0) {
    c.save(); c.globalAlpha = 0.4; c.strokeStyle = '#ffd76a'; c.lineWidth = 3; c.lineCap = 'round';
    for (var di = 0; di < 3; di++) {
      var ox = -p.dashDx * (24 + di * 13), oy = -18 - di * 14 - p.dashDy * 12;
      c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox - p.dashDx * 24, oy - p.dashDy * 24); c.stroke();
    }
    c.restore();
  }

  /* back hair (long styles) and hood behind the shoulders */
  if (LK.hairStyle === 'longWavy') {
    c.fillStyle = LK.hair; c.strokeStyle = '#080506'; c.lineWidth = 2.2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-7, -69); c.quadraticCurveTo(-17, -58, -16, -38); c.quadraticCurveTo(-13, -31, -8, -37); c.quadraticCurveTo(-5, -48, -6, -58); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(7, -69); c.quadraticCurveTo(17, -58, 16, -38); c.quadraticCurveTo(13, -31, 8, -37); c.quadraticCurveTo(5, -48, 6, -58); c.closePath(); c.fill(); c.stroke();
  } else if (LK.hairStyle === 'undercut') {
    c.fillStyle = LK.hair; c.beginPath(); c.moveTo(-2, -70); c.quadraticCurveTo(12, -70, 12, -56); c.quadraticCurveTo(12, -48, 8, -42); c.quadraticCurveTo(8, -52, 2, -60); c.closePath(); c.fill();
  }
  if (LK.sleeves) { gEll(c, 0, -52, 13, 11, LK.shirt2, '#070506', 2.6); }

  /* legs */
  c.lineCap = 'round';
  c.strokeStyle = '#080506'; c.lineWidth = female ? 12 : 13;
  c.beginPath(); c.moveTo(-7, -27); c.lineTo(-8, -5); c.moveTo(7, -27); c.lineTo(8, -5); c.stroke();
  c.strokeStyle = LK.pants; c.lineWidth = female ? 7.4 : 8.5;
  c.beginPath(); c.moveTo(-7, -27); c.lineTo(-8, -5); c.moveTo(7, -27); c.lineTo(8, -5); c.stroke();
  gRR(c, -15, -6, 13, 9, 3.5, '#0d0a0c', '#000', 1.6);
  gRR(c, 2, -6, 14, 9, 3.5, '#0d0a0c', '#000', 1.6);

  /* torso: each fighter gets their own build and outfit from their portrait */
  var shW = female ? 12.5 : 15, waW = female ? 9.2 : 11;
  c.beginPath(); c.moveTo(-shW, -50); c.quadraticCurveTo(0, -56, shW, -50); c.lineTo(waW, -23); c.quadraticCurveTo(0, -20, -waW, -23); c.closePath();
  c.fillStyle = LK.bare || LK.tank ? LK.skin : LK.shirt; c.fill(); c.strokeStyle = '#070506'; c.lineWidth = 2.8; c.lineJoin = 'round'; c.stroke();

  if (LK.bare) {
    /* bare chest (Marcus): scorpion tattoo and old scratches */
    c.save(); c.translate(1, -37.5); c.fillStyle = '#231b1c'; c.strokeStyle = '#231b1c'; c.lineWidth = 1.6; c.lineCap = 'round';
    gEll(c, -3.8, -1, 2.1, 3.2, '#231b1c', null, 0); gEll(c, 3.8, -1, 2.1, 3.2, '#231b1c', null, 0);
    gEll(c, 0, 0, 1.7, 2.1, '#231b1c', null, 0);
    c.beginPath(); c.moveTo(0, -1.5); c.lineTo(0, 5); c.moveTo(0, -2); c.quadraticCurveTo(-4, -7, -8, -4.5); c.moveTo(0, -2); c.quadraticCurveTo(4, -7, 8, -4.5);
    c.moveTo(0, 5); c.quadraticCurveTo(6, 8, 4, 12); c.moveTo(0, 5); c.quadraticCurveTo(-6, 8, -4, 12);
    c.moveTo(-2.6, 3); c.lineTo(-6, 1.4); c.moveTo(2.6, 3); c.lineTo(6, 1.4); c.stroke(); c.restore();
    c.strokeStyle = 'rgba(100,60,40,.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-7, -32); c.lineTo(-5, -30); c.moveTo(7, -30); c.lineTo(5, -28); c.stroke();
  } else if (LK.tank) {
    /* tank top (Courtney, Ali): shoulders stay bare, straps cross the collarbone */
    c.fillStyle = LK.shirt; c.strokeStyle = '#070506'; c.lineWidth = 2.2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-shW + 3.4, -51); c.lineTo(-shW + 6.8, -51); c.lineTo(-7.4, -42); c.lineTo(7.4, -42); c.lineTo(shW - 6.8, -51); c.lineTo(shW - 3.4, -51); c.lineTo(waW - 1, -23.6); c.lineTo(-waW + 1, -23.6); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = LK.shirt; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -42.4); c.quadraticCurveTo(0, -40, 6, -42.4); c.stroke();
  } else if (LK.hairStyle === 'capBandana' || hid === 'leon') {
    /* Leon: dark forge vest open at the chest */
    c.fillStyle = LK.skin; c.beginPath(); c.moveTo(-5, -54); c.lineTo(5, -54); c.lineTo(0, -38); c.closePath(); c.fill();
    c.fillStyle = LK.shirt; c.strokeStyle = '#070506'; c.lineWidth = 2.4; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-shW + 1, -50.5); c.lineTo(-3.4, -53); c.lineTo(0, -38); c.lineTo(-waW + 1, -23.6); c.lineTo(-shW + 4, -47); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(shW - 1, -50.5); c.lineTo(3.4, -53); c.lineTo(0, -38); c.lineTo(waW - 1, -23.6); c.lineTo(shW - 4, -47); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#c98d3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -38); c.lineTo(0, -25); c.stroke();
  } else if (LK.floral) {
    /* April: coral top with white flowers and lace trim */
    c.fillStyle = LK.skin; c.beginPath(); c.moveTo(-6, -55); c.lineTo(6, -55); c.lineTo(0, -45); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(30,16,18,.55)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-7, -45.6); c.quadraticCurveTo(0, -42.6, 7, -45.6); c.stroke();
    var fl = [[-5, -36, '#ffe7df'], [4.6, -33, '#ffd2c6'], [-1.5, -28, '#fff1e8'], [5.5, -41, '#ffe0d4'], [-6.4, -42.6, '#ffd8cc']];
    for (var fi = 0; fi < fl.length; fi++) { var fx = fl[fi][0] + fdir * 1.2, fy = fl[fi][1]; c.fillStyle = fl[fi][2]; for (var pa = 0; pa < 5; pa++) { c.beginPath(); c.arc(fx + Math.cos(pa * TAU / 5) * 1.7, fy + Math.sin(pa * TAU / 5) * 1.7, 1.05, 0, TAU); c.fill(); } c.fillStyle = '#f2a23c'; c.beginPath(); c.arc(fx, fy, 0.85, 0, TAU); c.fill(); }
  } else if (LK.sleeves) {
    /* Clyde: olive hoodie with a neck opening, pocket and drawstrings */
    c.fillStyle = '#141310'; c.beginPath(); c.moveTo(-5.5, -54.5); c.quadraticCurveTo(0, -50.5, 5.5, -54.5); c.closePath(); c.fill();
    c.strokeStyle = LK.shirt2; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-5.4, -49.5); c.lineTo(-6.8, -36); c.moveTo(5.4, -49.5); c.lineTo(6.8, -36); c.stroke();
    c.strokeStyle = 'rgba(20,24,14,.5)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-7.5, -28.5); c.lineTo(7.5, -28.5); c.stroke();
    c.fillStyle = '#d9c9a8'; c.beginPath(); c.arc(-5.4, -49.5, 1.1, 0, TAU); c.fill(); c.beginPath(); c.arc(5.4, -49.5, 1.1, 0, TAU); c.fill();
  } else {
    c.fillStyle = LK.shirt2; c.beginPath(); c.moveTo(-shW + 3, -49.4); c.lineTo(shW - 3, -49.4); c.lineTo(waW - 2, -45.5); c.lineTo(waW - 4, -23.6); c.lineTo(-waW + 4, -23.6); c.lineTo(-waW + 2, -45.5); c.closePath(); c.fill();
  }

  /* chest details from the portraits */
  if (hid === 'ali' && LK.tank) {
    c.strokeStyle = '#3a3532'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1, -42); c.quadraticCurveTo(-4, -38, -4.6, -34); c.moveTo(1, -42); c.quadraticCurveTo(4, -38, 4.6, -34); c.stroke();
    gRR(c, -4.4, -31.5, 4.4, 5.4, 1.6, '#15161a', '#080506', 1); gRR(c, 0, -31.5, 4.4, 5.4, 1.6, '#15161a', '#080506', 1);
  }
  if (hid === 'courtney') {
    c.strokeStyle = 'rgba(225,228,235,.9)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-5.4, -49); c.quadraticCurveTo(0, -42, 5.4, -49); c.stroke();
    gEll(c, fdir * 0.6, -42, 1.1, 1.1, '#e6e8ee', null, 0);
  }
  if (!female && !LK.bare) gRR(c, -6, -26.5, 12, 5.5, 1.5, '#c98d3a', '#1a0e06', 1.6);
  if (LK.bare) { c.fillStyle = '#c98d3a'; c.fillRect(-waW, -24.6, waW * 2, 3); c.fillStyle = '#1a0e06'; c.fillRect(-2.4, -25.2, 4.8, 4.2); }

  /* weapon angle + hand */
  var hamAng;
  if (p.musouT > 0) hamAng = battle.time * 14;
  else if (p.spinT > 0) hamAng = p.facing + (1 - p.spinT / 0.42) * TAU;
  else if (p.chainT > 0.65) hamAng = p.facing + ((p.chain % 2) ? -1 : 1) * (((p.chainT - 0.65) / 0.3) - 0.5) * 2.3;
  else if (p.slamT > 0) hamAng = p.facing + (slamPr < 0.55 ? -1.7 * (slamPr / 0.55) : -1.7 + ((slamPr - 0.55) / 0.45) * 2.9);
  else hamAng = p.facing + 0.62;
  var handX = fdir * 9 + Math.cos(hamAng) * 8, handY = -36 + Math.sin(hamAng) * 8;

  var dual = hid === 'leon' || !!LK.dual;
  var offAng = 0;
  if (dual) {
    if (p.musouT > 0) offAng = hamAng + Math.PI;
    else if (p.spinT > 0) offAng = hamAng + Math.PI * 0.9;
    else if (p.chainT > 0.65) offAng = p.facing + ((p.chain % 2) ? -1 : 1) * (((p.chainT - 0.65) / 0.3) - 0.5) * 2.3;
    else if (p.slamT > 0) offAng = hamAng + Math.PI * 0.9;
    else offAng = p.facing + 0.62 + Math.PI * 0.8;
  }
  var lhx = dual ? (-fdir * 9 + Math.cos(offAng) * 8) : -17;
  var lhy = dual ? (-36 + Math.sin(offAng) * 8) : -21;

  /* left arm */
  var armW = female ? 5.8 : 6.5, armO = female ? 9 : 10, asx = -(shW - 2.2);
  var sleeveCol = LK.sleeves ? LK.shirt : (LK.tank || LK.bare || hid === 'leon' || LK.floral ? null : LK.shirt);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#080506'; c.lineWidth = armO; c.beginPath(); c.moveTo(asx, -47); c.lineTo((asx + lhx) / 2 - 3, (-47 + lhy) / 2); c.lineTo(lhx, lhy); c.stroke();
  c.strokeStyle = sleeveCol || LK.skin; c.lineWidth = armW; c.beginPath(); c.moveTo(asx, -47); c.lineTo((asx + lhx) / 2 - 3, (-47 + lhy) / 2); c.lineTo(lhx, lhy); c.stroke();
  if (LK.armTattoo && !sleeveCol) {
    /* dark tribal marks on the left arm */
    c.strokeStyle = 'rgba(24,18,20,.78)'; c.lineWidth = 2.1;
    c.beginPath(); c.moveTo(asx - 2.6, -44.2); c.lineTo(asx + 2.2, -43.4); c.moveTo(asx - 2.8, -41.4); c.lineTo(asx + 2, -40.6); c.moveTo(asx - 2.4, -38.8); c.lineTo(asx + 1.4, -38); c.stroke();
  }

  /* right arm to weapon hand */
  c.strokeStyle = '#080506'; c.lineWidth = armO + 0.5; c.beginPath(); c.moveTo(-asx, -47); c.lineTo(handX, handY); c.stroke();
  c.strokeStyle = sleeveCol || LK.skin; c.lineWidth = armW + 0.3; c.beginPath(); c.moveTo(-asx, -47); c.lineTo(handX, handY); c.stroke();
  if (sleeveCol) { c.strokeStyle = LK.shirt2 || LK.shirt; c.lineWidth = armW + 0.6; c.beginPath(); c.moveTo(-asx, -47); c.lineTo(-asx + (handX + asx) * 0.32, -47 + (handY + 47) * 0.32); c.stroke(); }
  if (hid === 'marcus') {
    c.strokeStyle = 'rgba(24,18,20,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(10.6, -43.6); c.lineTo(14.2, -42.6); c.moveTo(10.2, -40.8); c.lineTo(13.8, -39.8); c.stroke();
  }

  /* neck */
  c.fillStyle = LK.skin; c.strokeStyle = '#080506'; c.lineWidth = 2; c.beginPath(); c.rect(-3.4, -55, 6.8, 5); c.fill(); c.stroke();

  /* head */
  var hxr = female ? 7.8 : 8.2;
  gEll(c, 0, -62, hxr, 9.4, LK.skin, '#080506', 2.4);

  if (LK.hairStyle === 'capBandana') {
    /* Leon: backwards black cap over a red paisley bandana */
    c.fillStyle = LK.hair; c.beginPath(); c.arc(0, -63.4, 8.5, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(fdir * 2, -52, 0, -53.5); c.closePath(); c.fill();
    c.fillStyle = '#1c1c21'; c.strokeStyle = '#080506'; c.lineWidth = 2.2; c.beginPath(); c.arc(0, -64.4, 9.2, Math.PI * 1.03, Math.PI * 1.97); c.lineTo(7.6, -67); c.quadraticCurveTo(0, -72, -7.6, -67); c.closePath(); c.fill(); c.stroke();
    gRR(c, -17.4, -70.4, 11, 4.2, 2.1, '#1c1c21', '#080506', 2);
    c.fillStyle = '#b3232a'; c.strokeStyle = '#5a1014'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-8.6, -67.6); c.quadraticCurveTo(0, -65.2, 8.6, -67.6); c.lineTo(8.2, -63.6); c.quadraticCurveTo(0, -61.4, -8.2, -63.6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#b3232a'; c.beginPath(); c.moveTo(-8.4, -66.4); c.lineTo(-14.4, -62); c.lineTo(-11.2, -66.2); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,238,220,.45)'; for (var pk = 0; pk < 3; pk++) { c.beginPath(); c.arc(-4 + pk * 4, -65.4, 0.7, 0, TAU); c.fill(); }
  } else if (LK.hairStyle === 'cap') {
    /* Clyde: black ball cap, grey hair at the temples */
    c.fillStyle = LK.hair; c.beginPath(); c.arc(0, -64, 8.5, Math.PI * 1.04, Math.PI * 1.96); c.lineTo(7.4, -60); c.lineTo(-7.4, -60); c.closePath(); c.fill();
    c.fillStyle = '#1f1f24'; c.beginPath(); c.arc(0, -64.6, 9.2, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(fdir * 3, -69); c.quadraticCurveTo(fdir * 17, -68, fdir * 14, -64.2); c.lineTo(fdir * 2, -63.4); c.closePath(); c.fill(); c.strokeStyle = '#080506'; c.lineWidth = 2.2; c.stroke();
    c.fillStyle = '#2e2e35'; c.beginPath(); c.arc(0, -68.6, 1.2, 0, TAU); c.fill();
  } else if (LK.hairStyle === 'undercut') {
    /* Courtney: shaved sides, long dark sweep over the top */
    c.fillStyle = 'rgba(30,22,20,.28)'; c.beginPath(); c.arc(-4, -61.6, 5, 0, TAU); c.fill();
    c.fillStyle = LK.hair; c.strokeStyle = '#080506'; c.lineWidth = 2; c.beginPath(); c.moveTo(-8.6, -66.6); c.quadraticCurveTo(-5, -74, 4.6, -71.6); c.quadraticCurveTo(12, -69.4, 11.2, -62); c.quadraticCurveTo(16, -52, 11.4, -42.6); c.quadraticCurveTo(9, -48, 9.4, -56); c.quadraticCurveTo(6, -63, -1, -64.8); c.quadraticCurveTo(-5, -65.6, -8.6, -66.6); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-2, -70.6); c.quadraticCurveTo(5, -69.6, 8.6, -64.4); c.stroke();
  } else if (LK.hairStyle === 'longWavy') {
    /* Ali and April: wavy hair over the top and down both sides */
    c.fillStyle = LK.hair; c.strokeStyle = '#080506'; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-8.8, -63); c.quadraticCurveTo(-9.4, -72, 0, -73.2); c.quadraticCurveTo(9.4, -72, 8.8, -63); c.quadraticCurveTo(6, -67.6, 0, -68.4); c.quadraticCurveTo(-6, -67.6, -8.8, -63); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-8.6, -65); c.quadraticCurveTo(-13.4, -58, -10.4, -50); c.quadraticCurveTo(-13, -44, -9.4, -36.6); c.quadraticCurveTo(-4.6, -44, -6.4, -52); c.quadraticCurveTo(-4.4, -59, -5.2, -66); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(8.6, -65); c.quadraticCurveTo(13.4, -58, 10.4, -50); c.quadraticCurveTo(13, -44, 9.4, -36.6); c.quadraticCurveTo(4.6, -44, 6.4, -52); c.quadraticCurveTo(4.4, -59, 5.2, -66); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = hexA(LK.hair, 0.55); c.lineWidth = 1.3; c.beginPath(); c.moveTo(-11, -52); c.quadraticCurveTo(-10, -46, -10.6, -40); c.moveTo(10.6, -57); c.quadraticCurveTo(11, -49, 10.4, -42); c.moveTo(-2.6, -70.6); c.quadraticCurveTo(2.6, -71.2, 5, -67); c.stroke();
  } else {
    /* Marcus: short brown hair */
    c.fillStyle = LK.hair; c.beginPath(); c.arc(0, -64, 8.6, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(2, -73.5, 0, -72); c.closePath(); c.fill();
    gEll(c, 0, -68.5, 8.4, 4.6, LK.hair, null, 0);
    c.fillStyle = 'rgba(20,14,10,.2)'; gEll(c, -7.6, -61, 1.6, 4.4, 'rgba(20,14,10,.2)', null, 0); gEll(c, 7.6, -61, 1.6, 4.4, 'rgba(20,14,10,.2)', null, 0);
  }

  /* beards and stubble */
  if (LK.beard) {
    c.fillStyle = LK.hair; c.beginPath(); c.ellipse(0, -57, 7.6, 6, 0, 0, Math.PI); c.fill();
    if (LK.stubble) { c.fillStyle = hexA(LK.hair, 0.55); c.beginPath(); c.ellipse(0, -57.4, 8, 5.4, 0, 0, Math.PI); c.fill(); }
    c.fillStyle = LK.skin; c.beginPath(); c.ellipse(fdir * 1.5, -59.5, 3.2, 2, 0, 0, TAU); c.fill();
  }

  /* eyes, brows and mouth */
  if (female) {
    gEll(c, fdir * 2 - 2.9, -63.8, 1.55, 1.85, '#1a110d', null, 0); gEll(c, fdir * 2 + 2.9, -63.8, 1.55, 1.85, '#1a110d', null, 0);
    c.fillStyle = '#120b08'; c.beginPath(); c.arc(fdir * 2 - 2.7, -63.6, 0.65, 0, TAU); c.fill(); c.beginPath(); c.arc(fdir * 2 + 3.1, -63.6, 0.65, 0, TAU); c.fill();
    c.strokeStyle = '#120b08'; c.lineWidth = 1.3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(fdir * 2 - 4.5, -64); c.lineTo(fdir * 2 - 5.6, -65.1); c.moveTo(fdir * 2 - 4.2, -63.2); c.lineTo(fdir * 2 - 5.6, -63.1); c.moveTo(fdir * 2 + 4.5, -64); c.lineTo(fdir * 2 + 5.6, -65.1); c.moveTo(fdir * 2 + 4.2, -63.2); c.lineTo(fdir * 2 + 5.6, -63.1); c.stroke();
    c.strokeStyle = '#2a1a10'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(fdir * 2 - 4.4, -66.6); c.quadraticCurveTo(fdir * 2 - 2.8, -67.5, fdir * 2 - 1, -66.6); c.moveTo(fdir * 2 + 1, -66.6); c.quadraticCurveTo(fdir * 2 + 2.8, -67.5, fdir * 2 + 4.4, -66.6); c.stroke();
    c.fillStyle = LK.lip || '#b34a44'; c.beginPath(); c.ellipse(fdir * 1.1, -56.6, 2.7, 1.5, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(40,20,16,.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(fdir * 1.1 - 2.1, -56.4); c.quadraticCurveTo(fdir * 1.1, -55.4, fdir * 1.1 + 2.1, -56.4); c.stroke();
  } else {
    gEll(c, fdir * 2 - 2.8, -64, 1.35, 1.7, '#120b08', null, 0); gEll(c, fdir * 2 + 2.8, -64, 1.35, 1.7, '#120b08', null, 0);
    c.fillStyle = '#4f7ea8'; c.beginPath(); c.arc(fdir * 2 - 2.7, -63.9, 0.6, 0, TAU); c.fill(); c.beginPath(); c.arc(fdir * 2 + 2.9, -63.9, 0.6, 0, TAU); c.fill();
    c.strokeStyle = '#2a1a10'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(fdir * 2 - 4.6, -66.4); c.lineTo(fdir * 2 - 1, -65.6); c.moveTo(fdir * 2 + 1, -65.6); c.lineTo(fdir * 2 + 4.6, -66.4); c.stroke();
  }
  if (LK.freckles) {
    c.fillStyle = 'rgba(130,74,52,.55)';
    for (var fk = 0; fk < 5; fk++) { c.beginPath(); c.arc(fdir * (1.2 + fk * 0.9) - (fk % 2 ? 3.2 : 5), -59.6 - (fk % 3) * 1.1, 0.55, 0, TAU); c.fill(); }
  }
  if (LK.mark === 'cross') {
    /* Courtney: small black cross under the eye */
    c.strokeStyle = '#1c1516'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(fdir * 3.4, -60.2); c.lineTo(fdir * 3.4, -56.2); c.moveTo(fdir * 2.2, -59); c.lineTo(fdir * 4.6, -59); c.stroke();
  } else if (LK.mark === 'stars') {
    /* Ali: tiny star tattoos by the eye */
    c.fillStyle = '#1c1516';
    var sx = fdir * 4.4, sy = -59.6, ss = [1.5, 1.1];
    for (var sk = 0; sk < 2; sk++) { var sr = ss[sk], ox2 = sx + sk * 2.4, oy2 = sy - sk * 1.8; c.beginPath(); for (var sn = 0; sn < 8; sn++) { var sna = sn * Math.PI / 4, rn = sn % 2 ? sr * 0.42 : sr; if (sn === 0) c.moveTo(ox2 + Math.cos(sna) * rn, oy2 + Math.sin(sna) * rn); else c.lineTo(ox2 + Math.cos(sna) * rn, oy2 + Math.sin(sna) * rn); } c.closePath(); c.fill(); }
  }

  /* weapon(s): one per fighter, drawn after their portrait */
  var swingingNow = p.chainT > 0.65 || p.spinT > 0 || p.musouT > 0 || p.slamT > 0;
  drawHeroWeapon(c, hid, handX, handY, hamAng, T, swingingNow);
  if (dual) drawHeroWeapon(c, hid, lhx, lhy, offAng, T, swingingNow);
  if (hid === 'courtney') {
    /* a ninja star ready in the off hand */
    c.save(); c.translate(lhx, lhy); c.rotate(battle.time * 9);
    c.beginPath(); for (var nk = 0; nk < 8; nk++) { var nr = nk % 2 ? 2.2 : 6.4, na = nk * Math.PI / 4; if (nk === 0) c.moveTo(Math.cos(na) * nr, Math.sin(na) * nr); else c.lineTo(Math.cos(na) * nr, Math.sin(na) * nr); } c.closePath();
    c.fillStyle = '#3c4250'; c.fill(); c.strokeStyle = '#f4f8ff'; c.lineWidth = 1.2; c.stroke(); c.restore();
  }
  if (hid === 'april') {
    /* medic satchel on the hip */
    gRR(c, -18, -25, 9.5, 11, 2.6, '#f0d9b0', '#080506', 1.8); c.fillStyle = '#c0392f'; c.fillRect(-15, -22.8, 2.4, 6.4); c.fillRect(-17.2, -20.8, 6.8, 2.4);
  }

  c.restore();

  /* shield bubble */
  if (p.shieldT > 0) {
    c.save(); c.globalCompositeOperation = 'lighter'; gGlow(c, p.x, p.y - 32 - hop, 62, '#6fe3d2', 0.22); c.restore();
    c.strokeStyle = 'rgba(130,240,225,.85)'; c.lineWidth = 3; c.beginPath(); c.ellipse(p.x, p.y - 32 - hop - bob, 36, 46, 0, 0, TAU); c.stroke();
  }
  if (battle.ctf && battle.ctf.playerHasAway && !p.dead) drawFlagIcon(c, p.x + 18, p.y - 58 - hop, '#ff6a45');
}

/* ---------------- Enemies ---------------- */
function drawFoeWeapon(c, x, y, ang, len, type, L, e, raised) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.lineCap = 'round';
  var glowCol = e.kind === 'boss' ? '#ff4a2e' : (e.color || '#ff8a45');
  if (raised && type !== 'bow') gGlow(c, len + 2, 0, type === 'maul' ? 42 : 24, glowCol, 0.45);
  if (type === 'bow') {
    c.strokeStyle = '#0b0605'; c.lineWidth = 7; c.beginPath(); c.moveTo(-3, 0); c.lineTo(21, 0); c.stroke();
    c.strokeStyle = '#7a5330'; c.lineWidth = 4; c.beginPath(); c.moveTo(-3, 0); c.lineTo(20, 0); c.stroke();
    gEll(c, 19, 0, 3.2, 8.5, '#3a2817', '#0b0605', 2);
    c.strokeStyle = 'rgba(255,150,80,.85)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(12, -7.5); c.lineTo(12, 7.5); c.stroke();
    if (e.state === 'windup') { gGlow(c, 21, 0, 18, '#ff9a3c', 0.75); gEll(c, 21, 0, 3.4, 3.4, '#ffe0a0', null, 0); }
    c.restore(); return;
  }
  c.strokeStyle = '#0b0605'; c.lineWidth = type === 'maul' ? 8 : 6; c.beginPath(); c.moveTo(-7, 0); c.lineTo(len, 0); c.stroke();
  c.strokeStyle = type === 'heavy' ? '#5a4634' : L.bolt; c.lineWidth = type === 'maul' ? 5 : 3.4; c.beginPath(); c.moveTo(-6, 0); c.lineTo(len, 0); c.stroke();
  if (type === 'pipe') {
    gRR(c, len - 3, -5.5, 6, 11, 2.5, '#98a2a8', '#0b0605', 2.2);
    gRR(c, len - 1, -3.5, 2, 7, 1, '#d7e0e5', null, 0);
  } else if (type === 'club') {
    gEll(c, len + 2, 0, 10.5, 8.2, '#7a5330', '#0b0605', 2.6);
    gEll(c, len + 4, -1.5, 3.2, 2, '#a87a4c', null, 0);
    gEll(c, len - 5, 0, 2.4, 5, '#3a2414', '#0b0605', 1.6);
  } else if (type === 'heavy') {
    gRR(c, len - 3, -9, 19, 18, 4.5, e.color || '#b9c2c7', '#0b0605', 2.8);
    gRR(c, len + 10, -5, 4, 10, 2, '#f4e9d2', null, 0);
    gEll(c, len + 6, 0, 3, 3, '#231812', '#0b0605', 1.4);
  } else if (type === 'maul') {
    gRR(c, len - 4, -18, 29, 36, 6.5, '#87919a', '#080506', 3.2);
    gRR(c, len + 16, -14, 7.5, 28, 2.5, glowCol, null, 0);
    gRR(c, len - 4, -18, 29, 6, 3, 'rgba(255,255,255,.22)', null, 0);
    gRR(c, len - 4, -5, 29, 10, 2.5, '#4a3a30', null, 0);
    gEll(c, len + 10, 0, 3.6, 3.6, '#1e1712', '#080506', 1.6);
  }
  c.restore();
}

function drawEnemy(c, e) {
  var isOff = e.kind === 'captain' || e.kind === 'boss';
  var sc = e.kind === 'boss' ? 1.82 : e.kind === 'captain' ? (e.scale || 1.3) * 0.94 : e.kind === 'brute' ? 1.3 : e.kind === 'runner' ? 0.86 : e.kind === 'slinger' ? 0.96 : 1.0;
  var L;
  if (isOff) L = { shirt: '#32251f', shirt2: '#1c1411', pants: '#191413', skin: '#b9855c', bandana: e.color || '#c92f23', mask: '#efe3c7', eye: '#0a0606', bolt: '#4a3a2a', boot: '#0f0a09', ear: '#d98a8a' };
  else if (e.kind === 'brute') L = { shirt: '#5d3c28', shirt2: '#3a2418', pants: '#2a1f18', skin: '#c08a5e', bandana: '#a8271e', mask: '#ddcfb3', eye: '#0a0606', bolt: '#5c3d22', boot: '#100b09', ear: '#cf8a80' };
  else if (e.kind === 'runner') L = { shirt: '#5c2c28', shirt2: '#3a1c1a', pants: '#221b19', skin: '#c58f63', bandana: '#e8432e', mask: '#eee2ca', eye: '#0a0606', bolt: '#7c8288', boot: '#100b09', ear: '#d98a8a' };
  else if (e.kind === 'slinger') L = { shirt: '#3e4a38', shirt2: '#2a3327', pants: '#24241d', skin: '#c08a5e', bandana: '#d13a2a', mask: '#e8dcc2', eye: '#0a0606', bolt: '#5c3d22', boot: '#100b09', ear: '#d08a80' };
  else L = { shirt: '#4b3a2b', shirt2: '#2f241b', pants: '#26201c', skin: '#c08a5e', bandana: '#c92f23', mask: '#e8dcc2', eye: '#0a0606', bolt: '#7c8288', boot: '#100b09', ear: '#d98a8a' };

  var shadowR = e.r * 1.5;
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(e.x, e.y + 3, shadowR, shadowR * 0.42, 0, 0, TAU); c.fill();
  if (e.kind === 'boss') {
    var auraCol = e.bossPhase >= 3 ? '#ff2e1f' : '#ff6a2e';
    var auraA = (e.enraged ? 0.36 : 0.2) + 0.06 * Math.sin(battle.time * 6);
    c.save(); c.globalCompositeOperation = 'lighter'; gGlow(c, e.x, e.y - 46, 110, auraCol, auraA); c.restore();
  }

  var bob = e.walk ? Math.abs(Math.sin(e.bob * 2 + battle.time * 11)) * 2.2 : Math.sin(battle.time * 2 + e.bob) * 0.9;
  var swing = e.walk ? Math.sin(e.bob * 2 + battle.time * 11) * 4.5 : 0;
  var hx = e.hitT > 0 ? Math.sin(battle.time * 95 + e.bob * 3) * 2.8 : 0;
  var tw = e.kind === 'brute' || e.kind === 'boss' ? 30 : (e.kind === 'runner' ? 20 : 23);

  c.save();
  c.translate(e.x + hx, e.y - bob);
  c.scale(sc, sc);

  /* legs */
  c.lineCap = 'round';
  var legW = e.kind === 'brute' || e.kind === 'boss' ? 11.5 : e.kind === 'runner' ? 7.5 : 9.5;
  c.strokeStyle = '#0b0605'; c.lineWidth = legW + 4.5;
  c.beginPath(); c.moveTo(-5, -22); c.lineTo(-6 + swing * 0.5, -4); c.moveTo(5, -22); c.lineTo(6 - swing * 0.5, -4); c.stroke();
  c.strokeStyle = L.pants; c.lineWidth = legW;
  c.beginPath(); c.moveTo(-5, -22); c.lineTo(-6 + swing * 0.5, -4); c.moveTo(5, -22); c.lineTo(6 - swing * 0.5, -4); c.stroke();
  gRR(c, -12 + swing * 0.6, -5.5, 12, 6.5, 2.5, L.boot, '#070404', 2);
  gRR(c, 0 - swing * 0.6, -5.5, 12, 6.5, 2.5, L.boot, '#070404', 2);

  /* torso */
  gRR(c, -tw / 2, -45, tw, 24, 7, L.shirt, '#0f0806', 2.8);
  if (e.kind === 'boss') {
    gRR(c, -8.5, -42, 17, 15, 3, L.shirt2, '#0b0605', 2);
    c.strokeStyle = L.shirt2; c.lineWidth = 4.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9, -45); c.lineTo(-6, -30); c.moveTo(9, -45); c.lineTo(6, -30); c.stroke();
    gEll(c, -4.5, -34, 1.3, 1.3, '#c9b27a', null, 0); gEll(c, 4.5, -34, 1.3, 1.3, '#c9b27a', null, 0);
  } else if (e.kind === 'grunt' || e.kind === 'runner') {
    /* ragged hem + patch */
    c.fillStyle = L.shirt2; c.beginPath(); c.moveTo(-tw / 2 + 2, -24); c.lineTo(-2, -20); c.lineTo(2, -24); c.lineTo(7, -20); c.lineTo(tw / 2 - 2, -25); c.lineTo(tw / 2 - 3, -22); c.lineTo(-tw / 2 + 3, -22); c.closePath(); c.fill();
  }

  /* weapon geometry */
  var wType = e.kind === 'boss' ? 'maul' : e.kind === 'captain' ? 'heavy' : e.kind === 'brute' ? 'club' : e.kind === 'slinger' ? 'bow' : 'pipe';
  var raised = e.state === 'windup' || e.state === 'special' || e.state === 'recover';
  var wAng, wLen;
  if (wType === 'bow') { wAng = e.aimAng; wLen = 17; }
  else {
    wAng = raised ? (-Math.PI / 2 + e.face * 0.28) : (e.face > 0 ? 0.62 : Math.PI - 0.62);
    if (e.state === 'recover') wAng = e.face > 0 ? 0.18 : Math.PI - 0.18;
    wLen = wType === 'maul' ? 42 : wType === 'heavy' ? 32 : wType === 'club' ? 25 : 21;
  }
  var handX = e.face * 11, handY = raised ? -38 : -31;

  /* left arm */
  var armW = e.kind === 'brute' || e.kind === 'boss' ? 8 : 6;
  c.lineCap = 'round';
  c.strokeStyle = '#0b0605'; c.lineWidth = armW + 4; c.beginPath(); c.moveTo(-tw / 2 + 3, -41); c.lineTo(-tw / 2 - 2, -23 + swing * 0.5); c.stroke();
  c.strokeStyle = L.skin; c.lineWidth = armW; c.beginPath(); c.moveTo(-tw / 2 + 3, -41); c.lineTo(-tw / 2 - 2, -23 + swing * 0.5); c.stroke();
  c.strokeStyle = L.shirt2; c.lineWidth = armW + 1.5; c.beginPath(); c.moveTo(-tw / 2 + 3, -41); c.lineTo(-tw / 2 + 0.5, -33); c.stroke();
  /* shoulder pad for officers */
  if (isOff) gEll(c, -tw / 2 + 1, -41.5, 7.5, 6, L.bandana, '#0d0705', 2.4, -0.3);

  /* right arm */
  c.strokeStyle = '#0b0605'; c.lineWidth = armW + 4; c.beginPath(); c.moveTo(tw / 2 - 3, -41); c.lineTo(handX, handY); c.stroke();
  c.strokeStyle = L.skin; c.lineWidth = armW; c.beginPath(); c.moveTo(tw / 2 - 3, -41); c.lineTo(handX, handY); c.stroke();
  c.strokeStyle = L.shirt2; c.lineWidth = armW + 1.5; c.beginPath(); c.moveTo(tw / 2 - 3, -41); c.lineTo(tw / 2 - 1, -33); c.stroke();

  /* ears */
  var earW = e.kind === 'boss' ? 5.6 : 4.3, earH = e.kind === 'boss' ? 17.5 : 14.5;
  gEll(c, -5.2, -52, earW, earH, L.mask, '#140c08', 2.4, -0.15);
  gEll(c, 5.2, -52, earW, earH, L.mask, '#140c08', 2.4, 0.15);
  gEll(c, -5.0, -52, earW * 0.42, earH * 0.62, L.ear, null, 0, -0.15);
  gEll(c, 5.0, -52, earW * 0.42, earH * 0.62, L.ear, null, 0, 0.15);
  /* mask head */
  gEll(c, 0, -39, 9.2, 9.8, L.mask, '#140c08', 2.6);
  /* mask shading */
  gEll(c, -2.8, -36.5, 4.4, 5, 'rgba(0,0,0,.08)', null, 0);
  /* eyes */
  gEll(c, -3.4, -40.5, 2.0, 2.75, L.eye, null, 0, -0.35);
  gEll(c, 3.4, -40.5, 2.0, 2.75, L.eye, null, 0, 0.35);
  if (e.kind === 'boss' || e.enraged) {
    gEll(c, -3.4, -40.2, 0.9, 1.3, '#ff3a1e', null, 0);
    gEll(c, 3.4, -40.2, 0.9, 1.3, '#ff3a1e', null, 0);
  }
  /* cracks for officers */
  if (isOff) {
    c.strokeStyle = 'rgba(28,17,12,.78)'; c.lineWidth = 1.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-0.5, -46.5); c.lineTo(2, -42.5); c.lineTo(-2, -39.5); c.moveTo(4.5, -45); c.lineTo(6.4, -41.5); c.stroke();
  }
  /* cult bunny mask: raiders wear the full white rabbit mask; officers keep the war bandana */
  if (isOff) {
    c.beginPath(); c.moveTo(-8.4, -33.5); c.lineTo(8.4, -33.5); c.lineTo(0, -24.5); c.closePath();
    c.fillStyle = L.bandana; c.fill(); c.strokeStyle = '#0e0705'; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke();
  } else {
    gEll(c, 0, -34, 4.4, 3.4, 'rgba(0,0,0,.08)', null, 0);
    gRR(c, -2.8, -32.4, 5.6, 3.8, 1, '#fff8e8', '#140c08', 1.5);
    c.strokeStyle = 'rgba(20,12,8,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -32.2); c.lineTo(0, -28.8); c.stroke();
  }
  if (e.kind === 'boss') {
    /* small dented crown on the bandana knot side */
    c.save(); c.translate(0, -46); c.fillStyle = '#ffcf5c'; c.strokeStyle = '#2a1505'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(-7, -3); c.lineTo(-8, -11); c.lineTo(-3, -7); c.lineTo(0, -13); c.lineTo(3, -7); c.lineTo(8, -11); c.lineTo(7, -3); c.closePath(); c.fill(); c.stroke(); c.restore();
  }

  /* weapon (in front) */
  drawFoeWeapon(c, handX, handY, wAng, wLen, wType, L, e, raised);

  /* stun stars */
  if (e.stunT > 0.1 && !e.dead) {
    for (var s = 0; s < 3; s++) {
      var sa = battle.time * 6 + s * TAU / 3;
      gEll(c, Math.cos(sa) * 10, -61 + Math.sin(sa) * 3, 2.3, 2.3, '#ffe27a', '#3a2208', 1);
    }
  }

  /* hit flash */
  if (e.hitFlash > 0) {
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = 'rgba(255,244,228,' + (0.42 * clamp(e.hitFlash / 0.12, 0, 1)) + ')';
    c.beginPath(); c.ellipse(0, -36, tw * 0.62, 26, 0, 0, TAU); c.fill();
    c.restore();
  }
  c.restore();

  if (e.flagRunner && e.carrying) drawFlagIcon(c, e.x + 20, e.y - 46, '#ffd76a');

  /* officer / flag runner nameplate + hp bar */
  if (isOff || e.flagRunner) {
    var ny = e.y - e.h - 14;
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.font = '800 12.5px "Barlow Condensed","Arial Narrow",sans-serif';
    c.lineWidth = 4; c.strokeStyle = 'rgba(8,5,4,.85)'; c.strokeText((e.name || (e.flagRunner ? 'FLAG RUNNER' : '')).toUpperCase(), e.x, ny);
    c.fillStyle = e.kind === 'boss' ? '#ff9272' : '#ffe0a8'; c.fillText((e.name || (e.flagRunner ? 'FLAG RUNNER' : '')).toUpperCase(), e.x, ny);
    var bw = e.kind === 'boss' ? 86 : (e.kind === 'captain' ? 62 : 56), bh = 6;
    gRR(c, e.x - bw / 2, ny + 9, bw, bh, 3, 'rgba(10,6,5,.82)', 'rgba(0,0,0,.85)', 1.5);
    var hpr = clamp(e.hp / e.maxHp, 0, 1);
    if (hpr > 0.02) gRR(c, e.x - bw / 2 + 1.5, ny + 10.5, (bw - 3) * hpr, bh - 3, 1.5, e.kind === 'boss' ? '#ff5a3c' : (e.color || '#ff9a4a'), null, 0);
    c.restore();
  }
}

/* ---------------- FX drawing ---------------- */
function drawSlashes() {
  var c = ctx, arr = battle.slashes;
  for (var i = 0; i < arr.length; i++) {
    var s = arr[i], pr = clamp(1 - s.life / s.max, 0, 1), alpha = clamp(s.life / s.max * 1.5, 0, 1);
    var col = s.enemy ? '#ff5a3a' : '#ffd76a';
    var core = s.enemy ? '#ffd0b0' : '#fff4cf';
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    if (s.half >= Math.PI - 0.01) {
      /* full spin sweep */
      var a0 = s.ang + s.dir * pr * TAU;
      c.strokeStyle = hexA(col, 0.5 * alpha); c.lineWidth = s.range * 0.22;
      c.beginPath(); c.arc(s.x, s.y, s.range * 0.86, a0, a0 + s.dir * TAU * 0.72, s.dir < 0); c.stroke();
      c.strokeStyle = hexA(core, 0.9 * alpha); c.lineWidth = s.range * 0.07;
      c.beginPath(); c.arc(s.x, s.y, s.range * 0.95, a0, a0 + s.dir * TAU * 0.72, s.dir < 0); c.stroke();
    } else {
      var ccw = s.dir < 0;
      var startA = ccw ? s.ang + s.half : s.ang - s.half;
      var endA = ccw ? s.ang - s.half : s.ang + s.half;
      var cur = startA + (endA - startA) * (0.3 + 0.7 * pr);
      c.strokeStyle = hexA(col, 0.46 * alpha); c.lineWidth = s.range * 0.3;
      c.beginPath(); c.arc(s.x, s.y, s.range * 0.82, startA, cur, ccw); c.stroke();
      c.strokeStyle = hexA(core, 0.92 * alpha); c.lineWidth = s.range * 0.085;
      c.beginPath(); c.arc(s.x, s.y, s.range * 0.93, startA, cur, ccw); c.stroke();
    }
    c.restore();
  }
}

function drawRings() {
  var c = ctx, arr = battle.rings;
  for (var i = 0; i < arr.length; i++) {
    var r = arr[i], pr = clamp(1 - r.life / r.max, 0, 1), alpha = clamp(r.life / r.max * 1.35, 0, 1);
    var e = 1 - Math.pow(1 - pr, 2.2);
    var rad = r.r * (0.3 + 0.7 * e);
    var lw = r.type === 'musou' ? 6 : r.type === 'slam' ? 6.5 : r.type === 'capture' ? 4.5 : r.type === 'bolt' ? 3.5 : 3;
    if (r.type === 'slam' || r.type === 'musou' || r.type === 'capture') {
      c.save(); c.globalCompositeOperation = 'lighter'; gGlow(c, r.x, r.y, rad * 0.9, r.color, 0.11 * alpha); c.restore();
    }
    c.save();
    c.strokeStyle = hexA(r.color, 0.8 * alpha); c.lineWidth = lw; c.beginPath(); c.arc(r.x, r.y, rad, 0, TAU); c.stroke();
    c.strokeStyle = hexA('#fff6e0', 0.65 * alpha); c.lineWidth = Math.max(1.4, lw * 0.32); c.beginPath(); c.arc(r.x, r.y, rad * 0.93, 0, TAU); c.stroke();
    c.restore();
  }
}

function drawProjectiles() {
  var c = ctx, arr = battle.projectiles;
  for (var i = 0; i < arr.length; i++) {
    var pr = arr[i]; if (pr.dead) continue;
    if (pr.friendly) {
      /* Courtney's ninja stars: a spinning steel star with a short gold trail */
      c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = hexA(pr.color, 0.5); c.lineWidth = pr.r * 0.9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x - pr.vx * 0.045, pr.y - pr.vy * 0.045); c.stroke();
      gGlow(c, pr.x, pr.y, pr.r * 4.4, pr.color, 0.55);
      c.restore();
      c.save(); c.translate(pr.x, pr.y); c.rotate(battle.time * 26 * (pr.vx < 0 ? -1 : 1));
      var so = pr.r + 5, si = pr.r * 0.5;
      c.beginPath(); for (var sn = 0; sn < 8; sn++) { var sr = sn % 2 ? si : so, sa = sn * Math.PI / 4; if (sn === 0) c.moveTo(Math.cos(sa) * sr, Math.sin(sa) * sr); else c.lineTo(Math.cos(sa) * sr, Math.sin(sa) * sr); } c.closePath();
      c.fillStyle = '#3c4250'; c.fill(); c.strokeStyle = '#f4f8ff'; c.lineWidth = 1.6; c.stroke();
      c.beginPath(); c.arc(0, 0, si * 0.5, 0, TAU); c.fillStyle = '#0d0f14'; c.fill();
      c.strokeStyle = 'rgba(255,236,170,.85)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, 0); c.lineTo(so * 0.8, 0); c.stroke();
      c.restore();
      continue;
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    /* trail */
    c.strokeStyle = hexA(pr.color, 0.4); c.lineWidth = pr.r * 1.1; c.lineCap = 'round';
    c.beginPath(); c.moveTo(pr.x, pr.y); c.lineTo(pr.x - pr.vx * 0.09, pr.y - pr.vy * 0.09); c.stroke();
    gGlow(c, pr.x, pr.y, pr.r * 3.4, pr.color, 0.55);
    c.restore();
    c.save(); c.translate(pr.x, pr.y); c.rotate(pr.spin);
    c.fillStyle = '#ffe9c4'; c.strokeStyle = '#2a1006'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(pr.r + 3, 0); c.lineTo(0, -pr.r * 0.72); c.lineTo(-pr.r - 2, 0); c.lineTo(0, pr.r * 0.72); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = pr.color; c.beginPath(); c.arc(0, 0, pr.r * 0.42, 0, TAU); c.fill();
    c.restore();
  }
}

function drawParticles() {
  var c = ctx, arr = battle.particles;
  for (var i = 0; i < arr.length; i++) {
    var pt = arr[i], a = clamp(pt.life / pt.max, 0, 1);
    if (pt.kind === 'dust') {
      c.fillStyle = hexA('#cbb58f', 0.2 * a); c.beginPath(); c.arc(pt.x, pt.y, pt.r * (1.7 - 0.7 * a), 0, TAU); c.fill();
    } else if (pt.kind === 'after') {
      c.save(); c.globalCompositeOperation = 'lighter'; gGlow(c, pt.x, pt.y, pt.r * 3.2, pt.color, 0.38 * a); c.restore();
    } else {
      c.save(); c.globalCompositeOperation = 'lighter';
      c.fillStyle = hexA(pt.color, 0.85 * a); c.beginPath(); c.arc(pt.x, pt.y, Math.max(0.8, pt.r * (0.45 + 0.55 * a)), 0, TAU); c.fill();
      c.restore();
    }
  }
}

function drawFloaters() {
  var c = ctx, arr = battle.floaters;
  for (var i = 0; i < arr.length; i++) {
    var f = arr[i], a = clamp(f.life / (f.max * 0.42), 0, 1);
    var pop = 1 + 0.38 * clamp((f.life - f.max * 0.78) / (f.max * 0.22), 0, 1);
    c.save(); c.translate(f.x, f.y); c.scale(pop, pop); c.globalAlpha = a;
    c.font = (f.crit ? '900 ' : '800 ') + f.size + 'px "Barlow Condensed","Arial Narrow",sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = 5; c.strokeStyle = 'rgba(12,6,4,.9)'; c.strokeText(f.text, 0, 0);
    c.fillStyle = f.color; c.fillText(f.text, 0, 0);
    if (f.crit) { c.font = '800 11px "Barlow Condensed","Arial Narrow",sans-serif'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(12,6,4,.9)'; c.strokeText('CRIT', 0, -f.size * 0.66); c.fillStyle = '#ffd76a'; c.fillText('CRIT', 0, -f.size * 0.66); }
    c.restore();
  }
}

/* ---------------- screen-space HUD helpers ---------------- */
function drawEdgeArrow(tx, ty) {
  var tg = getTarget(); if (!tg) return;
  var p = battle.player;
  var wx = tg.x, wy = tg.y;
  if (tg.kind === 'keep' && tg.keep) { wx = tg.keep.x; wy = tg.keep.y; }
  var sx = viewW / 2 + (wx - camX) * zoom, sy = viewH / 2 + (wy - camY) * zoom;
  var touch = isTouchUI();
  var left = 44, right = viewW - 44, top = 96, bottom = viewH - (touch ? 232 : 72);
  if (right - left < 120 || bottom - top < 120) return;
  if (sx > left + 12 && sx < right - 12 && sy > top + 12 && sy < bottom - 12) return;
  var cx = viewW / 2, cy = (top + bottom) / 2;
  var dx = sx - cx, dy = sy - cy;
  var rx = (right - left) / 2 - 24, ry = (bottom - top) / 2 - 24;
  var k = Math.min(rx / Math.max(1, Math.abs(dx)), ry / Math.max(1, Math.abs(dy)));
  var ax = clamp(cx + dx * k, left + 26, right - 26), ay = clamp(cy + dy * k, top + 26, bottom - 44);
  var ang = Math.atan2(dy, dx);
  var c = ctx;
  c.save();
  c.translate(ax, ay);
  var pul = 0.5 + 0.5 * Math.sin(battle.time * 6);
  c.fillStyle = 'rgba(10,7,5,.82)'; c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.fill();
  c.strokeStyle = hexA('#ffd76a', 0.35 + 0.4 * pul); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 29 + pul * 3, 0, TAU); c.stroke();
  c.strokeStyle = '#ffd76a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.stroke();
  c.rotate(ang);
  c.fillStyle = '#ffd76a'; c.strokeStyle = '#2a1005'; c.lineWidth = 2.5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(16, 0); c.lineTo(-4, -11); c.lineTo(1, 0); c.lineTo(-4, 11); c.closePath(); c.fill(); c.stroke();
  c.restore();
  var d = Math.max(1, Math.round(dist(p.x, p.y, wx, wy) / 9));
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.font = '800 14px "Barlow Condensed","Arial Narrow",sans-serif';
  c.lineWidth = 4; c.strokeStyle = 'rgba(8,5,4,.9)'; c.strokeText(d + 'm', ax, ay + 36);
  c.fillStyle = '#ffe6b0'; c.fillText(d + 'm', ax, ay + 36);
  var lbl = tg.kind === 'keep' ? 'OUTPOST' : tg.kind === 'flag' ? (battle.ctf && battle.ctf.playerHasAway ? 'YOUR BASE' : 'CULT FLAG') : tg.kind === 'flagcarrier' ? 'FLAG RUNNER' : ((tg.e && tg.e.kind === 'boss') ? 'BUNNY MAN' : 'CAPTAIN');
  c.font = '800 10px "Barlow Condensed","Arial Narrow",sans-serif';
  c.lineWidth = 3.5; c.strokeStyle = 'rgba(8,5,4,.9)'; c.strokeText(lbl, ax, ay - 36);
  c.fillStyle = '#ffcf6a'; c.fillText(lbl, ax, ay - 36);
  c.restore();
}

function drawMinimap(dt) {
  if (!battle.mapCtx) {
    var cv = $('minimap'); if (!cv) return;
    cv.width = 300; cv.height = 200;
    battle.mapCtx = cv.getContext('2d'); battle.mapT = 1;
  }
  battle.mapT += dt; if (battle.mapT < 0.1) return; battle.mapT = 0;
  var m = battle.mapCtx, W = 300, H = 200;
  m.clearRect(0, 0, W, H);
  m.fillStyle = 'rgba(12,8,6,.84)'; m.fillRect(0, 0, W, H);
  var sx = W / WORLD_W, sy = H / WORLD_H, i;
  /* view rectangle */
  var hw = viewW / 2 / zoom, hh = viewH / 2 / zoom;
  m.strokeStyle = 'rgba(255,228,190,.24)'; m.lineWidth = 1.2;
  m.strokeRect((camX - hw) * sx, (camY - hh) * sy, hw * 2 * sx, hh * 2 * sy);
  /* keeps */
  var tg = getTarget();
  for (i = 0; i < battle.keeps.length; i++) {
    var k = battle.keeps[i], kx = k.x * sx, ky = k.y * sy;
    m.beginPath(); m.arc(kx, ky, 7.5, 0, TAU);
    m.fillStyle = k.captured ? 'rgba(255,215,100,.36)' : 'rgba(255,106,69,.18)'; m.fill();
    m.strokeStyle = k.captured ? '#ffd76a' : (battle.phase === 'rout' ? 'rgba(222,112,86,.5)' : '#ff6a45'); m.lineWidth = 2; m.stroke();
    if (tg && tg.kind === 'keep' && tg.keep === k) {
      var pp = 9 + 2.5 * Math.sin(battle.time * 6);
      m.strokeStyle = '#fff6d8'; m.lineWidth = 1.6; m.beginPath(); m.arc(kx, ky, pp, 0, TAU); m.stroke();
    }
  }
  /* capture-the-flag bases + runner */
  if (battle.phase === 'ctf' && battle.ctf) {
    var ctfM = battle.ctf;
    [ [ctfM.home, '#ffd76a'], [ctfM.away, '#ff6a45'] ].forEach(function (pair) {
      var b = pair[0], col = pair[1], bx = b.x * sx, by = b.y * sy;
      m.beginPath(); m.arc(bx, by, 7.5, 0, TAU);
      m.fillStyle = hexA(col, 0.28); m.fill(); m.strokeStyle = col; m.lineWidth = 2; m.stroke();
      if (tg && tg.kind === 'flag' && tg.base === b) { m.strokeStyle = '#fff6d8'; m.lineWidth = 1.6; m.beginPath(); m.arc(bx, by, 10 + 2 * Math.sin(battle.time * 6), 0, TAU); m.stroke(); }
    });
    for (i = 0; i < battle.enemies.length; i++) {
      var fe = battle.enemies[i]; if (fe.dead || !fe.flagRunner) continue;
      m.strokeStyle = '#ff5a3a'; m.lineWidth = 2; m.beginPath(); m.arc(fe.x * sx, fe.y * sy, 6.5, 0, TAU); m.stroke();
    }
  }
  /* enemies */
  var es = battle.enemies;
  for (i = 0; i < es.length; i++) {
    var e = es[i]; if (e.dead) continue;
    var ex = e.x * sx, ey = e.y * sy;
    if (e.kind === 'boss') {
      m.fillStyle = '#ff3a24'; m.strokeStyle = '#ffe2b0'; m.lineWidth = 1.5;
      m.beginPath(); m.arc(ex, ey, 5.5 + Math.sin(battle.time * 7) * 1, 0, TAU); m.fill(); m.stroke();
    } else if (e.kind === 'captain') {
      m.fillStyle = e.color || '#ffb36a'; m.strokeStyle = '#1a0d08'; m.lineWidth = 1.5;
      m.beginPath(); m.arc(ex, ey, 4.2, 0, TAU); m.fill(); m.stroke();
      if (tg && tg.kind === 'officer' && tg.e === e) { m.strokeStyle = '#fff6d8'; m.lineWidth = 1.6; m.beginPath(); m.arc(ex, ey, 7.5, 0, TAU); m.stroke(); }
    } else {
      m.fillStyle = '#ff7a5a'; m.beginPath(); m.arc(ex, ey, 1.9, 0, TAU); m.fill();
    }
  }
  /* player */
  var p = battle.player, px = p.x * sx, py = p.y * sy;
  m.fillStyle = '#ffd76a'; m.strokeStyle = '#1a0d05'; m.lineWidth = 1.6;
  m.beginPath(); m.arc(px, py, 4.6, 0, TAU); m.fill(); m.stroke();
  m.fillStyle = '#fff8e0'; m.beginPath(); m.arc(px, py, 1.8, 0, TAU); m.fill();
  /* facing pip */
  m.strokeStyle = '#ffe6a8'; m.lineWidth = 2; m.beginPath(); m.moveTo(px, py); m.lineTo(px + Math.cos(p.facing) * 9, py + Math.sin(p.facing) * 9); m.stroke();
}

/* ============================================================
   RESULTS, DEFEAT, ENDING, PAUSE, EVENTS & BOOT
   ============================================================ */
var endingPlaying = false, howFromPause = false;

function showResult() {
  if (!battle) return;
  var b = battle, stage = b.stage, p = b.player;
  if (b.isCustom) {
    var parC = 120;
    var dmgPctC = b.damageTaken / Math.max(1, p.maxHp);
    var scoreC = 100 - Math.min(30, dmgPctC * 26) - clamp((b.time - parC) / parC, 0, 1) * 20 + clamp(b.maxCombo / 8, 0, 8);
    var rankC = scoreC >= 96 ? 'S' : scoreC >= 85 ? 'A' : scoreC >= 70 ? 'B' : 'C';
    var rankNoteC = { S: 'Sun N Fun legend.', A: 'Clean work.', B: 'Rough and rowdy.', C: 'A win is a win.' }[rankC];
    var modeC = CUSTOM_MODES[stage.mode] || CUSTOM_MODES.ctf;
    var fieldC = CUSTOM_FIELDS[stage.field] || CUSTOM_FIELDS.woods;
    var diffC = CUSTOM_DIFFS[stage.diff] || CUSTOM_DIFFS.normal;
    $('resKicker').textContent = 'CUSTOM BATTLE CLEARED · ' + modeC.name.toUpperCase();
    $('resTitle').textContent = modeC.name;
    $('resRank').textContent = rankC; $('resRankNote').textContent = rankNoteC;
    var statsC = '<div><span>RAIDERS ROUTED</span><b>' + fmt(b.kos) + '</b></div>' +
      '<div><span>TIME</span><b>' + fmtTime(b.time) + '</b></div>' +
      '<div><span>BEST COMBO</span><b>' + fmt(b.maxCombo) + '</b></div>' +
      '<div><span>DAMAGE TAKEN</span><b>' + fmt(b.damageTaken) + '</b></div>';
    if (stage.mode === 'ctf' && b.ctf) statsC += '<div><span>FLAGS</span><b>' + b.ctf.score.player + ' — ' + b.ctf.score.enemy + '</b></div>';
    $('resStats').innerHTML = statsC;
    $('resRewards').innerHTML =
      '<span class="xp"><i>MODE</i>' + esc(modeC.name) + '</span>' +
      '<span class="scrap"><i>FIELD</i>' + esc(fieldC.name) + '</span>' +
      '<span class="steel"><i>DIFFICULTY</i>' + esc(diffC.name) + '</span>' +
      '<span><i>CAMPAIGN</i>Unchanged</span>';
    $('resLevels').innerHTML = '';
    var idxC = b.stageIdx, stageRef = b.stage;
    $('btnResContinue').textContent = 'BACK TO SETUP ▸';
    $('btnResContinue').onclick = function () { Sound.resume(); Sound.play('ui'); hideAllModals(); openCustomSetup(); };
    $('btnResReplay').textContent = 'PLAY AGAIN';
    $('btnResReplay').onclick = function () { Sound.resume(); Sound.play('ui'); hideAllModals(); startBattle(idxC, stageRef); };
    $('lowHp').classList.remove('on'); $('combo').classList.remove('on');
    $('result').classList.remove('hidden'); $('result').scrollTop = 0;
    Sound.music('camp');
    return;
  }
  var complete = stage.num >= STAGES.length;
  /* rank */
  var par = [85, 125, 125, 140, 155, 155, 180][stage.num - 1] || 150;
  var dmgPct = b.damageTaken / Math.max(1, p.maxHp);
  var dmgPen = Math.min(30, dmgPct * 26);
  var timePen = clamp((b.time - par) / par, 0, 1) * 20;
  var comboBonus = clamp(b.maxCombo / 8, 0, 8);
  var score = 100 - dmgPen - timePen + comboBonus;
  var rank = score >= 96 ? 'S' : score >= 85 ? 'A' : score >= 70 ? 'B' : 'C';
  var rankNote = { S: 'Sun N Fun legend.', A: 'Clean work.', B: 'Rough and rowdy.', C: 'A win is a win.' }[rank];

  /* rewards */
  var isReplay = stage.num <= save.chapter; /* already cleared before this win */
  var rewardMul = isReplay ? 0.25 : 1;
  var xpGain = Math.round((stage.xp + b.kos * 0.8 + 90 * b.keepsCaptured + (stage.finalCaptain ? 150 : 0) + (stage.boss ? 400 : 0) + (stage.routCaptain ? 100 : 0)) * rewardMul);
  var scrapGain = Math.round((stage.scrap + b.scrapEarned) * (learned(13) ? 1.25 : 1) * rewardMul);
  var steelGain = Math.round((stage.steel + b.steelEarned) * rewardMul);
  var beforeLv = save.level;

  save.xp += xpGain; save.scrap += scrapGain; save.steel += steelGain;
  save.stats.kos += b.kos; save.stats.time += b.time; save.stats.battles++;
  if (b.maxCombo > save.stats.bestCombo) save.stats.bestCombo = b.maxCombo;
  var ups = [];
  while (save.level < MAX_LEVEL && save.xp >= xpNeed(save.level)) {
    save.xp -= xpNeed(save.level); save.level++; save.points++; ups.push(save.level);
  }
  if (save.level >= MAX_LEVEL) save.xp = 0;
  if (stage.num > save.chapter) save.chapter = stage.num;
  if (complete) save.done = true;
  save.started = true;
  persist();

  var upsHtml = '';
  ups.forEach(function (lv) {
    var unlocked = PASSIVES.filter(function (ps) { return ps.lv === lv; });
    upsHtml += '<div class="level-up"><b>LEVEL ' + lv + '</b> +1 training point' + (unlocked.length ? ' · NEW: ' + unlocked.map(function (ps) { return esc(ps.name); }).join(' + ') : '') + '</div>';
  });

  $('resKicker').textContent = complete ? 'CAMPAIGN COMPLETE · 7 OF 7 BATTLES' : 'BATTLE CLEARED · BATTLE ' + (stage.num < 10 ? '0' : '') + stage.num + ' OF 07';
  $('resTitle').textContent = stage.title;
  $('resRank').textContent = rank; $('resRankNote').textContent = rankNote;
  $('resStats').innerHTML =
    '<div><span>RAIDERS ROUTED</span><b>' + fmt(b.kos) + '</b></div>' +
    '<div><span>TIME</span><b>' + fmtTime(b.time) + '</b></div>' +
    '<div><span>BEST COMBO</span><b>' + fmt(b.maxCombo) + '</b></div>' +
    '<div><span>DAMAGE TAKEN</span><b>' + fmt(b.damageTaken) + '</b></div>';
  $('resRewards').innerHTML =
    '<span class="xp"><i>XP</i>+' + fmt(xpGain) + '</span>' +
    '<span class="scrap"><i>SCRAP</i>+' + fmt(scrapGain) + (learned(13) ? ' · Scrap Sense' : '') + '</span>' +
    '<span class="steel"><i>STEEL</i>+' + fmt(steelGain) + '</span>' +
    '<span><i>OUTPOSTS</i>' + b.keepsCaptured + ' / ' + b.keeps.length + '</span>' +
    (isReplay ? '<span><i>REPLAY</i>25% rewards</span>' : '') +
    (ups.length ? '<span class="xp"><i>LEVEL</i>' + beforeLv + ' → ' + save.level + '</span>' : '');
  $('resLevels').innerHTML = (complete ? '<div class="level-up"><b>THE WARREN IS CLEARED</b> Sun N Fun is quiet. For now.</div>' : '') + upsHtml;

  var btnC = $('btnResContinue'), btnR = $('btnResReplay'), idx = b.stageIdx;
  btnC.textContent = complete ? 'WATCH ENDING ▸' : 'RETURN TO CAMP ▸';
  btnR.textContent = 'REPLAY BATTLE';
  btnC.onclick = function () { Sound.resume(); Sound.play('ui'); hideAllModals(); if (complete) playEnding(); else openCamp(); };
  btnR.onclick = function () { Sound.resume(); Sound.play('ui'); hideAllModals(); startBattle(idx); };
  if (complete) { setTimeout(function () { if ($('result') && !$('result').classList.contains('hidden')) { Sound.resume(); playEnding(); } }, 1600); }

  $('lowHp').classList.remove('on'); $('combo').classList.remove('on');
  $('result').classList.remove('hidden'); $('result').scrollTop = 0;
  Sound.music('camp');
  if (ups.length) Sound.play('level');
}

function showDefeat() {
  if (!battle) return;
  var b = battle, isCustom = !!b.isCustom;
  var modeD = CUSTOM_MODES[b.stage.mode] || CUSTOM_MODES.ctf;
  if (!isCustom) {
    save.stats.deaths++; save.stats.kos += b.kos; save.stats.time += b.time;
    if (b.maxCombo > save.stats.bestCombo) save.stats.bestCombo = b.maxCombo;
    persist();
  }
  var phaseTxt = b.phase === 'rout' ? 'Routing raiders' : (b.phase === 'keeps' ? 'Taking outposts' : (b.phase === 'ctf' ? 'Fighting for the flags' : 'Fighting the captain'));
  if ($('defKicker')) $('defKicker').textContent = isCustom ? ('CUSTOM BATTLE · ' + modeD.name.toUpperCase() + ' · DEFEAT') : (heroInfo().name.toUpperCase() + ' IS DOWN');
  $('defeatTitle').textContent = isCustom ? 'The rabbits won this round.' : 'The rabbits got the drop on you.';
  if (isCustom) {
    $('defStats').innerHTML =
      '<span><i>RAIDERS ROUTED</i>' + fmt(b.kos) + '</span>' +
      (b.phase === 'ctf' && b.ctf ? '<span><i>FLAGS</i>' + b.ctf.score.player + ' — ' + b.ctf.score.enemy + '</span>' : '<span><i>OUTPOSTS</i>' + b.keepsCaptured + ' / ' + b.keeps.length + '</span>') +
      '<span><i>TIME</i>' + fmtTime(b.time) + '</span>' +
      '<span><i>MODE</i>' + esc(modeD.name) + '</span>';
  } else {
    $('defStats').innerHTML =
      '<span><i>RAIDERS ROUTED</i>' + fmt(b.kos) + ' / ' + b.routGoal + '</span>' +
      '<span><i>OUTPOSTS</i>' + b.keepsCaptured + ' / ' + b.keeps.length + '</span>' +
      '<span><i>TIME</i>' + fmtTime(b.time) + '</span>' +
      '<span><i>STOPPED AT</i>' + phaseTxt + '</span>' +
      '<span><i>LEVEL</i>' + save.level + ' · WEAPON LV ' + save.weaponLv + '</span>';
  }
  var idx = b.stageIdx, stageRef = b.stage;
  $('btnRetry').onclick = function () { Sound.resume(); Sound.play('ui'); hideAllModals(); if (isCustom) startBattle(idx, stageRef); else startBattle(idx); };
  $('btnDefeatCamp').textContent = isCustom ? 'BACK TO SETUP' : 'BACK TO CAMP';
  $('btnDefeatCamp').onclick = function () { Sound.play('ui'); hideAllModals(); if (isCustom) openCustomSetup(); else openCamp(); };
  $('lowHp').classList.remove('on'); $('combo').classList.remove('on');
  $('defeat').classList.remove('hidden'); $('defeat').scrollTop = 0;
  Sound.music('camp');
}

function playEnding() {
  if (endingPlaying) return;
  Sound.resume();
  endingPlaying = true;
  hideAllModals();
  if (battle) { battle.active = false; battle.paused = false; }
  clearInputs();
  Sound.music('camp');
  playCutscene([
    { who: 'narr', text: "Bunny Man is beaten. The crew drags him into Leon's garage, sits him on a stool and hands him a cold beer. They tell him to be reasonable." },
    { who: 'bunny', text: "Reasonable? I am the rabbit. I demand one-on-one combat with every one of you, one at a time, until Judgement Day is done." },
    { who: 'leon', text: "Fine. Your way. One on one. All six of us." },
    { who: 'april', text: "For the record, I am only doing this because the beer is cold." },
    { who: 'courtney', text: "Six rounds with the rabbit. I already picked my angle." },
    { who: 'ali', text: "I'll bring the chairs." },
    { who: 'clyde', text: "And more beer. For after." },
    { who: 'narr', text: "Each one agrees. Reluctantly. That leads to a whole other game: <b>Live or Let Die.</b> But first, the beer hits. Bunny Man falls asleep in Leon's garage." },
    { who: 'clyde', text: "Oh no. Look. A fire broke out. We need to put it out." },
    { who: 'leon', text: "I'll do it. Quick, Ali, I need your shirt." },
    { who: 'narr', text: "Everyone laughs." },
    { who: 'ali', text: "Not today, Satan." },
    { who: 'marcus', text: "Ahh, come on." },
    { who: 'narr', text: "Everyone just looks at him. <b>The end.</b>" }
  ], function () {
    playCutscene([
      { who: 'narr', text: "Later that night. Marcus is alone. The park is quiet. Then he sees him — himself, in a cracked white rabbit mask, across a moonlit trailer park." },
      { who: 'marcus', text: "Who are you?" },
      { who: 'bunny', text: "I am you, Marcus. The part of you that never put the mask down." },
      { who: 'narr', text: "Sheep with glowing eyes watch from the fence line. The double holds a beer and does not blink." },
      { who: 'marcus', text: "You are not me. You are the rabbit." },
      { who: 'bunny', text: "Maybe. Maybe the rabbit is just you in a mask, the same as Danny." },
      { who: 'narr', text: "Marcus wakes up. The beer is warm. The mask is on the table. He puts it in the drawer and goes to work." },
      { who: 'narr', text: "<b>Marcus vs Marcus. The end.</b>" }
    ], function () { playEpilogue(function () { endingPlaying = false; showEnding(); }); });
  });
}

/* Epilogue (Leon, 2026-12-25): Marcus puts on the mask, invites Elmo over,
   Elmo hypnotizes Clyde and April, rabbit face paint. */
function playEpilogue(onDone) {
  Sound.resume();
  hideAllModals();
  if (battle) { battle.active = false; battle.paused = false; }
  clearInputs();
  Sound.music('camp');
  var MASK = '/img/marcus-mayham/epilogue-mask.svg';
  var ELMO = '/img/marcus-mayham/epilogue-elmo.svg';
  var PAINT = '/img/marcus-mayham/epilogue-paint.svg';
  playCutscene([
    { who: 'narr', img: MASK, alt: 'Marcus alone on his porch at night, putting on a cracked white rabbit mask', text: "Epilogue. A week later, Rineyville, Kentucky. The drawer is open. Marcus is alone on the porch, and the mask is in his hands." },
    { who: 'marcus', img: MASK, alt: 'Marcus putting on the rabbit mask', text: "Just to see. That's all. Just to see if it still fits." },
    { who: 'narr', img: MASK, alt: 'Marcus wearing the rabbit mask under the porch light', text: "It fits. The park goes quiet in a way it never does. Marcus sits there a long time, looking out at the woods." },
    { who: 'marcus', img: MASK, alt: 'Marcus in the mask, looking toward the woods', text: "Elmo. Come on over. I got something to show you." },
    { who: 'narr', img: ELMO, alt: 'Elmo, an old man with a lantern, walking out of the woods toward the porch', text: "Elmo lives out in the woods past the fence line. Nobody invites Elmo over. Elmo comes anyway, lantern swinging, like he was already on his way." },
    { who: 'elmo', img: ELMO, alt: 'Elmo arriving with his lantern', text: "You put it on, then. Well. A mask like that wants company, Marcus." },
    { who: 'marcus', img: ELMO, alt: 'Elmo on the path, Marcus masked on the porch', text: "Clyde and April are coming by. Can you... do that thing you do? The quiet thing." },
    { who: 'elmo', img: ELMO, alt: 'Elmo smiling in the lantern light', text: "Hypnotize them? Son, I don't put folks under. I just show them where they already are." },
    { who: 'narr', img: PAINT, alt: 'Clyde and April in a trance with rabbit face paint, Marcus masked beside them, Elmo watching', text: "Clyde and April arrive laughing. Then Elmo lifts the lantern, and his voice goes soft and slow, and the laughing stops. Their eyes go half closed. Nobody is scared. That's the strange part." },
    { who: 'elmo', img: PAINT, alt: 'Elmo hypnotizing Clyde and April', text: "There you are. Both of you. Right where the rabbit left you." },
    { who: 'narr', img: PAINT, alt: 'Clyde and April wearing rabbit face paint, standing with Marcus in the mask', text: "When the lantern comes down, Clyde and April are wearing rabbit face paint — white faces, whiskers, long ears painted up their foreheads. Neither one remembers sitting for it. Neither one wipes it off." },
    { who: 'april', img: PAINT, alt: 'April in rabbit face paint, calm', text: "I feel... fine. Why do I feel fine?" },
    { who: 'clyde', img: PAINT, alt: 'Clyde in rabbit face paint, calm', text: "Don't look at me. I ain't taking mine off neither." },
    { who: 'marcus', img: PAINT, alt: 'Marcus in the mask standing with Clyde and April in rabbit paint', text: "See? Company." },
    { who: 'narr', img: PAINT, alt: 'Marcus, Clyde and April together at night, Elmo watching from the shadows', text: "Elmo walks back into the woods without saying goodbye. The three of them stand on the porch a while longer, watching the tree line. <b>To be continued — Live or Let Die.</b>" }
  ], function () {
    save.epilogueSeen = true; persist();
    if (onDone) onDone();
  });
}

function showEnding() {
  endingPlaying = false;
  ['title', 'heroSelect', 'customSetup', 'camp', 'cutscene'].forEach(function (id) { $(id).classList.add('hidden'); });
  $('battleUI').classList.add('hidden');
  $('stageCard').classList.add('hidden'); $('stageCard').classList.remove('on');
  screen = 'ending';
  hideAllModals();
  var stats = save.stats;
  $('endStats').innerHTML =
    '<span><i>TOTAL KOs</i>' + fmt(stats.kos) + '</span>' +
    '<span><i>TIME PLAYED</i>' + fmtTime(stats.time) + '</span>' +
    '<span><i>FINAL LEVEL</i>' + save.level + '</span>' +
    '<span><i>WEAPON</i>' + esc(weaponDisplay(save.weaponLv)) + ' · LV ' + save.weaponLv + '</span>' +
    '<span><i>BEST COMBO</i>' + fmt(stats.bestCombo) + '</span>' +
    '<span><i>DEATHS</i>' + fmt(stats.deaths) + '</span>';
  $('ending').classList.remove('hidden'); $('ending').scrollTop = 0;
  Sound.music('camp'); Sound.play('win');
}

/* ---------------- pause & how-to ---------------- */
function openHow(fromPause) {
  howFromPause = !!fromPause;
  if (howFromPause) $('pause').classList.add('hidden');
  $('howto').classList.remove('hidden'); $('howto').scrollTop = 0;
  Sound.play('ui');
}
function closeHow() {
  if ($('howto').classList.contains('hidden')) return;
  $('howto').classList.add('hidden');
  if (howFromPause) {
    howFromPause = false;
    if (battle && battle.paused) $('pause').classList.remove('hidden');
  } else Sound.play('ui');
}
function pauseBattle() {
  if (!battle || screen !== 'battle' || !battle.active || battle.paused || battle.over) return;
  battle.paused = true; clearInputs(); updateSoundUI();
  $('pause').classList.remove('hidden'); $('pause').scrollTop = 0;
  Sound.play('ui');
}
function resumeBattle() {
  if (!battle || !battle.paused) return;
  battle.paused = false; lastTs = 0;
  $('pause').classList.add('hidden'); $('howto').classList.add('hidden'); howFromPause = false;
  Sound.resume();
}

function buildMinimap() {
  var cv = $('minimap'); if (!cv) return;
  cv.width = 300; cv.height = 200;
  if (battle) { battle.mapCtx = cv.getContext('2d'); battle.mapT = 1; }
}

/* ---------------- event wiring & boot ---------------- */
function bindEvents() {
  /* sound */
  $('btnSoundTitle').addEventListener('click', toggleSound);
  $('campSound').addEventListener('click', toggleSound);
  $('btnPauseSound').addEventListener('click', toggleSound);
  /* title */
  $('btnContinue').addEventListener('click', function () { Sound.resume(); Sound.play('ui'); openCamp(); });
  $('btnNew').addEventListener('click', function () { Sound.resume(); Sound.play('ui'); startNewCampaign(); });
  $('btnHow').addEventListener('click', function () { openHow(false); });
  /* custom battle setup */
  $('btnCustom').addEventListener('click', function () { Sound.resume(); Sound.play('ui'); openCustomSetup(); });
  $('btnCustomBack').addEventListener('click', function () { Sound.play('ui'); openTitle(); });
  $('btnCustomTitle').addEventListener('click', function () { Sound.play('ui'); openTitle(); });
  function customPick(containerId, attr, field) {
    $(containerId).addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[' + attr + ']') : null;
      if (!btn) return;
      custom[field] = btn.getAttribute(attr);
      if (field === 'captures') custom.captures = parseInt(custom[field], 10) || 2;
      Sound.play('ui');
      renderCustomSetup();
    });
  }
  customPick('csModes', 'data-cs-mode', 'mode');
  customPick('csHeroes', 'data-cs-hero', 'hero');
  customPick('csFields', 'data-cs-field', 'field');
  customPick('csDiffs', 'data-cs-diff', 'diff');
  customPick('csCaptures', 'data-cs-captures', 'captures');
  $('btnCustomStart').addEventListener('click', startCustomBattle);
  /* fighter select (new campaign, before the story) */
  $('btnHeroBack').addEventListener('click', function () { Sound.play('ui'); openTitle(); });
  $('heroPickList').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-hero]') : null;
    if (!btn) return;
    pickOpeningHero(btn.getAttribute('data-hero'));
  });
  /* cutscene */
  $('cutNext').addEventListener('click', function (e) { e.stopPropagation(); nextCutscene(); });
  $('cutSkip').addEventListener('click', function (e) { e.stopPropagation(); Sound.play('ui'); finishCutscene(); });
  $('cutscene').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button, a')) return; nextCutscene(); });
  /* camp */
  $('btnCampTitle').addEventListener('click', function () { Sound.play('ui'); openTitle(); });
  $('btnForge').addEventListener('click', doForge);
  $('heroList').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-hero]') : null;
    if (!btn) return;
    doHero(btn.getAttribute('data-hero'));
  });
  $('attrList').addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('[data-attr]') : null;
    if (!btn || btn.disabled) return;
    doAttr(btn.getAttribute('data-attr'));
  });
  /* how-to */
  $('btnHowX').addEventListener('click', closeHow);
  $('btnHowClose').addEventListener('click', closeHow);
  $('howto').addEventListener('click', function (e) { if (e.target === this) closeHow(); });
  /* pause */
  $('btnBattlePause').addEventListener('click', function () { pauseBattle(); });
  $('btnResume').addEventListener('click', resumeBattle);
  $('btnPauseHow').addEventListener('click', function () { openHow(true); });
  $('btnRestart').addEventListener('click', function () {
    if (!battle) return;
    var idx = battle.stageIdx, stageRef = battle.stage, wasCustom = !!battle.isCustom;
    Sound.play('ui');
    if (wasCustom) startBattle(idx, stageRef); else startBattle(idx);
  });
  $('btnQuitCamp').addEventListener('click', function () {
    var wasCustom = !!(battle && battle.isCustom);
    Sound.play('ui'); hideAllModals();
    if (battle) { battle.active = false; battle.paused = false; }
    if (wasCustom) openCustomSetup(); else openCamp();
  });
  /* ending */
  $('btnEndAgain').addEventListener('click', function () { hideAllModals(); Sound.resume(); Sound.play('ui'); startNewCampaign(true); });
  $('btnEndTitle').addEventListener('click', function () { Sound.play('ui'); openTitle(); });
  /* extra keyboard: close the field guide first */
  window.addEventListener('keydown', function (e) {
    if (e.code === 'Escape' && !$('howto').classList.contains('hidden')) { e.preventDefault(); closeHow(); }
  });
}

function init() {
  loadSave();
  canvas = $('game'); ctx = canvas.getContext('2d');
  resizeCanvas();
  buildMinimap();
  initInput();
  bindEvents();
  function onResize() {
    resizeCanvas();
    if (battle && screen === 'battle' && battle.ground) { try { renderBattle(0); } catch (e) {} }
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 130); });
  document.addEventListener('pointerdown', function () { Sound.resume(); }, { passive: true });
  openTitle();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();

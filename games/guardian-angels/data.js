// GUARDIAN ANGEL — ranks, skills, achievements, and deployment data.

export const RANKS = [
  { code: 'E-1', title: 'Airman Basic', short: 'AB', stripes: 0, star: 0, sub: 'The first stripe is not given. It is carried.' },
  { code: 'E-2', title: 'Airman', short: 'Amn', stripes: 1, star: 0, sub: 'You showed up. Now show that you can be trusted.' },
  { code: 'E-3', title: 'Airman First Class', short: 'A1C', stripes: 2, star: 0, sub: 'Your hands are getting steadier.' },
  { code: 'E-4', title: 'Senior Airman', short: 'SrA', stripes: 3, star: 0, sub: 'The team looks for you first.' },
  { code: 'E-5', title: 'Staff Sergeant', short: 'SSgt', stripes: 4, star: 1, sub: 'You teach by doing, not by talking.' },
  { code: 'E-6', title: 'Technical Sergeant', short: 'TSgt', stripes: 5, star: 1, sub: 'Your hands have carried the weight. Retirement is now yours to choose.' },
  { code: 'E-7', title: 'Master Sergeant', short: 'MSgt', stripes: 6, star: 1, sub: 'You keep the standard when nobody is watching.' },
  { code: 'E-8', title: 'Senior Master Sergeant', short: 'SMSgt', stripes: 7, star: 1, sub: 'You build the people who will replace you.' },
  { code: 'E-9', title: 'Chief Master Sergeant', short: 'CMSgt', stripes: 8, star: 1, sub: 'The whole team is yours to serve.' },
  { code: 'E-9', title: 'Command Chief Master Sergeant', short: 'CCM', stripes: 8, star: 2, sub: 'The top of the ladder. Still the first one on the rope.' }
];

export const SKILLS = [
  { id: 'rescue', name: 'Steady Hands', desc: 'Each level cuts stabilization time by 14%.', max: 4 },
  { id: 'endurance', name: 'Iron Lungs', desc: '+15 health and +15 wind at each level.', max: 4 },
  { id: 'nerve', name: 'Cool Under Fire', desc: '-9% hazard damage and +0.14s warning at each level.', max: 4 },
  { id: 'carry', name: 'Strong Back', desc: '+7% carry speed at each level. Steadier footing.', max: 4 }
];

export const ACHIEVEMENTS = [
  { tier: 'bronze', name: 'First Light', desc: 'Begin your career as an Airman Basic.', pts: 10 },
  { tier: 'silver', name: 'That Others May Live', desc: 'Complete your first rescue and earn a promotion.', pts: 25 },
  { tier: 'gold', name: 'Command Chief', desc: 'Reach Command Chief Master Sergeant.', pts: 50 }
];

export const SAVE_KEY = 'ga_save_v1';
export const SITE_GAME_ID = 'guardian-angels';

export function defaultSave() {
  return {
    v: 1, started: false, rankIndex: 0, completed: [], servicePoints: 0,
    totalRescues: 0, totalTime: 0, totalScore: 0, damaged: 0, bestTimes: {},
    skills: { rescue: 0, endurance: 0, nerve: 0, carry: 0 },
    settings: { sound: true, haptics: true, invertY: false, sensitivity: 1, quality: 'auto' },
    retired: false, retiredRank: null, commandChief: false, endingSeen: false,
    earnedAch: { bronze: false, silver: false, gold: false }
  };
}

export function normalizeSave(raw) {
  const base = defaultSave();
  if (!raw || typeof raw !== 'object') return base;
  const s = Object.assign(base, raw);
  s.settings = Object.assign(base.settings, raw.settings || {});
  s.skills = Object.assign({ rescue: 0, endurance: 0, nerve: 0, carry: 0 }, raw.skills || {});
  s.earnedAch = Object.assign({ bronze: false, silver: false, gold: false }, raw.earnedAch || {});
  s.rankIndex = Math.max(0, Math.min(9, parseInt(s.rankIndex, 10) || 0));
  s.servicePoints = Math.max(0, parseInt(s.servicePoints, 10) || 0);
  s.totalRescues = Math.max(0, parseInt(s.totalRescues, 10) || 0);
  s.totalTime = Math.max(0, Number(s.totalTime) || 0);
  s.totalScore = Math.max(0, parseInt(s.totalScore, 10) || 0);
  s.damaged = Math.max(0, Number(s.damaged) || 0);
  s.completed = Array.isArray(s.completed) ? [...new Set(s.completed.map(Number).filter(n => n >= 0 && n <= 8))].sort((a, b) => a - b) : [];
  if (!s.bestTimes || typeof s.bestTimes !== 'object') s.bestTimes = {};
  for (const sk of SKILLS) s.skills[sk.id] = Math.max(0, Math.min(sk.max, parseInt(s.skills[sk.id], 10) || 0));
  s.settings.sensitivity = Math.max(0.5, Math.min(2, Number(s.settings.sensitivity) || 1));
  if (!['auto', 'high', 'saver'].includes(s.settings.quality)) s.settings.quality = 'auto';
  s.settings.sound = s.settings.sound !== false;
  s.settings.haptics = s.settings.haptics !== false;
  s.settings.invertY = s.settings.invertY === true;
  if (s.completed.length && !s.started) s.started = true;
  if (!s.started) s.completed = [];
  s.commandChief = s.rankIndex >= 9;
  if (s.retired && s.retiredRank == null) s.retiredRank = s.rankIndex;
  return s;
}

export function loadSave() {
  try { return normalizeSave(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')); }
  catch (e) { return defaultSave(); }
}
export function writeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); return true; } catch (e) { return false; }
}

export function rankLabel(i) {
  const r = RANKS[Math.max(0, Math.min(9, i))];
  return r.code + ' ' + r.title;
}

// Stylized, original rank device for the game UI. Not an official insignia.
export function emblemSvg(rankIndex) {
  const r = RANKS[Math.max(0, Math.min(9, rankIndex))];
  const stripes = r.stripes;
  let inner = '';
  if (stripes === 0) {
    inner += '<path d="M32 55 L50 46 L68 55" fill="none" stroke="#e8a33d" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>';
    inner += '<text x="50" y="73" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="15" fill="#ffd88a" letter-spacing="1">E-1</text>';
  } else {
    const step = stripes >= 7 ? 5 : 6.2;
    const top = 50 - ((stripes - 1) * step) / 2 - 6;
    for (let i = 0; i < stripes; i++) {
      const y = top + i * step;
      inner += `<path d="M31 ${y.toFixed(1)} L50 ${(y - 7).toFixed(1)} L69 ${y.toFixed(1)}" fill="none" stroke="${i === 0 ? '#ffd88a' : '#f1e5d2'}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    const starY = stripes >= 7 ? 80.5 : 79;
    const starPath = (cx, cy, rad) => {
      let d = '';
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5;
        const rr = k % 2 === 0 ? rad : rad * 0.44;
        d += (k ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1) + ' ';
      }
      return d + 'Z';
    };
    if (r.star === 1) inner += `<path d="${starPath(50, starY, 7.4)}" fill="#e8a33d" stroke="#ffe0a0" stroke-width=".8"/>`;
    if (r.star === 2) {
      inner += `<path d="${starPath(40.5, starY, 6.3)}" fill="#e8a33d" stroke="#ffe0a0" stroke-width=".8"/><path d="${starPath(59.5, starY, 6.3)}" fill="#e8a33d" stroke="#ffe0a0" stroke-width=".8"/>`;
      inner += '<path d="M17 55 Q13 79 36 91" fill="none" stroke="#e8a33d" stroke-width="2.2" stroke-linecap="round" opacity=".8"/><path d="M83 55 Q87 79 64 91" fill="none" stroke="#e8a33d" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>';
    }
  }
  return `<svg viewBox="0 0 100 100" role="img" aria-label="Stylized ${r.code} ${r.title} device">
    <circle cx="50" cy="50" r="47.5" fill="#0a1420" stroke="#b98a45" stroke-width="1.6"/>
    <circle cx="50" cy="50" r="41.5" fill="#101e2e" stroke="#38526c" stroke-width="1"/>
    <circle cx="50" cy="50" r="37" fill="none" stroke="#e8a33d" stroke-width=".7" opacity=".34"/>
    ${inner}
  </svg>`;
}

export const STRIKE_DEFS = {
  ember:     { toast: 'FIREBALL — MOVE!',        color: 0xff8a3c, ring: 0xff7a2e, particle: 'fire',  flash: 0.22, sfx: 'boom' },
  avalanche: { toast: 'ICE FALL — MOVE!',        color: 0xd8efff, ring: 0x8fc9f2, particle: 'snow',  flash: 0.15, sfx: 'crash' },
  surge:     { toast: 'WALL OF WATER — MOVE!',   color: 0x65d6e8, ring: 0x3fb6d9, particle: 'water', flash: 0.12, sfx: 'wave' },
  firestorm: { toast: 'FLARE-UP — MOVE!',        color: 0xff7a2e, ring: 0xff5a1f, particle: 'fire',  flash: 0.28, sfx: 'boom' },
  debris:    { toast: 'DEBRIS — MOVE!',          color: 0xffb066, ring: 0xe08a3a, particle: 'dust',  flash: 0.12, sfx: 'crash' },
  lightning: { toast: 'LIGHTNING — MOVE!',       color: 0xbfe9ff, ring: 0x86d4ff, particle: 'spark', flash: 0.78, sfx: 'zap' },
  mortar:    { toast: 'INCOMING — MOVE!',        color: 0xff7b3d, ring: 0xff4a24, particle: 'fire',  flash: 0.36, sfx: 'boom' }
};

export const ZONE_DEFS = {
  fire:  { color: 0xff6a22, glow: 0xff5a1a, dmg: 10, spark: 'ember', additive: true,  label: 'FIRE' },
  ice:   { color: 0xbfeaff, glow: 0x7fc8ff, dmg: 8,  spark: 'snow',  additive: true,  label: 'COLD' },
  surf:  { color: 0x58cfe0, glow: 0x2ea6c0, dmg: 9,  spark: 'spray', additive: false, label: 'SURF' },
  dust:  { color: 0xd6a26a, glow: 0xa87848, dmg: 8,  spark: 'dust',  additive: false, label: 'DUST' }
};

export function skillEffects(save) {
  const s = save.skills;
  return {
    stabilizeTime: 2.9 * Math.pow(0.86, s.rescue),
    maxHealth: 100 + 15 * s.endurance,
    maxStamina: 100 + 15 * s.endurance,
    hazardMult: 1 - 0.09 * s.nerve,
    warnBonus: 0.14 * s.nerve,
    carryMult: 1 + 0.07 * s.carry
  };
}

export const OPS = [];

// 01 — E-1 Airman Basic → E-2 Airman
OPS.push({
  id: 'first-light', title: 'First Light', location: 'Desert training range · Nevada', time: '1840 local', weather: 'Dust and fading light',
  kicker: 'Operation 01 · E-1 Airman Basic', hazardName: 'Fuel-fed fireballs', par: 115,
  teaser: 'A training helicopter is down on the ridge during a live-fire exercise, with a real injury aboard. An OPFOR team never got the ceasefire. You are an Airman Basic. Your hands are shaking. Go anyway.',
  story: [
    'You have been in the pipeline for months. Tonight the call is not a drill. A range helicopter clipped the ridge and slid into the wash during a live-fire exercise. The range is still hot: an opposing-force team on the far ridge never got the ceasefire call, and their rounds are cracking over the wreck. One pilot is hurt and cannot walk out.',
    'A senior PJ walks with you to the edge of the dust. Behind you, a Combat Rescue Officer, a Combat Controller, and a Security Forces defender take their positions. “I will be on the radio,” he says. “The rope is yours. They will keep heads down. You keep her alive.” Then he steps back and lets you go first.'
  ],
  note: 'Courage is not loud. It is a shaking hand that reaches out anyway.',
  radioIn: { who: 'Senior', text: 'First Light, this is Senior. I have you on the scope. Hostiles are firing from the wreck and the pilot is hurt but talking. Return fire. Let your team work. She has a bad bleed in her right thigh. Get to her, treat the wound, and bring her to the LZ.' },
  lines: {
    pickup: { who: 'Senior', text: 'Good. Tourniquet is holding. Bag stays low, back straight. Bring her home.' },
    deliver: [{ who: 'Capt. Marsh', text: 'You never let go. Thank you.' }],
    all: { who: 'Senior', text: 'First Light, you are clear. That is a rescue.' }, low: { who: 'Senior', text: 'You are hurt. Step out of the fire and breathe. Then go again.' }
  },
  hazard: { types: ['ember'], freq: 6.4, warn: 2.2, damage: 24, radius: 2.8 },
  zones: [{ x: -9.5, z: -12.5, r: 3.0, kind: 'fire' }, { x: -4.2, z: -14.0, r: 2.2, kind: 'fire' }],
  theme: {
    skyTop: 0x172b4c, skyHorizon: 0xf09a58, skyBottom: 0x3a2417, sun: 0xffd08a, sunDir: [-0.5, 0.16, -0.78], sunPower: 420, sunGlow: 0.6,
    fog: 0x8a5a3a, fogDensity: 0.012, ambient: 0x5a4a44, ambientI: 0.75, hemiSky: 0xffb072, hemiGround: 0x3b2a22, hemiI: 0.85,
    dir: 0xffb06a, dirI: 2.5, stars: 0.18, cloud: 0.55, exposure: 1.04,
    ground: [0xb88050, 0x9a6a42, 0x745033], rock: 0x765a46, rock2: 0x564234, accent: 0xe8a33d, backdrop: 'mesa', lamp: 38,
    particles: { kind: 'dust', count: 420, color: 0xffc98a, size: 0.075, speed: 1.1, wind: [1.5, 0.15, 0.45], opacity: 0.5, additive: false }
  },
  terrain: { seed: 11, base: 0.6, amp: 0.5, sx: 0.008, sz: 0.004, bounds: 42 },
  scatter: { count: 44, kinds: ['rock', 'cactus', 'shrub', 'rock', 'shrub'], trees: 0 },
  setPiece: { type: 'heli', x: -7, z: -10, rot: 0.35, scale: 1.0 },
  survivors: [{ name: 'Capt. Elena Marsh', role: 'Pilot, range helicopter', pos: [1.5, -5.0], wound: { label: 'Arterial bleed', where: 'right thigh', region: 'thigh', steps: [{ btn: 'Tourniquet', full: 'Apply tourniquet, high and tight' }, { btn: 'Dressing', full: 'Press a dressing over the wound' }, { btn: 'Check pulse', full: 'Check the pulse below the knee' }], radio: 'Elena has an arterial bleed in her right thigh. Tourniquet high and tight, then a pressure dressing.' } }],
  lz: { x: 2, z: 22 }, spawn: { x: 2, z: 27, yaw: 0 }
});

// 02 — E-2 Airman → E-3 Airman First Class
OPS.push({
  id: 'white-edge', title: 'The White Edge', location: 'Alpine ridge · Cascade Range', time: '0510 local', weather: 'Dawn snow, hard crust',
  kicker: 'Operation 02 · E-2 Airman', hazardName: 'Icefall and avalanche', par: 170,
  teaser: 'Two climbers are stranded above the tree line after a cornice broke. The ice is moving, and armed fighters are climbing toward them. You have one litter and two names.',
  story: [
    'A climbing pair radioed from the north face when the snow gave way. One is bruised and shocked. The other has a badly hurt leg. The helicopter can hold a hover for only a few minutes at this altitude. An armed patrol has spotted the wreck and is moving up through the rocks toward the climbers.',
    'Your squad is on the snow with you: a Combat Rescue Officer on the net, a Combat Controller calling the air, a Security Forces defender, and a Special Reconnaissance sniper on the flank. The first rule on ice is simple: do not become the second casualty. The second rule is harder. Go slowly enough to come back.'
  ],
  note: 'Strength is not refusing to feel the cold. It is feeling it and still kneeling down beside someone else.',
  radioIn: { who: 'Senior', text: 'White Edge, weather is closing. Two climbers on the ridge and armed hostiles moving up the rocks. Your CRO, a Combat Controller, Security Forces, and an SR sniper are on the ground with you. Watch the blue-white rings on the snow. When the slope talks, move. I need both of them.' },
  lines: {
    pickup: { who: 'Senior', text: 'Chest sealed. You have got them. Slow is smooth, smooth is fast.' },
    deliver: [{ who: 'Maya Chen', text: 'I thought the mountain had us.' }, { who: 'Jonah Pike', text: 'You came back for me too. I heard you coming.' }],
    all: { who: 'Senior', text: 'Both souls accounted for. White Edge, come home.' }, low: { who: 'Senior', text: 'Your lips are blue. Keep moving and get warm. I am not losing you too.' }
  },
  hazard: { types: ['avalanche'], freq: 4.9, warn: 2.35, damage: 26, radius: 3.0 },
  zones: [{ x: -22, z: -11, r: 2.6, kind: 'ice' }, { x: 15, z: -15, r: 2.4, kind: 'ice' }, { x: -8, z: -2, r: 2.2, kind: 'ice' }],
  theme: {
    skyTop: 0x0e2440, skyHorizon: 0xd8b4aa, skyBottom: 0x5a6b80, sun: 0xffe1b8, sunDir: [-0.36, 0.28, -0.86], sunPower: 520, sunGlow: 0.5,
    fog: 0xa7bfd2, fogDensity: 0.011, ambient: 0x71869c, ambientI: 0.85, hemiSky: 0xe6d5cd, hemiGround: 0x6f879c, hemiI: 0.95,
    dir: 0xffdfbe, dirI: 2.1, stars: 0.12, cloud: 0.5, exposure: 1.0,
    ground: [0xdde8f1, 0xb9cee0, 0x91acc4], rock: 0x5c7082, rock2: 0x44566a, accent: 0x9edbe8, backdrop: 'alpine', snowcap: true, lamp: 46,
    particles: { kind: 'snow', count: 760, color: 0xffffff, size: 0.075, speed: 1.6, wind: [-0.9, -1.3, 0.3], opacity: 0.86, additive: false }
  },
  terrain: { seed: 23, base: 0.85, amp: 0.68, sx: 0.004, sz: -0.003, bounds: 42 },
  scatter: { count: 54, kinds: ['pine', 'pine', 'rock', 'ice', 'rock'], trees: 26 },
  setPiece: { type: 'heli', x: -5, z: -15, rot: -0.42, scale: 0.95 },
  survivors: [{ name: 'Maya Chen', role: 'Climber', pos: [-17, -7], wound: { label: 'Sucking chest wound', where: 'left chest', region: 'chest', steps: [{ btn: 'Chest seal', full: 'Press a chest seal over the wound' }, { btn: 'Check air', full: 'Check breathing and seal the edges' }, { btn: 'Keep warm', full: 'Wrap them warm against the cold' }], radio: 'Maya has a sucking chest wound. Chest seal first, then check her breathing.' } }, { name: 'Jonah Pike', role: 'Climber', pos: [10, -24.5], wound: { label: 'Open leg fracture', where: 'left shin', region: 'leg', steps: [{ btn: 'Splint', full: 'Splint the shin above and below' }, { btn: 'Dressing', full: 'Cover the open wound' }, { btn: 'Pad boot', full: 'Pad the boot and check the toes' }], radio: 'Jonah has an open fracture in his left shin. Splint it, then cover the wound.' } }],
  lz: { x: 0, z: 21 }, spawn: { x: 0, z: 27, yaw: 0 }
});

// 03 — E-3 Airman First Class → E-4 Senior Airman
OPS.push({
  id: 'high-water', title: 'High Water', location: 'Redrock Wash · Utah', time: '2245 local', weather: 'Thunderstorm and flash flooding',
  kicker: 'Operation 03 · E-3 Airman First Class', hazardName: 'Flash flood surges', par: 185,
  teaser: 'A storm turned the canyon wash into a river in twelve minutes. A stranded truck. Two hikers. Armed looters are wading toward the truck, and the water is coming back in waves.',
  story: [
    'The hikers climbed onto the roof of their truck when the wash rose. Now the truck is tilted on a sandbar and the next surge is already building upstream. Armed men with rifles are crossing the wash toward the stranded pair.',
    'Your team is already on the bank: a Combat Rescue Officer running the rescue, a Combat Controller calling the net, and a Security Forces defender with a rifle. Fast water does not care how strong you are. It cares whether you respect it. Read the ground. Move between the waves. Bring them both to high ground.'
  ],
  note: 'The river does not negotiate. You do not argue with it. You listen, you time it, and you carry your people through.',
  radioIn: { who: 'Senior', text: 'High Water, I have two warm bodies on the truck roof. Armed hostiles are crossing the wash toward them. Blue-green rings are a surge. Your CRO, Combat Controller, and Security Forces defender are on the bank. Get in, get them steady, get out.' },
  lines: {
    pickup: { who: 'Senior', text: 'Hold them tight. The wash is pulling at your boots. Do not rush the crossing.' },
    deliver: [{ who: 'Ruben Ortiz', text: 'My sister is still out there. Please do not stop.' }, { who: 'Maya Ortiz', text: 'You came back through that water for both of us.' }],
    all: { who: 'Senior', text: 'Both above the waterline. High Water, you are done.' }, low: { who: 'Senior', text: 'You are banged up. Get out of the wash and get your wind back.' }
  },
  hazard: { types: ['surge'], freq: 4.6, warn: 1.95, damage: 26, radius: 3.2 },
  zones: [{ x: 10, z: -8, r: 2.8, kind: 'surf' }, { x: -8, z: -10, r: 2.6, kind: 'surf' }, { x: 1, z: 9, r: 2.2, kind: 'surf' }],
  theme: {
    skyTop: 0x0a1a28, skyHorizon: 0x3b6a78, skyBottom: 0x13262f, sun: 0x9fd7dd, sunDir: [0.3, 0.36, -0.82], sunPower: 70, sunGlow: 0.22,
    fog: 0x1d3642, fogDensity: 0.015, ambient: 0x40525e, ambientI: 0.85, hemiSky: 0x6e99a8, hemiGround: 0x16262e, hemiI: 0.85,
    dir: 0x8fb6c4, dirI: 1.8, stars: 0, cloud: 0.95, exposure: 1.03,
    ground: [0x5b6a66, 0x435451, 0x776a56], rock: 0x44505a, rock2: 0x333e48, accent: 0x6bd7e8, backdrop: 'mesa', lamp: 58,
    particles: { kind: 'rain', count: 620, color: 0xaad4e0, size: 0.045, speed: 15, wind: [-2.0, -15, -1.2], opacity: 0.34, additive: false }
  },
  terrain: { seed: 37, base: 0.5, amp: 0.58, sx: -0.004, sz: 0.003, bounds: 42 },
  scatter: { count: 46, kinds: ['rock', 'shrub', 'rock', 'drift', 'shrub'], trees: 0 },
  setPiece: { type: 'truck', x: 3, z: -11, rot: 0.5, scale: 1.0, color: 0xc9c5b4, stripe: 0xe8a33d },
  survivors: [{ name: 'Ruben Ortiz', role: 'Hiker', pos: [17, -6], wound: { label: 'Deep cuts', where: 'left arm', region: 'arm', steps: [{ btn: 'Dressing', full: 'Press a dressing on the arm' }, { btn: 'Wrap', full: 'Wrap the arm to hold the pad' }, { btn: 'Sling', full: 'Sling the arm across the chest' }], radio: 'Ruben has deep cuts on his left arm. Pressure dressing, wrap it, then sling it.' } }, { name: 'Maya Ortiz', role: 'Hiker', pos: [-16, -15.5], wound: { label: 'Hypothermia', where: 'cold and shaking', region: 'chest', steps: [{ btn: 'Dry gear', full: 'Remove the wet outer gear' }, { btn: 'Warm wrap', full: 'Wrap them in the warm blanket' }, { btn: 'Check pulse', full: 'Check the pulse and keep them talking' }], radio: 'Maya is hypothermic. Get her out of the wet gear and wrap her warm.' } }],
  lz: { x: 0, z: 22 }, spawn: { x: -2, z: 27, yaw: 0.05 }
});

// 04 — E-4 Senior Airman → E-5 Staff Sergeant
OPS.push({
  id: 'smoke-line', title: 'Smoke Line', location: 'Pine Ridge · Wildfire sector 7', time: '1630 local', weather: 'Wind-driven smoke, 40 C',
  kicker: 'Operation 04 · E-4 Senior Airman', hazardName: 'Blowups and firestorm', par: 190,
  teaser: 'A fireline crew is cut off below the ridge. The wind just shifted. Armed fighters are moving through the smoke toward the engine. Two people are still inside the black.',
  story: [
    'The fire jumped the line at 1540 and ran uphill faster than anyone could walk. Two firefighters are pinned below the ridge near their engine. The rest of the crew got out on foot. A militia fireteam is using the smoke as cover and closing on the engine.',
    'A CRO, a Combat Controller, a Security Forces defender, and an SR sniper are with you in the smoke. Heat does not make you brave. It only shows you what you already are. Keep low. Read the wind. Do not stand where the fire wants to go.'
  ],
  note: 'Nobody remembers who had the loudest voice on the smoke line. They remember who stayed and who carried the bag.',
  radioIn: { who: 'Senior', text: 'Smoke Line, I have two firefighters pinned near the engine. Armed hostiles are moving through the smoke toward them. Orange rings are flare-ups. Your team is in the smoke with you. Return fire and keep your head on a swivel.' },
  lines: {
    pickup: { who: 'Senior', text: 'Low and steady. The smoke will lie to you. Trust your feet.' },
    deliver: [{ who: 'Dana Whitfield', text: 'Luis is still down there. I would not leave him.' }, { who: 'Luis Romero', text: 'You walked into that black without a second thought.' }],
    all: { who: 'Senior', text: 'Both firefighters out of the black. That is the standard.' }, low: { who: 'Senior', text: 'You are overheating. Get clear of the smoke. I need you upright.' }
  },
  hazard: { types: ['firestorm'], freq: 4.3, warn: 1.95, damage: 28, radius: 3.1 },
  zones: [{ x: -8, z: -15.5, r: 3.2, kind: 'fire' }, { x: -0.5, z: -15.5, r: 2.6, kind: 'fire' }, { x: 9, z: -5, r: 2.4, kind: 'fire' }, { x: -14, z: 3, r: 2.2, kind: 'fire' }],
  theme: {
    skyTop: 0x1b1210, skyHorizon: 0xd4541e, skyBottom: 0x2a150d, sun: 0xff7a2c, sunDir: [0.45, 0.12, -0.72], sunPower: 220, sunGlow: 0.85,
    fog: 0x572a18, fogDensity: 0.017, ambient: 0x5c4034, ambientI: 0.95, hemiSky: 0xff8a45, hemiGround: 0x2a1710, hemiI: 0.85,
    dir: 0xff8a4a, dirI: 2.3, stars: 0, cloud: 0.9, exposure: 1.0,
    ground: [0x44312a, 0x2e211c, 0x6a432b], rock: 0x2e2420, rock2: 0x211a17, accent: 0xff7a2e, backdrop: 'ridge', lamp: 60,
    particles: { kind: 'embers', count: 540, color: 0xff9a3c, size: 0.075, speed: 1.5, wind: [0.9, 1.7, 0.35], opacity: 0.85, additive: true }
  },
  terrain: { seed: 41, base: 0.6, amp: 0.68, sx: 0.005, sz: 0.004, bounds: 42 },
  scatter: { count: 50, kinds: ['dead', 'dead', 'rock', 'dead', 'shrub'], trees: 28, charred: true },
  setPiece: { type: 'truck', x: -4, z: -13, rot: 0.2, scale: 1.05, color: 0x9a2b24, stripe: 0xf2c15a },
  survivors: [{ name: 'Dana Whitfield', role: 'Firefighter', pos: [-19, -7], wound: { label: 'Burn', where: 'right hand and wrist', region: 'arm', steps: [{ btn: 'Cool', full: 'Cool the burn with clean water' }, { btn: 'Dressing', full: 'Cover with a loose burn dressing' }, { btn: 'Wrap', full: 'Wrap the hand and check feeling' }], radio: 'Dana has burns on her right hand and wrist. Cool it, cover it loose, and check her fingers.' } }, { name: 'Luis Romero', role: 'Firefighter', pos: [15, -19.5], wound: { label: 'Smoke in lungs', where: 'airway', region: 'chest', steps: [{ btn: 'Airway', full: 'Clear the airway and sit them up' }, { btn: 'Oxygen', full: 'Give oxygen from the bag' }, { btn: 'Check air', full: 'Listen to the chest and check breathing' }], radio: 'Luis has smoke in his lungs. Sit him up, clear the airway, and get oxygen on him.' } }],
  lz: { x: 1, z: 22 }, spawn: { x: 1, z: 27, yaw: 0 }
});

// 05 — E-5 Staff Sergeant → E-6 Technical Sergeant
OPS.push({
  id: 'long-night', title: 'The Long Night', location: 'St. Anne Clinic · Earthquake zone', time: '0315 local', weather: 'Dust, darkness, aftershocks',
  kicker: 'Operation 05 · E-5 Staff Sergeant', hazardName: 'Falling debris', par: 195,
  teaser: 'The clinic folded in on itself at 0250. Two people are alive inside the rubble. Armed looters are moving through the broken streets toward the clinic. The power is gone. Every aftershock brings more concrete down.',
  story: [
    'You were off duty when the quake hit. You put on your boots before the shaking stopped. The clinic night staff and one patient are somewhere in the west wing. The fire department cannot get a heavy rig down the street. Armed looters are walking toward the rubble with flashlights and rifles.',
    'A Combat Rescue Officer is on the net with you. A Combat Controller is beside the rubble calling the air. A Security Forces defender is holding the street. Your flashlight shows only a few feet ahead. That is enough. Take the next few feet.'
  ],
  note: 'When you cannot see the whole staircase, you take the first step. That is faith with boots on.',
  inspired: 'Drawn from published accounts of PJ urban search and rescue after earthquakes, including the 2010 Haiti earthquake response.',
  radioIn: { who: 'Senior', text: 'Long Night, I have two life signs in the rubble. Hostiles are moving up the street toward you. Your CRO, Combat Controller, and Security Forces defender are on the cordon. Use your light. Orange rings are falling debris. When the dust drops, you move.' },
  lines: {
    pickup: { who: 'Senior', text: 'Splint is set. Easy. Watch your back. That whole wall is leaning.' },
    deliver: [{ who: 'Nora Alvarez', text: 'Samir is still in there. He was calling for help.' }, { who: 'Samir Patel', text: 'I counted the aftershocks. I knew someone would come.' }],
    all: { who: 'Senior', text: 'Both out of the rubble. Long Night, stand down.' }, low: { who: 'Senior', text: 'You are bleeding. Back out of the rubble and catch your breath.' }
  },
  hazard: { types: ['debris'], freq: 4.0, warn: 2.05, damage: 30, radius: 2.9 },
  zones: [{ x: -5, z: -13.5, r: 2.8, kind: 'dust' }, { x: 6, z: -14.5, r: 2.4, kind: 'dust' }, { x: -1, z: -3, r: 2.0, kind: 'dust' }],
  theme: {
    skyTop: 0x050b16, skyHorizon: 0x1e3046, skyBottom: 0x090c12, sun: 0x9fb9e0, sunDir: [0.35, 0.5, -0.78], sunPower: 700, sunGlow: 0.24,
    fog: 0x0e1722, fogDensity: 0.018, ambient: 0x334252, ambientI: 0.95, hemiSky: 0x506b8a, hemiGround: 0x0c1016, hemiI: 0.72,
    dir: 0xa9c3e8, dirI: 0.9, stars: 0.85, cloud: 0.22, exposure: 1.08,
    ground: [0x40474f, 0x2e343b, 0x524c45], rock: 0x3a3f45, rock2: 0x2a2f35, accent: 0xe8a33d, backdrop: 'city', lamp: 150,
    particles: { kind: 'ash', count: 380, color: 0xcbb9a6, size: 0.055, speed: 0.4, wind: [0.2, -0.45, 0.1], opacity: 0.5, additive: false }
  },
  terrain: { seed: 53, base: 0.5, amp: 0.34, sx: 0.002, sz: 0.002, bounds: 40 },
  scatter: { count: 42, kinds: ['rubble', 'rock', 'rubble', 'shrub'], trees: 0 },
  setPiece: { type: 'clinic', x: 0, z: -12, rot: 0.1, scale: 1.0 },
  survivors: [{ name: 'Nora Alvarez', role: 'Clinic nurse', pos: [-15, -3], wound: { label: 'Crush injury', where: 'left leg', region: 'leg', steps: [{ btn: 'Splint', full: 'Splint the leg and pad the knee' }, { btn: 'Check pulse', full: 'Check the pulse in her foot' }, { btn: 'Keep still', full: 'Keep the leg still and watch for shock' }], radio: 'Nora has a crush injury in her left leg. Splint it, check the pulse, and keep her still.' } }, { name: 'Samir Patel', role: 'Patient', pos: [13, -17.5], wound: { label: 'Head injury', where: 'neck pain', region: 'head', steps: [{ btn: 'C-spine', full: 'Hold the head and neck still' }, { btn: 'Bandage', full: 'Bandage the scalp wound' }, { btn: 'Pupils', full: 'Check the pupils and keep them awake' }], radio: 'Samir has a head injury and neck pain. Hold his head still, bandage the scalp, and check his pupils.' } }],
  lz: { x: -1, z: 21 }, spawn: { x: 0, z: 27, yaw: 0 }
});

// 06 — E-6 Technical Sergeant → E-7 Master Sergeant
OPS.push({
  id: 'riptide', title: 'Riptide', location: 'Blackrock Point · North Pacific', time: '0140 local', weather: 'Storm, lightning, heavy surf',
  kicker: 'Operation 06 · E-6 Technical Sergeant', hazardName: 'Lightning and breaking surf', par: 215,
  teaser: 'A trawler broke apart on the reef in a night storm. Two deckhands are in the sea beyond the breakwater, scared and going under. Armed smugglers are landing to reach the wreck. Swim out, calm them, and pull them from the water while rounds crack over the surf.',
  story: [
    'The boat lost power in the storm and drove onto the reef at Blackrock Point. The hull broke up. The deckhand and the captain were swept through the breakwater into the black water behind you, where the waves break over their heads. One is thrashing and shouting. The other has gone quiet and is slipping under. Armed smugglers are landing through the surf to strip the wreck, and they are shooting at anything that moves.',
    'A CRO leads the ground team. A Combat Controller owns the radio. A Security Forces defender and an SR sniper cover the shore. You have trained for this in cold water: get behind a panicked swimmer, talk them down, get flotation under their arms, and hold them up. You have been in this job long enough to know that luck is not a plan. Watch the sky. Bring them back one at a time.'
  ],
  note: 'Experience does not make you fearless. It makes you useful while you are afraid.',
  inspired: 'Drawn from published accounts of Air Force PJ water rescues: the 2007 Daytona Beach ocean hoist by the 920th Rescue Wing, the 2026 Atlantic sailor rescue by the 106th Rescue Wing, and the Hurricane Harvey flood hoists of 2017.',
  radioIn: { who: 'Senior', text: 'Riptide, two people are in the sea beyond the breakwater. One is panicking, one is going under. Armed smugglers are landing on the shore. Your CRO, Combat Controller, Security Forces, and SR are on the beach. Get in the water, calm them, get flotation on them, and tow them to the LZ. Blue rings are surf. Do not let them drown.' },
  lines: {
    pickup: { who: 'Senior', text: 'Collar and strap are on. Keep their head up and swim for the shore. I have got the sky.' },
    deliver: [{ who: 'Casey Boone', text: 'I grabbed on to you and we both went under. You just held on and told me to breathe.' }, { who: 'Mara Voss', text: 'Twenty years at sea and I have never been so glad to see a stranger.' }],
    all: { who: 'Senior', text: 'Both souls out of the water. Riptide, that is a good night in a bad storm.' }, low: { who: 'Senior', text: 'You are hurt. Get to the shallows and take a breath. I still need your hands.' }
  },
  hazard: { types: ['lightning'], freq: 4.6, warn: 2.1, damage: 22, radius: 2.4 },
  zones: [{ x: 11, z: 31, r: 2.6, kind: 'surf' }, { x: -12, z: 31, r: 2.4, kind: 'surf' }, { x: 0, z: 26.5, r: 2.0, kind: 'surf' }],
  theme: {
    skyTop: 0x061019, skyHorizon: 0x1f4854, skyBottom: 0x0c1d24, sun: 0x8fd3d1, sunDir: [0.4, 0.28, -0.78], sunPower: 90, sunGlow: 0.2,
    fog: 0x12313a, fogDensity: 0.017, ambient: 0x334c57, ambientI: 0.95, hemiSky: 0x537b88, hemiGround: 0x0e2228, hemiI: 0.78,
    dir: 0x9ecbd0, dirI: 1.4, stars: 0.04, cloud: 1.0, exposure: 1.04,
    ground: [0x3f4e4e, 0x2f3d3f, 0x5d655d], rock: 0x303a3e, rock2: 0x232c30, accent: 0x6bd7e8, backdrop: 'coast', water: 0x0f3a46, lamp: 84,
    particles: { kind: 'rain', count: 680, color: 0xb6e2ea, size: 0.05, speed: 16, wind: [-2.2, -17, -1.4], opacity: 0.36, additive: false }
  },
  terrain: { seed: 67, base: 1.55, amp: 0.42, sx: 0.0, sz: 0.0, bounds: 41, coast: true, waterY: 0.0 },
  scatter: { count: 34, kinds: ['rock', 'drift', 'rock', 'rock'], trees: 0 },
  setPiece: { type: 'boat', x: -7, z: -9, rot: 0.25, scale: 1.12 },
  survivors: [
    { name: 'Casey Boone', role: 'Deckhand', pos: [-7, 34], water: true, wound: { label: 'Cold-water drowning', where: 'panicked, going under', region: 'chest', steps: [{ btn: 'Calm', full: 'Get behind them and talk them down' }, { btn: 'Flotation', full: 'Fit the flotation collar under their arms' }, { btn: 'Strap', full: 'Clip the rescue strap and check the collar' }], radio: 'Casey is panicking in the water. Get behind them, get an arm under their arms, and talk them down.' } },
    { name: 'Mara Voss', role: 'Boat captain', pos: [8, 35], water: true, wound: { label: 'Cold-water drowning', where: 'exhausted, hypothermic', region: 'chest', steps: [{ btn: 'Calm', full: 'Turn her face up and talk her down' }, { btn: 'Flotation', full: 'Put the life preserver around her' }, { btn: 'Strap', full: 'Clip the rescue strap and hold her up' }], radio: 'Mara is exhausted and hypothermic. Get the flotation collar on her before she slips under.' } }
  ],
  lz: { x: 3, z: 19.5 }, spawn: { x: 3, z: 26, yaw: 0 }
});

// 07 — E-7 Master Sergeant → E-8 Senior Master Sergeant
OPS.push({
  id: 'under-fire', title: 'Under Fire', location: 'Kestrel Pass · Night extraction', time: '2340 local', weather: 'Cold, smoke, incoming fire',
  kicker: 'Operation 07 · E-7 Master Sergeant', hazardName: 'Mortar and rocket fire', par: 200,
  teaser: 'A rescue helicopter went down under fire. The crew is alive in the wreck. The rounds are still falling. Your carbine is up and your team is beside you. The fight is not the mission. The two people in the wreck are.',
  story: [
    'The crew was pulling a wounded team out of the pass when a mortar found them on the slope. The aircraft is wrecked. The pilot and loadmaster are alive in the rocks with shrapnel wounds. Enemy fighters are pushing down the pass toward the wreck.',
    'A Combat Rescue Officer runs the ground team. A Combat Controller is calling air. A Security Forces defender and an SR sniper are holding the high ground. You have trained for this since the day you earned your beret. Keep your head down. Keep your hands steady. The mission is not the fight. The mission is the two people in the wreck.'
  ],
  note: 'They will ask if you were afraid. Tell them the truth. Then tell them you went anyway.',
  inspired: 'Drawn from published accounts of the fight at Takur Ghar (Roberts Ridge) in March 2002, where a PJ gave trauma care and moved wounded airmen out of a burning helicopter while under fire.',
  radioIn: { who: 'Senior', text: 'Under Fire, two aircrew alive in the wreck. Red rings are incoming. Enemy fighters are working down the pass toward you. Return fire and keep moving. Your CRO, Combat Controller, Security Forces, and SR are with you. Do not stay in one place. Get them out.' },
  lines: {
    pickup: { who: 'Senior', text: 'Dressing is holding. Keep low. I am watching the impacts. Move as soon as you have them.' },
    deliver: [{ who: '1st Lt. Aaron Cole', text: 'You came into the open for us. I will not forget it.' }, { who: 'Sgt. Maya Brooks', text: 'You did not even flinch. You just kept working.' }],
    all: { who: 'Senior', text: 'Both crew out. The bird is inbound. Under Fire, you held the line and brought them home.' }, low: { who: 'Senior', text: 'You are hit. Find the low ground and breathe. I still need your hands.' }
  },
  hazard: { types: ['mortar'], freq: 3.35, warn: 1.8, damage: 34, radius: 3.1 },
  zones: [{ x: -10, z: -13, r: 3.0, kind: 'fire' }, { x: -3.5, z: -15, r: 2.3, kind: 'fire' }, { x: 11, z: -7, r: 2.2, kind: 'fire' }],
  theme: {
    skyTop: 0x050914, skyHorizon: 0x1d2a3c, skyBottom: 0x090c12, sun: 0x8aa3cd, sunDir: [-0.3, 0.48, -0.82], sunPower: 650, sunGlow: 0.2,
    fog: 0x0d1622, fogDensity: 0.017, ambient: 0x2c3a4e, ambientI: 0.95, hemiSky: 0x4f658b, hemiGround: 0x0b1016, hemiI: 0.72,
    dir: 0x9bb2dc, dirI: 0.9, stars: 0.72, cloud: 0.34, exposure: 1.1,
    ground: [0x3f4442, 0x2d3231, 0x514b3f], rock: 0x343a3b, rock2: 0x272c2d, accent: 0xff7b3d, backdrop: 'ridge', lamp: 140,
    particles: { kind: 'embers', count: 340, color: 0xffc28c, size: 0.07, speed: 1.2, wind: [0.7, 1.2, 0.3], opacity: 0.75, additive: true }
  },
  terrain: { seed: 71, base: 0.8, amp: 0.72, sx: 0.004, sz: -0.004, bounds: 42 },
  scatter: { count: 50, kinds: ['rock', 'pine', 'rock', 'dead', 'pine'], trees: 30, charred: false, dark: true },
  setPiece: { type: 'heli', x: -7, z: -11, rot: 0.5, scale: 1.05 },
  survivors: [{ name: '1st Lt. Aaron Cole', role: 'Pilot', pos: [-19, -6], wound: { label: 'Shrapnel wound', where: 'right shoulder', region: 'arm', steps: [{ btn: 'Dressing', full: 'Press a dressing on the shoulder' }, { btn: 'Seal', full: 'Seal the wound edges and pad it' }, { btn: 'Sling', full: 'Sling the arm across the chest' }], radio: 'Cole has shrapnel in his right shoulder. Pressure dressing, seal the edges, then sling it.' } }, { name: 'Sgt. Maya Brooks', role: 'Loadmaster', pos: [12, -21.5], wound: { label: 'Arterial bleed', where: 'left thigh', region: 'thigh', steps: [{ btn: 'Tourniquet', full: 'Apply tourniquet, high and tight' }, { btn: 'Dressing', full: 'Press a dressing beside it' }, { btn: 'Check pulse', full: 'Check the pulse below the knee' }], radio: 'Brooks has an arterial bleed in her left thigh. Tourniquet first, then a dressing beside it.' } }],
  lz: { x: 0, z: 22 }, spawn: { x: 2, z: 27, yaw: 0 }
});

// 08 — E-8 Senior Master Sergeant → E-9 Chief Master Sergeant
OPS.push({
  id: 'whiteout', title: 'The Whiteout', location: 'Glacier Four · 3,400 meters', time: '1420 local', weather: 'Whiteout, -28 C, wind 45 knots',
  kicker: 'Operation 08 · E-8 Senior Master Sergeant', hazardName: 'Avalanche and deep cold', par: 240,
  teaser: 'A jet went down on the glacier with three people aboard. The wind is erasing the wreck. Armed fighters from a polar camp are closing on the crash site. You can see twenty meters. You have to find all three.',
  story: [
    'The aircraft came down on the ice during a medical flight. The beacon is weak and the weather is taking the wreck apart. Three survivors are scattered around the fuselage, and armed men are moving toward the crash site across the ice.',
    'Your CRO and Combat Controller have the net. A Security Forces defender and an SR sniper are holding the flank. You have led teams through worse. Now you carry the weight of every junior airman watching you. Show them what calm looks like. Find all three. Do not leave one for later.'
  ],
  note: 'Leadership is not standing at the front. It is being the calmest voice in the worst weather and the last one to leave.',
  radioIn: { who: 'Senior', text: 'Whiteout, three beacons near the wreck and armed hostiles closing on the crash site. Visibility is almost nothing. Your CRO, Combat Controller, Security Forces, and SR are on the ice with you. Blue-white zones are cold pockets and the rings are avalanches. Find all three.' },
  lines: {
    pickup: { who: 'Senior', text: 'That is one. Keep your eyes up. The snow is hiding the next one.' },
    deliver: [{ who: 'Capt. June Park', text: 'There are two more. I can hear Dr. Ward on the radio.' }, { who: 'A1C Theo Grant', text: 'I kept the beacon on. I knew you would come.' }, { who: 'Dr. Eli Ward', text: 'You found all of us in that white. Every one.' }],
    all: { who: 'Senior', text: 'Three for three in a whiteout. There is not a person on this glacier who does not know your name now.' }, low: { who: 'Senior', text: 'You are freezing and hurt. Get to the LZ and get warm. Then finish it.' }
  },
  hazard: { types: ['avalanche'], freq: 3.8, warn: 2.3, damage: 32, radius: 3.4 },
  zones: [{ x: -9, z: -3, r: 2.8, kind: 'ice' }, { x: 12, z: -19, r: 2.5, kind: 'ice' }, { x: -13, z: -19, r: 2.3, kind: 'ice' }],
  theme: {
    skyTop: 0x101d2d, skyHorizon: 0xb9cad8, skyBottom: 0x6e8294, sun: 0xe8f1fa, sunDir: [0.2, 0.33, -0.82], sunPower: 90, sunGlow: 0.18,
    fog: 0xc4d3df, fogDensity: 0.023, ambient: 0x8b9dad, ambientI: 0.95, hemiSky: 0xd7e6f2, hemiGround: 0x6e8194, hemiI: 0.95,
    dir: 0xdce9f5, dirI: 1.9, stars: 0, cloud: 1.0, exposure: 0.98,
    ground: [0xe4edf5, 0xc2d4e3, 0x99b2c8], rock: 0x5f7387, rock2: 0x485a6e, accent: 0x9edbe8, backdrop: 'alpine', snowcap: true, lamp: 58,
    particles: { kind: 'snow', count: 900, color: 0xffffff, size: 0.085, speed: 3.2, wind: [-2.5, -3.1, -1.0], opacity: 0.92, additive: false }
  },
  terrain: { seed: 83, base: 1.0, amp: 0.82, sx: 0.006, sz: -0.004, bounds: 42 },
  scatter: { count: 48, kinds: ['ice', 'pine', 'rock', 'ice', 'pine'], trees: 22 },
  setPiece: { type: 'jet', x: 0, z: -14, rot: 0.12, scale: 1.05 },
  survivors: [{ name: 'Capt. June Park', role: 'Pilot', pos: [-19, -13], wound: { label: 'Frostbite', where: 'fingers and toes', region: 'arm', steps: [{ btn: 'Warm hands', full: 'Warm the hands against the chest' }, { btn: 'Dry wrap', full: 'Dry and wrap them in loose gauze' }, { btn: 'Insulate', full: 'Wrap them in the thermal blanket' }], radio: 'Park has frostbite in her fingers and toes. Warm the hands, dry wrap, then insulate her.' } }, { name: 'A1C Theo Grant', role: 'Flight medic', pos: [8, -25.5], wound: { label: 'Sucking chest wound', where: 'right chest', region: 'chest', steps: [{ btn: 'Chest seal', full: 'Press a chest seal over the wound' }, { btn: 'Check air', full: 'Check breathing and seal the edges' }, { btn: 'Keep warm', full: 'Wrap them warm against the cold' }], radio: 'Grant has a sucking chest wound. Chest seal, then check his breathing.' } }, { name: 'Dr. Eli Ward', role: 'Flight surgeon', pos: [20, -7], wound: { label: 'Open leg fracture', where: 'right shin', region: 'leg', steps: [{ btn: 'Splint', full: 'Splint the shin above and below' }, { btn: 'Dressing', full: 'Cover the open wound' }, { btn: 'Pad boot', full: 'Pad the boot and check the toes' }], radio: 'Dr. Ward has an open fracture in his right shin. Splint it, then dress the wound.' } }],
  lz: { x: 0, z: 23 }, spawn: { x: 0, z: 28, yaw: 0 }
});

// 09 — E-9 Chief Master Sergeant → E-9 Command Chief Master Sergeant
OPS.push({
  id: 'the-promise', title: 'The Promise', location: 'Breakwater Nine · Final storm', time: '0210 local', weather: 'Supercell, lightning, fire, storm surge',
  kicker: 'Operation 09 · E-9 Chief Master Sergeant', hazardName: 'Lightning, fire, and surge', par: 250,
  teaser: 'A medical jet broke apart on the causeway in the worst storm in a decade. Three people are alive. Armed fighters are closing in on the wreck. Every hazard on earth seems to be on that rock. You are the senior Guardian Angel now.',
  story: [
    'The jet was carrying a transplant team home when lightning knocked out its instruments. It broke apart on the old causeway. A fire is spreading through the wing. The sea is coming over the wall in surges. Armed fighters are crossing the causeway from the north, using the storm as cover.',
    'Your CRO leads the ground team. A Combat Controller owns the air net. A Security Forces defender and an SR sniper hold the perimeter. You have climbed every rung. Tonight nobody would blame you for directing from the command post. But the team is watching. The first one on the rope is still you.'
  ],
  note: 'The top of the ladder is not a throne. It is the first rung, held steady so the next person can climb.',
  radioIn: { who: 'Senior', text: 'The Promise, this is Senior. Three survivors around the wreck and armed hostiles crossing the causeway. Your CRO, Combat Controller, Security Forces, and SR are on the rock with you. Lightning and fire share the same sky. You are the senior voice on this net. Bring all three home.' },
  lines: {
    pickup: { who: 'Senior', text: 'I have got your back. Move between the strikes. One at a time.' },
    deliver: [{ who: 'Lt. Cmdr. Ada Reyes', text: 'You are the calmest person on this causeway.' }, { who: 'Mateo Cruz', text: 'I saw the fire and I thought it was over. Then I saw your light.' }, { who: 'Iris Bell', text: 'Go back for the others. We will be here.' }],
    all: { who: 'Senior', text: 'All three souls safe. The Promise, the net is yours. Come home, Chief.' }, low: { who: 'Senior', text: 'You are down. Get up. Not for the rank. For the ones still waiting.' }
  },
  hazard: { types: ['lightning', 'firestorm'], freq: 3.15, warn: 1.8, damage: 34, radius: 3.1 },
  zones: [{ x: -5, z: -15.5, r: 2.8, kind: 'fire' }, { x: 5, z: -15.5, r: 2.1, kind: 'fire' }, { x: -12, z: 3, r: 2.6, kind: 'surf' }, { x: 10, z: 5, r: 2.4, kind: 'surf' }],
  theme: {
    skyTop: 0x070b16, skyHorizon: 0x5a3a35, skyBottom: 0x0d121b, sun: 0xff9860, sunDir: [0.15, 0.13, -0.86], sunPower: 160, sunGlow: 0.5,
    fog: 0x29252f, fogDensity: 0.0165, ambient: 0x453b48, ambientI: 0.95, hemiSky: 0x9b6f70, hemiGround: 0x131821, hemiI: 0.8,
    dir: 0xffb07a, dirI: 1.7, stars: 0.2, cloud: 1.0, exposure: 1.04,
    ground: [0x414349, 0x2e3138, 0x5a4a3e], rock: 0x2f343c, rock2: 0x22262d, accent: 0xffb060, backdrop: 'coast', water: 0x142c38, lamp: 98,
    particles: { kind: 'rain', count: 640, color: 0xb9d9e6, size: 0.05, speed: 15, wind: [-2.4, -17, -1.4], opacity: 0.34, additive: false }
  },
  terrain: { seed: 97, base: 1.55, amp: 0.46, sx: 0.0, sz: 0.0, bounds: 31, coast: true, waterY: 0.0 },
  scatter: { count: 36, kinds: ['rock', 'drift', 'dead', 'rock'], trees: 0 },
  setPiece: { type: 'jet', x: 0, z: -13, rot: -0.18, scale: 1.0 },
  survivors: [{ name: 'Lt. Cmdr. Ada Reyes', role: 'Pilot', pos: [-18, -5], wound: { label: 'Sucking chest wound', where: 'left chest', region: 'chest', steps: [{ btn: 'Chest seal', full: 'Press a chest seal over the wound' }, { btn: 'Check air', full: 'Check breathing and seal the edges' }, { btn: 'Keep warm', full: 'Keep them warm against the surge' }], radio: 'Reyes has a sucking chest wound. Chest seal first, then check her breathing.' } }, { name: 'Mateo Cruz', role: 'Transplant courier', pos: [17, -11], wound: { label: 'Burn', where: 'right forearm', region: 'arm', steps: [{ btn: 'Cool', full: 'Cool the burn with clean water' }, { btn: 'Dressing', full: 'Cover with a loose burn dressing' }, { btn: 'Wrap', full: 'Wrap the arm and check feeling' }], radio: 'Cruz has a burn on his right forearm. Cool it, cover it loose, and check his fingers.' } }, { name: 'Iris Bell', role: 'Flight nurse', pos: [2, -25], wound: { label: 'Arterial bleed', where: 'right thigh', region: 'thigh', steps: [{ btn: 'Tourniquet', full: 'Apply tourniquet, high and tight' }, { btn: 'Dressing', full: 'Press a dressing over the wound' }, { btn: 'Check pulse', full: 'Check the pulse below the knee' }], radio: 'Bell has an arterial bleed in her right thigh. Tourniquet high and tight, then a dressing.' } }],
  lz: { x: -1, z: 21 }, spawn: { x: 0, z: 27.5, yaw: 0 }
});

/* ------------------------------------------------------------------
   Ground teams and hostiles. Every deployment fields a Combat Rescue
   Officer (CRO), a Combat Controller (CCT), and a Security Forces (SF)
   defender. Special Reconnaissance (SR) snipers join five of the nine.
   ------------------------------------------------------------------ */
const SQUAD = {
  'first-light': { cro: 'Capt. Hale', cct: 'TSgt Rivera', sf: 'SrA Doyle', sr: null },
  'white-edge': { cro: 'Capt. Mercer', cct: 'TSgt Okafor', sf: 'SrA Mendez', sr: 'SSgt Cho' },
  'high-water': { cro: 'Capt. Barrett', cct: 'TSgt Nguyen', sf: 'SrA Tate', sr: null },
  'smoke-line': { cro: 'Capt. Serrano', cct: 'TSgt Kowalski', sf: 'SrA Pruitt', sr: 'SSgt Ibarra' },
  'long-night': { cro: 'Capt. Thorne', cct: 'TSgt Bhatt', sf: 'SrA Whitaker', sr: null },
  'riptide': { cro: 'Capt. Calloway', cct: 'TSgt Lindqvist', sf: 'SrA Osei', sr: 'SSgt Sallis' },
  'under-fire': { cro: 'Capt. Vale', cct: 'TSgt Duarte', sf: 'SrA Castellanos', sr: 'SSgt Norwood' },
  'whiteout': { cro: 'Capt. Hart', cct: 'TSgt Mbeki', sf: 'SrA Finch', sr: 'SSgt Hsu' },
  'the-promise': { cro: 'Capt. Navarro', cct: 'TSgt Sorensen', sf: 'SrA Rourke', sr: 'SSgt Arlen' }
};
const HOSTILE_POS = {
  'first-light': [[-3, -5], [6, -10]],
  'white-edge': [[-12, -13], [7, -13], [17, -20]],
  'high-water': [[-5, -7], [10, -12], [-13, -17]],
  'smoke-line': [[-10, -11], [4, -11], [12, -17]],
  'long-night': [[-6, -10], [8, -12], [-13, -9]],
  'riptide': [[-11, 28], [12, 26], [6, 10]],
  'under-fire': [[-11, -8], [8, -9], [-17, -13], [13, -17]],
  'whiteout': [[-12, -11], [9, -12], [1, -21]],
  'the-promise': [[-12, -9], [9, -8], [-4, -19], [15, -14]]
};
const r1 = n => Math.round(n * 10) / 10;
OPS.forEach((op, i) => {
  const s = SQUAD[op.id], lz = op.lz, sp = op.spawn;
  const team = [
    { role: 'SF', name: s.sf, pos: [r1(lz.x - 2.3), r1(lz.z + 1.6)] },
    { role: 'CCT', name: s.cct, pos: [r1(sp.x + 0.95), r1(sp.z - 4.4)] },
    { role: 'CRO', name: s.cro, pos: [r1(sp.x - 0.9), r1(sp.z - 9.6)] }
  ];
  if (s.sr) team.push({ role: 'SR', name: s.sr, pos: [r1(sp.x - 4.2), r1(sp.z - 8.2)] });
  op.team = team;
  op.hostiles = (HOSTILE_POS[op.id] || []).map(p => ({ pos: [p[0], p[1]], hp: 84 + i * 6 }));
});

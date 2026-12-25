// TITAN RAMPAGE — tuning data and city themes.
export const TAU = Math.PI * 2;
export const GROUND_Y = 0.14;
export const PLAY_LIMIT = 94;
export const GRID = 62;
export const GRID_POS = [-GRID, 0, GRID];
export const ROAD_LINES = [-93, -31, 31, 93];
export const MAX_HEALTH = 100;
export const APE_SPEED = 11.2;
export const CLIMB_SPEED = 7.4;
export const SIDLE_SPEED = 5.4;
export const JUMP_SPEED = 15.6;
export const GRAVITY = -36;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
export function dampAngle(a, b, lambda, dt) {
  let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  return a + d * (1 - Math.exp(-lambda * dt));
}
export function angleDiff(a, b) {
  return ((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI;
}
export function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
export function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

export const TOWER_NAMES = [
  'Apex Tower', 'Marlow Building', 'Civic Trust', 'Orbital Bank', 'Kestrel House',
  'Meridian Plaza', 'Halcyon Center', 'Drake & Co.', 'Blue Anchor', 'Vantage Point',
  'Crown Exchange', 'Empire Mutual', 'Lumen Tower', 'Sentinel Group'
];

export const STAGES = [
  {
    id: 'neon-harbor',
    index: 0,
    name: 'Neon Harbor',
    tag: 'CITY 01 · SUNSET DISTRICT',
    blurb: 'The sun is down. The lights are on. Break the skyline before midnight.',
    weather: 'embers',
    seed: 1997,
    towerHp: 1.0,
    hqHp: 1.0,
    enemy: { tankInterval: 25, chopperInterval: 15, soldierInterval: 17, maxTanks: 3, maxChoppers: 1, maxSoldiers: 4, damage: 0.85 },
    sky: {
      top: '#0a1034', mid: '#4a2468', horizon: '#ff7a52', low: '#2a1428',
      fog: '#cf7966', fogDensity: 0.00215, sunDir: [-0.46, 0.13, -0.88], sunColor: '#ffd3a0',
      sunIntensity: 2.7, hemiSky: '#8a8de0', hemiGround: '#3d2520', hemiIntensity: 1.15,
      exposure: 1.08, night: 0.62, aurora: 0.0, cloud: '#4f335f', cloudOpacity: 0.32
    },
    ground: '#33323a', groundSpec: '#5c5960', sidewalk: '#77727b', sidewalkLine: '#5e5963',
    roadLine: '#f4d69c', roof: '#4b4752', trunk: '#4b3429', leaf: '#2f7354', lamp: '#ffc76b',
    particles: '#ffc06b', emissive: 1.5, rim: '#ff8a6b', rimIntensity: 0.55, fogFar: 360,
    facades: [
      { wall: '#a67b63', wallDark: '#7e5949', glass: '#1a2638', lit: '#ffd078', litChance: 0.62, style: 'grid' },
      { wall: '#c8aa82', wallDark: '#9b8160', glass: '#162f42', lit: '#ffe2a0', litChance: 0.58, style: 'bands' },
      { wall: '#3f5f73', wallDark: '#2b4354', glass: '#0d1c2d', lit: '#ffdda1', litChance: 0.66, style: 'glass' },
      { wall: '#7b4c4e', wallDark: '#5a3639', glass: '#181d30', lit: '#ffca7c', litChance: 0.6, style: 'grid' }
    ],
    hq: { wall: '#1c2030', wallDark: '#11141f', glass: '#0a0d19', lit: '#ff4de0', litChance: 0.78, accent: '#29e7ff', accent2: '#ff3fd4' }
  },
  {
    id: 'solana-bay',
    index: 1,
    name: 'Solana Bay',
    tag: 'CITY 02 · GOLD COAST',
    blurb: 'High noon on the coast. The whole world can see you coming. Make it count.',
    weather: 'motes',
    seed: 2097,
    towerHp: 1.12,
    hqHp: 1.14,
    enemy: { tankInterval: 21, chopperInterval: 12, soldierInterval: 14, maxTanks: 4, maxChoppers: 2, maxSoldiers: 6, damage: 0.95 },
    sky: {
      top: '#0f5fb4', mid: '#4fa4df', horizon: '#c8ecff', low: '#e6c8a0',
      fog: '#c7e2f0', fogDensity: 0.00165, sunDir: [0.38, 0.58, -0.72], sunColor: '#fff3d2',
      sunIntensity: 3.1, hemiSky: '#d9efff', hemiGround: '#b78c5d', hemiIntensity: 1.3,
      exposure: 1.02, night: 0.04, aurora: 0.0, cloud: '#ffffff', cloudOpacity: 0.6
    },
    ground: '#77777c', groundSpec: '#9b9aa0', sidewalk: '#e0d2b6', sidewalkLine: '#c4b597',
    roadLine: '#fff6dd', roof: '#b9a488', trunk: '#70543b', leaf: '#3e8e56', lamp: '#fff1cf',
    particles: '#fff3c4', emissive: 0.5, rim: '#9fd9ff', rimIntensity: 0.35, fogFar: 420,
    facades: [
      { wall: '#d5a071', wallDark: '#b17f55', glass: '#1d4b66', lit: '#ffe2a0', litChance: 0.22, style: 'bands' },
      { wall: '#efe1c4', wallDark: '#cbbca0', glass: '#24556d', lit: '#ffd68a', litChance: 0.2, style: 'grid' },
      { wall: '#46a6ae', wallDark: '#2c7f8c', glass: '#0f344d', lit: '#fff0c0', litChance: 0.28, style: 'glass' },
      { wall: '#d77a62', wallDark: '#a95846', glass: '#173c56', lit: '#ffe0a4', litChance: 0.22, style: 'grid' }
    ],
    hq: { wall: '#1f2838', wallDark: '#141b28', glass: '#0c1522', lit: '#ff3fd4', litChance: 0.55, accent: '#27e7ff', accent2: '#ff3fd4' }
  },
  {
    id: 'frostline',
    index: 2,
    name: 'Frostline',
    tag: 'CITY 03 · ARCTIC RING',
    blurb: 'Last city. Last lab. The lights under the ice belong to Helix. Shut them off.',
    weather: 'snow',
    seed: 2197,
    towerHp: 1.24,
    hqHp: 1.35,
    enemy: { tankInterval: 18, chopperInterval: 10, soldierInterval: 12, maxTanks: 4, maxChoppers: 3, maxSoldiers: 8, damage: 1.08 },
    sky: {
      top: '#030817', mid: '#0b2548', horizon: '#2f5f88', low: '#0b1a2d',
      fog: '#294760', fogDensity: 0.00195, sunDir: [0.34, 0.3, -0.89], sunColor: '#c5e2ff',
      sunIntensity: 2.0, hemiSky: '#6f9ddb', hemiGround: '#15273b', hemiIntensity: 1.05,
      exposure: 1.18, night: 0.95, aurora: 0.95, cloud: '#1c3350', cloudOpacity: 0.36
    },
    ground: '#8d9db0', groundSpec: '#b7c5d6', sidewalk: '#c5d2e2', sidewalkLine: '#9fb1c6',
    roadLine: '#dcecff', roof: '#4d6079', trunk: '#3a2f2d', leaf: '#dbe9f7', lamp: '#bfe9ff',
    particles: '#eaf5ff', emissive: 1.85, rim: '#72c7ff', rimIntensity: 0.7, fogFar: 330,
    facades: [
      { wall: '#48627d', wallDark: '#32485f', glass: '#0c1c30', lit: '#ffd48a', litChance: 0.58, style: 'glass' },
      { wall: '#9eb2c8', wallDark: '#75899f', glass: '#12283f', lit: '#ffe4ad', litChance: 0.52, style: 'grid' },
      { wall: '#3f4c63', wallDark: '#2b3648', glass: '#0d1b2e', lit: '#ffc978', litChance: 0.62, style: 'bands' },
      { wall: '#7c8aa5', wallDark: '#5b6882', glass: '#0f233a', lit: '#d8f1ff', litChance: 0.55, style: 'grid' }
    ],
    hq: { wall: '#101a2b', wallDark: '#0a111e', glass: '#070d18', lit: '#ff4d85', litChance: 0.82, accent: '#74f2ff', accent2: '#ff3f78' }
  }
];

export const HINTS = [
  'WASD to move. Drag to look around.',
  'Press F beside a tower to climb it. Punch the facade to shear off the top.',
  'Press SPACE to jump. Press SPACE again in the air to ground-slam.',
  'Walk over food to heal. Press Q when FURY is full.',
  'Helix HQ is shielded. Level the other eight towers first.'
];

// Core game data + pure combat maths (no DOM here, so it stays testable).
// JoustLine: The First — a LeonLink game.

export const SAVE_KEY = 'joustline-chapter-one-v1';
export const LEGACY_SAVE_KEY = 'lance-and-crown-v1';

export const UPGRADES = {
  lance: {
    name: 'Lance',
    blurb: 'Ash shaft, steel vamplate. Every hit lands harder.',
    blurbMax: 'Masterwork lance. Nothing on the lists can match it.',
    costs: [60, 120, 200, 310, 450, 620, 830, 1080, 1400, 1780],
  },
  armor: {
    name: 'Harness',
    blurb: 'Full plate and tournament helm. Take more before you fall.',
    blurbMax: 'Gilded plate from Milan. You are a fortress.',
    costs: [60, 120, 200, 310, 450, 620, 830, 1080, 1400, 1780],
  },
  horse: {
    name: 'Destrier',
    blurb: 'Warhorse with wind to spare. Faster run, wider perfect strike.',
    blurbMax: 'The finest destrier in the kingdom.',
    costs: [60, 120, 200, 310, 450, 620, 830, 1080, 1400, 1780],
  },
};

// Ten smaller steps instead of five big ones: the full spread now lasts to
// Chapter Six, where the purse finally catches up with the armory.
export const MAX_LEVEL = 10;

export const ZONES = [
  { id: 'helm', label: 'HELM', mult: 2.0, note: 'shatters the helm' },
  { id: 'chest', label: 'CHEST', mult: 1.1, note: 'armoured but steady' },
  { id: 'shield', label: 'SHIELD', mult: 0.45, note: 'chips the guard' },
];

export const ZONE_BY_ID = ZONES.reduce((m, z) => ((m[z.id] = z), m), {});

export const STRIKE_MULT = { perfect: 1.75, good: 1.0, poor: 0.35 };

export const STRIKE_LABEL = {
  perfect: 'PERFECT STRIKE',
  good: 'CLEAN HIT',
  poor: 'GLANCING BLOW',
};

export const GALLOP_LABEL = [
  [0.92, 'FULL GALLOP'],
  [0.7, 'STRONG RUN'],
  [0.4, 'STEADY TROT'],
  [0, 'HALF-HEARTED'],
];

/* ------------------------------------------------- Chapter Two: the ring */

/**
 * Chapter Two carries the combat tune, so these tilts are not Chapter One's
 * tilt repeated: the helm stops being the only sensible target, a rival guards
 * whatever plate you keep hitting, and the timing windows are tighter. Rules
 * are data so the Chapter One balance stays exactly as it shipped.
 */
export const CH1_RULES = {
  id: 'ch1',
  goodBand: 0.22,
  perfectScale: 1,
  perfectAim: 0,
  zoneMult: null,
  learn: 0,
};

export const CH2_RULES = {
  id: 'ch2',
  goodBand: 0.17,
  perfectScale: 0.8, // the perfect band is a fifth narrower
  perfectAim: 1.07, // ... and a pure strike needs a clean aim to count
  zoneMult: { helm: 1.35, chest: 1.0, shield: 0.8 },
  learn: 2, // hits on one plate before they start guarding it
  guardAbsorb: 0.86,
  guardCut: 0.82,
  guardDeflect: 0.1,
  aimTime: 1.7,
  strikeTime: 1.25,
};

/**
 * Chapters Three and Four keep the ring's guard-and-read rules and push the
 * tune a little further: the helm is worth less, the guard is a touch tighter,
 * and the clocks are shorter. Everything stays in data so the earlier
 * chapters keep the balance they shipped with.
 */
export const CH3_RULES = {
  id: 'ch3',
  goodBand: 0.16,
  perfectScale: 0.8,
  perfectAim: 1.07,
  zoneMult: { helm: 1.3, chest: 0.98, shield: 0.9 },
  learn: 2,
  guardAbsorb: 0.86,
  guardCut: 0.82,
  guardDeflect: 0.1,
  aimTime: 1.6,
  strikeTime: 1.2,
};

export const CH4_RULES = {
  id: 'ch4',
  goodBand: 0.16,
  perfectScale: 0.8,
  perfectAim: 1.08,
  zoneMult: { helm: 1.25, chest: 1.0, shield: 0.9 },
  learn: 1,
  guardAbsorb: 0.86,
  guardCut: 0.82,
  guardDeflect: 0.11,
  aimTime: 1.6,
  strikeTime: 1.15,
};

/**
 * Chapters Five and Six push the tune a little further again: the helm is
 * worth less, the guard is a touch tighter and the clocks are shorter. The
 * Final Joust is the hardest tilt in the game. Everything stays in data so
 * the earlier chapters keep the balance they shipped with.
 */
export const CH5_RULES = {
  id: 'ch5',
  goodBand: 0.155,
  perfectScale: 0.8,
  perfectAim: 1.08,
  zoneMult: { helm: 1.27, chest: 0.98, shield: 0.9 },
  learn: 1,
  guardAbsorb: 0.86,
  guardCut: 0.84,
  guardDeflect: 0.105,
  aimTime: 1.6,
  strikeTime: 1.15,
};

export const CH6_RULES = {
  id: 'ch6',
  goodBand: 0.15,
  perfectScale: 0.8,
  perfectAim: 1.08,
  zoneMult: { helm: 1.25, chest: 0.98, shield: 0.9 },
  learn: 1,
  guardAbsorb: 0.86,
  guardCut: 0.83,
  guardDeflect: 0.11,
  aimTime: 1.58,
  strikeTime: 1.12,
};

/** How each rival actually rides. Weights are for the three plates. */
const RIVAL_STYLES = {
  classic: { helm: 0.2, shield: 0.34, speed: 0.42, gain: 0.55, accuracy: 0.03, jitter: 0.14 },
  guard: { helm: 0.06, shield: 0.54, speed: 0.4, gain: 0.42, accuracy: 0.05, jitter: 0.1 },
  brute: { helm: 0.64, shield: 0.06, speed: 0.5, gain: 0.4, accuracy: 0.06, jitter: 0.16 },
  fencer: { helm: 0.08, shield: 0.06, speed: 0.44, gain: 0.5, accuracy: 0.08, jitter: 0.08 },
  reader: { helm: 0.14, shield: 0.18, speed: 0.5, gain: 0.55, accuracy: 0.07, jitter: 0.09 },
};

/* ------------------------------------------------------- rival combat styles */

/**
 * Each rival rides in one of five styles. The style changes how the tilt plays,
 * not just the rival's numbers: a brute telegraphs a heavy blow, a fencer cuts
 * the strike window, a reader guards your favourite plate after one hit, and a
 * guard leans on the shield until a perfect strike breaks it.
 */
export const COMBAT_STYLES = {
  classic: {
    label: 'Balanced',
    note: 'Rides straight. Read the tell and change your line.',
    strikeScale: 1,
    aimScale: 1,
    lanceMul: 1,
    deflect: 0,
    learnShift: 0,
    guardAbsorb: 0.55,
    special: '',
  },
  guard: {
    label: 'Shield Wall',
    note: 'Keeps the shield up. A perfect strike breaks the guard.',
    strikeScale: 1.04,
    aimScale: 1.04,
    lanceMul: 0.96,
    deflect: 0.06,
    learnShift: 0,
    guardAbsorb: 0.7,
    special: 'guard',
  },
  brute: {
    label: 'Heavy Lance',
    note: 'Slow run-up, crushing blow. Do not trade hits on a heavy pass.',
    strikeScale: 1.08,
    aimScale: 1.08,
    lanceMul: 1.16,
    deflect: 0,
    learnShift: 1,
    guardAbsorb: 0.55,
    special: 'heavy',
  },
  fencer: {
    label: 'Quick Blade',
    note: 'Fast hands. The strike window is shorter, so commit early.',
    strikeScale: 0.8,
    aimScale: 0.86,
    lanceMul: 1.02,
    deflect: 0.03,
    learnShift: 0,
    guardAbsorb: 0.55,
    special: 'feint',
  },
  reader: {
    label: 'Counter',
    note: 'Learns your line at once. Never hit the same plate twice.',
    strikeScale: 0.95,
    aimScale: 0.95,
    lanceMul: 1.02,
    deflect: 0.03,
    learnShift: -1,
    guardAbsorb: 0.62,
    special: 'counter',
  },
};

/* ------------------------------------------------------------- the retinue */

/**
 * Whose colours you carry. Each knight leans the stats one way; the numbers are
 * small on purpose so the ladder balance (and tests/balance.mjs) still holds.
 */
export const KNIGHTS = [
  {
    id: 'bart',
    name: 'Lord Bart Sheen',
    house: 'House Sheen',
    blurb: 'Wins by accident and takes the credit. Shouts \u201cWINNING!\u201d whether or not it is true.',
    boon: '+8% purse, \u22126% stamina',
    mods: { goldMul: 1.08, maxHP: 0.94 },
    pal: { horse: '#3f3230', horseDark: '#241b1a', cloth: '#8f2233', cloth2: '#e8c96a', plate: '#dfe5ec', plateDark: '#8d96a3', plume: '#f2d98a' },
  },
  {
    id: 'baron',
    name: 'The Baron of Vaudrecourt',
    house: 'Your cousin\u2019s household',
    blurb: 'Sober, polished, generous in public. His colours come with a ledger attached.',
    boon: '+10% lance, \u22124% stamina',
    mods: { lance: 1.1, maxHP: 0.96 },
    pal: { horse: '#4a3a33', horseDark: '#2c211d', cloth: '#2f5aa8', cloth2: '#e6dcc0', plate: '#c8d3e0', plateDark: '#77839a', plume: '#dfe8ff' },
  },
  {
    id: 'montresor',
    name: 'The House of Montrésor',
    house: 'Your own colours, for once',
    blurb: 'No knight, no borrowed banner. The stands will not know the arms, and that is the point.',
    boon: '+2% lance, +2% stamina',
    mods: { lance: 1.02, maxHP: 1.02 },
    pal: { horse: '#3c3a30', horseDark: '#232118', cloth: '#2f7a4e', cloth2: '#e8c96a', plate: '#c2ccc8', plateDark: '#6f7a76', plume: '#f4e29a' },
  },
];

/**
 * The household that rides with Jack: a steward, an ally, a brother. Perks are
 * economic only — they never touch the damage maths. Jack is the squire here.
 */
export const SQUIRES = [
  { id: 'gaspard', name: 'Old Gaspard', blurb: 'Runs the stable and the tutorial, and gets both slightly wrong.', perk: '+8% purse', tokens: 0, goldMul: 1.08 },
  { id: 'isabeau', name: 'Isabeau de Loches', blurb: 'Rival squire turned ally. Knows every purse on the circuit.', perk: '+1 Glow per won tilt', tokens: 1, goldMul: 1 },
  { id: 'anselme', name: 'Brother Anselme', blurb: 'Keeps the estate at Montresor earning while you are away.', perk: '+14% purse', tokens: 0, goldMul: 1.14 },
];

/**
 * Every knight rides for someone. The first is waiting at court; the rest have
 * to be earned by putting rivals in the sand.
 */
export const LADIES = [
  {
    id: 'claude',
    name: 'Queen Claude',
    court: 'The first court post',
    blurb: 'Gives you a post and expects nothing loud in return.',
    boon: '+6% purse',
    unlock: 0,
    mods: { goldMul: 1.06 },
  },
  {
    id: 'marguerite',
    name: 'Marguerite de Navarre',
    court: 'The king\u2019s sister',
    blurb: 'A writer who opens the wit path with one question.',
    boon: 'wider perfect strike',
    unlock: 1,
    mods: { perfectBonus: 0.012 },
  },
  {
    id: 'diane',
    name: 'Diane de Poitiers',
    court: 'The court that outlives kings',
    blurb: 'Wears your colours only when they are worth the silk.',
    boon: '+6% lance',
    unlock: 3,
    mods: { lance: 1.06 },
  },
  {
    id: 'catherine',
    name: 'Catherine de\u2019 Medici',
    court: 'A patient, dangerous ally',
    blurb: 'Rides with nobody until the numbers are in her favour.',
    boon: '+6% lance, +6% purse',
    unlock: 6,
    mods: { lance: 1.06, goldMul: 1.06 },
  },
];

/* ---------------------------------------------------------- coat of arms */

/**
 * Heraldry. You cannot buy your way to a charge: each symbol is earned by
 * unhorsing enough rivals, which is the whole point of the ladder.
 */
export const FIELDS = [
  { id: 'gules', name: 'Gules', color: '#8f2233', unlock: 0 },
  { id: 'azure', name: 'Azure', color: '#2f5aa8', unlock: 0 },
  { id: 'vert', name: 'Vert', color: '#2f7a4e', unlock: 1 },
  { id: 'sable', name: 'Sable', color: '#2b2630', unlock: 2 },
  { id: 'purpure', name: 'Purpure', color: '#6b3f9e', unlock: 4 },
  { id: 'or', name: 'Or', color: '#c9a227', unlock: 6 },
];

export const CHARGES = [
  { id: 'chevron', name: 'Chevron', note: 'a roof, for the house', unlock: 0 },
  { id: 'cross', name: 'Cross', note: 'the old faith', unlock: 0 },
  { id: 'saltire', name: 'Saltire', note: 'broken lances', unlock: 1 },
  { id: 'roundel', name: 'Roundel', note: 'a shield boss', unlock: 2 },
  { id: 'lion', name: 'Lion', note: 'for the bold', unlock: 4 },
  { id: 'crown', name: 'Crown', note: 'only for champions', unlock: 6 },
];

/** Horse armour, bought with Glow. Purely how you look — tier 0 is free. */
export const BARDING = [
  { level: 0, name: 'Unbarded', cost: 0, blurb: 'Cloth caparison only.' },
  { level: 1, name: 'Peytral', cost: 2, blurb: 'Steel breastplate and a stitched border.' },
  { level: 2, name: 'Chanfron', cost: 4, blurb: 'A peytral plus an armoured horse-head.' },
  { level: 3, name: 'Full bard', cost: 7, blurb: 'Peytral, chanfron and crinet along the neck.' },
  { level: 4, name: 'Gilded bard', cost: 11, blurb: 'The whole horse in harness, trimmed in gold.' },
];

export const MAX_BARDING = BARDING.length - 1;

export const TOKENS_PER_WIN = 2;
export const TOKENS_FOR_UNHURT = 1;

const NEUTRAL_MODS = { lance: 1, maxHP: 1, perfectBonus: 0, goldMul: 1, tokens: 0 };

const findById = (list, id, fallbackId) => list.find((x) => x.id === id) || list.find((x) => x.id === fallbackId) || list[0];

export function knightOf(save) {
  return findById(KNIGHTS, save && save.knight, 'bart');
}

export function squireOf(save) {
  return findById(SQUIRES, save && save.squire, 'gaspard');
}

export function ladyOf(save) {
  return findById(LADIES, save && save.lady, 'claude');
}

/** Are you yet worthy of this lady's colours? */
export function ladyUnlocked(save, lady) {
  return (save ? save.beaten.length : 0) >= lady.unlock;
}

export function fieldOf(save) {
  return findById(FIELDS, save && save.coat && save.coat.field, 'gules');
}

export function chargeOf(save) {
  return findById(CHARGES, save && save.coat && save.coat.charge, 'chevron');
}

export function fieldUnlocked(save, field) {
  return (save ? save.beaten.length : 0) >= field.unlock;
}

export function chargeUnlocked(save, charge) {
  return (save ? save.beaten.length : 0) >= charge.unlock;
}

/** Combined knight + lady modifiers. Squire perks are economic and handled apart. */
export function retinueMods(save) {
  if (!save) return { ...NEUTRAL_MODS };
  const k = knightOf(save).mods || {};
  const l = ladyOf(save).mods || {};
  return {
    lance: (k.lance || 1) * (l.lance || 1),
    maxHP: (k.maxHP || 1) * (l.maxHP || 1),
    perfectBonus: (k.perfectBonus || 0) + (l.perfectBonus || 0),
    goldMul: (k.goldMul || 1) * (l.goldMul || 1),
    tokens: k.tokens || 0,
  };
}

/** Glow earned for one tilt. First clear of a rival is worth more. */
export function tokenEarn(save, { win, youHP, maxHP, firstClear }) {
  if (!win) return 0;
  let t = TOKENS_PER_WIN + (squireOf(save).tokens || 0);
  if (firstClear) t += 1;
  if (maxHP > 0 && youHP / maxHP >= 0.5) t += TOKENS_FOR_UNHURT;
  return t;
}

/** Purse earned for one tilt, including squire and lady percentage shifts. */
export function goldEarn(save, { win, youHP, maxHP, reward }) {
  if (!win) return Math.floor(reward * 0.2);
  const mods = retinueMods(save);
  const raw = reward + Math.round((Math.max(0, youHP) / Math.max(1, maxHP)) * 30);
  return Math.round(raw * mods.goldMul * (squireOf(save).goldMul || 1));
}

/** Player combat stats for a given upgrade spread and retinue. */
export function playerStats(up = {}, save = null) {
  const lance = up.lance || 0;
  const armor = up.armor || 0;
  const horse = up.horse || 0;
  const training = save ? save.training || 0 : 0;
  const mods = save ? retinueMods(save) : NEUTRAL_MODS;
  const squire = save ? squireOf(save) : null;
  return {
    lance: (22 + lance * 2.75 + training * 0.8) * mods.lance,
    maxHP: (100 + armor * 10 + training * 5) * mods.maxHP,
    deflect: 0.06 + armor * 0.0075,
    plates: {
      helm: 20 + armor * 2,
      chest: 38 + armor * 4,
      shield: 28 + armor * 3,
    },
    perfectWindow:
      0.055 + horse * 0.008 + training * 0.003 + mods.perfectBonus + (squire && squire.perfectBonus ? squire.perfectBonus : 0),
    gallopSweep: 1.0 + horse * 0.025,
  };
}

/** A wooden pell for practice: no stakes, no purse, no place on the ladder. */
export const TRAINING_RIVAL = {
  id: 'pell',
  name: 'The Pell',
  house: 'The practice yard',
  hp: 82,
  lance: 14,
  skill: 0.08,
  reward: 0,
  style: 'classic',
  isTraining: true,
  tell: 'A wooden post with a shield. No stakes, no purse. Learn the three taps.',
  taunt: 'The pell does not gloat. It waits.',
  pal: { horse: '#6f5a44', horseDark: '#403326', cloth: '#7a6a4f', cloth2: '#d9c8a0', plate: '#b6aa92', plateDark: '#766b58', plume: '#d9c8a0' },
};

/** Rival combat stats derived from ladder data. */
export function rivalStats(rival) {
  return {
    lance: rival.lance,
    maxHP: rival.hp,
    deflect: 0.05 + rival.skill * 0.12,
    plates: {
      helm: rival.hp * 0.17,
      chest: rival.hp * 0.36,
      shield: rival.hp * 0.28,
    },
    perfectWindow: 0.05 + rival.skill * 0.03,
    gallopSweep: 1.0,
  };
}

export function upgradeCost(key, level) {
  const l = Math.max(0, Math.min(MAX_LEVEL, level));
  return UPGRADES[key].costs[l] || null;
}

export function zoneOf(ret, zid) {
  return ZONE_BY_ID[zid] || ZONES[1];
}

/**
 * Raw damage before armour absorption.
 * speed 0..1 gallop power, strikeQ key of STRIKE_MULT, aimQ 1..1.15
 */
export function computeDamage({ lance, speed, zoneMult, aimQ, strikeQ, deflect }) {
  const spd = 0.72 + speed * 0.55;
  return Math.max(1, lance * spd * zoneMult * aimQ * (STRIKE_MULT[strikeQ] ?? 1) * (1 - deflect));
}

/**
 * Apply damage to a fighter's plates and body. Mutates fighter.plates/hp.
 * Returns a small report used for hit sparks, toasts and audio.
 */
export function applyHit(fighter, zoneId, raw, absorbRate = 0.55) {
  const plates = fighter.plates;
  const key = plates[zoneId] !== undefined ? zoneId : 'chest';
  const plate = plates[key];
  let absorbed = 0;
  if (plate > 0) {
    absorbed = Math.min(plate, raw * absorbRate);
    plates[key] = plate - absorbed;
  }
  const dealt = raw - absorbed;
  fighter.hp = Math.max(0, fighter.hp - dealt);
  return {
    zone: key,
    dealt,
    absorbed,
    broke: plate > 0 && plates[key] <= 0.001,
    dead: fighter.hp <= 0,
  };
}

/** The heraldry your knight actually carries onto the field. */
export function heroPal(save) {
  const knight = knightOf(save);
  const field = fieldOf(save);
  const base = knight.pal;
  return {
    ...base,
    cloth: field.color,
    cloth2: '#e8c96a',
  };
}

export const RIVALS = [
  {
    id: 'sorel',
    name: 'Guillaume Sorel',
    house: 'Champion of the Montresor fair',
    hp: 108,
    lance: 18,
    skill: 0.16,
    reward: 65,
    taunt: 'The fair is for farmers, boy. Go and hold somebody\u2019s horse.',
    pal: { horse: '#4a3a33', horseDark: '#2c211d', cloth: '#2f5aa8', cloth2: '#e6dcc0', plate: '#c8d3e0', plateDark: '#77839a', plume: '#dfe8ff' },
  },
  {
    id: 'isabeau',
    name: 'Isabeau de Loches',
    house: 'A rival squire, with her own lance',
    hp: 126,
    lance: 20,
    skill: 0.3,
    reward: 95,
    taunt: 'I have been taking these purses while you were wiping noses.',
    pal: { horse: '#3c3a30', horseDark: '#232118', cloth: '#2f7a4e', cloth2: '#e8c96a', plate: '#c2ccc8', plateDark: '#6f7a76', plume: '#f4e29a' },
  },
  {
    id: 'bonnivet',
    name: 'Bonnivet',
    house: 'The admiral\u2019s riders',
    hp: 136,
    lance: 22,
    skill: 0.42,
    reward: 130,
    taunt: 'Bayard still speaks of you. Sentiment is a poor shield.',
    pal: { horse: '#2f2a2c', horseDark: '#1a1618', cloth: '#3a3a42', cloth2: '#b8352f', plate: '#9aa0a8', plateDark: '#5a5f66', plume: '#d9524a' },
  },
  {
    id: 'brandon',
    name: 'Charles Brandon',
    house: 'The English party',
    hp: 162,
    lance: 25,
    skill: 0.55,
    reward: 180,
    taunt: 'The Field of the Cloth of Gold, and they send me a squire.',
    pal: { horse: '#463548', horseDark: '#2a1f2c', cloth: '#6b3f9e', cloth2: '#e3d5ff', plate: '#d5d3e6', plateDark: '#7f7c99', plume: '#c9a6ff' },
  },
  {
    id: 'bourbon',
    name: 'The Duke of Bourbon',
    house: 'A colour that changes hands',
    hp: 192,
    lance: 28,
    skill: 0.68,
    reward: 240,
    taunt: 'Loyalty is a luxury of the well-fed.',
    pal: { horse: '#4d4238', horseDark: '#2e261f', cloth: '#a83a2e', cloth2: '#f0d9a0', plate: '#e2e5e8', plateDark: '#8b8f95', plume: '#f0d9a0' },
  },
  {
    id: 'guichard',
    name: 'Sir Guichard',
    house: 'The Baron\u2019s champion, in the Baron\u2019s colours',
    hp: 224,
    lance: 32,
    skill: 0.82,
    reward: 400,
    taunt: 'The Baron sends his regards. And his receipt.',
    pal: { horse: '#241f22', horseDark: '#12100f', cloth: '#1d1a1f', cloth2: '#8f1f2a', plate: '#5d5a63', plateDark: '#35323a', plume: '#c22a35' },
  },
];

/*
 * Chapter Two: the ring at Paris, 1516. These are ringers — men hired to ride
 * in another man's colours, which is exactly what Jack is now. No new
 * historical names: the circuit's hired lances ride under epithets.
 */
export const CH2_RIVALS = [
  {
    id: 'vau',
    name: 'The Ringer of Blois',
    house: 'Hired to lose, and not doing it',
    hp: 178,
    lance: 30,
    skill: 0.5,
    reward: 280,
    style: 'guard',
    tell: 'Shield up, lance low. Break the guard or wear out your arm.',
    taunt: 'They told me a boy was riding in his master\u2019s armour. I was expecting a bigger boy.',
    pal: { horse: '#3c3a30', horseDark: '#232118', cloth: '#2f5aa8', cloth2: '#d9c07a', plate: '#c8d3e0', plateDark: '#77839a', plume: '#cfd9ea' },
  },
  {
    id: 'pilgrim',
    name: 'The Pilgrim',
    house: 'A vow, a hangover, and a very long lance',
    hp: 212,
    lance: 34,
    skill: 0.62,
    reward: 360,
    style: 'brute',
    tell: 'All weight, all height. He only ever swings at the helm.',
    taunt: 'I swore to strike no man below the head. It seemed pious at the time.',
    pal: { horse: '#4a3a2a', horseDark: '#2a2117', cloth: '#6b5230', cloth2: '#e0d6b8', plate: '#b9b3a2', plateDark: '#6e6a5c', plume: '#e8dfc4' },
  },
  {
    id: 'widow',
    name: 'The Widow\u2019s Man',
    house: 'Rides for a purse and a grudge',
    hp: 246,
    lance: 38,
    skill: 0.75,
    reward: 460,
    style: 'fencer',
    tell: 'Fast and straight: the chest, every pass, and never a wasted inch.',
    taunt: 'Your master owes my mistress money. You will do until he is well enough to be unhorsed.',
    pal: { horse: '#2f2a33', horseDark: '#191620', cloth: '#3a2a4a', cloth2: '#c9a6ff', plate: '#c4bfd6', plateDark: '#6f6a86', plume: '#b79ce8' },
  },
  {
    id: 'otherlance',
    name: 'The Baron\u2019s Other Lance',
    house: 'Your replacement, in your master\u2019s colours',
    hp: 240,
    lance: 35,
    skill: 0.8,
    reward: 640,
    style: 'reader',
    tell: 'He watches where you strike, and guards it. Keep changing your line.',
    taunt: 'The Baron sends his regards. He also sends me, in case the regards are not enough.',
    learn: 1,
    pal: { horse: '#241f22', horseDark: '#12100f', cloth: '#1d1a1f', cloth2: '#8f1f2a', plate: '#5d5a63', plateDark: '#35323a', plume: '#c22a35' },
  },
];

/*
 * Chapter Three: the Field of the Cloth of Gold, near Calais, 1520. Canon
 * (docs/PLOT.md): the squire sets out to reach Bart and beats Charles Brandon.
 * The English king's household and the French camp supply the rest of the
 * lists. The field is also where the time travelers show up: a man in cargo
 * shorts with a "Cloth of Gold 1520 Tour" shirt, and a woman livestreaming to
 * nobody. Nobody at court can see either of them.
 */
export const CH3_RIVALS = [
  {
    id: 'henchman',
    name: 'The English Henchman',
    house: 'A page with a grown man\u2019s lance',
    hp: 200,
    lance: 31,
    skill: 0.56,
    reward: 520,
    style: 'classic',
    tell: 'Straight down the middle and quick about it. A steady lance answers him.',
    taunt: 'The English king sent his best. Then he sent me, so his best could watch.',
    pal: { horse: '#3b3a44', horseDark: '#22212a', cloth: '#7a2230', cloth2: '#e8c96a', plate: '#cdd3dd', plateDark: '#788090', plume: '#f0e4c2' },
  },
  {
    id: 'carew',
    name: 'Sir Nicholas Carew',
    house: 'The English king\u2019s best lance',
    hp: 226,
    lance: 34,
    skill: 0.66,
    reward: 620,
    style: 'fencer',
    tell: 'Fast and straight, and he never aims where he looked.',
    taunt: 'You carry another man\u2019s steel well. Let us see whether it carries you.',
    pal: { horse: '#3a2f2f', horseDark: '#211a1a', cloth: '#1f4f8f', cloth2: '#e6c35a', plate: '#d6dbe4', plateDark: '#7e8594', plume: '#dfe8ff' },
  },
  {
    id: 'fleuranges',
    name: 'Fleuranges',
    house: 'A French memoir with a lance',
    hp: 210,
    lance: 31,
    skill: 0.58,
    reward: 720,
    style: 'brute',
    tell: 'All weight and height. He only ever swings at the helm.',
    taunt: 'I am writing all of this down. Try to fall somewhere memorable.',
    pal: { horse: '#4a3a2a', horseDark: '#2a2117', cloth: '#6b5230', cloth2: '#e0d6b8', plate: '#b9b3a2', plateDark: '#6e6a5c', plume: '#e8dfc4' },
  },
  {
    id: 'montmorency',
    name: 'Anne de Montmorency',
    house: 'The French king\u2019s oldest friend',
    hp: 256,
    lance: 36,
    skill: 0.74,
    reward: 820,
    style: 'guard',
    tell: 'Shield up, lance low. Break the guard or wear out your arm.',
    taunt: 'The king is watching. He will not remember your name either way.',
    pal: { horse: '#33313a', horseDark: '#1d1c22', cloth: '#24543f', cloth2: '#e3cf8a', plate: '#c6cec9', plateDark: '#727a76', plume: '#efe2ab' },
  },
  {
    id: 'brandon',
    name: 'Charles Brandon',
    house: 'The English party, in person',
    hp: 232,
    lance: 35,
    skill: 0.8,
    reward: 1000,
    style: 'reader',
    tell: 'He reads the line you rode last pass, and rides the one that beats it.',
    taunt: 'Amboise, was it? I remember the borrowed armour. I remember the boy inside it.',
    learn: 1,
    pal: { horse: '#463548', horseDark: '#2a1f2c', cloth: '#6b3f9e', cloth2: '#e3d5ff', plate: '#d5d3e6', plateDark: '#7f7c99', plume: '#c9a6ff' },
  },
];

/*
 * Chapter Four: Pavia, 1524\u201326. Canon (docs/PLOT.md, docs/CH2_PARIS.md):
 * Bayard dies, the king is captured, and the Baron's paid knight convinces
 * Jack that Bart is dead. The lists at Pavia are the last rung before the
 * sword, and the paid knight is the last rider on them. He is deliberately
 * unnamed: the canon leaves open whether he knows the message is false.
 */
export const CH4_RIVALS = [
  {
    id: 'blackband',
    name: 'The Black Band\u2019s Captain',
    house: 'A mercenary company with a good tailor',
    hp: 190,
    lance: 30,
    skill: 0.55,
    reward: 640,
    style: 'brute',
    tell: 'All weight and height. He only ever swings at the helm.',
    taunt: 'We fought for whoever paid. Today, that is not you.',
    pal: { horse: '#26242a', horseDark: '#141317', cloth: '#232126', cloth2: '#8c8f96', plate: '#9da2aa', plateDark: '#555a62', plume: '#cfd3d9' },
  },
  {
    id: 'imperial',
    name: 'The Emperor\u2019s Rider',
    house: 'Charles V\u2019s colours, as far as Italy',
    hp: 236,
    lance: 35,
    skill: 0.74,
    reward: 760,
    style: 'fencer',
    tell: 'Fast and straight: the chest, every pass, and never a wasted inch.',
    taunt: 'The king of France is in a cell. You are only in my way.',
    pal: { horse: '#3e332a', horseDark: '#221c16', cloth: '#b08a2e', cloth2: '#2b2630', plate: '#d0cbbd', plateDark: '#7c786c', plume: '#2b2630' },
  },
  {
    id: 'bourbon',
    name: 'The Duke of Bourbon',
    house: 'A colour that has changed hands',
    hp: 244,
    lance: 35,
    skill: 0.8,
    reward: 840,
    style: 'reader',
    tell: 'He learns the plate you favour and guards it. Keep changing your line.',
    taunt: 'Loyalty is a luxury of the well-fed. You are still hungry.',
    learn: 2,
    pal: { horse: '#4d4238', horseDark: '#2e261f', cloth: '#a83a2e', cloth2: '#f0d9a0', plate: '#e2e5e8', plateDark: '#8b8f95', plume: '#f0d9a0' },
  },
  {
    id: 'payknight',
    name: 'The Baron\u2019s Paid Knight',
    house: 'He brings a horse, a purse, and a message',
    hp: 222,
    lance: 34,
    skill: 0.8,
    reward: 1100,
    style: 'reader',
    tell: 'He watches where you strike, and guards it. Keep changing your line.',
    taunt: 'The Baron paid for my horse and my armour. He paid for a message, too. One thing at a time.',
    learn: 1,
    pal: { horse: '#241f22', horseDark: '#12100f', cloth: '#1d1a1f', cloth2: '#8f1f2a', plate: '#5d5a63', plateDark: '#35323a', plume: '#c22a35' },
  },
];

/*
 * Chapter Five: Fontainebleau, the 1530s. Canon (docs/PLOT.md, docs/CHARACTERS.md,
 * docs/CH2_PARIS.md): the court and its factions, Catherine de' Medici's patient
 * favour, and the pursuit to Château de Sampsonne, where Bart has become King
 * because he was "just there". The king's son Henri is the last rider: in canon
 * he is first a rival, later a friend.
 */
export const CH5_RIVALS = [
  {
    id: 'pouffe',
    name: 'Baron Pouffe',
    house: 'A faction with a very good tailor',
    hp: 212,
    lance: 32,
    skill: 0.6,
    reward: 900,
    style: 'classic',
    tell: 'Straight down the middle and quick about it. A steady lance answers him.',
    taunt: 'The king is dining at Fontainebleau this week. Try not to embarrass his table.',
    pal: { horse: '#4a3f38', horseDark: '#2b241f', cloth: '#7a4a8c', cloth2: '#f0d9a0', plate: '#d6d3c8', plateDark: '#807b6f', plume: '#f0d9a0' },
  },
  {
    id: 'marot',
    name: 'Cl\u00e9ment Marot',
    house: 'The king\u2019s poet, with a quick and careless lance',
    hp: 218,
    lance: 33,
    skill: 0.65,
    reward: 1000,
    style: 'fencer',
    tell: 'Fast and straight, and he never aims where he looked.',
    taunt: 'I wrote a ballad about your last tilt. It is mostly about the sand.',
    pal: { horse: '#3b3530', horseDark: '#211d19', cloth: '#2f6f8f', cloth2: '#f2e2b0', plate: '#d9dde2', plateDark: '#828892', plume: '#f2e2b0' },
  },
  {
    id: 'chataigneraie',
    name: 'La Ch\u00e2taigneraie',
    house: 'The king\u2019s best lance, and he knows it',
    hp: 242,
    lance: 35,
    skill: 0.72,
    reward: 1100,
    style: 'guard',
    tell: 'Shield up, lance low. Break the guard or wear out your arm.',
    taunt: 'They say you are the quiet one. The sand will be loud enough for both of us.',
    pal: { horse: '#3c2f2a', horseDark: '#221a16', cloth: '#1f3f75', cloth2: '#e8c96a', plate: '#cdd5e0', plateDark: '#768091', plume: '#e8c96a' },
  },
  {
    id: 'porcelet',
    name: 'Duke Porcelet',
    house: 'A great appetite for a small purse',
    hp: 200,
    lance: 30,
    skill: 0.56,
    reward: 1200,
    style: 'brute',
    tell: 'All weight and height. He only ever swings at the helm.',
    taunt: 'A duke does not ride for money. A duke rides for the lunch afterwards.',
    pal: { horse: '#4d3b2d', horseDark: '#2b2118', cloth: '#9a3f2c', cloth2: '#f2dfb0', plate: '#d8c9a8', plateDark: '#85755a', plume: '#f2dfb0' },
  },
  {
    id: 'henri',
    name: 'Henri, the King\u2019s Son',
    house: 'First a rival; later, something better',
    hp: 234,
    lance: 35,
    skill: 0.8,
    reward: 1400,
    style: 'reader',
    tell: 'He reads the line you rode last pass, and rides the one that beats it.',
    taunt: 'My father\u2019s court says you never speak. Good. I have never liked a loud opponent.',
    learn: 1,
    pal: { horse: '#3f3438', horseDark: '#241d20', cloth: '#2b5aa0', cloth2: '#f0d27a', plate: '#e0e4ea', plateDark: '#858c98', plume: '#f0d27a' },
  },
];

/*
 * Chapter Six: 1559, Paris and Château de Sampsonne. Canon (docs/PLOT.md,
 * docs/FINAL_JOUST.md): saving Henri II, Leonardo's helm and Catherine's favour
 * feed into the battle; the Baron gathers champions and pushes his weak claim;
 * the last champion is Lord Bart Sheen, healed and sober, still believing his
 * debt is owed. Win, lose or yield — every path puts knight and squire back
 * in the same room. The final rival is marked by the chapter's own `final` flag.
 */
export const CH6_RIVALS = [
  {
    id: 'montgomery',
    name: 'Gabriel de Montgomery',
    house: 'Captain of the Scots Guard',
    hp: 224,
    lance: 33,
    skill: 0.68,
    reward: 1300,
    style: 'fencer',
    tell: 'Fast and straight, and he never aims where he looked.',
    taunt: 'Stand aside, and let the year run.',
    pal: { horse: '#35373e', horseDark: '#1d1e22', cloth: '#2f4f8f', cloth2: '#d9c27a', plate: '#cfd4dc', plateDark: '#777d88', plume: '#d9c27a' },
  },
  {
    id: 'jarnac',
    name: 'Jarnac',
    house: 'Famous for one low, clever stroke',
    hp: 234,
    lance: 35,
    skill: 0.76,
    reward: 1400,
    style: 'reader',
    tell: 'He learns the plate you favour and guards it. Keep changing your line.',
    taunt: 'They will tell you it is not fair. It is not. It is only the same stroke every time.',
    learn: 2,
    pal: { horse: '#3d3630', horseDark: '#221d19', cloth: '#1f5a48', cloth2: '#e6d6a0', plate: '#d2d8d2', plateDark: '#7c837d', plume: '#e6d6a0' },
  },
  {
    id: 'porcelet',
    name: 'Duke Porcelet',
    house: 'The Baron\u2019s best-paid friend',
    hp: 194,
    lance: 29,
    skill: 0.52,
    reward: 1500,
    style: 'brute',
    tell: 'All weight and height. He only ever swings at the helm.',
    taunt: 'Still riding for the lunch. This castle does an excellent goose.',
    pal: { horse: '#4d3b2d', horseDark: '#2b2118', cloth: '#8f3a2a', cloth2: '#f2dfb0', plate: '#d8c9a8', plateDark: '#85755a', plume: '#f2dfb0' },
  },
  {
    id: 'bart',
    name: 'Lord Bart Sheen',
    house: 'Healed, sober, and the Baron\u2019s last champion',
    hp: 228,
    lance: 35,
    skill: 0.79,
    reward: 2200,
    style: 'reader',
    tell: 'He learns the plate you favour and guards it. He is the hardest tilt in the game. Keep changing your line.',
    taunt: 'Sorry about this, my boy. The Baron says I owe him.',
    learn: 1,
    pal: { horse: '#3f3230', horseDark: '#241b1a', cloth: '#8f2233', cloth2: '#e8c96a', plate: '#dfe5ec', plateDark: '#8d96a3', plume: '#f2d98a' },
  },
];

/** The six chapters, in order. Each one is its own lists, rivals and tune. */
export const CHAPTERS = [
  {
    n: 1,
    name: 'Chapter One',
    title: 'The First Lance',
    lists: 'The Lists at Amboise',
    head: 'The Lists',
    when: 'Montr\u00e9sor, 1515',
    blurb: 'The cramp, the Doctor, the Trick, and six riders at the fair.',
    lede: 'Six riders stand between this house and its honour. Each one rides harder and hits heavier, and every one you unhorse writes a new charge into your arms.',
    rivals: RIVALS,
    rules: CH1_RULES,
  },
  {
    n: 2,
    name: 'Chapter Two',
    title: 'The Ringer',
    lists: 'The Ring at Paris',
    head: 'The Ring',
    when: 'Paris, 1516',
    blurb: 'Baron-taken armour, half a wage, and four hired lances in the ring.',
    lede: 'A season of ringers: hired lances in borrowed colours, half a purse on the steps, and men who learn the plate you keep hitting. Change your line or lose the tilt.',
    rivals: CH2_RIVALS,
    rules: CH2_RULES,
  },
  {
    n: 3,
    name: 'Chapter Three',
    title: 'The Cloth of Gold',
    lists: 'The Field of the Cloth of Gold',
    head: 'The Cloth of Gold',
    when: 'Near Calais, 1520',
    blurb: 'Silk pavilions, an English duke, and a road that leads to Bart.',
    lede: 'The lists are silk and the ground is churned gold. English lances, French lances, and a duke who remembers your armour. Every rival here guards the plate you keep hitting \u2014 change your line.',
    rivals: CH3_RIVALS,
    rules: CH3_RULES,
  },
  {
    n: 4,
    name: 'Chapter Four',
    title: 'The Fake Death',
    lists: 'The Lists at Pavia',
    head: 'Pavia',
    when: 'Pavia, 1524',
    blurb: 'The mentor falls, the king is taken, and a message cuts deeper than a lance.',
    lede: 'A war in Italy, a company to feed, and men who have learned the same trick: guard the plate you favour. Win the lists, and a message waits at the end of them.',
    rivals: CH4_RIVALS,
    rules: CH4_RULES,
  },
  {
    n: 5,
    name: 'Chapter Five',
    title: 'Fontainebleau',
    lists: 'The Lists at Fontainebleau',
    head: 'Fontainebleau',
    when: 'Fontainebleau, the 1530s',
    blurb: 'Court factions, a crooked buckle, and a chase that ends at a crown.',
    lede: 'The court of Fontainebleau watches everything: the king\u2019s favourites, the king\u2019s poet, and the king\u2019s son. Every rival here guards the plate you keep hitting \u2014 change your line, and the road runs on to Ch\u00e2teau de Sampsonne.',
    rivals: CH5_RIVALS,
    rules: CH5_RULES,
  },
  {
    n: 6,
    name: 'Chapter Six',
    title: 'The Final Joust',
    lists: 'The Lists at Sampsonne',
    head: 'Sampsonne',
    when: 'Paris and Sampsonne, 1559',
    blurb: 'A king saved, a crown claimed, and the last rider on the lists is Bart.',
    lede: 'The year is 1559. Saving Henri II, Leonardo\u2019s helm and Catherine\u2019s favour feed into this battle. The Baron has gathered champions and a weak claim, and the last rider on the lists is Lord Bart Sheen. Win, lose or yield \u2014 this is the hardest tilt in the game.',
    rivals: CH6_RIVALS,
    rules: CH6_RULES,
    final: true,
  },
];

/** Clamp a save's chapter to the chapters the game actually has. */
export function chapterNumber(save) {
  const n = save && Number.isFinite(save.chapter) ? Math.floor(save.chapter) : 1;
  return Math.max(1, Math.min(CHAPTERS.length, n));
}

/** The chapter you are riding: its lists, its rivals, and its rules. */
export function chapterOf(save) {
  return CHAPTERS[chapterNumber(save) - 1];
}

/** Where this chapter's wins live. Returns the live array, so push works. */
export function beatenIn(save) {
  if (!save) return [];
  const n = chapterNumber(save);
  const key = n === 1 ? 'beaten' : 'beaten' + n;
  if (!Array.isArray(save[key])) save[key] = [];
  return save[key];
}

/** Has every rival of chapter n been unhorsed? */
export function chapterComplete(save, n) {
  if (!save || n < 1 || n > CHAPTERS.length) return false;
  const key = n === 1 ? 'beaten' : 'beaten' + n;
  return Array.isArray(save[key]) && save[key].length >= CHAPTERS[n - 1].rivals.length;
}

/** A chapter opens once the one before it is won, or once you have reached it. */
export function chapterUnlocked(save, n) {
  if (n <= 1) return true;
  if (n > CHAPTERS.length) return false;
  const reached = save ? Math.max(chapterNumber(save), save.maxChapter || 1) : 1;
  return reached >= n || chapterComplete(save, n - 1);
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);

/**
 * One pass of rival AI: how hard they run, where they aim, how cleanly they
 * strike. Their style is the whole read — a guard leans on the shield, a brute
 * hunts the helm, a fencer rides at the chest.
 */
export function rollRivalPass(rival) {
  const s = rival.skill;
  const st = RIVAL_STYLES[rival.style] || RIVAL_STYLES.classic;
  const speed = clamp(st.speed + s * st.gain + rnd(-st.jitter, st.jitter), 0.1, 1);
  const helmW = clamp(st.helm + s * 0.22, 0, 0.9);
  const shieldW = clamp(st.shield - s * 0.12, 0, 0.9 - helmW);
  const r = Math.random();
  const zone = r < helmW ? 0 : r < helmW + (1 - helmW - shieldW) ? 1 : 2;
  const aimQ = 1 + rnd(st.accuracy * 0.6, st.accuracy * 2.2);
  const q = Math.random();
  const strikeQ = q < 0.04 + s * 0.5 ? 'perfect' : q < 0.93 ? 'good' : 'poor';
  return { speed, zone: ZONES[zone].id, aimQ, strikeQ };
}

export function emptySave() {
  return {
    gold: 0,
    tokens: 0,
    chapter: 1,
    maxChapter: 1,
    beaten2: [],
    beaten3: [],
    beaten4: [],
    beaten5: [],
    beaten6: [],
    ch2Seen: {},
    ch3Seen: {},
    ch4Seen: {},
    ch5Seen: {},
    ch6Seen: {},
    finalPath: '',
    endingsSeen: {},
    up: { lance: 0, armor: 0, horse: 0 },
    training: 0,
    trained: {},
    trainingSeen: {},
    beaten: [],
    runs: 0,
    crowns: 0,
    seenTutorial: false,
    knight: 'bart',
    squire: 'gaspard',
    lady: 'claude',
    story: {},
    coat: { field: 'gules', charge: 'chevron' },
    barding: 0,
  };
}

export function loadSave() {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) raw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw);
    const base = emptySave();
    return {
      ...base,
      ...parsed,
      up: { ...base.up, ...(parsed.up || {}) },
      training: Math.max(0, Math.min(CHAPTERS.length, Number.isFinite(parsed.training) ? Math.floor(parsed.training) : 0)),
      trained: parsed.trained && typeof parsed.trained === 'object' ? parsed.trained : {},
      trainingSeen: parsed.trainingSeen && typeof parsed.trainingSeen === 'object' ? parsed.trainingSeen : {},
      coat: { ...base.coat, ...(parsed.coat || {}) },
      tokens: parsed.tokens || 0,
      chapter: Math.max(1, Math.min(CHAPTERS.length, Number.isFinite(parsed.chapter) ? Math.floor(parsed.chapter) : 1)),
      maxChapter: Math.max(1, Math.min(CHAPTERS.length, Number.isFinite(parsed.maxChapter) ? Math.floor(parsed.maxChapter) : Number.isFinite(parsed.chapter) ? Math.floor(parsed.chapter) : 1)),
      beaten: Array.isArray(parsed.beaten) ? parsed.beaten : [],
      beaten2: Array.isArray(parsed.beaten2) ? parsed.beaten2 : [],
      beaten3: Array.isArray(parsed.beaten3) ? parsed.beaten3 : [],
      beaten4: Array.isArray(parsed.beaten4) ? parsed.beaten4 : [],
      beaten5: Array.isArray(parsed.beaten5) ? parsed.beaten5 : [],
      beaten6: Array.isArray(parsed.beaten6) ? parsed.beaten6 : [],
      ch2Seen: parsed.ch2Seen && typeof parsed.ch2Seen === 'object' ? parsed.ch2Seen : {},
      ch3Seen: parsed.ch3Seen && typeof parsed.ch3Seen === 'object' ? parsed.ch3Seen : {},
      ch4Seen: parsed.ch4Seen && typeof parsed.ch4Seen === 'object' ? parsed.ch4Seen : {},
      ch5Seen: parsed.ch5Seen && typeof parsed.ch5Seen === 'object' ? parsed.ch5Seen : {},
      ch6Seen: parsed.ch6Seen && typeof parsed.ch6Seen === 'object' ? parsed.ch6Seen : {},
      finalPath: ['win', 'lose', 'yield'].includes(parsed.finalPath) ? parsed.finalPath : '',
      endingsSeen: parsed.endingsSeen && typeof parsed.endingsSeen === 'object' ? parsed.endingsSeen : {},
      story: parsed.story && typeof parsed.story === 'object' ? parsed.story : {},
    };
  } catch {
    return emptySave();
  }
}

export function saveGame(save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* private mode / quota: the game still plays, progress just won't stick */
  }
}

/* MUSHROOM & FRIENDS — 5x3 video slot, 30 fixed lines, medium volatility.
 * Pure logic, no DOM. Results come only from the rng passed in.
 *
 * The star is Mushroom, the good boy. The GLOW meter fills from fireflies and
 * lanterns; when it is full, the next spin drops 3 glowing wilds.
 * 3+ lanterns award Moonlit Spins: 8/12/16 free spins with every win x2.
 * Target RTP 96%. Max win 750x the bet per paid round.
 */
import { PAYLINES_30, mulberry32, stopReel } from './engine/v2/common.js';

export const REELS = 5, ROWS = 3;
export const LINES = PAYLINES_30;
export const GLOW_NEED = 40;
export const GLOW_WILDS = 3;
export const FS_MULT = 3;
export const FS_TABLE = { 3: 10, 4: 14, 5: 18 };
export const FS_RETRIGGER = 5;
export const MAX_WIN = 750;
export const META = {
  name: 'Mushroom & Friends',
  tagline: 'Cause he\u2019s a fungi.',
  rtp: 96.0,
  volatility: 'Medium',
};

/* line pays are multiples of the line bet (total bet / 30) */
export const PAYS = {
  W:      { 3: 40, 4: 200, 5: 800 },
  fox:    { 3: 80, 4: 320, 5: 1500 },
  owl:    { 3: 60, 4: 220, 5: 1000 },
  frog:   { 3: 45, 4: 150, 5: 600 },
  acorn:  { 3: 20, 4: 60, 5: 180 },
  fern:   { 3: 15, 4: 45, 5: 130 },
  fly:    { 3: 10, 4: 25, 5: 80 },
  A:      { 3: 6, 4: 15, 5: 40 },
  K:      { 3: 5, 4: 12, 5: 32 },
  Q:      { 3: 4, 4: 9, 5: 26 },
  J:      { 3: 3, 4: 7, 5: 20 },
};
export const SCATTER_PAY = { 3: 2, 4: 10, 5: 50 };
export const SYMBOLS = [
  { id: 'W', name: 'Mushroom Wild', wild: true, art: 'goodboy' },
  { id: 'S', name: 'Spore Lantern', scatter: true, art: 'lantern' },
  { id: 'fox', name: 'Fern the Fox', art: 'fox' },
  { id: 'owl', name: 'Pip the Owl', art: 'owl' },
  { id: 'frog', name: 'Moss the Frog', art: 'frog' },
  { id: 'acorn', name: 'Acorn', art: 'acorn' },
  { id: 'fern', name: 'Fern Leaf', art: 'fern' },
  { id: 'fly', name: 'Firefly', art: 'fly' },
  { id: 'A', name: 'A', art: 'A' },
  { id: 'K', name: 'K', art: 'K' },
  { id: 'Q', name: 'Q', art: 'Q' },
  { id: 'J', name: 'J', art: 'J' },
];
export const SCALE = 1.54; // tuned by simulation to about 96% RTP

const BASE = { J: 14, Q: 14, K: 13, A: 11, fly: 10, fern: 7, acorn: 6, frog: 6, owl: 4, fox: 4, S: 3 };
const OUTER = { ...BASE };
const INNER = { ...BASE, W: 2 };

function makeStrip(weights, seed) {
  const a = [];
  for (const id in weights) for (let i = 0; i < weights[id]; i++) a.push(id);
  const rnd = mulberry32(seed);
  for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
const STRIPS = [makeStrip(OUTER, 7717), makeStrip(INNER, 3313), makeStrip(INNER, 9199), makeStrip(INNER, 5521), makeStrip(OUTER, 6043)];

function evaluate(grid, bet, mult) {
  const lb = bet / LINES.length * mult;
  const wins = [];
  let total = 0;
  for (let li = 0; li < LINES.length; li++) {
    const line = LINES[li];
    let target = null, count = 0;
    for (let r = 0; r < REELS; r++) {
      const s = grid[r][line[r]];
      if (s === 'W') { count++; continue; }
      if (target === null) { target = s; count++; continue; }
      if (s === target) count++;
      else break;
    }
    if (count < 3) continue;
    if (target === null) target = 'W'; // a full wild line pays as the wild
    if (target === 'S') continue; // lanterns never pay a line
    const pay = PAYS[target] && PAYS[target][count];
    if (!pay) continue;
    const coins = Math.floor(pay * lb * SCALE);
    if (coins <= 0) continue;
    const cells = [];
    for (let r = 0; r < count; r++) cells.push([r, line[r]]);
    wins.push({ symbol: target, count, coins, line: li + 1, cells });
    total += coins;
  }
  return { wins, total };
}

function placeWilds(grid, n, rnd) {
  const added = [];
  // Two glow wilds land side by side on the same row, so the good boy always
  // gives that line a real chance. The third scatters for a little drama.
  if (n >= 2) {
    for (let tries = 0; tries < 12; tries++) {
      const row = (rnd() * ROWS) | 0;
      if ([1, 2].every(r => grid[r][row] !== 'S')) {
        for (let r = 1; r <= 2; r++) { grid[r][row] = 'W'; added.push([r, row]); }
        break;
      }
    }
  }
  const cells = [];
  for (let r = 0; r < REELS; r++) for (let c = 0; c < ROWS; c++) if (grid[r][c] !== 'S' && grid[r][c] !== 'W') cells.push([r, c]);
  for (let i = added.length; i < n && cells.length; i++) {
    const k = (rnd() * cells.length) | 0;
    const [r, c] = cells.splice(k, 1)[0];
    grid[r][c] = 'W';
    added.push([r, c]);
  }
  return added;
}

export function createGame(rng) {
  const rnd = typeof rng === 'function' ? rng : mulberry32((Date.now() ^ (Math.random() * 1e9)) >>> 0);

  function spin(bet, opts = {}) {
    const free = !!opts.free;
    const wilds = Math.max(0, Math.min(6, opts.wilds | 0));
    const stops = [];
    const grid = STRIPS.map(s => {
      const idx = Math.floor(rnd() * s.length);
      stops.push(idx);
      const col = [];
      for (let r = 0; r < ROWS; r++) col.push(s[(idx + r) % s.length]);
      return col;
    });
    const base = grid.map(col => col.slice());
    const added = wilds ? placeWilds(grid, wilds, rnd) : [];
    const scatters = [];
    for (let r = 0; r < REELS; r++) for (let c = 0; c < ROWS; c++) if (base[r][c] === 'S') scatters.push([r, c]);
    const sc = scatters.length;
    const mult = free ? FS_MULT : 1;
    const ev = evaluate(grid, bet, mult);
    let scatterCoins = 0, fsAward = 0;
    if (sc >= 3) {
      const key = String(Math.min(sc, 5));
      scatterCoins = Math.floor(bet * (SCATTER_PAY[key] || 0) * SCALE * mult);
      if (!free) fsAward = FS_TABLE[Math.min(sc, 5)] || 0;
      else fsAward = FS_RETRIGGER;
    }
    const totalWin = Math.min(ev.total + scatterCoins, Math.floor(bet * MAX_WIN));
    const glowGain = free ? 0 : (sc * 2 + base.flat().filter(x => x === 'fly').length);
    const ratio = bet ? totalWin / bet : 0;
    const tier = ratio >= 100 ? 'epic' : ratio >= 40 ? 'mega' : ratio >= 15 ? 'big' : totalWin > 0 ? 'small' : 'none';
    return {
      bet, free, grid, base, stops, wilds: added, wins: ev.wins, lineWin: ev.total,
      scatterCells: scatters, scatterCount: sc, scatterCoin: scatterCoins,
      totalWin, tier, fsAward, glowGain,
    };
  }

  return { spin, strips: STRIPS };
}

export { mulberry32 };

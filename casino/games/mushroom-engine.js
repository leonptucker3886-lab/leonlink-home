/* MUSHROOM & FRIENDS — 5x3 video slot, 30 fixed lines, medium volatility.
 * Pure logic, no DOM. Results come only from the rng passed in.
 *
 * The star is Mushroom, the good boy. The GLOW meter fills from fireflies and
 * lanterns; when it is full, the next spin drops 3 glowing wilds.
 * 3+ lanterns award Moonlit Spins: 10/14/18 free spins (3/4/5+ lanterns;
 * 6 or more pay and award as 5) with every win x3, retrigger +5.
 * RTP about 96.6% at every bet size (simulated, bonus included; see META).
 * Max win 750x the bet per paid round (a cap, reached only in theory).
 *
 * Pays are computed exactly, then settled in whole Glow: the fractional
 * remainder carries into the next spin instead of being floored away, so
 * small bets are not taxed by per-line rounding. Each line pays the better
 * of its leading wild-only run and its wild-substituted run.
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
  rtp: 96.6,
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
/* Tuned by simulation to about 96.6% RTP. Was 1.54 while per-line flooring
 * and the wild-only underpay were quietly holding RTP down; with both fixed
 * (exact fractional carry + wild-run max) 1.54 would pay about 98.5%, so the
 * scale came down to keep the game's economy where it was designed. */
export const SCALE = 1.508;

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

/* Exact (fractional) line evaluation. Each line pays the HIGHER of:
 *  - the leading wild-only run (W-W-W-J pays 3 wilds, not 4 Jacks), and
 *  - the wild-substituted run for the first non-wild symbol.
 * Lanterns never pay a line, but a wild run in front of one still pays.
 * Whole-Glow settlement (with fractional carry) happens in spin(). */
function evaluate(grid, bet, mult) {
  const lb = bet / LINES.length * mult;
  const wins = [];
  let totalExact = 0;
  for (let li = 0; li < LINES.length; li++) {
    const line = LINES[li];
    const seq = line.map((row, r) => grid[r][row]);
    let best = null;
    const consider = (symbol, count) => {
      if (count < 3 || !symbol || symbol === 'S') return;
      const pay = PAYS[symbol] && PAYS[symbol][count];
      if (!pay) return;
      const exact = pay * lb * SCALE;
      if (!best || exact > best.exact) best = { symbol, count, exact };
    };
    let wildRun = 0;
    while (wildRun < REELS && seq[wildRun] === 'W') wildRun++;
    consider('W', wildRun);
    let target = null, count = 0;
    for (let r = 0; r < REELS; r++) {
      const s = seq[r];
      if (s === 'W') { count++; continue; }
      if (target === null) { target = s; count++; continue; }
      if (s === target) count++;
      else break;
    }
    consider(target, count);
    if (!best) continue;
    const cells = [];
    for (let r = 0; r < best.count; r++) cells.push([r, line[r]]);
    wins.push({ symbol: best.symbol, count: best.count, exact: best.exact, coins: 0, line: li + 1, cells });
    totalExact += best.exact;
  }
  return { wins, totalExact };
}

/* Settle exact fractional pays in whole Glow. `carry` (0 <= carry < 1) is
 * last spin's leftover fraction; this spin pays floor(exact + carry) and
 * keeps the new remainder, so no fraction is ever floored away and RTP is
 * the same at a 10-Glow bet as at 10,000. The paid total is split back over
 * the winning lines/scatter (floor each, leftover coins to the largest
 * fractions) so displayed line wins sum to the amount actually paid.
 * At the 750x cap the split is proportional and the carry resets. */
function settleExact(components, exactTotal, carry, cap) {
  const due = exactTotal + carry;
  const paid = Math.min(cap, Math.floor(due));
  const nextCarry = paid >= cap ? 0 : due - paid;
  if (paid > 0 && components.length) {
    const capped = paid < Math.floor(due);
    const raw = components.map(c => capped ? (exactTotal > 0 ? c.exact / exactTotal * paid : 0) : c.exact);
    let assigned = 0;
    components.forEach((c, i) => { c.coins = Math.floor(raw[i]); assigned += c.coins; });
    const order = components.map((c, i) => i)
      .sort((a, b) => (raw[b] - Math.floor(raw[b])) - (raw[a] - Math.floor(raw[a])));
    for (let k = 0; assigned < paid && k < order.length; k++, assigned++) components[order[k]].coins++;
  }
  return { paid, carry: nextCarry };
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
  // Fractional-Glow remainder carried between spins (see settleExact).
  // The UI persists it alongside the glow meter via getCarry/setCarry.
  let carry = 0;

  function spin(bet, opts = {}) {
    const free = !!opts.free;
    const wilds = Math.max(0, Math.min(6, opts.wilds | 0));
    // Per-spin rng override: the UI passes the round's fair-play float
    // stream here, so paid and free spins all draw from the seeded stream.
    const r = typeof opts.rng === 'function' ? opts.rng : rnd;
    if (typeof opts.carry === 'number' && isFinite(opts.carry)) carry = Math.min(0.999999, Math.max(0, opts.carry));
    const stops = [];
    const grid = STRIPS.map(s => {
      const idx = Math.floor(r() * s.length);
      stops.push(idx);
      const col = [];
      for (let r = 0; r < ROWS; r++) col.push(s[(idx + r) % s.length]);
      return col;
    });
    const base = grid.map(col => col.slice());
    const added = wilds ? placeWilds(grid, wilds, r) : [];
    const scatters = [];
    for (let r = 0; r < REELS; r++) for (let c = 0; c < ROWS; c++) if (base[r][c] === 'S') scatters.push([r, c]);
    const sc = scatters.length;
    const mult = free ? FS_MULT : 1;
    const ev = evaluate(grid, bet, mult);
    // 6+ lanterns are possible on the grid; they pay and award as 5.
    let scatterExact = 0, fsAward = 0;
    if (sc >= 3) {
      const key = String(Math.min(sc, 5));
      scatterExact = bet * (SCATTER_PAY[key] || 0) * SCALE * mult;
      if (!free) fsAward = FS_TABLE[Math.min(sc, 5)] || 0;
      else fsAward = FS_RETRIGGER;
    }
    const scatterPart = { exact: scatterExact, coins: 0 };
    const exactWin = ev.totalExact + scatterExact;
    const settled = settleExact([...ev.wins, scatterPart], exactWin, carry, Math.floor(bet * MAX_WIN));
    carry = settled.carry;
    const wins = ev.wins.filter(w => w.coins > 0);
    const lineWin = wins.reduce((a, w) => a + w.coins, 0);
    const totalWin = settled.paid;
    const glowGain = free ? 0 : (sc * 2 + base.flat().filter(x => x === 'fly').length);
    const ratio = bet ? totalWin / bet : 0;
    const tier = ratio >= 100 ? 'epic' : ratio >= 40 ? 'mega' : ratio >= 15 ? 'big' : totalWin > 0 ? 'small' : 'none';
    return {
      bet, free, grid, base, stops, wilds: added, wins, lineWin,
      scatterCells: scatters, scatterCount: sc, scatterCoin: scatterPart.coins,
      totalWin, exactWin, carry, tier, fsAward, glowGain,
    };
  }

  return {
    spin, strips: STRIPS,
    getCarry: () => carry,
    setCarry: v => { carry = (typeof v === 'number' && isFinite(v)) ? Math.min(0.999999, Math.max(0, v)) : 0; },
  };
}

export { mulberry32 };

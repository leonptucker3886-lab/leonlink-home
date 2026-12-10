/* Balance sim: runs thousands of headless races and checks the tuning.
   node apexline/sim/balance-sim.mjs */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const Core = require('../js/race-core.js');
const D = require('../js/data.js');

const results = { fails: [], rows: [] };

function fmt(n, d = 2) { return Number(n).toFixed(d); }

function upgrades(level) {
  const u = {};
  D.UPGRADES.forEach(p => { u[p.id] = level; });
  return u;
}

// 1. Perf curve sanity: stock and maxed cars, monotonic top speed by class.
const perfs = D.VEHICLES.map(v => {
  const stock = Core.perf(v, {});
  const maxed = Core.perf(v, upgrades(6));
  if (!Number.isFinite(stock.topKmh) || !Number.isFinite(maxed.topKmh)) results.fails.push('NaN perf: ' + v.id);
  if (maxed.topKmh <= stock.topKmh) results.fails.push('upgrades do not add speed: ' + v.id);
  if (maxed.topKmh > 460) results.fails.push('top speed too high: ' + v.id + ' ' + fmt(maxed.topKmh, 0));
  return { id: v.id, klass: v.klass, stock: stock.topKmh, maxed: maxed.topKmh };
});
results.rows.push('PERF: ' + perfs.map(p => `${p.id} ${fmt(p.stock, 0)}->${fmt(p.maxed, 0)}`).join(' | '));

// 2. Race sim: stock class-appropriate cars, medium difficulty, all tracks.
let sims = 0, playerWins = 0, padded = 0, dnfs = 0; const byLevel = {0:[0,0],3:[0,0],6:[0,0]};
const times = {};
for (const track of D.TRACKS) {
  for (const level of [0, 3, 6]) {
    for (const v of D.VEHICLES.filter(v => !v.prize)) {
      const up = upgrades(level);
      const perf = Core.perf(v, up);
      const t = Core.buildTrack(track, {});
      const r = Core.simulateRace({
        track: t, vehicle: v, upgrades: up, perf, stockPerf: Core.perf(v, {}),
        laps: track.laps, rivals: 7, difficulty: track.diff,
        rivalNames: D.RIVAL_NAMES, seed: track.seed + level
      });
      sims++;
      if (!Number.isFinite(r.time) || r.time <= 0) { results.fails.push('bad time ' + v.id + ' ' + track.id); continue; }
      if (r.time > 600) { dnfs++; results.fails.push('race too long ' + v.id + ' ' + track.id + ' lvl' + level + ' ' + fmt(r.time, 0) + 's'); }
      if (r.place === 1) playerWins++;
      byLevel[level][0]++; if (r.place === 1) byLevel[level][1]++;
      if (r.place === 1 && level < 2 && v.klass === 'D' && track.diff >= 4) padded++;
      const key = track.id + ' lvl' + level;
      (times[key] = times[key] || []).push(r.time);
    }
  }
}
results.rows.push(`RACES: ${sims} sims, win rate ${fmt(playerWins / sims * 100, 1)}%, dnfs ${dnfs}`);
results.rows.push('BY TUNE: ' + [0,3,6].map(l => 'lvl'+l+' ' + fmt(byLevel[l][1]/byLevel[l][0]*100,1) + '%').join(' | '));
const keys = Object.keys(times).slice(0, 6);
keys.forEach(k => {
  const arr = times[k].sort((a, b) => a - b);
  results.rows.push(`  ${k}: median ${fmt(arr[Math.floor(arr.length / 2)], 1)}s`);
});

// 3. Economy: chrome per race vs car prices.
const econ = [];
for (const track of D.TRACKS) {
  const payout = Core.payoutFor({ place: 1, clean: true, laps: track.laps, fieldSize: 8 }, track, track.diff);
  econ.push({ id: track.id, chrome: payout.chrome, glow: Core.glowFor({ place: 1, laps: track.laps, fieldSize: 8 }, track.diff, track) });
}
results.rows.push('PAYOUTS: ' + econ.map(e => `${e.id} c${e.chrome}/g${e.glow}`).join(' '));
const avgWin = econ.reduce((a, b) => a + b.chrome, 0) / econ.length;
results.rows.push(`AVG WIN: ${Math.round(avgWin)} Chrome. Races to buy a 34k car: ${Math.ceil(34000 / avgWin)}`);

// 4. Progression check: fully upgraded D car should beat a stock A car sometimes.
const dMax = Core.simulateRace({
  track: Core.buildTrack(D.TRACKS[3]), vehicle: D.VEHICLES[0], upgrades: upgrades(6),
  perf: Core.perf(D.VEHICLES[0], upgrades(6)), laps: 2, rivals: 7, difficulty: 3, rivalNames: D.RIVAL_NAMES, seed: 7
});
results.rows.push(`TUNED STARTER: ${dMax.place}/${dMax.fieldSize} on switchback in ${fmt(dMax.time, 1)}s`);

// 5. Track build determinism + no NaN geometry.
for (const track of D.TRACKS) {
  const a = Core.buildTrack(track, {});
  const b = Core.buildTrack(track, {});
  if (a.lengthSegs !== b.lengthSegs) results.fails.push('nondeterministic track ' + track.id);
  if (a.segments.some(s => !Number.isFinite(s.curve) || !Number.isFinite(s.y))) results.fails.push('NaN geometry ' + track.id);
  if (track.laps * 8 < 6) results.fails.push('too few laps ' + track.id);
}

// 6. Glow payouts stay small and honest.
for (const g of econ) if (g.glow > 6) results.fails.push('glow payout too high ' + g.id);

// 7. Economy guards: solo/short/easy farming must not pay like a real race,
// weekly Glow must reward winning, quests must be attainable, rivals hold
// on the grid during the countdown, and the SW cache version must match.
{
  const gauntlet = D.TRACKS.find(t => t.id === 'gauntlet');
  const solo = Core.payoutFor({ place: 1, clean: true, laps: 1, fieldSize: 1 }, gauntlet, 5);
  if (solo.chrome !== 0) results.fails.push('solo race pays chrome: ' + solo.chrome);
  if (Core.glowFor({ place: 1, laps: 1, fieldSize: 1 }, 5, gauntlet) !== 0)
    results.fails.push('solo race pays glow');
  if (Core.glowFor({ place: 1, laps: 1, fieldSize: 7 }, 5, gauntlet) !== 0)
    results.fails.push('short race pays glow');
  const wk = D.WEEKLY.payout;
  for (let i = 1; i < wk.length; i++)
    if (wk[i] > wk[i - 1]) results.fails.push('weekly payout not descending at P' + (i + 1));
  const maxTop = Math.max(...D.VEHICLES.map(v => Core.perf(v, upgrades(6)).topKmh * 1.09));
  const q8 = D.QUESTS.find(q => q.id === 'q8');
  if (maxTop < q8.target) results.fails.push('q8 unattainable: max ' + maxTop.toFixed(0) + ' < ' + q8.target);
  const v = D.VEHICLES[0];
  const race = Core.createRace({ track: Core.buildTrack(D.TRACKS[0]), vehicle: v, upgrades: {},
    perf: Core.perf(v, {}), stockPerf: Core.perf(v, {}), laps: 2, rivals: 6, difficulty: 1,
    rivalNames: D.RIVAL_NAMES, seed: 42 });
  const gridBefore = race.opponents.map(o => o.progress);
  let guard = 0;
  while (!race.started && guard++ < 600) Core.step(race, { steer: 0, throttle: true }, Core.STEP);
  if (race.opponents.some((o, i) => o.progress !== gridBefore[i]))
    results.fails.push('rivals move during countdown');
  try {
    const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
    const m = sw.match(/VERSION = '([^']+)'/);
    if (!m || m[1] !== D.GAME.version)
      results.fails.push('sw VERSION ' + (m && m[1]) + ' != game version ' + D.GAME.version);
    if (!sw.includes('carart.js')) results.fails.push('sw precache missing carart.js');
  } catch (e) { results.fails.push('cannot read sw.js: ' + e.message); }
  results.rows.push('GUARDS: solo payout 0, weekly descending, q8 max ' + maxTop.toFixed(0) +
    ' km/h, grid holds, sw version ' + D.GAME.version);
}

console.log(results.rows.join('\n'));
console.log(results.fails.length ? 'FAILS:\n' + results.fails.slice(0, 30).join('\n') : 'ALL CHECKS PASS');
process.exit(results.fails.length ? 1 : 0);

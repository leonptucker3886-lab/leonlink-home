/* MUSHROOM & FRIENDS — slot UI.
 * Mushroom the good boy does stunts on the cabinet. Fern, Pip and Moss react
 * in the clearing. Glow is the shared AFTERGLOW balance: every bet is a debit,
 * every win is a credit, all through the core round lifecycle.
 */
import { boot, $, $$, h, BetControl, gameHeader, startRound, sfx, buzz, burst, pushRecent, fmtFull, fmtX, unlock, sleep, tween, modal, state, toast } from '/casino/core/ag.js';
import * as E from './mushroom-engine.js';
import { DEFS, SYMBOLS, icon, DOG, FRIENDS } from './mushroom-art.js';

boot({ nav: 'games' });

/* ---------- injected art ---------- */
const svgHost = h(`<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true">${DEFS}${Object.entries(SYMBOLS).map(([k, v]) => `<symbol id="ms-${k}" viewBox="0 0 100 100">${v}</symbol>`).join('')}</svg>`);
document.body.appendChild(svgHost);
$('#dogmount').innerHTML = DOG;
$$('.ms-friend').forEach(el => { el.querySelector('.av').innerHTML = FRIENDS[el.dataset.f]; });

const game = E.createGame();
const strips = game.strips;
const ROWS = E.ROWS, REELS = E.REELS;
const reduced = () => state.settings.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- rules ---------- */
const RULES = `<p><b>${E.REELS} reels × ${E.ROWS} rows, ${E.LINES.length} fixed lines.</b> A win starts on reel 1 and runs left to right. Mushroom (the wild) stands in for every symbol except the Spore Lantern, and a line always pays the better of its wild-only run and its substituted run — three wilds in a row pay as three wilds, never as a lesser symbol. Wilds land naturally on reels 2–4 only, so a wild-only line needs a glow spin (below), and five wilds on a line cannot happen.</p>
  <p><b>Glow meter.</b> Every firefly adds 1 glow and every lantern adds 2. At <b>${E.GLOW_NEED}</b> the meter is full: Mushroom does a stunt and your next paid spin gets <b>${E.GLOW_WILDS} glowing wilds</b>. The meter is saved on this device, so reloading never loses your glow. Raising your bet scales the meter down in proportion, so the glow spin always pays at the bet that earned it — fill it cheap, and it stays cheap.</p>
  <p><b>Moonlit Spins.</b> 3, 4 or 5+ Spore Lanterns anywhere award <b>${E.FS_TABLE[3]}, ${E.FS_TABLE[4]} or ${E.FS_TABLE[5]}</b> free spins (6 or more lanterns pay and award as 5). Every win during them pays <b>×${E.FS_MULT}</b>. Three or more lanterns during the feature add <b>+${E.FS_RETRIGGER}</b> more spins.</p>
  <p><b>Max win ${E.MAX_WIN}× the bet</b> per paid round.</p>
  <p>Wins are figured exactly and settled in whole Glow: any fraction of a coin carries into your next spin instead of rounding away, so the return is the same at the smallest bet as at the largest. Theoretical RTP <b>about ${E.META.rtp}%</b> from simulated paid rounds of this engine, bonus included. Medium volatility. Hit frequency about 31.6%; Moonlit Spins about 1 in 98 paid spins; Glow meter full about 1 in 16. Every spin — paid and free — draws from the round's fair-play seed stream.</p>
  <p>Glow Coins are play money with no cash value. 18+.</p>`;
gameHeader($('#panel'), { title: E.META.name, rules: RULES });
/* The game header (with its How-to-play button) is hidden under 900px, so
 * phones get their own rules button in the spin row; it opens the same modal. */
const rulesBtn = $('#rulesBtn');
if (rulesBtn) rulesBtn.onclick = () => { sfx('tap'); const info = $('.ms-panel .ghead .info'); if (info) info.click(); };

/* ---------- controls ---------- */
/* Glow bet-lock: the meter is earned at a bet, so raising the bet scales
 * the meter down in proportion (fill at 10, raise to 1,000, and 40 glow
 * becomes 0). Lowering the bet never adds glow. This kills the bet-switch
 * exploit at every point in the cycle, not just once the meter is full. */
let prevBet = null;
const bet = BetControl($('#betslot'), { game: 'mushroom', min: 10, onChange: v => {
  if (prevBet && v > prevBet && (glow > 0 || goodboy)) {
    glow = Math.floor(glow * prevBet / v);
    if (glow < E.GLOW_NEED) goodboy = false;
    paintGlow();
    toast('Bet raised · glow meter scaled to ' + glow + ' / ' + E.GLOW_NEED, 'l');
  }
  prevBet = v;
} });
prevBet = bet.value;
const speedKey = 'afterglow:mushroom:speed';
let speed = localStorage.getItem(speedKey) === 'fast' ? 'fast' : 'normal';
$$('#spd button').forEach(x => x.classList.toggle('on', x.dataset.s === speed));
$('#spd').onclick = e => { const b = e.target.closest('button'); if (!b || busy) return; sfx('tap'); speed = b.dataset.s; localStorage.setItem(speedKey, speed); $$('#spd button').forEach(x => x.classList.toggle('on', x === b)); };

/* ---------- social state ---------- */
const SKEY = 'mushroom:social';
let social = { boys: 0, spins: 0, best: 0 };
try { social = Object.assign(social, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) {}
const saveSocial = () => { try { localStorage.setItem(SKEY, JSON.stringify(social)); } catch (e) {} };
const statBest = $('#statBest'), statSpins = $('#statSpins'), statBoys = $('#statBoys'), goodboysEl = $('#goodboys');
function paintSocial() {
  statBest.textContent = social.best > 0 ? fmtX(social.best) : '0×';
  statSpins.textContent = fmtFull(social.spins);
  statBoys.textContent = fmtFull(social.boys);
  goodboysEl.textContent = social.boys + (social.boys === 1 ? ' good boy' : ' good boys');
}
paintSocial();

/* ---------- glow (persisted: meter, ready wilds, fractional carry) ---------- */
const DEMO = new URLSearchParams(location.search).has('demo');
const GKEY = 'afterglow:mushroom:glow';
let glow = 0, goodboy = false;
try {
  const saved = JSON.parse(localStorage.getItem(GKEY) || '{}');
  glow = Math.max(0, Math.min(E.GLOW_NEED, Math.floor(saved.glow) || 0));
  goodboy = !!saved.goodboy;
  if (goodboy) glow = E.GLOW_NEED;
  // A meter saved at a smaller bet scales down if the bet has since risen
  // (e.g. changed in another tab), same as raising it here.
  if (saved.glowBet > 0 && bet.value > saved.glowBet && glow > 0) {
    glow = Math.floor(glow * saved.glowBet / bet.value);
    if (glow < E.GLOW_NEED) goodboy = false;
  }
  game.setCarry(saved.carry);
} catch (e) {}
function saveGlow() {
  if (DEMO) return; // demo hooks must not overwrite a real player's meter
  try { localStorage.setItem(GKEY, JSON.stringify({ glow, goodboy, glowBet: bet.value, carry: game.getCarry() })); } catch (e) {}
}
const glowbar = $('#glowbar'), glowfill = $('#glowfill'), glowtxt = $('#glowtxt');
function paintGlow() {
  const pct = goodboy ? 100 : Math.min(100, glow / E.GLOW_NEED * 100);
  glowfill.style.width = pct + '%';
  glowtxt.textContent = goodboy ? 'FULL' : glow + ' / ' + E.GLOW_NEED;
  glowbar.classList.toggle('ready', goodboy);
  saveGlow();
}
paintGlow();

/* ---------- reels ---------- */
const reelsEl = $('#reels'), stage = $('#stage');
const reels = [];
const cellHTML = k => `<div class="ms-cell k-${k}">${icon(k)}</div>`;
const prevSym = (i, st) => strips[i][(st - 1 + strips[i].length) % strips[i].length];
const nextSym = (i, st) => strips[i][(st + ROWS) % strips[i].length];
function setStrip(i, above, col, below) {
  const st = reels[i].strip;
  st.getAnimations().forEach(a => a.cancel());
  st.innerHTML = [above, ...col, below].map(cellHTML).join('');
  st.style.transform = 'translateY(-20%)';
}
const startStops = [0, 1, 2, 3, 4].map(i => Math.floor(Math.random() * strips[i].length));
for (let i = 0; i < REELS; i++) {
  const el = reelsEl.appendChild(h('<div class="ms-reel"><div class="ms-strip"></div></div>'));
  reels.push({ el, strip: $('.ms-strip', el) });
  const col = [strips[i][startStops[i]], strips[i][(startStops[i] + 1) % strips[i].length], strips[i][(startStops[i] + 2) % strips[i].length]];
  setStrip(i, prevSym(i, startStops[i]), col, nextSym(i, startStops[i]));
}
const cellAt = (i, r) => reels[i].strip.children[1 + r];

/* ---------- win presentation ---------- */
let cycleT = null, winShown = 0;
function clearWins() {
  clearInterval(cycleT); cycleT = null;
  reelsEl.classList.remove('won');
  $$('.ms-cell.win', reelsEl).forEach(c => c.classList.remove('win'));
}
const symName = id => { const s = E.SYMBOLS.find(x => x.id === id); return s ? s.name : id; };
function mark(cells) { cells.forEach(([i, r]) => cellAt(i, r).classList.add('win')); }
function winText(w) {
  return `${icon(w.symbol)}<span><b style="color:#fff">${symName(w.symbol).toUpperCase()}</b> × ${w.count} · ${fmtFull(w.coins)}</span>`;
}
function scatterText(res) {
  return `${icon('lantern')}<span><b style="color:#fff">${res.scatterCount} SPORE LANTERNS</b>${res.scatterCoin ? ' · ' + fmtFull(res.scatterCoin) : ''}${res.fsAward ? ' · +' + res.fsAward + ' spins' : ''}</span>`;
}
function showWins(res, stake, total) {
  const items = res.wins.slice().sort((a, b) => b.coins - a.coins).map(w => ({ html: winText(w), cells: w.cells }));
  if (res.scatterCount >= 3) items.unshift({ html: scatterText(res), cells: res.scatterCells });
  if (!items.length) return 0;
  reelsEl.classList.add('won');
  items.forEach(it => mark(it.cells));
  const msg = $('#winmsg');
  const paint = it => { msg.innerHTML = it.html; };
  paint(items[0]);
  if (items.length > 1) {
    let k = 0;
    clearInterval(cycleT);
    cycleT = setInterval(() => {
      k = (k + 1) % items.length;
      $$('.ms-cell.win', reelsEl).forEach(c => c.classList.remove('win'));
      mark(items[k].cells);
      paint(items[k]);
    }, 1500);
  }
  const fr = reelsEl.getBoundingClientRect(), big = total / (stake || 1) >= 8;
  if (!reduced()) burst(fr.left + fr.width / 2, fr.top + fr.height / 2, { count: big ? 42 : 14, speed: big ? 7 : 4.5, colors: ['#ffd166', '#43e2b8', '#fff3d6', '#ff9d4d'], gravity: .12 });
  return items.length;
}
function countWin(coins, ms = 600) {
  $('#winbox').classList.toggle('on', coins > 0);
  tween(winShown, coins, ms, v => ($('#winamt').textContent = fmtFull(v)));
  winShown = coins;
}

/* ---------- reels animation ---------- */
async function animateSpin(res) {
  const fast = speed === 'fast', red = reduced();
  clearWins();
  const perCell = fast ? 30 : 44, AN = fast ? 430 : 760;
  const times = [];
  let t = 0, scat = 0;
  for (let i = 0; i < REELS; i++) {
    const anticipate = scat >= 2 && !red;
    t = i === 0 ? (fast ? 300 : 680) : t + (fast ? 95 : 190) + (anticipate ? AN : 0);
    times.push({ t: red ? 100 + i * 60 : t, anticipate });
    if (res.grid[i].includes('S')) scat++;
  }
  sfx('spin');
  const spinT = setInterval(() => sfx('spin'), fast ? 200 : 300);
  const anims = res.grid.map((col, i) => {
    const { strip, el } = reels[i], S = strips[i], n = S.length, stop = res.stops[i];
    const old = [...strip.children].slice(1, 1 + ROWS).map(c => c.classList[1].slice(2));
    const F = Math.max(5, Math.round(times[i].t / perCell));
    const filler = Array.from({ length: F }, (_, j) => S[(stop + ROWS + j) % n]);
    const seq = [S[(stop - 1 + n) % n], ...col, ...filler, ...old, 'J'];
    strip.getAnimations().forEach(a => a.cancel());
    strip.innerHTML = seq.map(cellHTML).join('');
    const N = seq.length;
    const from = -(N - ROWS - 1) / N * 100, to = -1 / N * 100;
    if (!red) el.classList.add('spinning');
    if (times[i].anticipate) setTimeout(() => { el.classList.add('antic'); sfx('rise'); buzz(12); }, Math.max(0, times[i].t - AN));
    const a = strip.animate([{ transform: `translateY(${from}%)` }, { transform: `translateY(${to}%)` }],
      { duration: times[i].t, easing: red ? 'linear' : 'cubic-bezier(.32,.05,.35,1.05)', fill: 'forwards' });
    return a;
  });
  for (let i = 0; i < REELS; i++) {
    await anims[i].finished.catch(() => {});
    reels[i].el.classList.remove('spinning', 'antic');
    setStrip(i, prevSym(i, res.stops[i]), res.grid[i], nextSym(i, res.stops[i]));
    sfx('stop'); buzz(7);
    if (res.grid[i].includes('S')) {
      res.grid[i].forEach((g, r) => g === 'S' && cellAt(i, r).classList.add('land'));
      sfx('reveal');
    }
  }
  clearInterval(spinT);
}

/* ---------- Muk's voice + stunts ---------- */
const mush = $('#mush'), bubble = $('#bubble'), bubbleText = $('#bubbleText');
let bubbleT = 0, stuntT = 0;
const QUOTES = [
  'Cause he\u2019s a fungi!',
  'I\u2019m a fun guy.',
  'Good boy!',
  'Is this dog here?',
  'Who\u2019s a good boy?',
  'More glow. Please.',
  'The moon tastes like cheese.',
  'I found an acorn.'
];
function say(text, ms = 2800) {
  bubbleText.textContent = text;
  bubble.classList.add('on');
  clearTimeout(bubbleT);
  bubbleT = setTimeout(() => bubble.classList.remove('on'), ms);
}
function stunt(name, quote) {
  mush.classList.remove('stunt-flip', 'stunt-hop', 'stunt-spin', 'stunt-howl', 'stunt-paw', 'stunt-dig');
  void mush.offsetWidth;
  mush.classList.add('stunt-' + name);
  if (quote) say(quote);
  clearTimeout(stuntT);
  stuntT = setTimeout(() => mush.classList.remove('stunt-' + name), 1200);
}
function wow(on) { mush.classList.toggle('wow', !!on); }

let runnerT = 0;
function runner() {
  if (reduced()) return;
  const el = h(`<div class="ms-runner">${DOG}</div>`);
  stage.appendChild(el);
  clearTimeout(runnerT);
  runnerT = setTimeout(() => el.remove(), 2100);
}

/* ---------- friends ---------- */
const friendEls = $$('.ms-friend');
const FRIEND_LINES = {
  win: [
    ['fox', 'That\u2019s a fungi move!'], ['owl', 'Good boy, Mush.'], ['frog', 'Ribbit. Nice one.'],
    ['fox', 'The clearing approves.'], ['owl', 'I saw that. Beautiful.']
  ],
  big: [
    ['owl', 'GOOD BOY! GOOD BOY!'], ['fox', 'A feast tonight!'], ['frog', 'The moss is cheering.']
  ],
  fs: [
    ['owl', 'Moon\u2019s up. Let\u2019s glow.'], ['frog', 'Moonlit spins!'], ['fox', 'Every win times three!']
  ],
  glow: [
    ['fox', 'He\u2019s glowing!'], ['frog', 'Full glow. Good boy.'], ['owl', 'The reels are listening.']
  ],
  lose: [
    ['fox', 'Shake it off, Mush.'], ['owl', 'The clearing waits.'], ['frog', 'One more spin?']
  ]
};
const CHATTER = [
  'Fern: cause he\u2019s a fungi.',
  'Pip: the moon is up. So is Mushroom.',
  'Moss: I found a good stick.',
  'Fern: the fireflies are out tonight.',
  'Pip: who\u2019s a good boy?',
  'Moss: the moss is damp. Perfect.',
  'Fern: I saw a 40× in the ferns once.',
  'Pip: keep an eye on the lanterns.'
];
const ticker = $('#ticker'), feed = $('#feed');
let chatT = 0;
function react(kind) {
  const pool = FRIEND_LINES[kind] || FRIEND_LINES.win;
  const [who, line] = pool[Math.floor(Math.random() * pool.length)];
  const el = friendEls.find(f => f.dataset.f === who);
  if (!el) return;
  friendEls.forEach(f => f.classList.remove('talk'));
  $('.say', el).textContent = line;
  el.classList.add('talk');
  const name = who === 'fox' ? 'Fern' : who === 'owl' ? 'Pip' : 'Moss';
  ticker.textContent = name + ': ' + line;
  feed.textContent = name + ': ' + line;
  clearTimeout(chatT);
  chatT = setTimeout(() => el.classList.remove('talk'), 3000);
}
setInterval(() => {
  if (document.querySelector('.ms-friend.talk')) return;
  ticker.textContent = CHATTER[Math.floor(Math.random() * CHATTER.length)];
}, 7800);

/* ---------- paytable ---------- */
const lineMult = pay => pay * E.SCALE / E.LINES.length;
function paytableHTML(stake) {
  const v = pay => {
    const m = lineMult(pay);
    return stake ? `${fmtFull(Math.floor(stake * m))} <i>Glow</i>` : `${fmtX(m)} <i>bet</i>`;
  };
  const rows = ['fox', 'owl', 'frog', 'acorn', 'fern', 'fly', 'A', 'K', 'Q', 'J'].map(id => {
    const p = E.PAYS[id];
    return `<div class="row">${icon(id)}<div class="v">${[5, 4, 3].map(n => `<i>${n}×</i>${v(p[n])}`).join('<br>')}</div></div>`;
  }).join('');
  const sc = [5, 4, 3].map(n => `<i>${n === 5 ? '5+' : n}×</i>${stake ? fmtFull(Math.floor(stake * E.SCATTER_PAY[n] * E.SCALE)) + ' <i>Glow</i>' : fmtX(E.SCATTER_PAY[n] * E.SCALE) + ' bet'}`).join('<br>');
  return `<p class="faint" style="font-size:12px;margin:0 0 8px">Line pays are in Glow for your ${stake ? fmtFull(stake) : 'current'} bet, rounded down for display — fractions of a coin carry into your next spin, so nothing rounds away. Wilds substitute for everything except the lantern, and a line pays the better of its wild-only and substituted runs.</p>
    <div class="ms-pt">${rows}
      <div class="row wide">${icon('W')}<div class="v"><b>MUSHROOM WILD</b><br>Stands in for every symbol except the lantern. Lands naturally on reels 2–4; a wild-only line needs a glow spin, and five wilds cannot land on one line.<br>${[4, 3].map(n => `<i>${n}×</i>${v(E.PAYS.W[n])}`).join('<br>')}</div></div>
      <div class="row wide">${icon('lantern')}<div class="v"><b>SPORE LANTERN</b><br>Pays anywhere. 3 / 4 / 5+ trigger ${E.FS_TABLE[3]} / ${E.FS_TABLE[4]} / ${E.FS_TABLE[5]} Moonlit Spins at ×${E.FS_MULT} (6 or more pay and award as 5).<br>${sc}</div></div>
    </div>
    <p class="faint" style="font-size:12px">Glow meter: firefly +1, lantern +2. At ${E.GLOW_NEED}, your next paid spin gets ${E.GLOW_WILDS} wilds. Max win ${E.MAX_WIN}×.</p>`;
}
$('#ptbtn').onclick = () => { sfx('tap'); modal(`<h2>Paytable</h2>${paytableHTML(bet.value)}`); };

/* ---------- banners ---------- */
const bannerEl = $('#banner'), bannerK = $('#bannerK'), bannerT = $('#bannerT'), bannerS = $('#bannerS');
let bannerEnd = null;
function banner(k, t, s, ms = 2200) {
  bannerK.textContent = k; bannerT.textContent = t; bannerS.textContent = s || '';
  bannerEl.hidden = false;
  if (bannerEnd) bannerEnd();
  return new Promise(res => {
    let done = false;
    const end = () => { if (done) return; done = true; bannerEl.hidden = true; bannerEl.onclick = null; bannerEnd = null; res(); };
    bannerEnd = end;
    bannerEl.onclick = end;
    setTimeout(end, ms);
  });
}

/* ---------- sound helpers ---------- */
function winSound(mult) {
  if (mult >= 25) { sfx('big'); buzz([30, 40, 30, 40, 80]); }
  else if (mult >= 5) { sfx('win'); buzz(18); }
  else if (mult > 0) { sfx('gem'); buzz(10); }
}

/* ---------- fair-play stream ----------
 * Every spin draws from the round's seeded float stream (the same stream
 * the Fair play page describes), paid and free alike. Each spin takes a
 * fixed 32-float block and consumes it in order — 5 reel stops plus up to
 * 15 wild-placement draws, so 32 is always enough and the outcome is fully
 * determined by the round's seeds/nonce. No round (demo hook) = local rng. */
async function fairRng(round) {
  if (!round) return undefined;
  const floats = await round.floats(32);
  let i = 0;
  return () => {
    if (i >= floats.length) throw new Error('fair stream exhausted');
    return floats[i++];
  };
}

/* ---------- free spins ---------- */
async function runFree(stake, count, startTotal, round, onTotal) {
  let left = count, won = 0, played = 0, total = startTotal;
  const cap = Math.floor(stake * E.MAX_WIN);
  stage.classList.add('fsmode');
  $('#fsbar').hidden = false;
  $('#fsleft').textContent = left;
  $('#fswon').textContent = '0';
  const fast = () => speed === 'fast';
  sfx('level');
  while (left > 0 && total < cap) {
    left--; played++;
    $('#fsleft').textContent = left;
    const f = game.spin(stake, { free: true, rng: await fairRng(round) });
    saveGlow(); // fractional carry moved; keep it persisted
    const add = f.totalWin;
    if (add) {
      won += add; total = Math.min(cap, total + add);
      if (onTotal) onTotal(total); // so an error mid-feature still pays what's won
    }
    await animateSpin(f);
    if (add) {
      showWins(f, stake, add);
      countWin(total, 520);
      winSound(add / stake);
      if (add / stake >= 10) { wow(true); runner(); stunt('hop', 'GOOD BOY!'); react('big'); }
      else react('win');
    }
    if (f.scatterCount >= 3) {
      left += E.FS_RETRIGGER;
      $('#fsleft').textContent = left;
      toast('Retrigger · +' + E.FS_RETRIGGER + ' Moonlit Spins', 'l');
      sfx('reveal');
    }
    $('#fswon').textContent = fmtFull(won);
    await sleep(add ? (fast() ? 420 : 760) : (fast() ? 120 : 260));
  }
  $('#fsbar').hidden = true;
  stage.classList.remove('fsmode');
  return { won, played, total };
}

/* ---------- main spin ---------- */
let busy = false;
function paintControls() {
  const s = $('#spin');
  s.disabled = busy;
  s.textContent = busy ? 'SPINNING…' : 'SPIN';
  bet.disable(busy); // raising the bet scales the glow meter down (see BetControl onChange)
  $$('#spd button').forEach(b => (b.disabled = busy));
}

async function play() {
  if (busy) return;
  const stake = bet.value;
  const round = await startRound('mushroom', stake);
  if (!round) return;
  busy = true; paintControls();
  const fast = () => speed === 'fast';
  let total = 0, fsPlayed = 0, maxMult = 0, ended = false, wilds = 0, baseSpun = false;
  try {
    winShown = 0;
    $('#winamt').textContent = '0';
    $('#winbox').classList.remove('on');
    $('#winmsg').textContent = 'Good luck, good boy.';
    wow(false);

    if (goodboy) {
      wilds = E.GLOW_WILDS;
      goodboy = false; glow = 0; paintGlow();
      stunt('flip', 'GOOD BOY! Three wilds.');
      react('glow');
      await banner('Good boy', 'THREE GLOW WILDS', 'This spin is extra good', 1600);
    }

    sfx('bet'); buzz(8);
    const res = game.spin(stake, { wilds, rng: await fairRng(round) });
    baseSpun = true;
    total = res.totalWin; // recorded before animation, so an error still pays it
    saveGlow(); // fractional carry moved; keep it persisted
    await animateSpin(res);
    const items = showWins(res, stake, total);
    if (total > 0) {
      countWin(total, 600);
      maxMult = total / stake;
      winSound(maxMult);
      social.best = Math.max(social.best, maxMult);
      if (maxMult >= 12) { wow(true); stunt('hop', 'GOOD BOY!'); runner(); react('big'); }
      else if (items) { react('win'); if (!reduced() && Math.random() < .45) say(QUOTES[Math.floor(Math.random() * QUOTES.length)]); }
    } else {
      react('lose');
      stunt('paw');
    }

    glow = Math.min(E.GLOW_NEED, glow + res.glowGain);
    if (glow >= E.GLOW_NEED) {
      glow = E.GLOW_NEED; goodboy = true;
      unlock('mushglow');
      sfx('reveal'); toast('Glow full · 3 wilds ready for the next spin', 'l');
      stunt('howl', 'I\u2019m a fun guy!');
      react('glow');
    }
    paintGlow();

    if (res.scatterCount >= 3) {
      unlock('mushroom');
      fsPlayed = res.fsAward;
      stunt('howl', 'Moon\u2019s up! Let\u2019s glow.');
      react('fs');
      await banner('The clearing goes quiet', 'MOONLIT SPINS', `${fsPlayed} free spins · every win ×${E.FS_MULT} · +${E.FS_RETRIGGER} retrigger`, 2600);
      const fs = await runFree(stake, fsPlayed, total, round, t => { total = t; });
      total = fs.total;
      fsPlayed = fs.played;
      countWin(total, 800);
      if (total >= stake * E.MAX_WIN) toast('Max win reached · ' + fmtX(E.MAX_WIN), 'y', 5000);
    }

    total = Math.min(total, Math.floor(stake * E.MAX_WIN));
    maxMult = total / stake;
    social.best = Math.max(social.best, maxMult);
    social.spins++;
    saveSocial(); paintSocial();

    const payout = Math.floor(total);
    round.settle(payout, { mult: maxMult, detail: `mushroom · ${fmtX(maxMult)}${fsPlayed ? ' · ' + fsPlayed + ' moonlit spins' : ''}${wilds ? ' · ' + wilds + ' glow wilds' : ''}` });
    countWin(payout, 700);
    pushRecent($('#recent'), (fsPlayed ? 'FS ' : '') + fmtX(maxMult), maxMult >= 10 ? 'b' : maxMult >= 1 ? 'w' : '');
    if (fsPlayed) {
      $('#winmsg').innerHTML = `<span>Round total · base + ${fsPlayed} Moonlit Spins · ${fmtX(maxMult)}</span>`;
    } else if (payout <= 0) {
      $('#winmsg').textContent = 'No win · the clearing waits';
    }
    ended = true;
  } catch (err) {
    console.error('[mushroom]', err);
    if (!ended) {
      // The stake was already debited: refund it in full, or pay whatever
      // was already won if that's more. Never settle an error at zero.
      if (wilds && !baseSpun) { goodboy = true; glow = E.GLOW_NEED; paintGlow(); }
      const refund = Math.max(stake, Math.floor(total));
      try { round.settle(refund, { detail: 'mushroom · error · stake refunded' }); } catch (e) {}
      toast(total > stake
        ? 'Something went wrong — your win so far is safe.'
        : 'Something went wrong — your stake was refunded.', 'r');
    } else {
      toast('Something went wrong — the round is safe.', 'r');
    }
  } finally {
    busy = false; paintControls(); saveGlow();
  }
}
paintControls();

$('#spin').onclick = () => { sfx('tap'); play(); };
addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat) return;
  if (e.target.closest?.('input,textarea,select') || $('.scrim')) return;
  e.preventDefault();
  play();
});

/* ---------- pet + brag ---------- */
$('#petBtn').onclick = e => {
  social.boys++; saveSocial(); paintSocial();
  sfx('gem'); buzz(8);
  stunt('hop', 'Good boy!');
  say(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  const r = e.currentTarget.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, { count: 16, speed: 4, colors: ['#ffd166', '#b9ffe6', '#ff9d4d', '#ffb2c0'], gravity: .08 });
  feed.textContent = 'You: good boy, Mush.';
};

$('#bragBtn').onclick = async () => {
  const stake = bet.value;
  const mult = social.best || 0;
  const text = mult > 0
    ? `Mushroom & Friends: ${fmtX(mult)} win on AFTERGLOW. Good boy! Cause he's a fungi.`
    : `Mushroom & Friends on AFTERGLOW. Cause he's a fungi. Good boy!`;
  const url = 'https://www.leonlink.net/casino/games/mushroom.html';
  sfx('tap');
  try {
    if (navigator.share) { await navigator.share({ title: 'Mushroom & Friends', text, url }); return; }
    await navigator.clipboard.writeText(text + ' ' + url);
    toast('Brag copied. Tell the clearing.', 'l');
  } catch (err) {
    try {
      const ta = document.createElement('textarea'); ta.value = text + ' ' + url; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      toast('Brag copied. Tell the clearing.', 'l');
    } catch (e) { toast('Could not copy the brag.', 'r'); }
  }
};

/* first hello */
setTimeout(() => { say('Cause he\u2019s a fungi!', 6000); stunt('hop'); }, 1300);

/* ---------- QA hooks (demo link only) ---------- */
window.MUSH = {
  state: () => ({ glow, goodboy, busy, bet: bet.value, coins: state.coins, best: social.best }),
  play,
  pet: () => $('#petBtn').click(),
};
if (DEMO) {
  window.MUSH_DEMO = {
    glow() { glow = E.GLOW_NEED; goodboy = true; paintGlow(); },
    reset() { glow = 0; goodboy = false; paintGlow(); },
    stunt: n => stunt(n || 'flip', 'Cause he\u2019s a fungi!'),
    big() { wow(true); runner(); stunt('hop', 'GOOD BOY!'); banner('Good boy', 'A VERY GOOD BOY', 'Look at him go', 2200); },
    async fs(n = 10) { busy = true; paintControls(); await banner('The clearing goes quiet', 'MOONLIT SPINS', `${n} free spins · every win ×${E.FS_MULT}`, 1400); await runFree(bet.value, n, 0); busy = false; paintControls(); }
  };
}

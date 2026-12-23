// Bootstrap: save state, screens, ladder/armory, and the render loop.

import * as Art from './art.js';
import { drawCrest } from './crest.js';
import { Match } from './match.js';
import {
  PROLOGUE,
  FINALE_BEATS,
  CH2_FINALE,
  CH3_FINALE,
  CH4_FINALE,
  CH5_FINALE,
  CH6_ENDINGS,
  ENDINGS,
  storyFor,
  storyKey,
} from './story.js';
import { playScene, SCENES, storyScene, resultScene, trainingScene } from './scenes.js';
import {
  CHAPTERS,
  UPGRADES,
  MAX_LEVEL,
  TRAINING_RIVAL,
  KNIGHTS,
  SQUIRES,
  LADIES,
  FIELDS,
  CHARGES,
  BARDING,
  playerStats,
  rivalStats,
  upgradeCost,
  loadSave,
  saveGame,
  emptySave,
  knightOf,
  squireOf,
  ladyOf,
  ladyUnlocked,
  fieldUnlocked,
  chargeUnlocked,
  chargeOf,
  heroPal,
  goldEarn,
  tokenEarn,
  chapterOf,
  beatenIn,
  chapterComplete,
  chapterUnlocked,
} from './data.js';
import { Sfx, unlock, setMuted, vibrate } from './audio.js';

const $ = (id) => document.getElementById(id);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

let save = loadSave();
let match = null;
let currentRival = null;
let pendingRival = null;
let helpReturn = 'scr-title';
let armoryReturn = 'scr-ladder';
let W = 1;
let H = 1;
let idleT = 0;
let practiceMode = false;
let trainingReturn = 'scr-title';

// Training drill state.
let drillRaf = 0;
let drillPos = 0;
let drillDir = 1;
let drillHits = 0;
let drillLast = 0;
let drillLive = false;

/* ------------------------------------------------------------- chapter */

// Each chapter has its own lists, rivals, rules and wins: Amboise, the Paris
// ring, the Field of the Cloth of Gold, and the lists at Pavia.
const chNow = () => chapterOf(save);
const rivalsNow = () => chNow().rivals;
const winsNow = () => beatenIn(save);

const canvas = $('stage');
const ctx = canvas.getContext('2d', { alpha: false });

/* ------------------------------------------------------------- screens */

function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
}

function hideScreens() {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
}

/* ---------------------------------------------------------------- HUD */

const ui = {
  setPass(n) {
    $('passnum').textContent = 'PASS ' + n;
  },
  prompt(main, sub = '', tone = '') {
    const m = $('callout-main');
    const s = $('callout-sub');
    m.textContent = main;
    s.textContent = sub || '';
    m.style.color = tone === 'gold' ? '#8a3a18' : tone === 'dim' ? '#6b5533' : '#4a3518';
    m.classList.remove('pop');
    s.classList.remove('pop');
    void m.offsetWidth;
    m.classList.add('pop');
    s.classList.add('pop');
  },
  toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.classList.remove('pop');
    void t.offsetWidth;
    t.classList.add('pop');
  },
};

function setBar(el, frac) {
  const key = Math.round(frac * 400);
  if (el.dataset.k !== String(key)) {
    el.dataset.k = key;
    el.style.width = (Math.max(0, Math.min(1, frac)) * 100).toFixed(1) + '%';
  }
}

function setPlates(el, fighter) {
  const kids = el.children;
  for (let i = 0; i < kids.length; i++) {
    const z = kids[i].dataset.z;
    const max = fighter.maxPlates[z] || 1;
    const cur = fighter.plates[z] || 0;
    const frac = cur / max;
    const state = frac <= 0.02 ? 'broken' : frac < 0.45 ? 'low' : 'ok';
    if (kids[i].dataset.state !== state) kids[i].dataset.state = state;
  }
}

function syncHUD() {
  if (!match) return;
  setBar($('hp-you'), match.you.hp / match.you.maxHP);
  setBar($('hp-foe'), match.foe.hp / match.foe.maxHP);
  setPlates($('plates-you'), match.you);
  setPlates($('plates-foe'), match.foe);
}

/* -------------------------------------------------------------- screens */

function updateTitle() {
  $('title-gold').textContent = save.gold;
  $('title-tokens').textContent = save.tokens;
  $('title-wins').textContent = winsNow().length + '/' + rivalsNow().length;
  $('title-chapter').textContent = chNow().name;
  $('btn-play').textContent = chNow().lists;
  // Skipping only makes sense while Chapter One is still unfinished.
  $('btn-skip').hidden = chNow().n !== 1 || winsNow().length >= rivalsNow().length;
  $('you-who').textContent = knightOf(save).name.split(' ').slice(-1)[0].toUpperCase();
  const foot = document.querySelector('.title-foot .fine');
  if (foot) foot.textContent = knightOf(save).name + ' rides for ' + ladyOf(save).name;
}

/** Push the player's heraldry + barding into the art module. */
function applyStyle() {
  Art.setHeroStyle({ pal: heroPal(save), barding: save.barding || 0, charge: chargeOf(save).id });
}

function isUnlocked(i) {
  return i === 0 || winsNow().includes(rivalsNow()[i - 1].id);
}

function renderLadder() {
  const ch = chNow();
  $('ladder-gold').textContent = save.gold;
  $('ladder-title').textContent = ch.head;
  $('ladder-lede').textContent = ch.lede;
  const list = $('ladder-list');
  list.innerHTML = '';
  rivalsNow().forEach((r, i) => {
    const unlocked = isUnlocked(i);
    const beaten = winsNow().includes(r.id);
    const el = document.createElement('button');
    el.className = 'rival-row' + (beaten ? ' beaten' : '') + (unlocked ? '' : ' locked');
    el.disabled = !unlocked;
    el.innerHTML = `
      <span class="rank" style="color:${beaten ? '#7fd07f' : r.pal.cloth2}">${beaten ? '&#10003;' : ROMAN[i]}</span>
      <div class="body">
        <div class="nm">${r.name}</div>
        <div class="hs">${r.house}</div>
      </div>
      <div class="rw">${unlocked ? r.reward : '\u2014'}<small>${beaten ? 'defeated' : unlocked ? 'purse' : 'locked'}</small></div>`;
    el.addEventListener('click', () => {
      unlock();
      Sfx.ui();
      beginRival(r);
    });
    list.appendChild(el);
  });
}

function renderArmory() {
  $('armory-gold').textContent = save.gold;
  $('armory-tokens').textContent = save.tokens;
  const wrap = $('armory-list');
  wrap.innerHTML = '';
  Object.keys(UPGRADES).forEach((key) => {
    const lvl = save.up[key] || 0;
    const maxed = lvl >= MAX_LEVEL;
    const cost = upgradeCost(key, lvl);
    const afford = cost !== null && save.gold >= cost;
    const pips = Array.from({ length: MAX_LEVEL }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
    const card = document.createElement('div');
    card.className = 'up-card';
    card.innerHTML = `
      <h3>${UPGRADES[key].name} <span style="color:var(--ink-dim);font-size:12px;letter-spacing:.1em">LV ${lvl}/${MAX_LEVEL}</span></h3>
      <p>${maxed ? UPGRADES[key].blurbMax : UPGRADES[key].blurb}</p>
      <div class="pips">${pips}</div>
      <div class="up-row">
        <span class="cost">${maxed ? 'Masterwork' : '\u25C6 ' + cost}</span>
        <button class="btn primary" data-buy="${key}" ${maxed || !afford ? 'disabled' : ''}>${maxed ? 'Maxed' : afford ? 'Upgrade' : 'Need gold'}</button>
      </div>`;
    wrap.appendChild(card);
  });

  wrap.querySelectorAll('[data-buy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.buy;
      const lvl = save.up[key] || 0;
      const cost = upgradeCost(key, lvl);
      if (cost === null || lvl >= MAX_LEVEL || save.gold < cost) return;
      save.gold -= cost;
      save.up[key] = lvl + 1;
      saveGame(save);
      Sfx.upgrade();
      renderArmory();
      updateTitle();
    });
  });

  renderBarding();
  renderHeraldry();
}

/* ------------------------------------------------------------ retinue */

function pickList(el, items, currentId, opts) {
  el.innerHTML = '';
  items.forEach((item) => {
    const locked = opts.locked ? !!opts.locked(item) : false;
    const btn = document.createElement('button');
    btn.className = 'pick' + (item.id === currentId ? ' selected' : '') + (locked ? ' locked' : '');
    btn.disabled = locked;
    const swatch = item.pal ? `<span class="swatch" style="background:${item.pal.cloth}"></span>` : '';
    const line = locked ? opts.lockedNote(item) : opts.note(item);
    btn.innerHTML = `${swatch}<span class="body"><span class="nm">${item.name}</span><span class="bl">${item.blurb || ''}</span><span class="boon">${line}</span></span>`;
    btn.addEventListener('click', () => {
      if (locked) return;
      Sfx.ui();
      opts.pick(item);
    });
    el.appendChild(btn);
  });
}

function renderRetinue() {
  pickList($('knight-list'), KNIGHTS, save.knight, {
    note: (k) => k.boon,
    pick: (k) => {
      save.knight = k.id;
      saveGame(save);
      applyStyle();
      renderRetinue();
      updateTitle();
    },
  });

  pickList($('squire-list'), SQUIRES, save.squire, {
    note: (s) => s.perk,
    pick: (s) => {
      save.squire = s.id;
      saveGame(save);
      renderRetinue();
    },
  });

  pickList($('lady-list'), LADIES, save.lady, {
    locked: (l) => !ladyUnlocked(save, l),
    lockedNote: (l) => `Ride for her after ${l.unlock} rival${l.unlock === 1 ? '' : 's'}`,
    note: (l) => l.boon,
    pick: (l) => {
      save.lady = l.id;
      saveGame(save);
      renderRetinue();
      updateTitle();
    },
  });
}

/* ---------------------------------------------------------- heraldry */

function chipRow(labelText, items, currentId, isUnlocked, onPick, dotStyle) {
  const row = document.createElement('div');
  const label = document.createElement('div');
  label.className = 'row-label';
  label.textContent = labelText;
  const chips = document.createElement('div');
  chips.className = 'chip-row';

  items.forEach((item) => {
    const ok = isUnlocked(item);
    const chip = document.createElement('button');
    chip.className = 'chip' + (item.id === currentId ? ' selected' : '') + (ok ? '' : ' locked');
    chip.disabled = !ok;
    chip.innerHTML =
      (dotStyle ? `<span class="dot" style="${dotStyle(item)}"></span>` : '') +
      `<span>${item.name}</span>` +
      (ok ? '' : `<span class="need">${item.unlock} rivals</span>`);
    chip.addEventListener('click', () => {
      if (!ok) return;
      Sfx.ui();
      onPick(item);
    });
    chips.appendChild(chip);
  });

  row.appendChild(label);
  row.appendChild(chips);
  return row;
}

function renderHeraldry() {
  const wrap = $('heraldry-list');
  wrap.innerHTML = '';
  wrap.appendChild(
    chipRow(
      'Field',
      FIELDS,
      save.coat.field,
      (f) => fieldUnlocked(save, f),
      (f) => {
        save.coat.field = f.id;
        saveGame(save);
        applyStyle();
        renderHeraldry();
      },
      (f) => `background:${f.color}`
    )
  );
  wrap.appendChild(
    chipRow(
      'Charge',
      CHARGES,
      save.coat.charge,
      (c) => chargeUnlocked(save, c),
      (c) => {
        save.coat.charge = c.id;
        saveGame(save);
        applyStyle();
        renderHeraldry();
      },
      () => 'background:var(--gold);opacity:.9'
    )
  );
}

function renderBarding() {
  const el = $('barding-list');
  el.innerHTML = '';
  const worn = save.barding || 0;

  BARDING.forEach((tier) => {
    const owned = tier.level <= worn;
    const current = tier.level === worn;
    const next = tier.level === worn + 1;
    const afford = save.tokens >= tier.cost;
    const btn = document.createElement('button');
    btn.className = 'pick' + (current ? ' selected' : '') + (!owned && !(next && afford) ? ' locked' : '');
    btn.disabled = current || !(owned || (next && afford));
    const state = current ? 'Worn now' : owned ? 'Owned' : next ? (afford ? 'Unlock' : 'Not enough Glow') : 'Later';
    btn.innerHTML =
      `<span class="body"><span class="nm">${tier.name}</span><span class="bl">${tier.blurb}</span>` +
      `<span class="boon">${state}</span></span>` +
      `<span class="cost">${owned ? '\u2014' : tier.cost + ' Glow'}</span>`;
    btn.addEventListener('click', () => {
      if (current) return;
      if (!owned) {
        if (!next || save.tokens < tier.cost) return;
        save.tokens -= tier.cost;
      }
      save.barding = Math.max(worn, tier.level);
      saveGame(save);
      Sfx.upgrade();
      applyStyle();
      renderArmory();
      updateTitle();
    });
    el.appendChild(btn);
  });
}

/* --------------------------------------------------------------- story */

let storyRun = null;

function renderStory() {
  const { panels, i } = storyRun;
  const panel = panels[i];
  $('story-kicker').textContent = panel.kicker || '';
  $('story-title').textContent = panel.title || '';
  $('story-text').textContent = panel.text;
  $('story-progress').textContent = i + 1 + ' / ' + panels.length;
  $('btn-story-next').textContent = i === panels.length - 1 ? 'Continue' : 'Next';
}

function showStory(panels, done) {
  storyRun = { panels, i: 0, done };
  renderStory();
  hideScreens();
  show('scr-story');
  // The prologue is Chapter One, so the ring shortcut is offered there too —
  // otherwise a new player has to sit through the whole cold open to reach it.
  $('btn-story-skip').hidden = panels !== PROLOGUE || chNow().n !== 1;
}

/** First meeting with a rival gets its story panels; later meetings go straight in. */
function beginRival(rival) {
  save.story = save.story || {};
  const enter = () => {
    show('scr-ladder');
    startMatch(rival);
  };
  const ch = chNow();
  const arc = storyFor(ch.n, rival.id);
  const key = storyKey(ch.n, rival.id);
  if (arc && !save.story[key]) {
    save.story[key] = true;
    saveGame(save);
    playScene(storyScene(arc.intro, ch.n, 'intro'), enter);
    return;
  }
  enter();
}

/* ------------------------------------------------------- work the knot */

// The Bart-horse: his leg seizes at the worst moment, and the squire's job was
// always to rub the knot out before he topples off Tancrede.
let knotHits = 0;
let knotTimer = null;
let knotDeadline = 0;
let knotAfter = null;
const KNOT_TAPS = 10;
const KNOT_MS = 3500;

function startKnot(next) {
  // The opening cramp, once: canon Chapter One starts mid-toast.
  knotHits = 0;
  knotAfter = next;
  $('knot-fill').style.width = '0%';
  $('knot-sub').textContent =
    'His leg has seized mid-toast. Ten quick rubs before he topples off Tancrede.';
  $('knot-clock').textContent = '3.5s';
  show('scr-knot');
  knotDeadline = performance.now() + KNOT_MS;
  clearInterval(knotTimer);
  knotTimer = setInterval(() => {
    const left = knotDeadline - performance.now();
    $('knot-clock').textContent = left > 0 ? (left / 1000).toFixed(1) + 's' : '0.0s';
    if (left <= 0) endKnot(false);
  }, 100);
}

function rubKnot() {
  if (!knotTimer) return;
  Sfx.tap();
  vibrate(8);
  knotHits += 1;
  $('knot-fill').style.width = Math.min(100, (knotHits / KNOT_TAPS) * 100) + '%';
  if (knotHits >= KNOT_TAPS) endKnot(true);
}

function endKnot(worked) {
  clearInterval(knotTimer);
  knotTimer = null;
  if (worked) {
    save.knotDone = true;
    save.tokens += 1;
    saveGame(save);
    Sfx.perfect();
    updateTitle();
    $('knot-sub').textContent =
      'The knot gives. Bart toasts the ceiling, credits himself, and climbs onto a horse he should not be on.';
    $('knot-clock').textContent = '+1 Glow';
  } else {
    $('knot-sub').textContent =
      'He rides it out anyway. WINNING! The court physician calls it a most unusual horse-cramp.';
    $('knot-clock').textContent = '';
  }
  const go = knotAfter;
  knotAfter = null;
  setTimeout(() => {
    if (go) go();
  }, 1500);
}

/* ------------------------------------------------------------ training */

function openTraining(from) {
  trainingReturn = from || 'scr-title';
  const n = chNow().n;
  save.trainingSeen = save.trainingSeen || {};
  const showYard = () => {
    renderTraining();
    show('scr-training');
  };
  if (!save.trainingSeen[n]) {
    save.trainingSeen[n] = true;
    saveGame(save);
    playScene(trainingScene(), showYard);
    return;
  }
  showYard();
}

function renderTraining() {
  $('training-gold').textContent = save.gold;
  $('training-level').textContent = (save.training || 0) + ' / ' + CHAPTERS.length;
  const done = !!(save.trained && save.trained[chNow().n]);
  const maxed = (save.training || 0) >= CHAPTERS.length;
  $('btn-drill').disabled = done || maxed;
  $('btn-drill').textContent = done ? 'Drill complete' : maxed ? 'All drills done' : 'Start the drill';
  $('training-drill-note').textContent = done
    ? 'You have done this chapter\u2019s drill. Come back in the next chapter.'
    : maxed
      ? 'Six chapters, six drills. The master has nothing left to teach.'
      : 'Three good taps finish the drill and add +1 permanent training.';
}

function stopDrill() {
  drillLive = false;
  cancelAnimationFrame(drillRaf);
}

function startDrill() {
  if (!save.trained) save.trained = {};
  if (save.trained[chNow().n] || (save.training || 0) >= CHAPTERS.length) return;
  unlock();
  Sfx.ui();
  drillHits = 0;
  drillPos = 0;
  drillDir = 1;
  drillLast = 0;
  drillLive = true;
  $('drill-score').textContent = '0 / 3';
  $('drill-note').textContent = 'Tap when the marker crosses the gold band. Three good taps finish the drill.';
  show('scr-drill');
  cancelAnimationFrame(drillRaf);
  drillRaf = requestAnimationFrame(drillTick);
}

function drillTick(now) {
  if (!drillLive) return;
  const dt = Math.min(0.05, drillLast ? (now - drillLast) / 1000 : 0.016);
  drillLast = now;
  drillPos += drillDir * dt * 0.9;
  if (drillPos > 1) {
    drillPos = 1;
    drillDir = -1;
  }
  if (drillPos < 0) {
    drillPos = 0;
    drillDir = 1;
  }
  const m = $('drill-marker');
  if (m) m.style.left = (drillPos * 100).toFixed(2) + '%';
  drillRaf = requestAnimationFrame(drillTick);
}

function drillTap() {
  if (!drillLive) return;
  const good = Math.abs(drillPos - 0.5) <= 0.09;
  if (good) {
    drillHits += 1;
    Sfx.good();
    vibrate(10);
    $('drill-note').textContent = drillHits >= 3 ? 'Three clean taps.' : 'Good tap. ' + (3 - drillHits) + ' to go.';
  } else {
    Sfx.poor();
    $('drill-note').textContent = 'Too ' + (drillPos < 0.5 ? 'early' : 'late') + '. Wait for the gold band.';
  }
  $('drill-score').textContent = drillHits + ' / 3';
  if (drillHits >= 3) finishDrill();
}

function finishDrill() {
  stopDrill();
  save.trained = save.trained || {};
  save.trained[chNow().n] = true;
  save.training = Math.min(CHAPTERS.length, (save.training || 0) + 1);
  saveGame(save);
  Sfx.perfect();
  Sfx.upgrade();
  updateTitle();
  $('drill-note').textContent = 'The master nods. +1 training.';
  setTimeout(() => {
    renderTraining();
    $('training-drill-note').textContent = 'The master nods. +1 training. Your hands remember longer than your purse.';
    show('scr-training');
  }, 900);
}

/* --------------------------------------------------------------- match */

function startMatch(rival) {
  if (!save.seenTutorial) {
    pendingRival = rival;
    helpReturn = 'scr-ladder';
    show('scr-help');
    return;
  }
  launch(rival);
}

function startPractice() {
  unlock();
  Sfx.ui();
  launch(TRAINING_RIVAL, { practice: true });
}

function launch(rival, opts = {}) {
  practiceMode = !!opts.practice;
  currentRival = rival;
  pendingRival = null;
  unlock();
  hideScreens();
  document.body.classList.add('in-match');

  const stats = playerStats(save.up, save);
  const foeStats = rivalStats(rival);
  applyStyle();
  match = new Match({
    rival,
    stats,
    foeStats,
    ui,
    onFinish: endMatch,
    rules: practiceMode ? undefined : chNow().rules,
  });
  match.layout(W, H);
  match.start();

  $('foe-who').textContent = practiceMode ? 'THE PELL' : rival.name;
  $('hp-you').dataset.k = '';
  $('hp-foe').dataset.k = '';
  syncHUD();
}

function showResultScreen(res, gold, tokens) {
  $('res-kicker').textContent = res.win ? 'PASS ' + res.rival.name.split(' ').slice(-1)[0] : 'THE SAND';
  $('res-title').textContent = res.win ? 'Victory' : 'Unhorsed';
  $('res-sub').textContent = res.win
    ? 'You put ' + res.rival.name + ' in the dirt.'
    : 'You hit the sand. ' + res.rival.name + ' rides on.';
  $('res-gold').textContent = '+' + gold;
  $('res-tokens').textContent = '+' + tokens;
  $('res-passes').textContent = res.passes;
  $('res-hp').textContent = Math.max(0, Math.round(res.youHP));
  $('res-story').textContent = '';
  $('btn-res-again').textContent = 'Ride again';
  $('btn-res-armory').hidden = false;
  $('btn-res-ladder').textContent = 'Back to the lists';
  document.querySelector('.result-card').classList.toggle('lose', !res.win);
  show('scr-result');
}

function showPracticeResult(res) {
  $('res-kicker').textContent = 'PRACTICE';
  $('res-title').textContent = res.win ? 'Clean pass' : 'Pell wins';
  $('res-sub').textContent = res.win
    ? 'Three taps felt like one. The pell is still standing.'
    : 'The pell does not move. Try the drill, then ride again.';
  $('res-story').textContent = 'No purse, no Glow, no rival beaten. Practice keeps only the habit.';
  $('res-gold').textContent = '0';
  $('res-tokens').textContent = '0';
  $('res-passes').textContent = res.passes;
  $('res-hp').textContent = Math.max(0, Math.round(res.youHP));
  $('btn-res-again').textContent = 'Ride again';
  $('btn-res-armory').hidden = true;
  $('btn-res-ladder').textContent = 'Back to the training yard';
  document.querySelector('.result-card').classList.toggle('lose', !res.win);
  show('scr-result');
}

function endMatch(res) {
  match = null;
  document.body.classList.remove('in-match');
  if (practiceMode) {
    showPracticeResult(res);
    return;
  }
  const ps = playerStats(save.up, save);
  const list = rivalsNow();
  const isFinal = !!chNow().final && res.rival.id === list[list.length - 1].id;

  const firstClear = !!res.win && !winsNow().includes(res.rival.id);
  const gold = goldEarn(save, {
    win: res.win,
    youHP: res.youHP,
    maxHP: ps.maxHP,
    reward: res.rival.reward,
  });
  const tokens = tokenEarn(save, {
    win: res.win,
    youHP: res.youHP,
    maxHP: ps.maxHP,
    firstClear,
  });
  if (firstClear) winsNow().push(res.rival.id);
  save.gold += gold;
  save.tokens += tokens;
  save.runs += 1;
  if (isFinal) {
    // Losing the last joust is one of its endings, not a dead end.
    save.finalPath = res.win ? 'win' : 'lose';
    if (!winsNow().includes(res.rival.id)) winsNow().push(res.rival.id);
  }
  saveGame(save);
  Sfx.coin();
  if (res.win) Sfx.fanfare();
  else Sfx.defeat();
  updateTitle();

  if ((res.win && winsNow().length >= list.length) || isFinal) {
    finishChapter(chNow().n);
    return;
  }

  // Between jousts: a painted interlude, then the result card. No text-card
  // stack to click through.
  const arc = storyFor(chNow().n, res.rival.id);
  const text = arc ? (res.win ? arc.win : arc.loss) : '';
  playScene(resultScene({ chapterN: chNow().n, rival: res.rival, win: res.win, text }), () =>
    showResultScreen(res, gold, tokens)
  );
}

/* ---------------------------------------------------------- chapters */

// Every chapter after Chapter One is met in an opening scene, then ridden
// through its own lists. The scenes play once; the end card always shows.
const CHAPTER_OPENINGS = {
  2: { seen: 'ch2Seen', key: 'knighthood', scene: 'knighthood' },
  3: { seen: 'ch3Seen', key: 'open', scene: 'cloth' },
  4: { seen: 'ch4Seen', key: 'open', scene: 'pavia' },
  5: { seen: 'ch5Seen', key: 'open', scene: 'fontaine' },
  6: { seen: 'ch6Seen', key: 'open', scene: 'paris1559' },
};

const CHAPTER_ENDINGS = {
  2: { seen: 'ch2Seen', key: 'inn', scene: 'inn', card: CH2_FINALE },
  3: { seen: 'ch3Seen', key: 'end', scene: 'clothEnd', card: CH3_FINALE },
  4: { seen: 'ch4Seen', key: 'end', scene: 'fakedeath', card: CH4_FINALE },
  5: { seen: 'ch5Seen', key: 'end', scene: 'crown', card: CH5_FINALE },
};

// The Final Joust has three endings (docs/FINAL_JOUST.md): win it, lose it, or
// yield it. Each one has its own closing scene and its own end card.
const FINAL_SCENES = { win: 'finalWin', lose: 'finalLose', yield: 'finalYield' };

function finalCard() {
  return CH6_ENDINGS[save.finalPath] || CH6_ENDINGS.win;
}

// Gear a skipped house starts with: roughly what a player who had ridden that
// far would plausibly own.
const OPENING_LEVEL = { 2: 2, 3: 4, 4: 5, 5: 7, 6: 8 };

/**
 * A shortcut for anyone who wants a later chapter without the ride there: it
 * starts a fresh house with a randomised loadout at the right gear level.
 */
function skipToChapter(n) {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const lvl = OPENING_LEVEL[n] || 1;
  save = emptySave();
  save.seenPrologue = true;
  save.seenChapter = true;
  save.knotDone = true;
  save.seenTutorial = true;
  save.up = { lance: lvl, armor: lvl, horse: lvl };
  save.coat = {
    field: pick(FIELDS.filter((f) => f.unlock === 0)).id,
    charge: pick(CHARGES.filter((c) => c.unlock === 0)).id,
  };
  save.knight = pick(KNIGHTS).id;
  save.squire = pick(SQUIRES).id;
  save.lady = pick(LADIES.filter((l) => l.unlock === 0)).id;
  applyStyle();
  beginChapter(n);
}

// Enter a chapter: make it current, play its opening scene once, then open
// its ladder. Chapter One has no opening scene here (its prologue already ran).
function beginChapter(n) {
  save.chapter = n;
  save.maxChapter = Math.max(save.maxChapter || 1, n);
  saveGame(save);
  updateTitle();

  const toLadder = () => {
    renderLadder();
    show('scr-ladder');
  };

  const cfg = CHAPTER_OPENINGS[n];
  if (!cfg) {
    toLadder();
    return;
  }
  save[cfg.seen] = save[cfg.seen] || {};
  if (save[cfg.seen][cfg.key]) {
    toLadder();
    return;
  }
  save[cfg.seen][cfg.key] = true;
  saveGame(save);
  playScene(SCENES[cfg.scene], toLadder);
}

// All rivals are down. Chapter One has its finale beats and champion card;
// later chapters play a closing scene once, then show the end card.
function finishChapter(n) {
  if (n === 1) {
    $('champ-gold').textContent = save.gold;
    $('champ-tokens').textContent = save.tokens;
    $('champ-runs').textContent = save.runs;
    playScene(storyScene(FINALE_BEATS, 1, 'finale'), () => show('scr-champion'));
    return;
  }
  const card = () => showEndCard(n);
  // The Final Joust: the closing scene and the card follow the way it ended.
  // Each path is remembered, so a replayed tilt can show another ending.
  if (n === CHAPTERS.length) {
    const path = CH6_ENDINGS[save.finalPath] ? save.finalPath : 'win';
    save.ch6Seen = save.ch6Seen || {};
    save.endingsSeen = save.endingsSeen || {};
    save.endingsSeen[path] = true;
    saveGame(save);
    const key = 'end:' + path;
    if (save.ch6Seen[key]) {
      card();
      return;
    }
    save.ch6Seen[key] = true;
    saveGame(save);
    playScene(SCENES[FINAL_SCENES[path]], card);
    return;
  }
  const cfg = CHAPTER_ENDINGS[n];
  if (!cfg) {
    card();
    return;
  }
  save[cfg.seen] = save[cfg.seen] || {};
  if (save[cfg.seen][cfg.key]) {
    card();
    return;
  }
  save[cfg.seen][cfg.key] = true;
  saveGame(save);
  playScene(SCENES[cfg.scene], card);
}

// `ending` is set when the card closes one of the other endings (alternate or
// joke); without it the card belongs to chapter n.
function showEndCard(n, ending) {
  const card = ending ? ending.card : n === CHAPTERS.length ? finalCard() : CHAPTER_ENDINGS[n].card;
  $('paris-kicker').textContent = card.kicker;
  $('paris-title').textContent = card.title;
  $('paris-text').textContent = card.text;
  $('paris-next').textContent = card.nextTitle || '';
  $('paris-next-text').textContent = card.nextText || '';
  $('paris-gold').textContent = save.gold;
  $('paris-tokens').textContent = save.tokens;
  $('paris-runs').textContent = save.runs;
  const nextBox = $('paris-next').parentElement;
  const next = $('btn-paris-next');
  const last = !!ending || n === CHAPTERS.length;
  if (!last) {
    nextBox.hidden = false;
    next.hidden = false;
    next.dataset.next = String(n + 1);
    next.textContent = (card.nextLabel || 'To ' + CHAPTERS[n].title) + ' \u203A';
  } else {
    next.hidden = true;
    nextBox.hidden = true;
  }
  $('btn-paris-endings').hidden = !last;
  $('btn-paris-lists').textContent = ending ? 'Back to the lists' : n === 2 ? 'Back to the ring' : 'Back to the lists';
  show('scr-paris');
}

/* --------------------------------------------------------------- endings */

// The Final Joust has three ways out: win, lose or yield. The alternate and
// joke endings (STORY_BIBLE \u00a78b\u20138c) open on the Endings screen once one of
// those main endings has been seen. Each one plays its scene and shows its own
// end card; seeing it is remembered under endingsSeen.
function endingSeen(id) {
  return !!(save.endingsSeen && save.endingsSeen[id]);
}

function mainEndingSeen() {
  return endingSeen('win') || endingSeen('lose') || endingSeen('yield');
}

function endingUnlocked(e) {
  return e.kind === 'main' ? chapterUnlocked(save, CHAPTERS.length) : mainEndingSeen();
}

function playEnding(e) {
  if (!SCENES[e.scene]) return;
  playScene(SCENES[e.scene], () => {
    save.endingsSeen = save.endingsSeen || {};
    save.endingsSeen[e.id] = true;
    saveGame(save);
    showEndCard(CHAPTERS.length, e);
  });
}

function renderEndings() {
  const wrap = $('endings-list');
  wrap.innerHTML = '';
  ENDINGS.forEach((e) => {
    const seen = endingSeen(e.id);
    const open = endingUnlocked(e);
    const mark = e.kind === 'main' ? '&#9819;' : e.kind === 'joke' ? '&#9788;' : '&#10022;';
    const btn = document.createElement('button');
    btn.className = 'rival-row' + (seen ? ' beaten' : '') + (open ? '' : ' locked');
    btn.disabled = !open;
    btn.dataset.ending = e.id;
    btn.innerHTML = `
      <span class="rank">${seen ? '&#10003;' : mark}</span>
      <div class="body">
        <div class="nm">${e.name}</div>
        <div class="hs">${e.kicker} &middot; ${e.blurb}</div>
      </div>
      <div class="rw">${open ? (seen ? 'Again' : 'Watch') : '\u2014'}<small>${seen ? 'seen' : open ? 'open' : 'locked'}</small></div>`;
    btn.addEventListener('click', () => {
      if (!open) return;
      unlock();
      Sfx.ui();
      playEnding(e);
    });
    wrap.appendChild(btn);
  });
}

function renderChapters() {
  const wrap = $('chapters-list');
  wrap.innerHTML = '';
  CHAPTERS.forEach((ch) => {
    const done = chapterComplete(save, ch.n);
    const current = chNow().n === ch.n;
    const unlocked = chapterUnlocked(save, ch.n);
    const btn = document.createElement('button');
    btn.className = 'rival-row' + (done ? ' beaten' : '');
    btn.innerHTML = `
      <span class="rank">${done ? '&#10003;' : ROMAN[ch.n - 1]}</span>
      <div class="body">
        <div class="nm">${ch.name} &mdash; ${ch.title}</div>
        <div class="hs">${ch.when} &middot; ${ch.lists}</div>
      </div>
      <div class="rw">${current ? 'Riding' : unlocked ? 'Enter' : 'Skip'}<small>${done ? 'done' : current ? 'now' : unlocked ? 'open' : 'not reached'}</small></div>`;
    btn.addEventListener('click', () => {
      if (unlocked) {
        unlock();
        Sfx.ui();
        beginChapter(ch.n);
        return;
      }
      requestSkip(ch.n);
    });
    wrap.appendChild(btn);
  });
}

function requestSkip(n) {
  const ch = CHAPTERS[n - 1];
  const lvl = OPENING_LEVEL[n] || 1;
  const ok = window.confirm(
    `Skip straight to ${ch.name}? This starts a fresh house at ${ch.lists}, with a randomised set of level-${lvl} gear and colours.`
  );
  if (!ok) return;
  unlock();
  Sfx.ui();
  skipToChapter(n);
}

/* ---------------------------------------------------------------- loop */

function renderIdle(t) {
  ctx.clearRect(0, 0, W, H);
  const groundY = H * 0.72;
  Art.drawArena(ctx, { W, H, t, scroll: t * 64, groundY });
  // The two riders wait at their own ends of the lists.
  const k = Math.min((H * 0.15) / Art.ART_H, (W * 0.23) / 104);
  Art.drawKnight(ctx, {
    x: W * 0.2,
    y: groundY,
    k,
    facing: 1,
    pal: Art.HERO_PAL,
    t,
    gait: t * 3.4 + 0.4,
    couch: 0.12,
  });
  Art.drawKnight(ctx, {
    x: W * 0.8,
    y: groundY,
    k,
    facing: -1,
    pal: rivalsNow()[rivalsNow().length - 1].pal,
    t: t + 1.7,
    gait: t * 3.4,
    couch: 0.12,
  });
}

let last = performance.now();
let idleAcc = 0;
function loop(now) {
  // Clamp high enough that a janky frame rate still advances game time at
  // roughly real speed: at 0.05 a 12fps phone ran the whole tilt in slow motion.
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  // Keep a local handle: update() can end the tilt and clear `match`, and the
  // finished match still needs one final frame drawn.
  const m = match;
  if (m) {
    if (!m.paused) m.update(dt);
    m.render(ctx);
    if (match === m) syncHUD();
  } else {
    // Menus sit over a mostly still scene. Painting it at full rate burns the
    // frame budget on the layer the player is not touching, which is what makes
    // taps feel late on a phone; 20fps behind a screen looks identical.
    idleAcc += dt;
    const menuOpen = !!document.querySelector('.screen.active');
    if (!menuOpen || idleAcc >= 0.05) {
      idleT += idleAcc;
      idleAcc = 0;
      renderIdle(idleT);
    }
  }
  requestAnimationFrame(loop);
}

/* -------------------------------------------------------------- resize */

function resize() {
  W = Math.max(1, window.innerWidth);
  H = Math.max(1, window.innerHeight);
  // Full-screen canvas is fill-rate bound on phones. 1.5x on a phone panel is
  // indistinguishable in play and roughly halves the pixels pushed per frame.
  const cap = W <= 560 ? 1.5 : 2;
  const dpr = Math.min(window.devicePixelRatio || 1, cap);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  Art.prepare(W, H, dpr);
  if (match) match.layout(W, H);
}

/* --------------------------------------------------------------- input */

canvas.addEventListener(
  'pointerdown',
  (e) => {
    unlock();
    if (!match || match.paused) return;
    e.preventDefault();
    match.tap();
  },
  { passive: false }
);

document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

/* -------------------------------------------------------------- wiring */

$('btn-play').addEventListener('click', () => {
  unlock();
  Sfx.ui();
  renderLadder();
  show('scr-ladder');
});

$('btn-armory').addEventListener('click', () => {
  Sfx.ui();
  armoryReturn = 'scr-title';
  renderArmory();
  show('scr-armory');
});

$('btn-retinue').addEventListener('click', () => {
  unlock();
  Sfx.ui();
  renderRetinue();
  show('scr-retinue');
});

$('btn-training').addEventListener('click', () => {
  unlock();
  Sfx.ui();
  openTraining('scr-title');
});

$('btn-ladder-training').addEventListener('click', () => {
  unlock();
  Sfx.ui();
  openTraining('scr-ladder');
});

$('btn-training-back').addEventListener('click', () => {
  Sfx.ui();
  if (trainingReturn === 'scr-ladder') {
    renderLadder();
    show('scr-ladder');
  } else {
    updateTitle();
    show('scr-title');
  }
});

$('btn-practice').addEventListener('click', startPractice);

$('btn-drill').addEventListener('click', startDrill);
$('btn-drill-tap').addEventListener('click', drillTap);
$('btn-drill-back').addEventListener('click', () => {
  Sfx.ui();
  stopDrill();
  renderTraining();
  show('scr-training');
});

$('btn-retinue-back').addEventListener('click', () => {
  Sfx.ui();
  updateTitle();
  show('scr-title');
});

$('btn-retinue-done').addEventListener('click', () => {
  Sfx.ui();
  updateTitle();
  show('scr-title');
});

$('btn-knot').addEventListener('click', rubKnot);

$('btn-story-next').addEventListener('click', () => {
  Sfx.ui();
  if (!storyRun) return;
  if (storyRun.i < storyRun.panels.length - 1) {
    storyRun.i += 1;
    renderStory();
    return;
  }
  const done = storyRun.done;
  storyRun = null;
  if (done) done();
});

$('btn-ladder-armory').addEventListener('click', () => {
  Sfx.ui();
  armoryReturn = 'scr-ladder';
  renderArmory();
  show('scr-armory');
});

$('btn-armory-back').addEventListener('click', () => {
  Sfx.ui();
  if (armoryReturn === 'scr-title') {
    updateTitle();
    show('scr-title');
  } else {
    renderLadder();
    show('scr-ladder');
  }
});

$('btn-help').addEventListener('click', () => {
  Sfx.ui();
  helpReturn = 'scr-title';
  pendingRival = null;
  $('btn-help-start').textContent = 'Understood';
  show('scr-help');
});

$('btn-help-back').addEventListener('click', () => {
  Sfx.ui();
  pendingRival = null;
  show(helpReturn);
});

$('btn-help-start').addEventListener('click', () => {
  Sfx.ui();
  if (pendingRival) {
    save.seenTutorial = true;
    saveGame(save);
    const r = pendingRival;
    pendingRival = null;
    launch(r);
  } else {
    show(helpReturn);
  }
});

document.querySelectorAll('[data-back]').forEach((btn) => {
  btn.addEventListener('click', () => {
    Sfx.ui();
    updateTitle();
    renderLadder();
    show(btn.dataset.back);
  });
});

function isFinalTilt() {
  const list = rivalsNow();
  return !!chNow().final && !!currentRival && currentRival.id === list[list.length - 1].id;
}

// Yield: the third way out of the Final Joust (docs/FINAL_JOUST.md). The
// squire yields the tilt and speaks \u2014 the once he does not speak to Bart.
function yieldFinal() {
  match = null;
  document.body.classList.remove('in-match');
  save.finalPath = 'yield';
  if (currentRival && !winsNow().includes(currentRival.id)) winsNow().push(currentRival.id);
  saveGame(save);
  updateTitle();
  finishChapter(chNow().n);
}

$('btn-pause').addEventListener('click', () => {
  if (!match) return;
  Sfx.ui();
  match.paused = true;
  $('btn-yield').hidden = !isFinalTilt();
  show('scr-pause');
});

$('btn-yield').addEventListener('click', () => {
  Sfx.ui();
  yieldFinal();
});

$('btn-resume').addEventListener('click', () => {
  Sfx.ui();
  if (match) match.paused = false;
  hideScreens();
});

$('btn-forfeit').addEventListener('click', () => {
  Sfx.ui();
  match = null;
  document.body.classList.remove('in-match');
  if (practiceMode) {
    openTraining('scr-title');
    return;
  }
  renderLadder();
  show('scr-ladder');
});

$('btn-res-again').addEventListener('click', () => {
  Sfx.ui();
  if (currentRival) launch(currentRival, { practice: practiceMode });
});

$('btn-res-armory').addEventListener('click', () => {
  Sfx.ui();
  armoryReturn = 'scr-ladder';
  renderArmory();
  show('scr-armory');
});

$('btn-res-ladder').addEventListener('click', () => {
  Sfx.ui();
  if (practiceMode) {
    openTraining('scr-title');
    return;
  }
  renderLadder();
  show('scr-ladder');
});

$('btn-champ-keep').addEventListener('click', () => {
  Sfx.ui();
  renderLadder();
  show('scr-ladder');
});

function requestSkipToChapterTwo() {
  requestSkip(2);
}

$('btn-skip').addEventListener('click', requestSkipToChapterTwo);
$('btn-story-skip').addEventListener('click', requestSkipToChapterTwo);

$('btn-champ-next').addEventListener('click', () => {
  unlock();
  Sfx.ui();
  beginChapter(2);
});

$('btn-paris-lists').addEventListener('click', () => {
  Sfx.ui();
  renderLadder();
  show('scr-ladder');
});

$('btn-paris-armory').addEventListener('click', () => {
  Sfx.ui();
  armoryReturn = 'scr-ladder';
  renderArmory();
  show('scr-armory');
});

$('btn-paris-title').addEventListener('click', () => {
  Sfx.ui();
  updateTitle();
  show('scr-title');
});

$('btn-paris-endings').addEventListener('click', () => {
  unlock();
  Sfx.ui();
  renderEndings();
  show('scr-endings');
});

$('btn-endings').addEventListener('click', () => {
  unlock();
  Sfx.ui();
  renderEndings();
  show('scr-endings');
});

$('btn-endings-back').addEventListener('click', () => {
  Sfx.ui();
  updateTitle();
  show('scr-title');
});

$('btn-endings-done').addEventListener('click', () => {
  Sfx.ui();
  updateTitle();
  show('scr-title');
});

$('btn-paris-next').addEventListener('click', (e) => {
  unlock();
  Sfx.ui();
  beginChapter(Number(e.currentTarget.dataset.next || 3));
});

$('btn-chapters').addEventListener('click', () => {
  unlock();
  Sfx.ui();
  renderChapters();
  show('scr-chapters');
});

$('btn-chapters-back').addEventListener('click', () => {
  Sfx.ui();
  updateTitle();
  show('scr-title');
});

$('btn-chapters-done').addEventListener('click', () => {
  Sfx.ui();
  updateTitle();
  show('scr-title');
});

$('btn-champ-reset').addEventListener('click', () => {
  Sfx.ui();
  const muted = save.muted;
  save = emptySave();
  save.seenTutorial = true;
  save.muted = muted;
  saveGame(save);
  updateTitle();
  show('scr-title');
});

$('btn-sound').addEventListener('click', () => {
  save.muted = !save.muted;
  setMuted(save.muted);
  $('btn-sound').style.opacity = save.muted ? '0.45' : '1';
  saveGame(save);
  if (!save.muted) {
    unlock();
    Sfx.ui();
  }
});

/* ------------------------------------------------------ install & offline */

const installBtn = $('btn-install');
let installPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  if (installBtn) installBtn.hidden = false;
});

window.addEventListener('appinstalled', () => {
  installPrompt = null;
  if (installBtn) installBtn.hidden = true;
});

if (installBtn) {
  installBtn.addEventListener('click', async () => {
    if (!installPrompt) return;
    Sfx.ui();
    installPrompt.prompt();
    try {
      await installPrompt.userChoice;
    } catch {
      /* dismissed */
    }
    installPrompt = null;
    installBtn.hidden = true;
  });
}

// iOS has no install prompt: point at Share -> Add to Home Screen instead.
const installed =
  (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) ||
  window.navigator.standalone === true;
if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !installed) {
  const hint = $('install-hint');
  if (hint) hint.hidden = false;
}

function registerWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  navigator.serviceWorker.register('./sw.js').catch(() => {
    /* offline support is a bonus; never block the game on it */
  });
}

if (document.readyState === 'complete') registerWorker();
else window.addEventListener('load', registerWorker, { once: true });

/* ------------------------------------------------------------ cold open */

const INTRO_MS = 6500;

// LEONLINK PRESENTS -> the arms spinning up to full gilding -> the title ->
// WINNING!. Plays once per launch, six and a half seconds, and any tap ends it.
function playIntro(done) {
  const el = $('intro');
  const cv = $('intro-crest');
  if (!el || !cv) {
    done();
    return;
  }

  const cctx = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const size = Math.round(Math.min(window.innerWidth * 0.8, window.innerHeight * 0.46, 340));
  cv.width = Math.round(size * dpr);
  cv.height = Math.round(size * dpr);
  cv.style.width = size + 'px';
  cv.style.height = size + 'px';
  cctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  el.hidden = false;
  document.body.classList.add('intro-live');

  const start = performance.now();
  const spinFrom = 900;
  const spinTo = 3800;
  let raf = 0;
  let closed = false;

  const paint = (now) => {
    const t = now - start;
    const p = Math.min(1, Math.max(0, (t - spinFrom) / (spinTo - spinFrom)));
    // Three half-turns that land square on the field, then a slow settle.
    const eased = 1 - Math.pow(1 - p, 3);
    const angle = (1 - eased) * Math.PI * 3 + (p === 1 ? Math.sin(t / 240) * 0.07 : 0);
    cctx.clearRect(0, 0, size, size);
    drawCrest(cctx, {
      x: size / 2,
      y: size / 2,
      r: size * 0.34,
      squash: Math.cos(angle),
      t: Math.max(0, (t - spinFrom) / 1000),
    });
    if (t < INTRO_MS) raf = requestAnimationFrame(paint);
  };
  raf = requestAnimationFrame(paint);

  const buzz = setTimeout(() => {
    if (!closed) vibrate([16, 26, 20]);
  }, 4900);

  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(buzz);
    cancelAnimationFrame(raf);
    el.hidden = true;
    document.body.classList.remove('intro-live');
    done();
  };

  el.addEventListener('pointerdown', close, { once: true });
  setTimeout(close, INTRO_MS);
}

/* ---------------------------------------------------------------- boot */

setMuted(!!save.muted);
$('btn-sound').style.opacity = save.muted ? '0.45' : '1';
applyStyle();
resize();

// Brand first, then the canon Chapter One opening once, then the title.
const startChapter = () => {
  const toTitle = () => {
    save.seenChapter = true;
    saveGame(save);
    show('scr-title');
  };
  const runScenes = () => {
    if (save.seenChapter) {
      show('scr-title');
      return;
    }
    playScene(SCENES.fall, () =>
      playScene(SCENES.doctor, () =>
        playScene(SCENES.trick, () => playScene(SCENES.jack, toTitle))
      )
    );
  };
  if (!save.knotDone) startKnot(runScenes);
  else runScenes();
};

const boot = () => {
  if (!save.seenPrologue) {
    save.seenPrologue = true;
    saveGame(save);
    playScene(storyScene(PROLOGUE, 1, 'prologue'), startChapter);
    return;
  }
  startChapter();
};
playIntro(boot);
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 140));
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
updateTitle();
requestAnimationFrame(loop);

// The title crest: the hand-painted black shield with the white castle.
function paintTitleCrest() {
  const cv = $('title-crest');
  if (!cv) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = 92;
  const ch = 115;
  cv.width = Math.round(cw * dpr);
  cv.height = Math.round(ch * dpr);
  cv.style.width = cw + 'px';
  cv.style.height = ch + 'px';
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawCrest(g, { x: cw / 2, y: ch * 0.46, r: ch * 0.38 });
}
paintTitleCrest();

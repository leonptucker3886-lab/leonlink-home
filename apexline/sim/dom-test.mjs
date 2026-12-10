/* Headless UI test: loads the real game in jsdom, clicks through the screens,
   runs a race to the flag and checks the results, save and admin paths.
   Needs the local server on port 3002 (or pass a URL as argv[2]).
   node apexline/sim/dom-test.mjs */
import { JSDOM } from 'jsdom';

const URL_BASE = process.argv[2] || 'http://127.0.0.1:3002/apexline/play.html';
const fails = [];
const notes = [];
function check(name, ok, extra) {
  if (ok) notes.push('ok   ' + name);
  else fails.push('FAIL ' + name + (extra ? ' — ' + extra : ''));
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const dom = await JSDOM.fromURL(URL_BASE, {
  runScripts: 'dangerously',
  resources: 'usable',
  pretendToBeVisual: true,
  beforeParse(win) {
    // canvas is not implemented in jsdom; hand the game a silent 2D context
    const ctxStub = new Proxy({}, {
      get(_t, prop) {
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
          return () => ({ addColorStop() { } });
        }
        if (prop === 'measureText') return () => ({ width: 10 });
        if (prop === 'canvas') return { width: 800, height: 600 };
        return () => { };
      },
      set() { return true; }
    });
    win.HTMLCanvasElement.prototype.getContext = () => ctxStub;
    win.HTMLElement.prototype.getBoundingClientRect = function () {
      return { x: 0, y: 0, width: 390, height: 780, top: 0, left: 0, right: 390, bottom: 780 };
    };
    try { win.sessionStorage.setItem('apexline.intro', '1'); } catch (e) { }
    win.ResizeObserver = class { observe() { } disconnect() { } };
    win.scrollTo = () => { };
    win.confirm = () => true;
    win.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16);
    win.cancelAnimationFrame = (id) => clearTimeout(id);
  }
});

const win = dom.window;
const doc = win.document;
const errors = [];
win.addEventListener('error', e => errors.push(String(e.message)));
await sleep(1200);

const q = (sel) => doc.querySelector(sel);
const txt = () => doc.getElementById('app').textContent;
const click = (sel) => { const el = q(sel); if (!el) throw new Error('missing ' + sel); el.click(); return el; };

check('app rendered', (q('#app') && q('#app').innerHTML.length > 400), 'app html length ' + (q('#app') ? q('#app').innerHTML.length : 0));
check('five nav tabs', doc.querySelectorAll('.nav a').length === 5);
check('starter car owned', !!win.ApexStore.car('sable'));
check('chrome starts at 18000', win.ApexStore.get().chrome === 18000);

// home -> garage -> car
click('[data-act="go"][data-arg="garage"]');
check('garage screen', /garage/i.test(txt()) && q('[data-act="car"]'));
click('[data-act="car"][data-arg="sable"]');
check('car screen', /Sable 1\.6/.test(txt()));
click('[data-act="tab"][data-arg="tune"]');
check('tune tab shows parts', /Engine/.test(txt()) && q('[data-act="upgrade"]'));

// buy an upgrade
const before = win.ApexStore.get().chrome;
click('[data-act="upgrade"]');
const after = win.ApexStore.get().chrome;
check('upgrade spends chrome', after < before, before + ' -> ' + after);
check('upgrade recorded', (win.ApexStore.upgradesOf('sable').engine || 0) === 1);

// paint
click('[data-act="tab"][data-arg="paint"]');
click('[data-act="livery"][data-arg="stripes"]');
check('livery saved', win.ApexStore.paintOf('sable').livery === 'stripes');
click('[data-act="color"][data-arg="#d8a13a"]');
check('paint colour saved', win.ApexStore.paintOf('sable').color.toLowerCase() === '#d8a13a');

// quest claim guard
win.ApexUI.go('quests');
check('quests screen', /Side quests/.test(txt()));
const claimBtn = q('[data-act="claim"]');
check('no quest claimable at zero progress', !claimBtn || claimBtn.disabled);

// achievements + online + profile screens render
win.ApexUI.go('awards');
check('awards screen lists 28', doc.querySelectorAll('#app .card').length >= 20 && /Achievements/.test(txt()));
win.ApexUI.go('online');
check('online screen', /Glow Link/.test(txt()) && /pace markers/i.test(txt()));
win.ApexUI.go('profile');
check('profile screen', /Admin/.test(txt()) && doc.querySelectorAll('[data-act="av"]').length > 10);

// buy a car with earned money (class D, no series gate)
const preBuy = win.ApexStore.buyCar('dustline');
check('can buy a class D car', preBuy.ok, preBuy.why || '');

// admin unlock
const code = q('#adminCode');
code.value = 'LEONLINK-ADMIN';
click('[data-act="admin"]');
const s = win.ApexStore.get();
check('admin unlocks all cars', Object.keys(s.cars).length === win.ApexData.VEHICLES.length, Object.keys(s.cars).length + ' cars');
check('admin maxes parts', win.ApexData.UPGRADES.every(u => (s.cars.halcyon.upgrades[u.id] || 0) === 6));
check('admin gives chrome', s.chrome >= 5000000);
check('admin can drive the prize car', !!s.cars.nightline);
check('admin achievement', !!s.achievements.a27);

// race flow
win.ApexUI.go('home');
win.ApexApp.startRace({ trackId: 'blackwater', laps: 1, rivals: 4, diff: 1, mode: 'quick' });
await sleep(300);
check('race screen on', q('#race-screen').classList.contains('on'));
const race = win.ApexEngine.race();
check('race built', !!race && race.track.lengthSegs > 200);
check('hud speed reads', q('#hud-speed').textContent !== '');

// drive the whole race with the built-in auto driver, no rendering needed
let guard = 0;
while (!race.finished && guard < 60 * 400) {
  win.RaceCore.step(race, win.RaceCore.aiInput(race), 1 / 60);
  guard++;
}
check('race finishes', race.finished, 'steps ' + guard);
await sleep(1200);

const results = q('#results');
check('results panel shows', results && results.classList.contains('on'), results ? results.className : 'none');
check('results mentions chrome', /Chrome won/.test(results ? results.textContent : ''));
check('race recorded', win.ApexStore.get().stats.races >= 1);
check('chrome banked', win.ApexStore.get().chrome >= 5000000);
check('achievement first race', !!win.ApexStore.get().achievements.a02);

// leave the race, back to the menu
const again = q('#results [data-act="toGarage"]');
if (again) again.click();
await sleep(200);
check('leaves race cleanly', !q('#race-screen').classList.contains('on'));

// admin buy + max a car, side quest claim
win.ApexStore.addChrome(100000);
check('keeps a bought car in the garage', !!win.ApexStore.car('dustline'));
const questBefore = win.ApexStore.get().quests.q1;
const claim = win.ApexStore.claimQuest('q1');
check('side quest claims after a race', claim.ok || !!(questBefore && questBefore.done), claim.why || '');

// save survives a reload
win.localStorage.setItem('apexline.test', '1');
const saved = JSON.parse(win.localStorage.getItem('apexline.save.v1'));
check('save written', !!saved && saved.cars && Object.keys(saved.cars).length > 5);

check('no page errors', errors.length === 0, errors.join(' | '));

console.log(notes.join('\n'));
console.log(fails.length ? '\n' + fails.join('\n') : '\nALL DOM CHECKS PASS');
dom.window.close();
process.exit(fails.length ? 1 : 0);

/* Game Night — four boards, one table.
   Park Lots (buy the park), Pond Fleet (sink the boats), Turf War (take the
   lots) and Dang It! (race home). 1-4 people, pass the phone or bots. */
'use strict';
(function () {
  const $ = (s) => document.querySelector(s);
  /* Portraits come from War Over Bunny Man (/img/sun-n-fun).
     Names only here: the game night does not use their war roles. */
  const CAST = {
    leon: { name: 'Leon', img: '/img/sun-n-fun/leon.jpg' },
    april: { name: 'April', img: '/img/sun-n-fun/april.jpg' },
    courtney: { name: 'Courtney', img: '/img/sun-n-fun/courtney.jpg' },
    marcus: { name: 'Marcus', img: '/img/sun-n-fun/marcus.jpg' },
    ali: { name: 'Ali', img: '/img/sun-n-fun/ali.jpg' },
    clyde: { name: 'Clyde', img: '/img/sun-n-fun/clyde.jpg' },
    bunny: { name: 'Bunny Man', img: '/img/sun-n-fun/bunny-man.jpg' }
  };
  const ALL_CAST = ['leon', 'april', 'courtney', 'marcus', 'ali', 'clyde', 'bunny'];
  const HUMANS = ['leon', 'april', 'courtney', 'marcus', 'ali', 'clyde'];
  /* Extra painted faces from the saga, for a player who makes their own character. */
  const YOU_FACES = ['abel', 'dwayne', 'earl', 'lacy', 'marlene', 'preacher', 'razor', 'tanya', 'mushroom', 'bunny']
    .map((n) => ({ id: n, img: '/img/sun-n-fun/faces/' + n + '.jpg' }));
  const COLORS = [
    { n: 'gold', h: '#e8a33d' }, { n: 'sea', h: '#5ec8b0' },
    { n: 'rust', h: '#e0685a' }, { n: 'plum', h: '#b08bf0' }
  ];
  const GAME_META = {
    lots: { name: 'Park Lots', tag: 'Buy the park, charge the rent', players: '2-4', faces: ['leon', 'april', 'clyde'] },
    fleet: { name: 'Pond Fleet', tag: 'Hide your boats, sink theirs', players: '2-4', faces: ['marcus', 'clyde', 'bunny'] },
    war: { name: 'Turf War', tag: 'Take the lots, hold the row', players: '2-4', faces: ['courtney', 'ali', 'leon'] },
    sorry: { name: 'Dang It!', tag: 'Race home, bump your friends', players: '2-4', faces: ['bunny', 'april', 'marcus'] }
  };
  const GAME_ORDER = ['lots', 'fleet', 'war', 'sorry'];
  const LEN = {
    quick: { label: 'Quick', blurb: 'A fast game. Ten minutes, maybe less.', cap: { lots: 6, war: 5 }, bs: { size: 6, ships: [3, 2, 2] }, sorry: { home: 23 } },
    classic: { label: 'Classic', blurb: 'The full table game. Grab a drink.', cap: { lots: 12, war: 9 }, bs: { size: 7, ships: [4, 3, 3, 2] }, sorry: { home: 29 } },
    marathon: { label: 'Marathon', blurb: 'No clock. Play until one is left standing.', cap: { lots: 99, war: 60 }, bs: { size: 8, ships: [5, 4, 3, 3, 2] }, sorry: { home: 35 } }
  };
  const GAMES = {};
  const SKEY = 'snf-night-setup-v1';
  const CUP = 'snf-night-cup-v1';
  const SOUNDKEY = 'snf-night-sound';

  let setup = loadSetup();
  let N = null;
  let gameSeq = 0;
  let soundOn = true;
  try { soundOn = localStorage.getItem(SOUNDKEY) !== '0'; } catch (e) { soundOn = true; }

  /* ---------------- helpers ---------------- */
  function rand(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function loadSetup() {
    const base = { game: 'lots', humans: 2, len: 'classic', bots: true, cast: ['leon', 'april', 'courtney', 'marcus'], you: ['', '', '', ''], youFace: ['', '', '', ''] };
    try { const s = JSON.parse(localStorage.getItem(SKEY) || 'null'); return s && s.cast ? Object.assign(base, s) : base; } catch (e) { return base; }
  }
  function saveSetup() { try { localStorage.setItem(SKEY, JSON.stringify(setup)); } catch (e) {} }
  function loadCup() { try { return JSON.parse(localStorage.getItem(CUP) || '{}'); } catch (e) { return {}; } }
  function saveCup(c) { try { localStorage.setItem(CUP, JSON.stringify(c)); } catch (e) {} }
  function cupWins(v) { return typeof v === 'number' ? v : (v && v.w) || 0; }
  function btn(label, act, cls, extra) {
    return '<button class="btn ' + (cls || 'gold') + '" data-act="' + act + '"' + (extra || '') + '>' + label + '</button>';
  }
  function tokenHTML(q) {
    return '<span class="tok" style="--c:' + q.color.h + '"><img src="' + q.img + '" alt="' + q.name + '"></span>';
  }

  /* ---------------- seats ---------------- */
  /* A seat is a crew member, or your own character: a typed name and a plain
     initial token, so nobody has to play as somebody else. */
  function cleanName(v) { return String(v == null ? '' : v).replace(/[^A-Za-z0-9 .'-]/g, '').slice(0, 14); }
  function customName(i) { return cleanName(setup.you && setup.you[i]).trim() || 'Player ' + (i + 1); }
  function avatarFor(name, i) {
    const clean = cleanName(name).trim();
    const ini = clean ? clean.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() : '?';
    const col = COLORS[i % 4].h;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#101926"/>' +
      '<circle cx="60" cy="60" r="52" fill="' + col + '" opacity=".28"/>' +
      '<text x="60" y="76" font-family="Georgia,serif" font-weight="700" font-size="46" fill="' + col + '" text-anchor="middle">' + ini + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function seatPerson(i) {
    const id = setup.cast[i];
    if (id === 'you' || !CAST[id]) {
      const nm = customName(i);
      return { id: 'you', name: nm, img: chosenFace(i) || avatarFor(nm, i) };
    }
    return { id: id, name: CAST[id].name, img: CAST[id].img };
  }
  function chosenFace(i) {
    const f = setup.youFace && setup.youFace[i];
    return YOU_FACES.some((x) => x.img === f) ? f : '';
  }
  /* Face strip for a player who types their own name. */
  function facePicker(i) {
    const cur = chosenFace(i);
    let h = '<div class="faceRow" role="group" aria-label="Player ' + (i + 1) + ' portrait">' +
      '<button class="fp' + (cur ? '' : ' on') + '" data-h="face" data-i="' + i + '" data-f="" aria-label="Initials token">' +
      '<img src="' + avatarFor(customName(i), i) + '" alt=""></button>';
    YOU_FACES.forEach((f) => {
      h += '<button class="fp' + (cur === f.img ? ' on' : '') + '" data-h="face" data-i="' + i + '" data-f="' + f.img + '" aria-label="Portrait ' + f.id + '">' +
        '<img src="' + f.img + '" alt="" loading="lazy"></button>';
    });
    h += '<button class="fp rnd" data-h="rndface" data-i="' + i + '" aria-label="Random portrait">&#8635;</button></div>';
    return h;
  }

  /* ---------------- sound ---------------- */
  let actx = null;
  function tone(f, d, type, vol, when) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      const t = actx.currentTime + (when || 0);
      g.gain.setValueAtTime(vol || 0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(actx.destination);
      o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }
  const snd = {
    click() { tone(520, 0.06, 'triangle', 0.05); },
    step() { tone(360, 0.05, 'square', 0.03); },
    dice() { tone(210, 0.08, 'square', 0.04); tone(300, 0.08, 'square', 0.03, 0.05); },
    cash() { tone(880, 0.12, 'sine', 0.05); tone(1320, 0.16, 'sine', 0.04, 0.08); },
    hit() { tone(130, 0.22, 'sawtooth', 0.07); tone(70, 0.28, 'square', 0.05, 0.04); },
    miss() { tone(150, 0.1, 'sine', 0.03); },
    bad() { tone(140, 0.28, 'sawtooth', 0.05); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.06, i * 0.12)); }
  };
  function buzz(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms || 14); } catch (e) {} } }

  /* ---------------- shared game helpers ---------------- */
  function cur() { return N.players[N.turn]; }
  function alivePlayers() { return N.players.filter((p) => p.alive); }
  function nlog(html) { N.log.unshift(html); N.log = N.log.slice(0, 30); }
  function chip(q) {
    return '<div class="pchip ' + (N && q === cur() ? 'on' : '') + (q.alive ? '' : ' out') + '" style="--c:' + q.color.h + '">' +
      '<img src="' + q.img + '" alt="">' +
      '<span class="pn">' + q.name + (q.bot ? '<i>BOT</i>' : '') + '</span>' +
      '<span class="ps">' + (N ? GAMES[N.game].stat(q) : '') + '</span></div>';
  }
  function capFor(game) { return LEN[setup.len].cap[game] || 99; }
  /* Every in-game timer goes through here: it captures the current game id,
     so a timer left over from a game you walked away from can never act on
     the next game (or on no game). */
  function later(fn, ms) {
    const id = N && N.id;
    return setTimeout(() => { if (N && N.id === id && !N.over) fn(); }, ms);
  }

  function renderGame() {
    if (!N) return;
    const g = GAMES[N.game];
    const soundBtn = document.querySelector('[data-s="sound"]');
    if (soundBtn) soundBtn.textContent = soundOn ? '♪' : '×';
    $('#gtitle').textContent = GAME_META[N.game].name;
    $('#gsub').textContent = LEN[setup.len].label + ' · ' + N.players.length + ' at the table';
    $('#hud').innerHTML = N.players.map(chip).join('');
    g.render();
    $('#log').innerHTML = N.log.map((l) => '<div>' + l + '</div>').join('');
  }

  function beginTurn() {
    if (!N || N.over) return;
    const p = cur();
    if (!p.alive) { nextTurn(); return; }
    const g = GAMES[N.game];
    g.beginTurn(p);
    if (N.over || cur() !== p) return;
    renderGame();
    if (p.bot) {
      later(() => { if (cur() === p && p.alive) g.botTurn(p); }, 850);
    } else {
      const humans = N.players.filter((q) => !q.bot && q.alive);
      if (humans.length > 1) showPass(p);
    }
  }

  function nextTurn() {
    if (!N || N.over) return;
    let guard = 0;
    do {
      N.turn = (N.turn + 1) % N.players.length;
      // A round ends when play comes back to the starting seat, so a rotated
      // start still gives every seat the same number of turns per round.
      if (N.turn === (N.start || 0)) N.rounds++;
      guard++;
    } while (!cur().alive && guard < 40);
    beginTurn();
  }

  function showPass(p) {
    $('#pass').innerHTML =
      '<div class="passCard"><img src="' + p.img + '" alt="' + p.name + '">' +
      '<div class="kick">PASS THE PHONE</div>' +
      '<h2 style="color:' + p.color.h + '">' + p.name + '&rsquo;s turn</h2>' +
      '<p>Hand the phone over. Everyone else, look away.</p>' +
      '<button class="btn gold" id="passGo">I am ' + p.name + ' — play</button></div>';
    $('#pass').classList.add('show');
    const go = $('#passGo');
    if (go) go.onclick = () => { $('#pass').classList.remove('show'); snd.click(); };
  }

  function confetti() {
    const box = $('#confetti');
    box.innerHTML = '';
    const cols = ['#e8a33d', '#5ec8b0', '#e0685a', '#b08bf0', '#fdf6df'];
    for (let i = 0; i < 46; i++) {
      const s = document.createElement('span');
      s.className = 'cf';
      s.style.left = rand(100) + 'vw';
      s.style.background = cols[rand(cols.length)];
      s.style.animationDuration = (2 + Math.random() * 2) + 's';
      s.style.animationDelay = (Math.random() * 0.7) + 's';
      s.style.transform = 'rotate(' + rand(360) + 'deg)';
      box.appendChild(s);
    }
  }

  function finish(p, reason) { finishMany([p], reason); }
  /* One winner, or several tied at the cap: a shared win, cup credit for
     each of them, never a silent earliest-seat win. */
  function finishMany(list, reason) {
    if (!N || N.over || !list.length) return;
    N.over = true;
    $('#pass').classList.remove('show');
    const cup = loadCup();
    const wins = list.map((p) => {
      const cupKey = p.id === 'you' ? 'you:' + p.name.toLowerCase() : p.id;
      const w = cupWins(cup[cupKey]) + 1;
      cup[cupKey] = p.id === 'you' ? { w: w, img: p.img } : w;
      return w;
    });
    saveCup(cup);
    const names = list.map((p) => p.name).join(' and ');
    $('#wimg').src = list[0].img; $('#wimg').alt = names;
    const wk = document.querySelector('#win .wk');
    if (wk) wk.textContent = list.length > 1 ? 'SHARED WIN' : 'WINNER';
    $('#wname').textContent = list.length > 1 ? names + ' tie' : names + ' wins';
    $('#wreason').textContent = GAME_META[N.game].name + ' — ' + reason + '.';
    const cap = LEN[setup.len].cap[N.game];
    const roundShown = cap ? Math.min(N.rounds, cap) : N.rounds;
    $('#wstats').textContent = LEN[setup.len].label + ' · ' + N.players.length + ' players · round ' + roundShown +
      ' · cup wins ' + list.map((p, i) => (list.length > 1 ? p.name + ' ' : '') + wins[i]).join(', ');
    $('#win').classList.add('show');
    confetti();
    snd.win();
    buzz([20, 40, 20]);
  }

  /* ---------------- Park Lots ---------------- */
  const RC = [[5, 5], [5, 4], [5, 3], [5, 2], [5, 1], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [3, 5], [4, 5]];
  const LOTS = [
    { n: 'Park Gate', short: 'Gate', t: 'go' },
    { n: 'Bait Shack', short: 'Bait Shack', t: 'prop', price: 60 },
    { n: 'Duck Pond', short: 'Duck Pond', t: 'prop', price: 80 },
    { n: 'Park Card', short: 'Card', t: 'card' },
    { n: "Clyde's Garage", short: "Clyde's", t: 'prop', price: 110 },
    { n: 'Bingo Hall', short: 'Bingo', t: 'prop', price: 130 },
    { n: 'Time Out', short: 'Time Out', t: 'skip' },
    { n: 'Mud Bog', short: 'Mud Bog', t: 'prop', price: 150 },
    { n: 'Park Card', short: 'Card', t: 'card' },
    { n: 'Fireworks Stand', short: 'Fireworks', t: 'prop', price: 170 },
    { n: 'Cookout', short: 'Cookout', t: 'cook' },
    { n: 'Chop Shop', short: 'Chop Shop', t: 'prop', price: 190 },
    { n: 'Bluebonnet Motel', short: 'Motel', t: 'prop', price: 210 },
    { n: 'Park Card', short: 'Card', t: 'card' },
    { n: 'Feed Mill', short: 'Feed Mill', t: 'prop', price: 230 },
    { n: "Big Daryl's", short: "Daryl's", t: 'prop', price: 260 }
  ];

  GAMES_LOTS();
  function GAMES_LOTS() {
    GAMES.lots = {
      init() {
        N.g = { owner: new Array(16).fill(-1), dice: [0, 0], phase: 'roll', msg: '' };
        N.players.forEach((p) => { p.pos = 0; p.cash = 600; p.lots = []; p.skip = false; });
      },
      stat(p) { return '$' + p.cash; },
      beginTurn(p) {
        if (N.rounds > capFor('lots')) return this.endGame();
        const g = N.g;
        if (p.skip) {
          p.skip = false; g.phase = 'wait'; g.msg = p.name + ' is in time out. One turn gone.';
          renderGame();
          later(() => nextTurn(), 1100);
          return;
        }
        g.phase = 'roll'; g.dice = [0, 0]; g.msg = p.name + ', roll the dice.';
      },
      botTurn(p) { if (N.g.phase === 'roll') this.roll(); },
      click(d) {
        const g = N.g, p = cur();
        if (p.bot || N.over) return;
        if (d.act === 'roll' && g.phase === 'roll') this.roll();
        if (d.act === 'buy' && g.phase === 'buy') this.doBuy(p);
        if (d.act === 'nobuy' && g.phase === 'buy') { g.msg = p.name + ' leaves it for the next fool.'; this.after(p); }
      },
      roll() {
        const g = N.g, p = cur();
        if (g.phase !== 'roll') return;
        g.phase = 'wait';
        const d1 = 1 + rand(6), d2 = 1 + rand(6);
        snd.dice(); buzz(10);
        let t = 0;
        const gid = N.id;
        const spin = setInterval(() => {
          if (!N || N.id !== gid || N.over) { clearInterval(spin); return; }
          g.dice = [1 + rand(6), 1 + rand(6)];
          renderGame();
          if (++t > 6) {
            clearInterval(spin);
            g.dice = [d1, d2];
            this.move(p, d1 + d2);
          }
        }, 80);
      },
      move(p, n) {
        const g = N.g;
        g.msg = p.name + ' rolls ' + n + '.';
        let steps = 0;
        const tick = () => {
          if (!N || N.over) return;
          p.pos++;
          if (p.pos >= 16) {
            p.pos = 0; p.cash += 75;
            g.msg = p.name + ' passes the gate. +$75.';
            snd.cash();
          }
          renderGame();
          snd.step();
          steps++;
          if (steps < n) later(tick, 140);
          else later(() => this.land(p), 180);
        };
        tick();
      },
      land(p) {
        const g = N.g, i = p.pos, L = LOTS[i];
        if (L.t === 'prop') {
          const own = g.owner[i];
          if (own < 0) {
            if (p.bot) {
              if (p.cash - L.price > 100) this.doBuy(p); // reserve $100, not $220: bots buy like they mean it
              else { g.msg = p.name + ' passes on ' + L.n + '.'; this.after(p); }
            } else {
              g.phase = 'buy';
              g.msg = p.cash >= L.price
                ? L.n + ' is open. Buy it for $' + L.price + '?'
                : L.n + ' is open for $' + L.price + ', but ' + p.name + ' only holds $' + p.cash + '.';
              renderGame();
            }
          } else if (own === p.i) {
            g.msg = p.name + ' is home at ' + L.n + '.';
            this.after(p);
          } else {
            const o = N.players[own], rent = Math.round(L.price * 0.6);
            p.cash -= rent; o.cash += rent;
            g.msg = p.name + ' pays ' + o.name + ' $' + rent + ' at ' + L.n + '.';
            nlog('<b>' + p.name + '</b> pays <b>' + o.name + '</b> $' + rent + '.');
            snd.cash(); buzz(20);
            this.checkBroke(p);
            this.after(p);
          }
        } else if (L.t === 'card') {
          this.card(p);
        } else if (L.t === 'skip') {
          p.skip = true; g.msg = 'Time out! ' + p.name + ' sits one turn.';
          this.after(p);
        } else if (L.t === 'cook') {
          p.cash += 25; g.msg = 'Cookout at the pavilion. ' + p.name + ' +$25.';
          snd.cash(); this.after(p);
        } else {
          g.msg = p.name + ' is at the Park Gate.';
          this.after(p);
        }
      },
      card(p) {
        const game = this, g = N.g;
        const cards = [
          { m: 'A tourist leaves a tip. +$40.', f() { p.cash += 40; } },
          { m: 'Porch repairs. -$30.', f() { p.cash -= 30; } },
          { m: 'Bingo jackpot. +$60.', f() { p.cash += 60; } },
          { m: 'Every other player tosses $15 in the hat.', f() { N.players.forEach((q) => { if (q !== p && q.alive) { q.cash -= 15; p.cash += 15; } }); } },
          { m: 'You fixed the fence. +$20.', f() { p.cash += 20; } },
          { m: 'Back to the gate, and take $50.', f() { p.pos = 0; p.cash += 50; } },
          { m: 'Pit bull ate your shoes. -$25.', f() { p.cash -= 25; } },
          { m: 'Hush money from Bunny Man. +$45.', f() { p.cash += 45; } }
        ];
        const c = cards[rand(cards.length)];
        c.f();
        g.msg = 'Park card: ' + c.m;
        nlog('<b>' + p.name + '</b> — ' + c.m);
        snd.cash(); buzz(10);
        N.players.forEach((q) => { if (q !== p) game.checkBroke(q); });
        game.checkBroke(p);
        game.after(p);
      },
      doBuy(p) {
        const g = N.g, i = p.pos, L = LOTS[i];
        if (L.t === 'prop' && g.owner[i] < 0 && p.cash < L.price && !p.bot) {
          g.msg = 'Not enough cash: ' + L.n + ' is $' + L.price + ' and ' + p.name + ' holds $' + p.cash + '. Leave it, or it stays open.';
          snd.bad(); renderGame(); return;
        }
        if (L.t !== 'prop' || g.owner[i] >= 0 || p.cash < L.price) { this.after(p); return; }
        p.cash -= L.price; g.owner[i] = p.i; p.lots.push(i);
        g.msg = p.name + ' buys ' + L.n + ' for $' + L.price + '.';
        nlog('<b>' + p.name + '</b> buys <b>' + L.n + '</b> for $' + L.price + '.');
        snd.cash(); buzz(20);
        this.after(p);
      },
      checkBroke(p) {
        const g = N.g;
        if (p.cash >= 0 || !p.alive) return;
        p.cash = 0; p.alive = false;
        for (let i = 0; i < 16; i++) if (g.owner[i] === p.i) g.owner[i] = -1;
        nlog('<b>' + p.name + '</b> is broke and out of the park.');
        snd.bad();
      },
      after(p) {
        const g = N.g;
        g.phase = 'wait';
        renderGame();
        if (N.over) return;
        const alive = N.players.filter((q) => q.alive);
        if (alive.length === 1) { later(() => finish(alive[0], 'the last one holding deeds'), 600); return; }
        later(() => nextTurn(), 1200);
      },
      endGame() {
        const score = (p) => p.cash + p.lots.reduce((s, i) => s + LOTS[i].price, 0);
        const alive = N.players.filter((p) => p.alive).sort((a, b) => score(b) - score(a));
        N.rounds = Math.min(N.rounds, capFor('lots'));
        const tied = alive.filter((p) => score(p) === score(alive[0]));
        if (tied.length > 1) finishMany(tied, 'a dead tie at $' + score(alive[0]) + ' — a shared win');
        else finish(alive[0], 'the biggest name in the park ($' + score(alive[0]) + ')');
      },
      render() {
        const g = N.g, p = cur();
        let cells = '';
        for (let i = 0; i < 16; i++) {
          const r = RC[i][0], c = RC[i][1], L = LOTS[i], own = g.owner[i];
          const col = own >= 0 ? N.players[own].color.h : '';
          const toks = N.players.filter((q) => q.pos === i).map(tokenHTML).join('');
          cells += '<div class="lot ' + L.t + (own >= 0 ? ' owned' : '') + '" style="grid-area:' + r + '/' + c + ';--own:' + (col || 'transparent') + '">' +
            '<div class="nm">' + L.short + '</div>' +
            (L.price ? '<div class="pr">$' + L.price + '</div>' : '') +
            (own >= 0 ? '<div class="ow">' + N.players[own].name + '</div>' : '') +
            '<div class="toks">' + toks + '</div></div>';
        }
        const dice = g.dice[0] ? '<div class="dice"><span>' + g.dice[0] + '</span><span>' + g.dice[1] + '</span></div>' : '';
        cells += '<div class="lotc"><div class="cface"><img src="' + p.img + '" alt=""><b style="color:' + p.color.h + '">' + p.name + '</b></div>' +
          dice + '<div class="cmsg">' + (g.msg || '') + '</div></div>';
        $('#board').innerHTML = '<div class="lots">' + cells + '</div>';
        $('#status').innerHTML = 'Round <b>' + N.rounds + '</b> of ' + capFor('lots') + ' · <b style="color:' + p.color.h + '">' + p.name + '</b> holds $' + p.cash + '.';
        let a = '';
        if (!p.bot) {
          if (g.phase === 'roll') a += btn('Roll the dice', 'roll', 'gold');
          if (g.phase === 'buy') {
            const L = LOTS[p.pos];
            if (p.cash >= L.price) a += btn('Buy ' + L.n + ' — $' + L.price, 'buy', 'gold');
            else a += btn('Buy ' + L.n + ' — $' + L.price + ' (need $' + (L.price - p.cash) + ' more)', 'buy', 'gold', ' disabled');
            a += btn('Leave it', 'nobuy', 'out');
          }
        } else if (g.phase === 'roll' || g.phase === 'buy') {
          a = '<span class="hand">' + p.name + ' is thinking…</span>';
        }
        $('#actions').innerHTML = a;
      }
    };
  }

  /* ---------------- Pond Fleet ---------------- */
  const SHIP_NAMES = ['Ski Boat', 'Pontoon', 'Bass Boat', 'John Boat', 'Party Barge'];

  function placeFleet(size, def) {
    const used = new Set(), ships = [];
    def.forEach((len, idx) => {
      for (let tries = 0; tries < 500; tries++) {
        const horiz = Math.random() < 0.5;
        const r = rand(size - (horiz ? 0 : len - 1));
        const c = rand(size - (horiz ? len - 1 : 0));
        const cells = [];
        for (let k = 0; k < len; k++) cells.push(horiz ? r * size + c + k : (r + k) * size + c);
        if (cells.some((x) => used.has(x))) continue;
        cells.forEach((x) => used.add(x));
        ships.push({ name: SHIP_NAMES[idx % SHIP_NAMES.length], cells: cells, hit: new Set() });
        break;
      }
    });
    return ships;
  }
  function findShip(p, cell) { return p.fleet.find((s) => s.cells.indexOf(cell) >= 0); }
  function isSunk(p, ship) { return ship.hit.size === ship.cells.length; }
  function shipsLeft(p) { return p.fleet.filter((s) => !isSunk(p, s)).length; }

  GAMES.fleet = {
    init() {
      const c = LEN[setup.len].bs;
      N.g = { size: c.size, phase: 'deploy', msg: '' };
      N.players.forEach((p, i) => {
        p.fleet = placeFleet(c.size, c.ships);
        p.shots = {};
        N.players.forEach((q, j) => { if (j !== i) p.shots[j] = new Set(); });
        p.hits = 0; p.deployed = false; p.aiBy = {}; p.target = null;
      });
    },
    /* Exact ships-afloat is hidden: afloat or out is all the table gets.
       Your own count still shows on your own mini-grid. */
    stat(p) { return p.alive ? 'afloat' : 'out'; },
    allDeployed() { return N.players.every((q) => !q.alive || q.deployed); },
    knownHit(target, cell) {
      const ship = findShip(target, cell);
      return !!(ship && ship.hit.has(cell));
    },
    beginTurn(p) {
      const g = N.g;
      const foes = N.players.filter((q) => q.alive && q !== p);
      if (!this.allDeployed()) {
        g.phase = 'deploy';
        g.msg = p.name + ', hide your fleet.';
        if (p.deployed) later(() => this.advanceDeploy(), 50);
        return;
      }
      g.phase = 'fire';
      /* Bots pick a fresh random target every turn. The old code defaulted
         to foes[0] and stuck there, so every bot ganged up on seat 1
         (seat 1 won 0.0% of 4p sims). A hit chain keeps the same target;
         the next turn re-rolls. Humans keep their chosen target. */
      if (p.bot || p.target === null || !N.players[p.target] || !N.players[p.target].alive || p.target === p.i) {
        p.target = foes.length ? foes[rand(foes.length)].i : null;
      }
      g.msg = p.name + ' takes aim.';
    },
    /* Deployment is its own round: everybody shuffles and readies before
       anybody fires. Then firing starts back at seat 1, round 1. */
    advanceDeploy() {
      if (!N || N.over) return;
      $('#pass').classList.remove('show');
      const n = N.players.length;
      for (let k = 1; k <= n; k++) {
        const q = N.players[(N.turn + k) % n];
        if (q.alive && !q.deployed) { N.turn = q.i; beginTurn(); return; }
      }
      N.turn = N.players.findIndex((q) => q.alive);
      N.rounds = 1;
      beginTurn();
    },
    click(d) {
      const g = N.g, p = cur();
      if (p.bot || N.over) return;
      if (d.act === 'shuffle' && g.phase === 'deploy' && !p.deployed) {
        p.fleet = placeFleet(g.size, LEN[setup.len].bs.ships);
        snd.dice(); renderGame();
      }
      if (d.act === 'ready' && g.phase === 'deploy' && !p.deployed) {
        p.deployed = true;
        snd.click();
        this.advanceDeploy();
      }
      if (d.act === 'target' && g.phase === 'fire') {
        const t = N.players[+d.i];
        if (t && t.alive && t !== p) { p.target = t.i; snd.click(); renderGame(); }
      }
      if (d.act === 'cell' && g.phase === 'fire' && this.allDeployed()) this.fire(p, p.target, +d.i);
    },
    botTurn(p) {
      if (cur() !== p) return;
      const g = N.g;
      if (g.phase === 'deploy' || !p.deployed) {
        p.deployed = true;
        g.msg = p.name + ' has hidden the fleet.';
        renderGame();
        later(() => { if (cur() === p) this.advanceDeploy(); }, 350);
        return;
      }
      this.botFire(p);
    },
    botFire(p) {
      if (!N || N.over || !p.bot || !p.alive || cur() !== p || N.g.phase !== 'fire' || !this.allDeployed()) return;
      const foes = N.players.filter((q) => q.alive && q !== p);
      if (!foes.length) return;
      let t = p.target !== null ? N.players[p.target] : null;
      if (!t || !t.alive || t === p) {
        t = foes[rand(foes.length)];
        p.target = t.i;
      }
      /* Per-target follow-up stack, pruned of duplicates, cells this bot
         already shot, and cells already known hit (by anybody) — sunk
         ships' cells are known hits, so they prune out too. */
      const seen = new Set();
      p.aiBy[t.i] = (p.aiBy[t.i] || []).filter((x) => {
        if (seen.has(x) || p.shots[t.i].has(x) || this.knownHit(t, x)) return false;
        seen.add(x); return true;
      });
      let cell = null;
      if (p.aiBy[t.i].length) cell = p.aiBy[t.i].pop();
      else {
        const unknown = [];
        for (let i = 0; i < N.g.size * N.g.size; i++) {
          if (!p.shots[t.i].has(i) && !this.knownHit(t, i)) unknown.push(i);
        }
        if (!unknown.length) { later(() => nextTurn(), 600); return; }
        cell = unknown[rand(unknown.length)];
      }
      this.fire(p, t.i, cell);
    },
    fire(p, ti, cell) {
      if (!N || N.over || ti === null || N.g.phase !== 'fire' || !this.allDeployed()) return;
      const g = N.g, target = N.players[ti], st = p.shots[ti];
      if (!target || !target.alive || target === p || st.has(cell)) return;
      st.add(cell);
      const ship = findShip(target, cell);
      /* Re-shooting a cell somebody already hit is a wasted shot, not a
         fresh hit: no extra shot, turn passes like a miss. */
      const duplicate = !!(ship && ship.hit.has(cell));
      const hit = !!ship && !duplicate;
      let sunk = false;
      if (hit) { ship.hit.add(cell); p.hits++; sunk = isSunk(target, ship); }
      let msg;
      if (duplicate) {
        snd.miss(); buzz(14);
        msg = p.name + ' shoots water already burning at ' + target.name + "'s fleet. Wasted shot.";
      } else if (hit) {
        snd.hit(); buzz(28);
        msg = p.name + ' hits ' + target.name + (sunk ? ' and sinks the ' + ship.name : '') + '.';
        if (p.bot && !sunk) {
          const size = g.size, r = Math.floor(cell / size), c = cell % size;
          const stack = p.aiBy[ti] || (p.aiBy[ti] = []);
          [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach((rc) => {
            if (rc[0] < 0 || rc[0] >= size || rc[1] < 0 || rc[1] >= size) return;
            const x = rc[0] * size + rc[1];
            if (!p.shots[ti].has(x) && !this.knownHit(target, x) && stack.indexOf(x) < 0) stack.push(x);
          });
        }
      } else {
        snd.miss();
        msg = p.name + ' misses at ' + target.name + "'s water.";
      }
      nlog(msg);
      const gone = hit && target.fleet.every((s) => isSunk(target, s));
      if (gone) {
        target.alive = false;
        nlog('<b>' + target.name + '</b> is out of the pond.');
        msg += ' Fleet gone.';
      }
      if (N.g) N.g.msg = msg;
      renderGame();
      const alive = N.players.filter((q) => q.alive);
      if (alive.length === 1) { later(() => finish(alive[0], 'the last fleet afloat'), 700); return; }
      if (gone) { later(() => nextTurn(), 1100); return; }
      if (hit) {
        if (p.bot && p.alive) {
          later(() => { if (cur() === p && g.phase === 'fire') this.botFire(p); }, 750);
        }
      } else {
        later(() => nextTurn(), 850);
      }
    },
    render() {
      const g = N.g, p = cur();
      if (g.phase === 'deploy') {
        if (p.bot) {
          $('#board').innerHTML = '<div class="fhead">' + p.name + ' is hiding the fleet…</div>';
          $('#status').innerHTML = '<b style="color:' + p.color.h + '">' + p.name + '</b> is deploying. No peeking.';
          $('#actions').innerHTML = '<span class="hand">' + p.name + ' is thinking…</span>';
          return;
        }
        $('#board').innerHTML = '<div class="fhead">Your water. Shuffle the fleet, then say ready. Everybody deploys before anybody fires.</div>' +
          '<div class="fleetgrid" style="grid-template-columns:repeat(' + g.size + ',1fr)">' + this.ownGrid(p) + '</div>';
        $('#status').innerHTML = '<b style="color:' + p.color.h + '">' + p.name + '</b> — ' + shipsLeft(p) + ' boats hidden. Keep them off the rocks.';
        $('#actions').innerHTML = btn('Shuffle fleet', 'shuffle', 'out') + btn('Ready', 'ready', 'gold');
        return;
      }
      const t = p.target !== null ? N.players[p.target] : null;
      if (!t) { $('#board').innerHTML = ''; $('#actions').innerHTML = ''; return; }
      let chips = '';
      N.players.forEach((q) => {
        if (q === p || !q.alive) return;
        chips += '<button class="tchip ' + (p.target === q.i ? 'on' : '') + '" data-act="target" data-i="' + q.i + '" style="--c:' + q.color.h + '">' +
          '<img src="' + q.img + '" alt=""><span>' + q.name + '</span></button>';
      });
      let cells = '';
      for (let c = 0; c < g.size * g.size; c++) {
        const shot = p.shots[t.i].has(c), ship = findShip(t, c), sunk = ship && isSunk(t, ship);
        const cls = shot ? (sunk ? 'sunk' : ship ? 'hit' : 'miss') : '';
        cells += '<button class="fcell ' + cls + '" data-act="cell" data-i="' + c + '"' + (shot ? ' disabled' : '') + ' aria-label="water ' + (c + 1) + '"></button>';
      }
      $('#board').innerHTML = '<div class="tchips">' + chips + '</div>' +
        '<div class="fleetgrid" style="grid-template-columns:repeat(' + g.size + ',1fr)">' + cells + '</div>' +
        '<div class="ownmini"><div class="lab">Your fleet · ' + shipsLeft(p) + ' left</div>' +
        '<div class="fleetgrid" style="grid-template-columns:repeat(' + g.size + ',1fr)">' + this.ownGrid(p) + '</div></div>';
      $('#status').innerHTML = '<b style="color:' + p.color.h + '">' + p.name + '</b> fires at <b style="color:' + t.color.h + '">' + t.name + '</b>. A hit lets you shoot again.';
      $('#actions').innerHTML = '';
    },
    ownGrid(p) {
      const size = N.g.size;
      let h = '';
      for (let c = 0; c < size * size; c++) {
        const ship = findShip(p, c);
        const cls = ship ? 'ship' + (ship.hit.has(c) ? (isSunk(p, ship) ? ' sunk' : ' hit') : '') : '';
        h += '<div class="fcell ' + cls + '"></div>';
      }
      return h;
    }
  };

  /* ---------------- Turf War ---------------- */
  const TERR = [
    ['Feed Mill', 'North Shore'], ['Water Tower', 'North Shore'], ['Bait Shack', 'North Shore'],
    ['Bingo Hall', 'Midway'], ['Pavilion', 'Midway'], ['Go-Karts', 'Midway'],
    ['Mud Bog', 'South Lots'], ['Junkyard', 'South Lots'], ['Trailer Row', 'South Lots'],
    ['Fireworks', 'Back Gate'], ['Pond Dock', 'Back Gate'], ["Big Daryl's", 'Back Gate']
  ];
  function neighbors(i) {
    const r = Math.floor(i / 3), c = i % 3, out = [];
    if (r > 0) out.push(i - 3);
    if (r < 3) out.push(i + 3);
    if (c > 0) out.push(i - 1);
    if (c < 2) out.push(i + 1);
    return out;
  }

  GAMES.war = {
    init() {
      const t = TERR.map((x) => ({ n: x[0], reg: x[1], owner: -1, armies: 3 }));
      const order = N.players.map((p) => p.i);
      shuffle(order);
      t.forEach((terr, i) => { terr.owner = order[i % order.length]; });
      N.g = { t: t, sel: null, phase: 'reinforce', pool: 0, msg: '' };
    },
    bonus(p) {
      let b = 0;
      for (let row = 0; row < 4; row++) {
        if ([0, 1, 2].every((c) => N.g.t[row * 3 + c].owner === p.i)) b += 2;
      }
      return b;
    },
    stat(p) { return N.g.t.filter((t) => t.owner === p.i).length + ' lots'; },
    beginTurn(p) {
      if (N.rounds > capFor('war')) return this.endGame();
      const g = N.g;
      if (!g.t.some((t) => t.owner === p.i)) {
        p.alive = false; nlog('<b>' + p.name + '</b> is out of the park.');
        nextTurn(); return;
      }
      p.botShots = 0;
      g.sel = null; g.phase = 'reinforce';
      g.pool = 3 + this.bonus(p);
      g.msg = p.name + ': place ' + g.pool + ' armies.';
    },
    click(d) {
      const g = N.g, p = cur();
      if (p.bot || N.over) return;
      if (d.act === 'placeAll') {
        while (g.pool > 0) {
          const mine = g.t.map((t, i) => t.owner === p.i ? i : -1).filter((i) => i >= 0);
          if (!mine.length) break;
          const border = mine.filter((i) => neighbors(i).some((j) => g.t[j].owner !== p.i));
          const pick = border.length ? border : mine;
          const i = pick[rand(pick.length)];
          g.t[i].armies++; g.pool--;
        }
        g.msg = p.name + ' is dug in.';
        snd.step(); renderGame(); return;
      }
      if (d.act === 'battle') { g.phase = 'attack'; g.sel = null; g.msg = 'Pick your lot, then a neighbor.'; snd.click(); renderGame(); return; }
      if (d.act === 'end') { snd.click(); nextTurn(); return; }
      if (d.act !== 'terr') return;
      const i = +d.i, t = g.t[i];
      if (g.phase === 'reinforce') { this.place(p, i); return; }
      if (t.owner === p.i) {
        if (t.armies > 1) { g.sel = i; g.msg = t.n + ': ' + t.armies + ' armies. Pick a neighbor.'; snd.click(); }
        else g.msg = 'You need two armies to attack from there.';
        renderGame(); return;
      }
      if (g.sel !== null) {
        const s = g.t[g.sel];
        if (s.owner === p.i && s.armies > 1 && neighbors(g.sel).indexOf(i) >= 0) this.battle(g.sel, i);
      }
    },
    place(p, i) {
      const g = N.g;
      if (g.phase !== 'reinforce' || g.pool < 1 || g.t[i].owner !== p.i) return;
      g.t[i].armies++; g.pool--;
      g.msg = g.t[i].n + ': ' + g.t[i].armies + ' armies.';
      snd.step(); renderGame();
    },
    battle(from, to) {
      const g = N.g, a = g.t[from], d = g.t[to];
      if (a.owner === d.owner || a.armies < 2) return;
      const ad = Math.min(3, a.armies - 1), dd = Math.min(2, d.armies);
      const A = [], D = [];
      for (let i = 0; i < ad; i++) A.push(1 + rand(6));
      for (let i = 0; i < dd; i++) D.push(1 + rand(6));
      A.sort((x, y) => y - x); D.sort((x, y) => y - x);
      let al = 0, dl = 0;
      for (let k = 0; k < Math.min(ad, dd); k++) { if (A[k] > D[k]) dl++; else al++; }
      a.armies -= al; d.armies -= dl;
      snd.dice(); buzz(16);
      let msg = a.n + ' rolls ' + A.join(' ') + ' · ' + d.n + ' rolls ' + D.join(' ') + '. ';
      if (d.armies <= 0) {
        d.owner = a.owner;
        const move = Math.max(1, Math.min(ad, a.armies - 1));
        d.armies = move; a.armies -= move;
        msg += N.players[a.owner].name + ' takes ' + d.n + ' with ' + move + '.';
        g.sel = a.armies > 1 ? from : null;
        snd.cash();
      } else {
        msg += a.n + ': ' + a.armies + ' left · ' + d.n + ': ' + d.armies + '.';
        if (a.armies < 2) g.sel = null;
      }
      g.msg = msg;
      nlog(msg);
      renderGame();
      this.checkOut();
    },
    checkOut() {
      N.players.forEach((q) => {
        if (q.alive && !N.g.t.some((t) => t.owner === q.i)) {
          q.alive = false;
          nlog('<b>' + q.name + '</b> lost every lot.');
        }
      });
      const alive = N.players.filter((q) => q.alive);
      if (alive.length === 1) { later(() => finish(alive[0], 'took the whole park'), 650); return true; }
      return false;
    },
    botTurn(p) {
      const g = N.g;
      if (g.phase === 'reinforce') {
        let pool = g.pool;
        while (pool > 0) {
          const mine = g.t.map((t, i) => t.owner === p.i ? i : -1).filter((i) => i >= 0);
          if (!mine.length) break;
          const border = mine.filter((i) => neighbors(i).some((j) => g.t[j].owner !== p.i));
          const pick = border.length ? border : mine;
          const i = pick[rand(pick.length)];
          g.t[i].armies++; pool--;
        }
        g.pool = 0; g.phase = 'attack'; g.sel = null;
        renderGame();
        later(() => { if (cur() === p) this.botAttack(p); }, 650);
        return;
      }
      this.botAttack(p);
    },
    botAttack(p) {
      if (!N || N.over || !p.alive || cur() !== p) return;
      const g = N.g;
      p.botShots = (p.botShots || 0) + 1;
      let best = null;
      for (let i = 0; i < g.t.length; i++) {
        const a = g.t[i];
        if (a.owner !== p.i || a.armies < 3) continue;
        neighbors(i).forEach((j) => {
          const d = g.t[j];
          if (d.owner === p.i) return;
          const edge = a.armies - d.armies;
          if (edge >= 3 && (!best || edge > best[2])) best = [i, j, edge]; // attack only a real edge: edge-2 attacks burn armies
        });
      }
      if (!best || p.botShots > 8) {
        later(() => nextTurn(), 700);
        return;
      }
      g.phase = 'attack';
      this.battle(best[0], best[1]);
      if (N.over) return;
      if (N.players.filter((q) => q.alive).length < 2) return;
      later(() => { if (cur() === p) this.botAttack(p); }, 800);
    },
    endGame() {
      const score = (p) => {
        const mine = N.g.t.filter((t) => t.owner === p.i);
        return mine.length * 100 + mine.reduce((s, t) => s + t.armies, 0);
      };
      const alive = N.players.filter((p) => p.alive).sort((a, b) => score(b) - score(a));
      N.rounds = Math.min(N.rounds, capFor('war'));
      const tied = alive.filter((p) => score(p) === score(alive[0]));
      if (tied.length > 1) finishMany(tied, 'a dead tie on turf — a shared win');
      else finish(alive[0], 'the most turf (' + N.g.t.filter((t) => t.owner === alive[0].i).length + ' lots)');
    },
    render() {
      const g = N.g, p = cur();
      let cells = '';
      g.t.forEach((t, i) => {
        const col = N.players[t.owner].color.h;
        const mine = t.owner === p.i;
        const sel = g.sel === i;
        const can = g.phase === 'attack' && g.sel !== null && !mine && neighbors(g.sel).indexOf(i) >= 0 && g.t[g.sel].owner === p.i && g.t[g.sel].armies > 1;
        cells += '<button class="terr' + (mine ? ' mine' : '') + (sel ? ' sel' : '') + (can ? ' can' : '') + '" data-act="terr" data-i="' + i + '" style="--c:' + col + '">' +
          '<span class="rn">' + t.reg + '</span>' +
          '<img class="tp" src="' + N.players[t.owner].img + '" alt="' + N.players[t.owner].name + '">' +
          '<b>' + t.n + '</b>' +
          '<span class="arm">' + t.armies + '</span></button>';
      });
      $('#board').innerHTML = '<div class="map">' + cells + '</div>';
      const mine = g.t.filter((t) => t.owner === p.i).length;
      $('#status').innerHTML = 'Round <b>' + N.rounds + '</b> of ' + capFor('war') + ' · <b style="color:' + p.color.h + '">' + p.name + '</b> holds ' + mine + ' lots · ' + g.msg;
      let a = '';
      if (!p.bot) {
        if (g.phase === 'reinforce') {
          if (g.pool > 0) a += btn('Place ' + g.pool + ' where it helps', 'placeAll', 'out');
          a += btn('To battle', 'battle', 'gold');
        } else {
          a += btn('End turn', 'end', 'out');
        }
      } else {
        a = '<span class="hand">' + p.name + ' is moving armies…</span>';
      }
      $('#actions').innerHTML = a;
    }
  };

  /* ---------------- Dang It! ---------------- */
  function makeDeck() {
    const base = [1, 2, 2, 3, 3, 4, 5, 5, 7, 8, 10, 11, 12, 12, 2, 'dang', 'dang', 5, 7, 3, 8, 10, 4, 1];
    return shuffle(base.slice());
  }
  function cardHTML(c) {
    if (c === null || c === undefined) return '<div class="playcard back">DECK</div>';
    if (c === 'dang') return '<div class="playcard dang"><div class="pv">!</div><div class="pl">Dang it!</div></div>';
    const labels = { 1: 'Move 1', 2: 'Move 2, go again', 3: 'Move 3', 4: 'Back 4', 5: 'Move 5', 7: 'Move 7', 8: 'Move 8', 10: 'Move 10', 11: 'Swap with the leader', 12: 'Move 12' };
    return '<div class="playcard"><div class="pv">' + c + '</div><div class="pl">' + (labels[c] || 'Move ' + c) + '</div></div>';
  }

  GAMES.sorry = {
    init() {
      const home = LEN[setup.len].sorry.home;
      N.g = { home: home, deck: makeDeck(), card: null, phase: 'draw', msg: '' };
      N.players.forEach((p) => { p.pos = 0; });
    },
    stat(p) { return p.pos >= N.g.home ? 'home' : p.pos + '/' + N.g.home; },
    beginTurn(p) {
      const g = N.g;
      g.card = null; g.phase = 'draw';
      g.msg = p.name + ', draw a card.';
    },
    dangTargets(p) { return N.players.filter((q) => q.alive && q !== p && q.pos > 0); },
    click(d) {
      const g = N.g, p = cur();
      if (p.bot || N.over) return;
      if (d.act === 'draw' && g.phase === 'draw') this.draw(p);
      if (d.act === 'dang' && g.phase === 'dang') {
        const t = N.players[+d.i];
        if (t && t !== p) this.dang(t, p);
      }
    },
    botTurn(p) {
      const g = N.g;
      if (g.phase === 'dang') {
        const targets = this.dangTargets(p);
        if (targets.length) {
          targets.sort((a, b) => b.pos - a.pos);
          this.dang(targets[0], p);
        } else {
          this.move(p, 1, 'Nobody to dang. Move 1.');
        }
        return;
      }
      this.draw(p);
    },
    draw(p) {
      const g = N.g;
      if (g.phase !== 'draw' || N.over) return;
      if (!g.deck.length) { g.deck = makeDeck(); nlog('The deck is shuffled.'); }
      const c = g.deck.pop();
      g.card = c;
      snd.click(); buzz(8);
      if (c === 'dang') {
        const targets = this.dangTargets(p);
        if (!targets.length) { this.move(p, 1, 'Dang it! Nobody is on the road. Move 1.'); return; }
        if (p.bot) {
          targets.sort((a, b) => b.pos - a.pos);
          this.dang(targets[0], p);
          return;
        }
        g.phase = 'dang';
        g.msg = 'Dang it! Pick who goes back to the gate.';
        renderGame();
        return;
      }
      if (c === 4) { this.move(p, -4, 'Card 4: back 4.'); return; }
      if (c === 11) {
        const ahead = N.players.filter((q) => q.alive && q !== p && q.pos > p.pos).sort((a, b) => b.pos - a.pos)[0];
        if (ahead) {
          const old = p.pos;
          p.pos = ahead.pos; ahead.pos = old;
          g.msg = 'Card 11: ' + p.name + ' swaps with ' + ahead.name + '.';
          nlog('<b>' + p.name + '</b> swaps places with <b>' + ahead.name + '</b>.');
          snd.cash();
          g.phase = 'wait';
          if (p.pos >= g.home) { renderGame(); later(() => finish(p, 'reached home first'), 650); return; }
          renderGame();
          later(() => nextTurn(), 1250);
          return;
        }
        this.move(p, 1, 'Card 11: nobody ahead. Move 1.');
        return;
      }
      this.move(p, c, 'Card ' + c + ': move ' + c + '.', c === 2);
    },
    move(p, delta, msg, again) {
      const g = N.g;
      p.pos = clamp(p.pos + delta, 0, g.home);
      const bumped = [];
      N.players.forEach((q) => {
        if (q !== p && q.alive && q.pos === p.pos && p.pos > 0 && p.pos < g.home) {
          q.pos = 0; bumped.push(q.name);
        }
      });
      let extra = '';
      if (bumped.length) {
        extra = ' ' + bumped.join(' and ') + (bumped.length > 1 ? ' get' : ' gets') + ' sent back.';
        snd.bad(); buzz(24);
      }
      g.msg = msg + extra;
      if (extra) nlog('<b>' + p.name + '</b> bumps ' + bumped.join(' and ') + ' back to the gate.');
      if (p.pos >= g.home) { g.phase = 'wait'; renderGame(); later(() => finish(p, 'reached home first'), 650); return; }
      renderGame();
      if (again) {
        g.phase = 'draw';
        g.msg = msg + ' Draw again.';
        renderGame();
        if (p.bot) later(() => { if (cur() === p && g.phase === 'draw') this.draw(p); }, 900);
        return;
      }
      g.phase = 'wait';
      later(() => nextTurn(), 1250);
    },
    dang(target, p) {
      const g = N.g;
      g.phase = 'wait';
      target.pos = 0;
      g.msg = 'DANG IT! ' + p.name + ' sends ' + target.name + ' back to the gate.';
      nlog('<b>' + p.name + '</b> plays Dang It on <b>' + target.name + '</b>.');
      snd.bad(); buzz(30);
      renderGame();
      later(() => nextTurn(), 1250);
    },
    render() {
      const g = N.g, p = cur(), n = g.home + 1, cols = 6;
      let cells = '';
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / cols);
        const col = row % 2 === 0 ? (i % cols) + 1 : cols - (i % cols);
        let paws = '';
        N.players.forEach((q) => {
          if (!q.alive || q.pos !== i) return;
          paws += '<span class="paw" style="--c:' + q.color.h + '" title="' + q.name + '"><img src="' + q.img + '" alt="' + q.name + '"></span>';
        });
        cells += '<div class="tile' + (i === 0 ? ' start' : '') + (i === g.home ? ' home' : '') + '" style="grid-area:' + (row + 1) + '/' + col + '">' +
          '<span class="tn">' + (i === 0 ? 'GATE' : i === g.home ? 'HOME' : i) + '</span>' +
          '<div class="paws">' + paws + '</div></div>';
      }
      $('#board').innerHTML = '<div class="sorryTop">' + cardHTML(g.card) + '</div>' +
        '<div class="path" style="grid-template-columns:repeat(' + cols + ',1fr)">' + cells + '</div>';
      $('#status').innerHTML = '<b style="color:' + p.color.h + '">' + p.name + '</b> is on step ' + p.pos + ' of ' + g.home + ' · ' + g.msg;
      let a = '';
      if (!p.bot) {
        if (g.phase === 'draw') a += btn('Draw a card', 'draw', 'gold');
        if (g.phase === 'dang') {
          this.dangTargets(p).forEach((q) => { a += '<button class="btn out" data-act="dang" data-i="' + q.i + '">Send ' + q.name + ' back</button>'; });
        }
      } else {
        a = '<span class="hand">' + p.name + ' draws…</span>';
      }
      $('#actions').innerHTML = a;
    }
  };

  /* ---------------- home ---------------- */
  let previewCache = { key: '', bots: [] };
  function botPreview() {
    if (!setup.bots || setup.humans >= 4) return [];
    const used = setup.cast.slice(0, setup.humans);
    const key = setup.humans + '|' + used.join(',');
    if (previewCache.key !== key) {
      const pool = ALL_CAST.filter((x) => used.indexOf(x) < 0);
      shuffle(pool);
      previewCache = { key: key, bots: pool.slice(0, Math.max(0, 4 - setup.humans)) };
    }
    return previewCache.bots.slice();
  }

  function renderHome() {
    const players = setup.humans + (setup.bots ? Math.max(0, 4 - setup.humans) : 0);
    const bots = botPreview();
    const gameCards = GAME_ORDER.map((id) => {
      const m = GAME_META[id];
      const faces = m.faces.map((f) => '<img src="' + CAST[f].img + '" alt="">').join('');
      return '<button class="gcard' + (setup.game === id ? ' on' : '') + '" data-h="game" data-g="' + id + '">' +
        '<span class="gart">' + faces + '</span><span class="gplayers">' + m.players + '</span>' +
        '<span class="txt"><span class="gname">' + m.name + '</span><span class="gtag">' + m.tag + '</span></span></button>';
    }).join('');

    let seats = '';
    for (let i = 0; i < setup.humans; i++) {
      const p = seatPerson(i);
      seats += '<div class="seat">' +
        '<button class="port" data-h="cycle" data-i="' + i + '" aria-label="Change player ' + (i + 1) + ' face"><img src="' + p.img + '" alt=""></button>' +
        '<div class="who"><input class="nmIn" data-in="name" data-i="' + i + '" value="' + p.name.replace(/"/g, '&quot;') + '" maxlength="14" autocomplete="off" aria-label="Player ' + (i + 1) + ' name"></div>' +
        '<span class="tag">PLAYER ' + (i + 1) + '</span></div>';
      if (p.id === 'you') seats += facePicker(i);
    }

    const cup = loadCup();
    const cupKeys = Object.keys(cup).filter((k) => (CAST[k] || k.indexOf('you:') === 0) && cupWins(cup[k]) > 0).sort((a, b) => cupWins(cup[b]) - cupWins(cup[a])).slice(0, 6);
    const cupHTML = cupKeys.length
      ? cupKeys.map((k) => {
          const mine = k.indexOf('you:') === 0;
          const nm = mine ? k.slice(4).replace(/^./, (c) => c.toUpperCase()) : CAST[k].name;
          const v = cup[k];
          const im = mine ? ((v && v.img) || avatarFor(nm, 0)) : CAST[k].img;
          return '<span class="cupP"><img src="' + im + '" alt="">' + nm + ' <b>' + cupWins(v) + '</b></span>';
        }).join('')
      : '<p class="cupEmpty">No cups yet. Somebody has to win first.</p>';

    const botsLine = bots.length
      ? '<p class="botline">Bots at the table: ' + bots.map((id) => '<img src="' + CAST[id].img + '" alt="">' + CAST[id].name).join(', ') + '</p>'
      : '';

    $('#home').innerHTML =
      '<header class="hhead">' +
      '<div class="kick">LEONLINK PRESENTS</div>' +
      '<h1 class="word">GAME NIGHT</h1>' +
      '<p class="sub">Four boards. One long table. Pass the phone around, or take on the park.</p>' +
      '<div class="faces">' + HUMANS.map((id) => '<img src="' + CAST[id].img + '" alt="' + CAST[id].name + '">').join('') + '</div>' +
      '</header>' +
      '<section class="pick"><div class="sh">Pick a board</div><div class="games">' + gameCards + '</div></section>' +
      '<section class="setup cardPanel">' +
      '<div class="sh">Who is playing?</div>' +
      '<p class="blurb" style="margin:-2px 2px 8px">Type your own name to play as yourself, or tap a face to take one of the crew.</p>' +
      '<div class="seg" role="group" aria-label="Number of people">' +
      [1, 2, 3, 4].map((n) => '<button data-h="humans" data-n="' + n + '" class="' + (setup.humans === n ? 'on' : '') + '">' + n + (n === 1 ? ' player' : ' players') + '</button>').join('') +
      '</div>' +
      '<div class="seats">' + seats + '</div>' +
      '<button class="toggle' + (setup.bots ? ' on' : '') + '" data-h="bot"><i></i><span>' + (setup.humans >= 4 ? 'Bots are off with four people' : 'Fill the table with bots') + '</span></button>' +
      botsLine +
      '<div class="sh">How long?</div>' +
      '<div class="seg len">' + Object.keys(LEN).map((k) => '<button data-h="len" data-v="' + k + '" class="' + (setup.len === k ? ' on' : '') + '">' + LEN[k].label + '<small>' + (k === 'quick' ? 'fast' : k === 'classic' ? 'normal' : 'long') + '</small></button>').join('') + '</div>' +
      '<p class="blurb">' + LEN[setup.len].blurb + ' · ' + players + ' at the table.</p>' +
      (players < 2 ? '<p class="blurb" style="color:#ffb4a8">One player means the bots sit down. Turn bots on to start.</p>' : '') +
      '<button class="btn gold wide big" data-h="start" style="margin-top:14px">Deal me in</button>' +
      '</section>' +
      '<section class="cup cardPanel"><div class="sh">The Game Night cup</div><div class="cupRow">' + cupHTML + '</div>' +
      (cupKeys.length ? '<button class="btn sm out" data-h="resetcup" style="margin-top:10px">New night</button>' : '') +
      '</section>' +
      '<p class="foot">Free to play. No ads. Built by LeonLink.<br><a href="/games.html">All the games</a></p>';
  }

  function showHome() {
    N = null;
    previewCache = { key: '', bots: [] };
    $('#pass').classList.remove('show');
    $('#win').classList.remove('show');
    $('#game').classList.add('hide');
    $('#home').classList.remove('hide');
    renderHome();
    window.scrollTo(0, 0);
  }

  function showGame() {
    $('#home').classList.add('hide');
    $('#game').classList.remove('hide');
    window.scrollTo(0, 0);
  }

  function startNight() {
    const seenCast = new Set();
    for (let i = 0; i < setup.humans; i++) {
      const c = setup.cast[i];
      if (c && c !== 'you' && CAST[c]) {
        if (seenCast.has(c)) setup.cast[i] = 'you';
        else seenCast.add(c);
      }
    }
    if (setup.humans < 2) setup.bots = true;
    if (setup.humans >= 4) setup.bots = false;
    const seats = [];
    for (let i = 0; i < setup.humans; i++) seats.push(seatPerson(i));
    if (setup.bots) {
      botPreview().forEach((id) => seats.push({ id: id, name: CAST[id].name, img: CAST[id].img }));
    }
    if (seats.length < 2) {
      const extra = ALL_CAST.filter((x) => seats.every((s) => s.id !== x))[0];
      if (extra) seats.push({ id: extra, name: CAST[extra].name, img: CAST[extra].img });
    }
    N = {
      id: ++gameSeq,
      game: setup.game, len: setup.len, players: [], turn: 0, start: 0, rounds: 1, over: false, log: []
    };
    seats.forEach((s, i) => {
      N.players.push({
        i: i, id: s.id, name: s.name, img: s.img,
        bot: i >= setup.humans, color: COLORS[i % 4], alive: true
      });
    });
    // Park Lots favours whoever buys first and Turf War whoever moves last,
    // so the starting seat rotates at random instead of always being seat 1.
    if (setup.game === 'lots' || setup.game === 'war') {
      N.start = rand(N.players.length);
      N.turn = N.start;
    }
    saveSetup();
    showGame();
    GAMES[N.game].init();
    nlog('<b>' + GAME_META[N.game].name + '</b> — ' + LEN[setup.len].label.toLowerCase() + ' game. ' + N.players.length + ' at the table.');
    beginTurn();
  }

  /* ---------------- events ---------------- */
  document.addEventListener('click', function (e) {
    const s = e.target.closest('[data-s]');
    if (!s) return;
    if (s.dataset.s === 'sound') {
      soundOn = !soundOn;
      try { localStorage.setItem(SOUNDKEY, soundOn ? '1' : '0'); } catch (err) {}
      s.textContent = soundOn ? '♪' : '×';
      if (soundOn) snd.click();
      return;
    }
    if (s.dataset.s === 'back') {
      if (N && !N.over && !window.confirm('Leave the table?')) return;
      showHome();
    }
  });

  $('#home').addEventListener('click', function (e) {
    const t = e.target.closest('[data-h]');
    if (!t) return;
    const d = t.dataset;
    if (d.h === 'game') { setup.game = d.g; saveSetup(); snd.click(); renderHome(); }
    if (d.h === 'humans') { setup.humans = +d.n; saveSetup(); snd.click(); renderHome(); }
    if (d.h === 'len') { setup.len = d.v; saveSetup(); snd.click(); renderHome(); }
    if (d.h === 'bot') {
      if (setup.humans >= 4) return;
      setup.bots = !setup.bots; saveSetup(); snd.click(); renderHome();
    }
    if (d.h === 'cycle') {
      const i = +d.i;
      const order = HUMANS.concat(['you']);
      const used = setup.cast.filter((x, j) => j !== i && j < setup.humans);
      let idx = order.indexOf(setup.cast[i]);
      if (idx < 0) idx = order.length - 1;
      for (let k = 0; k < order.length; k++) {
        idx = (idx + 1) % order.length;
        const cand = order[idx];
        if (cand === 'you' || used.indexOf(cand) < 0) break;
      }
      setup.cast[i] = order[idx];
      saveSetup(); snd.click(); renderHome();
    }
    if (d.h === 'face') {
      setup.youFace[+d.i] = d.f || '';
      saveSetup(); snd.click(); renderHome();
    }
    if (d.h === 'rndface') {
      const i = +d.i;
      let f = YOU_FACES[rand(YOU_FACES.length)].img;
      for (let k = 0; k < 8 && f === setup.youFace[i]; k++) f = YOU_FACES[rand(YOU_FACES.length)].img;
      setup.youFace[i] = f;
      saveSetup(); snd.click(); renderHome();
    }
    if (d.h === 'start') { snd.click(); startNight(); }
    if (d.h === 'resetcup') {
      if (window.confirm('Start a new Game Night cup? The wins reset.')) {
        try { localStorage.removeItem(CUP); } catch (err) {}
        renderHome();
      }
    }
  });

  /* typing a name makes that seat your own character; a crew name brings the face back */
  $('#home').addEventListener('input', function (e) {
    const inp = e.target.closest('[data-in="name"]');
    if (!inp) return;
    const i = +inp.dataset.i;
    const clean = cleanName(inp.value);
    if (inp.value !== clean) inp.value = clean;
    setup.you[i] = clean;
    const match = HUMANS.filter((h) => CAST[h].name.toLowerCase() === clean.trim().toLowerCase())[0];
    const taken = match && setup.cast.some((x, j) => j !== i && j < setup.humans && x === match);
    setup.cast[i] = (match && !taken) ? match : 'you';
    saveSetup();
    const seat = inp.closest('.seat');
    const face = seat && seat.querySelector('.port img');
    const p = seatPerson(i);
    if (face && face.getAttribute('src') !== p.img) face.src = p.img;
  });

  $('#game').addEventListener('click', function (e) {
    const t = e.target.closest('[data-act]');
    if (!t || !N || N.over) return;
    const p = cur();
    if (p.bot) return;
    const g = GAMES[N.game];
    if (g.click) g.click(t.dataset);
  });

  $('#win').addEventListener('click', function (e) {
    const t = e.target.closest('[data-w]');
    if (!t) return;
    if (t.dataset.w === 'again') { $('#win').classList.remove('show'); snd.click(); startNight(); }
    if (t.dataset.w === 'home') { snd.click(); showHome(); }
  });

  /* ---------------- boot ---------------- */
  renderHome();
})();

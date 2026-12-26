/* Got Finny'd — story flow, dialogue, overlays, sound, save state. */
(function(){
  'use strict';
  var GF = window.GF = window.GF || {};
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var SAVE_KEY = 'gotFinnyed_save_v1', SOUND_KEY = 'gotFinnyed_sound';
  var LAST_CH = 9;

  var $ = function(id){ return document.getElementById(id); };
  var state = { completed: [], sound: true, runId: 0, current: 0, active: false, casino: null };
  var titleScreen = $('titleScreen'), gameScreen = $('gameScreen'), endingScreen = $('endingScreen');
  var titleActions = $('titleActions'), chapterStrip = $('chapterStrip');
  var scene = $('scene'), layer = $('layer'), dialogue = $('dialogue'), dlgBox = $('dlgBox'), dlgPortrait = $('dlgPortrait');
  var dlgWho = $('dlgWho'), dlgRole = $('dlgRole'), dlgText = $('dlgText'), dlgChoices = $('dlgChoices'), dlgNext = $('dlgNext'), dlgHint = $('dlgHint');
  var btnLedger = $('btnLedger'), btnSound = $('btnSound'), btnExit = $('btnExit'), sndIcon = $('sndIcon'), ledgerCount = $('ledgerCount');
  var hudChNum = $('hudChNum'), hudChName = $('hudChName'), hudDay = $('hudDay'), hudOpen = $('hudOpen'), hudOpenCount = $('hudOpenCount');
  var CHAPTERS = [];
  GF.overlayOpen = false;

  /* ---------- save ---------- */
  function loadState(){
    var migrated = false;
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      if (raw && Array.isArray(raw.completed)){
        if (raw.v === 1){
          /* v1 saves used the old six-chapter numbering; move each old chapter to its new slot. */
          var map = { 1: 2, 2: 3, 3: 5, 4: 6, 5: 8, 6: 9 };
          state.completed = raw.completed.filter(function(n){ return map[n]; }).map(function(n){ return map[n]; });
          migrated = true;
        } else {
          state.completed = raw.completed.filter(function(n){ return typeof n === 'number' && n >= 1 && n <= LAST_CH; });
        }
      }
      if (raw && raw.casino && typeof raw.casino === 'object') state.casino = raw.casino;
    } catch (e){}
    try { if (localStorage.getItem(SOUND_KEY) === '0') state.sound = false; } catch (e){}
    if (migrated) save();
  }
  function save(){
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 2, completed: state.completed, casino: state.casino })); } catch (e){}
  }
  function isDone(n){ return state.completed.indexOf(n) > -1; }
  function unlockedCap(){
    var cap = 1;
    while (cap < LAST_CH && isDone(cap)) cap++;
    return cap;
  }
  function isUnlocked(n){ return n <= unlockedCap() || isDone(n); }
  function nextChapter(){
    for (var n = 1; n <= LAST_CH; n++) if (!isDone(n)) return n;
    return 0;
  }
  function allChaptersDone(){
    for (var n = 1; n <= LAST_CH; n++) if (!isDone(n)) return false;
    return true;
  }
  function markComplete(n){
    if (!isDone(n)){ state.completed.push(n); state.completed.sort(function(a, b){ return a - b; }); save(); }
  }
  function clearProgress(){
    state.completed = []; state.casino = null; save(); updateHud(); renderTitle();
  }

  /* ---------- ledger ---------- */
  function ledgerEntries(){
    var all = allChaptersDone(), arr = [];
    if (isDone(1)) arr.push({ icon: 'mower', title: 'Leon — The Snapper mower', desc: all ? 'Returned tuned up, fresh blade and a full tank.' : 'Borrowed to mow Aunt Ruby\'s yard. All summer, he said.', st: all ? 'SETTLED' : 'OPEN', cls: all ? 'returned' : 'open' });
    if (isDone(2)) arr.push({ icon: 'cash', title: 'Aunt Ruby — $10', desc: all ? 'Repaid $12: the ten plus $2 interest.' : 'Borrowed from the bingo jar. IOU written on a napkin.', st: all ? 'SETTLED' : 'OPEN', cls: all ? 'returned' : 'open' });
    if (isDone(3)) arr.push({ icon: 'bike', title: 'Ranger Peg — The Buzzard', desc: all ? 'Returned washed, greased, and wearing a new bell.' : 'Borrowed for one day. Still one day. Always one day.', st: all ? 'SETTLED' : 'OPEN', cls: all ? 'returned' : 'open' });
    if (isDone(4)) arr.push({ icon: 'jar', title: 'Curtis Lowe — the tip jar', desc: all ? 'Returned full, plus a $5 tip for the band.' : 'Borrowed after one song. One day, he said.', st: all ? 'SETTLED' : 'OPEN', cls: all ? 'returned' : 'open' });
    if (isDone(5)) arr.push({ icon: 'truck', title: 'Big Earl — Pickup truck', desc: all ? 'Home with a full tank and the scratch buffed out.' : (isDone(8) ? 'Back after one week. One question-mark scratch remains.' : 'Borrowed for one day to haul a load. And a professor. And a bike.'), st: (all || isDone(8)) ? 'RETURNED' : 'OPEN', cls: (all || isDone(8)) ? 'returned' : 'open' });
    if (isDone(6)) arr.push({ icon: 'tri', title: 'Professor June — Trilobite', desc: all ? 'Returned mounted, labeled, and wearing a bow.' : 'The fancy one. Borrowed for one day. Kept a little longer.', st: all ? 'SETTLED' : 'OPEN', cls: all ? 'returned' : 'open' });
    if (isDone(7)){
      var c = state.casino || {}, bank = typeof c.bankroll === 'number' ? c.bankroll : 0, res = c.result || 'lost';
      if (res === 'lost'){
        arr.push({ icon: 'slot', title: 'The Silver Spur — June\'s sixty', desc: all ? 'Took a beating at the slots. Worked every dime back before supper.' : (bank <= 0 ? 'Blew all sixty at the Silver Spur.' : 'Walked in with $60. Walked out with $' + bank + '.'), st: all ? 'WORKED OFF' : (bank <= 0 ? 'BLOWN' : 'DOWN $' + (60 - bank)), cls: all ? 'returned' : 'open' });
      } else {
        arr.push({ icon: 'slot', title: 'The Silver Spur — June\'s sixty', desc: res === 'even' ? 'Walked in with $60. Walked out with $60. A first.' : 'Walked in with $60. Walked out with $' + bank + '.', st: res === 'even' ? 'BROKE EVEN' : 'CASHED OUT', cls: 'returned' });
      }
    }
    if (isDone(8)) arr.push({ icon: 'badge', title: 'Officer Opal — 3.2 miles of patience', desc: all ? 'Apology pie and $20 for the county’s time. Case closed.' : 'One chase, no charges, one very late truck.', st: all ? 'SETTLED' : 'OPEN', cls: all ? 'returned' : 'open' });
    return arr;
  }
  function openCount(){ return ledgerEntries().filter(function(e){ return e.cls === 'open'; }).length; }
  function updateHud(ch){
    if (ch){ hudChNum.textContent = 'CHAPTER ' + ch.n + '/' + LAST_CH; hudChName.textContent = ch.name; hudDay.textContent = ch.day; }
    var n = openCount();
    hudOpenCount.textContent = n;
    ledgerCount.textContent = n;
    hudOpen.classList.toggle('zero', n === 0);
  }

  /* ---------- sound ---------- */
  var actx = null;
  function getCtx(){
    if (!state.sound) return null;
    if (!actx){
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); } catch (e){ return null; }
    }
    if (actx.state === 'suspended'){ try { actx.resume(); } catch (e){} }
    return actx;
  }
  function tone(c, type, f0, f1, start, dur, vol){
    var o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), start);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(c.destination);
    o.start(start); o.stop(start + dur + 0.03);
  }
  function noise(c, start, dur, vol, freq){
    var len = Math.max(1, Math.floor(c.sampleRate * dur)), buf = c.createBuffer(1, len, c.sampleRate), data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = 1.1; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(start); src.stop(start + dur + 0.02);
  }
  function whockaAt(c, t){
    tone(c, 'triangle', 235, 150, t, 0.11, 0.13);
    tone(c, 'sawtooth', 150, 92, t + 0.065, 0.12, 0.06);
    noise(c, t + 0.085, 0.075, 0.1, 900);
  }
  var audio = {
    blip: function(f){ var c = getCtx(); if (!c) return; tone(c, 'triangle', f || 420, (f || 420) * 1.12, c.currentTime, 0.07, 0.055); },
    step: function(){ var c = getCtx(); if (!c) return; tone(c, 'sine', 190, 150, c.currentTime, 0.055, 0.055); },
    creak: function(){ var c = getCtx(); if (!c) return; tone(c, 'sawtooth', 250, 90, c.currentTime, 0.2, 0.06); },
    good: function(){ var c = getCtx(); if (!c) return; var t = c.currentTime; tone(c, 'triangle', 523.25, 523.25, t, 0.1, 0.07); tone(c, 'triangle', 659.25, 659.25, t + 0.09, 0.11, 0.07); tone(c, 'triangle', 783.99, 783.99, t + 0.18, 0.18, 0.075); },
    bad: function(){ var c = getCtx(); if (!c) return; var t = c.currentTime; tone(c, 'sawtooth', 220, 170, t, 0.14, 0.055); tone(c, 'sawtooth', 170, 105, t + 0.13, 0.2, 0.055); },
    hit: function(){ var c = getCtx(); if (!c) return; var t = c.currentTime; noise(c, t, 0.2, 0.2, 190); tone(c, 'sawtooth', 130, 42, t, 0.22, 0.12); },
    swish: function(){ var c = getCtx(); if (!c) return; var t = c.currentTime; noise(c, t, 0.19, 0.09, 1900); tone(c, 'triangle', 660, 990, t + 0.03, 0.12, 0.045); },
    whocka: function(){ var c = getCtx(); if (!c) return; var t = c.currentTime + 0.04; for (var i = 0; i < 3; i++) whockaAt(c, t + i * 0.36); }
  };
  GF.audio = audio;

  function updateSoundButton(){
    sndIcon.setAttribute('href', state.sound ? '#i-vol' : '#i-mute');
    btnSound.setAttribute('aria-pressed', state.sound ? 'true' : 'false');
    btnSound.setAttribute('aria-label', state.sound ? 'Turn sound off' : 'Turn sound on');
  }
  btnSound.addEventListener('click', function(){
    state.sound = !state.sound;
    try { localStorage.setItem(SOUND_KEY, state.sound ? '1' : '0'); } catch (e){}
    updateSoundButton();
    if (state.sound) audio.good();
  });

  /* ---------- screens ---------- */
  function showScreen(name){
    titleScreen.classList.toggle('show', name === 'title');
    gameScreen.classList.toggle('show', name === 'game');
    endingScreen.classList.toggle('show', name === 'ending');
    document.body.dataset.screen = name;
    btnLedger.hidden = name !== 'game';
    btnExit.hidden = name === 'title';
    if (name !== 'game'){ dialogue.classList.remove('show'); dialogue.setAttribute('aria-hidden', 'true'); }
  }

  /* ---------- title ---------- */
  function renderTitle(){
    var next = nextChapter(), allDone = allChaptersDone(), hasProgress = state.completed.length > 0;
    var html = '';
    if (allDone){
      html += '<button class="btn gold" id="tPrimary" type="button">SEE HOW IT ENDED <span aria-hidden="true">→</span></button>';
      html += '<button class="btn ghost" id="tAgain" type="button">PLAY AGAIN</button>';
    } else if (hasProgress && next){
      html += '<button class="btn gold" id="tPrimary" type="button">CONTINUE · CHAPTER ' + next + ' <span aria-hidden="true">→</span></button>';
      html += '<button class="btn ghost" id="tStart" type="button">START OVER</button>';
    } else {
      html += '<button class="btn gold" id="tPrimary" type="button">START THE HUSTLE <span aria-hidden="true">→</span></button>';
    }
    html += '<button class="btn ghost" id="tHow" type="button">HOW TO PLAY</button>';
    titleActions.innerHTML = html;

    $('tHow').addEventListener('click', openHowTo);
    if (allDone){
      $('tPrimary').addEventListener('click', function(){ showEnding(); });
      $('tAgain').addEventListener('click', function(){
        if (!window.confirm('Start the whole hustle over from Chapter 1?')) return;
        clearProgress(); playChapter(1);
      });
    } else if (hasProgress && next){
      $('tPrimary').addEventListener('click', function(){ playChapter(next); });
      $('tStart').addEventListener('click', function(){
        if (!window.confirm('Start over from Chapter 1? Cleared chapters and the ledger will reset.')) return;
        clearProgress(); playChapter(1);
      });
    } else {
      $('tPrimary').addEventListener('click', function(){ playChapter(1); });
    }

    var cap = unlockedCap(), strip = '';
    for (var n = 1; n <= LAST_CH; n++){
      var ch = CHAPTERS[n - 1], done = isDone(n), unlocked = isUnlocked(n), isNext = !done && n === next && unlocked;
      var cls = 'ch-chip' + (done ? ' done' : '') + (isNext ? ' next' : '') + (unlocked ? '' : ' locked');
      var st = done ? GF.icon('check') + 'CLEARED' : (unlocked ? (isNext ? 'PLAY' : 'REPLAY') : GF.icon('lock') + 'LOCKED');
      strip += '<button class="' + cls + '" type="button" data-ch="' + n + '"' + (unlocked ? '' : ' disabled') + ' aria-label="Chapter ' + n + ': ' + ch.name + (done ? ' (cleared)' : (unlocked ? '' : ' (locked)')) + '">' +
        '<span class="num">CH. ' + n + '</span><span class="nm">' + ch.short + '</span><span class="st">' + st + '</span></button>';
    }
    chapterStrip.innerHTML = strip;
  }
  chapterStrip.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('.ch-chip') : null;
    if (!b || b.disabled) return;
    var n = parseInt(b.getAttribute('data-ch'), 10);
    if (n) playChapter(n);
  });

  /* ---------- dialogue ---------- */
  function say(who, text, choices){
    return new Promise(function(resolve){
      var sp = GF.speakers[who] || GF.speakers.finny;
      var ac = new AbortController(), sig = ac.signal;
      var typing = true, finished = false, timer = null, idx = 0, full = text;
      dlgPortrait.innerHTML = GF.bust(who);
      dlgPortrait.style.background = sp.bg;
      dlgWho.textContent = sp.name;
      dlgRole.textContent = sp.role;
      dlgText.textContent = '';
      dlgText.classList.remove('done');
      dlgChoices.innerHTML = '';
      dialogue.classList.remove('choices-open');
      dlgNext.classList.remove('ready');
      dlgHint.textContent = 'Click or press Space';
      dialogue.classList.add('show');
      dialogue.setAttribute('aria-hidden', 'false');

      function finish(choiceIndex){
        if (finished) return;
        finished = true;
        clearInterval(timer);
        ac.abort();
        dialogue.classList.remove('show', 'choices-open');
        dialogue.setAttribute('aria-hidden', 'true');
        dlgNext.classList.remove('ready');
        dlgChoices.innerHTML = '';
        resolve(choiceIndex);
      }
      function showFooter(){
        if (choices && choices.length){
          dialogue.classList.add('choices-open');
          dlgChoices.innerHTML = '';
          choices.forEach(function(c, i){
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'choice-btn' + (c.finny ? ' finny-choice' : '');
            b.innerHTML = '<span class="k">' + (i + 1) + '</span><span>' + c.label + '</span>';
            b.addEventListener('click', function(ev){ ev.stopPropagation(); finish(i); }, { signal: sig });
            dlgChoices.appendChild(b);
          });
        } else {
          dlgNext.classList.add('ready');
          dlgHint.textContent = 'Click or press Space';
        }
      }
      function completeTyping(){
        clearInterval(timer); typing = false;
        dlgText.textContent = full; dlgText.classList.add('done');
        showFooter();
      }
      function advance(){
        if (finished) return;
        if (typing){ completeTyping(); return; }
        if (choices && choices.length) return;
        finish();
      }
      if (reduceMotion){
        dlgText.textContent = full; typing = false; dlgText.classList.add('done'); showFooter();
      } else {
        timer = setInterval(function(){
          idx++;
          dlgText.textContent = full.slice(0, idx);
          if (idx >= full.length){ clearInterval(timer); typing = false; dlgText.classList.add('done'); showFooter(); }
        }, choices ? 23 : 17);
      }
      dlgBox.addEventListener('click', function(e){
        if (e.target.closest && e.target.closest('.choice-btn')) return;
        advance();
      }, { signal: sig });
      dlgNext.addEventListener('click', function(e){ e.stopPropagation(); advance(); }, { signal: sig });
      window.addEventListener('keydown', function(e){
        if (finished || GF.overlayOpen) return;
        if (document.querySelector('#layer .ov.show')) return;
        if (e.code === 'Space' || e.code === 'Enter' || e.key === ' '){
          if (e.repeat) return;
          if (typing){ e.preventDefault(); completeTyping(); return; }
          if (choices && choices.length) return;
          e.preventDefault();
          finish();
        } else if (choices && choices.length && !typing && /^[1-3]$/.test(e.key)){
          var b = dlgChoices.querySelectorAll('.choice-btn')[parseInt(e.key, 10) - 1];
          if (b){ e.preventDefault(); b.click(); }
        }
      }, { signal: sig });
    });
  }

  /* ---------- chapter card ---------- */
  function chapterCard(ch){
    return new Promise(function(resolve){
      var ac = new AbortController(), done = false;
      layer.innerHTML = '<div class="ov show" id="chapterCard"><div class="ccard" role="dialog" aria-label="Chapter ' + ch.n + ': ' + ch.name + '">' +
        '<div class="cc-kicker">' + ch.kicker + '</div>' +
        '<div class="cc-num">' + String(ch.n).padStart(2, '0') + '</div>' +
        '<h2 class="cc-title">' + ch.name + '</h2>' +
        '<p class="cc-loc">' + ch.cardLine + '</p>' +
        '<div class="cc-meta"><span>' + ch.location + '</span><span>' + ch.day + ' OF 9</span></div>' +
        '<div class="cc-tap">Tap to begin</div>' +
      '</div></div>';
      var timer = setTimeout(finish, reduceMotion ? 800 : 1900);
      function finish(){
        if (done) return;
        done = true; clearTimeout(timer); ac.abort(); layer.innerHTML = '';
        resolve();
      }
      $('chapterCard').addEventListener('click', finish, { signal: ac.signal });
      window.addEventListener('keydown', function(e){
        if (e.repeat) return;
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape'){ e.preventDefault(); finish(); }
      }, { signal: ac.signal });
    });
  }

  /* ---------- "Ahh, I just got Finny'ed!" reveal ---------- */
  function finnyedReveal(ch, extra){
    return new Promise(function(resolve){
      var ac = new AbortController(), done = false;
      var markId = (extra && extra.mark) || ch.mark;
      var sp = GF.speakers[markId] || GF.speakers.finny;
      var revealSub = (extra && extra.revealSub) || ch.revealSub;
      layer.innerHTML = '<div class="ov show" id="finnyedOv"><div class="fy-card" role="dialog" aria-modal="true" aria-label="Got Finny\'d reveal">' +
        '<div class="fy-left">' +
          '<div class="fy-stamp">GOT FINNY\'D!</div>' +
          '<div class="fy-mark"><div class="fy-av">' + GF.bust(markId) + '</div><div><b>' + sp.name + '</b><small>' + sp.role + '</small></div></div>' +
          '<p class="fy-quote">“Ahh, I just got <span>Finny\'ed!</span>”</p>' +
          '<p class="fy-sub">' + revealSub + '</p>' +
          '<div class="fy-actions">' +
            '<button class="btn gold" id="fyNext" type="button">' + (ch.n === LAST_CH ? 'SEE THE FINAL LEDGER <span aria-hidden="true">→</span>' : 'WHAT HAPPENS NEXT? <span aria-hidden="true">→</span>') + '</button>' +
            '<button class="fy-again" id="fyAgain" type="button">WHOCKA AGAIN</button>' +
          '</div>' +
        '</div>' +
        '<div class="fy-right">' +
          '<div class="fy-bubble" id="fyBubble" aria-hidden="true"><span class="wc">whocka</span> <span class="wc">whocka</span> <span class="wc">whocka</span></div>' +
          '<div class="fy-head-wrap">' + GF.finnyHead() + '</div>' +
          '<div class="fy-whocka-label">“whocka whocka whocka”</div>' +
        '</div>' +
      '</div></div>';

      var bubble = $('fyBubble');
      audio.whocka();
      if (!reduceMotion){
        // retrigger the word pop as the overlay enters
        [].slice.call(bubble.querySelectorAll('.wc')).forEach(function(w){
          w.style.animation = 'none'; void w.offsetWidth; w.style.animation = '';
        });
      }
      $('fyAgain').addEventListener('click', function(){
        audio.whocka();
        [].slice.call(bubble.querySelectorAll('.wc')).forEach(function(w){
          w.style.animation = 'none'; void w.offsetWidth; w.style.animation = '';
        });
      }, { signal: ac.signal });
      function finish(){
        if (done) return;
        done = true; ac.abort(); layer.innerHTML = ''; resolve();
      }
      $('fyNext').addEventListener('click', finish, { signal: ac.signal });
      $('fyNext').focus({ preventScroll: true });
    });
  }

  /* ---------- chapter complete ---------- */
  function completeOverlay(ch, info){
    return new Promise(function(resolve){
      var ac = new AbortController(), done = false;
      var next = nextChapter();
      var actions = '', primaryId = '';
      if (ch.n === LAST_CH){
        actions = '<button class="btn gold" id="doneNext" type="button">SEE HOW IT ENDED <span aria-hidden="true">→</span></button><button class="btn ghost" id="doneTitle" type="button">BACK TO TITLE</button>';
      } else if (next){
        actions = '<button class="btn gold" id="doneNext" type="button">NEXT · CHAPTER ' + next + ': ' + CHAPTERS[next - 1].short + ' <span aria-hidden="true">→</span></button><button class="btn ghost" id="doneTitle" type="button">BACK TO TITLE</button>';
      } else {
        actions = '<button class="btn gold" id="doneTitle" type="button">BACK TO TITLE</button>';
      }
      layer.innerHTML = '<div class="ov show" id="doneOv"><div class="done-card" role="dialog" aria-modal="true" aria-label="Chapter ' + ch.n + ' cleared">' +
        '<div class="tick">' + GF.icon('check') + '</div>' +
        '<h2>CHAPTER CLEARED</h2>' +
        '<p>' + info.line + '</p>' +
        '<div class="done-ledger"><small>ADDED TO FINNY\'S LEDGER</small><b>' + info.entry + '</b><span>' + info.note + '</span></div>' +
        '<div class="done-actions">' + actions + '</div>' +
      '</div></div>';
      function finish(result){
        if (done) return;
        done = true; ac.abort(); layer.innerHTML = ''; resolve(result);
      }
      $('doneNext').addEventListener('click', function(){
        finish(ch.n === LAST_CH ? { action: 'ending' } : { action: 'next', next: next });
      }, { signal: ac.signal });
      $('doneTitle').addEventListener('click', function(){ finish({ action: 'title' }); }, { signal: ac.signal });
      $('doneNext').focus({ preventScroll: true });
    });
  }

  /* ---------- ledger + how-to sheets ---------- */
  function closeSheet(){
    GF.overlayOpen = false;
    layer.innerHTML = '';
  }
  function openLedger(){
    if (layer.querySelector('.ov.show')) return;
    var entries = ledgerEntries(), open = entries.filter(function(e){ return e.cls === 'open'; }).length;
    var list = entries.length
      ? '<ul class="ledger-list">' + entries.map(function(e){
          return '<li class="ledger-item ' + e.cls + '"><span class="li-ico">' + GF.icon(e.icon) + '</span><div class="li-main"><b>' + e.title + '</b><span>' + e.desc + '</span></div><span class="li-state">' + e.st + '</span></li>';
        }).join('') + '</ul>'
      : '<div class="ledger-empty">Nothing borrowed yet. Give it ten minutes.</div>';
    var sub = !entries.length ? 'Brand-new notebook. Smells like possibility.' : (open ? open + ' still open. Finny says he is good for it.' : 'Nothing open. Do not get used to it.');
    layer.innerHTML = '<div class="ov show" id="ledgerOv"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="ledgerTitle">' +
      '<button class="sheet-close" id="ledgerClose" type="button" aria-label="Close ledger">×</button>' +
      '<h2 id="ledgerTitle">FINNY\'S LEDGER</h2><p class="sheet-sub">' + sub + '</p>' + list +
      '<p class="ledger-note">“One day” is a flexible unit of time.</p>' +
      '<div class="sheet-actions"><button class="btn small ghost" id="ledgerHow" type="button">HOW TO PLAY</button><button class="btn small gold" id="ledgerOk" type="button">CLOSE</button></div>' +
    '</div></div>';
    GF.overlayOpen = true;
    $('ledgerClose').addEventListener('click', closeSheet);
    $('ledgerOk').addEventListener('click', closeSheet);
    $('ledgerHow').addEventListener('click', function(){ openHowTo(); });
    $('ledgerOv').addEventListener('click', function(e){ if (e.target.id === 'ledgerOv') closeSheet(); });
    document.addEventListener('keydown', function esc(e){ if (e.key === 'Escape'){ document.removeEventListener('keydown', esc); closeSheet(); } });
    $('ledgerOk').focus({ preventScroll: true });
  }
  function openHowTo(){
    layer.innerHTML = '<div class="ov show" id="howtoOv"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="howtoTitle">' +
      '<button class="sheet-close" id="howtoClose" type="button" aria-label="Close how to play">×</button>' +
      '<h2 id="howtoTitle">HOW TO PLAY</h2><p class="sheet-sub">Nine short chapters. Eight challenges and one make-it-right finale. One animated head.</p>' +
      '<div class="howto-body">' +
        '<p><b>Every chapter:</b> read the setup, pick Finny\'s line, then beat the challenge. The game saves after each chapter.</p>' +
        '<ul>' +
          '<li><b>Pump It Up (Leon\'s Garage):</b> Hold SPACE, Enter, or the PUMP button to add air. Let go in the green. Three tires, three patches.</li>' +
          '<li><b>Hide &amp; Go Borrow:</b> TIPTOE (Space, Enter, or tap) while Aunt Ruby counts. Freeze when she peeks.</li>' +
          '<li><b>Free Throw Frenzy:</b> SHOOT when the moving marker is in the green zone. Make 5 of 9 buckets.</li>' +
          '<li><b>Curtis Lowe\'s Blues:</b> Strum the four strings with D F J K, or tap a lane or pad, when a note reaches the gold line. Hit 14 notes to fill the tip jar.</li>' +
          '<li><b>Arm &amp; Hammered:</b> Alternate the two HEAVE buttons (or A / D). First to two pins takes the match.</li>' +
          '<li><b>Bone to Pick:</b> Dig squares. The number is how many squares away the closest buried fossil is. Corners count.</li>' +
          '<li><b>Lucky Sevens:</b> Spin the slot machine with June\'s $60. Every spin costs $10. Spin again or cash out. It is pretend money, but Finny\'s choices are real.</li>' +
          '<li><b>One Day, They Said:</b> Dodge traffic with the left and right buttons, A / D, the arrow keys, or a swipe. Keep your gap from Officer Opal above zero.</li>' +
          '<li><b>The Make-It-Right Supper:</b> Pick a gift from the tray, then tap who it belongs to. Eight for eight.</li>' +
        '</ul>' +
        '<p>Best with sound on. Works with touch, mouse, or keyboard. Nothing here is real money or real law — especially the slots.</p>' +
      '</div>' +
      '<div class="sheet-actions"><button class="btn small gold" id="howtoOk" type="button">GOT IT</button></div>' +
    '</div></div>';
    GF.overlayOpen = true;
    $('howtoClose').addEventListener('click', closeSheet);
    $('howtoOk').addEventListener('click', closeSheet);
    $('howtoOv').addEventListener('click', function(e){ if (e.target.id === 'howtoOv') closeSheet(); });
    document.addEventListener('keydown', function esc(e){ if (e.key === 'Escape'){ document.removeEventListener('keydown', esc); closeSheet(); } });
    $('howtoOk').focus({ preventScroll: true });
  }
  btnLedger.addEventListener('click', openLedger);
  btnExit.addEventListener('click', function(){
    var screen = document.body.dataset.screen;
    if (screen === 'ending'){ showTitle(); return; }
    if (screen === 'game'){
      if (layer.querySelector('#finnyedOv.show, #doneOv.show')) return;
      if (window.confirm('Leave this chapter? Progress in this chapter will be lost.')) location.reload();
    }
  });

  /* ---------- ending ---------- */
  function confettiHTML(){
    if (reduceMotion) return '';
    var colors = ['#e8a33d', '#ffd88e', '#a9c656', '#c33237', '#f3ead8'];
    var h = '<div class="confetti" aria-hidden="true">';
    for (var i = 0; i < 30; i++){
      var left = Math.round(Math.random() * 100), dur = (4.2 + Math.random() * 4.2).toFixed(2), delay = (-Math.random() * 7).toFixed(2), drift = Math.round((Math.random() - 0.5) * 220);
      h += '<i style="left:' + left + '%;background:' + colors[i % colors.length] + ';animation-duration:' + dur + 's;animation-delay:' + delay + 's;--drift:' + drift + 'px;width:' + (6 + Math.round(Math.random() * 5)) + 'px;height:' + (11 + Math.round(Math.random() * 8)) + 'px"></i>';
    }
    return h + '</div>';
  }
  function casinoEnding(){
    var c = state.casino || {}, bank = typeof c.bankroll === 'number' ? c.bankroll : 60, res = c.result || '';
    if (res === 'won') return { desc: 'Walked in with $60. Walked out with $' + bank + '.', st: 'CASHED OUT', sub: 'He beat the Silver Spur. Nobody can prove how.' };
    if (res === 'even') return { desc: 'Walked in with $60. Walked out with $60.', st: 'BROKE EVEN', sub: 'The Silver Spur broke even with Finny. A first.' };
    if (res === 'lost') return { desc: bank <= 0 ? 'Blew June\'s sixty at the slots. Worked it back before supper.' : 'Down $' + (60 - bank) + ' at the slots. Worked it back before supper.', st: 'WORKED OFF', sub: bank <= 0 ? 'He blew June\'s sixty at the slots. Then he dug it back up.' : 'He lost $' + (60 - bank) + ' at the slots. Then he dug it back up.' };
    return { desc: 'Never played. (Sure.)', st: 'UNTOUCHED', sub: '' };
  }
  function showEnding(){
    state.active = false; state.runId++; GF.overlayOpen = false;
    layer.innerHTML = ''; dialogue.classList.remove('show'); dialogue.setAttribute('aria-hidden', 'true');
    var cs = casinoEnding();
    endingScreen.innerHTML = confettiHTML() +
      '<div class="ending-wrap">' +
        '<div class="ending-kicker">THE LEDGER, BALANCED (MOSTLY)</div>' +
        '<h1 class="ending-title">KINDA MADE<br><em>IT RIGHT.</em></h1>' +
        '<p class="ending-sub">Finny borrowed from cousins, a ranger, a bluesman, a professor, the county, and one good boy named Mushroom. He gave it all back. He only kept one thing: everybody\'s patience. And one pie plate, for one day.</p>' +
        '<div class="ending-grid">' +
          '<div class="receipt">' +
            '<h2>FINNY\'S FINAL LEDGER</h2>' +
            '<p class="r-sub">Paid in full, more or less</p>' +
            '<div class="r-row"><div><b>Leon</b><small>The Snapper mower: tuned up, fresh blade, full tank</small></div><span>ONE DAY, FINALLY</span></div>' +
            '<div class="r-row"><div><b>Aunt Ruby</b><small>$12: the ten plus $2 interest</small></div><span>SQUARED UP</span></div>' +
            '<div class="r-row"><div><b>Ranger Peg</b><small>The Buzzard: washed, greased, new bell</small></div><span>RETURNED</span></div>' +
            '<div class="r-row"><div><b>Curtis Lowe</b><small>The tip jar: every dollar, plus $5 for the band</small></div><span>PAID IN FULL</span></div>' +
            '<div class="r-row"><div><b>Big Earl</b><small>Pickup: full tank, scratch buffed out</small></div><span>A WEEK LATE</span></div>' +
            '<div class="r-row"><div><b>Professor June</b><small>Trilobite: mounted, labeled, bow on top</small></div><span>MUSEUM READY</span></div>' +
            '<div class="r-row"><div><b>Officer Opal</b><small>Apology pie + $20 for county time</small></div><span>CASE CLOSED</span></div>' +
            '<div class="r-row"><div><b>The Silver Spur</b><small>June\'s sixty: ' + cs.desc + '</small></div><span>' + cs.st + '</span></div>' +
            '<div class="r-row"><div><b>Finny</b><small>Lesson learned</small></div><span>PROBABLY NOT</span></div>' +
            '<div class="r-total"><b>8 PEOPLE FINNY\'ED</b><span>one very full ledger</span></div>' +
            '<div class="paid-stamp">PAID (MOSTLY)</div>' +
          '</div>' +
          '<div class="ending-side">' +
            '<div class="ending-head-card">' + GF.finnyHead() + '<div class="e-bubble">“whocka whocka whocka”</div></div>' +
            '<div class="ending-stats"><span><b>9/9</b> chapters</span><span><b>0</b> open IOUs</span><span><b>1</b> borrowed pie plate</span><span><b>1</b> good dog</span></div>' +
            '<div class="ending-actions">' +
              '<button class="btn gold" id="endAgain" type="button">PLAY IT AGAIN</button>' +
              '<button class="btn ghost" id="endTitle" type="button">BACK TO TITLE</button>' +
              '<a class="btn ghost" href="/lobby/">ALL GAMES</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<p class="ending-note">He\'ll bring the pie plate right back. One day.<small>' + cs.sub + '</small></p>' +
      '</div>';
    showScreen('ending');
    endingScreen.scrollTop = 0;
    $('endAgain').addEventListener('click', function(){
      state.completed = []; save(); updateHud(); playChapter(1);
    });
    $('endTitle').addEventListener('click', function(){ showTitle(); });
    setTimeout(function(){ if (document.body.dataset.screen === 'ending') audio.whocka(); }, 420);
  }

  /* ---------- chapters ---------- */
  CHAPTERS = [
    { n: 1, kicker: 'CHAPTER ONE', name: 'LEON\'S GARAGE', short: 'Leon\'s Garage', cardLine: 'Four flat tires, one push mower, and a cousin who should know better.', location: 'Leon\'s Garage · Saturday morning', day: 'DAY 1', backdrop: 'garage', mark: 'leon', revealSub: 'The Snapper mower leaves Leon\'s garage at four miles an hour. Mushroom watches it go. One day, Finny said.' },
    { n: 2, kicker: 'CHAPTER TWO', name: 'COUNT TO TWENTY', short: 'Count to Twenty', cardLine: 'A ten-dollar bill, a bingo jar, and a woman who counts slow.', location: 'Aunt Ruby\'s backyard · Sunday cookout', day: 'DAY 1', backdrop: 'bbq', mark: 'ruby', revealSub: 'Finny left a ten-dollar IOU in a bingo jar. Ruby is going to need a bigger jar.' },
    { n: 3, kicker: 'CHAPTER THREE', name: 'NOTHING BUT NET', short: 'Nothing but Net', cardLine: 'Five buckets wins The Buzzard. Ranger Peg already has four.', location: 'County fair midway · free-throw booth', day: 'DAY 1', backdrop: 'fair', mark: 'peg', revealSub: 'The Buzzard is halfway to the flea market by now. One day, he said.' },
    { n: 4, kicker: 'CHAPTER FOUR', name: 'FLEA MARKET BLUES', short: 'Flea Market Blues', cardLine: 'An empty tip jar, a borrowed dog, and the best guitar at the Muddy Fork Flea Market.', location: 'Muddy Fork Flea Market · Saturday morning', day: 'DAY 2', backdrop: 'flea', mark: 'curtis', revealSub: 'Curtis Lowe\'s tip jar is riding on The Buzzard toward Big Earl\'s table. Mushroom is following Finny home. One day, buddy.' },
    { n: 5, kicker: 'CHAPTER FIVE', name: 'ARM & HAMMERED', short: 'Arm & Hammered', cardLine: 'Beat Big Earl, borrow his pickup. What could possibly go wrong?', location: 'Muddy Fork Flea Market · Big Earl\'s arm-wrestling table', day: 'DAY 2', backdrop: 'flea', mark: 'earl', revealSub: 'The pickup is gone, and so is the tank of gas he promised to put in it.' },
    { n: 6, kicker: 'CHAPTER SIX', name: 'BONE TO PICK', short: 'Bone to Pick', cardLine: 'Fourteen digs. Three fossils. One very borrowable trilobite.', location: 'Bone Hollow Quarry · Professor June\'s dig', day: 'DAY 4', backdrop: 'quarry', mark: 'june', revealSub: 'The fancy trilobite is riding shotgun in a borrowed pickup. Professor June is speechless.' },
    { n: 7, kicker: 'CHAPTER SEVEN', name: 'LUCKY SEVENS', short: 'Lucky Sevens', cardLine: 'Sixty dollars from Professor June. One shiny slot machine. What could go wrong?', location: 'The Silver Spur Casino · Day 4, 4:15 p.m.', day: 'DAY 4', backdrop: 'casino', mark: 'slots', revealSub: 'Finny walked into the Silver Spur with June\'s sixty. Only the machine knows what happens next.' },
    { n: 8, kicker: 'CHAPTER EIGHT', name: 'ONE DAY, THEY SAID', short: 'One Day, They Said', cardLine: 'Earl\'s truck is a week late and Officer Opal wants a word.', location: 'Muddy Fork county road · one week later', day: 'DAY 8', backdrop: 'road', mark: 'earl', revealSub: 'He brought the truck back. That counts for something. Probably.' },
    { n: 9, kicker: 'FINALE', name: 'THE MAKE-IT-RIGHT SUPPER', short: 'Make-It-Right Supper', cardLine: 'Eight friends, eight gifts, and one last little borrow.', location: 'Aunt Ruby\'s backyard · Sunday, again', day: 'DAY 9', backdrop: 'supper', mark: 'ruby', revealSub: 'One last borrowed pie plate. Some things never change. At least he brought pie.' }
  ];
  var api = { say: say, audio: audio };
  function alive(myRun){ return state.active && state.runId === myRun; }

  async function finishChapterFlow(ch, info, myRun, revealExtra){
    if (!alive(myRun)) return null;
    markComplete(ch.n);
    updateHud(ch);
    await finnyedReveal(ch, revealExtra);
    if (!alive(myRun)) return null;
    return await completeOverlay(ch, info);
  }

  async function run1(ch, myRun){
    scene.innerHTML = GF.backdrop('garage');
    await say('leon', "Well, look what the breeze blew in. Finny, I told you — one day means one day. My hedge trimmers are still on loan from last spring.");
    await say('finny', "And I'm gonna bring 'em back, Leon. Cross my heart. But today I need to borrow that push mower. Aunt Ruby's grass is up to her knees, and I promised her I'd mow it all summer.");
    await say('leon', "Uh-huh. The Snapper's tires are flatter than a pancake. Tell you what: pump all three up, and you can borrow her for one day. Mushroom, keep an eye on him.");
    await say('finny', "You hear that, Mushroom? Your buddy Finny's got a job. One day, Leon. Scout's honor.");
    if (!alive(myRun)) return null;
    await GF.games.pumpTires(scene, api);
    if (!alive(myRun)) return null;
    await say('leon', "Green on all three. I'll be. All right, she's yours. One day, Finny. And don't touch my good gas can.");
    await say('finny', "Wouldn't dream of it. ... Say, that's a real nice gas can.");
    await say('leon', "Finny. FINNY. That can was full.");
    return finishChapterFlow(ch, {
      entry: 'Leon — The Snapper mower',
      note: 'Borrowed for one day. All summer, he said.',
      line: 'The Snapper leaves Leon\'s garage at a top speed of four miles an hour. Mushroom watches it go.'
    }, myRun);
  }

  async function run2(ch, myRun){
    scene.innerHTML = GF.backdrop('bbq');
    await say('finny', "Ten dollars. That's gas money for the fair, a little walking-around money, maybe one corn dog for the road.");
    await say('ruby', "Y'all can play hide-and-seek while I finish up. I'll count to twenty. And Finny — do not touch my bingo jar.");
    var pick = await say('finny', "Aunt Ruby... I only need to borrow ten dollars. Which is basically the same as paying you back, if you think about it.", [
      { label: "“I'll pay you back double on Tuesday.”", finny: true },
      { label: "“I'll mow your yard all summer.”", finny: true },
      { label: "“I'm only going to borrow it while you count.”", finny: true }
    ]);
    if (!alive(myRun)) return null;
    await say('ruby', [
      "Double on Tuesday. Last time you paid me back in bottle caps and a hand-drawn coupon.",
      "All summer. You said that last summer, and my grass is up to my knees.",
      "While I count. At least you're honest about it, I suppose."
    ][pick] || "You promise me the moon every time, Finny.");
    await say('ruby', "You wear folks out, Finny. You promise me the moon every single time. ... All right, everybody hide! One... two...");
    if (!alive(myRun)) return null;
    await GF.games.hideAndSneak(scene, api);
    if (!alive(myRun)) return null;
    await say('ruby', "Nineteen... eighteen... Wait. Where is my ten dollars? FINNY! There's a napkin in my bingo jar!");
    await say('finny', "It's an IOU! It's legally binding! I'll bring it right back — one day!");
    await say('ruby', "One day. Lord, he's gone already.");
    return finishChapterFlow(ch, {
      entry: 'Aunt Ruby — $10',
      note: 'IOU napkin, interest accruing.',
      line: 'Finny is gone before Ruby hits one. The napkin is legally binding, probably.'
    }, myRun);
  }

  async function run3(ch, myRun){
    scene.innerHTML = GF.backdrop('fair');
    await say('peg', "Step right up! Five buckets before nine balls and you win The Buzzard here, plus twenty dollars cash money. I already sunk four, so you'd best bring your lucky socks.");
    await say('finny', "The Buzzard. A classic. Ranger Peg, I have been shooting free throws since before I could reach the rim.");
    var pick = await say('finny', "Tell you what: if I win, I'll only borrow that bike for one day. You have my word.", [
      { label: "“I'll have it back by supper.”", finny: true },
      { label: "“You won't even know it's gone.”", finny: true },
      { label: "“Scout's honor.”", finny: true }
    ]);
    if (!alive(myRun)) return null;
    await say('peg', [
      "Back by supper. Last time you said that, I didn't see you again until the Christmas pageant.",
      "You won't even know it's gone. That's what worries me, hon.",
      "Scout's honor. Finny, you were never a scout. I checked."
    ][pick] || "That's what they all say.");
    await say('peg', "First to five. You've got nine balls. Let's see what those lucky socks can do.");
    if (!alive(myRun)) return null;
    await GF.games.freeThrows(scene, api);
    if (!alive(myRun)) return null;
    await say('peg', "Five buckets. Well, I'll be. A deal's a deal, Finny. The Buzzard's yours — one day, remember?");
    await say('finny', "One day. You're a peach, Ranger Peg. I'll have her back before the corn dogs get cold.");
    await say('peg', "See that you do. And don't ride her through the mud hole behind the 4-H barn. ... He's already gone, isn't he?");
    return finishChapterFlow(ch, {
      entry: 'Ranger Peg — The Buzzard',
      note: 'Borrowed for one day. Scout\'s honor.',
      line: 'The Buzzard leaves the fairgrounds at a brisk eleven miles an hour. One day is a flexible unit.'
    }, myRun);
  }

  async function run4(ch, myRun){
    scene.innerHTML = GF.backdrop('flea');
    await say('finny', "Mushroom, my good man, you are gonna be the best-dressed dog at the Muddy Fork Flea Market. Leon said keep you on the leash. He did not say whose leash.");
    await say('curtis', "Careful with that dog, kid. He's got better manners than most of my paying customers.");
    await say('finny', "Curtis Lowe! The best guitar player this side of the county line. I could fill that tip jar for you. Empty as it is.");
    await say('curtis', "Empty? That jar bought me a new set of strings and a sandwich this morning. Tell you what — you keep time while I play, and we'll see who's right.");
    await say('finny', "Stay close, Mushroom. I'm about to be a musician.");
    if (!alive(myRun)) return null;
    await GF.games.curtisBlues(scene, api);
    if (!alive(myRun)) return null;
    await say('curtis', "Well, all right. The jar's full, the crowd's happy, and the dog didn't run off. That's a first for a flea market.");
    await say('finny', "You know, Curtis, this jar's awful heavy to carry around. I'll just borrow it for one day. Keep it safe for you.");
    await say('curtis', "Finny. Finny, that's the band's whole morning. ... Mushroom, go get him.");
    await say('finny', "Can't hear you, Curtis — one day! Come on, Mushroom! Good boy!");
    return finishChapterFlow(ch, {
      entry: 'Curtis Lowe — the tip jar',
      note: 'Borrowed after one song. One day, he said.',
      line: 'Curtis Lowe\'s tip jar rides off on The Buzzard. Mushroom trots after Finny, tail wagging. The dog has chosen a side.'
    }, myRun);
  }

  async function run5(ch, myRun){
    scene.innerHTML = GF.backdrop('flea');
    await say('earl', "That bike won't haul much, son. What you need is a pickup. ... And is that Curtis Lowe's tip jar sticking out of your pocket?");
    await say('finny', "He said I could hold it! ... And funny you should say that about the pickup.");
    await say('finny', "Big Earl, I was thinking the exact same thing. One day. I'll have her back before the dew burns off the grass.");
    await say('earl', "Uh-huh. You beat me arm wrestling — two pins out of three — and she's yours for one day. Fair warning: I once arm wrestled a backhoe and won.");
    await say('finny', "I once carried a refrigerator up a flight of stairs for a sandwich. Let's do this.");
    if (!alive(myRun)) return null;
    await GF.games.armWrestle(scene, api);
    if (!alive(myRun)) return null;
    await say('earl', "Well, I'll be hog-tied. You got me, Finny. Keys are in her. She likes a little choke and a lot of respect.");
    await say('finny', "One day, Big Earl. You have my word. I'll even fill the tank.");
    await say('earl', "See that you do. And don't let her sit in the sun. That paint is original.");
    await say('finny', "Wouldn't dream of it. ... Say, what's a week between friends?");
    return finishChapterFlow(ch, {
      entry: 'Big Earl — Pickup truck',
      note: 'Borrowed for one day. Again.',
      line: 'The pickup rolls out of the tire barn with one day on the clock. The clock is about to start lying.'
    }, myRun);
  }

  async function run6(ch, myRun){
    scene.innerHTML = GF.backdrop('quarry');
    await say('june', "Careful where you step! This is a working dig. I pay sixty dollars for a complete set of three fossils for the county museum — trilobite, ammonite, shark tooth — before the noon whistle.");
    await say('finny', "Professor, you're looking at a natural-born fossil man. I've been digging holes since I could hold a spoon.");
    await say('june', "Then you'll have no trouble with fourteen shovel strokes. I keep count. I also keep a very close eye on my prize trilobite.");
    await say('finny', "Wouldn't touch it. Cross my heart. ... Say, which one is the trilobite again?");
    await say('june', "The bug-looking one. The numbers on a dug square tell you how many squares away the closest buried fossil is. Corners count. Now dig.");
    if (!alive(myRun)) return null;
    await GF.games.fossilDig(scene, api);
    if (!alive(myRun)) return null;
    await say('june', "Trilobite, ammonite, shark tooth! Oh, Finny, these are museum quality. Here's sixty dollars, and I'm writing your name on the display card.");
    await say('finny', "Sixty bucks! Professor, you're the best. Say, I'm gonna borrow this trilobite here for one day. Show my cousin. He loves bugs.");
    await say('june', "That trilobite is worth more than your truck, Finny. ... One day. Put it in a safe place.");
    await say('finny', "A safe place. Absolutely. Right next to my heart. Back before you can say 'Paleozoic.'");
    return finishChapterFlow(ch, {
      entry: 'Professor June — Trilobite',
      note: 'The fancy one. Back in one day.',
      line: 'Professor June finds an empty cradle and a napkin that says BACK SOON. She is drafting a strongly worded email.'
    }, myRun);
  }

  async function run7(ch, myRun){
    scene.innerHTML = GF.backdrop('casino');
    await say('finny', "$60! Professor June just paid me sixty whole dollars for digging three little rocks. And look what's on the way home: the Silver Spur. They've got a sign that says 'loosest slots in the county.'");
    await say('curtis', "Evening, kid. I'm playing the lounge tonight. Mushroom's been asleep by the jukebox since six. You look like you've got money in your pocket.");
    await say('finny', "Sixty dollars, Curtis. And I'm feeling lucky. One spin. Just one. What could it hurt?");
    await say('curtis', "Famous last words. Keep your hand near your hat, kid.");
    await say('finny', "One spin. Then I'm cashing out and walking straight home. Mostly.");
    if (!alive(myRun)) return null;
    var res = await GF.games.slotMachine(scene, api);
    if (!alive(myRun)) return null;
    res = res || { result: 'lost', bankroll: 0, spins: 0 };
    state.casino = { result: res.result, bankroll: res.bankroll, spins: res.spins };
    save();
    if (res.result === 'won'){
      await say('finny', "$" + res.bankroll + "! Professor June's sixty just had a growth spurt. Curtis, I'm rich!");
      await say('curtis', "The house let you walk out with more than you brought? Keep it in your sock, kid. And stay away from that machine.");
      await say('finny', "Cash in my sock, tip in my pocket, and my word to Professor June. I'm walking out. Right now. Mostly.");
    } else if (res.result === 'even'){
      await say('finny', "Sixty in, sixty out. I'm basically a professional.");
      await say('curtis', "That's called breaking even, kid. Buy the dog a biscuit and walk it off.");
      await say('finny', "One biscuit for Mushroom. Not one more spin. I swear it.");
    } else if (res.bankroll <= 0){
      await say('finny', "Sixty dollars. Gone. All gone. That machine ate June's sixty dollars and didn't even say thank you.");
      await say('curtis', "The house always wins, kid. That's why they've got carpet. Go get a shovel. June's gonna want her money.");
      await say('finny', "Don't tell June. Don't tell Ruby. ... Hey, Mushroom. Don't look at me like that.");
    } else {
      await say('finny', "Down to $" + res.bankroll + ". I only lost a little. That's practically breaking even.");
      await say('curtis', "A little? You walked in with sixty, kid. Put the rest in your sock before that machine asks for it.");
      await say('finny', "Sock. Right. I'm done. Probably.");
    }
    if (!alive(myRun)) return null;
    var reveal;
    if (res.result === 'lost'){
      reveal = {
        mark: 'finny',
        revealSub: res.bankroll <= 0
          ? 'Finny walked into the Silver Spur with $60 and walked out with a free pen. The house got him. He got himself. Either way: Finny\'ed.'
          : 'Finny walked into the Silver Spur with $60 and walked out with $' + res.bankroll + '. The house sends its thanks.'
      };
    } else if (res.result === 'even'){
      reveal = { mark: 'slots', revealSub: 'Finny walked into the Silver Spur with $60 and walked out with $60. That has never happened before.' };
    } else {
      reveal = { mark: 'slots', revealSub: 'Finny walked in with $60 and walked out with $' + res.bankroll + '. The one-armed bandit wants a rematch.' };
    }
    var info;
    if (res.result === 'won') info = { entry: 'The Silver Spur — June\'s sixty', note: 'In with $60, out with $' + res.bankroll + '.', line: 'Finny beat the Silver Spur. The cashier checked the machine twice.' };
    else if (res.result === 'even') info = { entry: 'The Silver Spur — June\'s sixty', note: 'Broke even. Nobody can believe it.', line: 'Finny broke even at the Silver Spur. The house is writing a complaint.' };
    else info = { entry: 'The Silver Spur — June\'s sixty', note: res.bankroll <= 0 ? 'Blew all sixty. Time to dig.' : 'Walked out with $' + res.bankroll + '. Down $' + (60 - res.bankroll) + '.', line: 'June\'s sixty stayed at the Silver Spur. Finny is going to need a bigger shovel.' };
    return finishChapterFlow(ch, info, myRun, reveal);
  }

  async function run8(ch, myRun){
    scene.innerHTML = GF.backdrop('road');
    await say('opal', "Muddy Fork Sheriff's office. Blue-green pickup, pull over. You are driving a vehicle reported borrowed... one week ago.");
    await say('finny', "Officer Opal! Thank goodness you're here. I was just bringing her back! Full tank and everything. Well, half a tank. A quarter. Look, I can explain.");
    await say('opal', "You can explain at the station. Pull over now, Finny.");
    await say('finny', "I can't hear you, you're breaking up — I'm gonna make it right! Just gotta reach Earl's lot!");
    await say('opal', "Finny, do not make me turn on the lights. ... Lights are on.");
    var pick = await say('finny', "Think, Finny, think. Four lanes. One very patient police cruiser. What's the move?", [
      { label: "“Stay calm. Dodge traffic. Keep it between the ditches.”", finny: true },
      { label: "“Blame the cruise control.”", finny: true },
      { label: "“Pray Big Earl likes fresh gas.”", finny: true }
    ]);
    if (!alive(myRun)) return null;
    await say('opal', [
      "You'll have to dodge more than traffic, Finny.",
      "The cruise control does not have a license.",
      "Earl does like a full tank. It won't save you."
    ][pick] || "Lights are on, Finny.");
    await say('finny', "Y'all hold your horses — I'm coming in!");
    if (!alive(myRun)) return null;
    await GF.games.policeChase(scene, api);
    if (!alive(myRun)) return null;
    await say('finny', "Whoa! Easy, girl! ... One slightly question-mark-shaped scratch. Earl's not even gonna notice that.");
    await say('earl', "A week. You kept my truck for a week, Finny. I had to arm wrestle a backhoe just to borrow a riding mower.");
    await say('finny', "I brought her back! Look at that tank. Look at that — okay, look away from the scratch. Officer Opal, tell him I cooperated.");
    await say('opal', "He led me all over Muddy Fork. But he did bring the truck back. I'll call it even if Earl does.");
    await say('earl', "All right. The truck's home. But my bumper's got a question mark on it, and I've got questions. ... Go on, get out of here. Supper's at Ruby's tomorrow.");
    return finishChapterFlow(ch, {
      entry: 'Officer Opal — 3.2 miles of patience',
      note: 'Truck returned. One question-mark scratch remains.',
      line: 'The pickup is home a week late. Officer Opal needs a bigger notepad, and Big Earl needs a body shop.'
    }, myRun);
  }

  async function run9(ch, myRun){
    scene.innerHTML = GF.backdrop('supper');
    await say('finny', "Y'all came. I know I borrowed from every single one of y'all. And Mushroom. So I brought it all back. Plus pie.");
    await say('ruby', "Pie first. Then apologies. That's how we do it in this family.");
    await say('finny', "Fair enough. I've got a tray of make-it-right right here. I'm gonna need y'all to help me match it up, though.");
    if (!alive(myRun)) return null;
    await GF.games.makeItRight(scene, api);
    if (!alive(myRun)) return null;
    return finishChapterFlow(ch, {
      entry: 'The ledger — settled',
      note: 'Eight friends, eight gifts, one last pie plate.',
      line: 'Everyone got something back. Finny got a second chance — and immediately asked to borrow a pie plate.'
    }, myRun);
  }
  var RUNNERS = { 1: run1, 2: run2, 3: run3, 4: run4, 5: run5, 6: run6, 7: run7, 8: run8, 9: run9 };

  async function playChapter(n){
    if (!isUnlocked(n)) return;
    var ch = CHAPTERS[n - 1];
    if (!ch) return;
    state.active = true; state.current = n; state.runId++;
    var myRun = state.runId;
    GF.overlayOpen = false;
    layer.innerHTML = '';
    dialogue.classList.remove('show', 'choices-open');
    dialogue.setAttribute('aria-hidden', 'true');
    dlgChoices.innerHTML = '';
    dlgNext.classList.remove('ready');
    scene.innerHTML = GF.backdrop(ch.backdrop);
    showScreen('game');
    updateHud(ch);
    await chapterCard(ch);
    if (!alive(myRun)) return;
    var result = null;
    try {
      result = await RUNNERS[n](ch, myRun);
    } catch (err){
      if (window.console && console.error) console.error(err);
    }
    if (!alive(myRun) || !result) return;
    if (result.action === 'next') playChapter(result.next);
    else if (result.action === 'ending') showEnding();
    else showTitle();
  }

  function showTitle(){
    state.active = false; state.runId++; GF.overlayOpen = false;
    layer.innerHTML = '';
    scene.innerHTML = '';
    endingScreen.innerHTML = '';
    dialogue.classList.remove('show', 'choices-open');
    dialogue.setAttribute('aria-hidden', 'true');
    dlgChoices.innerHTML = '';
    updateHud();
    renderTitle();
    showScreen('title');
    titleScreen.scrollTop = 0;
  }

  /* ---------- debug hooks (only with ?debug=1) ---------- */
  function initDebug(){
    if (!/[?&]debug=1/.test(location.search)) return;
    window.__finnyTest = {
      getState: function(){
        var ov = layer.querySelector('.ov.show');
        return {
          screen: document.body.dataset.screen,
          completed: state.completed.slice(),
          chapter: state.current,
          overlay: ov ? ov.id : null,
          dialogue: dialogue.classList.contains('show'),
          choices: dlgChoices.querySelectorAll('.choice-btn').length,
          mini: GF.activeMini ? { name: GF.activeMini.name, state: GF.activeMini.state() } : null
        };
      },
      solveMini: function(){ if (!GF.activeMini) return 'no-mini'; var n = GF.activeMini.name; GF.activeMini.solve(); return n; },
      clearSave: function(){ state.completed = []; state.casino = null; save(); updateHud(); renderTitle(); },
      setCompleted: function(arr){ state.completed = arr.slice(); save(); updateHud(); renderTitle(); }
    };
  }

  loadState();
  updateSoundButton();
  updateHud();
  renderTitle();
  showScreen('title');
  initDebug();
})();

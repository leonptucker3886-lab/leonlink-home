/* Got Finny'd — the five challenges and the make-it-right finale. */
(function(){
  'use strict';
  var GF = window.GF = window.GF || {};
  var games = GF.games = GF.games || {};
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function $(id){ return document.getElementById(id); }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function rand(a, b){ return a + Math.random() * (b - a); }
  function pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }
  function setActive(name, solve, state){
    GF.activeMini = { name: name, solve: solve, state: state || function(){ return {}; } };
  }
  function clearActive(){ GF.activeMini = null; }
  function shuffle(a){
    for (var i = a.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ============================================================
     CHAPTER 1 — HIDE & GO BORROW
     Tiptoe while Ruby counts. Freeze when she peeks.
     ============================================================ */
  games.hideAndSneak = function(root, api){
    return new Promise(function(resolve){
      var ac = new AbortController(), sig = ac.signal;
      var STEPS = 6, PCTS = [9, 20.2, 31.4, 42.6, 53.8, 65, 76.2];
      var PEEK_AT = { 19: 1, 17: 1, 14: 1, 11: 1, 8: 1, 5: 1 };
      var STEP_GAP = 210;
      var pos = 0, hearts = 3, count = 20, peeking = false, paused = false, over = false, won = false, ready = false, lastStepAt = 0;
      var peeked = {}, countTimer = null, startTimer = null, peekTimer = null, pauseTimer = null, finishTimer = null, toastTimer = null, peekStart = 0;
      var stoneHTML = '';
      for (var si = 0; si <= STEPS; si++) stoneHTML += '<div class="stone" style="left:' + PCTS[si] + '%"></div>';

      root.innerHTML =
        '<div class="mini mini-sneak">' +
          '<div class="mini-top">' +
            '<div class="mini-title"><small>CHALLENGE 01 · AUNT RUBY\'S BACKYARD</small><b>HIDE &amp; GO BORROW</b></div>' +
            '<div class="mini-stats">' +
              '<div class="stat-pill" id="sneakHeartsPill"><span class="hearts" id="sneakHearts"></span></div>' +
              '<div class="stat-pill count"><small>RUBY COUNTS</small><b id="sneakCount">20</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="sneak-yard" id="sneakYard">' +
            '<div class="yard-bg">' + GF.backdrop('bbq') + '</div>' +
            '<div class="sneak-path"></div>' + stoneHTML +
            '<div class="sneak-ruby" id="sneakRuby">' +
              '<div class="ruby-back"><i class="rb-bun"></i><div class="rb-head"></div><div class="rb-hands"></div><div class="rb-dress"></div></div>' +
              '<div class="ruby-front">' + GF.bust('ruby') + '</div>' +
              '<span class="nameplate">AUNT RUBY</span>' +
            '</div>' +
            '<div class="sneak-finny" id="sneakFinny">' + GF.bust('finny') + '</div>' +
            '<div class="sneak-jar" id="sneakJar"><div class="jar-body"></div><span class="jar-label" id="sneakJarLabel">BINGO JAR</span></div>' +
            '<div class="peek-banner" id="peekBanner">SHE\'S PEEKING — FREEZE!<span class="peek-timer">HOLD STILL</span></div>' +
            '<div class="sneak-toast" id="sneakToast" role="status"></div>' +
          '</div>' +
          '<p class="mini-tip">Tiptoe while Ruby counts. <b>Freeze when she peeks.</b> Reach the bingo jar before she hits zero.</p>' +
          '<div class="mini-bottom sneak-bottom" id="sneakBottom">' +
            '<div class="sneak-progress"><small>STEPS TO THE JAR</small><div class="sp-row"><div class="sp-bar"><i id="sneakProgress"></i></div><span id="sneakSteps">0 / 6</span></div></div>' +
            '<button class="btn big green" id="sneakBtn" type="button">TIPTOE <kbd>SPACE</kbd></button>' +
            '<div class="mini-retry" id="sneakRetry" hidden><b>TIPTOE FAILED</b><p id="sneakRetryMsg"></p><button class="btn small gold" id="sneakAgain" type="button">TRY AGAIN</button></div>' +
          '</div>' +
        '</div>';

      var yard = $('sneakYard'), ruby = $('sneakRuby'), finny = $('sneakFinny'), jarLabel = $('sneakJarLabel');
      var heartsEl = $('sneakHearts'), countEl = $('sneakCount'), progress = $('sneakProgress'), stepsEl = $('sneakSteps');
      var banner = $('peekBanner'), toastEl = $('sneakToast'), btn = $('sneakBtn'), bottom = $('sneakBottom');
      var retry = $('sneakRetry'), retryMsg = $('sneakRetryMsg'), again = $('sneakAgain');

      function renderHearts(){
        var h = '';
        for (var i = 0; i < 3; i++) h += '<span class="h' + (i < hearts ? '' : ' lost') + '">♥</span>';
        heartsEl.innerHTML = h;
        heartsEl.setAttribute('aria-label', hearts + ' second chance' + (hearts === 1 ? '' : 's') + ' left');
      }
      function updateFinny(){
        finny.style.left = PCTS[pos] + '%';
        progress.style.width = (pos / STEPS * 100) + '%';
        stepsEl.textContent = pos + ' / ' + STEPS;
      }
      function toast(msg){
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function(){ toastEl.classList.remove('show'); }, 950);
      }
      function stopTimers(){
        clearInterval(countTimer); countTimer = null;
        clearTimeout(startTimer); startTimer = null;
        clearTimeout(peekTimer); peekTimer = null;
        clearTimeout(pauseTimer); pauseTimer = null;
        clearTimeout(finishTimer); finishTimer = null;
        clearTimeout(toastTimer); toastTimer = null;
      }
      function endPeek(){
        peeking = false;
        ruby.classList.remove('peeking');
        yard.classList.remove('peeking');
        banner.classList.remove('show');
      }
      function triggerPeek(dur){
        peeking = true; peekStart = performance.now();
        ruby.classList.add('peeking');
        yard.classList.add('peeking');
        banner.classList.add('show');
        clearTimeout(peekTimer);
        peekTimer = setTimeout(endPeek, dur);
      }
      function tick(){
        if (over || paused || peeking || !ready) return;
        count--;
        if (count < 0) count = 0;
        countEl.textContent = count;
        if (count > 0 && PEEK_AT[count] && !peeked[count]){
          peeked[count] = 1;
          triggerPeek(count === 4 ? 760 : 900);
          api.audio.blip(520);
        } else if (count <= 0){
          fail('Ruby hit zero! "Ready or not, here I come!"');
        }
      }
      function begin(){
        if (over || won) return;
        count = 20; countEl.textContent = count; ready = true;
        clearInterval(countTimer);
        countTimer = setInterval(tick, 620);
      }
      function reset(){
        stopTimers();
        pos = 0; hearts = 3; count = 20; peeking = false; paused = false; over = false; won = false; ready = false; peeked = {}; lastStepAt = 0;
        endPeek();
        ruby.classList.remove('peeking');
        finny.classList.remove('caught', 'hop');
        bottom.classList.remove('failed');
        retry.hidden = true;
        btn.disabled = false;
        jarLabel.textContent = 'BINGO JAR';
        countEl.textContent = count;
        renderHearts(); updateFinny();
        startTimer = setTimeout(begin, 480);
      }
      function advance(){
        if (over || won || !ready) return;
        lastStepAt = performance.now();
        pos++;
        updateFinny();
        api.audio.step();
        finny.classList.remove('hop'); void finny.offsetWidth; finny.classList.add('hop');
        setTimeout(function(){ finny.classList.remove('hop'); }, 170);
        if (pos >= STEPS) winNow();
      }
      function caught(){
        if (over || won) return;
        hearts--;
        renderHearts();
        paused = true;
        api.audio.creak();
        pos = Math.max(0, pos - 1);
        updateFinny();
        finny.classList.remove('caught'); void finny.offsetWidth; finny.classList.add('caught');
        toast('"I hear you, Finny!" — back a step');
        clearTimeout(pauseTimer);
        pauseTimer = setTimeout(function(){ paused = false; }, 520);
        if (hearts <= 0) fail('Ruby heard you three times. She is not amused.');
      }
      function press(){
        if (over || won || !ready) return;
        if (peeking){
          if (performance.now() - peekStart < 170){ advance(); return; }
          caught();
          return;
        }
        if (performance.now() - lastStepAt < STEP_GAP) return;
        advance();
      }
      function fail(msg){
        if (over || won) return;
        over = true; ready = false;
        clearInterval(countTimer); countTimer = null;
        clearTimeout(peekTimer); peekTimer = null;
        endPeek();
        api.audio.bad();
        retryMsg.textContent = msg;
        bottom.classList.add('failed');
        retry.hidden = false;
        btn.blur();
      }
      function winNow(){
        if (won || over) return;
        won = true; ready = false;
        clearInterval(countTimer); countTimer = null;
        clearTimeout(peekTimer); peekTimer = null;
        clearTimeout(pauseTimer); pauseTimer = null;
        endPeek();
        btn.disabled = true;
        pos = STEPS; updateFinny();
        jarLabel.textContent = 'IOU INSIDE';
        api.audio.good();
        toast('Got it! IOU napkin deployed.');
        clearTimeout(finishTimer);
        finishTimer = setTimeout(function(){
          stopTimers(); ac.abort(); clearActive(); resolve();
        }, reduceMotion ? 350 : 950);
      }

      btn.addEventListener('click', press, { signal: sig });
      again.addEventListener('click', reset, { signal: sig });
      window.addEventListener('keydown', function(e){
        if (e.code !== 'Space' && e.code !== 'Enter' && e.key !== ' ') return;
        if (GF.overlayOpen || over || !ready) return;
        e.preventDefault();
        if (e.repeat) return;
        press();
      }, { signal: sig });

      setActive('sneak', winNow, function(){ return { pos: pos, hearts: hearts, count: count, peeking: peeking, over: over, won: won }; });
      reset();
    });
  };

  /* ============================================================
     CHAPTER 2 — FREE THROW FRENZY
     Stop the marker in the green zone. Make 5 of 9 to beat Peg's 4.
     ============================================================ */
  games.freeThrows = function(root, api){
    return new Promise(function(resolve){
      var ac = new AbortController(), sig = ac.signal;
      var MADE_TARGET = 5, TOTAL_BALLS = 9, ZONE_HALF = 11, PERFECT_HALF = 3.5;
      var made = 0, shots = 0, marker = 50, dir = 1, speed = 92, inFlight = false, over = false, finished = false;
      var markerId = 0, lastTs = 0, shotAnimId = 0, finishTimer = null, swishTimer = null;
      var pegMake = ["That's one. Don't get cocky.", "Bottom of the net. Huh.", "The kid's got a little touch.", "Keep it coming, hon.", "One more and the Buzzard's yours."];
      var pegMiss = ["Oof. That one hit the mascot.", "The rim's not your enemy, hon.", "Bend the knees, not the elbows.", "The Buzzard's not going anywhere."];

      root.innerHTML =
        '<div class="mini mini-hoops">' +
          '<div class="mini-top">' +
            '<div class="mini-title"><small>CHALLENGE 02 · COUNTY FAIR MIDWAY</small><b>FREE THROW FRENZY</b></div>' +
            '<div class="scoreboard" aria-label="Scoreboard: Finny against Ranger Peg">' +
              '<div class="sb-side finny"><small>FINNY</small><b id="hoopYou">0</b></div>' +
              '<div class="sb-mid">FIRST TO<br>5 BUCKETS</div>' +
              '<div class="sb-side peg"><small>RANGER PEG</small><b>4</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="hoops-court" id="hoopCourt">' +
            '<div class="court-moon" aria-hidden="true"></div>' +
            '<div class="hoop-rim-wrap" id="hoopRimWrap" aria-hidden="true">' +
              '<div class="backboard"><div class="bb-square"></div></div>' +
              '<div class="hoop-rim"></div>' +
              '<div class="hoop-net"></div>' +
            '</div>' +
            '<div class="hoop-shooter"><div class="sh-arch">' + GF.bust('finny') + '</div><span class="sh-label">FINNY · FRIEND OF THE COURT</span></div>' +
            '<div class="hoop-ball" id="hoopBall" aria-hidden="true"></div>' +
            '<div class="shot-msg" id="hoopMsg" role="status"></div>' +
            '<div class="peg-say" id="pegSay"><b>RANGER PEG</b>“Five buckets takes The Buzzard. I already got four.”</div>' +
          '</div>' +
          '<div class="hoop-controls mini-bottom" id="hoopControls">' +
            '<div class="shot-info"><span>BALLS LEFT <b id="hoopBalls">9</b></span><span>NEED <b id="hoopNeed">5</b> MORE</span></div>' +
            '<div class="shot-meter"><div class="shot-track" id="shotTrack"><div class="shot-zone" id="shotZone"></div><div class="shot-center"></div><div class="shot-mark" id="shotMark"></div></div></div>' +
            '<button class="btn big gold" id="hoopBtn" type="button">SHOOT <kbd>SPACE</kbd></button>' +
            '<div class="mini-retry" id="hoopRetry" hidden><b>RANGER PEG STILL WINS THIS ONE</b><p>Even the ball feels bad for you. Shake it off and shoot again.</p><button class="btn small gold" id="hoopAgain" type="button">TRY AGAIN</button></div>' +
          '</div>' +
        '</div>';

      var court = $('hoopCourt'), ball = $('hoopBall'), rimWrap = $('hoopRimWrap'), rim = rimWrap.querySelector('.hoop-rim');
      var msg = $('hoopMsg'), pegSay = $('pegSay'), controls = $('hoopControls');
      var youEl = $('hoopYou'), ballsEl = $('hoopBalls'), needEl = $('hoopNeed'), markEl = $('shotMark'), zoneEl = $('shotZone');
      var btn = $('hoopBtn'), retry = $('hoopRetry'), again = $('hoopAgain');

      zoneEl.style.left = (50 - ZONE_HALF) + '%';
      zoneEl.style.width = (ZONE_HALF * 2) + '%';

      function updateHud(){
        youEl.textContent = made;
        ballsEl.textContent = Math.max(0, TOTAL_BALLS - shots);
        needEl.textContent = Math.max(0, MADE_TARGET - made);
        speed = Math.min(170, 92 + shots * 8);
      }
      function sayPeg(text){
        pegSay.innerHTML = '<b>RANGER PEG</b>“' + text + '”';
      }
      function showMsg(text, cls){
        msg.className = 'shot-msg show ' + cls;
        msg.textContent = text;
      }
      function hideMsg(){ msg.className = 'shot-msg'; msg.textContent = ''; }
      function resetBall(){
        ball.style.left = ''; ball.style.top = ''; ball.style.transform = ''; ball.style.opacity = '';
      }
      function startMarker(){
        cancelAnimationFrame(markerId);
        lastTs = 0;
        markerId = requestAnimationFrame(markerLoop);
      }
      function markerLoop(ts){
        if (!lastTs) lastTs = ts;
        var dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        marker += dir * speed * dt;
        if (marker >= 100){ marker = 200 - marker; dir = -1; }
        else if (marker <= 0){ marker = -marker; dir = 1; }
        markEl.style.left = marker + '%';
        markerId = requestAnimationFrame(markerLoop);
      }
      function shoot(){
        if (inFlight || over || finished) return;
        inFlight = true;
        var dist = Math.abs(marker - 50);
        var isMake = dist <= ZONE_HALF;
        var perfect = dist <= PERFECT_HALF;
        var airball = marker < 13 || marker > 87;
        shots++;
        updateHud();
        api.audio.blip(isMake ? 500 : 250);
        animateShot(isMake, perfect, airball, function(){ finalizeShot(isMake, perfect, airball); });
      }
      function animateShot(isMake, perfect, airball, done){
        var cr = court.getBoundingClientRect(), br = ball.getBoundingClientRect(), rr = rim.getBoundingClientRect();
        var size = br.width;
        var sx = br.left - cr.left, sy = br.top - cr.top;
        var tx = rr.left - cr.left + rr.width / 2 - size / 2;
        var ty = rr.top - cr.top + rr.height / 2 - size / 2;
        var side = marker < 50 ? -1 : 1;
        var ex = isMake ? tx : tx + side * size * 1.35;
        var ey = isMake ? ty : ty - size * 0.05;
        var cx = (sx + ex) / 2 + (isMake ? 0 : -side * 10);
        var cy = Math.min(sy, ey) - Math.min(165, cr.height * 0.36);
        var DUR = reduceMotion ? 280 : 780;
        var impactAt = isMake ? 0.64 : 0.57;
        var impacted = false, t0 = 0;

        ball.style.left = sx + 'px'; ball.style.top = sy + 'px'; ball.style.opacity = '1';
        cancelAnimationFrame(shotAnimId);

        function impact(){
          if (impacted) return;
          impacted = true;
          if (isMake){
            showMsg(perfect ? 'SWISH!' : 'BUCKET!', perfect ? 'perfect' : 'good');
            rimWrap.classList.remove('swish'); void rimWrap.offsetWidth; rimWrap.classList.add('swish');
            clearTimeout(swishTimer);
            swishTimer = setTimeout(function(){ rimWrap.classList.remove('swish'); }, 500);
            api.audio.swish();
          } else {
            showMsg(airball ? 'AIR BALL!' : 'CLANK!', 'bad');
            api.audio.bad();
          }
        }
        function step(ts){
          if (!t0) t0 = ts;
          var p = clamp((ts - t0) / DUR, 0, 1);
          if (!impacted && p >= impactAt) impact();
          var x, y, rot = 0;
          if (isMake){
            var p1 = Math.min(1, p / 0.66);
            if (p1 < 1){
              var u = 1 - p1;
              x = u * u * sx + 2 * u * p1 * cx + p1 * p1 * ex;
              y = u * u * sy + 2 * u * p1 * cy + p1 * p1 * ey;
              rot = p1 * 360;
            } else {
              var p2 = (p - 0.66) / 0.34;
              x = tx + Math.sin(p2 * Math.PI) * side * 5;
              y = ty + p2 * size * 1.9;
              rot = 360 + p2 * 190;
              if (p2 > 0.78) ball.style.opacity = String(clamp(1 - (p2 - 0.78) / 0.22, 0.15, 1));
            }
          } else {
            if (p < 0.58){
              var q = p / 0.58, v = 1 - q;
              x = v * v * sx + 2 * v * q * cx + q * q * ex;
              y = v * v * sy + 2 * v * q * cy + q * q * ey;
              rot = q * 310;
            } else {
              var r = (p - 0.58) / 0.42;
              x = ex + side * size * 2.2 * r;
              y = ey - Math.sin(Math.PI * r) * size * 1.7 + size * 3.0 * r * r;
              rot = 310 + side * r * 420;
            }
          }
          ball.style.left = x + 'px'; ball.style.top = y + 'px';
          ball.style.transform = 'rotate(' + rot + 'deg)';
          if (p < 1){ shotAnimId = requestAnimationFrame(step); return; }
          shotAnimId = 0; resetBall();
          done();
        }
        shotAnimId = requestAnimationFrame(step);
      }
      function finalizeShot(isMake, perfect, airball){
        inFlight = false;
        if (isMake){
          made++;
          updateHud();
          sayPeg(pegMake[Math.min(made - 1, pegMake.length - 1)]);
          if (made >= MADE_TARGET){ finishWin(); return; }
        } else {
          sayPeg(pegMiss[(shots - 1) % pegMiss.length]);
          if (made + (TOTAL_BALLS - shots) < MADE_TARGET){ failGame(); return; }
          updateHud();
        }
      }
      function finishWin(){
        if (finished) return;
        finished = true; over = true;
        cancelAnimationFrame(markerId); markerId = 0;
        api.audio.good();
        clearTimeout(finishTimer);
        finishTimer = setTimeout(function(){
          cancelAnimationFrame(shotAnimId); cancelAnimationFrame(markerId);
          clearTimeout(swishTimer);
          ac.abort(); clearActive(); resolve();
        }, reduceMotion ? 380 : 850);
      }
      function failGame(){
        over = true; inFlight = false;
        cancelAnimationFrame(markerId); markerId = 0;
        resetBall();
        controls.classList.add('failed');
        retry.hidden = false;
        api.audio.bad();
      }
      function resetGame(){
        cancelAnimationFrame(markerId); cancelAnimationFrame(shotAnimId);
        markerId = 0; shotAnimId = 0; finishTimer = null; swishTimer = null;
        inFlight = false; over = false; finished = false;
        made = 0; shots = 0; marker = 50; dir = 1; speed = 92;
        hideMsg(); resetBall();
        rimWrap.classList.remove('swish');
        controls.classList.remove('failed');
        retry.hidden = true;
        sayPeg('Five buckets takes The Buzzard. I already got four.');
        updateHud();
        markEl.style.left = marker + '%';
        startMarker();
      }

      btn.addEventListener('click', shoot, { signal: sig });
      again.addEventListener('click', resetGame, { signal: sig });
      window.addEventListener('keydown', function(e){
        if (e.code !== 'Space' && e.code !== 'Enter' && e.key !== ' ') return;
        if (GF.overlayOpen || over || inFlight) return;
        e.preventDefault();
        if (e.repeat) return;
        shoot();
      }, { signal: sig });

      setActive('throw', finishWin, function(){ return { made: made, shots: shots, marker: marker, inFlight: inFlight, over: over, finished: finished }; });
      resetGame();
    });
  };

  /* ============================================================
     CHAPTER 3 — ARM & HAMMERED
     Alternate A / D (or the two HEAVE buttons). First to two pins.
     ============================================================ */
  games.armWrestle = function(root, api){
    return new Promise(function(resolve){
      var ac = new AbortController(), sig = ac.signal;
      var EARL_PULL = [13, 19, 25];
      var st = { round: 1, wins: 0, losses: 0, pos: 0, active: false, roundOver: false, lastKey: null, lastTime: 0, done: false, won: false };
      var rafId = 0, lastTs = 0, calloutTimer = null, roundStartTimer = null, resolveTimer = null, finishTimer = null;
      var taunts = [
        'One day means one day. And bring her back with gas in the tank.',
        'You call that a grip? My grandmother squeezes harder than that.',
        'Last round, Finny. I can do this all afternoon.',
        'Lucky slip! Quit wiggling and wrestle like a grown man.'
      ];

      root.innerHTML =
        '<div class="mini mini-arm">' +
          '<div class="mini-top">' +
            '<div class="mini-title"><small>CHALLENGE 03 · BIG EARL\'S TIRE BARN</small><b>ARM &amp; HAMMERED</b></div>' +
            '<div class="mini-stats"><div class="arm-pips" aria-label="Rounds won"><small>ROUNDS</small><i></i><i></i><i></i></div></div>' +
          '</div>' +
          '<div class="arm-tension" id="armTension" aria-hidden="true">' +
            '<span class="at-side earl">EARL</span>' +
            '<div class="at-track"><div class="at-center"></div><i id="armMarker"></i></div>' +
            '<span class="at-side finny">FINNY</span>' +
          '</div>' +
          '<div class="arm-taunt" id="armTaunt"><b>BIG EARL:</b> “Beat me and she\'s yours. One day.”</div>' +
          '<div class="arm-stage" id="armStage">' +
            '<svg class="arm-svg" viewBox="0 0 900 390" preserveAspectRatio="none" aria-hidden="true">' +
              '<defs><pattern id="afPlaid" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#8e3e2e"/><rect width="30" height="7" fill="#6f2d21"/><rect width="7" height="30" fill="#6f2d21" opacity=".8"/><rect x="15" width="3" height="30" fill="#d08a52" opacity=".55"/><rect y="15" width="30" height="3" fill="#d08a52" opacity=".55"/></pattern></defs>' +
              '<ellipse cx="450" cy="352" rx="370" ry="22" fill="#000" opacity=".35"/>' +
              '<path d="M22 390C26 304 52 226 108 190c34-18 86-26 116-12 34 22 44 92 38 212z" fill="url(#afPlaid)" stroke="#1b120c" stroke-width="8" stroke-linejoin="round"/>' +
              '<path d="M182 214l18 92h26l-22-96z" fill="#3f5a72" stroke="#1b120c" stroke-width="5" stroke-linejoin="round"/>' +
              '<path d="M878 390c-4-86-30-164-86-200-34-18-86-26-116-12-34 22-44 92-38 212z" fill="#9fbd4c" stroke="#11170b" stroke-width="8" stroke-linejoin="round"/>' +
              '<path d="M742 196c26 24 42 58 48 104" fill="none" stroke="#11170b" stroke-width="6" opacity=".45"/>' +
              '<path d="M756 186c18 10 30 26 34 46" fill="none" stroke="#fff" stroke-width="5" opacity=".18" stroke-linecap="round"/>' +
              '<rect x="100" y="281" width="700" height="42" rx="10" fill="#6d4a33" stroke="#1b120c" stroke-width="8"/>' +
              '<rect x="140" y="323" width="28" height="68" rx="4" fill="#3e2a1e" stroke="#1b120c" stroke-width="6"/>' +
              '<rect x="732" y="323" width="28" height="68" rx="4" fill="#3e2a1e" stroke="#1b120c" stroke-width="6"/>' +
              '<path d="M152 296h596" fill="none" stroke="#ffdca8" stroke-width="5" stroke-linecap="round" opacity=".18"/>' +
              '<path id="armLoL" d="M242 272Q346 196 450 226" fill="none" stroke="#1b120c" stroke-width="60" stroke-linecap="round"/>' +
              '<path id="armLoR" d="M658 272Q554 196 450 226" fill="none" stroke="#1b120c" stroke-width="52" stroke-linecap="round"/>' +
              '<path id="armFillL" d="M242 272Q346 196 450 226" fill="none" stroke="#c98e64" stroke-width="44" stroke-linecap="round"/>' +
              '<path id="armFillR" d="M658 272Q554 196 450 226" fill="none" stroke="#d9a47d" stroke-width="36" stroke-linecap="round"/>' +
              '<g id="armClasp">' +
                '<ellipse cx="450" cy="230" rx="50" ry="34" fill="#c98e64" stroke="#1b120c" stroke-width="7"/>' +
                '<ellipse cx="452" cy="224" rx="46" ry="26" fill="#d9a47d" stroke="#1b120c" stroke-width="6"/>' +
                '<path d="M420 220c14-9 38-9 54 0M414 232c16-8 44-8 62 0M420 244c14-7 34-7 48 0" fill="none" stroke="#1b120c" stroke-width="5" stroke-linecap="round"/>' +
                '<path d="M482 226c12 3 15 13 7 21" fill="none" stroke="#1b120c" stroke-width="6" stroke-linecap="round"/>' +
              '</g>' +
            '</svg>' +
            '<div class="arm-fx" aria-hidden="true"><i class="arm-sweat s1"></i><i class="arm-sweat s2"></i></div>' +
            '<div class="arm-face earl" id="armFaceEarl"><div class="af-ring">' + GF.bust('earl') + '</div><span class="af-name">BIG EARL</span></div>' +
            '<div class="arm-face finny" id="armFaceFinny"><div class="af-ring">' + GF.bust('finny') + '</div><span class="af-name">FINNY</span></div>' +
            '<div class="arm-callout" id="armCallout" role="status"></div>' +
            '<div class="arm-table-tag">EARL\'S TIRE BARN · SATURDAY ARM WRESTLING</div>' +
          '</div>' +
          '<div class="mini-bottom arm-controls" id="armControls">' +
            '<p class="arm-hint" id="armHint">Alternate the two HEAVE buttons (or <b>A / D</b>) to push Finny\'s side across. First to two pins takes the match.</p>' +
            '<div class="arm-btns">' +
              '<button class="heave-btn next" id="armA" type="button"><span class="key">A</span><b>HEAVE</b></button>' +
              '<button class="heave-btn" id="armD" type="button"><span class="key">D</span><b>HEAVE</b></button>' +
            '</div>' +
            '<div class="mini-retry" id="armRetry" hidden><b>BIG EARL PINNED YOU</b><p>He\'s still grinning. Shake out that arm and go again.</p><button class="btn small gold" id="armAgain" type="button">REMATCH</button></div>' +
          '</div>' +
        '</div>';

      var tension = $('armTension'), markerEl = $('armMarker'), stage = $('armStage'), callout = $('armCallout'), tauntEl = $('armTaunt');
      var faceEarl = $('armFaceEarl'), faceFinny = $('armFaceFinny'), controls = $('armControls'), retry = $('armRetry');
      var pips = [].slice.call(root.querySelectorAll('.arm-pips i'));
      var armA = $('armA'), armD = $('armD'), again = $('armAgain');
      var loL = $('armLoL'), fillL = $('armFillL'), loR = $('armLoR'), fillR = $('armFillR'), clasp = $('armClasp');
      var hintEl = $('armHint');

      function updateArm(){
        var p = st.pos, cx = 450 + p * 1.35, cy = 226 - Math.abs(p) * 0.04;
        var dL = 'M242 272Q' + ((242 + cx) / 2) + ' 196 ' + cx + ' ' + cy;
        var dR = 'M658 272Q' + ((658 + cx) / 2) + ' 196 ' + cx + ' ' + cy;
        loL.setAttribute('d', dL); fillL.setAttribute('d', dL);
        loR.setAttribute('d', dR); fillR.setAttribute('d', dR);
        clasp.setAttribute('transform', 'translate(' + ((cx - 450) * 0.72) + ',' + ((cy - 226) * 0.72) + ')');
        markerEl.style.left = clamp((p + 100) / 2, 0, 100) + '%';
        tension.classList.toggle('pin-finny', p >= 70);
        tension.classList.toggle('pin-earl', p <= -70);
        stage.classList.toggle('finny-pin', p >= 70);
        stage.classList.toggle('earl-pin', p <= -70);
        faceEarl.classList.toggle('strain', p >= 45);
        faceFinny.classList.toggle('strain', p <= -45);
      }
      function showCallout(text, cls, dur){
        callout.textContent = text;
        callout.className = 'arm-callout show' + (cls ? ' ' + cls : '');
        clearTimeout(calloutTimer);
        if (dur) calloutTimer = setTimeout(function(){ callout.classList.remove('show'); }, dur);
      }
      function hideCallout(){ clearTimeout(calloutTimer); callout.classList.remove('show'); }
      function setNext(k){
        armA.classList.toggle('next', k === 'a');
        armD.classList.toggle('next', k === 'd');
      }
      function flashBtn(k){
        var b = k === 'a' ? armA : armD;
        b.classList.add('flash');
        setTimeout(function(){ b.classList.remove('flash'); }, 90);
      }
      function taunt(round, finnyWonLast){
        var line;
        if (round === 1) line = taunts[0];
        else if (round === 2) line = finnyWonLast ? taunts[3] : taunts[1];
        else line = taunts[2];
        tauntEl.innerHTML = '<b>BIG EARL:</b> “' + line + '”';
      }
      function startLoop(){
        cancelAnimationFrame(rafId);
        lastTs = 0;
        rafId = requestAnimationFrame(loop);
      }
      function loop(ts){
        if (st.won || st.done) return;
        if (!lastTs) lastTs = ts;
        var dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        if (st.active && !st.roundOver){
          st.pos -= EARL_PULL[st.round - 1] * dt;
          if (st.pos <= -100){ st.pos = -100; updateArm(); loseRound(); }
          else if (st.pos >= 100){ st.pos = 100; updateArm(); winRound(); }
          else updateArm();
        }
        if (!st.won && !st.done) rafId = requestAnimationFrame(loop);
      }
      function startRound(n){
        clearTimeout(roundStartTimer); clearTimeout(resolveTimer);
        st.round = n; st.pos = 0; st.lastKey = null; st.lastTime = 0; st.roundOver = false; st.active = false;
        setNext('a'); updateArm(); taunt(n, st.wins > 0);
        showCallout('ROUND ' + n, '', 700);
        roundStartTimer = setTimeout(function(){
          if (!st.done && !st.won && !st.roundOver){ st.active = true; hideCallout(); }
        }, reduceMotion ? 350 : 820);
      }
      function heave(k){
        if (!st.active || st.roundOver || st.done || st.won) return;
        var now = performance.now();
        if (st.lastKey === k){ flashBtn(k); return; }
        var gap = now - st.lastTime;
        var bonus = (st.lastKey && gap > 35 && gap < 430) ? 2 : 0;
        st.pos = clamp(st.pos + 8.5 + bonus, -100, 100);
        st.lastKey = k; st.lastTime = now;
        setNext(k === 'a' ? 'd' : 'a');
        flashBtn(k);
        api.audio.blip(k === 'a' ? 280 : 330);
        updateArm();
        if (st.pos >= 100) winRound();
      }
      function winRound(){
        if (st.roundOver) return;
        st.roundOver = true; st.active = false;
        st.wins++;
        pips[st.round - 1].className = 'win';
        api.audio.good();
        if (st.wins >= 2){ finishMatch(); return; }
        showCallout('PIN!', 'good', 1050);
        resolveTimer = setTimeout(function(){ startRound(st.round + 1); }, reduceMotion ? 600 : 1250);
      }
      function loseRound(){
        if (st.roundOver) return;
        st.roundOver = true; st.active = false;
        st.losses++;
        pips[st.round - 1].className = 'lose';
        api.audio.bad();
        if (st.losses >= 2){ failMatch(); return; }
        showCallout('EARL TAKES IT', 'bad', 1050);
        resolveTimer = setTimeout(function(){ startRound(st.round + 1); }, reduceMotion ? 600 : 1250);
      }
      function finishMatch(){
        if (st.won || st.done) return;
        st.won = true; st.active = false; st.roundOver = true;
        clearTimeout(roundStartTimer); clearTimeout(resolveTimer);
        cancelAnimationFrame(rafId); rafId = 0;
        st.pos = 100; updateArm();
        showCallout('FINNY WINS!', 'good', 0);
        api.audio.good();
        clearTimeout(finishTimer);
        finishTimer = setTimeout(function(){
          clearTimeout(calloutTimer); ac.abort(); clearActive(); resolve();
        }, reduceMotion ? 420 : 1150);
      }
      function failMatch(){
        st.done = true; st.active = false; st.roundOver = true;
        cancelAnimationFrame(rafId); rafId = 0;
        showCallout('BIG EARL WINS', 'bad', 0);
        controls.classList.add('failed');
        retry.hidden = false;
      }
      function rematch(){
        clearTimeout(calloutTimer); clearTimeout(roundStartTimer); clearTimeout(resolveTimer);
        st.done = false; st.won = false; st.wins = 0; st.losses = 0; st.round = 1; st.pos = 0; st.lastKey = null; st.roundOver = false; st.active = false;
        pips.forEach(function(p){ p.className = ''; });
        hideCallout();
        controls.classList.remove('failed');
        retry.hidden = true;
        updateArm();
        startLoop();
        startRound(1);
      }

      armA.addEventListener('click', function(){ heave('a'); }, { signal: sig });
      armD.addEventListener('click', function(){ heave('d'); }, { signal: sig });
      again.addEventListener('click', rematch, { signal: sig });
      window.addEventListener('keydown', function(e){
        if (GF.overlayOpen || e.repeat) return;
        var k = e.key.toLowerCase();
        var which = (k === 'a' || e.code === 'ArrowLeft') ? 'a' : ((k === 'd' || e.code === 'ArrowRight') ? 'd' : '');
        if (!which) return;
        if (e.target && e.target.closest && e.target.closest('#armControls')){
          if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') e.preventDefault();
        } else {
          e.preventDefault();
        }
        if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') e.preventDefault();
        heave(which);
      }, { signal: sig });

      setActive('arm', finishMatch, function(){ return { round: st.round, wins: st.wins, losses: st.losses, pos: st.pos, active: st.active, roundOver: st.roundOver, done: st.done, won: st.won }; });
      startLoop();
      startRound(1);
    });
  };

  /* ============================================================
     CHAPTER 4 — BONE HOLLOW DIG
     Dig squares. The number says how many squares away the closest
     buried fossil is (corners count). Find all three.
     ============================================================ */
  games.fossilDig = function(root, api){
    return new Promise(function(resolve){
      var ac = new AbortController(), sig = ac.signal;
      var COLS = 5, ROWS = 4, TOTAL = 20, DIGS = 14;
      var FOSSILS = { tri: { icon: 'tri', name: 'Trilobite' }, ammon: { icon: 'ammon', name: 'Ammonite' }, tooth: { icon: 'tooth', name: 'Shark Tooth' } };
      var cells = [], found = {}, digsLeft = DIGS, dead = false, won = false, busy = false, timers = [];

      root.innerHTML =
        '<div class="mini mini-dig">' +
          '<div class="mini-top">' +
            '<div class="mini-title"><small>CHALLENGE 04 · BONE HOLLOW QUARRY</small><b>BONE TO PICK</b></div>' +
            '<div class="mini-stats">' +
              '<div class="stat-pill">FOUND <b id="digFound">0</b>/3</div>' +
              '<div class="stat-pill count"><small>DIGS LEFT</small><b id="digLeft">14</b></div>' +
            '</div>' +
          '</div>' +
          '<div class="dig-tray" id="digTray" aria-label="Fossils to find">' +
            '<span class="tray-slot" data-fossil="tri">' + GF.icon('tri') + 'Trilobite</span>' +
            '<span class="tray-slot" data-fossil="ammon">' + GF.icon('ammon') + 'Ammonite</span>' +
            '<span class="tray-slot" data-fossil="tooth">' + GF.icon('tooth') + 'Shark Tooth</span>' +
          '</div>' +
          '<div class="dig-wrap">' +
            '<div class="dig-board" id="digBoard" role="group" aria-label="Bone Hollow dig grid"></div>' +
            '<div class="dig-side">' +
              '<div class="dig-prof"><div class="dp-bust">' + GF.bust('june') + '</div><div><div class="dp-name">PROFESSOR JUNE</div></div></div>' +
              '<p class="dig-hint" id="digHint" aria-live="polite"></p>' +
              '<div class="dig-legend"><span><i class="lg-hot"></i>1 away = hot</span><span><i class="lg-warm"></i>2 away = warm</span><span><i class="lg-cold"></i>3+ away = cold</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="mini-bottom dig-bottom">' +
            '<p class="dig-msg" id="digMsg" role="status"></p>' +
            '<button class="btn small gold" id="digReset" type="button" hidden>DIG A FRESH PATCH</button>' +
          '</div>' +
        '</div>';

      var board = $('digBoard'), digsEl = $('digLeft'), foundEl = $('digFound'), hintEl = $('digHint'), msgEl = $('digMsg'), resetBtn = $('digReset');
      var slots = [].slice.call(root.querySelectorAll('.tray-slot'));

      function later(fn, ms){
        var id = setTimeout(function(){ timers = timers.filter(function(t){ return t !== id; }); fn(); }, ms);
        timers.push(id); return id;
      }
      function foundCount(){ return Object.keys(found).length; }
      function nearestFossil(index){
        var r = Math.floor(index / COLS), c = index % COLS, best = 99;
        for (var i = 0; i < TOTAL; i++){
          var f = cells[i].fossil;
          if (!f || found[f]) continue;
          var d = Math.max(Math.abs(Math.floor(i / COLS) - r), Math.abs((i % COLS) - c));
          if (d < best) best = d;
        }
        return best;
      }
      function layout(){
        cells = []; found = {}; digsLeft = DIGS; dead = false; won = false; busy = false;
        var idxs = shuffle(Array.from({ length: TOTAL }, function(_, i){ return i; })).slice(0, 3);
        var keys = shuffle(['tri', 'ammon', 'tooth']);
        for (var i = 0; i < TOTAL; i++) cells.push({ fossil: null, revealed: false });
        idxs.forEach(function(idx, k){ cells[idx].fossil = keys[k]; });
        var html = '';
        for (var j = 0; j < TOTAL; j++){
          var r = Math.floor(j / COLS) + 1, c = (j % COLS) + 1;
          html += '<button class="dig-tile" type="button" data-i="' + j + '" aria-label="Dig square, row ' + r + ', column ' + c + '"><span class="dust">DIG</span></button>';
        }
        board.innerHTML = html;
        slots.forEach(function(s){ s.classList.remove('got'); });
        digsEl.textContent = digsLeft; foundEl.textContent = '0'; msgEl.innerHTML = '';
        resetBtn.hidden = true;
        hintEl.textContent = 'Fourteen digs. Three fossils. The number on a square tells you how many squares away the nearest buried fossil is — corners count.';
      }
      function dig(index){
        if (busy || dead || won) return;
        var cell = cells[index];
        if (!cell || cell.revealed || digsLeft <= 0) return;
        busy = true; cell.revealed = true; digsLeft--;
        var tile = board.querySelector('[data-i="' + index + '"]');
        tile.classList.add('revealed', 'pop');
        if (cell.fossil){
          var f = FOSSILS[cell.fossil];
          found[cell.fossil] = true;
          tile.classList.add('found');
          tile.innerHTML = '<svg class="ico td-ico" aria-hidden="true"><use href="#i-' + f.icon + '"/></svg><span class="td-name">' + f.name + '</span>';
          tile.setAttribute('aria-label', f.name + ' fossil found');
          var slot = root.querySelector('.tray-slot[data-fossil="' + cell.fossil + '"]');
          if (slot) slot.classList.add('got');
          foundEl.textContent = foundCount();
          api.audio.good();
          msgEl.innerHTML = '<b>' + f.name + ' recovered!</b>';
          if (foundCount() >= 3){ hintEl.textContent = 'Trilobite, ammonite, shark tooth. You are a natural, Finny.'; winGame(); busy = false; return; }
          hintEl.textContent = f.name + '! Complete and gorgeous. Keep digging — ' + (3 - foundCount()) + ' to go.';
        } else {
          var d = nearestFossil(index);
          var cls = d <= 1 ? 'hot' : (d <= 2 ? 'warm' : 'cold');
          tile.classList.add(cls);
          tile.innerHTML = '<b class="td-num">' + (d >= 3 ? '3+' : d) + '</b><span class="td-word">' + (d <= 1 ? 'HOT' : (d === 2 ? 'WARM' : 'COLD')) + '</span>';
          tile.setAttribute('aria-label', 'Empty square. ' + (d >= 3 ? 'Three or more' : d) + ' squares from the nearest fossil.');
          api.audio.step();
          if (d <= 1) hintEl.textContent = 'Hot! A fossil is one square away. Check the eight squares around this one.';
          else if (d === 2) hintEl.textContent = 'Warm. The closest fossil is two squares away. Move in closer.';
          else hintEl.textContent = 'Cold. Nothing within two squares. Try a tile nearer the middle.';
        }
        digsEl.textContent = Math.max(0, digsLeft);
        if (digsLeft <= 0 && foundCount() < 3) later(failGame, 420);
        later(function(){ busy = false; tile.classList.remove('pop'); }, 240);
      }
      function winGame(){
        if (won || dead) return;
        won = true; dead = true;
        api.audio.good();
        msgEl.innerHTML = '<b>All three specimens recovered!</b> Professor June is already writing your name on a museum card.';
        later(cleanupResolve, reduceMotion ? 380 : 950);
      }
      function failGame(){
        if (won || dead) return;
        dead = true; busy = false;
        api.audio.bad();
        msgEl.innerHTML = '<b>Out of digs!</b> The noon whistle blows. Brush off and try a fresh patch.';
        resetBtn.hidden = false;
        hintEl.textContent = 'So close. The fossils moved. They do that. Try again.';
      }
      function cleanupResolve(){
        timers.forEach(clearTimeout); timers = [];
        ac.abort(); clearActive(); resolve();
      }

      board.addEventListener('click', function(e){
        var tile = e.target.closest ? e.target.closest('.dig-tile') : null;
        if (!tile) return;
        dig(parseInt(tile.getAttribute('data-i'), 10));
      }, { signal: sig });
      resetBtn.addEventListener('click', layout, { signal: sig });

      setActive('dig', winGame, function(){
        return { digsLeft: digsLeft, found: Object.keys(found), fossils: cells.map(function(c){ return c.fossil; }), dead: dead, won: won };
      });
      layout();
    });
  };

  /* ============================================================
     CHAPTER 5 — ONE DAY, THEY SAID
     Dodge traffic, keep ahead of Officer Opal, reach Earl's lot.
     ============================================================ */
  games.policeChase = function(root, api){
    return new Promise(function(resolve){
      var ac = new AbortController(), sig = ac.signal;
      var DURATION = 24, TRAFFIC_COLORS = ['#8a4a3a', '#3f5d6e', '#c7b184', '#5d5a78', '#7d6c4d', '#4b6b53', '#a05a46'];
      var phase = 'countdown', countdown = 3.0, goTimer = 0, elapsed = 0, gap = 100, damage = 0, bonus = 0;
      var targetLane = 1, px = 0, targetX = 0, tilt = 0, invuln = 0, shake = 0, copX = 0;
      var spawnTimer = 0.55, pickupTimer = 2.8, scroll = 0, obstacles = [], pickups = [], floats = [];
      var rafId = 0, lastTs = 0, finishTimer = null, lastCount = '', touchX = null, started = false;
      var W = 0, H = 0, dpr = 1, roadL = 0, roadR = 0, roadW = 0, laneW = 0, playerY = 0, sideW = 0;

      root.innerHTML =
        '<div class="mini mini-chase">' +
          '<canvas id="chaseCanvas" aria-label="Police chase on a four-lane county road. Dodge traffic and keep ahead of Officer Opal until you reach Big Earl\'s lot."></canvas>' +
          '<div class="chase-flash" id="chaseFlash" aria-hidden="true"></div>' +
          '<div class="chase-hud">' +
            '<div class="chase-meter progress"><small>TO EARL\'S LOT</small><div class="cbar"><i id="chaseProgress"></i></div><b id="chaseDist">1.8 MI</b></div>' +
            '<div class="chase-meter gap" id="chaseGapMeter"><small>OFFICER OPAL · GAP</small><div class="cbar"><i id="chaseGap"></i></div></div>' +
          '</div>' +
          '<div class="chase-count" id="chaseCount" role="status"></div>' +
          '<div class="chase-warn" id="chaseWarn">PULL OVER, FINNY!</div>' +
          '<div class="chase-controls">' +
            '<button class="chase-btn" id="chaseL" type="button" aria-label="Move left"><svg class="ico" aria-hidden="true"><use href="#i-left"/></svg></button>' +
            '<button class="chase-btn" id="chaseR" type="button" aria-label="Move right"><svg class="ico" aria-hidden="true"><use href="#i-right"/></svg></button>' +
          '</div>' +
          '<div class="chase-retry" id="chaseRetry" hidden><b>BUSTED (AGAIN)</b><p>Officer Opal got her bumper to your tailgate. Shake her loose and get that truck home.</p><button class="btn small gold" id="chaseAgain" type="button">TRY THE ROAD AGAIN</button></div>' +
        '</div>';

      var cvs = $('chaseCanvas'), ctx = cvs.getContext('2d');
      var progressEl = $('chaseProgress'), gapEl = $('chaseGap'), gapMeter = $('chaseGapMeter'), distEl = $('chaseDist');
      var countEl = $('chaseCount'), warnEl = $('chaseWarn'), flashEl = $('chaseFlash'), retry = $('chaseRetry'), again = $('chaseAgain');
      var btnL = $('chaseL'), btnR = $('chaseR');

      function laneX(i){ return roadL + laneW * (i + 0.5); }
      function rr(x, y, w, h, r){
        r = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
      }
      function resize(){
        var r = cvs.getBoundingClientRect();
        W = r.width > 10 ? r.width : Math.max(320, window.innerWidth - 20);
        H = r.height > 10 ? r.height : Math.max(420, window.innerHeight - 110);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        roadW = Math.min(W * 0.86, 560);
        roadL = (W - roadW) / 2; roadR = roadL + roadW; laneW = roadW / 4; sideW = roadL;
        playerY = H - clamp(H * 0.21, 112, 164);
        targetX = laneX(targetLane);
        if (!started || phase !== 'running'){ px = targetX; copX = px; }
      }
      function currentGap(){ return clamp(100 - 1.4 * elapsed - damage + bonus, 0, 100); }
      function float(text, x, y, color){ floats.push({ text: text, x: x, y: y, life: 0.95, color: color }); }
      function updateHud(){
        var prog = clamp(elapsed / DURATION, 0, 1);
        progressEl.style.width = (prog * 100) + '%';
        distEl.textContent = Math.max(0, 1.8 * (1 - prog)).toFixed(1) + ' MI';
        gapEl.style.width = clamp(gap, 0, 100) + '%';
        var low = gap < 30 && phase === 'running';
        gapMeter.classList.toggle('low', low);
        warnEl.classList.toggle('show', gap < 28 && phase === 'running');
      }
      function updateCount(){
        if (phase === 'countdown'){
          var txt = String(Math.max(1, Math.ceil(countdown)));
          if (txt !== lastCount){
            lastCount = txt; countEl.textContent = txt; countEl.style.fontSize = ''; countEl.classList.add('show');
            api.audio.blip(360);
          }
        } else if (phase === 'running' && goTimer > 0){
          if (lastCount !== 'GO!'){
            lastCount = 'GO!'; countEl.textContent = 'GO!'; countEl.style.fontSize = 'clamp(64px,14vw,132px)'; countEl.classList.add('show');
          }
        } else if (lastCount){
          lastCount = ''; countEl.classList.remove('show');
          warnEl.classList.toggle('show', gap < 28 && phase === 'running');
        }
      }
      function resetRun(){
        cancelAnimationFrame(rafId); clearTimeout(finishTimer);
        phase = 'countdown'; countdown = 3.0; goTimer = 0; elapsed = 0; gap = 100; damage = 0; bonus = 0;
        targetLane = 1; targetX = laneX(1); px = targetX; copX = px; tilt = 0; invuln = 0; shake = 0;
        spawnTimer = 0.55; pickupTimer = 2.8; scroll = 0; obstacles = []; pickups = []; floats = [];
        lastTs = 0; lastCount = ''; touchX = null; started = true;
        retry.hidden = true; flashEl.classList.remove('hit'); countEl.classList.remove('show'); countEl.style.fontSize = '';
        countEl.textContent = '3'; lastCount = '3'; countEl.classList.add('show');
        updateHud(); updateCount();
        rafId = requestAnimationFrame(frame);
      }
      function frame(ts){
        if (!lastTs) lastTs = ts;
        var dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        if (phase === 'countdown'){
          countdown -= dt;
          scroll += 240 * dt;
          targetX = laneX(targetLane);
          px += (targetX - px) * Math.min(1, dt * 14);
          tilt += ((clamp((targetX - px) / laneW, -1, 1)) - tilt) * Math.min(1, dt * 12);
          copX = px;
          if (countdown <= 0){
            phase = 'running'; goTimer = 0.85; lastCount = ''; api.audio.good();
          }
          updateCount();
          draw(dt);
          rafId = requestAnimationFrame(frame);
          return;
        }
        if (phase === 'running'){
          updateRun(dt);
          if (phase === 'running' || phase === 'won') draw(dt);
          if (phase === 'running') rafId = requestAnimationFrame(frame);
        }
      }
      function updateRun(dt){
        elapsed += dt;
        var t = clamp(elapsed / DURATION, 0, 1);
        if (goTimer > 0) goTimer = Math.max(0, goTimer - dt);
        invuln = Math.max(0, invuln - dt);
        shake = Math.max(0, shake - dt * 46);
        gap = currentGap();
        if (gap <= 0){ triggerBusted(); return; }
        if (elapsed >= DURATION){ winRun(); return; }

        targetX = laneX(targetLane);
        px += (targetX - px) * (1 - Math.exp(-dt * 15));
        tilt += ((clamp((targetX - px) / laneW, -1, 1)) - tilt) * (1 - Math.exp(-dt * 12));
        copX += (px - copX) * (1 - Math.exp(-dt * 4.5));
        scroll += (360 + 75 * t) * dt;

        spawnTimer -= dt;
        if (spawnTimer <= 0){
          spawnObstacle(t);
          spawnTimer = rand(0.82 - 0.30 * t, 1.12 - 0.36 * t);
        }
        pickupTimer -= dt;
        if (pickupTimer <= 0){
          spawnPickup();
          pickupTimer = rand(3.1, 4.7);
        }

        for (var fi = floats.length - 1; fi >= 0; fi--){
          floats[fi].life -= dt; floats[fi].y -= 34 * dt;
          if (floats[fi].life <= 0) floats.splice(fi, 1);
        }
        for (var oi = 0; oi < obstacles.length; oi++){
          var o = obstacles[oi];
          if (o.dead) continue;
          o.y += o.speed * dt;
          if (o.y > H + 140){ o.dead = true; continue; }
          if (invuln <= 0 && Math.abs(px - laneX(o.lane)) < laneW * 0.55 && Math.abs(playerY - o.y) < 72){
            o.dead = true;
            hitObstacle(o);
            if (phase !== 'running') return;
          }
        }
        obstacles = obstacles.filter(function(o){ return !o.dead; });
        for (var pi = 0; pi < pickups.length; pi++){
          var p = pickups[pi];
          if (p.dead) continue;
          p.y += 275 * dt; p.spin += dt * 3.4;
          if (p.y > H + 80){ p.dead = true; continue; }
          if (!p.got && Math.abs(px - laneX(p.lane)) < laneW * 0.5 && Math.abs(playerY - p.y) < 56){
            p.got = true; p.dead = true;
            bonus = Math.min(44, bonus + 15);
            gap = currentGap();
            api.audio.good();
            float('GAP +', laneX(p.lane), playerY - 46, '#ffe2a3');
          }
        }
        pickups = pickups.filter(function(p){ return !p.dead; });
        gap = currentGap();
        if (gap <= 0){ triggerBusted(); return; }
        updateHud(); updateCount();
      }
      function spawnObstacle(t){
        var free = [], occupied = 0;
        for (var l = 0; l < 4; l++){
          var blocked = false;
          for (var i = 0; i < obstacles.length; i++){
            var o = obstacles[i];
            if (!o.dead && o.lane === l && o.y > -235 && o.y < playerY + 95){ blocked = true; break; }
          }
          if (blocked) occupied++; else free.push(l);
        }
        if (occupied >= 2 || free.length === 0) return;
        var isVan = Math.random() < 0.26;
        obstacles.push({
          lane: pick(free), y: -120, type: isVan ? 'van' : 'car',
          h: isVan ? 114 : 88, wFrac: isVan ? 0.62 : 0.56,
          speed: rand(235, 285) + t * 32, color: pick(TRAFFIC_COLORS)
        });
      }
      function spawnPickup(){
        var free = [];
        for (var l = 0; l < 4; l++){
          var blocked = false;
          for (var i = 0; i < obstacles.length; i++){
            var o = obstacles[i];
            if (!o.dead && o.lane === l && o.y > -280 && o.y < playerY + 110){ blocked = true; break; }
          }
          if (!blocked) free.push(l);
        }
        if (!free.length) return;
        pickups.push({ lane: pick(free), y: -26, spin: rand(0, 6), got: false, dead: false });
      }
      function hitObstacle(o){
        damage = Math.min(100, damage + 26);
        invuln = 1.15; shake = 15;
        flashEl.classList.remove('hit'); void flashEl.offsetWidth; flashEl.classList.add('hit');
        api.audio.hit();
        float('CRUNCH!', laneX(o.lane), playerY - 54, '#ffb3aa');
        gap = currentGap();
        if (gap <= 0) triggerBusted();
      }
      function triggerBusted(){
        if (phase === 'busted' || phase === 'won') return;
        phase = 'busted'; gap = 0;
        cancelAnimationFrame(rafId); rafId = 0;
        countEl.classList.remove('show'); warnEl.classList.remove('show');
        updateHud();
        api.audio.bad();
        retry.hidden = false;
      }
      function winRun(){
        if (phase === 'won') return;
        phase = 'won'; updateHud(); updateCount();
        cancelAnimationFrame(rafId); rafId = 0;
        warnEl.classList.remove('show');
        countEl.textContent = 'SAFE!'; countEl.style.fontSize = 'clamp(58px,15vw,132px)'; countEl.classList.add('show');
        api.audio.good();
        clearTimeout(finishTimer);
        finishTimer = setTimeout(cleanupResolve, reduceMotion ? 480 : 950);
      }
      function forceWin(){
        if (phase === 'won') return;
        if (phase !== 'running'){ phase = 'running'; updateHud(); }
        elapsed = DURATION; gap = Math.max(gap, 20); updateHud(); winRun();
      }
      function cleanupResolve(){
        cancelAnimationFrame(rafId); rafId = 0; clearTimeout(finishTimer);
        ac.abort(); clearActive(); resolve();
      }
      function move(dir){
        if (phase !== 'running') return;
        var next = clamp(targetLane + dir, 0, 3);
        if (next === targetLane) return;
        targetLane = next;
        api.audio.step();
      }

      /* ---------- drawing ---------- */
      function draw(dt){
        ctx.save();
        if (shake > 0.2) ctx.translate(rand(-shake, shake) * 0.35, rand(-shake, shake) * 0.35);
        var g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0c1a1b'); g.addColorStop(0.5, '#13271d'); g.addColorStop(1, '#09160f');
        ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
        var band = 92, boff = scroll % band;
        ctx.fillStyle = 'rgba(255,255,255,.024)';
        for (var by = -band + boff; by < H + band; by += band) ctx.fillRect(-20, by, W + 40, band * 0.5);
        drawScenery();
        // road
        ctx.fillStyle = '#1a2028'; ctx.fillRect(roadL - 9, -20, roadW + 18, H + 40);
        var rg = ctx.createLinearGradient(roadL, 0, roadR, 0);
        rg.addColorStop(0, '#252b35'); rg.addColorStop(0.5, '#2f3541'); rg.addColorStop(1, '#242a34');
        ctx.fillStyle = rg; ctx.fillRect(roadL, -20, roadW, H + 40);
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(roadL, -20, 9, H + 40); ctx.fillRect(roadR - 9, -20, 9, H + 40);
        ctx.fillStyle = 'rgba(232,217,184,.55)'; ctx.fillRect(roadL + 15, -20, 4, H + 40); ctx.fillRect(roadR - 19, -20, 4, H + 40);
        var dashGap = 74, dashLen = 40, doff = scroll % dashGap;
        ctx.fillStyle = 'rgba(243,234,216,.68)';
        for (var l = 1; l < 4; l++){
          var dx = roadL + laneW * l - 3;
          for (var dy = -dashGap + doff; dy < H + dashGap; dy += dashGap){ rr(dx, dy, 6, dashLen, 3); ctx.fill(); }
        }
        for (var i = 0; i < pickups.length; i++) drawStarToken(pickups[i]);
        for (var oi = 0; oi < obstacles.length; oi++){
          var o = obstacles[oi];
          if (!o.dead) drawCar(laneX(o.lane), o.y, o);
        }
        if (!(invuln > 0 && Math.floor(invuln * 14) % 2 === 0)) drawPlayerTruck();
        var copY = playerY + 70 + clamp(gap, 0, 100) * 1.55;
        if (copY < H + 130) drawCop(copX, copY);
        for (var fi = 0; fi < floats.length; fi++){
          var f = floats[fi];
          ctx.save();
          ctx.globalAlpha = clamp(f.life / 0.9, 0, 1);
          ctx.font = '800 22px system-ui,-apple-system,Segoe UI,sans-serif';
          ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,10,16,.86)';
          ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
          ctx.restore();
        }
        if (phase === 'running' && (gap < 30 || invuln > 0)){
          var pulse = (Math.sin(performance.now() / 95) + 1) / 2;
          var blue = Math.floor(performance.now() / 180) % 2 === 0;
          var vg = ctx.createRadialGradient(W / 2, H * 0.8, H * 0.18, W / 2, H * 0.8, Math.max(W, H) * 0.85);
          vg.addColorStop(0, 'rgba(0,0,0,0)');
          vg.addColorStop(1, blue ? 'rgba(60,120,220,' + (0.22 + 0.2 * pulse) + ')' : 'rgba(200,40,60,' + (0.22 + 0.2 * pulse) + ')');
          ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
      }
      function drawScenery(){
        if (sideW < 24) return;
        var seg = 188, off = scroll % seg;
        for (var y = -seg + off; y < H + seg; y += seg){
          drawTree(clamp(roadL * 0.48, 14, W), y + 28, 0.78 + 0.12 * Math.sin(y * 0.011));
          drawTree(clamp(roadR + sideW * 0.55, roadR + 14, W - 12), y + 118, 0.82 + 0.12 * Math.cos(y * 0.013));
        }
        if (sideW > 44){
          var pSeg = 270, poff = scroll % pSeg;
          for (var py = -pSeg + poff; py < H + pSeg; py += pSeg){
            drawPole(roadL - 17, py, 1);
            drawPole(roadR + 17, py + 135, -1);
          }
        }
        if (sideW > 150){
          var sSeg = 860, soff = (scroll + 300) % sSeg;
          for (var sy = -sSeg + soff; sy < H + sSeg; sy += sSeg){
            drawBillboard(roadR + sideW * 0.5, sy + 210);
            drawBillboard(roadL - sideW * 0.5, sy + 640, true);
          }
        }
      }
      function drawTree(x, y, s){
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x + 5, y + 22 * s, 28 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2a1f16'; ctx.fillRect(x - 4 * s, y + 2 * s, 8 * s, 26 * s);
        ctx.fillStyle = '#153124'; ctx.beginPath(); ctx.arc(x, y - 8 * s, 28 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1c3d2a'; ctx.beginPath(); ctx.arc(x - 15 * s, y + 2 * s, 19 * s, 0, Math.PI * 2); ctx.arc(x + 16 * s, y + 3 * s, 18 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#285035'; ctx.beginPath(); ctx.arc(x - 7 * s, y - 17 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      function drawPole(x, y, side){
        ctx.save();
        ctx.strokeStyle = '#1d1611'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x, y + 32); ctx.stroke();
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 20 * side, y - 16); ctx.lineTo(x + 20 * side, y - 16); ctx.stroke();
        ctx.restore();
      }
      function drawBillboard(x, y, flip){
        ctx.save();
        if (flip){ ctx.translate(x, y); ctx.rotate(Math.PI); ctx.translate(-x, -y); }
        ctx.fillStyle = '#221a14'; ctx.fillRect(x - 5, y + 14, 10, 44);
        rr(x - 74, y - 34, 148, 54, 6); ctx.fillStyle = '#e8d7b1'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#2a1d14'; ctx.stroke();
        ctx.fillStyle = '#8f1f25'; ctx.font = '800 18px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('EARL\'S LOT', x, y - 9);
        ctx.fillStyle = '#3a2a1a'; ctx.font = '700 10px system-ui,sans-serif'; ctx.fillText('TRUCKS · TIRES · ARM WRESTLING', x, y + 6);
        ctx.restore();
      }
      function drawCar(cx, cy, o){
        var w = laneW * o.wFrac, h = o.h;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.34)'; ctx.beginPath(); ctx.ellipse(cx + 4, cy + 8, w * 0.56, h * 0.48, 0, 0, Math.PI * 2); ctx.fill();
        rr(cx - w / 2, cy - h / 2, w, h, w * 0.22); ctx.fillStyle = o.color; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0c0f14'; ctx.stroke();
        // rear window
        rr(cx - w * 0.34, cy - h * 0.34, w * 0.68, h * (o.type === 'van' ? 0.17 : 0.25), 5); ctx.fillStyle = 'rgba(14,24,37,.88)'; ctx.fill();
        ctx.fillStyle = 'rgba(160,200,235,.24)'; rr(cx - w * 0.29, cy - h * 0.31, w * 0.25, h * 0.06, 2); ctx.fill();
        if (o.type === 'van'){
          rr(cx - w * 0.38, cy - h * 0.12, w * 0.76, h * 0.48, 4); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx, cy - h * 0.12); ctx.lineTo(cx, cy + h * 0.36); ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - w * 0.38, cy + h * 0.14); ctx.lineTo(cx + w * 0.38, cy + h * 0.14); ctx.stroke();
        }
        // mirrors
        ctx.fillStyle = o.color; rr(cx - w * 0.58, cy - h * 0.2, w * 0.11, 9, 3); ctx.fill(); rr(cx + w * 0.47, cy - h * 0.2, w * 0.11, 9, 3); ctx.fill();
        // taillights + bumper
        ctx.fillStyle = '#ff5a52'; rr(cx - w * 0.42, cy + h * 0.31, w * 0.22, 9, 4); ctx.fill(); rr(cx + w * 0.2, cy + h * 0.31, w * 0.22, 9, 4); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.15)'; rr(cx - w * 0.44, cy + h * 0.43, w * 0.88, 6, 3); ctx.fill();
        ctx.restore();
      }
      function drawPlayerTruck(){
        var w = laneW * 0.62, h = 104;
        ctx.save();
        ctx.translate(px, playerY); ctx.rotate(tilt * 0.1);
        // headlight wash
        ctx.fillStyle = 'rgba(255,230,160,.07)';
        ctx.beginPath(); ctx.moveTo(-w * 0.32, -h * 0.46); ctx.lineTo(-w * 1.05, -h * 1.55); ctx.lineTo(w * 1.05, -h * 1.55); ctx.lineTo(w * 0.32, -h * 0.46); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.36)'; ctx.beginPath(); ctx.ellipse(3, 7, w * 0.58, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        // body
        rr(-w / 2, -h / 2, w, h, w * 0.18); ctx.fillStyle = '#9fbd4c'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#17200b'; ctx.stroke();
        // bed cavity
        rr(-w * 0.4, h * 0.03, w * 0.8, h * 0.37, 6); ctx.fillStyle = '#3c4a23'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#1a230d'; ctx.stroke();
        // the bike, still in one piece
        ctx.strokeStyle = '#f1e8cf'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(-w * 0.18, h * 0.22, w * 0.12, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.07, h * 0.22, w * 0.12, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-w * 0.18, h * 0.22); ctx.lineTo(-w * 0.04, h * 0.12); ctx.lineTo(w * 0.07, h * 0.22); ctx.lineTo(-w * 0.09, h * 0.22); ctx.closePath(); ctx.stroke();
        // fossil crate
        ctx.fillStyle = '#b98a5b'; rr(w * 0.13, h * 0.08, w * 0.24, h * 0.22, 3); ctx.fill(); ctx.strokeStyle = '#2a1a0f'; ctx.lineWidth = 2; ctx.stroke();
        // cab
        rr(-w * 0.4, -h * 0.46, w * 0.8, h * 0.44, w * 0.16); ctx.fillStyle = '#aecb5d'; ctx.fill(); ctx.strokeStyle = '#17200b'; ctx.lineWidth = 3; ctx.stroke();
        // front windshield + rear glass
        rr(-w * 0.28, -h * 0.39, w * 0.56, h * 0.1, 4); ctx.fillStyle = 'rgba(14,24,37,.88)'; ctx.fill();
        rr(-w * 0.28, -h * 0.17, w * 0.56, h * 0.1, 4); ctx.fill();
        ctx.fillStyle = 'rgba(170,205,235,.25)'; rr(-w * 0.24, -h * 0.37, w * 0.2, h * 0.035, 2); ctx.fill();
        // tailgate + lights
        ctx.fillStyle = 'rgba(255,255,255,.42)'; rr(-w * 0.1, h * 0.44, w * 0.2, 5, 2); ctx.fill();
        ctx.fillStyle = '#ff5a52'; rr(-w * 0.44, h * 0.38, w * 0.19, 9, 4); ctx.fill(); rr(w * 0.25, h * 0.38, w * 0.19, 9, 4); ctx.fill();
        ctx.restore();
      }
      function drawCop(cx, cy){
        var w = laneW * 0.58, h = 88;
        var flash = Math.floor(performance.now() / 125) % 2 === 0;
        ctx.save();
        ctx.fillStyle = flash ? 'rgba(80,150,255,.2)' : 'rgba(255,70,80,.2)';
        ctx.beginPath(); ctx.ellipse(cx, cy, w * 1.1, h * 0.95, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.36)'; ctx.beginPath(); ctx.ellipse(cx + 3, cy + 7, w * 0.58, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        rr(cx - w / 2, cy - h / 2, w, h, w * 0.2); ctx.fillStyle = '#e7e2d6'; ctx.fill(); ctx.lineWidth = 3.2; ctx.strokeStyle = '#0c1220'; ctx.stroke();
        // hood
        rr(cx - w * 0.4, cy - h * 0.45, w * 0.8, h * 0.3, 7); ctx.fillStyle = '#1f3552'; ctx.fill();
        // windshield
        rr(cx - w * 0.33, cy - h * 0.15, w * 0.66, h * 0.15, 5); ctx.fillStyle = 'rgba(14,24,37,.9)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 2; ctx.stroke();
        // headlights + grille
        ctx.fillStyle = '#fff0b8'; rr(cx - w * 0.42, cy - h * 0.47, w * 0.2, 8, 4); ctx.fill(); rr(cx + w * 0.22, cy - h * 0.47, w * 0.2, 8, 4); ctx.fill();
        ctx.fillStyle = '#0d1727'; rr(cx - w * 0.14, cy - h * 0.37, w * 0.28, 8, 3); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '800 ' + Math.max(8, w * 0.12) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('COUNTY', cx, cy - h * 0.21);
        // roof light bar
        rr(cx - w * 0.43, cy + h * 0.04, w * 0.86, 14, 5); ctx.fillStyle = '#121822'; ctx.fill();
        ctx.fillStyle = flash ? '#58a6ff' : '#ff4d55'; rr(cx - w * 0.4, cy + h * 0.06, w * 0.38, 9, 3); ctx.fill();
        ctx.fillStyle = flash ? '#ff4d55' : '#58a6ff'; rr(cx + w * 0.02, cy + h * 0.06, w * 0.38, 9, 3); ctx.fill();
        ctx.restore();
      }
      function drawStarToken(p){
        var x = laneX(p.lane), y = p.y;
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = 'rgba(255,214,124,.16)'; ctx.beginPath(); ctx.arc(0, 0, 29 + Math.sin(p.spin * 2) * 5, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(p.spin);
        ctx.beginPath();
        for (var i = 0; i < 10; i++){
          var r = i % 2 === 0 ? 20 : 9, a = (Math.PI / 5) * i - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fillStyle = '#ffd67c'; ctx.fill(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#5a3a12'; ctx.stroke();
        ctx.restore();
      }

      /* ---------- controls ---------- */
      function bindHold(btn, dir){
        var holdTimer = null, repeatTimer = null;
        function stop(){ clearTimeout(holdTimer); clearInterval(repeatTimer); holdTimer = repeatTimer = null; btn.classList.remove('hit'); }
        btn.addEventListener('pointerdown', function(e){
          e.preventDefault();
          btn.classList.add('hit'); move(dir);
          clearTimeout(holdTimer); clearInterval(repeatTimer);
          holdTimer = setTimeout(function(){ repeatTimer = setInterval(function(){ move(dir); }, 180); }, 320);
        }, { signal: sig });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function(ev){ btn.addEventListener(ev, stop, { signal: sig }); });
        window.addEventListener('blur', stop, { signal: sig });
        btn.addEventListener('click', function(e){ if (e.detail === 0) move(dir); }, { signal: sig });
      }
      window.addEventListener('keydown', function(e){
        if (GF.overlayOpen || phase !== 'running') return;
        var k = e.key;
        var dir = (k === 'ArrowLeft' || k === 'a' || k === 'A') ? -1 : ((k === 'ArrowRight' || k === 'd' || k === 'D') ? 1 : 0);
        if (!dir) return;
        e.preventDefault();
        if (e.repeat) return;
        move(dir);
      }, { signal: sig });
      cvs.addEventListener('pointerdown', function(e){
        if (phase !== 'running') return;
        touchX = e.clientX;
      }, { signal: sig });
      cvs.addEventListener('pointerup', function(e){
        if (touchX == null) return;
        var dx = e.clientX - touchX; touchX = null;
        if (Math.abs(dx) > 24) move(dx < 0 ? -1 : 1);
      }, { signal: sig });
      cvs.addEventListener('pointercancel', function(){ touchX = null; }, { signal: sig });
      window.addEventListener('resize', function(){ resize(); }, { signal: sig });
      again.addEventListener('click', function(){ if (phase === 'busted') resetRun(); }, { signal: sig });
      bindHold(btnL, -1); bindHold(btnR, 1);

      setActive('chase', forceWin, function(){
        return { phase: phase, elapsed: elapsed, gap: gap, lane: targetLane, invuln: invuln, damage: damage, bonus: bonus,
          obstacles: obstacles.map(function(o){ return { lane: o.lane, y: Math.round(o.y), type: o.type }; }), pickups: pickups.length, playerX: Math.round(px), W: W, H: H, playerY: playerY };
      });
      resize();
      resetRun();
    });
  };

  /* ============================================================
     CHAPTER 6 — THE MAKE-IT-RIGHT SUPPER
     Pick a gift, then tap who it belongs to. Five for five.
     ============================================================ */
  games.makeItRight = function(root, api){
    return new Promise(function(resolve){
      var ac = new AbortController(), sig = ac.signal;
      var people = [
        { id: 'ruby', name: 'Aunt Ruby', bubble: '"I just want my bingo jar whole, Finny."' },
        { id: 'peg', name: 'Ranger Peg', bubble: '"That bike was meant for the kids\' derby."' },
        { id: 'june', name: 'Professor June', bubble: '"My trilobite belongs in a museum."' },
        { id: 'earl', name: 'Big Earl', bubble: '"My truck still smells like your air freshener."' },
        { id: 'opal', name: 'Officer Opal', bubble: '"I had paperwork because of you."' }
      ];
      var gifts = [
        { id: 'cash', to: 'ruby', icon: 'cash', title: '$12 in an envelope', note: 'The ten, plus $2 interest' },
        { id: 'bike', to: 'peg', icon: 'bike', title: 'The Buzzard, detailed', note: 'Washed, greased, new bell' },
        { id: 'trilobite', to: 'june', icon: 'tri', title: 'Trilobite, mounted', note: 'Labeled, polished, bow on top' },
        { id: 'truck', to: 'earl', icon: 'truck', title: 'Full tank + a favor', note: 'Scratch buffed out, thank-you note' },
        { id: 'pie', to: 'opal', icon: 'pie', title: 'Apology pie + $20', note: 'For the county\'s wasted time' }
      ];
      var reactions = {
        ruby: 'I got my ten dollars back, plus interest. Well, I\'ll be — Ahh, I just got Finny\'ed! The good kind.',
        peg: 'Washed, greased, and a new bell on The Buzzard. Ahh, I just got Finny\'ed — and I ain\'t even mad.',
        june: 'Look at that label. Look at that bow. I forgive you, Finny. Ahh, I just got Finny\'ed!',
        earl: 'A full tank and my scratch is gone. You\'re still a knucklehead. Ahh, I just got Finny\'ed!',
        opal: 'Apology pie and twenty dollars for the county\'s time. I\'ll file this under \'unusual.\' Ahh, I just got Finny\'ed!'
      };
      var wrong = {
        ruby: 'That is not mine, sugar. Check the tag.',
        peg: 'Does that look like a bike to you, hon?',
        june: 'I would remember that in my collection.',
        earl: 'I drive a pickup, Finny.',
        opal: 'I am not signing for that.'
      };
      var selected = null, busy = false, done = false, returned = {};

      var peopleHTML = people.map(function(p){
        return '<button class="person-card" type="button" data-person="' + p.id + '" aria-label="Give a gift to ' + p.name + '">' +
          '<span class="pc-ok" aria-hidden="true">' + GF.icon('check') + '</span>' +
          '<span class="pc-bust">' + GF.bust(p.id) + '</span>' +
          '<span class="pc-name">' + p.name + '</span>' +
          '<span class="pc-role">' + GF.speakers[p.id].role + '</span>' +
          '<span class="pc-bubble">' + p.bubble + '</span>' +
        '</button>';
      }).join('');
      var giftsHTML = gifts.map(function(g){
        return '<button class="gift-card" type="button" data-gift="' + g.id + '" aria-pressed="false" aria-label="' + g.title + ' — ' + g.note + '">' +
          '<span class="gc-ico" aria-hidden="true">' + GF.icon(g.icon) + '</span>' +
          '<b>' + g.title + '</b><small>' + g.note + '</small>' +
        '</button>';
      }).join('');

      root.innerHTML =
        '<div class="mini mini-potluck">' +
          '<div class="mini-top">' +
            '<div class="mini-title"><small>FINALE · AUNT RUBY\'S BACKYARD</small><b>THE MAKE-IT-RIGHT SUPPER</b></div>' +
            '<div class="mini-stats"><div class="stat-pill">RETURNED <b id="potluckCount">0</b>/5</div></div>' +
          '</div>' +
          '<div class="potluck-people" id="potluckPeople">' + peopleHTML + '</div>' +
          '<p class="potluck-say" id="potluckSay" aria-live="polite"><b>FINNY</b>Pick a gift from the tray, then tap who it belongs to.</p>' +
          '<div class="potluck-tray-wrap">' +
            '<div class="tray-head"><b>YOUR TRAY</b><span>Five gifts. Five people. No tricks this time.</span></div>' +
            '<div class="potluck-tray" id="potluckTray">' + giftsHTML + '</div>' +
          '</div>' +
        '</div>';

      var peopleEl = $('potluckPeople'), trayEl = $('potluckTray'), sayEl = $('potluckSay'), countEl = $('potluckCount');

      function setSay(who, text){
        sayEl.innerHTML = '<b>' + who + '</b>' + text;
      }
      function updateCount(){ countEl.textContent = Object.keys(returned).length; }
      function selectGift(id){
        if (busy || done) return;
        var g = gifts.filter(function(x){ return x.id === id; })[0];
        if (!g || returned[g.to]) return;
        selected = (selected === id) ? null : id;
        api.audio.blip(selected ? 470 : 300);
        [].slice.call(trayEl.querySelectorAll('.gift-card')).forEach(function(b){
          var on = b.getAttribute('data-gift') === selected;
          b.classList.toggle('selected', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (selected) setSay('FINNY', '“' + g.title + '.” Now, who does that belong to?');
        else setSay('FINNY', 'Pick a gift from the tray, then tap who it belongs to.');
      }
      async function onPerson(id){
        if (busy || done) return;
        var p = people.filter(function(x){ return x.id === id; })[0];
        var btn = peopleEl.querySelector('.person-card[data-person="' + id + '"]');
        if (!p || !btn) return;
        if (returned[id]){ setSay(p.name.toUpperCase(), 'Already squared up. Next!'); return; }
        if (!selected){
          btn.classList.add('pick');
          setTimeout(function(){ btn.classList.remove('pick'); }, 380);
          api.audio.blip(250);
          setSay('FINNY', 'Pick a gift from the tray first.');
          return;
        }
        var g = gifts.filter(function(x){ return x.id === selected; })[0];
        if (g.to !== id){
          btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong');
          setTimeout(function(){ btn.classList.remove('wrong'); }, 420);
          api.audio.bad();
          setSay(p.name.toUpperCase(), wrong[id]);
          return;
        }
        busy = true;
        var giftBtn = trayEl.querySelector('.gift-card[data-gift="' + g.id + '"]');
        giftBtn.classList.remove('selected'); giftBtn.classList.add('used');
        giftBtn.setAttribute('aria-pressed', 'false'); giftBtn.disabled = true;
        btn.classList.add('done'); btn.classList.remove('pick');
        returned[id] = true; selected = null; updateCount();
        api.audio.good();
        setSay('FINNY', '“' + g.title + '.” For ' + p.name + '. No strings attached.');
        await api.say(id, reactions[id]);
        if (done) return;
        if (Object.keys(returned).length >= people.length){ finish(); return; }
        busy = false;
        setSay('FINNY', 'One down. Who is next?');
      }
      async function finish(){
        if (done) return;
        done = true; busy = true;
        setSay('FINNY', 'Everybody is squared up. Finny clears his throat.');
        try {
          await api.say('finny', 'I borrowed a lot from y\'all. I gave it all back. I\'m turning over a new leaf — starting right now.');
          await api.say('ruby', 'Well, I\'m proud of you, honey. But what are you doing with my pie plate?');
          await api.say('finny', 'Just gonna borrow it. For one day. Scout\'s honor.');
          await api.say('ruby', 'You were never a scout, Finny. … Ahh, I just got Finny\'ed!');
        } catch (e){}
        ac.abort(); clearActive(); resolve();
      }
      function debugSolve(){
        if (done) return;
        done = true; busy = true;
        ac.abort(); clearActive(); resolve();
      }

      trayEl.addEventListener('click', function(e){
        var b = e.target.closest ? e.target.closest('.gift-card') : null;
        if (!b || b.disabled) return;
        selectGift(b.getAttribute('data-gift'));
      }, { signal: sig });
      peopleEl.addEventListener('click', function(e){
        var b = e.target.closest ? e.target.closest('.person-card') : null;
        if (!b) return;
        onPerson(b.getAttribute('data-person')).catch(function(){});
      }, { signal: sig });

      setActive('potluck', debugSolve, function(){ return { selected: selected, returned: Object.keys(returned), busy: busy, done: done }; });
    });
  };

})();

/* daily-glow.js - Daily Glow Challenge.
 * One question per UTC day, the same for everyone (seeded by the date).
 * Streak and today's result stay in localStorage. Glow comes from window.LLGlow (real account only).
 */
(function () {
  "use strict";
  var QUESTIONS = [
    { q: "I have hands but I cannot clap. What am I?", a: ["A clock", "A glove", "A river", "A candle"], c: 0, e: "A clock has two hands, but it cannot clap." },
    { q: "The more you take, the more you leave behind. What do you take?", a: ["Photos", "Footsteps", "Notes", "Sand"], c: 1, e: "Every step you take leaves a footprint behind." },
    { q: "What comes next: 2, 4, 8, 16, ?", a: ["18", "24", "32", "64"], c: 2, e: "Each number is double the one before it: 16 x 2 = 32." },
    { q: "A farmer has 17 sheep. All but 9 run away. How many sheep are left?", a: ["8", "9", "17", "0"], c: 1, e: "\"All but 9\" means every sheep ran away except 9." },
    { q: "What has keys but opens no locks?", a: ["A piano", "A compass", "A battery", "A mirror"], c: 0, e: "A piano has keys that make music, not open doors." },
    { q: "Which planet is called the Red Planet?", a: ["Venus", "Jupiter", "Mars", "Mercury"], c: 2, e: "Iron dust on the surface of Mars makes it look red." },
    { q: "What is the largest ocean on Earth?", a: ["Atlantic", "Indian", "Arctic", "Pacific"], c: 3, e: "The Pacific Ocean covers more area than any other ocean." },
    { q: "How many sides does a hexagon have?", a: ["5", "6", "7", "8"], c: 1, e: "\"Hexa\" means six." },
    { q: "What has to be broken before you can use it?", a: ["An egg", "A key", "A stick", "A cookie"], c: 0, e: "You break the shell to use the egg inside." },
    { q: "What has a head and a tail but no body?", a: ["A snake", "A coin", "A river", "A drum"], c: 1, e: "A coin has a heads side and a tails side." },
    { q: "What gets wetter the more it dries?", a: ["A towel", "A sponge", "A window", "A brush"], c: 0, e: "A towel soaks up water while it dries you off." },
    { q: "Which month has 28 days?", a: ["February", "January", "April", "All of them"], c: 3, e: "Every month has at least 28 days." },
    { q: "I am tall when I am young and short when I am old. What am I?", a: ["A tree", "A candle", "A pencil", "A building"], c: 1, e: "A candle burns down and gets shorter as it ages." },
    { q: "What has one eye but cannot see?", a: ["A needle", "A storm", "A coin", "A lamp"], c: 0, e: "A needle has an eye for thread, not for seeing." },
    { q: "Which gas do plants take from the air to make food?", a: ["Oxygen", "Nitrogen", "Carbon dioxide", "Helium"], c: 2, e: "Plants use carbon dioxide and sunlight to make sugar." },
    { q: "What is 15% of 200?", a: ["15", "20", "30", "35"], c: 2, e: "10% of 200 is 20 and 5% is 10, so 15% is 30." },
    { q: "What goes up but never comes down?", a: ["A balloon", "Your age", "A kite", "The sun"], c: 1, e: "Your age goes up every year and never comes down." },
    { q: "What has many teeth but cannot bite?", a: ["A comb", "A saw", "A zipper", "A fork"], c: 0, e: "A comb has teeth for hair, not for biting." },
    { q: "Which mammal can truly fly?", a: ["Flying squirrel", "Bat", "Sugar glider", "Ostrich"], c: 1, e: "A bat is the only mammal that can fly under its own power." },
    { q: "Multiply me by any number and the answer is always zero. What am I?", a: ["One", "Zero", "Ten", "Minus one"], c: 1, e: "Any number times zero is zero." },
    { q: "What has a neck but no head?", a: ["A bottle", "A shoe", "A door", "A plate"], c: 0, e: "A bottle has a neck, but it has no head." },
    { q: "What can travel around the world while staying in a corner?", a: ["A stamp", "A coin", "A map", "A key"], c: 0, e: "A postage stamp stays in the corner of an envelope as it travels." }
  ];

  var KEY = "ll-daily-glow-v1", REWARD = 10, DAY = 86400000;
  var $ = function (id) { return document.getElementById(id); };
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayKey(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
  function dayNum(d) { return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / DAY); }
  function yesterdayKey(d) { return dayKey(new Date(d.getTime() - DAY)); }

  var now = new Date();
  var today = dayKey(now);
  var idx = ((dayNum(now) % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length;
  var item = QUESTIONS[idx];

  function load() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || "{}"); return (v && typeof v === "object") ? v : {}; }
    catch (e) { return {}; }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  var state = load();
  if (typeof state.streak !== "number") state.streak = 0;
  if (typeof state.best !== "number") state.best = 0;
  var answeredToday = state.lastDate === today && state.lastIndex === idx;
  var selected = -1, claiming = false, flashing = false, cardBusy = false;

  function currentStreak() {
    if (state.lastDate === today || state.lastDate === yesterdayKey(now)) return state.streak || 0;
    return 0;
  }
  function balance() {
    try { return (window.LLGlow && window.LLGlow.balance) ? window.LLGlow.balance() : null; }
    catch (e) { return null; }
  }
  function glowNumber() {
    var b = balance();
    if (b != null) return String(b);
    if (answeredToday && state.correct && state.glowDate === today) return "+" + (state.glowAmount || REWARD) + " today";
    return "\u2014";
  }
  function shareLine() {
    var s = currentStreak();
    var parts = [];
    if (s > 0) parts.push("Day " + s + " streak"); else parts.push("Daily Glow Challenge");
    if (answeredToday && state.correct && state.glowDate === today) parts.push("+" + (state.glowAmount || REWARD) + " Glow today");
    var b = balance();
    if (b != null) parts.push(b + " Glow");
    parts.push("leonlink.net");
    return parts.join(" \u00b7 ");
  }

  function renderDate() {
    var d = $("dateLine");
    if (d) {
      try {
        d.textContent = now.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" }) + " \u00b7 UTC";
      } catch (e) { d.textContent = today + " \u00b7 UTC"; }
    }
  }

  function renderQuestion() {
    $("qText").textContent = item.q;
    var box = $("opts");
    box.innerHTML = "";
    var letters = "ABCD";
    item.a.forEach(function (label, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.dataset.i = String(i);
      b.innerHTML = "<b>" + letters[i] + "</b><span>" + label.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>";
      if (answeredToday) {
        b.disabled = true;
        if (i === item.c) b.classList.add("correct");
        if (i === state.chosen && !state.correct) b.classList.add("wrong");
      } else {
        b.onclick = function () {
          selected = i;
          box.querySelectorAll(".opt").forEach(function (o) { o.classList.remove("sel"); o.setAttribute("aria-pressed", "false"); });
          b.classList.add("sel");
          b.setAttribute("aria-pressed", "true");
          $("submit").disabled = false;
        };
      }
      box.appendChild(b);
    });
    var sub = $("submit");
    if (answeredToday) {
      sub.hidden = true;
    } else {
      sub.hidden = false;
      sub.disabled = selected < 0;
    }
    $("answerBox").hidden = !answeredToday;
    if (answeredToday) {
      $("answerLine").textContent = state.correct ? "Correct! You picked " + letters[state.chosen] + ": " + item.a[state.chosen] : "Not quite. The answer is " + letters[item.c] + ": " + item.a[item.c];
      $("explain").textContent = item.e;
    }
  }

  function renderReward() {
    if (!answeredToday) return;
    var line = $("rewardLine"), signBtn = $("signin");
    if (!state.correct) {
      line.textContent = "A new challenge lands at midnight UTC. Come back tomorrow to start a new streak.";
      signBtn.hidden = true;
      return;
    }
    var G = window.LLGlow;
    var signedIn = !!(G && G.user && G.user());
    if (state.glowDate === today) {
      line.textContent = "Correct! +" + (state.glowAmount || REWARD) + " Glow was added to your account today.";
      signBtn.hidden = true;
    } else if (!G || !G.open) {
      line.textContent = "Correct! Sign in to add +" + REWARD + " Glow to your account.";
      signBtn.hidden = false;
      signBtn.textContent = "Sign in to add Glow";
    } else if (!signedIn) {
      line.textContent = "Correct! Sign in to add +" + REWARD + " Glow to your account.";
      signBtn.hidden = false;
      signBtn.textContent = "Sign in to add Glow";
    } else if (flashing) {
      line.textContent = "Adding +" + REWARD + " Glow to your account\u2026";
      signBtn.hidden = true;
    } else {
      line.textContent = "Correct! Preparing your +" + REWARD + " Glow\u2026";
      signBtn.hidden = true;
    }
  }

  function claimGlow() {
    if (!answeredToday || !state.correct) return;
    if (state.glowDate === today) return;
    var G = window.LLGlow;
    if (!G || !G.ready || !G.delta) return;
    G.ready.then(function () {
      var u = G.user && G.user();
      if (!u || claiming || state.glowDate === today) { renderReward(); return; }
      claiming = true; flashing = true; renderReward();
      Promise.resolve(G.delta(REWARD, "daily-glow-challenge")).then(function (bal) {
        claiming = false; flashing = false;
        if (bal !== null && bal !== undefined) {
          state.glowDate = today; state.glowAmount = REWARD; save();
        }
        renderReward(); renderStats(); renderShare();
      }).catch(function () {
        claiming = false; flashing = false;
        var line = $("rewardLine");
        if (line) line.textContent = "Correct! Could not add Glow right now. Try again later.";
      });
    });
  }

  function renderStats() {
    $("streakNum").textContent = String(currentStreak());
    $("bestNum").textContent = String(state.best || 0);
    $("glowNum").textContent = glowNumber();
  }

  function renderShare() {
    var preview = $("sharePreview");
    if (preview) preview.textContent = answeredToday ? shareLine() : "Play today\u2019s challenge to make your card. " + shareLine();
  }

  function finishAnswer() {
    if (selected < 0 || answeredToday) return;
    var correct = selected === item.c;
    if (correct) {
      state.streak = (state.lastDate === yesterdayKey(now)) ? (state.streak || 0) + 1 : 1;
      if (state.streak > (state.best || 0)) state.best = state.streak;
    } else {
      state.streak = 0;
    }
    state.lastDate = today; state.lastIndex = idx; state.correct = correct; state.chosen = selected;
    answeredToday = true;
    save(state);
    renderQuestion(); renderReward(); renderStats(); renderShare();
    claimGlow();
  }

  function legacyCopy(t) {
    try {
      var ta = document.createElement("textarea");
      ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
      return true;
    } catch (e) { return false; }
  }
  function copyOut(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done("Copied!"); }, function () { legacyCopy(text); done("Copied!"); });
    } else { legacyCopy(text); done("Copied!"); }
  }
  function flashBtn(btn, label, idle) {
    if (!btn) return;
    btn.textContent = label;
    setTimeout(function () { if (btn.isConnected) btn.textContent = idle; }, 2500);
  }
  function renderAll() {
    renderDate(); renderQuestion(); renderReward(); renderStats(); renderShare();
  }

  function shareResult() {
    var text = shareLine(), btn = $("shareBtn");
    if (navigator.share) {
      navigator.share({ title: "Daily Glow Challenge", text: text, url: "https://www.leonlink.net/daily.html" })
        .then(function () { flashBtn(btn, "Shared", "Share result"); })
        .catch(function (e) {
          if (e && e.name === "AbortError") return;
          copyOut(text, function (l) { flashBtn(btn, l, "Share result"); });
        });
    } else {
      copyOut(text, function (l) { flashBtn(btn, l, "Share result"); });
    }
  }

  function drawCard() {
    var c = $("cardCanvas"), x = c.getContext("2d"), W = c.width, H = c.height;
    var g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#070a10"); g.addColorStop(1, "#111a26");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = "rgba(232,163,61,.12)"; x.beginPath(); x.arc(W / 2, 500, 360, 0, 7); x.fill();
    x.strokeStyle = "#e8a33d"; x.lineWidth = 6; x.strokeRect(48, 48, W - 96, H - 96);
    x.textAlign = "center";
    x.fillStyle = "#e8a33d"; x.font = "700 34px Georgia, serif"; x.fillText("LEONLINK", W / 2, 160);
    x.fillStyle = "#f3ead8"; x.font = "700 70px Georgia, serif"; x.fillText("DAILY GLOW", W / 2, 290); x.fillText("CHALLENGE", W / 2, 375);
    var s = currentStreak();
    x.fillStyle = "#e8a33d"; x.font = "900 200px Georgia, serif"; x.fillText(String(s), W / 2, 700);
    x.fillStyle = "#f3ead8"; x.font = "600 46px Georgia, serif"; x.fillText("DAY STREAK", W / 2, 785);
    x.fillStyle = "#c9bfa8"; x.font = "400 38px Georgia, serif";
    x.fillText(answeredToday ? (state.correct ? "Yes, I got it right." : "I played today\u2019s challenge.") : "Today\u2019s challenge is waiting.", W / 2, 880);
    var parts = [];
    if (s > 0) parts.push("Day " + s + " streak");
    if (answeredToday && state.correct && state.glowDate === today) parts.push("+" + (state.glowAmount || REWARD) + " Glow today");
    var b = balance();
    if (b != null) parts.push(b + " Glow");
    x.fillStyle = "#e8a33d"; x.font = "700 44px Georgia, serif"; x.fillText(parts.join(" \u00b7 ") || "Daily Glow Challenge", W / 2, 1000);
    x.fillStyle = "#f3ead8"; x.font = "600 34px Georgia, serif"; x.fillText("leonlink.net/daily.html", W / 2, 1230);
    return c;
  }

  function makeCard() {
    var btn = $("cardBtn");
    if (cardBusy) return;
    cardBusy = true;
    var c = drawCard();
    c.toBlob(function (blob) {
      cardBusy = false;
      if (!blob) { flashBtn(btn, "Card failed", "Make share card"); return; }
      var f = null;
      try { f = new File([blob], "leonlink-daily-glow.png", { type: "image/png" }); } catch (e) {}
      var text = shareLine();
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f], title: "Daily Glow Challenge", text: text })
          .then(function () { flashBtn(btn, "Shared", "Make share card"); })
          .catch(function (e) { if (!e || e.name !== "AbortError") downloadCard(blob, btn); });
      } else {
        downloadCard(blob, btn);
      }
    }, "image/png");
  }
  function downloadCard(blob, btn) {
    try {
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = "leonlink-daily-glow.png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      flashBtn(btn, "Card saved", "Make share card");
    } catch (e) { flashBtn(btn, "Could not save", "Make share card"); }
  }

  function boot() {
    renderAll();
    $("submit").onclick = finishAnswer;
    $("shareBtn").onclick = shareResult;
    $("cardBtn").onclick = makeCard;
    $("signin").onclick = function () {
      if (window.LLGlow && window.LLGlow.open) window.LLGlow.open();
      else location.href = "/account.html?next=%2Fdaily.html";
    };
    var G = window.LLGlow;
    if (G) {
      if (G.ready) G.ready.then(function () { renderStats(); renderReward(); renderShare(); claimGlow(); });
      if (G.on) G.on(function () { renderStats(); renderReward(); renderShare(); claimGlow(); });
      claimGlow();
      setInterval(function () { renderStats(); renderReward(); renderShare(); }, 4000);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

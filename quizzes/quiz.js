/* LeonLink quiz engine. One data object per page: window.QUIZ (see quizzes/data/SCHEMA.md).
   Renders intro, questions, result, all-cards, friend compare and the 1080x1350 share card. */
(function () {
  "use strict";
  var Q = window.QUIZ;
  if (!Q) return;
  var $ = function (id) { return document.getElementById(id); };
  var ESC = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  function llEvt(n, p) {
    try { if (typeof window.va === "function") window.va("event", Object.assign({ name: n }, p || {})); } catch (e) {}
  }

  var BY = {};
  var ORDER = [];
  Q.results.forEach(function (r) { BY[r.id] = r; ORDER.push(r.id); });
  var ART = function (r) { return Q.artDir + r.art; };
  var SAVE_KEY = "llquiz-" + Q.slug;

  // ---- state
  var answers = [], idx = 0, lastResult = null, saving = false, friendId = null;
  try {
    var fp = new URLSearchParams(location.search).get("r");
    if (fp && BY[fp]) friendId = fp;
  } catch (e) {}

  // ---- screens
  function show(id) {
    document.querySelectorAll(".q-screen").forEach(function (s) { s.classList.remove("on"); });
    var el = $(id); if (el) el.classList.add("on");
    window.scrollTo(0, 0);
  }

  // ---- saved result (one last result per quiz, on this device)
  function loadLast() {
    try {
      var v = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      return v && BY[v.id] ? v : null;
    } catch (e) { return null; }
  }
  function saveLast(r) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ id: r.id, date: new Date().toISOString() })); } catch (e) {}
  }

  // ---- friend banner on intro
  function renderFriendBanner() {
    var box = $("q-friend-banner"); if (!box) return;
    if (!friendId) { box.innerHTML = ""; return; }
    var f = BY[friendId];
    box.innerHTML = '<div class="q-friend"><img src="' + ESC(ART(f)) + '" alt="' + ESC(f.name) + '">' +
      '<div><b>A friend got ' + ESC(f.name) + '.</b><span>Take the quiz to see how your cards compare.</span></div></div>';
  }
  function renderLastButton() {
    var b = $("q-last"); if (!b) return;
    var last = loadLast();
    if (!last) { b.hidden = true; return; }
    b.hidden = false;
    b.textContent = "Last time you were " + BY[last.id].name;
    b.onclick = function () { lastResult = BY[last.id]; renderResult(lastResult, "saved"); show("q-result"); };
  }

  // ---- quiz flow
  function start() {
    answers = new Array(Q.questions.length).fill(null);
    idx = 0; saving = false;
    llEvt("quiz_start", { quiz: Q.slug });
    renderQuestion();
    show("q-quiz");
  }
  function renderQuestion() {
    var total = Q.questions.length;
    var item = Q.questions[idx];
    $("q-meta").textContent = "QUESTION " + (idx + 1) + " OF " + total;
    $("q-bar-fill").style.width = (idx / total * 100) + "%";
    $("q-text").textContent = item.q;
    $("q-back").style.visibility = idx ? "visible" : "hidden";
    var letters = "ABCD";
    $("q-choices").innerHTML = item.options.map(function (o, i) {
      var sel = answers[idx] === i ? " sel" : "";
      return '<button class="q-choice' + sel + '" data-i="' + i + '"><b>' + letters[i] + "</b>" + ESC(o.t) + "</button>";
    }).join("");
    document.querySelectorAll(".q-choice").forEach(function (btn) {
      btn.onclick = function () {
        answers[idx] = +btn.dataset.i;
        idx++;
        if (idx < total) renderQuestion(); else finish();
      };
    });
  }
  function score(ans) {
    var points = {};
    ORDER.forEach(function (id) { points[id] = 0; });
    ans.forEach(function (a, qi) {
      if (a == null) return;
      var w = Q.questions[qi].options[a].w || {};
      Object.keys(w).forEach(function (id) { if (id in points) points[id] += w[id]; });
    });
    var best = ORDER[0], top = -1;
    ORDER.forEach(function (id) { if (points[id] > top) { top = points[id]; best = id; } });
    return BY[best];
  }
  function finish() {
    if (saving) return; saving = true;
    var r = score(answers);
    lastResult = r;
    saveLast(r);
    llEvt("quiz_complete", { quiz: Q.slug, result: r.id });
    renderResult(r, "fresh");
    show("q-result");
  }

  // ---- result rendering
  function chips(ids) {
    return (ids || []).filter(function (id) { return BY[id]; }).map(function (id) {
      var r = BY[id];
      return '<span class="q-chip"><img src="' + ESC(ART(r)) + '" alt="">' + ESC(r.name) + "</span>";
    }).join("");
  }
  function resultText(r) {
    return Q.shareTextPrefix + " " + r.name + '. "' + r.tagline + '" ' + Q.shareQuestion + " " + Q.shareUrl + "?r=" + r.id;
  }
  function resultLink(r) { return Q.shareUrl + "?r=" + r.id; }
  function compareCard(r) {
    if (!friendId || !BY[friendId]) return "";
    var f = BY[friendId];
    var verdict;
    if (r.id === f.id) verdict = "Same card. Instant understanding — and the same blind spot.";
    else if ((r.runsWith || []).indexOf(f.id) >= 0 || (f.runsWith || []).indexOf(r.id) >= 0) verdict = "Your cards run together. Easy company.";
    else if ((r.clashesWith || []).indexOf(f.id) >= 0 || (f.clashesWith || []).indexOf(r.id) >= 0) verdict = "Your cards clash. Sparks either way.";
    else verdict = "Different cards. Worth a conversation.";
    return '<div class="q-card q-compare" id="q-compare"><h3>You vs. your friend</h3>' +
      '<div class="q-vs">' +
        '<figure><img src="' + ESC(ART(r)) + '" alt="' + ESC(r.name) + '"><figcaption>YOU · ' + ESC(r.name) + "</figcaption></figure>" +
        "<em>+</em>" +
        '<figure><img src="' + ESC(ART(f)) + '" alt="' + ESC(f.name) + '"><figcaption>THEM · ' + ESC(f.name) + "</figcaption></figure>" +
      "</div>" +
      '<p class="q-verdict">' + ESC(verdict) + "</p>" +
      '<button class="q-ghost q-wide" id="q-send-back">Copy your result link — send one back</button></div>';
  }
  function renderResult(r, how) {
    var box = $("q-result-box");
    var sw = r.swatch ? '<span class="q-swatch" style="background:' + ESC(r.swatch) + ";color:" + ESC(r.swatch) + '" aria-hidden="true"></span>' : "";
    var link = resultLink(r);
    box.innerHTML =
      '<div class="q-result-top"><span class="q-kicker">' + ESC(how === "saved" ? "Your last reading" : "The cards have spoken") + "</span>" + sw +
        '<div class="q-artcard"><img src="' + ESC(ART(r)) + '" alt="Painted card: ' + ESC(r.name) + '">' +
          '<div class="q-plate"><h2>' + ESC(r.name) + "</h2><p>" + ESC(r.tagline) + "</p></div></div></div>" +
      '<div class="q-card"><h3>Who you are</h3><p>' + ESC(r.blurb) + "</p></div>" +
      '<div class="q-grid2">' +
        '<div class="q-card"><h3>Your gift</h3><p>' + ESC(r.gift) + "</p></div>" +
        '<div class="q-card"><h3>Your shadow</h3><p>' + ESC(r.shadow) + "</p></div>" +
      "</div>" +
      '<div class="q-card"><h3>Your people</h3><p>' + ESC(r.people) + "</p></div>" +
      '<div class="q-card"><h3>Next move</h3><p class="q-hand">' + ESC(r.next) + "</p></div>" +
      '<div class="q-card"><h3>Runs with</h3><div class="q-chips">' + chips(r.runsWith) + "</div>" +
        '<h3 style="margin-top:16px">Clashes with</h3><div class="q-chips">' + chips(r.clashesWith) + "</div></div>" +
      compareCard(r) +
      '<div class="q-share">' +
        '<button class="q-btn" id="q-share-card">Share my card</button>' +
        '<button class="q-ghost" id="q-share-text">Copy my result as text</button>' +
        '<div class="q-share-row">' +
          '<a id="q-x" target="_blank" rel="noopener">Post on X</a>' +
          '<a id="q-fb" target="_blank" rel="noopener">Facebook</a>' +
          '<a id="q-wa" target="_blank" rel="noopener">WhatsApp</a>' +
          '<button type="button" id="q-link">Send to a friend to compare</button>' +
        "</div>" +
        '<div class="q-row">' +
          '<button class="q-ghost" id="q-retake">' + (Q.slug === "spirit-animal" ? "Take it again" : "Retake the quiz") + "</button>" +
          '<button class="q-ghost" id="q-see-all">See all cards</button>' +
        "</div>" +
        '<p class="q-small">More free tests at <a href="/quizzes/" style="color:var(--gold2)">leonlink.net/quizzes</a></p>' +
      "</div>" +
      '<p class="q-fine">' + ESC(Q.disclaimer) + " Nothing leaves this device.</p>";
    wireResult(r, link);
    llEvt("quiz_result_view", { quiz: Q.slug, result: r.id, how: how });
  }
  function wireResult(r, link) {
    var text = resultText(r);
    var x = $("q-x"), fb = $("q-fb"), wa = $("q-wa"), linkBtn = $("q-link");
    if (x) {
      x.href = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(Q.shareTextPrefix + " " + r.name + '. "' + r.tagline + '" ' + Q.shareQuestion) + "&url=" + encodeURIComponent(link);
      x.onclick = function () { llEvt("quiz_share_x", { quiz: Q.slug, result: r.id }); };
    }
    if (fb) {
      fb.href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(link);
      fb.onclick = function () { llEvt("quiz_share_facebook", { quiz: Q.slug, result: r.id }); };
    }
    if (wa) {
      wa.href = "https://wa.me/?text=" + encodeURIComponent(text);
      wa.onclick = function () { llEvt("quiz_share_whatsapp", { quiz: Q.slug, result: r.id }); };
    }
    if (linkBtn) linkBtn.onclick = function () {
      var idle = "Send to a friend to compare";
      if (navigator.share) {
        navigator.share({ title: Q.shareTitle || document.title, text: resultText(r), url: link }).then(function () {
          linkBtn.textContent = "Shared"; setTimeout(function () { if (linkBtn.isConnected) linkBtn.textContent = idle; }, 2200);
          try { llEvt("quiz_result_link", { quiz: Q.slug, result: r.id }); } catch (e) {}
        }).catch(function (e) {
          if (e && e.name === "AbortError") return;
          copyText(link, linkBtn, idle, "Link copied — send it to a friend", "quiz_result_link", r);
        });
      } else {
        copyText(link, linkBtn, idle, "Link copied — send it to a friend", "quiz_result_link", r);
      }
    };
    var sb = $("q-share-card"); if (sb) sb.onclick = function () { shareCard(r); };
    var st = $("q-share-text"); if (st) st.onclick = function () { shareText(r); };
    var rt = $("q-retake"); if (rt) rt.onclick = start;
    var sa = $("q-see-all"); if (sa) sa.onclick = function () { openAll(r.id); };
    var back = $("q-send-back");
    if (back) back.onclick = function () { copyText(link, back, "Copy your result link — send one back", "Copied — send it to your friend", "quiz_result_link", r); };
  }
  function copyText(text, btn, idle, done, evt, r) {
    function ok() {
      var old = idle; btn.textContent = done;
      try { llEvt(evt || "quiz_copy", { quiz: Q.slug, result: r && r.id }); } catch (e) {}
      setTimeout(function () { if (btn.isConnected) btn.textContent = old; }, 2600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { fallbackCopy(text, ok); });
    else fallbackCopy(text, ok);
  }
  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:-1000px;opacity:0"; document.body.appendChild(ta);
      ta.select(); var good = document.execCommand("copy"); document.body.removeChild(ta); if (good) done();
    } catch (e) {}
  }
  function flashBtn(btn, msg, idle, ms) {
    if (!btn) return;
    btn.textContent = msg;
    setTimeout(function () { if (btn.isConnected) { btn.textContent = idle; btn.disabled = false; btn.dataset.busy = ""; } }, ms || 3200);
  }
  async function shareText(r) {
    var b = $("q-share-text"); if (!b || b.dataset.busy) return;
    b.dataset.busy = "1"; b.disabled = true;
    llEvt("quiz_share_text", { quiz: Q.slug, result: r.id });
    var text = resultText(r);
    try {
      if (navigator.share) { await navigator.share({ title: Q.shareTitle, text: text }); flashBtn(b, "Shared", "Copy my result as text"); return; }
      await navigator.clipboard.writeText(text); flashBtn(b, "Copied — paste it anywhere", "Copy my result as text");
    } catch (e) {
      if (e && e.name === "AbortError") { b.dataset.busy = ""; b.disabled = false; return; }
      try { await navigator.clipboard.writeText(text); flashBtn(b, "Copied — paste it anywhere", "Copy my result as text"); }
      catch (e2) { flashBtn(b, "Could not copy — long-press to copy the link", "Copy my result as text"); }
    }
  }


  async function shareQuiz() {
    var b = $("q-share-quiz"); if (!b || b.dataset.busy) return;
    b.dataset.busy = "1"; b.disabled = true;
    llEvt("quiz_share_quiz", { quiz: Q.slug });
    var url = Q.shareUrl || location.href.split("?")[0];
    var text = (Q.shareQuestion || Q.shareTitle || document.title) + " " + url;
    try {
      if (navigator.share) { await navigator.share({ title: Q.shareTitle || document.title, text: Q.shareQuestion || "", url: url }); flashBtn(b, "Shared", "Share this quiz"); return; }
      await navigator.clipboard.writeText(text); flashBtn(b, "Link copied", "Share this quiz");
    } catch (e) {
      if (e && e.name === "AbortError") { b.dataset.busy = ""; b.disabled = false; return; }
      try { await navigator.clipboard.writeText(text); flashBtn(b, "Link copied", "Share this quiz"); }
      catch (e2) { flashBtn(b, "Copy failed — long-press the address bar", "Share this quiz"); }
    }
  }

  // ---- share card (1080 x 1350 PNG)
  function loadArt(src) {
    return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error("art")); }; im.src = src; });
  }
  function waitFonts() {
    var p = [];
    try {
      if (document.fonts && document.fonts.ready) p.push(document.fonts.ready);
      if (document.fonts && document.fonts.load) {
        p.push(document.fonts.load('900 120px "Cinzel Decorative"', "A"));
        p.push(document.fonts.load('700 56px Cinzel', "The Wolf"));
        p.push(document.fonts.load('italic 400 36px "EB Garamond"', "You carry light."));
        p.push(document.fonts.load('400 30px "Permanent Marker"', "LEONLINK"));
      }
    } catch (e) {}
    return Promise.race([Promise.all(p).catch(function () {}), new Promise(function (r) { setTimeout(r, 1800); })]);
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function hexRGB(h) {
    h = String(h || "").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return null;
    var n = parseInt(h, 16); if (isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function wrapLines(c, text, maxW) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (cur && c.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines;
  }
  function coverArt(c, img, x, y, w, h, fy) {
    var iw = img.naturalWidth || 880, ih = img.naturalHeight || 1184;
    var sc = Math.max(w / iw, h / ih), sw = w / sc, sh = h / sc;
    var sx = (iw - sw) / 2, sy = (ih - sh) * Math.min(1, Math.max(0, fy == null ? 0.5 : fy));
    c.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  async function buildShareCard(r) {
    await waitFonts();
    var img = await Promise.race([loadArt(ART(r)).catch(function () { return null; }), new Promise(function (res) { setTimeout(function () { res(null); }, 4000); })]);
    var W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var c = cv.getContext("2d");
    var acc = hexRGB(r.swatch) || [179, 35, 42];
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#07060a"); g.addColorStop(.55, "#0b0710"); g.addColorStop(1, "#140910");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W * .5, H * .08, 10, W * .5, H * .08, W * .78);
    g.addColorStop(0, "rgba(" + acc[0] + "," + acc[1] + "," + acc[2] + ",.42)"); g.addColorStop(1, "rgba(" + acc[0] + "," + acc[1] + "," + acc[2] + ",0)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W * .5, H * 1.02, 10, W * .5, H * 1.02, W * .72);
    g.addColorStop(0, "rgba(232,163,61,.22)"); g.addColorStop(1, "rgba(232,163,61,0)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W / 2, H / 2, H * .34, W / 2, H / 2, H * .82);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.6)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // double gold frame + corner diamonds
    c.strokeStyle = "rgba(232,163,61,.85)"; c.lineWidth = 4; rrect(c, 34, 34, W - 68, H - 68, 30); c.stroke();
    c.strokeStyle = "rgba(232,163,61,.3)"; c.lineWidth = 1.5; rrect(c, 48, 48, W - 96, H - 96, 22); c.stroke();
    c.fillStyle = "#e8a33d";
    [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]].forEach(function (p) {
      c.save(); c.translate(p[0], p[1]); c.rotate(Math.PI / 4); c.fillRect(-6, -6, 12, 12); c.restore();
    });
    c.textAlign = "center"; c.textBaseline = "middle";
    // brand + kicker
    c.fillStyle = "#f0e4c8"; c.font = '400 32px "Permanent Marker", cursive'; c.fillText("LEONLINK", W / 2, 78);
    try { c.letterSpacing = "7px"; } catch (e) {}
    c.fillStyle = "#e8a33d"; c.font = '700 22px Cinzel, Georgia, serif'; c.fillText(Q.cardKicker, W / 2, 128);
    try { c.letterSpacing = "0px"; } catch (e) {}
    // art panel
    var ax = 280, ay = 162, aw = 520, ah = 690;
    c.save(); rrect(c, ax + 6, ay + 10, aw, ah, 26); c.shadowColor = "rgba(0,0,0,.7)"; c.shadowBlur = 36; c.fillStyle = "#120d1a"; c.fill(); c.restore();
    c.save(); rrect(c, ax, ay, aw, ah, 26); c.clip();
    if (img) coverArt(c, img, ax, ay, aw, ah, 0.45);
    c.restore();
    c.strokeStyle = "rgba(232,163,61,.85)"; c.lineWidth = 4; rrect(c, ax, ay, aw, ah, 26); c.stroke();
    // name (shrink to fit)
    var size = 60, nf;
    do { nf = size + 'px "Cinzel Decorative", Cinzel, Georgia, serif'; c.font = nf; size -= 2; }
    while (c.measureText(r.name).width > 940 && size > 34);
    c.fillStyle = "#f0e4c8"; c.font = nf;
    c.shadowColor = "rgba(232,163,61,.35)"; c.shadowBlur = 26; c.fillText(r.name, W / 2, 916); c.shadowBlur = 24; c.shadowColor = "transparent";
    // tagline (2 lines max)
    var tl = wrapLines(c, r.tagline, 920);
    c.font = 'italic 400 38px "EB Garamond", Georgia, serif';
    if (tl.length > 2) { c.font = 'italic 400 33px "EB Garamond", Georgia, serif'; tl = wrapLines(c, r.tagline, 930); }
    c.fillStyle = "#ffd98a";
    var step = 46, startY = 992, yy = startY + (tl.length === 1 ? step * 0.4 : 0);
    tl.slice(0, 3).forEach(function (ln, i) { yy += i === 0 ? 0 : step; c.fillText(ln, W / 2, yy); });
    if (tl.length === 3) c.fillText(tl[2], W / 2, yy + step);
    // ornament divider
    var dy = tl.length > 2 ? 1108 : 1078;
    c.strokeStyle = "rgba(232,163,61,.55)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(W / 2 - 150, dy); c.lineTo(W / 2 - 24, dy); c.moveTo(W / 2 + 24, dy); c.lineTo(W / 2 + 150, dy); c.stroke();
    c.save(); c.translate(W / 2, dy); c.rotate(Math.PI / 4); c.fillStyle = "#e8a33d"; c.fillRect(-7, -7, 14, 14); c.restore();
    // footer: question + url + note
    try { c.letterSpacing = "3px"; } catch (e) {}
    c.fillStyle = "#e8a33d"; c.font = '700 24px Cinzel, Georgia, serif'; c.fillText(Q.shareQuestion.toUpperCase(), W / 2, 1162);
    try { c.letterSpacing = "1px"; } catch (e) {}
    c.fillStyle = "#f0e4c8"; c.font = '600 30px Cinzel, Georgia, serif';
    var host = Q.shareUrl.replace(/^https?:\/\//, ""); c.fillText(host, W / 2, 1210);
    try { c.letterSpacing = "0px"; } catch (e) {}
    c.fillStyle = "#b3a486"; c.font = '400 27px "EB Garamond", Georgia, serif'; c.fillText("No account. No ads. Answers stay on your phone.", W / 2, 1262);
    return cv;
  }
  function saveBlob(blob, name) {
    try {
      var u = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      return true;
    } catch (e) { return false; }
  }
  async function shareCard(r) {
    var b = $("q-share-card"); if (!b || b.dataset.busy) return;
    b.dataset.busy = "1"; b.disabled = true; b.textContent = "Making your card…";
    llEvt("quiz_share_card", { quiz: Q.slug, result: r.id });
    var fname = Q.slug + "-" + r.id + ".png", text = resultText(r);
    var idle = "Share my card", keep = idle;
    try {
      var cv = await buildShareCard(r);
      var blob = await new Promise(function (res) { cv.toBlob(res, "image/png"); });
      if (!blob) throw new Error("no blob");
      var file = typeof File === "function" ? new File([blob], fname, { type: "image/png" }) : null;
      var canFile = !!(file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
      if (canFile) {
        try {
          await navigator.share({ files: [file], title: Q.shareTitle, text: text });
          keep = "Card shared"; llEvt("quiz_share_card_sent", { quiz: Q.slug, result: r.id });
        } catch (e) {
          if (e && e.name === "AbortError") { b.dataset.busy = ""; b.disabled = false; b.textContent = idle; return; }
        }
      }
      if (keep === idle) {
        if (saveBlob(blob, fname)) { keep = "Card saved — post it anywhere"; llEvt("quiz_share_card_saved", { quiz: Q.slug, result: r.id }); }
        else throw new Error("save failed");
      }
    } catch (e) {
      try {
        if (navigator.share) { await navigator.share({ title: Q.shareTitle, text: text }); keep = "Shared"; }
        else { await navigator.clipboard.writeText(text); keep = "Copied — paste it anywhere"; }
        llEvt("quiz_share_text", { quiz: Q.slug, result: r.id });
      } catch (e2) {
        if (e2 && e2.name === "AbortError") { b.dataset.busy = ""; b.disabled = false; b.textContent = idle; return; }
        keep = "Could not make the card — try Copy my result as text";
      }
    }
    b.dataset.busy = ""; b.disabled = false; b.textContent = keep;
    setTimeout(function () { if (b.isConnected) { b.textContent = idle; b.disabled = false; b.dataset.busy = ""; } }, 5200);
  }

  // ---- all cards / preview
  function cardButton(r) {
    return '<button class="q-cardbtn" data-res="' + ESC(r.id) + '" type="button"><img loading="lazy" src="' + ESC(ART(r)) + '" alt="Painted card: ' + ESC(r.name) + '"><div><b>' + ESC(r.name) + '</b><span>' + ESC(r.tagline) + "</span></div></button>";
  }
  function resultDetail(r) {
    return '<div class="q-artcard"><img src="' + ESC(ART(r)) + '" alt="Painted card: ' + ESC(r.name) + '"><div class="q-plate"><h2>' + ESC(r.name) + "</h2><p>" + ESC(r.tagline) + "</p></div></div>" +
      '<div class="q-card"><h3>Who you are</h3><p>' + ESC(r.blurb) + "</p></div>" +
      '<div class="q-grid2"><div class="q-card"><h3>Your gift</h3><p>' + ESC(r.gift) + "</p></div>" +
      '<div class="q-card"><h3>Your shadow</h3><p>' + ESC(r.shadow) + "</p></div></div>" +
      '<div class="q-card"><p class="q-hand">Next move: ' + ESC(r.next) + "</p></div>" +
      '<button class="q-btn" id="q-which">Which one am I?</button>';
  }
  function wireCardButtons(root, onPick) {
    root.querySelectorAll("[data-res]").forEach(function (b) {
      b.onclick = function () { onPick(BY[b.dataset.res]); };
    });
  }
  function wireWhich() {
    var w = $("q-which");
    if (w) w.onclick = function () { start(); };
  }
  function openPreviewCard(r) {
    var d = $("q-preview-detail");
    if (!d) return;
    d.innerHTML = '<div class="q-card" style="margin-top:4px"><h3>' + ESC(r.name) + "</h3><p>" + ESC(r.blurb) + "</p>" +
      '<p style="margin-top:10px"><b>Shadow.</b> ' + ESC(r.shadow) + "</p>" +
      '<button class="q-btn" id="q-which">Which one am I?</button></div>';
    wireWhich();
    d.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function openAll(focusId) {
    var grid = $("q-all-grid");
    if (grid) {
      grid.innerHTML = Q.results.map(function (r) { return cardButton(r); }).join("");
      wireCardButtons(grid, function (r) {
        $("q-all-detail").innerHTML = resultDetail(r);
        wireWhich();
        $("q-all-detail").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    var detail = $("q-all-detail"); if (detail) detail.innerHTML = "";
    show("q-all");
    if (focusId && BY[focusId]) {
      $("q-all-detail").innerHTML = resultDetail(BY[focusId]);
      wireWhich();
    }
  }

  // ---- boot
  function boot() {
    renderFriendBanner();
    renderLastButton();
    var prev = $("q-preview-grid");
    if (prev) { prev.innerHTML = Q.results.map(cardButton).join(""); wireCardButtons(prev, openPreviewCard); }
    var s = $("q-start"); if (s) s.onclick = start;
    var peek = $("q-peek"); if (peek) peek.onclick = function () { openAll(null); };
    var sq = $("q-share-quiz"); if (sq) sq.onclick = shareQuiz;
    var back = $("q-back"); if (back) back.onclick = function () { if (idx > 0) { idx--; renderQuestion(); } };
    var ab = $("q-all-back"); if (ab) ab.onclick = function () { show(lastResult ? "q-result" : "q-intro"); };
    // hash: #all opens the cards screen
    if (location.hash === "#all") openAll(null);
    llEvt("quiz_view", { quiz: Q.slug, friend: friendId || "" });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

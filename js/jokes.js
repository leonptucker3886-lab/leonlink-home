/* The Joke Drawer engine (/jokes.html). Data: window.JOKES = {dad:[],pickup:[],dirty:[]}
   Built by scripts/build_jokes.py. Handles tabs, search, adult gate, reactions, saves,
   joke of the day, random draw, ?j=<id> deep links and the 1080x1350 parchment share card. */
(function () {
  "use strict";
  var J = window.JOKES;
  if (!J) return;
  var $ = function (id) { return document.getElementById(id); };
  var ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC_MAP[c]; }); }
  function llEvt(n, p) { try { if (typeof window.va === "function") window.va("event", Object.assign({ name: n }, p || {})); } catch (e) {} }

  var CATS = ["dad", "pickup", "dirty"];
  var LABEL = { dad: "Dad joke", pickup: "Pickup line", dirty: "Dirty joke · 18+" };
  var TABNAME = { dad: "dad jokes", pickup: "pickup lines", dirty: "dirty jokes", fav: "saved jokes" };
  var ALL = [], BY = {}, COUNTS = {};
  CATS.forEach(function (c) {
    var list = J[c] || [];
    COUNTS[c] = list.length;
    list.forEach(function (t, i) {
      var id = c + "-" + String(i + 1).padStart(3, "0");
      var j = { id: id, cat: c, text: t };
      ALL.push(j); BY[id] = j;
    });
  });
  var TOTAL = ALL.length;
  var PAGE = 30;
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var k = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[k]; a[k] = t;
    }
    return a;
  }
  // Shuffle the display order on every visit. IDs stay tied to the data, so deep links and saved jokes still work.
  var ORDER = {};
  CATS.forEach(function (c) { ORDER[c] = shuffle(ALL.filter(function (j) { return j.cat === c; })); });

  function load(key, dflt) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? dflt : v; } catch (e) { return dflt; }
  }
  function store(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  var saved = load("ll_jokes_saved", []).filter(function (id) { return !!BY[id]; });
  var reacts = load("ll_jokes_react", {});
  if (!reacts || typeof reacts !== "object") reacts = {};
  var adultOK = false;
  try { adultOK = sessionStorage.getItem("ll_adult") === "1"; } catch (e) {}

  var tab = "dad", shown = PAGE, query = "", modalJoke = null, modalMode = "random";

  // ---------- links
  function linkOf(j) { return "https://www.leonlink.net/jokes.html?j=" + j.id; }
  function shareMessage(j) { return j.text + "\n\nFrom The Joke Drawer: " + linkOf(j); }
  function xHref(j) {
    return "https://twitter.com/intent/tweet?text=" + encodeURIComponent(j.text + " — one from The Joke Drawer:") + "&url=" + encodeURIComponent(linkOf(j));
  }
  function waHref(j) { return "https://wa.me/?text=" + encodeURIComponent(shareMessage(j)); }
  function fbHref(j) { return "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(linkOf(j)); }
  function tagOf(j) { return j.cat === "dirty" ? "Dirty Joke · 18+" : LABEL[j.cat]; }
  function shortTag(j) { return j.cat === "dirty" ? "18+" : j.cat === "pickup" ? "Pickup line" : "Dad joke"; }

  // ---------- actions row (shared by cards, featured, modal)
  function actsHTML(j) {
    var r = reacts[j.id], isSaved = saved.indexOf(j.id) >= 0;
    return '<div class="jk-acts">' +
      '<button type="button" class="jk-pill jk-act-main" data-act="card" data-id="' + j.id + '">Share card</button>' +
      '<button type="button" class="jk-pill jk-react' + (r === "lol" ? " on" : "") + '" data-act="lol" data-id="' + j.id + '" aria-pressed="' + (r === "lol") + '">Lol</button>' +
      '<button type="button" class="jk-pill jk-react' + (r === "groan" ? " on" : "") + '" data-act="groan" data-id="' + j.id + '" aria-pressed="' + (r === "groan") + '">Groan</button>' +
      '<button type="button" class="jk-pill" data-act="copy" data-id="' + j.id + '">Copy</button>' +
      '<a class="jk-pill" target="_blank" rel="noopener" data-act="x" data-id="' + j.id + '" href="' + esc(xHref(j)) + '">X</a>' +
      '<a class="jk-pill" target="_blank" rel="noopener" data-act="wa" data-id="' + j.id + '" href="' + esc(waHref(j)) + '">WhatsApp</a>' +
      '<a class="jk-pill" target="_blank" rel="noopener" data-act="fb" data-id="' + j.id + '" href="' + esc(fbHref(j)) + '">Facebook</a>' +
      '<button type="button" class="jk-pill jk-save' + (isSaved ? " on" : "") + '" data-act="save" data-id="' + j.id + '" aria-pressed="' + isSaved + '">' + (isSaved ? "Saved" : "Save") + '</button>' +
      '</div>';
  }
  function syncJoke(id) {
    var r = reacts[id], isSaved = saved.indexOf(id) >= 0;
    document.querySelectorAll('[data-act="lol"][data-id="' + id + '"]').forEach(function (b) {
      b.classList.toggle("on", r === "lol"); b.setAttribute("aria-pressed", r === "lol" ? "true" : "false");
    });
    document.querySelectorAll('[data-act="groan"][data-id="' + id + '"]').forEach(function (b) {
      b.classList.toggle("on", r === "groan"); b.setAttribute("aria-pressed", r === "groan" ? "true" : "false");
    });
    document.querySelectorAll('[data-act="save"][data-id="' + id + '"]').forEach(function (b) {
      b.classList.toggle("on", isSaved); b.setAttribute("aria-pressed", isSaved ? "true" : "false");
      b.textContent = isSaved ? "Saved" : "Save";
    });
  }

  // ---------- joke of the day (always from the clean drawers)
  function featuredJoke() {
    var d = new Date();
    var seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    var cat = seed % 2 === 0 ? "dad" : "pickup";
    var n = COUNTS[cat] || 1;
    var idx = Math.floor(seed / 3) % n;
    return BY[cat + "-" + String(idx + 1).padStart(3, "0")];
  }
  function renderFeatured() {
    var f = featuredJoke(); if (!f) return;
    var d = new Date();
    try { $("jk-feat-date").textContent = d.toLocaleDateString(undefined, { month: "short", day: "numeric" }); } catch (e) {}
    var chip = $("jk-feat-cat"); chip.textContent = shortTag(f); chip.className = "jk-chip jk-tag-" + f.cat;
    var paper = $("jk-feat-paper");
    paper.className = "jk-paper jk-big-paper";
    $("jk-feat-text").textContent = f.text;
    $("jk-feat-acts").innerHTML = actsHTML(f);
    llEvt("joke_of_day_view", { joke: f.id, cat: f.cat });
  }

  // ---------- drawer list
  function renderTabs() {
    document.querySelectorAll(".jk-tabs button").forEach(function (b) {
      var t = b.dataset.t, on = t === tab;
      b.classList.toggle("on", on); b.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".jk-n").forEach(function (n) {
      var k = n.dataset.n;
      n.textContent = k === "fav" ? saved.length : (COUNTS[k] || 0);
    });
  }
  function cardHTML(j) {
    return '<article class="jk-card" data-id="' + j.id + '">' +
      '<div class="jk-paper"><span class="jk-tag jk-tag-' + j.cat + '">' + esc(shortTag(j)) + '</span><p>' + esc(j.text) + '</p></div>' +
      actsHTML(j) + '</article>';
  }
  function renderList() {
    var locked = tab === "dirty" && !adultOK;
    var gate = $("jk-gate"), list = $("jk-list"), empty = $("jk-empty"), more = $("jk-more"), count = $("jk-count");
    gate.hidden = !locked;
    if (locked) { list.innerHTML = ""; empty.hidden = true; more.hidden = true; count.textContent = ""; return; }
    var pool = tab === "fav" ? ALL.filter(function (j) { return saved.indexOf(j.id) >= 0; }) : (ORDER[tab] || []);
    if (tab === "fav" && !pool.length) {
      list.innerHTML = ""; count.textContent = ""; more.hidden = true;
      empty.hidden = false; empty.innerHTML = "<b>Nothing saved yet</b>Tap Save on any joke and it lands here for next time.";
      return;
    }
    var q = query.trim().toLowerCase();
    var filtered = q ? pool.filter(function (j) { return j.text.toLowerCase().indexOf(q) >= 0; }) : pool;
    empty.hidden = filtered.length > 0;
    if (!filtered.length) {
      list.innerHTML = ""; more.hidden = true;
      empty.innerHTML = "<b>Nothing in this drawer matches</b>No " + esc(TABNAME[tab]) + " with “" + esc(q) + "”. Try another word.";
    } else {
      list.innerHTML = filtered.slice(0, shown).map(cardHTML).join("");
    }
    if (q) count.textContent = filtered.length + (filtered.length === 1 ? " match" : " matches") + " in " + TABNAME[tab];
    else if (tab === "fav") count.textContent = pool.length + (pool.length === 1 ? " saved joke" : " saved jokes");
    else count.textContent = "Showing " + Math.min(shown, filtered.length) + " of " + filtered.length + " " + TABNAME[tab];
    if (filtered.length > shown) { more.hidden = false; more.textContent = "Show " + PAGE + " more (" + (filtered.length - shown) + " left)"; }
    else more.hidden = true;
    window.__jkFiltered = filtered;
  }
  function setTab(t, keepQuery) {
    tab = t; shown = PAGE;
    if (!keepQuery) { query = ""; if ($("jk-q")) $("jk-q").value = ""; }
    renderTabs(); renderList();
  }

  // ---------- copy + share
  function copyPlain(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:-1000px;opacity:0"; document.body.appendChild(ta);
      ta.select(); var ok = document.execCommand("copy"); document.body.removeChild(ta); if (ok && done) done();
    } catch (e) {}
  }
  function flashBtn(btn, msg, idle, ms) {
    if (!btn) return;
    btn.textContent = msg;
    setTimeout(function () { if (btn.isConnected) { btn.textContent = idle; btn.disabled = false; btn.dataset.busy = ""; } }, ms || 2600);
  }
  function copyJoke(j, btn) {
    if (btn.dataset.busy) return;
    btn.dataset.busy = "1";
    copyPlain(shareMessage(j), function () {
      btn.textContent = "Copied"; btn.dataset.busy = "";
      setTimeout(function () { if (btn.isConnected) btn.textContent = "Copy"; }, 1800);
    });
  }

  // ---------- share card (1080 x 1350 PNG, parchment joke card)
  function waitFonts() {
    var p = [];
    try {
      if (document.fonts && document.fonts.ready) p.push(document.fonts.ready);
      if (document.fonts && document.fonts.load) {
        p.push(document.fonts.load('400 32px "Permanent Marker"', "LEONLINK"));
        p.push(document.fonts.load('700 24px Cinzel', "THE JOKE DRAWER"));
        p.push(document.fonts.load('600 54px "EB Garamond"', "Why did the coffee file a police report?"));
        p.push(document.fonts.load('400 42px Caveat', "— The Joke Drawer"));
      }
    } catch (e) {}
    return Promise.race([Promise.all(p).catch(function () {}), new Promise(function (r) { setTimeout(r, 1800); })]);
  }
  function rrect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function wrapLines(c, text, maxW) {
    var words = String(text).split(/\s+/), lines = [], cur = "";
    words.forEach(function (w) { var t = cur ? cur + " " + w : w; if (cur && c.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur);
    return lines;
  }
  function seeded(n) { var s = n % 2147483647; if (s <= 0) s += 2147483646; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
  function fitJoke(c, text) {
    var sizes = [60, 56, 52, 48, 44, 40, 36, 34, 32], best = null;
    for (var i = 0; i < sizes.length; i++) {
      var px = sizes[i], font = '600 ' + px + 'px "EB Garamond", Georgia, serif';
      c.font = font;
      var lines = wrapLines(c, text, 760), lh = Math.round(px * 1.3);
      best = { px: px, font: font, lines: lines, lh: lh, height: lines.length * lh };
      if (lines.length * lh <= 600 && lines.length <= 9) break;
    }
    return best;
  }
  async function buildCard(j) {
    await waitFonts();
    var W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var c = cv.getContext("2d");
    var dirty = j.cat === "dirty";
    // night backdrop
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#07060a"); g.addColorStop(.55, "#0b0710"); g.addColorStop(1, "#140910");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W * .5, H * .06, 10, W * .5, H * .06, W * .8);
    g.addColorStop(0, "rgba(122,20,32,.46)"); g.addColorStop(1, "rgba(122,20,32,0)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W * .5, H * 1.02, 10, W * .5, H * 1.02, W * .72);
    g.addColorStop(0, "rgba(232,163,61,.24)"); g.addColorStop(1, "rgba(232,163,61,0)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    g = c.createRadialGradient(W / 2, H / 2, H * .34, W / 2, H / 2, H * .84);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.62)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // gold double frame + corner diamonds
    c.strokeStyle = "rgba(232,163,61,.85)"; c.lineWidth = 4; rrect(c, 34, 34, W - 68, H - 68, 30); c.stroke();
    c.strokeStyle = "rgba(232,163,61,.3)"; c.lineWidth = 1.5; rrect(c, 48, 48, W - 96, H - 96, 22); c.stroke();
    c.fillStyle = "#e8a33d";
    [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]].forEach(function (p) {
      c.save(); c.translate(p[0], p[1]); c.rotate(Math.PI / 4); c.fillRect(-6, -6, 12, 12); c.restore();
    });
    c.textAlign = "center"; c.textBaseline = "middle";
    // brand
    c.fillStyle = "#f0e4c8"; c.font = '400 32px "Permanent Marker", cursive'; c.fillText("LEONLINK", W / 2, 78);
    try { c.letterSpacing = "6px"; } catch (e) {}
    c.fillStyle = "#e8a33d"; c.font = '700 22px Cinzel, Georgia, serif'; c.fillText("THE JOKE DRAWER · " + tagOf(j).toUpperCase(), W / 2, 128);
    try { c.letterSpacing = "0px"; } catch (e) {}
    // parchment panel
    var px = 84, py = 176, pw = 912, ph = 860;
    c.save(); rrect(c, px + 4, py + 12, pw, ph, 28); c.shadowColor = "rgba(0,0,0,.75)"; c.shadowBlur = 44; c.fillStyle = "#120c18"; c.fill(); c.restore();
    g = c.createLinearGradient(px, py, px + pw * .4, py + ph);
    g.addColorStop(0, "#fcf5e4"); g.addColorStop(1, "#eedfbd");
    c.save(); rrect(c, px, py, pw, ph, 28); c.fillStyle = g; c.fill(); c.clip();
    // paper grain + soft light
    var rnd = seeded(9173 + j.id.length * 131 + j.cat.length * 17);
    for (var i = 0; i < 700; i++) {
      c.fillStyle = "rgba(104,72,28," + (0.03 + rnd() * 0.05).toFixed(3) + ")";
      c.fillRect(px + rnd() * pw, py + rnd() * ph, 2 + rnd() * 3, 2 + rnd() * 3);
    }
    g = c.createRadialGradient(px + pw * .16, py + ph * .08, 10, px + pw * .16, py + ph * .08, pw * .7);
    g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(px, py, pw, ph);
    c.restore();
    c.strokeStyle = "rgba(150,102,28,.65)"; c.lineWidth = 3; rrect(c, px, py, pw, ph, 28); c.stroke();
    try { c.setLineDash([10, 9]); } catch (e) {}
    c.strokeStyle = "rgba(150,102,28,.35)"; c.lineWidth = 2; rrect(c, px + 16, py + 16, pw - 32, ph - 32, 18); c.stroke();
    try { c.setLineDash([]); } catch (e) {}
    // category tag inside the panel
    var tag = (dirty ? "DIRTY JOKE · 18+" : LABEL[j.cat].toUpperCase());
    c.font = '700 21px Cinzel, Georgia, serif';
    try { c.letterSpacing = "4px"; } catch (e) {}
    var tagW = c.measureText(tag).width, pillW = tagW + 54;
    c.fillStyle = dirty ? "#b3232a" : (j.cat === "pickup" ? "#4b3470" : "#e8a33d");
    rrect(c, W / 2 - pillW / 2, py + 44, pillW, 44, 10); c.fill();
    c.fillStyle = dirty ? "#ffffff" : (j.cat === "pickup" ? "#f6e6c2" : "#2a1602");
    c.fillText(tag, W / 2, py + 67);
    try { c.letterSpacing = "0px"; } catch (e) {}
    // joke text, auto-fit and vertically centered
    var fit = fitJoke(c, j.text);
    c.font = fit.font; c.fillStyle = "#241a10";
    var areaTop = py + 112, areaBot = py + ph - 112;
    var startY = areaTop + ((areaBot - areaTop) - fit.height) / 2 + fit.lh / 2;
    fit.lines.forEach(function (ln, k) { c.fillText(ln, W / 2, Math.round(startY + k * fit.lh)); });
    // signature
    c.fillStyle = "#5c4a2c"; c.font = '400 44px Caveat, cursive';
    c.fillText("— The Joke Drawer", W / 2, py + ph - 52);
    // footer
    c.fillStyle = "#e8a33d";
    [[W / 2 - 170, 1136], [W / 2 + 170, 1136]].forEach(function (p) { c.save(); c.translate(p[0], p[1]); c.rotate(Math.PI / 4); c.fillRect(-6, -6, 12, 12); c.restore(); });
    c.strokeStyle = "rgba(232,163,61,.5)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(W / 2 - 150, 1136); c.lineTo(W / 2 - 20, 1136); c.moveTo(W / 2 + 20, 1136); c.lineTo(W / 2 + 150, 1136); c.stroke();
    try { c.letterSpacing = "4px"; } catch (e) {}
    c.fillStyle = "#e8a33d"; c.font = '700 24px Cinzel, Georgia, serif'; c.fillText("MAKE A FRIEND GROAN", W / 2, 1186);
    try { c.letterSpacing = "1px"; } catch (e) {}
    c.fillStyle = "#f0e4c8"; c.font = '600 27px Cinzel, Georgia, serif';
    c.fillText("leonlink.net/jokes.html?j=" + j.id, W / 2, 1234);
    try { c.letterSpacing = "0px"; } catch (e) {}
    c.fillStyle = "#b3a486"; c.font = 'italic 400 27px "EB Garamond", Georgia, serif';
    c.fillText("Three drawers of jokes. Share one. Send one back.", W / 2, 1284);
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
  async function shareCard(j, btn) {
    if (!btn || btn.dataset.busy) return;
    var idle = "Share card";
    btn.dataset.busy = "1"; btn.disabled = true; btn.textContent = "Making your card…";
    llEvt("joke_share_card", { joke: j.id, cat: j.cat });
    var fname = "joke-" + j.id + ".png", text = shareMessage(j);
    var keep = idle;
    try {
      var cv = await buildCard(j);
      var blob = await new Promise(function (res) { cv.toBlob(res, "image/png"); });
      if (!blob) throw new Error("no blob");
      var file = typeof File === "function" ? new File([blob], fname, { type: "image/png" }) : null;
      var canFile = !!(file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
      if (canFile) {
        try {
          await navigator.share({ files: [file], title: "The Joke Drawer — LeonLink", text: text });
          keep = "Card shared"; llEvt("joke_share_card_sent", { joke: j.id, cat: j.cat });
        } catch (e) {
          if (e && e.name === "AbortError") { btn.dataset.busy = ""; btn.disabled = false; btn.textContent = idle; return; }
        }
      }
      if (keep === idle) {
        if (saveBlob(blob, fname)) { keep = "Card saved — post it anywhere"; llEvt("joke_share_card_saved", { joke: j.id, cat: j.cat }); }
        else throw new Error("save failed");
      }
    } catch (e) {
      try {
        if (navigator.share) { await navigator.share({ title: "The Joke Drawer — LeonLink", text: text }); keep = "Shared"; }
        else { await navigator.clipboard.writeText(text); keep = "Copied — paste it anywhere"; }
        llEvt("joke_share_text", { joke: j.id, cat: j.cat });
      } catch (e2) {
        if (e2 && e2.name === "AbortError") { btn.dataset.busy = ""; btn.disabled = false; btn.textContent = idle; return; }
        keep = "Could not make the card — try Copy";
      }
    }
    btn.dataset.busy = ""; btn.disabled = false; btn.textContent = keep;
    setTimeout(function () { if (btn.isConnected) { btn.textContent = idle; btn.disabled = false; btn.dataset.busy = ""; } }, 4200);
  }

  // ---------- modal (random draw + deep link)
  function kickerFor(j, mode) {
    if (mode === "sent") return "Someone sent you this one · " + LABEL[j.cat];
    if (mode === "turn") return "Your turn · send one back · " + LABEL[j.cat];
    return "Dealt from the drawer · " + LABEL[j.cat];
  }
  function openModal(j, mode) {
    modalJoke = j; modalMode = mode;
    $("jk-modal-kicker").textContent = kickerFor(j, mode);
    var paper = $("jk-modal-paper");
    paper.className = "jk-paper jk-modal-paper";
    paper.innerHTML = '<span class="jk-tag jk-tag-' + j.cat + '">' + esc(shortTag(j)) + '</span><p>' + esc(j.text) + "</p>";
    $("jk-modal-acts").innerHTML = actsHTML(j);
    $("jk-again").textContent = mode === "sent" ? "Send one back — deal another" : "Deal another";
    $("jk-sent-note").hidden = mode !== "sent";
    var m = $("jk-modal"); m.hidden = false; document.body.classList.add("jk-noscroll");
    try { history.replaceState(null, "", "?j=" + j.id); } catch (e) {}
    llEvt("joke_open", { joke: j.id, cat: j.cat, mode: mode });
    try { $("jk-close").focus({ preventScroll: true }); } catch (e) {}
  }
  function closeModal() {
    $("jk-modal").hidden = true; document.body.classList.remove("jk-noscroll");
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
  }
  function randomJoke(excludeId) {
    var pool = ALL.filter(function (j) { return j.cat !== "dirty" || adultOK; });
    if (!pool.length) return null;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    var guard = 0;
    while (pool.length > 1 && pick.id === excludeId && guard++ < 20) pick = pool[Math.floor(Math.random() * pool.length)];
    return pick;
  }

  // ---------- events
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-act]");
    if (t) {
      var j = BY[t.dataset.id]; if (!j) return;
      var act = t.dataset.act;
      if (act === "lol" || act === "groan") {
        reacts[j.id] = reacts[j.id] === act ? undefined : act;
        if (!reacts[j.id]) delete reacts[j.id];
        store("ll_jokes_react", reacts); syncJoke(j.id);
        llEvt("joke_react", { joke: j.id, cat: j.cat, r: reacts[j.id] || "none" });
      } else if (act === "save") {
        var on = saved.indexOf(j.id) < 0;
        saved = on ? saved.concat([j.id]) : saved.filter(function (x) { return x !== j.id; });
        store("ll_jokes_saved", saved); syncJoke(j.id); renderTabs();
        llEvt("joke_save", { joke: j.id, cat: j.cat, on: on });
        if (tab === "fav") renderList();
      } else if (act === "copy") {
        copyJoke(j, t); llEvt("joke_copy", { joke: j.id, cat: j.cat });
      } else if (act === "card") {
        shareCard(j, t);
      } else if (act === "x") {
        llEvt("joke_share_x", { joke: j.id, cat: j.cat });
      } else if (act === "wa") {
        llEvt("joke_share_wa", { joke: j.id, cat: j.cat });
      } else if (act === "fb") {
        llEvt("joke_share_fb", { joke: j.id, cat: j.cat });
      }
      return;
    }
    if (e.target.closest("[data-close]")) closeModal();
    var tb = e.target.closest(".jk-tabs button");
    if (tb) {
      setTab(tb.dataset.t);
      var drawer = $("jk-drawer");
      if (drawer) { try { drawer.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (err) { drawer.scrollIntoView(); } }
      llEvt("joke_tab", { tab: tab, locked: tab === "dirty" && !adultOK });
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !$("jk-modal").hidden) closeModal();
  });

  function boot() {
    renderFeatured(); renderTabs();
    var params; try { params = new URLSearchParams(location.search); } catch (e) {}
    var deep = params && params.get("j");
    var qs = params && params.get("q");
    if (qs) { query = qs; $("jk-q").value = qs; }
    if (deep && BY[deep]) {
      var j = BY[deep];
      tab = j.cat; renderTabs(); renderList(); openModal(j, "sent");
      llEvt("joke_deeplink", { joke: j.id, cat: j.cat });
    } else {
      renderList();
    }
    $("jk-q").addEventListener("input", function () { query = this.value; shown = PAGE; renderList(); });
    $("jk-q").addEventListener("change", function () { var q = this.value.trim(); if (q) llEvt("joke_search", { q: q.slice(0, 40), tab: tab }); });
    $("jk-random").onclick = function () {
      if (tab === "dirty" && !adultOK) { renderList(); return; }
      var j = randomJoke(modalJoke && !$("jk-modal").hidden ? modalJoke.id : null);
      if (j) openModal(j, "random");
      llEvt("joke_random", { cat: j ? j.cat : "" });
    };
    $("jk-more").onclick = function () { shown += PAGE; renderList(); llEvt("joke_more", { tab: tab }); };
    $("jk-adult").onclick = function () {
      adultOK = true; try { sessionStorage.setItem("ll_adult", "1"); } catch (e) {}
      renderList(); llEvt("joke_adult_ok", {});
    };
    $("jk-leave").onclick = function () { setTab("dad"); };
    $("jk-close").onclick = closeModal;
    $("jk-again").onclick = function () {
      var prev = modalJoke;
      var nj = randomJoke(prev ? prev.id : null); if (!nj) return;
      openModal(nj, modalMode === "random" ? "random" : "turn");
      llEvt("joke_random", { cat: nj.cat, via: "modal" });
    };
    $("jk-drawer-link").onclick = function (e) { e.preventDefault(); closeModal(); };
    llEvt("joke_view", { tab: tab });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

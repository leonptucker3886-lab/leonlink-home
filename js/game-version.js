/* game-version.js — version pill and self updater for LeonLink games.
 *
 * Each game page sets its own version with:
 *   <meta name="version" content="1.0.0">
 *
 * The live list of versions is /games/versions.js. Rebuild that file with
 *   node scripts/sync-game-versions.mjs
 * after you change a game version.
 *
 * The script shows a small "v1.0.0" pill in the corner. Tap it to check for
 * an update. It also checks on load, on focus and every five minutes. When a
 * newer version is live, a banner offers a one-tap update: service workers
 * for this game are refreshed and the page reloads on a fresh network copy.
 * Downloaded copies (opened from a file or another address) point at the live
 * page for the update.
 */
(function () {
  'use strict';

  var meta = document.querySelector('meta[name="version"]');
  var VERSION = meta ? String(meta.getAttribute('content') || '').trim().replace(/^v/i, '') : '';
  if (!VERSION) return;
  if (window.LLGameVersion && window.LLGameVersion.ready) return;

  var VERSIONS_URL = 'https://www.leonlink.net/games/versions.js';
  var CHECK_EVERY_MS = 5 * 60 * 1000;
  var MIN_GAP_MS = 60 * 1000;
  var CHECK_DELAY_MS = 900;

  var LIVE_HOST = /(^|\.)leonlink\.net$/i.test(location.hostname) && /^https?:$/.test(location.protocol);
  var IS_FILE = /^(?:file|blob|data):$/i.test(location.protocol);
  var PAGE_URL = canonicalUrl();
  var PAGE_KEY = PAGE_URL ? pathKey(PAGE_URL) : location.pathname;
  var REMOTE = null;
  var LATEST = '';
  var DISMISSED = '';
  var loading = false;
  var lastCheck = 0;
  var booted = false;
  var toastTimer = 0;

  function canonicalUrl() {
    var link = document.querySelector('link[rel="canonical"]');
    var href = link && (link.href || link.getAttribute('href'));
    if (href && /^https?:\/\//i.test(href)) return href.split('#')[0];
    if (/^https?:$/.test(location.protocol)) return location.origin + location.pathname;
    return '';
  }

  function pathKey(url) {
    try { return new URL(url, 'https://www.leonlink.net').pathname; } catch (e) { return ''; }
  }

  function parseVersion(v) {
    return String(v || '').trim().replace(/^v/i, '')
      .split(/[^0-9]+/).filter(Boolean)
      .map(function (n) { return parseInt(n, 10) || 0; });
  }

  function isNewer(candidate, current) {
    var a = parseVersion(candidate);
    var b = parseVersion(current);
    if (!a.length) return false;
    var len = Math.max(a.length, b.length);
    for (var i = 0; i < len; i++) {
      var d = (a[i] || 0) - (b[i] || 0);
      if (d !== 0) return d > 0;
    }
    return false;
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------- styles (ids beat page styles; !important guards resets) ---------- */

  var css = document.createElement('style');
  css.id = 'll-game-version-style';
  css.textContent =
    '#ll-game-version{position:fixed!important;right:calc(8px + env(safe-area-inset-right,0px))!important;bottom:calc(8px + env(safe-area-inset-bottom,0px))!important;left:auto!important;top:auto!important;z-index:2147482000!important;display:block!important;visibility:visible!important;opacity:.78;margin:0!important;padding:3px 9px!important;width:auto!important;height:auto!important;min-width:0!important;min-height:0!important;max-width:none!important;border-radius:999px!important;border:1px solid rgba(232,163,61,.6)!important;background:rgba(8,8,12,.74)!important;color:#ffe6b0!important;font:700 11px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important;letter-spacing:.04em!important;text-transform:none!important;text-shadow:none!important;text-align:center!important;cursor:pointer!important;box-shadow:0 2px 10px rgba(0,0,0,.35)!important;transform:none!important;touch-action:manipulation!important;user-select:none!important;-webkit-user-select:none!important;-webkit-tap-highlight-color:transparent!important}' +
    '#ll-game-version:hover,#ll-game-version:focus-visible{opacity:1!important;border-color:#ffd36b!important;outline:none!important}' +
    '#ll-game-version.ll-v-newer{opacity:1!important;border-color:#ffd36b!important;background:#ffd36b!important;color:#1b1205!important}' +
    '#ll-game-update{position:fixed!important;left:50%!important;top:calc(10px + env(safe-area-inset-top,0px))!important;transform:translateX(-50%)!important;z-index:2147483000!important;display:none;align-items:center!important;gap:10px!important;box-sizing:border-box!important;max-width:calc(100vw - 20px)!important;margin:0!important;padding:9px 10px 9px 16px!important;border-radius:14px!important;border:1px solid #e8a33d!important;background:#15101f!important;color:#fff5df!important;font:700 13px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important;text-align:left!important;letter-spacing:0!important;text-transform:none!important;box-shadow:0 12px 34px rgba(0,0,0,.6)!important;visibility:visible!important;opacity:1!important}' +
    '#ll-game-update.ll-show{display:flex!important}' +
    '#ll-game-update span{display:block!important;min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;color:#fff5df!important;font:inherit!important}' +
    '#ll-game-update button{appearance:none!important;-webkit-appearance:none!important;display:inline-block!important;margin:0!important;border-radius:999px!important;width:auto!important;height:auto!important;min-width:0!important;min-height:36px!important;padding:0 14px!important;font:800 12.5px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important;letter-spacing:.04em!important;text-transform:none!important;white-space:nowrap!important;cursor:pointer!important;box-shadow:none!important;text-shadow:none!important}' +
    '#ll-game-update .ll-now{background:#ffd36b!important;color:#1b1205!important;border:0!important}' +
    '#ll-game-update .ll-later{background:transparent!important;color:#ffd9a0!important;border:1px solid rgba(255,211,107,.5)!important}' +
    '#ll-game-update button:disabled{opacity:.65!important;cursor:default!important}' +
    '#ll-game-toast{position:fixed!important;right:calc(8px + env(safe-area-inset-right,0px))!important;bottom:calc(40px + env(safe-area-inset-bottom,0px))!important;left:auto!important;top:auto!important;z-index:2147482500!important;display:none;box-sizing:border-box!important;max-width:min(290px,calc(100vw - 20px))!important;margin:0!important;padding:8px 12px!important;border-radius:12px!important;border:1px solid rgba(232,163,61,.5)!important;background:rgba(12,10,18,.95)!important;color:#ffe6b0!important;font:600 12px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important;text-align:left!important;box-shadow:0 8px 24px rgba(0,0,0,.5)!important}' +
    '#ll-game-toast.ll-show{display:block!important}';
  (document.head || document.documentElement).appendChild(css);

  /* ---------- ui ---------- */

  var banner = el('div', { id: 'll-game-update', role: 'alert', 'aria-live': 'polite' });
  var bannerText = el('span', { id: 'll-game-update-text' }, 'Update ready');
  var nowBtn = el('button', { type: 'button', id: 'll-game-update-now', class: 'll-now' }, 'Update now');
  var laterBtn = el('button', { type: 'button', id: 'll-game-update-later', class: 'll-later' }, 'Later');
  banner.appendChild(bannerText);
  banner.appendChild(nowBtn);
  banner.appendChild(laterBtn);

  var toast = el('div', { id: 'll-game-toast', role: 'status', 'aria-live': 'polite' });

  var pill = el('button', {
    type: 'button',
    id: 'll-game-version',
    title: 'Version ' + VERSION + ' \u00b7 tap to check for updates',
    'aria-label': 'Game version ' + VERSION + '. Tap to check for updates.'
  }, 'v' + VERSION);

  /* Keep taps and keys on this ui away from game controls. */
  [banner, toast, pill].forEach(function (node) {
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'dblclick', 'wheel', 'keydown', 'keyup', 'keypress'].forEach(function (type) {
      node.addEventListener(type, function (e) { e.stopPropagation(); });
    });
  });

  var host = document.body || document.documentElement;
  host.appendChild(banner);
  host.appendChild(toast);
  host.appendChild(pill);

  /* ---------- update check ---------- */

  function say(msg) {
    toast.textContent = msg;
    toast.classList.add('ll-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('ll-show'); }, 3500);
  }

  function showBanner() {
    if (!LATEST) return;
    bannerText.textContent = 'Update v' + LATEST + ' is ready';
    banner.classList.add('ll-show');
  }

  function hideBanner() { banner.classList.remove('ll-show'); }

  function loadVersions(done) {
    var old = document.getElementById('ll-game-versions-data');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var s = document.createElement('script');
    s.id = 'll-game-versions-data';
    s.async = true;
    s.src = VERSIONS_URL + '?t=' + Date.now();
    var finished = false;
    function finish(ok) {
      if (finished) return;
      finished = true;
      s.onload = s.onerror = null;
      if (s.parentNode) s.parentNode.removeChild(s);
      done(ok);
    }
    s.onload = function () {
      var list = window.LL_GAME_VERSIONS;
      REMOTE = list && list.games ? list.games : null;
      finish(!!REMOTE);
    };
    s.onerror = function () { finish(false); };
    (document.head || document.documentElement).appendChild(s);
    setTimeout(function () { finish(false); }, 8000);
  }

  function versionFor(key) {
    if (!REMOTE || !key) return '';
    var entry = REMOTE[key];
    if (entry == null && /\/index\.html$/.test(key)) entry = REMOTE[key.replace(/\/index\.html$/, '/')];
    if (entry == null && /\/$/.test(key)) entry = REMOTE[key + 'index.html'];
    if (entry == null && key.charAt(0) !== '/') entry = REMOTE['/' + key];
    if (typeof entry === 'string') return entry;
    return entry && entry.version ? String(entry.version) : '';
  }

  function markUpdate(latest, manual) {
    LATEST = latest;
    pill.classList.add('ll-v-newer');
    pill.textContent = 'v' + VERSION + ' \u2192 v' + latest;
    pill.title = 'Version ' + VERSION + ' \u00b7 version ' + latest + ' is ready. Tap to update.';
    pill.setAttribute('aria-label', 'Game version ' + VERSION + '. Version ' + latest + ' is ready. Tap to update.');
    if (manual || DISMISSED !== latest) showBanner();
  }

  function check(manual) {
    var now = Date.now();
    if (loading) return;
    if (!manual && now - lastCheck < MIN_GAP_MS) return;
    lastCheck = now;
    loading = true;
    loadVersions(function (ok) {
      loading = false;
      if (!ok) {
        if (manual) say("Couldn't check for updates. You may be offline.");
        return;
      }
      var latest = versionFor(PAGE_KEY);
      if (latest && isNewer(latest, VERSION)) {
        markUpdate(latest, manual);
        if (manual) say('Version ' + latest + ' is ready. Tap Update now.');
      } else if (manual) {
        say('You are on the newest version (v' + VERSION + ').');
      }
    });
  }

  function updateNow() {
    if (!LATEST) { check(true); return; }
    nowBtn.disabled = true;
    nowBtn.textContent = 'Updating\u2026';
    var currentKey = pathKey(location.href);
    var target = PAGE_URL || location.href.split('#')[0];
    var samePage = !IS_FILE && currentKey && pathKey(target) === currentKey;
    function go() {
      if (!samePage) { location.href = target; return; }
      var done = function () { location.reload(); };
      if (typeof fetch === 'function') {
        fetch(location.href.split('#')[0], { cache: 'reload' }).catch(function () {}).then(done);
      } else {
        done();
      }
    }
    var regsP = (navigator.serviceWorker && navigator.serviceWorker.getRegistrations)
      ? navigator.serviceWorker.getRegistrations().catch(function () { return []; })
      : Promise.resolve([]);
    regsP.then(function (regs) {
      return Promise.all((regs || []).map(function (reg) {
        try {
          var scopePath = new URL(reg.scope).pathname;
          if (scopePath === '/' || PAGE_KEY.indexOf(scopePath) === 0) return reg.unregister().catch(function () {});
        } catch (e) {}
        return Promise.resolve();
      }));
    }).catch(function () {}).then(go);
  }

  /* ---------- wiring ---------- */

  pill.addEventListener('click', function () {
    try { pill.blur(); } catch (e) {}
    if (LATEST) { DISMISSED = ''; showBanner(); }
    check(true);
  });
  nowBtn.addEventListener('click', function () {
    try { nowBtn.blur(); } catch (e) {}
    updateNow();
  });
  laterBtn.addEventListener('click', function () {
    try { laterBtn.blur(); } catch (e) {}
    DISMISSED = LATEST;
    hideBanner();
  });
  toast.addEventListener('click', function () { toast.classList.remove('ll-show'); });

  window.LLGameVersion = {
    ready: true,
    version: VERSION,
    check: function () { check(true); },
    reload: updateNow
  };

  function start() {
    if (booted) return;
    booted = true;
    setTimeout(function () { check(false); }, CHECK_DELAY_MS);
    setInterval(function () { check(false); }, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' || !document.hidden) check(false);
    });
    window.addEventListener('focus', function () { check(false); });
  }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();

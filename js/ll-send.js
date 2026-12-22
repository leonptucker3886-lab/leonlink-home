/* ll-send.js - small share helper.
 * window.LLSend(text, url) -> Promise<'shared'|'copied'|false>
 * window.LLSendAttach(button, textOrFn, doneLabel) wires a click handler.
 * Uses the native share sheet when the browser has one. Otherwise copies the text and link.
 */
(function () {
  "use strict";
  if (window.LLSend) return;

  function legacyCopy(t) {
    try {
      var ta = document.createElement("textarea");
      ta.value = t;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return legacyCopy(t); });
    }
    return Promise.resolve(legacyCopy(t));
  }

  function send(text, url) {
    var u = (url === undefined) ? location.href : url;
    var body = text || document.title || "";
    var full = body + (u ? (body ? " " : "") + u : "");
    if (navigator.share) {
      var data = { title: document.title || "LeonLink", text: body || document.title || "LeonLink" };
      if (u) data.url = u;
      return navigator.share(data).then(function () { return "shared"; }).catch(function (err) {
        if (err && err.name === "AbortError") return false;
        return copyText(full).then(function (ok) { return ok ? "copied" : false; });
      });
    }
    return copyText(full).then(function (ok) { return ok ? "copied" : false; });
  }

  function attach(btn, getText, doneLabel) {
    if (!btn || btn._llSend) return;
    btn._llSend = 1;
    var idle = btn.textContent;
    btn.addEventListener("click", function () {
      var text = (typeof getText === "function") ? getText() : getText;
      send(text).then(function (res) {
        if (!res) return;
        btn.textContent = (res === "shared") ? "Shared" : (doneLabel || "Link copied");
        setTimeout(function () { if (btn.isConnected) btn.textContent = idle; }, 2600);
      });
    });
  }

  window.LLSend = send;
  window.LLSendAttach = attach;
})();

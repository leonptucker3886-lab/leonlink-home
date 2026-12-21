/* Inkline Android shell: saves blob:/data: downloads (docx, html, txt, md, backups)
   through the native bridge so exports land in the device Downloads folder. */
(function () {
  if (window.__inklineAndroidShell) return;
  window.__inklineAndroidShell = true;

  function fileName(a) {
    var n = (a.getAttribute && a.getAttribute('download')) || a.download || '';
    if (!n) {
      try { n = decodeURIComponent((new URL(a.href, location.href)).pathname.split('/').pop() || ''); } catch (e) { n = ''; }
    }
    return n || 'inkline-document';
  }

  function handle(a) {
    if (!a || !a.href) return false;
    var href = a.getAttribute('href') || a.href;
    if (!/^(blob:|data:)/i.test(href)) return false;
    var name = fileName(a);
    fetch(href).then(function (r) { return r.blob(); }).then(function (b) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result || '');
        var i = s.indexOf(',');
        if (i < 0) return;
        if (window.InklineAndroid && window.InklineAndroid.saveBase64) {
          window.InklineAndroid.saveBase64(name, b.type || 'application/octet-stream', s.slice(i + 1));
        }
      };
      fr.readAsDataURL(b);
    }).catch(function () {});
    return true;
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (a && handle(a)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  if (window.HTMLAnchorElement && HTMLAnchorElement.prototype) {
    var origClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.hasAttribute && this.hasAttribute('download') && handle(this)) return;
      return origClick.apply(this, arguments);
    };
  }
})();

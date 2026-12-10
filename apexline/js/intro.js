/* APEXLINE 5-second intro: LEONLINK PRESENTS, then the game name. Tap or key to skip. */
(function () {
  'use strict';
  var NAME = 'APEXLINE';
  var SUB = 'Night runs. Deep tuning.';
  var done = false;

  function finish() {
    if (done) return;
    done = true;
    var el = document.getElementById('intro');
    if (el) {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.remove(); }, 520);
    }
    try { sessionStorage.setItem('apexline.intro', '1'); } catch (e) { }
    window.ApexIntroDone = true;
    try { window.dispatchEvent(new Event('apex-intro-done')); } catch (e) { }
  }

  function logo() {
    return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="54" fill="none" stroke="#e8a33d" stroke-width="3"/>' +
      '<circle cx="60" cy="60" r="44" fill="none" stroke="#e8a33d" stroke-width="1" opacity=".45"/>' +
      '<path d="M34 84L60 30l26 54" fill="none" stroke="#f3ead8" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M46 66h28" stroke="#e8a33d" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M60 30v54" stroke="#b3232a" stroke-width="2" opacity=".7"/>' +
      '</svg>';
  }

  function mount() {
    var skipOnce = false;
    try { skipOnce = sessionStorage.getItem('apexline.intro') === '1'; } catch (e) { }
    if (skipOnce) { finish(); return; }
    var el = document.createElement('div');
    el.id = 'intro';
    el.setAttribute('role', 'presentation');
    el.innerHTML =
      '<div class="road"></div><div class="glowline"></div>' +
      '<div class="streak" style="top:38%;left:-10%"></div>' +
      '<div class="streak" style="top:44%;left:-10%;animation-delay:1.9s"></div>' +
      '<div class="kick">A LeonLink game</div>' +
      '<div class="pres">LEONLINK PRESENTS</div>' +
      '<div class="mark">' + logo() + '</div>' +
      '<div class="name">' + NAME + '<small>NIGHT RUNS</small></div>' +
      '<div class="sub">' + SUB + '</div>' +
      '<div class="skip">TAP TO SKIP</div>';
    document.body.appendChild(el);
    el.addEventListener('click', finish);
    window.addEventListener('keydown', finish, { once: true });
    setTimeout(finish, 5000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();

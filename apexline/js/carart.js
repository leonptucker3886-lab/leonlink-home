/* APEXLINE car art. One shape language for the garage (side view) and the
   track (rear view), so the car you paint is the car you drive. */
(function (root) {
  'use strict';

  var ART = {};
  var seq = 0;
  function uid() { seq += 1; return 'ca' + seq; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hex2rgb(h) {
    h = String(h || '#121a2b').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join('');
    return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0];
  }
  function mix(a, b, t) {
    var A = hex2rgb(a), B = hex2rgb(b);
    return '#' + A.map(function (v, i) {
      var n = Math.max(0, Math.min(255, Math.round(v + (B[i] - v) * t)));
      return (n < 16 ? '0' : '') + n.toString(16);
    }).join('');
  }
  function norm(p) {
    return Object.assign({
      color: '#121a2b', accent: '#d8a13a', finish: 'gloss',
      livery: 'none', number: '', rim: '#c9c3b2', glow: '#000000'
    }, p || {});
  }

  /* One row per body. Side numbers live in a 320 x 140 box. */
  var BODY = {
    hatch:  { roofY: 40, roofF: 104, roofB: 196, belt: 64, hood: 68, back: 292, wing: 0, rails: 0, wide: 0.0 },
    sedan:  { roofY: 38, roofF: 100, roofB: 204, belt: 62, hood: 66, back: 296, wing: 0, rails: 0, wide: 0.0 },
    coupe:  { roofY: 34, roofF: 104, roofB: 192, belt: 62, hood: 64, back: 294, wing: 16, rails: 0, wide: 0.1 },
    muscle: { roofY: 36, roofF: 98, roofB: 202, belt: 60, hood: 62, back: 300, wing: 6, rails: 0, wide: 0.08 },
    super:  { roofY: 44, roofF: 114, roofB: 196, belt: 66, hood: 58, back: 296, wing: 22, rails: 0, wide: 0.22 },
    hyper:  { roofY: 48, roofF: 118, roofB: 200, belt: 68, hood: 56, back: 298, wing: 26, rails: 0, wide: 0.3 },
    proto:  { roofY: 50, roofF: 122, roofB: 202, belt: 70, hood: 54, back: 300, wing: 30, rails: 0, wide: 0.34 },
    rally:  { roofY: 36, roofF: 106, roofB: 194, belt: 62, hood: 64, back: 292, wing: 18, rails: 0, wide: 0.14 },
    truck:  { roofY: 32, roofF: 100, roofB: 194, belt: 56, hood: 70, back: 300, wing: 0, rails: 1, wide: 0.16 },
    suv:    { roofY: 32, roofF: 98, roofB: 200, belt: 56, hood: 70, back: 298, wing: 0, rails: 1, wide: 0.12 },
    ev:     { roofY: 40, roofF: 102, roofB: 202, belt: 64, hood: 68, back: 296, wing: 0, rails: 0, wide: 0.06 }
  };

  /* ---------------- side view: garage, detail, cards ---------------- */
  ART.side = function (paint, body, opts) {
    var p = norm(paint);
    var g = BODY[body] || BODY.coupe;
    var id = uid();
    var ink = '#05070a';
    var bottom = 104, ground = 118, wy = 97, wr = 21;
    var nose = 24, back = g.back, roofY = g.roofY, belt = g.belt, hood = g.hood;
    var roofF = g.roofF, roofB = g.roofB;
    var frontW = 88, rearW = 246;
    var shine = p.finish === 'matte' ? 0.04 : p.finish === 'chrome' ? 0.6 : p.finish === 'metallic' ? 0.34 : 0.42;
    var dark = mix(p.color, '#000000', 0.55);
    var deep = mix(p.color, '#000000', 0.75);
    var light = mix(p.color, '#ffffff', shine);
    var bottle = mix(p.color, '#ffffff', Math.min(0.75, shine + 0.28));
    var arch = wr + 9;
    var rearR = rearW + arch, rearL = rearW - arch;
    var frontR = frontW + arch, frontL = frontW - arch;

    var outline = 'M' + nose + ' ' + bottom +
      ' C' + (nose - 9) + ' ' + (bottom - 18) + ' ' + (nose - 7) + ' ' + (hood + 12) + ' ' + (nose + 22) + ' ' + (hood - 2) +
      ' L' + (roofF - 18) + ' ' + belt +
      ' L' + (roofF - 4) + ' ' + (roofY + 5) +
      ' Q' + (roofF + 3) + ' ' + roofY + ' ' + (roofF + 18) + ' ' + roofY +
      ' L' + (roofB - 16) + ' ' + roofY +
      ' Q' + (roofB - 2) + ' ' + roofY + ' ' + (roofB + 8) + ' ' + (roofY + 7) +
      ' L' + (roofB + 32) + ' ' + belt +
      ' L' + (back - 10) + ' ' + (belt - 2) +
      ' Q' + back + ' ' + belt + ' ' + back + ' ' + (belt + 13) +
      ' L' + back + ' ' + bottom +
      ' L' + rearR + ' ' + bottom +
      ' A' + arch + ' ' + arch + ' 0 0 0 ' + rearL + ' ' + bottom +
      ' L' + frontR + ' ' + bottom +
      ' A' + arch + ' ' + arch + ' 0 0 0 ' + frontL + ' ' + bottom +
      ' Z';

    var shell = '<path d="' + outline + '" fill="url(#' + id + 'b)" stroke="' + ink + '" stroke-width="2.6" stroke-linejoin="round"/>';

    /* paint, glass and trim */
    var glassF = [(roofF - 12), belt - 2, (roofF + 1), roofY + 8, (roofF + 26), roofY + 8, (roofF + 30), belt - 2];
    var glassR = [(roofB - 8), roofY + 8, (roofB + 4), belt - 2, (roofB - 4), belt - 2, (roofB - 26), roofY + 8];

    function quad(a) { return 'M' + a[0] + ' ' + a[1] + ' L' + a[2] + ' ' + a[3] + ' L' + a[4] + ' ' + a[5] + ' L' + a[6] + ' ' + a[7] + ' Z'; }

    var livery = '';
    if (p.livery === 'stripes') {
      livery = '<rect x="0" y="' + (belt + 2) + '" width="320" height="6" fill="' + p.accent + '"/>' +
        '<rect x="0" y="' + (belt + 12) + '" width="320" height="6" fill="' + p.accent + '"/>';
    } else if (p.livery === 'center') {
      livery = '<rect x="0" y="' + (belt + 4) + '" width="320" height="10" fill="' + p.accent + '"/>';
    } else if (p.livery === 'rally') {
      livery = '<rect x="0" y="' + belt + '" width="46" height="' + (bottom - belt) + '" fill="' + p.accent + '"/>' +
        '<rect x="256" y="' + belt + '" width="64" height="' + (bottom - belt) + '" fill="' + p.accent + '"/>';
    } else if (p.livery === 'splash') {
      livery = '<g fill="' + p.accent + '"><circle cx="76" cy="' + (belt + 14) + '" r="14" opacity=".92"/><circle cx="104" cy="' + (belt + 22) + '" r="7" opacity=".8"/><circle cx="206" cy="' + (belt + 12) + '" r="11" opacity=".85"/></g>';
    } else if (p.livery === 'checker') {
      var cells = '';
      for (var r = 0; r < 3; r++) for (var c = 0; c < 9; c++) {
        if ((r + c) % 2) continue;
        cells += '<rect x="' + (34 + c * 20) + '" y="' + (belt + 3 + r * 7) + '" width="10" height="7"/>';
      }
      livery = '<g fill="' + p.accent + '">' + cells + '</g>';
    } else if (p.livery === 'fade') {
      livery = '<rect x="0" y="' + belt + '" width="320" height="' + (bottom - belt) + '" fill="url(#' + id + 'f)"/>';
    } else if (p.livery === 'flames') {
      livery = '<path d="M268 ' + (belt + 30) + ' q-26 -22 -56 -8 q-16 -16 -34 -2 q-14 -14 -28 -4 l0 16 z" fill="' + p.accent + '" opacity=".95"/>';
    }

    var number = p.number
      ? '<circle cx="176" cy="' + (belt + 22) + '" r="12" fill="#f4f1e6" opacity=".95"/>' +
        '<text x="176" y="' + (belt + 27) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="14" fill="#121a2b">' + esc(String(p.number).slice(0, 2)) + '</text>'
      : '';

    var wingTop = belt - Math.max(10, g.wing);
    var wing = g.wing > 0
      ? '<g stroke="' + ink + '" stroke-width="1.6" stroke-linejoin="round">' +
        '<rect x="' + (back - 34) + '" y="' + wingTop + '" width="38" height="5" rx="2" fill="' + deep + '"/>' +
        '<rect x="' + (back - 30) + '" y="' + (wingTop + 4) + '" width="5" height="' + (belt + 4 - wingTop - 4) + '" fill="' + deep + '"/>' +
        '<rect x="' + (back - 9) + '" y="' + (wingTop + 4) + '" width="5" height="' + (belt + 4 - wingTop - 4) + '" fill="' + deep + '"/>' +
        '</g>'
      : '';

    var rails = g.rails
      ? '<rect x="' + (roofF + 16) + '" y="' + (roofY - 5) + '" width="' + (roofB - roofF - 32) + '" height="3" rx="1.5" fill="' + deep + '"/>'
      : '';

    var wheel = function (x) {
      return '<g><circle cx="' + x + '" cy="' + wy + '" r="' + (wr + 3) + '" fill="#07090d"/>' +
        '<circle cx="' + x + '" cy="' + wy + '" r="' + wr + '" fill="' + ink + '"/>' +
        '<circle cx="' + x + '" cy="' + wy + '" r="' + (wr - 4) + '" fill="#1a2028"/>' +
        '<circle cx="' + x + '" cy="' + wy + '" r="' + (wr - 7) + '" fill="' + p.rim + '"/>' +
        '<circle cx="' + x + '" cy="' + wy + '" r="' + (wr - 7) + '" fill="none" stroke="' + mix(p.rim, '#000000', 0.45) + '" stroke-width="1.4"/>' +
        '<g stroke="' + mix(p.rim, '#000000', 0.55) + '" stroke-width="1.6">' +
        [0, 72, 144, 216, 288].map(function (a) {
          var rad = a * Math.PI / 180;
          return '<line x1="' + x + '" y1="' + wy + '" x2="' + (x + Math.cos(rad) * (wr - 8)) + '" y2="' + (wy + Math.sin(rad) * (wr - 8)) + '"/>';
        }).join('') + '</g>' +
        '<circle cx="' + x + '" cy="' + wy + '" r="3" fill="' + ink + '"/></g>';
    };

    var glow = (p.glow && p.glow !== '#000000' && p.glow !== '#00000000')
      ? '<ellipse cx="160" cy="112" rx="126" ry="12" fill="' + p.glow + '" opacity=".38"/>'
      : '';

    return '<svg viewBox="0 0 320 140" class="carart" role="img" aria-label="' + esc((opts && opts.label) || 'Car') + '">' +
      '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0.15" y2="1">' +
      '<stop offset="0" stop-color="' + bottle + '"/><stop offset=".32" stop-color="' + light + '"/>' +
      '<stop offset=".62" stop-color="' + p.color + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0.5" y2="1">' +
      '<stop offset="0" stop-color="#c9dcef" stop-opacity=".92"/><stop offset=".45" stop-color="#7d97b6" stop-opacity=".9"/><stop offset="1" stop-color="#1b2431" stop-opacity=".98"/></linearGradient>' +
      '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + p.accent + '" stop-opacity="0"/><stop offset="1" stop-color="' + p.accent + '"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><path d="' + outline + '"/></clipPath>' +
      '</defs>' +
      glow +
      '<ellipse cx="160" cy="119" rx="132" ry="8" fill="#000" opacity=".5"/>' +
      shell +
      '<g clip-path="url(#' + id + 'c)">' +
      '<rect x="0" y="' + (bottom - 22) + '" width="320" height="22" fill="' + deep + '" opacity=".45"/>' +
      livery + number +
      '</g>' +
      /* glass */
      '<path d="' + quad(glassF) + '" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="' + quad(glassR) + '" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="1.8" stroke-linejoin="round"/>' +
      /* side windows */
      '<path d="M' + (roofF + 30) + ' ' + (roofY + 9) + ' L' + (roofB - 26) + ' ' + (roofY + 9) + ' L' + (roofB - 18) + ' ' + (belt - 3) + ' L' + (roofF + 34) + ' ' + (belt - 3) + ' Z" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="1.6" opacity=".96"/>' +
      '<path d="M' + (roofF + 12) + ' ' + (roofY + 12) + ' L' + (roofF + 40) + ' ' + (roofY + 12) + ' L' + (roofF + 58) + ' ' + (belt - 6) + ' L' + (roofF + 34) + ' ' + (belt - 6) + ' Z" fill="#ffffff" opacity=".18"/>' +
      /* trim */
      '<path d="M' + (roofF + 18) + ' ' + (belt + 1) + ' L' + (back - 14) + ' ' + (belt + 1) + '" stroke="' + mix(p.color, '#ffffff', .5) + '" stroke-width="1.2" opacity=".45"/>' +
      '<path d="M' + (roofF + 20) + ' ' + (belt - 3) + ' L' + (roofB - 20) + ' ' + (belt - 3) + '" stroke="' + ink + '" stroke-width="2" opacity=".55"/>' +
      '<rect x="' + (roofF + 52) + '" y="' + (belt + 8) + '" width="16" height="4" rx="2" fill="' + mix(p.color, '#ffffff', .55) + '" opacity=".55"/>' +
      /* door seam */
      '<path d="M' + (roofF + 78) + ' ' + (belt + 4) + ' L' + (roofF + 78) + ' ' + (bottom - 8) + '" stroke="' + deep + '" stroke-width="1.6" opacity=".5"/>' +
      /* mirror */
      '<path d="M' + (roofF + 16) + ' ' + (belt - 8) + ' l14 -4 l3 7 l-14 4 z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.2"/>' +
      /* lights */
      '<g><rect x="' + (nose + 2) + '" y="' + (hood + 6) + '" width="20" height="8" rx="3" fill="#ffeec2"/>' +
      '<rect x="' + (nose + 2) + '" y="' + (hood + 6) + '" width="20" height="8" rx="3" fill="none" stroke="' + ink + '" stroke-width="1"/></g>' +
      '<g><rect x="' + (back - 16) + '" y="' + (belt + 4) + '" width="15" height="7" rx="2.5" fill="#ff4b3a"/>' +
      '<rect x="' + (back - 16) + '" y="' + (belt + 4) + '" width="15" height="7" rx="2.5" fill="none" stroke="' + ink + '" stroke-width="1"/></g>' +
      '<rect x="' + (frontR + 2) + '" y="' + (bottom - 9) + '" width="' + (rearL - frontR - 4) + '" height="7" rx="3" fill="' + deep + '" opacity=".8"/>' +
      '<rect x="' + (back - 2) + '" y="' + (bottom - 14) + '" width="10" height="6" rx="2" fill="#0b0d12"/>' +
      wing + rails +
      wheel(frontW) + wheel(rearW) +
      '</svg>';
  };

  /* ---------------- rear view: the race ---------------- */
  ART.rear = function (paint, body) {
    var p = norm(paint);
    var g = BODY[body] || BODY.coupe;
    var id = uid();
    var ink = '#05070a';
    var shine = p.finish === 'matte' ? 0.05 : p.finish === 'chrome' ? 0.5 : p.finish === 'metallic' ? 0.32 : 0.4;
    var dark = mix(p.color, '#000000', 0.55);
    var deep = mix(p.color, '#000000', 0.78);
    var light = mix(p.color, '#ffffff', shine);
    var wide = 16 + g.wide * 26;
    var wingY = g.wing > 0 ? 34 : 46;

    var livery = '';
    if (p.livery === 'stripes') {
      livery = '<rect x="106" y="40" width="9" height="96" fill="' + p.accent + '"/><rect x="145" y="40" width="9" height="96" fill="' + p.accent + '"/>';
    } else if (p.livery === 'center') {
      livery = '<rect x="118" y="38" width="24" height="100" fill="' + p.accent + '"/>';
    } else if (p.livery === 'checker') {
      livery = '<g fill="' + p.accent + '">' + [0, 1, 2].map(function (r) {
        return [0, 1, 2, 3, 4, 5].map(function (c) {
          if ((r + c) % 2) return '';
          return '<rect x="' + (78 + c * 18) + '" y="' + (98 + r * 8) + '" width="9" height="8"/>';
        }).join('');
      }).join('') + '</g>';
    } else if (p.livery === 'flames') {
      livery = '<path d="M74 132 q22 -34 36 -8 q10 -22 28 -6 q12 -22 30 -4 l0 24 z" fill="' + p.accent + '" opacity=".9"/>';
    } else if (p.livery === 'rally') {
      livery = '<rect x="34" y="112" width="192" height="26" fill="' + p.accent + '"/>';
    } else if (p.livery === 'splash') {
      livery = '<g fill="' + p.accent + '"><circle cx="96" cy="112" r="11"/><circle cx="164" cy="124" r="8"/><circle cx="132" cy="104" r="6"/></g>';
    } else if (p.livery === 'fade') {
      livery = '<rect x="34" y="86" width="192" height="58" fill="url(#' + id + 'f)"/>';
    }

    var number = p.number
      ? '<circle cx="130" cy="112" r="13" fill="#f4f1e6" opacity=".95"/>' +
        '<text x="130" y="117" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="15" fill="#121a2b">' + esc(String(p.number).slice(0, 2)) + '</text>'
      : '';

    var wing = g.wing > 0
      ? '<g stroke="' + ink + '" stroke-width="2" stroke-linejoin="round">' +
        '<rect x="' + (74 - wide * 0.3) + '" y="' + wingY + '" width="' + (112 + wide * 0.6) + '" height="7" rx="3" fill="' + deep + '"/>' +
        '<rect x="94" y="' + (wingY + 7) + '" width="6" height="12" fill="' + deep + '"/>' +
        '<rect x="160" y="' + (wingY + 7) + '" width="6" height="12" fill="' + deep + '"/>' +
        '</g>'
      : '';

    var tyres = '<rect x="' + (16 - wide * 0.2) + '" y="98" width="30" height="58" rx="8" fill="#07090d"/>' +
      '<rect x="' + (214 + wide * 0.2) + '" y="98" width="30" height="58" rx="8" fill="#07090d"/>';

    return '<svg viewBox="0 0 260 168" xmlns="http://www.w3.org/2000/svg" class="carart" role="img" aria-label="Rear of the car">' +
      '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + light + '"/><stop offset=".45" stop-color="' + p.color + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0.4" y2="1">' +
      '<stop offset="0" stop-color="#2a3748"/><stop offset=".55" stop-color="#131c28"/><stop offset="1" stop-color="#090d14"/></linearGradient>' +
      '<linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ff8f74"/><stop offset=".5" stop-color="#e2321f"/><stop offset="1" stop-color="#7d0f0c"/></linearGradient>' +
      '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.accent + '" stop-opacity="0"/><stop offset="1" stop-color="' + p.accent + '"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="130" cy="158" rx="112" ry="10" fill="#000" opacity=".55"/>' +
      tyres +
      /* shoulders and body */
      '<path d="M' + (34 - wide * 0.4) + ' 146 L' + (34 - wide * 0.4) + ' 108 Q' + (34 - wide * 0.4) + ' 92 ' + (54 - wide * 0.2) + ' 92 L' + (206 + wide * 0.2) + ' 92 Q' + (226 + wide * 0.4) + ' 92 ' + (226 + wide * 0.4) + ' 108 L' + (226 + wide * 0.4) + ' 146 Q' + (226 + wide * 0.4) + ' 152 ' + (216 + wide * 0.4) + ' 152 L' + (44 - wide * 0.4) + ' 152 Q' + (34 - wide * 0.4) + ' 152 ' + (34 - wide * 0.4) + ' 146 Z" fill="url(#' + id + 'b)" stroke="' + ink + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M' + (46 - wide * 0.4) + ' 101 Q 92 87 130 87 Q 168 87 ' + (214 + wide * 0.4) + ' 101" fill="none" stroke="' + light + '" stroke-width="2.6" opacity=".5"/>' +
      /* fender shadows */
      '<path d="M' + (40 - wide * 0.4) + ' 112 q14 -18 40 -20 l0 60 l-40 0 z" fill="' + deep + '" opacity=".5"/>' +
      '<path d="M' + (220 + wide * 0.4) + ' 112 q-14 -18 -40 -20 l0 60 l40 0 z" fill="' + deep + '" opacity=".5"/>' +
      livery + number +
      /* glass */
      '<path d="M72 92 L92 ' + (wingY + 22) + ' L168 ' + (wingY + 22) + ' L188 92 Z" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M80 92 L96 ' + (wingY + 26) + ' L120 ' + (wingY + 26) + ' L108 92 Z" fill="#ffffff" opacity=".12"/>' +
      '<rect x="88" y="' + (wingY + 14) + '" width="84" height="10" rx="4" fill="' + p.color + '" stroke="' + ink + '" stroke-width="2"/>' +
      wing +
      /* tail lights */
      '<rect x="' + (44 - wide * 0.2) + '" y="104" width="52" height="14" rx="4" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.4"/>' +
      '<rect x="' + (164 + wide * 0.2) + '" y="104" width="52" height="14" rx="4" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.4"/>' +
      '<rect x="104" y="104" width="52" height="6" rx="3" fill="' + deep + '"/>' +
      /* plate, bumper, diffuser */
      '<rect x="106" y="118" width="48" height="15" rx="3" fill="#e9e2cf" opacity=".92"/>' +
      '<rect x="' + (38 - wide * 0.4) + '" y="134" width="' + (184 + wide * 0.8) + '" height="14" rx="5" fill="#0b0d12" opacity=".92"/>' +
      '<g fill="#151a22">' + [0, 1, 2, 3, 4].map(function (i) { return '<rect x="' + (96 + i * 16) + '" y="146" width="7" height="6" rx="1"/>'; }).join('') + '</g>' +
      '<circle cx="88" cy="150" r="4.5" fill="#090c11" stroke="#2a3340" stroke-width="1.4"/>' +
      '<circle cx="172" cy="150" r="4.5" fill="#090c11" stroke="#2a3340" stroke-width="1.4"/>' +
      '</svg>';
  };

  ART.rearURL = function (paint, body) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ART.rear(paint, body));
  };
  ART.BODY = BODY;

  root.ApexCarArt = ART;
})(typeof window !== 'undefined' ? window : this);

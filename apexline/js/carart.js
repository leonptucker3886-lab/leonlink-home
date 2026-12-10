/* APEXLINE car art. One shape language for the garage (side view) and the
   track (rear view), so the car you paint is the car you drive.
   Every car carries a `look` (data.js): its own silhouette tweaks, wheel
   style, wing, lights, exhaust and signature parts — a blower, a snorkel,
   a spare in the bed, an open top. The card and the race draw the same
   look, so the car on the card is the car on the road. Player paint
   (colour, accent, livery, number, rims, finish, glow) rides on top. */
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
  function lookOf(look) {
    var L = look || {};
    return {
      shape: L.shape || {}, wheels: L.wheels || 'five', wing: L.wing || null,
      parts: L.parts || [], lights: L.lights || 'square', exhaust: L.exhaust || 'dual'
    };
  }
  function has(L, part) { return L.parts.indexOf(part) >= 0; }

  /* One row per body. Side numbers live in a 320 x 140 box. Each car's
     look.shape overrides these, so no two silhouettes are the same. */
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
    opts = opts || {};
    var p = norm(paint);
    var L = lookOf(opts.look || p.look);
    var g = Object.assign({}, BODY[body] || BODY.coupe, L.shape);
    var id = uid();
    var ink = '#05070a';
    var wr = g.wr || 21;
    var ground = 118, wy = ground - wr;
    var bottom = 104 + (g.ride || 0);
    var nose = g.nose || 24, back = g.back, roofY = g.roofY, belt = g.belt, hood = g.hood;
    var roofF = g.roofF, roofB = g.roofB;
    var frontW = g.frontW || 88, rearW = g.rearW || 246;
    var boxy = body === 'truck' || body === 'suv';
    var shine = p.finish === 'matte' ? 0.04 : p.finish === 'chrome' ? 0.6 : p.finish === 'metallic' ? 0.34 : 0.42;
    var dark = mix(p.color, '#000000', 0.55);
    var deep = mix(p.color, '#000000', 0.75);
    var light = mix(p.color, '#ffffff', shine);
    var bottle = mix(p.color, '#ffffff', Math.min(0.75, shine + 0.28));
    var arch = wr + 9;
    var rearR = rearW + arch, rearL = rearW - arch;
    var frontR = frontW + arch, frontL = frontW - arch;
    /* where the roof slope lands: hatchbacks fall to the tail, trucks
       drop straight behind the cab, coupes run a long fastback deck */
    var deck = g.deck || (body === 'hatch' || body === 'ev' ? back - 16
      : body === 'truck' ? roofB + 8
      : body === 'suv' ? back - 10
      : Math.min(back - 12, roofB + 34));

    var outline;
    if (boxy) {
      outline = 'M' + nose + ' ' + bottom +
        ' L' + (nose - 4) + ' ' + (hood + 14) +
        ' Q' + (nose - 4) + ' ' + hood + ' ' + (nose + 14) + ' ' + (hood - 2) +
        ' L' + (roofF - 22) + ' ' + (belt + 2) +
        ' L' + (roofF - 6) + ' ' + (roofY + 4) +
        ' Q' + roofF + ' ' + roofY + ' ' + (roofF + 14) + ' ' + roofY +
        ' L' + (roofB - 8) + ' ' + roofY +
        ' Q' + roofB + ' ' + roofY + ' ' + roofB + ' ' + (roofY + 8) +
        ' L' + deck + ' ' + belt +
        ' L' + (back - 8) + ' ' + belt +
        ' Q' + back + ' ' + belt + ' ' + back + ' ' + (belt + 12) +
        ' L' + back + ' ' + bottom +
        ' L' + rearR + ' ' + bottom +
        ' A' + arch + ' ' + arch + ' 0 0 0 ' + rearL + ' ' + bottom +
        ' L' + frontR + ' ' + bottom +
        ' A' + arch + ' ' + arch + ' 0 0 0 ' + frontL + ' ' + bottom +
        ' Z';
    } else {
      outline = 'M' + nose + ' ' + bottom +
        ' C' + (nose - 9) + ' ' + (bottom - 18) + ' ' + (nose - 7) + ' ' + (hood + 12) + ' ' + (nose + 22) + ' ' + (hood - 2) +
        ' L' + (roofF - 18) + ' ' + belt +
        ' L' + (roofF - 4) + ' ' + (roofY + 5) +
        ' Q' + (roofF + 3) + ' ' + roofY + ' ' + (roofF + 18) + ' ' + roofY +
        ' L' + (roofB - 16) + ' ' + roofY +
        ' Q' + (roofB - 2) + ' ' + roofY + ' ' + (roofB + 8) + ' ' + (roofY + 7) +
        ' L' + deck + ' ' + belt +
        ' L' + (back - 10) + ' ' + (belt - 2) +
        ' Q' + back + ' ' + belt + ' ' + back + ' ' + (belt + 13) +
        ' L' + back + ' ' + bottom +
        ' L' + rearR + ' ' + bottom +
        ' A' + arch + ' ' + arch + ' 0 0 0 ' + rearL + ' ' + bottom +
        ' L' + frontR + ' ' + bottom +
        ' A' + arch + ' ' + arch + ' 0 0 0 ' + frontL + ' ' + bottom +
        ' Z';
    }

    var shell = '<path d="' + outline + '" fill="url(#' + id + 'b)" stroke="' + ink + '" stroke-width="2.6" stroke-linejoin="round"/>';

    function quad(a) { return 'M' + a[0] + ' ' + a[1] + ' L' + a[2] + ' ' + a[3] + ' L' + a[4] + ' ' + a[5] + ' L' + a[6] + ' ' + a[7] + ' Z'; }

    var livery = '';
    if (p.livery === 'stripes') {
      livery = '<rect x="0" y="' + (belt + 2) + '" width="320" height="6" fill="' + p.accent + '"/>' +
        '<rect x="0" y="' + (belt + 12) + '" width="320" height="6" fill="' + p.accent + '"/>';
    } else if (p.livery === 'center') {
      livery = '<rect x="0" y="' + (belt + 4) + '" width="320" height="10" fill="' + p.accent + '"/>';
    } else if (p.livery === 'rally') {
      livery = '<rect x="0" y="' + belt + '" width="46" height="' + (bottom - belt) + '" fill="' + p.accent + '"/>' +
        '<rect x="272" y="' + belt + '" width="48" height="' + (bottom - belt) + '" fill="' + p.accent + '"/>';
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
      livery = '<rect x="0" y="' + belt + '" width="320" height="' + (bottom - belt) + '" fill="url(#' + id + 'f)" opacity=".55"/>';
    } else if (p.livery === 'flames') {
      livery = '<path d="M30 ' + (bottom - 6) + ' q4 -20 22 -26 q-2 12 8 16 q2 -14 16 -20 q0 12 10 16 q4 -10 16 -14 q-2 16 8 22 l4 6 z" fill="' + p.accent + '" opacity=".92"/>';
    }

    var number = p.number
      ? '<circle cx="146" cy="' + (belt + 22) + '" r="12" fill="#f4f1e6" opacity=".95"/>' +
        '<text x="146" y="' + (belt + 27) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="14" fill="#121a2b">' + esc(String(p.number).slice(0, 2)) + '</text>'
      : '';

    /* ---- signature parts, side ---- */
    var parts = '';
    var mid = (roofF + roofB) / 2;
    if (has(L, 'vinylroof') || has(L, 'blackroof')) {
      var roofCol = has(L, 'vinylroof') ? '#241a12' : '#0b0d12';
      parts += '<path d="M' + (roofF - 6) + ' ' + (belt - 2) + ' L' + (roofF + 2) + ' ' + (roofY + 2) +
        ' L' + (roofB - 4) + ' ' + (roofY + 2) + ' L' + (deck - 6) + ' ' + (belt - 2) + ' Z" fill="' + roofCol + '" opacity=".92"/>';
    }
    if (has(L, 'bed')) {
      parts += '<path d="M' + (roofB + 4) + ' ' + belt + ' L' + (roofB + 4) + ' ' + (bottom - 6) +
        ' M' + (roofB + 10) + ' ' + (belt + 7) + ' L' + (back - 6) + ' ' + (belt + 7) +
        '" stroke="' + deep + '" stroke-width="2.4" fill="none" opacity=".8"/>';
    }
    if (has(L, 'bedrails')) {
      parts += '<g stroke="' + ink + '" stroke-width="2.6"><path d="M' + (roofB + 12) + ' ' + belt + ' L' + (back - 8) + ' ' + belt + '"/>' +
        '<path d="M' + (roofB + 30) + ' ' + belt + ' L' + (roofB + 30) + ' ' + (belt - 9) + '"/>' +
        '<path d="M' + (back - 30) + ' ' + belt + ' L' + (back - 30) + ' ' + (belt - 9) + '"/>' +
        '<path d="M' + (roofB + 12) + ' ' + (belt - 9) + ' L' + (back - 8) + ' ' + (belt - 9) + '"/></g>';
    }
    if (has(L, 'bedspare')) {
      parts += '<g transform="rotate(-24 ' + (back - 38) + ' ' + (belt + 8) + ')">' +
        '<circle cx="' + (back - 38) + '" cy="' + (belt + 8) + '" r="15" fill="#07090d" stroke="' + ink + '" stroke-width="2"/>' +
        '<circle cx="' + (back - 38) + '" cy="' + (belt + 8) + '" r="7" fill="' + p.rim + '"/></g>';
    }
    if (has(L, 'spare')) {
      parts += '<circle cx="' + (back + 2) + '" cy="' + (belt + 18) + '" r="16" fill="#07090d" stroke="' + ink + '" stroke-width="2"/>' +
        '<circle cx="' + (back + 2) + '" cy="' + (belt + 18) + '" r="7" fill="' + p.rim + '"/>';
    }
    if (has(L, 'stacks')) {
      parts += '<g fill="#c9c3b2" stroke="' + ink + '" stroke-width="1.6">' +
        '<rect x="' + (roofB + 8) + '" y="' + (roofY - 14) + '" width="6" height="' + (belt - roofY + 22) + '" rx="2"/>' +
        '<rect x="' + (roofB + 17) + '" y="' + (roofY - 10) + '" width="6" height="' + (belt - roofY + 18) + '" rx="2"/></g>';
    }
    if (has(L, 'roofrack')) {
      parts += '<g stroke="' + ink + '" stroke-width="2.4"><rect x="' + (roofF + 8) + '" y="' + (roofY - 9) + '" width="' + (roofB - roofF - 16) + '" height="7" rx="3" fill="' + p.accent + '"/>' +
        '<path d="M' + (roofF + 22) + ' ' + (roofY - 2) + ' L' + (roofF + 22) + ' ' + roofY + ' M' + (roofB - 22) + ' ' + (roofY - 2) + ' L' + (roofB - 22) + ' ' + roofY + '"/></g>';
    }
    if (has(L, 'rails') || g.rails) {
      parts += '<rect x="' + (roofF + 16) + '" y="' + (roofY - 5) + '" width="' + Math.max(20, roofB - roofF - 32) + '" height="3" rx="1.5" fill="' + deep + '"/>';
    }
    if (has(L, 'lightbar')) {
      parts += '<g><rect x="' + (roofF - 4) + '" y="' + (roofY - 11) + '" width="52" height="8" rx="3" fill="' + ink + '"/>' +
        '<path d="M' + (roofF + 4) + ' ' + (roofY - 3) + ' L' + (roofF + 8) + ' ' + roofY + ' M' + (roofF + 40) + ' ' + (roofY - 3) + ' L' + (roofF + 40) + ' ' + roofY + '" stroke="' + ink + '" stroke-width="3"/>' +
        [0, 1, 2, 3].map(function (i) {
          return '<circle cx="' + (roofF + 5 + i * 13) + '" cy="' + (roofY - 7) + '" r="3.4" fill="#ffeec2"/>';
        }).join('') + '</g>';
    }
    if (has(L, 'lightpod')) {
      parts += '<g fill="#ffeec2" stroke="' + ink + '" stroke-width="1.4">' +
        '<circle cx="' + (nose + 10) + '" cy="' + (hood + 2) + '" r="5"/><circle cx="' + (nose + 24) + '" cy="' + (hood) + '" r="5"/></g>';
    }
    if (has(L, 'snorkel')) {
      parts += '<path d="M' + (frontR + 16) + ' ' + (belt + 16) + ' L' + (roofF - 8) + ' ' + (belt - 4) +
        ' L' + (roofF - 2) + ' ' + (roofY - 8) + ' L' + (roofF + 12) + ' ' + (roofY - 8) +
        '" fill="none" stroke="' + deep + '" stroke-width="6" stroke-linejoin="round"/>' +
        '<rect x="' + (roofF - 2) + '" y="' + (roofY - 11) + '" width="15" height="6" rx="2" fill="' + p.accent + '"/>';
    }
    if (has(L, 'roofscoop')) {
      parts += '<path d="M' + (mid - 16) + ' ' + roofY + ' L' + (mid - 8) + ' ' + (roofY - 9) +
        ' L' + (mid + 14) + ' ' + (roofY - 9) + ' L' + (mid + 18) + ' ' + roofY + ' Z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.6"/>';
    }
    if (has(L, 'scoop') || has(L, 'shaker')) {
      var sx = roofF - 52;
      parts += '<path d="M' + sx + ' ' + (hood - 2) + ' L' + (sx + 8) + ' ' + (hood - 11) +
        ' L' + (sx + 34) + ' ' + (hood - 11) + ' L' + (sx + 40) + ' ' + (hood - 2) + ' Z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.6"/>' +
        '<rect x="' + (sx + 10) + '" y="' + (hood - 10) + '" width="22" height="4" fill="' + ink + '"/>';
    }
    if (has(L, 'blower')) {
      var bx = roofF - 48;
      parts += '<g fill="#c9c3b2" stroke="' + ink + '" stroke-width="1.6">' +
        '<rect x="' + bx + '" y="' + (hood - 16) + '" width="30" height="14" rx="3"/>' +
        '<path d="M' + (bx - 4) + ' ' + (hood - 16) + ' L' + (bx + 34) + ' ' + (hood - 16) + ' L' + (bx + 26) + ' ' + (hood - 24) + ' L' + (bx + 4) + ' ' + (hood - 24) + ' Z"/></g>' +
        '<g fill="' + ink + '"><circle cx="' + (bx + 7) + '" cy="' + (hood - 20) + '" r="2.6"/><circle cx="' + (bx + 15) + '" cy="' + (hood - 20) + '" r="2.6"/><circle cx="' + (bx + 23) + '" cy="' + (hood - 20) + '" r="2.6"/></g>';
    }
    if (has(L, 'vents')) {
      parts += '<g stroke="' + deep + '" stroke-width="2.4" opacity=".85">' +
        [0, 1, 2].map(function (i) {
          return '<path d="M' + (roofF - 58 + i * 12) + ' ' + (hood + 2) + ' l8 -4"/>';
        }).join('') + '</g>';
    }
    if (has(L, 'popups')) {
      parts += '<path d="M' + (nose + 16) + ' ' + (hood - 1) + ' L' + (nose + 44) + ' ' + (hood - 5) +
        ' L' + (nose + 46) + ' ' + (hood + 3) + ' L' + (nose + 18) + ' ' + (hood + 5) + ' Z" fill="' + dark + '" stroke="' + ink + '" stroke-width="1.4"/>';
    }
    if (has(L, 'bullbar')) {
      parts += '<g fill="none" stroke="' + ink + '" stroke-width="5" stroke-linecap="round">' +
        '<path d="M' + (nose - 8) + ' ' + (bottom - 4) + ' L' + (nose - 10) + ' ' + (hood + 8) + ' L' + (nose + 14) + ' ' + (hood + 8) + '"/>' +
        '<path d="M' + (nose - 9) + ' ' + (hood + 24) + ' L' + (nose + 14) + ' ' + (hood + 24) + '"/></g>';
    }
    if (has(L, 'splitter')) {
      parts += '<path d="M' + (nose - 10) + ' ' + (bottom + 3) + ' L' + (frontL + 6) + ' ' + (bottom + 3) +
        ' L' + (frontL - 2) + ' ' + (bottom - 5) + ' L' + (nose + 2) + ' ' + (bottom - 5) + ' Z" fill="' + ink + '"/>';
    }
    if (has(L, 'canards')) {
      parts += '<path d="M' + (nose + 2) + ' ' + (hood + 22) + ' l22 5 l-20 6 z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.2"/>';
    }
    if (has(L, 'blade') || has(L, 'intake')) {
      parts += '<path d="M' + (roofB - 40) + ' ' + (belt + 6) + ' L' + (roofB - 2) + ' ' + (belt + 2) +
        ' L' + (roofB - 12) + ' ' + (bottom - 14) + ' L' + (roofB - 36) + ' ' + (bottom - 18) + ' Z" fill="' + ink + '" opacity=".82"/>' +
        '<path d="M' + (roofB - 40) + ' ' + (belt + 6) + ' L' + (roofB - 2) + ' ' + (belt + 2) + '" stroke="' + p.accent + '" stroke-width="2.6"/>';
    }
    if (has(L, 'sidepipes')) {
      parts += '<rect x="' + (frontR + 4) + '" y="' + (bottom - 4) + '" width="' + (rearL - frontR - 2) + '" height="7" rx="3.5" fill="#c9c3b2" stroke="' + ink + '" stroke-width="1.4"/>';
    }
    if (has(L, 'chrome')) {
      parts += '<rect x="' + (nose - 8) + '" y="' + (bottom - 16) + '" width="18" height="8" rx="3" fill="#d8d2c2" stroke="' + ink + '" stroke-width="1.2"/>' +
        '<rect x="' + (back - 6) + '" y="' + (bottom - 16) + '" width="16" height="8" rx="3" fill="#d8d2c2" stroke="' + ink + '" stroke-width="1.2"/>';
    }
    if (has(L, 'mudflaps')) {
      parts += '<g fill="' + ink + '"><rect x="' + (frontR + 1) + '" y="' + (wy + 8) + '" width="7" height="20" rx="2"/>' +
        '<rect x="' + (rearR + 1) + '" y="' + (wy + 8) + '" width="7" height="20" rx="2"/></g>';
    }
    if (has(L, 'flares')) {
      parts += '<g fill="none" stroke="' + deep + '" stroke-width="6">' +
        '<path d="M' + frontL + ' ' + bottom + ' A' + arch + ' ' + arch + ' 0 0 1 ' + frontR + ' ' + bottom + '"/>' +
        '<path d="M' + rearL + ' ' + bottom + ' A' + arch + ' ' + arch + ' 0 0 1 ' + rearR + ' ' + bottom + '"/></g>';
    }
    if (has(L, 'duallie')) {
      parts += '<path d="M' + (rearL - 12) + ' ' + bottom + ' A' + (arch + 12) + ' ' + (arch + 12) + ' 0 0 1 ' + (rearR + 12) + ' ' + bottom +
        '" fill="none" stroke="' + deep + '" stroke-width="9"/>';
    }
    if (has(L, 'chargeport')) {
      parts += '<circle cx="' + (frontR + 22) + '" cy="' + (belt + 14) + '" r="5" fill="none" stroke="' + p.accent + '" stroke-width="2.4"/>';
    }
    if (has(L, 'fin')) {
      parts += '<path d="M' + (mid + 6) + ' ' + roofY + ' L' + (back - 26) + ' ' + (belt - 22) +
        ' L' + (back - 14) + ' ' + belt + ' L' + (mid + 34) + ' ' + (belt - 4) + ' Z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.6"/>';
    }
    if (has(L, 'finlets')) {
      parts += '<g fill="' + deep + '" stroke="' + ink + '" stroke-width="1.2">' +
        '<path d="M' + (roofB - 30) + ' ' + belt + ' l16 -13 l4 13 z"/>' +
        '<path d="M' + (roofB + 6) + ' ' + belt + ' l16 -11 l4 11 z"/></g>';
    }
    if (has(L, 'hatchlip')) {
      parts += '<path d="M' + (back - 34) + ' ' + (belt - 4) + ' L' + (back + 6) + ' ' + (belt - 10) +
        ' L' + (back + 6) + ' ' + (belt - 3) + ' L' + (back - 26) + ' ' + (belt + 2) + ' Z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.4"/>';
    }

    /* wing styles */
    var wingKind = L.wing || (g.wing > 18 ? 'gt' : g.wing > 0 ? 'duck' : 'none');
    var wing = '';
    if (wingKind === 'lip') {
      wing = '<path d="M' + (back - 40) + ' ' + (belt - 1) + ' L' + (back + 4) + ' ' + (belt - 7) +
        ' L' + (back + 4) + ' ' + (belt - 1) + ' Z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.4"/>';
    } else if (wingKind === 'duck') {
      wing = '<path d="M' + (back - 52) + ' ' + belt + ' Q' + (back - 8) + ' ' + (belt - 16) + ' ' + (back + 6) + ' ' + (belt - 14) +
        ' L' + (back + 6) + ' ' + (belt - 4) + ' Q' + (back - 20) + ' ' + (belt - 4) + ' ' + (back - 44) + ' ' + (belt + 3) + ' Z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.6"/>';
    } else if (wingKind === 'roof') {
      wing = '<g stroke="' + ink + '" stroke-width="1.6"><path d="M' + (roofB + 16) + ' ' + (roofY + 6) + ' L' + (back + 6) + ' ' + (roofY - 4) +
        ' L' + (back + 6) + ' ' + (roofY + 3) + ' L' + (roofB + 26) + ' ' + (roofY + 12) + ' Z" fill="' + deep + '"/></g>';
    } else if (wingKind === 'gt' || wingKind === 'swan' || wingKind === 'swanbig') {
      var lift = wingKind === 'swanbig' ? 34 : wingKind === 'swan' ? 27 : 22;
      var span = wingKind === 'swanbig' ? 52 : 42;
      var wyTop = belt - lift;
      wing = '<g stroke="' + ink + '" stroke-width="1.6" stroke-linejoin="round">' +
        '<rect x="' + (back - span + 8) + '" y="' + wyTop + '" width="' + span + '" height="6" rx="3" fill="' + deep + '"/>' +
        '<rect x="' + (back + 3) + '" y="' + (wyTop - 4) + '" width="5" height="13" fill="' + p.accent + '"/>' +
        (wingKind === 'gt'
          ? '<rect x="' + (back - 30) + '" y="' + (wyTop + 6) + '" width="5" height="' + (belt - wyTop) + '" fill="' + deep + '"/>' +
            '<rect x="' + (back - 12) + '" y="' + (wyTop + 6) + '" width="5" height="' + (belt - wyTop) + '" fill="' + deep + '"/>'
          : '<path d="M' + (back - 34) + ' ' + belt + ' Q' + (back - 30) + ' ' + (wyTop + 10) + ' ' + (back - 22) + ' ' + (wyTop + 5) +
            ' L' + (back - 14) + ' ' + (wyTop + 5) + ' Q' + (back - 20) + ' ' + (belt - 8) + ' ' + (back - 16) + ' ' + belt + ' Z" fill="' + deep + '"/>') +
        '</g>';
    }

    /* glass */
    var glass = '';
    if (has(L, 'opentop')) {
      glass = '<path d="M' + (roofF - 14) + ' ' + belt + ' L' + (roofF + 16) + ' ' + (roofY + 2) +
        ' L' + (roofF + 30) + ' ' + (roofY + 4) + ' L' + (roofF + 22) + ' ' + belt + ' Z" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="1.8"/>' +
        '<path d="M' + (roofF + 34) + ' ' + belt + ' q14 -16 30 -14 q16 2 18 14 z" fill="' + dark + '" stroke="' + ink + '" stroke-width="1.6"/>' +
        '<path d="M' + (roofB - 42) + ' ' + belt + ' q16 -15 34 -12 q15 3 16 12 z" fill="' + dark + '" stroke="' + ink + '" stroke-width="1.6"/>' +
        '<rect x="' + (roofF + 52) + '" y="' + (belt - 17) + '" width="12" height="9" rx="4" fill="' + ink + '"/>' +
        '<rect x="' + (roofB - 24) + '" y="' + (belt - 16) + '" width="12" height="9" rx="4" fill="' + ink + '"/>';
    } else if (has(L, 'canopy')) {
      glass = '<path d="M' + (roofF - 16) + ' ' + belt + ' Q' + (roofF + 14) + ' ' + (roofY - 2) + ' ' + mid + ' ' + (roofY - 2) +
        ' Q' + (roofB + 6) + ' ' + (roofY + 2) + ' ' + (deck - 8) + ' ' + belt + ' Z" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="1.8"/>' +
        '<path d="M' + (roofF + 16) + ' ' + (roofY + 8) + ' L' + (roofF + 52) + ' ' + (roofY + 6) + ' L' + (roofF + 70) + ' ' + (belt - 6) + ' L' + (roofF + 36) + ' ' + (belt - 6) + ' Z" fill="#ffffff" opacity=".16"/>';
    } else {
      var glassF = [(roofF - 12), belt - 2, (roofF + 1), roofY + 8, (roofF + 26), roofY + 8, (roofF + 30), belt - 2];
      var glassR = [(roofB - 8), roofY + 8, (roofB + 4), belt - 2, (roofB - 4), belt - 2, (roofB - 26), roofY + 8];
      glass = '<path d="' + quad(glassF) + '" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="' + quad(glassR) + '" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M' + (roofF + 30) + ' ' + (roofY + 9) + ' L' + (roofB - 26) + ' ' + (roofY + 9) + ' L' + (roofB - 18) + ' ' + (belt - 3) + ' L' + (roofF + 34) + ' ' + (belt - 3) + ' Z" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="1.6" opacity=".96"/>' +
        '<path d="M' + (roofF + 12) + ' ' + (roofY + 12) + ' L' + (roofF + 40) + ' ' + (roofY + 12) + ' L' + (roofF + 58) + ' ' + (belt - 6) + ' L' + (roofF + 34) + ' ' + (belt - 6) + ' Z" fill="#ffffff" opacity=".18"/>';
    }

    /* head / tail lights, side */
    var lights = '';
    if (L.lights === 'strip') {
      lights = '<rect x="' + (nose - 2) + '" y="' + (hood + 8) + '" width="30" height="5" rx="2.5" fill="#cfeeff"/>' +
        '<rect x="' + (back - 26) + '" y="' + (belt + 6) + '" width="25" height="5" rx="2.5" fill="#ff4b3a"/>';
    } else if (L.lights === 'round' || L.lights === 'quad') {
      lights = '<circle cx="' + (nose + 8) + '" cy="' + (hood + 10) + '" r="6" fill="#ffeec2" stroke="' + ink + '" stroke-width="1.2"/>' +
        '<circle cx="' + (back - 8) + '" cy="' + (belt + 9) + '" r="5.5" fill="#ff4b3a" stroke="' + ink + '" stroke-width="1.2"/>' +
        (L.lights === 'quad' ? '<circle cx="' + (back - 22) + '" cy="' + (belt + 9) + '" r="5.5" fill="#ff4b3a" stroke="' + ink + '" stroke-width="1.2"/>' : '');
    } else if (L.lights === 'vertical') {
      lights = '<rect x="' + (nose) + '" y="' + (hood + 4) + '" width="14" height="16" rx="3" fill="#ffeec2" stroke="' + ink + '" stroke-width="1.2"/>' +
        '<rect x="' + (back - 10) + '" y="' + (belt + 2) + '" width="9" height="24" rx="3" fill="#ff4b3a" stroke="' + ink + '" stroke-width="1.2"/>';
    } else if (L.lights === 'slit') {
      lights = '<path d="M' + (nose) + ' ' + (hood + 10) + ' L' + (nose + 30) + ' ' + (hood + 5) + ' L' + (nose + 30) + ' ' + (hood + 11) + ' L' + (nose + 2) + ' ' + (hood + 15) + ' Z" fill="#ffeec2"/>' +
        '<rect x="' + (back - 24) + '" y="' + (belt + 5) + '" width="23" height="6" rx="3" fill="#ff4b3a"/>';
    } else if (L.lights === 'popups') {
      lights = '<rect x="' + (back - 18) + '" y="' + (belt + 4) + '" width="17" height="8" rx="2.5" fill="#ff4b3a" stroke="' + ink + '" stroke-width="1"/>';
    } else {
      lights = '<rect x="' + (nose + 2) + '" y="' + (hood + 6) + '" width="20" height="8" rx="3" fill="#ffeec2" stroke="' + ink + '" stroke-width="1"/>' +
        '<rect x="' + (back - 16) + '" y="' + (belt + 4) + '" width="15" height="7" rx="2.5" fill="#ff4b3a" stroke="' + ink + '" stroke-width="1"/>';
    }

    /* wheels by style */
    var wheel = function (x, rear) {
      var r = wr, rimR = r - 7;
      var base = '<circle cx="' + x + '" cy="' + wy + '" r="' + (r + 3) + '" fill="#07090d"/>' +
        '<circle cx="' + x + '" cy="' + wy + '" r="' + r + '" fill="' + ink + '"/>' +
        '<circle cx="' + x + '" cy="' + wy + '" r="' + (r - 4) + '" fill="#1a2028"/>';
      var spokes = function (n, wdt, col) {
        var out = '<g stroke="' + col + '" stroke-width="' + wdt + '">';
        for (var i = 0; i < n; i++) {
          var rad = (i * 360 / n) * Math.PI / 180;
          out += '<line x1="' + x + '" y1="' + wy + '" x2="' + (x + Math.cos(rad) * (rimR - 1)) + '" y2="' + (wy + Math.sin(rad) * (rimR - 1)) + '"/>';
        }
        return out + '</g>';
      };
      var face = '';
      if (L.wheels === 'steel') {
        face = '<circle cx="' + x + '" cy="' + wy + '" r="' + rimR + '" fill="' + p.rim + '"/>' +
          '<g fill="' + ink + '">' + [0, 60, 120, 180, 240, 300].map(function (a) {
            var rad = a * Math.PI / 180;
            return '<circle cx="' + (x + Math.cos(rad) * (rimR - 5)) + '" cy="' + (wy + Math.sin(rad) * (rimR - 5)) + '" r="2.6"/>';
          }).join('') + '</g>';
      } else if (L.wheels === 'dish') {
        face = '<circle cx="' + x + '" cy="' + wy + '" r="' + rimR + '" fill="' + p.rim + '"/>' +
          '<circle cx="' + x + '" cy="' + wy + '" r="' + (rimR - 5) + '" fill="none" stroke="' + mix(p.rim, '#000000', 0.4) + '" stroke-width="2"/>';
      } else if (L.wheels === 'aero') {
        face = '<circle cx="' + x + '" cy="' + wy + '" r="' + rimR + '" fill="' + p.rim + '"/>' +
          '<path d="M' + x + ' ' + wy + ' L' + (x + rimR - 2) + ' ' + (wy - 5) + ' A' + (rimR - 2) + ' ' + (rimR - 2) + ' 0 0 1 ' + (x + 4) + ' ' + (wy + rimR - 3) + ' Z" fill="' + p.accent + '" opacity=".85"/>';
      } else if (L.wheels === 'mesh') {
        face = '<circle cx="' + x + '" cy="' + wy + '" r="' + rimR + '" fill="#14181f"/>' +
          spokes(10, 1.3, p.rim) +
          '<circle cx="' + x + '" cy="' + wy + '" r="' + rimR + '" fill="none" stroke="' + p.rim + '" stroke-width="2"/>';
      } else if (L.wheels === 'multi') {
        face = '<circle cx="' + x + '" cy="' + wy + '" r="' + rimR + '" fill="#14181f"/>' +
          spokes(9, 2.6, p.rim === '#14181f' ? '#8a8f98' : p.rim);
      } else if (L.wheels === 'beadlock' || L.wheels === 'gravel') {
        face = '<circle cx="' + x + '" cy="' + wy + '" r="' + rimR + '" fill="' + p.rim + '"/>' +
          spokes(5, 4, mix(p.rim, '#000000', 0.35)) +
          '<circle cx="' + x + '" cy="' + wy + '" r="' + (rimR - 1) + '" fill="none" stroke="' + p.accent + '" stroke-width="2.4" stroke-dasharray="3 4"/>';
      } else { /* five */
        face = '<circle cx="' + x + '" cy="' + wy + '" r="' + rimR + '" fill="#1a2028"/>' +
          spokes(5, 4.6, p.rim);
      }
      var disc = '<circle cx="' + x + '" cy="' + wy + '" r="' + (rimR - 2) + '" fill="#9aa2ac"/>' +
        '<circle cx="' + x + '" cy="' + wy + '" r="' + (rimR - 6) + '" fill="#6d757f"/>' +
        '<rect x="' + (x + rimR - 9) + '" y="' + (wy - 6) + '" width="6" height="12" rx="2.5" fill="' + p.accent + '"/>';
      var tyreHi = '<path d="M' + (x - r + 3) + ' ' + (wy - 6) + ' A' + (r - 1) + ' ' + (r - 1) + ' 0 0 1 ' + (x + r - 8) + ' ' + (wy - r + 4) +
        '" fill="none" stroke="#454e5a" stroke-width="2.4" opacity=".8"/>';
      return '<g>' + base + disc + face + tyreHi +
        '<circle cx="' + x + '" cy="' + wy + '" r="' + rimR + '" fill="none" stroke="#d8dde4" stroke-width="1.4" opacity=".5"/>' +
        '<circle cx="' + x + '" cy="' + wy + '" r="3" fill="' + ink + '"/></g>';
    };

    var glow = (p.glow && p.glow !== '#000000' && p.glow !== '#00000000')
      ? '<ellipse cx="160" cy="112" rx="126" ry="12" fill="' + p.glow + '" opacity=".38"/>'
      : '';

    /* Premium paint: clearcoat sweep, horizon reflection, metallic flake.
       Matte stays flat, chrome goes mirror — finish is a real choice. */
    var glossOp = p.finish === 'matte' ? 0.05 : p.finish === 'chrome' ? 0.38
      : p.finish === 'metallic' ? 0.2 : 0.26;
    var flake = '';
    if (p.finish === 'metallic' || p.finish === 'chrome') {
      var seed = 7;
      for (var fi = 0; fi < 34; fi++) {
        seed = (seed * 37 + 11) % 997;
        var fx = 30 + (seed % 260), fy = belt + 4 + (seed % Math.max(8, bottom - belt - 10));
        flake += '<circle cx="' + fx + '" cy="' + fy + '" r="1" fill="#ffffff" opacity=".35"/>';
      }
    }
    var premium =
      '<polygon points="70,140 170,20 215,20 115,140" fill="url(#' + id + 'cc)" opacity="' + glossOp + '"/>' +
      '<polygon points="225,140 285,40 305,40 245,140" fill="url(#' + id + 'cc)" opacity="' + (glossOp * 0.55) + '"/>' +
      '<rect x="0" y="' + (belt + 7) + '" width="320" height="3" fill="#ffffff" opacity="' + (glossOp * 0.8) + '"/>' +
      '<rect x="0" y="' + (belt + 10) + '" width="320" height="' + Math.max(4, bottom - belt - 16) + '" fill="' + deep + '" opacity=".18"/>' +
      flake;
    var seams =
      '<g fill="none" stroke="' + deep + '" stroke-width="1.5" opacity=".55">' +
      '<path d="M' + (roofF + 34) + ' ' + (belt + 3) + ' L' + (roofF + 34) + ' ' + (bottom - 10) + '"/>' +
      '<path d="M' + (roofB - 18) + ' ' + (belt + 3) + ' L' + (roofB - 18) + ' ' + (bottom - 10) + '"/>' +
      '<path d="M' + (nose + 30) + ' ' + (hood + 16) + ' Q' + (frontW + 10) + ' ' + (belt + 8) + ' ' + (frontR + 26) + ' ' + (belt + 14) + '"/>' +
      '</g>' +
      '<rect x="' + (roofF + 44) + '" y="' + (belt + 9) + '" width="15" height="3.6" rx="1.8" fill="' + mix(p.color, '#ffffff', .6) + '" opacity=".7"/>' +
      '<circle cx="' + (rearL - 18) + '" cy="' + (belt + 13) + '" r="4" fill="none" stroke="' + deep + '" stroke-width="1.4" opacity=".6"/>' +
      '<ellipse cx="' + (nose + 14) + '" cy="' + (hood + 11) + '" rx="20" ry="7" fill="#ffeec2" opacity=".22"/>' +
      '<ellipse cx="' + (back - 10) + '" cy="' + (belt + 9) + '" rx="15" ry="6" fill="#ff4b3a" opacity=".25"/>';

    return '<svg viewBox="0 0 320 140" class="carart" role="img" aria-label="' + esc(opts.label || 'Car') + '">' +
      '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0.15" y2="1">' +
      '<stop offset="0" stop-color="' + bottle + '"/><stop offset=".32" stop-color="' + light + '"/>' +
      '<stop offset=".62" stop-color="' + p.color + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0.5" y2="1">' +
      '<stop offset="0" stop-color="#c9dcef" stop-opacity=".92"/><stop offset=".45" stop-color="#7d97b6" stop-opacity=".9"/><stop offset="1" stop-color="#1b2431" stop-opacity=".98"/></linearGradient>' +
      '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + p.accent + '" stop-opacity="0"/><stop offset="1" stop-color="' + p.accent + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'cc" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".85"/>' +
      '<stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="' + id + 'c"><path d="' + outline + '"/></clipPath>' +
      '</defs>' +
      glow +
      '<ellipse cx="160" cy="120" rx="138" ry="9" fill="#000" opacity=".38"/>' +
      '<ellipse cx="160" cy="121" rx="112" ry="6" fill="' + p.color + '" opacity=".26"/>' +
      '<ellipse cx="160" cy="118" rx="96" ry="4.5" fill="#000" opacity=".6"/>' +
      shell +
      '<g clip-path="url(#' + id + 'c)">' +
      '<rect x="0" y="' + (bottom - 22) + '" width="320" height="22" fill="' + deep + '" opacity=".45"/>' +
      livery + premium +
      '</g>' + seams +
      glass +
      '<path d="M' + (roofF + 18) + ' ' + (belt + 1) + ' L' + (back - 14) + ' ' + (belt + 1) + '" stroke="' + mix(p.color, '#ffffff', .5) + '" stroke-width="1.2" opacity=".45"/>' +
      '<rect x="' + (roofF + 52) + '" y="' + (belt + 8) + '" width="16" height="4" rx="2" fill="' + mix(p.color, '#ffffff', .55) + '" opacity=".55"/>' +
      '<path d="M' + (roofF + 78) + ' ' + (belt + 4) + ' L' + (roofF + 78) + ' ' + (bottom - 8) + '" stroke="' + deep + '" stroke-width="1.6" opacity=".5"/>' +
      (has(L, 'opentop') ? '' : '<path d="M' + (roofF + 16) + ' ' + (belt - 8) + ' l14 -4 l3 7 l-14 4 z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.2"/>') +
      lights +
      '<rect x="' + (frontR + 2) + '" y="' + (bottom - 9) + '" width="' + Math.max(10, rearL - frontR - 4) + '" height="7" rx="3" fill="' + deep + '" opacity=".8"/>' +
      parts + wing + number +
      wheel(frontW, false) + wheel(rearW, true) +
      '</svg>';
  };

  /* ---------------- rear view: the race ---------------- */
  ART.rear = function (paint, body, look) {
    var p = norm(paint);
    var L = lookOf(look || p.look);
    var g = Object.assign({}, BODY[body] || BODY.coupe, L.shape);
    var id = uid();
    var ink = '#05070a';
    var shine = p.finish === 'matte' ? 0.05 : p.finish === 'chrome' ? 0.5 : p.finish === 'metallic' ? 0.32 : 0.4;
    var dark = mix(p.color, '#000000', 0.55);
    var deep = mix(p.color, '#000000', 0.78);
    var light = mix(p.color, '#ffffff', shine);
    var boxy = body === 'truck' || body === 'suv';
    var wide = 16 + (g.wide || 0) * 26 + (has(L, 'duallie') ? 14 : 0) + (has(L, 'flares') ? 6 : 0);
    var wingKind = L.wing || (g.wing > 18 ? 'gt' : g.wing > 0 ? 'duck' : 'none');
    var wingY = (wingKind === 'swanbig') ? 22 : (wingKind === 'swan' || wingKind === 'gt') ? 30
      : wingKind === 'roof' ? 26 : 46;
    var roofTop = boxy ? 34 : has(L, 'opentop') ? 62 : 48;
    var shoulder = boxy ? 78 : 92;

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
      livery = '<rect x="34" y="124" width="192" height="15" fill="' + p.accent + '"/>';
    } else if (p.livery === 'splash') {
      livery = '<g fill="' + p.accent + '"><circle cx="96" cy="112" r="11"/><circle cx="164" cy="124" r="8"/><circle cx="132" cy="104" r="6"/></g>';
    } else if (p.livery === 'fade') {
      livery = '<rect x="34" y="86" width="192" height="58" fill="url(#' + id + 'f)" opacity=".55"/>';
    }

    var number = p.number
      ? '<circle cx="130" cy="112" r="13" fill="#f4f1e6" opacity=".95"/>' +
        '<text x="130" y="117" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="15" fill="#121a2b">' + esc(String(p.number).slice(0, 2)) + '</text>'
      : '';

    var wing = '';
    if (wingKind === 'gt' || wingKind === 'swan' || wingKind === 'swanbig' || wingKind === 'roof') {
      var span = wingKind === 'swanbig' ? 196 : wingKind === 'roof' ? 128 : 168;
      wing = '<g stroke="' + ink + '" stroke-width="2" stroke-linejoin="round">' +
        '<rect x="' + (130 - span / 2) + '" y="' + wingY + '" width="' + span + '" height="8" rx="3" fill="' + deep + '"/>' +
        '<rect x="' + (130 - span / 2 - 3) + '" y="' + (wingY - 5) + '" width="6" height="18" fill="' + p.accent + '"/>' +
        '<rect x="' + (130 + span / 2 - 3) + '" y="' + (wingY - 5) + '" width="6" height="18" fill="' + p.accent + '"/>' +
        (wingKind === 'swan' || wingKind === 'swanbig'
          ? '<path d="M104 ' + shoulder + ' Q106 ' + (wingY + 16) + ' 118 ' + (wingY + 8) + ' L128 ' + (wingY + 8) + ' Q120 ' + (shoulder - 14) + ' 122 ' + shoulder + ' Z" fill="' + deep + '"/>' +
            '<path d="M156 ' + shoulder + ' Q154 ' + (wingY + 16) + ' 142 ' + (wingY + 8) + ' L132 ' + (wingY + 8) + ' Q140 ' + (shoulder - 14) + ' 138 ' + shoulder + ' Z" fill="' + deep + '"/>'
          : '<rect x="94" y="' + (wingY + 8) + '" width="6" height="' + Math.max(8, shoulder - wingY - 8) + '" fill="' + deep + '"/>' +
            '<rect x="160" y="' + (wingY + 8) + '" width="6" height="' + Math.max(8, shoulder - wingY - 8) + '" fill="' + deep + '"/>') +
        '</g>';
    } else if (wingKind === 'duck') {
      wing = '<path d="M52 ' + shoulder + ' Q130 ' + (shoulder - 20) + ' 208 ' + shoulder +
        ' L208 ' + (shoulder + 8) + ' Q130 ' + (shoulder - 8) + ' 52 ' + (shoulder + 8) + ' Z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.8"/>';
    } else if (wingKind === 'lip') {
      wing = '<rect x="66" y="' + (shoulder - 6) + '" width="128" height="7" rx="3" fill="' + deep + '"/>';
    }

    var tyreW = has(L, 'duallie') ? 44 : boxy ? 34 : 30;
    var tread = function (tx) {
      var out = '<g stroke="#2c333d" stroke-width="2.2">';
      for (var ti = 0; ti < 5; ti++) out += '<line x1="' + (tx + 4) + '" y1="' + (106 + ti * 11) + '" x2="' + (tx + tyreW - 4) + '" y2="' + (102 + ti * 11) + '"/>';
      return out + '</g><rect x="' + (tx + 2) + '" y="100" width="3" height="52" rx="1.5" fill="#454e5a" opacity=".7"/>';
    };
    var tyres = '<rect x="' + (16 - wide * 0.2) + '" y="98" width="' + tyreW + '" height="58" rx="8" fill="#07090d"/>' +
      '<rect x="' + (244 + wide * 0.2 - tyreW) + '" y="98" width="' + tyreW + '" height="58" rx="8" fill="#07090d"/>' +
      tread(16 - wide * 0.2) + tread(244 + wide * 0.2 - tyreW) +
      (has(L, 'mudflaps')
        ? '<rect x="' + (12 - wide * 0.2) + '" y="128" width="10" height="28" rx="2" fill="' + ink + '"/>' +
          '<rect x="' + (238 + wide * 0.2) + '" y="128" width="10" height="28" rx="2" fill="' + ink + '"/>'
        : '');

    /* tail lights by signature */
    var tails = '';
    var lx = 44 - wide * 0.2, rx = 164 + wide * 0.2;
    if (L.lights === 'strip') {
      tails = '<rect x="' + (lx - 6) + '" y="104" width="' + (rx - lx + 58) + '" height="8" rx="4" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.4"/>';
    } else if (L.lights === 'quad') {
      tails = [lx + 14, lx + 40, rx + 12, rx + 38].map(function (cx) {
        return '<circle cx="' + cx + '" cy="111" r="11" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.6"/>';
      }).join('');
    } else if (L.lights === 'round') {
      tails = '<circle cx="' + (lx + 18) + '" cy="111" r="12" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.6"/>' +
        '<circle cx="' + (rx + 34) + '" cy="111" r="12" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.6"/>' +
        '<rect x="' + (lx + 34) + '" y="106" width="' + (rx - lx - 16) + '" height="9" rx="4" fill="' + deep + '"/>';
    } else if (L.lights === 'vertical') {
      tails = '<rect x="' + (lx - 2) + '" y="92" width="15" height="42" rx="4" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.4"/>' +
        '<rect x="' + (rx + 39) + '" y="92" width="15" height="42" rx="4" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.4"/>';
    } else if (L.lights === 'slit') {
      tails = '<path d="M' + lx + ' 108 L' + (lx + 54) + ' 102 L' + (lx + 54) + ' 112 L' + lx + ' 116 Z" fill="url(#' + id + 'l)"/>' +
        '<path d="M' + (rx + 52) + ' 108 L' + (rx - 2) + ' 102 L' + (rx - 2) + ' 112 L' + (rx + 52) + ' 116 Z" fill="url(#' + id + 'l)"/>';
    } else {
      tails = '<rect x="' + lx + '" y="104" width="52" height="14" rx="4" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.4"/>' +
        '<rect x="' + rx + '" y="104" width="52" height="14" rx="4" fill="url(#' + id + 'l)" stroke="' + ink + '" stroke-width="1.4"/>' +
        '<rect x="104" y="104" width="52" height="6" rx="3" fill="' + deep + '"/>';
    }

    /* exhaust by signature */
    var exhaust = '';
    var pipe = function (cx, cy, r) {
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#090c11" stroke="#8a8f98" stroke-width="1.8"/>';
    };
    if (L.exhaust === 'dual') exhaust = pipe(84, 150, 5.5) + pipe(176, 150, 5.5);
    else if (L.exhaust === 'quad') exhaust = pipe(74, 150, 5) + pipe(90, 150, 5) + pipe(170, 150, 5) + pipe(186, 150, 5);
    else if (L.exhaust === 'center') exhaust = pipe(120, 150, 6) + pipe(140, 150, 6);
    else if (L.exhaust === 'single') exhaust = pipe(176, 150, 5.5);
    else if (L.exhaust === 'sidepipes') {
      exhaust = '<rect x="30" y="142" width="34" height="9" rx="4" fill="#c9c3b2" stroke="' + ink + '"/>' +
        '<rect x="196" y="142" width="34" height="9" rx="4" fill="#c9c3b2" stroke="' + ink + '"/>';
    } else if (L.exhaust === 'stacks') {
      exhaust = '<g fill="#c9c3b2" stroke="' + ink + '" stroke-width="1.6">' +
        '<rect x="52" y="18" width="9" height="76" rx="3"/><rect x="199" y="18" width="9" height="76" rx="3"/></g>';
    }

    var extras = '';
    if (has(L, 'fin')) {
      extras += '<path d="M126 ' + (roofTop + 6) + ' L130 ' + (wingY + 4) + ' L134 ' + (roofTop + 6) + ' L134 ' + shoulder + ' L126 ' + shoulder + ' Z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.4"/>';
    }
    if (has(L, 'finlets')) {
      extras += '<g fill="' + deep + '"><path d="M92 ' + shoulder + ' l6 -16 l6 16 z"/><path d="M156 ' + shoulder + ' l6 -16 l6 16 z"/></g>';
    }
    if (has(L, 'lightbar')) {
      extras += '<g><rect x="82" y="24" width="96" height="11" rx="4" fill="' + ink + '"/>' +
        [0, 1, 2, 3, 4].map(function (i) {
          return '<circle cx="' + (96 + i * 17) + '" cy="29.5" r="4.4" fill="#ffeec2"/>';
        }).join('') + '</g>';
    }
    if (has(L, 'roofscoop')) {
      extras += '<path d="M108 ' + roofTop + ' L116 ' + (roofTop - 13) + ' L144 ' + (roofTop - 13) + ' L152 ' + roofTop + ' Z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.6"/>';
    }
    if (has(L, 'roofrack')) {
      extras += '<rect x="74" y="22" width="112" height="10" rx="4" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.6"/>';
    }
    if (has(L, 'spare')) {
      extras += '<circle cx="130" cy="112" r="30" fill="#07090d" stroke="' + ink + '" stroke-width="2.4"/>' +
        '<circle cx="130" cy="112" r="13" fill="' + p.rim + '"/>';
    }
    if (has(L, 'bedspare')) {
      extras += '<circle cx="130" cy="96" r="24" fill="#07090d" stroke="' + ink + '" stroke-width="2.4"/>' +
        '<circle cx="130" cy="96" r="10" fill="' + p.rim + '"/>';
    }
    if (has(L, 'blade')) {
      extras += '<path d="M' + (40 - wide * 0.4) + ' 96 L' + (66 - wide * 0.2) + ' 92 L' + (60 - wide * 0.2) + ' 132 L' + (42 - wide * 0.4) + ' 132 Z" fill="' + ink + '" opacity=".8"/>' +
        '<path d="M' + (220 + wide * 0.4) + ' 96 L' + (194 + wide * 0.2) + ' 92 L' + (200 + wide * 0.2) + ' 132 L' + (218 + wide * 0.4) + ' 132 Z" fill="' + ink + '" opacity=".8"/>';
    }

    var glass = '';
    if (has(L, 'opentop')) {
      glass = '<path d="M66 ' + shoulder + ' q10 -22 34 -24 q20 -2 24 24 z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.8"/>' +
        '<path d="M136 ' + shoulder + ' q4 -26 24 -24 q24 2 34 24 z" fill="' + deep + '" stroke="' + ink + '" stroke-width="1.8"/>' +
        '<rect x="96" y="' + (shoulder - 30) + '" width="68" height="10" rx="5" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="1.6"/>';
    } else if (boxy) {
      glass = '<rect x="72" y="' + (roofTop + 8) + '" width="116" height="' + (shoulder - roofTop - 12) + '" rx="6" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="2.2"/>' +
        '<path d="M82 ' + (shoulder - 6) + ' L98 ' + (roofTop + 12) + ' L120 ' + (roofTop + 12) + ' L108 ' + (shoulder - 6) + ' Z" fill="#ffffff" opacity=".12"/>';
    } else {
      glass = '<path d="M72 ' + shoulder + ' L92 ' + (roofTop + 8) + ' L168 ' + (roofTop + 8) + ' L188 ' + shoulder + ' Z" fill="url(#' + id + 'g)" stroke="' + ink + '" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M80 ' + shoulder + ' L96 ' + (roofTop + 12) + ' L120 ' + (roofTop + 12) + ' L108 ' + shoulder + ' Z" fill="#ffffff" opacity=".12"/>' +
        '<rect x="88" y="' + roofTop + '" width="84" height="10" rx="4" fill="' + (has(L, 'blackroof') || has(L, 'vinylroof') ? '#14100c' : p.color) + '" stroke="' + ink + '" stroke-width="2"/>';
    }

    var bodyPath = boxy
      ? 'M' + (36 - wide * 0.4) + ' 146 L' + (36 - wide * 0.4) + ' ' + (shoulder + 6) +
        ' Q' + (36 - wide * 0.4) + ' ' + shoulder + ' ' + (48 - wide * 0.4) + ' ' + shoulder +
        ' L' + (212 + wide * 0.4) + ' ' + shoulder +
        ' Q' + (224 + wide * 0.4) + ' ' + shoulder + ' ' + (224 + wide * 0.4) + ' ' + (shoulder + 6) +
        ' L' + (224 + wide * 0.4) + ' 146 Q' + (224 + wide * 0.4) + ' 152 ' + (214 + wide * 0.4) + ' 152' +
        ' L' + (46 - wide * 0.4) + ' 152 Q' + (36 - wide * 0.4) + ' 152 ' + (36 - wide * 0.4) + ' 146 Z' +
        /* cab box above the bed line */
        ' M62 ' + shoulder + ' L66 ' + (roofTop + 4) + ' Q67 ' + roofTop + ' 76 ' + roofTop +
        ' L184 ' + roofTop + ' Q193 ' + roofTop + ' 194 ' + (roofTop + 4) + ' L198 ' + shoulder + ' Z'
      : 'M' + (34 - wide * 0.4) + ' 146 L' + (34 - wide * 0.4) + ' 108 Q' + (34 - wide * 0.4) + ' 92 ' + (54 - wide * 0.2) + ' 92 L' + (206 + wide * 0.2) + ' 92 Q' + (226 + wide * 0.4) + ' 92 ' + (226 + wide * 0.4) + ' 108 L' + (226 + wide * 0.4) + ' 146 Q' + (226 + wide * 0.4) + ' 152 ' + (216 + wide * 0.4) + ' 152 L' + (44 - wide * 0.4) + ' 152 Q' + (34 - wide * 0.4) + ' 152 ' + (34 - wide * 0.4) + ' 146 Z';

    return '<svg viewBox="0 0 260 168" xmlns="http://www.w3.org/2000/svg" class="carart" role="img" aria-label="Rear of the car">' +
      '<defs>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + light + '"/><stop offset=".45" stop-color="' + p.color + '"/><stop offset="1" stop-color="' + dark + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0.4" y2="1">' +
      '<stop offset="0" stop-color="#2a3748"/><stop offset=".55" stop-color="#131c28"/><stop offset="1" stop-color="#090d14"/></linearGradient>' +
      '<linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ff8f74"/><stop offset=".5" stop-color="#e2321f"/><stop offset="1" stop-color="#7d0f0c"/></linearGradient>' +
      '<linearGradient id="' + id + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p.accent + '" stop-opacity="0"/><stop offset="1" stop-color="' + p.accent + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'cc" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".8"/>' +
      '<stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>' +
      '<filter id="' + id + 'soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>' +
      '<clipPath id="' + id + 'c"><path d="' + bodyPath + '"/></clipPath>' +
      '</defs>' +
      '<ellipse cx="130" cy="159" rx="118" ry="10" fill="#000" opacity=".6" filter="url(#' + id + 'soft)"/>' +
      '<ellipse cx="130" cy="160" rx="92" ry="7" fill="' + p.color + '" opacity=".3" filter="url(#' + id + 'soft)"/>' +
      tyres +
      '<path d="' + bodyPath + '" fill="url(#' + id + 'b)" stroke="' + ink + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<g clip-path="url(#' + id + 'c)">' +
      '<polygon points="52,168 118,30 152,30 86,168" fill="url(#' + id + 'cc)" opacity="' + (p.finish === 'matte' ? 0.05 : 0.3) + '"/>' +
      '<polygon points="168,168 216,52 236,52 188,168" fill="url(#' + id + 'cc)" opacity="' + (p.finish === 'matte' ? 0.03 : 0.16) + '"/>' +
      '<rect x="20" y="' + (shoulder + 12) + '" width="220" height="3" fill="#ffffff" opacity=".22"/>' +
      '</g>' +
      '<g fill="' + deep + '" stroke="' + ink + '" stroke-width="1.6">' +
      '<rect x="' + (30 - wide * 0.4) + '" y="' + (shoulder - 14) + '" width="16" height="10" rx="4"/>' +
      '<rect x="' + (214 + wide * 0.4) + '" y="' + (shoulder - 14) + '" width="16" height="10" rx="4"/></g>' +
      '<path d="M' + (46 - wide * 0.4) + ' ' + (shoulder + 9) + ' Q 92 ' + (shoulder - 5) + ' 130 ' + (shoulder - 5) + ' Q 168 ' + (shoulder - 5) + ' ' + (214 + wide * 0.4) + ' ' + (shoulder + 9) + '" fill="none" stroke="' + light + '" stroke-width="2.6" opacity=".5"/>' +
      '<path d="M' + (40 - wide * 0.4) + ' 112 q14 -18 40 -20 l0 60 l-40 0 z" fill="' + deep + '" opacity=".5"/>' +
      '<path d="M' + (220 + wide * 0.4) + ' 112 q-14 -18 -40 -20 l0 60 l40 0 z" fill="' + deep + '" opacity=".5"/>' +
      livery +
      glass + wing + extras +
      '<ellipse cx="72" cy="111" rx="42" ry="13" fill="#ff3b26" opacity=".34" filter="url(#' + id + 'soft)"/>' +
      '<ellipse cx="188" cy="111" rx="42" ry="13" fill="#ff3b26" opacity=".34" filter="url(#' + id + 'soft)"/>' +
      tails +
      (has(L, 'spare') || has(L, 'bedspare') ? '' : number) +
      '<rect x="106" y="124" width="48" height="14" rx="3" fill="#e9e2cf" opacity=".95"/>' +
      '<text x="130" y="134.5" text-anchor="middle" font-family="system-ui" font-weight="800" font-size="8.5" letter-spacing="1.5" fill="#121a2b">APEX</text>' +
      '<rect x="' + (38 - wide * 0.4) + '" y="136" width="' + (184 + wide * 0.8) + '" height="13" rx="5" fill="#0b0d12" opacity=".92"/>' +
      '<g fill="#151a22">' + [0, 1, 2, 3, 4].map(function (i) { return '<rect x="' + (96 + i * 16) + '" y="147" width="7" height="6" rx="1"/>'; }).join('') + '</g>' +
      exhaust +
      '</svg>';
  };

  ART.rearURL = function (paint, body, look) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ART.rear(paint, body, look));
  };
  ART.BODY = BODY;

  root.ApexCarArt = ART;
})(typeof window !== 'undefined' ? window : this);

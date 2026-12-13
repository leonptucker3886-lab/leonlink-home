/* Sun N Fun Trip: Bail Money — hand-built vector cast and roadside props.
   Every figure is drawn from primitives so the walk cycle, moods and props
   can change without a sprite sheet. Painted portraits live in /games/snf-art. */
(function () {
  var ART = (window.BAIL_ART = {});

  var SKIN = '#d8a173', SKIN_D = '#b97c52', INK = '#2a1f18';

  function svg(vb, inner, cls) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '"' +
      (cls ? ' class="' + cls + '"' : '') + '>' + inner + '</svg>';
  }
  function uri(s) { return 'data:image/svg+xml;utf8,' + encodeURIComponent(s); }
  ART.uri = uri;

  /* ---------- shared body ---------- */
  /* cfg: skin, hair, hairStyle, shirt, shirt2, pants, shoes, hat, hatC,
     prop, glasses, beard, apron, chain, cuffs */
  function figure(cfg, f) {
    f = f | 0;
    var swing = [0, 15, 0, -15, 4][f] || 0;
    var bob = [0, -3, 0, -3, 6][f] || 0;
    var arm = [0, -13, 0, 13, -22][f] || 0;
    var lift = [0, 0, 5, 0, 0][f] || 0;
    var hairSway = [0, 2, 0, -2, 0][f] || 0;
    var s = cfg.skin || SKIN, sd = cfg.skinD || SKIN_D;

    function leg(x, ang, back) {
      var fill = cfg.shorts ? (back ? shade(s, -14) : s) : (back ? shade(cfg.pants || '#3c4b63', -14) : (cfg.pants || '#3c4b63'));
      return '<g transform="rotate(' + ang + ' ' + x + ' 126)">' +
        '<path d="M' + (x - 9) + ' 124 h18 l-2 34 -1 22 h-13 l-1 -22z" fill="' + fill + '"/>' +
        '<path d="M' + (x - 8) + ' 180 h14 l1 7 h-16z" fill="' + (cfg.shoes || '#6c3a2c') + '"/>' +
        (cfg.shorts ? '<path d="M' + (x - 9) + ' 160 h18" stroke="' + shade(fill, -16) + '" stroke-width="1.2" opacity=".5"/>' : '') +
        '</g>';
    }

    var head = '';
    // neck
    head += '<path d="M54 51 h12 v16 h-12z" fill="' + sd + '"/>';
    // skull + face (smaller head, longer body: adult proportions)
    head += '<ellipse cx="60" cy="38" rx="16.5" ry="18.5" fill="' + s + '"/>';
    head += '<path d="M44 36 q-3 2 0 6" stroke="' + sd + '" stroke-width="2" fill="none"/>';
    head += '<path d="M75 30 q7 1 7 6 q0 5 -6 5" fill="' + s + '"/>'; // nose
    head += '<path d="M58 56 q2 4 6 4" stroke="' + sd + '" stroke-width="1.5" fill="none" opacity=".7"/>';
    // eye + brow + smile
    head += '<g class="face">';
    if (cfg.glasses) {
      head += '<path d="M62 30 h12 a4.5 4.5 0 0 1 0 9 h-12 a4.5 4.5 0 0 1 0 -9z" fill="#182029" opacity=".92"/>' +
        '<path d="M64 32 l9 5" stroke="#7fd6d2" stroke-width="1.4" opacity=".7"/>';
    } else {
      head += '<ellipse cx="69" cy="33" rx="2.3" ry="2.8" fill="' + INK + '"/>' +
        '<path d="M65 27 q4 -2 8 0" stroke="#6d4a30" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M64 26 q5 -2 9 0" stroke="' + (cfg.brow || '#6d4a30') + '" stroke-width="1.3" fill="none" opacity=".7"/>';
    }
    head += '<path d="M64 45 q5 4 10 0" stroke="' + (cfg.lip || '#8a4a3c') + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    head += '<path d="M71 46 q3 2 1 4" stroke="' + sd + '" stroke-width="1.2" fill="none"/>';
    head += '</g>';
    if (cfg.hoops) head += '<circle cx="45" cy="49" r="4.2" fill="none" stroke="#e8c466" stroke-width="1.6"/>';

    // hair
    var hc = cfg.hair || '#c9a24a';
    var style = cfg.hairStyle || 'short';
    var hair = '';
    if (style === 'bun') {
      hair += '<path d="M42 36 a18 18 0 0 1 35 -4 q3 6 -3 7 q-7 -6 -15 -3 q-8 2 -10 9 q-6 1 -7 -9z" fill="' + hc + '"/>' +
        '<circle cx="42" cy="25" r="9" fill="' + hc + '"/>' +
        '<path d="M36 21 a8 8 0 0 1 11 -3" stroke="' + shade(hc, 22) + '" stroke-width="1.8" fill="none"/>' +
        '<path d="M46 30 q7 -3 14 0" stroke="' + shade(hc, 26) + '" stroke-width="1.5" fill="none"/>' +
        '<path d="M69 20 q8 4 9 12" stroke="' + shade(hc, -18) + '" stroke-width="1.6" fill="none"/>';
      if (cfg.shades) {
        hair += '<g transform="rotate(-6 60 20)">' +
          '<path d="M46 17 h30 q2 0 2 2 v2 h-34 v-2 q0 -2 2 -2z" fill="#241c14"/>' +
          '<path d="M47 20 h11 q1.6 0 1.6 1.8 v3.4 q0 1.8 -1.8 1.8 h-8 q-1.8 0 -1.8 -1.8 v-3.4 q0 -1.8 1.6 -1.8z" fill="#1b2a2c" stroke="#d8b46a" stroke-width="1"/>' +
          '<path d="M62 20 h11 q1.6 0 1.6 1.8 v3.4 q0 1.8 -1.8 1.8 h-8 q-1.8 0 -1.8 -1.8 v-3.4 q0 -1.8 1.6 -1.8z" fill="#1b2a2c" stroke="#d8b46a" stroke-width="1"/>' +
          '<path d="M58.5 21.5 h3.5" stroke="#d8b46a" stroke-width="1.6"/>' +
          '<path d="M50 22 l6 3" stroke="#7fd6d2" stroke-width="1" opacity=".55"/>' +
          '</g>';
      }
    } else if (style === 'crop') {
      hair += '<path d="M42 35 a18 17 0 0 1 35 -3 q3 7 -4 8 q-7 -6 -15 -4 q-9 2 -10 9 q-6 1 -6 -10z" fill="' + hc + '"/>' +
        '<path d="M43 41 q-3 7 0 11" stroke="' + shade(hc, -22) + '" stroke-width="1.5" fill="none"/>' +
        '<path d="M46 30 q8 -4 16 -1" stroke="' + shade(hc, 24) + '" stroke-width="1.4" fill="none"/>';
    } else if (style === 'long') {
      hair += '<path d="M44 36 a19 19 0 0 1 36 -3 q4 8 -2 9 q-6 -7 -15 -5 q-10 2 -11 13 l-2 26 q-8 4 -11 -2 q4 -17 5 -38z" fill="' + hc + '"/>' +
        '<path d="M46 56 l-3 30 q5 6 10 2 l1 -30z" fill="' + shade(hc, -10) + '" transform="rotate(' + hairSway + ' 46 56)"/>';
    } else if (style === 'curly') {
      hair += '<g fill="' + hc + '"><circle cx="44" cy="28" r="9"/><circle cx="55" cy="23" r="10"/><circle cx="67" cy="24" r="9"/><circle cx="76" cy="30" r="8"/><circle cx="78" cy="41" r="6"/><circle cx="42" cy="41" r="6"/></g>';
    } else if (style === 'bald') {
      hair += '<path d="M42 44 q-2 -17 16 -22 q19 -4 24 14" fill="none" stroke="' + s + '" stroke-width="1"/>';
    } else if (style === 'cap') {
      hair += '<path d="M42 30 a19 17 0 0 1 36 -1 z" fill="' + (cfg.hatC || '#b8522a') + '"/>' +
        '<path d="M74 28 q16 1 16 7 h-18z" fill="' + (cfg.hatC || '#b8522a') + '"/>' +
        '<path d="M42 30 h35" stroke="' + shade(cfg.hatC || '#b8522a', -22) + '" stroke-width="2"/>';
    } else if (style === 'visor') {
      hair += '<path d="M44 34 a18 16 0 0 1 34 -2 q2 8 -4 8 q-6 -7 -14 -5 q-10 2 -10 10 q-6 1 -6 -11z" fill="' + hc + '"/>' +
        '<path d="M43 24 h34 q4 0 4 4 l-2 3 h-38 l-2 -3 q0 -4 4 -4z" fill="#2f7f96"/>';
    }
    if (cfg.beard) {
      head += '<path d="M50 46 q-2 17 10 18 q13 1 13 -16 q-3 8 -12 8 q-8 0 -11 -10z" fill="' + (cfg.beardC || '#4a3527') + '"/>';
    }
    if (style !== 'cap' && cfg.hat === 'crown') {
      hair += '<path d="M40 26 l4 -9 5 7 5 -10 5 10 5 -7 4 9z" fill="#e8c466"/>';
    }

    // torso
    var torso = cfg.wide
      ? '<path d="M38 66 q22 -9 44 0 l7 36 q1 10 -5 14 h-48 q-6 -4 -5 -14z" fill="' + (cfg.shirt || '#2f7f96') + '"/>'
      : '<path d="M45 66 q14 -7 29 0 l5 34 q1 10 -4 14 h-32 q-6 -4 -4 -14z" fill="' + (cfg.shirt || '#2f7f96') + '"/>';
    if (cfg.shirt2) {
      torso += (cfg.wide
        ? '<path d="M60 66 q10 0 11 1 l3 49 h-20 l2 -49z" fill="' + cfg.shirt2 + '" opacity=".85"/>'
        : '<path d="M60 66 q7 0 8 1 l3 47 h-15 l2 -47z" fill="' + cfg.shirt2 + '" opacity=".85"/>');
    }
    if (cfg.wide) torso += '<path d="M45 88 q15 9 30 0" stroke="#fff" stroke-width="1.3" fill="none" opacity=".16"/>';
    if (cfg.chain) torso += '<path d="M53 66 q7 8 14 0" stroke="#e8c466" stroke-width="2.4" fill="none"/>';
    if (cfg.cuffs) torso += '<path d="M45 96 h34" stroke="#c6c2b4" stroke-width="5"/><circle cx="47" cy="96" r="5" fill="#8f8c80"/><circle cx="77" cy="96" r="5" fill="#8f8c80"/>';
    if (cfg.fanny) {
      torso += '<rect x="' + (cfg.wide ? 38 : 41) + '" y="108" width="' + (cfg.wide ? 46 : 41) + '" height="15" rx="5" fill="' + cfg.fanny + '"/>' +
        '<rect x="52" y="111" width="18" height="4" rx="2" fill="#f0dfae" opacity=".8"/>' +
        '<circle cx="76" cy="115" r="2.5" fill="#e8c466"/>';
    }
    if (cfg.apron) torso += '<path d="M49 88 h25 l6 26 h-37z" fill="' + cfg.apron + '"/>';

    // arms
    var arms = '<g transform="rotate(' + arm + ' 60 72)">' +
      '<path d="M47 72 q-10 14 -10 32" stroke="' + s + '" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<circle cx="37" cy="105" r="5" fill="' + s + '"/></g>' +
      '<path d="M75 72 q10 14 9 31" stroke="' + s + '" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<circle cx="84" cy="104" r="5" fill="' + s + '"/>';

    var prop = '';
    var p = cfg.prop;
    if (p === 'bags') {
      prop = '<g transform="translate(86 100)"><path d="M-9 0 h20 l3 22 h-26z" fill="#e9e2cf"/><path d="M-4 0 q0 -8 5 -8 q5 0 5 8" stroke="#cfc6ae" stroke-width="2" fill="none"/><path d="M-6 7 q8 -4 15 0 l-1 9 q-7 4 -13 0z" fill="#7fae63"/><path d="M-6 18 h15" stroke="#b8ad93" stroke-width="1.5"/></g>';
    } else if (p === 'clipboard') {
      prop = '<g transform="translate(88 102)"><rect x="-9" y="-13" width="18" height="24" rx="2" fill="#c8ab7a"/><rect x="-6" y="-9" width="12" height="14" fill="#fdf6df"/><path d="M-4 -5 h8M-4 -1 h8M-4 3 h6" stroke="#8f8b7c" stroke-width="1.4"/></g>';
    } else if (p === 'bottle') {
      prop = '<g transform="translate(88 86)"><path d="M-3 -12 h6 v8 l3 5 v14 h-12 v-14 l3 -5z" fill="#7f9e6a"/><rect x="-4" y="-8" width="8" height="4" fill="#e8e2d0"/></g>';
    } else if (p === 'wrench') {
      prop = '<g transform="translate(88 100) rotate(18)"><rect x="-3" y="-22" width="6" height="30" rx="2" fill="#9aa3a8"/><path d="M-8 -28 h16 l-3 8 h-10z" fill="#9aa3a8"/></g>';
    } else if (p === 'lantern') {
      prop = '<g transform="translate(88 92)"><path d="M-5 -4 h10 l3 6 v12 h-16 v-12z" fill="#d8a24a" opacity=".9"/><path d="M0 -12 v8" stroke="#6a5a42" stroke-width="2"/><circle cx="0" cy="4" r="9" fill="#ffd166" opacity=".28"/></g>';
    } else if (p === 'ticket') {
      prop = '<g transform="translate(86 100) rotate(-10)"><rect x="-11" y="-8" width="22" height="15" rx="2" fill="#fdf6df"/><path d="M-7 -3 h14M-7 1 h14M-7 5 h10" stroke="#8f8b7c" stroke-width="1.2"/></g>';
    } else if (p === 'cooler') {
      prop = '<g transform="translate(90 112)"><rect x="-13" y="-12" width="26" height="18" rx="3" fill="#e4e0d2"/><rect x="-13" y="-12" width="26" height="5" fill="#b9c6c2"/><path d="M-5 -18 h10" stroke="#8f9488" stroke-width="2.4"/></g>';
    } else if (p === 'bags2') {
      prop = '<g transform="translate(88 98)"><path d="M-12 0 h24 l4 24 h-32z" fill="#e9e2cf"/><path d="M-8 0 q2 -9 8 -9 q6 0 8 9" stroke="#cfc6ae" stroke-width="2" fill="none"/><rect x="-6" y="5" width="7" height="12" fill="#c96a4e"/><rect x="2" y="5" width="7" height="12" fill="#7fae63"/></g>';
    }

    var shorts = cfg.shorts
      ? (cfg.wide
        ? '<path d="M40 104 h40 l5 34 h-17 l-5 -19 -5 19 h-17z" fill="' + (cfg.pants || '#3d4d66') + '"/><path d="M40 104 h40" stroke="' + shade(cfg.pants || '#3d4d66', 18) + '" stroke-width="2"/>'
        : '<path d="M43 104 h34 l4 34 h-16 l-4 -19 -4 19 h-14z" fill="' + (cfg.pants || '#3d4d66') + '"/><path d="M43 104 h34" stroke="' + shade(cfg.pants || '#3d4d66', 18) + '" stroke-width="2"/>')
      : '';
    var inner =
      '<ellipse cx="60" cy="192" rx="26" ry="5" fill="#000" opacity=".18"/>' +
      '<g transform="translate(0 ' + (bob + lift) + ')">' +
      leg(50, swing, true) + leg(66, -swing, false) +
      torso + shorts + arms + head + hair + prop +
      '</g>';
    return svg('0 0 120 210', inner);
  }

  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  var APRIL = {
    skin: SKIN, shirt: '#d97a4e', shirt2: '#e89a6c', pants: '#3d4d66',
    shoes: '#7a3b30', hair: '#4a2418', hairStyle: 'long', fanny: '#caa06a',
    lip: '#a4504a', hoops: true, prop: 'bags', shorts: true, wide: true
  };

  ART.people = {
    april: function (f) {
      var s = figure(APRIL, f);
      // little flowers on the tank
      s = s.replace('</svg>', '<g opacity=".9"><circle cx="52" cy="84" r="2.6" fill="#f2e6c8"/><circle cx="69" cy="90" r="2.4" fill="#e8a07c"/><circle cx="57" cy="100" r="2.2" fill="#f2e6c8"/></g></svg>');
      if (f === 4) {
        s = s.replace('<g transform="rotate(0 60 72)">', '<g transform="rotate(-40 60 72)">');
      }
      return s;
    },
    leon: function (f) {
      var s = figure({ skin: '#c4906c', shirt: '#e8842a', pants: '#e8842a', shoes: '#4a3a2e', hair: '#4a3527', hairStyle: 'cap', hatC: '#241f1b', beard: true, cuffs: true, lip: '#8a4a3c' }, f);
      // red paisley bandana under the backwards cap
      s = s.replace('</svg>', '<g><path d="M43 31 q17 -5 34 0 l-1 8 q-16 -4 -32 0z" fill="#a8322a"/><circle cx="50" cy="34" r="2" fill="#d8b46a" opacity=".7"/><circle cx="61" cy="33" r="2" fill="#d8b46a" opacity=".7"/><circle cx="71" cy="35" r="2" fill="#d8b46a" opacity=".7"/></g></svg>');
      return s;
    },
    courtney: function (f) {
      var s = figure({ skin: '#d7a377', shirt: '#221f1d', pants: '#4a4a52', shoes: '#8a6a4a', hair: '#2b2320', hairStyle: 'crop', prop: 'clipboard', lip: '#a4504a' }, f);
      s = s.replace('</svg>', '<path d="M66 42 l3 5 M69 42 l-3 5" stroke="#3a2a24" stroke-width="1.2" opacity=".8"/></svg>');
      return s;
    },
    ali: function (f) {
      return figure({ skin: '#c98f63', shirt: '#1c1c1e', shirt2: '#2a2a2e', pants: '#3a4a58', shoes: '#d8c7a4', hair: '#141414', hairStyle: 'long', glasses: true, prop: 'bottle', lip: '#8a4a3c' }, f);
    },
    marcus: function (f) {
      var s = figure({ skin: '#c28a5e', shirt: '#c28a5e', shirt2: '#c28a5e', pants: '#3b4a5a', shoes: '#4a3a2e', hair: '#3a3027', hairStyle: 'bald', beard: true, beardC: '#3a3027', prop: 'cooler' }, f);
      // scorpion chest tattoo
      s = s.replace('</svg>', '<g opacity=".85"><path d="M58 78 q4 -4 8 0" stroke="#2a1f18" stroke-width="2" fill="none"/><path d="M62 78 v8 M58 82 l-4 4 M66 82 l4 4 M58 88 l-3 3 M66 88 l3 3" stroke="#2a1f18" stroke-width="1.6" fill="none"/></g></svg>');
      return s;
    },
    clyde: function (f) {
      return figure({ skin: '#c98f63', shirt: '#4a5a3a', shirt2: '#3d4a30', pants: '#3a4450', shoes: '#2e2a26', hair: '#3a2f2a', hairStyle: 'cap', hatC: '#1e1e1e', beard: true, beardC: '#8a8a82', prop: 'wrench' }, f);
    },
    bunny: function (f) {
      var s = figure({ skin: '#e6e2d6', shirt: '#7d5b4a', shirt2: '#6a4c3e', pants: '#3b3630', shoes: '#2e2a26', hair: '#e6e2d6', hairStyle: 'bald', prop: 'lantern', lip: '#b06a5c' }, f);
      s = s.replace('</svg>', '<g><ellipse cx="50" cy="20" rx="5" ry="15" fill="#e6e2d6" transform="rotate(-12 50 30)"/><ellipse cx="50" cy="16" rx="2.4" ry="9" fill="#d9a3a0" transform="rotate(-12 50 30)"/><ellipse cx="70" cy="20" rx="5" ry="15" fill="#e6e2d6" transform="rotate(12 70 30)"/><ellipse cx="70" cy="16" rx="2.4" ry="9" fill="#d9a3a0" transform="rotate(12 70 30)"/><circle cx="66" cy="36" r="3.4" fill="#2a1f18"/><circle cx="74" cy="37" r="2" fill="#2a1f18"/><path d="M74 44 l7 3 l-7 3" fill="#c9a3a0"/><path d="M58 26 l4 6 l-3 5 M68 24 l-3 7 l4 4" stroke="#b9b3a4" stroke-width="1.2" fill="none"/><path d="M46 68 l6 8 M74 68 l-6 8" stroke="#3d4a30" stroke-width="4"/></g></svg>');
      return s;
    },
    officer: function (f) {
      return figure({ skin: '#d8a173', shirt: '#2b3c58', shirt2: '#24334b', pants: '#24334b', shoes: '#1e232b', hair: '#4a3527', hairStyle: 'cap', hatC: '#1e2a40', glasses: true, prop: 'ticket', lip: '#8a4a3c' }, f);
    },
    mush: function (f) { return dog(f); },
    cust1: function (f) { return figure({ skin: '#c98f63', shirt: '#b9564a', pants: '#4a5668', shoes: '#e2d6bc', hair: '#2e2620', hairStyle: 'short' }, f); },
    cust2: function (f) { return figure({ skin: '#e2b48c', shirt: '#7b8f5c', pants: '#6a5a44', shoes: '#3a3028', hair: '#8a6a3a', hairStyle: 'long', prop: 'bags' }, f); },
    cust3: function (f) { return figure({ skin: '#b97c52', shirt: '#d8b04a', pants: '#3a4450', shoes: '#8a6a4a', hair: '#1e1a16', hairStyle: 'curly', glasses: true }, f); },
    cust4: function (f) { return figure({ skin: '#d8a173', shirt: '#8a5a86', pants: '#4a3d55', shoes: '#d8c7a4', hair: '#c9a24a', hairStyle: 'bun', prop: 'bags2' }, f); },
    cust5: function (f) { return figure({ skin: '#c28a5e', shirt: '#4a7f8a', pants: '#3b4a5a', shoes: '#2e2a26', hair: '#5c5a52', hairStyle: 'cap', hatC: '#3d4a58', beard: true, beardC: '#6b635c' }, f); }
  };

  /* ---------- Mushroom, the good boy ---------- */
  function dog(f) {
    f = f | 0;
    var step = [0, 8, 0, -8][f] || 0;
    var bob = [0, -2, 0, -2][f] || 0;
    var tail = [12, 30, 18, 30][f] || 12;
    var inner =
      '<ellipse cx="70" cy="95" rx="34" ry="5" fill="#000" opacity=".2"/>' +
      '<g transform="translate(0 ' + bob + ')">' +
      '<g transform="rotate(' + tail + ' 34 52)"><path d="M36 54 q-16 -6 -20 -22" stroke="#c98b5f" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M16 32 q-3 -6 2 -8" stroke="#f6efe0" stroke-width="7" fill="none" stroke-linecap="round"/></g>' +
      '<path d="M38 44 q22 -12 44 0 q10 12 8 30 q-8 12 -22 12 h-22 q-14 -8 -12 -26z" fill="#c98b5f"/>' +
      '<path d="M38 70 q18 14 44 2 q4 10 -4 16 h-34 q-10 -6 -6 -18z" fill="#f6efe0"/>' +
      // legs
      '<g transform="rotate(' + step + ' 48 76)"><path d="M44 74 h10 l1 20 h-9z" fill="#c98b5f"/><path d="M43 92 h12 v5 h-12z" fill="#f6efe0"/></g>' +
      '<g transform="rotate(' + (-step) + ' 66 76)"><path d="M62 74 h10 l1 20 h-9z" fill="#c98b5f"/><path d="M61 92 h12 v5 h-12z" fill="#f6efe0"/></g>' +
      '<g transform="rotate(' + (-step) + ' 86 78)"><path d="M82 76 h10 l1 18 h-9z" fill="#f6efe0"/><path d="M81 92 h12 v5 h-12z" fill="#f6efe0"/></g>' +
      '<g transform="rotate(' + step + ' 102 74)"><path d="M98 72 h10 l1 22 h-9z" fill="#f6efe0"/><path d="M97 92 h12 v5 h-12z" fill="#f6efe0"/></g>' +
      // head
      '<g><path d="M88 26 q16 -10 24 4 q10 12 2 22 q-8 10 -20 4 l-10 -10z" fill="#c98b5f"/>' +
      '<path d="M92 45 q12 10 22 2 q0 10 -10 12 q-9 1 -12 -8z" fill="#f6efe0"/>' +
      '<ellipse cx="115" cy="40" rx="4.6" ry="3.6" fill="#4a3330"/>' +
      '<path d="M104 54 q4 4 8 0" stroke="#7a4040" stroke-width="1.6" fill="none"/>' +
      '<circle cx="101" cy="33" r="2.4" fill="#241a14"/>' +
      '<path d="M96 26 q3 -14 12 -12 q8 3 6 14z" fill="#a9714c"/>' +
      '<path d="M96 26 q3 -14 12 -12" stroke="#8a5538" stroke-width="1.4" fill="none"/>' +
      '<path d="M110 56 q4 6 8 2" stroke="#f6efe0" stroke-width="3" fill="none"/>' +
      '</g></g>';
    return svg('0 0 140 105', inner);
  }

  /* ---------- props ---------- */
  function prop(vb, inner) { return svg(vb, inner); }
  ART.props = {
    palm: prop('0 0 160 300',
      '<path d="M74 300 q4 -80 -2 -140 q-2 -30 8 -44" stroke="#7a5c3e" stroke-width="11" fill="none" stroke-linecap="round"/>' +
      '<path d="M74 300 q4 -80 -2 -140" stroke="#936f4a" stroke-width="4" fill="none" opacity=".6"/>' +
      '<g fill="#3f6b4a"><path d="M80 118 q-40 -34 -70 -18 q30 -2 62 26z"/><path d="M80 116 q-26 -48 -58 -50 q26 12 48 56z"/><path d="M82 114 q-2 -50 24 -66 q-12 26 -12 70z"/><path d="M84 116 q36 -32 66 -14 q-32 -4 -58 28z"/><path d="M82 120 q30 8 40 34 q-24 -18 -44 -22z"/><path d="M78 118 q-24 12 -28 40 q16 -24 34 -30z"/></g>' +
      '<g fill="#2f5640" opacity=".55"><path d="M80 118 q-40 -34 -70 -18 q26 8 58 26z"/><path d="M84 116 q36 -32 66 -14 q-28 6 -52 26z"/></g>' +
      '<circle cx="84" cy="112" r="5" fill="#8a6a3a"/>'),
    pine: prop('0 0 200 340',
      '<path d="M95 340 l3 -168 h8 l4 168z" fill="#6a4a32"/>' +
      '<path d="M97 300 q-2 -60 3 -120" stroke="#543a27" stroke-width="2" fill="none" opacity=".7"/>' +
      '<g fill="#3f5d45">' +
      '<ellipse cx="100" cy="62" rx="54" ry="22"/>' +
      '<ellipse cx="63" cy="84" rx="38" ry="17"/>' +
      '<ellipse cx="139" cy="86" rx="35" ry="15"/>' +
      '<ellipse cx="100" cy="94" rx="33" ry="14"/>' +
      '<ellipse cx="84" cy="44" rx="30" ry="13"/>' +
      '<ellipse cx="120" cy="50" rx="28" ry="12"/>' +
      '</g>' +
      '<g stroke="#33513c" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".85">' +
      '<path d="M60 82 q18 4 32 -6M74 96 q14 2 26 -4M118 92 q18 2 30 -6M86 60 q10 0 18 -6M124 66 q12 2 20 -4M100 44 q6 -8 4 -14M148 84 q10 -6 12 -14"/>' +
      '</g>' +
      '<g fill="#4c6f52" opacity=".5"><ellipse cx="96" cy="38" rx="26" ry="9"/><ellipse cx="66" cy="76" rx="20" ry="7"/></g>'),
    bush: prop('0 0 130 100',
      '<g fill="#4a6b4a"><ellipse cx="42" cy="64" rx="34" ry="23"/><ellipse cx="76" cy="60" rx="32" ry="26"/><ellipse cx="60" cy="44" rx="27" ry="21"/></g>' +
      '<g fill="#5c8058" opacity=".55"><ellipse cx="52" cy="40" rx="18" ry="11"/><ellipse cx="86" cy="54" rx="14" ry="9"/></g>' +
      '<g fill="#38543f" opacity=".6"><ellipse cx="56" cy="76" rx="38" ry="16"/></g>' +
      '<g stroke="#33513c" stroke-width="1.8" fill="none" opacity=".7"><path d="M40 50 q8 -6 16 -2M68 40 q10 -2 16 4M92 62 q8 0 12 -6M50 72 q10 2 18 -2"/></g>'),
    palmetto: prop('0 0 130 100',
      '<g stroke="#4d6b4a" stroke-width="6" fill="none" stroke-linecap="round"><path d="M60 96 q-30 -18 -44 -48"/><path d="M62 96 q-18 -30 -18 -60"/><path d="M64 96 q10 -32 32 -50"/><path d="M66 96 q28 -20 44 -46"/><path d="M64 96 q2 -26 6 -44"/></g>'),
    hydrant: prop('0 0 60 100',
      '<path d="M22 96 h18 l3 -52 h-24z" fill="#b9473a"/><path d="M18 44 h26 v10 h-26z" fill="#a03d32"/><circle cx="31" cy="34" r="9" fill="#b9473a"/><rect x="6" y="52" width="12" height="12" rx="4" fill="#a03d32"/><rect x="44" y="52" width="12" height="12" rx="4" fill="#a03d32"/><path d="M16 92 h32" stroke="#8a3128" stroke-width="5"/>'),
    mailbox: prop('0 0 70 150',
      '<path d="M32 148 h7 v-60 h-7z" fill="#7a5c3e"/><path d="M12 46 h44 v34 h-44z" fill="#b9564a"/><path d="M20 46 q16 -26 30 0" fill="#b9564a"/><rect x="50" y="58" width="12" height="4" fill="#e8c466"/><path d="M12 88 h44" stroke="#8a3e36" stroke-width="3"/>'),
    dumpster: prop('0 0 180 130',
      '<path d="M14 40 h150 l-10 76 h-130z" fill="#3f6656"/><path d="M10 32 h158 l-6 12 h-146z" fill="#31534a"/><path d="M40 58 h100M40 74 h100M40 90 h100" stroke="#2a4a40" stroke-width="3" opacity=".6"/><circle cx="34" cy="120" r="8" fill="#2a2f2c"/><circle cx="146" cy="120" r="8" fill="#2a2f2c"/>' +
      '<path d="M120 34 l14 -26 h8 l-8 26z" fill="#e0d8c0"/>'),
    cart: prop('0 0 150 120',
      '<g stroke="#b9c2c6" stroke-width="4" fill="none"><path d="M20 28 h96 l-12 48 h-72z"/><path d="M32 36 v32M50 36 v32M68 36 v32M86 36 v32M28 52 h78"/><path d="M20 28 l-8 -14 h-8"/></g>' +
      '<circle cx="40" cy="98" r="8" fill="#3a3f44"/><circle cx="104" cy="98" r="8" fill="#3a3f44"/><path d="M40 88 l24 -12M104 88 l-22 -12" stroke="#b9c2c6" stroke-width="3"/>'),
    lamp: prop('0 0 80 320',
      '<path d="M36 318 h8 v-290 h-8z" fill="#5a5f60"/><path d="M16 28 h50" stroke="#5a5f60" stroke-width="8"/><path d="M16 28 q0 16 16 16 h20 q16 0 16 -16z" fill="#5a5f60"/><ellipse cx="40" cy="46" rx="26" ry="8" fill="#ffd89a" opacity=".85"/><path d="M40 52 v44" stroke="#ffe6b0" stroke-width="30" opacity=".12"/>'),
    bench: prop('0 0 140 90',
      '<path d="M14 44 h112 v10 h-112z" fill="#7a5c3e"/><path d="M20 20 h100 v24 h-100z" fill="#8a6a46"/><path d="M20 26 h100M20 36 h100" stroke="#6a4c32" stroke-width="3"/><path d="M24 54 v30M112 54 v30" stroke="#4a4f52" stroke-width="6"/>'),
    tires: prop('0 0 130 100',
      '<g fill="#2e3234"><ellipse cx="40" cy="78" rx="34" ry="18"/><ellipse cx="72" cy="62" rx="30" ry="16"/><ellipse cx="96" cy="80" rx="28" ry="16"/></g><g fill="#4a4f52"><ellipse cx="40" cy="74" rx="18" ry="9"/><ellipse cx="72" cy="59" rx="15" ry="7"/><ellipse cx="96" cy="76" rx="14" ry="7"/></g>'),
    cone: prop('0 0 50 80',
      '<path d="M18 74 h14 l-5 -60 h-4z" fill="#e0703a"/><path d="M14 72 h22 l4 6 h-30z" fill="#d0562a"/><path d="M17 44 h16 v8 h-16z" fill="#f2e6c8"/>'),
    sign: prop('0 0 120 180',
      '<path d="M54 178 h8 V90 h-8z" fill="#6a4c32"/><rect x="12" y="30" width="96" height="62" rx="4" fill="#f2e6c8" stroke="#6a4c32" stroke-width="4"/><path d="M22 46 h60M22 58 h74M22 70 h48" stroke="#b8a98a" stroke-width="3"/>'),
    crate: prop('0 0 80 70',
      '<rect x="6" y="18" width="68" height="48" fill="#a9855a"/><path d="M6 34 h68M6 50 h68M24 18 v48M56 18 v48" stroke="#8a6a42" stroke-width="3"/>'),
    flamingo: prop('0 0 70 120',
      '<path d="M36 118 v-34" stroke="#6a6f72" stroke-width="4"/><path d="M34 84 q-16 -8 -10 -22 q8 -18 26 -12 q16 6 12 22 q-2 10 -10 14" fill="#e87f9a"/><path d="M44 40 q6 -12 2 -20 q10 6 8 20" fill="#e87f9a"/><circle cx="46" cy="28" r="6" fill="#e87f9a"/><path d="M50 26 l8 3 l-8 2z" fill="#2a1f18"/><circle cx="48" cy="24" r="1.6" fill="#fff"/>'),
    gnome: prop('0 0 60 90',
      '<path d="M18 88 h24 l-3 -30 h-18z" fill="#5b7fae"/><circle cx="30" cy="46" r="12" fill="#e6c9a8"/><path d="M18 52 q12 14 24 0 q0 12 -12 12 q-12 0 -12 -12z" fill="#e8e2d0"/><path d="M18 40 l12 -24 l12 24z" fill="#b9473a"/><circle cx="26" cy="46" r="1.8" fill="#2a1f18"/><circle cx="35" cy="46" r="1.8" fill="#2a1f18"/>'),
    fence: prop('0 0 160 120',
      '<path d="M6 10 h150 M6 108 h150" stroke="#8a8f92" stroke-width="3"/><g stroke="#8a8f92" stroke-width="2" fill="none"><path d="M6 10 l150 98M6 50 l120 58M6 90 l80 18M40 10 l60 98M80 10 l60 60M120 10 l36 36"/></g>'),
    lights: prop('0 0 400 120',
      '<path d="M0 20 q100 30 200 0 q100 30 200 0" stroke="#5a4a3a" stroke-width="2" fill="none"/><g fill="#ffd166">' +
      [20, 70, 120, 170, 220, 270, 320, 370].map(function (x, i) {
        var y = 20 + Math.sin(i * 1.1) * 12 + 12;
        return '<circle cx="' + x + '" cy="' + y + '" r="4"/><circle cx="' + x + '" cy="' + y + '" r="12" opacity=".18"/>';
      }).join('') + '</g>')
  };

  /* ---------- portrait images ---------- */
  ART.portrait = {
    april: '/img/sun-n-fun/april.jpg',
    leon: '/img/sun-n-fun/leon.jpg',
    courtney: '/img/sun-n-fun/courtney.jpg',
    ali: '/img/sun-n-fun/ali.jpg',
    marcus: '/img/sun-n-fun/marcus.jpg',
    clyde: '/img/sun-n-fun/clyde.jpg',
    bunny: '/img/sun-n-fun/bunny-man.jpg',
    officer: '/img/bail/officer.jpg',
    mush: '/img/bail/mush.jpg',
    cust1: null, cust2: null, cust3: null, cust4: null, cust5: null
  };

  /* ---------- preload ---------- */
  ART.frames = ['idle', 'w1', 'w2', 'w3', 'hurt'];
  ART.images = {};
  ART.ready = false;

  ART.load = function (onProgress) {
    var jobs = [];
    Object.keys(ART.people).forEach(function (who) {
      ART.frames.forEach(function (fr, i) {
        jobs.push(['p:' + who + ':' + i, uri(ART.people[who](i))]);
      });
    });
    Object.keys(ART.props).forEach(function (k) {
      jobs.push(['prop:' + k, uri(ART.props[k])]);
    });
    var done = 0;
    return Promise.all(jobs.map(function (job) {
      return new Promise(function (res) {
        var im = new Image();
        im.onload = im.onerror = function () {
          done++;
          if (onProgress) onProgress(done / jobs.length);
          res();
        };
        im.src = job[1];
        ART.images[job[0]] = im;
      });
    })).then(function () {
      var names = ['card', 'shoulder', 'walmart', 'walmartin', 'strip', 'gas', 'jail', 'field',
        'hector', 'breakguy', 'cart', 'gnome', 'flamingo', 'iguana', 'hoa'];
      return Promise.all(names.map(function (n) {
        var src = '/img/bail/' + n + '.jpg';
        if (/^(hector|breakguy|cart|gnome|flamingo|iguana|hoa)$/.test(n)) src = '/img/bail/' + n + '.jpg';
        return new Promise(function (res) {
          var im = new Image();
          im.onload = im.onerror = function () { ART.images['img:' + n] = im; res(); };
          im.src = src;
        });
      }));
    }).then(function () {
      var pr = Object.keys(ART.portrait).filter(function (k) { return ART.portrait[k]; });
      return Promise.all(pr.map(function (k) {
        return new Promise(function (res) {
          var im = new Image();
          im.onload = im.onerror = function () { ART.images['portrait:' + k] = im; res(); };
          im.src = ART.portrait[k];
        });
      }));
    }).then(function () {
      ART.ready = true;
      return ART;
    });
  };
})();

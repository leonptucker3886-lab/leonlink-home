/* MUSHROOM & FRIENDS — original SVG art.
 * Mushroom is a tan-and-white pit bull: white blaze, white chest and paws,
 * pink nose, floppy ears, tongue out. Fern the fox, Pip the owl and Moss the
 * frog are the friends in the clearing. All art is drawn here, no images.
 */

export const DEFS = `<defs>
  <radialGradient id="ms-fur" cx=".42" cy=".34" r=".72"><stop offset="0" stop-color="#f3c08a"/><stop offset=".55" stop-color="#d39157"/><stop offset="1" stop-color="#8a4a22"/></radialGradient>
  <radialGradient id="ms-fur2" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#c98147"/><stop offset="1" stop-color="#7b3d1a"/></radialGradient>
  <linearGradient id="ms-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset="1" stop-color="#e8d3ae"/></linearGradient>
  <linearGradient id="ms-teal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9ffe6"/><stop offset=".5" stop-color="#43e2b8"/><stop offset="1" stop-color="#0f8a72"/></linearGradient>
  <radialGradient id="ms-glow" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#eafff6"/><stop offset=".45" stop-color="#7bf0cd"/><stop offset="1" stop-color="#0d6a5a"/></radialGradient>
  <linearGradient id="ms-lime" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6ffb0"/><stop offset="1" stop-color="#7cbb2e"/></linearGradient>
  <linearGradient id="ms-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#ffd166"/><stop offset="1" stop-color="#b9761d"/></linearGradient>
  <linearGradient id="ms-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5a2e"/><stop offset=".5" stop-color="#5a3618"/><stop offset="1" stop-color="#2e1a0b"/></linearGradient>
  <linearGradient id="ms-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a6a"/><stop offset=".5" stop-color="#d33a2c"/><stop offset="1" stop-color="#7a140d"/></linearGradient>
  <radialGradient id="ms-wildbg" cx=".5" cy=".45" r=".65"><stop offset="0" stop-color="#3a2a08"/><stop offset=".65" stop-color="#241604"/><stop offset="1" stop-color="#0d0802"/></radialGradient>
  <linearGradient id="ms-pink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb2c0"/><stop offset="1" stop-color="#e0647c"/></linearGradient>
  <radialGradient id="ms-berry" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff1d6"/><stop offset="1" stop-color="#d9a25c"/></radialGradient>
</defs>`;

const wild = `<circle cx="50" cy="50" r="45" fill="url(#ms-wildbg)" stroke="url(#ms-gold)" stroke-width="2.6"/>
  <circle cx="50" cy="50" r="39" fill="none" stroke="#ffd166" stroke-opacity=".45" stroke-width="1" stroke-dasharray="2 4"/>
  <g opacity=".9">
    <ellipse cx="16" cy="76" rx="10" ry="4" fill="#0a3a2e"/><path d="M16 72c0-7 1-11 3-13 2 4 2 8 2 13z" fill="url(#ms-teal)"/><ellipse cx="16" cy="71" rx="7" ry="3.4" fill="#d33a2c"/>
    <ellipse cx="84" cy="78" rx="9" ry="3.6" fill="#0a3a2e"/><path d="M84 74c0-6 1-9 3-11 2 3 2 6 2 11z" fill="url(#ms-teal)"/><ellipse cx="84" cy="73" rx="6.4" ry="3.2" fill="#d33a2c"/>
  </g>
  <path d="M25 46C13 38 15 24 30 30" fill="url(#ms-fur2)" stroke="#5a2c10" stroke-width="1.4"/>
  <path d="M75 46C87 38 85 24 70 30" fill="url(#ms-fur2)" stroke="#5a2c10" stroke-width="1.4"/>
  <ellipse cx="50" cy="55" rx="28" ry="26" fill="url(#ms-fur)" stroke="#5a2c10" stroke-width="1.4"/>
  <path d="M50 32c8 0 11 6 11 12 0 7-3 10-5 14l-3 12-3-12c-2-4-5-7-5-14 0-6 3-12 5-12z" fill="url(#ms-cream)"/>
  <ellipse cx="50" cy="66" rx="16" ry="13" fill="url(#ms-cream)"/>
  <path d="M32 40c4-4 9-4 11-1M68 40c-4-4-9-4-11-1" stroke="#8a4a22" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>
  <ellipse cx="39" cy="54" rx="4.2" ry="4.8" fill="#221208"/><ellipse cx="61" cy="54" rx="4.2" ry="4.8" fill="#221208"/>
  <circle cx="40.5" cy="52.5" r="1.5" fill="#fff"/><circle cx="62.5" cy="52.5" r="1.5" fill="#fff"/>
  <ellipse cx="50" cy="67" rx="5.2" ry="3.8" fill="#e88fa0"/>
  <ellipse cx="48.4" cy="66.4" rx="1.4" ry="1" fill="#ffd5dd"/>
  <path d="M50 71v2M50 73c-2 3-5 3-6 1M50 73c2 3 5 3 6 1" stroke="#5a2c10" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  <path d="M47 77c1-2 5-2 6 0 1 4-1 9-3 9s-4-5-3-9z" fill="url(#ms-pink)" stroke="#8a3a4a" stroke-width=".9"/>
  <path d="M36 84c8 5 20 5 28 0" stroke="url(#ms-gold)" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  <circle cx="50" cy="88" r="2.4" fill="#ffd166" stroke="#7a4a10" stroke-width=".7"/>`;

const lantern = `<g>
  <path d="M50 12c-9 0-14 7-14 13" stroke="#c79a52" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="50" cy="40" rx="31" ry="14" fill="url(#ms-teal)" stroke="#0d6a5a" stroke-width="1.6"/>
  <ellipse cx="50" cy="37" rx="27" ry="9" fill="#8ff2d6" opacity=".55"/>
  <g fill="#fff6dd" opacity=".9"><ellipse cx="34" cy="37" rx="4" ry="2.4" transform="rotate(-18 34 37)"/><ellipse cx="52" cy="32" rx="4.6" ry="2.6"/><ellipse cx="66" cy="39" rx="3.6" ry="2.2" transform="rotate(16 66 39)"/><ellipse cx="44" cy="43" rx="3.4" ry="2"/></g>
  <path d="M36 47c2 14 4 30 6 39h16c2-9 4-25 6-39" fill="url(#ms-glow)" stroke="#0d6a5a" stroke-width="1.4"/>
  <path d="M43 51v30M57 51v30" stroke="#0d6a5a" stroke-opacity=".35" stroke-width="1"/>
  <ellipse cx="50" cy="67" rx="7" ry="10" fill="#eafff6" opacity=".85"/>
  <path d="M50 58c4 6 4 11 0 14-4-3-4-8 0-14z" fill="#fff8d8"/>
  <g stroke="#ffd166" stroke-width="1.6" stroke-linecap="round" opacity=".85"><path d="M14 68h7M79 68h7M20 52l5 3M75 55l5-3M26 84l5-3M69 81l5 3"/></g>
  <circle cx="22" cy="73" r="1.6" fill="#ffd166"/><circle cx="78" cy="75" r="1.4" fill="#ffd166"/>
</g>`;

const fox = `<g>
  <path d="M18 44L12 14l24 12zM82 44l6-30-24 12z" fill="url(#ms-fur2)" stroke="#5a2c10" stroke-width="1.4"/>
  <path d="M21 40l-3-16 12 7zM79 40l3-16-12 7z" fill="#3a1a0c" opacity=".6"/>
  <path d="M50 24c-18 0-28 13-28 27 0 18 13 30 28 30s28-12 28-30c0-14-10-27-28-27z" fill="url(#ms-fur)" stroke="#6a3414" stroke-width="1.5"/>
  <path d="M50 40c8 0 13 5 13 11 0 8-6 11-8 15l-5 12-5-12c-2-4-8-7-8-15 0-6 5-11 13-11z" fill="url(#ms-cream)"/>
  <path d="M22 52c-.5 12 4 18 10 18 5 0 8-4 8-9 0-5-4-8-9-8-4 0-7-1-9-1zM78 52c.5 12-4 18-10 18-5 0-8-4-8-9 0-5 4-8 9-8 4 0 7-1 9-1z" fill="#f3c08a" opacity=".55"/>
  <ellipse cx="39" cy="59" rx="4.4" ry="5" fill="#1e1206"/><ellipse cx="61" cy="59" rx="4.4" ry="5" fill="#1e1206"/>
  <circle cx="40.6" cy="57.4" r="1.5" fill="#fff"/><circle cx="62.6" cy="57.4" r="1.5" fill="#fff"/>
  <ellipse cx="50" cy="77" rx="5.4" ry="3.8" fill="#2a1408"/>
  <ellipse cx="48.2" cy="76.2" rx="1.4" ry="1" fill="#6a4a3a"/>
  <path d="M50 81v2M50 83c-2 3-5 2-6 0M50 83c2 3 5 2 6 0" stroke="#4a2410" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M47 88c1-2 5-2 6 0 1 3-1 6-3 6s-4-3-3-6z" fill="#e0647c" opacity=".9"/>
</g>`;

const owl = `<g>
  <path d="M24 30l-8-14 18 6zM76 30l8-14-18 6z" fill="#8a6a42" stroke="#3a2612" stroke-width="1.3"/>
  <ellipse cx="50" cy="55" rx="32" ry="35" fill="#b08a5c" stroke="#3a2612" stroke-width="1.6"/>
  <path d="M20 55c0-14 9-24 18-26 2 6 2 11 1 15-7 3-13 6-19 11zM80 55c0-14-9-24-18-26-2 6-2 11-1 15 7 3 13 6 19 11z" fill="#8a6a42" opacity=".8"/>
  <path d="M32 84c6 7 12 10 18 10s12-3 18-10c-4-7-9-10-18-10s-14 3-18 10z" fill="#e6cfaa"/>
  <circle cx="39" cy="52" r="12" fill="#ffe9b8" stroke="#3a2612" stroke-width="1.3"/><circle cx="61" cy="52" r="12" fill="#ffe9b8" stroke="#3a2612" stroke-width="1.3"/>
  <circle cx="39" cy="52" r="6" fill="#221208"/><circle cx="61" cy="52" r="6" fill="#221208"/>
  <circle cx="41" cy="49.6" r="2" fill="#fff"/><circle cx="63" cy="49.6" r="2" fill="#fff"/>
  <path d="M50 58l-7 8h14z" fill="#e8933a" stroke="#5a2c10" stroke-width="1.2"/>
  <path d="M38 74c4-2 8-2 12 0M50 74c4-2 8-2 12 0" stroke="#8a6a42" stroke-width="1.4" fill="none" opacity=".7"/>
  <path d="M40 90c3 3 7 4 10 4s7-1 10-4" stroke="#8a6a42" stroke-width="1.4" fill="none"/>
</g>`;

const frog = `<g>
  <ellipse cx="50" cy="60" rx="32" ry="28" fill="url(#ms-lime)" stroke="#3a5a10" stroke-width="1.6"/>
  <circle cx="33" cy="38" r="12" fill="#b8e05a" stroke="#3a5a10" stroke-width="1.4"/><circle cx="67" cy="38" r="12" fill="#b8e05a" stroke="#3a5a10" stroke-width="1.4"/>
  <circle cx="33" cy="39" r="6.4" fill="#fff"/><circle cx="67" cy="39" r="6.4" fill="#fff"/>
  <circle cx="33" cy="40" r="3.4" fill="#1e2a08"/><circle cx="67" cy="40" r="3.4" fill="#1e2a08"/>
  <circle cx="34.2" cy="38.6" r="1.2" fill="#fff"/><circle cx="68.2" cy="38.6" r="1.2" fill="#fff"/>
  <path d="M26 62c8 7 40 7 48 0" stroke="#3a5a10" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M35 58c-2 3-1 6 1 7M65 58c2 3 1 6-1 7" stroke="#3a5a10" stroke-width="1.3" fill="none" opacity=".5"/>
  <ellipse cx="26" cy="66" rx="5" ry="3.4" fill="#e88fa0" opacity=".45"/><ellipse cx="74" cy="66" rx="5" ry="3.4" fill="#e88fa0" opacity=".45"/>
  <path d="M44 74c4 4 8 4 12 0" stroke="#3a5a10" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <ellipse cx="50" cy="83" rx="10" ry="4" fill="#9fd44a" opacity=".6"/>
</g>`;

const acorn = `<g>
  <path d="M50 12c0 6 0 10 2 14" stroke="#5a3a18" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M24 40c0-10 12-16 26-16s26 6 26 16c0 4-4 6-8 6H32c-4 0-8-2-8-6z" fill="url(#ms-wood)" stroke="#2e1a0b" stroke-width="1.4"/>
  <path d="M50 24v22M36 28l8 18M64 28l-8 18M26 34l16 10M74 34L58 44" stroke="#c79a52" stroke-width="1.2" opacity=".6"/>
  <path d="M30 46c0 18 8 34 20 38 12-4 20-20 20-38-8 4-32 4-40 0z" fill="url(#ms-berry)" stroke="#5a3a18" stroke-width="1.5"/>
  <path d="M44 52c-4 12-2 22 4 28" stroke="#b9772a" stroke-width="1.4" fill="none" opacity=".45"/>
  <path d="M60 52c4 10 2 20-3 26" stroke="#fff3c4" stroke-width="1.2" fill="none" opacity=".35"/>
  <path d="M75 20c8-3 15 2 14 9-7 2-13-1-14-9z" fill="#7cbb2e" stroke="#3a5a10" stroke-width="1.1"/>
</g>`;

const fern = `<g stroke-linecap="round">
  <path d="M50 92C48 62 50 34 56 12" stroke="#3f7a2a" stroke-width="3" fill="none"/>
  <g fill="url(#ms-lime)" stroke="#2f5a1a" stroke-width=".8">
    <path d="M52 78c-10-2-19-8-22-16 9 0 17 4 22 10z"/><path d="M53 66c-11-1-20-6-24-13 9-1 18 3 24 8z"/><path d="M54 54c-10-1-18-6-21-12 8-1 16 2 21 7z"/><path d="M55 42c-8-1-15-5-17-10 7-1 13 1 17 5z"/>
    <path d="M52 80c10-3 18-9 20-17-9 0-16 5-20 11z"/><path d="M53 68c10-2 18-7 21-14-9-1-17 3-22 9z"/><path d="M54 56c9-2 16-6 19-12-8-1-15 2-20 7z"/><path d="M56 44c8-2 13-5 15-10-7-1-12 1-16 5z"/>
  </g>
  <path d="M50 92c8 0 14-4 17-10-8-1-14 1-17 5z" fill="#7cbb2e" stroke="#2f5a1a" stroke-width=".8"/>
  <path d="M50 92c-8 0-14-4-17-10 8-1 14 1 17 5z" fill="#7cbb2e" stroke="#2f5a1a" stroke-width=".8"/>
</g>`;

const fly = `<g>
  <ellipse cx="36" cy="38" rx="17" ry="10" fill="#bdf6ff" opacity=".45" stroke="#7ff0e0" stroke-width="1" transform="rotate(-24 36 38)"/>
  <ellipse cx="64" cy="38" rx="17" ry="10" fill="#bdf6ff" opacity=".45" stroke="#7ff0e0" stroke-width="1" transform="rotate(24 64 38)"/>
  <ellipse cx="50" cy="54" rx="12" ry="17" fill="#2a2418" stroke="#0d0a04" stroke-width="1.3"/>
  <circle cx="50" cy="38" r="9" fill="#3a3220" stroke="#0d0a04" stroke-width="1.2"/>
  <circle cx="46.4" cy="36" r="2" fill="#ffe9a8"/><circle cx="53.6" cy="36" r="2" fill="#ffe9a8"/>
  <path d="M43 31c-2-5-6-7-9-6M57 31c2-5 6-7 9-6" stroke="#3a3220" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="50" cy="72" rx="9" ry="10" fill="#ffe9a8"/>
  <ellipse cx="50" cy="72" rx="5" ry="6" fill="#fffbe0"/>
  <path d="M50 82v8M46 90h8" stroke="#ffd166" stroke-width="1.2" stroke-linecap="round"/>
  <g fill="#ffd166" opacity=".8"><circle cx="24" cy="66" r="1.6"/><circle cx="78" cy="62" r="1.4"/><circle cx="30" cy="80" r="1.2"/><circle cx="72" cy="82" r="1.6"/></g>
</g>`;

function card(ch, color) {
  return `<rect x="10" y="10" width="80" height="80" rx="14" fill="url(#ms-wood)" stroke="${color}" stroke-width="2.4"/>
  <rect x="15" y="15" width="70" height="70" rx="10" fill="none" stroke="${color}" stroke-opacity=".35" stroke-width="1"/>
  <text x="50" y="70" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="46" fill="url(#ms-gold)" stroke="#3a2208" stroke-width="2.5" paint-order="stroke">${ch}</text>
  <path d="M22 22c3-3 7-4 10-2" stroke="${color}" stroke-width="1.6" fill="none" opacity=".7"/>`;
}

export const SYMBOLS = {
  goodboy: wild,
  lantern: lantern,
  fox, owl, frog, acorn, fern, fly,
  A: card('A', '#ffd166'),
  K: card('K', '#7bf0cd'),
  Q: card('Q', '#e6ffb0'),
  J: card('J', '#ffb08a'),
};

const ART_KEY = { W: 'goodboy', S: 'lantern' };
export const icon = (k, cls = '') => `<svg class="msym ${cls}" viewBox="0 0 100 100" aria-hidden="true"><use href="#ms-${ART_KEY[k] || k}"/></svg>`;

/* ---------- Mushroom, the good boy ---------- */
export const DOG = `<svg class="ms-dog" viewBox="0 0 180 200" aria-hidden="true">
  <g class="ms-tail">
    <path d="M128 158c22 4 35-6 36-22 1-9-4-15-10-15-5 0-8 5-6 10 2 6 8 7 12 4" fill="none" stroke="url(#ms-fur)" stroke-width="12" stroke-linecap="round"/>
    <path d="M128 158c22 4 35-6 36-22" fill="none" stroke="#f0b57a" stroke-width="5" stroke-linecap="round" opacity=".35"/>
  </g>
  <g class="ms-body">
    <path d="M55 114c-16 14-20 48-8 62 7 8 18 10 29 10h24c14 0 24-6 28-17 7-20 1-44-13-55-14-11-46-11-60 0z" fill="url(#ms-fur)" stroke="#5a2c10" stroke-width="2"/>
    <path d="M76 120c-10 10-12 34-5 48 4 8 9 12 15 12h8c7 0 12-5 15-13 5-15 2-37-8-47-8-7-18-7-25 0z" fill="url(#ms-cream)"/>
    <path d="M70 158c-4 6-4 19 2 26 4 5 10 6 14 0 4-7 2-19-2-26z" fill="url(#ms-cream)" stroke="#b58a5a" stroke-width="1.4"/>
    <path d="M94 158c-4 6-4 19 2 26 4 5 10 6 14 0 4-7 2-19-2-26z" fill="url(#ms-cream)" stroke="#b58a5a" stroke-width="1.4"/>
    <ellipse cx="75" cy="185" rx="11" ry="6" fill="#fffaf0" stroke="#b58a5a" stroke-width="1.2"/>
    <ellipse cx="101" cy="185" rx="11" ry="6" fill="#fffaf0" stroke="#b58a5a" stroke-width="1.2"/>
    <path d="M79 183v2M87 183v2M97 183v2M105 183v2" stroke="#c9a87a" stroke-width="1" opacity=".8"/>
    <path d="M112 168c8 2 14-3 16-11" stroke="#8a4a22" stroke-width="2" fill="none" opacity=".35" stroke-linecap="round"/>
  </g>
  <g class="ms-head">
    <path class="ms-ear ms-ear-l" d="M62 52C48 34 30 38 30 54c0 14 10 24 24 27z" fill="url(#ms-fur2)" stroke="#4a220c" stroke-width="2"/>
    <path class="ms-ear ms-ear-r" d="M118 52c14-18 32-14 32 2 0 14-10 24-24 27z" fill="url(#ms-fur2)" stroke="#4a220c" stroke-width="2"/>
    <path d="M55 56c-8-2-14 4-13 13 1 10 8 15 15 14z" fill="#3a1a0c" opacity=".35"/>
    <path d="M125 56c8-2 14 4 13 13-1 10-8 15-15 14z" fill="#3a1a0c" opacity=".35"/>
    <ellipse cx="90" cy="80" rx="41" ry="37" fill="url(#ms-fur)" stroke="#5a2c10" stroke-width="2"/>
    <path d="M90 44c7 0 12 5 12 12 0 8-4 13-6 18l-6 18-6-18c-2-5-6-10-6-18 0-7 5-12 12-12z" fill="url(#ms-cream)"/>
    <ellipse cx="90" cy="99" rx="24" ry="19" fill="url(#ms-cream)"/>
    <path d="M62 58c5-5 11-5 13-1M118 58c-5-5-11-5-13-1" stroke="#8a4a22" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".65"/>
    <ellipse class="ms-eye-l" cx="74" cy="78" rx="6.2" ry="7" fill="#1e1206"/>
    <ellipse class="ms-eye-r" cx="106" cy="78" rx="6.2" ry="7" fill="#1e1206"/>
    <circle cx="76" cy="75.8" r="2.2" fill="#fff"/><circle cx="108" cy="75.8" r="2.2" fill="#fff"/>
    <circle cx="72.4" cy="80.6" r="1" fill="#fff" opacity=".7"/><circle cx="104.4" cy="80.6" r="1" fill="#fff" opacity=".7"/>
    <ellipse cx="90" cy="99" rx="7.4" ry="5.4" fill="#e88fa0" stroke="#a85a6a" stroke-width="1"/>
    <ellipse cx="87.8" cy="98" rx="2" ry="1.4" fill="#ffd5dd"/>
    <path d="M90 105v3M90 108c-3 4-8 3-9 0M90 108c3 4 8 3 9 0" stroke="#5a2c10" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path class="ms-tongue" d="M85 112c1-3 9-3 10 0 2 6-1 15-5 15s-7-9-5-15z" fill="url(#ms-pink)" stroke="#8a3a4a" stroke-width="1.2"/>
    <path d="M88 116v7" stroke="#c9506a" stroke-width="1" opacity=".7"/>
    <path d="M60 108c14 8 46 8 60 0" stroke="url(#ms-teal)" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M60 108c14 8 46 8 60 0" stroke="#0d6a5a" stroke-width="1.2" fill="none" opacity=".4"/>
    <circle cx="90" cy="112" r="4.6" fill="url(#ms-gold)" stroke="#7a4a10" stroke-width="1.2"/>
    <path d="M88 112h4M90 110v4" stroke="#5a3208" stroke-width="1" stroke-linecap="round"/>
  </g>
</svg>`;

export const FRIENDS = {
  fox: `<svg viewBox="0 0 100 100" aria-hidden="true">${fox}</svg>`,
  owl: `<svg viewBox="0 0 100 100" aria-hidden="true">${owl}</svg>`,
  frog: `<svg viewBox="0 0 100 100" aria-hidden="true">${frog}</svg>`,
};

export const MOON = `<svg class="ms-moon" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="34" fill="#fff6dc" opacity=".95"/><circle cx="62" cy="42" r="7" fill="#e8dcc0" opacity=".5"/><circle cx="42" cy="60" r="5" fill="#e8dcc0" opacity=".45"/><circle cx="55" cy="66" r="3" fill="#e8dcc0" opacity=".5"/></svg>`;

export const CAP = `<svg class="ms-cap" viewBox="0 0 300 90" aria-hidden="true">
  <ellipse cx="150" cy="52" rx="142" ry="28" fill="#2a1408" opacity=".55"/>
  <path d="M10 54C18 20 78 6 150 6s132 14 140 48c-40 18-240 18-280 0z" fill="url(#ms-red)" stroke="#5a140d" stroke-width="2"/>
  <path d="M40 40C60 22 100 15 150 15c50 0 90 7 110 25-30-8-70-12-110-12s-80 4-110 12z" fill="#ffb59e" opacity=".35"/>
  <g fill="#fff6e6" opacity=".92">
    <ellipse cx="70" cy="32" rx="13" ry="8" transform="rotate(-18 70 32)"/><ellipse cx="120" cy="20" rx="10" ry="6" transform="rotate(-8 120 20)"/>
    <ellipse cx="176" cy="22" rx="12" ry="7" transform="rotate(6 176 22)"/><ellipse cx="228" cy="34" rx="11" ry="7" transform="rotate(16 228 34)"/>
    <ellipse cx="150" cy="40" rx="8" ry="5"/><ellipse cx="96" cy="44" rx="7" ry="4.4"/><ellipse cx="205" cy="44" rx="7" ry="4.4"/>
  </g>
  <path d="M30 58c46 16 194 16 240 0-6 10-20 14-38 16H68c-18-2-32-6-38-16z" fill="#f3e2bd" stroke="#8a6a42" stroke-width="1.2"/>
  <path d="M40 64c38 7 182 7 220 0M50 70c34 4 166 4 200 0" stroke="#c9a87a" stroke-width="1.2" opacity=".7"/>
</svg>`;

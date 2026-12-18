/* LeonLink Avatar: layered SVG builder. Not necessarily human.
   Free basics; premium parts unlock with Glow (server delta via LLGlow,
   signed-in only). Config + owned parts save on this device in
   ll_profile_v1 (shared with LLCollection); cross-device sync not built. */
(function(){
'use strict';
if(window.LLAvatar)return;
var KEY='ll_profile_v1';
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return{}}}
function saveAll(p){try{localStorage.setItem(KEY,JSON.stringify(p))}catch(e){}}
/* option: [id,label,cost] cost 0 = free */
var OPTS={
 species:[['dog','Pit Bull',0],['human','Human',0],['rabbit','Rabbit',0],['robot','Robot',0],['cat','Cat',0],['lantern','Lantern',1000],['mushroom','Mushroom',1000],['owl','Owl',2500]],
 face:[['round','Round',0],['oval','Oval',0],['square','Square',0],['long','Long',0],['wide','Wide',1000]],
 eyes:[['bright','Bright',0],['sleepy','Sleepy',0],['wink','Wink',0],['star','Starry',1000],['heart','Hearts',2500],['visor','Visor',2500],['glow','Glow Eyes',5000]],
 ears:[['natural','Natural',0],['floppy','Floppy',0],['pointy','Pointy',0],['long','Long Ears',0],['horns','Horns',2500],['antenna','Antenna',1000],['none','None',0]],
 nose:[['natural','Natural',0],['button','Button',0],['snout','Snout',0],['beak','Beak',1000],['none','None',0]],
 mouth:[['grin','Grin',0],['smile','Smile',0],['smirk','Smirk',0],['fangs','Fangs',1000],['open','Open',0],['flat','Flat',0],['gold','Gold Tooth',2500]],
 hat:[['none','No Hat',0],['bandana','Bandana',0],['cap','Backwards Cap',0],['mohawk','Mohawk',1000],['crown','Crown',10000],['halo','Halo',5000],['general','General Stars',5000],['bunny','Bunny Ears',2500]],
 outfit:[['tee','Tee',0],['flannel','Flannel',0],['hoodie','Hoodie',1000],['overalls','Overalls',1000],['suit','Suit',2500],['armor','Armor',5000],['cape','Cape',5000]],
 accessory:[['none','None',0],['chain','Gold Chain',2500],['glasses','Glasses',1000],['shades','Shades',2500],['earring','Earring',1000],['scarf','Scarf',1000],['mask','Bunny Mask',10000]],
 pattern:[['plain','Plain',0],['spots','Spots',0],['stripes','Stripes',1000],['blaze','Blaze',0],['stars','Stars',2500],['circuit','Circuits',2500]],
 background:[['night','Night Square',0],['porch','Porch Light',0],['pond','Pond',1000],['casino','Afterglow',2500],['woods','Woods',1000],['gold','Gold Room',5000]],
 frame:[['plain','Plain',0],['gold','Gold',2500],['neon','Neon',2500],['wood','Trailer Wood',1000],['mask','Mask Frame',5000]]
};
var LABELS={species:'Species',face:'Face Shape',eyes:'Eyes',ears:'Ears & Horns',nose:'Nose / Muzzle',mouth:'Mouth',hat:'Hair / Hat',outfit:'Outfit',accessory:'Accessory',pattern:'Pattern',background:'Background',frame:'Frame'};
var COLORS=['#c98a5a','#8a5a3b','#f0d0b0','#e8e0d0','#9aa3b2','#5a6b7a','#b5533c','#d9a441','#7a9a5a','#4a7a8a','#8a4a7a','#2a2a35','#f4f4f4','#ffd88a'];
var DEFAULT={species:'dog',face:'round',eyes:'bright',ears:'floppy',nose:'snout',mouth:'grin',hat:'bandana',outfit:'tee',accessory:'none',pattern:'blaze',background:'night',frame:'plain',main:'#c98a5a',accent:'#b5533c',cloth:'#4a7a8a',bgc:'#1c2438',name:'',title:'Park Regular'};
function profile(){var p=load();if(!p.avatar)p.avatar=Object.assign({},DEFAULT);if(!p.avatarOwned)p.avatarOwned={};return p}
function cfg(){return Object.assign({},DEFAULT,profile().avatar)}
function owned(cat,id){var o=OPTS[cat].filter(function(x){return x[0]===id})[0];if(!o||!o[2])return true;return!!profile().avatarOwned[cat+':'+id]}
function costOf(cat,id){var o=OPTS[cat].filter(function(x){return x[0]===id})[0];return o?o[2]:0}
function setCfg(patch){var p=profile();Object.assign(p.avatar,patch);saveAll(p);return p.avatar}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function shade(hex,f){var n=parseInt(hex.slice(1),16),r=Math.min(255,Math.max(0,Math.round(((n>>16)&255)*f))),g=Math.min(255,Math.max(0,Math.round(((n>>8)&255)*f))),b=Math.min(255,Math.max(0,Math.round((n&255)*f)));return'rgb('+r+','+g+','+b+')'}
/* ---------- layered SVG: hand-painted portrait, highest quality ----------
   Per-species anatomy (not one ellipse recolored), layered watercolor
   shading, rim light, fur/feather/metal/glass detail, scene depth.
   Same options, prices and saves as before; only the art changed. */
var paintUid=0;
function render(c){
 c=Object.assign({},DEFAULT,c||cfg());
 var M=c.main,A=c.accent,CL=c.cloth,BG=c.bgc;
 var dark=shade(M,.66),darker=shade(M,.48),light=shade(M,1.2),pale=shade(M,1.42);
 var aDark=shade(A,.62),aLight=shade(A,1.3),cDark=shade(CL,.55),cLight=shade(CL,1.28);
 var uid='avp'+(++paintUid);
 var fs={round:[1,1],oval:[.92,1.08],square:[1.03,.95],long:[.87,1.15],wide:[1.13,.91]}[c.face]||[1,1];
 var fy=c.species==='mushroom'?20:c.species==='lantern'?6:c.species==='owl'?-2:0;
 var ey=86+fy,ex=c.species==='owl'?29:27;
 function E(x,y,rx,ry,f,o){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'"'+(o?' opacity="'+o+'"':'')+'/>'}
 function C(x,y,r,f,o){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"'+(o?' opacity="'+o+'"':'')+'/>'}
 function P(d,f,o){return '<path d="'+d+'" fill="'+f+'"'+(o?' opacity="'+o+'"':'')+'/>'}
 function S(d,col,w,o){return '<path d="'+d+'" stroke="'+col+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"'+(o?' opacity="'+o+'"':'')+'/>'}
 var defs='<defs>'
 +'<radialGradient id="'+uid+'m" cx="36%" cy="26%" r="92%"><stop offset="0%" stop-color="'+pale+'"/><stop offset="42%" stop-color="'+light+'"/><stop offset="74%" stop-color="'+M+'"/><stop offset="100%" stop-color="'+dark+'"/></radialGradient>'
 +'<radialGradient id="'+uid+'a" cx="36%" cy="26%" r="92%"><stop offset="0%" stop-color="'+aLight+'"/><stop offset="58%" stop-color="'+A+'"/><stop offset="100%" stop-color="'+aDark+'"/></radialGradient>'
 +'<linearGradient id="'+uid+'c" x1="0" y1="0" x2=".7" y2="1"><stop offset="0%" stop-color="'+cLight+'"/><stop offset="48%" stop-color="'+CL+'"/><stop offset="100%" stop-color="'+cDark+'"/></linearGradient>'
 +'<linearGradient id="'+uid+'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="'+shade(BG,1.65)+'"/><stop offset="52%" stop-color="'+BG+'"/><stop offset="100%" stop-color="'+shade(BG,.48)+'"/></linearGradient>'
 +'<radialGradient id="'+uid+'v" cx="50%" cy="40%" r="80%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#120b05" stop-opacity=".42"/></radialGradient>'
 +'<radialGradient id="'+uid+'g" cx="50%" cy="44%" r="56%"><stop offset="0%" stop-color="#ffe9a8" stop-opacity=".5"/><stop offset="100%" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>'
 +'<radialGradient id="'+uid+'eye" cx="38%" cy="30%" r="80%"><stop offset="0%" stop-color="#7a4a2c"/><stop offset="55%" stop-color="#3a2113"/><stop offset="100%" stop-color="#140b06"/></radialGradient>'
 +'<linearGradient id="'+uid+'gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffeeb0"/><stop offset="45%" stop-color="#ffd84d"/><stop offset="100%" stop-color="#b97e14"/></linearGradient>'
 +'<linearGradient id="'+uid+'glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff6d8"/><stop offset="45%" stop-color="#ffd88a"/><stop offset="100%" stop-color="#d98a2c"/></linearGradient>'
 +'<linearGradient id="'+uid+'metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="'+shade(M,1.45)+'"/><stop offset="38%" stop-color="'+M+'"/><stop offset="72%" stop-color="'+dark+'"/><stop offset="100%" stop-color="'+shade(M,1.15)+'"/></linearGradient>'
 +'<filter id="'+uid+'w" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency="0.045 0.07" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.1"/></filter>'
 +'<filter id="'+uid+'s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4.2"/></filter>'
 +'<filter id="'+uid+'s2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>'
 +'<filter id="'+uid+'p"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 0.98  0 0 0 0 0.93  0 0 0 0 0.82  0.5 0.5 0.5 0 -0.66"/></filter>'
 +'<clipPath id="'+uid+'clip"><rect width="200" height="200" rx="26"/></clipPath>'
 +'</defs>';

 /* ===== background scenes with depth ===== */
 var bg='<rect width="200" height="200" fill="url(#'+uid+'b)"/>';
 var stars='';var sd=31;
 for(var i=0;i<26;i++){sd=(sd*37+13)%997;var sx=4+sd%192;sd=(sd*41+7)%991;var sy=4+sd%110;stars+=C(sx,sy,.7+(i%3)*.5,'#fff6da',.35+(i%4)*.14)}
 if(c.background==='night'){
  bg+=stars+C(166,32,17,'#f7ead0')+C(160,27,15,shade(BG,1.25),.55)
   +P('M0 200 L0 158 Q34 138 68 154 Q104 170 138 152 Q172 136 200 150 L200 200Z',shade(BG,.42),.85)
   +P('M0 200 L0 178 Q52 162 104 176 Q156 188 200 174 L200 200Z','#0d1220',.9)
   +'<rect x="16" y="146" width="4" height="26" fill="#0d1220"/><circle cx="18" cy="143" r="4.6" fill="#ffd88a" opacity=".9"/><circle cx="18" cy="143" r="10" fill="#ffd88a" opacity=".18"/>'
   +'<rect x="180" y="142" width="4" height="30" fill="#0d1220"/><circle cx="182" cy="139" r="4.2" fill="#ffd88a" opacity=".85"/><circle cx="182" cy="139" r="9" fill="#ffd88a" opacity=".16"/>';
 }else if(c.background==='porch'){
  bg+='<rect x="0" y="0" width="200" height="26" fill="'+shade(BG,.5)+'"/>'
   +[14,58,102,146,186].map(function(x){return '<rect x="'+x+'" y="24" width="7" height="118" fill="'+shade(BG,.62)+'" opacity=".8"/>'}).join('')
   +C(100,40,13,'#ffe9a8')+C(100,40,34,'#ffd88a',.22)+'<rect x="96" y="24" width="8" height="6" fill="#241a10"/>'
   +P('M0 200 L0 168 L200 168 L200 200Z','#3a2a1a')+'<path d="M0 178 H200 M0 190 H200 M34 168 L26 200 M84 168 L80 200 M132 168 L136 200 M176 168 L186 200" stroke="#241708" stroke-width="3" opacity=".65"/>'
   +stars;
 }else if(c.background==='pond'){
  bg+=stars+C(34,30,12,'#f7ead0')+C(29,26,10,shade(BG,1.25),.5)
   +P('M0 200 L0 150 Q60 136 118 148 Q168 158 200 146 L200 200Z',shade(BG,.5),.8)
   +E(100,186,104,26,'#1e4a5c')+E(100,182,88,19,'#2a6378',.85)
   +'<path d="M18 182 q16-6 32 0 M128 190 q18-6 36 0 M58 194 q14-5 28 0" stroke="#bfe3ea" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/>'
   +E(26,174,13,5,'#3f7a52')+E(174,178,16,6,'#3f7a52')+C(174,172,5,'#e8a7bd')+C(26,169,4,'#e8a7bd')
   +'<path d="M8 200 q2-34-4-52 M16 200 q0-28 6-44 M192 200 q-2-36 4-54 M184 200 q0-26-6-42" stroke="#2c5a3c" stroke-width="4" fill="none" stroke-linecap="round"/>';
 }else if(c.background==='casino'){
  bg+=P('M0 200 L0 164 Q100 148 200 164 L200 200Z','#12071e')
   +[26,58,142,174].map(function(x,i){return '<circle cx="'+x+'" cy="'+(36+i%2*26)+'" r="11" fill="none" stroke="'+(i%2?'#22f0ff':'#ff3dc8')+'" stroke-width="3" opacity=".85"/><circle cx="'+x+'" cy="'+(36+i%2*26)+'" r="18" fill="'+(i%2?'#22f0ff':'#ff3dc8')+'" opacity=".12"/>'}).join('')
   +'<path d="M8 96 q24-14 44-4 M148 92 q22-10 44 4" stroke="#ffd84d" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>'
   +stars+'<path d="M20 186 h160" stroke="#ff3dc8" stroke-width="2" opacity=".5"/><path d="M34 194 h132" stroke="#22f0ff" stroke-width="2" opacity=".4"/>';
 }else if(c.background==='woods'){
  bg+=stars+C(100,26,11,'#f7ead0',.9)
   +[[2,64,34],[30,44,30],[148,40,32],[176,60,34]].map(function(t){return P('M'+t[0]+' 200 L'+(t[0]+t[2]/2)+' '+t[1]+' L'+(t[0]+t[2])+' 200Z','#16281c',.92)}).join('')
   +[[16,96,26],[158,92,28]].map(function(t){return P('M'+t[0]+' 200 L'+(t[0]+t[2]/2)+' '+t[1]+' L'+(t[0]+t[2])+' 200Z','#1e3626')}).join('')
   +P('M0 200 L0 180 Q100 166 200 180 L200 200Z','#101f14')
   +[24,52,148,176].map(function(x){return C(x,150+(x%40),2.2,'#ffe9a8',.8)+C(x,150+(x%40),6,'#ffe9a8',.16)}).join('');
 }else{ /* gold room */
  bg+='<circle cx="100" cy="96" r="90" fill="none" stroke="#e8a33d" stroke-width="2" opacity=".5"/><circle cx="100" cy="96" r="74" fill="none" stroke="#ffd88a" stroke-width="1.4" opacity=".42"/><circle cx="100" cy="96" r="58" fill="none" stroke="#e8a33d" stroke-width="1" opacity=".3"/>'
   +[0,45,90,135,180,225,270,315].map(function(a){var r=a*Math.PI/180;return C(100+82*Math.cos(r),96+82*Math.sin(r),3.4,'#ffd84d',.8)}).join('')
   +P('M0 200 L0 176 Q100 162 200 176 L200 200Z',shade(BG,.45),.9)+stars;
 }
 bg+=E(100,94,86,78,'url(#'+uid+'g)');

 /* ===== torso / outfit ===== */
 var neck='';
 if(c.species==='robot')neck='<rect x="86" y="132" width="28" height="26" rx="5" fill="'+dark+'"/><path d="M88 140 h24 M88 148 h24" stroke="'+darker+'" stroke-width="3"/>';
 else if(c.species==='lantern')neck='<path d="M78 140 h44 l6 18 h-56Z" fill="#23232e"/><rect x="70" y="154" width="60" height="8" rx="4" fill="#17171f"/>';
 else if(c.species==='mushroom')neck=P('M82 128 Q100 138 118 128 L122 158 Q100 166 78 158Z',light);
 else neck=P('M84 126 Q100 136 116 126 L118 156 Q100 164 82 156Z',dark)+E(100,140,17,9,'#000',.22);
 var torso=P('M30 200 Q34 164 62 152 Q82 144 100 144 Q118 144 138 152 Q166 164 170 200Z','url(#'+uid+'c)');
 var outfit='';
 var folds=S('M52 168 q6 16 4 32 M148 168 q-6 16-4 32',cDark,3,.28)
  +S('M58 164 q8 14 7 30 M142 164 q-8 14-7 30','#ffffff',2.4,.16);
 if(c.outfit==='tee'){
  outfit=P('M78 146 Q100 162 122 146 L116 140 Q100 152 84 140Z',cDark)
   +'<rect x="90" y="166" width="20" height="26" rx="6" fill="'+aDark+'"/><rect x="94" y="170" width="12" height="18" rx="4" fill="#ffd88a"/>'+P('M100 174 Q105 180 102 186 Q100 188 98 186 Q95 180 100 174Z','#ff9a2c')+S('M94 166 q6-7 12 0',aDark,3)
   +S('M44 162 q14 8 26 6 M156 162 q-14 8-26 6',cDark,3.4,.55);
 }else if(c.outfit==='flannel'){
  outfit='<path d="M58 150 L64 200 M86 146 L88 200 M114 146 L112 200 M142 150 L136 200 M36 172 H164 M40 188 H160" stroke="'+cDark+'" stroke-width="7" opacity=".5"/>'
   +'<path d="M72 148 L76 200 M128 148 L124 200 M36 180 H164" stroke="'+A+'" stroke-width="2.6" opacity=".55"/>'
   +P('M82 144 L100 166 L118 144 L108 140 L100 152 L92 140Z',cDark)
   +[172,184,196].map(function(y){return C(100,y,2.6,'#f0e2c8')}).join('')
   +'<rect x="56" y="176" width="24" height="18" rx="3" fill="'+cDark+'" opacity=".55"/><path d="M56 182 h24" stroke="'+cLight+'" stroke-width="2" opacity=".6"/>';
 }else if(c.outfit==='hoodie'){
  outfit=P('M70 148 Q100 172 130 148 L124 134 Q100 154 76 134Z',cDark)
   +S('M88 154 q-3 12 1 20 M112 154 q3 12-1 20','#f0e2c8',3.4,.9)+C(89,177,3,'#f0e2c8')+C(111,177,3,'#f0e2c8')
   +P('M72 200 L80 178 H120 L128 200Z',cDark)+S('M80 178 L72 200 M120 178 L128 200',shade(CL,.4),3,.7);
 }else if(c.outfit==='overalls'){
  outfit=P('M66 200 L70 164 H130 L134 200Z',shade(CL,.82))
   +'<rect x="68" y="142" width="15" height="30" rx="4" fill="'+shade(CL,.82)+'"/><rect x="117" y="142" width="15" height="30" rx="4" fill="'+shade(CL,.82)+'"/>'
   +S('M71 146 v22 M129 146 v22','#ffd88a',2,.75)
   +C(75,170,4.4,'url(#'+uid+'gold)')+C(125,170,4.4,'url(#'+uid+'gold)')
   +'<rect x="86" y="178" width="28" height="20" rx="4" fill="'+cDark+'" opacity=".6"/>'+S('M86 184 h28','#ffd88a',1.8,.7)
   +P('M84 146 Q100 158 116 146 L112 140 Q100 150 88 140Z',A);
 }else if(c.outfit==='suit'){
  outfit=P('M80 144 L100 186 L120 144 L108 140 L100 154 L92 140Z','#f4efe4')
   +P('M80 144 L96 200 H76 Q66 168 80 144Z',cDark)+P('M120 144 L104 200 H124 Q134 168 120 144Z',cDark)
   +P('M96 152 h8 l-2 34 h-4Z','url(#'+uid+'a)')+P('M94 146 h12 l-3 9 h-6Z',aDark)
   +'<rect x="128" y="172" width="15" height="9" rx="2" fill="#f4efe4" transform="rotate(-8 135 176)"/>'+C(100,194,3,'#1c1410',.7);
 }else if(c.outfit==='armor'){
  outfit=P('M46 200 Q50 162 76 150 Q100 143 124 150 Q150 162 154 200Z','url(#'+uid+'metal)')
   +P('M62 158 Q82 150 100 150 L100 200 H58 Q56 176 62 158Z','#ffffff',.14)
   +S('M100 150 V200 M54 176 Q100 166 146 176 M60 190 Q100 182 140 190',darker,3.4,.65)
   +C(100,166,11,'url(#'+uid+'gold)')+C(100,166,6,A)+C(64,160,4,'#e8eef4')+C(136,160,4,'#e8eef4')
   +P('M38 168 Q46 150 64 146 L66 164 Q50 168 42 180Z',dark)+P('M162 168 Q154 150 136 146 L134 164 Q150 168 158 180Z',dark);
 }else if(c.outfit==='cape'){
  outfit=P('M80 146 Q100 160 120 146 L114 140 Q100 150 86 140Z','url(#'+uid+'gold)')
   +C(100,156,7,'url(#'+uid+'gold)')+C(100,156,3.6,A)
   +S('M70 160 q-8 20-6 40 M130 160 q8 20 6 40',cDark,3.4,.5);
 }
 var capeBack=c.outfit==='cape'?P('M40 200 Q38 138 72 124 Q100 114 128 124 Q162 138 160 200Z',shade(CL,.42))+S('M56 140 q-6 30-4 60 M144 140 q6 30 4 60',shade(CL,.3),4,.7):'';

 /* ===== ears (behind head) ===== */
 function earPair(kind){
  var L='',R='';
  if(kind==='floppy'){
   L=P('M52 52 Q26 58 28 96 Q30 128 48 136 Q62 128 60 92 Q58 62 52 52Z','url(#'+uid+'m)')+P('M46 66 Q36 84 40 112 Q44 126 50 122 Q54 96 46 66Z',dark,.55)+S('M40 76 q-4 24 2 44',darker,3,.4);
   R=P('M148 52 Q174 58 172 96 Q170 128 152 136 Q138 128 140 92 Q142 62 148 52Z','url(#'+uid+'m)')+P('M154 66 Q164 84 160 112 Q156 126 150 122 Q146 96 154 66Z',dark,.55)+S('M160 76 q4 24-2 44',darker,3,.4);
  }else if(kind==='pointy'){
   L=P('M58 62 L38 8 Q40 2 48 8 L84 40 Q66 58 58 62Z','url(#'+uid+'m)')+P('M56 52 L46 20 L72 40 Q62 50 56 52Z',A,.5)+S('M50 44 L44 22',darker,2.6,.45);
   R=P('M142 62 L162 8 Q160 2 152 8 L116 40 Q134 58 142 62Z','url(#'+uid+'m)')+P('M144 52 L154 20 L128 40 Q138 50 144 52Z',A,.5)+S('M150 44 L156 22',darker,2.6,.45);
  }else if(kind==='long'){
   L=P('M72 44 Q54 2 68 0 Q84 4 84 40 Q78 50 72 44Z','url(#'+uid+'m)')+P('M72 34 Q64 10 70 6 Q78 10 78 34 Q75 40 72 34Z',A,.55);
   R=P('M128 44 Q146 2 132 0 Q116 4 116 40 Q122 50 128 44Z','url(#'+uid+'m)')+P('M128 34 Q136 10 130 6 Q122 10 122 34 Q125 40 128 34Z',A,.55);
  }else if(kind==='horns'){
   L=P('M60 48 Q24 46 22 18 Q36 34 52 32 Q46 24 50 12 Q62 26 68 42Z','#e9dec6')+S('M34 34 q10 4 20 2 M40 20 q8 6 16 6','#b8a67e',3,.8);
   R=P('M140 48 Q176 46 178 18 Q164 34 148 32 Q154 24 150 12 Q138 26 132 42Z','#e9dec6')+S('M166 34 q-10 4-20 2 M160 20 q-8 6-16 6','#b8a67e',3,.8);
  }else if(kind==='antenna'){
   return S('M100 36 Q96 18 84 12',dark,5)+S('M100 36 Q104 18 116 12',dark,5)
    +C(82,12,8,'url(#'+uid+'gold)')+C(118,12,8,'url(#'+uid+'gold)')+C(82,12,14,'#ffd88a',.18)+C(118,12,14,'#ffd88a',.18);
  }else if(kind==='natural'){
   if(c.species==='cat'||c.species==='owl')return earPair('pointy');
   if(c.species==='rabbit')return earPair('long');
   if(c.species==='dog')return earPair('floppy');
   if(c.species==='human')return E(48,92,7.5,13,'url(#'+uid+'m)')+E(152,92,7.5,13,'url(#'+uid+'m)')+S('M46 86 q5 6 1 13 M154 86 q-5 6-1 13',dark,2.6,.6);
   if(c.species==='robot')return '<rect x="30" y="76" width="16" height="34" rx="7" fill="'+dark+'"/><rect x="154" y="76" width="16" height="34" rx="7" fill="'+dark+'"/>'+C(38,93,5,'#22f0ff',.9)+C(162,93,5,'#22f0ff',.9);
   if(c.species==='lantern')return S('M46 74 q-16 18 0 38 M154 74 q16 18 0 38','#23232e',7);
   return '';
  }
  return L+R;
 }
 var ears=c.ears==='none'?'':earPair(c.ears);

 /* ===== head shapes per species ===== */
 var headPath={
  dog:'M100 30 C130 30 152 50 155 82 C157 108 148 130 128 141 C112 149 88 149 72 141 C52 130 43 108 45 82 C48 50 70 30 100 30Z',
  human:'M100 28 C132 28 150 52 149 84 C148 114 134 141 113 148 C104 151 96 151 87 148 C66 141 52 114 51 84 C50 52 68 28 100 28Z',
  rabbit:'M100 32 C128 32 148 54 147 86 C146 116 130 140 110 146 C103 148 97 148 90 146 C70 140 54 116 53 86 C52 54 72 32 100 32Z',
  cat:'M100 32 C130 32 150 54 149 86 L158 104 L146 108 L152 124 L138 122 C128 140 114 148 100 148 C86 148 72 140 62 122 L48 124 L54 108 L42 104 L51 86 C50 54 70 32 100 32Z',
  owl:'M100 30 C134 30 154 54 152 90 C150 122 128 146 100 146 C72 146 50 122 48 90 C46 54 66 30 100 30Z',
  robot:'M58 34 H142 Q156 34 156 52 V122 Q156 144 134 144 H66 Q44 144 44 122 V52 Q44 34 58 34Z',
  lantern:'M56 36 H144 Q154 36 154 48 V128 Q154 142 140 142 H60 Q46 142 46 128 V48 Q46 36 56 36Z',
  mushroom:'M68 74 Q100 62 132 74 L128 132 Q126 148 100 148 Q74 148 72 132Z'
 }[c.species];
 var head='';
 if(c.species==='lantern'){
  head=P(headPath,'#23232e')
   +'<rect x="56" y="46" width="88" height="86" rx="12" fill="url(#'+uid+'glass)"/>'
   +E(100,94,34,38,'#fff3c8',.55)
   +P('M100 58 Q118 84 110 108 Q104 124 100 126 Q96 124 90 108 Q82 84 100 58Z','#ff9a2c',.9)
   +P('M100 78 Q110 94 105 110 Q102 118 100 119 Q98 118 95 110 Q90 94 100 78Z','#ffe9a8')
   +'<path d="M62 52 L84 124 M76 48 L96 128" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity=".34"/>'
   +'<rect x="46" y="36" width="108" height="12" rx="6" fill="#17171f"/><rect x="46" y="132" width="108" height="12" rx="6" fill="#17171f"/>'
   +S('M58 48 V132 M142 48 V132','#0f0f16',5,.8)
   +[58,100,142].map(function(x){return C(x,42,3,'#c9a24d')+C(x,138,3,'#c9a24d')}).join('')
   +S('M78 36 Q100 12 122 36','#23232e',7);
 }else if(c.species==='robot'){
  head=P(headPath,'url(#'+uid+'metal)')
   +'<rect x="56" y="46" width="88" height="86" rx="14" fill="'+shade(M,.78)+'"/>'
   +'<rect x="56" y="46" width="88" height="86" rx="14" fill="none" stroke="'+darker+'" stroke-width="3" opacity=".6"/>'
   +'<path d="M62 52 L92 126" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity=".16"/>'
   +[58,142].map(function(x){return [48,130].map(function(y){return C(x,y,3.4,'#e8eef4')+S('M'+(x-2)+' '+y+' h4',darker,1.6,.8)}).join('')}).join('')
   +S('M52 66 h10 M138 66 h10 M52 112 h10 M138 112 h10',darker,3,.55)
   +'<rect x="84" y="36" width="32" height="7" rx="3.5" fill="'+A+'"/>';
 }else if(c.species==='mushroom'){
  head=P(headPath,'url(#'+uid+'m)')
   +P('M72 132 Q100 146 128 132 L126 142 Q100 154 74 142Z',dark,.35)
   /* cap */
   +P('M22 82 Q26 30 100 22 Q174 30 178 82 Q140 66 100 66 Q60 66 22 82Z','url(#'+uid+'a)')
   +P('M34 76 Q100 58 166 76 Q140 64 100 64 Q60 64 34 76Z','#f3e3c2')
   +'<path d="M44 74 q8 8 18 10 M76 68 q6 9 16 11 M108 68 q10-2 16-11 M138 74 q10-2 18-10" stroke="#c9a97e" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>'
   +E(62,44,15,10,'#f7ecd4',.95)+E(122,34,19,12,'#f7ecd4',.95)+E(152,56,10,7,'#f7ecd4',.9)+E(38,62,8,6,'#f7ecd4',.85)+E(96,52,9,6,'#f7ecd4',.8)
   +S('M40 58 Q74 28 128 30','#ffffff',6,.28);
 }else{
  head=P(headPath,'url(#'+uid+'m)');
  if(c.species==='owl'){
   head+=P('M100 44 C122 34 144 52 142 84 C140 112 122 134 100 134 C78 134 60 112 58 84 C56 52 78 34 100 44Z',pale,.5)
    +E(71,84,25,29,pale,.65)+E(129,84,25,29,pale,.65)
    +S('M58 62 Q74 46 94 54 M142 62 Q126 46 106 54',dark,4,.5);
  }
  if(c.species==='human'){
   head+=P('M50 84 Q48 30 100 26 Q152 30 150 84 Q146 50 124 42 Q104 54 82 44 Q58 50 50 84Z',shade(A,.55),.92)+S('M62 52 q16-14 38-15 M104 37 q22 1 34 16',shade(A,.35),3,.6)
    +E(66,112,15,9,A,.2)+E(134,112,15,9,A,.2);
  }
  if(c.species==='dog'||c.species==='cat'||c.species==='rabbit'){
   head+=E(64,112,17,12,pale,.34)+E(136,112,17,12,pale,.34);
  }
 }
 /* pattern, clipped to head */
 var pat='';
 if(c.pattern==='blaze'&&c.species!=='lantern'&&c.species!=='robot')
  pat=P('M88 26 Q100 20 112 26 L108 96 Q104 128 100 142 Q96 128 92 96Z','#f7f2e6',.92)+S('M92 40 Q96 90 98 132','#ffffff',3,.5);
 else if(c.pattern==='spots')
  pat=E(62,66,17,13,dark,.75)+E(140,104,14,11,dark,.7)+E(126,48,10,8,dark,.65)+E(72,128,9,7,dark,.55)+E(150,70,8,10,dark,.5);
 else if(c.pattern==='stripes')
  pat='<path d="M40 62 Q100 44 160 62 M38 88 Q100 72 162 88 M44 116 Q100 102 156 116" stroke="'+dark+'" stroke-width="8" fill="none" opacity=".34"/>'
     +'<path d="M84 30 q4 18 0 34 M100 28 q2 18 0 34 M116 30 q-4 18 0 34" stroke="'+dark+'" stroke-width="6" fill="none" opacity=".45"/>';
 else if(c.pattern==='stars')
  pat=[[62,58,11],[138,66,9],[72,126,8],[132,124,10],[100,42,7]].map(function(s){
   return P('M'+s[0]+' '+(s[1]-s[2])+' l'+(s[2]*.32)+' '+(s[2]*.68)+' '+(s[2]*.72)+' '+(s[2]*.1)+' -'+(s[2]*.52)+' '+(s[2]*.5)+' '+(s[2]*.14)+' '+(s[2]*.72)+' -'+(s[2]*.64)+' -'+(s[2]*.36)+' -'+(s[2]*.64)+' '+(s[2]*.36)+' '+(s[2]*.14)+' -'+(s[2]*.72)+' -'+(s[2]*.52)+' -'+(s[2]*.5)+' '+(s[2]*.72)+' -'+(s[2]*.1)+'Z','url(#'+uid+'gold)',.95)}).join('');
 else if(c.pattern==='circuit')
  pat='<path d="M52 78 h26 v20 h18 M148 62 h-24 v-16 M58 124 h22 v-14 M142 120 h-20 v14" stroke="#22f0ff" stroke-width="3.4" fill="none" opacity=".9"/>'
     +C(96,98,4.4,'#22f0ff')+C(124,46,4.4,'#22f0ff')+C(80,110,4,'#22f0ff')+C(122,134,4,'#22f0ff')
     +'<path d="M52 78 h26 v20 h18" stroke="#ffffff" stroke-width="1.2" fill="none" opacity=".6"/>';
 if(pat)head+='<clipPath id="'+uid+'head"><path d="'+headPath+'"/></clipPath><g clip-path="url(#'+uid+'head)">'+pat+'</g>';

 /* fur / feather / surface detail */
 var detail='';
 if(c.species==='dog'||c.species==='cat'||c.species==='rabbit'){
  var fur='';
  for(var k=0;k<9;k++){
   var yy=58+k*10;
   fur+=S('M'+(50+k%3*3)+' '+yy+' q10 4 12 12',dark,2.6,.3)+S('M'+(150-k%3*3)+' '+yy+' q-10 4-12 12',dark,2.6,.3);
  }
  fur+=S('M76 40 q10-6 22-5 M104 35 q12-1 20 6','#ffffff',3.4,.34);
  detail=fur;
 }
 if(c.species==='owl'){
  var fe='';
  for(var r=0;r<3;r++)for(var q=0;q<4;q++){
   var fx=70+q*20+(r%2)*9,fyy=116+r*11;
   fe+=S('M'+(fx-8)+' '+fyy+' q8 8 16 0',dark,2.8,.4);
  }
  detail=fe+S('M56 76 q-4 30 12 48 M144 76 q4 30-12 48',dark,3,.35);
 }
 if(c.species==='human')detail=S('M64 52 q14-12 34-13 M102 39 q20 1 32 14',dark,3,.28);
 if(c.species==='mushroom')detail=S('M80 96 q-3 22 2 38 M120 96 q3 22-2 38',dark,3,.3);
 /* rim light + core shadow */
 var rim=S('M52 62 Q48 104 70 132','#ffe9c4',5,.4)+S('M148 62 Q152 104 130 132','#120b05',6,.22)
  +E(72,58,38,24,'#ffffff',.16)+E(132,124,36,28,'#120b05',.16);

 /* ===== brows + eyes ===== */
 var browY=ey-19;
 var brows=c.eyes==='visor'||c.species==='lantern'||c.species==='robot'?''
  :S('M'+(100-ex-13)+' '+browY+' q13-8 26-2 M'+(100+ex-13)+' '+(browY-2)+' q13-6 26 2',c.species==='robot'?'#22f0ff':darker,4.4,.75);
 function eyeOne(x,kind){
  if(kind==='sleepy')return S('M'+(x-13)+' '+ey+' q13 10 26 0','#241408',5)+S('M'+(x-8)+' '+(ey+6)+' l-3 6 M'+x+' '+(ey+8)+' v7 M'+(x+8)+' '+(ey+6)+' l3 6','#241408',3,.8);
  if(kind==='star')return P('M'+x+' '+(ey-15)+' l4.6 9.6 10.4 1.4 -7.6 7.2 1.9 10.3 -9.3-5 -9.3 5 1.9-10.3 -7.6-7.2 10.4-1.4Z','url(#'+uid+'gold)')+C(x,ey,3,'#7a4a00');
  if(kind==='heart')return P('M'+x+' '+(ey+13)+' C'+(x-19)+' '+(ey-4)+' '+(x-9)+' '+(ey-17)+' '+x+' '+(ey-7)+' C'+(x+9)+' '+(ey-17)+' '+(x+19)+' '+(ey-4)+' '+x+' '+(ey+13)+'Z','#c23b4e')+E(x-6,ey-7,4,6,'#ffffff',.55);
  if(kind==='glow')return C(x,ey,16,'#ffd88a',.3)+C(x,ey,9,'#ffe9a8')+C(x,ey,4,'#fffbe8');
  /* bright / wink-open: full expressive eye */
  var iris=c.species==='robot'?'#22f0ff':c.species==='lantern'?'#7a3c00':'url(#'+uid+'eye)';
  return E(x,ey,12.5,14,'#fffaf0')+E(x,ey,12.5,14,'none')
   +C(x,ey+2,9,iris)+C(x,ey+2,4.6,'#120b06')
   +C(x-3,ey-3,2.7,'#ffffff')+C(x+3.4,ey+4.4,1.5,'#ffffff',.85)
   +S('M'+(x-12)+' '+(ey-5)+' q12-11 24 0','#241408',4.6)
   +S('M'+(x-11)+' '+(ey+8)+' q11 7 22 0',dark,2.4,.45);
 }
 var eyes='';
 if(c.eyes==='visor'){
  eyes='<rect x="48" y="'+(ey-16)+'" width="104" height="32" rx="16" fill="#101623"/>'
   +'<rect x="48" y="'+(ey-16)+'" width="104" height="32" rx="16" fill="none" stroke="#2c3a58" stroke-width="3"/>'
   +'<path d="M60 '+(ey+5)+' h34 M106 '+(ey+5)+' h34" stroke="#22f0ff" stroke-width="7" stroke-linecap="round"/>'
   +'<path d="M62 '+(ey-9)+' l22 18 M112 '+(ey-9)+' l22 18" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".28"/>';
 }else if(c.eyes==='wink'){
  eyes=eyeOne(100-ex,'bright')+eyeOne(100+ex,'sleepy');
 }else{
  eyes=eyeOne(100-ex,c.eyes)+eyeOne(100+ex,c.eyes);
 }
 if(c.species==='owl'&&c.eyes==='bright'){
  eyes=[100-ex,100+ex].map(function(x){
   return C(x,ey,17,'#fffaf0')+C(x,ey,12,'url(#'+uid+'eye)')+C(x,ey,6,'#120b06')+C(x-4,ey-5,3.4,'#ffffff')+C(x+4,ey+5,1.8,'#ffffff',.85)
    +'<circle cx="'+x+'" cy="'+ey+'" r="17" fill="none" stroke="'+dark+'" stroke-width="3" opacity=".55"/>';
  }).join('');
 }

 /* ===== nose / muzzle ===== */
 var nose='',my=112+fy;
 if(c.species==='dog'||c.nose==='snout'){
  nose=E(100,my+6,34,24,pale,.92)+E(84,my+10,17,15,pale,.9)+E(116,my+10,17,15,pale,.9)
   +P('M84 '+(my-8)+' Q100 '+(my-16)+' 116 '+(my-8)+' Q114 '+(my+6)+' 100 '+(my+8)+' Q86 '+(my+6)+' 84 '+(my-8)+'Z','#2a1a12')
   +E(91,my-4,4.6,3.2,'#000')+E(109,my-4,4.6,3.2,'#000')+E(93,my-10,7,3.4,'#ffffff',.4)
   +S('M100 '+(my+8)+' v8 M100 '+(my+16)+' q-10 8-20 3 M100 '+(my+16)+' q10 8 20 3',dark,3.4,.65)
   +[78,86,114,122].map(function(x){return C(x,my+12+(x%8),1.5,dark,.5)}).join('');
 }else if(c.species==='owl'||c.nose==='beak'){
  nose=P('M84 '+(100+fy)+' Q100 '+(92+fy)+' 116 '+(100+fy)+' Q108 '+(120+fy)+' 100 '+(126+fy)+' Q92 '+(120+fy)+' 84 '+(100+fy)+'Z','url(#'+uid+'gold)')
   +S('M86 '+(102+fy)+' Q100 '+(110+fy)+' 114 '+(102+fy),'#8a5a10',3,.7)+E(93,99+fy,6,3,'#ffffff',.45);
 }else if(c.species==='cat'||c.species==='rabbit'||(c.nose==='natural'&&c.species!=='human')){
  nose=E(86,my+4,17,13,pale,.75)+E(114,my+4,17,13,pale,.75)
   +P('M91 '+(my-6)+' Q100 '+(my-11)+' 109 '+(my-6)+' Q106 '+(my+3)+' 100 '+(my+5)+' Q94 '+(my+3)+' 91 '+(my-6)+'Z','#b5533c')
   +E(96,my-7,4,2,'#ffffff',.5)
   +S('M100 '+(my+5)+' v6 M100 '+(my+11)+' q-8 7-16 3 M100 '+(my+11)+' q8 7 16 3',dark,3,.65)
   +S('M52 '+(my-2)+' L82 '+(my+3)+' M54 '+(my+12)+' L82 '+(my+9)+' M148 '+(my-2)+' L118 '+(my+3)+' M146 '+(my+12)+' L118 '+(my+9) ,c.species==='cat'?'#fffaf0':dark,2.6,.75);
  if(c.species==='rabbit')nose+='<rect x="91" y="'+(my+15)+'" width="18" height="15" rx="3" fill="#fffaf0"/><path d="M100 '+(my+15)+' v15" stroke="'+dark+'" stroke-width="2.4" opacity=".6"/>';
 }else if(c.species==='lantern'){
  nose=''; /* flame is the nose */
 }else if(c.species==='robot'){
  nose='<rect x="90" y="'+(my-14)+'" width="20" height="9" rx="4.5" fill="'+A+'" opacity=".85"/>';
 }else if(c.species==='mushroom'){
  nose=E(100,my-16,7,5.4,dark,.45)+E(98,my-18,2.6,1.8,'#ffffff',.5);
 }else if(c.nose==='button'){
  nose=C(100,my-4,9,'url(#'+uid+'a)')+E(97,my-8,3.4,2.4,'#ffffff',.55);
 }else if(c.species==='human'&&c.nose==='natural'){
  nose=S('M101 '+(ey+8)+' q6 16-2 24 q7 5 13 1',dark,4,.65)+E(96,my+8,4,2.6,dark,.4)+E(108,my+8,4,2.6,dark,.4);
 }else if(c.species==='robot'&&c.nose==='natural'){
  nose='<rect x="92" y="'+(my-12)+'" width="16" height="10" rx="5" fill="'+A+'"/>';
 }

 /* ===== mouth ===== */
 var moy={dog:126,human:116,cat:120,rabbit:132,owl:130,robot:120,lantern:120,mushroom:130}[c.species]||118; if(c.nose==='snout'&&c.species!=='dog')moy+=6;
 var mouth='';
 var lip='#7a3b2c';
 if(c.species==='robot'){
  mouth='<rect x="76" y="'+(moy-8)+'" width="48" height="20" rx="9" fill="#141a28"/>'
   +[84,94,104,114].map(function(x){return '<rect x="'+x+'" y="'+(moy-3)+'" width="5" height="10" rx="2.5" fill="#22f0ff" opacity=".9"/>'}).join('');
  if(c.mouth==='flat')mouth='<rect x="78" y="'+(moy-2)+'" width="44" height="7" rx="3.5" fill="#141a28"/>';
 }else if(c.mouth==='grin'||c.mouth==='gold'){
  mouth=P('M76 '+moy+' Q100 '+(moy+20)+' 124 '+moy+' Q100 '+(moy+8)+' 76 '+moy+'Z','#5a241c')
   +P('M83 '+(moy+2)+' h34 l-3 6 h-28Z','#fffaf0')
   +S('M92 '+(moy+3)+' v8 M100 '+(moy+3)+' v9 M108 '+(moy+3)+' v8',dark,1.8,.4)
   +E(100,moy+14,8,3.4,'#c26a7a',.9)
   +(c.mouth==='gold'?'<rect x="104" y="'+(moy+2)+'" width="11" height="10" rx="2" fill="url(#'+uid+'gold)"/>':'')
   +S('M72 '+(moy-2)+' q6 4 10 3 M128 '+(moy-2)+' q-6 4-10 3',lip,3.4,.7);
 }else if(c.mouth==='smile'){
  mouth=S('M76 '+moy+' Q100 '+(moy+20)+' 124 '+moy,lip,5.4)+S('M82 '+(moy+8)+' Q100 '+(moy+19)+' 118 '+(moy+8),'#c26a7a',3,.55);
 }else if(c.mouth==='smirk'){
  mouth=S('M78 '+(moy+6)+' Q104 '+(moy+16)+' 124 '+moy,lip,5.4)+C(126,moy-1,3,lip,.8);
 }else if(c.mouth==='fangs'){
  mouth=S('M74 '+moy+' Q100 '+(moy+18)+' 126 '+moy,lip,5.4)
   +P('M84 '+(moy+7)+' l5 16 6-14Z','#fffaf0')+P('M116 '+(moy+7)+' l-5 16-6-14Z','#fffaf0')
   +S('M84 '+(moy+7)+' l5 16 6-14 M116 '+(moy+7)+' l-5 16-6-14',dark,1.6,.35);
 }else if(c.mouth==='open'){
  mouth=E(100,moy+8,16,19,'#5a241c')+E(100,moy+18,10,8,'#c26a7a')
   +P('M86 '+(moy-4)+' h28 l-3 8 h-22Z','#fffaf0')+E(94,moy-2,6,3,'#ffffff',.35);
 }else if(c.mouth==='flat'){
  mouth=S('M82 '+(moy+6)+' h36',lip,5.4)+S('M88 '+(moy+12)+' h24',dark,2.6,.4);
 }
 if(c.species==='owl')mouth=''; /* beak is the mouth */
 if(c.species==='rabbit'&&c.mouth!=='open')mouth=''; /* buck teeth carry it */

 /* ===== hat / hair ===== */
 var hat='',hy=c.species==='mushroom'?34:0;
 if(c.hat==='bandana'){
  hat=P('M44 '+(66+hy)+' Q50 '+(24+hy)+' 100 '+(22+hy)+' Q150 '+(24+hy)+' 156 '+(66+hy)+' L146 '+(78+hy)+' Q100 '+(52+hy)+' 54 '+(78+hy)+'Z','url(#'+uid+'a)')
   +S('M58 '+(58+hy)+' Q100 '+(38+hy)+' 142 '+(58+hy),aDark,4,.6)
   +[70,100,130].map(function(x){return C(x,44+hy,3.4,'#fff3da',.75)}).join('')
   +C(150,74+hy,10,aDark)+P('M152 '+(80+hy)+' q16 10 12 30 q-12-4-16-18Z',A)+P('M146 '+(82+hy)+' q4 18-6 30 q-8-12-4-28Z',aDark);
 }else if(c.hat==='cap'){
  hat=P('M46 '+(64+hy)+' Q54 '+(20+hy)+' 100 '+(18+hy)+' Q146 '+(20+hy)+' 154 '+(64+hy)+'Z','url(#'+uid+'c)')
   +S('M100 '+(20+hy)+' Q92 '+(42+hy)+' 92 '+(62+hy)+' M100 '+(20+hy)+' Q118 '+(40+hy)+' 124 '+(62+hy)+' M100 '+(20+hy)+' Q76 '+(38+hy)+' 68 '+(62+hy),cDark,3,.6)
   +C(100,20+hy,6,cDark)
   +'<rect x="140" y="'+(52+hy)+'" width="52" height="14" rx="7" fill="'+cDark+'" transform="rotate(7 140 '+(52+hy)+')"/>'
   +S('M50 '+(62+hy)+' Q100 '+(48+hy)+' 150 '+(62+hy),cDark,5,.7);
 }else if(c.hat==='mohawk'){
  hat=P('M88 '+(52+hy)+' L90 '+(10+hy)+' L100 '+(30+hy)+' L108 '+(8+hy)+' L112 '+(52+hy)+' Q100 '+(40+hy)+' 88 '+(52+hy)+'Z','url(#'+uid+'a)')
   +S('M96 '+(44+hy)+' L97 '+(14+hy)+' M104 '+(42+hy)+' L106 '+(12+hy),aDark,3,.6);
 }else if(c.hat==='crown'){
  hat=P('M58 '+(58+hy)+' L54 '+(14+hy)+' L82 '+(34+hy)+' L100 '+(10+hy)+' L118 '+(34+hy)+' L146 '+(14+hy)+' L142 '+(58+hy)+'Z','url(#'+uid+'gold)')
   +'<rect x="58" y="'+(48+hy)+'" width="84" height="14" rx="5" fill="url(#'+uid+'gold)"/>'
   +C(54,14+hy,6,'url(#'+uid+'gold)')+C(100,10+hy,7,'url(#'+uid+'gold)')+C(146,14+hy,6,'url(#'+uid+'gold)')
   +C(100,42+hy,7,'#c23b4e')+C(74,50+hy,5,'#2a7a8a')+C(126,50+hy,5,'#2a7a8a')
   +S('M64 '+(54+hy)+' h72','#8a5a10',2.6,.7);
 }else if(c.hat==='halo'){
  hat='<ellipse cx="100" cy="'+(20+hy)+'" rx="42" ry="12" fill="none" stroke="#ffe9a8" stroke-width="7"/>'
   +'<ellipse cx="100" cy="'+(20+hy)+'" rx="42" ry="12" fill="none" stroke="#fffbe8" stroke-width="2.6"/>'
   +E(100,22+hy,52,18,'#ffe9a8',.18);
 }else if(c.hat==='general'){
  hat=P('M44 '+(64+hy)+' Q52 '+(22+hy)+' 100 '+(20+hy)+' Q148 '+(22+hy)+' 156 '+(64+hy)+' L146 '+(76+hy)+' Q100 '+(54+hy)+' 54 '+(76+hy)+'Z','#3d4c3a')
   +P('M54 '+(72+hy)+' Q100 '+(54+hy)+' 146 '+(72+hy)+' L142 '+(82+hy)+' Q100 '+(66+hy)+' 58 '+(82+hy)+'Z','#232d22')
   +[[66,52],[134,52]].map(function(s){return P('M'+s[0]+' '+(s[1]+hy-9)+' l2.8 6 6.4.8 -4.8 4.4 1.3 6.3 -5.7-3.1 -5.7 3.1 1.3-6.3 -4.8-4.4 6.4-.8Z','url(#'+uid+'gold)')}).join('')
   +S('M58 '+(60+hy)+' Q100 '+(42+hy)+' 142 '+(60+hy),'#1c261c',4,.7);
 }else if(c.hat==='bunny'){
  hat=P('M72 '+(40+hy)+' Q56 '+(hy-4)+' 68 '+(hy-8)+' Q86 '+(hy-2)+' 84 '+(38+hy)+' Q78 '+(46+hy)+' 72 '+(40+hy)+'Z','#efe6d4')
   +P('M128 '+(40+hy)+' Q144 '+(hy-4)+' 132 '+(hy-8)+' Q114 '+(hy-2)+' 116 '+(38+hy)+' Q122 '+(46+hy)+' 128 '+(40+hy)+'Z','#efe6d4')
   +P('M73 '+(32+hy)+' Q65 '+(hy+2)+' 70 '+(hy-2)+' Q79 '+(hy+3)+' 78 '+(30+hy)+'Z','#e8a7bd',.8)
   +P('M127 '+(32+hy)+' Q135 '+(hy+2)+' 130 '+(hy-2)+' Q121 '+(hy+3)+' 122 '+(30+hy)+'Z','#e8a7bd',.8);
 }

 /* ===== accessory ===== */
 var acc='';
 if(c.accessory==='chain'){
  acc=S('M68 148 Q100 182 132 148','url(#'+uid+'gold)',8)
   +[76,88,100,112,124].map(function(x){var y=148+Math.round(26*(1-Math.pow((x-100)/34,2)));return C(x,y,4.6,'url(#'+uid+'gold)')}).join('')
   +C(100,178,11,'url(#'+uid+'gold)')+C(100,178,6,A)+E(96,174,3,2,'#ffffff',.7);
 }else if(c.accessory==='glasses'){
  acc='<circle cx="'+(100-ex)+'" cy="'+ey+'" r="21" fill="#ffffff" opacity=".1"/><circle cx="'+(100+ex)+'" cy="'+ey+'" r="21" fill="#ffffff" opacity=".1"/>'
   +'<circle cx="'+(100-ex)+'" cy="'+ey+'" r="21" fill="none" stroke="#241a12" stroke-width="4.6"/><circle cx="'+(100+ex)+'" cy="'+ey+'" r="21" fill="none" stroke="#241a12" stroke-width="4.6"/>'
   +S('M'+(100-ex+21)+' '+ey+' h'+(2*ex-42)+' M'+(100-ex-21)+' '+(ey-4)+' L48 '+(ey-10)+' M'+(100+ex+21)+' '+(ey-4)+' L152 '+(ey-10),'#241a12',4.4)
   +S('M'+(100-ex-12)+' '+(ey+10)+' l16-20 M'+(100+ex-12)+' '+(ey+10)+' l16-20','#ffffff',3.4,.4);
 }else if(c.accessory==='shades'){
  acc=P('M44 '+(ey-16)+' h50 q6 0 5 8 l-3 16 q-2 10-14 10 h-22 q-12 0-14-10 l-4-16 q-1-8 2-8Z','#12121a')
   +P('M156 '+(ey-16)+' h-50 q-6 0-5 8 l3 16 q2 10 14 10 h22 q12 0 14-10 l4-16 q1-8-2-8Z','#12121a')
   +S('M94 '+(ey-8)+' h12 M44 '+(ey-12)+' L36 '+(ey-16)+' M156 '+(ey-12)+' L164 '+(ey-16),'#12121a',6)
   +S('M56 '+(ey+8)+' l18-18 M112 '+(ey+8)+' l18-18','#bfe3ea',4,.5);
 }else if(c.accessory==='earring'){
  acc=C(154,116+fy,9,'none')+'<circle cx="154" cy="'+(116+fy)+'" r="9" fill="none" stroke="url(#'+uid+'gold)" stroke-width="4.6"/>'+C(154,104+fy,3.4,'url(#'+uid+'gold)');
 }else if(c.accessory==='scarf'){
  acc='<rect x="58" y="138" width="84" height="24" rx="12" fill="url(#'+uid+'a)"/>'
   +S('M66 144 v12 M84 142 v16 M102 142 v16 M120 144 v12',aDark,3,.55)
   +P('M118 158 h22 l4 42 h-26Z',A)+S('M122 166 v28 M132 166 v28',aDark,3,.5)
   +'<path d="M118 200 h26 M122 200 v-6 M130 200 v-6 M138 200 v-6" stroke="'+aDark+'" stroke-width="3"/>';
 }else if(c.accessory==='mask'){
  acc=P('M64 44 Q48 2 60 0 Q78 4 76 42 Q70 50 64 44Z','#efe6d4')
   +P('M136 44 Q152 2 140 0 Q122 4 124 42 Q130 50 136 44Z','#efe6d4')
   +P('M64 34 Q57 8 62 6 Q71 10 70 32Z','#e8a7bd',.8)+P('M136 34 Q143 8 138 6 Q129 10 130 32Z','#e8a7bd',.8)
   +P('M46 66 Q52 30 100 28 Q148 30 154 66 Q152 104 128 118 Q112 126 100 118 Q88 126 72 118 Q48 104 46 66Z','#efe6d4')
   +P('M46 66 Q52 30 100 28 Q148 30 154 66 Q130 50 100 50 Q70 50 46 66Z','#e2d4ba')
   +E(73,82,13,10,'#1c1410')+E(127,82,13,10,'#1c1410')
   +C(69,78,3,'#ffffff',.9)+C(123,78,3,'#ffffff',.9)
   +P('M92 104 Q100 98 108 104 Q104 112 100 113 Q96 112 92 104Z','#c98a9a')
   +S('M58 96 q-14 2-24-4 M58 106 q-13 6-24 4 M142 96 q14 2 24-4 M142 106 q13 6 24 4','#8a7a5e',2.4,.7);
 }

 /* ===== frame ===== */
 var frame='';
 if(c.frame==='gold')frame='<rect x="4" y="4" width="192" height="192" rx="26" fill="none" stroke="url(#'+uid+'gold)" stroke-width="9"/><rect x="12" y="12" width="176" height="176" rx="20" fill="none" stroke="#8a5a10" stroke-width="2" opacity=".8"/>'
  +[[16,16],[184,16],[16,184],[184,184]].map(function(p){return C(p[0],p[1],4,'url(#'+uid+'gold)')}).join('');
 else if(c.frame==='neon')frame='<rect x="5" y="5" width="190" height="190" rx="26" fill="none" stroke="#22f0ff" stroke-width="5"/><rect x="5" y="5" width="190" height="190" rx="26" fill="none" stroke="#22f0ff" stroke-width="11" opacity=".18"/><rect x="13" y="13" width="174" height="174" rx="20" fill="none" stroke="#ff3dc8" stroke-width="3"/>';
 else if(c.frame==='wood')frame='<rect x="6" y="6" width="188" height="188" rx="18" fill="none" stroke="#7a5a34" stroke-width="12"/>'
  +S('M14 30 q60-10 172-4 M14 172 q80 8 172 2','#5a3f22',3,.7)+S('M22 14 q-6 80 0 172 M178 14 q6 80 0 172','#96703f',3,.6)
  +[[18,18],[182,18],[18,182],[182,182]].map(function(p){return C(p[0],p[1],3.4,'#3a2a16')}).join('');
 else if(c.frame==='mask')frame='<rect x="4" y="4" width="192" height="192" rx="26" fill="none" stroke="url(#'+uid+'gold)" stroke-width="8"/>'
  +P('M84 10 Q76 -16 88 -18 Q98 -10 94 8Z','#efe6d4')+P('M116 10 Q124 -16 112 -18 Q102 -10 106 8Z','#efe6d4');
 else frame='<rect x="3" y="3" width="194" height="194" rx="26" fill="none" stroke="#2c3550" stroke-width="5"/><rect x="9" y="9" width="182" height="182" rx="21" fill="none" stroke="#ffffff" stroke-width="1.6" opacity=".14"/>';

 var headGroup='<g transform="translate(100 88) scale('+fs[0]+' '+fs[1]+') translate(-100 -88)">'
  +ears+head+detail+rim+brows+eyes+nose+mouth+hat+acc+'</g>';
 var speck='',seed2=19;
 for(var j=0;j<30;j++){seed2=(seed2*37+11)%997;var px=6+seed2%188;seed2=(seed2*41+7)%991;var py=6+seed2%188;
  speck+=C(px,py,.7+(j%3)*.45,j%3?'#fff3da':'#2a1a0c',.13)}
 return '<svg viewBox="0 0 200 200" role="img" aria-label="'+esc(c.name||'Your avatar')+'" xmlns="http://www.w3.org/2000/svg">'+defs
  +'<g clip-path="url(#'+uid+'clip)">'+bg
  +E(100,192,76,15,'#0c0805',.34)
  +'<g filter="url(#'+uid+'w)">'+capeBack+neck+torso+folds+outfit+headGroup+'</g>'
  +'<rect width="200" height="200" fill="url(#'+uid+'v)" pointer-events="none"/>'
  +speck
  +'<rect width="200" height="200" filter="url(#'+uid+'p)" opacity=".3" pointer-events="none" style="mix-blend-mode:overlay"/>'
  +frame+'</g></svg>';
}
function buyPart(cat,id){
 var cost=costOf(cat,id);
 if(!cost||owned(cat,id))return Promise.resolve({ok:true,owned:true});
 if(!window.LLGlow)return Promise.resolve({ok:false,why:'signed-out'});
 return LLGlow.ready.then(function(){
  if(!LLGlow.user())return{ok:false,why:'signed-out'};
  var bal=LLGlow.balance();if(bal!=null&&bal<cost)return{ok:false,why:'insufficient',balance:bal,cost:cost};
  return LLGlow.delta(-cost,'avatar '+cat+' '+id).then(function(nb){
   if(nb==null)return{ok:false,why:'failed'};
   var p=profile();p.avatarOwned[cat+':'+id]=Date.now();saveAll(p);
   return{ok:true,balance:nb,cost:cost};
  });
 });
}
function randomize(){
 var c=cfg();
 Object.keys(OPTS).forEach(function(cat){
  var free=OPTS[cat].filter(function(o){return owned(cat,o[0])});
  c[cat]=free[Math.floor(Math.random()*free.length)][0];
 });
 ['main','accent','cloth','bgc'].forEach(function(k){c[k]=COLORS[Math.floor(Math.random()*COLORS.length)]});
 return setCfg(c);
}
/* ---------- builder UI ---------- */
function mount(el,onChange){
 if(!el)return;
 var cat='species';
 el.innerHTML='<style>'
 +'.avb{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);grid-template-areas:"prev controls" "help controls";column-gap:18px;align-items:start}'
 +'.avb .prev{grid-area:prev;position:sticky;top:12px}.avb .prev svg{width:100%;height:auto;border-radius:26px;display:block}'
 +'.avb .who{text-align:center;margin-top:8px}.avb .who b{font:800 24px "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#f6ecd8;display:block;overflow-wrap:anywhere}'
 +'.avb .who span{color:#e8a33d;font:700 13px "Barlow Condensed",sans-serif;letter-spacing:.18em;text-transform:uppercase}'
 +'.avb .controls{grid-area:controls;min-width:0}.avb .avhelp{grid-area:help;margin:12px 0 0}'
 +'.avb .tabs{display:flex;flex-wrap:nowrap;gap:7px;margin-bottom:12px;overflow-x:auto;padding:2px 2px 8px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.avb .tabs::-webkit-scrollbar{display:none}'
 +'.avb .tab{flex:0 0 auto;min-height:44px;padding:8px 14px;border-radius:999px;border:1px solid #39466e;background:#141a28;color:#cdb894;font:800 14px "Barlow Condensed",sans-serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}'
 +'.avb .tab.on{background:#e8a33d;color:#1a1206;border-color:#ffd88a}'
 +'.avb .opts{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:8px}.avb .opt{min-height:48px;padding:9px 13px;border-radius:13px;border:1px solid #39466e;background:#141a28;color:#f0e6d2;font:700 15px "Barlow Condensed",sans-serif;letter-spacing:.05em;cursor:pointer;text-align:left;min-width:0}'
 +'.avb .opt.on{border-color:#e8a33d;background:#241c10;color:#ffd88a}.avb .opt small{display:block;color:#8fa0c4;font-size:12px}.avb .opt.locked small{color:#e8a33d}'
 +'.avb .sw{display:flex;flex-wrap:wrap;gap:8px}.avb .sw button{width:44px;height:44px;border-radius:50%;border:3px solid transparent;cursor:pointer;flex:0 0 auto}.avb .sw button.on{border-color:#ffd88a}'
 +'.avb label{display:block;font:800 13px "Barlow Condensed",sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#8fa0c4;margin:16px 0 7px}'
 +'.avb input[type=text]{width:100%;min-height:48px;border-radius:12px;border:1px solid #39466e;background:#141a28;color:#f6ecd8;padding:10px 14px;font-size:16px;box-sizing:border-box}'
 +'.avb .row{display:flex;gap:9px;flex-wrap:wrap;margin-top:14px}.avb .msg{min-height:24px;color:#ffd88a;font-weight:600;margin-top:10px}'
 +'@media(max-width:720px){'
 +'.avb{grid-template-columns:minmax(0,1fr);grid-template-areas:"prev" "help" "controls";row-gap:10px}'
 +'.avb .prev{top:0;z-index:40;display:grid;grid-template-columns:76px minmax(0,1fr) auto;align-items:center;gap:11px;padding:8px;margin:0 -4px;background:rgba(11,14,20,.96);border:1px solid #2c3550;border-radius:18px;box-shadow:0 10px 28px rgba(0,0,0,.5)}'
 +'.avb .prev svg{border-radius:14px}'
 +'.avb .who{text-align:left;margin:0;min-width:0}.avb .who b{font-size:19px;line-height:1.05}.avb .who span{font-size:11px}'
 +'.avb .row{margin:0}.avb .row .btn{min-height:44px;padding:8px 13px;font-size:14px;white-space:normal;line-height:1.05;max-width:104px}'
 +'.avb .avhelp{margin:2px 0 4px;font-size:14px}'
 +'.avb .opts{grid-template-columns:repeat(2,minmax(0,1fr))}'
 +'}'
 +'@media(max-width:380px){.avb .prev{grid-template-columns:64px minmax(0,1fr) auto;gap:9px}.avb .row .btn{max-width:88px;padding:8px 10px}}'
 +'</style><div class="avb"><div class="prev"><div id="avprev"></div><div class="who"><b id="avname"></b><span id="avtitle"></span></div>'
 +'<div class="row"><button class="btn" id="avrand" type="button">Surprise me</button></div></div>'
 +'<p class="sub avhelp">Free basics are yours. Premium parts unlock once with Glow, signed in. Your look saves on this device.</p>'
 +'<div class="controls"><div class="tabs" id="avtabs" aria-label="Avatar categories"></div><div class="opts" id="avopts"></div>'
 +'<label>Main color</label><div class="sw" data-k="main"></div>'
 +'<label>Accent color</label><div class="sw" data-k="accent"></div>'
 +'<label>Outfit color</label><div class="sw" data-k="cloth"></div>'
 +'<label>Backdrop color</label><div class="sw" data-k="bgc"></div>'
 +'<label for="avnamein">Name</label><input type="text" id="avnamein" maxlength="24" placeholder="What the park calls you">'
 +'<label for="avtitlein">Title</label><input type="text" id="avtitlein" maxlength="32" placeholder="Park Regular">'
 +'<p class="msg" id="avmsg" role="status" aria-live="polite"></p></div></div>';
 function paint(){
  var c=cfg();
  el.querySelector('#avprev').innerHTML=render(c);
  el.querySelector('#avname').textContent=c.name||'Unnamed';
  el.querySelector('#avtitle').textContent=c.title||'';
  el.querySelector('#avtabs').innerHTML=Object.keys(OPTS).map(function(k){
   return '<button type="button" class="tab'+(k===cat?' on':'')+'" data-cat="'+k+'">'+LABELS[k]+'</button>'}).join('');
  el.querySelector('#avopts').innerHTML=OPTS[cat].map(function(o){
   var own=owned(cat,o[0]);
   return '<button type="button" class="opt'+(c[cat]===o[0]?' on':'')+(own?'':' locked')+'" data-id="'+o[0]+'">'+esc(o[1])+'<small>'+(own?(o[2]?'Owned':'Free'):'Unlock · '+o[2].toLocaleString('en-US')+' Glow')+'</small></button>'}).join('');
  el.querySelectorAll('.sw').forEach(function(sw){
   var k=sw.dataset.k;
   sw.innerHTML=COLORS.map(function(col){return '<button type="button" aria-label="'+col+'" class="'+(c[k]===col?'on':'')+'" data-k="'+k+'" data-col="'+col+'" style="background:'+col+'"></button>'}).join('');
  });
  var ni=el.querySelector('#avnamein'),ti=el.querySelector('#avtitlein');
  if(document.activeElement!==ni)ni.value=c.name||'';
  if(document.activeElement!==ti)ti.value=c.title||'';
  el.querySelectorAll('[data-cat]').forEach(function(b){b.onclick=function(){cat=b.dataset.cat;paint()}});
  el.querySelectorAll('.opt').forEach(function(b){b.onclick=function(){pick(b.dataset.id)}});
  el.querySelectorAll('.sw button').forEach(function(b){b.onclick=function(){var p={};p[b.dataset.k]=b.dataset.col;setCfg(p);paint();if(onChange)onChange()}});
  if(onChange)onChange();
 }
 function pick(id){
  var msg=el.querySelector('#avmsg');
  if(owned(cat,id)){var p={};p[cat]=id;setCfg(p);msg.textContent='';paint();return}
  if(!window.LLGlow||!LLGlow.user()){msg.textContent='Sign in to unlock premium parts with Glow.';if(window.LLGlow)LLGlow.open();return}
  msg.textContent='Unlocking…';
  buyPart(cat,id).then(function(r){
   if(r.ok){var p={};p[cat]=id;setCfg(p);msg.textContent='Unlocked. Balance: '+Number(r.balance).toLocaleString('en-US')+' Glow.'}
   else msg.textContent=r.why==='insufficient'?'Need '+r.cost.toLocaleString('en-US')+' Glow — the Daily Glow Wheel pays 1,000 to 25,000.':'That did not go through. Nothing was charged.';
   paint();
  });
 }
 el.querySelector('#avrand').onclick=function(){randomize();paint()};
 el.querySelector('#avnamein').addEventListener('input',function(e){setCfg({name:e.target.value});paint()});
 el.querySelector('#avtitlein').addEventListener('input',function(e){setCfg({title:e.target.value});paint()});
 if(window.LLGlow)LLGlow.on(function(){paint()});
 paint();
 return{paint:paint};
}
window.LLAvatar={OPTS:OPTS,LABELS:LABELS,COLORS:COLORS,DEFAULT:DEFAULT,cfg:cfg,set:setCfg,owned:owned,costOf:costOf,buyPart:buyPart,randomize:randomize,render:render,mount:mount};
})();

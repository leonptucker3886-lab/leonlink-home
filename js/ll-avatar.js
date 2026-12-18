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
/* ---------- layered SVG: hand-painted watercolor ---------- */
var paintUid=0;
function render(c){
 c=Object.assign({},DEFAULT,c||cfg());
 var M=c.main,A=c.accent,CL=c.cloth,BG=c.bgc,dark=shade(M,.72),light=shade(M,1.18);
 var fw={round:[62,58],oval:[54,66],square:[60,58],long:[50,72],wide:[70,52]}[c.face]||[62,58];
 var rx=fw[0],ry=fw[1],cx=100,cy=92,s='';
 /* background */
 var bgs={night:'<circle cx="168" cy="30" r="13" fill="#f4e8c8"/><circle cx="30" cy="24" r="2" fill="#fff"/><circle cx="58" cy="14" r="1.6" fill="#fff"/><circle cx="140" cy="52" r="1.6" fill="#fff"/>',
  porch:'<circle cx="100" cy="26" r="16" fill="#ffd88a" opacity=".9"/><rect x="0" y="168" width="200" height="32" fill="#3a2c1c"/>',
  pond:'<ellipse cx="100" cy="182" rx="96" ry="20" fill="#2a5a6b"/><circle cx="34" cy="176" r="7" fill="#4a7a5a"/><circle cx="166" cy="180" r="9" fill="#4a7a5a"/>',
  casino:'<circle cx="28" cy="34" r="10" fill="none" stroke="#ff3dc8" stroke-width="3"/><circle cx="172" cy="40" r="8" fill="none" stroke="#22f0ff" stroke-width="3"/><rect x="0" y="176" width="200" height="24" fill="#14081f"/>',
  woods:'<path d="M14 200 L30 90 L46 200Z" fill="#1e3325"/><path d="M154 200 L172 80 L190 200Z" fill="#1e3325"/>',
  gold:'<circle cx="100" cy="100" r="86" fill="none" stroke="#e8a33d" stroke-width="2" opacity=".6"/><circle cx="100" cy="100" r="70" fill="none" stroke="#ffd88a" stroke-width="1.5" opacity=".5"/>'};
 var uid='avp'+(++paintUid);
 var defs='<defs>'
 +'<radialGradient id="'+uid+'m" cx="38%" cy="30%" r="85%"><stop offset="0%" stop-color="'+shade(M,1.28)+'"/><stop offset="55%" stop-color="'+M+'"/><stop offset="100%" stop-color="'+shade(M,.68)+'"/></radialGradient>'
 +'<radialGradient id="'+uid+'a" cx="38%" cy="30%" r="85%"><stop offset="0%" stop-color="'+shade(A,1.3)+'"/><stop offset="100%" stop-color="'+shade(A,.62)+'"/></radialGradient>'
 +'<radialGradient id="'+uid+'c" cx="40%" cy="25%" r="90%"><stop offset="0%" stop-color="'+shade(CL,1.25)+'"/><stop offset="100%" stop-color="'+shade(CL,.6)+'"/></radialGradient>'
 +'<radialGradient id="'+uid+'b" cx="50%" cy="32%" r="95%"><stop offset="0%" stop-color="'+shade(BG,1.55)+'"/><stop offset="60%" stop-color="'+BG+'"/><stop offset="100%" stop-color="'+shade(BG,.55)+'"/></radialGradient>'
 +'<radialGradient id="'+uid+'v" cx="50%" cy="42%" r="78%"><stop offset="62%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#140d06" stop-opacity=".38"/></radialGradient>'
 +'<radialGradient id="'+uid+'g" cx="50%" cy="46%" r="55%"><stop offset="0%" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="100%" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>'
 +'<filter id="'+uid+'w" x="-6%" y="-6%" width="112%" height="112%"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.055" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.2"/></filter>'
 +'<filter id="'+uid+'s" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>'
 +'<filter id="'+uid+'p"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 0.98  0 0 0 0 0.93  0 0 0 0 0.82  0.55 0.55 0.55 0 -0.72"/></filter>'
 +'<clipPath id="'+uid+'clip"><rect width="200" height="200" rx="26"/></clipPath>'
 +'</defs>';
 s+='<rect width="200" height="200" fill="url(#'+uid+'b)"/>'
 +'<ellipse cx="42" cy="38" rx="72" ry="44" fill="'+A+'" opacity=".16" filter="url(#'+uid+'s)"/>'
 +'<ellipse cx="168" cy="158" rx="78" ry="52" fill="'+CL+'" opacity=".20" filter="url(#'+uid+'s)"/>'
 +'<ellipse cx="100" cy="96" rx="88" ry="80" fill="url(#'+uid+'g)"/>'
 +(bgs[c.background]||'');
 /* cape behind */
 if(c.outfit==='cape')s+='<path d="M52 200 L66 128 Q100 112 134 128 L148 200Z" fill="'+shade(CL,.6)+'"/>';
 /* ears behind head */
 var earC=dark;
 if(c.ears==='floppy')s+='<ellipse cx="'+(cx-rx+4)+'" cy="'+(cy-6)+'" rx="17" ry="34" fill="'+earC+'" transform="rotate(14 '+(cx-rx+4)+' '+(cy-6)+')"/><ellipse cx="'+(cx+rx-4)+'" cy="'+(cy-6)+'" rx="17" ry="34" fill="'+earC+'" transform="rotate(-14 '+(cx+rx-4)+' '+(cy-6)+')"/>';
 else if(c.ears==='pointy')s+='<path d="M'+(cx-rx+8)+' '+(cy-ry+22)+' L'+(cx-rx-4)+' '+(cy-ry-26)+' L'+(cx-18)+' '+(cy-ry+4)+'Z" fill="'+earC+'"/><path d="M'+(cx+rx-8)+' '+(cy-ry+22)+' L'+(cx+rx+4)+' '+(cy-ry-26)+' L'+(cx+18)+' '+(cy-ry+4)+'Z" fill="'+earC+'"/>';
 else if(c.ears==='long')s+='<ellipse cx="'+(cx-30)+'" cy="'+(cy-ry-26)+'" rx="13" ry="42" fill="'+M+'" transform="rotate(-10 '+(cx-30)+' '+(cy-ry-26)+')"/><ellipse cx="'+(cx+30)+'" cy="'+(cy-ry-26)+'" rx="13" ry="42" fill="'+M+'" transform="rotate(10 '+(cx+30)+' '+(cy-ry-26)+')"/><ellipse cx="'+(cx-30)+'" cy="'+(cy-ry-22)+'" rx="6" ry="30" fill="'+A+'" opacity=".55" transform="rotate(-10 '+(cx-30)+' '+(cy-ry-22)+')"/><ellipse cx="'+(cx+30)+'" cy="'+(cy-ry-22)+'" rx="6" ry="30" fill="'+A+'" opacity=".55" transform="rotate(10 '+(cx+30)+' '+(cy-ry-22)+')"/>';
 else if(c.ears==='horns')s+='<path d="M'+(cx-rx+14)+' '+(cy-ry+16)+' Q'+(cx-rx-22)+' '+(cy-ry-18)+' '+(cx-rx+2)+' '+(cy-ry-34)+' Q'+(cx-rx+6)+' '+(cy-ry-8)+' '+(cx-24)+' '+(cy-ry+6)+'Z" fill="#e8dcc0"/><path d="M'+(cx+rx-14)+' '+(cy-ry+16)+' Q'+(cx+rx+22)+' '+(cy-ry-18)+' '+(cx+rx-2)+' '+(cy-ry-34)+' Q'+(cx+rx-6)+' '+(cy-ry-8)+' '+(cx+24)+' '+(cy-ry+6)+'Z" fill="#e8dcc0"/>';
 else if(c.ears==='antenna')s+='<path d="M100 '+(cy-ry)+' L100 '+(cy-ry-30)+'" stroke="'+dark+'" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="'+(cy-ry-36)+'" r="9" fill="#ffd88a"/>';
 else if(c.ears==='natural'&&c.species!=='human')s+='<circle cx="'+(cx-rx+6)+'" cy="'+(cy-ry+16)+'" r="15" fill="'+earC+'"/><circle cx="'+(cx+rx-6)+'" cy="'+(cy-ry+16)+'" r="15" fill="'+earC+'"/>';
 /* outfit / body */
 var body='<path d="M38 200 Q44 152 78 142 L122 142 Q156 152 162 200Z" fill="'+CL+'"/>';
 if(c.outfit==='flannel')body+='<path d="M62 146 L66 200 M100 142 L100 200 M138 146 L134 200 M42 172 L158 172" stroke="'+shade(CL,.55)+'" stroke-width="7" opacity=".7"/>';
 if(c.outfit==='hoodie')body+='<path d="M76 142 Q100 162 124 142 L118 132 Q100 146 82 132Z" fill="'+shade(CL,.7)+'"/><rect x="80" y="178" width="40" height="20" rx="6" fill="'+shade(CL,.75)+'"/>';
 if(c.outfit==='overalls')body+='<rect x="70" y="140" width="12" height="34" fill="'+shade(CL,.8)+'"/><rect x="118" y="140" width="12" height="34" fill="'+shade(CL,.8)+'"/><rect x="74" y="166" width="52" height="34" fill="'+shade(CL,.85)+'"/><circle cx="76" cy="172" r="4" fill="#ffd88a"/><circle cx="124" cy="172" r="4" fill="#ffd88a"/>';
 if(c.outfit==='suit')body+='<path d="M84 142 L100 178 L116 142 L104 140 L100 152 L96 140Z" fill="#f4f4f4"/><path d="M97 152 L103 152 L101 184 L99 184Z" fill="'+A+'"/>';
 if(c.outfit==='armor')body+='<path d="M58 158 Q100 146 142 158 L146 200 L54 200Z" fill="#9aa3b2"/><path d="M100 150 L100 200 M62 176 L138 176" stroke="#5a6b7a" stroke-width="4"/><circle cx="100" cy="166" r="9" fill="#ffd88a"/>';
 if(c.outfit==='tee')body+='<circle cx="100" cy="176" r="13" fill="'+A+'" opacity=".85"/>';
 s+=body;
 /* head base by species */
 if(c.species==='lantern'){
   s+='<rect x="'+(cx-rx)+'" y="'+(cy-ry)+'" width="'+(rx*2)+'" height="'+(ry*2)+'" rx="20" fill="#2a2a35"/><rect x="'+(cx-rx+12)+'" y="'+(cy-ry+12)+'" width="'+(rx*2-24)+'" height="'+(ry*2-24)+'" rx="14" fill="#ffd88a"/><path d="M'+(cx-18)+' '+(cy-ry)+' Q100 '+(cy-ry-30)+' '+(cx+18)+' '+(cy-ry)+'" fill="none" stroke="#2a2a35" stroke-width="7"/>';
 }else if(c.species==='mushroom'){
   s+='<path d="M'+(cx-rx-16)+' '+(cy-18)+' Q100 '+(cy-ry-46)+' '+(cx+rx+16)+' '+(cy-18)+' Q100 '+(cy+2)+' '+(cx-rx-16)+' '+(cy-18)+'Z" fill="'+A+'"/><circle cx="'+(cx-34)+'" cy="'+(cy-44)+'" r="10" fill="#f4e8d2"/><circle cx="'+(cx+26)+'" cy="'+(cy-58)+'" r="13" fill="#f4e8d2"/><circle cx="'+(cx+52)+'" cy="'+(cy-30)+'" r="7" fill="#f4e8d2"/>';
   s+='<ellipse cx="'+cx+'" cy="'+(cy+26)+'" rx="'+(rx-8)+'" ry="'+(ry-16)+'" fill="'+light+'"/>';
 }else if(c.species==='robot'){
   s+='<rect x="'+(cx-rx)+'" y="'+(cy-ry)+'" width="'+(rx*2)+'" height="'+(ry*2)+'" rx="18" fill="'+M+'"/><rect x="'+(cx-rx+10)+'" y="'+(cy-ry+10)+'" width="'+(rx*2-20)+'" height="'+(ry*2-20)+'" rx="12" fill="'+shade(M,.8)+'"/><circle cx="'+(cx-rx)+'" cy="'+cy+'" r="9" fill="'+dark+'"/><circle cx="'+(cx+rx)+'" cy="'+cy+'" r="9" fill="'+dark+'"/>';
 }else{
   s+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="'+M+'"/>';
 }
 /* pattern */
 if(c.pattern==='blaze'&&c.species!=='lantern')s+='<path d="M'+(cx-13)+' '+(cy-ry+4)+' Q100 '+(cy-ry-6)+' '+(cx+13)+' '+(cy-ry+4)+' L'+(cx+9)+' '+(cy+ry-14)+' Q100 '+(cy+ry-4)+' '+(cx-9)+' '+(cy+ry-14)+'Z" fill="#f4f4f4" opacity=".9"/>';
 if(c.pattern==='spots')s+='<circle cx="'+(cx-rx+22)+'" cy="'+(cy-18)+'" r="13" fill="'+dark+'" opacity=".8"/><circle cx="'+(cx+rx-18)+'" cy="'+(cy+22)+'" r="10" fill="'+dark+'" opacity=".8"/><circle cx="'+(cx+30)+'" cy="'+(cy-ry+20)+'" r="8" fill="'+dark+'" opacity=".8"/>';
 if(c.pattern==='stripes')s+='<path d="M'+(cx-rx+8)+' '+(cy-24)+' Q100 '+(cy-12)+' '+(cx+rx-8)+' '+(cy-24)+' M'+(cx-rx+6)+' '+(cy+8)+' Q100 '+(cy+20)+' '+(cx+rx-6)+' '+(cy+8)+'" stroke="'+dark+'" stroke-width="7" fill="none" opacity=".65"/>';
 if(c.pattern==='stars')s+='<path d="M'+(cx-38)+' '+(cy-30)+' l3 7 7 1 -5 5 1 7 -6-3 -6 3 1-7 -5-5 7-1Z" fill="#ffd88a"/><path d="M'+(cx+34)+' '+(cy+18)+' l2.4 5.6 5.6.8 -4 4 .8 5.6 -4.8-2.4 -4.8 2.4 .8-5.6 -4-4 5.6-.8Z" fill="#ffd88a"/>';
 if(c.pattern==='circuit')s+='<path d="M'+(cx-rx+14)+' '+cy+' h22 v18 h16 M'+(cx+rx-14)+' '+(cy-20)+' h-20 v-14" stroke="#22f0ff" stroke-width="3" fill="none"/><circle cx="'+(cx-24)+'" cy="'+(cy+18)+'" r="4" fill="#22f0ff"/><circle cx="'+(cx+30)+'" cy="'+(cy-34)+'" r="4" fill="#22f0ff"/>';
 /* muzzle / nose */
 var my=cy+22;
 if(c.nose==='snout'||c.species==='dog')s+='<ellipse cx="'+cx+'" cy="'+my+'" rx="30" ry="21" fill="'+light+'"/><ellipse cx="'+cx+'" cy="'+(my-8)+'" rx="11" ry="8" fill="#2a2113"/>';
 else if(c.nose==='button')s+='<circle cx="'+cx+'" cy="'+(cy+12)+'" r="7" fill="'+A+'"/>';
 else if(c.nose==='beak'||c.species==='owl')s+='<path d="M'+(cx-12)+' '+(cy+8)+' L'+(cx+12)+' '+(cy+8)+' L100 '+(cy+26)+'Z" fill="#e8a33d"/>';
 else if(c.nose==='natural'&&c.species==='human')s+='<path d="M100 '+(cy+2)+' Q106 '+(cy+14)+' 99 '+(cy+18)+'" stroke="'+dark+'" stroke-width="4" fill="none" stroke-linecap="round"/>';
 else if(c.nose==='natural'&&c.species==='cat')s+='<path d="M'+(cx-7)+' '+(cy+12)+' L'+(cx+7)+' '+(cy+12)+' L100 '+(cy+20)+'Z" fill="#b5533c"/><path d="M'+(cx-rx+10)+' '+(cy+16)+' L'+(cx-24)+' '+(cy+20)+' M'+(cx-rx+12)+' '+(cy+28)+' L'+(cx-24)+' '+(cy+26)+' M'+(cx+rx-10)+' '+(cy+16)+' L'+(cx+24)+' '+(cy+20)+' M'+(cx+rx-12)+' '+(cy+28)+' L'+(cx+24)+' '+(cy+26)+'" stroke="#f4f4f4" stroke-width="2.5" opacity=".8"/>';
 /* eyes */
 var ey=cy-12,ex=26,eye='';
 function dot(x,y,r,f){return'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(f||'#1c1410')+'"/>'}
 if(c.eyes==='bright')eye=dot(cx-ex,ey,7)+dot(cx+ex,ey,7)+dot(cx-ex+2,ey-2,2.4,'#fff')+dot(cx+ex+2,ey-2,2.4,'#fff');
 else if(c.eyes==='sleepy')eye='<path d="M'+(cx-ex-9)+' '+ey+' Q'+(cx-ex)+' '+(ey+7)+' '+(cx-ex+9)+' '+ey+' M'+(cx+ex-9)+' '+ey+' Q'+(cx+ex)+' '+(ey+7)+' '+(cx+ex+9)+' '+ey+'" stroke="#1c1410" stroke-width="4.5" fill="none" stroke-linecap="round"/>';
 else if(c.eyes==='wink')eye=dot(cx-ex,ey,7)+dot(cx-ex+2,ey-2,2.4,'#fff')+'<path d="M'+(cx+ex-9)+' '+ey+' Q'+(cx+ex)+' '+(ey+6)+' '+(cx+ex+9)+' '+ey+'" stroke="#1c1410" stroke-width="4.5" fill="none" stroke-linecap="round"/>';
 else if(c.eyes==='star')eye='<path d="M'+(cx-ex)+' '+(ey-10)+' l3 7 7 1 -5 5 1 7 -6-3 -6 3 1-7 -5-5 7-1Z" fill="#e8a33d"/><path d="M'+(cx+ex)+' '+(ey-10)+' l3 7 7 1 -5 5 1 7 -6-3 -6 3 1-7 -5-5 7-1Z" fill="#e8a33d"/>';
 else if(c.eyes==='heart')eye='<path d="M'+(cx-ex)+' '+(ey+8)+' C'+(cx-ex-13)+' '+(ey-4)+' '+(cx-ex-5)+' '+(ey-13)+' '+(cx-ex)+' '+(ey-5)+' C'+(cx-ex+5)+' '+(ey-13)+' '+(cx-ex+13)+' '+(ey-4)+' '+(cx-ex)+' '+(ey+8)+'Z" fill="#c23b4e"/><path d="M'+(cx+ex)+' '+(ey+8)+' C'+(cx+ex-13)+' '+(ey-4)+' '+(cx+ex-5)+' '+(ey-13)+' '+(cx+ex)+' '+(ey-5)+' C'+(cx+ex+5)+' '+(ey-13)+' '+(cx+ex+13)+' '+(ey-4)+' '+(cx+ex)+' '+(ey+8)+'Z" fill="#c23b4e"/>';
 else if(c.eyes==='visor')eye='<rect x="'+(cx-46)+'" y="'+(ey-13)+'" width="92" height="26" rx="13" fill="#141a28"/><rect x="'+(cx-38)+'" y="'+(ey-6)+'" width="34" height="7" rx="3.5" fill="#22f0ff"/>';
 else if(c.eyes==='glow')eye='<circle cx="'+(cx-ex)+'" cy="'+ey+'" r="11" fill="#ffd88a" opacity=".45"/><circle cx="'+(cx+ex)+'" cy="'+ey+'" r="11" fill="#ffd88a" opacity=".45"/>'+dot(cx-ex,ey,6,'#ffe9a8')+dot(cx+ex,ey,6,'#ffe9a8');
 s+=eye;
 /* mouth */
 var moy=(c.nose==='snout'||c.species==='dog')?my+12:cy+36,mouth='';
 if(c.mouth==='grin')mouth='<path d="M'+(cx-20)+' '+moy+' Q100 '+(moy+20)+' '+(cx+20)+' '+moy+' Q100 '+(moy+8)+' '+(cx-20)+' '+moy+'Z" fill="#5a2c22"/><path d="M'+(cx-16)+' '+(moy+2)+' h32 l-3 7 h-26Z" fill="#fff"/>';
 else if(c.mouth==='smile')mouth='<path d="M'+(cx-18)+' '+moy+' Q100 '+(moy+16)+' '+(cx+18)+' '+moy+'" stroke="#3a2418" stroke-width="5" fill="none" stroke-linecap="round"/>';
 else if(c.mouth==='smirk')mouth='<path d="M'+(cx-14)+' '+(moy+4)+' Q'+(cx+8)+' '+(moy+12)+' '+(cx+20)+' '+moy+'" stroke="#3a2418" stroke-width="5" fill="none" stroke-linecap="round"/>';
 else if(c.mouth==='fangs')mouth='<path d="M'+(cx-18)+' '+moy+' Q100 '+(moy+14)+' '+(cx+18)+' '+moy+'" stroke="#3a2418" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M'+(cx-12)+' '+(moy+6)+' l4 12 5-10Z M'+(cx+12)+' '+(moy+6)+' l-4 12 -5-10Z" fill="#fff"/>';
 else if(c.mouth==='open')mouth='<ellipse cx="100" cy="'+(moy+6)+'" rx="13" ry="16" fill="#5a2c22"/><ellipse cx="100" cy="'+(moy+14)+'" rx="8" ry="7" fill="#c26a7a"/>';
 else if(c.mouth==='flat')mouth='<path d="M'+(cx-14)+' '+(moy+6)+' h28" stroke="#3a2418" stroke-width="5" stroke-linecap="round"/>';
 else if(c.mouth==='gold')mouth='<path d="M'+(cx-20)+' '+moy+' Q100 '+(moy+20)+' '+(cx+20)+' '+moy+' Q100 '+(moy+8)+' '+(cx-20)+' '+moy+'Z" fill="#5a2c22"/><rect x="'+(cx-4)+'" y="'+(moy+2)+'" width="10" height="8" fill="#ffd84d"/>';
 s+=mouth;
 /* hat / hair */
 if(c.hat==='bandana')s+='<path d="M'+(cx-rx+2)+' '+(cy-ry+26)+' Q100 '+(cy-ry-16)+' '+(cx+rx-2)+' '+(cy-ry+26)+' L'+(cx+rx-8)+' '+(cy-ry+40)+' Q100 '+(cy-ry+8)+' '+(cx-rx+8)+' '+(cy-ry+40)+'Z" fill="'+A+'"/><circle cx="'+(cx+rx-14)+'" cy="'+(cy-ry+34)+'" r="7" fill="'+shade(A,.75)+'"/>';
 else if(c.hat==='cap')s+='<path d="M'+(cx-rx+6)+' '+(cy-ry+30)+' Q100 '+(cy-ry-22)+' '+(cx+rx-6)+' '+(cy-ry+30)+'Z" fill="'+CL+'"/><rect x="'+(cx+rx-26)+'" y="'+(cy-ry+22)+'" width="44" height="11" rx="5" fill="'+shade(CL,.7)+'"/>';
 else if(c.hat==='mohawk')s+='<path d="M92 '+(cy-ry+16)+' L96 '+(cy-ry-34)+' L104 '+(cy-ry-12)+' L108 '+(cy-ry-38)+' L112 '+(cy-ry+16)+' Q100 '+(cy-ry+4)+' 92 '+(cy-ry+16)+'Z" fill="'+A+'"/>';
 else if(c.hat==='crown')s+='<path d="M'+(cx-36)+' '+(cy-ry+18)+' L'+(cx-38)+' '+(cy-ry-22)+' L'+(cx-14)+' '+(cy-ry-2)+' L100 '+(cy-ry-30)+' L'+(cx+14)+' '+(cy-ry-2)+' L'+(cx+38)+' '+(cy-ry-22)+' L'+(cx+36)+' '+(cy-ry+18)+'Z" fill="#ffd84d" stroke="#c98a1c" stroke-width="3"/><circle cx="100" cy="'+(cy-ry+6)+'" r="6" fill="#c23b4e"/>';
 else if(c.hat==='halo')s+='<ellipse cx="100" cy="'+(cy-ry-22)+'" rx="34" ry="10" fill="none" stroke="#ffe9a8" stroke-width="6"/>';
 else if(c.hat==='general')s+='<path d="M'+(cx-rx+4)+' '+(cy-ry+28)+' Q100 '+(cy-ry-14)+' '+(cx+rx-4)+' '+(cy-ry+28)+' L'+(cx+rx-10)+' '+(cy-ry+40)+' Q100 '+(cy-ry+10)+' '+(cx-rx+10)+' '+(cy-ry+40)+'Z" fill="#3a4a3a"/><path d="M'+(cx-40)+' '+(cy-ry+22)+' l2.4 5.6 5.6.8 -4 4 .8 5.6 -4.8-2.4 -4.8 2.4 .8-5.6 -4-4 5.6-.8Z M'+(cx+40)+' '+(cy-ry+22)+' l2.4 5.6 5.6.8 -4 4 .8 5.6 -4.8-2.4 -4.8 2.4 .8-5.6 -4-4 5.6-.8Z" fill="#ffd84d"/>';
 else if(c.hat==='bunny')s+='<ellipse cx="'+(cx-28)+'" cy="'+(cy-ry-30)+'" rx="12" ry="38" fill="#e8e0d0" transform="rotate(-9 '+(cx-28)+' '+(cy-ry-30)+')"/><ellipse cx="'+(cx+28)+'" cy="'+(cy-ry-30)+'" rx="12" ry="38" fill="#e8e0d0" transform="rotate(9 '+(cx+28)+' '+(cy-ry-30)+')"/>';
 /* accessory */
 if(c.accessory==='chain')s+='<path d="M72 146 Q100 176 128 146" fill="none" stroke="#ffd84d" stroke-width="7" stroke-dasharray="8 4"/><circle cx="100" cy="168" r="9" fill="#ffd84d"/>';
 else if(c.accessory==='glasses')s+='<circle cx="'+(cx-ex)+'" cy="'+ey+'" r="17" fill="none" stroke="#2a2113" stroke-width="4"/><circle cx="'+(cx+ex)+'" cy="'+ey+'" r="17" fill="none" stroke="#2a2113" stroke-width="4"/><path d="M'+(cx-ex+17)+' '+ey+' h'+(2*ex-34)+'" stroke="#2a2113" stroke-width="4"/>';
 else if(c.accessory==='shades')s+='<rect x="'+(cx-48)+'" y="'+(ey-13)+'" width="42" height="26" rx="9" fill="#14141c"/><rect x="'+(cx+6)+'" y="'+(ey-13)+'" width="42" height="26" rx="9" fill="#14141c"/><path d="M'+(cx-6)+' '+ey+' h12" stroke="#14141c" stroke-width="6"/>';
 else if(c.accessory==='earring')s+='<circle cx="'+(cx+rx-2)+'" cy="'+(cy+22)+'" r="7" fill="none" stroke="#ffd84d" stroke-width="4"/>';
 else if(c.accessory==='scarf')s+='<rect x="64" y="136" width="72" height="20" rx="10" fill="'+A+'"/><rect x="116" y="150" width="18" height="38" rx="7" fill="'+shade(A,.85)+'"/>';
 else if(c.accessory==='mask')s+='<ellipse cx="'+(cx+52)+'" cy="'+(cy-ry-8)+'" rx="11" ry="34" fill="#e8e0d0" transform="rotate(16 '+(cx+52)+' '+(cy-ry-8)+')"/><ellipse cx="'+(cx-52)+'" cy="'+(cy-ry-8)+'" rx="11" ry="34" fill="#e8e0d0" transform="rotate(-16 '+(cx-52)+' '+(cy-ry-8)+')"/><path d="M'+(cx-rx+8)+' '+(cy-ry+30)+' Q100 '+(cy-ry-2)+' '+(cx+rx-8)+' '+(cy-ry+30)+' L'+(cx+rx-16)+' '+(cy-2)+' Q100 '+(cy+16)+' '+(cx-rx+16)+' '+(cy-2)+'Z" fill="#e8e0d0" opacity=".92"/><circle cx="'+(cx-ex)+'" cy="'+(cy-16)+'" r="8" fill="#1c1410"/><circle cx="'+(cx+ex)+'" cy="'+(cy-16)+'" r="8" fill="#1c1410"/>';
 /* hand-painted shading, highlights, brushwork (all species) */
 var fur='';
 if(c.species==='dog'||c.species==='cat'||c.species==='rabbit'||c.species==='owl'){
   fur='<path d="M'+(cx-rx+16)+' '+(cy-28)+' q10 8 8 20 M'+(cx+rx-16)+' '+(cy-28)+' q-10 8-8 20 M'+(cx-rx+22)+' '+(cy+18)+' q9 6 8 16 M'+(cx+rx-22)+' '+(cy+18)+' q-9 6-8 16" stroke="'+dark+'" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".28"/>'
      +'<path d="M'+(cx-34)+' '+(cy-ry+16)+' q12-7 24-3 M'+(cx+12)+' '+(cy-ry+13)+' q12-4 22 3" stroke="#fff8ea" stroke-width="4" fill="none" stroke-linecap="round" opacity=".30"/>';
 }
 if(c.species==='owl')fur+='<path d="M'+(cx-36)+' '+(cy+34)+' q12 10 24 0 q12 10 24 0 M'+(cx-30)+' '+(cy+48)+' q10 8 20 0 q10 8 20 0" stroke="'+dark+'" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".35"/>';
 if(c.species==='robot'||c.species==='lantern')fur='<path d="M'+(cx-rx+12)+' '+(cy-ry+18)+' h'+(rx*2-24)+' M'+(cx-rx+12)+' '+(cy+ry-16)+' h'+(rx*2-24)+'" stroke="#fff8ea" stroke-width="3" stroke-linecap="round" opacity=".28"/>'
   +'<ellipse cx="'+(cx-24)+'" cy="'+(cy-30)+'" rx="30" ry="16" fill="#fff8ea" opacity=".20" filter="url(#'+uid+'s)" transform="rotate(-18 '+(cx-24)+' '+(cy-30)+')"/>';
 if(c.species==='mushroom')fur='<path d="M'+(cx-rx-4)+' '+(cy-30)+' Q100 '+(cy-ry-38)+' '+(cx+rx+4)+' '+(cy-30)+'" stroke="#fff0d8" stroke-width="6" fill="none" stroke-linecap="round" opacity=".35"/>'
   +'<ellipse cx="'+(cx-30)+'" cy="'+(cy-52)+'" rx="34" ry="13" fill="#fff8ea" opacity=".22" filter="url(#'+uid+'s)" transform="rotate(-14 '+(cx-30)+' '+(cy-52)+')"/>';
 if(c.species==='human')fur='<ellipse cx="'+(cx-36)+'" cy="'+(cy+24)+'" rx="14" ry="8" fill="'+A+'" opacity=".28" filter="url(#'+uid+'s)"/><ellipse cx="'+(cx+36)+'" cy="'+(cy+24)+'" rx="14" ry="8" fill="'+A+'" opacity=".28" filter="url(#'+uid+'s)"/>';
 s+='<ellipse cx="'+(cx-28)+'" cy="'+(cy-34)+'" rx="42" ry="26" fill="#fff8ea" opacity=".20" filter="url(#'+uid+'s)" transform="rotate(-20 '+(cx-28)+' '+(cy-34)+')"/>'
   +'<ellipse cx="'+(cx+38)+'" cy="'+(cy+42)+'" rx="44" ry="34" fill="#1c1006" opacity=".20" filter="url(#'+uid+'s)"/>'
   +'<ellipse cx="100" cy="196" rx="74" ry="18" fill="#140d06" opacity=".28" filter="url(#'+uid+'s)"/>'
   +fur
   +'<path d="M28 168 q36-12 68-4 M104 178 q34-8 66 2 M36 34 q28-12 54-8" stroke="#fff8ea" stroke-width="5" fill="none" stroke-linecap="round" opacity=".10"/>'
   +'<path d="M24 140 q30 10 58 6 M118 150 q30 6 56-4" stroke="#140d06" stroke-width="6" fill="none" stroke-linecap="round" opacity=".12"/>';
 /* frame */
 var frames={plain:'<rect x="3" y="3" width="194" height="194" rx="26" fill="none" stroke="#2c3550" stroke-width="5"/>',
  gold:'<rect x="4" y="4" width="192" height="192" rx="26" fill="none" stroke="#e8a33d" stroke-width="8"/>',
  neon:'<rect x="4" y="4" width="192" height="192" rx="26" fill="none" stroke="#22f0ff" stroke-width="5"/><rect x="11" y="11" width="178" height="178" rx="21" fill="none" stroke="#ff3dc8" stroke-width="3"/>',
  wood:'<rect x="5" y="5" width="190" height="190" rx="18" fill="none" stroke="#7a5a34" stroke-width="11"/>',
  mask:'<rect x="4" y="4" width="192" height="192" rx="26" fill="none" stroke="#e8a33d" stroke-width="7"/><ellipse cx="100" cy="8" rx="10" ry="20" fill="#e8e0d0"/><ellipse cx="122" cy="10" rx="9" ry="17" fill="#e8e0d0" transform="rotate(18 122 10)"/>'};
 s+=frames[c.frame]||frames.plain;
 s=s.split('fill="'+M+'"').join('fill="url(#'+uid+'m)"')
    .split('fill="'+A+'"').join('fill="url(#'+uid+'a)"')
    .split('fill="'+CL+'"').join('fill="url(#'+uid+'c)"');
 var speck='',seed=19;
 for(var i=0;i<42;i++){seed=(seed*37+11)%997;var sx=6+seed%188;seed=(seed*41+7)%991;var sy=6+seed%188;speck+='<circle cx="'+sx+'" cy="'+sy+'" r="'+(0.7+(i%3)*0.45)+'" fill="'+(i%3?'#fff3da':'#2a1a0c')+'" opacity=".16"/>'}
 return '<svg viewBox="0 0 200 200" role="img" aria-label="'+esc(c.name||'Your avatar')+'" xmlns="http://www.w3.org/2000/svg">'+defs
  +'<g clip-path="url(#'+uid+'clip)"><g filter="url(#'+uid+'w)">'+s+'</g>'
  +'<rect width="200" height="200" fill="url(#'+uid+'v)" pointer-events="none"/>'
  +speck
  +'<rect width="200" height="200" filter="url(#'+uid+'p)" opacity=".34" pointer-events="none" style="mix-blend-mode:overlay"/></g>'
  +'</svg>';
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

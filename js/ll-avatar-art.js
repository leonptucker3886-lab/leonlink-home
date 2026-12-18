/* LeonLink Avatar art: friendly Mii / Facebook-style character.
   Same options, prices and saves as before; only the art changed.
   Portraits are front-facing, big-headed, glossy and clean, with soft
   gradients instead of grunge filters so they read well at 26px too. */
(function(){
'use strict';
function art(c,esc){
 var M=c.main,A=c.accent,CL=c.cloth,BG=c.bgc;
 function shade(hex,f){var n=parseInt(hex.slice(1),16),r=Math.min(255,Math.max(0,Math.round(((n>>16)&255)*f))),g=Math.min(255,Math.max(0,Math.round(((n>>8)&255)*f))),b=Math.min(255,Math.max(0,Math.round((n&255)*f)));return'rgb('+r+','+g+','+b+')'}
 if(!/^#[0-9a-fA-F]{6}$/.test(M))M='#c98a5a';
 if(!/^#[0-9a-fA-F]{6}$/.test(A))A='#b5533c';
 if(!/^#[0-9a-fA-F]{6}$/.test(CL))CL='#4a7a8a';
 if(!/^#[0-9a-fA-F]{6}$/.test(BG))BG='#1c2438';
 var dark=shade(M,.68),darker=shade(M,.48),light=shade(M,1.16),pale=shade(M,1.44);
 var aDark=shade(A,.64),aLight=shade(A,1.32),cDark=shade(CL,.58),cLight=shade(CL,1.26);
 var uid='ava'+(++art.n||(art.n=1));
 var fs={round:[1,1],oval:[.93,1.08],square:[1.04,.96],long:[.88,1.13],wide:[1.12,.9]}[c.face]||[1,1];
 var sp=c.species;
 var fy=sp==='mushroom'?10:sp==='owl'?2:0;
 var ey=86+fy,ex=24,my=108+fy,mt=my+13,mf=sp==='mushroom'?.55:1;
 var irisL=sp==='robot'?'#a8f8ff':sp==='lantern'?'#ffe2a4':'#a47244';
 var irisM=sp==='robot'?'#1fd0ea':sp==='lantern'?'#f0a03c':'#6b4226';
 var irisD=sp==='robot'?'#0a6c84':sp==='lantern'?'#9a5410':'#2e1a0d';
 function E(x,y,rx,ry,f,o){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'"'+(o?' opacity="'+o+'"':'')+'/>'}
 function Ci(x,y,r,f,o){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"'+(o?' opacity="'+o+'"':'')+'/>'}
 function P(d,f,o){return '<path d="'+d+'" fill="'+f+'"'+(o?' opacity="'+o+'"':'')+'/>'}
 function S(d,col,w,o){return '<path d="'+d+'" stroke="'+col+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"'+(o?' opacity="'+o+'"':'')+'/>'}
 function R(x,y,w,h,rx,f,o){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+f+'"'+(o?' opacity="'+o+'"':'')+'/>'}
 function star(x,y,r,f,o){return P('M'+x+' '+(y-r)+' L'+(x+r*.3)+' '+(y-r*.3)+' L'+(x+r)+' '+(y-r*.12)+' L'+(x+r*.42)+' '+(y+r*.32)+' L'+(x+r*.62)+' '+(y+r)+' L'+x+' '+(y+r*.55)+' L'+(x-r*.62)+' '+(y+r)+' L'+(x-r*.42)+' '+(y+r*.32)+' L'+(x-r)+' '+(y-r*.12)+' L'+(x-r*.3)+' '+(y-r*.3)+' Z',f,o)}
 var rectHead=sp==='robot'?{x:46,y:34,w:108,h:112,rx:34}:sp==='lantern'?{x:54,y:44,w:92,h:100,rx:20}:null;
 var headPath={
  dog:'M100 32 C134 32 156 52 156 86 C156 120 131 146 100 146 C69 146 44 120 44 86 C44 52 66 32 100 32 Z',
  human:'M100 32 C134 32 156 52 156 86 C156 120 131 146 100 146 C69 146 44 120 44 86 C44 52 66 32 100 32 Z',
  rabbit:'M100 34 C132 34 154 54 154 88 C154 120 130 146 100 146 C70 146 46 120 46 88 C46 54 68 34 100 34 Z',
  cat:'M100 36 C130 36 152 54 153 86 C154 120 131 146 100 146 C69 146 46 120 47 86 C48 54 70 36 100 36 Z',
  owl:'M100 30 C136 30 158 54 156 90 C154 124 130 146 100 146 C70 146 46 124 44 90 C42 54 64 30 100 30 Z',
  mushroom:'M68 74 C68 62 82 56 100 56 C118 56 132 62 132 74 L132 120 C132 138 118 146 100 146 C82 146 68 138 68 120 Z'
 }[sp]||'M100 32 C134 32 156 52 156 86 C156 120 131 146 100 146 C69 146 44 120 44 86 C44 52 66 32 100 32 Z';
 var headBase,headClip;
 if(rectHead){
  var hf=sp==='lantern'?'#23232e':'url(#'+uid+'metal)';
  headBase=R(rectHead.x,rectHead.y,rectHead.w,rectHead.h,rectHead.rx,hf);
  headClip='<rect x="'+rectHead.x+'" y="'+rectHead.y+'" width="'+rectHead.w+'" height="'+rectHead.h+'" rx="'+rectHead.rx+'"/>';
 }else{
  headBase=P(headPath,'url(#'+uid+'skin)');
  headClip='<path d="'+headPath+'"/>';
 }
 var torsoPath='M30 200 C30 168 58 150 100 150 C142 150 170 168 170 200 Z';
 var defs='<defs>'
  +'<radialGradient id="'+uid+'skin" cx="34%" cy="24%" r="95%"><stop offset="0%" stop-color="'+shade(M,1.38)+'"/><stop offset="42%" stop-color="'+light+'"/><stop offset="76%" stop-color="'+M+'"/><stop offset="100%" stop-color="'+dark+'"/></radialGradient>'
  +'<radialGradient id="'+uid+'acc" cx="36%" cy="26%" r="92%"><stop offset="0%" stop-color="'+aLight+'"/><stop offset="60%" stop-color="'+A+'"/><stop offset="100%" stop-color="'+aDark+'"/></radialGradient>'
  +'<linearGradient id="'+uid+'cloth" x1="0" y1="0" x2=".6" y2="1"><stop offset="0%" stop-color="'+cLight+'"/><stop offset="45%" stop-color="'+CL+'"/><stop offset="100%" stop-color="'+cDark+'"/></linearGradient>'
  +'<linearGradient id="'+uid+'bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="'+shade(BG,1.6)+'"/><stop offset="55%" stop-color="'+BG+'"/><stop offset="100%" stop-color="'+shade(BG,.5)+'"/></linearGradient>'
  +'<radialGradient id="'+uid+'spot" cx="50%" cy="40%" r="62%"><stop offset="0%" stop-color="#fff6e0" stop-opacity=".28"/><stop offset="60%" stop-color="#fff6e0" stop-opacity=".06"/><stop offset="100%" stop-color="#fff6e0" stop-opacity="0"/></radialGradient>'
  +'<linearGradient id="'+uid+'gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff0b8"/><stop offset="45%" stop-color="#ffd84d"/><stop offset="100%" stop-color="#b97e14"/></linearGradient>'
  +'<linearGradient id="'+uid+'metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="'+shade(M,1.5)+'"/><stop offset="38%" stop-color="'+M+'"/><stop offset="74%" stop-color="'+dark+'"/><stop offset="100%" stop-color="'+shade(M,1.15)+'"/></linearGradient>'
  +'<linearGradient id="'+uid+'glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff8dc"/><stop offset="45%" stop-color="#ffd88a"/><stop offset="100%" stop-color="#e08a2c"/></linearGradient>'
  +'<radialGradient id="'+uid+'flame" cx="50%" cy="72%" r="62%"><stop offset="0%" stop-color="#fff3b0"/><stop offset="55%" stop-color="#ffb43c"/><stop offset="100%" stop-color="#f0621c"/></radialGradient>'
  +'<radialGradient id="'+uid+'iris" cx="40%" cy="34%" r="78%"><stop offset="0%" stop-color="'+irisL+'"/><stop offset="55%" stop-color="'+irisM+'"/><stop offset="100%" stop-color="'+irisD+'"/></radialGradient>'
  +'<linearGradient id="'+uid+'heart" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff6b7e"/><stop offset="100%" stop-color="#c22a44"/></linearGradient>'
  +'<clipPath id="'+uid+'clip"><rect width="200" height="200" rx="34"/></clipPath>'
  +'<clipPath id="'+uid+'tc"><path d="'+torsoPath+'"/></clipPath>'
  +'<clipPath id="'+uid+'hc">'+headClip+'</clipPath>'
  +'</defs>';
 /* ===== clean, bright backdrops built from the chosen backdrop color ===== */
 var scene='',sd=31,i,j;
 if(c.background==='night'){
  var st='';for(i=0;i<16;i++){sd=(sd*37+13)%997;var sx=6+sd%188;sd=(sd*41+7)%991;var sy=6+sd%96;st+=Ci(sx,sy,(.7+(i%3)*.5).toFixed(2),'#fff6da',.35+(i%4)*.15)}
  scene=st+Ci(160,32,15,'#f7ead0')+Ci(154,26,13,shade(BG,1.3),.75)
   +P('M0 200 V158 C36 140 70 154 104 152 C140 150 170 138 200 152 V200 Z',shade(BG,.5),.9)
   +P('M0 200 V176 C50 164 100 174 150 170 C176 168 190 174 200 172 V200 Z',shade(BG,.34),.9);
 }else if(c.background==='porch'){
  scene=S('M0 28 Q50 46 100 36 T200 28','#2a1c10',2.6,.55)
   +[28,72,120,164,190].map(function(x,k){var y=34+(k%2?9:3);return Ci(x,y,4.6,'#ffe9a8')+Ci(x,y,11,'#ffe9a8',.2)}).join('')
   +[14,180].map(function(x){return R(x,22,10,120,4,shade(BG,.55),.75)}).join('')
   +P('M0 200 V170 H200 V200 Z',shade(BG,.55),.9)
   +S('M0 180 H200 M0 192 H200','#000',2,.18);
 }else if(c.background==='pond'){
  scene=Ci(156,34,13,'#ffe9a8',.95)+Ci(156,34,26,'#ffe9a8',.2)
   +P('M0 200 V150 C50 142 150 142 200 150 V200 Z',shade(BG,.5),.85)
   +S('M24 164 q14-5 28 0 M126 176 q16-6 32 0 M58 186 q14-5 28 0','#dff4f6',2.6,.5)
   +E(34,180,14,5.4,'#3f7a52')+E(34,176,4,2.6,'#e8a7bd')+E(168,166,12,4.6,'#3f7a52')+E(98,192,11,4.2,'#3f7a52');
 }else if(c.background==='casino'){
  scene=Ci(34,40,10,'#22f0ff',.5)+Ci(58,64,14,'#ff3dc8',.3)+Ci(168,46,12,'#ff3dc8',.45)+Ci(146,72,8,'#ffd84d',.4)+Ci(18,88,6,'#ffd84d',.35)
   +S('M0 118 Q100 100 200 118','#ffd84d',2.6,.5)
   +P('M0 200 V162 C50 152 150 152 200 162 V200 Z',shade(BG,.42),.95)
   +S('M30 182 H170','#ff3dc8',2.4,.5)+S('M52 192 H148','#22f0ff',2.4,.45);
 }else if(c.background==='woods'){
  var st2='';for(j=0;j<10;j++){sd=(sd*37+13)%997;var fx=10+sd%180;sd=(sd*41+7)%991;var fyy=60+sd%70;st2+=Ci(fx,fyy,2.4,'#ffe9a8',.75)+Ci(fx,fyy,7,'#ffe9a8',.16)}
  scene=Ci(100,28,11,'#f7ead0',.85)
   +[[0,70,40],[26,48,34],[146,46,36],[172,66,38]].map(function(t){return P('M'+t[0]+' 200 L'+(t[0]+t[2]/2)+' '+t[1]+' L'+(t[0]+t[2])+' 200 Z','#132a1c',.8)}).join('')
   +[[14,100,30],[158,96,32]].map(function(t){return P('M'+t[0]+' 200 L'+(t[0]+t[2]/2)+' '+t[1]+' L'+(t[0]+t[2])+' 200 Z','#1c3a28')}).join('')
   +P('M0 200 V178 C60 168 140 168 200 178 V200 Z','#0e1f14')
   +st2;
 }else{
  scene='<circle cx="100" cy="94" r="84" fill="none" stroke="#ffd88a" stroke-width="2.4" opacity=".5"/><circle cx="100" cy="94" r="68" fill="none" stroke="#ffe9a8" stroke-width="1.6" opacity=".4"/><circle cx="100" cy="94" r="52" fill="none" stroke="#ffd88a" stroke-width="1.2" opacity=".3"/>'
   +[0,45,90,135,180,225,270,315].map(function(a){var r=a*Math.PI/180;return star(100+78*Math.cos(r),94+78*Math.sin(r),5,'#ffe27a',.75)}).join('')
   +P('M0 200 V176 C60 166 140 166 200 176 V200 Z',shade(BG,.45),.9);
 }
 var bg='<rect width="200" height="200" fill="url(#'+uid+'bg)"/>'+scene+'<rect width="200" height="200" fill="url(#'+uid+'spot)"/>';
/* ===== rounded neck, shoulders and outfit ===== */
 var neck=R(84,120,32,36,14,dark)+E(100,137,22,8,'#000',.18);
 var torso=P(torsoPath,'url(#'+uid+'cloth)');
 var seams=S('M54 168 C50 180 48 192 48 200 M146 168 C150 180 152 192 152 200',cDark,3,.5);
 var outfit='',capeBack='';
 if(c.outfit==='tee'){
  outfit=seams
   +P('M78 151 Q100 170 122 151 C116 146 108 148 100 155 C92 148 84 146 78 151 Z',cDark)
   +S('M78 151 Q100 170 122 151','#ffffff',2.4,.22)
   +R(89,164,22,27,9,aDark)+Ci(100,177,6.5,'#ffd88a')+Ci(100,177,3.4,'#ff9a2c');
 }else if(c.outfit==='flannel'){
  outfit='<g clip-path="url(#'+uid+'tc)">'
   +[46,70,94,118,142].map(function(x){return R(x,144,16,60,0,cDark,.42)}).join('')
   +[160,176,192].map(function(y){return R(24,y,152,9,0,cDark,.38)}).join('')
   +[60,84,108,132].map(function(x){return R(x,144,3,60,0,A,.55)}).join('')
   +'</g>'
   +P('M80 151 L100 172 L120 151 L110 146 L100 159 L90 146 Z',cDark)
   +[172,184,196].map(function(y){return Ci(100,y,2.8,'#f0e2c8')}).join('')
   +R(50,176,24,18,4,cDark,.55)+S('M50 183 H74',cLight,2,.5);
 }else if(c.outfit==='hoodie'){
  outfit=seams
   +P('M68 154 C72 138 86 132 100 138 C114 132 128 138 132 154 C122 160 110 160 100 153 C90 160 78 160 68 154 Z',cDark)
   +S('M88 156 Q86 170 90 182 M112 156 Q114 170 110 182','#f4ead6',3.4,.9)
   +Ci(90,182,3.4,'#f4ead6')+Ci(110,182,3.4,'#f4ead6')
   +P('M72 200 L82 180 H118 L128 200 Z',cDark)+S('M82 180 L72 200 M118 180 L128 200',shade(CL,.4),3,.6);
 }else if(c.outfit==='overalls'){
  outfit=R(70,138,14,34,5,shade(CL,.8))+R(116,138,14,34,5,shade(CL,.8))
   +P('M66 200 L70 156 H130 L134 200 Z',shade(CL,.8))
   +S('M70 156 H130 M100 156 V200',shade(CL,.5),2.4,.6)
   +Ci(77,168,4.6,'url(#'+uid+'gold)')+Ci(123,168,4.6,'url(#'+uid+'gold)')
   +R(84,178,32,20,5,cDark,.6)+S('M84 184 H116','#ffd88a',1.8,.7)
   +P('M84 148 L100 166 L116 148 L111 143 L100 156 L89 143 Z',A);
 }else if(c.outfit==='suit'){
  outfit=P('M78 150 L100 196 L122 150 L110 145 L100 160 L90 145 Z','#f6f1e6')
   +P('M78 150 L96 200 H72 C64 180 68 162 78 150 Z',cDark)
   +P('M122 150 L104 200 H128 C136 180 132 162 122 150 Z',cDark)
   +P('M95 156 H105 L103 190 H97 Z','url(#'+uid+'acc)')+P('M93 150 H107 L104 160 H96 Z',aDark)
   +S('M78 150 L100 196 L122 150','#d8cfbe',2,.8)
   +'<rect x="128" y="171" width="16" height="10" rx="2" fill="#f6f1e6" transform="rotate(-8 136 176)"/>'
   +Ci(100,197,2.6,'#1c1410',.7);
 }else if(c.outfit==='armor'){
  outfit=P('M44 200 C44 164 66 148 100 146 C134 148 156 164 156 200 Z','url(#'+uid+'metal)')
   +P('M64 156 C82 148 118 148 136 156 L132 200 H68 Z',shade(M,1.08),.5)
   +S('M100 150 V200 M58 176 C84 168 116 168 142 176 M64 190 C86 184 114 184 136 190',darker,3.2,.6)
   +Ci(100,170,11,'url(#'+uid+'gold)')+Ci(100,170,5.5,A)
   +Ci(62,162,4,'#e8eef4')+Ci(138,162,4,'#e8eef4')+Ci(62,192,3.4,'#e8eef4')+Ci(138,192,3.4,'#e8eef4')
   +P('M36 176 C42 156 60 146 74 148 L72 168 C56 168 46 176 40 190 Z',dark)
   +P('M164 176 C158 156 140 146 126 148 L128 168 C144 168 154 176 160 190 Z',dark);
 }else if(c.outfit==='cape'){
  capeBack=P('M38 200 C36 142 62 120 100 118 C138 120 164 142 162 200 Z',shade(CL,.45))
   +S('M56 136 C48 156 46 180 48 200 M144 136 C152 156 154 180 152 200',shade(CL,.3),4,.7);
  outfit=P('M78 150 Q100 166 122 150 L116 145 Q100 156 84 145 Z','url(#'+uid+'gold)')
   +Ci(100,160,7,'url(#'+uid+'gold)')+Ci(100,160,3.6,A)
   +S('M66 164 C60 176 58 188 58 200 M134 164 C140 176 142 188 142 200',shade(CL,.35),3.5,.6);
 }
 var chainAcc='';
 if(c.accessory==='chain'){
  chainAcc=S('M66 154 Q100 190 134 154','url(#'+uid+'gold)',8)
   +[76,88,100,112,124].map(function(x){var y=154+Math.round(28*(1-Math.pow((x-100)/34,2)));return Ci(x,y,4.4,'url(#'+uid+'gold)')}).join('')
   +Ci(100,184,11,'url(#'+uid+'gold)')+Ci(100,184,6,A)+E(96,180,3,2,'#ffffff',.7);
 }
 /* ===== head base, species anatomy, pattern and soft 3D shading ===== */
 var speciesMid='';
 if(sp==='dog'){
  speciesMid=E(72,106,20,15,pale,.5)+E(128,106,20,15,pale,.5);
 }else if(sp==='owl'){
  speciesMid=E(100-ex,ey,27,30,shade(M,1.36),.95)+E(100+ex,ey,27,30,shade(M,1.36),.95)
   +'<circle cx="'+(100-ex)+'" cy="'+ey+'" r="27" fill="none" stroke="'+dark+'" stroke-width="3.4" opacity=".5"/>'
   +'<circle cx="'+(100+ex)+'" cy="'+ey+'" r="27" fill="none" stroke="'+dark+'" stroke-width="3.4" opacity=".5"/>'
   +S('M56 58 Q72 42 94 50 M144 58 Q128 42 106 50',dark,4.4,.55);
 }else if(sp==='human'){
  speciesMid=P('M46 84 C44 48 68 30 100 30 C132 30 156 48 154 84 C148 64 136 54 116 50 C104 60 84 60 68 52 C58 58 50 68 46 84 Z',shade(A,.6))
   +S('M64 54 Q82 44 104 42 M110 42 Q130 44 144 58',shade(A,.4),3,.55)
   +E(64,110,13,8,A,.18)+E(136,110,13,8,A,.18);
 }else if(sp==='rabbit'){
  speciesMid=E(100,my+10,28,16,pale,.85);
 }else if(sp==='cat'){
  speciesMid=E(84,my+6,17,13,pale,.8)+E(116,my+6,17,13,pale,.8);
 }else if(sp==='robot'){
  speciesMid='<rect x="58" y="52" width="84" height="84" rx="24" fill="'+shade(M,.72)+'" stroke="'+darker+'" stroke-width="3"/>'
   +'<path d="M64 62 L86 130" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity=".14"/>'
   +[66,134].map(function(x){return [62,126].map(function(y){return Ci(x,y,3,'#e8eef4')+S('M'+(x-2)+' '+y+' h4',darker,1.4,.8)}).join('')}).join('')
   +R(84,42,32,8,4,A);
 }else if(sp==='lantern'){
  speciesMid='<rect x="60" y="54" width="80" height="80" rx="16" fill="url(#'+uid+'glass)"/>'
   +E(100,94,34,36,'#fff3c8',.6)
   +P('M100 62 C114 82 110 100 104 112 C102 117 100 118 100 118 C100 118 98 117 96 112 C90 100 86 82 100 62 Z','url(#'+uid+'flame)',.92)
   +P('M100 86 C106 96 104 108 100 112 C96 108 94 96 100 86 Z','#fff6c8',.95)
   +'<path d="M66 60 L82 128 M78 56 L94 130" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity=".3"/>'
   +R(50,40,100,16,8,'#23232e')+R(50,130,100,16,8,'#23232e')
   +S('M62 56 V132 M138 56 V132','#17171f',4,.9)
   +[62,100,138].map(function(x){return Ci(x,48,2.8,'#e2b85a')+Ci(x,138,2.8,'#e2b85a')}).join('')
   +S('M80 40 C84 16 116 16 120 40','#23232e',8)
   +E(100,46,26,7,'#ffd88a',.2);
 }else if(sp==='mushroom'){
  speciesMid=P('M18 80 C18 34 52 8 100 8 C148 8 182 34 182 80 C180 86 174 88 166 86 C140 78 120 74 100 74 C80 74 60 78 34 86 C26 88 20 86 18 80 Z','url(#'+uid+'acc)')
   +P('M20 82 C50 74 74 70 100 70 C126 70 150 74 180 82 C176 90 168 92 160 90 C136 84 118 80 100 80 C82 80 64 84 40 90 C32 92 24 90 20 82 Z','#f3e3c2')
   +E(60,44,14,10,'#fff6e4',.95)+E(118,30,17,11,'#fff6e4',.95)+E(152,56,10,7,'#fff6e4',.9)+E(38,60,8,5,'#fff6e4',.85)+E(92,60,9,6,'#fff6e4',.8)
   +S('M40 52 C62 24 92 14 124 16','#ffffff',6,.3);
 }
 var pat='';
 if(sp!=='lantern'){
  if(c.pattern==='blaze'&&sp!=='robot'&&sp!=='mushroom'){
   pat=P('M88 28 C94 22 106 22 112 28 L110 96 C106 122 104 134 100 142 C96 134 94 122 90 96 Z','#fbf7ee',.94)
    +S('M94 40 C96 80 98 116 99 134','#ffffff',3,.5);
  }else if(c.pattern==='spots'){
   pat=E(60,64,16,12,dark,.7)+E(140,102,14,11,dark,.65)+E(126,46,10,8,dark,.6)+E(70,130,9,7,dark,.5)+E(150,68,8,10,dark,.5);
  }else if(c.pattern==='stripes'){
   pat='<path d="M40 62 Q100 44 160 62 M38 88 Q100 72 162 88 M44 114 Q100 100 156 114" stroke="'+dark+'" stroke-width="8" fill="none" opacity=".32"/>'
    +'<path d="M84 30 q4 18 0 34 M100 28 q2 18 0 34 M116 30 q-4 18 0 34" stroke="'+dark+'" stroke-width="6" fill="none" opacity=".4"/>';
  }else if(c.pattern==='stars'){
   pat=[[62,58,12],[138,64,10],[72,124,9],[132,122,10],[100,42,8]].map(function(s){return star(s[0],s[1],s[2],'url(#'+uid+'gold)',.95)}).join('');
  }else if(c.pattern==='circuit'){
   pat='<path d="M52 78 h26 v20 h18 M148 62 h-24 v-16 M58 122 h22 v-14 M142 118 h-20 v14" stroke="#22f0ff" stroke-width="3.4" fill="none" opacity=".9"/>'
    +Ci(96,98,4.4,'#22f0ff')+Ci(124,46,4.4,'#22f0ff')+Ci(80,108,4,'#22f0ff')+Ci(122,132,4,'#22f0ff')
    +'<path d="M52 78 h26 v20 h18" stroke="#ffffff" stroke-width="1.2" fill="none" opacity=".6"/>';
  }
 }
 var patEl=pat?'<g clip-path="url(#'+uid+'hc)">'+pat+'</g>':'';
 var headShade='<g clip-path="url(#'+uid+'hc)">'+E(114,134,80,60,'#000',.1)+E(70,50,50,32,'#ffffff',.16)+E(100,150,36,12,'#000',.14)+'</g>';
 var rim=rectHead?'':S('M54 68 C46 98 58 124 78 138','#ffe9c4',5,.35)+S('M146 68 C154 98 142 124 122 138','#120b05',6,.18);
/* ===== ears, brows, glossy eyes, nose and mouth ===== */
 function earPair(kind){
  if(kind==='none')return '';
  var L='',Rr='';
  if(kind==='floppy'){
   L=P('M56 50 C30 46 18 76 26 104 C32 126 56 132 62 112 C66 96 62 66 56 50 Z','url(#'+uid+'skin)')
    +P('M52 62 C36 66 32 88 38 104 C42 114 52 112 54 98 C56 84 54 70 52 62 Z',dark,.45);
   Rr=P('M144 50 C170 46 182 76 174 104 C168 126 144 132 138 112 C134 96 138 66 144 50 Z','url(#'+uid+'skin)')
    +P('M148 62 C164 66 168 88 162 104 C158 114 148 112 146 98 C144 84 146 70 148 62 Z',dark,.45);
  }else if(kind==='pointy'){
   L=P('M60 64 C50 44 38 24 28 10 C50 14 74 28 86 44 C78 54 68 60 60 64 Z','url(#'+uid+'skin)')
    +P('M60 56 C52 42 42 28 36 20 C50 26 64 36 72 46 Z',A,.55);
   Rr=P('M140 64 C150 44 162 24 172 10 C150 14 126 28 114 44 C122 54 132 60 140 64 Z','url(#'+uid+'skin)')
    +P('M140 56 C148 42 158 28 164 20 C150 26 136 36 128 46 Z',A,.55);
  }else if(kind==='long'){
   L=P('M80 52 C64 24 62 4 78 4 C94 4 96 30 92 52 Z','url(#'+uid+'skin)')
    +P('M81 46 C71 26 70 12 79 12 C88 12 88 30 86 46 Z','#f2a8bd',.85);
   Rr=P('M120 52 C136 24 138 4 122 4 C106 4 104 30 108 52 Z','url(#'+uid+'skin)')
    +P('M119 46 C129 26 130 12 121 12 C112 12 112 30 114 46 Z','#f2a8bd',.85);
  }else if(kind==='horns'){
   L=P('M60 52 C40 48 24 30 24 10 C40 22 58 26 70 40 Z','#efe2c8')+S('M36 32 q10 4 20 2 M42 18 q8 6 16 6','#b8a67e',3,.8);
   Rr=P('M140 52 C160 48 176 30 176 10 C160 22 142 26 130 40 Z','#efe2c8')+S('M164 32 q-10 4-20 2 M158 18 q-8 6-16 6','#b8a67e',3,.8);
  }else if(kind==='antenna'){
   return S('M100 36 C98 20 90 12 80 8',dark,6)+S('M100 36 C102 20 110 12 120 8',dark,6)
    +Ci(80,8,8,'url(#'+uid+'gold)')+Ci(120,8,8,'url(#'+uid+'gold)')+Ci(80,8,14,'#ffd88a',.2)+Ci(120,8,14,'#ffd88a',.2);
  }else if(kind==='natural'){
   if(sp==='dog')return earPair('floppy');
   if(sp==='cat'||sp==='owl')return earPair('pointy');
   if(sp==='rabbit')return earPair('long');
   if(sp==='human')return E(46,92,8,13,'url(#'+uid+'skin)')+E(154,92,8,13,'url(#'+uid+'skin)')+S('M44 86 q4 6 1 12 M156 86 q-4 6-1 12',dark,2.4,.5);
   if(sp==='robot')return R(34,76,16,32,8,shade(M,.72))+Ci(42,92,5,'#22f0ff',.9)+R(150,76,16,32,8,shade(M,.72))+Ci(158,92,5,'#22f0ff',.9);
   if(sp==='lantern')return S('M48 76 C34 84 34 108 48 116','#23232e',8)+S('M152 76 C166 84 166 108 152 116','#23232e',8);
   return '';
  }
  return L+Rr;
 }
 var ears=c.ears==='none'?'':earPair(c.ears);
 var browCol=sp==='human'?shade(A,.42):darker;
 var brOff=c.eyes==='wink'?4:0;
 var brows=(c.eyes==='visor'||sp==='lantern'||sp==='robot')?'':
  S('M'+(100-ex-11)+' '+(ey-23)+' Q'+(100-ex)+' '+(ey-29)+' '+(100-ex+11)+' '+(ey-23)+'',browCol,4.8,.85)
  +S('M'+(100+ex-11)+' '+(ey-23-brOff)+' Q'+(100+ex)+' '+(ey-29-brOff)+' '+(100+ex+11)+' '+(ey-23-brOff)+'',browCol,4.8,.85);
 function eyeOne(x,kind){
  if(kind==='sleepy')return S('M'+(x-12)+' '+ey+' Q'+x+' '+(ey+9)+' '+(x+12)+' '+ey,'#2a1a12',4.8)
   +S('M'+(x-8)+' '+(ey+5)+' l-3 5 M'+x+' '+(ey+7)+' v6 M'+(x+8)+' '+(ey+5)+' l3 5','#2a1a12',3,.8);
  if(kind==='star')return star(x,ey,16,'url(#'+uid+'gold)')+Ci(x,ey,3.2,'#7a4a00')+Ci(x-5,ey-6,2.4,'#ffffff',.7);
  if(kind==='heart')return P('M'+x+' '+(ey+13)+' C'+(x-20)+' '+(ey-3)+' '+(x-10)+' '+(ey-17)+' '+x+' '+(ey-7)+' C'+(x+10)+' '+(ey-17)+' '+(x+20)+' '+(ey-3)+' '+x+' '+(ey+13)+' Z','url(#'+uid+'heart)')+E(x-6,ey-7,4,6,'#ffffff',.6);
  if(kind==='glow')return Ci(x,ey,18,'#ffd88a',.3)+Ci(x,ey,10,'#ffe9a8')+Ci(x,ey,4.5,'#fffdf0');
  return E(x,ey,12.5,15,'#fffdf6')
   +Ci(x,ey+1.5,9.2,'url(#'+uid+'iris)')+Ci(x,ey+1.5,4.6,'#160d07')
   +Ci(x-3.4,ey-3.6,3.2,'#ffffff')+Ci(x+3.6,ey+5.4,1.6,'#ffffff',.9)
   +S('M'+(x-12.5)+' '+(ey-4)+' Q'+x+' '+(ey-18)+' '+(x+12.5)+' '+(ey-4),'#2a1a12',4.2)
   +S('M'+(x-10)+' '+(ey+10)+' Q'+x+' '+(ey+15)+' '+(x+10)+' '+(ey+10)+'',dark,2.2,.35);
 }
 var eyes='';
 if(c.eyes==='visor'){
  var eg=sp==='robot'?'#22f0ff':'#8ef2ff';
  eyes='<rect x="44" y="'+(ey-18)+'" width="112" height="36" rx="18" fill="#101623"/>'
   +'<rect x="44" y="'+(ey-18)+'" width="112" height="36" rx="18" fill="none" stroke="#2c3a58" stroke-width="3"/>'
   +R(64,ey-4,24,9,4.5,eg)+R(112,ey-4,24,9,4.5,eg)
   +'<path d="M56 '+(ey-10)+' l20 18 M112 '+(ey-10)+' l20 18" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".25"/>';
 }else if(c.eyes==='wink'){
  eyes=eyeOne(100-ex,'bright')+eyeOne(100+ex,'sleepy');
 }else{
  eyes=eyeOne(100-ex,c.eyes)+eyeOne(100+ex,c.eyes);
 }
 if(sp==='owl'&&c.eyes==='bright'){
  eyes=[100-ex,100+ex].map(function(x){
   return Ci(x,ey,16,'#fffdf6')+Ci(x,ey,11.5,'url(#'+uid+'iris)')+Ci(x,ey,5.6,'#160d07')+Ci(x-4,ey-5,3.4,'#ffffff')+Ci(x+4,ey+5,1.8,'#ffffff',.85);
  }).join('');
 }
 var nose='';
 if(sp==='lantern'||c.nose==='none'){
  nose='';
 }else if(sp==='owl'||c.nose==='beak'){
  nose=P('M100 '+(my-16)+' Q115 '+(my-4)+' 100 '+(my+13)+' Q85 '+(my-4)+' 100 '+(my-16)+' Z','url(#'+uid+'gold)')
   +S('M100 '+(my-13)+' V'+(my+10),'#9a6412',2.4,.7)+E(94,my-6,4,2.4,'#ffffff',.5);
 }else if(sp==='robot'){
  nose='<rect x="88" y="'+(my-16)+'" width="24" height="10" rx="5" fill="'+shade(M,.52)+'"/><rect x="92" y="'+(my-13)+'" width="16" height="4" rx="2" fill="'+A+'"/>';
 }else if(c.nose==='snout'||(sp==='dog'&&c.nose==='natural')){
  nose=E(100,my+3,36,26,pale,.95)+E(100,my+3,36,26,shade(M,1.56),.55)
   +E(100,my+17,24,9,shade(M,1.72),.4)
   +P('M86 '+(my-6)+' Q100 '+(my-13)+' 114 '+(my-6)+' Q112 '+(my+5)+' 100 '+(my+8)+' Q88 '+(my+5)+' 86 '+(my-6)+' Z','#3a2118')
   +E(92,my-4,4.6,2.8,'#000',.8)+E(108,my-4,4.6,2.8,'#000',.8)+E(94,my-9,7,3,'#ffffff',.4)
   +S('M100 '+(my+8)+' V'+(my+13),dark,3.4,.7)
   +[80,88,112,120].map(function(x){return Ci(x,my+10+(x%6),1.5,dark,.4)}).join('');
 }else if(c.nose==='button'){
  nose=Ci(100,my-2,8.4,shade(M,.82))+E(97,my-5,3,2.2,'#ffffff',.5);
 }else if(sp==='cat'||sp==='rabbit'){
  nose=P('M92 '+(my-4)+' Q100 '+(my-9)+' 108 '+(my-4)+' Q105 '+(my+4)+' 100 '+(my+6)+' Q95 '+(my+4)+' 92 '+(my-4)+' Z','#e58a9a')
   +E(96,my-5,3.4,2,'#ffffff',.55);
 }else if(sp==='mushroom'){
  nose=E(100,my-3,6,4.6,dark,.4)+E(98.5,my-4.5,2.2,1.5,'#ffffff',.5);
 }else{
  nose=P('M97 '+(my-8)+' Q101 '+(my-13)+' 105 '+(my-8)+' Q107 '+(my+1)+' 101 '+(my+4)+' Q95 '+(my+1)+' 97 '+(my-8)+' Z',shade(M,.85),.9)+E(99,my-4,3,2,'#ffffff',.25);
 }
 var mouth='';
 if(sp!=='owl'){
  if(sp==='lantern'){
   mouth=(c.mouth==='flat'||c.mouth==='smirk')?S('M86 '+mt+' H114','#3a2a1a',4.6,.8):S('M80 '+mt+' Q100 '+(mt+10)+' 120 '+mt,'#3a2a1a',5,.85);
  }else if(sp==='robot'){
   if(c.mouth==='flat'){
    mouth=R(78,mt,44,7,3.5,'#101623');
   }else if(c.mouth==='smile'||c.mouth==='smirk'||c.mouth==='grin'||c.mouth==='gold'){
    mouth='<rect x="76" y="'+(mt-8)+'" width="48" height="22" rx="11" fill="#101623"/>'
     +[84,94,104,114].map(function(x){return R(x,mt-2,6,10,3,'#22f0ff',.9)}).join('')
     +'<path d="M82 '+(mt-5)+' h36" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity=".28"/>';
   }else{
    mouth='<rect x="78" y="'+(mt-5)+'" width="44" height="18" rx="9" fill="#101623"/>'
     +[86,96,106,116].map(function(x){return R(x,mt-1,6,10,3,'#22f0ff',.9)}).join('');
   }
  }else if(sp==='rabbit'&&c.mouth!=='open'&&c.mouth!=='flat'&&c.mouth!=='fangs'){
   mouth=S('M84 '+(mt+1)+' Q88 '+(mt+6)+' 92 '+(mt+4)+' M116 '+(mt+1)+' Q112 '+(mt+6)+' 108 '+(mt+4)+'',dark,2.8,.6)
    +R(90,my+8,9,13,2.5,'#fffdf6')+R(101,my+8,9,13,2.5,'#fffdf6')
    +S('M100 '+(my+6)+' V'+(my+21),dark,2.2,.5)
    +S('M90 '+(my+8)+' H110',dark,2.4,.4);
  }else if(c.mouth==='grin'||c.mouth==='gold'){
   mouth=P('M76 '+mt+' Q100 '+(mt+16*mf)+' 124 '+mt+' Q100 '+(mt+6*mf)+' 76 '+mt+' Z','#4a1f1a')
    +P('M82 '+(mt+1)+' H118 L114 '+(mt+7*mf)+' H86 Z','#fffdf6')
    +S('M92 '+(mt+1)+' V'+(mt+7*mf)+' M100 '+(mt+1)+' V'+(mt+8*mf)+' M108 '+(mt+1)+' V'+(mt+7*mf)+'',dark,1.6,.35)
    +E(100,mt+11*mf,7,2.8*mf+1,'#d0687a',.85)
    +(c.mouth==='gold'?R(104,mt+1,11,8*mf+2,2,'url(#'+uid+'gold)'):'')
    +S('M72 '+(mt-2)+' q5 3 9 2 M128 '+(mt-2)+' q-5 3-9 2','#8a4a36',3,.55);
  }else if(c.mouth==='smirk'){
   mouth=S('M80 '+(mt+5*mf)+' Q104 '+(mt+13*mf)+' 122 '+mt,'#6e3a2c',5.4)+Ci(126,mt-1,2.8,'#6e3a2c',.85);
  }else if(c.mouth==='fangs'){
   mouth=S('M76 '+mt+' Q100 '+(mt+14*mf)+' 124 '+mt,'#6e3a2c',5.2)
    +P('M85 '+(mt+5)+' l4 14 5-12 Z','#fffdf6')+P('M115 '+(mt+5)+' l-4 14 -5-12 Z','#fffdf6')
    +S('M85 '+(mt+5)+' l4 14 5-12 M115 '+(mt+5)+' l-4 14 -5-12',dark,1.4,.35);
  }else if(c.mouth==='open'){
   mouth=E(100,mt+2+4*mf,15,10*mf+3,'#4a1f1a')+E(100,mt+6+4*mf,9,6*mf,'#d0687a')
    +P('M87 '+(mt-6)+' H113 L110 '+(mt+1)+' H90 Z','#fffdf6');
  }else if(c.mouth==='flat'){
   mouth=S('M84 '+mt+' H116','#6e3a2c',5.2)+S('M90 '+(mt+7)+' H110',dark,2.4,.35);
  }else{
   mouth=S('M78 '+mt+' Q100 '+(mt+12*mf)+' 122 '+mt,'#6e3a2c',5.4)
    +S('M84 '+(mt+5*mf)+' Q100 '+(mt+13*mf)+' 116 '+(mt+5*mf)+'','#d58a92',2.8,.5)
    +Ci(76,mt-2,2.6,'#6e3a2c',.8)+Ci(124,mt-2,2.6,'#6e3a2c',.8);
  }
 }
/* ===== hats, hair pieces and accessories ===== */
 var hat='',hy=sp==='mushroom'?6:0;
 if(c.hat==='bandana'){
  hat=P('M44 '+(68+hy)+' C46 '+(32+hy)+' 70 '+(20+hy)+' 100 '+(20+hy)+' C130 '+(20+hy)+' 154 '+(32+hy)+' 156 '+(68+hy)+' C140 '+(58+hy)+' 120 '+(52+hy)+' 100 '+(52+hy)+' C80 '+(52+hy)+' 60 '+(58+hy)+' 44 '+(68+hy)+' Z','url(#'+uid+'acc)')
   +S('M56 '+(58+hy)+' C74 '+(42+hy)+' 126 '+(42+hy)+' 144 '+(58+hy)+'',aDark,3.4,.55)
   +[72,100,128].map(function(x){return Ci(x,40+hy,3.2,'#fff3da',.8)}).join('')
   +Ci(152,66+hy,10,aDark)
   +P('M154 '+(70+hy)+' C168 '+(76+hy)+' 174 '+(92+hy)+' 168 '+(100+hy)+' C158 '+(96+hy)+' 152 '+(86+hy)+' 150 '+(78+hy)+' Z',A)
   +P('M148 '+(74+hy)+' C150 '+(88+hy)+' 144 '+(98+hy)+' 136 '+(100+hy)+' C132 '+(90+hy)+' 138 '+(80+hy)+' 142 '+(74+hy)+' Z',aDark);
 }else if(c.hat==='cap'){
  hat=P('M48 '+(66+hy)+' C50 '+(30+hy)+' 72 '+(18+hy)+' 100 '+(18+hy)+' C128 '+(18+hy)+' 150 '+(30+hy)+' 152 '+(66+hy)+' C134 '+(56+hy)+' 66 '+(56+hy)+' 48 '+(66+hy)+' Z','url(#'+uid+'cloth)')
   +S('M100 '+(18+hy)+' C96 '+(32+hy)+' 94 '+(48+hy)+' 94 '+(58+hy)+' M100 '+(18+hy)+' C112 '+(30+hy)+' 120 '+(44+hy)+' 124 '+(58+hy)+' M100 '+(18+hy)+' C84 '+(28+hy)+' 70 '+(42+hy)+' 66 '+(58+hy)+'',cDark,2.8,.55)
   +Ci(100,18+hy,6,cDark)
   +'<rect x="138" y="'+(46+hy)+'" width="54" height="15" rx="7.5" fill="'+cDark+'" transform="rotate(6 138 '+(46+hy)+')"/>'
   +S('M50 '+(64+hy)+' C74 '+(52+hy)+' 126 '+(52+hy)+' 150 '+(64+hy)+'',cDark,4,.6)
   +P('M62 '+(58+hy)+' C78 '+(48+hy)+' 122 '+(48+hy)+' 138 '+(58+hy)+' C120 '+(52+hy)+' 80 '+(52+hy)+' 62 '+(58+hy)+' Z','#ffffff',.15);
 }else if(c.hat==='mohawk'){
  hat=P('M86 '+(50+hy)+' L84 '+(14+hy)+' L94 '+(30+hy)+' L100 '+(4+hy)+' L106 '+(30+hy)+' L116 '+(14+hy)+' L114 '+(50+hy)+' C104 '+(42+hy)+' 96 '+(42+hy)+' 86 '+(50+hy)+' Z','url(#'+uid+'acc)')
   +S('M96 '+(42+hy)+' L94 '+(18+hy)+' M104 '+(42+hy)+' L106 '+(18+hy)+'',aDark,2.6,.5)
   +S('M92 '+(38+hy)+' L88 '+(22+hy)+' M108 '+(38+hy)+' L112 '+(22+hy)+'',aLight,2.4,.45);
 }else if(c.hat==='crown'){
  hat=P('M58 '+(56+hy)+' L52 '+(12+hy)+' L78 '+(32+hy)+' L100 '+(6+hy)+' L122 '+(32+hy)+' L148 '+(12+hy)+' L142 '+(56+hy)+' Z','url(#'+uid+'gold)')
   +R(58,46+hy,84,13,5,'url(#'+uid+'gold)')
   +Ci(52,12+hy,6,'url(#'+uid+'gold)')+Ci(100,6+hy,7,'url(#'+uid+'gold)')+Ci(148,12+hy,6,'url(#'+uid+'gold)')
   +Ci(100,40+hy,7,'#c23b4e')+Ci(74,48+hy,5,'#2a7a8a')+Ci(126,48+hy,5,'#2a7a8a')
   +S('M64 '+(51+hy)+' H136','#8a5a10',2.6,.7)+E(84,30+hy,3,14,'#ffffff',.25);
 }else if(c.hat==='halo'){
  hat='<ellipse cx="100" cy="20" rx="40" ry="11" fill="none" stroke="#ffe9a8" stroke-width="12" opacity=".22"/>'
   +'<ellipse cx="100" cy="20" rx="40" ry="11" fill="none" stroke="#ffd88a" stroke-width="6"/>'
   +'<ellipse cx="100" cy="20" rx="40" ry="11" fill="none" stroke="#fffbe8" stroke-width="2.4"/>';
 }else if(c.hat==='general'){
  hat=P('M46 '+(64+hy)+' C48 '+(28+hy)+' 72 '+(18+hy)+' 100 '+(18+hy)+' C128 '+(18+hy)+' 152 '+(28+hy)+' 154 '+(64+hy)+' C130 '+(54+hy)+' 70 '+(54+hy)+' 46 '+(64+hy)+' Z','#4a5a3e')
   +P('M46 '+(64+hy)+' C70 '+(54+hy)+' 130 '+(54+hy)+' 154 '+(64+hy)+' C142 '+(78+hy)+' 58 '+(78+hy)+' 46 '+(64+hy)+' Z','#26301f')
   +S('M54 '+(56+hy)+' C78 '+(44+hy)+' 122 '+(44+hy)+' 146 '+(56+hy)+'','#c9a23d',4,.9)
   +star(100,32+hy,9,'url(#'+uid+'gold)')+star(70,44+hy,5,'url(#'+uid+'gold)')+star(130,44+hy,5,'url(#'+uid+'gold)')
   +S('M72 '+(24+hy)+' C84 '+(34+hy)+' 116 '+(34+hy)+' 128 '+(24+hy)+'', '#2f3a28', 3, .6);
 }else if(c.hat==='bunny'){
  hat=P('M70 '+(38+hy)+' C54 '+(10+hy)+' 56 '+(4+hy)+' 70 '+(2+hy)+' C86 '+(4+hy)+' 88 '+(20+hy)+' 84 '+(40+hy)+' Z','#f7f2e8')
   +P('M130 '+(38+hy)+' C146 '+(10+hy)+' 144 '+(4+hy)+' 130 '+(2+hy)+' C114 '+(4+hy)+' 112 '+(20+hy)+' 116 '+(40+hy)+' Z','#f7f2e8')
   +P('M73 '+(28+hy)+' C64 '+(12+hy)+' 65 '+(8+hy)+' 70 '+(8+hy)+' C77 '+(8+hy)+' 79 '+(18+hy)+' 77 '+(30+hy)+' Z','#f2a8bd',.85)
   +P('M127 '+(28+hy)+' C136 '+(12+hy)+' 135 '+(8+hy)+' 130 '+(8+hy)+' C123 '+(8+hy)+' 121 '+(18+hy)+' 123 '+(30+hy)+' Z','#f2a8bd',.85)
   +S('M62 '+(46+hy)+' C80 '+(38+hy)+' 120 '+(38+hy)+' 138 '+(46+hy)+'','#e8a33d',6);
 }
 var accHead='';
 if(c.accessory==='glasses'){
  accHead='<circle cx="'+(100-ex)+'" cy="'+ey+'" r="20" fill="#ffffff" opacity=".12"/><circle cx="'+(100+ex)+'" cy="'+ey+'" r="20" fill="#ffffff" opacity=".12"/>'
   +'<circle cx="'+(100-ex)+'" cy="'+ey+'" r="20" fill="none" stroke="#2a2018" stroke-width="4.6"/><circle cx="'+(100+ex)+'" cy="'+ey+'" r="20" fill="none" stroke="#2a2018" stroke-width="4.6"/>'
   +S('M'+(100-ex+20)+' '+ey+' H'+(100+ex-20)+' M'+(100-ex-20)+' '+(ey-3)+' L48 '+(ey-9)+' M'+(100+ex+20)+' '+(ey-3)+' L152 '+(ey-9)+'','#2a2018',4.4)
   +S('M'+(100-ex-11)+' '+(ey+9)+' l15-19 M'+(100+ex-11)+' '+(ey+9)+' l15-19','#ffffff',3.4,.45);
 }else if(c.accessory==='shades'){
  accHead=R(50,ey-15,44,29,13,'#14141d')+R(106,ey-15,44,29,13,'#14141d')
   +S('M94 '+(ey-6)+' H106 M50 '+(ey-10)+' L40 '+(ey-14)+' M150 '+(ey-10)+' L160 '+(ey-14)+'','#14141d',6)
   +S('M58 '+(ey+7)+' l16-16 M114 '+(ey+7)+' l16-16','#bfe3ea',4,.45);
 }else if(c.accessory==='earring'){
  accHead='<circle cx="154" cy="'+(114+fy)+'" r="9" fill="none" stroke="url(#'+uid+'gold)" stroke-width="4.6"/>'+Ci(154,102+fy,3.4,'url(#'+uid+'gold)');
 }else if(c.accessory==='scarf'){
  accHead=R(56,140,88,23,11.5,'url(#'+uid+'acc)')
   +S('M66 146 v11 M84 144 v15 M102 144 v15 M120 146 v11',aDark,3,.5)
   +P('M114 156 H137 L141 198 H116 Z',A)+S('M121 164 V192 M131 164 V192',aDark,3,.5)
   +S('M116 198 H141','#ffffff',2.4,.3);
 }else if(c.accessory==='mask'){
  accHead=P('M64 48 C50 16 54 2 64 2 C78 2 82 26 80 46 Z','#f7f2e8')
   +P('M136 48 C150 16 146 2 136 2 C122 2 118 26 120 46 Z','#f7f2e8')
   +P('M66 36 C60 14 61 8 65 8 C71 8 73 22 72 36 Z','#f2a8bd',.9)
   +P('M134 36 C140 14 139 8 135 8 C129 8 127 22 128 36 Z','#f2a8bd',.9)
   +P('M46 84 C46 52 68 36 100 36 C132 36 154 52 154 84 C154 112 138 132 118 140 C110 143 106 136 100 128 C94 136 90 143 82 140 C62 132 46 112 46 84 Z','#f7f2e8')
   +P('M46 84 C62 68 86 60 100 60 C114 60 138 68 154 84 C138 76 118 72 100 72 C82 72 62 76 46 84 Z','#e2d4ba',.9)
   +E(100-ex,ey,12,10,'#1c1410')+E(100+ex,ey,12,10,'#1c1410')
   +Ci(100-ex-3,ey-3,3,'#ffffff',.95)+Ci(100+ex-3,ey-3,3,'#ffffff',.95)
   +P('M92 '+(my-2)+' Q100 '+(my-8)+' 108 '+(my-2)+' Q104 '+(my+6)+' 100 '+(my+7)+' Q96 '+(my+6)+' 92 '+(my-2)+' Z','#e58a9a')
   +S('M54 '+(my+2)+' l-14-4 M54 '+(my+10)+' l-14 4 M146 '+(my+2)+' l14-4 M146 '+(my+10)+' l14 4','#b8a88a',2.4,.75);
 }
 /* ===== frame ===== */
 var frame='';
 if(c.frame==='gold'){
  frame='<rect x="6" y="6" width="188" height="188" rx="34" fill="none" stroke="url(#'+uid+'gold)" stroke-width="10"/>'
   +'<rect x="14" y="14" width="172" height="172" rx="27" fill="none" stroke="#8a5a10" stroke-width="2" opacity=".85"/>'
   +[[20,20],[180,20],[20,180],[180,180]].map(function(p){return Ci(p[0],p[1],4.2,'url(#'+uid+'gold)')}).join('');
 }else if(c.frame==='neon'){
  frame='<rect x="6" y="6" width="188" height="188" rx="34" fill="none" stroke="#22f0ff" stroke-width="5"/>'
   +'<rect x="6" y="6" width="188" height="188" rx="34" fill="none" stroke="#22f0ff" stroke-width="12" opacity=".18"/>'
   +'<rect x="14" y="14" width="172" height="172" rx="27" fill="none" stroke="#ff3dc8" stroke-width="3"/>';
 }else if(c.frame==='wood'){
  frame='<rect x="7" y="7" width="186" height="186" rx="32" fill="none" stroke="#7a5a34" stroke-width="14"/>'
   +S('M16 34 Q100 22 184 32 M16 168 Q100 180 184 166','#5a3f22',3,.65)
   +S('M26 18 Q18 100 24 182 M174 18 Q182 100 176 182','#96703f',3,.55)
   +[[18,18],[182,18],[18,182],[182,182]].map(function(p){return Ci(p[0],p[1],3.4,'#3a2a16')}).join('');
 }else if(c.frame==='mask'){
  frame='<rect x="6" y="6" width="188" height="188" rx="34" fill="none" stroke="url(#'+uid+'gold)" stroke-width="8"/>'
   +P('M74 30 C66 12 70 8 78 8 C88 8 90 20 86 32 Z','#f7f2e8')
   +P('M126 30 C134 12 130 8 122 8 C112 8 110 20 114 32 Z','#f7f2e8')
   +P('M78 24 C74 14 76 12 78 12 C84 12 84 18 82 24 Z','#f2a8bd',.9)
   +P('M122 24 C126 14 124 12 122 12 C116 12 116 18 118 24 Z','#f2a8bd',.9);
 }else{
  frame='<rect x="3.5" y="3.5" width="193" height="193" rx="32" fill="none" stroke="#ffffff" stroke-width="3" opacity=".14"/>';
 }
 var headInner=ears+headBase+speciesMid+patEl+headShade+rim+brows+eyes+nose+mouth+hat+accHead;
 return '<svg viewBox="0 0 200 200" width="100%" height="100%" role="img" aria-label="'+esc(c.name||'Your avatar')+'" xmlns="http://www.w3.org/2000/svg">'+defs
  +'<g clip-path="url(#'+uid+'clip)">'+bg
  +E(100,190,72,13,'#0c0805',.25)
  +capeBack+neck+torso+seams+outfit+chainAcc
  +'<g transform="translate(100 90) scale('+fs[0]+' '+fs[1]+') translate(-100 -90)">'+headInner+'</g>'
  +frame+'</g></svg>';
}
window.LLAvatarArt=art;
})();

/* Sun N Fun 3D residents: one rigged low-poly avatar shared by the park and the Resident Builder.
   Geometry and materials are cached so a full park of residents stays cheap on phones. */
(function(){
'use strict';
var GEO={},MAT={};
function geo(k,f){return GEO[k]||(GEO[k]=f())}
function mat(hex,r,m){if(typeof hex==='string')hex=parseInt(hex.replace('#',''),16);var k=hex+'_'+(r==null?.8:r)+'_'+(m||0);
 return MAT[k]||(MAT[k]=new THREE.MeshStandardMaterial({color:hex,roughness:r==null?.8:r,metalness:m||0}))}
function CAP(r,l){return geo('c'+r+'_'+l,function(){return new THREE.CapsuleGeometry(r,l,4,10)})}
function SPH(r,w,h){return geo('s'+r+'_'+(w||16),function(){return new THREE.SphereGeometry(r,w||16,h||12)})}
function BOX(w,h,d){return geo('b'+w+'_'+h+'_'+d,function(){return new THREE.BoxGeometry(w,h,d)})}
function CYL(a,b,h,s){return geo('y'+a+'_'+b+'_'+h+'_'+(s||14),function(){return new THREE.CylinderGeometry(a,b,h,s||14)})}
function mesh(g,m,x,y,z,p,sh){var o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);if(sh!==false)o.castShadow=true;if(p)p.add(o);return o}

var OPT={
 hair:['none','short','buzz','long','ponytail','bun','mullet','curly','bunny-ears','afro','mohawk','pigtails','slick-back','braids'],
 hat:['none','ball-cap','trucker','cowboy','beanie','deputy','sun-hat','bandana','hard-hat','visor','top-hat','crown'],
 beard:['none','stubble','goatee','full','mustache','chops'],
 top:['tee','tank','flannel','hoodie','uniform','dress','overalls','jacket','hawaiian','vest','leather','suit','jersey','sequin-jacket'],
 bottom:['jeans','shorts','work-pants','skirt','sweats','cargo','kilt'],
 shoes:['boots','sneakers','sandals','work-boots','cowboy-boots','high-tops','gold-kicks'],
 face:['none','freckles','scar','eyepatch','war-paint','gold-tooth'],
 neck:['none','bandana','scarf','bolo','dog-tags','gold-chain'],
 extra:['none','glasses','shades','backpack','beer','fishing-rod','apron','badge','wrench','spatula','guitar','cane','tool-belt','cape','lantern']
};
/* Rare cosmetics: unlocked through the Home Base economy (save key snf_rpg_v1). */
var RARE={hat:{'top-hat':'Trader Moe','crown':'Park Mayor (reputation 100)'},top:{'sequin-jacket':'Trader Moe','suit':'Net worth $5,000'},shoes:{'gold-kicks':'Trader Moe'},
 face:{'gold-tooth':'Trader Moe'},neck:{'gold-chain':'Trader Moe'},extra:{'cape':'Night Watch rank 5','guitar':'Trader Moe','lantern':'Night Watch rank 2'}};
function unlocked(f,v){if(!RARE[f]||!RARE[f][v])return true;try{var r=JSON.parse(localStorage.getItem('snf_rpg_v1')||'{}');return !!(r.unlocks&&r.unlocks[f+':'+v])}catch(e){return false}}
var SKINS=['#f3d2b8','#e8b48f','#c68a5e','#a0673f','#7a4a2a','#4e2f1c'];
var DEF={name:'New Resident',skin:'#e8b48f',height:1,build:1,headSize:1,hair:'short',hairColor:'#4a3020',hat:'none',hatColor:'#c0392b',
 beard:'none',top:'tee',topColor:'#3a7ad0',top2:'#ffffff',bottom:'jeans',bottomColor:'#2f4a6e',shoes:'boots',shoeColor:'#3b2a1a',extra:'none',face:'none',neck:'none',neckColor:'#c0392b',eyes:'#2a1a10',mask:false,
 lines:['"Howdy, neighbor."']};
/* The base 3D people of Sun N Fun. The builder works on copies; these originals never change. */
var BASE={
 leon:{name:'Leon',skin:'#e8b48f',height:1.04,build:1.05,hair:'short',hairColor:'#3a2616',hat:'ball-cap',hatColor:'#2a78d6',beard:'stubble',top:'flannel',topColor:'#9b2d24',top2:'#2a1712',bottom:'jeans',bottomColor:'#2f4a6e',shoes:'work-boots',shoeColor:'#5a3c20',lines:['"Garage is open. Glow bank too."']},
 bunnyman:{name:'Bunny Man',skin:'#ece8de',height:1.12,build:1,hair:'bunny-ears',hairColor:'#ece8de',beard:'none',top:'hoodie',topColor:'#2b2a28',top2:'#6a0808',bottom:'sweats',bottomColor:'#2b2a28',shoes:'boots',shoeColor:'#151413',eyes:'#050505',mask:true,lines:['"They ain\'t costume ears. Don\'t ask."']},
 daryl:{name:'Big Daryl',skin:'#a0673f',height:1.1,build:1.45,hair:'buzz',hairColor:'#1a120c',hat:'trucker',hatColor:'#e3a21a',beard:'full',top:'tank',topColor:'#f0ece0',bottom:'work-pants',bottomColor:'#6b5a3a',shoes:'work-boots',shoeColor:'#3b2a1a',extra:'beer',lines:['"Horseshoes. You and me. Bring money."']},
 carl:{name:'Catfish Carl',skin:'#e0b090',height:.98,build:.95,hair:'mullet',hairColor:'#8a6a3a',hat:'trucker',hatColor:'#5d7a4a',beard:'goatee',top:'overalls',topColor:'#c9c2a8',top2:'#c9c2a8',bottom:'jeans',bottomColor:'#4e6a3e',shoes:'boots',shoeColor:'#2a3a20',extra:'fishing-rod',lines:['"Gold needle on the reel. That\'s where the big ones bite."']},
 granny:{name:'Granny Jo',skin:'#f3d2b8',height:.86,build:.9,headSize:1.05,hair:'bun',hairColor:'#d8d4cc',beard:'none',top:'dress',topColor:'#c8a2c8',top2:'#ffffff',bottom:'skirt',bottomColor:'#c8a2c8',shoes:'sandals',shoeColor:'#f0e8e0',extra:'glasses',lines:['"Blackout pays three thousand. I\'ve done it twice."']},
 boone:{name:'Deputy Boone',skin:'#c68a5e',height:1.03,build:1.15,hair:'short',hairColor:'#1a120c',hat:'deputy',hatColor:'#8a6a40',beard:'mustache',top:'uniform',topColor:'#7a6a48',top2:'#3a5070',bottom:'work-pants',bottomColor:'#3a3a32',shoes:'boots',shoeColor:'#111111',extra:'badge',lines:['"I don\'t see any gambling. I see... a social club."']},
 april:{name:'April',skin:'#e8b48f',height:.95,build:.9,hair:'ponytail',hairColor:'#a33a1e',beard:'none',top:'tee',topColor:'#d96c6c',top2:'#ffffff',bottom:'shorts',bottomColor:'#3a5a8a',shoes:'sneakers',shoeColor:'#f4f4f4',extra:'apron',lines:['"Ribs Friday. Bring your own plate."']}
};
function norm(o){var r={},k;for(k in DEF)r[k]=DEF[k];for(k in (o||{}))if(o[k]!==undefined)r[k]=o[k];return r}
/* Rig: root > rig(scale) > hips > legs(knees) + torso > arms(elbows) + neck > head. ~1.8 units tall at height 1. */
function build(spec){
 var s=norm(spec),root=new THREE.Group(),rig=new THREE.Group();root.add(rig);
 var skin=mat(s.skin,.62),top=mat(s.topColor,.9),top2=mat(s.top2,.85),bot=mat(s.bottomColor,.92),shoe=mat(s.shoeColor,.7),
     hairM=mat(s.hairColor,.95),hatM=mat(s.hatColor,.85),eye=mat(s.eyes,.35),white=mat('#f6f2ea',.5);
 var bw=+s.build||1;rig.scale.set(.9+.1*bw,+s.height||1,.85+.15*bw);
 var hips=new THREE.Group();hips.position.y=.88;rig.add(hips);
 var longLeg=!(s.bottom==='shorts'||s.bottom==='skirt'||s.top==='dress');
 var legs=[-1,1].map(function(sd){var L=new THREE.Group();L.position.x=sd*.1*bw;hips.add(L);
  mesh(CAP(.072*Math.sqrt(bw),.3),longLeg?bot:skin,0,-.21,0,L);
  if(s.bottom==='shorts')mesh(CAP(.088*Math.sqrt(bw),.1),bot,0,-.09,0,L);
  var K=new THREE.Group();K.position.y=-.43;L.add(K);
  mesh(CAP(.062,.3),longLeg?bot:skin,0,-.2,0,K);
  var sh=s.shoes==='sandals'?.035:(s.shoes==='work-boots'?.15:.09);
  mesh(BOX(.12,sh,.25),shoe,0,-.42+sh/2,.04,K);
  if(s.shoes==='cowboy-boots'||s.shoes==='high-tops')mesh(CYL(.06,.06,.14,10),shoe,0,-.32,0,K);
  if(s.shoes==='gold-kicks')mesh(BOX(.125,.025,.255),mat('#e8c040',.2,.9),0,-.42,.04,K,false);
  if(s.shoes==='sneakers'||s.shoes==='high-tops')mesh(BOX(.125,.025,.255),white,0,-.42,.04,K,false);
  L.userData.k=K;return L});
 if(!longLeg&&(s.bottom==='skirt'||s.top==='dress'))mesh(CYL(.17*bw,.26*bw,.36,16),s.top==='dress'?top:bot,0,-.13,0,hips);
 var torso=new THREE.Group();torso.position.y=.02;hips.add(torso);
 var shirtM=(s.top==='overalls')?top2:top;
 mesh(CAP(.17,.06),s.top==='dress'?top:bot,0,.04,0,torso).scale.set(bw,.8,.78);
 var chest=mesh(CAP(.18,.24),shirtM,0,.33,0,torso);chest.scale.set(1,1,.74);
 if(bw>1.2)mesh(SPH(.19,14,10),shirtM,0,.2,.07,torso).scale.set(1,.9,.8); // belly
 if(s.top==='flannel')for(var i=-2;i<=2;i++)mesh(BOX(.37,.02,.28),top2,0,.22+i*.075,0,torso,false);
 if(s.top==='overalls'){mesh(BOX(.26,.22,.29),bot,0,.22,0,torso);[-1,1].forEach(function(sd){mesh(BOX(.04,.3,.285),bot,sd*.09,.42,0,torso,false)})}
 if(s.top==='hoodie')mesh(SPH(.14,12,8),top,0,.55,-.11,torso).scale.set(1.15,.7,.8);
 if(s.top==='uniform'||s.top==='jacket')mesh(BOX(.035,.36,.02),top2,0,.32,.135,torso,false);
 if(s.top==='hawaiian')for(var hi=0;hi<6;hi++)mesh(SPH(.035,6,5),top2,((hi%3)-1)*.09,.24+Math.floor(hi/3)*.14,.13,torso,false).scale.set(1,1,.3);
 if(s.top==='vest'||s.top==='suit'||s.top==='leather')[-1,1].forEach(function(sd){var lp=mesh(BOX(.09,.34,.02),s.top==='vest'?top:top2,sd*.07,.32,.135,torso,false);lp.rotation.z=sd*.18});
 if(s.top==='suit')mesh(BOX(.03,.24,.015),mat('#8a1020',.6),0,.3,.142,torso,false);
 if(s.top==='jersey')mesh(BOX(.12,.12,.01),top2,0,.32,.138,torso,false);
 if(s.top==='sequin-jacket')chest.material=mat(s.topColor,.2,.9);
 if(s.mask){var b1=mesh(SPH(.07,8,6),top2,-.05,.36,.13,torso,false);b1.scale.set(1,1.3,.3)}
 if(s.extra==='apron')mesh(BOX(.28,.42,.02),mat('#f4efe6',.9),0,.18,.145,torso);
 if(s.extra==='badge'){var bg=mesh(CYL(.03,.03,.012,6),mat('#e8c040',.3,.8),-.08,.42,.135,torso,false);bg.rotation.x=Math.PI/2}
 if(s.extra==='backpack')mesh(BOX(.28,.34,.13),mat('#6a4a2a',.9),0,.34,-.19,torso);
 var bare=(s.top==='tank'||s.top==='overalls'||s.top==='dress'||s.top==='vest');
 if(s.bottom==='cargo')[-1,1].forEach(function(sd){mesh(BOX(.06,.09,.05),bot,sd*.2,-.25,.05,hips,false)});
 if(s.bottom==='kilt')mesh(CYL(.2*bw,.25*bw,.3,16),bot,0,-.12,0,hips);
 if(s.extra==='tool-belt')mesh(CYL(.2*bw,.2*bw,.06,14),mat('#6a4a2a',.9),0,0,0,hips);
 if(s.extra==='cape'){var cp=mesh(BOX(.42,.8,.02),mat(s.top2,.7),0,.15,-.17,torso);cp.rotation.x=.12}
 if(s.neck&&s.neck!=='none'){var nc=s.neck==='gold-chain'?mat('#e8c040',.25,.9):(s.neck==='dog-tags'?mat('#b8b8b8',.3,.8):mat(s.neckColor||'#c0392b',.85));
  if(s.neck==='bandana'||s.neck==='scarf'){mesh(CYL(.1,.13,s.neck==='scarf'?.09:.06,12),nc,0,.6,0,torso,false);if(s.neck==='scarf')mesh(BOX(.07,.25,.02),nc,.06,.45,.14,torso,false)}
  else{var tor=mesh(new THREE.TorusGeometry(.12,.008,6,18),nc,0,.55,.04,torso,false);tor.rotation.x=Math.PI/2.3;mesh(s.neck==='bolo'?CYL(.025,.025,.01,8):BOX(.04,.05,.01),s.neck==='bolo'?mat('#40b0a0',.3,.5):nc,0,.44,.14,torso,false)}}
 var arms=[-1,1].map(function(sd){var A=new THREE.Group();A.position.set(sd*(.22+.03*bw),.5,0);A.rotation.z=sd*.08;torso.add(A);
  mesh(CAP(.055*Math.sqrt(bw),.24),bare?skin:top,0,-.15,0,A);
  var E=new THREE.Group();E.position.y=-.31;A.add(E);
  mesh(CAP(.048,.22),(s.top==='flannel'||s.top==='hoodie'||s.top==='jacket'||s.top==='uniform')?top:skin,0,-.13,0,E);
  mesh(SPH(.05,10,8),skin,0,-.29,0,E);A.userData.e=E;return A});
 var hand=arms[1].userData.e;
 if(s.extra==='beer'){mesh(CYL(.035,.035,.11,10),mat('#c8a040',.3,.6),0,-.3,.05,hand)}
 if(s.extra==='wrench')mesh(BOX(.03,.26,.015),mat('#9aa0a6',.3,.8),0,-.38,.03,hand);
 if(s.extra==='spatula'){mesh(CYL(.01,.01,.22,6),mat('#2a1a10',.6),0,-.4,.03,hand);mesh(BOX(.08,.07,.01),mat('#c0c0c0',.3,.8),0,-.53,.03,hand)}
 if(s.extra==='cane')mesh(CYL(.012,.012,.8,6),mat('#3a2a1a',.6),0,-.65,.04,hand);
 if(s.extra==='lantern')mesh(CYL(.04,.04,.09,8),new THREE.MeshStandardMaterial({color:0xffd080,emissive:0xffa030,emissiveIntensity:1.2}),0,-.4,.04,hand);
 if(s.extra==='guitar'){var gt=mesh(SPH(.13,12,8),mat('#a0522d',.5),.05,.18,.17,torso);gt.scale.set(1,1.2,.35);var nk=mesh(BOX(.04,.4,.02),mat('#3a2a1a',.6),.18,.38,.17,torso,false);nk.rotation.z=-.9}
 if(s.extra==='fishing-rod'){var rod=mesh(CYL(.008,.012,1.4,6),mat('#3a2a1a',.6),0,-.3,.4,hand);rod.rotation.x=Math.PI/2.6}
 var neck=new THREE.Group();neck.position.y=.6;torso.add(neck);
 mesh(CYL(.05,.06,.08,10),skin,0,.02,0,neck);
 var head=new THREE.Group();head.position.y=.17;head.scale.setScalar(+s.headSize||1);neck.add(head);
 mesh(SPH(.14,18,14),skin,0,0,0,head).scale.set(.95,1.1,1);
 [-1,1].forEach(function(sd){mesh(SPH(.022,8,6),eye,sd*.048,.02,.125,head,false);if(!s.mask)mesh(SPH(.03,8,6),skin,sd*.135,0,0,head,false)});
 if(!s.mask)mesh(SPH(.022,8,6),skin,0,-.01,.14,head,false);
 hairAndHat(s,head,hairM,hatM,skin);
 var fc=s.face||'none';
 if(fc==='freckles')for(var fi=0;fi<6;fi++)mesh(SPH(.006,4,3),mat('#8a5030',.9),(fi<3?-.06:.06)+((fi%3)-1)*.015,-.015-(fi%2)*.01,.128,head,false);
 if(fc==='scar'){var sc=mesh(BOX(.008,.07,.005),mat('#b05050',.9),.06,.03,.13,head,false);sc.rotation.z=.4}
 if(fc==='eyepatch'){mesh(CYL(.03,.03,.01,10),mat('#111111',.8),.048,.02,.135,head,false).rotation.x=Math.PI/2;mesh(BOX(.29,.01,.01),mat('#111111',.8),0,.05,.06,head,false)}
 if(fc==='war-paint')[-1,1].forEach(function(sd){mesh(BOX(.05,.012,.005),mat('#c0392b',.9),sd*.07,-.02,.125,head,false);mesh(BOX(.05,.012,.005),mat('#c0392b',.9),sd*.07,-.04,.12,head,false)});
 if(fc==='gold-tooth')mesh(BOX(.015,.015,.005),mat('#e8c040',.2,.9),.015,-.06,.135,head,false);
 if(s.extra==='glasses'||s.extra==='shades'){var gm=mat(s.extra==='shades'?'#101010':'#c0c0c0',.3,.5);
  [-1,1].forEach(function(sd){var r=mesh(s.extra==='shades'?BOX(.06,.04,.01):new THREE.TorusGeometry(.03,.006,6,14),gm,sd*.05,.02,.14,head,false)});mesh(BOX(.2,.008,.008),gm,0,.03,.14,head,false)}
 // contact shadow (cheap blob instead of relying on shadow maps for every resident)
 var sh=new THREE.Mesh(geo('shadow',function(){return new THREE.CircleGeometry(.36,20)}),SHADOW());sh.rotation.x=-Math.PI/2;sh.position.y=.015;sh.scale.set(bw,1,bw*.8);root.add(sh);
 root.userData.rig={rig:rig,hips:hips,torso:torso,legs:legs,arms:arms,head:head,spec:s,ph:Math.random()*6};
 return root;
}
var _sh=null;function SHADOW(){if(_sh)return _sh;var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
 _sh=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false});return _sh}
function hairAndHat(s,head,hairM,hatM,skin){
 var h=s.hair;
 if(h==='short'||h==='mullet'||h==='ponytail'||h==='bun'||h==='long'){var cap=mesh(SPH(.148,16,10),hairM,0,.035,-.012,head);cap.scale.set(.98,.85,1.02)}
 if(h==='buzz'){var bz=mesh(SPH(.143,14,10),hairM,0,.03,-.01,head);bz.scale.set(.97,.8,1)}
 if(h==='curly')for(var i=0;i<9;i++){var a=i/9*Math.PI*2;mesh(SPH(.06,8,6),hairM,Math.cos(a)*.1,.1,Math.sin(a)*.09-.01,head)}
 if(h==='curly')mesh(SPH(.08,10,8),hairM,0,.14,0,head);
 if(h==='mullet')mesh(BOX(.2,.2,.07),hairM,0,-.1,-.11,head);
 if(h==='long')mesh(BOX(.27,.34,.1),hairM,0,-.13,-.09,head);
 if(h==='ponytail'){var p=mesh(CAP(.04,.18),hairM,0,-.07,-.17,head);p.rotation.x=.4}
 if(h==='bun')mesh(SPH(.065,10,8),hairM,0,.12,-.11,head);
 if(h==='bunny-ears')[-1,1].forEach(function(sd){var e=mesh(CAP(.04,.3),hairM,sd*.07,.3,0,head);e.rotation.z=-sd*.16});
 if(h==='afro'){var af=mesh(SPH(.2,14,10),hairM,0,.07,-.02,head);af.scale.set(1,.95,1)}
 if(h==='mohawk')mesh(BOX(.04,.12,.26),hairM,0,.16,-.01,head);
 if(h==='slick-back'){var sb=mesh(SPH(.15,16,10),hairM,0,.04,-.025,head);sb.scale.set(.98,.8,1.06)}
 if(h==='pigtails'||h==='braids'){var c2=mesh(SPH(.148,16,10),hairM,0,.035,-.012,head);c2.scale.set(.98,.85,1.02);[-1,1].forEach(function(sd){var pt=mesh(CAP(.035,h==='braids'?.3:.14),hairM,sd*.14,h==='braids'?-.2:-.02,-.06,head);pt.rotation.z=sd*(h==='braids'?.1:.6)})}
 var b=s.beard;if(b!=='none'&&!s.mask){
  if(b==='full'){var f=mesh(SPH(.12,12,8),hairM,0,-.07,.05,head);f.scale.set(1.05,.85,.9)}
  if(b==='goatee')mesh(BOX(.06,.07,.04),hairM,0,-.12,.11,head);
  if(b==='chops')[-1,1].forEach(function(sd){mesh(BOX(.035,.1,.06),hairM,sd*.12,-.05,.04,head)});
  if(b==='mustache')mesh(BOX(.09,.022,.03),hairM,0,-.045,.13,head);
  if(b==='stubble'){var st=mesh(SPH(.137,14,8,0),mat(s.hairColor,1),0,-.02,.008,head,false);st.scale.set(.96,1.02,1);st.material=new THREE.MeshStandardMaterial({color:st.material.color,transparent:true,opacity:.28,roughness:1});st.position.y=-.03}}
 var t=s.hat;if(t==='none')return;
 if(t==='ball-cap'||t==='trucker'){var c=mesh(SPH(.152,16,8),hatM,0,.045,0,head);c.scale.set(1,.72,1.05);c.geometry=geo('dome',function(){return new THREE.SphereGeometry(.152,16,8,0,Math.PI*2,0,Math.PI/2)});
  var br=mesh(BOX(.2,.015,.13),hatM,0,.05,.16,head);if(t==='trucker')mesh(BOX(.16,.08,.02),mat('#f4f0e6',.9),0,.1,.13,head,false)}
 if(t==='cowboy'||t==='deputy'||t==='sun-hat'){var r=t==='sun-hat'?.3:.24;mesh(CYL(r,r,.015,20),hatM,0,.09,0,head);mesh(CYL(.11,.13,.13,16),hatM,0,.15,0,head);
  if(t==='deputy')mesh(CYL(.02,.02,.01,6),mat('#e8c040',.3,.8),0,.16,.125,head,false).rotation.x=Math.PI/2}
 if(t==='bandana'){var bd=mesh(SPH(.152,14,8),hatM,0,.05,0,head);bd.scale.set(1,.7,1.02);bd.geometry=geo('dome',function(){return new THREE.SphereGeometry(.152,16,8,0,Math.PI*2,0,Math.PI/2)})}
 if(t==='hard-hat'){var hh=mesh(geo('dome',function(){return new THREE.SphereGeometry(.152,16,8,0,Math.PI*2,0,Math.PI/2)}),hatM,0,.05,0,head);hh.scale.set(1.08,.95,1.1);mesh(CYL(.19,.19,.012,18),hatM,0,.06,.01,head)}
 if(t==='visor')mesh(BOX(.2,.012,.12),hatM,0,.08,.15,head);
 if(t==='top-hat'){mesh(CYL(.2,.2,.012,18),hatM,0,.1,0,head);mesh(CYL(.11,.11,.24,16),hatM,0,.22,0,head);mesh(CYL(.112,.112,.03,16),mat('#8a1020',.6),0,.13,0,head,false)}
 if(t==='crown'){var cg=mat('#e8c040',.2,.9);mesh(CYL(.12,.12,.06,10,1),cg,0,.15,0,head);for(var ci=0;ci<5;ci++){var a2=ci/5*Math.PI*2;mesh(CYL(0,.02,.06,4),cg,Math.cos(a2)*.11,.21,Math.sin(a2)*.11,head,false)}}
 if(t==='beanie'){var bn=mesh(SPH(.152,14,8),hatM,0,.06,0,head);bn.scale.set(1,.82,1)}
}
/* Walk / idle animation. speed 0..1. Cheap: a handful of rotations per resident per frame. */
function animate(o,t,speed){var R=o.userData.rig;if(!R)return;var ph=t*8+R.ph,w=Math.min(1,speed||0);
 R.legs[0].rotation.x=Math.sin(ph)*.6*w;R.legs[1].rotation.x=-Math.sin(ph)*.6*w;
 R.legs[0].userData.k.rotation.x=Math.max(0,-Math.cos(ph))*.7*w;R.legs[1].userData.k.rotation.x=Math.max(0,Math.cos(ph))*.7*w;
 R.arms[0].rotation.x=-Math.sin(ph)*.5*w;R.arms[1].rotation.x=Math.sin(ph)*.5*w;
 R.arms[0].userData.e.rotation.x=-.25*w-.05;R.arms[1].userData.e.rotation.x=-.25*w-.05;
 R.hips.position.y=.88+Math.abs(Math.sin(ph))*.035*w+(1-w)*Math.sin(t*1.6+R.ph)*.006;
 R.torso.rotation.y=Math.sin(ph)*.08*w;R.head.rotation.y=(1-w)*Math.sin(t*.5+R.ph)*.35;R.torso.rotation.x=(1-w)*Math.sin(t*1.6+R.ph)*.015}

/* Storage shared by the builder and the park */
var KEY='snf_residents_v1';
function load(){try{var d=JSON.parse(localStorage.getItem(KEY)||'{}');d.list=d.list||[];return d}catch(e){return {list:[]}}}
function store(d){localStorage.setItem(KEY,JSON.stringify(d))}
function copyOf(id){var b=BASE[id]||DEF,c=norm(JSON.parse(JSON.stringify(b)));c.base=BASE[id]?id:null;c.id='r'+Date.now().toString(36)+Math.floor(Math.random()*1e4);c.name=(b.name||'Resident')+' (copy)';c.inPark=true;return c}
function dispose(o){/* geometry/materials are shared caches: only drop the object */if(o&&o.parent)o.parent.remove(o)}
window.SNF3D={build:build,animate:animate,BASE:BASE,DEF:DEF,OPT:OPT,SKINS:SKINS,RARE:RARE,unlocked:unlocked,norm:norm,load:load,store:store,copyOf:copyOf,dispose:dispose,mat:mat};
})();

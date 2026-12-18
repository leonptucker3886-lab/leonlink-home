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
 if(window.LLAvatarArt)return window.LLAvatarArt(c,esc);
 return '';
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
 var cat='species';var preview=null;var confirming=false;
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
 +'.avb .buybar{display:none;margin:12px 0;padding:14px;border:1px solid #e8a33d;border-radius:14px;background:#241c10;color:#f6ecd8}.avb .buybar.show{display:block}.avb .buybar b{color:#ffd88a}.avb .buybar .row{margin-top:10px}'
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
 +'<p class="sub avhelp">Free basics are yours. Tap any part to preview it free — previewing never charges Glow. Premium parts unlock only when you press Buy, then Confirm charge. Your saved look stays on this device.</p>'
 +'<div class="controls"><div class="tabs" id="avtabs" aria-label="Avatar categories"></div><div class="opts" id="avopts"></div>'
 +'<div class="buybar" id="avbuy" role="status"></div>'
 +'<label>Main color</label><div class="sw" data-k="main"></div>'
 +'<label>Accent color</label><div class="sw" data-k="accent"></div>'
 +'<label>Outfit color</label><div class="sw" data-k="cloth"></div>'
 +'<label>Backdrop color</label><div class="sw" data-k="bgc"></div>'
 +'<label for="avnamein">Name</label><input type="text" id="avnamein" maxlength="24" placeholder="What the park calls you">'
 +'<label for="avtitlein">Title</label><input type="text" id="avtitlein" maxlength="32" placeholder="Park Regular">'
 +'<p class="msg" id="avmsg" role="status" aria-live="polite"></p></div></div>';
 function paint(){
  var c=cfg();if(preview)c[preview.cat]=preview.id;
  el.querySelector('#avprev').innerHTML=render(c);
  el.querySelector('#avname').textContent=c.name||'Unnamed';
  el.querySelector('#avtitle').textContent=c.title||'';
  el.querySelector('#avtabs').innerHTML=Object.keys(OPTS).map(function(k){
   return '<button type="button" class="tab'+(k===cat?' on':'')+'" data-cat="'+k+'">'+LABELS[k]+'</button>'}).join('');
  el.querySelector('#avopts').innerHTML=OPTS[cat].map(function(o){
   var own=owned(cat,o[0]);
   return '<button type="button" class="opt'+(c[cat]===o[0]?' on':'')+(own?'':' locked')+'" data-id="'+o[0]+'">'+esc(o[1])+'<small>'+(own?(o[2]?'Owned':'Free'):'Preview free · '+o[2].toLocaleString('en-US')+' Glow to own')+'</small></button>'}).join('');
  var bb=el.querySelector('#avbuy');
  if(preview&&!owned(preview.cat,preview.id)){
   var po=OPTS[preview.cat].filter(function(x){return x[0]===preview.id})[0];
   bb.className='buybar show';
   bb.innerHTML='<b>Previewing '+esc(po[1])+'</b> — free preview, nothing charged and not saved yet.<div class="row">'
    +(confirming?'<button class="btn" id="avconfirm" type="button">Confirm charge '+po[2].toLocaleString('en-US')+' Glow</button>':'<button class="btn" id="avbuybtn" type="button">Buy for '+po[2].toLocaleString('en-US')+' Glow</button>')
    +'<button class="btn ghost" id="avcancel" type="button">Cancel preview</button></div>';
   var b1=bb.querySelector('#avbuybtn');if(b1)b1.onclick=function(){confirming=true;paint()};
   var b2=bb.querySelector('#avconfirm');if(b2)b2.onclick=function(){doBuy()};
   bb.querySelector('#avcancel').onclick=function(){preview=null;confirming=false;el.querySelector('#avmsg').textContent='Preview cancelled. Nothing charged.';paint()};
  }else{bb.className='buybar';bb.innerHTML=''}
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
  if(owned(cat,id)){preview=null;confirming=false;var p={};p[cat]=id;setCfg(p);msg.textContent='';paint();return}
  preview={cat:cat,id:id};confirming=false;
  msg.textContent='Free preview — nothing charged. Buy only if you want to own it.';
  paint();
 }
 function doBuy(){
  if(!preview)return;
  var msg=el.querySelector('#avmsg'),pc=preview.cat,pid=preview.id;
  if(!window.LLGlow||!LLGlow.user()){msg.textContent='Sign in first — still nothing charged.';if(window.LLGlow)LLGlow.open();return}
  msg.textContent='Charging confirmed purchase…';
  buyPart(pc,pid).then(function(r){
   if(r.ok){var p={};p[pc]=pid;setCfg(p);preview=null;confirming=false;msg.textContent='Unlocked and saved. Balance: '+Number(r.balance).toLocaleString('en-US')+' Glow.'}
   else{confirming=false;msg.textContent=r.why==='insufficient'?'Need '+r.cost.toLocaleString('en-US')+' Glow — nothing charged. Preview stays free.':'That did not go through. Nothing was charged.'}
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

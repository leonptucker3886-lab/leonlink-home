/* LeonLink Collection: trophies, achievements, collectables, Glow upgrades.
   Local-first (this device). Glow itself is server-side via LLGlow
   (arc_profiles.tokens / arc_glow_delta); signed-out earns nothing. */
(function(){
'use strict';
if(window.LLCollection)return;
var KEY='ll_profile_v1';
var CHAPTERS=[
 {key:'joust',n:'I · Trailer Park Joust',who:'Clyde'},
 {key:'run',n:'II · 4-Wheeler Adventure',who:'Marcus'},
 {key:'navy',n:'III · Pond Warfare',who:'Courtney'},
 {key:'rps',n:'IV · Cockroach, Foot, Atomic Bomb',who:'Ali'},
 {key:'rap',n:'V · Ain\u2019t Funny Man',who:'April'},
 {key:'woods',n:'VI · Leon\u2019s Last Match',who:'Leon'}];
/* 3 collectables per chapter: clear / event clear / rare drop */
var ITEMS={
 joust:[['Chalk Line','The line Clyde drew in the dust.'],['Trash-Can Lid','Dented exactly where the lance landed.'],['Golden Pool Cue','Rare. It hums when the needle hits gold.']],
 run:[['Chewed Mud Flap','Proof the red four-wheeler won.'],['Gas Can','Empty. Marcus ran the last mile on fumes.'],['Bunny\u2019s Bent Rim','Rare. The black four-wheeler never ran straight again.']],
 navy:[['Bait Shop Receipt','Two weeks before the war ended.'],['Pool Noodle','Bunny Man\u2019s flagship lifeboat.'],['Bathtub Flagship','Rare. Ears still attached.']],
 rps:[['Rules Card','In Bunny Man\u2019s own handwriting.'],['Roach Jar','The roach survived. It always does.'],['Fake Atomic Bomb','Rare. Fuse sold separately.']],
 rap:[['Eee-rabbit Contract','Cash. No address. One night only.'],['Plastic Gold Chain','It came off in April\u2019s hand.'],['Cardboard Speaker','Rare. The crowd was mostly mannequins.']],
 woods:[['Trail Lantern','Blown out weeks before the run.'],['Rabbit Tracks','Close together. He was never far.'],['The Mask','Rare. It hangs on Leon\u2019s wall.']]};
var EVENTS={
 joust:[['Dust Devil','Wind down the drag: needle sweeps 15% faster, and a win pays double Glow.',{sweep:.85,glowMul:2}],
        ['Neighbor\u2019s Porch Light','Somebody left a light on: gold zone 20% wider.',{gold:1.2}],
        ['Mower Trouble','His mower coughs: feints half as often.',{feint:.5}]],
 run:[['Loose Gravel','Gravel everywhere: hazards come faster, gas cans close 20% more gap.',{hazard:1.15,clear:1.2}],
      ['Tailwind','Wind at Marcus\u2019s back: starting gap 5 yards shorter.',{gap:-5}],
      ['Gas Can Cache','Somebody stashed extra gas: gas cans spawn twice as often.',{chili:2}]],
 navy:[['Low Water','The pond drops: sonar pings scan true, +1 ping tonight.',{pings:1}],
       ['Fog on the Pond','He fires blind twice: his first two return shots miss.',{fog:2}],
       ['Bail Bucket','His flagship bail-out fails tonight. First hit counts.',{noBail:1}]],
 rps:[['Garage Light Flicker','His ears show more: hidden rounds half as often.',{hidden:.5}],
      ['Ali Laughs First','Nerve +20 tonight. She was told to keep Ali busy.',{nerve:20}],
      ['Roach Is Restless','Winning rounds hit for 34 instead of 25.',{dmg:34}]],
 rap:[['Crowd Is Real Tonight','A real crowd: punchlines hit 25% harder.',{punch:1.25}],
      ['Borrowed Speakers','Real speakers: beat windows 15ms wider.',{window:15}],
      ['Chain Reaction','A win pays double Glow tonight.',{glowMul:2}]],
 woods:[['Moon Breaks Through','Moonlight: battery drains 20% slower.',{drain:.8}],
        ['Fresh Mud','Tracks everywhere: his lead starts 10% shorter.',{lead:.9}],
        ['Owl Watch','An owl calls his position: he ducks out of sight only once.',{hide:1}]]};
var UPGRADES=[
 {id:'golden-lance',n:'Golden Lance',cost:2500,game:'Chapter I',d:'Gold zone 10% wider in the joust. Cosmetic shine, small mercy.'},
 {id:'running-shoes',n:'Mud Tires',cost:2500,game:'Chapter II',d:'Start the four-wheeler chase 6 yards closer.'},
 {id:'sonar-buoy',n:'Sonar Buoy',cost:3500,game:'Chapter III',d:'One extra sonar ping on the pond.'},
 {id:'poker-face',n:'Poker Face',cost:3500,game:'Chapter IV',d:'Start the card game with +15 nerve.'},
 {id:'gold-chain',n:'Real Gold Chain',cost:4500,game:'Chapter V',d:'Beat windows 10ms wider. April earned it.'},
 {id:'big-lantern',n:'Big Lantern',cost:4500,game:'Chapter VI',d:'Flashlight battery drains 10% slower.'},
 {id:'mushroom-bandana',n:'Mushroom Bandana',cost:1500,game:'Profile',d:'Mushroom wears it on your profile shelf. Pure style.'},
 {id:'mask-frame',n:'Mask Frame',cost:10000,game:'Profile',d:'A gold frame for the mask on your shelf. The endgame flex.'}];
var ACH=[
 ['first-win','First Round','Win any chapter.',600],
 ['half','Three Names Down','Win three chapters.',1000],
 ['mask','The Mask on the Wall','Win all six chapters.',3000],
 ['event','Strange Night','Win during a random event.',800],
 ['events3','Weather Reader','Win under three different events.',1600],
 ['rare','Rare Find','Find a rare collectable.',1200],
 ['collector','Case File Full','Collect 12 items.',2000],
 ['complete','Collection Complete','Collect all 18 items.',6000],
 ['replay','Run It Back','Replay a chapter you already won.',600],
 ['streak','Hot Streak','Win three rounds in a row.',1600],
 ['shopper','Glow Spent Well','Buy any upgrade.',800],
 ['regular','Park Regular','Play ten rounds total.',1200]];
function fresh(){return{items:{},ach:{},upgrades:{},wins:{},plays:0,winStreak:0,eventsWon:{},glowDay:'',glowToday:0,paid:{},runs:{},pendingGlow:[]}}
var S=fresh();
try{var raw=JSON.parse(localStorage.getItem(KEY)||'null');if(raw)S=Object.assign(fresh(),raw)}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function today(){return new Date().toDateString()}
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
/* Event for a run: varies by chapter, day and run count, so replays differ. */
function eventFor(chKey){
  var list=EVENTS[chKey]||[];if(!list.length)return null;
  var run=S.runs[chKey]||0;
  var i=hash(chKey+'|'+today()+'|'+run)%list.length;
  var e=list[i];return{id:chKey+':'+i,name:e[0],desc:e[1],fx:e[2]};
}
function startRun(chKey){var ev=eventFor(chKey);S.runs[chKey]=(S.runs[chKey]||0)+1;S.plays++;save();return ev}
function hasUpgrade(id){return!!S.upgrades[id]}
/* Glow: signed-in only, server delta, daily earn cap 2,500 (wheel-scale: Daily Glow Wheel EV ~2,348/day), milestone once per account. */
function earnGlow(amount,reason,milestoneKey){
  return new Promise(function(res){
    if(!window.LLGlow){if(milestoneKey)queueGlow(amount,reason,milestoneKey);res({paid:0,why:'signed-out'});return}
    LLGlow.ready.then(function(){
      var u=LLGlow.user();if(!u){if(milestoneKey)queueGlow(amount,reason,milestoneKey);res({paid:0,why:'signed-out'});return}
      if(milestoneKey){var k=u.id+':'+milestoneKey;if(S.paid[k]){res({paid:0,why:'already'});return}}
      if(S.glowDay!==today()){S.glowDay=today();S.glowToday=0}
      var room=Math.max(0,2500-S.glowToday);var pay=milestoneKey?amount:Math.min(amount,room); /* one-time milestones pay in full; repeat wins cap daily */
      if(pay<=0){res({paid:0,why:'daily-cap'});return}
      LLGlow.delta(pay,reason).then(function(bal){
        if(bal==null){if(milestoneKey)queueGlow(amount,reason,milestoneKey);res({paid:0,why:'failed'});return}
        S.glowToday+=pay;if(milestoneKey)S.paid[u.id+':'+milestoneKey]=1;save();
        res({paid:pay,balance:bal});
      });
    });
  });
}
function queueGlow(amount,reason,milestoneKey){
  if(!S.pendingGlow)S.pendingGlow=[];
  if(!S.pendingGlow.some(function(p){return p.k===milestoneKey})){S.pendingGlow.push({a:amount,r:reason,k:milestoneKey});save()}
}
/* Pay queued one-time Glow (earned while signed out) once signed in. */
function flushGlow(){
  if(!window.LLGlow||!S.pendingGlow||!S.pendingGlow.length)return Promise.resolve(0);
  return LLGlow.ready.then(function(){
    if(!LLGlow.user())return 0;
    var queue=S.pendingGlow.slice();S.pendingGlow=[];save();
    return Promise.all(queue.map(function(p){return earnGlow(p.a,p.r,p.k)})).then(function(rs){
      return rs.reduce(function(a,r){return a+(r.paid||0)},0);
    });
  });
}
function grantAch(id,out){
  if(S.ach[id])return;var a=ACH.filter(function(x){return x[0]===id})[0];if(!a)return;
  S.ach[id]=Date.now();out.achievements.push({id:id,name:a[1],glow:a[3]});
  out.glowPromises.push(earnGlow(a[3],'achievement '+id,'ach:'+id));
}
function recordWin(chKey,event,opts){
  opts=opts||{};var out={items:[],achievements:[],glowPromises:[],glow:0};
  var first=!S.wins[chKey];S.wins[chKey]=(S.wins[chKey]||0)+1;S.winStreak++;
  var items=ITEMS[chKey]||[];
  function give(i,rare){var id=chKey+':'+i;if(!S.items[id]){S.items[id]=Date.now();out.items.push({id:id,name:items[i][0],desc:items[i][1],rare:!!rare})}}
  give(0);if(event)give(1);
  /* rare: 25% seeded drop, or guaranteed on 4th win of the chapter (pity) */
  var seed=hash(chKey+'|'+S.wins[chKey]+'|'+today())%100;
  if(seed<25||S.wins[chKey]>=4)give(2,true);
  if(event)S.eventsWon[event.id]=1;
  var winCount=Object.keys(S.wins).length,itemCount=Object.keys(S.items).length;
  grantAch('first-win',out);
  if(winCount>=3)grantAch('half',out);
  if(winCount>=6)grantAch('mask',out);
  if(event)grantAch('event',out);
  if(Object.keys(S.eventsWon).length>=3)grantAch('events3',out);
  if(out.items.some(function(i){return i.rare}))grantAch('rare',out);
  if(itemCount>=12)grantAch('collector',out);
  if(itemCount>=18)grantAch('complete',out);
  if(!first)grantAch('replay',out);
  if(S.winStreak>=3)grantAch('streak',out);
  if(S.plays>=10)grantAch('regular',out);
  save();
  var base=first?500:100;var mul=(event&&event.fx&&event.fx.glowMul)||1;
  out.glowPromises.push(flushGlow());
  out.glowPromises.push(earnGlow(base*mul,'live-or-let-die '+chKey+(first?' first win':' win'),first?'lld-first-'+chKey:null));
  return Promise.all(out.glowPromises).then(function(rs){
    out.glow=rs.reduce(function(a,r){return a+(r.paid||0)},0);
    out.signedOut=rs.some(function(r){return r.why==='signed-out'});
    delete out.glowPromises;return out;
  });
}
function recordLoss(){S.winStreak=0;save()}
function buyUpgrade(id){
  var up=UPGRADES.filter(function(u){return u.id===id})[0];
  if(!up)return Promise.resolve({ok:false,why:'unknown'});
  if(S.upgrades[id])return Promise.resolve({ok:false,why:'owned'});
  if(!window.LLGlow)return Promise.resolve({ok:false,why:'signed-out'});
  return LLGlow.ready.then(function(){
    var u=LLGlow.user();if(!u)return{ok:false,why:'signed-out'};
    var bal=LLGlow.balance();if(bal!=null&&bal<up.cost)return{ok:false,why:'insufficient',balance:bal};
    return LLGlow.delta(-up.cost,'upgrade '+id).then(function(nb){
      if(nb==null)return{ok:false,why:'failed'};
      S.upgrades[id]=Date.now();var out={achievements:[],glowPromises:[]};grantAch('shopper',out);save();
      return Promise.all(out.glowPromises).then(function(){return{ok:true,balance:LLGlow.balance(),upgrade:up}});
    });
  });
}
function trophies(){
  var t=CHAPTERS.map(function(c){return{id:'t-'+c.key,name:c.who+'\u2019s Round',desc:c.n,won:!!S.wins[c.key]}});
  t.push({id:'t-mask',name:'The Mask',desc:'All six rounds won',won:Object.keys(S.wins).length>=6});
  t.push({id:'t-collection',name:'Full Shelf',desc:'All 18 collectables',won:Object.keys(S.items).length>=18});
  return t;
}
window.LLCollection={CHAPTERS:CHAPTERS,ITEMS:ITEMS,EVENTS:EVENTS,UPGRADES:UPGRADES,ACH:ACH,
 state:function(){return S},eventFor:eventFor,startRun:startRun,hasUpgrade:hasUpgrade,
 recordWin:recordWin,recordLoss:recordLoss,buyUpgrade:buyUpgrade,trophies:trophies,earnGlow:earnGlow,flushGlow:flushGlow};
/* Pay any queued one-time Glow as soon as a signed-in account is present. */
if(window.LLGlow){LLGlow.ready.then(function(){flushGlow()});if(LLGlow.on)LLGlow.on(function(u){if(u)flushGlow()})}
})();

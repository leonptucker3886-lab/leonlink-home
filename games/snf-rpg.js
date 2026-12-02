/* Sun N Fun Home Base: economy, careers and decisions. Pure logic, saved under snf_rpg_v1.
   Park Bucks are an in-story currency only. They never convert to casino chips or Glow. */
(function(){
'use strict';
var KEY='snf_rpg_v1';
var GOODS={
 catfish:{n:'Catfish',e:'🐟',p:14,vol:.12},scrap:{n:'Scrap metal',e:'🔩',p:9,vol:.15},ribs:{n:'Smoked ribs',e:'🍖',p:30,vol:.10},
 tea:{n:'Sweet tea',e:'🧋',p:5,vol:.08},wood:{n:'Firewood',e:'🪵',p:6,vol:.1},parts:{n:'Engine parts',e:'⚙️',p:40,vol:.14},
 antique:{n:'Antique',e:'🏺',p:180,vol:.35,rare:1},goldfish:{n:'Golden catfish',e:'✨',p:420,vol:.3,rare:1},meteor:{n:'Meteorite chunk',e:'☄️',p:900,vol:.45,rare:1}};
var RANKS=[0,60,180,400,800];
var CAREERS={
 mechanic:{n:'Mechanic',boss:'Leon',e:'🔧',pay:22,en:25,out:{scrap:1},ranks:['Grease Monkey','Wrench','Mechanic','Shop Foreman','Garage Legend'],perk:'Rank 3+: the Workshop makes 2 Engine parts per craft'},
 fisher:{n:'Fisher',boss:'Catfish Carl',e:'🎣',pay:10,en:20,out:{catfish:2},rare:{goldfish:.03},ranks:['Bait Boy','Angler','Fisher','River Rat','Catfish King'],perk:'Chance of a Golden catfish each shift'},
 cook:{n:'Pit Cook',boss:'April',e:'🍖',pay:18,en:22,out:{ribs:1},ranks:['Dishwasher','Line Cook','Pit Cook','Pitmaster','BBQ Royalty'],perk:'Rank 3+: the Smoker makes 2 ribs per batch'},
 deputy:{n:'Deputy',boss:'Deputy Boone',e:'⭐',pay:28,en:30,rep:2,ranks:['Volunteer','Cadet','Deputy','Sergeant','Sheriff'],perk:'+2 reputation every shift, and thieves leave you alone'},
 caller:{n:'Bingo Caller',boss:'Granny Jo',e:'🎱',pay:16,en:12,ranks:['Card Runner','Caller','Head Caller','Hall Boss','Bingo Matriarch'],perk:'Cheap on energy; tips grow with your reputation'},
 scrapper:{n:'Scrapper',boss:'Big Daryl',e:'♻️',pay:8,en:28,out:{scrap:3,wood:1},rare:{antique:.04},ranks:['Picker','Hauler','Scrapper','Yard Boss','Junk Baron'],perk:'Chance of finding an Antique'},
 watch:{n:'Night Watch',boss:'Bunny Man',e:'🐰',pay:34,en:35,ranks:['Lookout','Watchman','Night Owl','Shadow','Keeper of the Woods'],perk:'Best pay; unlocks the Lantern (rank 2) and the Cape (rank 5)'}};
var ROOMS={
 bunk:{n:'Bunk',e:'🛏️',costs:[120,400,1100],d:'Max energy 100 → 120 → 145 → 175'},
 workshop:{n:'Workshop',e:'🛠️',costs:[180,500,1400],d:'Craft 3 scrap into Engine parts. +10% Mechanic & Scrapper pay per level'},
 smoker:{n:'Smoker',e:'🔥',costs:[150,450,1200],d:'Smoke 2 catfish + 1 firewood into ribs. +10% Cook pay per level'},
 garden:{n:'Garden',e:'🌻',costs:[90,300,900],d:'Free sweet tea every morning (2 / 4 / 7)'},
 porch:{n:'Porch',e:'🪑',costs:[100,350,1000],d:'Neighbors visit: +1 / +2 / +3 reputation a day'},
 safe:{n:'Safe',e:'🔒',costs:[200,700,2000],d:'Protects cash from theft. Bank interest +0.25% a day per level'},
 wardrobe:{n:'Wardrobe',e:'👔',costs:[120,400],d:'Trader Moe visits more often and gives 10% / 20% off'}};
var MOE_ITEMS=[['hat','top-hat',650],['top','sequin-jacket',900],['shoes','gold-kicks',800],['face','gold-tooth',450],['neck','gold-chain',1200],['extra','guitar',700]];
/* Shift decisions. Outcome keys: b cash, rep, xp, en, item [good,n], rare [good,chance], bad {p,t,b,rep,en}, good {p,t,b,boom}. */
var EVENTS={
 mechanic:[{q:'A tourist\'s RV dies at the gate. They\'re in a hurry.',a:[['Charge rush rates',{b:45,rep:-3}],['Fix it fair and quick',{b:20,rep:4,xp:5}]]},
  {q:'A customer\'s truck has a cracked block. You could swap in junk parts and say nothing.',a:[['Tell the customer the truth',{rep:5,xp:6}],['Swap it quietly',{b:60,rep:-4,bad:{p:.35,t:'The customer found out and wants a refund, plus the whole park heard.',b:-90,rep:-10}}]]}],
 fisher:[{q:'Carl swears the big ones sit under the old dock, past the NO FISHING sign.',a:[['Respect the sign',{xp:4,rep:1}],['Sneak under the dock',{item:['catfish',4],rare:['goldfish',.06],bad:{p:.3,t:'Boone wrote you a $40 ticket.',b:-40}}]]},
  {q:'A kid at the pond can\'t get a bite.',a:[['Teach them your knot',{rep:4,xp:3}],['Sell them your lucky bait',{b:15}]]}],
 cook:[{q:'A church bus pulls in and you\'re nearly out of ribs.',a:[['Work a double (−15 energy)',{en:-15,b:90,rep:3,xp:5}],['Hang the SOLD OUT sign',{rep:-2}]]},
  {q:'April wants to try a secret sauce. Costs $60, nobody\'s tasted it.',a:[['Back her',{b:-60,xp:4,good:{p:.5,t:'The sauce is a hit! Ribs are selling high all over the park.',boom:'ribs'}}],['Stick with the classic',{xp:3}]]}],
 deputy:[{q:'Daryl\'s horseshoe game got loud again.',a:[['Warning and a handshake',{rep:4,xp:4}],['Write the ticket',{b:25,rep:-4}]]},
  {q:'You catch a teen tagging the bingo hall.',a:[['Make them repaint it with you',{rep:6,xp:5}],['Take $50 to look away',{b:50,rep:-6,bad:{p:.3,t:'Granny Jo saw. Word got around.',rep:-15}}]]}],
 caller:[{q:'A regular insists the cards are rigged.',a:[['Let them inspect the cage',{rep:5,xp:3}],['Ban them for the night',{rep:-3,b:10}]]},
  {q:'Granny Jo offers you a cut to run a late blackout game.',a:[['Run it (−15 energy)',{b:70,en:-15,xp:6}],['Go home and rest',{en:10}]]}],
 scrapper:[{q:'An old fridge on the curb. Could be copper, could be junk.',a:[['Haul it (−20 energy)',{en:-20,item:['scrap',4],rare:['antique',.12]}],['Leave it',{}]]},
  {q:'Daryl will split a load if you lend him your truck.',a:[['Lend it',{item:['scrap',3],rep:3}],['Keep your truck',{xp:1}]]}],
 watch:[{q:'Lights in the woods past the old Ponderosa line.',a:[['Investigate',{xp:10,rare:['meteor',.08],bad:{p:.25,t:'You twisted an ankle in the dark.',en:-40}}],['Report it to Boone',{rep:3,xp:3}]]},
  {q:'Bunny Man hands you a sealed box and says: don\'t open it.',a:[['Don\'t open it',{rep:5,xp:8,good:{p:.3,t:'Next morning the box is gone and $150 sits in its place.',b:150}}],['Peek inside',{xp:2,rare:['antique',.5],rep:-5}]]}]};
var MARKET_NEWS=[['ribs',1.6,'Fish fry festival: rib prices are up!'],['catfish',.6,'The river\'s running thick: catfish prices crash.'],['scrap',1.7,'The scrapyard in town is paying double for metal.'],['parts',1.5,'Tourist season: engine parts are in demand.'],['tea',2,'Heat wave! Sweet tea is selling like crazy.'],['antique',1.8,'A collector is touring the park this week.'],['wood',1.8,'Cold snap: firewood is scarce.']];
function R(){return Math.random()}
function fresh(){var p={};for(var g in GOODS)p[g]=GOODS[g].p;
 return {v:1,bucks:150,bank:0,debt:0,day:1,energy:100,rep:0,career:null,switched:0,careers:{},inv:{tea:2},prices:p,rooms:{},shares:0,sharePrice:20,
  unlocks:{},moe:null,news:null,contract:null,log:['Day 1. The war with Ponderosa is over, and Sun N Fun is rebuilding. Your trailer is empty. Pick a career and get to work.'],
  stats:{earned:0,spent:0,shifts:0,best:0}}}
function load(){try{var d=JSON.parse(localStorage.getItem(KEY)||'null');if(!d||d.v!==1)return fresh();var f=fresh();for(var k in f)if(d[k]===undefined)d[k]=f[k];for(var g in GOODS)if(d.prices[g]==null)d.prices[g]=GOODS[g].p;return d}catch(e){return fresh()}}
function save(S){localStorage.setItem(KEY,JSON.stringify(S))}
function lvl(S,r){return S.rooms[r]||0}
function maxEnergy(S){return [100,120,145,175][lvl(S,'bunk')]}
function rank(S,c){var x=(S.careers[c]||{}).xp||0,r=0;for(var i=0;i<RANKS.length;i++)if(x>=RANKS[i])r=i;return r}
function log(S,t){S.log.unshift('Day '+S.day+': '+t);S.log=S.log.slice(0,40)}
function addInv(S,g,n){S.inv[g]=Math.max(0,(S.inv[g]||0)+n)}
function cash(S,n){S.bucks+=n;if(n>0)S.stats.earned+=n;else S.stats.spent-=n}
function worth(S){var w=S.bucks+S.bank-S.debt+S.shares*S.sharePrice;for(var g in S.inv)w+=(S.inv[g]||0)*Math.round(S.prices[g]*.85);return Math.round(w)}
function checkUnlocks(S){var u=S.unlocks,n=[];function give(k,why){if(!u[k]){u[k]=1;n.push(k.split(':')[1]);log(S,'★ Rare unlock: '+k.split(':')[1]+' ('+why+')')}}
 if(S.rep>=100)give('hat:crown','Park Mayor');if(worth(S)>=5000)give('top:suit','net worth $5,000');
 if(rank(S,'watch')>=1)give('extra:lantern','Night Watch rank 2');if(rank(S,'watch')>=4)give('extra:cape','Night Watch rank 5');return n}
function title(S){return S.rep>=100?'Park Mayor':S.rep>=60?'Pillar of the Park':S.rep>=25?'Good Neighbor':S.rep>=0?'Newcomer':S.rep>=-30?'Troublemaker':'Outcast'}
function chooseCareer(S,c){if(!CAREERS[c])return 'No such job.';if(S.career===c)return 'You already work there.';
 if(S.career&&S.switched===S.day)return 'You already changed jobs today. Sleep on it.';
 S.career=c;S.switched=S.day;S.careers[c]=S.careers[c]||{xp:0,shifts:0};log(S,'Started working as a '+CAREERS[c].n+' for '+CAREERS[c].boss+'.');save(S);return 'You now work for '+CAREERS[c].boss+'.'}
function payFor(S,c){var C=CAREERS[c],r=rank(S,c),m=1+.25*r;
 if(c==='mechanic'||c==='scrapper')m+=.1*lvl(S,'workshop');if(c==='cook')m+=.1*lvl(S,'smoker');
 var p=C.pay*m;if(c==='caller')p+=Math.min(20,Math.max(0,S.rep)*.12);if(S.rep<-30)p*=.8;return Math.round(p)}
function work(S){var c=S.career;if(!c)return {msg:'Pick a career first.'};var C=CAREERS[c];
 if(S.energy<C.en)return {msg:'Too tired. Sleep in your bunk to get your energy back.'};
 var before=rank(S,c);S.energy-=C.en;var pay=payFor(S,c);cash(S,pay);var got=[];
 for(var g in (C.out||{})){addInv(S,g,C.out[g]);got.push(C.out[g]+' '+GOODS[g].e)}
 for(var g2 in (C.rare||{}))if(R()<C.rare[g2]*(1+.25*before)){addInv(S,g2,1);got.push('RARE '+GOODS[g2].e+' '+GOODS[g2].n)}
 if(C.rep)S.rep+=C.rep;var cr=S.careers[c];cr.xp+=6+Math.floor(Math.max(0,S.rep)/50);cr.shifts++;S.stats.shifts++;
 var msg='Shift done: +$'+pay+(got.length?' and '+got.join(', '):'')+'.';var after=rank(S,c);
 if(after>before){msg+=' PROMOTED to '+C.ranks[after]+'!';log(S,'Promoted to '+C.ranks[after]+' ('+C.n+').')}
 var ev=null;if(R()<.4){var L=EVENTS[c];ev=Math.floor(R()*L.length)}
 checkUnlocks(S);save(S);return {msg:msg,event:ev==null?null:{career:c,i:ev,q:EVENTS[c][ev].q,a:EVENTS[c][ev].a.map(function(x){return x[0]})}}}
function decide(S,c,i,k){var E=EVENTS[c]&&EVENTS[c][i];if(!E||!E.a[k])return '';var o=E.a[k][1],t=[];
 if(o.b){cash(S,o.b);t.push((o.b>0?'+$':'−$')+Math.abs(o.b))}if(o.rep){S.rep+=o.rep;t.push((o.rep>0?'+':'')+o.rep+' rep')}
 if(o.xp&&S.careers[c]){S.careers[c].xp+=o.xp;t.push('+'+o.xp+' XP')}if(o.en){S.energy=Math.max(0,Math.min(maxEnergy(S),S.energy+o.en))}
 if(o.item){addInv(S,o.item[0],o.item[1]);t.push('+'+o.item[1]+' '+GOODS[o.item[0]].e)}
 if(o.rare&&R()<o.rare[1]){addInv(S,o.rare[0],1);t.push('RARE '+GOODS[o.rare[0]].n+'!')}
 var extra='';if(o.bad&&R()<o.bad.p){extra=' '+o.bad.t;if(o.bad.b)cash(S,o.bad.b);if(o.bad.rep)S.rep+=o.bad.rep;if(o.bad.en)S.energy=Math.max(0,S.energy+o.bad.en)}
 if(o.good&&R()<o.good.p){extra=' '+o.good.t;if(o.good.b)cash(S,o.good.b);if(o.good.boom){S.prices[o.good.boom]=Math.round(S.prices[o.good.boom]*1.6);S.news=o.good.t}}
 var m=E.a[k][0]+': '+(t.join(', ')||'nothing changed')+'.'+extra;log(S,m);checkUnlocks(S);save(S);return m}
function buyPrice(S,g){return Math.ceil(S.prices[g]*1.08)}
function sellPrice(S,g){return Math.max(1,Math.floor(S.prices[g]*.92))}
function buy(S,g,n){n=n||1;var cost=buyPrice(S,g)*n;if(GOODS[g].rare)return 'Rare goods only come from work, crates and Trader Moe.';if(S.bucks<cost)return 'Not enough cash.';
 cash(S,-cost);addInv(S,g,n);S.prices[g]*=1+.02*n;save(S);return 'Bought '+n+' '+GOODS[g].n+' for $'+cost+'.'}
function sell(S,g,n){n=Math.min(n||1,S.inv[g]||0);if(!n)return 'You have none.';var tot=0;for(var i=0;i<n;i++){tot+=sellPrice(S,g);S.prices[g]*=.97}
 cash(S,tot);addInv(S,g,-n);S.stats.best=Math.max(S.stats.best,tot);save(S);return 'Sold '+n+' '+GOODS[g].n+' for $'+tot+'.'}
function craft(S,what){
 if(what==='parts'){if(!lvl(S,'workshop'))return 'Build a Workshop first.';if((S.inv.scrap||0)<3)return 'Need 3 scrap.';if(S.energy<10)return 'Too tired.';
  var n=rank(S,'mechanic')>=2?2:1;addInv(S,'scrap',-3);addInv(S,'parts',n);S.energy-=10;save(S);return 'Built '+n+' Engine part'+(n>1?'s':'')+'.'}
 if(what==='ribs'){if(!lvl(S,'smoker'))return 'Build a Smoker first.';if((S.inv.catfish||0)<2||(S.inv.wood||0)<1)return 'Need 2 catfish and 1 firewood.';if(S.energy<10)return 'Too tired.';
  var m=rank(S,'cook')>=2?2:1;addInv(S,'catfish',-2);addInv(S,'wood',-1);addInv(S,'ribs',m);S.energy-=10;save(S);return 'Smoked '+m+' rack'+(m>1?'s':'')+' of ribs.'}
 return ''}
function upgrade(S,r){var D=ROOMS[r],l=lvl(S,r);if(!D)return '';if(l>=D.costs.length)return D.n+' is maxed out.';var c=D.costs[l];
 if(S.bucks<c)return 'Need $'+c+'.';cash(S,-c);S.rooms[r]=l+1;log(S,(l?'Upgraded':'Built')+' the '+D.n+' (level '+(l+1)+').');checkUnlocks(S);save(S);return D.n+' is now level '+(l+1)+'.'}
function deposit(S,n){n=Math.min(Math.floor(n),S.bucks);if(n<=0)return 'Nothing to deposit.';S.bucks-=n;S.bank+=n;save(S);return 'Deposited $'+n+'.'}
function withdraw(S,n){n=Math.min(Math.floor(n),S.bank);if(n<=0)return 'Nothing to withdraw.';S.bank-=n;S.bucks+=n;save(S);return 'Withdrew $'+n+'.'}
function creditLimit(S){var r=0;for(var c in S.careers)r=Math.max(r,rank(S,c));return Math.max(0,100+Math.max(0,S.rep)*5+r*150)}
function borrow(S,n){n=Math.floor(n);if(S.debt+n>creditLimit(S))return 'The credit union won\'t lend you that much. Limit: $'+creditLimit(S)+'.';S.debt+=n;S.bucks+=n;log(S,'Borrowed $'+n+' at 3% a day.');save(S);return 'Borrowed $'+n+'. Interest is 3% a day.'}
function repay(S,n){n=Math.min(Math.floor(n),S.debt,S.bucks);if(n<=0)return 'Nothing to repay.';S.debt-=n;S.bucks-=n;save(S);return 'Repaid $'+n+'.'}
function shares(S,n){if(n>0){var c=Math.ceil(S.sharePrice*n);if(S.bucks<c)return 'Not enough cash.';cash(S,-c);S.shares+=n;save(S);return 'Bought '+n+' Co-op share'+(n>1?'s':'')+' for $'+c+'.'}
 n=Math.min(-n,S.shares);if(!n)return 'You own no shares.';var g=Math.floor(S.sharePrice*n);cash(S,g);S.shares-=n;save(S);return 'Sold '+n+' share'+(n>1?'s':'')+' for $'+g+'.'}
function crate(S){var c=120;if(S.bucks<c)return 'A mystery crate costs $120.';cash(S,-c);var x=R(),m;
 if(x<.03){addInv(S,'meteor',1);m='☄️ A METEORITE CHUNK! Jackpot.'}else if(x<.12){addInv(S,'goldfish',1);m='✨ A Golden catfish, somehow still shiny.'}
 else if(x<.35){addInv(S,'antique',1);m='🏺 An Antique.'}else if(x<.7){addInv(S,'parts',2);m='⚙️ 2 Engine parts.'}else{addInv(S,'scrap',5);m='🔩 Just scrap. 5 pieces of it.'}
 log(S,'Opened a mystery crate: '+m);save(S);return m}
function moePrice(S,p){return Math.round(p*(1-.1*lvl(S,'wardrobe')))}
function buyMoe(S,i){if(!S.moe||!S.moe.items[i])return 'Trader Moe isn\'t here today.';var it=S.moe.items[i],k=it[0]+':'+it[1];if(S.unlocks[k])return 'You already own that.';
 var p=moePrice(S,it[2]);if(S.bucks<p)return 'Moe wants $'+p+'.';cash(S,-p);S.unlocks[k]=1;log(S,'Bought the rare '+it[1]+' from Trader Moe.');save(S);return 'The '+it[1]+' is yours. Wear it in the Resident Builder.'}
function newContract(S){var pool=['catfish','scrap','ribs','parts','wood','tea'],g=pool[Math.floor(R()*pool.length)],n=3+Math.floor(R()*6),pay=Math.round(GOODS[g].p*n*(1.5+R()*.6)),who=['Leon','April','Big Daryl','Granny Jo','Catfish Carl','the Ponderosa rebuild crew'][Math.floor(R()*6)];
 return {g:g,n:n,pay:pay,who:who,due:S.day+3,taken:false}}
function takeContract(S){if(!S.contract||S.contract.taken)return '';S.contract.taken=true;save(S);return 'Deal. Deliver by day '+S.contract.due+'.'}
function deliver(S){var k=S.contract;if(!k||!k.taken)return 'No active contract.';if((S.inv[k.g]||0)<k.n)return 'You need '+k.n+' '+GOODS[k.g].n+'.';
 addInv(S,k.g,-k.n);cash(S,k.pay);S.rep+=3;log(S,'Delivered a contract to '+k.who+' for $'+k.pay+'.');S.contract=null;checkUnlocks(S);save(S);return 'Paid $'+k.pay+'. +3 rep.'}
function rent(S){var l=0;for(var r in S.rooms)l+=S.rooms[r];return 15+6*l}
function sleep(S){var m=[];S.day++;S.energy=maxEnergy(S);
 var rt=rent(S);if(S.bucks>=rt){S.bucks-=rt;S.stats.spent+=rt;m.push('Paid $'+rt+' lot rent.')}else{S.debt+=rt-S.bucks;S.bucks=0;S.rep-=2;m.push('Couldn\'t cover rent. $'+rt+' went on your tab.')}
 var ir=.005+.0025*lvl(S,'safe'),int=Math.floor(S.bank*ir);if(int>0){S.bank+=int;m.push('Bank paid $'+int+' interest.')}
 if(S.debt>0){var di=Math.ceil(S.debt*.03);S.debt+=di;m.push('Loan interest: $'+di+'.')}
 S.news=null;for(var g in GOODS){var b=GOODS[g].p,p=S.prices[g];p+=(b-p)*.25;p*=1+(R()*2-1)*GOODS[g].vol;S.prices[g]=Math.max(1,Math.round(p*10)/10)}
 if(R()<.3){var n=MARKET_NEWS[Math.floor(R()*MARKET_NEWS.length)];S.prices[n[0]]=Math.round(S.prices[n[0]]*n[1]*10)/10;S.news=n[2];m.push('📰 '+n[2])}
 var sp=S.sharePrice;sp*=1+(R()*.16-.07);S.sharePrice=Math.max(3,Math.round(sp*100)/100);
 if(S.shares&&S.day%7===0){var dv=Math.floor(S.shares*S.sharePrice*.04);cash(S,dv);m.push('Co-op dividend: $'+dv+'.')}
 var gd=[0,2,4,7][lvl(S,'garden')];if(gd){addInv(S,'tea',gd);m.push('Garden: +'+gd+' sweet tea.')}
 var pr=lvl(S,'porch');if(pr){S.rep+=pr;m.push('Neighbors stopped by: +'+pr+' rep.')}
 if(S.bucks>200&&!lvl(S,'safe')&&S.career!=='deputy'&&R()<.08){var lost=Math.floor(S.bucks*.2);S.bucks-=lost;m.push('🚨 Somebody broke into your trailer and took $'+lost+'. A Safe would stop that.')}
 S.moe=null;if(R()<.18+.08*lvl(S,'wardrobe')){var pool=MOE_ITEMS.filter(function(x){return !S.unlocks[x[0]+':'+x[1]]}).sort(function(){return R()-.5}).slice(0,3);if(pool.length){S.moe={items:pool};m.push('🧳 Trader Moe rolled into the park with rare goods. He leaves tomorrow.')}}
 if(S.contract&&S.contract.taken&&S.day>S.contract.due){S.rep-=5;m.push('You missed the contract for '+S.contract.who+'. −5 rep.');S.contract=null}
 if(!S.contract||(!S.contract.taken&&R()<.5))S.contract=newContract(S);
 if(R()<.04){addInv(S,'meteor',1);m.push('☄️ A meteor shower last night! You found a chunk in the yard.')}
 checkUnlocks(S);log(S,m.join(' '));save(S);return m}
window.SNFRPG={KEY:KEY,GOODS:GOODS,CAREERS:CAREERS,ROOMS:ROOMS,RANKS:RANKS,MOE_ITEMS:MOE_ITEMS,load:load,save:save,fresh:fresh,lvl:lvl,maxEnergy:maxEnergy,rank:rank,worth:worth,title:title,
 chooseCareer:chooseCareer,payFor:payFor,work:work,decide:decide,buy:buy,sell:sell,buyPrice:buyPrice,sellPrice:sellPrice,craft:craft,upgrade:upgrade,deposit:deposit,withdraw:withdraw,
 creditLimit:creditLimit,borrow:borrow,repay:repay,shares:shares,crate:crate,moePrice:moePrice,buyMoe:buyMoe,takeContract:takeContract,deliver:deliver,rent:rent,sleep:sleep,checkUnlocks:checkUnlocks};
})();

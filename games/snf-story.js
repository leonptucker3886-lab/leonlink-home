/* Sun N Fun: After the Ponderosa War. NPCs, guilds, side quests and the main storyline.
   Story state lives in the Home Base save (S.story). Park Bucks only, never chips or Glow. */
(function(){
'use strict';
var G=window.SNFRPG;
function R(){return Math.random()}
var NPCS={
 hollis:{n:'Colonel Hollis Pike',e:'🎖️',where:'Ponderosa ruins',bio:'Led Ponderosa in the war and lost. Lives in a burned-out Airstream past the line, too proud to ask for help and too tired to fight.',likes:'parts',lines:['"Don\'t mistake my surrender for agreement."','"Your people fought dirty. So did mine."','"I owe you. I hate owing people. Sit down anyway."','"If Ponderosa rises again, it rises with Sun N Fun."']},
 lottie:{n:'Lottie Vance',e:'🧷',where:'Refugee Row',bio:'Ponderosa seamstress who walked over with a sewing kit and nothing else. Patches clothes for both sides and remembers every face.',likes:'tea',lines:['"I don\'t care who won. I care who\'s cold."','"Folks look at me like the enemy. You don\'t."','"Ever sewn a flag? You will."','"I made you something. Don\'t make it weird."']},
 tadpole:{n:'Tadpole',e:'🐸',where:'Drainage creek',bio:'Ten-year-old war orphan who knows every tunnel the Ponderosa crews dug. Trades secrets for snacks.',likes:'ribs',lines:['"I know a hole you don\'t know about."','"Ribs first. Then I talk."','"Bunny Man ain\'t scary. He\'s just sad."','"You\'re alright. For a grown-up."']},
 ruth:{n:'Sister Ruth',e:'⛑️',where:'Clinic tent',bio:'Field nurse who patched up both armies. Runs the clinic on donations and spite.',likes:'catfish',lines:['"Wipe your boots. This is a hospital, technically."','"Half my patients got hurt rebuilding, not fighting."','"You keep showing up. That means something."','"When I go, you keep this tent open. Promise me."']},
 dale:{n:'Reverend Dale Shorter',e:'📖',where:'Chapel on cinder blocks',bio:'Preacher, auctioneer and bootlegger. Quietly runs the Salvage Syndicate.',likes:'wood',lines:['"Every soul\'s for sale. Most of \'em cheap."','"Peace is a thing you build, not a thing you sign."','"Come Sunday. There\'s pie."','"I\'ll tell you what I never told the congregation."']},
 calder:{n:'Calder Voss',e:'💼',where:'Shiny truck by the gate',bio:'Land agent for Gulfline Holdings. Wants both parks bulldozed for condos, and he is patient.',likes:'antique',lines:['"Lovely community. Shame about the zoning."','"Everyone has a number. What\'s yours?"','"You\'re smarter than these people. Let\'s talk."','"Fine. Gulfline has other rounds."']},
 moe:{n:'Trader Moe',e:'🧳',where:'Wherever he parks',bio:'Sold supplies to both armies and kept the receipts. Knows where the Ponderosa war chest went.',likes:'meteor',lines:['"Everything has a price. Especially me."','"I didn\'t take sides. I took purchase orders."','"For a friend, a discount. A small one."','"Alright. The war chest. Here\'s where it went."']}
};
var GUILDS={
 union:{n:'Rebuilders\' Union',e:'🛠️',boss:'Leon',d:'Hard hats putting the park back together board by board.',give:'scrap',ranks:['Apprentice','Journeyman','Builder','Master Builder','Union Boss'],perk:'Builder rank and up: 2 free Engine parts every 7th day',rival:'syndicate'},
 brothers:{n:'River Brotherhood',e:'🎣',boss:'Catfish Carl',d:'Old fishers sworn on the river. They feed the park when nothing else can.',give:'catfish',ranks:['Bait','Deckhand','Netcaster','River Elder','River King'],perk:'Free catfish every morning (1 per rank)'},
 ember:{n:'Smoke & Ember Society',e:'🔥',boss:'April',d:'Pitmasters who say brisket ends feuds faster than treaties.',give:'ribs',ranks:['Kindling','Coal','Ember','Flame','Eternal Fire'],perk:'Ribs prices get a daily lift per rank'},
 lantern:{n:'Order of the Night Lantern',e:'🏮',boss:'Bunny Man',d:'Watchers of the woods past the old line. They know what the war woke up out there.',give:'wood',ranks:['Wick','Flicker','Lamplighter','Warden','Keeper'],perk:'+5 energy each morning per rank; better meteor luck'},
 auxiliary:{n:'Bingo Hall Auxiliary',e:'🎱',boss:'Granny Jo',d:'Grandmothers who quietly run the gossip, charity and elections.',give:'tea',ranks:['Card Runner','Dabber','Regular','Board Member','Chairwoman\'s Pick'],perk:'+1 reputation a day per rank'},
 syndicate:{n:'Salvage Syndicate',e:'🕶️',boss:'Reverend Dale',d:'Ex-Ponderosa smugglers selling what the war left behind. No receipts.',give:'antique',ranks:['Runner','Fence','Broker','Lieutenant','Shadow Deacon'],perk:'$40 a day per rank in "donations", but -1 reputation a day',rival:'union'}
};
var GREP=[0,20,60,130,250];
/* need:{goods,bucks,rank:[c,r],rep,flag,guild:[id,r],day}  out:{b,rep,xp,guild:[id,n],npc:[id,n],item:[g,n],flag,unlock} */
var SIDE={
 coat:{npc:'lottie',t:'A Coat for Tadpole',d:'Winter is coming and Tadpole sleeps in a drainage pipe. Lottie can sew a coat if you trade her firewood for cloth.',need:{goods:{wood:4}},a:[['Bring the firewood',{npc:['lottie',15],rep:6,flag:'coat'}]]},
 tunnels:{npc:'tadpole',t:'Under the Line',d:'Tadpole knows a Ponderosa tunnel under the park. Something is still down there.',need:{goods:{ribs:2},flag:'coat'},a:[['Explore it yourself',{item:['antique',1],xp:20,npc:['tadpole',10],flag:'tunnel_map'}],['Tell Deputy Boone to seal it',{rep:8,flag:'tunnel_sealed'}]]},
 clinic:{npc:'ruth',t:'Clinic on Empty',d:'Sister Ruth is out of everything. Fish broth keeps her patients alive.',need:{goods:{catfish:5}},a:[['Donate the catfish',{npc:['ruth',20],rep:10,guild:['brothers',15]}]]},
 airstream:{npc:'hollis',t:'The Colonel\'s Airstream',d:'Hollis won\'t ask, but his trailer won\'t start and the river is rising.',need:{goods:{parts:2},rank:['mechanic',1]},a:[['Fix it, no charge',{npc:['hollis',25],rep:5,flag:'hollis_trust'}],['Charge him $150',{b:150,npc:['hollis',-10]}]]},
 revival:{npc:'dale',t:'Revival Night',d:'Reverend Dale wants a bonfire revival to bring both parks together.',need:{goods:{wood:6},rep:15},a:[['Run it straight',{rep:12,npc:['dale',10]}],['Pass the plate twice',{b:220,rep:-6,guild:['syndicate',25]}]]},
 offer:{npc:'calder',t:'Calder\'s Offer',d:'Calder Voss offers $600 to "just sign here" on a survey that marks your lot as abandoned.',need:{day:6},a:[['Sign it',{b:600,rep:-20,flag:'signed_survey'}],['Tear it up in front of him',{rep:10,npc:['calder',-30],flag:'tore_survey'}]]},
 warchest:{npc:'moe',t:'Moe\'s Receipts',d:'Moe will sell the location of the Ponderosa war chest for a meteorite chunk.',need:{goods:{meteor:1}},a:[['Trade the meteorite',{flag:'chest_found',b:1500,xp:30}],['Keep the meteorite',{}]]},
 flag:{npc:'lottie',t:'One Flag',d:'Lottie wants to sew a single flag for both parks: sun on top, pine tree below. She needs sweet tea to keep her awake through it.',need:{goods:{tea:6},flag:'coat'},a:[['Help her finish it',{npc:['lottie',20],rep:15,flag:'one_flag'}]]},
 lights:{npc:'tadpole',t:'The Lights Again',d:'The lights past the old line are back. Tadpole swears they spell something.',need:{rank:['watch',1]},a:[['Follow them',{xp:25,guild:['lantern',20],item:['meteor',1],flag:'lights'}],['Leave them be',{rep:2}]]},
 feast_fish:{npc:'ruth',t:'Fish Fry for the Wounded',d:'Ruth\'s patients haven\'t eaten a hot meal in a week.',need:{goods:{ribs:3,catfish:3}},a:[['Cook for them',{rep:14,npc:['ruth',15],guild:['ember',20]}]]}
};
/* Main storyline: five acts after the war */
var MAIN=[
 {act:'Act I',t:'Ashes and Trailers',d:'The war with Ponderosa is over. Half the park is scorched and Refugee Row is filling with Ponderosa families. Leon needs the gate rebuilt before Gulfline\'s trucks roll in.',goal:'Deliver 6 scrap and reach 10 reputation.',need:{goods:{scrap:6},rep:10},a:[['Rebuild the gate',{rep:5,xp:20,guild:['union',20]}]]},
 {act:'Act II',t:'The Refugees',d:'Boone wants Refugee Row moved outside the fence. Lottie and the Ponderosa families are scared. Granny Jo says the Auxiliary will back whoever shows up for them.',goal:'Join any guild and help one Refugee Row neighbor (finish "A Coat for Tadpole").',need:{flag:'coat',anyGuild:1},a:[['Let them stay inside the fence',{rep:10,npc:['lottie',20],flag:'row_stays'}],['Move them outside, but build them a well',{rep:2,npc:['hollis',-10],b:100,flag:'row_moves'}]]},
 {act:'Act III',t:'The Colonel',d:'Hollis Pike is quietly gathering old Ponderosa crews. Some say for revenge. Tadpole says it\'s for something else.',goal:'Earn Hollis\'s trust ("The Colonel\'s Airstream") or reach 30 reputation.',need:{or:[{flag:'hollis_trust'},{rep:30}]},a:[['Offer him a seat on the Co-op board',{npc:['hollis',30],rep:8,flag:'hollis_ally'}],['Report him to Boone',{rep:4,npc:['hollis',-40],flag:'hollis_jailed'}]]},
 {act:'Act IV',t:'Gulfline Comes',d:'Calder Voss shows up with lawyers and a bulldozer. Gulfline claims both parks were abandoned in the war. You need money, allies and proof.',goal:'Have $1,500 on hand and rank 2 in any guild.',need:{bucks:1500,guildRank:2},a:[['Hire a lawyer and fight in court',{b:-1500,rep:20,flag:'court'}],['Rally both parks to block the road',{b:-500,rep:25,guild:['auxiliary',30],flag:'blockade'}]]},
 {act:'Act V',t:'The Peace Feast',d:'Gulfline backs off for now. To keep them out for good, both parks must sign one charter at a feast on the old battle line.',goal:'Bring 6 ribs and 6 catfish, and have 60 reputation.',need:{goods:{ribs:6,catfish:6},rep:60},a:[['Host the Peace Feast',{rep:30,xp:50,flag:'peace',unlock:'hat:crown'}]]}
];
function ensure(S){if(!S.story)S.story={act:0,flags:{},npc:{},guild:{},done:{},ending:null,last:0};var s=S.story;for(var k in NPCS)if(s.npc[k]==null)s.npc[k]=0;return s}
function grank(S,id){var x=ensure(S).guild[id];if(x==null)return -1;var r=0;for(var i=0;i<GREP.length;i++)if(x>=GREP[i])r=i;return r}
function maxGuildRank(S){var m=-1;for(var g in GUILDS)m=Math.max(m,grank(S,g));return m}
function log(S,t){S.log.unshift('Day '+S.day+': '+t);S.log=S.log.slice(0,40)}
function meets(S,n){var s=ensure(S),why=[];if(!n)return why;
 if(n.or){var ok=n.or.some(function(x){return !meets(S,x).length});return ok?[]:['One of: '+n.or.map(function(x){return x.flag?'"'+x.flag+'"':x.rep+' rep'}).join(' or ')]}
 if(n.goods)for(var g in n.goods)if((S.inv[g]||0)<n.goods[g])why.push(n.goods[g]+' '+G.GOODS[g].e+' '+G.GOODS[g].n);
 if(n.bucks&&S.bucks<n.bucks)why.push('$'+n.bucks);
 if(n.rep&&S.rep<n.rep)why.push(n.rep+' reputation');
 if(n.day&&S.day<n.day)why.push('day '+n.day);
 if(n.rank&&(!S.careers[n.rank[0]]||G.rank(S,n.rank[0])<n.rank[1]))why.push(G.CAREERS[n.rank[0]].n+' rank '+(n.rank[1]+1));
 if(n.flag&&!s.flags[n.flag])why.push('an earlier quest');
 if(n.anyGuild&&maxGuildRank(S)<0)why.push('a guild membership');
 if(n.guildRank&&maxGuildRank(S)<n.guildRank)why.push('guild rank '+(n.guildRank+1));
 return why}
function apply(S,n,o){var s=ensure(S),t=[];if(n&&n.goods)for(var g in n.goods)S.inv[g]-=n.goods[g];
 if(o.b){S.bucks+=o.b;if(o.b>0)S.stats.earned+=o.b;else S.stats.spent-=o.b;t.push((o.b>0?'+$':'-$')+Math.abs(o.b))}
 if(o.rep){S.rep+=o.rep;t.push((o.rep>0?'+':'')+o.rep+' rep')}
 if(o.xp&&S.career){S.careers[S.career].xp+=o.xp;t.push('+'+o.xp+' XP')}
 if(o.item){S.inv[o.item[0]]=(S.inv[o.item[0]]||0)+o.item[1];t.push('+'+o.item[1]+' '+G.GOODS[o.item[0]].e)}
 if(o.npc){s.npc[o.npc[0]]=Math.max(-50,Math.min(100,s.npc[o.npc[0]]+o.npc[1]));t.push(NPCS[o.npc[0]].n+(o.npc[1]>0?' likes you more':' likes you less'))}
 if(o.guild&&s.guild[o.guild[0]]!=null){s.guild[o.guild[0]]+=o.guild[1];t.push('+'+o.guild[1]+' '+GUILDS[o.guild[0]].n+' standing')}
 if(o.flag)s.flags[o.flag]=1;
 if(o.unlock&&!S.unlocks[o.unlock]){S.unlocks[o.unlock]=1;t.push('★ '+o.unlock.split(':')[1]+' unlocked')}
 return t.join(', ')}
function side(S,id,k){var q=SIDE[id],s=ensure(S);if(!q||s.done[id])return '';var w=meets(S,q.need);if(w.length)return 'You still need: '+w.join(', ')+'.';
 var r=apply(S,q.need,q.a[k][1]);s.done[id]=k+1;log(S,'Quest done: '+q.t+'. '+r);G.save(S);return q.t+' complete. '+r}
function main(S,k){var s=ensure(S),q=MAIN[s.act];if(!q)return '';var w=meets(S,q.need);if(w.length)return 'You still need: '+w.join(', ')+'.';
 var r=apply(S,q.need,q.a[k][1]);log(S,q.act+' — '+q.t+': '+q.a[k][0]+'. '+r);s.act++;if(s.act>=MAIN.length)s.ending=ending(S);G.save(S);return q.t+': '+r}
function ending(S){var f=ensure(S).flags;
 if(f.signed_survey&&!f.blockade)return {t:'The Quiet Sellout',d:'The charter got signed, but Gulfline holds your old lot\'s survey. Every year the surveyors come back. People still nod at you. Fewer every year.'};
 if(f.hollis_ally&&f.row_stays&&f.one_flag)return {t:'One Park',d:'Sun N Fun and Ponderosa become one park under Lottie\'s flag. Hollis runs the night crews, Tadpole runs the tunnels as tours, and Gulfline\'s truck rusts at the gate as a monument.'};
 if(f.hollis_jailed)return {t:'Peace by Fence',d:'The parks are at peace, but the fence stays. Hollis writes letters from county lockup. Nobody answers them except you.'};
 return {t:'The Long Rebuild',d:'Two parks, one charter, a lot of work left. It isn\'t perfect, but the lights in the windows outnumber the scorch marks now.'}}
function join(S,id){var s=ensure(S),Gd=GUILDS[id];if(s.guild[id]!=null)return 'Already a member.';
 if(Gd.rival&&s.guild[Gd.rival]!=null)return 'The '+GUILDS[Gd.rival].n+' won\'t stand for that. Leave them first.';
 var c=50;if(S.bucks<c)return 'Dues are $50.';S.bucks-=c;s.guild[id]=0;log(S,'Joined the '+Gd.n+'.');G.save(S);return 'Welcome to the '+Gd.n+'.'}
function leave(S,id){var s=ensure(S);if(s.guild[id]==null)return '';delete s.guild[id];S.rep-=3;log(S,'Left the '+GUILDS[id].n+'.');G.save(S);return 'You turned in your patch. -3 rep.'}
function donate(S,id){var s=ensure(S),g=GUILDS[id].give;if(s.guild[id]==null)return 'Join first.';if(!(S.inv[g]>0))return 'You need '+G.GOODS[g].n+'.';
 var before=grank(S,id);S.inv[g]--;s.guild[id]+=Math.max(4,Math.round(G.GOODS[g].p/3));var a=grank(S,id),m='Donated 1 '+G.GOODS[g].e+'.';
 if(a>before){m+=' Promoted to '+GUILDS[id].ranks[a]+'!';log(S,GUILDS[id].n+': promoted to '+GUILDS[id].ranks[a]+'.')}G.save(S);return m}
function gift(S,id){var s=ensure(S),N=NPCS[id],g=N.likes;if(s.flags['gift_'+id+'_'+S.day])return N.n+' already got a gift today.';
 var have=Object.keys(S.inv).filter(function(x){return S.inv[x]>0});if(!have.length)return 'You have nothing to give.';
 var pick=S.inv[g]>0?g:have[0];S.inv[pick]--;var d=pick===g?12:4;s.npc[id]=Math.min(100,s.npc[id]+d);s.flags['gift_'+id+'_'+S.day]=1;G.save(S);
 return 'You gave '+N.n+' '+G.GOODS[pick].n+'. '+(pick===g?'Their favorite!':'They appreciate it.')}
function talk(S,id){var a=ensure(S).npc[id];return NPCS[id].lines[a>=60?3:a>=30?2:a>=0?(a>=10?1:0):0]}
/* Daily guild perks: called once per new day */
function daily(S){var s=ensure(S);if(s.last===S.day)return;s.last=S.day;var m=[];
 var r=grank(S,'brothers');if(r>0){S.inv.catfish=(S.inv.catfish||0)+r;m.push('River Brotherhood: +'+r+' 🐟')}
 r=grank(S,'auxiliary');if(r>0){S.rep+=r;m.push('Auxiliary: +'+r+' rep')}
 r=grank(S,'lantern');if(r>0){S.energy+=5*r;m.push('Night Lantern: +'+5*r+' energy')}
 r=grank(S,'ember');if(r>0)S.prices.ribs=Math.round(S.prices.ribs*(1+.04*r)*10)/10;
 r=grank(S,'syndicate');if(r>0){S.bucks+=40*r;S.rep-=1;m.push('Syndicate "donation": +$'+40*r+', -1 rep')}
 r=grank(S,'union');if(r>2&&S.day%7===0){S.inv.parts=(S.inv.parts||0)+2;m.push('Union: +2 ⚙️')}
 if(m.length)log(S,m.join(' · '));G.save(S)}
function money(n){return '$'+Math.round(n).toLocaleString()}
function needTxt(S,n){var w=meets(S,n);return w.length?'<div class="dim down">Needs: '+w.join(', ')+'</div>':'<div class="dim up">Ready</div>'}
function view(S,sub){var s=ensure(S);daily(S);sub=sub||'story';var h='<div class="row" style="margin-bottom:8px">'+[['story','📜 Storyline'],['npcs','🧑 People'],['guilds','⚜️ Guilds'],['quests','❗ Side quests']].map(function(x){return '<button class="tab '+(sub===x[0]?'on':'')+'" onclick="storySub=\''+x[0]+'\';render()">'+x[1]+'</button>'}).join('')+'</div>';
 if(sub==='story'){var q=MAIN[s.act];
  h+='<div class="dim">After the war with Ponderosa · '+Math.min(s.act,MAIN.length)+' of '+MAIN.length+' acts done</div>';
  if(q){var ok=!meets(S,q.need).length;h+='<div class="card rare"><b>'+q.act+': '+q.t+'</b><p>'+q.d+'</p><div class="dim">Goal: '+q.goal+'</div>'+needTxt(S,q.need)+q.a.map(function(a,i){return '<button class="btn '+(i?'alt':'')+' big" style="margin-top:6px" '+(ok?'':'disabled')+' onclick="act(SNFSTORY.main(S,'+i+'))">'+a[0]+'</button>'}).join('')+'</div>'}
  else h+='<div class="card rare"><b>Ending: '+s.ending.t+'</b><p>'+s.ending.d+'</p><div class="dim">Your choices made this ending. Start over in the Journal to try another path.</div></div>';
  h+='<h2>Done so far</h2>'+MAIN.slice(0,s.act).map(function(m){return '<div class="card on"><b>'+m.act+': '+m.t+'</b></div>'}).join('')}
 if(sub==='npcs'){h+='<div class="grid">';for(var k in NPCS){var N=NPCS[k],a=s.npc[k];h+='<div class="card"><b>'+N.e+' '+N.n+'</b> <span class="dim">· '+N.where+'</span><div class="dim">'+N.bio+'</div><div style="margin:6px 0"><i>'+talk(S,k)+'</i></div><div class="dim">Friendship '+a+' · likes '+G.GOODS[N.likes].e+'</div><button class="btn alt" style="margin-top:6px" onclick="act(SNFSTORY.gift(S,\''+k+'\'))">🎁 Give a gift</button></div>'}h+='</div>'}
 if(sub==='guilds'){h+='<div class="dim">Joining costs $50. Donate goods to rise in rank. Rival guilds won\'t let you join both.</div><div class="grid">';for(var g in GUILDS){var D=GUILDS[g],r=grank(S,g),x=s.guild[g];
  h+='<div class="card '+(r>=0?'on':'')+'"><b>'+D.e+' '+D.n+'</b> <span class="dim">· led by '+D.boss+'</span><div class="dim">'+D.d+'</div><div class="dim">Perk: '+D.perk+(D.rival?' · Rival: '+GUILDS[D.rival].n:'')+'</div>'+
  (r>=0?'<div style="margin:4px 0"><b>'+D.ranks[r]+'</b> <span class="dim">'+x+(GREP[r+1]?' / '+GREP[r+1]:'')+' standing</span></div><button class="btn" onclick="act(SNFSTORY.donate(S,\''+g+'\'))">Donate 1 '+G.GOODS[D.give].e+' (you have '+(S.inv[D.give]||0)+')</button> <button class="btn alt" onclick="act(SNFSTORY.leave(S,\''+g+'\'))">Leave</button>':'<button class="btn alt" style="margin-top:6px" onclick="act(SNFSTORY.join(S,\''+g+'\'))">Join · $50</button>')+'</div>'}h+='</div>'}
 if(sub==='quests'){h+='<div class="grid">';for(var id in SIDE){var Q=SIDE[id],N2=NPCS[Q.npc],dn=s.done[id];if(Q.need.flag&&!s.flags[Q.need.flag]&&!dn)continue;var ok2=!meets(S,Q.need).length;
  h+='<div class="card '+(dn?'on':'')+'"><b>'+(dn?'✔ ':'❗ ')+Q.t+'</b> <span class="dim">· '+N2.e+' '+N2.n+'</span><div class="dim">'+Q.d+'</div>'+(dn?'<div class="dim up">Done: '+Q.a[dn-1][0]+'</div>':needTxt(S,Q.need)+Q.a.map(function(a,i){return '<button class="btn '+(i?'alt':'')+'" style="margin-top:6px" '+(ok2?'':'disabled')+' onclick="act(SNFSTORY.side(S,\''+id+'\','+i+'))">'+a[0]+'</button>'}).join(' '))+'</div>'}h+='</div>'}
 return h}
window.SNFSTORY={NPCS:NPCS,GUILDS:GUILDS,SIDE:SIDE,MAIN:MAIN,ensure:ensure,view:view,main:main,side:side,join:join,leave:leave,donate:donate,gift:gift,daily:daily,grank:grank};
})();

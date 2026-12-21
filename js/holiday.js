/* LeonLink holiday decor — Christmas and New Year.
   Adds: greeting bar with countdown, snow canvas, santa hats, lights, baubles.
   Runs in season (Nov 15 - Jan 7). Styling lives in css/holiday.css.
   Respects prefers-reduced-motion. Add ?holiday=0 to a URL to turn it off. */
(function(){
if(window.__llxHoliday)return;window.__llxHoliday=1;
var D=document,root=D.documentElement;
try{
  if(/[?&]holiday=0\b/.test(location.search))return;
  var start=new Date(),Y=start.getFullYear(),M=start.getMonth(),DAY=start.getDate();
  var inSeason=(M===10&&DAY>=15)||M===11||(M===0&&DAY<=7);
  if(!inSeason)return;
  root.classList.add('ll-holiday');
  var isHome=/^\/(index\.html|square\.html)?$/.test(location.pathname);
  if(isHome)root.classList.add('llx-home');

  var reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function ssGet(k){try{return sessionStorage.getItem(k)}catch(e){return null}}
  function ssSet(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}

  var xmas=new Date(Y,11,25,0,0,0);
  var nyYear=(M===0?Y:Y+1);
  var newyear=new Date(nyYear,0,1,0,0,0);

  function pad(n){return(n<10?'0':'')+n}
  function parts(ms){
    var s=Math.max(0,Math.floor(ms/1000)),d=Math.floor(s/86400);s-=d*86400;
    var h=Math.floor(s/3600);s-=h*3600;var m=Math.floor(s/60);s-=m*60;
    if(d>0)return d+'d '+pad(h)+'h '+pad(m)+'m '+pad(s)+'s';
    if(h>0)return h+'h '+pad(m)+'m '+pad(s)+'s';
    return m+'m '+pad(s)+'s';
  }
  var GREET='Merry Christmas from Leon, Mushroom & the crew';

  /* ---- snow ---- */
  var snowCanvas=null,snowRAF=0,snowOn=ssGet('llx-snow')!=='off';
  function lightPage(){
    try{
      var c=getComputedStyle(D.body).backgroundColor,m=c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if(!m)return false;
      return ((+m[1]*299)+(+m[2]*587)+(+m[3]*114))/1000>170;
    }catch(e){return false}
  }
  function stopSnow(){
    if(snowRAF)cancelAnimationFrame(snowRAF);
    snowRAF=0;
    if(snowCanvas&&snowCanvas.parentNode)snowCanvas.parentNode.removeChild(snowCanvas);
    snowCanvas=null;
  }
  function startSnow(){
    if(!snowOn||snowCanvas)return;
    var c=D.createElement('canvas');c.id='llx-snow';c.setAttribute('aria-hidden','true');
    D.body.appendChild(c);snowCanvas=c;
    var ctx=c.getContext('2d');if(!ctx){stopSnow();return}
    var W=0,H=0,flakes=[];
    var rgb=lightPage()?'86,112,144':'255,255,255';
    function size(){
      W=window.innerWidth;H=window.innerHeight;
      c.width=W;c.height=H;
    }
    function mk(){
      flakes=[];
      var n=Math.max(16,Math.min(64,Math.round(W/22)));
      for(var i=0;i<n;i++)flakes.push({
        x:Math.random()*W,y:Math.random()*H,
        r:.8+Math.random()*2.4,
        s:.35+Math.random()*.95,
        d:.25+Math.random()*.75,
        p:Math.random()*6.28
      });
    }
    function draw(ts){
      ctx.clearRect(0,0,W,H);
      ctx.fillStyle='rgb('+rgb+')';
      for(var i=0;i<flakes.length;i++){
        var f=flakes[i];
        var x=f.x+Math.sin(ts*0.0007*f.d+f.p)*12*f.d;
        ctx.globalAlpha=0.30+0.55*f.d;
        ctx.beginPath();ctx.arc(x,f.y,f.r,0,6.283);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    size();mk();
    if(reduce){
      draw(0);
      var rt=0;
      window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){size();mk();draw(0)},150)});
      return;
    }
    var last=0;
    window.addEventListener('resize',function(){size()});
    function loop(ts){
      if(!snowCanvas)return;
      snowRAF=requestAnimationFrame(loop);
      if(D.hidden)return;
      var dt=Math.min(60,last?ts-last:16);last=ts;
      for(var i=0;i<flakes.length;i++){
        var f=flakes[i];
        f.y+=f.s*dt*0.045;
        f.x+=Math.sin(ts*0.0006+f.p)*0.16*f.d;
        if(f.y>H+8){f.y=-8;f.x=Math.random()*W}
        if(f.x<-12)f.x=W+10;else if(f.x>W+12)f.x=-10;
      }
      draw(ts);
    }
    snowRAF=requestAnimationFrame(loop);
  }

  /* ---- greeting bar + countdown ---- */
  function tick(msg,cd){
    var n=new Date();
    if(n>=newyear){msg.textContent='Happy New Year '+nyYear+' from LeonLink!';cd.textContent='';return false}
    if(n<xmas){msg.textContent=GREET;cd.textContent='Christmas in '+parts(xmas-n);return true}
    msg.textContent=GREET;cd.textContent='New Year in '+parts(newyear-n);return true;
  }
  function buildBar(){
    if(D.getElementById('llx-bar')||ssGet('llx-bar')==='off'||!D.body)return;
    var b=D.createElement('div');
    b.id='llx-bar';b.setAttribute('role','region');b.setAttribute('aria-label','Holiday greeting');
    b.innerHTML='<div class="llx-in">'+
      '<span id="llx-holly" aria-hidden="true"></span>'+
      '<span id="llx-msg"></span>'+
      '<span id="llx-cd" aria-hidden="true"></span>'+
      '<button type="button" class="llx-b" id="llx-snowbtn" aria-pressed="'+(snowOn?'true':'false')+'">Snow '+(snowOn?'on':'off')+'</button>'+
      '<button type="button" class="llx-b" id="llx-close" aria-label="Hide holiday greeting">&times;</button>'+
      '</div>';
    D.body.insertBefore(b,D.body.firstChild);
    var msg=b.querySelector('#llx-msg'),cd=b.querySelector('#llx-cd');
    if(tick(msg,cd)){var iv=setInterval(function(){if(!tick(msg,cd))clearInterval(iv)},1000)}
    b.querySelector('#llx-close').addEventListener('click',function(){
      if(b.parentNode)b.parentNode.removeChild(b);
      ssSet('llx-bar','off');
    });
    var sb=b.querySelector('#llx-snowbtn');
    sb.addEventListener('click',function(){
      snowOn=!snowOn;
      ssSet('llx-snow',snowOn?'on':'off');
      sb.setAttribute('aria-pressed',snowOn?'true':'false');
      sb.textContent='Snow '+(snowOn?'on':'off');
      if(snowOn)startSnow();else stopSnow();
    });
  }

  /* ---- hanging baubles on the homepage hero ---- */
  function heroOrnaments(){
    if(!isHome)return;
    var hero=D.querySelector('.hero');
    if(!hero||hero.querySelector('.llx-orns'))return;
    var w=D.createElement('div');w.className='llx-orns';w.setAttribute('aria-hidden','true');
    w.innerHTML='<span class="llx-orn o1"></span><span class="llx-orn o2"></span>';
    hero.appendChild(w);
  }

  function go(){
    buildBar();
    heroOrnaments();
    if(snowOn)startSnow();
  }
  if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',go);else go();
}catch(e){}
})();

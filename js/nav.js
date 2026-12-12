(function(){
var D=[["Home","/"],["Work","/software.html"],["Play","/lobby/"],["Know Thyself","/#know-thyself"],["Survive","/scenario-survival/"],["Read","/blog.html"],["All pages","/all-pages.html"],["Sign in","/account.html"]];
var G=D.slice(1);
var p=location.pathname;
function on(h){return h=="/"?(p=="/"||p=="/index.html"):p.indexOf(h.replace(/\/$/,""))==0;}
var css=".llh,.bnav,.sfoot nav,.llfoot,footer nav,footer .llfoot{display:none!important}.lnx{background:rgba(6,6,11,.88);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);position:sticky;top:0;z-index:9999;border-bottom:1px solid #1f1f35;isolation:isolate;overflow:hidden}#ll-hdr{display:block!important}.lnx .in{max-width:1240px;margin:0 auto;padding:0 20px;height:66px;display:flex;align-items:center;gap:30px}.lnx .logo{display:flex;align-items:center;gap:10px;flex-shrink:0;text-decoration:none;font-family:\"Bebas Neue\",sans-serif;font-size:24px;letter-spacing:3px}.lnx .logo .lfx{width:40px;height:40px;display:block}.lnx .logo b{font-family:\"Fraunces\",Georgia,serif;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:-.01em}.lnx .logo b span{color:#22f0ff;text-shadow:0 0 12px rgba(34,240,255,.7)}.lnx .gnav{display:flex!important;align-items:center;gap:4px;margin-right:auto}.lnx .gnav a{color:#e8e8f0;text-decoration:none;font:600 14px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:7px 10px;border-radius:8px;opacity:.85;white-space:nowrap}.lnx .gnav a:hover,.lnx .gnav a.on{background:rgba(255,255,255,.08);opacity:1}.lnx .mb{display:none;width:40px;height:40px;border:1px solid rgba(255,255,255,.25);border-radius:12px;background:rgba(255,255,255,.06);color:#fff;font-size:22px;line-height:1;cursor:pointer;flex-shrink:0}.lnd{display:none;position:fixed;top:66px;left:0;right:0;z-index:9998;background:rgba(6,6,11,.97);border-bottom:1px solid rgba(255,255,255,.1);padding:8px 16px 16px;flex-direction:column}.lnd.op{display:flex}.lnd{max-height:calc(100vh - 66px);max-height:calc(100dvh - 66px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}.lnd a{color:#fff;text-decoration:none;font:600 18px system-ui,sans-serif;padding:13px 8px;border-bottom:1px solid rgba(255,255,255,.08)}.lnd a:last-child{border-bottom:0}.lnd a.on{color:#22f0ff}@media(max-width:560px){.lnx .in{padding:0 10px;gap:8px;height:80px}.lnx .logo b{font-size:19px}.lnd{top:80px}}@media(max-width:980px){.lnx .gnav{display:none!important}.lnx .gacct{margin-left:auto}.lnx .mb{display:block}}";
var s=document.createElement("style");s.textContent=css;document.head.appendChild(s);
if(!document.querySelector(".lln,.ll-nav,#ll-hdr")){var h=document.createElement("header");h.className="lnx";h.id="ll-hdr";h.setAttribute("role","navigation");h.setAttribute("aria-label","Main");
var gnav=G.map(function(x){return '<a href="'+x[1]+'"'+(on(x[1])?' class="on" aria-current="page"':'')+'>'+x[0]+'</a>';}).join("");
var dd=D.map(function(x){return '<a href="'+x[1]+'"'+(on(x[1])?' class="on" aria-current="page"':'')+'>'+x[0]+'</a>';}).join("");
h.innerHTML='<div class="in"><a class="logo" href="/" aria-label="LeonLink home"><canvas class="lfx" width="72" height="72" role="img" aria-label="LeonLink logo"></canvas><b>LEON<span>LINK</span></b></a><nav class="gnav" aria-label="Main">'+gnav+'</nav><button class="mb" aria-label="Menu" aria-expanded="false">\u2630</button></div>';
var d=document.createElement("nav");d.className="lnd";d.setAttribute("aria-label","Site");d.innerHTML=dd;
document.body.insertBefore(d,document.body.firstChild);document.body.insertBefore(h,document.body.firstChild);
var b=h.querySelector(".mb");b.onclick=function(){var o=d.classList.toggle("op");b.textContent=o?"\u2715":"\u2630";b.setAttribute("aria-expanded",o);};
d.addEventListener("click",function(e){if(e.target.tagName==="A"){d.classList.remove("op");b.textContent="\u2630";b.setAttribute("aria-expanded","false");}});
/* logo canvas animation (same as homepage logoFx, 72x72) */
(function(){var cv=h.querySelector(".lfx");if(!cv||!cv.getContext)return;var ctx=cv.getContext("2d");var img=new Image();img.src="/img/logo-128.png";var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;var embers=[],i;for(i=0;i<9;i++)embers.push({x:8+Math.random()*56,y:Math.random()*72,s:1+Math.random()*1.8,v:6+Math.random()*10,ph:Math.random()*6.28});function draw(t){ctx.clearRect(0,0,72,72);ctx.save();ctx.translate(36,66);if(!reduce)ctx.rotate(Math.sin(t*1.4)*0.085);ctx.translate(-36,-66);ctx.shadowColor="rgba(34,240,255,.9)";ctx.shadowBlur=reduce?8:9+4*Math.sin(t*6.3)+2.5*Math.sin(t*11.7);if(img.complete&&img.naturalWidth)ctx.drawImage(img,5,5,62,62);ctx.restore();if(!reduce){for(i=0;i<embers.length;i++){var e=embers[i];e.y-=e.v/60;if(e.y<2){e.y=70;e.x=8+Math.random()*56}var x=e.x+Math.sin(t*3+e.ph)*4;ctx.fillStyle="rgba(140,235,255,"+(0.25+0.6*(e.y/72))+")";ctx.beginPath();ctx.arc(x,e.y,e.s,0,6.29);ctx.fill();}}}if(reduce){draw(0)}else{var t0=performance.now();(function loop(n){draw((n-t0)/1000);requestAnimationFrame(loop)})(t0)}})();}
})();
(function(){if(document.getElementById("lfx-js"))return;var s=document.createElement("script");s.id="lfx-js";s.src="/js/fx.js?v=1";s.defer=true;document.head.appendChild(s)})();


/* Floating Share button: page headers sit under the site nav, so surface Share here */
(function(){try{var sb=document.querySelector('.sharebtn');if(!sb||document.querySelector('.lsf'))return;
var st=document.createElement('style');st.textContent='.lsf{position:fixed;right:16px;bottom:20px;z-index:9996;display:flex;align-items:center;gap:8px;padding:12px 20px;min-height:46px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(11,16,24,.94);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#fff;font:700 15px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.55);cursor:pointer;-webkit-tap-highlight-color:transparent}.lsf:hover{border-color:#22f0ff}@media(max-width:700px){.lsf{bottom:calc(78px + env(safe-area-inset-bottom))}}';document.head.appendChild(st);
var f=document.createElement('button');f.type='button';f.className='lsf';f.setAttribute('aria-label','Share this page');f.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg><span>Share</span>';
f.onclick=function(){sb.click();if(!navigator.share){var s=f.querySelector('span');s.textContent='Link copied';setTimeout(function(){s.textContent='Share'},2000)}};
document.body.appendChild(f)}catch(e){}})();

;(function(){if(location.pathname.indexOf("/journal/")===0&&!document.getElementById("ll-pt")){var s=document.createElement("script");s.id="ll-pt";s.src="/js/post-tools.js?v=1";s.defer=true;document.head.appendChild(s)}})();

/* Crew art in the header: faded group portrait on every page */
(function(){try{var s=document.createElement('style');s.textContent='.lnx,.gh{isolation:isolate;overflow:hidden}.lnx::before,.gh::before{content:"";position:absolute;inset:0;z-index:-1;background:url(/img/cards/group-portrait.jpg) center 38%/cover no-repeat;opacity:.3;pointer-events:none;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 30%,#000 70%,transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 30%,#000 70%,transparent 100%)}';document.head.appendChild(s);}catch(e){}})();

;(function(){if(!document.getElementById("ll-glow")){var s=document.createElement("script");s.id="ll-glow";s.src="/js/glow-account.js?v=4";s.defer=true;(document.body||document.head).appendChild(s)}})();

/* LeonLink unified skin: shared theme + per-zone accents (arcade, casino, blog keep their own flavour) */
;(function(){try{var p=location.pathname,h=location.hostname;
if(/onetruck|ledger/i.test(h+p))return;
if(/^\/games\/(?!tarots)/.test(p)&&!/\/games\/?$|index\.html$/.test(p))return;
var z=/arcade/i.test(p)?"arcade":/casino|afterglow/i.test(p)?"casino":/tarot/i.test(p)?"tarot":/^\/(blog|journal|ebooks|series|read)/.test(p)?"blog":/watch|clock|lineup/.test(p)?"watch":/game|snes|kids|pack|glowline/.test(p)?"games":"core";
var r=document.documentElement;r.setAttribute("data-ll-skin","1");r.setAttribute("data-ll-zone",z);
if(!document.getElementById("ll-theme")){var l=document.createElement("link");l.id="ll-theme";l.rel="stylesheet";l.href="/css/ll-theme.css?v=1";document.head.appendChild(l)}}catch(e){}})();

/* One site: Games menu shows only the combined lobby */
;(function(){function f(){try{document.querySelectorAll(".lln .dd ul a").forEach(function(a){var h=a.getAttribute("href")||"";if(/^(https:\/\/www\.leonlink\.net)?\/(casino|arcadeline)\/?$/.test(h)){var li=a.closest("li");if(li)li.remove()}})}catch(e){}}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",f);else f()})();

/* LeonLink 5-second loading splash. Config via data-* on this script tag. */
(function(){
  var s=document.currentScript; if(!s||window.__llSplash) return; window.__llSplash=1;
  var d=s.dataset, name=d.game||document.title, th=d.theme||'neon', icon=d.icon||'', spin=d.spin||'ring';
  var T={
    neon:{bg:'radial-gradient(circle at 50% 40%,#2a0b4a,#07020f 70%)',a:'#ff3cf2',b:'#27e6ff',f:'"Trebuchet MS",sans-serif'},
    casino:{bg:'radial-gradient(circle at 50% 40%,#0f5b33,#031a0e 75%)',a:'#ffd34d',b:'#ff4d6d',f:'Georgia,serif'},
    gold:{bg:'radial-gradient(circle at 50% 40%,#3b2a07,#0d0802 75%)',a:'#ffcc33',b:'#fff1b0',f:'Georgia,serif'},
    fire:{bg:'radial-gradient(circle at 50% 60%,#5c1200,#120200 75%)',a:'#ff7a00',b:'#ffd000',f:'Impact,sans-serif'},
    space:{bg:'radial-gradient(circle at 50% 40%,#0b1d4a,#01030c 75%)',a:'#8ab4ff',b:'#ffffff',f:'"Courier New",monospace'},
    ocean:{bg:'radial-gradient(circle at 50% 40%,#04516b,#011219 75%)',a:'#3fe0d0',b:'#b8fff7',f:'"Trebuchet MS",sans-serif'},
    sun:{bg:'linear-gradient(#ff9a3c,#ff5e62 55%,#3a1c4a)',a:'#ffe36e',b:'#fff7d6',f:'"Arial Black",sans-serif'},
    parch:{bg:'radial-gradient(circle at 50% 40%,#3d2b1a,#120b05 75%)',a:'#e8c27a',b:'#f6e7c1',f:'"Palatino Linotype",Georgia,serif'},
    noir:{bg:'radial-gradient(circle at 50% 40%,#2b2b2b,#050505 75%)',a:'#e6e6e6',b:'#c0392b',f:'"Courier New",monospace'},
    mystic:{bg:'radial-gradient(circle at 50% 40%,#3a1460,#0a0314 75%)',a:'#c9a2ff',b:'#ffd98a',f:'"Palatino Linotype",Georgia,serif'},
    rescue:{bg:'radial-gradient(circle at 50% 42%,#123b40,#050c11 76%)',a:'#e8a33d',b:'#f3ead8',f:'Georgia,serif'},
    retro:{bg:'linear-gradient(#1b0f3b,#000)',a:'#39ff14',b:'#ffea00',f:'"Courier New",monospace'}
  }[th]||{}; if(!T.a) T={bg:'#000',a:'#fff',b:'#888',f:'sans-serif'};
  var st=document.createElement('style');
  st.textContent='#llsp{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.2vh;background:'+T.bg+';color:'+T.b+';font-family:'+T.f+';text-align:center;transition:opacity .6s;overflow:hidden;padding:4vw;box-sizing:border-box}'+
  '#llsp .ll{font:700 clamp(12px,3.4vw,18px)/1 '+T.f+';letter-spacing:.5em;color:'+T.a+';text-shadow:0 0 12px '+T.a+';opacity:0;animation:llin .8s .2s forwards}'+
  '#llsp .sp{position:relative;width:min(38vw,170px);height:min(38vw,170px);display:flex;align-items:center;justify-content:center}'+
  '#llsp .r{position:absolute;inset:0;border-radius:50%;animation:llr 1.6s linear infinite}'+
  '#llsp .ring .r{border:6px solid transparent;border-top-color:'+T.a+';border-right-color:'+T.b+';box-shadow:0 0 24px '+T.a+'}'+
  '#llsp .ring .r2{inset:16%;border:4px dashed '+T.b+';animation-duration:2.6s;animation-direction:reverse;opacity:.7}'+
  '#llsp .chip .r{background:repeating-conic-gradient('+T.a+' 0 22.5deg,#fff 0 45deg);border:6px solid '+T.b+';animation-duration:1.2s}'+
  '#llsp .chip .r2{inset:22%;background:'+T.b+';border:3px dashed #fff;animation:none}'+
  '#llsp .wheel .r{background:conic-gradient(#0a7a3a 0 9.7deg,#c0102a 0 19.4deg,#111 0 29.1deg,#c0102a 0 38.8deg,#111 0 48.5deg,#c0102a 0 58.2deg,#111 0 67.9deg,#c0102a 0 77.6deg,#111 0 87.3deg,#c0102a 0 97deg,#111 0 106.7deg,#c0102a 0 116.4deg,#111 0 126.1deg,#c0102a 0 135.8deg,#111 0 145.5deg,#c0102a 0 155.2deg,#111 0 164.9deg,#c0102a 0 174.6deg,#111 0 184.3deg,#c0102a 0 194deg,#111 0 203.7deg,#c0102a 0 213.4deg,#111 0 223.1deg,#c0102a 0 232.8deg,#111 0 242.5deg,#c0102a 0 252.2deg,#111 0 261.9deg,#c0102a 0 271.6deg,#111 0 281.3deg,#c0102a 0 291deg,#111 0 300.7deg,#c0102a 0 310.4deg,#111 0 320.1deg,#c0102a 0 329.8deg,#111 0 339.5deg,#c0102a 0 349.2deg,#111 0);border:8px solid '+T.a+';animation-duration:2.2s}'+
  '#llsp .wheel .r2{inset:30%;background:radial-gradient('+T.a+',#6b4a10);animation:none}'+
  '#llsp .sun .r{background:repeating-conic-gradient('+T.a+' 0 12deg,transparent 0 30deg);animation-duration:6s;filter:drop-shadow(0 0 18px '+T.a+')}'+
  '#llsp .sun .r2{inset:24%;background:radial-gradient(#fff7d6,'+T.a+');animation:none;box-shadow:0 0 40px '+T.a+'}'+
  '#llsp .orbit .r{border:2px solid '+T.a+'55}#llsp .orbit .r:after{content:"";position:absolute;top:-8px;left:calc(50% - 8px);width:16px;height:16px;border-radius:50%;background:'+T.a+';box-shadow:0 0 16px '+T.a+'}'+
  '#llsp .orbit .r2{inset:20%;animation-duration:1s;animation-direction:reverse}#llsp .orbit .r2:after{background:'+T.b+';box-shadow:0 0 16px '+T.b+'}'+
  '#llsp .ic{position:relative;font-size:min(14vw,62px);line-height:1;animation:llp 1.2s ease-in-out infinite;filter:drop-shadow(0 0 10px '+T.a+')}'+
  '#llsp .emoji .ic{animation:llr 1.8s linear infinite}'+
  '#llsp h1{margin:0;font:800 clamp(24px,8vw,54px)/1.05 '+T.f+';color:#fff;text-shadow:0 0 18px '+T.a+',0 3px 0 rgba(0,0,0,.4);max-width:92vw;opacity:0;animation:llin .9s .5s forwards}'+
  '#llsp .bar{width:min(60vw,280px);height:6px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}#llsp .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,'+T.a+','+T.b+');animation:llb 5s linear forwards}'+
  '#llsp .pr{font-size:12px;letter-spacing:.3em;opacity:.7}'+
  '#llsp .tap{position:absolute;bottom:3vh;font-size:11px;opacity:.45;letter-spacing:.2em}'+
  '@keyframes llr{to{transform:rotate(360deg)}}@keyframes llp{50%{transform:scale(1.15)}}@keyframes llin{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}@keyframes llb{to{width:100%}}'+
  '@media (prefers-reduced-motion:reduce){#llsp .r,#llsp .ic{animation-duration:6s!important}}';
  var el=document.createElement('div'); el.id='llsp'; el.setAttribute('role','status'); el.setAttribute('aria-label','Loading '+name);
  var esc=function(x){var t=document.createElement('span');t.textContent=x;return t.innerHTML};
  el.innerHTML='<div class="ll">LEONLINK</div><div class="pr">P R E S E N T S</div><div class="sp '+spin+'"><div class="r"></div><div class="r r2"></div>'+(icon?'<div class="ic">'+esc(icon)+'</div>':'')+'</div><h1>'+esc(name)+'</h1><div class="bar"><i></i></div><div class="tap">TAP TO SKIP</div>';
  function mount(){ (document.head||document.documentElement).appendChild(st); (document.body||document.documentElement).appendChild(el); }
  mount(); if(!document.body) document.addEventListener('DOMContentLoaded',function(){ if(el.parentNode!==document.body) document.body.appendChild(el); });
  var done=0; function close(){ if(done) return; done=1; el.style.opacity='0'; el.style.pointerEvents='none'; setTimeout(function(){el.remove();st.remove();},650); }
  setTimeout(close,5000); el.addEventListener('click',close);
})();

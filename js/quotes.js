/* The Human Condition — type filters, deal, copy, share links and custom quote cards.
   Quotes live in the HTML (data-* attributes), so they work without JS.
   This file adds filters, deal, copy, X/Facebook/WhatsApp links and the 1080x1350 PNG card. */
(function(){
'use strict';
var doc=document;
var cards=Array.prototype.slice.call(doc.querySelectorAll('.q-card'));
var sections=Array.prototype.slice.call(doc.querySelectorAll('.q-section'));
var filters=Array.prototype.slice.call(doc.querySelectorAll('.q-filter'));
var reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var CANON='https://www.leonlink.net/quotes.html';
var SECIDS=sections.map(function(s){return s.getAttribute('data-cat');});
var active='all', focusTimer=null, lastPick=null;

var dialog=doc.getElementById('share-dialog');
var preview=doc.getElementById('share-preview');
var loading=doc.getElementById('share-loading');
var dKicker=doc.getElementById('share-kicker');
var dTitle=doc.getElementById('share-title');
var dClose=doc.getElementById('share-close');
var dShare=doc.getElementById('share-native');
var dDownload=doc.getElementById('share-download');
var dCopy=doc.getElementById('share-copy');
var dX=doc.getElementById('share-x');
var dFB=doc.getElementById('share-fb');
var dWA=doc.getElementById('share-wa');
var dAgain=doc.getElementById('share-again');
var dStatus=doc.getElementById('share-status');
var live=doc.getElementById('q-live');
var randomBtn=doc.getElementById('random-quote');
var countEl=doc.getElementById('quote-count');

var currentCard=null,currentBlob=null,currentUrl=null,fromLink=false;
var blobCache={}, imgCache={};

function llEvt(n,p){try{if(typeof window.va==='function')window.va('event',Object.assign({name:n},p||{}));}catch(e){}}
function announce(msg){
  if(!live)return;
  live.textContent='';
  window.setTimeout(function(){live.textContent=msg;},30);
}
function quoteData(card){
  var sec=card.closest('.q-section');
  return {
    id:card.id.replace(/^q-/,''),
    el:card,
    cat:card.getAttribute('data-cat')||'',
    label:card.getAttribute('data-label')||(sec?sec.getAttribute('data-label')||'':''),
    text:card.getAttribute('data-text')||'',
    author:card.getAttribute('data-author')||'',
    role:card.getAttribute('data-role')||'',
    source:card.getAttribute('data-source')||'',
    art:card.getAttribute('data-art')||'',
    mono:card.getAttribute('data-mono')||''
  };
}
function quoteUrl(d){return CANON+'?q='+d.id;}
function quoteAsText(d){
  return '\u201C'+d.text+'\u201D\n\u2014 '+d.author+'\n'+d.source+'\n'+quoteUrl(d);
}
function xHref(d){
  return 'https://twitter.com/intent/tweet?text='+encodeURIComponent('\u201C'+d.text+'\u201D \u2014 '+d.author)+'&url='+encodeURIComponent(quoteUrl(d));
}
function waHref(d){
  return 'https://wa.me/?text='+encodeURIComponent('\u201C'+d.text+'\u201D\n\u2014 '+d.author+'\n'+quoteUrl(d));
}
function fbHref(d){
  return 'https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(quoteUrl(d));
}

/* ---- copy (with a fallback for older browsers) ---- */
function legacyCopy(t){
  var ta=doc.createElement('textarea');
  ta.value=t; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.left='-9999px'; ta.style.top='0';
  doc.body.appendChild(ta); ta.select();
  var ok=false;
  try{ok=doc.execCommand('copy');}catch(e){}
  doc.body.removeChild(ta);
  return ok;
}
function copyText(t){
  if(navigator.clipboard&&window.isSecureContext){
    return navigator.clipboard.writeText(t).then(function(){return true;}).catch(function(){return legacyCopy(t);});
  }
  return Promise.resolve(legacyCopy(t));
}

/* ---- add Share card + Copy to every card (X and WhatsApp links are in the HTML) ---- */
cards.forEach(function(card){
  var d=quoteData(card);
  var row=card.querySelector('.q-actions');
  if(!row)return;
  var share=doc.createElement('button');
  share.type='button'; share.className='q-pill primary'; share.textContent='Share card';
  share.setAttribute('aria-label','Make a share card for '+d.author);
  share.addEventListener('click',function(){openShare(card,false);});
  var copy=doc.createElement('button');
  copy.type='button'; copy.className='q-pill'; copy.textContent='Copy';
  copy.setAttribute('aria-label','Copy quote by '+d.author);
  copy.addEventListener('click',function(){
    var old=copy.textContent;
    copyText(quoteAsText(d)).then(function(ok){
      if(ok){
        copy.textContent='Copied';
        announce('Quote and link copied.');
        llEvt('quote_copy',{id:d.id});
        window.setTimeout(function(){copy.textContent=old;},1800);
      }else{
        announce('Could not copy. Select the quote and copy it.');
      }
    });
  });
  row.insertBefore(share,row.firstChild);
  row.insertBefore(copy,share.nextSibling);
});

/* ---- type filters ---- */
function applyFilter(cat,updateHash){
  active=cat;
  filters.forEach(function(f){
    if(f.getAttribute('data-filter')===cat)f.setAttribute('aria-current','true');
    else f.removeAttribute('aria-current');
  });
  sections.forEach(function(sec){
    sec.hidden=(cat!=='all'&&sec.getAttribute('data-cat')!==cat);
  });
  if(countEl){
    if(cat==='all')countEl.textContent='Showing all '+cards.length+' quotes.';
    else{
      var shown=sections.filter(function(sec){return sec.getAttribute('data-cat')===cat;})[0];
      var n=shown?shown.querySelectorAll('.q-card').length:0;
      countEl.textContent='Showing '+n+' quotes from '+(shown?(shown.getAttribute('data-label')||'this type'):'this type')+'.';
    }
  }
  if(updateHash){
    var h=cat==='all'?'#collection':'#'+cat;
    if(location.hash!==h&&history.replaceState)history.replaceState(null,'',location.pathname+h);
  }
  llEvt('quote_filter',{type:cat});
}
filters.forEach(function(f){
  f.addEventListener('click',function(e){
    e.preventDefault();
    applyFilter(f.getAttribute('data-filter'),true);
    var top=doc.getElementById('collection');
    if(top){
      var y=top.getBoundingClientRect().top+window.pageYOffset-70;
      window.scrollTo({top:Math.max(0,y),behavior:reduce?'auto':'smooth'});
    }
  });
});

/* ---- focus, deal, random ---- */
function highlight(card){
  cards.forEach(function(c){c.classList.remove('is-focus');});
  card.classList.add('is-focus');
  if(focusTimer)window.clearTimeout(focusTimer);
  focusTimer=window.setTimeout(function(){card.classList.remove('is-focus');},6000);
}
function focusCard(card,scroll){
  highlight(card);
  if(scroll)card.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});
}
function currentPool(){
  if(active==='all')return cards;
  return cards.filter(function(c){return c.getAttribute('data-cat')===active;});
}
function pickRandom(){
  var pool=currentPool();
  if(!pool.length)return null;
  if(pool.length>1){
    for(var i=0;i<10;i++){
      var c=pool[Math.floor(Math.random()*pool.length)];
      if(c!==lastPick){lastPick=c;return c;}
    }
  }
  lastPick=pool[0];
  return pool[0];
}
function deal(){
  var c=pickRandom();
  if(!c)return null;
  var d=quoteData(c);
  focusCard(c,true);
  announce('Dealt '+d.author+': '+d.text);
  llEvt('quote_deal',{id:d.id,type:active});
  return c;
}
if(randomBtn){
  randomBtn.addEventListener('click',function(e){
    e.preventDefault();
    deal();
  });
}

/* ---- hash + ?q= links ---- */
function readHash(){
  var h=(location.hash||'').replace(/^#/,'');
  if(SECIDS.indexOf(h)>-1){applyFilter(h,false);return;}
  if(h==='collection'||h===''){if(active!=='all')applyFilter('all',false);return;}
  if(h.indexOf('q-')===0){
    var card=doc.getElementById(h);
    if(card)focusCard(card,true);
  }
}
function loadFromUrl(){
  var q=null;
  try{q=new URLSearchParams(location.search).get('q');}catch(e){}
  if(q){
    var card=doc.getElementById('q-'+q.replace(/^q-/,''));
    if(card){
      fromLink=true;
      focusCard(card,true);
      openShare(card,true);
      return;
    }
  }
  readHash();
}
window.addEventListener('hashchange',readHash);

/* ---- close the phone nav when a link is tapped ---- */
(function(){
  var toggle=doc.getElementById('llnt');
  if(!toggle)return;
  Array.prototype.forEach.call(doc.querySelectorAll('.ll-nav ul a'),function(a){
    a.addEventListener('click',function(){toggle.checked=false;});
  });
})();

/* ================= custom share-card canvas (1080x1350) ================= */
function loadImage(src){
  if(imgCache[src])return imgCache[src];
  imgCache[src]=new Promise(function(resolve){
    var img=new Image();
    img.onload=function(){resolve(img);};
    img.onerror=function(){resolve(null);};
    img.src=src;
  });
  return imgCache[src];
}
function waitForFonts(){
  if(!doc.fonts||!doc.fonts.load)return Promise.resolve();
  var jobs=[];
  try{
    jobs.push(doc.fonts.load('400 32px "Permanent Marker"'));
    jobs.push(doc.fonts.load('700 36px Georgia'));
    jobs.push(doc.fonts.load('700 20px system-ui'));
  }catch(e){}
  return Promise.all(jobs.map(function(p){return p.catch(function(){});})).catch(function(){});
}
function wrapLines(ctx,text,maxW){
  var lines=[];
  String(text||'').split('\n').forEach(function(para){
    var words=para.trim().split(/\s+/).filter(Boolean);
    if(!words.length){lines.push('');return;}
    var line='';
    words.forEach(function(w){
      var test=line?line+' '+w:w;
      if(ctx.measureText(test).width<=maxW||!line){line=test;}
      else{lines.push(line);line=w;}
    });
    if(line)lines.push(line);
  });
  return lines;
}
function fitQuote(ctx,text,maxW,maxH){
  var sizes=[56,52,48,45,42,39,36,33,31,29,27,25];
  var best=null,flat=String(text||'').indexOf('\n')<0;
  if(flat&&String(text).length<=32){
    for(var j=0;j<sizes.length;j++){
      var one=sizes[j];
      ctx.font='600 '+one+'px Georgia, "Times New Roman", serif';
      if(ctx.measureText(text).width<=maxW)return {size:one,lineH:Math.round(one*1.3),lines:[text],h:Math.round(one*1.3)};
    }
  }
  for(var i=0;i<sizes.length;i++){
    var s=sizes[i];
    ctx.font='600 '+s+'px Georgia, "Times New Roman", serif';
    var lineH=Math.round(s*1.3);
    var lines=wrapLines(ctx,text,maxW);
    best={size:s,lineH:lineH,lines:lines,h:lines.length*lineH};
    if(best.h<=maxH)return best;
  }
  return best;
}
function spacedText(ctx,text,x,y,spacing,align){
  var chars=Array.from(String(text));
  ctx.save();
  ctx.textAlign='left';
  var widths=chars.map(function(c){return ctx.measureText(c).width;});
  var total=0;
  for(var i=0;i<widths.length;i++)total+=widths[i];
  total+=spacing*Math.max(0,chars.length-1);
  var cx=align==='right'?x-total:x;
  for(var j=0;j<chars.length;j++){
    ctx.fillText(chars[j],cx,y);
    cx+=widths[j]+spacing;
  }
  ctx.restore();
  return total;
}
function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
function drawStarField(ctx,W,H){
  ctx.save();
  for(var i=0;i<120;i++){
    var x=(i*197.3+41)%W;
    var y=(i*83.7+17)%H;
    var r=.7+((i*13)%9)/6;
    ctx.globalAlpha=.10+((i*7)%10)/34;
    ctx.fillStyle='#f3ead8';
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function drawCard(ctx,W,H,d,bg,art){
  if(bg){
    ctx.drawImage(bg,0,0,W,H);
  }else{
    var base=ctx.createLinearGradient(0,0,0,H);
    base.addColorStop(0,'#111c2c');base.addColorStop(.55,'#0b121c');base.addColorStop(1,'#070b12');
    ctx.fillStyle=base;ctx.fillRect(0,0,W,H);
    drawStarField(ctx,W,H);
  }
  /* dark veil so the words and art hold on every screen */
  var veil=ctx.createLinearGradient(0,0,0,H);
  veil.addColorStop(0,'rgba(6,11,18,.85)');
  veil.addColorStop(.36,'rgba(6,11,18,.74)');
  veil.addColorStop(.72,'rgba(6,11,18,.85)');
  veil.addColorStop(1,'rgba(6,11,18,.96)');
  ctx.fillStyle=veil;ctx.fillRect(0,0,W,H);
  var vig=ctx.createRadialGradient(W/2,H*.44,H*.16,W/2,H*.44,H*.78);
  vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(0,0,0,.44)');
  ctx.fillStyle=vig;ctx.fillRect(0,0,W,H);

  /* gold frame */
  ctx.strokeStyle='rgba(232,163,61,.82)';ctx.lineWidth=3;ctx.strokeRect(42,42,W-84,H-84);
  ctx.strokeStyle='rgba(232,163,61,.32)';ctx.lineWidth=1.5;ctx.strokeRect(54,54,W-108,H-108);

  var MX=96,MR=984;

  /* header */
  ctx.textBaseline='alphabetic';
  ctx.fillStyle='#e8a33d';
  ctx.font='700 19px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  spacedText(ctx,'LEONLINK  \u00B7  THE HUMAN CONDITION',MX,126,2.6,'left');
  ctx.fillStyle='#f3ead8';
  spacedText(ctx,String(d.label||'').toUpperCase(),MR,126,2.6,'right');
  ctx.strokeStyle='rgba(243,234,216,.22)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(MX,146);ctx.lineTo(MR,146);ctx.stroke();

  /* painted card art on the left */
  var AX=96,AY=188,AW=330,AH=440;
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,.45)';
  roundRect(ctx,AX+8,AY+10,AW,AH,20);ctx.fill();
  roundRect(ctx,AX,AY,AW,AH,20);ctx.clip();
  if(art){
    var iw=art.naturalWidth||art.width, ih=art.naturalHeight||art.height;
    var sc=Math.max(AW/iw,AH/ih);
    var sw=AW/sc, sh=AH/sc;
    ctx.drawImage(art,(iw-sw)/2,(ih-sh)*0.28,sw,sh,AX,AY,AW,AH);
  }else{
    ctx.fillStyle='#0e1926';ctx.fillRect(AX,AY,AW,AH);
    ctx.fillStyle='#e8a33d';
    ctx.font='700 76px Georgia, "Times New Roman", serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(d.mono||'\u201C',AX+AW/2,AY+AH/2);
    ctx.textAlign='left';ctx.textBaseline='alphabetic';
  }
  ctx.restore();
  ctx.strokeStyle='rgba(232,163,61,.95)';ctx.lineWidth=3;
  roundRect(ctx,AX,AY,AW,AH,20);ctx.stroke();
  ctx.strokeStyle='rgba(243,234,216,.30)';ctx.lineWidth=1.5;
  roundRect(ctx,AX+8,AY+8,AW-16,AH-16,14);ctx.stroke();

  /* opening quote mark + quote in the right column */
  ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.fillStyle='rgba(232,163,61,.9)';
  ctx.font='700 96px Georgia, "Times New Roman", serif';
  ctx.fillText('\u201C',462,258);

  var qx=470,qmaxW=514,y0=280,maxH=486;
  var fit=fitQuote(ctx,d.text,qmaxW,maxH);
  var startY=y0+Math.max(0,(maxH-fit.h)/2);
  ctx.textAlign='left';ctx.textBaseline='top';
  ctx.font='600 '+fit.size+'px Georgia, "Times New Roman", serif';
  ctx.fillStyle='#f6efe2';
  ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=10;ctx.shadowOffsetY=3;
  var yy=startY;
  fit.lines.forEach(function(line){
    if(line)ctx.fillText(line,qx,yy);
    yy+=fit.lineH;
  });
  ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;

  /* author block */
  ctx.fillStyle='#e8a33d';ctx.fillRect(MX,788,72,3);
  yy=804;
  ctx.font='700 40px Georgia, "Times New Roman", serif';
  ctx.fillStyle='#ffffff';
  wrapLines(ctx,d.author,888).forEach(function(l){ctx.fillText(l,MX,yy);yy+=46;});
  ctx.font='500 23px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle='#d8cfb9';
  wrapLines(ctx,d.role,888).forEach(function(l){ctx.fillText(l,MX,yy);yy+=31;});
  yy+=3;
  ctx.font='400 19px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle='#b9ae97';
  wrapLines(ctx,d.source,888).forEach(function(l){ctx.fillText(l,MX,yy);yy+=26;});

  /* footer: wordmark, URL, disclaimer */
  ctx.fillStyle='rgba(243,234,216,.2)';ctx.fillRect(MX,1174,888,1);
  ctx.textAlign='left';ctx.textBaseline='top';
  ctx.font='400 30px "Permanent Marker", "Comic Sans MS", cursive';
  ctx.fillStyle='#f3ead8';
  ctx.fillText('LEON',MX,1192);
  var wordW=ctx.measureText('LEON').width;
  ctx.fillStyle='#e8a33d';
  ctx.fillText('LINK',MX+wordW+2,1192);
  ctx.font='600 18px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle='#c9bfa8';
  ctx.textAlign='right';
  ctx.fillText('leonlink.net/quotes',MR,1197);
  ctx.textAlign='left';
  ctx.font='500 18px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle='#c9bfa8';
  ctx.fillText('A collected quote. Inclusion is not agreement.',MX,1250);
}
function renderCard(card){
  var d=quoteData(card);
  return waitForFonts().then(function(){
    return Promise.all([loadImage('/img/quotes-night.jpg'),d.art?loadImage(d.art):Promise.resolve(null)]);
  }).then(function(imgs){
    var c=doc.createElement('canvas');
    c.width=1080;c.height=1350;
    var ctx=c.getContext('2d');
    if(!ctx)throw new Error('no canvas');
    drawCard(ctx,c.width,c.height,d,imgs[0],imgs[1]);
    return new Promise(function(resolve,reject){
      c.toBlob(function(blob){
        if(blob)resolve(blob);
        else reject(new Error('no blob'));
      },'image/png');
    });
  });
}
function getCardBlob(card){
  if(blobCache[card.id])return blobCache[card.id];
  var p=renderCard(card).then(function(blob){
    blobCache[card.id]=p;
    return blob;
  }).catch(function(err){
    delete blobCache[card.id];
    throw err;
  });
  blobCache[card.id]=p;
  return p;
}

/* ---- share dialog ---- */
function setModalButtons(on){
  [dShare,dDownload,dCopy].forEach(function(b){if(b)b.disabled=!on;});
}
function setDialogLinks(d){
  if(dX)dX.href=xHref(d);
  if(dFB)dFB.href=fbHref(d);
  if(dWA)dWA.href=waHref(d);
}
function openShare(card,viaLink){
  if(!dialog)return;
  currentCard=card;currentBlob=null;
  var d=quoteData(card);
  if(dKicker)dKicker.textContent=viaLink?'Someone sent you this one':'Custom quote card';
  if(dTitle)dTitle.textContent=viaLink?'Share it back \u2014 or deal another.':'Share this quote';
  if(dStatus)dStatus.textContent='';
  if(preview){preview.hidden=true;preview.removeAttribute('src');}
  if(loading){loading.hidden=false;loading.textContent='Building card\u2026';}
  setModalButtons(false);
  setDialogLinks(d);
  if(currentUrl){URL.revokeObjectURL(currentUrl);currentUrl=null;}
  try{
    if(dialog.open){/* already open: new quote from Deal another */}
    else if(dialog.showModal)dialog.showModal();
    else dialog.setAttribute('open','');
  }catch(e){dialog.setAttribute('open','');}
  doc.body.classList.add('modal-open');
  llEvt('quote_share_open',{id:d.id,from_link:!!viaLink});

  getCardBlob(card).then(function(blob){
    if(currentCard!==card)return;
    currentBlob=blob;
    currentUrl=URL.createObjectURL(blob);
    if(preview){preview.src=currentUrl;preview.alt='Quote card: \u201C'+d.text+'\u201D \u2014 '+d.author;preview.hidden=false;}
    if(loading)loading.hidden=true;
    setModalButtons(true);
  }).catch(function(){
    if(currentCard!==card)return;
    if(loading){loading.hidden=false;loading.textContent='Could not build the card image.';}
    if(dStatus)dStatus.textContent='You can still copy the quote and its link.';
    if(dCopy)dCopy.disabled=false;
  });
}
function closeShare(){
  if(!dialog)return;
  if(dialog.open)dialog.close();
  else dialog.removeAttribute('open');
  doc.body.classList.remove('modal-open');
  if(currentUrl){URL.revokeObjectURL(currentUrl);currentUrl=null;}
  if(preview){preview.hidden=true;preview.removeAttribute('src');}
  if(fromLink){
    fromLink=false;
    try{history.replaceState(null,'',location.pathname+location.hash);}catch(e){}
  }
}
if(dClose)dClose.addEventListener('click',closeShare);
if(dialog){
  dialog.addEventListener('click',function(e){if(e.target===dialog)closeShare();});
  dialog.addEventListener('close',function(){
    doc.body.classList.remove('modal-open');
    if(dStatus)dStatus.textContent='';
  });
}
if(dDownload)dDownload.addEventListener('click',function(){
  if(!currentBlob||!currentCard||!currentUrl)return;
  var d=quoteData(currentCard);
  var a=doc.createElement('a');
  a.href=currentUrl;
  a.download='leonlink-quote-'+d.id+'.png';
  doc.body.appendChild(a);a.click();a.remove();
  if(dStatus)dStatus.textContent='Card downloaded as a PNG.';
  llEvt('quote_download',{id:d.id});
});
if(dCopy)dCopy.addEventListener('click',function(){
  if(!currentCard)return;
  var d=quoteData(currentCard);
  copyText(quoteAsText(d)).then(function(ok){
    if(dStatus)dStatus.textContent=ok?'Quote and link copied.':'Could not copy. Select the quote on the page instead.';
    if(ok)llEvt('quote_copy',{id:d.id,from:'dialog'});
  });
});
if(dShare)dShare.addEventListener('click',function(){
  if(!currentBlob||!currentCard)return;
  var d=quoteData(currentCard);
  var url=quoteUrl(d);
  var text=quoteAsText(d);
  var file=null;
  try{file=new File([currentBlob],'leonlink-quote-'+d.id+'.png',{type:'image/png'});}catch(e){}
  function fallback(){
    copyText(url).then(function(ok){
      if(dStatus)dStatus.textContent=ok?'Sharing is not available here. Link copied \u2014 use Download PNG to save the card.':'Sharing is not available here. Use Download PNG to save the card.';
    });
  }
  if(navigator.share){
    var canFiles=false;
    try{canFiles=!!(file&&navigator.canShare&&navigator.canShare({files:[file]}));}catch(e){canFiles=false;}
    var payload=canFiles
      ?{files:[file],title:'LeonLink \u00B7 The Human Condition',text:text}
      :{title:'LeonLink \u00B7 The Human Condition',text:text,url:url};
    navigator.share(payload).then(function(){
      if(dStatus)dStatus.textContent='Shared.';
      llEvt('quote_native_share',{id:d.id});
    }).catch(function(err){
      if(err&&err.name==='AbortError')return;
      fallback();
    });
  }else{
    fallback();
  }
});
if(dX)dX.addEventListener('click',function(){if(currentCard)llEvt('quote_share_x',{id:quoteData(currentCard).id});});
if(dFB)dFB.addEventListener('click',function(){if(currentCard)llEvt('quote_share_fb',{id:quoteData(currentCard).id});});
if(dWA)dWA.addEventListener('click',function(){if(currentCard)llEvt('quote_share_wa',{id:quoteData(currentCard).id});});
if(dAgain)dAgain.addEventListener('click',function(){
  var c=pickRandom();
  if(!c)return;
  var d=quoteData(c);
  focusCard(c,false);
  fromLink=true;
  try{history.replaceState(null,'','?q='+d.id);}catch(e){}
  openShare(c,false);
  llEvt('quote_deal',{id:d.id,from:'dialog'});
});
doc.addEventListener('keydown',function(e){
  if(e.key==='Escape'&&dialog&&dialog.open)closeShare();
});

/* ---- start ---- */
applyFilter('all',false);
loadFromUrl();
})();

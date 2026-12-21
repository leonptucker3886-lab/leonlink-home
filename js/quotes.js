/* The Human Condition — filters, copy, and share-card builder.
   Quotes live in the HTML (data-* attributes), so they work without JS.
   This file only adds filters, copy, random, and the 1080x1350 PNG card. */
(function(){
'use strict';
var doc=document;
var cards=Array.prototype.slice.call(doc.querySelectorAll('.q-card'));
var sections=Array.prototype.slice.call(doc.querySelectorAll('.q-section'));
var filters=Array.prototype.slice.call(doc.querySelectorAll('.q-filter'));
var reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
var CANON='https://www.leonlink.net/quotes.html';
var active='all', focusTimer=null;

var dialog=doc.getElementById('share-dialog');
var preview=doc.getElementById('share-preview');
var loading=doc.getElementById('share-loading');
var dTitle=doc.getElementById('share-title');
var dClose=doc.getElementById('share-close');
var dShare=doc.getElementById('share-native');
var dDownload=doc.getElementById('share-download');
var dCopy=doc.getElementById('share-copy');
var dStatus=doc.getElementById('share-status');
var live=doc.getElementById('q-live');
var randomBtn=doc.getElementById('random-quote');
var countEl=doc.getElementById('quote-count');

var currentCard=null,currentBlob=null,currentUrl=null;
var blobCache={};
var bgPromise=null;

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
    cat:sec?sec.getAttribute('data-cat'):'',
    label:sec?sec.getAttribute('data-label')||'':(card.querySelector('.q-tag')?card.querySelector('.q-tag').textContent:''),
    text:card.getAttribute('data-text')||'',
    author:card.getAttribute('data-author')||'',
    role:card.getAttribute('data-role')||'',
    source:card.getAttribute('data-source')||''
  };
}
function quoteUrl(card){return CANON+'#'+card.id;}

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
function quoteAsText(card){
  var d=quoteData(card);
  return '“'+d.text+'”\n— '+d.author+'\n'+d.source+'\n'+quoteUrl(card);
}

/* ---- build the share buttons on every card ---- */
cards.forEach(function(card){
  var d=quoteData(card);
  var row=doc.createElement('div');
  row.className='q-actions';
  var share=doc.createElement('button');
  share.type='button'; share.className='q-btn q-share'; share.textContent='Share card';
  share.setAttribute('aria-label','Share quote card by '+d.author);
  share.addEventListener('click',function(){openShare(card);});
  var copy=doc.createElement('button');
  copy.type='button'; copy.className='q-btn q-copy'; copy.textContent='Copy quote';
  copy.setAttribute('aria-label','Copy quote by '+d.author);
  copy.addEventListener('click',function(){
    var old=copy.textContent;
    copyText(quoteAsText(card)).then(function(ok){
      if(ok){
        copy.textContent='Copied';
        announce('Quote copied.');
        window.setTimeout(function(){copy.textContent=old;},1800);
      }else{
        announce('Could not copy. Select the quote and copy it.');
      }
    });
  });
  row.appendChild(share); row.appendChild(copy);
  card.appendChild(row);
});

/* ---- category filters (the links also work as jump links without JS) ---- */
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
      countEl.textContent='Showing '+n+' quotes from '+(shown?(shown.getAttribute('data-label')||'this side'):'this side')+'.';
    }
  }
  if(updateHash){
    var h=cat==='all'?'#collection':'#'+cat;
    if(location.hash!==h&&history.replaceState)history.replaceState(null,'',h);
  }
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

/* ---- focus + random ---- */
function highlight(card){
  cards.forEach(function(c){c.classList.remove('is-focus');});
  card.classList.add('is-focus');
  if(focusTimer)window.clearTimeout(focusTimer);
  focusTimer=window.setTimeout(function(){card.classList.remove('is-focus');},5000);
}
function focusCard(card,scroll){
  if(active!=='all'&&card.closest('.q-section').getAttribute('data-cat')!==active)applyFilter('all',false);
  highlight(card);
  if(scroll)card.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'});
}
if(randomBtn){
  randomBtn.addEventListener('click',function(e){
    e.preventDefault();
    var pool=active==='all'?cards:cards.filter(function(c){
      return c.closest('.q-section').getAttribute('data-cat')===active;
    });
    if(!pool.length)return;
    var card=pool[Math.floor(Math.random()*pool.length)];
    focusCard(card,true);
    announce('Showing a random quote by '+(card.getAttribute('data-author')||'an unknown voice')+'.');
  });
}

/* ---- hash links: #good, #great, #bad, #ugly, #q-... ---- */
function readHash(){
  var h=(location.hash||'').replace(/^#/,'');
  if(['good','great','bad','ugly'].indexOf(h)>-1){applyFilter(h,false);return;}
  if(h==='collection'||h===''){if(active!=='all')applyFilter('all',false);return;}
  if(h.indexOf('q-')===0){
    var card=doc.getElementById(h);
    if(card)focusCard(card,true);
  }
}
window.addEventListener('hashchange',readHash);
applyFilter('all',false);
readHash();

/* ---- close the phone nav when a link is tapped ---- */
(function(){
  var toggle=doc.getElementById('llnt');
  if(!toggle)return;
  Array.prototype.forEach.call(doc.querySelectorAll('.ll-nav ul a'),function(a){
    a.addEventListener('click',function(){toggle.checked=false;});
  });
})();

/* ================= share-card canvas ================= */
function loadBg(){
  if(bgPromise)return bgPromise;
  bgPromise=new Promise(function(resolve){
    var img=new Image();
    img.onload=function(){resolve(img);};
    img.onerror=function(){resolve(null);};
    img.src='/img/quotes-night.jpg';
  });
  return bgPromise;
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
  var sizes=[68,64,60,56,52,48,45,42,39,36,34,32,30,28];
  var best=null,flat=String(text||'').indexOf('\n')<0;
  /* short lines look better whole: shrink until a one-line quote fits */
  if(flat&&String(text).length<=32){
    for(var j=0;j<sizes.length;j++){
      var one=sizes[j];
      ctx.font='600 '+one+'px Georgia, "Times New Roman", serif';
      if(ctx.measureText(text).width<=maxW)return {size:one,lineH:Math.round(one*1.27),lines:[text],h:Math.round(one*1.27)};
    }
  }
  for(var i=0;i<sizes.length;i++){
    var s=sizes[i];
    ctx.font='600 '+s+'px Georgia, "Times New Roman", serif';
    var lineH=Math.round(s*1.27);
    var lines=wrapLines(ctx,text,maxW);
    var h=lines.length*lineH;
    best={size:s,lineH:lineH,lines:lines,h:h};
    if(h<=maxH)return best;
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
function drawStarField(ctx,W,H){
  ctx.save();
  for(var i=0;i<110;i++){
    var x=(i*197.3+41)%W;
    var y=(i*83.7+17)%Math.floor(H*.62);
    var r=.7+((i*13)%9)/6;
    ctx.globalAlpha=.16+((i*7)%10)/28;
    ctx.fillStyle='#f3ead8';
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function drawCard(ctx,W,H,d,img){
  if(img){
    ctx.drawImage(img,0,0,W,H);
  }else{
    var base=ctx.createLinearGradient(0,0,0,H);
    base.addColorStop(0,'#111c2c');base.addColorStop(.55,'#0b121c');base.addColorStop(1,'#070b12');
    ctx.fillStyle=base;ctx.fillRect(0,0,W,H);
    drawStarField(ctx,W,H);
  }

  /* dark veil so the words hold on every screen */
  var veil=ctx.createLinearGradient(0,0,0,H);
  veil.addColorStop(0,'rgba(6,11,18,.84)');
  veil.addColorStop(.36,'rgba(6,11,18,.73)');
  veil.addColorStop(.72,'rgba(6,11,18,.83)');
  veil.addColorStop(1,'rgba(6,11,18,.95)');
  ctx.fillStyle=veil;ctx.fillRect(0,0,W,H);
  var vig=ctx.createRadialGradient(W/2,H*.44,H*.16,W/2,H*.44,H*.78);
  vig.addColorStop(0,'rgba(0,0,0,0)');vig.addColorStop(1,'rgba(0,0,0,.42)');
  ctx.fillStyle=vig;ctx.fillRect(0,0,W,H);

  /* gold frame */
  ctx.strokeStyle='rgba(232,163,61,.82)';ctx.lineWidth=3;ctx.strokeRect(42,42,W-84,H-84);
  ctx.strokeStyle='rgba(232,163,61,.32)';ctx.lineWidth=1.5;ctx.strokeRect(54,54,W-108,H-108);

  /* header */
  ctx.textBaseline='alphabetic';
  ctx.fillStyle='#e8a33d';
  ctx.font='700 20px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  spacedText(ctx,'LEONLINK  ·  THE HUMAN CONDITION',110,126,2.8,'left');
  ctx.fillStyle='#f3ead8';
  spacedText(ctx,String(d.label||'').toUpperCase(),970,126,2.8,'right');
  ctx.strokeStyle='rgba(243,234,216,.22)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(110,144);ctx.lineTo(970,144);ctx.stroke();

  /* opening quote mark */
  ctx.fillStyle='rgba(232,163,61,.9)';
  ctx.font='700 140px Georgia, "Times New Roman", serif';
  ctx.fillText('\u201C',102,270);

  /* quote */
  var x=110,maxW=860,y0=306,y1=900;
  var fit=fitQuote(ctx,d.text,maxW,y1-y0);
  var startY=y0+Math.max(0,(y1-y0-fit.h)/2);
  ctx.textAlign='left';ctx.textBaseline='top';
  ctx.font='600 '+fit.size+'px Georgia, "Times New Roman", serif';
  ctx.fillStyle='#f3ead8';
  ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=10;ctx.shadowOffsetY=3;
  var yy=startY;
  fit.lines.forEach(function(line){
    if(line)ctx.fillText(line,x,yy);
    yy+=fit.lineH;
  });
  ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;

  /* author block */
  ctx.fillStyle='#e8a33d';ctx.fillRect(x,958,72,3);
  yy=978;
  ctx.font='700 36px Georgia, "Times New Roman", serif';
  ctx.fillStyle='#ffffff';
  var authorLines=wrapLines(ctx,d.author,maxW);
  authorLines.forEach(function(l){ctx.fillText(l,x,yy);yy+=42;});
  yy+=1;
  ctx.font='500 22px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle='#d8cfb9';
  var roleLines=wrapLines(ctx,d.role,maxW);
  roleLines.forEach(function(l){ctx.fillText(l,x,yy);yy+=29;});
  yy+=4;
  ctx.font='400 19px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle='#b9ae97';
  var srcLines=wrapLines(ctx,d.source,maxW);
  srcLines.forEach(function(l){ctx.fillText(l,x,yy);yy+=26;});

  /* footer: wordmark, URL, disclaimer */
  ctx.fillStyle='rgba(243,234,216,.2)';ctx.fillRect(x,1182,maxW,1);
  ctx.textAlign='left';ctx.textBaseline='top';
  ctx.font='400 32px "Permanent Marker", "Comic Sans MS", cursive';
  var wordW=0;
  ctx.fillStyle='#f3ead8';
  ctx.fillText('LEON',x,1200);
  wordW=ctx.measureText('LEON').width;
  ctx.fillStyle='#e8a33d';
  ctx.fillText('LINK',x+wordW+2,1200);
  ctx.font='600 19px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle='#c9bfa8';
  ctx.textAlign='right';
  ctx.fillText('leonlink.net/quotes',970,1205);
  ctx.textAlign='left';
  ctx.font='500 19px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle='#c9bfa8';
  ctx.fillText('A collected quote. Inclusion is not agreement.',x,1257);
}
function renderCard(card){
  var d=quoteData(card);
  return waitForFonts().then(function(){return loadBg();}).then(function(img){
    var c=doc.createElement('canvas');
    c.width=1080;c.height=1350;
    var ctx=c.getContext('2d');
    if(!ctx)throw new Error('no canvas');
    drawCard(ctx,c.width,c.height,d,img);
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
function openShare(card){
  if(!dialog)return;
  currentCard=card;currentBlob=null;
  if(dTitle)dTitle.textContent='Share this quote';
  if(dStatus)dStatus.textContent='';
  if(preview){preview.hidden=true;preview.removeAttribute('src');}
  if(loading){loading.hidden=false;loading.textContent='Building card…';}
  setModalButtons(false);
  if(currentUrl){URL.revokeObjectURL(currentUrl);currentUrl=null;}
  try{
    if(dialog.showModal)dialog.showModal();
    else dialog.setAttribute('open','');
  }catch(e){dialog.setAttribute('open','');}
  doc.body.classList.add('modal-open');
  if(history.replaceState)history.replaceState(null,'','#'+card.id);

  getCardBlob(card).then(function(blob){
    if(currentCard!==card)return;
    currentBlob=blob;
    currentUrl=URL.createObjectURL(blob);
    if(preview){preview.src=currentUrl;preview.alt='Quote card: “'+quoteData(card).text+'” — '+quoteData(card).author;preview.hidden=false;}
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
  if(dialog.open){dialog.close();}
  else dialog.removeAttribute('open');
  doc.body.classList.remove('modal-open');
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
  var a=doc.createElement('a');
  a.href=currentUrl;
  a.download='leonlink-quote-'+quoteData(currentCard).id+'.png';
  doc.body.appendChild(a);a.click();a.remove();
  if(dStatus)dStatus.textContent='Card downloaded as a PNG.';
});
if(dCopy)dCopy.addEventListener('click',function(){
  if(!currentCard)return;
  copyText(quoteAsText(currentCard)).then(function(ok){
    if(dStatus)dStatus.textContent=ok?'Quote and link copied.':'Could not copy. Select the quote on the page instead.';
  });
});
if(dShare)dShare.addEventListener('click',function(){
  if(!currentBlob||!currentCard)return;
  var d=quoteData(currentCard);
  var url=quoteUrl(currentCard);
  var text='“'+d.text+'”\n— '+d.author+'\n'+url;
  var file=null;
  try{file=new File([currentBlob],'leonlink-quote-'+d.id+'.png',{type:'image/png'});}catch(e){}
  function fallback(){
    copyText(url).then(function(ok){
      if(dStatus)dStatus.textContent=ok?'Sharing is not available here. Link copied — use Download PNG to save the card.':'Sharing is not available here. Use Download PNG to save the card.';
    });
  }
  if(navigator.share){
    var canFiles=false;
    try{canFiles=!!(file&&navigator.canShare&&navigator.canShare({files:[file]}));}catch(e){canFiles=false;}
    var payload=canFiles
      ?{files:[file],title:'LeonLink · The Human Condition',text:text}
      :{title:'LeonLink · The Human Condition',text:text,url:url};
    navigator.share(payload).then(function(){
      if(dStatus)dStatus.textContent='Shared.';
    }).catch(function(err){
      if(err&&err.name==='AbortError')return;
      fallback();
    });
  }else{
    fallback();
  }
});
})();

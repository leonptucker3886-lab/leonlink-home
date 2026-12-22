/* Inkline 6 — word processor core: pages, layout, editing, saving */
(function(){
'use strict';

const $=id=>document.getElementById(id);
const qsa=(s,r=document)=>[...r.querySelectorAll(s)];
const pagesEl=$('pages');
const IO=window.InklineIO;
const VERSION='6.2.0';
const MOBILE_MAX=820;
const CODE_LANGS=[{id:'plain',name:'Plain text'},{id:'js',name:'JavaScript'},{id:'html',name:'HTML'},{id:'css',name:'CSS'},{id:'json',name:'JSON'},{id:'python',name:'Python'},{id:'md',name:'Markdown'},{id:'sql',name:'SQL'},{id:'bash',name:'Shell / Bash'}];
const THEME_SWATCH={parchment:'#fbf4e4',white:'#ffffff',night:'#111827',typewriter:'#f4f1e8',constitution:'linear-gradient(160deg,#f3e3bc,#e6cf9c)',executive:'linear-gradient(160deg,#fcfcfa,#eef2f7)',legalpad:'#fff8d6',notebook:'#fdfdfb',blueprint:'linear-gradient(160deg,#e8f2fb,#cfe3f5)',sage:'linear-gradient(160deg,#eef3ea,#dfe9da)'};
const isMobile=()=>window.innerWidth<=MOBILE_MAX;
const PAGEBREAK_HTML='<div class="page-break" contenteditable="false"><span>Page break</span></div>';
const PAGE_SIZES={letter:{w:816,h:1056,name:'Letter'},a4:{w:794,h:1123,name:'A4'},legal:{w:816,h:1344,name:'Legal'}};
const MARGINS={normal:{x:96,y:96},narrow:{x:48,y:48},wide:{x:144,y:144}};
const FONTS=['Georgia','EB Garamond','Lora','Merriweather','Playfair Display','Libre Baskerville','Crimson Pro','Roboto Slab','Inter','Roboto','Open Sans','Lato','Montserrat','Poppins','IBM Plex Mono','Times New Roman','Courier New'];
const SANS_FONTS=new Set(['Inter','Roboto','Open Sans','Lato','Montserrat','Poppins','Helvetica','Arial']);
const MONO_FONTS=new Set(['IBM Plex Mono','Courier New','Consolas']);
const FONT_SIZES=[8,9,10,11,12,14,16,18,20,24,28,32,36,48,72];
const THEMES=[
  {id:'white',name:'White',cat:'Work',desc:'Clean white page, Google Docs style — the default'},
  {id:'parchment',name:'Parchment',cat:'Classic',desc:'Warm paper, dark ink for letters and drafts'},
  {id:'executive',name:'Executive',cat:'Work',desc:'Ivory page, navy sans headings for business'},
  {id:'legalpad',name:'Legal pad',cat:'Work',desc:'Yellow ruled paper for notes and legal work'},
  {id:'blueprint',name:'Blueprint',cat:'Study',desc:'Pale blue graph paper for plans and diagrams'},
  {id:'notebook',name:'Notebook',cat:'Study',desc:'Ruled notebook page for class and study notes'},
  {id:'night',name:'Night',cat:'Personal',desc:'Dark page, soft light for writing at night'},
  {id:'typewriter',name:'Typewriter',cat:'Personal',desc:'Courier on off-white for scripts and drafts'},
  {id:'sage',name:'Sage journal',cat:'Personal',desc:'Soft green dot grid for journals and lists'},
  {id:'constitution',name:'Constitution',cat:'Classic',desc:'Aged parchment, classic type for formal texts'}
];
const THEME_ALIASES={square:'night',velvet:'night',library:'night',forest:'parchment',newsprint:'white',royal:'night',rosewood:'night'};
const SPLITTABLES=new Set(['P','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','PRE']);
const BLOCK_TAGS=new Set(['P','H1','H2','H3','H4','H5','H6','UL','OL','LI','BLOCKQUOTE','PRE','TABLE','HR','FIGURE']);

/* ---------- small helpers ---------- */
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const escAttr=s=>esc(s).replace(/"/g,'&quot;');
function toast(msg,ms){
  const t=$('toast'); t.textContent=msg; t.classList.add('on');
  clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove('on'),ms||2600);
}
function download(name,data,type){
  const blob=data instanceof Blob?data:new Blob([data],{type:type||'application/octet-stream'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function fallbackCopy(text,done){
  try{
    const ta=document.createElement('textarea'); ta.value=text; ta.style.position='fixed'; ta.style.opacity='0'; ta.style.left='-9999px';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); if(done) done();
  }catch(e){ toast('Could not copy code'); }
}
function fontCss(name){
  name=name||'Georgia';
  const fb=MONO_FONTS.has(name)?'monospace':SANS_FONTS.has(name)?'sans-serif':'serif';
  return "'"+String(name).replace(/["']/g,'')+"', "+fb;
}
function cleanFamily(f){
  f=String(f||'').split(',')[0].replace(/["']/g,'').trim();
  return f||'Georgia';
}
function colorOkay(c){ return /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]{3,20})$/i.test(String(c||'').trim()); }

/* ---------- storage: IndexedDB first, localStorage fallback/mirror ---------- */
const Store=(()=>{
  let dbp=null;
  function open(){
    if(dbp) return dbp;
    dbp=new Promise(res=>{
      if(!('indexedDB' in window)){ res(null); return; }
      try{
        const rq=indexedDB.open('inkline-db',1);
        rq.onupgradeneeded=()=>{ try{ rq.result.createObjectStore('kv'); }catch(e){} };
        rq.onsuccess=()=>res(rq.result); rq.onerror=()=>res(null); rq.onblocked=()=>res(null);
      }catch(e){ res(null); }
    });
    return dbp;
  }
  return {
    get(k){ return open().then(db=>new Promise(res=>{ if(!db) return res(undefined); try{ const rq=db.transaction('kv','readonly').objectStore('kv').get(k); rq.onsuccess=()=>res(rq.result); rq.onerror=()=>res(undefined); }catch(e){ res(undefined); } })); },
    set(k,v){ return open().then(db=>new Promise(res=>{ if(!db) return res(false); try{ const tx=db.transaction('kv','readwrite'); tx.objectStore('kv').put(v,k); tx.oncomplete=()=>res(true); tx.onerror=()=>res(false); tx.onabort=()=>res(false); }catch(e){ res(false); } })); }
  };
})();

/* ---------- state ---------- */
let docs=[], curId=null, doc=null, ready=false;
let savedRange=null, selectedImg=null, layoutSnapshot=null;
let zoomPref=localStorage.getItem('inkline-zoom')||'fit';
let themePref=localStorage.getItem('inkline-theme')||'white';
let spellOn=localStorage.getItem('inkline-spell')!=='0';
let mobilePages=localStorage.getItem('inkline-mobile-pages')==='1';
let selectedCode=null, outlineOpen=false, activeSheet=null, formatTab='text', printMode=false;
let reflowT=null, saveT=null, selUpdateT=null, resizeT=null, findT=null, outlineT=null;
let lastSnapAt=0, lastSavedAt=0, saveState='saved', wordTotal=0;

/* ---------- document model ---------- */
function normalizeDoc(d){
  if(!d||typeof d!=='object') d={};
  d.id=d.id?String(d.id):('d'+Date.now().toString(36)+Math.random().toString(36).slice(2,7));
  d.title=typeof d.title==='string'&&d.title?d.title:'Untitled';
  d.html=typeof d.html==='string'?d.html:'<p><br></p>';
  d.updated=Number(d.updated)||Date.now();
  d.created=Number(d.created)||d.updated;
  d.pinned=!!d.pinned;
  d.history=Array.isArray(d.history)?d.history.filter(h=>h&&typeof h.html==='string'):[];
  const pg=Object.assign({size:'auto',orient:'portrait',margin:'normal',header:'',footer:''},d.page||{});
  pg.size=['auto','letter','a4','legal'].includes(pg.size)?pg.size:'auto';
  pg.orient=pg.orient==='landscape'?'landscape':'portrait';
  pg.margin=['normal','narrow','wide'].includes(pg.margin)?pg.margin:'normal';
  pg.header=typeof pg.header==='string'?pg.header:'';
  pg.footer=typeof pg.footer==='string'?pg.footer:'';
  d.page=pg;
  d.fontSize=(d.fontSize>=6&&d.fontSize<=96)?Number(d.fontSize):12;
  d.font=typeof d.font==='string'&&d.font?d.font:'Georgia';
  d.lineHeight=(d.lineHeight>=1&&d.lineHeight<=3)?Number(d.lineHeight):1.6;
  return d;
}
function makeDoc(title,html,page){
  return normalizeDoc({id:'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),title:title||'Untitled',html:html||'<p><br></p>',updated:Date.now(),created:Date.now(),pinned:false,history:[],page:page||{}});
}
function persistMirror(){
  try{ localStorage.setItem('inkline-docs',JSON.stringify(docs)); localStorage.setItem('inkline-cur',curId||''); }catch(e){}
}
async function saveDocs(){
  persistMirror();
  await Store.set('docs',docs); await Store.set('cur',curId);
  if(window.InklineSync){ try{ window.InklineSync.scheduleSync(1200); }catch(e){} }
}

/* ---------- page layout ---------- */
function resolveLayout(){
  const p=doc.page||{}; const vw=window.innerWidth, vh=window.innerHeight;
  const mobile=vw<=MOBILE_MAX;
  const size=p.size||'auto';
  let eff;
  if(printMode) eff=size==='auto'?'letter':size;
  else if(mobile) eff=mobilePages?(size==='auto'?'screen':size):'flow';
  else eff=size==='auto'?'letter':size;
  let w,h,mx,my,zoom;
  const z=parseFloat(zoomPref);
  if(eff==='flow'){
    w=Math.max(300,vw); h=Math.max(460,Math.min(900,Math.round(vh*0.88)));
    mx=Math.max(20,Math.min(30,Math.round(w*0.057))); my=0; zoom=1;
  } else if(eff==='screen'){
    w=Math.max(300,Math.min(vw-8,820)); h=Math.max(360,Math.round(vh*0.84));
    mx=Math.min(26,Math.max(16,Math.round(w*0.065))); my=26;
    zoom=(zoomPref==='fit'||!(z>0))?1:z;
  } else {
    const s=PAGE_SIZES[eff]||PAGE_SIZES.letter; let bw=s.w,bh=s.h;
    if(p.orient==='landscape'){ const t=bw; bw=bh; bh=t; }
    const M=MARGINS[p.margin]||MARGINS.normal;
    w=bw; h=bh; mx=M.x; my=M.y;
    zoom=(zoomPref==='fit'||!(z>0))?Math.min(1,Math.max(0.3,(vw-32)/bw)):z;
  }
  return {w,h,mx,my,zoom,eff,vw};
}
function applyLayout(){
  if(!doc) return;
  const L=resolveLayout(); layoutSnapshot=L;
  const flow=L.eff==='flow';
  document.body.classList.toggle('flow',flow);
  pagesEl.dataset.view=flow?'flow':'pages';
  const st=pagesEl.style;
  st.setProperty('--pw',L.w+'px'); st.setProperty('--ph',L.h+'px');
  st.setProperty('--mx',L.mx+'px'); st.setProperty('--my',L.my+'px');
  st.setProperty('--zoom',String(L.zoom));
  st.setProperty('--doc-fs',(doc.fontSize||12)+'pt');
  st.setProperty('--doc-font',fontCss(doc.font));
  st.setProperty('--doc-lh',String(doc.lineHeight||1.6));
  $('zoomLabel').textContent=Math.round(L.zoom*100)+'%';
  let ps;
  if(L.eff==='screen') ps=L.w+'px '+L.h+'px';
  else {
    const base=L.eff==='flow'?'letter':L.eff; const land=doc.page.orient==='landscape';
    if(base==='a4') ps=land?'297mm 210mm':'210mm 297mm';
    else if(base==='legal') ps=land?'14in 8.5in':'8.5in 14in';
    else ps=land?'11in 8.5in':'8.5in 11in';
  }
  $('printSize').textContent='@page{size:'+ps+';margin:0}';
  reflow();
  refreshMenuChecks();
  updateToolbarState();
  updateDocSub();
}
function refreshMenuChecks(){
  if(!doc) return;
  qsa('#menubar [data-size]').forEach(b=>b.classList.toggle('on',b.dataset.size===(doc.page.size||'auto')));
  qsa('#menubar [data-orient]').forEach(b=>b.classList.toggle('on',b.dataset.orient===doc.page.orient));
  qsa('#menubar [data-margin]').forEach(b=>b.classList.toggle('on',b.dataset.margin===doc.page.margin));
  qsa('#menubar [data-act="spell"]').forEach(b=>b.classList.toggle('on',spellOn));
  qsa('#menubar [data-act="zoomFit"]').forEach(b=>b.classList.toggle('on',zoomPref==='fit'));
  qsa('#menubar [data-act="pageView"]').forEach(b=>b.classList.toggle('on',mobilePages));
}

/* ---------- pages & pagination ---------- */
function newPageEl(){
  const sheet=document.createElement('div'); sheet.className='sheet';
  const page=document.createElement('div'); page.className='page';
  const hdr=document.createElement('div'); hdr.className='page-hdr'; hdr.contentEditable='false';
  const body=document.createElement('div'); body.className='page-body'; body.contentEditable='true'; body.spellcheck=spellOn;
  body.setAttribute('role','textbox'); body.setAttribute('aria-multiline','true'); body.setAttribute('aria-label','Document text');
  body.setAttribute('lang','en');
  const ftr=document.createElement('div'); ftr.className='page-ftr'; ftr.contentEditable='false';
  page.append(hdr,body,ftr);
  const label=document.createElement('div'); label.className='page-label'; label.contentEditable='false';
  sheet.append(page,label);
  return sheet;
}
function pageEls(){ return [...pagesEl.children]; }
function bodyOf(sh){ return sh.querySelector('.page-body'); }
function bodyEls(){ return pageEls().map(bodyOf); }
function blocksAll(){ return qsa('.page-body > *',pagesEl); }
function ensurePage(n){ let g=0; while(pageEls().length<=n && g++<400) pagesEl.appendChild(newPageEl()); }
function isBreakEl(el){ return !!(el&&el.nodeType===1&&el.classList&&el.classList.contains('page-break')); }
function isListEl(el){ return !!(el&&el.nodeType===1&&(el.tagName==='UL'||el.tagName==='OL')); }
function textOf(el){ let s=''; if(!el) return s; const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())) s+=n.nodeValue; return s; }
function charLen(el){ return textOf(el).length; }
function pointAt(el,offset){
  offset=Math.max(0,Math.floor(offset||0));
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT); let rem=offset, node, last=null, ran=false;
  while((node=w.nextNode())){
    ran=true; last=node;
    if(rem<=node.nodeValue.length) return {node,off:rem};
    rem-=node.nodeValue.length;
  }
  if(last) return {node:last,off:last.nodeValue.length};
  return {node:el,off:0};
}
function overflowing(body){
  if(!body||body.clientHeight===0) return false;
  if(body.scrollHeight>body.clientHeight+1) return true;
  const last=body.lastElementChild;
  if(!last||isBreakEl(last)) return false;
  const br=body.getBoundingClientRect(), lr=last.getBoundingClientRect();
  return lr.bottom>br.bottom+1.5;
}
function isEmptyBlock(el){
  if(!el||el.nodeType!==1) return false;
  if(!['P','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','PRE','DIV'].includes(el.tagName)) return false;
  if(el.classList.contains('page-break')) return false;
  return !textOf(el).trim() && !el.querySelector('img,table,figure,hr');
}
function isEmptyBody(body){
  const kids=[...body.children].filter(c=>!isBreakEl(c));
  if(!kids.length) return true;
  if(kids.length===1 && isEmptyBlock(kids[0])) return true;
  return false;
}
function splitBlockFitting(block,body){
  const total=charLen(block); if(total<2) return null;
  const br=body.getBoundingClientRect(); const limit=br.bottom-2;
  const bottomAt=off=>{
    const p=pointAt(block,off);
    try{
      const r=document.createRange(); r.setStart(block,0); r.setEnd(p.node,p.off);
      const rects=r.getClientRects();
      if(rects&&rects.length) return rects[rects.length-1].bottom;
      const rr=r.getBoundingClientRect();
      return (rr&&(rr.bottom||rr.top))?rr.bottom:br.bottom+20;
    }catch(e){ return br.bottom+20; }
  };
  let lo=1,hi=total-1,best=0,safe=0;
  while(lo<=hi&&safe++<40){
    const mid=(lo+hi)>>1;
    if(bottomAt(mid)<=limit){ best=mid; lo=mid+1; } else hi=mid-1;
  }
  if(best<=0) return null;
  const full=textOf(block);
  if(best<total){
    const a=full[best-1]||'',b=full[best]||'';
    if(/\S/.test(a)&&/\S/.test(b)){
      const sp=full.lastIndexOf(' ',best-1);
      if(sp>best*0.45) best=sp+1;
      else { const nx=full.indexOf(' ',best); if(nx>0&&nx<best+30&&nx<=total-1) best=nx+1; }
    }
  }
  if(best>=total||best<=0) return null;
  const p=pointAt(block,best); let range;
  try{ range=document.createRange(); range.setStart(p.node,p.off); range.setEnd(block,block.childNodes.length); }
  catch(e){ return null; }
  let frag; try{ frag=range.extractContents(); }catch(e){ return null; }
  const meaningful=(frag.textContent||'').trim().length>0 || !!(frag.querySelector&&frag.querySelector('img,br,table,figure'));
  if(!meaningful){ try{ block.appendChild(frag); }catch(e){} return null; }
  const clone=block.cloneNode(false); clone.removeAttribute('id'); clone.dataset.cont='1';
  while(clone.firstChild&&clone.firstChild.nodeType===3&&!clone.firstChild.nodeValue.trim()) clone.removeChild(clone.firstChild);
  while(clone.firstChild&&clone.firstChild.nodeType===1&&clone.firstChild.tagName==='BR') clone.removeChild(clone.firstChild);
  clone.appendChild(frag);
  return clone;
}
function splitSingleOverflow(only,body){
  if(SPLITTABLES.has(only.tagName)){
    // never split a block that holds a table or figure
    if(only.querySelector('table,figure,img')) return null;
    return splitBlockFitting(only,body);
  }
  if(isListEl(only)&&only.children.length===1){
    const li=only.firstElementChild;
    if(li&&li.tagName==='LI'){
      if(li.querySelector('table,figure,img')) return null;
      const restLi=splitBlockFitting(li,body);
      if(restLi){
        const cont=only.cloneNode(false); cont.removeAttribute('id'); cont.dataset.cont='1';
        if(only.tagName==='OL'){ const start=parseInt(only.getAttribute('start')||'1',10); cont.setAttribute('start',String(start+1)); }
        cont.appendChild(restLi);
        return cont;
      }
    }
  }
  return null;
}
function detachTail(body){
  const last=body.lastElementChild; if(!last||isBreakEl(last)) return null;
  if(isListEl(last)&&last.children.length>1){
    const moved=last.lastElementChild;
    const cont=last.cloneNode(false); cont.removeAttribute('id'); cont.dataset.cont='1';
    if(last.tagName==='OL'){ const base=parseInt(last.getAttribute('start')||'1',10); cont.setAttribute('start',String(base+last.children.length-1)); }
    else cont.removeAttribute('start');
    cont.appendChild(moved);
    return cont;
  }
  last.remove(); return last;
}
function placeStart(nbody,node){
  if(isListEl(node)&&node.dataset&&node.dataset.cont==='1'){
    const first=nbody.firstElementChild;
    if(first&&first.tagName===node.tagName&&first.dataset&&first.dataset.cont==='1'){
      const moved=[...node.children]; const anchor=first.firstChild;
      moved.forEach(li=>first.insertBefore(li,anchor));
      if(first.tagName==='OL'){
        const st=parseInt(first.getAttribute('start')||'1',10);
        first.setAttribute('start',String(Math.max(1,st-moved.length)));
      }
      return;
    }
  }
  nbody.insertBefore(node,nbody.firstChild);
}
function unwrapNestedLists(){
  bodyEls().forEach(body=>{
    [...body.querySelectorAll('p > ul, p > ol, h1 > ul, h1 > ol, h2 > ul, h2 > ol, h3 > ul, h3 > ol, h4 > ul, h4 > ol')].forEach(list=>{
      const par=list.parentElement; if(!par||!par.closest('.page-body')) return;
      const others=[...par.childNodes].filter(n=>n!==list&&!(n.nodeType===3&&!n.nodeValue.trim())&&!(n.nodeType===1&&n.tagName==='BR'));
      if(!others.length) par.replaceWith(list);
      else par.parentNode.insertBefore(list,par.nextSibling);
    });
  });
}
function cleanupFlowDOM(){
  unwrapNestedLists();
  bodyEls().forEach(body=>{
    [...body.childNodes].forEach(node=>{
      if(node.nodeType===3){
        if(node.nodeValue.trim()){ const p=document.createElement('p'); p.textContent=node.nodeValue; body.replaceChild(p,node); }
        else body.removeChild(node);
      } else if(node.nodeType===1&&node.tagName==='DIV'&&!node.classList.contains('page-break')&&!node.classList.contains('toc')&&!node.querySelector('table,figure,ul,ol,blockquote,pre,h1,h2,h3,h4,p,div')){
        const p=document.createElement('p');
        while(node.firstChild) p.appendChild(node.firstChild);
        if(node.getAttribute('style')) p.setAttribute('style',node.getAttribute('style'));
        if(node.getAttribute('align')) p.setAttribute('align',node.getAttribute('align'));
        node.replaceWith(p);
      }
    });
  });
}
function reflow(){
  if(!doc||!ready) return;
  cleanupFlowDOM();
  decorateCodeBlocks(pagesEl);
  const bm=caretBookmark();
  if(!pageEls().length) pagesEl.appendChild(newPageEl());
  for(let pass=0;pass<25;pass++){
    let changed=false;
    // 1. forced breaks + overflow, page by page
    let count=pageEls().length;
    for(let i=0;i<count;i++){
      const sh=pageEls()[i]; if(!sh) break;
      const body=bodyOf(sh);
      // move content after a page-break onto the next page
      const brk=[...body.children].find(isBreakEl);
      if(brk&&brk.nextElementSibling){
        ensurePage(i+1);
        const nbody=bodyOf(pageEls()[i+1]);
        const after=[]; let n=brk.nextElementSibling; while(n){ after.push(n); n=n.nextElementSibling; }
        const ref=nbody.firstChild;
        after.forEach(node=>nbody.insertBefore(node,ref));
        changed=true;
      }
      let safety=0;
      while(body.isConnected&&overflowing(body)&&safety++<80){
        ensurePage(i+1); count=Math.max(count,pageEls().length);
        const nbody=bodyOf(pageEls()[i+1]);
        const elems=[...body.children].filter(c=>!isBreakEl(c));
        if(!elems.length) break;
        if(elems.length===1){
          const only=elems[0];
          if(isListEl(only)&&only.children.length>1){
            const moved=detachTail(body);
            if(moved){ placeStart(nbody,moved); changed=true; continue; }
            break;
          }
          const rest=splitSingleOverflow(only,body);
          if(rest){ placeStart(nbody,rest); changed=true; continue; }
          break;
        }
        const moved=detachTail(body);
        if(!moved) break;
        placeStart(nbody,moved); changed=true;
      }
    }
    // 2. pull content up from the next page when it fits
    const pc=pageEls().length;
    for(let i=0;i<pc-1;i++){
      const sh=pageEls()[i], nsh=pageEls()[i+1]; if(!sh||!nsh) break;
      const body=bodyOf(sh), nbody=bodyOf(nsh);
      if([...body.children].some(isBreakEl)) continue;
      let safety=0;
      while(nbody.firstElementChild&&safety++<80){
        const first=nbody.firstElementChild;
        if(isBreakEl(first)) break;
        if(first.dataset&&first.dataset.cont==='1'){
          if(isListEl(first)) break;
          const prev=body.lastElementChild;
          if(!prev||prev.tagName!==first.tagName) break;
          const kids=[...first.childNodes];
          kids.forEach(k=>prev.appendChild(k));
          if(overflowing(body)){ kids.forEach(k=>first.insertBefore(k,first.firstChild)); break; }
          first.remove(); changed=true; continue;
        }
        body.appendChild(first);
        if(overflowing(body)){ nbody.insertBefore(first,nbody.firstChild); break; }
        changed=true;
      }
    }
    // 3. drop empty trailing pages (keep the page after an explicit page break)
    for(let k=0;k<20;k++){
      const ps=pageEls(); if(ps.length<=1) break;
      if(isEmptyBody(bodyOf(ps[ps.length-1]))){
        const prevBody=bodyOf(ps[ps.length-2]);
        if(prevBody&&isBreakEl(prevBody.lastElementChild)) break;
        ps[ps.length-1].remove(); changed=true;
      } else break;
    }
    if(!changed) break;
  }
  let ps=pageEls();
  if(!ps.length){ pagesEl.appendChild(newPageEl()); ps=pageEls(); }
  const lastBody=bodyOf(ps[ps.length-1]);
  if(!lastBody.children.length) lastBody.innerHTML='<p><br></p>';
  updateChrome();
  updateStatus();
  if(bm) restoreBookmark(bm);
  syncBars();
  if(outlineOpen) scheduleOutlineRefresh();
}
function evalFields(tpl,i,total){
  if(!tpl) return '';
  return String(tpl).replace(/\{(\w+)\}/g,(m,k)=>{
    k=k.toLowerCase();
    if(k==='title') return doc?doc.title:'';
    if(k==='page') return String(i+1);
    if(k==='pages') return String(total);
    if(k==='date') return new Date().toLocaleDateString();
    if(k==='time') return new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
    return m;
  });
}
function updateChrome(){
  if(!doc) return;
  const ps=pageEls(); const total=ps.length||1;
  ps.forEach((sh,i)=>{
    const hdr=sh.querySelector('.page-hdr'), ftr=sh.querySelector('.page-ftr'), label=sh.querySelector('.page-label');
    const h=evalFields(doc.page.header,i,total), f=evalFields(doc.page.footer,i,total);
    if(hdr.textContent!==h) hdr.textContent=h;
    if(ftr.textContent!==f) ftr.textContent=f;
    const lt='Page '+(i+1)+' of '+total; if(label.textContent!==lt) label.textContent=lt;
  });
  updatePageStatus();
}
function currentPageIndex(){
  let node=null;
  const sel=getSelection();
  if(sel&&sel.rangeCount&&pagesEl.contains(sel.getRangeAt(0).startContainer)) node=sel.getRangeAt(0).startContainer;
  else if(savedRange&&pagesEl.contains(savedRange.startContainer)) node=savedRange.startContainer;
  if(!node) return 0;
  const el=node.nodeType===1?node:node.parentElement;
  const sh=el&&el.closest?el.closest('.sheet'):null; if(!sh) return 0;
  const i=pageEls().indexOf(sh); return i<0?0:i;
}
function updatePageStatus(){
  const total=pageEls().length||1;
  $('pageNow').textContent='Page '+(currentPageIndex()+1)+' of '+total;
  updateDocSub();
}
function updateStatus(){
  if(!doc) return;
  const t=bodyEls().map(b=>b.innerText||'').join('\n').trim();
  const words=t?t.split(/\s+/).filter(Boolean).length:0;
  const chars=t.replace(/\s/g,'').length;
  wordTotal=words;
  $('wordCount').textContent=words.toLocaleString();
  $('charCount').textContent=chars.toLocaleString();
  updatePageStatus();
}
/* ---------- caret, selection, bookmarks ---------- */
function normalizeLegacyHtml(html){
  return String(html||'')
    .replace(/<hr[^>]*class=["'][^"']*\bpagebreak\b[^"']*["'][^>]*>/gi,PAGEBREAK_HTML)
    .replace(/<div[^>]*class=["'][^"']*\bpagebreak\b[^"']*["'][^>]*>\s*<\/div>/gi,PAGEBREAK_HTML)
    .replace(/<hr[^>]*class=["'][^"']*\bsectionbreak\b[^"']*["'][^>]*>/gi,PAGEBREAK_HTML)
    .replace(/<div[^>]*class=["'][^"']*\bsectionbreak\b[^"']*["'][^>]*>\s*<\/div>/gi,PAGEBREAK_HTML);
}
function setFlow(html){
  pagesEl.innerHTML='';
  pagesEl.appendChild(newPageEl());
  const body=pagesEl.querySelector('.page-body');
  body.innerHTML=normalizeLegacyHtml(html)||'<p><br></p>';
  decorateCodeBlocks(body);
  savedRange=null; selectedImg=null; selectedCode=null;
  syncBars();
  applyLayout();
}
function activeBody(){
  const ae=document.activeElement;
  if(ae&&ae.classList&&ae.classList.contains('page-body')&&pagesEl.contains(ae)) return ae;
  if(savedRange){
    const n=savedRange.startContainer; const el=n.nodeType===1?n:n.parentElement;
    const b=el&&el.closest?el.closest('.page-body'):null;
    if(b&&pagesEl.contains(b)) return b;
  }
  return bodyEls()[0]||null;
}
function isEditing(){
  const ae=document.activeElement;
  return !!(ae&&ae.classList&&ae.classList.contains('page-body')&&pagesEl.contains(ae));
}
function caretBookmark(){
  if(!isEditing()) return null;
  const sel=getSelection(); if(!sel||!sel.rangeCount) return null;
  const r=sel.getRangeAt(0); if(!pagesEl.contains(r.startContainer)) return null;
  const blocks=blocksAll(); if(!blocks.length) return null;
  const sc=r.startContainer; const el=sc.nodeType===1?sc:sc.parentElement;
  if(el&&el.classList&&el.classList.contains('page-body')){
    const allBodies=bodyEls(); const bi0=allBodies.indexOf(el);
    if(bi0<0) return null;
    let before=0; for(let k=0;k<bi0;k++) before+=allBodies[k].children.length;
    let node=el.childNodes[r.startOffset]||el.childNodes[Math.max(0,r.startOffset-1)]||null;
    while(node&&node.nodeType!==1) node=node.previousSibling||node.nextSibling;
    if(node&&node.nodeType===1){ const bi=blocks.indexOf(node); if(bi>=0) return {bi,off:r.startOffset>=el.childNodes.length?charLen(node):0}; }
    return {bi:Math.min(before,blocks.length-1),off:0};
  }
  const cell=el&&el.closest?el.closest('td,th'):null;
  if(cell){
    const table=cell.closest('table'); const tbi=blocks.indexOf(table); if(tbi<0) return null;
    const cells=[...table.querySelectorAll('td,th')]; const ci=cells.indexOf(cell);
    let off=0;
    try{ const rr=document.createRange(); rr.setStart(cell,0); rr.setEnd(r.startContainer,r.startOffset); off=rr.toString().length; }catch(e){ off=0; }
    return {bi:tbi,cell:Math.max(0,ci),off};
  }
  const li=el&&el.closest?el.closest('li'):null;
  if(li){
    const list=li.closest('ul,ol'); const lbi=list?blocks.indexOf(list):-1; if(lbi<0) return null;
    const lis=[...list.children].filter(x=>x.tagName==='LI'); const liIdx=lis.indexOf(li);
    let off=0;
    try{ const rr=document.createRange(); rr.setStart(li,0); rr.setEnd(r.startContainer,r.startOffset); off=rr.toString().length; }catch(e){ off=0; }
    return {bi:lbi,li:Math.max(0,liIdx),off};
  }
  const block=el&&el.closest?el.closest('.page-body > *'):null;
  if(!block) return null;
  const bi=blocks.indexOf(block); if(bi<0) return null;
  let off=0;
  try{ const rr=document.createRange(); rr.setStart(block,0); rr.setEnd(r.startContainer,r.startOffset); off=rr.toString().length; }catch(e){ off=0; }
  return {bi,off};
}
function setCaret(el,offset,options){
  if(!el||!el.isConnected) return false;
  const body=el.nodeType===1?el.closest('.page-body'):null; if(!body) return false;
  const p=pointAt(el,offset==null?charLen(el):offset);
  try{
    const r=document.createRange(); r.setStart(p.node,p.off); r.collapse(true);
    body.focus({preventScroll:true});
    const sel=getSelection(); sel.removeAllRanges(); sel.addRange(r);
    if(!options||!options.noScroll) scrollRangeIntoView(r);
    return true;
  }catch(e){ return false; }
}
function scrollRangeIntoView(r){
  try{
    const stage=$('stage'); const rect=r.getBoundingClientRect();
    if(!rect||(!rect.height&&!rect.width&&!rect.top)) return;
    const sr=stage.getBoundingClientRect();
    if(rect.top<sr.top+56){ stage.scrollTop+=rect.top-sr.top-72; }
    else if(rect.bottom>sr.bottom-64){ stage.scrollTop+=rect.bottom-sr.bottom+80; }
  }catch(e){}
}
function restoreBookmark(bm){
  if(!bm||bm.bi==null) return;
  const blocks=blocksAll(); if(!blocks.length) return;
  let bi=Math.max(0,Math.min(bm.bi,blocks.length-1));
  let el=blocks[bi], off=bm.off||0, safety=0;
  if(bm.cell!=null&&el&&el.tagName==='TABLE'){
    const cells=[...el.querySelectorAll('td,th')];
    const c=cells[Math.max(0,Math.min(bm.cell,cells.length-1))];
    if(c){ setCaret(c,Math.min(off,charLen(c))); return; }
  }
  if(bm.li!=null&&el&&(el.tagName==='UL'||el.tagName==='OL')){
    const lis=[...el.children].filter(x=>x.tagName==='LI');
    const li=lis[Math.max(0,Math.min(bm.li,lis.length-1))];
    if(li){ setCaret(li,Math.min(off,charLen(li))); return; }
  }
  while(el&&off>charLen(el)&&safety++<60){
    const next=blocks[bi+1];
    if(next&&next.dataset&&next.dataset.cont==='1'){ off-=charLen(el); bi++; el=next; } else break;
  }
  if(el) setCaret(el,Math.min(off,charLen(el)));
}
function elementAtRange(){
  if(!savedRange) return null;
  const n=savedRange.startContainer;
  return n.nodeType===1?n:n.parentElement;
}
function restoreSelection(){
  if(savedRange&&pagesEl.contains(savedRange.startContainer)){
    const n=savedRange.startContainer; const el=n.nodeType===1?n:n.parentElement;
    const body=el&&el.closest?el.closest('.page-body'):null;
    if(body){
      body.focus({preventScroll:true});
      try{ const sel=getSelection(); sel.removeAllRanges(); sel.addRange(savedRange); }catch(e){}
      return savedRange;
    }
  }
  return null;
}
function scheduleSelUpdate(){
  clearTimeout(selUpdateT);
  selUpdateT=setTimeout(()=>{ updateToolbarState(); updatePageStatus(); syncBars(); updateSelInfo(); },20);
}
function updateSelInfo(){
  const sel=getSelection(); const info=$('selInfo');
  if(sel&&!sel.isCollapsed&&pagesEl.contains(sel.anchorNode)){
    const t=sel.toString().trim();
    if(t){ const n=t.split(/\s+/).filter(Boolean).length; info.textContent=n+' selected'; return; }
  }
  info.textContent='';
}
document.addEventListener('selectionchange',()=>{
  if(!ready) return;
  const sel=getSelection();
  if(sel&&sel.rangeCount){
    const r=sel.getRangeAt(0); const sc=r.startContainer;
    const el=sc.nodeType===1?sc:sc.parentElement;
    const body=el&&el.closest?el.closest('.page-body'):null;
    if(body&&pagesEl.contains(body)){ savedRange=r.cloneRange(); scheduleSelUpdate(); }
  }
});

/* ---------- flow collection ---------- */
function collectFlowNodes(){
  const blocks=blocksAll(); const out=[];
  for(const el of blocks){
    if(isBreakEl(el)){ out.push(el.cloneNode(true)); continue; }
    if(el.dataset&&el.dataset.cont==='1'&&out.length){
      const prev=out[out.length-1];
      if(prev&&prev.nodeType===1&&prev.tagName===el.tagName){
        [...el.childNodes].forEach(n=>prev.appendChild(n.cloneNode(true)));
        continue;
      }
    }
    const c=el.cloneNode(true); c.removeAttribute('data-cont'); out.push(c);
  }
  return out;
}
function collectFlow(){ return collectFlowNodes().map(n=>n.outerHTML).join(''); }

/* ---------- undo / redo ---------- */
const Hist={
  stack:[], idx:-1, lastT:0,
  reset(html){ this.stack=[html]; this.idx=0; this.lastT=0; },
  commit(html,force){
    if(this.idx<0){ this.reset(html); return; }
    if(this.stack[this.idx]===html) return;
    if(this.idx<this.stack.length-1) this.stack=this.stack.slice(0,this.idx+1);
    const now=Date.now();
    if(!force&&this.idx>0&&now-this.lastT<650){ this.stack[this.idx]=html; this.lastT=now; }
    else { this.stack.push(html); this.idx=this.stack.length-1; this.lastT=force?0:now; if(this.stack.length>160){ this.stack.shift(); this.idx--; } }
  },
  canUndo(){ return this.idx>0; },
  canRedo(){ return this.idx<this.stack.length-1; }
};
function flushEdit(force){
  clearTimeout(reflowT); clearTimeout(saveT); reflowT=null; saveT=null;
  if(!ready||!doc) return;
  reflow();
  Hist.commit(collectFlow(),!!force);
}
function afterRestore(){
  updateToolbarState(); updateStatus(); syncBars(); updateSelInfo();
  schedulePersist();
  if(findOpen) scheduleFindRebuild();
}
function undo(){
  if(!ready) return;
  flushEdit(true);
  if(!Hist.canUndo()){ toast('Nothing to undo'); return; }
  const bm=caretBookmark();
  Hist.idx--; Hist.lastT=0;
  const html=Hist.stack[Hist.idx];
  setFlow(html);
  if(bm) restoreBookmark(bm); else { const b=blocksAll(); if(b.length) setCaret(b[0],0,{noScroll:true}); }
  afterRestore();
}
function redo(){
  if(!ready) return;
  flushEdit(true);
  if(!Hist.canRedo()){ toast('Nothing to redo'); return; }
  const bm=caretBookmark();
  Hist.idx++; Hist.lastT=0;
  setFlow(Hist.stack[Hist.idx]);
  if(bm) restoreBookmark(bm);
  afterRestore();
}

/* ---------- autosave & status ---------- */
function updateDocSub(){
  const sub=$('docSub'); if(!sub) return;
  const total=pageEls().length||1;
  const cur=Math.min(total,currentPageIndex()+1);
  sub.textContent='Page '+cur+' of '+total+' · '+wordTotal.toLocaleString()+' words';
}
function updateNetChip(){
  const off=navigator.onLine===false;
  const chip=$('netChip'); if(chip) chip.hidden=!off;
  document.body.classList.toggle('offline',off);
  if(ready&&saveState!=='saving'&&saveState!=='error') setSaveState('saved');
}
function setSaveState(state){
  saveState=state;
  const chip=$('saveChip'), txt=$('saveText');
  chip.classList.toggle('saving',state==='saving');
  chip.classList.toggle('error',state==='error');
  txt.textContent=state==='saving'?'Saving…':state==='error'?'Not saved':(navigator.onLine===false?'Saved offline':'Saved');
  chip.title=state==='saving'?'Saving on this device':state==='error'?'Not saved yet. Tap to try again.':'Saved on this device'+(lastSavedAt?' at '+new Date(lastSavedAt).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'');
  updateDocSub();
}
function schedulePersist(){
  if(!ready||!doc) return;
  setSaveState('saving');
  clearTimeout(saveT);
  saveT=setTimeout(()=>{ flushEdit(false); persist(); },420);
}
function maybeSnapshot(){
  if(!doc) return;
  const now=Date.now(); const last=doc.history[0];
  if(last&&last.html===doc.html) return;
  if(now-lastSnapAt<5*60*1000) return;
  if(!last&&now-(doc.created||now)<5*60*1000) { lastSnapAt=now; return; }
  pushSnapshot(false);
}
function pushSnapshot(manual){
  if(!doc) return false;
  const html=collectFlow();
  if(doc.history[0]&&doc.history[0].html===html){ if(!manual) return false; }
  doc.history.unshift({t:Date.now(),title:doc.title,html,page:JSON.parse(JSON.stringify(doc.page)),manual:!!manual});
  doc.history=doc.history.slice(0,25); lastSnapAt=Date.now();
  return true;
}
async function persist(){
  if(!doc) return;
  doc.title=($('title').value||'').trim()||'Untitled';
  doc.html=collectFlow();
  doc.updated=Date.now();
  normalizeDoc(doc);
  maybeSnapshot();
  try{
    const ok=await Store.set('docs',docs); await Store.set('cur',curId);
    let lsOk=true; try{ localStorage.setItem('inkline-docs',JSON.stringify(docs)); localStorage.setItem('inkline-cur',curId||''); }catch(e){ lsOk=false; }
    if(ok||lsOk){
      lastSavedAt=Date.now(); setSaveState('saved');
      if(window.InklineSync){ try{ window.InklineSync.noteLocalSave(); }catch(e){} }
    } else setSaveState('error');
  }catch(e){ setSaveState('error'); }
}

/* ---------- input ---------- */
pagesEl.addEventListener('input',()=>{
  if(!ready||!doc) return;
  selectedImg=null;
  clearTimeout(reflowT);
  reflowT=setTimeout(()=>{ reflow(); updateToolbarState(); },140);
  setSaveState('saving');
  clearTimeout(saveT);
  saveT=setTimeout(()=>{ flushEdit(false); persist(); },450);
  if(findOpen){ clearTimeout(findT); findT=setTimeout(()=>{ if(findOpen) buildFind(false); },320); }
});
/* ---------- programmatic edits ---------- */
function afterEdit(){
  if(!ready||!doc) return;
  clearTimeout(reflowT); clearTimeout(saveT);
  reflow();
  Hist.commit(collectFlow(),true);
  schedulePersist();
  updateToolbarState(); updateStatus(); syncBars(); updateSelInfo();
  if(findOpen) scheduleFindRebuild();
}
function indentTargets(){
  const sel=getSelection(); if(!sel||!sel.rangeCount) return [];
  const r=sel.getRangeAt(0); if(!pagesEl.contains(r.startContainer)) return [];
  if(r.collapsed){
    const n=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement;
    const li=n&&n.closest?n.closest('li'):null;
    if(li&&pagesEl.contains(li)) return [li];
    const b=n&&n.closest?n.closest('.page-body > *'):null;
    if(b&&pagesEl.contains(b)&&!isBreakEl(b)) return [b];
    return [];
  }
  const lis=[...pagesEl.querySelectorAll('li')].filter(li=>{ try{ return r.intersectsNode(li); }catch(e){ return false; } });
  if(lis.length) return lis;
  return blocksAll().filter(b=>{ if(isBreakEl(b)) return false; try{ return r.intersectsNode(b); }catch(e){ return false; } });
}
function adjustIndent(delta){
  restoreSelection();
  const targets=indentTargets(); if(!targets.length) return;
  let touched=false;
  targets.forEach(el=>{
    const cur=parseFloat(el.style.marginLeft||'0')||0;
    const next=Math.max(0,Math.min(240,cur+delta));
    if(next===cur) return;
    if(next===0) el.style.marginLeft=''; else el.style.marginLeft=next+'px';
    touched=true;
  });
  if(touched) afterEdit();
}
function run(cmd,val){
  restoreSelection();
  if(cmd==='indent'){ adjustIndent(28); return; }
  if(cmd==='outdent'){ adjustIndent(-28); return; }
  const listCmd=cmd==='insertUnorderedList'||cmd==='insertOrderedList';
  let pre=null;
  if(listCmd){
    try{
      const sel=getSelection();
      if(sel&&sel.rangeCount){
        const r=sel.getRangeAt(0);
        if(r.collapsed&&pagesEl.contains(r.startContainer)){
          const sc=r.startContainer; const el=sc.nodeType===1?sc:sc.parentElement;
          const block=el&&el.closest?el.closest('.page-body > *'):null;
          const bi=block?blocksAll().indexOf(block):-1;
          if(block&&bi>=0){
            const rr=document.createRange(); rr.setStart(block,0); rr.setEnd(sc,r.startOffset);
            pre={bi,off:rr.toString().length};
          }
        }
      }
    }catch(e){ pre=null; }
  }
  try{ document.execCommand('styleWithCSS',false,false); }catch(e){}
  try{ document.execCommand(cmd,false,val==null?null:val); }catch(e){}
  if(listCmd){
    unwrapNestedLists();
    if(pre){
      const all=blocksAll(); const blk=all[Math.min(pre.bi,all.length-1)];
      if(blk&&!isBreakEl(blk)) setCaret(blk,Math.min(pre.off,charLen(blk)),{noScroll:true});
    }
  }
  afterEdit();
}
function setBlock(tag){
  restoreSelection();
  if(tag==='pre'){ openCodeDialog(null); setTimeout(updateToolbarState,0); return; }
  try{ document.execCommand('styleWithCSS',false,false); document.execCommand('formatBlock',false,'<'+tag+'>'); }catch(e){}
  afterEdit();
}
const CMD_BUTTONS={};
function updateToolbarState(){
  if(!doc) return;
  const inPages=savedRange&&pagesEl.contains(savedRange.startContainer);
  const states={};
  if(inPages){
    for(const c of ['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList','justifyLeft','justifyCenter','justifyRight','justifyFull','superscript','subscript']){
      try{ states[c]=document.queryCommandState(c); }catch(e){ states[c]=false; }
    }
  }
  for(const c in CMD_BUTTONS) CMD_BUTTONS[c].classList.toggle('on',!!states[c]);
  $('undoBtn').disabled=!Hist.canUndo();
  $('redoBtn').disabled=!Hist.canRedo();
  let blockTag='p', font=doc.font, size=doc.fontSize, lh=null;
  const sel=getSelection();
  const collapsed=!sel||!sel.rangeCount||sel.isCollapsed;
  if(inPages){
    const elAt=elementAtRange();
    const block=elAt&&elAt.closest?elAt.closest('.page-body > *'):null;
    if(block){
      const t=block.tagName.toLowerCase();
      blockTag=['h1','h2','h3','h4','blockquote','pre'].includes(t)?t:(t==='p'?'p':'');
    }
    const cs=elAt&&elAt.nodeType===1?getComputedStyle(elAt):null;
    if(cs){
      if(!collapsed){
        font=cleanFamily(cs.fontFamily);
        size=Math.round(parseFloat(cs.fontSize)*0.75*2)/2;
        if(!isFinite(size)||!size) size=doc.fontSize;
      }
      if(block){
        const bcs=getComputedStyle(block);
        const fs=parseFloat(bcs.fontSize), lhv=parseFloat(bcs.lineHeight);
        if(fs&&lhv&&isFinite(lhv/fs)) lh=Math.round(lhv/fs*100)/100;
      }
    }
  }
  $('styleSel').value=blockTag||'p';
  let fname=FONTS.find(f=>f.toLowerCase()===String(font).toLowerCase());
  if(!fname) fname=FONTS.find(f=>String(font).toLowerCase().includes(f.toLowerCase().split(' ')[0]))||doc.font;
  $('fontSel').value=FONTS.includes(fname)?fname:doc.font;
  setSelectNearest($('sizeSel'),size);
  let lsel='';
  if(lh){ const opt=[...$('lineSel').options].find(o=>o.value&&Math.abs(parseFloat(o.value)-lh)<0.06); lsel=opt?opt.value:''; }
  $('lineSel').value=lsel;
}
function setSelectNearest(select,val){
  let best='', diff=Infinity;
  [...select.options].forEach(o=>{ const v=parseFloat(o.value); const d=Math.abs(v-val); if(isFinite(v)&&d<diff){ diff=d; best=o.value; } });
  if(best!=='') select.value=best;
}
function applyFontName(name){
  restoreSelection();
  const sel=getSelection();
  if(!sel||!sel.rangeCount||sel.isCollapsed||!pagesEl.contains(sel.anchorNode)){
    doc.font=name; applyLayout(); schedulePersist();
    toast(name+' is now the page font. Select words to change only those.');
    return;
  }
  try{ document.execCommand('styleWithCSS',false,false); document.execCommand('fontName',false,name); }catch(e){}
  qsa('font[face]',pagesEl).forEach(f=>{
    const sp=document.createElement('span'); sp.style.fontFamily=fontCss(name);
    while(f.firstChild) sp.appendChild(f.firstChild);
    f.replaceWith(sp);
  });
  afterEdit();
}
function applyFontSize(ptVal){
  const pt=parseFloat(ptVal); if(!(pt>0)) return;
  restoreSelection();
  const sel=getSelection();
  if(!sel||!sel.rangeCount||sel.isCollapsed||!pagesEl.contains(sel.anchorNode)){
    doc.fontSize=pt; applyLayout(); schedulePersist();
    toast(pt+' pt is now the default size. Select text to change only that text.');
    return;
  }
  try{ document.execCommand('styleWithCSS',false,false); document.execCommand('fontSize',false,'7'); }catch(e){}
  qsa('font[size="7"]',pagesEl).forEach(f=>{
    const sp=document.createElement('span'); sp.style.fontSize=pt+'pt';
    while(f.firstChild) sp.appendChild(f.firstChild);
    f.replaceWith(sp);
  });
  qsa('span',pagesEl).forEach(sp=>{ if(sp.style&&sp.style.fontSize==='xxx-large') sp.style.fontSize=pt+'pt'; });
  afterEdit();
}
function applyColor(kind,val){
  if(!colorOkay(val)) return;
  if(kind==='color'){ $('colorSwatch').style.background=val; localStorage.setItem('inkline-color',val); }
  else { $('hiSwatch').style.background=val; localStorage.setItem('inkline-hi',val); }
  restoreSelection();
  try{
    document.execCommand('styleWithCSS',false,true);
    document.execCommand(kind==='hi'?'hiliteColor':'foreColor',false,val);
    document.execCommand('styleWithCSS',false,false);
  }catch(e){}
  afterEdit();
}
function selectedTopBlocks(){
  if(!savedRange||!pagesEl.contains(savedRange.startContainer)) return [];
  const sel=getSelection();
  const sc=savedRange.startContainer, ec=(sel&&sel.rangeCount&&pagesEl.contains(sel.focusNode))?sel.focusNode:sc;
  const sEl=sc.nodeType===1?sc:sc.parentElement, eEl=ec.nodeType===1?ec:ec.parentElement;
  const b1=sEl&&sEl.closest?sEl.closest('.page-body > *'):null;
  const b2=eEl&&eEl.closest?eEl.closest('.page-body > *'):null;
  const blocks=blocksAll(); if(!b1) return [];
  let i=blocks.indexOf(b1), j=b2?blocks.indexOf(b2):i; if(j<i) j=i; if(i<0) return [];
  return blocks.slice(i,j+1);
}
function applyLineHeight(v){
  const val=parseFloat(v); if(!(val>0)) return;
  restoreSelection();
  const blocks=selectedTopBlocks();
  if(!blocks.length){
    doc.lineHeight=val; applyLayout(); schedulePersist(); toast('Line spacing set for the document.'); return;
  }
  blocks.forEach(b=>{
    if(['TABLE','FIGURE','HR'].includes(b.tagName)||isBreakEl(b)) return;
    if(isListEl(b)) [...b.children].forEach(li=>li.style.lineHeight=String(val));
    else b.style.lineHeight=String(val);
  });
  afterEdit();
}
function clearFormatting(){
  restoreSelection();
  try{ document.execCommand('styleWithCSS',false,false); }catch(e){}
  const blocks=selectedTopBlocks();
  try{ document.execCommand('removeFormat'); }catch(e){}
  blocks.forEach(b=>{
    if(b.style){ b.removeAttribute('style'); }
    if(b.getAttribute&&(b.getAttribute('align')||'').length) b.removeAttribute('align');
  });
  try{
    if(blocks.some(b=>['H1','H2','H3','H4','BLOCKQUOTE','PRE'].includes(b.tagName))) document.execCommand('formatBlock',false,'<p>');
  }catch(e){}
  afterEdit();
}
function blocksInRange(range){
  return blocksAll().filter(b=>{ try{ return range.intersectsNode(b); }catch(e){ return false; } });
}
function changeCase(type){
  restoreSelection();
  const sel=getSelection();
  if(!sel||!sel.rangeCount||sel.isCollapsed||!pagesEl.contains(sel.anchorNode)){ toast('Select some text first'); return; }
  const range=sel.getRangeAt(0);
  const blocks=blocksInRange(range);
  blocks.forEach(block=>{
    if(block.tagName==='TABLE'){ [...block.querySelectorAll('td,th,p')].forEach(td=>walkCase(td,range,type)); return; }
    if(block.tagName==='FIGURE'){ [...block.querySelectorAll('figcaption')].forEach(fc=>walkCase(fc,range,type)); return; }
    if(isBreakEl(block)) return;
    walkCase(block,range,type);
  });
  afterEdit();
}
function walkCase(block,range,type){
  const w=document.createTreeWalker(block,NodeFilter.SHOW_TEXT); let node; const nodes=[];
  while((node=w.nextNode())) nodes.push(node);
  nodes.forEach(node=>{
    let inRange=false;
    try{ inRange=range.intersectsNode(node); }catch(e){}
    if(!inRange) return;
    const s=node.nodeValue; let a=0,b=s.length;
    if(node===range.startContainer) a=range.startOffset;
    if(node===range.endContainer) b=range.endOffset;
    if(b<=a) return;
    const part=s.slice(a,b); let out;
    if(type==='upper') out=part.toUpperCase();
    else if(type==='lower') out=part.toLowerCase();
    else if(type==='sentence') out=part.toLowerCase().replace(/(^\s*[a-z\u00e0-\u00ff])|([.!?]\s+[a-z\u00e0-\u00ff])/g,m=>m.toUpperCase());
    else out=part.replace(/[A-Za-z\u00c0-\u00ff]+(?:['\u2019][A-Za-z\u00c0-\u00ff]+)*/g,wd=>wd[0].toUpperCase()+wd.slice(1).toLowerCase());
    node.nodeValue=s.slice(0,a)+out+s.slice(b);
  });
}
function selectAllDoc(){
  const blocks=blocksAll(); if(!blocks.length) return;
  const r=document.createRange(); r.setStart(blocks[0],0); r.setEnd(blocks[blocks.length-1],blocks[blocks.length-1].childNodes.length);
  const body=blocks[0].closest('.page-body'); if(body) body.focus({preventScroll:true});
  const sel=getSelection(); sel.removeAllRanges(); sel.addRange(r);
  savedRange=r.cloneRange(); scheduleSelUpdate();
}
function execNative(cmd){
  restoreSelection();
  try{ document.execCommand(cmd); }catch(e){}
  if(cmd==='cut') afterEdit();
}

/* ---------- find & replace ---------- */
let findOpen=false;
const findState={matches:[],idx:0};
const hasHighlight=!!(window.CSS&&CSS.highlights&&window.Highlight);
function findTextNodes(){
  const out=[];
  bodyEls().forEach(body=>{
    const w=document.createTreeWalker(body,NodeFilter.SHOW_TEXT); let n;
    while((n=w.nextNode())) if(n.nodeValue.length) out.push(n);
  });
  return out;
}
function matchRange(m){
  try{ const r=document.createRange(); r.setStart(m.node,m.start); r.setEnd(m.node,m.end); return r; }catch(e){ return null; }
}
function validMatches(){
  findState.matches=findState.matches.filter(m=>m.node.isConnected&&m.end<=m.node.nodeValue.length);
}
function buildFind(reveal){
  const q=$('findInput').value;
  const caseOn=$('caseBtn').classList.contains('on'), whole=$('wordBtn').classList.contains('on');
  const matches=[];
  if(q){
    let pat=q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    if(whole) pat='\\b'+pat+'\\b';
    let re=null; try{ re=new RegExp(pat,caseOn?'g':'gi'); }catch(e){}
    if(re){
      findTextNodes().forEach(node=>{
        re.lastIndex=0; let m, guard=0;
        while((m=re.exec(node.nodeValue))&&guard++<5000){
          matches.push({node,start:m.index,end:m.index+m[0].length});
          if(m[0].length===0) re.lastIndex++;
        }
      });
    }
  }
  findState.matches=matches;
  if(findState.idx>=matches.length) findState.idx=0;
  paintHighlights(reveal);
}
function paintHighlights(scroll){
  validMatches();
  const ms=findState.matches;
  if(!ms.length){
    if(hasHighlight&&CSS.highlights){ try{ CSS.highlights.delete('ink-find'); CSS.highlights.delete('ink-find-cur'); }catch(e){} }
    updateFindCount(); return;
  }
  if(findState.idx>=ms.length) findState.idx=0;
  if(hasHighlight){
    try{
      const all=ms.map(matchRange).filter(Boolean);
      CSS.highlights.set('ink-find',new Highlight(...all));
      const cur=matchRange(ms[findState.idx]);
      if(cur) CSS.highlights.set('ink-find-cur',new Highlight(cur));
    }catch(e){}
    if(scroll) scrollNodeIntoView(ms[findState.idx].node);
  } else if(scroll){
    const r=matchRange(ms[findState.idx]);
    if(r){ const body=ms[findState.idx].node.parentElement.closest('.page-body'); if(body){ body.focus({preventScroll:true}); const sel=getSelection(); sel.removeAllRanges(); sel.addRange(r); scrollRangeIntoView(r); } }
  }
  updateFindCount();
}
function scrollNodeIntoView(node){
  try{
    const stage=$('stage'); const r=document.createRange(); r.selectNodeContents(node);
    const rect=r.getBoundingClientRect(); if(!rect||(!rect.height&&!rect.width)) return;
    const sr=stage.getBoundingClientRect();
    if(rect.top<sr.top+56) stage.scrollTop+=rect.top-sr.top-80;
    else if(rect.bottom>sr.bottom-56) stage.scrollTop+=rect.bottom-sr.bottom+80;
  }catch(e){}
}
function updateFindCount(){
  const q=$('findInput').value;
  const n=findState.matches.length, el=$('findCount');
  if(!q){ el.textContent=''; }
  else if(!n){ el.textContent='No matches'; }
  else { el.textContent=(findState.idx+1)+' of '+n; }
  const dis=!n;
  ['findPrev','findNext','replaceBtn','replaceAllBtn'].forEach(id=>{ $(id).disabled=dis; });
}
function gotoMatch(i,scroll){
  validMatches(); const ms=findState.matches; if(!ms.length){ updateFindCount(); return; }
  const n=ms.length; findState.idx=((i%n)+n)%n;
  paintHighlights(scroll!==false);
}
function openFind(){
  $('findBar').hidden=false; findOpen=true;
  const inp=$('findInput');
  let pre='';
  if(savedRange&&pagesEl.contains(savedRange.startContainer)){
    try{ const t=savedRange.toString().trim(); if(t&&t.length<=80&&!/\n/.test(t)) pre=t; }catch(e){}
  }
  if(pre&&!inp.value) inp.value=pre;
  findState.idx=0;
  buildFind(true);
  inp.focus(); inp.select();
}
function closeFind(silent){
  if($('findBar').hidden&&!findOpen) return;
  $('findBar').hidden=true; findOpen=false; findState.matches=[]; findState.idx=0;
  if(hasHighlight&&CSS.highlights){ try{ CSS.highlights.delete('ink-find'); CSS.highlights.delete('ink-find-cur'); }catch(e){} }
  clearTimeout(findT);
  if(!silent) restoreSelection();
}
function scheduleFindRebuild(){
  clearTimeout(findT);
  findT=setTimeout(()=>{ if(findOpen) buildFind(false); },300);
}
function replaceCurrent(){
  validMatches(); const ms=findState.matches; if(!ms.length) return false;
  const m=ms[findState.idx]; if(!m) return false;
  const rep=$('replaceInput').value;
  try{ m.node.nodeValue=m.node.nodeValue.slice(0,m.start)+rep+m.node.nodeValue.slice(m.end); }catch(e){ return false; }
  afterEdit();
  const q=$('findInput').value;
  if(q){ buildFind(false); validMatches(); if(findState.matches.length){ findState.idx=Math.min(findState.idx,findState.matches.length-1); paintHighlights(true); } }
  return true;
}
function replaceAllMatches(){
  validMatches(); const ms=findState.matches; if(!ms.length){ toast('Nothing to replace'); return; }
  const rep=$('replaceInput').value;
  const byNode=new Map();
  ms.forEach(m=>{ if(!byNode.has(m.node)) byNode.set(m.node,[]); byNode.get(m.node).push(m); });
  let count=0;
  byNode.forEach((list,node)=>{
    list.sort((a,b)=>b.start-a.start);
    let s=node.nodeValue;
    list.forEach(m=>{ s=s.slice(0,m.start)+rep+s.slice(m.end); count++; });
    node.nodeValue=s;
  });
  afterEdit();
  buildFind(false);
  toast('Replaced '+count+' match'+(count===1?'':'es'));
}
/* ---------- block insertion ---------- */
const SPLIT_OK=new Set(['P','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','PRE','DIV']);
function hasFragContent(frag){
  if(!frag) return false;
  return (frag.textContent||'').trim().length>0 || !!(frag.querySelector&&frag.querySelector('img,br,table,figure,hr'));
}
function insertBlocksAtCaret(createNodes,opts){
  opts=opts||{};
  restoreSelection();
  const body=activeBody(); if(!body) return null;
  let range=null;
  if(savedRange&&pagesEl.contains(savedRange.startContainer)){
    const sc=savedRange.startContainer; const el=sc.nodeType===1?sc:sc.parentElement;
    const b=el&&el.closest?el.closest('.page-body'):null;
    if(b===body) range=savedRange.cloneRange();
  }
  let block=null, blockEmpty=false, splittableBlock=false, tailFrag=null;
  if(range){
    const el=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement;
    const cand=el&&el.closest?el.closest('.page-body > *'):null;
    if(cand&&pagesEl.contains(cand)&&cand.closest('.page-body')===body){ block=cand; }
    if(block){
      if(isBreakEl(block)) block=null;
      else if(SPLIT_OK.has(block.tagName)){
        splittableBlock=true;
        blockEmpty=isEmptyBlock(block);
        try{
          if(!range.collapsed) range.deleteContents();
          const tr=document.createRange(); tr.setStart(range.startContainer,range.startOffset); tr.setEnd(block,block.childNodes.length);
          tailFrag=tr.extractContents();
          if(!hasFragContent(tailFrag)) tailFrag=null;
        }catch(e){ tailFrag=null; }
      }
    }
  }
  const nodes=createNodes();
  if(!nodes||!nodes.length) return null;
  let trailing=null;
  if(block&&!blockEmpty){
    let anchor=block;
    nodes.forEach(n=>{ anchor.after(n); anchor=n; });
    if(tailFrag){
      const rest=block.cloneNode(false); rest.removeAttribute('id'); rest.removeAttribute('data-cont'); rest.appendChild(tailFrag);
      anchor.after(rest); trailing=rest;
    } else if(opts.paragraphAfter!==false){
      const p=document.createElement('p'); p.innerHTML='<br>'; anchor.after(p); trailing=p;
    }
  } else if(block&&blockEmpty&&splittableBlock){
    const parent=block.parentNode, next=block.nextSibling;
    nodes.forEach(n=>parent.insertBefore(n,next));
    block.remove();
    if(opts.paragraphAfter!==false){ const p=document.createElement('p'); p.innerHTML='<br>'; parent.insertBefore(p,next); trailing=p; }
  } else {
    const last=body.lastElementChild;
    const usePh=last&&isEmptyBlock(last)?last:null;
    if(usePh){
      nodes.forEach(n=>usePh.before(n));
      const p=document.createElement('p'); p.innerHTML='<br>'; usePh.after(p); trailing=p; usePh.remove();
    } else {
      nodes.forEach(n=>body.appendChild(n));
      if(opts.paragraphAfter!==false){ const p=document.createElement('p'); p.innerHTML='<br>'; body.appendChild(p); trailing=p; }
    }
  }
  afterEdit();
  let target=null;
  if(opts.focusSelector&&nodes[0]){
    target=nodes[0].matches&&nodes[0].matches(opts.focusSelector)?nodes[0]:nodes[0].querySelector(opts.focusSelector);
  }
  if(target) setCaret(target,0);
  else if(trailing) setCaret(trailing,0);
  else setCaret(nodes[0],0);
  return nodes[0];
}
function insertHr(){
  insertBlocksAtCaret(()=>[document.createElement('hr')],{paragraphAfter:true});
}
function insertDate(){
  restoreSelection();
  const txt=new Date().toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'});
  try{ document.execCommand('insertText',false,txt); }catch(e){}
  afterEdit();
}
function insertPageBreak(){
  restoreSelection();
  const body=activeBody(); if(!body) return;
  let range=null;
  if(savedRange&&pagesEl.contains(savedRange.startContainer)){
    const sc=savedRange.startContainer; const el0=sc.nodeType===1?sc:sc.parentElement;
    const b=el0&&el0.closest?el0.closest('.page-body'):null;
    if(b===body) range=savedRange.cloneRange();
  }
  const brk=document.createElement('div'); brk.className='page-break'; brk.contentEditable='false'; brk.innerHTML='<span>Page break</span>';
  const mkP=()=>{ const p=document.createElement('p'); p.innerHTML='<br>'; return p; };
  let next=null;
  if(range){
    const el=range.startContainer.nodeType===1?range.startContainer:range.startContainer.parentElement;
    const block=el&&el.closest?el.closest('.page-body > *'):null;
    const inBody=el&&el.classList&&el.classList.contains('page-body');
    if(block&&pagesEl.contains(block)&&block.closest('.page-body')===body&&!isBreakEl(block)){
      if(SPLIT_OK.has(block.tagName)){
        try{
          if(!range.collapsed) range.deleteContents();
          const tr=document.createRange(); tr.setStart(range.startContainer,range.startOffset); tr.setEnd(block,block.childNodes.length);
          const tail=tr.extractContents();
          const rest=block.cloneNode(false); rest.removeAttribute('id'); rest.removeAttribute('data-cont');
          if(hasFragContent(tail)) rest.appendChild(tail); else rest.innerHTML='<br>';
          block.after(brk,rest); next=rest;
        }catch(e){ next=null; }
      }
      if(!next){ next=mkP(); block.after(brk,next); }
    } else if(inBody || (block&&isBreakEl(block))){
      let ref=null;
      if(inBody) ref=body.childNodes[range.startOffset]||null;
      else ref=block.nextSibling;
      next=mkP();
      if(ref===block) ref=brk.nextSibling;
      body.insertBefore(brk,ref); body.insertBefore(next,ref);
    }
  }
  if(!next){ next=mkP(); body.appendChild(brk); body.appendChild(next); }
  setCaret(next,0);
  afterEdit();
  syncBars();
}
function insertToc(){
  const hs=blocksAll().filter(b=>/^H[2-4]$/.test(b.tagName)&&!b.classList.contains('toc-title')&&textOf(b).trim());
  if(!hs.length){ toast('Add Heading 1, 2 or 3 first, then insert a table of contents'); return; }
  const firstBody=bodyEls()[0]; if(!firstBody) return;
  qsa('.toc-title, .toc-entry',pagesEl).forEach(n=>n.remove());
  hs.forEach((h,i)=>{ if(!h.id||!/^ink-sec-/.test(h.id)) h.id='ink-sec-'+i+'-'+Math.random().toString(36).slice(2,6); });
  const frag=document.createDocumentFragment();
  const title=document.createElement('h2'); title.className='toc-title'; title.textContent='Contents'; frag.appendChild(title);
  hs.forEach(h=>{
    const p=document.createElement('p'); p.className='toc-entry toc-'+h.tagName[1];
    const a=document.createElement('a'); a.href='#'+h.id; a.textContent=textOf(h).trim();
    p.appendChild(a); frag.appendChild(p);
  });
  const first=firstBody.firstElementChild;
  firstBody.insertBefore(frag,first);
  afterEdit();
  toast('Table of contents added at the top');
}

/* ---------- tables ---------- */
function mkCell(tag){ const c=document.createElement(tag||'td'); c.innerHTML='<br>'; return c; }
function doInsertTable(rows,cols,header){
  insertBlocksAtCaret(()=>{
    const tbl=document.createElement('table');
    for(let r=0;r<rows;r++){
      const tr=document.createElement('tr');
      for(let c=0;c<cols;c++){ tr.appendChild(mkCell(r===0&&header?'th':'td')); }
      tbl.appendChild(tr);
    }
    return [tbl];
  },{focusSelector:'td,th'});
}
function cellFromSelection(){
  const sel=getSelection();
  let node=(sel&&sel.rangeCount&&pagesEl.contains(sel.anchorNode))?sel.anchorNode:(savedRange&&pagesEl.contains(savedRange.startContainer)?savedRange.startContainer:null);
  if(!node) return null;
  const el=node.nodeType===1?node:node.parentElement;
  const cell=el&&el.closest?el.closest('td,th'):null;
  return cell&&pagesEl.contains(cell)?cell:null;
}
function tableOp(op){
  const cell=cellFromSelection(); if(!cell) return;
  const table=cell.closest('table'); if(!table) return;
  const tr=cell.parentElement; const rows=[...table.rows];
  let focusCell=null;
  if(op==='rowBelow'||op==='rowAbove'){
    const isHeaderRow=tr===rows[0]&&[...tr.children].every(c=>c.tagName==='TH');
    const newTr=document.createElement('tr');
    const count=[...tr.children].reduce((a,c)=>a+(parseInt(c.getAttribute('colspan'),10)||1),0)||tr.children.length;
    for(let i=0;i<count;i++){ const c=mkCell(op==='rowAbove'&&isHeaderRow?'th':'td'); newTr.appendChild(c); if(i===0) focusCell=c; }
    if(op==='rowBelow') tr.after(newTr); else tr.before(newTr);
  } else if(op==='colRight'||op==='colLeft'){
    const idx=cell.cellIndex;
    rows.forEach(row=>{
      const ref=row.cells[idx]; if(!ref) return;
      const c=mkCell(ref.tagName==='TH'?'th':'td');
      if(op==='colRight') ref.after(c); else ref.before(c);
      if(row===tr) focusCell=c;
    });
  } else if(op==='delRow'){
    if(rows.length<=1){ table.remove(); afterEdit(); syncBars(); return; }
    const other=tr.nextElementSibling||tr.previousElementSibling;
    tr.remove(); focusCell=other&&other.cells[0]?other.cells[0]:null;
  } else if(op==='delCol'){
    if(rows[0]&&rows[0].cells.length<=1){ table.remove(); afterEdit(); syncBars(); return; }
    const idx=cell.cellIndex;
    rows.forEach(row=>{ if(row.cells[idx]) row.cells[idx].remove(); });
    const r2=table.rows[Math.min(tr.rowIndex,table.rows.length-1)];
    focusCell=r2&&r2.cells.length?r2.cells[Math.min(idx,r2.cells.length-1)]:null;
  } else if(op==='header'){
    const first=rows[0]; if(!first) return;
    const currentlyTh=[...first.children].every(c=>c.tagName==='TH');
    [...first.children].forEach(c=>{
      const nt=document.createElement(currentlyTh?'td':'th');
      [...c.childNodes].forEach(k=>nt.appendChild(k));
      if(c.colSpan>1) nt.colSpan=c.colSpan; if(c.rowSpan>1) nt.rowSpan=c.rowSpan;
      if(c.style&&c.style.cssText) nt.style.cssText=c.style.cssText;
      c.replaceWith(nt);
    });
    focusCell=first.cells[0];
  } else if(op==='delTable'){
    table.remove(); afterEdit(); syncBars(); return;
  }
  afterEdit();
  if(focusCell) setCaret(focusCell,0);
  syncBars();
}
function moveCell(cell,dir){
  const table=cell.closest('table'); if(!table) return;
  const cells=[...table.querySelectorAll('td,th')];
  let i=cells.indexOf(cell); if(i<0) return;
  if(dir>0){
    if(i===cells.length-1){
      const tr=cell.parentElement; const count=tr.children.length||1;
      const newTr=document.createElement('tr');
      for(let k=0;k<count;k++) newTr.appendChild(mkCell('td'));
      tr.parentNode.appendChild(newTr);
      afterEdit();
      const next=cells[i+1]||newTr.cells[0];
      if(next) setCaret(next,0);
      return;
    }
    setCaret(cells[i+1],0);
  } else if(i>0){ setCaret(cells[i-1],charLen(cells[i-1])); }
}

/* ---------- images ---------- */
function processImageFile(file){
  return new Promise((resolve,reject)=>{
    if(!file||!/^image\//.test(file.type||'')){ reject(new Error('not an image')); return; }
    const r=new FileReader();
    r.onload=()=>{
      const raw=r.result;
      if(file.type==='image/svg+xml'||file.type==='image/gif'){ resolve({src:raw}); return; }
      const im=new Image();
      im.onload=()=>{
        let w=im.naturalWidth||800, h=im.naturalHeight||600;
        const max=1600;
        if(Math.max(w,h)>max){ const k=max/Math.max(w,h); w=Math.round(w*k); h=Math.round(h*k); }
        try{
          const cv=document.createElement('canvas'); cv.width=w; cv.height=h;
          cv.getContext('2d').drawImage(im,0,0,w,h);
          const png=file.type==='image/png';
          const out=png?cv.toDataURL('image/png'):cv.toDataURL('image/jpeg',0.86);
          resolve({src:out.length<String(raw).length?out:raw});
        }catch(e){ resolve({src:raw}); }
      };
      im.onerror=()=>resolve({src:raw});
      im.src=raw;
    };
    r.onerror=()=>reject(new Error('read failed'));
    r.readAsDataURL(file);
  });
}
function insertImageSrc(src,alt){
  insertBlocksAtCaret(()=>{
    const fig=document.createElement('figure'); fig.className='img-fig'; fig.dataset.align='center';
    const img=document.createElement('img'); img.src=src; img.alt=alt||''; img.style.width='55%';
    fig.appendChild(img);
    return [fig];
  },{paragraphAfter:true});
}
function handleImageFile(file){
  processImageFile(file).then(o=>{ insertImageSrc(o.src,file.name&&file.name.replace(/\.[^.]+$/,'')); toast('Image inserted'); })
    .catch(()=>toast('Could not read that image. Try PNG or JPEG.'));
}
function syncImgBarState(){
  const bar=$('imgBar'); if(!selectedImg||!selectedImg.isConnected){ bar.hidden=true; return; }
  bar.hidden=false;
  const fig=selectedImg.closest('figure');
  const w=selectedImg.style.width||'';
  const align=(fig&&fig.dataset.align)||'center';
  qsa('#imgBar [data-img]').forEach(b=>{
    const k=b.dataset.img; let on=false;
    if(k==='small') on=w==='30%'; else if(k==='medium') on=w==='55%'; else if(k==='large') on=w==='80%'; else if(k==='full') on=w==='100%';
    else if(['left','center','right'].includes(k)) on=align===k;
    else if(k==='caption') on=!!(fig&&fig.querySelector('figcaption'));
    b.classList.toggle('on',on);
  });
}
function imageOp(op){
  const img=selectedImg; if(!img||!img.isConnected){ syncImgBarState(); return; }
  const fig=img.closest('figure');
  if(['small','medium','large','full'].includes(op)){
    img.style.width={small:'30%',medium:'55%',large:'80%',full:'100%'}[op];
    afterEdit(); syncImgBarState(); return;
  }
  if(['left','center','right'].includes(op)){
    if(fig){ fig.dataset.align=op; } else { img.style.display='block'; img.style.margin=op==='left'?'0 auto 0 0':op==='right'?'0 0 0 auto':'0 auto'; }
    afterEdit(); syncImgBarState(); return;
  }
  if(op==='delete'){
    const target=fig||img; target.remove(); selectedImg=null;
    afterEdit(); syncImgBarState(); toast('Image deleted'); return;
  }
  if(op==='alt'){
    openPromptModal({title:'Alt text',label:'Describe the image for screen readers and when it cannot load',value:img.getAttribute('alt')||'',okText:'Save',onOk(v){ img.setAttribute('alt',v.trim()); afterEdit(); syncImgBarState(); }});
    return;
  }
  if(op==='caption'){
    const cap=fig?fig.querySelector('figcaption'):null;
    openPromptModal({title:'Image caption',label:'Caption shown under the image. Leave empty to remove it.',value:cap?cap.textContent:'',okText:'Save',onOk(v){
      v=v.trim();
      if(!fig){ if(v){} return; }
      if(!v){ if(cap) cap.remove(); }
      else if(cap){ cap.textContent=v; }
      else { const c=document.createElement('figcaption'); c.textContent=v; fig.appendChild(c); }
      afterEdit(); syncImgBarState();
    }});
  }
}

/* ---------- paste sanitation ---------- */
const ALLOWED_PASTE=new Set(['P','BR','H1','H2','H3','H4','H5','H6','UL','OL','LI','BLOCKQUOTE','PRE','CODE','B','STRONG','I','EM','U','S','STRIKE','DEL','SUB','SUP','A','SPAN','FONT','TABLE','THEAD','TBODY','TFOOT','TR','TD','TH','IMG','HR','FIGURE','FIGCAPTION','MARK','DIV']);
const STYLE_PROPS=['color','background-color','font-family','font-size','font-weight','font-style','text-decoration','text-align','line-height','vertical-align'];
function sanitizeHtml(html){
  const tpl=document.createElement('template'); tpl.innerHTML=String(html||'');
  const out=document.createElement('div');
  const clean=(node,parentTag)=>{
    if(node.nodeType===3) return document.createTextNode(node.nodeValue);
    if(node.nodeType!==1) return null;
    const tag=node.tagName;
    if(['SCRIPT','STYLE','META','LINK','IFRAME','OBJECT','EMBED','SVG','MATH','VIDEO','AUDIO','NOSCRIPT','TEMPLATE','FORM','INPUT','BUTTON','SELECT','TEXTAREA','CANVAS','BASE','TITLE'].includes(tag)) return null;
    const kids=[];
    node.childNodes.forEach(c=>{ const k=clean(c,tag); if(k) kids.push(k); });
    const frag=document.createDocumentFragment();
    if(tag==='DIV'){
      const hasBlocks=kids.some(k=>(k.nodeType===1&&BLOCK_TAGS.has(k.tagName))||(k.nodeType===11&&[...k.children].some(ch=>BLOCK_TAGS.has(ch.tagName))));
      if(hasBlocks||parentTag==='ROOT'){ kids.forEach(k=>frag.appendChild(k)); return frag; }
      const p=document.createElement('p');
      if(node.getAttribute('style')){
        const keep=[]; ['text-align','line-height'].forEach(pr=>{ const v=node.style.getPropertyValue(pr); if(v&&!/url\s*\(|expression/i.test(v)) keep.push(pr+': '+v); });
        if(keep.length) p.setAttribute('style',keep.join('; '));
      }
      kids.forEach(k=>p.appendChild(k)); return p;
    }
    if(!ALLOWED_PASTE.has(tag)){ kids.forEach(k=>frag.appendChild(k)); return frag; }
    const el=document.createElement(tag.toLowerCase());
    if(tag==='A'){
      let href=(node.getAttribute('href')||'').trim();
      if(href&&!/^(https?:|mailto:|tel:|#)/i.test(href)){
        if(/^[^:\s]+@[^:\s]+$/.test(href)) href='mailto:'+href;
        else if(!/^javascript:/i.test(href)) href='https://'+href.replace(/^\/+/,'');
      }
      if(href&&/^(https?:|mailto:|tel:|#)/i.test(href)) el.setAttribute('href',href);
    }
    if(tag==='IMG'){
      const src=node.getAttribute('src')||'';
      if(/^(data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,|https?:)/i.test(src)){ el.setAttribute('src',src); el.setAttribute('alt',node.getAttribute('alt')||''); }
      else return frag;
    }
    if(tag==='TD'||tag==='TH'){ ['colspan','rowspan'].forEach(a=>{ const v=parseInt(node.getAttribute(a),10); if(v>1&&v<=50) el.setAttribute(a,String(v)); }); }
    if(tag==='OL'){ const st=parseInt(node.getAttribute('start'),10); if(st>1&&st<100000) el.setAttribute('start',String(st)); }
    if(tag==='FONT'){
      const face=node.getAttribute('face'); if(face) el.setAttribute('face',String(face).slice(0,80));
      const col=node.getAttribute('color'); if(col&&colorOkay(col)) el.setAttribute('color',col);
      const sz=node.getAttribute('size'); if(sz&&/^[1-7]$/.test(sz)) el.setAttribute('size',sz);
    }
    if(node.getAttribute&&node.getAttribute('style')&&node.style){
      const keep=[];
      STYLE_PROPS.forEach(pr=>{ const v=node.style.getPropertyValue(pr); if(v&&!/url\s*\(|expression/i.test(v)) keep.push(pr+': '+v); });
      if(keep.length) el.setAttribute('style',keep.join('; '));
    }
    kids.forEach(k=>el.appendChild(k));
    return el;
  };
  [...tpl.content.childNodes].forEach(c=>{ const k=clean(c,'ROOT'); if(k) out.appendChild(k); });
  return out.innerHTML;
}
function textToInsertHtml(text){
  const t=String(text||'').replace(/\r\n?/g,'\n');
  if(!t) return '';
  if(!/\n\s*\n/.test(t)) return esc(t).replace(/\n/g,'<br>');
  return t.split(/\n{2,}/).map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join('');
}
function insertHtmlAtCaret(html){
  if(!html) return;
  restoreSelection();
  try{ document.execCommand('styleWithCSS',false,false); document.execCommand('insertHTML',false,html); }catch(e){}
  afterEdit();
}
pagesEl.addEventListener('paste',e=>{
  const cd=e.clipboardData; if(!cd) return;
  const items=[...(cd.items||[])];
  const imgItem=items.find(it=>it.kind==='file'&&/^image\//.test(it.type||''));
  const imgFile=imgItem?imgItem.getAsFile():([...(cd.files||[])].find(f=>/^image\//.test(f.type||'')));
  if(imgFile){ e.preventDefault(); handleImageFile(imgFile); return; }
  const html=cd.getData('text/html'); const text=cd.getData('text/plain');
  if(!html&&!text) return;
  e.preventDefault();
  let insert='';
  if(html){ const clean=sanitizeHtml(html); insert=clean.trim()?clean:textToInsertHtml(text); }
  else insert=textToInsertHtml(text);
  insertHtmlAtCaret(insert);
});
pagesEl.addEventListener('dragover',e=>{ if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
pagesEl.addEventListener('drop',e=>{
  const files=[...(e.dataTransfer&&e.dataTransfer.files||[])]; if(!files.length) return;
  const img=files.find(f=>/^image\//.test(f.type||''));
  if(img){ e.preventDefault(); handleImageFile(img); }
});

/* ---------- code blocks: highlight, edit, copy ---------- */
const JS_KW=new Set('async await break case catch class const continue default delete do else export extends false finally for from function get if import in instanceof let new null of return set static super switch this throw true try typeof undefined var void while yield'.split(' '));
const PY_KW=new Set('and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield'.split(' '));
const SQL_KW=new Set('SELECT FROM WHERE INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER DROP JOIN LEFT RIGHT INNER OUTER ON AND OR NOT NULL IS IN AS ORDER BY GROUP HAVING LIMIT OFFSET PRIMARY KEY FOREIGN REFERENCES DISTINCT UNION ALL CASE WHEN THEN ELSE END LIKE BETWEEN DEFAULT INDEX VIEW'.split(' '));
const BASH_KW=new Set('if then else elif fi for while do done case esac in function return echo export sudo cd printenv'.split(' '));
function codeLangName(id){ const l=CODE_LANGS.find(x=>x.id===id); return l?l.name:'Plain text'; }
function guessLang(code){
  if(/^\s*<!doctype html|<html[\s>]|<body[\s>]|<div[\s>]/i.test(code)) return 'html';
  if(/^\s*[{[][\s\S]*"[\w$-]+"\s*:/.test(code)) return 'json';
  if(/(^|\n)\s*(function|const|let|var|class|import|export)\b/.test(code)) return 'js';
  if(/(^|\n)\s*(def|from|import)\s+\w+|print\(/.test(code)) return 'python';
  if(/[.#]?[\w-]+[^\n{}]*\{[^}]*:[^}]*\}/.test(code)) return 'css';
  if(/(^|\n)\s*(SELECT|INSERT|UPDATE|DELETE|CREATE)\b/i.test(code)) return 'sql';
  if(/(^|\n)\s*(#!|sudo|apt|npm|yarn|pnpm|echo|cd)\b/.test(code)) return 'bash';
  return 'plain';
}
function paintCode(code,re,classify){
  let out='', last=0, m, guard=0; re.lastIndex=0;
  while((m=re.exec(code))&&guard++<6000){
    if(!m[0].length){ re.lastIndex++; continue; }
    if(m.index>last) out+=esc(code.slice(last,m.index));
    const cls=classify(m[0]);
    out+=cls?'<span class="'+cls+'">'+esc(m[0])+'</span>':esc(m[0]);
    last=m.index+m[0].length;
  }
  if(last<code.length) out+=esc(code.slice(last));
  return out;
}
function highlightCode(code,lang){
  code=String(code||'');
  if(!code) return '';
  if(lang==='js'){
    const re=/(\/\*[\s\S]*?\*\/|\/\/[^\n]*|`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b(?:async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|false|finally|for|from|function|get|if|import|in|instanceof|let|new|null|of|return|set|static|super|switch|this|throw|true|try|typeof|undefined|var|void|while|yield)\b|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*(?=\s*\())/g;
    return paintCode(code,re,t=>/^(\/\*|\/\/)/.test(t)?'tk-c':/^[`"']/.test(t)?'tk-s':/^\d/.test(t)?'tk-n':JS_KW.has(t)?'tk-k':'tk-f');
  }
  if(lang==='json'){
    const re=/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:true|false|null)\b|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)/g;
    return paintCode(code,re,t=>/^["']/.test(t)?'tk-s':/^(true|false|null)$/.test(t)?'tk-k':'tk-n');
  }
  if(lang==='html'){
    const re=/(<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/?[A-Za-z][\w:-]*|\/?>|"[^"]*"|'[^']*'|[A-Za-z-]+(?==))/g;
    return paintCode(code,re,t=>/^<!--/.test(t)?'tk-c':/^<!/.test(t)?'tk-k':/^</.test(t)?'tk-t':/^["']/.test(t)?'tk-s':/^(>|\/>)$/.test(t)?'tk-p':'tk-a');
  }
  if(lang==='css'){
    const re=/(\/\*[\s\S]*?\*\/|"[^"]*"|'[^']*'|@[\w-]+|#[0-9a-fA-F]{3,8}\b|-?\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|vmin|s|ms|deg|fr)?\b|[-A-Za-z]+(?=\s*:)|[{}:;])/g;
    return paintCode(code,re,t=>t.startsWith('/*')?'tk-c':/^["']/.test(t)?'tk-s':t.startsWith('@')?'tk-k':t.startsWith('#')?'tk-n':/^[{}:;]$/.test(t)?'tk-p':/^-?\d/.test(t)?'tk-n':'tk-v');
  }
  if(lang==='python'){
    const re=/(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b\d+(?:\.\d+)?\b|\b(?:and|as|assert|async|await|break|class|continue|def|del|elif|else|except|False|finally|for|from|global|if|import|in|is|lambda|None|nonlocal|not|or|pass|raise|return|True|try|while|with|yield)\b|@[\w.]+|[A-Za-z_]\w*(?=\s*\())/g;
    return paintCode(code,re,t=>t.startsWith('#')?'tk-c':/^["']/.test(t)?'tk-s':/^@/.test(t)?'tk-f':PY_KW.has(t)?'tk-k':/^\d/.test(t)?'tk-n':'tk-f');
  }
  if(lang==='sql'){
    const re=/(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"[^"]*"|\b\d+(?:\.\d+)?\b|\b(?:SELECT|FROM|WHERE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|ALTER|DROP|JOIN|LEFT|RIGHT|INNER|OUTER|ON|AND|OR|NOT|NULL|IS|IN|AS|ORDER|BY|GROUP|HAVING|LIMIT|OFFSET|PRIMARY|KEY|FOREIGN|REFERENCES|DISTINCT|UNION|ALL|CASE|WHEN|THEN|ELSE|END|LIKE|BETWEEN|DEFAULT|INDEX|VIEW)\b)/gi;
    return paintCode(code,re,t=>/^(--|\/\*)/.test(t)?'tk-c':/^['"]/.test(t)?'tk-s':/^\d/.test(t)?'tk-n':SQL_KW.has(t.toUpperCase())?'tk-k':'tk-f');
  }
  if(lang==='bash'){
    const re=/(#[^\n]*|"(?:\\.|[^"\\])*"|'[^']*'|\$\{?[\w@#?]+\}?|\b(?:if|then|else|elif|fi|for|while|do|done|case|esac|in|function|return|echo|export|sudo|cd|printenv)\b)/g;
    return paintCode(code,re,t=>t.startsWith('#')?'tk-c':/^["']/.test(t)?'tk-s':t.startsWith('$')?'tk-v':BASH_KW.has(t)?'tk-k':'tk-f');
  }
  if(lang==='md'){
    const re=/(^#{1,6} [^\n]+|```[\s\S]*?```|`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\n]+\)|^[-*+] |^> )/gm;
    return paintCode(code,re,t=>t.startsWith('#')?'tk-k':t.startsWith('`')?'tk-s':t.startsWith('**')?'tk-f':t.startsWith('[')?'tk-v':'tk-p');
  }
  return esc(code);
}
function renderCodePre(pre,code,lang){
  lang=lang&&CODE_LANGS.some(l=>l.id===lang)?lang:'plain';
  pre.className='code-block';
  pre.dataset.code='1'; pre.dataset.lang=lang; pre.dataset.langName=codeLangName(lang);
  if(pre.dataset.wrap==null) pre.dataset.wrap='1';
  pre.contentEditable='false'; pre.tabIndex=0; pre.setAttribute('spellcheck','false');
  pre.setAttribute('role','group'); pre.setAttribute('aria-label',codeLangName(lang)+' code block. Press Enter to edit.');
  pre.innerHTML='<code>'+highlightCode(code,lang)+'</code>';
}
function decorateCodeBlocks(root){
  qsa('pre',root||pagesEl).forEach(pre=>{
    if(!pre.closest('.page-body')) return;
    if(pre.dataset.code==='1') return;
    const code=pre.textContent||'';
    const lang=pre.dataset.lang||guessLang(code);
    renderCodePre(pre,code,lang);
  });
}
function syncCodeBarState(){
  const pre=selectedCode&&selectedCode.isConnected?selectedCode:null;
  if(!pre){
    qsa('.page-body pre.code-block.sel',pagesEl).forEach(p=>p.classList.remove('sel'));
    $('codeBar').hidden=true; document.body.classList.remove('code-selected'); return;
  }
  $('codeBar').hidden=false; document.body.classList.add('code-selected');
  qsa('.page-body pre.code-block.sel',pagesEl).forEach(p=>{ if(p!==pre) p.classList.remove('sel'); });
  pre.classList.add('sel');
  const sel=$('codeLangSel'); const lang=pre.dataset.lang||'plain';
  if(sel&&sel.value!==lang) sel.value=lang;
  const wrap=pre.dataset.wrap!=='0';
  const wb=$('codeWrapBtn'); if(wb){ wb.classList.toggle('on',wrap); wb.setAttribute('aria-pressed',wrap?'true':'false'); }
}
function selectCode(pre){
  if(selectedCode&&selectedCode!==pre) selectedCode.classList.remove('sel');
  if(selectedImg){ selectedImg=null; syncImgBarState(); }
  selectedCode=pre||null;
  if(selectedCode) selectedCode.classList.add('sel');
  syncBars();
}
function clearCodeSelection(){
  if(!selectedCode) return;
  try{ selectedCode.classList.remove('sel'); }catch(e){}
  selectedCode=null;
}
function codeGutterText(n){ let s=''; for(let i=1;i<=n;i++) s+=i+(i<n?'\n':''); return s; }
function indentCode(ta,outdent){
  const val=ta.value, s=ta.selectionStart, e=ta.selectionEnd;
  if(s===e){
    if(!outdent){ ta.setRangeText('  ',s,e,'end'); return; }
    const ls=val.lastIndexOf('\n',s-1)+1;
    const before=val.slice(ls,s);
    if(before.endsWith('  ')) ta.setRangeText('',s-2,s,'end');
    else if(before.endsWith('\t')||before.endsWith(' ')) ta.setRangeText('',s-1,s,'end');
    return;
  }
  const a=val.lastIndexOf('\n',s-1)+1;
  let b=val.indexOf('\n',e); if(b<0) b=val.length;
  const lines=val.slice(a,b).split('\n');
  const next=outdent?lines.map(l=>l.replace(/^ {1,2}|^\t/,'')):lines.map(l=>'  '+l);
  const out=next.join('\n');
  ta.setRangeText(out,a,b,'select');
  ta.selectionStart=a; ta.selectionEnd=a+out.length;
}
function codeEditorKey(e,ta,saveFn){
  if(e.key==='Tab'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    e.preventDefault(); indentCode(ta,e.shiftKey);
    ta.dispatchEvent(new Event('input',{bubbles:true})); return;
  }
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); saveFn(); return; }
  if(e.key==='Enter'&&!e.shiftKey&&!e.altKey){
    e.preventDefault();
    const v=ta.value, s=ta.selectionStart, eEnd=ta.selectionEnd;
    const ls=v.lastIndexOf('\n',s-1)+1;
    const line=v.slice(ls,s);
    let ind=(line.match(/^[ \t]*/)||[''])[0];
    const trimmed=line.trimEnd();
    if(/[{[(]$/.test(trimmed)||/:$/.test(trimmed)) ind+='  ';
    ta.setRangeText('\n'+ind,s,eEnd,'end');
    ta.dispatchEvent(new Event('input',{bubbles:true}));
  }
}
function openCodeDialog(pre){
  const existing=!!(pre&&pre.isConnected);
  const oldCode=existing?(pre.textContent||''):'';
  let lang=existing?(pre.dataset.lang||'plain'):'plain';
  const wrapOn=existing?(pre.dataset.wrap!=='0'):true;
  openModal({title:existing?'Edit code block':'Insert code block',wide:true,focus:'.code-ta',
    sub:'Write or paste code. Tab indents, Enter keeps the indent, Ctrl+Enter saves.',
    body:'<div class="code-modal"><div class="code-toolbar"><label>Language <select id="codeLang" aria-label="Language">'+CODE_LANGS.map(l=>'<option value="'+l.id+'"'+(l.id===lang?' selected':'')+'>'+esc(l.name)+'</option>').join('')+'</select></label><button type="button" class="code-tog" id="codeWrapBtn2">Wrap lines</button><span class="code-hint" id="codeCount"></span></div><div class="code-editor"><pre class="code-gutter" id="codeGutter" aria-hidden="true">1</pre><textarea id="codeInput" class="code-ta" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" wrap="off" aria-label="Code" placeholder="Paste or type code here…"></textarea></div><div class="row end"><button class="btn" type="button" data-modal-close>Cancel</button><button class="btn primary" type="button" id="codeOk">'+(existing?'Save code':'Insert code')+'</button></div></div>',
    mount(root){
      const ta=root.querySelector('#codeInput'), gut=root.querySelector('#codeGutter');
      const wrapBtn=root.querySelector('#codeWrapBtn2'), count=root.querySelector('#codeCount');
      let wrap=wrapOn;
      ta.value=oldCode;
      const sync=()=>{
        const lines=ta.value.split('\n').length;
        gut.textContent=codeGutterText(lines);
        gut.scrollTop=ta.scrollTop;
        count.textContent=lines+' line'+(lines===1?'':'s')+' · '+ta.value.length+' chars';
      };
      const applyWrap=()=>{ ta.wrap=wrap?'soft':'off'; ta.classList.toggle('wrap',wrap); wrapBtn.classList.toggle('on',wrap); wrapBtn.setAttribute('aria-pressed',wrap?'true':'false'); wrapBtn.textContent=wrap?'Wrap on':'Wrap off'; };
      const save=()=>{
        const code=ta.value.replace(/\r\n?/g,'\n');
        if(!code.trim()){ toast('Type or paste some code first'); ta.focus(); return; }
        const langNow=root.querySelector('#codeLang').value||'plain';
        if(existing){
          pre.dataset.lang=langNow; pre.dataset.wrap=wrap?'1':'0';
          renderCodePre(pre,code,langNow); selectedCode=pre;
          closeModal(); afterEdit(); syncBars(); toast('Code block updated');
        } else {
          closeModal(); restoreSelection();
          const np=document.createElement('pre');
          np.dataset.lang=langNow; np.dataset.wrap=wrap?'1':'0';
          renderCodePre(np,code,langNow);
          insertBlocksAtCaret(()=>[np],{paragraphAfter:true});
          selectedCode=np; syncBars(); toast('Code block added');
        }
      };
      ta.addEventListener('input',sync);
      ta.addEventListener('scroll',()=>{ gut.scrollTop=ta.scrollTop; });
      ta.addEventListener('keydown',e=>codeEditorKey(e,ta,save));
      wrapBtn.addEventListener('click',()=>{ wrap=!wrap; applyWrap(); ta.focus(); });
      root.querySelector('#codeOk').addEventListener('click',save);
      sync(); applyWrap();
      setTimeout(()=>{ try{ ta.focus(); const len=ta.value.length; ta.setSelectionRange(len,len); ta.scrollTop=ta.scrollHeight; gut.scrollTop=ta.scrollTop; }catch(e){} },40);
    }});
}

/* ---------- keyboard helpers inside the page ---------- */
function handleBackspaceMerge(e){
  const sel=getSelection(); if(!sel||!sel.rangeCount||!sel.isCollapsed) return;
  const r=sel.getRangeAt(0);
  const el=r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement;
  const block=el&&el.closest?el.closest('.page-body > *'):null;
  if(!block||isBreakEl(block)) return;
  const body=block.closest('.page-body'); if(!body||block!==body.firstElementChild) return;
  try{ const pre=document.createRange(); pre.setStart(block,0); pre.setEnd(r.startContainer,r.startOffset); if(pre.toString().length>0) return; }catch(err){ return; }
  const all=blocksAll(); const bi=all.indexOf(block); if(bi<=0) return;
  const prev=all[bi-1];
  if(isBreakEl(prev)){
    e.preventDefault(); prev.remove();
    const oldLen=0; afterEdit();
    // keep caret at start of block (may have moved up a page)
    setCaret(block,0);
    return;
  }
  if(['TABLE','FIGURE','HR','UL','OL'].includes(prev.tagName)) return;
  if(!['P','H1','H2','H3','H4','BLOCKQUOTE','PRE'].includes(prev.tagName)||!['P','H1','H2','H3','H4','BLOCKQUOTE','PRE'].includes(block.tagName)) return;
  e.preventDefault();
  const oldLen=charLen(prev);
  const kids=[...block.childNodes];
  const onlyBr=kids.length===1&&kids[0].nodeType===1&&kids[0].tagName==='BR';
  if(!onlyBr) kids.forEach(k=>prev.appendChild(k));
  block.remove();
  afterEdit();
  setCaret(prev,oldLen);
}
pagesEl.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    const cell=cellFromSelection();
    if(cell){ e.preventDefault(); moveCell(cell,e.shiftKey?-1:1); return; }
  }
  if(e.key==='Backspace'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){ handleBackspaceMerge(e); }
});
/* ---------- contextual bars ---------- */
function syncBars(){
  const ae=document.activeElement;
  const editing=!!(ae&&ae.classList&&ae.classList.contains('page-body')&&pagesEl.contains(ae));
  const cell=cellFromSelection();
  const showTable=!!(editing&&cell);
  $('tableBar').hidden=!showTable;
  if(showTable){
    const tr=cell.parentElement; const tbl=tr&&tr.parentElement; const firstRow=tbl&&tbl.rows?tbl.rows[0]:null;
    const isTh=!!(firstRow&&firstRow.children.length&&[...firstRow.children].every(c=>c.tagName==='TH'));
    qsa('#tableBar [data-tbl]').forEach(b=>{ if(b.dataset.tbl==='header') b.classList.toggle('on',isTh); });
  }
  syncImgBarState();
  syncCodeBarState();
}

/* ---------- modal toolkit ---------- */
let modalLastFocus=null;
function openModal(opts){
  const ov=$('modalOverlay'), box=$('modalBox');
  modalLastFocus=document.activeElement;
  box.className='modal'+(opts.wide?' wide':'')+(opts.narrow?' narrow':'');
  box.innerHTML='<div class="modal-head"><h2>'+esc(opts.title||'')+'</h2><button class="modal-x" type="button" aria-label="Close" data-modal-close>✕</button></div>'+(opts.sub?'<p class="sub">'+opts.sub+'</p>':'')+'<div class="modal-body">'+(opts.body||'')+'</div>';
  ov.hidden=false;
  qsa('[data-modal-close]',box).forEach(b=>b.addEventListener('click',closeModal));
  if(opts.mount) opts.mount(box);
  const fsel=opts.focus||'input:not([type=hidden]),select,textarea,button.primary';
  const f=box.querySelector(fsel);
  if(f) setTimeout(()=>{ try{ f.focus(); if(f.select&&f.tagName==='INPUT'&&f.type==='text') f.select(); }catch(e){} },30);
}
function closeModal(){
  const ov=$('modalOverlay'); if(ov.hidden) return;
  ov.hidden=true; $('modalBox').innerHTML='';
}
function openPromptModal(o){
  openModal({title:o.title, sub:o.sub, narrow:true,
    body:'<label for="pmInput">'+esc(o.label||'')+'</label><input id="pmInput" type="text" value="'+escAttr(o.value||'')+'"><div class="row end"><button class="btn" type="button" data-modal-close>Cancel</button><button class="btn primary" type="button" id="pmOk">'+esc(o.okText||'OK')+'</button></div>',
    focus:'#pmInput',
    mount(root){
      const inp=root.querySelector('#pmInput');
      const ok=()=>{ const v=inp.value; closeModal(); if(o.onOk) o.onOk(v); };
      root.querySelector('#pmOk').addEventListener('click',ok);
      inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); ok(); } });
    }});
}
function openLinkDialog(){
  restoreSelection();
  const sel=getSelection();
  let text='', url='';
  if(sel&&!sel.isCollapsed&&pagesEl.contains(sel.anchorNode)){
    text=sel.toString();
    const n=sel.anchorNode.nodeType===1?sel.anchorNode:sel.anchorNode.parentElement;
    const a=n&&n.closest?n.closest('a'):null; if(a) url=a.getAttribute('href')||'';
  }
  openModal({title:url?'Edit link':'Insert link', narrow:true, sub:'Ctrl+click (or Cmd+click) a link in the page to open it.',
    body:'<label for="lkText">Text to show</label><input id="lkText" type="text" value="'+escAttr(text)+'" placeholder="Words to show"><label for="lkUrl">Address</label><input id="lkUrl" type="url" value="'+escAttr(url)+'" placeholder="https://example.com"><div class="row end"><button class="btn" type="button" data-modal-close>Cancel</button><button class="btn primary" type="button" id="lkOk">Insert link</button></div>',
    focus:'#lkUrl',
    mount(root){
      const go=()=>{
        let u=root.querySelector('#lkUrl').value.trim(); const t=root.querySelector('#lkText').value.trim()||u;
        if(!u){ toast('Enter a link address'); return; }
        if(!/^(https?:|mailto:|tel:)/i.test(u)){ u=/^[^:\s]+@[^:\s]+$/.test(u)?'mailto:'+u:'https://'+u.replace(/^\/+/,''); }
        closeModal();
        restoreSelection();
        const s=getSelection();
        const n=s&&s.anchorNode?(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement):null;
        if(s&&!s.isCollapsed&&pagesEl.contains(s.anchorNode)&&s.toString()===t&&!(n&&n.closest&&n.closest('a'))){
          try{ document.execCommand('styleWithCSS',false,false); document.execCommand('createLink',false,u); }catch(e){}
          qsa('a[href]',pagesEl).forEach(a=>{ if(a.getAttribute('href')===u&&!a.getAttribute('rel')) a.setAttribute('rel','noopener'); });
          afterEdit();
        } else insertHtmlAtCaret('<a href="'+escAttr(u)+'">'+esc(t)+'</a>');
      };
      root.querySelector('#lkOk').addEventListener('click',go);
      root.querySelectorAll('input').forEach(inp=>inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); go(); } }));
    }});
}
function openTableDialog(){
  openModal({title:'Insert table', sub:'Pick the size. You can add or delete rows and columns later from the Table bar.', narrow:true,
    body:'<div class="field2"><div><label for="tblRows">Rows</label><input id="tblRows" type="number" min="1" max="30" value="3"></div><div><label for="tblCols">Columns</label><input id="tblCols" type="number" min="1" max="10" value="3"></div></div><label style="display:flex;align-items:center;gap:8px;margin-top:12px;color:#efe5cb;font-size:13.5px"><input id="tblHeader" type="checkbox" checked style="width:auto"> Header row</label><div class="row end"><button class="btn" type="button" data-modal-close>Cancel</button><button class="btn primary" type="button" id="tblInsertGo">Insert table</button></div>',
    mount(root){
      const go=()=>{
        const rows=Math.max(1,Math.min(30,parseInt(root.querySelector('#tblRows').value,10)||3));
        const cols=Math.max(1,Math.min(10,parseInt(root.querySelector('#tblCols').value,10)||3));
        const header=root.querySelector('#tblHeader').checked;
        closeModal(); doInsertTable(rows,cols,header);
      };
      root.querySelector('#tblInsertGo').addEventListener('click',go);
      root.querySelectorAll('input').forEach(inp=>inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); go(); } }));
    }});
}
function openHeaderFooter(){
  openModal({title:'Header and footer', sub:'Shown on every page. Use fields: {title}, {page}, {pages}, {date}, {time}. Leave blank for none.',
    body:'<label for="hfHeader">Header</label><input id="hfHeader" type="text" value="'+escAttr(doc.page.header)+'" placeholder="e.g. {title}"><label for="hfFooter">Footer</label><input id="hfFooter" type="text" value="'+escAttr(doc.page.footer)+'" placeholder="e.g. Page {page} of {pages}"><div class="row end"><button class="btn" type="button" data-modal-close>Cancel</button><button class="btn primary" type="button" id="hfOk">Apply</button></div>',
    focus:'#hfHeader',
    mount(root){
      const go=()=>{ doc.page.header=root.querySelector('#hfHeader').value; doc.page.footer=root.querySelector('#hfFooter').value; closeModal(); applyLayout(); schedulePersist(); toast('Header and footer updated'); };
      root.querySelector('#hfOk').addEventListener('click',go);
      root.querySelectorAll('input').forEach(inp=>inp.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); go(); } }));
    }});
}
function openWordCount(){
  flushEdit(false);
  const t=bodyEls().map(b=>b.innerText||'').join('\n');
  const trimmed=t.trim();
  const words=trimmed?trimmed.split(/\s+/).filter(Boolean).length:0;
  const charsSpaces=t.replace(/\n+/g,' ').trim().length;
  const charsNo=t.replace(/\s/g,'').length;
  const paras=blocksAll().filter(b=>!isBreakEl(b)&&(textOf(b).trim()||b.querySelector('img'))).length;
  const pages=pageEls().length;
  const mins=Math.max(1,Math.ceil(words/200));
  openModal({title:'Word count', narrow:true, focus:'.modal-x', body:'<div class="stats-grid"><div class="stat"><b>'+words.toLocaleString()+'</b><small>Words</small></div><div class="stat"><b>'+charsSpaces.toLocaleString()+'</b><small>Characters</small></div><div class="stat"><b>'+charsNo.toLocaleString()+'</b><small>Characters, no spaces</small></div><div class="stat"><b>'+paras.toLocaleString()+'</b><small>Paragraphs</small></div><div class="stat"><b>'+pages+'</b><small>Pages</small></div><div class="stat"><b>'+mins+' min</b><small>Reading time</small></div></div><p class="note">Counted from the document text, not headers or footers.</p>'});
}
function openVersions(){
  if(!doc) return;
  flushEdit(false);
  const build=()=>{
    const hs=doc.history||[];
    if(!hs.length) return '<p class="note">No saved versions yet. Inkline keeps one every few minutes while you write, and you can save one now.</p>';
    return '<div class="list">'+hs.map((h,i)=>'<div class="item"><div class="grow"><b>'+esc(h.title||'Untitled')+(h.manual?' · saved by you':'')+'</b><small>'+new Date(h.t).toLocaleString()+' · '+String(h.html||'').replace(/<[^>]+>/g,' ').trim().split(/\s+/).filter(Boolean).length+' words</small></div><div class="actions"><button class="btn small primary" type="button" data-restore="'+i+'">Restore</button></div></div>').join('')+'</div>';
  };
  openModal({title:'Version history', sub:'Versions stay on this device. Restoring saves your current text as a version first, so nothing is lost.', wide:false, focus:'.modal-x',
    body:'<div class="row" style="margin-top:0"><button class="btn primary" type="button" id="verNow">Save a version now</button></div><div id="verList">'+build()+'</div>',
    mount(root){
      const list=root.querySelector('#verList');
      root.querySelector('#verNow').addEventListener('click',()=>{ flushEdit(false); if(pushSnapshot(true)){ toast('Version saved'); list.innerHTML=build(); } else toast('This version is already saved'); });
      list.addEventListener('click',e=>{
        const b=e.target.closest('[data-restore]'); if(!b) return;
        const h=doc.history[+b.dataset.restore]; if(!h) return;
        if(!confirm('Restore this version? Your current text is saved as a version first.')) return;
        flushEdit(false);
        doc.title=($('title').value||'').trim()||'Untitled';
        doc.html=collectFlow();
        pushSnapshot(true);
        doc.title=h.title||doc.title; $('title').value=doc.title;
        if(h.page) doc.page=Object.assign({},doc.page,JSON.parse(JSON.stringify(h.page)));
        setFlow(normalizeLegacyHtml(h.html));
        Hist.reset(collectFlow());
        doc.history=doc.history.filter(x=>x!==h);
        persist(); closeModal(); toast('Version restored');
      });
    }});
}

/* ---------- documents library ---------- */
function openLibrary(){
  if(doc){ flushEdit(false); persist(); }
  const build=q=>{
    const list=docs.filter(d=>!q||((d.title||'')+' '+String(d.html||'').replace(/<[^>]+>/g,' ')).toLowerCase().includes(q)).slice().sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||b.updated-a.updated);
    if(!list.length) return '<p class="note">No documents match.</p>';
    return '<div class="list">'+list.map(d=>{
      const words=String(d.html||'').replace(/<[^>]+>/g,' ').trim().split(/\s+/).filter(Boolean).length;
      return '<div class="item'+(d.id===curId?' on':'')+'"><div class="grow"><b>'+esc(d.title||'Untitled')+(d.id===curId?' · open':'')+'</b><small>'+new Date(d.updated).toLocaleString()+' · '+words+' words</small></div><div class="actions"><button class="btn small primary" type="button" data-lib-open="'+d.id+'">Open</button>'+(d.id===curId?'':'<button class="btn small" type="button" data-lib-pin="'+d.id+'">'+(d.pinned?'Unpin':'Pin')+'</button><button class="btn small" type="button" data-lib-dup="'+d.id+'">Copy</button><button class="btn small danger" type="button" data-lib-del="'+d.id+'">Delete</button>')+'</div></div>';
    }).join('')+'</div>';
  };
  openModal({title:'Documents', sub:'Every document is saved on this device. Export anything you cannot afford to lose.', wide:true,
    body:'<div class="row" style="margin-top:0"><button class="btn primary" type="button" id="libNew">New document</button><button class="btn" type="button" id="libOpenFile">Open from device…</button></div><input id="libSearch" type="search" placeholder="Search documents" style="margin-top:12px" aria-label="Search documents"><div id="libList"></div>',
    focus:'#libSearch',
    mount(root){
      const listEl=root.querySelector('#libList');
      const refresh=()=>{ listEl.innerHTML=build((root.querySelector('#libSearch').value||'').trim().toLowerCase()); };
      refresh();
      root.querySelector('#libSearch').addEventListener('input',refresh);
      root.querySelector('#libNew').addEventListener('click',()=>{ closeModal(); newDocument(); });
      root.querySelector('#libOpenFile').addEventListener('click',()=>{ closeModal(); actions.open(); });
      listEl.addEventListener('click',e=>{
        const b=e.target.closest('button'); if(!b) return;
        if(b.dataset.libOpen){ closeModal(); loadDoc(b.dataset.libOpen); }
        else if(b.dataset.libPin){ const d=docs.find(x=>x.id===b.dataset.libPin); if(d){ d.pinned=!d.pinned; saveDocs(); refresh(); } }
        else if(b.dataset.libDup){
          const src=docs.find(x=>x.id===b.dataset.libDup); if(!src) return;
          const c=makeDoc((src.title||'Untitled')+' copy',src.html,JSON.parse(JSON.stringify(src.page||{})));
          c.font=src.font; c.fontSize=src.fontSize; c.lineHeight=src.lineHeight;
          docs.unshift(c); curId=c.id; loadDoc(c.id); saveDocs(); closeModal(); toast('Document copied');
        }
        else if(b.dataset.libDel){
          const d=docs.find(x=>x.id===b.dataset.libDel); if(!d) return;
          if(!confirm('Delete “'+(d.title||'Untitled')+'”? This cannot be undone.')) return;
          const wasCur=d.id===curId;
          docs=docs.filter(x=>x.id!==d.id);
          if(window.InklineSync){ try{ window.InklineSync.markDeleted(d.id); }catch(e){} }
          if(wasCur){ if(!docs.length) docs.push(makeDoc('Untitled','<p><br></p>')); curId=docs[0].id; loadDoc(curId); }
          saveDocs(); refresh(); if(wasCur) closeModal();
        }
      });
    }});
}

/* ---------- templates ---------- */
function tplSkeleton(t){
  const d=document.createElement('div'); d.innerHTML=t.html;
  const s=document.createElement('div'); s.className='tpl-sheet';
  const addBar=cls=>{ const l=document.createElement('div'); l.className='ts-line'+(cls?' '+cls:''); s.appendChild(l); };
  let n=0;
  [...d.children].forEach(el=>{
    if(n>=9) return; n++;
    const tag=el.tagName;
    if(tag==='H1'){ const h=document.createElement('div'); h.className='ts-h1'; h.textContent=(textOf(el)||t.name).slice(0,38); s.appendChild(h); }
    else if(/^H[2-6]$/.test(tag)){ const h=document.createElement('div'); h.className='ts-h2'; h.textContent=textOf(el).slice(0,32)||'Heading'; s.appendChild(h); }
    else if(tag==='TABLE'){ const tb=document.createElement('div'); tb.className='ts-table'; const c=Math.min(9,[...el.querySelectorAll('th,td')].length||6); for(let i=0;i<c;i++) tb.appendChild(document.createElement('i')); s.appendChild(tb); }
    else if(tag==='BLOCKQUOTE'){ const q=document.createElement('div'); q.className='ts-quote'; addBar(); const b=document.createElement('div'); b.className='ts-line short'; q.appendChild(b); s.appendChild(q); }
    else if(tag==='UL'||tag==='OL'){ for(let i=0;i<Math.min(3,el.children.length||1);i++) addBar(i===1?'short':i===2?'tiny':''); }
    else if(tag==='HR'){ const hr=document.createElement('div'); hr.className='ts-hr'; s.appendChild(hr); }
    else if(tag==='FIGURE'){ const fig=document.createElement('div'); fig.className='ts-img'; s.appendChild(fig); }
    else if(tag==='P'||tag==='DIV'){
      if(el.classList&&el.classList.contains('doc-subtitle')){ const sub=document.createElement('div'); sub.className='ts-sub'; s.appendChild(sub); }
      else if(textOf(el).trim()){ addBar(); addBar('short'); }
    }
  });
  if(s.children.length<2){ addBar(); addBar('short'); addBar('tiny'); }
  return s;
}
const TPL_CATS=['All','Work','Study','Personal'];
const TPL_DATE=new Date().toLocaleDateString();
const TEMPLATES=[
  {cat:'Work',name:'Blank',desc:'An empty page ready for your first line',html:'<p><br></p>'},
  {cat:'Work',name:'Business letter',desc:'Formal letter with date and sign-off',html:'<p>'+TPL_DATE+'</p><p><br></p><p>Dear ____,</p><p>I am writing to ____.</p><p><br></p><p>Yours sincerely,</p><p><br></p>'},
  {cat:'Work',name:'Cover letter',desc:'Job cover letter with role, fit, and closing',html:'<p>Your Name<br>City, State · email@example.com · (555) 555-5555</p><p><br></p><p>'+TPL_DATE+'</p><p><br></p><p>Hiring Manager<br>Company Name</p><p><br></p><p>Dear Hiring Manager,</p><p>I am applying for the ____ role at ____. In my current work I ____.</p><p>My experience with ____ fits your team because ____.</p><p>Thank you for your time. I would be glad to speak about the role.</p><p><br></p><p>Sincerely,<br>Your Name</p>'},
  {cat:'Work',name:'Memo',desc:'To, from, date, and subject block with a clear action',html:'<h1>Memo</h1><table><tr><th>To</th><td>Team</td></tr><tr><th>From</th><td>Your Name</td></tr><tr><th>Date</th><td>'+TPL_DATE+'</td></tr><tr><th>Re</th><td>Subject</td></tr></table><h2>Purpose</h2><p>One sentence that says why this memo exists.</p><h2>Details</h2><p></p><h2>Action</h2><ul><li>What happens next, and who does it.</li></ul>'},
  {cat:'Work',name:'Resume',desc:'Name, contact, experience, education, and skills',html:'<h1>Your Name</h1><p>City, State · email@example.com · (555) 555-5555</p><h2>Experience</h2><p><b>Job title — Company</b><br>Month Year – Present</p><ul><li>What you did and what changed because of it.</li></ul><h2>Education</h2><p><b>School</b> · Year</p><h2>Skills</h2><p></p>'},
  {cat:'Work',name:'Invoice',desc:'Bill-to, item table, and total due',html:'<h1>Invoice</h1><p><b>From:</b> Your name or business<br><b>Bill to:</b> Client name</p><p><b>Invoice #:</b> 001 · <b>Date:</b> '+TPL_DATE+'</p><table><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr><tr><td>Work</td><td>1</td><td><br></td><td><br></td></tr></table><p><b>Total due:</b> </p>'},
  {cat:'Work',name:'Meeting notes',desc:'Date, notes, decisions, and action table',html:'<h1>Meeting notes</h1><p><b>Date:</b> '+TPL_DATE+' · <b>Present:</b> </p><h2>Notes</h2><ul><li><br></li></ul><h2>Decided</h2><ul><li><br></li></ul><h2>Next steps</h2><table><tr><th>Action</th><th>Owner</th><th>Due</th></tr><tr><td><br></td><td><br></td><td><br></td></tr></table>'},
  {cat:'Work',name:'Project plan',desc:'Goal, scope, milestones, and risks',html:'<h1>Project plan</h1><p class="doc-subtitle">Project name · Owner · Start date</p><h2>Goal</h2><p>What success looks like in one or two lines.</p><h2>Scope</h2><ul><li>In scope: </li><li>Out of scope: </li></ul><h2>Milestones</h2><table><tr><th>Milestone</th><th>Owner</th><th>Due</th><th>Status</th></tr><tr><td><br></td><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td><td><br></td></tr></table><h2>Risks</h2><table><tr><th>Risk</th><th>Plan</th></tr><tr><td><br></td><td><br></td></tr></table>',page:{header:'{title}',footer:'{title} · Page {page} of {pages}'}},
  {cat:'Work',name:'Client proposal',desc:'Problem, approach, timeline, and investment',html:'<h1>Proposal</h1><p class="doc-subtitle">Prepared for Client · Prepared by Your Name · '+TPL_DATE+'</p><h2>What you need</h2><p>The problem in the client’s own words.</p><h2>What I propose</h2><p>A short summary of the work.</p><h2>Deliverables</h2><ul><li><br></li><li><br></li></ul><h2>Timeline and investment</h2><table><tr><th>Stage</th><th>When</th><th>Cost</th></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><h2>Next step</h2><p>Reply to approve this proposal or book a short call.</p>',page:{header:'{title}',footer:'Page {page} of {pages}'}},
  {cat:'Work',name:'Report',desc:'Title, summary, findings table, and next steps',html:'<h1>Report title</h1><p class="doc-subtitle">Prepared for · Date</p><h2>Summary</h2><p>One short paragraph that says what happened and what to do about it.</p><h2>Findings</h2><table><tr><th>Item</th><th>Detail</th><th>Note</th></tr><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><h2>Next steps</h2><ul><li><br></li><li><br></li></ul>',page:{header:'{title}',footer:'Page {page} of {pages}'}},
  {cat:'Work',name:'Newsletter',desc:'Masthead, sections, and a quote block',html:'<h1>Newsletter title</h1><p class="doc-subtitle">Issue 1 · '+TPL_DATE+'</p><h2>In this issue</h2><p>One line that tells the reader what is worth their time.</p><h2>Story one</h2><p></p><blockquote>The line someone will remember.</blockquote><h2>Story two</h2><p></p>',page:{footer:'{title} · Page {page} of {pages}',margin:'narrow'}},
  {cat:'Study',name:'Essay',desc:'Header, title, thesis, headings, and conclusion',html:'<p class="doc-subtitle">Your Name</p><p class="doc-subtitle">Course · Teacher</p><p class="doc-subtitle">'+TPL_DATE+'</p><h1>Essay title</h1><p>Open with a line that makes the reader want the next one.</p><h2>First point</h2><p></p><h2>Second point</h2><p></p><h2>Conclusion</h2><p></p>',page:{footer:'{page}',header:'Your Name',margin:'normal'}},
  {cat:'Study',name:'Research paper',desc:'Abstract, sections, and references list',html:'<p class="doc-subtitle">Your Name</p><p class="doc-subtitle">Course · Instructor</p><p class="doc-subtitle">'+TPL_DATE+'</p><h1>Research paper title</h1><h2>Abstract</h2><p>One short paragraph that states the question, method, and finding.</p><h2>Introduction</h2><p></p><h2>Literature review</h2><p></p><h2>Method</h2><p></p><h2>Results</h2><p></p><h2>Discussion</h2><p></p><h2>References</h2><p></p>',page:{header:'Your Name',footer:'{page}',margin:'normal'}},
  {cat:'Study',name:'Lecture notes',desc:'Cornell layout with cues, notes, and summary',html:'<h1>Lecture notes</h1><p><b>Course:</b> · <b>Date:</b> '+TPL_DATE+' · <b>Topic:</b></p><table><tr><th>Cues and questions</th><th>Notes</th></tr><tr><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td></tr></table><h2>Summary</h2><p>Write three lines from memory after class.</p>'},
  {cat:'Study',name:'Lab report',desc:'Objective, method, results table, and conclusion',html:'<h1>Lab report</h1><p class="doc-subtitle">Your Name · Course · '+TPL_DATE+'</p><h2>Objective</h2><p>What question does this experiment answer?</p><h2>Materials</h2><ul><li><br></li></ul><h2>Method</h2><ol><li><br></li><li><br></li></ol><h2>Results</h2><table><tr><th>Trial</th><th>Measure</th><th>Unit</th></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><h2>Conclusion</h2><p>What the results show, and one source of error.</p>',page:{header:'Lab report · Your Name',footer:'{page}'}},
  {cat:'Study',name:'Book report',desc:'Citation, summary, themes, and review',html:'<h1>Book report</h1><p class="doc-subtitle">Student Name · Class · '+TPL_DATE+'</p><h2>Book</h2><p><b>Title:</b> · <b>Author:</b> · <b>Year:</b></p><h2>Summary</h2><p></p><h2>Main themes</h2><ul><li><br></li><li><br></li></ul><h2>What I think</h2><p>Who should read this book, and why?</p>'},
  {cat:'Study',name:'Study plan',desc:'Exam date, topic table, and weekly schedule',html:'<h1>Study plan</h1><p class="doc-subtitle">Subject · Exam date: ____</p><h2>Topics</h2><table><tr><th>Topic</th><th>Date</th><th>Status</th></tr><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><h2>Weekly schedule</h2><table><tr><th>Day</th><th>Focus</th><th>Time</th></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><h2>Reminders</h2><ul><li><br></li></ul>'},
  {cat:'Personal',name:'Story',desc:'Chapter opening for a novel or short story',html:'<h1>Chapter One</h1><p>The night it started, nobody in the square believed it could happen here.</p><p></p>'},
  {cat:'Personal',name:'Journal entry',desc:'Mood, today, three good things, and tomorrow',html:'<h1>'+TPL_DATE+'</h1><p><b>Mood:</b> · <b>Weather:</b> · <b>Place:</b></p><h2>Today</h2><p>What happened, and how did it feel?</p><h2>Three good things</h2><ol><li><br></li><li><br></li><li><br></li></ol><h2>Tomorrow</h2><p>One small thing I want to do.</p>'},
  {cat:'Personal',name:'Recipe',desc:'Ingredients table, method, and cook notes',html:'<h1>Recipe name</h1><p class="doc-subtitle">Serves 4 · Prep 15 min · Cook 30 min</p><h2>Ingredients</h2><table><tr><th>Amount</th><th>Ingredient</th></tr><tr><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td></tr></table><h2>Method</h2><ol><li><br></li><li><br></li><li><br></li></ol><h2>Notes</h2><p>Swaps, storage, and what to serve with it.</p>'},
  {cat:'Personal',name:'Travel plan',desc:'Day-by-day table, budget, and packing list',html:'<h1>Trip name</h1><p class="doc-subtitle">Dates · City or country · People</p><h2>Itinerary</h2><table><tr><th>Day</th><th>Plan</th><th>Booked</th></tr><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><h2>Budget</h2><table><tr><th>Item</th><th>Cost</th></tr><tr><td><br></td><td><br></td></tr></table><h2>Packing list</h2><ul><li><br></li><li><br></li></ul>'},
  {cat:'Personal',name:'Weekly planner',desc:'Top priorities, to-do list, and day table',html:'<h1>Week of ____</h1><h2>Top three priorities</h2><ol><li><br></li><li><br></li><li><br></li></ol><h2>To do</h2><ul><li><br></li><li><br></li></ul><h2>Plan</h2><table><tr><th>Day</th><th>Plan</th><th>Done</th></tr><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><h2>Notes</h2><p></p>'},
  {cat:'Personal',name:'Blog post draft',desc:'Headline, hook, main point, and takeaway',html:'<h1>Post headline</h1><p class="doc-subtitle">By Your Name · '+TPL_DATE+' · 5 min read</p><p><i>One line that makes the reader stay.</i></p><h2>Why this matters</h2><p></p><h2>Main point</h2><p></p><h2>Takeaway</h2><ul><li><br></li><li><br></li></ul>'},
  {cat:'Personal',name:'Speech or toast',desc:'Opening, story, message, and closing line',html:'<h1>Speech title</h1><p class="doc-subtitle">For ____ · By ____</p><h2>Opening</h2><p>Start with a line they will remember.</p><h2>Story</h2><p></p><h2>Message</h2><p></p><h2>Closing</h2><p>Thank you.</p>'},
  {cat:'Personal',name:'Campaign notes',desc:'Setting, people table, quests, and session log',html:'<h1>Campaign notes</h1><p class="doc-subtitle">Game · Session number · Date</p><h2>Setting</h2><p></p><h2>People</h2><table><tr><th>Name</th><th>Role</th><th>Note</th></tr><tr><td><br></td><td><br></td><td><br></td></tr></table><h2>Quests</h2><ul><li><br></li></ul><h2>Session log</h2><ol><li><br></li></ol>'}
];
function openTemplates(){
  const cardHtml=i=>{ const t=TEMPLATES[i]; const holder=document.createElement('div'); holder.appendChild(tplSkeleton(t)); return '<button class="tpl-card" type="button" data-tpl="'+i+'" data-cat="'+escAttr(t.cat)+'"><span class="tpl-prev">'+holder.innerHTML+'</span><span class="tpl-meta"><em class="tpl-cat">'+esc(t.cat)+'</em><b>'+esc(t.name)+'</b><small>'+esc(t.desc)+'</small></span></button>'; };
  const gridHtml=c=>TEMPLATES.map((t,i)=>(c==='All'||t.cat===c)?cardHtml(i):'').join('');
  openModal({title:'New from template', sub:TEMPLATES.length+' templates for work, study, and personal writing. Every template becomes a normal document you can edit, restyle, and export.', wide:true, focus:'.modal-x',
    body:'<div class="tpl-filter" role="tablist" aria-label="Template group">'+TPL_CATS.map(c=>'<button type="button" class="chip'+(c==='All'?' on':'')+'" data-tpl-cat="'+c+'" role="tab" aria-selected="'+(c==='All'?'true':'false')+'">'+c+'</button>').join('')+'</div><div class="grid2 tpl-grid" id="tplGrid">'+gridHtml('All')+'</div>',
    mount(root){
      const grid=root.querySelector('#tplGrid');
      root.addEventListener('click',e=>{
        const chip=e.target.closest('[data-tpl-cat]');
        if(chip){
          const c=chip.dataset.tplCat;
          root.querySelectorAll('[data-tpl-cat]').forEach(b=>{ const on=b===chip; b.classList.toggle('on',on); b.setAttribute('aria-selected',on?'true':'false'); });
          grid.innerHTML=gridHtml(c); return;
        }
        const b=e.target.closest('[data-tpl]'); if(!b) return;
        const t=TEMPLATES[+b.dataset.tpl]; if(!t) return;
        closeModal();
        if(doc){ flushEdit(false); persist(); }
        const d=makeDoc(t.name,t.html,t.page||{});
        docs.unshift(d); curId=d.id; loadDoc(d.id); saveDocs();
        toast(t.name+' template ready');
        const first=blocksAll()[0]; if(first&&isEmptyBlock(first)) setCaret(first,0);
      });
    }});
}

/* ---------- themes ---------- */
function setTheme(id){
  id=THEME_ALIASES[id]||id;
  if(!THEMES.find(t=>t.id===id)) id='white';
  themePref=id; document.body.dataset.theme=id;
  try{ localStorage.setItem('inkline-theme',id); }catch(e){}
}
function openThemes(){
  openModal({title:'Page theme', sub:'Changes the paper and ink of the page. Themes cover work, study, and personal writing. Your text stays the same.', focus:'.modal-x',
    body:'<div class="grid2">'+THEMES.map(t=>'<button class="pick'+(t.id===themePref?' on':'')+'" type="button" data-theme-pick="'+t.id+'"><span class="theme-sw sw-'+t.id+'">Aa</span><b>'+esc(t.name)+'</b><em class="theme-tag">'+esc(t.cat)+'</em><small>'+esc(t.desc)+'</small></button>').join('')+'</div>',
    mount(root){
      root.addEventListener('click',e=>{
        const b=e.target.closest('[data-theme-pick]'); if(!b) return;
        setTheme(b.dataset.themePick); closeModal(); reflow(); toast(b.querySelector('b').textContent+' theme on');
      });
    }});
}

/* ---------- help ---------- */
function openShortcuts(){
  const rows=[['Ctrl+Shift+P','Find any command'],['Ctrl+Shift+O','Open or close Outline'],['Ctrl+S','Save now'],['Ctrl+O','Open a document'],['Ctrl+P','Print or save as PDF'],['Ctrl+F','Find and replace'],['Ctrl+B / I / U','Bold, italic, underline'],['Ctrl+K','Insert a link'],['Ctrl+Z / Ctrl+Y','Undo, redo'],['Ctrl+Enter','Insert a page break'],['Ctrl+\\','Clear formatting'],['Tab in a table','Next cell (adds a row at the end)'],['Enter on a code block','Edit the code'],['Tab in the code editor','Indent. Shift+Tab outdents.'],['Ctrl+Enter in the code editor','Save the code block'],['Ctrl+click a link','Open the link'],['Esc','Close a sheet, menu, find, or focus mode']];
  openModal({title:'Keyboard shortcuts', narrow:true, focus:'.modal-x', body:'<div class="keys">'+rows.map(r=>'<kbd>'+esc(r[0])+'</kbd><span>'+esc(r[1])+'</span>').join('')+'</div>'});
}
function openAbout(){
  openModal({title:'About Inkline', narrow:true, focus:'.modal-x', body:'<p class="sub">Version <b>'+VERSION+'</b>. A free word processor made by LeonLink.</p><p class="note">Real pages, styles, tables, images, code blocks, headers and footers, find and replace, Word .docx import and export, version history, an outline, a command palette, and automatic saving on your device. On phones, Flow view lets words run edge to edge with a bottom dock and a keyboard bar.</p><p class="note">No account is needed, no ads, and nothing is sent to a server unless you turn on Sync. LeonLink · info@leonlink.net</p>'});
}

/* ---------- outline (navigator) ---------- */
function outlineHeadings(){ return blocksAll().filter(b=>/^H[1-4]$/.test(b.tagName)&&!b.classList.contains('toc-title')); }
function buildOutline(){
  const list=$('outlineList'), stats=$('outlineStats'); if(!list) return;
  const hs=outlineHeadings(); const pagesN=pageEls().length||1; const mins=Math.max(1,Math.ceil(wordTotal/200));
  if(stats) stats.innerHTML='<span>'+wordTotal.toLocaleString()+' words</span><span>'+mins+' min read</span><span>'+pagesN+' page'+(pagesN===1?'':'s')+'</span>';
  if(!hs.length){ list.innerHTML='<p class="op-empty">No headings yet. Make a line a Title, Heading 1, or Heading 2 and it will show here. Tap a heading to jump straight to it.</p>'; return; }
  list.innerHTML=hs.map((h,i)=>{
    const lvl=+h.tagName[1]; const txt=textOf(h).trim()||'Untitled heading';
    return '<button type="button" class="op-item" data-oi="'+i+'" data-lvl="'+lvl+'" title="'+escAttr(txt)+'">'+esc(txt)+'</button>';
  }).join('');
}
function scheduleOutlineRefresh(){ clearTimeout(outlineT); outlineT=setTimeout(()=>{ if(outlineOpen) buildOutline(); },180); }
function syncBackdrop(){ $('sheetBackdrop').hidden=!((activeSheet&&isMobile())||(outlineOpen&&isMobile())); }
function openOutline(){
  if(outlineOpen){ buildOutline(); return; }
  outlineOpen=true;
  if(isMobile()&&isEditing()&&document.activeElement&&document.activeElement.blur) document.activeElement.blur();
  buildOutline(); $('outlinePanel').hidden=false; syncBackdrop();
}
function closeOutline(){ outlineOpen=false; $('outlinePanel').hidden=true; syncBackdrop(); }
function toggleOutline(){ if(outlineOpen) closeOutline(); else openOutline(); }

/* ---------- mobile format sheet & more sheet ---------- */
function saveMobilePages(){ try{ localStorage.setItem('inkline-mobile-pages',mobilePages?'1':'0'); }catch(e){} }
function toggleMobilePages(){ mobilePages=!mobilePages; saveMobilePages(); applyLayout(); refreshMenuChecks(); refreshFormatSheetState(); toast(mobilePages?'Real page layout on':'Flow view on'); }
function fsBlockChoices(){
  return '<div class="fs-chips"><button type="button" class="chip" data-fs-block="p">Normal</button><button type="button" class="chip" data-fs-block="h1">Title</button><button type="button" class="chip" data-fs-block="h2">Heading 1</button><button type="button" class="chip" data-fs-block="h3">Heading 2</button><button type="button" class="chip" data-fs-block="blockquote">Quote</button><button type="button" class="chip" data-fs-act="insertCode">&lt;/&gt; Code</button></div>';
}
function fsTextTab(){
  const c=$('colorPick')?$('colorPick').value:'#5b3a12', h=$('hiPick')?$('hiPick').value:'#ffe08a';
  return '<div class="fs-sec"><p class="fs-label">Style</p>'+fsBlockChoices()+'</div>'+
    '<div class="fs-sec"><p class="fs-label">Font</p><div class="fs-row"><select id="fsFont" aria-label="Font">'+FONTS.map(f=>'<option value="'+escAttr(f)+'"'+(f===doc.font?' selected':'')+'>'+esc(f)+'</option>').join('')+'</select><select id="fsSize" aria-label="Font size">'+FONT_SIZES.map(s=>'<option value="'+s+'"'+(s===doc.fontSize?' selected':'')+'>'+s+' pt</option>').join('')+'</select></div></div>'+
    '<div class="fs-sec"><p class="fs-label">Emphasis</p><div class="fs-chips"><button type="button" class="chip" data-fs-cmd="bold"><b>B</b> Bold</button><button type="button" class="chip" data-fs-cmd="italic"><i>I</i> Italic</button><button type="button" class="chip" data-fs-cmd="underline"><u>U</u> Underline</button><button type="button" class="chip" data-fs-cmd="strikeThrough"><s>S</s> Strike</button><button type="button" class="chip" data-fs-cmd="superscript">x²</button><button type="button" class="chip" data-fs-cmd="subscript">x₂</button></div></div>'+
    '<div class="fs-sec"><p class="fs-label">Color</p><div class="fs-colors"><label>Text <input type="color" id="fsColor" value="'+escAttr(c)+'" aria-label="Text color"></label><label>Highlight <input type="color" id="fsHi" value="'+escAttr(h)+'" aria-label="Highlight color"></label></div></div>'+
    '<div class="fs-sec"><div class="fs-chips"><button type="button" class="chip" data-fs-act="clearFormat">Clear formatting</button></div></div>';
}
function fsParaTab(){
  return '<div class="fs-sec"><p class="fs-label">Align</p><div class="fs-chips">'+
    '<button type="button" class="chip" data-fs-cmd="justifyLeft" aria-label="Align left"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 4h14M2 8h9M2 12h14M2 16h7"/></svg></button>'+
    '<button type="button" class="chip" data-fs-cmd="justifyCenter" aria-label="Align center"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 4h14M4.5 8h9M2 12h14M5.5 16h7"/></svg></button>'+
    '<button type="button" class="chip" data-fs-cmd="justifyRight" aria-label="Align right"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 4h14M7 8h9M2 12h14M9 16h7"/></svg></button>'+
    '<button type="button" class="chip" data-fs-cmd="justifyFull" aria-label="Justify"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 4h14M2 8h14M2 12h14M2 16h14"/></svg></button></div></div>'+
    '<div class="fs-sec"><p class="fs-label">Lists and indent</p><div class="fs-chips"><button type="button" class="chip" data-fs-cmd="insertUnorderedList">• Bullets</button><button type="button" class="chip" data-fs-cmd="insertOrderedList">1. Numbers</button><button type="button" class="chip" data-fs-cmd="indent">Indent</button><button type="button" class="chip" data-fs-cmd="outdent">Outdent</button></div></div>'+
    '<div class="fs-sec"><p class="fs-label">Line spacing</p><div class="fs-row"><select id="fsLine" aria-label="Line spacing"><option value="">Document default</option><option value="1">1.0</option><option value="1.15">1.15</option><option value="1.5">1.5</option><option value="2">2.0</option></select></div></div>';
}
function fsInsertBtn(act,label,svg){
  return '<button type="button" class="fs-btn" data-fs-act="'+act+'">'+svg+'<span>'+label+'</span></button>';
}
function fsInsertTab(){
  const ic={
    table:'<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="2" y="3" width="14" height="12" rx="1.5"/><path d="M2 7h14M2 11h14M7 3v12M12 3v12"/></svg>',
    image:'<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="2" y="3" width="14" height="12" rx="1.5"/><circle cx="6" cy="7" r="1.3"/><path d="M3 13.5l3.5-3.5 3 3 2-2 3.5 3"/></svg>',
    link:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M7.5 10.5l3-3M6.2 12.2l-1 1a2.6 2.6 0 0 1-3.7-3.7l2-2a2.6 2.6 0 0 1 3.7 0M11.8 5.8l1-1a2.6 2.6 0 0 1 3.7 3.7l-2 2a2.6 2.6 0 0 1-3.7 0"/></svg>',
    code:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M6 5L2 9l4 4M12 5l4 4-4 4M10 3l-2 12"/></svg>',
    brk:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 2.5h12M3 15.5h12M9 6v2M9 10v2" stroke-dasharray="1.6 2"/></svg>',
    hr:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9h14"/></svg>',
    date:'<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="2.5" y="4" width="13" height="11" rx="1.5"/><path d="M2.5 7.5h13M6 2.5v3M12 2.5v3"/></svg>',
    toc:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 4h12M3 8h12M3 12h9M3 16h7"/></svg>',
    hf:'<svg viewBox="0 0 18 18" aria-hidden="true"><rect x="2.5" y="2.5" width="13" height="13" rx="1.5"/><path d="M2.5 6h13M2.5 12h13"/></svg>',
    find:'<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="8" cy="8" r="5"/><path d="M11.8 11.8L16 16"/></svg>',
    stats:'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 15V9M9 15V3M15 15v-5"/></svg>'
  };
  return '<div class="fs-grid">'+fsInsertBtn('insertTable','Table…',ic.table)+fsInsertBtn('insertImage','Image…',ic.image)+fsInsertBtn('insertLink','Link…',ic.link)+fsInsertBtn('insertCode','Code block…',ic.code)+fsInsertBtn('insertPageBreak','Page break',ic.brk)+fsInsertBtn('insertHr','Horizontal line',ic.hr)+fsInsertBtn('insertDate',"Today's date",ic.date)+fsInsertBtn('insertToc','Table of contents',ic.toc)+fsInsertBtn('headerFooter','Header & footer…',ic.hf)+fsInsertBtn('find','Find & replace',ic.find)+fsInsertBtn('wordCount','Word count',ic.stats)+fsInsertBtn('versions','Version history',ic.stats)+'</div>';
}
function fsPageTab(){
  return '<div class="fs-sec"><p class="fs-label">Page theme</p><div class="fs-themes">'+THEMES.map(t=>'<button type="button" data-fs-theme="'+t.id+'" class="'+(t.id===themePref?'on':'')+'"><span style="background:'+(THEME_SWATCH[t.id]||'#fff')+';color:'+(t.id==='night'?'#e9e4d8':'#2a2114')+'">Aa</span>'+esc(t.name)+'</button>').join('')+'</div></div>'+
    '<div class="fs-sec"><p class="fs-label">Phone layout</p><div class="fs-chips"><button type="button" class="chip" data-fs-view="flow">Flow (edge to edge)</button><button type="button" class="chip" data-fs-view="pages">Pages</button></div></div>'+
    '<div class="fs-sec"><p class="fs-label">Page size</p><div class="fs-chips"><button type="button" class="chip" data-fs-size="auto">Auto</button><button type="button" class="chip" data-fs-size="letter">Letter</button><button type="button" class="chip" data-fs-size="a4">A4</button><button type="button" class="chip" data-fs-size="legal">Legal</button></div></div>'+
    '<div class="fs-sec"><p class="fs-label">Margins</p><div class="fs-chips"><button type="button" class="chip" data-fs-margin="normal">Normal</button><button type="button" class="chip" data-fs-margin="narrow">Narrow</button><button type="button" class="chip" data-fs-margin="wide">Wide</button></div></div>'+
    '<div class="fs-sec"><div class="fs-chips"><button type="button" class="chip" data-fs-act="headerFooter">Header & footer…</button><button type="button" class="chip" data-fs-act="themes">Theme previews…</button></div></div>';
}
function renderFormatSheet(){
  const sheet=$('formatSheet'); if(!sheet) return;
  const st=sheet.scrollTop||0;
  const titles={text:'Text',para:'Paragraph',insert:'Insert',page:'Page'};
  const tabs=['text','para','insert','page'].map(k=>'<button type="button" class="fs-tab'+(formatTab===k?' on':'')+'" data-fstab="'+k+'">'+titles[k]+'</button>').join('');
  const body=formatTab==='para'?fsParaTab():formatTab==='insert'?fsInsertTab():formatTab==='page'?fsPageTab():fsTextTab();
  sheet.innerHTML='<div class="sh-grip"></div><div class="sh-head"><span class="sh-title">Format</span><button type="button" class="sh-close" data-sheet-close>Done</button></div><div class="fs-tabs" role="tablist">'+tabs+'</div><div class="fs-body">'+body+'</div>';
  sheet.scrollTop=st;
  refreshFormatSheetState();
}
function refreshFormatSheetState(){
  if(activeSheet!=='format') return;
  const st=$('styleSel')?$('styleSel').value:'p';
  qsa('#formatSheet [data-fs-block]').forEach(b=>b.classList.toggle('on',b.dataset.fsBlock===st));
  ['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList','justifyLeft','justifyCenter','justifyRight','justifyFull'].forEach(c=>{
    let on=false; try{ on=document.queryCommandState(c); }catch(e){}
    qsa('#formatSheet [data-fs-cmd="'+c+'"]').forEach(b=>b.classList.toggle('on',!!on));
  });
  const fsFont=$('fsFont'), fsSize=$('fsSize'), fsLine=$('fsLine');
  if(fsFont&&$('fontSel')) fsFont.value=$('fontSel').value;
  if(fsSize&&$('sizeSel')) fsSize.value=$('sizeSel').value;
  if(fsLine&&$('lineSel')) fsLine.value=$('lineSel').value||'';
  qsa('#formatSheet [data-fs-theme]').forEach(b=>b.classList.toggle('on',b.dataset.fsTheme===themePref));
  qsa('#formatSheet [data-fs-view]').forEach(b=>b.classList.toggle('on',(mobilePages?'pages':'flow')===b.dataset.fsView));
  qsa('#formatSheet [data-fs-size]').forEach(b=>b.classList.toggle('on',(doc.page.size||'auto')===b.dataset.fsSize));
  qsa('#formatSheet [data-fs-margin]').forEach(b=>b.classList.toggle('on',doc.page.margin===b.dataset.fsMargin));
}
function openFormatSheet(tab){
  if(!isMobile()) return;
  if(tab) formatTab=tab;
  if(activeSheet==='more') $('moreSheet').hidden=true;
  activeSheet='format'; $('formatSheet').hidden=false; renderFormatSheet(); syncBackdrop();
}
function openMoreSheet(){
  if(!isMobile()) return;
  if(isEditing()&&document.activeElement&&document.activeElement.blur){ document.activeElement.blur(); setEditingUI(false); }
  activeSheet='more'; $('formatSheet').hidden=true; $('moreSheet').hidden=false;
  const items=[
    ['new','New document','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'],
    ['templates','Templates','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11"/></svg>'],
    ['open','Open from device','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5A1.5 1.5 0 0 1 5 6h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/></svg>'],
    ['library','Documents','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5zM8 9h8M8 13h8M8 17h5"/></svg>'],
    ['sync','Sync documents','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6M18 3v4h-4M6 21v-4h4"/></svg>'],
    ['save','Save now','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v6h7V4M8 16h8"/></svg>'],
    ['exportDocx','Export Word .docx','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 19h14"/></svg>'],
    ['print','Print or save PDF','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 18H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v6H7z"/></svg>'],
    ['versions','Version history','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 5v5h5M12 8v4l3 2"/></svg>'],
    ['outline','Outline','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 12h11M9 18h11"/><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="5" cy="18" r="1" fill="currentColor" stroke="none"/></svg>'],
    ['wordCount','Word count','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V11M10 19V5M16 19v-8M22 19H2"/></svg>'],
    ['themes','Page themes','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2.4-.9 2.4-2 0-.6-.2-1.1-.5-1.5-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2.1-2H17a4 4 0 0 0 4-4c0-4-4-7.2-9-7.2z"/></svg>'],
    ['focus','Focus mode','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'],
    ['backup','Back up documents','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 19h14"/></svg>'],
    ['install','Install app','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11L12 15.5 16.5 11M5 19h14"/></svg>'],
    ['shortcuts','Keyboard shortcuts','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7 14h10"/></svg>'],
    ['about','About Inkline','<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>']
  ];
  $('moreSheet').innerHTML='<div class="sh-grip"></div><div class="sh-head"><span class="sh-title">More tools</span><button type="button" class="sh-close" data-sheet-close>Done</button></div><div class="fs-grid">'+items.map(it=>'<button type="button" class="fs-btn" data-more="'+it[0]+'">'+it[2]+'<span>'+it[1]+'</span></button>').join('')+'</div>';
  syncBackdrop();
}
function closeSheets(){ activeSheet=null; $('formatSheet').hidden=true; $('moreSheet').hidden=true; syncBackdrop(); }
function closeAllSheets(){ closeSheets(); closeOutline(); }
function handleFormatPointer(e){
  const b=e.target.closest?e.target.closest('button'):null; if(!b) return;
  e.preventDefault();
  if(b.dataset.fsBlock){ setBlock(b.dataset.fsBlock); refreshFormatSheetState(); return; }
  if(b.dataset.fsCmd){ run(b.dataset.fsCmd); refreshFormatSheetState(); return; }
}
function handleFormatClick(e){
  const b=e.target.closest?e.target.closest('button'):null; if(!b) return;
  if(b.hasAttribute('data-sheet-close')){ closeSheets(); return; }
  if(b.dataset.fstab){ openFormatSheet(b.dataset.fstab); return; }
  if(b.dataset.fsAct){ const act=b.dataset.fsAct; closeSheets(); if(actions[act]) actions[act](); return; }
  if(b.dataset.fsTheme){ setTheme(b.dataset.fsTheme); reflow(); refreshFormatSheetState(); return; }
  if(b.dataset.fsView){ mobilePages=b.dataset.fsView==='pages'; saveMobilePages(); applyLayout(); refreshFormatSheetState(); return; }
  if(b.dataset.fsSize){ setPageSize(b.dataset.fsSize); refreshFormatSheetState(); return; }
  if(b.dataset.fsMargin){ setMargin(b.dataset.fsMargin); refreshFormatSheetState(); return; }
}

/* ---------- command palette ---------- */
function paletteCommands(){
  const c=[]; const add=(g,t,k,run)=>c.push({g,t,k:k||'',run});
  add('File','New document','',()=>actions.new());
  add('File','New from template…','',()=>actions.templates());
  add('File','Open from device…','Ctrl+O',()=>actions.open());
  add('File','Browse documents…','',()=>actions.library());
  add('File','Sync documents…','',()=>actions.sync());
  add('File','Sync now','',()=>actions.syncNow());
  add('File','Save now','Ctrl+S',()=>actions.save());
  add('File','Save a copy (.html)','',()=>actions.saveCopy());
  add('File','Back up all documents','',()=>actions.backup());
  add('File','Restore a backup…','',()=>actions.restore());
  add('File','Export as Word .docx','',()=>actions.exportDocx());
  add('File','Export as .doc','',()=>actions.exportDoc());
  add('File','Export as .html','',()=>actions.exportHtml());
  add('File','Export as .txt','',()=>actions.exportTxt());
  add('File','Export as Markdown .md','',()=>actions.exportMd());
  add('File','Print or save as PDF','Ctrl+P',()=>actions.print());
  add('File','Version history…','',()=>actions.versions());
  add('Edit','Undo','Ctrl+Z',()=>actions.undo());
  add('Edit','Redo','Ctrl+Y',()=>actions.redo());
  add('Edit','Find and replace…','Ctrl+F',()=>actions.find());
  add('Edit','Select all','Ctrl+A',()=>actions.selectAll());
  add('Edit','Clear formatting','Ctrl+\\',()=>actions.clearFormat());
  add('Edit','Paste','Ctrl+V',()=>actions.paste());
  add('Insert','Insert table…','',()=>actions.insertTable());
  add('Insert','Insert image…','',()=>actions.insertImage());
  add('Insert','Insert link…','Ctrl+K',()=>actions.insertLink());
  add('Insert','Insert code block…','',()=>actions.insertCode());
  add('Insert','Horizontal line','',()=>actions.insertHr());
  add('Insert','Page break','Ctrl+Enter',()=>actions.insertPageBreak());
  add('Insert',"Today's date",'',()=>actions.insertDate());
  add('Insert','Table of contents','',()=>actions.insertToc());
  add('Insert','Header and footer…','',()=>actions.headerFooter());
  [['p','Normal text'],['h1','Title'],['h2','Heading 1'],['h3','Heading 2'],['h4','Heading 3'],['blockquote','Quote']].forEach(([tag,label])=>add('Format','Style: '+label,'',()=>setBlock(tag)));
  add('Format','Bold','Ctrl+B',()=>run('bold'));
  add('Format','Italic','Ctrl+I',()=>run('italic'));
  add('Format','Underline','Ctrl+U',()=>run('underline'));
  add('Format','Strikethrough','',()=>run('strikeThrough'));
  add('Format','Superscript','',()=>run('superscript'));
  add('Format','Subscript','',()=>run('subscript'));
  add('Format','Bulleted list','',()=>actions.listUl());
  add('Format','Numbered list','',()=>actions.listOl());
  add('Format','Increase indent','',()=>actions.indent());
  add('Format','Decrease indent','',()=>actions.outdent());
  add('Format','Align left','',()=>run('justifyLeft'));
  add('Format','Align center','',()=>run('justifyCenter'));
  add('Format','Align right','',()=>run('justifyRight'));
  add('Format','Justify','',()=>run('justifyFull'));
  add('Format','UPPERCASE','',()=>changeCase('upper'));
  add('Format','lowercase','',()=>changeCase('lower'));
  add('Format','Title Case','',()=>changeCase('title'));
  add('Format','Sentence case','',()=>changeCase('sentence'));
  add('Layout','Page size: Automatic','',()=>setPageSize('auto'));
  add('Layout','Page size: Letter','',()=>setPageSize('letter'));
  add('Layout','Page size: A4','',()=>setPageSize('a4'));
  add('Layout','Page size: Legal','',()=>setPageSize('legal'));
  add('Layout','Orientation: Portrait','',()=>setOrient('portrait'));
  add('Layout','Orientation: Landscape','',()=>setOrient('landscape'));
  add('Layout','Margins: Normal','',()=>setMargin('normal'));
  add('Layout','Margins: Narrow','',()=>setMargin('narrow'));
  add('Layout','Margins: Wide','',()=>setMargin('wide'));
  add('Layout','Header and footer…','',()=>actions.headerFooter());
  THEMES.forEach(t=>add('Layout','Page theme: '+t.name,'',()=>{ setTheme(t.id); reflow(); toast(t.name+' theme on'); }));
  add('Review','Word count…','',()=>actions.wordCount());
  add('Review','Check spelling as I type','',()=>actions.spell());
  add('Review','Version history…','',()=>actions.versions());
  add('View','Outline','Ctrl+Shift+O',()=>actions.outline());
  add('View','Zoom in','',()=>actions.zoomIn());
  add('View','Zoom out','',()=>actions.zoomOut());
  add('View','Fit to width','',()=>actions.zoomFit());
  add('View','Actual size (100%)','',()=>actions.zoom100());
  add('View','Phone: Flow view','',()=>{ mobilePages=false; saveMobilePages(); applyLayout(); refreshMenuChecks(); });
  add('View','Phone: Pages view','',()=>{ mobilePages=true; saveMobilePages(); applyLayout(); refreshMenuChecks(); });
  add('View','Focus mode','Esc exits',()=>actions.focus());
  add('View','Full screen','',()=>actions.fullscreen());
  add('Help','Install app','',()=>actions.install());
  add('Help','Keyboard shortcuts','',()=>actions.shortcuts());
  add('Help','About Inkline','',()=>actions.about());
  return c;
}
function openPalette(){
  const all=paletteCommands();
  openModal({title:'Find a command',wide:true,focus:'#palSearch',
    sub:'Type what you want to do, then press Enter. This finds every tool in Inkline.',
    body:'<input id="palSearch" class="pal-input" type="search" placeholder="Try “table”, “heading”, “docx”, “theme”…" aria-label="Search commands" autocomplete="off" spellcheck="false"><div id="palList" class="pal-list" role="listbox"></div>',
    mount(root){
      const inp=root.querySelector('#palSearch'), list=root.querySelector('#palList');
      let view=all, sel=0;
      const draw=()=>{
        if(!view.length){ list.innerHTML='<div class="pal-empty">No command matches that. Try a shorter word.</div>'; return; }
        list.innerHTML=view.map((c,i)=>'<button type="button" class="pal-item'+(i===sel?' sel':'')+'" role="option" data-pi="'+i+'"><span class="pal-g">'+esc(c.g)+'</span><span class="pal-t">'+esc(c.t)+'</span>'+(c.k?'<span class="pal-k">'+esc(c.k)+'</span>':'')+'</button>').join('');
        const chosen=list.querySelector('.pal-item.sel'); if(chosen&&chosen.scrollIntoView) chosen.scrollIntoView({block:'nearest'});
      };
      const apply=()=>{ const q=(inp.value||'').trim().toLowerCase(); view=!q?all:all.filter(c=>(c.g+' '+c.t).toLowerCase().includes(q)); sel=0; draw(); };
      const execute=i=>{ const c=view[i]; if(!c) return; closeModal(); setTimeout(()=>{ try{ c.run(); }catch(e){} },0); };
      inp.addEventListener('input',apply);
      inp.addEventListener('keydown',e=>{
        if(e.key==='ArrowDown'){ e.preventDefault(); if(view.length){ sel=(sel+1)%view.length; draw(); } }
        else if(e.key==='ArrowUp'){ e.preventDefault(); if(view.length){ sel=(sel-1+view.length)%view.length; draw(); } }
        else if(e.key==='Enter'){ e.preventDefault(); execute(sel); }
      });
      list.addEventListener('click',e=>{ const b=e.target.closest('[data-pi]'); if(b) execute(+b.dataset.pi); });
      draw();
    }});
}

/* ---------- install help & mobile helpers ---------- */
let installEvt=null;
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); installEvt=e; });
window.addEventListener('appinstalled',()=>{ installEvt=null; toast('Inkline is installed'); });
async function showInstallHelp(){
  const standalone=window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches;
  if(standalone){ toast('Inkline is already installed on this device'); return; }
  if(installEvt){
    const evt=installEvt; installEvt=null;
    try{
      evt.prompt();
      const choice=await evt.userChoice;
      if(choice&&choice.outcome==='accepted') return;
      if(choice&&choice.outcome==='dismissed'){ toast('Install cancelled'); return; }
    }catch(e){}
  }
  openModal({title:'Install Inkline app',narrow:true,focus:'.modal-x',
    body:'<p class="sub">Inkline works offline once it is open. Install it as an app for a full-screen window and a home screen icon.</p><p><a class="apk-dl" href="/downloads/inkline.apk" download>Download for Android (.apk)</a></p><p class="apk-note">Android phone or tablet: download the Inkline app file, open it, and allow install from this source when Android asks. Free, same Inkline, no account.</p><div class="keys"><kbd>iPhone · iPad</kbd><span>Open this page in Safari. Tap Share, then “Add to Home Screen”.</span><kbd>Android browser</kbd><span>Open this page in Chrome. Tap the three-dot menu, then “Install app” or “Add to Home screen”.</span><kbd>Computer</kbd><span>Open in Chrome or Edge. Click the install icon in the address bar, or choose “Install app” from the browser menu.</span></div><p class="note">Your documents stay on this device. Export or back them up from File.</p>'});
}
function syncViewport(){
  const vv=window.visualViewport;
  const kb=vv?Math.max(0,Math.round(window.innerHeight-(vv.height+vv.offsetTop))):0;
  document.documentElement.style.setProperty('--kb',kb+'px');
}
function updateMobileKeyState(){
  ['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList'].forEach(c=>{
    let on=false; try{ on=document.queryCommandState(c); }catch(e){}
    qsa('#mobileKeybar [data-k="'+c+'"]').forEach(b=>b.classList.toggle('on',!!on));
  });
}
function setEditingUI(on){
  const editing=!!on&&isMobile();
  $('app').classList.toggle('editing',editing);
  $('mobileKeybar').hidden=!editing;
  if(editing){ updateMobileKeyState(); setTimeout(syncViewport,80); }
}

/* ---------- document lifecycle ---------- */
const WELCOME_HTML='<h1>Welcome to Inkline</h1><p><i>A real word processor in your browser. Free, no account, and every change saves on this device.</i></p><h2>Write your way</h2><p>Click any line and type. Inkline starts a new page when you reach the bottom. On a phone, Flow view lets your words run edge to edge with a bottom dock and a keyboard bar.</p><ul><li><b>Format</b> with the toolbar or the phone dock: styles, fonts, colors, lists, alignment, spacing.</li><li><b>Insert</b> tables, images, links, code blocks, page breaks and a table of contents.</li><li><b>Outline</b> lists your headings so you can jump through a long document.</li><li><b>Commands</b> finds any tool: press Ctrl+Shift+P and type what you want.</li><li><b>Layout</b> sets page size, margins, header and footer, and the page theme.</li><li><b>File</b> opens Word .docx files and exports .docx, .doc, .html, .txt and Markdown.</li></ul><h2>Try it</h2><p>Select this quote. Try the keyboard bar on a phone, or Ctrl+B, Ctrl+I, and Ctrl+Z.</p><blockquote>Good writing is clear, warm, and easy to follow.</blockquote><p><br></p>';
function loadDoc(id){
  if(ready&&doc){ flushEdit(false); }
  if(id) curId=id;
  doc=docs.find(d=>d.id===curId)||docs[0];
  if(!doc){ doc=makeDoc('Untitled','<p><br></p>'); docs.unshift(doc); }
  normalizeDoc(doc); curId=doc.id;
  $('title').value=doc.title;
  lastSnapAt=Date.now();
  closeFind(true); closeModal(); selectedImg=null; savedRange=null;
  setFlow(normalizeLegacyHtml(doc.html));
  Hist.reset(collectFlow());
  updateToolbarState(); updateStatus(); syncBars(); refreshMenuChecks();
  $('stage').scrollTop=0;
}
function newDocument(){
  if(ready&&doc){ flushEdit(false); persist(); }
  const d=makeDoc('Untitled','<p><br></p>');
  docs.unshift(d); curId=d.id; loadDoc(d.id); saveDocs();
  const first=blocksAll()[0]; if(first) setCaret(first,0,{noScroll:true});
  toast('New document');
}
function reloadDocFromSync(){
  doc=docs.find(d=>d.id===curId)||docs[0]; if(!doc) return;
  curId=doc.id; normalizeDoc(doc);
  $('title').value=doc.title; lastSnapAt=Date.now(); selectedImg=null; savedRange=null;
  setFlow(normalizeLegacyHtml(doc.html)); Hist.reset(collectFlow());
  updateToolbarState(); updateStatus(); syncBars(); refreshMenuChecks();
  $('stage').scrollTop=0;
}
function applyRemoteSync(items){
  if(!Array.isArray(items)) return false;
  // A fresh device starts with only the welcome document. Drop it when the account already has other documents.
  if(docs.length===1 && docs[0].title==='Welcome to Inkline' && docs[0].html===WELCOME_HTML && items.some(it=>it&&it.doc&&!it.deleted&&it.id!==docs[0].id)) docs.length=0;
  let changed=false, curChanged=false, removedCur=false;
  items.forEach(it=>{
    if(!it||!it.id) return;
    if(it.deleted){
      const i=docs.findIndex(d=>d.id===it.id);
      if(i>=0 && (docs[i].updated||0)<=it.updated){
        if(docs[i].id===curId) removedCur=true;
        docs.splice(i,1); changed=true;
      }
      return;
    }
    const r=it.doc; if(!r) return;
    const i=docs.findIndex(d=>d.id===it.id);
    if(i<0){
      docs.push(normalizeDoc(Object.assign({},r,{id:it.id,history:[]}))); changed=true;
    } else if(it.updated>(docs[i].updated||0)){
      const old=docs[i];
      docs[i]=normalizeDoc(Object.assign({},old,r,{id:it.id,history:old.history||[]}));
      changed=true; if(it.id===curId) curChanged=true;
    }
  });
  if(changed){
    if(removedCur || !docs.some(d=>d.id===curId)){
      if(!docs.length) docs.push(makeDoc('Untitled','<p><br></p>'));
      curId=docs[0].id; reloadDocFromSync();
    } else if(curChanged) reloadDocFromSync();
    saveDocs();
  }
  return changed;
}
function openSyncDialog(){ if(window.InklineSync) window.InklineSync.openDialog(); else toast('Sync is not available in this build'); }
function syncNowAction(){ if(!window.InklineSync) return; window.InklineSync.syncNow({manual:true}).then(ok=>toast(ok?'Sync finished':'Sync did not finish')); }
function safeName(){ return (($('title').value||'Untitled').replace(/[^\w\- ]+/g,'').trim()||'Untitled').slice(0,80); }
async function explicitSave(){
  if(!doc) return;
  flushEdit(false); await persist(); toast('Saved on this device');
}
function openFileFromDevice(){ $('fileOpen').value=''; $('fileOpen').click(); }

/* ---------- import & export ---------- */
$('fileOpen').addEventListener('change',async e=>{
  const f=e.target.files&&e.target.files[0]; e.target.value=''; if(!f) return;
  try{
    if(/\.docx$/i.test(f.name)||/wordprocessingml/.test(f.type||'')){
      const buf=await f.arrayBuffer();
      const res=await IO.importDocx(buf);
      if(doc){ flushEdit(false); await persist(); }
      const p=Object.assign({},res.page||{});
      const html=sanitizeHtml(res.html)||'<p><br></p>';
      const d=makeDoc(res.title||f.name.replace(/\.[^.]+$/,''),html,p);
      d.page.header=(p.header||''); d.page.footer=(p.footer||'');
      docs.unshift(d); curId=d.id; loadDoc(d.id); saveDocs(); toast('Opened '+f.name);
    } else {
      const text=await f.text();
      const res=IO.importTextFile(f.name,text);
      if(!res){ toast('Could not read that file'); return; }
      if(doc){ flushEdit(false); await persist(); }
      const markup=/\.(doc|html?)$/i.test(f.name);
      const html=markup?sanitizeHtml(res.html):res.html;
      const d=makeDoc(res.title||f.name.replace(/\.[^.]+$/,''),html||'<p><br></p>');
      docs.unshift(d); curId=d.id; loadDoc(d.id); saveDocs(); toast('Opened '+f.name);
    }
  }catch(err){ toast('Could not open that file'+(err&&err.message?': '+err.message:'')); }
});
$('fileImage').addEventListener('change',e=>{
  const f=e.target.files&&e.target.files[0]; e.target.value=''; if(!f) return;
  handleImageFile(f);
});
$('fileRestore').addEventListener('change',async e=>{
  const f=e.target.files&&e.target.files[0]; e.target.value=''; if(!f) return;
  try{
    const data=JSON.parse(await f.text());
    let list=Array.isArray(data)?data:(data&&Array.isArray(data.docs)?data.docs:null);
    if(!list) throw new Error('not an Inkline backup');
    list=list.filter(d=>d&&typeof d==='object'&&typeof d.html==='string');
    if(!list.length) throw new Error('no documents in that file');
    if(!confirm('Restore '+list.length+' document'+(list.length===1?'':'s')+' from this backup? The documents on this device are replaced.')) return;
    docs=list.map(normalizeDoc); curId=docs[0].id; loadDoc(curId); saveDocs(); toast('Restored '+docs.length+' documents');
  }catch(err){ toast('Could not restore: '+(err&&err.message||'not an Inkline backup')); }
});
function exportDocx(){
  if(!doc) return; flushEdit(false);
  try{
    const nodes=collectFlowNodes(); const dims={};
    qsa('img',pagesEl).forEach(im=>{ const s=im.getAttribute('src'); if(s) dims[s]={w:im.naturalWidth||im.width||600,h:im.naturalHeight||im.height||400}; });
    const blob=IO.buildDocx({title:doc.title,page:doc.page,font:doc.font,fontSize:doc.fontSize,lineHeight:doc.lineHeight},nodes,dims);
    download(safeName()+'.docx',blob,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    toast('Exported '+safeName()+'.docx');
  }catch(e){ toast('Could not export .docx: '+(e&&e.message||'error')); }
}
function exportDoc(){ if(!doc) return; flushEdit(false); download(safeName()+'.doc',IO.buildWordHtml(doc.title,collectFlow()),'application/msword'); toast('Exported '+safeName()+'.doc'); }
function exportHtml(){ if(!doc) return; flushEdit(false); download(safeName()+'.html',IO.buildHtmlDocument(doc.title,collectFlow()),'text/html'); toast('Exported '+safeName()+'.html'); }
function exportTxt(){ if(!doc) return; flushEdit(false); download(safeName()+'.txt',IO.toPlainText(collectFlowNodes()),'text/plain'); toast('Exported '+safeName()+'.txt'); }
function exportMd(){ if(!doc) return; flushEdit(false); download(safeName()+'.md',IO.toMarkdown(collectFlowNodes(),doc.title),'text/markdown'); toast('Exported '+safeName()+'.md'); }
async function saveCopyHtml(){
  if(!doc) return; flushEdit(false); await persist();
  const name=safeName()+'.html'; const html=IO.buildHtmlDocument(doc.title,collectFlow());
  if(window.showSaveFilePicker){
    try{
      const h=await showSaveFilePicker({suggestedName:name,types:[{description:'HTML document',accept:{'text/html':['.html']}}]});
      const w=await h.createWritable(); await w.write(html); await w.close(); toast('Saved '+(h.name||name)); return;
    }catch(e){ if(e&&e.name==='AbortError') return; }
  }
  download(name,html,'text/html'); toast('Saved a copy as '+name);
}
function backupDocs(){
  if(!doc) return; flushEdit(false); persist();
  const data={app:'inkline-backup',version:1,exported:Date.now(),docs};
  download('inkline-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(data,null,2),'application/json');
  toast('Backup downloaded');
}
function doPrint(){ if(doc){ flushEdit(false); persist(); } window.print(); }
async function pasteFromClipboard(){
  restoreSelection();
  try{
    if(navigator.clipboard&&navigator.clipboard.read){
      const items=await navigator.clipboard.read();
      for(const it of items){
        const imgType=it.types.find(t=>t.startsWith('image/'));
        if(imgType){ const blob=await it.getType(imgType); handleImageFile(blob); return; }
        if(it.types.includes('text/html')){ const html=await (await it.getType('text/html')).text(); insertHtmlAtCaret(sanitizeHtml(html)); return; }
        if(it.types.includes('text/plain')){ const txt=await (await it.getType('text/plain')).text(); insertHtmlAtCaret(textToInsertHtml(txt)); return; }
      }
    }
  }catch(e){}
  try{ const txt=await navigator.clipboard.readText(); if(txt){ insertHtmlAtCaret(textToInsertHtml(txt)); return; } }catch(e){}
  toast('Use Ctrl+V to paste');
}

/* ---------- layout, view, tools ---------- */
function setPageSize(size){ if(!doc) return; doc.page.size=size; applyLayout(); schedulePersist(); toast('Page size: '+(size==='auto'?'automatic':PAGE_SIZES[size]?PAGE_SIZES[size].name:size)); }
function setOrient(o){ if(!doc) return; doc.page.orient=o==='landscape'?'landscape':'portrait'; applyLayout(); schedulePersist(); }
function setMargin(m){ if(!doc) return; doc.page.margin=m; applyLayout(); schedulePersist(); }
function toggleSpell(){ spellOn=!spellOn; try{ localStorage.setItem('inkline-spell',spellOn?'1':'0'); }catch(e){} bodyEls().forEach(b=>b.spellcheck=spellOn); refreshMenuChecks(); toast(spellOn?'Spell check on':'Spell check off'); }
const ZOOM_STEPS=[0.5,0.67,0.75,0.9,1,1.1,1.25,1.5,2];
function zoomBy(dir){
  const cur=layoutSnapshot?layoutSnapshot.zoom:1;
  let next;
  if(dir>0) next=ZOOM_STEPS.find(z=>z>cur+0.01)||2;
  else next=[...ZOOM_STEPS].reverse().find(z=>z<cur-0.01)||0.5;
  zoomPref=String(next); try{ localStorage.setItem('inkline-zoom',zoomPref); }catch(e){} applyLayout();
}
function setZoomPref(p){ zoomPref=p; try{ localStorage.setItem('inkline-zoom',p); }catch(e){} applyLayout(); }
function setFocus(on){ document.body.classList.toggle('focus',!!on); $('exitFocus').hidden=!on; }
async function toggleFullscreen(){
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else if(document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else { toast('Full screen is not available in this browser'); return; }
  }catch(e){ toast('Full screen was blocked by this browser'); }
}
const actions={
  new:newDocument, templates:openTemplates, open:openFileFromDevice, library:openLibrary,
  save:explicitSave, saveCopy:saveCopyHtml, backup:backupDocs, restore:()=>{ $('fileRestore').value=''; $('fileRestore').click(); },
  exportDocx, exportDoc, exportHtml, exportTxt, exportMd, print:doPrint, versions:openVersions,
  undo, redo, cut:()=>execNative('cut'), copy:()=>execNative('copy'), paste:pasteFromClipboard, selectAll:selectAllDoc,
  find:openFind, palette:openPalette, outline:toggleOutline, clearFormat:clearFormatting,
  insertTable:openTableDialog, insertImage:()=>{ $('fileImage').value=''; $('fileImage').click(); }, insertLink:openLinkDialog,
  insertCode:()=>openCodeDialog(null), insertHr, insertPageBreak, insertDate, insertToc, headerFooter:openHeaderFooter,
  listUl:()=>run('insertUnorderedList'), listOl:()=>run('insertOrderedList'), indent:()=>run('indent'), outdent:()=>run('outdent'), sup:()=>run('superscript'), sub:()=>run('subscript'),
  themes:openThemes, wordCount:openWordCount, spell:toggleSpell, pageView:toggleMobilePages, install:showInstallHelp,
  zoomIn:()=>zoomBy(1), zoomOut:()=>zoomBy(-1), zoomFit:()=>setZoomPref('fit'), zoom100:()=>setZoomPref('1'),
  focus:()=>setFocus(!document.body.classList.contains('focus')), fullscreen:toggleFullscreen,
  shortcuts:openShortcuts, about:openAbout, sync:openSyncDialog, syncNow:syncNowAction
};
/* ---------- events ---------- */
function bindEvents(){
  $('docsBtn').addEventListener('click',openLibrary);
  $('printTopBtn').addEventListener('click',doPrint);
  $('focusTopBtn').addEventListener('click',()=>setFocus(true));
  $('outlineTopBtn').addEventListener('click',toggleOutline);
  $('paletteTopBtn').addEventListener('click',openPalette);
  $('themeTopBtn').addEventListener('click',openThemes);
  $('mobileMoreBtn').addEventListener('click',openMoreSheet);
  $('exitFocus').addEventListener('click',()=>setFocus(false));
  $('saveChip').addEventListener('click',explicitSave);
  $('title').addEventListener('input',()=>{ if(doc){ doc.title=$('title').value; updateChrome(); } schedulePersist(); });
  $('title').addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.ctrlKey&&!e.metaKey){ e.preventDefault(); $('title').blur(); } });
  $('title').addEventListener('blur',()=>{ if(doc){ doc.title=($('title').value||'').trim()||'Untitled'; $('title').value=doc.title; updateChrome(); schedulePersist(); } });

  /* menus */
  function closeMenus(){ qsa('.menu.open').forEach(m=>m.classList.remove('open')); }
  qsa('.menu > button[data-menu]').forEach(btn=>{
    btn.addEventListener('click',e=>{
      e.preventDefault(); e.stopPropagation();
      const menu=btn.parentElement, was=menu.classList.contains('open'); closeMenus();
      if(!was){
        menu.classList.add('open');
        const drop=menu.querySelector('.drop'); const r=btn.getBoundingClientRect();
        const dw=drop.offsetWidth||250, dh=drop.offsetHeight||300;
        const left=Math.max(8,Math.min(r.left,window.innerWidth-dw-8));
        let top=r.bottom+4;
        if(top+dh>window.innerHeight-8&&r.top-dh-4>=8) top=r.top-dh-4;
        drop.style.left=left+'px'; drop.style.top=Math.max(8,top)+'px';
      }
    });
  });
  document.addEventListener('click',e=>{ if(!e.target.closest||!e.target.closest('.menu')) closeMenus(); });
  $('menubar').addEventListener('click',e=>{
    const b=e.target.closest('.drop button'); if(!b) return;
    closeMenus();
    if(b.dataset.act&&actions[b.dataset.act]) actions[b.dataset.act]();
    else if(b.dataset.block) setBlock(b.dataset.block);
    else if(b.dataset.size) setPageSize(b.dataset.size);
    else if(b.dataset.orient) setOrient(b.dataset.orient);
    else if(b.dataset.margin) setMargin(b.dataset.margin);
    else if(b.dataset.case) changeCase(b.dataset.case);
  });

  /* toolbar */
  const pd=(el,fn)=>{ if(el) el.addEventListener('pointerdown',e=>{ e.preventDefault(); fn(e); }); };
  qsa('#toolbar [data-cmd]').forEach(b=>{
    CMD_BUTTONS[b.dataset.cmd]=b;
    b.addEventListener('pointerdown',e=>{ e.preventDefault(); run(b.dataset.cmd); });
  });
  pd($('undoBtn'),undo); pd($('redoBtn'),redo);
  $('styleSel').addEventListener('change',e=>{ setBlock(e.target.value); });
  $('fontSel').addEventListener('change',e=>{ applyFontName(e.target.value); });
  $('sizeSel').addEventListener('change',e=>{ applyFontSize(e.target.value); });
  $('lineSel').addEventListener('change',e=>{ if(e.target.value) applyLineHeight(e.target.value); });
  $('colorPick').addEventListener('input',e=>{ $('colorSwatch').style.background=e.target.value; });
  $('colorPick').addEventListener('change',e=>{ applyColor('color',e.target.value); });
  $('hiPick').addEventListener('input',e=>{ $('hiSwatch').style.background=e.target.value; });
  $('hiPick').addEventListener('change',e=>{ applyColor('hi',e.target.value); });
  $('insertTableBtn').addEventListener('click',openTableDialog);
  $('insertImageBtn').addEventListener('click',()=>actions.insertImage());
  $('insertLinkBtn').addEventListener('click',openLinkDialog);
  $('insertCodeBtn').addEventListener('click',()=>openCodeDialog(null));
  $('pageBreakBtn').addEventListener('click',insertPageBreak);
  $('findBtn').addEventListener('click',openFind);
  $('clearFmtBtn').addEventListener('click',clearFormatting);

  /* find bar */
  $('findInput').addEventListener('input',()=>{ findState.idx=0; buildFind(true); });
  $('findInput').addEventListener('keydown',e=>{
    if(e.key==='Enter'){ e.preventDefault(); gotoMatch(findState.idx+(e.shiftKey?-1:1),true); }
    if(e.key==='Escape'){ e.preventDefault(); closeFind(false); }
  });
  $('replaceInput').addEventListener('keydown',e=>{
    if(e.key==='Enter'){ e.preventDefault(); replaceCurrent(); }
    if(e.key==='Escape'){ e.preventDefault(); closeFind(false); }
  });
  $('findNext').addEventListener('click',()=>gotoMatch(findState.idx+1,true));
  $('findPrev').addEventListener('click',()=>gotoMatch(findState.idx-1,true));
  $('caseBtn').addEventListener('click',()=>{ const on=$('caseBtn').classList.toggle('on'); $('caseBtn').setAttribute('aria-pressed',on?'true':'false'); findState.idx=0; buildFind(true); });
  $('wordBtn').addEventListener('click',()=>{ const on=$('wordBtn').classList.toggle('on'); $('wordBtn').setAttribute('aria-pressed',on?'true':'false'); findState.idx=0; buildFind(true); });
  $('replaceBtn').addEventListener('click',replaceCurrent);
  $('replaceAllBtn').addEventListener('click',replaceAllMatches);
  $('findClose').addEventListener('click',()=>closeFind(false));

  /* contextual bars */
  qsa('#tableBar [data-tbl]').forEach(b=>pd(b,()=>tableOp(b.dataset.tbl)));
  qsa('#imgBar [data-img]').forEach(b=>{
    if(b.dataset.img==='alt'||b.dataset.img==='caption') b.addEventListener('click',()=>imageOp(b.dataset.img));
    else pd(b,()=>imageOp(b.dataset.img));
  });
  $('codeLangSel').addEventListener('change',e=>{
    const pre=selectedCode; if(!pre||!pre.isConnected) return;
    const code=pre.textContent||''; const lang=e.target.value||'plain';
    pre.dataset.lang=lang; pre.dataset.langName=codeLangName(lang);
    pre.innerHTML='<code>'+highlightCode(code,lang)+'</code>';
    afterEdit(); syncBars();
  });
  $('codeEditBtn').addEventListener('click',()=>{ if(selectedCode&&selectedCode.isConnected) openCodeDialog(selectedCode); });
  $('codeWrapBtn').addEventListener('click',()=>{
    const pre=selectedCode; if(!pre||!pre.isConnected) return;
    pre.dataset.wrap=pre.dataset.wrap==='0'?'1':'0'; afterEdit(); syncBars();
  });
  $('codeCopyBtn').addEventListener('click',()=>{
    const pre=selectedCode; if(!pre||!pre.isConnected) return;
    const txt=pre.textContent||'';
    const done=()=>toast('Code copied');
    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done).catch(()=>fallbackCopy(txt,done)); }
    else fallbackCopy(txt,done);
  });
  $('codeDelBtn').addEventListener('click',()=>{
    const pre=selectedCode; if(!pre||!pre.isConnected) return;
    pre.remove(); selectedCode=null; afterEdit(); syncBars(); toast('Code block deleted');
  });

  /* outline panel */
  $('outlineClose').addEventListener('click',closeOutline);
  $('outlineList').addEventListener('click',e=>{
    const b=e.target.closest('[data-oi]'); if(!b) return;
    const hs=outlineHeadings(); const h=hs[+b.dataset.oi]; if(!h) return;
    if(isMobile()) closeOutline();
    setCaret(h,0); scrollNodeIntoView(h);
  });
  $('outlineWords').addEventListener('click',()=>{ if(isMobile()) closeOutline(); openWordCount(); });
  $('outlineVersions').addEventListener('click',()=>{ if(isMobile()) closeOutline(); openVersions(); });
  $('outlineTemplates').addEventListener('click',()=>{ if(isMobile()) closeOutline(); openTemplates(); });

  /* mobile sheets, dock, keyboard bar */
  $('sheetBackdrop').addEventListener('click',closeAllSheets);
  $('formatSheet').addEventListener('pointerdown',handleFormatPointer);
  $('formatSheet').addEventListener('click',handleFormatClick);
  $('formatSheet').addEventListener('change',e=>{
    const id=e.target&&e.target.id;
    if(id==='fsFont'){ applyFontName(e.target.value); refreshFormatSheetState(); }
    else if(id==='fsSize'){ applyFontSize(e.target.value); refreshFormatSheetState(); }
    else if(id==='fsLine'){ if(e.target.value) applyLineHeight(e.target.value); refreshFormatSheetState(); }
    else if(id==='fsColor'){ applyColor('color',e.target.value); }
    else if(id==='fsHi'){ applyColor('hi',e.target.value); }
  });
  $('moreSheet').addEventListener('click',e=>{
    const b=e.target.closest?e.target.closest('button'):null; if(!b) return;
    if(b.hasAttribute('data-sheet-close')){ closeSheets(); return; }
    const act=b.dataset.more; if(!act) return;
    closeSheets();
    if(act==='outline') openOutline();
    else if(actions[act]) actions[act]();
  });
  $('mUndo').addEventListener('click',undo);
  $('mFormat').addEventListener('click',()=>openFormatSheet('text'));
  $('mInsert').addEventListener('click',()=>openFormatSheet('insert'));
  $('mFind').addEventListener('click',()=>{ closeSheets(); openFind(); });
  $('mMore').addEventListener('click',openMoreSheet);
  qsa('#mobileKeybar [data-k]').forEach(b=>{
    b.addEventListener('pointerdown',e=>{
      e.preventDefault();
      const k=b.dataset.k; if(k==='undo') undo(); else run(k);
      updateMobileKeyState();
    });
  });
  $('keyFormat').addEventListener('pointerdown',e=>{ e.preventDefault(); });
  $('keyFormat').addEventListener('click',e=>{ e.preventDefault(); openFormatSheet('text'); });
  $('keyDone').addEventListener('click',e=>{
    e.preventDefault();
    if(document.activeElement&&document.activeElement.blur) document.activeElement.blur();
    setEditingUI(false); syncViewport();
  });
  pagesEl.addEventListener('focusin',e=>{
    if(isMobile()&&e.target&&e.target.closest&&e.target.closest('.page-body')){ setEditingUI(true); updateMobileKeyState(); }
  });
  pagesEl.addEventListener('focusout',()=>{ setTimeout(()=>{ if(!isEditing()) setEditingUI(false); },80); });

  /* page clicks: code blocks, images, contents links, links */
  pagesEl.addEventListener('pointerdown',e=>{
    const pre=e.target.closest?e.target.closest('pre.code-block'):null;
    const img=e.target.closest?e.target.closest('img'):null;
    if(pre&&pagesEl.contains(pre)){ selectCode(pre); return; }
    if(img&&pagesEl.contains(img)){ clearCodeSelection(); selectedImg=img; setTimeout(syncBars,0); return; }
    if(selectedImg){ selectedImg=null; setTimeout(syncBars,0); }
    if(selectedCode){ clearCodeSelection(); setTimeout(syncBars,0); }
  });
  pagesEl.addEventListener('dblclick',e=>{
    const pre=e.target.closest?e.target.closest('pre.code-block'):null;
    if(pre&&pagesEl.contains(pre)){ e.preventDefault(); selectCode(pre); openCodeDialog(pre); }
  });
  pagesEl.addEventListener('keydown',e=>{
    const t=e.target;
    if(t&&t.matches&&t.matches('pre.code-block')&&(e.key==='Enter'||e.key===' ')){
      e.preventDefault(); selectCode(t); openCodeDialog(t);
    }
  });
  pagesEl.addEventListener('click',e=>{
    const a=e.target.closest?e.target.closest('a[href]'):null;
    if(a&&pagesEl.contains(a)){
      const href=a.getAttribute('href')||'';
      if(href.charAt(0)==='#'){
        e.preventDefault();
        const id=href.slice(1);
        const target=id?pagesEl.querySelector('[id="'+id.replace(/"/g,'\\"')+'"]'):null;
        if(target) scrollNodeIntoView(target);
        return;
      }
      if(e.ctrlKey||e.metaKey){ e.preventDefault(); window.open(href,'_blank','noopener'); }
    }
  });

  /* zoom + modal backdrop */
  $('zoomInBtn').addEventListener('click',()=>zoomBy(1));
  $('zoomOutBtn').addEventListener('click',()=>zoomBy(-1));
  $('zoomLabel').addEventListener('click',()=>setZoomPref('fit'));
  $('modalOverlay').addEventListener('pointerdown',e=>{ if(e.target.id==='modalOverlay') closeModal(); });

  /* global keys */
  document.addEventListener('keydown',e=>{
    if(!ready) return;
    const tag=(document.activeElement&&document.activeElement.tagName)||'';
    const ttag=(e.target&&e.target.tagName)||'';
    const inInput=tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||ttag==='INPUT'||ttag==='TEXTAREA'||ttag==='SELECT';
    const mod=e.ctrlKey||e.metaKey; const k=(e.key||'').toLowerCase();
    if(e.key==='Escape'){
      if(!$('modalOverlay').hidden){ closeModal(); return; }
      if(activeSheet||outlineOpen){ closeAllSheets(); return; }
      const openMenus=qsa('.menu.open'); if(openMenus.length){ openMenus.forEach(m=>m.classList.remove('open')); return; }
      if(!$('findBar').hidden){ e.preventDefault(); closeFind(false); return; }
      if(document.body.classList.contains('focus')){ setFocus(false); return; }
      return;
    }
    if(mod&&e.shiftKey&&k==='p'){ if($('modalOverlay').hidden){ e.preventDefault(); openPalette(); } return; }
    if(mod&&e.shiftKey&&k==='o'){ if($('modalOverlay').hidden){ e.preventDefault(); toggleOutline(); } return; }
    if(mod&&k==='s'){ e.preventDefault(); explicitSave(); return; }
    if(mod&&k==='o'){ e.preventDefault(); openFileFromDevice(); return; }
    if(mod&&k==='f'){ e.preventDefault(); openFind(); return; }
    if(mod&&k==='k'){ e.preventDefault(); openLinkDialog(); return; }
    if(mod&&k==='\\'){ e.preventDefault(); clearFormatting(); return; }
    if(inInput) return;
    if(mod&&e.key==='Enter'){ if($('modalOverlay').hidden){ e.preventDefault(); insertPageBreak(); } return; }
    if(mod&&k==='z'){ e.preventDefault(); if(e.shiftKey) redo(); else undo(); return; }
    if(mod&&k==='y'){ e.preventDefault(); redo(); return; }
  });

  /* keep layout right on screen changes, printing, leaving */
  window.addEventListener('beforeprint',()=>{ if(ready&&doc){ flushEdit(false); printMode=true; applyLayout(); } });
  window.addEventListener('afterprint',()=>{ if(ready&&doc){ printMode=false; applyLayout(); } });
  window.addEventListener('resize',()=>{
    syncViewport();
    clearTimeout(resizeT);
    resizeT=setTimeout(()=>{
      if(!ready||!doc) return;
      const w=window.innerWidth;
      if(layoutSnapshot&&(layoutSnapshot.eff==='flow'||layoutSnapshot.eff==='screen')&&layoutSnapshot.vw===w){ syncBars(); return; }
      if(doc.page.size==='auto'||zoomPref==='fit'||layoutSnapshot&&(layoutSnapshot.eff==='flow'||layoutSnapshot.eff==='screen')) applyLayout();
      syncBars();
    },150);
  });
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize',syncViewport);
    window.visualViewport.addEventListener('scroll',syncViewport);
  }
  window.addEventListener('online',()=>{ updateNetChip(); toast('Back online'); });
  window.addEventListener('offline',()=>{ updateNetChip(); toast('Offline. Your work is still saved on this device.'); });
  const leave=()=>{ if(ready&&doc){ flushEdit(false); persist(); } };
  window.addEventListener('pagehide',leave);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) leave(); });
}

/* ---------- boot ---------- */
async function boot(){
  themePref=THEME_ALIASES[themePref]||themePref;
  if(!THEMES.find(t=>t.id===themePref)) themePref='white';
  document.body.dataset.theme=themePref;
  $('fontSel').innerHTML=FONTS.map(f=>'<option value="'+escAttr(f)+'">'+esc(f)+'</option>').join('');
  $('sizeSel').innerHTML=FONT_SIZES.map(s=>'<option value="'+s+'">'+s+' pt</option>').join('');
  $('codeLangSel').innerHTML=CODE_LANGS.map(l=>'<option value="'+l.id+'">'+esc(l.name)+'</option>').join('');
  try{
    const c=localStorage.getItem('inkline-color'), h=localStorage.getItem('inkline-hi');
    if(c&&colorOkay(c)){ $('colorPick').value=c; $('colorSwatch').style.background=c; }
    if(h&&colorOkay(h)){ $('hiPick').value=h; $('hiSwatch').style.background=h; }
  }catch(e){}
  try{ document.execCommand('defaultParagraphSeparator',false,'p'); }catch(e){}
  let stored=null, cur=null;
  try{ stored=await Store.get('docs'); cur=await Store.get('cur'); }catch(e){}
  if(!Array.isArray(stored)||!stored.length){
    try{
      const ls=JSON.parse(localStorage.getItem('inkline-docs')||'[]');
      if(Array.isArray(ls)&&ls.length){ stored=ls; cur=cur||localStorage.getItem('inkline-cur'); }
    }catch(e){}
  }
  if(Array.isArray(stored)&&stored.length){
    docs=stored.map(normalizeDoc);
    curId=(cur&&docs.find(d=>d.id===cur))?cur:docs[0].id;
  }
  if(!docs.length){ docs=[makeDoc('Welcome to Inkline',WELCOME_HTML)]; curId=docs[0].id; }
  if(!docs.some(d=>d.id===curId)) curId=docs[0].id;
  bindEvents();
  syncViewport();
  ready=true;
  loadDoc(curId);
  updateNetChip();
  saveDocs();
  try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{}); }catch(e){}
  if(document.fonts&&document.fonts.ready){ document.fonts.ready.then(()=>{ if(ready&&doc) reflow(); }).catch(()=>{}); }
  if(window.InklineSync) window.InklineSync.start({
    getDocs:()=>docs, applyRemote:applyRemoteSync,
    flush:()=>{ if(ready&&doc) flushEdit(false); },
    saveLocal:saveDocs, openModal, closeModal, toast
  });
  setupAutoUpdates();
}
function setupAutoUpdates(){
  if(!('serviceWorker' in navigator) || location.protocol!=='https:') return;
  const sw=navigator.serviceWorker;
  const hadController=!!sw.controller;
  let reloading=false;
  sw.addEventListener('controllerchange',()=>{
    if(!hadController||reloading) return;
    reloading=true;
    try{ if(ready&&doc){ flushEdit(false); persistMirror(); } }catch(e){}
    const saved=(ready&&doc)?Promise.resolve().then(()=>persist()).catch(()=>{}):Promise.resolve();
    Promise.race([saved,new Promise(r=>setTimeout(r,800))]).then(()=>setTimeout(()=>location.reload(),60));
  });
  sw.register('/inkline-sw.js',{updateViaCache:'none'}).then(reg=>{
    const check=()=>{ try{ reg.update().catch(()=>{}); }catch(e){} };
    check();
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden) check(); });
  }).catch(()=>{});
}
boot();
})();

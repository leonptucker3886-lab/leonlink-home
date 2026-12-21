/* Linkline Beta visual editor: edit the real page directly, with one contextual panel. */
(function(){
'use strict';
const L=window.LLShared;
if(!L)return;
const $=id=>document.getElementById(id);
const LS='leonlink_v3';
const page=$('page');

function loadState(){try{return JSON.parse(localStorage.getItem(LS)||'null')||{}}catch(e){return {}}}
let ED=L.norm(loadState());
if(location.hash.length>1){try{ED=L.norm(L.dec(location.hash.slice(1)));history.replaceState(null,'',location.pathname+location.search)}catch(e){}}

let HIST=[JSON.stringify(ED)],HI=0,histTimer=null,saveTimer=null,toastTimer=null;
let sel=null;               /* {type:'block',i} | {type:'contact'} | null */
let panelMode=null;         /* null | 'theme' | 'block' | 'contact' */
let panelIndex=-1;
let contactOpen=false;
let addOpen=false,shareOpen=false;
let dragIndex=null;

/* ---------- history + autosave ---------- */
function setSave(text,saving){const lab=$('saveLabel'),st=$('saveState');if(lab)lab.textContent=text;if(st)st.classList.toggle('saving',!!saving)}
function persistNow(){try{localStorage.setItem(LS,JSON.stringify(ED))}catch(e){}}
function updateHistoryButtons(){
  const dirty=JSON.stringify(ED)!==HIST[HI];
  $('btnUndo').disabled=HI<=0&&!dirty;
  $('btnRedo').disabled=HI>=HIST.length-1||dirty;
}
function pushHistoryNow(){
  const s=JSON.stringify(ED);
  if(s!==HIST[HI]){HIST=HIST.slice(0,HI+1);HIST.push(s);if(HIST.length>80)HIST.shift();HI=HIST.length-1}
  updateHistoryButtons();
}
function touch(immediate){
  updateHistoryButtons();
  setSave('Saving\u2026',true);
  clearTimeout(saveTimer);
  if(immediate){
    clearTimeout(histTimer);pushHistoryNow();persistNow();
    saveTimer=setTimeout(()=>setSave('Saved',false),180);
  }else{
    saveTimer=setTimeout(()=>{persistNow();setSave('Saved',false)},350);
    clearTimeout(histTimer);histTimer=setTimeout(pushHistoryNow,550);
  }
}
function goHistory(dir){
  clearTimeout(histTimer);clearTimeout(saveTimer);
  const cur=JSON.stringify(ED);
  if(dir<0){
    if(cur!==HIST[HI]){HIST=HIST.slice(0,HI+1);HIST.push(cur);HI=HIST.length-1}
    if(HI<=0){updateHistoryButtons();return}
    HI--;
  }else{
    if(cur!==HIST[HI]||HI>=HIST.length-1){updateHistoryButtons();return}
    HI++;
  }
  ED=L.norm(JSON.parse(HIST[HI]));
  persistNow();setSave('Saved',false);
  sel=null;
  if(panelMode==='block'||panelMode==='contact'){panelMode=null;panelIndex=-1;setPanelOpen(false);$('panelBody').innerHTML=''}
  if(panelMode==='theme')renderPanel();
  renderCanvas();updateHistoryButtons();
}
window.addEventListener('beforeunload',persistNow);

/* ---------- small helpers ---------- */
function toast(msg){const t=$('toast');if(!t)return;t.textContent=msg;t.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('on'),2600)}
function resize(file,max,cb){
  if(!file)return;
  const r=new FileReader();
  r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.82))};im.onerror=()=>toast('That image could not be read.');im.src=r.result};
  r.onerror=()=>toast('That file could not be read.');
  r.readAsDataURL(file);
}
function shareUrl(){return new URL('../p/',location.href).href+'#'+L.enc(ED)}
async function copyText(text,msg){
  try{await navigator.clipboard.writeText(text);toast(msg)}
  catch(e){window.prompt('Copy this link:',text)}
}
function readEditable(el){
  /* textContent keeps the case the user typed, even when the theme uppercases the heading. */
  if(el.dataset.profile==='bio')return el.innerText.replace(/\r/g,'');
  return (el.textContent||'').replace(/\r?\n/g,' ');
}
function placeCaretEnd(el){
  try{const r=document.createRange();r.selectNodeContents(el);r.collapse(false);const s=window.getSelection();s.removeAllRanges();s.addRange(r)}catch(e){}
}

/* ---------- canvas ---------- */
function editorInner(){
  const name=L.esc(ED.name),title=L.esc(ED.title),bio=L.esc(ED.bio);
  const profile=`<header class="ll-profile"><button class="ll-avatar ed-avatar" id="avatar" type="button" title="Change photo" aria-label="Change photo">${L.avatarHTML(ED,true)}<span class="ed-avatar-tip">Change photo</span></button><h1 class="ll-name" contenteditable="plaintext-only" spellcheck="false" data-profile="name" data-ph="Your name">${name}</h1><p class="ll-title" contenteditable="plaintext-only" spellcheck="false" data-profile="title" data-ph="What you do">${title}</p><p class="ll-bio" contenteditable="plaintext-only" spellcheck="false" data-profile="bio" data-ph="Add a short bio">${bio}</p></header>`;

  const blocks=ED.links.map((l,i)=>{
    const selected=!!(sel&&sel.type==='block'&&sel.i===i);
    const sch=!L.live(l);
    return `<div class="ed-block${selected?' selected':''}${sch?' is-sched':''}" data-i="${i}" data-type="${L.esc(l.type)}">`+
      `<span class="ed-grip" draggable="true" title="Drag to reorder" aria-hidden="true">${L.UI.drag}</span>`+
      `<div class="ed-tools" role="group" aria-label="Block actions">`+
        `<button type="button" data-act="up" title="Move up" aria-label="Move up" ${i===0?'disabled':''}>${L.UI.up}</button>`+
        `<button type="button" data-act="down" title="Move down" aria-label="Move down" ${i===ED.links.length-1?'disabled':''}>${L.UI.down}</button>`+
        `<button type="button" data-act="dup" title="Duplicate" aria-label="Duplicate">${L.UI.dup}</button>`+
        `<button type="button" data-act="settings" title="Block settings" aria-label="Block settings">${L.UI.sliders}</button>`+
        `<button type="button" data-act="del" class="danger" title="Delete" aria-label="Delete">${L.UI.trash}</button>`+
      `</div>`+
      (sch?'<span class="ed-sched">Scheduled</span>':'')+
      L.blockHTML(l,i,{edit:true})+
    `</div>`;
  }).join('');

  const list=blocks?`<nav class="ll-links" id="edLinks">${blocks}</nav>`:
    `<div class="ed-empty"><span class="ed-empty-ic">${L.UI.plus}</span><b>No blocks yet</b><span>Add a link, header, video, gallery, map or contact button. It shows up right here.</span></div>`;

  const contactVisible=!!((sel&&sel.type==='contact')||contactOpen||ED.email||ED.phone);
  let contact='';
  if(contactVisible){
    const csel=!!(sel&&sel.type==='contact');
    contact=`<div class="ed-block ed-contact-block${csel?' selected':''}" data-contact="1">`+
      `<div class="ed-tools" role="group" aria-label="Contact button actions">`+
        `<button type="button" data-contact-act="settings" title="Contact settings" aria-label="Contact settings">${L.UI.sliders}</button>`+
        `<button type="button" data-contact-act="del" class="danger" title="Remove contact button" aria-label="Remove contact button">${L.UI.trash}</button>`+
      `</div>`+
      `<div class="ll-actions"><button class="ll-save" type="button">${L.UI.user}<span>Save contact</span></button></div>`+
    `</div>`;
  }

  const add=`<div class="ed-add-wrap"><button class="ed-add-btn" id="addBlockBtn" type="button">${L.UI.plus}<span>Add block</span></button></div>`;
  const built=`<a class="ll-built" id="edBuilt" href="#" title="Branding is in Share"><i></i>Built with <b>Linkline Beta</b></a>`;
  return profile+list+contact+add+built;
}

function renderCanvas(opts){
  opts=opts||{};
  const keep=opts.keepScroll?page.scrollTop:null;
  const T=L.applyTheme(page,ED);
  page.classList.add('ll-editing');
  page.innerHTML='<div class="ll-pattern"></div><div class="ll-inner">'+editorInner()+'</div>';
  L.setPattern(page.querySelector('.ll-pattern'),T);
  if(keep!=null)page.scrollTop=keep;
  const b=page.querySelector('#edBuilt');
  if(b){
    const ok=!!(ED.hideBadge&&L.proOk(ED.pro,()=>{const x=page.querySelector('#edBuilt');if(x)x.classList.add('off')}));
    b.classList.toggle('off',ok);
  }
}
function applyThemeOnly(){
  const T=L.applyTheme(page,ED);
  L.setPattern(page.querySelector('.ll-pattern'),T);
  const b=page.querySelector('#edBuilt');
  if(b){const ok=!!(ED.hideBadge&&L.proOk(ED.pro,()=>{const x=page.querySelector('#edBuilt');if(x)x.classList.add('off')}));b.classList.toggle('off',ok)}
}
function updateSelectionClasses(){
  page.querySelectorAll('.ed-block').forEach(el=>{
    const isBlock=!!(sel&&sel.type==='block'&&!el.dataset.contact&&+el.dataset.i===sel.i);
    const isContact=!!(sel&&sel.type==='contact'&&el.dataset.contact);
    el.classList.toggle('selected',isBlock||isContact);
  });
}
function select(next){
  sel=next||null;
  updateSelectionClasses();
}
/* ---------- selection + panel plumbing ---------- */
function setPanelOpen(open){document.body.classList.toggle('panel-open',!!open);$('panel').setAttribute('aria-hidden',open?'false':'true')}
function closePanel(){panelMode=null;panelIndex=-1;contactOpen=false;setPanelOpen(false);$('panelBody').innerHTML='';}
function openTheme(){
  if(panelMode==='theme'&&document.body.classList.contains('panel-open')){closePanel();return}
  panelMode='theme';panelIndex=-1;select(null);renderPanel();setPanelOpen(true);$('panel').scrollTop=0;
}
function openInspector(i,opts){
  opts=opts||{};
  if(i==='contact'){panelMode='contact';panelIndex=-1;contactOpen=true;select({type:'contact'});}
  else{i=+i;if(!ED.links[i])return;panelMode='block';panelIndex=i;select({type:'block',i});}
  renderPanel();setPanelOpen(true);$('panel').scrollTop=0;
  if(opts.focus)setTimeout(()=>{const el=$('panel').querySelector(opts.focus);if(el)el.focus()},40);
}
function renderPanel(){
  const target=$('panel'),body=$('panelBody');
  const keep=(target._mode===panelMode&&target._idx===panelIndex)?target.scrollTop:0;
  let html='';
  if(panelMode==='theme')html=themePanelHTML();
  else if(panelMode==='block')html=blockPanelHTML(panelIndex);
  else if(panelMode==='contact')html=contactPanelHTML();
  body.innerHTML=html;target.scrollTop=keep;target._mode=panelMode;target._idx=panelIndex;
}

/* ---------- block actions ---------- */
function remapSelection(from,to){
  if(sel&&sel.type==='block'&&sel.i===from)sel.i=to;
  if(panelMode==='block'&&panelIndex===from)panelIndex=to;
}
function doAct(act,i){
  const Ls=ED.links;if(!Ls[i])return;
  if(act==='settings'){openInspector(i,{noFocus:true});return}
  if(act==='up'&&i>0){[Ls[i-1],Ls[i]]=[Ls[i],Ls[i-1]];remapSelection(i,i-1);touch(true);renderCanvas({keepScroll:true});if(panelMode==='block')renderPanel();return}
  if(act==='down'&&i<Ls.length-1){[Ls[i+1],Ls[i]]=[Ls[i],Ls[i+1]];remapSelection(i,i+1);touch(true);renderCanvas({keepScroll:true});if(panelMode==='block')renderPanel();return}
  if(act==='dup'){
    const copy=JSON.parse(JSON.stringify(Ls[i]));Ls.splice(i+1,0,copy);
    sel={type:'block',i:i+1};if(panelMode==='block')panelIndex=i+1;
    touch(true);renderCanvas({keepScroll:true});if(panelMode==='block')renderPanel();
    toast('Block duplicated. Undo removes the copy.');return;
  }
  if(act==='del'){
    Ls.splice(i,1);
    if(panelMode==='block'&&panelIndex===i)closePanel();
    else if(panelMode==='block'&&panelIndex>i){panelIndex--;renderPanel()}
    if(sel&&sel.type==='block'){if(sel.i===i)sel=null;else if(sel.i>i)sel.i--}
    touch(true);renderCanvas({keepScroll:true});
    toast('Block deleted. Undo brings it back.');return;
  }
}
function doContactAct(act){
  if(act==='settings'){openInspector('contact',{noFocus:true});return}
  if(act==='del'){
    ED.email='';ED.phone='';contactOpen=false;select(null);closePanel();
    touch(true);renderCanvas({keepScroll:true});toast('Contact button removed. Undo brings it back.');
  }
}

/* ---------- canvas clicks, toolbar, drag, inline text ---------- */
page.addEventListener('click',function(e){
  const t=e.target;if(!(t instanceof Element))return;
  if(t.closest('#avatar')){e.preventDefault();$('avatarFile').click();return}
  if(t.closest('#edBuilt')){e.preventDefault();openShare();return}
  if(t.closest('#addBlockBtn')){e.preventDefault();toggleAdd(true);return}
  const ab=t.closest('[data-act]');
  if(ab){e.preventDefault();e.stopPropagation();const b=ab.closest('.ed-block[data-i]');if(b)doAct(ab.dataset.act,+b.dataset.i);return}
  const cab=t.closest('[data-contact-act]');
  if(cab){e.preventDefault();e.stopPropagation();doContactAct(cab.dataset.contactAct);return}
  const ce=t.closest('[contenteditable]');
  const blockEl=t.closest('.ed-block[data-i]');
  if(blockEl){
    const i=+blockEl.dataset.i;
    if(panelMode==='theme')closePanel();
    if(!sel||sel.type!=='block'||sel.i!==i)select({type:'block',i});
    if(ce){if(panelMode==='block'&&panelIndex!==i)openInspector(i,{noFocus:true});return}
    if(e.detail>=2||window.innerWidth>=980)openInspector(i,{noFocus:true});
    return;
  }
  const cEl=t.closest('.ed-contact-block');
  if(cEl){
    if(panelMode==='theme')closePanel();
    select({type:'contact'});
    if(!ce)openInspector('contact',{noFocus:true});
    return;
  }
  if(ce&&ce.dataset.profile){
    if(panelMode)closePanel();
    if(sel)select(null);
    return;
  }
  select(null);
  if(panelMode)closePanel();
});

page.addEventListener('focusin',function(e){
  const ce=e.target.closest&&e.target.closest('[contenteditable]');if(!ce)return;
  const block=ce.closest('.ed-block[data-i]');
  if(block){
    const i=+block.dataset.i;
    if(!sel||sel.type!=='block'||sel.i!==i)select({type:'block',i});
    if(panelMode==='block'&&panelIndex!==i)openInspector(i,{noFocus:true});
  }else if(ce.dataset.profile){if(sel)select(null)}
});

page.addEventListener('input',function(e){
  const el=e.target.closest&&e.target.closest('[contenteditable]');if(!el)return;
  const val=readEditable(el);
  if(el.dataset.profile){
    const k=el.dataset.profile;ED[k]=val;
    if(panelMode==='contact'&&k==='name')syncPanelValue('name',val);
    touch(false);
  }else if(el.dataset.field){
    const b=el.closest('.ed-block[data-i]');if(!b)return;const i=+b.dataset.i;if(!ED.links[i])return;
    ED.links[i][el.dataset.field]=val;touch(false);syncPanelValue(el.dataset.field,val,i);
  }
});

page.addEventListener('keydown',function(e){
  const el=e.target.closest&&e.target.closest('[contenteditable]');if(!el)return;
  if(e.key==='Escape'){e.preventDefault();el.blur();return}
  if(e.key==='Enter'&&el.dataset.profile!=='bio'){e.preventDefault();el.blur()}
});
page.addEventListener('paste',function(e){
  const el=e.target.closest&&e.target.closest('[contenteditable]');if(!el)return;
  e.preventDefault();
  const raw=(e.clipboardData||window.clipboardData).getData('text')||'';
  const clean=el.dataset.profile==='bio'?raw.replace(/\r/g,''):raw.replace(/\s*\n\s*/g,' ');
  try{document.execCommand('insertText',false,clean)}catch(x){}
});
page.addEventListener('focusout',function(e){
  const el=e.target.closest&&e.target.closest('[contenteditable]');if(!el)return;
  setTimeout(()=>{if(sel&&sel.type==='block'){if(!page.querySelector('.ed-block.selected'))updateSelectionClasses()}},0);
});

/* ---------- drag to reorder (desktop) + arrow buttons (all devices) ---------- */
function clearDropMarks(){page.querySelectorAll('.drop-before,.drop-after').forEach(x=>x.classList.remove('drop-before','drop-after'))}
function movedIndex(idx,from,to){
  if(idx===from)return to;
  if(from<to&&idx>from&&idx<=to)return idx-1;
  if(from>to&&idx>=to&&idx<from)return idx+1;
  return idx;
}
page.addEventListener('dragstart',function(e){
  const grip=e.target.closest&&e.target.closest('.ed-grip');if(!grip){e.preventDefault();return}
  const block=grip.closest('.ed-block[data-i]');if(!block){e.preventDefault();return}
  dragIndex=+block.dataset.i;block.classList.add('dragging');
  try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(dragIndex))}catch(x){}
});
page.addEventListener('dragover',function(e){
  if(dragIndex===null)return;e.preventDefault();
  const block=e.target.closest&&e.target.closest('.ed-block[data-i]');
  clearDropMarks();
  if(!block||block.classList.contains('dragging'))return;
  const r=block.getBoundingClientRect();const after=e.clientY>r.top+r.height/2;
  block.classList.add(after?'drop-after':'drop-before');
});
page.addEventListener('drop',function(e){
  if(dragIndex===null)return;e.preventDefault();
  const block=e.target.closest&&e.target.closest('.ed-block[data-i]');if(!block)return;
  const r=block.getBoundingClientRect();const after=e.clientY>r.top+r.height/2;
  const from=dragIndex;let to=+block.dataset.i+(after?1:0);
  if(from<to)to--;
  dragIndex=null;clearDropMarks();page.querySelectorAll('.dragging').forEach(x=>x.classList.remove('dragging'));
  if(to===from||to<0||to>=ED.links.length)return;
  const [m]=ED.links.splice(from,1);ED.links.splice(to,0,m);
  if(sel&&sel.type==='block')sel.i=movedIndex(sel.i,from,to);
  if(panelMode==='block')panelIndex=movedIndex(panelIndex,from,to);
  touch(true);renderCanvas({keepScroll:true});if(panelMode==='block')renderPanel();
});
page.addEventListener('dragend',function(){
  dragIndex=null;clearDropMarks();page.querySelectorAll('.dragging').forEach(x=>x.classList.remove('dragging'));
});

/* ---------- avatar ---------- */
$('avatarFile').addEventListener('change',function(e){
  const f=e.target.files&&e.target.files[0];if(!f)return;
  resize(f,400,d=>{ED.avatar=d;touch(true);renderCanvas({keepScroll:true});toast('Photo updated.')});
  e.target.value='';
});

/* ---------- device switch ---------- */
function setDevice(dev){
  const desktop=dev==='desktop';
  document.body.classList.toggle('device-desktop',desktop);
  document.body.classList.toggle('device-phone',!desktop);
  $('devPhone').classList.toggle('on',!desktop);
  $('devDesktop').classList.toggle('on',desktop);
  try{localStorage.setItem('linkline_device',desktop?'desktop':'phone')}catch(e){}
}
$('devPhone').addEventListener('click',()=>setDevice('phone'));
$('devDesktop').addEventListener('click',()=>setDevice('desktop'));

/* ---------- theme panel ---------- */
function themePanelHTML(){
  const T=L.resolve(ED),th=L.THEMES[ED.theme],c=ED.custom;
  const rawHex=/^#[0-9a-f]{6}$/i.test(c.accent||'')?c.accent:(/^#[0-9a-f]{6}$/i.test(th.accent)?th.accent:'#8ab4ff');
  L.loadFonts(Object.keys(L.GF));
  const cards=Object.entries(L.THEMES).map(([k,t])=>`<button type="button" class="theme-card${k===ED.theme?' on':''}" data-theme="${k}" style="background:${t.bg};color:${t.text};font-family:${L.esc(t.head)}"><span class="tc-top"><i style="background:${t.accent}"></i><b style="color:${t.accent}">${L.esc(t.n)}</b></span><small style="color:${t.muted}">${L.esc(t.d||'')}</small><span class="tc-bars"><span style="background:${t.btn};border-color:${t.line}"></span><span style="background:${t.surface};border-color:${t.line}"></span><span style="background:${t.accent};border-color:transparent"></span></span></button>`).join('');
  const seg=(attr,val,items)=>`<div class="seg">${items.map(([v,label])=>`<button type="button" data-${attr}="${v}" class="${(val||'')===v?'on':''}">${label}</button>`).join('')}</div>`;
  const fonts=Object.keys(L.GF).map(f=>`<option value="${L.esc(f)}" ${c.font===f?'selected':''}>${L.esc(f)}</option>`).join('');
  return `<div class="panel-head"><div><span class="panel-kicker">Look &amp; feel</span><h2>Theme</h2></div><button class="panel-x" type="button" data-close-panel aria-label="Close">${L.UI.close}</button></div>`+
    `<p class="panel-sub">Pick a theme. The page changes as you click. Fine-tune below if you want.</p>`+
    `<div class="theme-grid">${cards}</div>`+
    `<div class="panel-section"><h3>Fine-tune</h3>`+
      `<label class="field"><span>Accent colour</span><div class="color-row"><input type="color" id="tAccent" value="${rawHex}" aria-label="Accent colour"><input type="text" id="tAccentHex" value="${rawHex.toUpperCase()}" maxlength="7" spellcheck="false" aria-label="Accent colour hex"></div></label>`+
      `<label class="field"><span>Font</span><select id="tFont"><option value="">Theme default</option>${fonts}</select></label>`+
      `<div class="field"><span>Button shape</span>${seg('shape',c.shape,[['','Theme'],['square','Square'],['rounded','Rounded'],['pill','Pill']])}</div>`+
      `<div class="field"><span>Button style</span>${seg('fill',c.fill,[['','Glass'],['filled','Filled'],['outline','Outline']])}</div>`+
      `<button class="btn-subtle" type="button" id="resetCustom">${L.UI.undo}Reset to theme defaults</button>`+
    `</div>`;
}
function syncAccentInputs(){
  const th=L.THEMES[ED.theme],c=ED.custom;
  const hx=/^#[0-9a-f]{6}$/i.test(c.accent||'')?c.accent:(/^#[0-9a-f]{6}$/i.test(th.accent)?th.accent:'#8ab4ff');
  const a=$('tAccent'),h=$('tAccentHex');
  if(a&&document.activeElement!==a)a.value=hx;
  if(h&&document.activeElement!==h)h.value=hx.toUpperCase();
}
function setTheme(k){
  if(!L.THEMES[k])return;
  ED.theme=k;ED.custom.accent='';applyThemeOnly();touch(true);
  const p=$('panel');p.querySelectorAll('[data-theme]').forEach(b=>b.classList.toggle('on',b.dataset.theme===k));
  syncAccentInputs();
}
function setAccent(v){
  if(!/^#[0-9a-f]{6}$/i.test(v))return;
  ED.custom.accent=v;applyThemeOnly();touch(false);
  const h=$('tAccentHex'),c=$('tAccent');
  if(h&&document.activeElement!==h)h.value=v.toUpperCase();
  if(c&&document.activeElement!==c)c.value=v;
}
function setCustom(attr,val){
  ED.custom[attr]=val;applyThemeOnly();touch(true);
  const p=$('panel');p.querySelectorAll('[data-'+attr+']').forEach(b=>b.classList.toggle('on',b.dataset[attr]===val));
}
function resetCustom(){ED.custom={accent:'',font:'',shape:'',fill:''};applyThemeOnly();touch(true);renderPanel()}
/* ---------- inspector panels ---------- */
const TYPE_META={
  link:['Link',L.UI.link,'Edit the words right on the page, or change the destination and icon here.'],
  header:['Section header',L.UI.head,'A heading that splits your links into groups.'],
  embed:['Video or audio',L.UI.play,'Paste a YouTube or Spotify link. It plays right on the page.'],
  gallery:['Image gallery',L.UI.img,'Show up to 8 photos in a swipeable row.'],
  map:['Map',L.IC.pin,'Show a map for an address.'],
  contact:['Save contact button',L.UI.user,'Adds a button that saves your name, email and phone as a contact card. It only shows when email or phone is filled in.']
};
function fld(label,name,value,ph,type,max){
  return `<label class="field"><span>${label}</span><input type="${type||'text'}" data-p="${name}" value="${L.esc(value)}" placeholder="${L.esc(ph||'')}" ${max?`maxlength="${max}"`:''} spellcheck="false"></label>`;
}
function dateFld(label,name,value){
  return `<label class="field"><span>${label}</span><input type="date" data-p="${name}" value="${L.esc(value)}"></label>`;
}
function sortActions(i){
  return `<div class="panel-actions">`+
    `<button type="button" data-pact="up" ${i===0?'disabled':''}>${L.UI.up}<span>Move up</span></button>`+
    `<button type="button" data-pact="down" ${i===ED.links.length-1?'disabled':''}>${L.UI.down}<span>Move down</span></button>`+
    `<button type="button" data-pact="dup">${L.UI.dup}<span>Duplicate</span></button>`+
    `<button type="button" data-pact="del" class="danger">${L.UI.trash}<span>Delete</span></button>`+
  `</div>`;
}
function blockPanelHTML(i){
  const l=ED.links[i];if(!l)return '';
  const meta=TYPE_META[l.type]||TYPE_META.link;
  let fields='';
  if(l.type==='link'){
    fields=fld('Title','t',l.t,'e.g. Book a call',undefined,200)+fld('URL','u',l.u,'e.g. calendly.com/you','url',2000)+fld('Subtitle','s',l.s,'e.g. 30 minutes, free',undefined,200)+
      `<div class="field"><span>Icon</span><div class="icon-grid">${Object.keys(L.IC).map(k=>`<button type="button" class="icon-btn small${l.i===k?' on':''}" data-icon="${k}" title="${L.esc(L.PRO_LABELS[k]||k)}" aria-label="${L.esc(L.PRO_LABELS[k]||k)}" aria-pressed="${l.i===k?'true':'false'}">${L.IC[k]}</button>`).join('')}</div></div>`+
      `<div class="field"><span>Thumbnail<small>optional</small></span>`+
        (l.thumb?`<div class="thumb-row"><img src="${l.thumb}" alt=""><button type="button" class="btn-subtle danger" data-rm-thumb>Remove</button></div>`:'')+
        `<label class="btn upload"><input type="file" accept="image/*" data-upload="thumb">${l.thumb?'Replace image':'Upload image'}</label>`+
      `</div>`+
      `<label class="toggle"><input type="checkbox" data-p="f" ${l.f?'checked':''}><span>Featured link (larger, highlighted)</span></label>`;
  }else if(l.type==='header'){
    fields=fld('Heading','t',l.t,'e.g. Services',undefined,120);
  }else if(l.type==='embed'){
    fields=fld('Video or audio URL','u',l.u,'YouTube or Spotify link','url',2000)+`<p class="warn${l.u&&!L.embedUrl(l.u)?' on':''}" id="embedWarn">That does not look like a YouTube or Spotify link yet.</p>`+fld('Caption','t',l.t,'Optional',undefined,200);
  }else if(l.type==='gallery'){
    const imgs=l.imgs||[];
    fields=`<div class="field"><span>Images<small>${imgs.length} / 8</small></span>`+
      (imgs.length?`<div class="gallery-grid">${imgs.map((s,k)=>`<span><img src="${s}" alt=""><button type="button" data-rm-img="${k}" aria-label="Remove image ${k+1}">${L.UI.close}</button></span>`).join('')}</div>`:'')+
      (imgs.length<8?`<label class="btn upload"><input type="file" accept="image/*" multiple data-upload="imgs">${imgs.length?'Add more images':'Add images'}</label>`:'')+
      `</div>`+fld('Caption','t',l.t,'Optional',undefined,200);
  }else if(l.type==='map'){
    fields=fld('Address','addr',l.addr,'e.g. 1 Main St, Boston',undefined,300)+fld('Label','t',l.t,'Optional',undefined,200);
  }
  const sched=l.type==='header'?'':`<details class="panel-details" ${l.start||l.end?'open':''}><summary>Schedule <span>${l.start||l.end?'On':'Off'}</span></summary><div class="row2">${dateFld('Show from','start',l.start)}${dateFld('Hide after','end',l.end)}</div><p class="hint">Show this block only between these dates. Leave both blank to always show it.</p></details>`;
  return `<div class="panel-head"><div><span class="panel-kicker">Selected block</span><h2>${meta[0]}</h2></div><button class="panel-x" type="button" data-close-panel aria-label="Close">${L.UI.close}</button></div>`+
    `<p class="panel-sub">${meta[2]}</p>`+fields+sched+sortActions(i);
}
function contactPanelHTML(){
  const m=TYPE_META.contact;
  return `<div class="panel-head"><div><span class="panel-kicker">Selected block</span><h2>${m[0]}</h2></div><button class="panel-x" type="button" data-close-panel aria-label="Close">${L.UI.close}</button></div>`+
    `<p class="panel-sub">${m[2]}</p>`+
    `<label class="field"><span>Name</span><input type="text" data-cf="name" value="${L.esc(ED.name)}" maxlength="80" spellcheck="false"></label>`+
    `<label class="field"><span>Email</span><input type="email" data-cf="email" value="${L.esc(ED.email)}" placeholder="you@company.com" maxlength="160" spellcheck="false"></label>`+
    `<label class="field"><span>Phone</span><input type="tel" data-cf="phone" value="${L.esc(ED.phone)}" placeholder="+1 555 000 0000" maxlength="60" spellcheck="false"></label>`+
    `<div class="panel-actions"><button type="button" class="danger wide" data-contact-act="del">${L.UI.trash}<span>Remove contact button</span></button></div>`;
}
function syncPanelValue(field,val,i){
  const body=$('panelBody');if(!body)return;
  if(panelMode==='block'&&(i==null||i===panelIndex)){
    const el=body.querySelector('[data-p="'+field+'"]');if(el&&el!==document.activeElement)el.value=val;
  }else if(panelMode==='contact'&&field==='name'){
    const el=body.querySelector('[data-cf="name"]');if(el&&el!==document.activeElement)el.value=val;
  }
}
function updatePanelField(field,value,immediate){
  if(panelMode!=='block')return;
  const l=ED.links[panelIndex];if(!l)return;
  if(field==='f'){l.f=value?1:0}
  else if(field==='i'){if(!L.IC[value])return;l.i=value}
  else if(['t','s','u','addr','start','end'].includes(field)){l[field]=String(value)}
  else return;
  touch(immediate);renderCanvas({keepScroll:true});
  if(field==='u'&&l.type==='embed'){
    const w=$('panelBody').querySelector('#embedWarn');if(w)w.classList.toggle('on',!!(l.u&&!L.embedUrl(l.u)));
  }
}
function updateContactField(field,value,immediate){
  if(!['name','email','phone'].includes(field))return;
  ED[field]=String(value);touch(immediate);renderCanvas({keepScroll:true});
}
function handleUpload(el,up){
  const l=ED.links[panelIndex];if(!l)return;
  const files=[...(el.files||[])];
  if(up==='thumb'&&files[0]){
    resize(files[0],200,d=>{const target=ED.links[panelIndex];if(!target)return;target.thumb=d;touch(true);renderCanvas({keepScroll:true});renderPanel();toast('Thumbnail updated.')});
  }else if(up==='imgs'&&files.length){
    const room=Math.max(0,8-l.imgs.length);if(!room){toast('A gallery holds up to 8 images.');el.value='';return}
    const use=files.slice(0,room);if(files.length>room)toast('Added '+room+' images. A gallery holds up to 8.');
    let done=0;
    use.forEach(f=>resize(f,900,d=>{const target=ED.links[panelIndex];if(target)target.imgs.push(d);done++;if(done===use.length){touch(true);renderCanvas({keepScroll:true});renderPanel()}}));
  }
  el.value='';
}

$('panel').addEventListener('input',function(e){
  const el=e.target;
  if(el.id==='tAccent'){setAccent(el.value);return}
  if(el.id==='tAccentHex'){const v=el.value.trim();if(/^#[0-9a-f]{6}$/i.test(v))setAccent(v);return}
  if(el.dataset.p){if(el.type==='checkbox')return;updatePanelField(el.dataset.p,el.value,false);return}
  if(el.dataset.cf){updateContactField(el.dataset.cf,el.value,false);return}
});
$('panel').addEventListener('change',function(e){
  const el=e.target;
  if(el.id==='tFont'){ED.custom.font=el.value;applyThemeOnly();touch(true);return}
  if(el.dataset.p&&el.type==='checkbox'){updatePanelField(el.dataset.p,el.checked,true);return}
  if(el.dataset.p&&el.type==='date'){updatePanelField(el.dataset.p,el.value,true);return}
  if(el.dataset.upload){handleUpload(el,el.dataset.upload);return}
});
$('panel').addEventListener('click',function(e){
  const t=e.target.closest&&e.target.closest('button');if(!t)return;
  if(t.hasAttribute('data-close-panel')){closePanel();return}
  if(t.dataset.theme){setTheme(t.dataset.theme);return}
  if(t.hasAttribute('data-shape')){setCustom('shape',t.getAttribute('data-shape'));return}
  if(t.hasAttribute('data-fill')){setCustom('fill',t.getAttribute('data-fill'));return}
  if(t.id==='resetCustom'){resetCustom();return}
  if(t.dataset.icon){
    const l=ED.links[panelIndex];if(!l||!L.IC[t.dataset.icon])return;
    l.i=t.dataset.icon;touch(true);renderCanvas({keepScroll:true});
    $('panelBody').querySelectorAll('[data-icon]').forEach(b=>{b.classList.toggle('on',b.dataset.icon===l.i);b.setAttribute('aria-pressed',b.dataset.icon===l.i?'true':'false')});
    return;
  }
  if(t.hasAttribute('data-rm-thumb')){const l=ED.links[panelIndex];if(l){l.thumb='';touch(true);renderCanvas({keepScroll:true});renderPanel()}return}
  if(t.hasAttribute('data-rm-img')){const l=ED.links[panelIndex];if(l){l.imgs.splice(+t.dataset.rmImg,1);touch(true);renderCanvas({keepScroll:true});renderPanel()}return}
  if(t.dataset.pact){doAct(t.dataset.pact,panelIndex);return}
  if(t.dataset.contactAct){doContactAct(t.dataset.contactAct);return}
});
/* ---------- add-block dock ---------- */
function toggleAdd(open){
  addOpen=!!open;
  $('addDock').classList.toggle('on',addOpen);
  $('addDock').setAttribute('aria-hidden',addOpen?'false':'true');
  $('scrim').classList.toggle('on',addOpen);
}
function addBlock(type){
  toggleAdd(false);
  const fromBlock=sel&&sel.type==='block'&&ED.links[sel.i]?sel.i+1:ED.links.length;
  if(panelMode)closePanel();
  if(type==='contact'){
    contactOpen=true;select({type:'contact'});
    renderCanvas({keepScroll:true});
    openInspector('contact',{focus:'[data-cf="email"]'});
    toast('Add an email or phone to show the Save contact button.');
    return;
  }
  const nb=L.newBlock(type);
  ED.links.splice(fromBlock,0,nb);
  sel={type:'block',i:fromBlock};
  touch(true);renderCanvas({keepScroll:true});
  const newEl=page.querySelector('.ed-block[data-i="'+fromBlock+'"]');
  if(newEl&&newEl.scrollIntoView)newEl.scrollIntoView({block:'nearest',behavior:'smooth'});
  if(type==='link'||type==='header'){
    if(window.innerWidth>=980)openInspector(fromBlock,{noFocus:true});
    const titleEl=newEl&&newEl.querySelector('[contenteditable][data-field="t"]');
    if(titleEl){titleEl.focus({preventScroll:true});placeCaretEnd(titleEl)}
  }else{
    const focus=type==='embed'?'[data-p="u"]':type==='map'?'[data-p="addr"]':null;
    openInspector(fromBlock,{focus:focus});
    if(type==='gallery')toast('Add up to 8 images in the panel.');
  }
}
$('addDock').addEventListener('click',function(e){
  const t=e.target.closest&&e.target.closest('[data-close-add]');if(t){toggleAdd(false);return}
  const b=e.target.closest&&e.target.closest('[data-addtype]');if(!b)return;
  addBlock(b.dataset.addtype);
});
$('scrim').addEventListener('click',()=>toggleAdd(false));

/* ---------- share, export, backup, premium ---------- */
function drawQR(){
  const c=$('qrc');const ok=L.QR.draw(c,shareUrl(),{px:640});
  $('qrmsg').textContent=ok?'Scan to open your page. Point an NFC card at the same link.':'This page has too much data for a QR code. Remove an image or two, then try again.';
  c.style.display=ok?'':'none';$('qrDl').disabled=!ok;
}
function openShare(){
  if(addOpen)toggleAdd(false);
  if(panelMode)closePanel();
  shareOpen=true;
  const m=$('shareModal');m.classList.add('on');m.setAttribute('aria-hidden','false');
  $('shareUrl').value=shareUrl();syncPremium(true);drawQR();
}
function closeShare(){shareOpen=false;const m=$('shareModal');m.classList.remove('on');m.setAttribute('aria-hidden','true')}
function syncPremium(silent){
  const ok=!!(ED.pro&&L.proOk(ED.pro,()=>{
    if(silent)return;
    toast('Premium unlocked. Badge removed.');syncPremium(true);renderCanvas({keepScroll:true});
  }));
  $('badgeToggle').checked=!!ED.hideBadge;
  $('proFields').classList.toggle('on',!!(ED.hideBadge&&!ok));
  if(document.activeElement!==$('proKey'))$('proKey').value=ED.pro||'';
  const msg=$('proMsg');
  if(ED.hideBadge&&!ok){msg.className='panel-sub'+(ED.pro?' bad':'');msg.textContent=ED.pro?'That key isn\u2019t valid. Check it and try again.':'Enter your key to unlock.';}
  else if(ok){msg.className='panel-sub';msg.textContent='Premium unlocked. Badge removed.';}
  else{msg.className='panel-sub';msg.textContent='Enter your key to unlock.';}
}
async function exportPage(){
  try{
    const [css,js]=await Promise.all([
      fetch('../page.css').then(r=>{if(!r.ok)throw new Error('css');return r.text()}),
      fetch('../shared.js').then(r=>{if(!r.ok)throw new Error('js');return r.text()})
    ]);
    const T=L.resolve(ED),json=JSON.stringify(ED).replace(/</g,'\\u003c'),safeJs=js.replace(/<\/script/gi,'<\\/script');
    const html='<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>'+L.esc(ED.name||'Linkline Beta')+'</title>\n<meta name="theme-color" content="'+T.bg+'">\n<style>html,body{margin:0;height:100%;background:'+T.bg+'}</style>\n<style>'+css+'</style></head><body>\n<main id="page" class="ll-page"></main>\n<script>'+safeJs+'</script>\n<script>window.__LL='+json+';LLShared.mountPublic(document.getElementById("page"),window.__LL,{exported:true});</script>\n</body></html>';
    L.dl((ED.name||'linkline').replace(/\s+/g,'-').toLowerCase()+'.html',html,'text/html');
    toast('Exported. Host this one file anywhere.');
  }catch(e){toast('Export failed. Check your connection and try again.')}
}
function downloadBackup(){
  L.dl((ED.name||'linkline').replace(/\s+/g,'-').toLowerCase()+'-backup.json',JSON.stringify(Object.assign({leonlink:1},ED),null,2),'application/json');
  toast('Backup downloaded.');
}
function restoreText(text){
  try{
    const d=JSON.parse(text);delete d.leonlink;
    ED=L.norm(d);select(null);closePanel();contactOpen=false;
    touch(true);renderCanvas();updateHistoryButtons();closeShare();
    toast('Backup restored. You can undo this.');
  }catch(e){toast('That file isn\u2019t a Linkline Beta backup.')}
}

/* share modal bindings */
$('shareModal').addEventListener('click',function(e){
  if(e.target===this||(e.target.closest&&e.target.closest('[data-close-share]')))closeShare();
});
$('copyLink').addEventListener('click',()=>copyText(shareUrl(),'Link copied. Paste it anywhere.'));
$('copyNfc').addEventListener('click',()=>copyText(shareUrl(),'Link copied for your NFC card.'));
$('openPage').addEventListener('click',()=>window.open(shareUrl(),'_blank','noopener'));
$('exportHtml').addEventListener('click',exportPage);
$('downloadBackup').addEventListener('click',downloadBackup);
$('restoreBackup').addEventListener('click',()=>$('restoreFile').click());
$('restoreFile').addEventListener('change',async function(e){
  const f=e.target.files&&e.target.files[0];if(!f)return;
  restoreText(await f.text());e.target.value='';
});
$('startOver').addEventListener('click',function(){
  if(!confirm('Start over with a blank page? You can undo this.'))return;
  ED=L.norm({});contactOpen=false;select(null);closePanel();
  touch(true);renderCanvas();updateHistoryButtons();closeShare();
  toast('Started over. Undo brings your page back.');
});
$('qrDl').addEventListener('click',function(){
  const c=$('qrc');if(!c||!c.toBlob||c.style.display==='none')return;
  c.toBlob(b=>{if(b)L.dl('linkline-qr.png',b)},'image/png');
});
$('shareUrl').addEventListener('focus',function(){this.select()});
$('badgeToggle').addEventListener('change',function(){
  ED.hideBadge=this.checked?1:0;touch(true);syncPremium(true);renderCanvas({keepScroll:true});
  if(this.checked&&!L.proOk(ED.pro,()=>{toast('Premium unlocked. Badge removed.');syncPremium(true);renderCanvas({keepScroll:true})}))$('proKey').focus();
});
$('proKey').addEventListener('input',function(){
  const was=!!(ED.pro&&L.proOk(ED.pro));
  ED.pro=this.value.trim().toUpperCase();touch(false);syncPremium(true);
  if(!was&&ED.pro)L.proOk(ED.pro,()=>{toast('Premium unlocked. Badge removed.');syncPremium(true);renderCanvas({keepScroll:true})});
});

/* top bar */
$('btnUndo').addEventListener('click',()=>goHistory(-1));
$('btnRedo').addEventListener('click',()=>goHistory(1));
$('btnTheme').addEventListener('click',openTheme);
$('btnOpen').addEventListener('click',()=>window.open(shareUrl(),'_blank','noopener'));
$('btnShare').addEventListener('click',openShare);

/* keyboard */
document.addEventListener('keydown',function(e){
  if(e.key==='Escape'){
    if(shareOpen){closeShare();return}
    if(addOpen){toggleAdd(false);return}
    if(panelMode){closePanel();return}
    return;
  }
  const mod=e.ctrlKey||e.metaKey;if(!mod)return;
  const k=e.key.toLowerCase();if(k!=='z'&&k!=='y')return;
  const t=e.target;if(t&&t.closest&&t.closest('input,textarea,select,[contenteditable]'))return;
  e.preventDefault();
  if(k==='y')goHistory(1);else goHistory(e.shiftKey?1:-1);
});

/* ---------- boot ---------- */
document.querySelectorAll('[data-ui]').forEach(el=>{el.innerHTML=L.UI[el.dataset.ui]||''});
let savedDev='phone';try{savedDev=localStorage.getItem('linkline_device')||'phone'}catch(e){}
setDevice(savedDev==='desktop'?'desktop':'phone');
renderCanvas();
updateHistoryButtons();
setSave('Saved',false);
})();

/* Linkline Beta shared renderer: used by the public page and the visual editor. */
(function(){
'use strict';
const S=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC={
  globe:S('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
  cal:S('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'),
  brief:S('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'),
  grid:S('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  in:S('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>'),
  mail:S('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  phone:S('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),
  x:S('<path d="M4 4l16 16M20 4 4 20"/>'),
  ig:S('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>'),
  yt:S('<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>'),
  gh:S('<path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>'),
  shop:S('<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0"/>'),
  star:S('<path d="m12 3 2.7 5.6 6.3.9-4.5 4.4 1 6.1L12 17l-5.5 3 1-6.1L3 9.5l6.3-.9z"/>'),
  pin:S('<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
  link:S('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>')
};
const UI={
  arr:S('<path d="M7 17 17 7M8 7h9v9"/>'),user:S('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0M19 8v6M16 11h6"/>'),
  play:S('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>'),img:S('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'),
  plus:S('<path d="M12 5v14M5 12h14"/>'),copy:S('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  external:S('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  qr:S('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M14 21h7v-4"/>'),
  share:S('<path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13"/>'),
  undo:S('<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'),redo:S('<path d="m15 14 5-5-5-5"/><path d="M20 9H9a5 5 0 0 0 0 10h3"/>'),
  phoneDevice:S('<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>'),desktop:S('<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),
  theme:S('<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="16" cy="10" r="1.2"/><path d="M12 21a2 2 0 0 1 0-4h2a3 3 0 0 0 3-3"/>'),
  sliders:S('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  up:S('<path d="m6 15 6-6 6 6"/>'),down:S('<path d="m6 9 6 6 6-6"/>'),
  trash:S('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),dup:S('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  close:S('<path d="M5 5l14 14M19 5 5 19"/>'),drag:S('<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>'),
  head:S('<path d="M5 6h14M5 12h9M5 18h14"/>'),nfc:S('<path d="M6 8.5a6 6 0 0 1 0 7M9.5 6a10 10 0 0 1 0 12M13 3.5a14 14 0 0 1 0 17"/>'),
  dl:S('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),camera:S('<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.2"/>'),
  eye:S('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),check:S('<path d="m5 12 4 4 10-10"/>')
};
const UX={drag:UI.drag,qr:UI.qr,nfc:UI.nfc,head:UI.head,play:UI.play,img:UI.img};
UI.link=IC.link;UI.pin=IC.pin;

const PAT={
  norse:'<svg><defs><pattern id="lp" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M40 8v64M40 24l16-12M40 24 24 12M40 52l16 12M40 52 24 64" stroke="currentColor" stroke-width=".6" fill="none" opacity=".35"/></pattern></defs><rect width="100%" height="100%" fill="url(#lp)"/></svg>',
  grid:'<svg><defs><pattern id="lp" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0v40" stroke="currentColor" stroke-width=".5" fill="none" opacity=".25"/></pattern></defs><rect width="100%" height="100%" fill="url(#lp)"/></svg>',
  dots:'<svg><defs><pattern id="lp" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="currentColor" opacity=".3"/></pattern></defs><rect width="100%" height="100%" fill="url(#lp)"/></svg>',
  topo:'<svg><defs><pattern id="lp" width="200" height="200" patternUnits="userSpaceOnUse"><g stroke="currentColor" fill="none" stroke-width=".6" opacity=".28"><path d="M0 50q50-30 100 0t100 0M0 90q50-30 100 0t100 0M0 130q50-30 100 0t100 0M0 170q50-30 100 0t100 0"/></g></pattern></defs><rect width="100%" height="100%" fill="url(#lp)"/></svg>',
  diag:'<svg><defs><pattern id="lp" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v14" stroke="currentColor" stroke-width=".6" opacity=".22"/></pattern></defs><rect width="100%" height="100%" fill="url(#lp)"/></svg>',
  none:''
};
const D=o=>Object.assign({surface:'rgba(255,255,255,.04)',line:'rgba(255,255,255,.09)',text:'#f4f4f5',muted:'#a1a1aa',btn:'rgba(255,255,255,.035)',btnH:'rgba(255,255,255,.07)',r:'16px',head:"'Inter',sans-serif",body:"'Inter',sans-serif",hw:600,track:'-.02em',case:'none',pat:'none'},o);
const L=o=>D(Object.assign({surface:'rgba(0,0,0,.035)',line:'rgba(0,0,0,.09)',text:'#18181b',muted:'#6b6b73',btn:'rgba(255,255,255,.7)',btnH:'#fff'},o));
const THEMES={
  norse:D({n:'Norse',d:'Runic silver on midnight',bg:'#07090d',glow:'rgba(110,170,255,.16)',accent:'#b9d4ff',muted:'#8b95a7',head:"'Cinzel',serif",hw:500,track:'.06em',case:'uppercase',pat:'norse',fx:'runes',r:'6px'}),
  military:D({n:'Military',d:'Tactical olive & stencil',bg:'#0c0e0a',glow:'rgba(150,170,90,.13)',accent:'#c8d48a',muted:'#8e9480',head:"'Barlow Condensed',sans-serif",hw:700,track:'.08em',case:'uppercase',body:"'Barlow Condensed',sans-serif",pat:'grid',fx:'bin',r:'3px',line:'rgba(200,212,138,.14)'}),
  manager:L({n:'Manager',d:'Clean, calm, confident',bg:'#f6f7f9',glow:'rgba(59,130,246,.14)',accent:'#2563eb',head:"'DM Sans',sans-serif",body:"'DM Sans',sans-serif",hw:700,pat:'dots',r:'12px'}),
  executive:D({n:'Executive',d:'Black, gold leaf, serif',bg:'#0b0a08',glow:'rgba(212,175,95,.14)',accent:'#d8b878',muted:'#9a9384',head:"'Cormorant Garamond',serif",hw:600,track:'0',line:'rgba(216,184,120,.16)',r:'2px'}),
  cyber:D({n:'Cyberpunk',d:'Neon magenta, mono',bg:'#08060f',glow:'rgba(255,40,180,.18)',accent:'#ff4fd8',muted:'#9a8cb4',head:"'JetBrains Mono',monospace",body:"'Space Grotesk',sans-serif",hw:600,track:'-.03em',pat:'grid',fx:'bin',r:'4px',line:'rgba(255,79,216,.18)'}),
  startup:D({n:'Tech Startup',d:'Indigo glow, Linear feel',bg:'#08080c',glow:'rgba(110,90,255,.24)',accent:'#a5a0ff',head:"'Space Grotesk',sans-serif",hw:600,track:'-.04em',pat:'dots',r:'14px'}),
  minimal:L({n:'Minimal',d:'Paper white, editorial',bg:'#fafaf9',glow:'rgba(0,0,0,0)',accent:'#18181b',head:"'Instrument Serif',serif",hw:400,track:'-.01em',r:'999px',btn:'transparent',btnH:'rgba(0,0,0,.03)'}),
  nature:D({n:'Nature',d:'Deep forest & moss',bg:'#0a110d',glow:'rgba(120,190,130,.14)',accent:'#a8d5a2',muted:'#8fa394',head:"'Fraunces',serif",hw:400,track:'-.02em',pat:'topo',r:'20px'}),
  ocean:D({n:'Ocean',d:'Abyssal blue, soft tide',bg:'#04101a',glow:'rgba(40,180,220,.2)',accent:'#7fdcf0',muted:'#86a2b3',head:"'DM Sans',sans-serif",body:"'DM Sans',sans-serif",hw:500,pat:'topo',r:'22px'}),
  retro:D({n:'Retro 80s',d:'Sunset synthwave',bg:'#120a1c',glow:'rgba(255,120,80,.2)',accent:'#ffb36b',muted:'#b39bb8',head:"'Space Grotesk',sans-serif",hw:700,track:'-.03em',case:'uppercase',pat:'grid',r:'10px'}),
  medical:L({n:'Medical',d:'Clinical teal, trusted',bg:'#f3f8f8',glow:'rgba(20,160,150,.14)',accent:'#0f766e',head:"'DM Sans',sans-serif",body:"'DM Sans',sans-serif",hw:700,pat:'dots',r:'14px'}),
  legal:L({n:'Legal',d:'Ivory, oxblood, serif',bg:'#f7f4ee',glow:'rgba(120,30,40,.08)',accent:'#7a1f2b',text:'#1c1917',muted:'#6f675e',head:"'Playfair Display',serif",hw:500,track:'0',r:'4px',pat:'diag'}),
  estate:L({n:'Real Estate',d:'Warm stone & brass',bg:'#f4efe8',glow:'rgba(170,130,70,.14)',accent:'#7a5c2c',text:'#211c16',muted:'#6e6356',head:"'Fraunces',serif",hw:400,track:'-.02em',r:'10px'}),
  creative:D({n:'Creative Studio',d:'Ink black, electric lime',bg:'#0b0b0b',glow:'rgba(210,255,60,.13)',accent:'#d6ff3d',head:"'Instrument Serif',serif",hw:400,track:'-.02em',r:'24px',pat:'dots'}),
  coach:D({n:'Sports / Coach',d:'Charged orange, athletic',bg:'#0d0a08',glow:'rgba(255,110,40,.18)',accent:'#ff7a3d',muted:'#a39588',head:"'Barlow Condensed',sans-serif",hw:700,track:'.02em',case:'uppercase',pat:'diag',r:'8px'})
};
const GF={'Inter':'Inter:wght@400;500;600;700','Instrument Serif':'Instrument+Serif:ital@0;1','Cormorant Garamond':'Cormorant+Garamond:wght@500;600','Cinzel':'Cinzel:wght@500;600','JetBrains Mono':'JetBrains+Mono:wght@400;600','Space Grotesk':'Space+Grotesk:wght@400;500;700','Fraunces':'Fraunces:opsz,wght@9..144,400;9..144,600','Playfair Display':'Playfair+Display:wght@500;600','Barlow Condensed':'Barlow+Condensed:wght@500;600;700','DM Sans':'DM+Sans:wght@400;500;700'};
const FONT_STACK={};
Object.keys(GF).forEach(f=>{FONT_STACK[f]="'"+f+"',"+(/Serif|Garamond|Cinzel|Fraunces|Playfair/.test(f)?'serif':/Mono/.test(f)?'monospace':'sans-serif')});
const fam=s=>(String(s).match(/'([^']+)'/)||[])[1];
function loadFonts(list,doc){
  doc=doc||document;
  const fams=[...new Set(list.filter(f=>GF[f]))];if(!fams.length)return;
  const href='https://fonts.googleapis.com/css2?'+fams.map(f=>'family='+GF[f]).join('&')+'&display=swap';
  let l=doc.getElementById('llfont');
  if(!l){l=doc.createElement('link');l.id='llfont';l.rel='stylesheet';doc.head.appendChild(l)}
  if(l.getAttribute('href')!==href)l.setAttribute('href',href);
}
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const dec=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/')))));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=u=>{u=String(u||'').trim();if(/^(https?:|mailto:|tel:)/i.test(u))return u;if(/^[^\s@/]+@[^\s@]+\.[a-z]{2,}$/i.test(u))return 'mailto:'+u;if(/^[\w.-]+\.[a-z]{2,}/i.test(u))return 'https://'+u;return '#'};
const img=u=>/^data:image\/(png|jpe?g|webp|gif);/i.test(u||'')?u:'';
function norm(s){
  s=Object.assign({theme:'norse',name:'',title:'',bio:'',avatar:'',email:'',phone:'',links:[],custom:{},pro:'',hideBadge:0},s||{});
  if(!THEMES[s.theme])s.theme='norse';
  ['name','title','bio','avatar','email','phone','pro'].forEach(k=>{if(typeof s[k]!=='string')s[k]=String(s[k]??'')});
  s.custom=Object.assign({accent:'',font:'',shape:'',fill:''},typeof s.custom==='object'&&s.custom?s.custom:{});
  s.links=(Array.isArray(s.links)?s.links:[]).map(l=>Object.assign({type:'link',t:'',s:'',u:'',i:'link',f:0,thumb:'',start:'',end:'',imgs:[],addr:''},l&&typeof l==='object'?l:{}));
  s.links.forEach(l=>{
    if(!['link','header','embed','gallery','map'].includes(l.type))l.type='link';
    ['t','s','u','i','thumb','start','end','addr'].forEach(k=>{if(typeof l[k]!=='string')l[k]=String(l[k]??'')});
    if(!IC[l.i])l.i='link';
    if(!Array.isArray(l.imgs))l.imgs=[];
    l.imgs=l.imgs.map(img).filter(Boolean);
    l.f=l.f?1:0;
  });
  s.hideBadge=s.hideBadge?1:0;
  return s;
}
function live(l,now){now=now||new Date();const d=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');if(l.start&&d<l.start)return false;if(l.end&&d>l.end)return false;return true}
function embedUrl(u){
  u=String(u||'').trim();
  let m=u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  if(m)return{k:'yt',src:'https://www.youtube-nocookie.com/embed/'+m[1]};
  m=u.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/);
  if(m)return{k:'sp',src:'https://open.spotify.com/embed/'+m[1]+'/'+m[2],h:/track|episode/.test(m[1])?152:352};
  return null;
}
const hex3=h=>{h=String(h).replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(h.substr(i,2),16)||0)};
const toHex=a=>'#'+a.map(v=>v.toString(16).padStart(2,'0')).join('');
const lum=c=>{const a=hex3(c).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]};
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const onColor=c=>contrast(c,'#0a0a0b')>=contrast(c,'#ffffff')?'#0a0a0b':'#ffffff';
function fixContrast(c,bg,target){let a=hex3(c);const light=lum(bg)>.4;for(let i=0;i<60&&contrast(toHex(a),bg)<target;i++)a=a.map(v=>light?Math.max(0,Math.round(v*.92)):Math.min(255,Math.round(v+(255-v)*.12)));return toHex(a)}
function resolve(st){
  const t=Object.assign({},THEMES[st.theme]||THEMES.norse),c=st.custom||{};
  if(/^#[0-9a-f]{6}$/i.test(c.accent||''))t.accent=fixContrast(c.accent,t.bg,4.5);
  if(c.font&&FONT_STACK[c.font]){t.head=FONT_STACK[c.font];if(!/Cinzel|Instrument/.test(c.font))t.body=FONT_STACK[c.font]}
  t.r={square:'3px',rounded:'14px',pill:'999px'}[c.shape]||t.r;
  t.fill=c.fill||'';t.onAccent=onColor(t.accent);return t;
}
function applyTheme(page,st){
  const T=resolve(st),r=page.style;
  ['bg','glow','surface','line','text','muted','accent','btn','btnH','r','head','body','hw','track','case','onAccent'].forEach(k=>r.setProperty('--'+k,T[k]));
  page.classList.toggle('fill-filled',T.fill==='filled');
  page.classList.toggle('fill-outline',T.fill==='outline');
  loadFonts([fam(T.head),fam(T.body)]);
  return T;
}
function setPattern(el,T){if(el)el.innerHTML=PAT[T.pat]||''}
function newBlock(type){return norm({links:[{type:type||'link'}]}).links[0]}
function avatarHTML(st,edit){
  const av=img(st.avatar);
  if(av)return `<img src="${av}" alt="">`;
  const ini=(st.name||'').trim().split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  if(ini)return esc(ini);
  return edit?UI.camera:'L';
}
function vcard(st){
  const w=(st.links.find(l=>l.type==='link'&&/^https?:/.test(l.u))||{}).u;
  return ['BEGIN:VCARD','VERSION:3.0','FN:'+st.name,st.title&&'TITLE:'+st.title,st.email&&'EMAIL:'+st.email,st.phone&&'TEL:'+st.phone,w&&'URL:'+w,st.bio&&'NOTE:'+st.bio.replace(/\n/g,' '),'END:VCARD'].filter(Boolean).join('\r\n');
}
function dl(name,data,type){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));
  a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
function capHTML(l,edit,placeholder){
  if(edit)return `<div class="ll-cap" contenteditable="plaintext-only" spellcheck="false" data-field="t" data-ph="${esc(placeholder||'Caption (optional)')}">${esc(l.t)}</div>`;
  return l.t?`<div class="ll-cap">${esc(l.t)}</div>`:'';
}
function blockHTML(l,i,opt){
  opt=opt||{};const edit=!!opt.edit;const st2=edit?'':` style="--d:${(opt.delay||0).toFixed(2)}s"`;
  if(l.type==='header'){
    if(edit)return `<h2 class="ll-sec" contenteditable="plaintext-only" spellcheck="false" data-field="t" data-ph="Section heading">${esc(l.t)}</h2>`;
    return l.t?`<h2 class="ll-sec"${st2}>${esc(l.t)}</h2>`:'';
  }
  if(l.type==='embed'){
    const e=embedUrl(l.u);
    if(edit){
      if(e)return `<div class="ll-block ll-embed ${e.k==='yt'?'ll-yt':''}"${st2}><iframe src="${esc(e.src)}" ${e.h?`height="${e.h}"`:''} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${esc(l.t||'Embedded media')}"></iframe>${capHTML(l,true)}</div>`;
      return `<div class="ll-block ll-embed ll-missing"${st2}><div class="ll-miss">${UI.play}<b>Video or audio</b><span>Paste a YouTube or Spotify link in the panel.</span></div>${capHTML(l,true)}</div>`;
    }
    if(!e)return '';
    return `<div class="ll-block ll-embed ${e.k==='yt'?'ll-yt':''}"${st2}><iframe src="${esc(e.src)}" ${e.h?`height="${e.h}"`:''} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${esc(l.t||'Embedded media')}"></iframe>${l.t?`<div class="ll-cap">${esc(l.t)}</div>`:''}</div>`;
  }
  if(l.type==='gallery'){
    const im=l.imgs.map(img).filter(Boolean);
    if(!im.length){
      if(!edit)return '';
      return `<div class="ll-block ll-gallery-block"${st2}><div class="ll-miss">${UI.img}<b>Image gallery</b><span>Add up to 8 images in the panel.</span></div>${capHTML(l,true)}</div>`;
    }
    return `<div class="ll-block ll-gallery-block"${st2}>${capHTML(l,edit)}<div class="ll-gal${im.length===1?' ll-one':''}">${im.map((s,k)=>`<img src="${s}" alt="${esc(l.t||'Gallery')} ${k+1}" loading="lazy">`).join('')}</div></div>`;
  }
  if(l.type==='map'){
    if(!l.addr){
      if(!edit)return '';
      return `<div class="ll-block ll-map"${st2}><div class="ll-miss">${IC.pin}<b>Map</b><span>Add an address in the panel.</span></div>${capHTML(l,true,'Label (optional)')}</div>`;
    }
    return `<div class="ll-block ll-map"${st2}><iframe src="https://maps.google.com/maps?q=${encodeURIComponent(l.addr)}&output=embed" loading="lazy" title="Map"></iframe>${edit?capHTML(l,true,'Label (optional)'):(l.t?`<div class="ll-cap">${esc(l.t)}</div>`:'')}</div>`;
  }
  /* link */
  const th=img(l.thumb),icon=IC[l.i]||IC.link;
  if(!edit&&!l.t)return '';
  const inner=`<span class="ll-ic${th?' ll-thumb':''}">${th?`<img src="${th}" alt="">`:icon}</span><span class="ll-body">${edit?`<span class="ll-link-title" contenteditable="plaintext-only" spellcheck="false" data-field="t" data-ph="Link title">${esc(l.t)}</span><small class="ll-link-sub" contenteditable="plaintext-only" spellcheck="false" data-field="s" data-ph="Add a subtitle">${esc(l.s)}</small>`:`<span class="ll-link-title">${esc(l.t)}</span>${l.s?`<small class="ll-link-sub">${esc(l.s)}</small>`:''}`}</span><span class="ll-arrow">${UI.arr}</span>`;
  if(edit)return `<div class="ll-link${l.f?' ll-feat':''}"${st2}>${inner}</div>`;
  return `<a class="ll-link${l.f?' ll-feat':''}" href="${esc(safe(l.u))}" target="_blank" rel="noopener"${st2}>${inner}</a>`;
}
function publicInner(st){
  let d=.15;
  const blocks=st.links.map((l,i)=>{const h=blockHTML(l,i,{edit:false,delay:l.type==='header'?d:d});if(h&&l.type!=='header')d+=.06;else if(h&&l.type==='header')d+=.02;return h}).join('');
  const av=avatarHTML(st,false);
  const avInner=img(st.avatar)?av:`<span>${av}</span>`;
  const contact=(st.email||st.phone)?`<div class="ll-actions"><button class="ll-save" id="llSave" type="button">${UI.user}<span>Save contact</span></button></div>`:'';
  return `<div class="ll-inner"><header class="ll-profile"><div class="ll-avatar">${avInner}</div><h1 class="ll-name">${esc(st.name||'Linkline Beta')}</h1>${st.title?`<p class="ll-title">${esc(st.title)}</p>`:''}${st.bio?`<p class="ll-bio">${esc(st.bio)}</p>`:''}</header><nav class="ll-links">${blocks}</nav>${contact}<a class="ll-built" id="llBuilt" href="https://www.leonlink.net/linkline-beta/?ref=badge" target="_blank" rel="noopener"><i></i>Built with <b>Linkline Beta</b></a></div>`;
}
const _pc={};
function proOk(k,onOk){
  k=String(k||'').toUpperCase().trim();
  if(!/^LL-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(k))return false;
  if(k in _pc){if(_pc[k]&&onOk)onOk();return _pc[k]}
  _pc[k]=false;
  fetch('/api/pro?k='+encodeURIComponent(k)).then(r=>r.json()).then(j=>{if(j&&j.ok){_pc[k]=true;if(onOk)onOk()}}).catch(()=>{});
  return false;
}
function mountPublic(page,raw,opt){
  opt=opt||{};const st=norm(raw);const T=applyTheme(page,st);
  page.innerHTML='<div class="ll-pattern"></div>'+publicInner(st);
  setPattern(page.querySelector('.ll-pattern'),T);
  const sv=page.querySelector('#llSave');if(sv)sv.onclick=()=>dl((st.name||'contact').replace(/\s+/g,'_')+'.vcf',vcard(st),'text/vcard');
  const built=page.querySelector('#llBuilt');
  if(built){const hide=!!(st.hideBadge&&(opt.exported||proOk(st.pro,()=>built.classList.add('off'))));built.classList.toggle('off',hide)}
  return st;
}
/* Minimal QR encoder: byte mode, ECC level L, versions 1-40, best of 8 masks. */
const QR=(()=>{
const ECC=[-1,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
const NB=[-1,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25];
const raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
const dataCw=v=>Math.floor(raw(v)/8)-ECC[v]*NB[v];
const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255};
const divisor=d=>{const r=new Array(d).fill(0);r[d-1]=1;let root=1;for(let i=0;i<d;i++){for(let j=0;j<d;j++){r[j]=mul(r[j],root);if(j+1<d)r[j]^=r[j+1]}root=mul(root,2)}return r};
const rem=(data,div)=>{const r=new Array(div.length).fill(0);for(const b of data){const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=mul(c,f))}return r};
const align=v=>{if(v==1)return[];const n=Math.floor(v/7)+2,size=v*4+17,step=v==32?26:Math.ceil((v*4+4)/(n*2-2))*2,r=[6];for(let p=size-7;r.length<n;p-=step)r.splice(1,0,p);return r};
const bit=(x,i)=>((x>>>i)&1)!=0;
function encode(text){const bytes=[...unescape(encodeURIComponent(text))].map(c=>c.charCodeAt(0));
let v=1;for(;v<=40;v++){const cc=v<10?8:16;if(4+cc+bytes.length*8<=dataCw(v)*8)break}if(v>40)return null;
const bb=[],app=(val,len)=>{for(let i=len-1;i>=0;i--)bb.push((val>>>i)&1)};
app(4,4);app(bytes.length,v<10?8:16);bytes.forEach(b=>app(b,8));const cap=dataCw(v)*8;
app(0,Math.min(4,cap-bb.length));app(0,(8-bb.length%8)%8);for(let p=0xEC;bb.length<cap;p^=0xEC^0x11)app(p,8);
const data=[];for(let i=0;i<bb.length;i+=8)data.push(bb.slice(i,i+8).reduce((a,b)=>a<<1|b,0));
const nb=NB[v],el=ECC[v],rc=Math.floor(raw(v)/8),ns=nb-rc%nb,sl=Math.floor(rc/nb),div=divisor(el),blocks=[];
for(let i=0,k=0;i<nb;i++){const d=data.slice(k,k+sl-el+(i<ns?0:1));k+=d.length;const e=rem(d,div);if(i<ns)d.push(0);blocks.push(d.concat(e))}
const cw=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!=sl-el||j>=ns)cw.push(b[i])});
const size=v*4+17,M=[...Array(size)].map(()=>new Array(size).fill(false)),F=[...Array(size)].map(()=>new Array(size).fill(false));
const set=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
for(let i=0;i<size;i++){set(6,i,i%2==0);set(i,6,i%2==0)}
[[3,3],[size-4,3],[3,size-4]].forEach(([x,y])=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),xx=x+dx,yy=y+dy;if(xx>=0&&xx<size&&yy>=0&&yy<size)set(xx,yy,d!=2&&d!=4)}});
const ap=align(v),na=ap.length;for(let i=0;i<na;i++)for(let j=0;j<na;j++){if((i==0&&j==0)||(i==0&&j==na-1)||(i==na-1&&j==0))continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(ap[i]+dx,ap[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!=1)}
const fmt=mask=>{const d=1<<3|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=(d<<10|r)^0x5412;
for(let i=0;i<=5;i++)set(8,i,bit(b,i));set(8,7,bit(b,6));set(8,8,bit(b,7));set(7,8,bit(b,8));for(let i=9;i<15;i++)set(14-i,8,bit(b,i));
for(let i=0;i<8;i++)set(size-1-i,8,bit(b,i));for(let i=8;i<15;i++)set(8,size-15+i,bit(b,i));set(8,size-8,true)};
fmt(0);
if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=v<<12|r;for(let i=0;i<18;i++){const a=size-11+i%3,c=Math.floor(i/3);set(a,c,bit(b,i));set(c,a,bit(b,i))}}
let i=0;for(let right=size-1;right>=1;right-=2){if(right==6)right=5;for(let vt=0;vt<size;vt++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)==0,y=up?size-1-vt:vt;if(!F[y][x]&&i<cw.length*8){M[y][x]=bit(cw[i>>>3],7-(i&7));i++}}}
const MK=[(x,y)=>(x+y)%2==0,(x,y)=>y%2==0,(x,y)=>x%3==0,(x,y)=>(x+y)%3==0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2==0,(x,y)=>x*y%2+x*y%3==0,(x,y)=>(x*y%2+x*y%3)%2==0,(x,y)=>((x+y)%2+x*y%3)%2==0];
const applyMask=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!F[y][x]&&MK[m](x,y))M[y][x]=!M[y][x]};
const penalty=()=>{let p=0,dark=0;for(let y=0;y<size;y++){let rx=1,ry=1;for(let x=0;x<size;x++){if(M[y][x])dark++;if(x>0){if(M[y][x]==M[y][x-1]){rx++;if(rx==5)p+=3;else if(rx>5)p++}else rx=1;if(M[x][y]==M[x-1][y]){ry++;if(ry==5)p+=3;else if(ry>5)p++}else ry=1}
if(x<size-1&&y<size-1){const c=M[y][x];if(c==M[y][x+1]&&c==M[y+1][x]&&c==M[y+1][x+1])p+=3}}}
return p+Math.floor(Math.abs(dark*20-size*size*10)/(size*size))*10};
let best=0,bp=1e9;for(let m=0;m<8;m++){applyMask(m);fmt(m);const p=penalty();if(p<bp){bp=p;best=m}applyMask(m)}
applyMask(best);fmt(best);return M}
function draw(canvas,text,opt){opt=opt||{};const M=encode(text);if(!M)return false;const n=M.length,q=4,s=Math.max(2,Math.floor((opt.px||512)/(n+q*2)));canvas.width=canvas.height=s*(n+q*2);const g=canvas.getContext('2d');g.fillStyle=opt.bg||'#fff';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle=opt.fg||'#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(M[y][x])g.fillRect((x+q)*s,(y+q)*s,s,s);return true}
return{encode,draw}})();
const PRO_LABELS={globe:'Website',cal:'Calendar',brief:'Work',grid:'Menu',in:'LinkedIn',mail:'Email',phone:'Phone',x:'X',ig:'Instagram',yt:'YouTube',gh:'GitHub',shop:'Shop',star:'Star',pin:'Location',link:'Link'};
window.LLShared={IC,UI,UX,PAT,THEMES,GF,FONT_STACK,PRO_LABELS,loadFonts,enc,dec,esc,safe,img,norm,live,embedUrl,resolve,applyTheme,setPattern,newBlock,blockHTML,avatarHTML,publicInner,mountPublic,vcard,dl,QR,proOk,fixContrast};

})();

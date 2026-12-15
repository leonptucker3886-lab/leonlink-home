/* Inkline 6 — import / export: Word .docx, .doc, .html, .txt, Markdown, backup helpers.
   No dependencies. Runs in the browser. */
(function(){
'use strict';

const W_NS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R_NS='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const INK_LINE_CSS=`
body{margin:0;background:#efe9db;color:#2a2114;font-family:Georgia,'Times New Roman',serif}
.doc{max-width:760px;margin:32px auto;background:#fffdf7;padding:56px clamp(24px,7vw,84px);line-height:1.65;font-size:17px;box-shadow:0 10px 34px #0003}
.doc h1{font-size:34px;line-height:1.18;margin:0 0 .4em}
.doc h2{font-size:25px;margin:.9em 0 .35em}
.doc h3{font-size:19px;margin:.85em 0 .3em}
.doc h4{font-size:17px;margin:.8em 0 .25em}
.doc blockquote{margin:.8em 0;padding-left:16px;border-left:3px solid #b08a3c;font-style:italic}
.doc pre{position:relative;background:#f6f1e5;border:1px solid #d9cfb9;padding:28px 14px 12px;border-radius:10px;overflow:auto;font:14px/1.55 "IBM Plex Mono",Consolas,monospace;white-space:pre-wrap}
.doc pre[data-lang-name]::before{content:attr(data-lang-name);position:absolute;left:14px;top:8px;font:700 9px system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#6f6553}
.doc .tk-k{color:#8a3fb8;font-weight:600}.doc .tk-s{color:#1a7f4b}.doc .tk-c{color:#8a8375;font-style:italic}.doc .tk-n{color:#b45309}.doc .tk-f{color:#1d5fb0}.doc .tk-t{color:#b4232a}.doc .tk-a{color:#8a5a00}.doc .tk-p{color:#6b6b6b}.doc .tk-v{color:#0f6d8a}
.doc code{background:#f1ede3;padding:1px 4px;border-radius:4px;font-family:Consolas,monospace}
.doc table{border-collapse:collapse;width:100%;margin:.8em 0}
.doc th,.doc td{border:1px solid #b9ab90;padding:7px 10px;text-align:left;vertical-align:top}
.doc th{background:#f3eee2}
.doc img{max-width:100%;height:auto;display:block;margin:0 auto}
.doc figure{margin:1em 0;text-align:center}
.doc figcaption{font-size:.86em;font-style:italic;opacity:.8;margin-top:.4em}
.doc .page-break{display:none}
.doc a{color:#1d5fb0}
.doc mark{background:#ffe58a;color:#2a2114}
.doc .toc-entry{margin:.25em 0}
.doc .toc-2{padding-left:1.5em}.doc .toc-3{padding-left:3em}.doc .toc-4{padding-left:4.5em}
@media print{body{background:#fff}.doc{box-shadow:none;margin:0;max-width:none;padding:0;background:#fff}}
`;
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const escAttr=s=>esc(s).replace(/"/g,'&quot;');

/* ======================= Markdown ======================= */
function mdToHtml(md){
  const lines=String(md).replace(/\r\n?/g,'\n').split('\n');
  const out=[]; let i=0;
  const inl=t=>esc(t)
    .replace(/`([^`]+)`/g,'<code>$1</code>')
    .replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g,'<img src="$2" alt="$1">')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,'<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>')
    .replace(/__([^_]+)__/g,'<b>$1</b>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>')
    .replace(/(^|[^_])_([^_\n]+)_/g,'$1<i>$2</i>')
    .replace(/~~([^~]+)~~/g,'<s>$1</s>');
  while(i<lines.length){
    const line=lines[i];
    if(/^```/.test(line)){
      const buf=[]; i++;
      while(i<lines.length && !/^```/.test(lines[i])){ buf.push(lines[i]); i++; }
      i++; out.push('<pre><code>'+esc(buf.join('\n'))+'</code></pre>'); continue;
    }
    if(!line.trim()){ i++; continue; }
    if(/^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)){ out.push('<hr>'); i++; continue; }
    let m=line.match(/^(#{1,6})\s+(.*)$/);
    if(m){ const n=Math.min(m[1].length,4); out.push('<h'+n+'>'+inl(m[2].trim())+'</h'+n+'>'); i++; continue; }
    if(/^\s*>/.test(line)){
      const buf=[];
      while(i<lines.length && /^\s*>/.test(lines[i])){ buf.push(lines[i].replace(/^\s*>\s?/,'')); i++; }
      out.push('<blockquote>'+inl(buf.join('\n')).replace(/\n/g,'<br>')+'</blockquote>'); continue;
    }
    if(/^\s*[-*+]\s+/.test(line)){
      const buf=[];
      while(i<lines.length && /^\s*[-*+]\s+/.test(lines[i])){ buf.push('<li>'+inl(lines[i].replace(/^\s*[-*+]\s+/,''))+'</li>'); i++; }
      out.push('<ul>'+buf.join('')+'</ul>'); continue;
    }
    if(/^\s*\d+[.)]\s+/.test(line)){
      const buf=[];
      while(i<lines.length && /^\s*\d+[.)]\s+/.test(lines[i])){ buf.push('<li>'+inl(lines[i].replace(/^\s*\d+[.)]\s+/,''))+'</li>'); i++; }
      out.push('<ol>'+buf.join('')+'</ol>'); continue;
    }
    // paragraph
    const buf=[];
    while(i<lines.length && lines[i].trim() && !/^(#{1,6}\s|```|\s*>|\s*[-*+]\s+|\s*\d+[.)]\s+)/.test(lines[i])){ buf.push(lines[i]); i++; }
    out.push('<p>'+inl(buf.join('\n')).replace(/\n/g,'<br>')+'</p>');
  }
  return out.join('');
}

function inlineMd(n){
  let out='';
  n.childNodes.forEach(c=>{
    if(c.nodeType===3){ out+=c.nodeValue; return; }
    if(c.nodeType!==1) return;
    const t=c.tagName.toLowerCase(), inner=inlineMd(c);
    if(t==='b'||t==='strong') out+='**'+inner+'**';
    else if(t==='i'||t==='em') out+='*'+inner+'*';
    else if(t==='s'||t==='strike'||t==='del') out+='~~'+inner+'~~';
    else if(t==='code') out+='`'+inner+'`';
    else if(t==='a') out+='['+inner+']('+(c.getAttribute('href')||'')+')';
    else if(t==='br') out+='\n';
    else if(t==='img') out+='!['+(c.getAttribute('alt')||'')+']('+(c.getAttribute('src')||'')+')';
    else if(t==='mark') out+='=='+inner+'==';
    else if(t==='sub'||t==='sup') out+=inner;
    else out+=inner;
  });
  return out;
}

function toMarkdown(nodes, title){
  const lines=['# '+(title||'Untitled'),''];
  nodes.forEach(el=>{
    if(el.nodeType!==1) return;
    const t=el.tagName, txt=inlineMd(el).trim();
    if(el.classList&&el.classList.contains('page-break')){ lines.push('','---',''); return; }
    if(t==='H1') lines.push('# '+txt,'');
    else if(t==='H2') lines.push('## '+txt,'');
    else if(t==='H3') lines.push('### '+txt,'');
    else if(t==='H4') lines.push('#### '+txt,'');
    else if(t==='BLOCKQUOTE') lines.push('> '+txt.replace(/\n/g,'\n> '),'');
    else if(t==='PRE') lines.push('```',(el.textContent||'').replace(/\n+$/,''),'```','');
    else if(t==='HR') lines.push('---','');
    else if(t==='UL'||t==='OL'){
      [...el.children].forEach((li,idx)=>lines.push((t==='OL'?(idx+1)+'. ':'- ')+inlineMd(li).trim()));
      lines.push('');
    } else if(t==='TABLE'){
      const rows=[...el.querySelectorAll('tr')];
      rows.forEach((tr,ri)=>{
        const cells=[...tr.children].map(td=>inlineMd(td).replace(/\n/g,' ').replace(/\|/g,'\\|').trim());
        lines.push('| '+cells.join(' | ')+' |');
        if(ri===0) lines.push('| '+cells.map(()=>'---').join(' | ')+' |');
      });
      lines.push('');
    } else if(t==='FIGURE'){
      const img=el.querySelector('img'), cap=el.querySelector('figcaption');
      if(img) lines.push('!['+(img.getAttribute('alt')||'')+']('+(img.getAttribute('src')||'')+')','');
      if(cap&&cap.textContent.trim()) lines.push('*'+cap.textContent.trim()+'*','');
    } else if(txt){ lines.push(txt,''); }
  });
  return lines.join('\n').replace(/\n{3,}/g,'\n\n').trim()+'\n';
}

/* ======================= plain text / HTML ======================= */
function toPlainText(nodes){
  const out=[];
  const walkInline=n=>{
    const clone=n.cloneNode(true);
    clone.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
    return clone.textContent||'';
  };
  nodes.forEach(el=>{
    if(el.nodeType!==1) return;
    const t=el.tagName;
    if(el.classList&&el.classList.contains('page-break')){ out.push('\n\f\n'); return; }
    if(t==='H1'||t==='H2'||t==='H3'||t==='H4'||t==='P'||t==='BLOCKQUOTE'||t==='PRE') out.push(walkInline(el)+'\n');
    else if(t==='UL'||t==='OL') [...el.children].forEach((li,i)=>out.push((t==='OL'?(i+1)+'. ':'- ')+walkInline(li)+'\n'));
    else if(t==='HR') out.push('------------------------------\n');
    else if(t==='TABLE') [...el.querySelectorAll('tr')].forEach(tr=>out.push([...tr.children].map(td=>walkInline(td).replace(/\s+/g,' ').trim()).join('\t')+'\n'));
    else if(t==='FIGURE'){ const img=el.querySelector('img'), cap=el.querySelector('figcaption'); if(img) out.push('[Image'+(img.getAttribute('alt')?' — '+img.getAttribute('alt'):'')+']\n'); if(cap&&cap.textContent.trim()) out.push(cap.textContent.trim()+'\n'); }
    else out.push(walkInline(el)+'\n');
  });
  return out.join('').replace(/\n{3,}/g,'\n\n').trim()+'\n';
}

function buildHtmlDocument(title, flowHtml){
  return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title||'Untitled')+'</title>\n'+
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'+
    '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,600;1,400&family=Lora:ital,wght@0,400;0,600;1,400&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Crimson+Pro:ital,wght@0,400;0,600;1,400&family=Inter:wght@400;700&family=Roboto:wght@400;700&family=Open+Sans:wght@400;700&family=Lato:wght@400;700&family=Montserrat:wght@400;700&family=Poppins:wght@400;600&family=IBM+Plex+Mono:wght@400;600&family=Cinzel:wght@600;700&family=IM+Fell+English:ital@0;1&family=Pinyon+Script&display=swap" rel="stylesheet">\n'+
    '<style>'+INK_LINE_CSS+'</style></head><body><article class="doc">'+flowHtml+'</article></body></html>';
}

function buildWordHtml(title, flowHtml){
  return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>'+esc(title||'Untitled')+'</title>'+
    '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->'+
    '<style>@page{size:8.5in 11in;margin:1in}body{font-family:Georgia,serif;font-size:12pt;line-height:1.5}table{border-collapse:collapse}td,th{border:1px solid #888;padding:5px}img{max-width:100%}.page-break{page-break-before:always;border:0;height:0}</style></head><body>'+
    flowHtml.replace(/<div class="page-break"[^>]*>.*?<\/div>/gi,'<p style="page-break-before:always"></p>')+'</body></html>';
}

/* ======================= ZIP (store) + CRC32 ======================= */
const CRC_TABLE=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1); t[n]=c>>>0; } return t; })();
function crc32(u8){ let c=0xffffffff; for(let i=0;i<u8.length;i++) c=CRC_TABLE[(c^u8[i])&0xff]^(c>>>8); return (c^0xffffffff)>>>0; }
function zipStore(files){
  const enc=new TextEncoder(); const parts=[]; const central=[]; let offset=0;
  files.forEach(f=>{
    const name=enc.encode(f.name);
    const data=typeof f.data==='string'?enc.encode(f.data):f.data;
    const crc=crc32(data);
    const local=new Uint8Array(30+name.length); const dv=new DataView(local.buffer);
    dv.setUint32(0,0x04034b50,true); dv.setUint16(4,20,true); dv.setUint16(6,0x0800,true); dv.setUint16(8,0,true);
    dv.setUint16(10,0,true); dv.setUint16(12,0x21,true); dv.setUint32(14,crc,true); dv.setUint32(18,data.length,true); dv.setUint32(22,data.length,true);
    dv.setUint16(26,name.length,true); dv.setUint16(28,0,true); local.set(name,30);
    parts.push(local,data);
    const cd=new Uint8Array(46+name.length); const cv=new DataView(cd.buffer);
    cv.setUint32(0,0x02014b50,true); cv.setUint16(4,20,true); cv.setUint16(6,20,true); cv.setUint16(8,0x0800,true); cv.setUint16(10,0,true);
    cv.setUint16(12,0,true); cv.setUint16(14,0x21,true); cv.setUint32(16,crc,true); cv.setUint32(20,data.length,true); cv.setUint32(24,data.length,true);
    cv.setUint16(28,name.length,true); cv.setUint32(42,offset,true); cd.set(name,46);
    central.push(cd);
    offset+=local.length+data.length;
  });
  let cdSize=0; central.forEach(c=>cdSize+=c.length);
  const end=new Uint8Array(22); const ev=new DataView(end.buffer);
  ev.setUint32(0,0x06054b50,true); ev.setUint16(8,files.length,true); ev.setUint16(10,files.length,true); ev.setUint32(12,cdSize,true); ev.setUint32(16,offset,true);
  return new Blob([...parts,...central,end],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}

/* ======================= DOCX export ======================= */
function colorHex(c){
  if(!c) return null; c=String(c).trim().toLowerCase();
  if(c==='transparent'||c==='auto'||c==='inherit') return null;
  if(c[0]==='#'){ let h=c.slice(1); if(h.length===3) h=h.split('').map(x=>x+x).join(''); if(/^[0-9a-f]{6}$/.test(h)) return h.toUpperCase(); if(/^[0-9a-f]{8}$/.test(h)) return h.slice(0,6).toUpperCase(); return null; }
  const m=c.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  if(m) return m.slice(1,4).map(x=>Math.max(0,Math.min(255,Math.round(+x))).toString(16).padStart(2,'0')).join('').toUpperCase();
  const named={black:'000000',white:'FFFFFF',red:'FF0000',blue:'0000FF',green:'008000',yellow:'FFFF00',gray:'808080',grey:'808080',orange:'FFA500',purple:'800080',navy:'000080',teal:'008080',maroon:'800000',brown:'A52A2A',pink:'FFC0CB',gold:'FFD700',silver:'C0C0C0',lime:'00FF00',aqua:'00FFFF',cyan:'00FFFF',magenta:'FF00FF',fuchsia:'FF00FF',olive:'808000'};
  return named[c]||null;
}
function cleanFont(f){
  if(!f) return '';
  return String(f).split(',')[0].replace(/["']/g,'').trim();
}
function pageSpec(doc){
  const p=doc.page||{};
  const sizes={letter:[12240,15840],a4:[11906,16838],legal:[12240,20160]};
  let key=(p.size==='auto'||!p.size||p.size==='screen')?'letter':p.size;
  if(!sizes[key]) key='letter';
  let [w,h]=sizes[key];
  const land=p.orient==='landscape';
  if(land) [w,h]=[h,w];
  const margin={normal:1440,narrow:720,wide:2160}[p.margin||'normal']||1440;
  return {w,h,land,margin,contentTwips:w-2*margin,contentPx:(w-2*margin)/15};
}
function dataUrlImage(src){
  if(!src) return null;
  const m=/^data:(image\/(png|jpeg|jpg|gif|webp|bmp));base64,([\s\S]+)$/i.exec(src);
  if(!m) return null;
  try{
    const bin=atob(m[3].replace(/\s+/g,''));
    const bytes=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
    let ext=(m[2]||'png').toLowerCase(); if(ext==='jpg') ext='jpeg';
    if(ext==='jpeg') return {bytes,ext:'jpeg',mime:'image/jpeg'};
    if(ext==='png') return {bytes,ext:'png',mime:'image/png'};
    if(ext==='gif') return {bytes,ext:'gif',mime:'image/gif'};
    return null;
  }catch(e){ return null; }
}
function buildDocx(doc, flowNodes, imgDims){
  const title=doc.title||'Untitled';
  const ps=pageSpec(doc);
  const baseFont=cleanFont(doc.font)||'Georgia';
  const baseSize=Math.round((doc.fontSize||12)*2);
  const line=Math.round(240*(doc.lineHeight||1.6));
  const ctx={contentPx:ps.contentPx, imgDims:imgDims||{}, media:[], mediaIndex:{}, rels:[], nextId:1, nextRel:1, pStyle:baseFont};
  function addRel(type,target,targetMode){
    const id='rId'+(ctx.nextRel++);
    const rel={id,type,target,targetMode}; ctx.rels.push(rel);
    return id;
  }
  const REL_BASE='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  addRel(REL_BASE+'styles','styles.xml');
  let headerRid=null, footerRid=null;
  const hdrText=(doc.page&&doc.page.header||'').trim();
  const ftrText=(doc.page&&doc.page.footer||'').trim();
  if(hdrText) headerRid=addRel(REL_BASE+'header','header1.xml');
  if(ftrText) footerRid=addRel(REL_BASE+'footer','footer1.xml');

  const rPr=(f)=>{
    let x='';
    if(f.font) x+='<w:rFonts w:ascii="'+escAttr(f.font)+'" w:hAnsi="'+escAttr(f.font)+'"/>';
    if(f.bold) x+='<w:b/><w:bCs/>';
    if(f.italic) x+='<w:i/><w:iCs/>';
    if(f.underline) x+='<w:u w:val="single"/>';
    if(f.strike) x+='<w:strike/>';
    if(f.vert) x+='<w:vertAlign w:val="'+f.vert+'"/>';
    if(f.color) x+='<w:color w:val="'+f.color+'"/>';
    if(f.fill) x+='<w:shd w:val="clear" w:color="auto" w:fill="'+f.fill+'"/>';
    if(f.size){ const s=Math.max(2,Math.round(f.size)); x+='<w:sz w:val="'+s+'"/><w:szCs w:val="'+s+'"/>'; }
    return x;
  };
  const runText=(text,f)=>{
    if(!text) return '';
    const pieces=String(text).split('\n'); let out='';
    const pr=rPr(f); const rpr=pr?'<w:rPr>'+pr+'</w:rPr>':'';
    pieces.forEach((p,i)=>{
      if(i) out+='<w:r>'+rpr+'<w:br/></w:r>';
      if(p) out+='<w:r>'+rpr+'<w:t xml:space="preserve">'+esc(p)+'</w:t></w:r>';
    });
    return out;
  };
  const imageXml=(img,fmt)=>{
    const src=img.getAttribute('src')||'';
    const imgInfo=dataUrlImage(src);
    if(!imgInfo) return '';
    let key=imgInfo.ext+':'+src.length+':'+src.slice(0,64);
    let m=ctx.mediaIndex[key];
    if(!m){
      const n=ctx.media.length+1;
      const file='media/image'+n+'.'+imgInfo.ext;
      m={rid:addRel(REL_BASE+'image',file),file,bytes:imgInfo.bytes,name:'image'+n+'.'+imgInfo.ext,ext:imgInfo.ext};
      ctx.media.push(m); ctx.mediaIndex[key]=m;
    }
    const dim=ctx.imgDims[src]||{w:600,h:400};
    let wpx=0; const st=img.getAttribute('style')||'';
    const wm=st.match(/(?:^|;)\s*width\s*:\s*([\d.]+)(%|px)/i);
    if(wm){ wpx=wm[2]==='%'?(parseFloat(wm[1])/100)*ctx.contentPx:parseFloat(wm[1]); }
    if(!wpx || !isFinite(wpx)) wpx=Math.min(dim.w||600,ctx.contentPx);
    wpx=Math.max(24,Math.min(wpx,ctx.contentPx));
    const ratio=(dim.w&&dim.h)?dim.h/dim.w:0.66;
    const hpx=Math.max(18,wpx*ratio);
    const cx=Math.round(wpx*9525), cy=Math.round(hpx*9525);
    const id=ctx.nextId++; let name='Picture '+id;
    const alt=img.getAttribute('alt')||'';
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+id+'" name="'+escAttr(name)+'" descr="'+escAttr(alt)+'"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="'+escAttr(m.name)+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+m.rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };
  const runsXml=(node,fmt)=>{
    let out='';
    node.childNodes.forEach(n=>{
      if(n.nodeType===3){ out+=runText(n.nodeValue,fmt); return; }
      if(n.nodeType!==1) return;
      const tag=n.tagName;
      if(tag==='BR'){ out+='<w:r>'+(Object.keys(fmt).length?'<w:rPr>'+rPr(fmt)+'</w:rPr>':'')+'<w:br/></w:r>'; return; }
      if(tag==='IMG'){ out+=imageXml(n,fmt); return; }
      const f=Object.assign({},fmt);
      if(tag==='B'||tag==='STRONG') f.bold=true;
      else if(tag==='I'||tag==='EM') f.italic=true;
      else if(tag==='U') f.underline=true;
      else if(tag==='S'||tag==='STRIKE'||tag==='DEL') f.strike=true;
      else if(tag==='SUB') f.vert='subscript';
      else if(tag==='SUP') f.vert='superscript';
      else if(tag==='MARK') f.fill='FFE58A';
      else if(tag==='CODE') f.font='Consolas';
      else if(tag==='A'){
        f.underline=true; f.color='1D5FB0';
        const href=(n.getAttribute('href')||'').trim();
        const inner=runsXml(n,f);
        if(/^(https?:|mailto:|tel:)/i.test(href)&&inner){
          const rid=addRel(REL_BASE+'hyperlink',href,'External');
          out+='<w:hyperlink r:id="'+rid+'" w:history="1">'+inner+'</w:hyperlink>';
        } else if(inner){ out+=inner; }
        return;
      }
      else if(tag==='FONT'){
        const face=n.getAttribute('face'); if(face) f.font=cleanFont(face);
        if(n.getAttribute('color')){ const hx=colorHex(n.getAttribute('color')); if(hx) f.color=hx; }
        const szMap={1:16,2:20,3:24,4:28,5:36,6:48,7:72};
        if(n.getAttribute('size')&&szMap[n.getAttribute('size')]) f.size=szMap[n.getAttribute('size')];
      }
      const style=n.getAttribute&&n.getAttribute('style')||'';
      if(style){
        const st=n.style||{};
        if(st.fontWeight==='bold'||parseInt(st.fontWeight,10)>=600) f.bold=true;
        if(st.fontStyle==='italic') f.italic=true;
        const deco=(st.textDecoration||'')+' '+(st.textDecorationLine||'');
        if(/underline/.test(deco)) f.underline=true;
        if(/line-through/.test(deco)) f.strike=true;
        if(st.color){ const hx=colorHex(st.color); if(hx) f.color=hx; }
        if(st.backgroundColor){ const hx=colorHex(st.backgroundColor); if(hx) f.fill=hx; }
        if(st.fontFamily) f.font=cleanFont(st.fontFamily);
        if(st.fontSize){ const p=parseFloat(st.fontSize); if(p>0) f.size=Math.round(p*2); }
        if(st.verticalAlign==='super') f.vert='superscript';
        if(st.verticalAlign==='sub') f.vert='subscript';
      }
      out+=runsXml(n,f);
    });
    return out;
  };
  const jcOf=(el)=>{
    let a=(el.style&&el.style.textAlign)||'';
    if(!a) a=(el.getAttribute('align')||'');
    a=a.toLowerCase();
    if(a==='center') return 'center'; if(a==='right'||a==='end') return 'right'; if(a==='justify') return 'both'; if(a==='left'||a==='start') return 'left';
    return '';
  };
  const para=(inner,opts)=>{
    opts=opts||{};
    let pr='';
    if(opts.style) pr+='<w:pStyle w:val="'+opts.style+'"/>';
    if(opts.numId) pr+='<w:numPr><w:ilvl w:val="0"/><w:numId w:val="'+opts.numId+'"/></w:numPr>';
    if(opts.jc) pr+='<w:jc w:val="'+opts.jc+'"/>';
    if(opts.border) pr+='<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="999999"/></w:pBdr>';
    if(opts.spacing) pr+=opts.spacing;
    if(opts.indent) pr+='<w:ind w:left="720"/>';
    return '<w:p>'+(pr?'<w:pPr>'+pr+'</w:pPr>':'')+(inner||'')+'</w:p>';
  };
  const listXml=(el)=>{
    const isOl=el.tagName==='OL'; const numId=isOl?2:1; let x='';
    [...el.children].forEach(li=>{
      if(li.tagName!=='LI') return;
      // inline content of li (flatten nested blocks)
      const clone=li.cloneNode(true);
      x+=para(runsXml(clone,{}),{numId, style:'ListParagraph'});
    });
    return x;
  };
  const tableXml=(tbl)=>{
    const rows=[...tbl.querySelectorAll(':scope > tr, :scope > thead > tr, :scope > tbody > tr, :scope > tfoot > tr')];
    if(!rows.length) return '';
    const cols=Math.max(1,...rows.map(r=>[...r.children].reduce((a,c)=>a+(parseInt(c.getAttribute('colspan'),10)||1),0)));
    const totalW=Math.round(ctx.contentPx*15); const colW=Math.floor(totalW/cols);
    let x='<w:tbl><w:tblPr><w:tblW w:w="'+totalW+'" w:type="dxa"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(s=>'<w:'+s+' w:val="single" w:sz="4" w:space="0" w:color="8C8C8C"/>').join('')+'</w:tblBorders><w:tblCellMar><w:top w:w="60" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="60" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>';
    for(let i=0;i<cols;i++) x+='<w:gridCol w:w="'+colW+'"/>';
    x+='</w:tblGrid>';
    rows.forEach(tr=>{
      x+='<w:tr>';
      [...tr.children].forEach(cell=>{
        if(cell.tagName!=='TD'&&cell.tagName!=='TH') return;
        const span=Math.max(1,parseInt(cell.getAttribute('colspan'),10)||1);
        const isTh=cell.tagName==='TH';
        x+='<w:tc><w:tcPr><w:tcW w:w="'+(colW*span)+'" w:type="dxa"/>'+(span>1?'<w:gridSpan w:val="'+span+'"/>':'')+(isTh?'<w:shd w:val="clear" w:color="auto" w:fill="F0EBDF"/>':'')+'</w:tcPr>';
        const cellFmt=isTh?{bold:true}:{};
        const blocks=[...cell.children].filter(c=>/^(P|H[1-6]|BLOCKQUOTE|PRE|UL|OL|FIGURE)$/.test(c.tagName));
        if(blocks.length){ blocks.forEach(b=>{ x+=para(runsXml(b,cellFmt),{jc:jcOf(b)}); }); }
        else { x+=para(runsXml(cell,cellFmt),{}); }
        x+='</w:tc>';
      });
      x+='</w:tr>';
    });
    return x+'</w:tbl>';
  };

  let bodyXml='';
  let lastWasTable=false;
  (flowNodes||[]).forEach(el=>{
    if(el.nodeType!==1) return;
    const tag=el.tagName;
    if(el.classList&&el.classList.contains('page-break')){
      bodyXml+=para('<w:r><w:br w:type="page"/></w:r>',{});
      lastWasTable=false; return;
    }
    if(tag==='H1'){ bodyXml+=para(runsXml(el,{}),{style:'Title'}); lastWasTable=false; }
    else if(tag==='H2'){ bodyXml+=para(runsXml(el,{}),{style:'Heading1'}); lastWasTable=false; }
    else if(tag==='H3'){ bodyXml+=para(runsXml(el,{}),{style:'Heading2'}); lastWasTable=false; }
    else if(tag==='H4'){ bodyXml+=para(runsXml(el,{}),{style:'Heading3'}); lastWasTable=false; }
    else if(tag==='BLOCKQUOTE'){ bodyXml+=para(runsXml(el,{}),{style:'Quote'}); lastWasTable=false; }
    else if(tag==='PRE'){ bodyXml+=para(runsXml(el,{font:'Consolas',size:21}),{style:'Code'}); lastWasTable=false; }
    else if(tag==='UL'||tag==='OL'){ bodyXml+=listXml(el); lastWasTable=false; }
    else if(tag==='TABLE'){ bodyXml+=tableXml(el); lastWasTable=true; }
    else if(tag==='HR'){ bodyXml+=para('',{border:true}); lastWasTable=false; }
    else if(tag==='FIGURE'){
      const img=el.querySelector('img'), cap=el.querySelector('figcaption');
      if(img){ const holder=document.createElement('span'); holder.appendChild(img.cloneNode(true)); bodyXml+=para(runsXml(holder,{}),{jc:'center'}); }
      if(cap&&cap.textContent.trim()) bodyXml+=para(runsXml(cap,{italic:true,size:19}),{style:'Caption'});
      lastWasTable=false;
    } else {
      // paragraph / div / other block
      const holder=el.cloneNode(true);
      // unwrap figures/images nested in divs
      const jc=jcOf(el);
      const inner=runsXml(holder,{});
      if(inner.trim()) bodyXml+=para(inner,{jc, style:(el.classList&&el.classList.contains('doc-subtitle'))?'Subtitle':''});
      else bodyXml+=para('',{jc});
      lastWasTable=false;
    }
  });
  if(lastWasTable) bodyXml+=para('',{});

  // header / footer parts
  const storyXml=(text,kind,isFooter)=>{
    const parts=String(text).split(/(\{[a-z]+\})/gi); let runs='';
    parts.forEach(p=>{
      const m=p.match(/^\{(page|pages|title|date|time)\}$/i);
      if(m){
        const k=m[1].toLowerCase();
        if(k==='page') runs+='<w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple>';
        else if(k==='pages') runs+='<w:fldSimple w:instr=" NUMPAGES "><w:r><w:t>1</w:t></w:r></w:fldSimple>';
        else { const val=k==='title'?title:(k==='date'?new Date().toLocaleDateString():new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})); runs+=runText(val,{}); }
      } else if(p){ runs+=runText(p,{}); }
    });
    const rootTag=isFooter?'ftr':'hdr';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:'+rootTag+' xmlns:w="'+W_NS+'" xmlns:r="'+R_NS+'"><w:p><w:pPr><w:pStyle w:val="'+(isFooter?'Footer':'Header')+'"/><w:jc w:val="'+(isFooter?'center':'left')+'"/></w:pPr>'+runs+'</w:p></w:'+rootTag+'>';
  };

  // section properties
  const refs=(headerRid?'<w:headerReference w:type="default" r:id="'+headerRid+'"/>':'')+(footerRid?'<w:footerReference w:type="default" r:id="'+footerRid+'"/>':'');
  const sect='<w:sectPr>'+refs+'<w:pgSz w:w="'+ps.w+'" w:h="'+ps.h+'"'+(ps.land?' w:orient="landscape"':'')+'/><w:pgMar w:top="'+ps.margin+'" w:right="'+ps.margin+'" w:bottom="'+ps.margin+'" w:left="'+ps.margin+'" w:header="720" w:footer="720" w:gutter="0"/><w:cols w:space="720"/></w:sectPr>';

  const documentXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
    '<w:document xmlns:w="'+W_NS+'" xmlns:r="'+R_NS+'" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
    '<w:body>'+bodyXml+sect+'</w:body></w:document>';

  const stylesXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="'+W_NS+'">'+
    '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="'+escAttr(baseFont)+'" w:hAnsi="'+escAttr(baseFont)+'" w:cs="'+escAttr(baseFont)+'"/><w:sz w:val="'+baseSize+'"/><w:szCs w:val="'+baseSize+'"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="'+line+'" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'+
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:before="120" w:after="160"/></w:pPr><w:rPr><w:b/><w:sz w:val="52"/><w:szCs w:val="52"/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:rPr><w:i/><w:sz w:val="30"/><w:szCs w:val="30"/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="260" w:after="100"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="37"/><w:szCs w:val="37"/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="29"/><w:szCs w:val="29"/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="60"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:sz w:val="25"/><w:szCs w:val="25"/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:ind w:left="480"/><w:spacing w:after="160"/></w:pPr><w:rPr><w:i/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Code"><w:name w:val="Code"/><w:basedOn w:val="Normal"/><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F2EFE8"/><w:spacing w:after="140" w:line="260" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="Caption"/><w:basedOn w:val="Normal"/><w:rPr><w:i/><w:sz w:val="19"/><w:szCs w:val="19"/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="80"/></w:pPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Header"><w:name w:val="header"/><w:basedOn w:val="Normal"/><w:rPr><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>'+
    '<w:style w:type="paragraph" w:styleId="Footer"><w:name w:val="footer"/><w:basedOn w:val="Normal"/><w:rPr><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>'+
    '</w:styles>';

  const numberingXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="'+W_NS+'">'+
    '<w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Symbol" w:hAnsi="Symbol" w:hint="default"/></w:rPr></w:lvl></w:abstractNum>'+
    '<w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>'+
    '<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>';

  const relsXml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
    ctx.rels.map(r=>'<Relationship Id="'+r.id+'" Type="'+r.type+'" Target="'+escAttr(r.target)+'"'+(r.targetMode?' TargetMode="'+r.targetMode+'"':'')+'/>').join('')+'</Relationships>';

  const contentTypes='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
    '<Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/>'+
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'+
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>'+
    '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>'+
    (headerRid?'<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>':'')+
    (footerRid?'<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>':'')+
    '</Types>';

  const rootRels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
  const core='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>'+esc(title)+'</dc:title><dc:creator>Inkline</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">'+new Date().toISOString().replace(/\.\d+Z$/,'Z')+'</dcterms:created></cp:coreProperties>';

  const files=[
    {name:'[Content_Types].xml',data:contentTypes},
    {name:'_rels/.rels',data:rootRels},
    {name:'docProps/core.xml',data:core},
    {name:'word/document.xml',data:documentXml},
    {name:'word/styles.xml',data:stylesXml},
    {name:'word/numbering.xml',data:numberingXml},
    {name:'word/_rels/document.xml.rels',data:relsXml}
  ];
  if(headerRid) files.push({name:'word/header1.xml',data:storyXml(hdrText,'header',false)});
  if(footerRid) files.push({name:'word/footer1.xml',data:storyXml(ftrText,'footer',true)});
  ctx.media.forEach(m=>files.push({name:'word/'+m.file,data:m.bytes}));
  return zipStore(files);
}

/* ======================= DOCX import ======================= */
async function unzip(ab){
  const u8=new Uint8Array(ab), dv=new DataView(ab);
  let eocd=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--){ if(dv.getUint32(i,true)===0x06054b50){ eocd=i; break; } }
  if(eocd<0) throw new Error('Not a .docx (zip) file');
  const count=dv.getUint16(eocd+10,true); let off=dv.getUint32(eocd+16,true);
  const td=new TextDecoder('utf-8'); const files={};
  for(let n=0;n<count;n++){
    if(dv.getUint32(off,true)!==0x02014b50) break;
    const method=dv.getUint16(off+10,true), compSize=dv.getUint32(off+20,true);
    const nameLen=dv.getUint16(off+28,true), extraLen=dv.getUint16(off+30,true), commLen=dv.getUint16(off+32,true);
    const lo=dv.getUint32(off+42,true);
    const name=td.decode(u8.subarray(off+46,off+46+nameLen));
    const lnameLen=dv.getUint16(lo+26,true), lextraLen=dv.getUint16(lo+28,true);
    const start=lo+30+lnameLen+lextraLen;
    const comp=u8.subarray(start,start+compSize);
    let data;
    if(method===0) data=comp.slice();
    else if(method===8){
      if(typeof DecompressionStream==='undefined') throw new Error('This browser is too old to open .docx files');
      const stream=new Blob([comp]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      data=new Uint8Array(await new Response(stream).arrayBuffer());
    } else throw new Error('Unsupported .docx compression');
    files[name]=data;
    off+=46+nameLen+extraLen+commLen;
  }
  return files;
}

async function importDocx(ab){
  const files=await unzip(ab); const td=new TextDecoder('utf-8');
  if(!files['word/document.xml']) throw new Error('Not a Word document');
  const parser=new DOMParser();
  const parse=name=>files[name]?parser.parseFromString(td.decode(files[name]),'application/xml'):null;
  const docXml=parse('word/document.xml');
  if(docXml.getElementsByTagName('parsererror').length) throw new Error('Could not read the Word document');
  const body=docXml.getElementsByTagNameNS(W_NS,'body')[0];
  if(!body) throw new Error('Empty Word document');
  const wAttr=(el,n)=>{ if(!el) return null; return el.getAttributeNS(W_NS,n)||el.getAttribute('w:'+n)||el.getAttribute(n); };
  const child=(el,n)=>{ if(!el) return null; for(const c of el.children) if(c.localName===n) return c; return null; };
  const children=(el,n)=>[...el.children].filter(c=>c.localName===n);

  // relationships (document part)
  const rels={};
  const relXml=parse('word/_rels/document.xml.rels');
  if(relXml) [...relXml.getElementsByTagName('Relationship')].forEach(r=>{ rels[r.getAttribute('Id')]={target:r.getAttribute('Target')||'',mode:r.getAttribute('TargetMode')||''}; });
  const resolveTarget=t=>{ if(!t) return ''; if(t[0]==='/') return t.slice(1); return ('word/'+t).replace(/\/\.\//g,'/').replace(/\/[^/]+\/\.\.\//g,'/'); };
  // numbering formats
  const numFmt={};
  const numXml=parse('word/numbering.xml');
  if(numXml){
    const abs={};
    [...numXml.getElementsByTagNameNS(W_NS,'abstractNum')].forEach(a=>{
      const lvl=a.getElementsByTagNameNS(W_NS,'lvl')[0];
      const f=lvl?lvl.getElementsByTagNameNS(W_NS,'numFmt')[0]:null;
      abs[wAttr(a,'abstractNumId')]=f?wAttr(f,'val'):'decimal';
    });
    [...numXml.getElementsByTagNameNS(W_NS,'num')].forEach(n=>{
      const a=child(n,'abstractNumId');
      numFmt[wAttr(n,'numId')]=a?abs[wAttr(a,'val')]||'decimal':'decimal';
    });
  }
  const imgCache={};
  const imgTag=rid=>{
    const rel=rels[rid]; if(!rel) return '';
    const path=resolveTarget(rel.target);
    const data=files[path]; if(!data) return '';
    let mime='image/png'; const low=path.toLowerCase();
    if(/\.jpe?g$/.test(low)) mime='image/jpeg'; else if(/\.gif$/.test(low)) mime='image/gif'; else if(/\.webp$/.test(low)) mime='image/webp'; else if(/\.bmp$/.test(low)) mime='image/bmp'; else if(/\.svg$/.test(low)) mime='image/svg+xml';
    if(!imgCache[path]){
      let bin=''; const chunk=0x8000; for(let i=0;i<data.length;i+=chunk) bin+=String.fromCharCode.apply(null,data.subarray(i,i+chunk));
      imgCache[path]='data:'+mime+';base64,'+btoa(bin);
    }
    return '<img src="'+imgCache[path]+'" alt="">';
  };

  // runs -> HTML
  const inline=(node,fmt)=>{
    let out='';
    for(const n of node.childNodes){
      if(n.nodeType!==1) continue;
      const ln=n.localName;
      if(ln==='r'){
        const rPr=child(n,'rPr'); const f=Object.assign({},fmt);
        if(rPr){
          if(child(rPr,'b')&&wAttr(child(rPr,'b'),'val')!=='0'&&wAttr(child(rPr,'b'),'val')!=='false') f.bold=true;
          if(child(rPr,'i')&&wAttr(child(rPr,'i'),'val')!=='0'&&wAttr(child(rPr,'i'),'val')!=='false') f.italic=true;
          const u=child(rPr,'u'); if(u&&wAttr(u,'val')!=='none') f.underline=true;
          const strike=child(rPr,'strike'); if(strike&&wAttr(strike,'val')!=='0') f.strike=true;
          const va=child(rPr,'vertAlign'); if(va){ const v=wAttr(va,'val'); if(v==='superscript') f.sup=true; else if(v==='subscript') f.sub=true; }
          const col=child(rPr,'color'); if(col){ const v=wAttr(col,'val'); if(v&&v!=='auto') f.color=v; }
          const sz=child(rPr,'sz'); if(sz){ const v=parseInt(wAttr(sz,'val'),10); if(v) f.size=v; }
          const rf=child(rPr,'rFonts'); if(rf){ const v=wAttr(rf,'ascii')||wAttr(rf,'hAnsi'); if(v) f.font=v; }
          const hl=child(rPr,'highlight'); if(hl&&wAttr(hl,'val')&&wAttr(hl,'val')!=='none') f.fill=hlColor(wAttr(hl,'val'));
          const shd=child(rPr,'shd'); if(shd&&wAttr(shd,'fill')&&wAttr(shd,'fill')!=='auto') f.fill=colorHex('#'+wAttr(shd,'fill'))||f.fill;
        }
        let inner='';
        for(const c of n.children){
          const cl=c.localName;
          if(cl==='t') inner+=esc(c.textContent||'');
          else if(cl==='tab') inner+='&nbsp;&nbsp;&nbsp;&nbsp;';
          else if(cl==='br') inner+='<br>';
          else if(cl==='cr') inner+='<br>';
          else if(cl==='noBreakHyphen') inner+='-';
          else if(cl==='drawing'||cl==='pict'){
            const blip=c.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main','blip')[0];
            const rid=blip?blip.getAttributeNS(R_NS,'embed')||blip.getAttribute('r:embed'):'';
            const tag=rid?imgTag(rid):'';
            if(tag) inner+=tag;
          }
        }
        out+=inner?wrapRun(inner,f):'';
      } else if(ln==='hyperlink'){
        const inner=inline(n,fmt);
        const rid=n.getAttributeNS(R_NS,'id')||n.getAttribute('r:id');
        const rel=rid?rels[rid]:null;
        out+=rel?'<a href="'+escAttr(rel.target)+'">'+inner+'</a>':inner;
      } else if(ln==='fldSimple'){
        out+=inline(n,fmt);
      } else if(ln==='ins'||ln==='smartTag'||ln==='sdt'||ln==='sdtContent'||ln==='moveTo'||ln==='bookmarkStart'||ln==='bookmarkEnd'){
        out+=inline(n,fmt);
      }
    }
    return out;
  };
  const hlNames={yellow:'FFFF00',cyan:'00FFFF',magenta:'FF00FF',blue:'0000FF',red:'FF0000',darkBlue:'000080',darkCyan:'008080',darkGreen:'008000',darkMagenta:'800080',darkRed:'800000',darkYellow:'808000',darkGray:'808080',lightGray:'C0C0C0',black:'000000',white:'FFFFFF',green:'00FF00',darkBlue2:'000080'};
  function hlColor(v){ return hlNames[v]||colorHex(v)||'FFFF00'; }
  function wrapRun(inner,f){
    if(!inner) return '';
    let styles=[];
    if(f.font){ const fn=cleanFont(f.font); if(fn&&!/^(calibri|aptos|arial|helvetica|times new roman)$/i.test(fn)) styles.push('font-family:\''+fn.replace(/'/g,'')+'\',serif'); else if(fn) styles.push('font-family:\''+fn.replace(/'/g,'')+'\',sans-serif'); }
    if(f.size){ styles.push('font-size:'+(f.size/2)+'pt'); }
    if(f.color){ styles.push('color:#'+f.color); }
    if(f.fill){ styles.push('background-color:#'+f.fill); }
    let out=inner;
    if(styles.length) out='<span style="'+styles.join(';')+'">'+out+'</span>';
    if(f.sup) out='<sup>'+out+'</sup>';
    if(f.sub) out='<sub>'+out+'</sub>';
    if(f.strike) out='<s>'+out+'</s>';
    if(f.underline) out='<u>'+out+'</u>';
    if(f.italic) out='<i>'+out+'</i>';
    if(f.bold) out='<b>'+out+'</b>';
    return out;
  }
  let html=''; let listBuf=''; let listTag='ul';
  const flushList=()=>{ if(listBuf){ html+=listTag+listBuf+'</'+listTag+'>'; listBuf=''; } };
  const tableHtml=tbl=>{
    let x='<table>';
    for(const tr of children(tbl,'tr')){
      const trPr=child(tr,'trPr'); const isHeader=trPr&&child(trPr,'tblHeader')&&wAttr(child(trPr,'tblHeader'),'val')!=='0';
      x+='<tr>';
      for(const tc of children(tr,'tc')){
        const tcPr=child(tc,'tcPr');
        const vm=tcPr?child(tcPr,'vMerge'):null;
        if(vm&&(wAttr(vm,'val')||'continue')==='continue') continue;
        const spanEl=tcPr?child(tcPr,'gridSpan'):null;
        const span=spanEl?parseInt(wAttr(spanEl,'val'),10)||1:1;
        const tag=isHeader?'th':'td';
        const ps=children(tc,'p');
        let inner='';
        if(ps.length<=1) inner=ps.length?inline(ps[0],{}):'';
        else inner=ps.map(p=>'<p>'+inline(p,{})+'</p>').join('');
        x+='<'+tag+(span>1?' colspan="'+span+'"':'')+'>'+(inner||'<br>')+'</'+tag+'>';
      }
      x+='</tr>';
    }
    return x+'</table>';
  };
  const paraToHtml=(p,style)=>{
    if(style==='Title') return {blk:'<h1>'+inline(p,{})+'</h1>'};
    if(style==='Subtitle') return {blk:'<p class="doc-subtitle">'+inline(p,{})+'</p>'};
    if(style==='Heading1') return {blk:'<h2>'+inline(p,{})+'</h2>'};
    if(style==='Heading2') return {blk:'<h3>'+inline(p,{})+'</h3>'};
    if(style==='Heading3'||style==='Heading4') return {blk:'<h4>'+inline(p,{})+'</h4>'};
    if(style==='Quote'||style==='IntenseQuote') return {blk:'<blockquote>'+inline(p,{})+'</blockquote>'};
    if(style==='Code'||style==='HTMLPreformatted'||style==='MacroText') return {blk:'<pre>'+inline(p,{})+'</pre>'};
    return null;
  };

  for(const el of body.children){
    if(el.localName==='p'){
      const pPr=child(el,'pPr');
      const ps=pPr?child(pPr,'pStyle'):null;
      const style=ps?wAttr(ps,'val'):'';
      const numPr=pPr?child(pPr,'numPr'):null;
      const jcEl=pPr?child(pPr,'jc'):null; const jc=jcEl?wAttr(jcEl,'val'):'';
      // page break paragraph?
      if(el.getElementsByTagNameNS(W_NS,'br').length && [...el.getElementsByTagNameNS(W_NS,'br')].some(b=>wAttr(b,'type')==='page') && !(el.textContent||'').trim()){
        flushList(); html+='<div class="page-break" contenteditable="false"><span>Page break</span></div>'; continue;
      }
      // image-only paragraph
      const imgs=el.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main','blip');
      if(imgs.length && !(el.textContent||'').trim()){
        let src='';
        for(const b of imgs){ const rid=b.getAttributeNS(R_NS,'embed')||b.getAttribute('r:embed'); if(rid){ const rel=rels[rid]; if(rel){ const path=resolveTarget(rel.target); if(files[path]){ let mime='image/png'; if(/\.jpe?g$/i.test(path)) mime='image/jpeg'; else if(/\.gif$/i.test(path)) mime='image/gif'; else if(/\.webp$/i.test(path)) mime='image/webp'; if(!imgCache[path]){ let bin=''; const data=files[path], ch=0x8000; for(let i=0;i<data.length;i+=ch) bin+=String.fromCharCode.apply(null,data.subarray(i,i+ch)); imgCache[path]='data:'+mime+';base64,'+btoa(bin); } src=imgCache[path]; break; } } } }
        if(src){ flushList(); html+='<figure class="img-fig"><img src="'+src+'" alt=""></figure>'; continue; }
      }
      const inner=inline(el,{});
      const styled=style?paraToHtml(el,style):null;
      if(styled){ flushList(); html+=styled.blk; continue; }
      if(numPr&&wAttr(child(numPr,'numId'),'val')!=='0'){
        const numId=wAttr(child(numPr,'numId'),'val');
        const fmt=numFmt[numId]||'decimal';
        const tag=fmt==='bullet'?'ul':'ol';
        if(listBuf&&listTag!==tag) flushList();
        listTag=tag; listBuf+='<li>'+(inner||'<br>')+'</li>';
        continue;
      }
      flushList();
      const styleAttr=jc?({center:'text-align:center',right:'text-align:right',end:'text-align:right',both:'text-align:justify'}[jc]||''):'';
      if(inner||styleAttr) html+='<p'+(styleAttr?' style="'+styleAttr+'"':'')+'>'+(inner||'<br>')+'</p>';
    } else if(el.localName==='tbl'){
      flushList(); html+=tableHtml(el);
    } else if(el.localName==='sdt'){
      const content=child(el,'sdtContent'); if(!content) continue;
      // simple: render nested paragraphs/tables
      for(const sub of content.children){
        if(sub.localName==='p'){ const inner=inline(sub,{}); if(inner) html+='<p>'+inner+'</p>'; }
        else if(sub.localName==='tbl') html+=tableHtml(sub);
      }
    }
  }
  flushList();

  // section properties: page size, margins, header/footer
  let page={size:'letter',orient:'portrait',margin:'normal',header:'',footer:''};
  const sect=body.getElementsByTagNameNS(W_NS,'sectPr')[0];
  if(sect){
    const pgSz=child(sect,'pgSz');
    if(pgSz){
      const w=parseInt(wAttr(pgSz,'w'),10), h=parseInt(wAttr(pgSz,'h'),10);
      if(w&&h){
        page.orient=w>h?'landscape':'portrait';
        const mn=Math.min(w,h), mx=Math.max(w,h);
        if(Math.abs(mn-11906)<80&&Math.abs(mx-16838)<80) page.size='a4';
        else if(Math.abs(mn-12240)<80&&Math.abs(mx-20160)<80) page.size='legal';
        else page.size='letter';
      }
    }
    const pgMar=child(sect,'pgMar');
    if(pgMar){
      const m=parseInt(wAttr(pgMar,'left')||wAttr(pgMar,'top')||'1440',10);
      if(m&&m<=1000) page.margin='narrow'; else if(m>=1900) page.margin='wide'; else page.margin='normal';
    }
    const extractStory=(refEl)=>{
      if(!refEl) return '';
      const rid=refEl.getAttributeNS(R_NS,'id')||refEl.getAttribute('r:id');
      const rel=rid?rels[rid]:null; if(!rel) return '';
      const p=parse(resolveTarget(rel.target)); if(!p) return '';
      const ps=[...p.getElementsByTagNameNS(W_NS,'p')];
      let text='';
      ps.forEach(par=>{
        let s='';
        const walk=node=>{
          for(const c of node.children){
            if(c.localName==='t') s+=c.textContent||'';
            else if(c.localName==='fldSimple'){
              const instr=(c.getAttribute('w:instr')||c.getAttributeNS(W_NS,'instr')||'').toUpperCase();
              if(instr.includes('PAGE')&&!instr.includes('NUMPAGES')) s+='{page}'; else if(instr.includes('NUMPAGES')) s+='{pages}'; else s+=c.textContent||'';
            } else if(c.localName==='fldChar'||c.localName==='instrText'){
              const instr=(c.textContent||'').toUpperCase();
              if(instr.trim()==='PAGE'&&!instr.includes('NUMPAGES')) s+='{page}'; else if(instr.includes('NUMPAGES')) s+='{pages}';
            } else walk(c);
          }
        };
        walk(par);
        if(s.trim()) text+=(text?' ':'')+s.trim();
      });
      return text;
    };
    const hRef=[...children(sect,'headerReference')].find(r=>(wAttr(r,'type')||'default')==='default');
    const fRef=[...children(sect,'footerReference')].find(r=>(wAttr(r,'type')||'default')==='default');
    page.header=extractStory(hRef)||''; page.footer=extractStory(fRef)||'';
  }

  let title='';
  const core=parse('docProps/core.xml');
  if(core){ const t=core.getElementsByTagName('dc:title')[0]; if(t&&t.textContent.trim()) title=t.textContent.trim(); }
  return {html:html||'<p><br></p>', page, title};
}

/* ======================= plain file import ======================= */
function importTextFile(name, text){
  const base=(name||'Untitled').replace(/\.[^.]+$/,'');
  const ext=((name||'').match(/\.([^.]+)$/)||[])[1];
  const e=(ext||'').toLowerCase();
  if(e==='docx') return null; // handled separately
  if((e==='html'||e==='htm'||e==='doc')&&/<(html|body|p|h1|div|table)[\s>]/i.test(text)){
    const m=text.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    let html=m?m[1]:text;
    html=html.replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<script[\s\S]*?<\/script>/gi,'');
    const mm=text.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if(e==='doc') html=html.replace(/<div class=["']?page-break["']?[^>]*>[\s\S]*?<\/div>/gi,'<div class="page-break" contenteditable="false"><span>Page break</span></div>');
    return {title:mm?mm[1].trim():base, html:html.trim()||'<p><br></p>'};
  }
  if(e==='md'||e==='markdown'){
    let md=text; let t=base;
    const m=md.match(/^#\s+(.+)\n?/); if(m){ t=m[1].trim(); md=md.slice(m[0].length); }
    return {title:t, html:mdToHtml(md)||'<p><br></p>'};
  }
  const clean=text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g,'').replace(/\r\n?/g,'\n');
  const paras=clean.split(/\n{2,}/).map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join('');
  return {title:base, html:paras||'<p><br></p>'};
}

window.InklineIO={mdToHtml,toMarkdown,toPlainText,buildHtmlDocument,buildWordHtml,buildDocx,importDocx,importTextFile,zipStore,unzip};
})();

/* Inkline 6 - device sync with Supabase: email-link sign-in, optional passphrase encryption.
   Config comes from /js/inkline-sync-config.js (window.INKLINE_SYNC_CONFIG) or from the Sync dialog (saved on this device). */
(function(){
'use strict';

const LS_CFG='inkline-sync-cfg', LS_SES='inkline-sync-session', LS_PASS='inkline-sync-pass', LS_LAST='inkline-sync-last', LS_PENDING='inkline-sync-pending', LS_EMAIL='inkline-sync-email';
const WIN_CFG=window.INKLINE_SYNC_CONFIG||{};
const SETUP_SQL='create table if not exists public.inkline_docs (\n'+
'  user_id uuid not null references auth.users(id) on delete cascade,\n'+
'  doc_id text not null,\n'+
'  updated bigint not null,\n'+
'  enc boolean not null default false,\n'+
'  iv text,\n'+
'  data text not null default \'\',\n'+
'  deleted boolean not null default false,\n'+
'  primary key (user_id, doc_id)\n'+
');\n'+
'alter table public.inkline_docs enable row level security;\n'+
'drop policy if exists "Inkline own documents" on public.inkline_docs;\n'+
'create policy "Inkline own documents" on public.inkline_docs\n'+
'  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);\n'+
'grant select, insert, update, delete on public.inkline_docs to authenticated;\n'+
'notify pgrst, \'reload schema\';';

let cfg=null, session=null, passphrase='', app=null;
let started=false, syncing=false, applying=false, syncTimer=null, syncPromise=null;
let status='off', statusMsg='', lastSync=0, lastError='';
let cryptoKey=null, cryptoFor='';
let pendingDeletes=[];
let linkNotice='';

function readSaved(k, fallback){ try{ const raw=localStorage.getItem(k); return raw?JSON.parse(raw):fallback; }catch(e){ return fallback; } }
function saveKey(k, v){ try{ if(v===null||v===undefined) localStorage.removeItem(k); else localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function readCfg(){
  if(WIN_CFG&&WIN_CFG.url&&WIN_CFG.anonKey) return {url:String(WIN_CFG.url).replace(/\/+$/,''),anonKey:String(WIN_CFG.anonKey)};
  const o=readSaved(LS_CFG,null);
  if(o&&o.url&&o.anonKey) return {url:String(o.url).replace(/\/+$/,''),anonKey:String(o.anonKey)};
  return null;
}
function baked(){ return !!(WIN_CFG&&WIN_CFG.url&&WIN_CFG.anonKey); }

function loadSession(){
  const s=readSaved(LS_SES,null);
  if(s&&s.access_token){ session=s; if(!session.user) session.user={id:'',email:''}; }
  else session=null;
}
function saveSession(){ saveKey(LS_SES, session); }
function savePending(){ saveKey(LS_PENDING, pendingDeletes); }

function b64(buf){
  const u=new Uint8Array(buf); let s='';
  for(let i=0;i<u.length;i+=0x8000) s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));
  return btoa(s);
}
function unb64(str){
  const bin=atob(str); const u=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) u[i]=bin.charCodeAt(i);
  return u;
}
function utf8(s){ return new TextEncoder().encode(s); }
function fromUtf8(u){ return new TextDecoder().decode(u); }

async function getKey(){
  if(!passphrase) return null;
  const who=(session&&session.user&&session.user.id)||'local';
  const tag=who+'|'+passphrase;
  if(cryptoKey&&cryptoFor===tag) return cryptoKey;
  if(!window.crypto||!crypto.subtle) throw new Error('This browser cannot encrypt. Use a newer browser or leave the passphrase empty.');
  const base=await crypto.subtle.importKey('raw',utf8(passphrase),'PBKDF2',false,['deriveKey']);
  const salt=utf8('inkline-sync-v1:'+who);
  cryptoKey=await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  cryptoFor=tag;
  return cryptoKey;
}
async function encryptText(txt){
  const key=await getKey(); if(!key) return null;
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,utf8(txt));
  return {data:b64(ct), iv:b64(iv)};
}
async function decryptText(data, iv){
  const key=await getKey(); if(!key) throw new Error('passphrase');
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv||'')},key,unb64(data||''));
  return fromUtf8(pt);
}

function setStatus(s, msg){
  status=s; statusMsg=msg||'';
  updateChip(); updateDialogState();
  if(app&&app.onStatus){ try{ app.onStatus(s,msg||''); }catch(e){} }
}
function updateChip(){
  const chip=document.getElementById('syncChip'); if(!chip) return;
  const on=!!cfg&&!!session&&!!session.user&&!!session.user.email;
  chip.hidden=!on;
  if(!on){ chip.textContent=''; return; }
  const label=status==='syncing'?'Syncing…':status==='error'?'Sync problem':status==='pass'?'Passphrase needed':status==='offline'?'Sync offline':status==='signed_out'?'Sign in again':'Synced';
  chip.textContent=label;
  chip.title=statusMsg||('Synced to '+(session.user.email||'your account'));
  chip.dataset.state=status;
}
function updateDialogState(){
  const box=document.getElementById('syncState'); if(!box) return;
  box.textContent=statusText();
}
function statusText(){
  if(!cfg) return 'Sync is not set up yet.';
  if(!session) return 'Not signed in.';
  if(status==='syncing') return 'Syncing…';
  if(status==='pass') return statusMsg||'This account uses a passphrase. Enter it below to unlock your documents.';
  if(status==='error') return 'The last sync did not finish. Local saves still work.';
  if(status==='offline') return 'You are offline. Changes sync when you are back online.';
  if(status==='signed_out') return 'Sign in again to continue sync.';
  const who=(session.user&&session.user.email)||'';
  return 'Signed in as '+(who||'your account')+(lastSync?' · last sync '+new Date(lastSync).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):' · not synced yet');
}

async function authCall(path, opts){
  const o=opts||{};
  const headers={'apikey':cfg.anonKey,'Content-Type':'application/json'};
  if(o.token) headers.Authorization='Bearer '+o.token;
  return fetch(cfg.url+path,{method:o.method||'GET',headers,body:o.body!==undefined?JSON.stringify(o.body):undefined,cache:'no-store'});
}
function httpError(res, data){
  let msg='';
  if(data){ msg=data.message||data.msg||data.error_description||data.error||''; if(typeof msg!=='string') msg=''; }
  const err=new Error(msg||('Server error '+res.status)); err.status=res.status; return err;
}
async function refreshSession(){
  if(!session) return false;
  const now=Math.floor(Date.now()/1000);
  if(session.expires_at&&now<Number(session.expires_at)-90) return true;
  if(!session.refresh_token) return false;
  let res;
  try{ res=await authCall('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}); }
  catch(e){ throw new Error('network'); }
  if(!res.ok) return false;
  const j=await res.json();
  if(!j.access_token) return false;
  session.access_token=j.access_token;
  session.refresh_token=j.refresh_token||session.refresh_token;
  session.expires_at=j.expires_at||(Math.floor(Date.now()/1000)+(Number(j.expires_in)||3600));
  if(j.user&&j.user.id) session.user={id:j.user.id,email:j.user.email||''};
  saveSession();
  return true;
}
async function api(path, opts){
  const o=opts||{};
  const send=async()=>{
    const headers={'apikey':cfg.anonKey,'Authorization':'Bearer '+session.access_token,'Content-Type':'application/json'};
    if(o.prefer) headers.Prefer=o.prefer;
    try{
      return await fetch(cfg.url+path,{method:o.method||'GET',headers,body:o.body!==undefined?JSON.stringify(o.body):undefined,cache:'no-store'});
    }catch(e){ throw new Error('network'); }
  };
  if(!(await refreshSession())) throw new Error('signin');
  let res=await send();
  if(res.status===401){
    session.expires_at=0;
    if(await refreshSession()) res=await send();
    if(res.status===401) throw new Error('signin');
  }
  if(!res.ok){
    let data=null; try{ data=await res.json(); }catch(e){}
    throw httpError(res,data);
  }
  return res;
}

async function sendMagicLink(email){
  if(!cfg) throw new Error('Set the sync server first');
  const clean=String(email||'').trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new Error('Enter a valid email address');
  saveKey(LS_EMAIL, clean);
  const redirect=location.origin+location.pathname;
  let res;
  try{
    res=await authCall('/auth/v1/otp?redirect_to='+encodeURIComponent(redirect),{method:'POST',body:{email:clean,create_user:true,gotrue_meta_security:{}}});
  }catch(e){ throw new Error('Could not reach the sync server. Check your connection.'); }
  if(!res.ok){
    let data=null; try{ data=await res.json(); }catch(e){}
    throw httpError(res,data);
  }
  return true;
}
async function fetchUser(){
  if(!session) return null;
  if(!(await refreshSession())) return null;
  let res;
  try{ res=await authCall('/auth/v1/user',{token:session.access_token}); }
  catch(e){ throw new Error('network'); }
  if(!res.ok) return null;
  const u=await res.json();
  if(!u||!u.id) return null;
  session.user={id:u.id,email:u.email||''};
  saveSession();
  try{ localStorage.setItem('inkline-sync-user',u.id); }catch(e){}
  return session.user;
}
function captureLink(){
  const h=location.hash||'', q=location.search||'';
  if(h.indexOf('access_token=')>=0){
    const p=new URLSearchParams(h.slice(1));
    const at=p.get('access_token'); const rt=p.get('refresh_token');
    if(at){
      session={access_token:at,refresh_token:rt||'',expires_at:Number(p.get('expires_at'))||(Math.floor(Date.now()/1000)+(Number(p.get('expires_in'))||3600)),user:{id:'',email:''}};
      saveSession();
      try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
      linkNotice='Signed in. Sync is starting.';
      return;
    }
  }
  const err=/[#?&]error_description=([^&]+)/.exec(h+'&'+q.replace(/^\?/,''));
  if(err){
    let t=decodeURIComponent(err[1]).replace(/\+/g,' ');
    linkNotice='Sign-in link problem: '+t;
    try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
  }
}

function snapshotDoc(d){
  return {id:d.id,title:d.title||'Untitled',html:d.html||'',page:d.page||{},font:d.font,fontSize:d.fontSize,lineHeight:d.lineHeight,updated:Number(d.updated)||0,created:Number(d.created)||0,pinned:!!d.pinned};
}
function noteOffline(){ if(typeof navigator!=='undefined'&&navigator.onLine===false) return true; return false; }

async function runSync(opts){
  if(!cfg||!session||!app||!started) return false;
  if(noteOffline()){ setStatus('offline','Offline. Changes save on this device and sync when online.'); return false; }
  syncing=true; setStatus('syncing','Checking for changes');
  let ok=false, sent=0, got=0, locked=0, changed=false;
  try{
    if(app.flush){ try{ app.flush(); }catch(e){} }
    const res=await api('/rest/v1/inkline_docs?select=doc_id,updated,enc,iv,data,deleted');
    const rows=await res.json();
    const remote={}, pulled=[], lockedIds={};
    for(const row of rows||[]){
      const up=Number(row.updated)||0;
      remote[row.doc_id]={updated:up,deleted:!!row.deleted};
      if(row.deleted){ pulled.push({id:row.doc_id,deleted:true,updated:up}); continue; }
      try{
        let payload=null;
        if(row.enc){
          if(!passphrase){ locked++; lockedIds[row.doc_id]=true; continue; }
          payload=JSON.parse(await decryptText(row.data,row.iv));
        } else payload=JSON.parse(row.data||'{}');
        payload.id=row.doc_id; payload.updated=up;
        pulled.push({id:row.doc_id,doc:payload,updated:up});
      }catch(e){ locked++; lockedIds[row.doc_id]=true; }
    }
    if(pulled.length&&app.applyRemote){
      applying=true;
      try{ changed=!!app.applyRemote(pulled); } finally { applying=false; }
      got=pulled.length;
    }
    const local=(app.getDocs?app.getDocs():[]).map(snapshotDoc);
    const uploads=[];
    for(const d of local){
      const r=remote[d.id];
      if(!passphrase&&lockedIds[d.id]) continue;
      const up=d.updated||0;
      if(r && !r.deleted && up<=r.updated) continue;
      if(r && r.deleted && up<=r.updated) continue;
      const body=JSON.stringify({title:d.title,html:d.html,page:d.page,font:d.font,fontSize:d.fontSize,lineHeight:d.lineHeight,created:d.created,pinned:d.pinned});
      const row={user_id:session.user.id,doc_id:d.id,updated:up||Date.now(),deleted:false};
      if(passphrase){
        const enc=await encryptText(body);
        row.enc=true; row.iv=enc.iv; row.data=enc.data;
      } else {
        row.enc=false; row.iv=null; row.data=body;
      }
      uploads.push(row);
    }
    const dels=[];
    if(pendingDeletes.length){
      for(const x of pendingDeletes){
        if(lockedIds[x.id]&&!passphrase) continue;
        dels.push({user_id:session.user.id,doc_id:x.id,updated:x.updated,deleted:true,enc:false,iv:null,data:''});
      }
    }
    if(dels.length){
      await api('/rest/v1/inkline_docs?on_conflict=user_id,doc_id',{method:'POST',prefer:'resolution=merge-duplicates,return=minimal',body:dels});
      const sentIds={}; dels.forEach(x=>{ sentIds[x.doc_id]=true; });
      pendingDeletes=pendingDeletes.filter(x=>!sentIds[x.id]); savePending();
    }
    if(uploads.length){
      await api('/rest/v1/inkline_docs?on_conflict=user_id,doc_id',{method:'POST',prefer:'resolution=merge-duplicates,return=minimal',body:uploads});
      sent=uploads.length;
    }
    lastSync=Date.now(); try{ localStorage.setItem(LS_LAST,String(lastSync)); }catch(e){}
    ok=true;
    if(locked>0&&!passphrase) setStatus('pass','Enter your sync passphrase to open '+locked+' locked document'+(locked===1?'':'s')+'.');
    else if(locked>0) setStatus('pass','Some documents could not be unlocked. Check the passphrase.');
    else setStatus('synced', sent||got ? ('Synced · '+sent+' sent · '+got+' checked') : 'All changes are synced');
  }catch(e){
    const m=(e&&e.message)||'Sync failed';
    if(m==='signin'){ session=null; saveSession(); setStatus('signed_out','Sign in again to continue sync.'); if(app&&app.onAuthLost){ try{ app.onAuthLost(); }catch(_){} } }
    else if(m==='passphrase'){ setStatus('pass','Enter your sync passphrase.'); }
    else if(m==='network'){ setStatus(noteOffline()?'offline':'error', noteOffline()?'Offline. Changes sync when you are back online.':'Could not reach the sync server. Local saves still work.'); }
    else { lastError=m; setStatus('error',m); }
  }
  syncing=false;
  updateChip();
  if(app&&app.onSynced){ try{ app.onSynced(ok,{changed,status,msg:statusMsg}); }catch(e){} }
  return ok;
}
function syncNow(opts){
  if(!cfg||!session||!app||!started) return Promise.resolve(false);
  if(syncing) return syncPromise.then(()=>syncNow(opts));
  syncPromise=runSync(opts);
  return syncPromise.then(v=>{ syncPromise=null; return v; }, e=>{ syncPromise=null; throw e; });
}
function scheduleSync(delay){
  if(!cfg||!session||!started||applying) return;
  clearTimeout(syncTimer);
  syncTimer=setTimeout(()=>{ syncTimer=null; if(started&&cfg&&session&&!syncing&&!applying) syncNow(); }, delay||1200);
}
function noteLocalSave(){ scheduleSync(1500); }
function markDeleted(id){
  if(!id) return;
  pendingDeletes=pendingDeletes.filter(x=>x.id!==id);
  pendingDeletes.push({id,updated:Date.now()});
  savePending();
  scheduleSync(700);
}

async function setPassphrase(value){
  const v=String(value||'');
  if(v&&v.length<8) throw new Error('Use at least 8 characters for the passphrase');
  if(v===passphrase){ if(app&&app.toast) app.toast('Passphrase saved'); return; }
  // Pull first so remote-only documents are included before the mode changes.
  if(session) await syncNow();
  passphrase=v; cryptoKey=null; cryptoFor='';
  try{ if(v) localStorage.setItem(LS_PASS,v); else localStorage.removeItem(LS_PASS); }catch(e){}
  if(app&&app.getDocs){
    const stamp=Date.now();
    app.getDocs().forEach(d=>{ d.updated=stamp; });
    if(app.saveLocal) await app.saveLocal();
  }
  if(session) await syncNow();
  if(app&&app.toast) app.toast(v?'Passphrase on. Documents upload locked.':'Passphrase off. Documents upload without a lock.');
}
async function signOut(){
  clearTimeout(syncTimer);
  if(cfg&&session){
    try{ await authCall('/auth/v1/logout',{method:'POST',token:session.access_token}); }catch(e){}
  }
  session=null; saveSession(); cryptoKey=null; cryptoFor='';
  pendingDeletes=[]; savePending();
  setStatus('signed_out','Signed out. Documents stay on this device.');
}

/* ---------- Sync dialog ---------- */
function sqlBox(){
  return '<details class="sync-sql"><summary>Database SQL (run once in Supabase)</summary><p class="note">Open your Supabase project, go to SQL Editor, paste this, and press Run.</p><pre id="syncSqlText">'+SETUP_SQL.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</pre><button class="btn small" type="button" id="syncSqlCopy">Copy SQL</button></details>';
}
function configForm(){
  return '<p class="sub">Sync uses your own Supabase project. Documents leave this device only when you are signed in. Sign-in by email link keeps the setup simple.</p>'+
    '<ol class="sync-steps"><li>Create a project at supabase.com.</li><li>Run the SQL below in the SQL Editor.</li><li>Add <b>'+escHtml(location.origin+location.pathname)+'</b> under Authentication, URL Configuration, Redirect URLs.</li><li>Paste the Project URL and anon public key here.</li></ol>'+
    sqlBox()+
    '<label for="syncUrl">Project URL</label><input id="syncUrl" type="url" placeholder="https://your-project.supabase.co" value="'+escAttr((cfg&&cfg.url)||'')+'">'+
    '<label for="syncKey">Anon public key</label><input id="syncKey" type="text" placeholder="eyJhbGciOi..." value="'+escAttr((cfg&&cfg.anonKey)||'')+'" autocomplete="off" spellcheck="false">'+
    '<div class="row end"><button class="btn" type="button" data-modal-close>Close</button><button class="btn primary" type="button" id="syncCfgSave">Save server</button></div>';
}
function signInForm(){
  const email=readSaved(LS_EMAIL,'');
  return '<p class="sub">Sign in with your email. Inkline sends a one-time link through Supabase. Open the link on this device: it returns to Inkline, signs you in, and syncs your documents.</p>'+
    '<label for="syncEmail">Email</label><input id="syncEmail" type="email" placeholder="you@example.com" value="'+escAttr(typeof email==='string'?email:'')+'" autocomplete="email">'+
    '<div id="syncMsg" class="sync-msg" role="status"></div>'+
    '<div class="row end">'+(baked()?'':'<button class="btn" type="button" id="syncCfgEdit">Server settings</button>')+'<button class="btn primary" type="button" id="syncSend">Send sign-in link</button></div>';
}
function signedInForm(){
  return '<p class="sub">Documents save on this device first. Sync copies them to your Supabase project and to your other devices.</p>'+
    '<div id="syncState" class="sync-state">'+escHtml(statusText())+'</div>'+
    '<label for="syncPass">Sync passphrase (optional)</label><input id="syncPass" type="password" placeholder="'+(passphrase?'A passphrase is on for this device. Type a new one to change it.':'At least 8 characters')+'" autocomplete="new-password">'+
    '<p class="note">If you set a passphrase, this device locks your documents before upload. Every device needs the same passphrase. Nobody can recover it for you.</p>'+
    '<div class="row"><button class="btn" type="button" id="syncPassSave">Save passphrase</button><button class="btn" type="button" id="syncPassOff">Remove passphrase</button></div>'+
    '<div class="row end"><button class="btn" type="button" id="syncOut">Sign out</button><button class="btn primary" type="button" id="syncNowBtn">Sync now</button></div>';
}
function escHtml(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function escAttr(s){ return escHtml(s).replace(/"/g,'&quot;'); }
let forceCfg=false;
function openDialog(){
  if(!app||app.closeModal===undefined) return;
  let body;
  if(!cfg||forceCfg){ body=configForm(); forceCfg=false; }
  else if(!session) body=signInForm();
  else body=signedInForm();
  app.openModal({title:'Sync documents', sub:cfg&&!forceCfg?('Server: '+escHtml(cfg.url.replace(/^https?:\/\//,''))):'', body,
    focus:!cfg||forceCfg?'#syncUrl':(session?'#syncNowBtn':'#syncEmail'),
    mount(root){
      const sqlCopy=root.querySelector('#syncSqlCopy');
      if(sqlCopy) sqlCopy.addEventListener('click',()=>{ copyText(SETUP_SQL); if(app.toast) app.toast('SQL copied'); });
      const cfgSave=root.querySelector('#syncCfgSave');
      if(cfgSave) cfgSave.addEventListener('click',()=>{
        const u=root.querySelector('#syncUrl').value.trim().replace(/\/+$/,'');
        const k=root.querySelector('#syncKey').value.trim();
        if(!/^https:\/\/[^\s]+$/i.test(u)){ if(app.toast) app.toast('Enter your Supabase project URL (https://…)'); return; }
        if(k.length<20){ if(app.toast) app.toast('Paste the anon public key'); return; }
        saveKey(LS_CFG,{url:u,anonKey:k}); cfg=readCfg(); setStatus('signed_out');
        closeAndOpen();
      });
      const cfgEdit=root.querySelector('#syncCfgEdit');
      if(cfgEdit) cfgEdit.addEventListener('click',()=>{ forceCfg=true; closeAndOpen(); });
      const send=root.querySelector('#syncSend');
      if(send) send.addEventListener('click',async()=>{
        const email=root.querySelector('#syncEmail').value.trim();
        const msg=root.querySelector('#syncMsg');
        send.disabled=true; if(msg) msg.textContent='Sending the link…';
        try{
          await sendMagicLink(email);
          if(msg) msg.textContent='Link sent to '+email+'. Open the email on this device and tap the link.';
          if(app.toast) app.toast('Sign-in link sent');
          setTimeout(()=>{ send.disabled=false; },4000);
        }catch(err){
          if(msg) msg.textContent=(err&&err.message)||'Could not send the link.';
          send.disabled=false;
        }
      });
      const nowBtn=root.querySelector('#syncNowBtn');
      if(nowBtn) nowBtn.addEventListener('click',async()=>{
        nowBtn.disabled=true; setStatus('syncing','Checking for changes');
        const ok=await syncNow({manual:true});
        nowBtn.disabled=false;
        updateDialogState();
        if(app.toast) app.toast(ok?'Sync finished':'Sync did not finish. See the message above.');
      });
      const out=root.querySelector('#syncOut');
      if(out) out.addEventListener('click',async()=>{ await signOut(); closeAndOpen(); });
      const passSave=root.querySelector('#syncPassSave');
      if(passSave) passSave.addEventListener('click',async()=>{
        const v=root.querySelector('#syncPass').value;
        passSave.disabled=true;
        try{ await setPassphrase(v); closeAndOpen(); }
        catch(err){ if(app.toast) app.toast((err&&err.message)||'Could not save the passphrase'); passSave.disabled=false; }
      });
      const passOff=root.querySelector('#syncPassOff');
      if(passOff) passOff.addEventListener('click',async()=>{
        if(!passphrase){ if(app.toast) app.toast('No passphrase is set on this device'); return; }
        if(!confirm('Remove the passphrase? Documents will upload without the lock.')) return;
        passOff.disabled=true;
        try{ await setPassphrase(''); closeAndOpen(); }
        catch(err){ if(app.toast) app.toast((err&&err.message)||'Could not remove the passphrase'); passOff.disabled=false; }
      });
    }});
}
function closeAndOpen(){
  if(app.closeModal) app.closeModal();
  openDialog();
}
function copyText(text){
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(text).catch(()=>fallback(text)); return; }
  }catch(e){}
  fallback(text);
  function fallback(t){ try{ const ta=document.createElement('textarea'); ta.value=t; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }catch(e){} }
}

/* ---------- startup ---------- */
function start(callbacks){
  app=callbacks||{};
  cfg=readCfg();
  loadSession();
  pendingDeletes=readSaved(LS_PENDING,[])||[];
  try{ passphrase=localStorage.getItem(LS_PASS)||''; }catch(e){}
  started=true;
  updateChip();
  if(linkNotice){ const note=linkNotice; linkNotice=''; if(app.toast){ try{ app.toast(note); }catch(e){} } }
  if(!cfg){ setStatus('off'); return; }
  if(!session){ setStatus('signed_out'); return; }
  (async()=>{
    try{
      const u=await fetchUser();
      if(!u){ session=null; saveSession(); setStatus('signed_out','Sign in again to continue sync.'); return; }
      setStatus('synced','Signed in as '+(u.email||''));
      await syncNow();
    }catch(e){
      if(e&&e.message==='network') setStatus('offline','You are offline. Documents sync when you are back online.');
      else setStatus('error','Could not start sync. Local saves still work.');
    }
  })();
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&cfg&&session) syncNow(); });
  window.addEventListener('online',()=>{ if(cfg&&session) syncNow(); });
}

captureLink();
window.InklineSync={
  start, openDialog, syncNow, scheduleSync, noteLocalSave, markDeleted, signOut, setPassphrase,
  getStatus:()=>({status,msg:statusMsg,signedIn:!!session,email:(session&&session.user&&session.user.email)||'',configured:!!cfg,lastSync}),
  _internal:{readCfg,SETUP_SQL}
};
})();

/* ---- receber do navegador: a extensão do Chrome entrega itens e eles caem no Unsorted do Home (pedido do Braz, 29/11) ----
   No app de desktop, src-tauri/src/bridge.rs escuta em 127.0.0.1:47471 e repassa cada pedido como evento 'capture' {origin, body}.
   Só extensões (origem chrome-extension://…) chegam aqui; a primeira vez de cada extensão pede confirmação. */
const CAP={PORT:47471, pending:[]};
function capState(){ return S.meta.capture||(S.meta.capture={allowed:[],lastSeen:0,count:0}); }
/* Extensões que já falaram com este app ficam anotadas fora do documento (localStorage), para o Reset não fazer o app
   pedir a instalação de novo: se a extensão já está no navegador, a janela só oferece Connect. */
function capSeen(){ try{ const o=JSON.parse(localStorage.getItem('goat-ext')||'{}'); return o&&typeof o==='object'?o:{}; }catch{ return {}; } }
function capSeenSet(origin){ try{ const o=capSeen(); o[origin]=Date.now(); localStorage.setItem('goat-ext',JSON.stringify(o)); }catch{} }
function capKnown(){ const a=capState().allowed; return Object.keys(capSeen()).filter(o=>/^chrome-extension:\/\/[a-p]{32}$/.test(o) && !a.includes(o)); }
function capReconnect(){ const seen=capSeen(), c=capState(), known=capKnown(); if(!known.length) return false; known.forEach(o=>c.allowed.push(o)); c.lastSeen=Math.max(c.lastSeen||0, ...known.map(o=>+seen[o]||0)); c.setupSeen=1; save(); const items=CAP.pending; CAP.pending=[]; if(items.length) captureAdd(items).then(capPaint); toast('Browser extension connected'); return true; }
/* Aviso de que chegou: quem salva está no navegador, com o Goat Space atrás. Notificação do sistema, com som (pedido do Braz, 29/11). */
async function capNotify(n, first){ if(!n || document.hasFocus()) return false; const T=window.__TAURI__?.notification; if(!T) return false;
  try{ if(!(await T.isPermissionGranted()) && (await T.requestPermission())!=='granted') return false;
    const what=first&&(first.title||first.text||first.url)||''; const o={title:n===1?'Saved to Goat Space':n+' items saved to Goat Space', body:(n===1&&what?String(what).replace(/\s+/g,' ').slice(0,90)+' · ':'')+'In Unsorted, on Home'};
    if(/Mac/i.test(navigator.userAgent)) o.sound='Glass'; await T.sendNotification(o); return true; }catch(e){ console.warn('capture notify',e); return false; } }
function capConnected(){ const c=capState(); return c.allowed.length>0 && Date.now()-c.lastSeen<10*60e3; }
function capNote(it){ const txt=esc(String(it.text||'').slice(0,20000)).split(/\n+/).filter(Boolean).map(l=>`<p>${l}</p>`).join(''); const src=it.pageUrl?`<p>${esc(it.title||it.pageUrl)}<br>${esc(it.pageUrl)}</p>`:''; return txt+src; }
async function capMake(it){ const url=String(it.url||'').trim(); const ok=/^https?:\/\//i.test(url); let e=null;
  if(it.kind==='text' && it.text){ e=mk('note',{content:{html:capNote(it)}}); }
  else if(it.kind==='image' && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(url)){ const blob=await (await fetch(url)).blob(); const id=uid(); await putBlob(id,blob); const dim=await readImage(blob); e=mk('image',{content:{blobId:id,url:null,w:dim.w,h:dim.h,caption:''}}); }
  else if(it.kind==='image' && ok){ e=mk('image',{content:{blobId:null,url,w:0,h:0,caption:''}}); }
  else if(ok){ e=mk('link',{content:{url:'',title:'',preview:null}}); }
  if(!e) return null; e.parentId=S.root; e.section='inbox'; S.els[e.id]=e; e.index=-1; renumber(S.root,'inbox');
  if(e.type==='link') setLink(e,url,it.kind==='video'?'':(it.title||'')); if(e.type==='image') lpvLocalizeImage(e.id); return e; }
/* uma entrega por vez: imagem embutida demora um instante e não pode furar a ordem de chegada */
function captureAdd(items){ return CAP.chain=(CAP.chain||Promise.resolve()).then(()=>capAddNow(items)).catch(err=>{ console.warn('capture',err); return 0; }); }
async function capAddNow(items){ const list=(Array.isArray(items)?items:[]).slice(0,50); if(!list.length) return 0; commit(); let n=0; for(const it of list){ try{ if(await capMake(it||{})) n++; }catch(err){ console.warn('capture',err); } }
  if(n){ const c=capState(); c.count=(c.count||0)+n; save(); render(); toast(n===1?'Saved from your browser to Unsorted':n+' items saved from your browser to Unsorted'); capNotify(n, list[0]); } return n; }
function capAsk(origin,then){ modal(`<h2>Connect the browser extension?</h2><p>The Goat Space extension in your browser wants to save things here. Everything it saves lands in <b>Unsorted</b> on Home. Nothing leaves this computer.</p><div class="row"><button class="btn" id="capno">Not now</button><button class="btn pri" id="capyes">Connect</button></div>`,'capask'); $('#capno').onclick=()=>{ closeModal(); CAP.pending=[]; }; $('#capyes').onclick=()=>{ closeModal(); const c=capState(); if(!c.allowed.includes(origin)) c.allowed.push(origin); c.lastSeen=Date.now(); c.setupSeen=1; save(); then(); capPaint(); toast('Browser extension connected'); }; }
function captureReceive(origin, body){ if(!/^chrome-extension:\/\/[a-p]{32}$/.test(String(origin||''))) return false; let d; try{ d=typeof body==='string'?JSON.parse(body):body; }catch{ return false; } if(!d||typeof d!=='object') return false;
  capSeenSet(origin); const c=capState(); const go=()=>{ c.lastSeen=Date.now(); const items=[...CAP.pending,...(d.items||[])]; CAP.pending=[]; if(items.length) captureAdd(items).then(capPaint); else save(); capPaint(); };
  if(c.allowed.includes(origin)){ go(); return true; }
  CAP.pending.push(...(d.items||[]).slice(0,50)); if(!($('#modal').classList.contains('open') && document.querySelector('#capyes'))) capAsk(origin,()=>{ d.items=[]; go(); }); return true; }
function capPaint(){ const s=document.querySelector('.capst'); if(s){ const on=capConnected(); s.classList.toggle('on',on); s.querySelector('span').textContent=on?'Extension connected':(window.__TAURI__?'Waiting for the extension…':'The extension connects in the desktop app'); } }
/* passo "Save from your browser": aparece depois das boas-vindas e fica no perfil */
function openCaptureSetup(first, steps){ const desk=!!window.__TAURI__;
  if(!steps && capKnown().length){   // a extensão já está no navegador (este Space é que foi zerado ou é novo): só reconectar
    modal(`<div class="capset"><h2>Save from your browser</h2><p class="caplead">Right-click an image, video, link, text or page in Chrome and choose <b>Save to Goat Space</b>. It lands in <b>Unsorted</b>.</p>
    <div class="caphave"><i>${ICONS.check}</i><span><b>The extension is already in your browser</b><em>Connect it to this Space and keep saving. Nothing to install.</em></span></div>
    <div class="capacts"><button class="btn pri" id="caprec">Connect</button><button class="btn" id="capsteps2">Show the install steps</button><button class="btn" id="capdone">${first?'Do this later':'Close'}</button></div></div>`,'capbox capshort');
    $('#caprec').onclick=()=>{ closeModal(); capReconnect(); }; $('#capsteps2').onclick=()=>openCaptureSetup(first,true);
    $('#capdone').onclick=()=>{ capState().setupSeen=1; save(); closeModal(); }; return; }
  modal(`<div class="capset"><h2>Save from your browser</h2><p class="caplead">Right-click an image, video, link, text or page in Chrome and choose <b>Save to Goat Space</b>. It lands in <b>Unsorted</b>.</p>
  <ol class="capsteps"><li><span><b>Open the extensions page</b><em>In Chrome, paste <code>chrome://extensions</code> in the address bar.</em></span><button class="btn sm" id="capcopy">Copy address</button></li><li><span><b>Turn on Developer mode</b><em>The switch at the top right of that page.</em></span></li><li><span><b>Add the extension</b><em>${desk?'Drag the Goat Space Extension folder onto that page.':'The Goat Space Extension folder comes with the desktop app. Drag it onto that page.'}</em></span>${desk?'<button class="btn sm" id="capfolder">Show the folder</button>':''}</li><li><span><b>Connect</b><em>Come back here and click Connect when Goat Space asks.</em></span></li></ol>
  <p class="capnote">Keep Goat Space open while you browse. If it is closed, the extension holds what you save and sends it later. Chrome may show a notice about developer mode; that is expected.</p>
  <div class="capfoot"><div class="capst"><i></i><span></span></div><div class="row"><button class="btn${first?'':' pri'}" id="capdone">${first?'Do this later':'Close'}</button>${first?'<button class="btn pri" id="capdone2">Done</button>':''}</div></div></div>`,'capbox');
  capPaint(); $('#capcopy').onclick=async()=>{ try{ await navigator.clipboard.writeText('chrome://extensions'); toast('Address copied. Paste it in Chrome.'); }catch{ toast('Type chrome://extensions in Chrome'); } };
  const f=$('#capfolder'); if(f) f.onclick=async()=>{ try{ const T=window.__TAURI__; const p=await T.path.join(await T.path.appDataDir(),'Goat Space Extension'); await T.opener.revealItemInDir(p); }catch(e){ console.warn(e); toast('Could not open the folder'); } };
  document.querySelectorAll('#capdone,#capdone2').forEach(b=>b.onclick=()=>{ (S.meta.capture||capState()).setupSeen=1; save(); closeModal(); }); }
if(window.__TAURI__?.event){ window.__TAURI__.event.listen('capture', ev=>{ const p=ev.payload||{}; captureReceive(p.origin,p.body); }).then(()=>window.__TAURI__.event.emit('capture-ready')).catch(e=>console.warn('capture listen',e)); }
window.__spaceCap={receive:captureReceive, add:captureAdd, setup:openCaptureSetup, state:capState, connected:capConnected, known:capKnown, reconnect:capReconnect, notify:capNotify};

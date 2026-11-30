/* ---- Pasta de mídia (só no app de desktop) ----
   O usuário escolhe uma pasta (HD externo, Google Drive, qualquer lugar). Imagens, vídeos, áudios e arquivos passam a
   morar nela como arquivos normais: <pasta>/media/<id>.<ext>. Dentro do app (IndexedDB) fica, no lugar do arquivo, um
   ponteiro {file,type,size} com o mesmo id, e para imagens uma miniatura leve em 'th-<id>'. Prévias de link ('lpv-…')
   e miniaturas continuam no app. A tela mostra o arquivo pelo protocolo asset (convertFileSrc): vídeo toca direto do
   disco, sem ir para a memória. Pasta fora do ar: os quadros abrem com as miniaturas e um aviso; nada se perde.
   O Rust libera a pasta a cada abertura (evento 'media-allow' em lib.rs), porque ela pode estar fora de $HOME. */
const MF={ ok:false, asset:true, dir:'', SUB:'media', BK:'backups', NAME:'Goat Space', busy:false, done:0, total:0 };
function mfState(){ return S.meta.media||(S.meta.media={dir:''}); }
const mfCan=()=>!!(window.__TAURI__?.fs && window.__TAURI__?.path && window.__TAURI__?.event && window.__TAURI__?.core);
const mfIsPtr=v=>!!v && typeof v==='object' && !(v instanceof Blob) && typeof v.file==='string';
const mfSmall=id=>typeof id!=='string' || /^(lpv-|th-)/.test(id);
function mfExt(blob){ const m=(blob.type||'').toLowerCase().split(';')[0]; const map={'image/jpeg':'jpg','image/png':'png','image/gif':'gif','image/webp':'webp','image/svg+xml':'svg','image/avif':'avif','video/mp4':'mp4','video/quicktime':'mov','video/webm':'webm','audio/mpeg':'mp3','audio/wav':'wav','audio/x-wav':'wav','audio/mp4':'m4a','audio/aac':'aac','audio/ogg':'ogg','application/pdf':'pdf','application/zip':'zip'}; return map[m]||((m.split('/')[1]||'').replace(/[^a-z0-9]/g,'').slice(0,8))||'bin'; }
const mfPath=file=>window.__TAURI__.path.join(MF.dir, MF.SUB, file);
const mfRawPut=putBlob, mfRawGet=getBlob;

async function mfThumb(blob){ try{ if(!/^image\//.test(blob.type)||/svg/.test(blob.type)) return null; const d=await readImage(blob); if(!d.w||!d.h) return null; if(d.w<=640 && blob.size<=400e3) return blob; const s=await lpvShrink(blob, Math.min(640,d.w), d); return s?s.blob:null; }catch(e){ return null; } }
async function mfWrite(id, blob){ const T=window.__TAURI__; const file=String(id).replace(/[^A-Za-z0-9_-]/g,'_')+'.'+mfExt(blob);
  await T.fs.writeFile(await mfPath(file), new Uint8Array(await blob.arrayBuffer()));
  const th=await mfThumb(blob); if(th) await mfRawPut('th-'+id, th);
  const ptr={file, type:blob.type||'', size:blob.size}; await mfRawPut(id, ptr); delete S.blobUrls[id]; return ptr; }

putBlob=async function(id, blob){ if(!MF.ok || mfSmall(id) || !(blob instanceof Blob)) return mfRawPut(id, blob);
  try{ await mfWrite(id, blob); }catch(e){ console.warn('media folder: write failed, kept in the app', e); return mfRawPut(id, blob); } };
getBlob=async function(id){ const v=await mfRawGet(id); if(!mfIsPtr(v)) return v; if(!MF.ok) return null;
  try{ const bytes=await window.__TAURI__.fs.readFile(await mfPath(v.file)); return new Blob([bytes],{type:v.type}); }catch(e){ return null; } };
blobUrl=async function(id){ if(!id) return null; if(S.blobUrls[id]) return S.blobUrls[id]; const v=await mfRawGet(id); if(!v) return null;
  if(!mfIsPtr(v)) return S.blobUrls[id]=URL.createObjectURL(v);
  if(MF.ok && MF.asset) return S.blobUrls[id]=window.__TAURI__.core.convertFileSrc(await mfPath(v.file));
  if(MF.ok){ const fb=await getBlob(id); if(fb) return S.blobUrls[id]=URL.createObjectURL(fb); }   // sistema em que o endereço asset não carrega: lê o arquivo
  const th=await mfRawGet('th-'+id); return th ? (S.blobUrls[id]=URL.createObjectURL(th)) : null; };
/* apagar de vez um cartão: tira o arquivo da pasta e a miniatura, se nenhum outro cartão usa a mesma mídia */
async function mfForget(id){ try{ if(!id) return; const used=Object.values(S.els).some(e=>e.content && (e.content.blobId===id||e.content.cover===id||e.content.annot===id)); if(used) return;
  const v=await mfRawGet(id); await idb('blobs','readwrite',st=>st.delete(id)); if(mfIsPtr(v)){ await idb('blobs','readwrite',st=>st.delete('th-'+id)); if(MF.ok) await window.__TAURI__.fs.remove(await mfPath(v.file)); } }catch(e){} }

/* liga a pasta: pede ao Rust para liberar, cria as subpastas */
function mfAllow(dir){ const T=window.__TAURI__; return new Promise(res=>{ let un=null, done=false; const fin=v=>{ if(done) return; done=true; try{ if(un) un(); }catch(e){} res(v); };
  T.event.listen('media-allowed', e=>{ if(e.payload && e.payload.dir===dir) fin(!!e.payload.ok); }).then(u=>{ un=u; if(done){ try{ u(); }catch(e){} return; } return T.event.emit('media-allow', dir); }).catch(()=>fin(false)); setTimeout(()=>fin(false), 5000); }); }
/* confere uma vez por abertura se a tela consegue mostrar um arquivo da pasta pelo endereço asset */
async function mfProbe(){ try{ const T=window.__TAURI__; const path=await mfPath('.probe.png'); await T.fs.writeFile(path, Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfz0AEAAUQAYB6mWxNAAAAAElFTkSuQmCC'),c=>c.charCodeAt(0)));
  const u=T.core.convertFileSrc(path); return await new Promise(r=>{ const im=new Image(); const t=setTimeout(()=>r(false),3000); im.onload=()=>{ clearTimeout(t); r(im.naturalWidth>0); }; im.onerror=()=>{ clearTimeout(t); r(false); }; im.src=u; }); }catch(e){ return false; } }
async function mfConnect(dir){ const T=window.__TAURI__; let ok=false; try{ ok=await mfAllow(dir); if(ok){ await T.fs.mkdir(await T.path.join(dir,MF.SUB),{recursive:true}); await T.fs.mkdir(await T.path.join(dir,MF.BK),{recursive:true}); } }catch(e){ console.warn('media folder',e); ok=false; }
  if(ok){ MF.dir=dir; MF.asset=await mfProbe(); }
  const was=MF.ok; MF.dir=dir; MF.ok=ok; if(typeof MNQ!=='undefined') MNQ.local=ok; if(was!==ok) S.blobUrls={}; mfNotice(); return ok; }
function mfNotice(){ let n=$('#mfoff'); const off=!!mfState().dir && !MF.ok; if(!off){ if(n) n.remove(); return; } if(!n){ n=document.createElement('button'); n.id='mfoff'; n.onclick=()=>mfRetry(); ($('#app')||document.body).appendChild(n); } n.textContent='Media folder not connected · showing previews · Try again'; }
async function mfRetry(){ const st=mfState(); if(!st.dir) return; const ok=await mfConnect(st.dir); render(); if(ok){ toast('Media folder connected'); mfMove(); } else toast('Still not reachable. Is the drive plugged in?'); }

/* leva para a pasta o que ainda está dentro do app (e é usado por algum cartão) */
function mfPill(text, pct){ let p=$('#mnq'); if(text==null){ if(p) p.remove(); return; } if(!p){ p=document.createElement('div'); p.id='mnq'; ($('#app')||document.body).appendChild(p); } p.innerHTML=`<i style="width:${Math.round(pct)}%"></i><span>${esc(text)}</span>`; }
async function mfMove(){ if(!MF.ok || MF.busy) return 0; MF.busy=true; let n=0;
  try{ const json=JSON.stringify(S.els); const keys=((await idb('blobs','readonly',st=>st.getAllKeys()))||[]).filter(id=>!mfSmall(id) && json.includes('"'+id+'"')); const todo=[];
    for(const id of keys){ const v=await mfRawGet(id); if(v instanceof Blob) todo.push(id); }
    MF.total=todo.length; MF.done=0;
    for(const id of todo){ if(!MF.ok) break; mfPill(`Moving media to your folder · ${MF.done+1} of ${MF.total}`, 100*MF.done/MF.total); const v=await mfRawGet(id); if(v instanceof Blob){ try{ await mfWrite(id, v); n++; }catch(e){ console.warn('media move',e); } } MF.done++; }
    if(MF.total){ mfPill(null); render(); }
  }finally{ MF.busy=false; } if(typeof mnqStart==='function') mnqStart(); return n; }

/* escolher (ou trocar) a pasta. Dentro da pasta escolhida o app cria "Goat Space", a não ser que ela já seja uma. */
async function mfPick(){ const T=window.__TAURI__; if(!mfCan()) return toast('The media folder is part of the desktop app'); let dir; try{ dir=await T.dialog.open({directory:true, multiple:false, title:'Choose where Goat Space keeps images, video and audio'}); }catch(e){ dir=null; } if(!dir || typeof dir!=='string') return;
  let base=dir; try{ const names=(await T.fs.readDir(dir)).map(x=>x.name); const isOne=names.includes(MF.SUB) || /(^|[\\/])Goat Space$/.test(dir); if(!isOne) base=await T.path.join(dir, MF.NAME); await T.fs.mkdir(base,{recursive:true}); }catch(e){ console.warn(e); return toast('Could not use that folder'); }
  const st=mfState(), old=MF.ok?MF.dir:''; const ok=await mfConnect(base); if(!ok){ if(st.dir && st.dir!==base) await mfConnect(st.dir); return toast('Could not use that folder'); }
  st.dir=base; save();
  if(old && old!==base){ try{ const names=(await T.fs.readDir(await T.path.join(old,MF.SUB))).map(x=>x.name); let i=0; for(const name of names){ mfPill(`Copying media to the new folder · ${++i} of ${names.length}`, 100*i/names.length); try{ await T.fs.copyFile(await T.path.join(old,MF.SUB,name), await mfPath(name)); }catch(e){ console.warn('copy',name,e); } } mfPill(null); toast('Media copied. The old folder was left untouched.'); }catch(e){ console.warn(e); } }
  else toast('Media folder set');
  S.blobUrls={}; render(); await mfMove(); if(typeof fbRun==='function') fbRun(true); }
async function mfReveal(){ try{ await window.__TAURI__.opener.revealItemInDir(await window.__TAURI__.path.join(MF.dir||mfState().dir, MF.SUB)); }catch(e){ toast('Could not open the folder'); } }
function mfLine(){ const st=mfState(); if(!window.__TAURI__?.fs) return 'In the desktop app you can keep images, video and audio in a folder you choose, such as an external drive or Google Drive.';
  if(!st.dir) return 'Images, video and audio are stored inside the app, on this computer. Choose a folder to keep them outside it, such as an external drive or Google Drive.';
  return MF.ok ? `Images, video and audio are kept in ${esc(st.dir)}. The app keeps only the boards and light previews.` : `The media folder (${esc(st.dir)}) is not reachable right now. Boards show light previews until it is back.`; }

/* backup: o que está no app vai inteiro; o que está na pasta vai como ponteiro (o arquivo já está lá) */
async function mfBackupBlobs(els){ const json=JSON.stringify(els); const keys=(await idb('blobs','readonly',st=>st.getAllKeys()))||[]; const blobs={}, media={};
  for(const id of keys){ if(typeof id!=='string') continue; const ref=id.startsWith('th-')?id.slice(3):id; if(!json.includes('"'+ref+'"')) continue; const v=await mfRawGet(id); if(!v) continue; if(mfIsPtr(v)) media[id]=v; else blobs[id]={type:v.type, data:await b64(v)}; }
  return {blobs, media}; }
async function mfRestore(media){ for(const [id,ptr] of Object.entries(media||{})){ if(mfIsPtr(ptr)) await mfRawPut(id, {file:String(ptr.file), type:String(ptr.type||''), size:+ptr.size||0}); } }

async function mfInit(tries=0){ if(!mfCan()) return; if(!DB || !S.meta){ if(tries<40) setTimeout(()=>mfInit(tries+1), 250); return; } const st=mfState(); if(!st.dir) return; await mfConnect(st.dir); render(); if(MF.ok) mfMove(); }
if(mfCan()) setTimeout(()=>mfInit(0), 400);
window.__spaceMedia={ cfg:MF, state:mfState, pick:mfPick, connect:mfConnect, move:mfMove, line:mfLine, retry:mfRetry, init:mfInit, backup:mfBackupBlobs };

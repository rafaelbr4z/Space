/* ---- Compartilhar um quadro por arquivo (tudo local, sem conta) ----
   "Share as a File" grava um .json com o quadro, tudo que está dentro dele (subquadros, cartões, linhas), as labels usadas
   e as imagens/arquivos. Quem recebe usa Export > Import: o quadro entra no quadro aberto, ao lado do que já existe,
   com ids novos (importar duas vezes cria duas cópias; nada é substituído). O backup completo continua sendo outro arquivo. */
function shareCollect(rootId){ const kids={}; Object.values(S.els).forEach(e=>{ if(e.parentId && !e.trashed) (kids[e.parentId]=kids[e.parentId]||[]).push(e); });
  const out={}; const walk=e=>{ if(!e || e.trashed || out[e.id]) return; out[e.id]=e; (kids[e.id]||[]).forEach(walk); }; walk(S.els[rootId]);
  Object.values(out).forEach(e=>(e.labels||[]).forEach(l=>{ if(S.els[l]?.type==='labeldef') out[l]=S.els[l]; })); return out; }
/* todas as imagens e arquivos citados nesses elementos, seja qual for o campo */
async function shareBlobs(els){ const json=JSON.stringify(els); const keys=(await idb('blobs','readonly', st=>st.getAllKeys()))||[]; const blobs={};
  for(const id of keys){ if(typeof id!=='string' || !json.includes('"'+id+'"')) continue; const b=await getBlob(id); if(b) blobs[id]={type:b.type,data:await b64(b)}; } return blobs; }
async function shareBoard(boardId){ const b0=S.els[boardId]; const b=b0 && isAlias(b0) ? aliasTarget(b0) : b0; if(!b || b.type!=='board') return; flushEdit?.();
  toast('Preparing the board file…'); const els=JSON.parse(JSON.stringify(shareCollect(b.id))); const blobs=await shareBlobs(els);
  const n=Object.values(els).filter(e=>e.type!=='labeldef').length-1; const name=(b.content.title||'Board').replace(/[\\/:*?"<>|]+/g,' ').trim()||'Board';
  await saveOut(`${name}.goatspace.json`, JSON.stringify({app:'space', kind:'board', v:1, exportedAt:new Date().toISOString(), title:b.content.title||'', count:n, root:b.id, els, blobs}));
  toast(`Board file saved: ${n} ${n===1?'item':'items'} inside`); }
async function shareImport(d){ const src=d.els||{}; const root=src[d.root]; if(!root || root.type!=='board') throw new Error('no board');
  for(const [id,b] of Object.entries(d.blobs||{})){ const r=await fetch(b.data); await putBlob(id, await r.blob()); }
  // labels: reaproveita a que já existe com o mesmo nome; o resto ganha id novo
  const map={}; const byName={}; Object.values(S.els).forEach(e=>{ if(e.type==='labeldef') byName[(e.content.name||'').toLowerCase()]=e.id; });
  Object.values(src).forEach(e=>{ map[e.id]= e.type==='labeldef' ? (byName[(e.content.name||'').toLowerCase()] || 'lbl_'+uid()) : uid(); });
  const ids=Object.keys(map).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  const fresh=JSON.parse(JSON.stringify(Object.values(src)).replace(new RegExp('"('+ids.join('|')+')"','g'), (m,id)=>'"'+map[id]+'"'));
  commit(); const now=Date.now(); let n=0;
  fresh.forEach(e=>{ if(e.type==='labeldef'){ if(!S.els[e.id]){ e.parentId=null; S.els[e.id]=e; } return; }
    if(e.type==='alias' && !fresh.some(x=>x.id===e.content?.linkTo)) return;                                   // atalho para um quadro que não veio junto
    if(e.type==='line'){ const c=e.content||{}; if((c.a?.el && !fresh.some(x=>x.id===c.a.el)) || (c.b?.el && !fresh.some(x=>x.id===c.b.el))) return; }
    delete e.trashed; delete e.origY; if(e.content) delete e.content.reminded; e.created=e.created||now;
    if(e.id===map[d.root]){ e.parentId=S.cur; e.section='canvas'; delete e.locked; addEl(e,{atCenter:true}); } else S.els[e.id]=e; n++; });
  migrate(); closeModal(); S.sel=new Set([map[d.root]]); render(); save(); toast(`Board imported: ${root.content.title||'Untitled'}`); return map[d.root]; }
window.__spaceShare={ collect:shareCollect, exportBoard:shareBoard, importData:shareImport };

/* ============ visualizador de imagem: zoom, arrastar e setas (paridade Milanote: element/image/modal) ============
   Milanote (código 3.46):
   - zoom de 1× (imagem inteira) a 4× (imageModalZoomTypes: MIN 1, MAX 4)
   - + / − andam numa curva de "distância focal" com 4 passos: 1 → 1,23 → 1,6 → 2,29 → 4; 0 volta a 1×
     (zoomFocalLengthStepUtils: scale = f/(f−i), f = max·4/(max−1))
   - animação por quadro: escala += (alvo − escala) × 0,25, para quando falta < 0,2% (zoomConstants.INTERPOLATION_FACTOR)
   - pinça / ⌘+roda: aproximar mira o ponto do mouse; afastar volta para o centro (imageModalWheelInteractionUtils)
   - com zoom, rolar ou arrastar move a imagem, sem passar das bordas (clampPanToBounds)
   - ← ↑ anterior, → ↓ próxima, dando a volta; só com 2+ imagens (useImageModalNavigation)
   - ordem: imagens do quadro em ordem de leitura, imagens de colunas no lugar da coluna, depois o Unsorted
     (useOrderedImageElements). O Milanote agrupa por "clusters" (modo documento); o Space usa linhas de leitura. */
const IV = { MIN:1, MAX:4, STEPS:4, LERP:0.25, SNAP:0.002, WHEEL:0.0025, PINCH:3 };
const ivFocal = () => IV.MAX*IV.STEPS/(IV.MAX-1);
function ivStep(scale, dir){ const f=ivFocal(); let i=f-f/scale; i = (i%1>0.99 || (i%1<0 && i%1>-0.001)) ? Math.ceil(i) : Math.floor(i); const n=f/(f-(i+dir)); return Math.min(IV.MAX, Math.max(IV.MIN, n)); }

// ordem de leitura do quadro: linhas (cartões que se sobrepõem na vertical), cada linha da esquerda para a direita
function ivReadingOrder(items){ const rows=[]; [...items].sort((a,b)=>a.y-b.y||a.x-b.x).forEach(it=>{ const r=rows.find(r=>it.y < r.bottom - Math.min(it.h, r.bottom-r.top)*0.5); if(r){ r.items.push(it); r.bottom=Math.max(r.bottom,it.y+it.h); } else rows.push({top:it.y,bottom:it.y+it.h,items:[it]}); });
  return rows.flatMap(r=>r.items.sort((a,b)=>a.x-b.x)); }
function ivBoardImages(boardId){ const isImg=e=>e && e.type==='image' && !e.trashed && (e.content.blobId||e.content.url);
  const canvas=canvasKids(boardId).filter(e=>e.type==='image'||e.type==='column').map(e=>{ const n=nodesFor(e.id)[0]; return {e, x:e.x, y:e.y, h:n?n.offsetHeight/(view().z||1):200}; });
  const out=[]; ivReadingOrder(canvas).forEach(({e})=>{ if(e.type==='column') listKids(e.id).forEach(k=>{ if(isImg(k)) out.push(k.id); }); else if(isImg(e)) out.push(e.id); });
  inboxKids(boardId).forEach(k=>{ if(isImg(k)) out.push(k.id); else if(k.type==='column') listKids(k.id).forEach(c=>{ if(isImg(c)) out.push(c.id); }); });
  return out; }
function ivBoardOf(e){ let p=S.els[e.parentId], g=0; while(p && p.type!=='board' && g++<500) p=S.els[p.parentId]; return p&&p.type==='board'?p.id:null; }

var IVS=null; // estado do visualizador aberto
function ivInit(m, e){
  const vp=m.querySelector('.fvc'), img=vp.querySelector('img'); if(!img) return;
  m.classList.add('img');
  const st=IVS={ m, vp, img, id:e.id, s:1, tx:0, ty:0, target:null, raf:0, pan:null, order:[] };
  const bid=ivBoardOf(e); st.order = bid===S.cur ? ivBoardImages(bid) : [];
  if(st.order.length>1 && st.order.includes(e.id)){
    vp.insertAdjacentHTML('beforeend', `<button class="ivnav prev" title="Previous image (←)">${ICONS.arrowl}</button><button class="ivnav next" title="Next image (→)">${ICONS.arrowr}</button>`);
    vp.querySelector('.prev').onclick=ev=>{ ev.stopPropagation(); ivGo(-1); }; vp.querySelector('.next').onclick=ev=>{ ev.stopPropagation(); ivGo(1); };
  }
  vp.addEventListener('wheel', ivWheel, {passive:false});
  img.addEventListener('pointerdown', ivDown); img.draggable=false;
  ivApply();
}
function ivFit(){ const st=IVS; const r=st.vp.getBoundingClientRect(); return { vw:r.width, vh:r.height, w:st.img.offsetWidth, h:st.img.offsetHeight, cx:r.left+r.width/2, cy:r.top+r.height/2 }; }
function ivClamp(tx,ty,s){ const f=ivFit(); const mx=Math.max(0,(f.w*s-f.vw)/2), my=Math.max(0,(f.h*s-f.vh)/2); return [Math.max(-mx,Math.min(mx,tx)), Math.max(-my,Math.min(my,ty))]; }
function ivApply(){ const st=IVS; if(!st) return; st.img.style.transform=`translate(${st.tx}px,${st.ty}px) scale(${st.s})`; st.m.classList.toggle('zoomed', st.s>1.001); st.m.dataset.zoom=Math.round(st.s*100); }
// zoom ancorado num ponto da tela (a = deslocamento do ponto em relação ao centro): o que está sob o ponto fica parado
function ivZoomTo(ns, a, clampPan){ const st=IVS; ns=Math.min(IV.MAX,Math.max(IV.MIN,ns)); if(ns===st.s) return;
  if(a){ st.tx = a.x - (ns/st.s)*(a.x-st.tx); st.ty = a.y - (ns/st.s)*(a.y-st.ty); }
  else { const k = st.s>1 ? (ns-1)/(st.s-1) : 0; st.tx*=k; st.ty*=k; }   // afastar pelo centro: volta ao meio junto com a escala
  st.s=ns; if(clampPan){ [st.tx,st.ty]=ivClamp(st.tx,st.ty,st.s); } if(ns<=1.0001){ st.s=1; st.tx=0; st.ty=0; } ivApply(); }
function ivAnimate(target){ const st=IVS; if(!st) return; st.target=target; st.m.dataset.anim='1'; if(st.raf) return;
  const frame=()=>{ const st=IVS; if(!st||st.target==null){ if(st) st.raf=0; return; } const t=st.target; let ns=st.s+(t-st.s)*IV.LERP; if(Math.abs(t-ns)/t<IV.SNAP) ns=t; ivZoomTo(ns, t>st.s?{x:0,y:0}:null, false);
    if(ns===t){ st.target=null; st.raf=0; delete st.m.dataset.anim; [st.tx,st.ty]=ivClamp(st.tx,st.ty,st.s); ivApply(); return; } st.raf=requestAnimationFrame(frame); };
  st.raf=requestAnimationFrame(frame); }
function ivKeyZoom(dir){ const st=IVS; const from=st.target??st.s; if(dir===0) return ivAnimate(1); ivAnimate(ivStep(from,dir)); }
function ivWheel(ev){ const st=IVS; if(!st) return; ev.preventDefault(); ev.stopPropagation();
  if(ev.ctrlKey||ev.metaKey){ st.target=null; delete st.m.dataset.anim; const f=ivFit(); const pinch=ev.ctrlKey&&!ev.metaKey&&Math.abs(ev.deltaY)<20; const dy=ev.deltaY*(pinch?IV.PINCH:1);
    const ns=st.s - dy*IV.WHEEL*st.s; const zoomOut=dy>0; ivZoomTo(ns, zoomOut?null:{x:ev.clientX-f.cx, y:ev.clientY-f.cy}, zoomOut); return; }
  if(st.s>1.001){ [st.tx,st.ty]=ivClamp(st.tx-ev.deltaX, st.ty-ev.deltaY, st.s); ivApply(); } }
function ivDown(ev){ const st=IVS; if(!st || ev.button!==0 || st.s<=1.001) return; ev.preventDefault(); ev.stopPropagation(); st.pan={x:ev.clientX,y:ev.clientY,tx:st.tx,ty:st.ty}; st.m.classList.add('panning'); st.img.setPointerCapture(ev.pointerId);
  st.img.onpointermove=e2=>{ if(!st.pan) return; [st.tx,st.ty]=ivClamp(st.pan.tx+e2.clientX-st.pan.x, st.pan.ty+e2.clientY-st.pan.y, st.s); ivApply(); };
  st.img.onpointerup=st.img.onpointercancel=()=>{ st.pan=null; st.m.classList.remove('panning'); st.img.onpointermove=null; }; }
function ivGo(dir){ const st=IVS; if(!st||st.order.length<2) return; const i=st.order.indexOf(st.id); if(i<0) return; const next=S.els[st.order[(i+dir+st.order.length)%st.order.length]]; if(!next) return;
  S.sel=new Set([next.id]); paintSel(); window.__ivNav=true; openFileModal(next).finally(()=>{ window.__ivNav=false; }); }
document.addEventListener('keydown', ev=>{ const st=IVS; if(!st || !document.body.contains(st.m) || ev.target.closest?.('input,textarea,[contenteditable="true"]')) return;
  const k=ev.key; let used=true;
  if(k==='+'||k==='='){ ivKeyZoom(1); } else if(k==='-'||k==='_'){ ivKeyZoom(-1); } else if(k==='0'){ ivKeyZoom(0); }
  else if((k==='ArrowLeft'||k==='ArrowUp') && st.order.length>1){ ivGo(-1); } else if((k==='ArrowRight'||k==='ArrowDown') && st.order.length>1){ ivGo(1); }
  else used=false;
  if(used){ ev.preventDefault(); ev.stopPropagation(); } }, true);

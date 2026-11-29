/* ============ pequenos consertos de base + regra de posição (v0.9.8) ============ */

/* Campo em edição não pode se perder quando a tela é redesenhada.
   Antes: digitar o título de uma coluna e redimensionar a coluna (ou dar duplo clique no fundo, zoom com ⌘+roda…)
   redesenhava o cartão sem salvar o que estava sendo digitado, e o título sumia. O navegador não avisa (blur) quando
   o campo focado é removido da página; então salvamos antes de redesenhar. */
function flushEdit(scope){ const f=document.activeElement; if(!f || f===document.body) return; if(scope && !scope.contains(f)) return;
  if(!f.closest || !f.closest('#world,#inbox-list,#qn-list')) return; if(!(f.isContentEditable || f.tagName==='INPUT')) return;
  f.blur();                       // dispara o focusout do app, que grava o campo (saveField, tarefa, link)
  if(S.editing && (!scope || scope.dataset.id===S.editing)) S.editing=null; }

/* Contagem da coluna, como no Milanote: "3 cards", "2 boards", "1 board, 4 cards" (vazia: nada). */
function colCountText(col){ const kids=listKids(col.id); const b=kids.filter(isBoardish).length, c=kids.length-b; const pl=(n,w)=>n+' '+w+(n===1?'':'s');
  return [b?pl(b,'board'):'', c?pl(c,'card'):''].filter(Boolean).join(', '); }

/* Regra de posição do que é criado pelo clique na barra (pedido do Braz; o Milanote só cria arrastando):
   - o cartão novo nasce à direita do último criado que está na tela, alinhado pelo topo, com 40 px de espaço;
   - sem espaço à direita na tela, começa uma nova linha embaixo, alinhada com o começo da linha;
   - nunca nasce em cima de outro cartão; quadro vazio (ou nada na tela): canto superior esquerdo da área visível. */
const PLACE = { GAP:40, PAD:40, H:{ board:140, alias:140, column:180, note:80, link:90, tasks:110, swatch:200, image:240, file:90, doc:120, comment:90, map:240 } };
function placeSize(e){ const w=e.w||typeWidth(e.type); const c=e.content||{}; if(e.type==='image' && c.w && c.h) return { w, h:Math.round(w*c.h/c.w) }; return { w, h:PLACE.H[e.type]||120 }; }
function placeViewport(){ const r=stage.getBoundingClientRect(); const tl=toWorld(r.left, r.top), br=toWorld(r.right, r.bottom); const z=(view().z*S.ui)||1;
  // desconta a barra lateral e o cabeçalho (ficam por cima do quadro) e a gaveta do Unsorted quando aberta
  const tools=$('#tools')?.getBoundingClientRect(); const left=tools?toWorld(tools.right,0).x:tl.x; const inbox=S.inboxOpen&&$('#inbox')?$('#inbox').getBoundingClientRect():null; const right=inbox&&inbox.left>r.left?toWorld(inbox.left,0).x:br.x;
  const hdr=$('#hdr')?.getBoundingClientRect(); const top=hdr&&hdr.bottom>r.top?toWorld(0,hdr.bottom).y:tl.y;
  return { l:left+PLACE.PAD/z, t:top+PLACE.PAD/z, r:right-PLACE.PAD/z, b:br.y-PLACE.PAD/z }; }
function nextSpot(e){ const vp=placeViewport(); const sz=placeSize(e); const G=PLACE.GAP;
  const rects=canvasKids(e.parentId).filter(k=>!isLine(k)&&k.id!==e.id).map((k,i)=>{ const r=nodesFor(k.id)[0]?elRect(k):{x:k.x,y:k.y,...placeSize(k)}; return {id:k.id,x:r.x,y:r.y,w:r.w,h:r.h,t:(k.created||0)+i*1e-6}; });
  const inView=r=>r.x<vp.r && r.x+r.w>vp.l && r.y<vp.b && r.y+r.h>vp.t;
  const hits=(x,y)=>rects.find(r=>x<r.x+r.w+G/2 && x+sz.w>r.x-G/2 && y<r.y+r.h+G/2 && y+sz.h>r.y-G/2);
  const seen=rects.filter(inView); let x, y, rowX;
  if(seen.length){ const a=seen.reduce((m,r)=>r.t>=m.t?r:m, seen[0]);          // último criado que está na tela
    const row=rects.filter(r=>r.y<a.y+a.h && r.y+r.h>a.y);                       // quem está na mesma linha dele
    rowX=Math.min(...row.map(r=>r.x)); x=a.x+a.w+G; y=a.y;
  } else { x=rowX=vp.l; y=vp.t; }
  x=snap(x); y=snap(y); rowX=snap(rowX);
  for(let guard=0; guard<400; guard++){
    if(x+sz.w>vp.r && x>rowX){ const row=rects.filter(r=>r.y<y+sz.h && r.y+r.h>y); const bottom=row.length?Math.max(...row.map(r=>r.y+r.h)):y+sz.h; x=rowX; y=snap(bottom+G); continue; }   // nova linha
    const h=hits(x,y); if(!h) break; x=snap(h.x+h.w+G); }
  return { x, y }; }
// se o cartão novo nasceu fora da área visível (linha nova lá embaixo), a tela acompanha
function placeReveal(e){ if(!e || e.section!=='canvas' || e.parentId!==S.cur) return; const vp=placeViewport(); const r=elRect(e); const v=view(); let dx=0, dy=0;
  if(r.y+r.h>vp.b) dy=vp.b-(r.y+r.h); if(r.y<vp.t) dy=vp.t-r.y; if(r.x+r.w>vp.r) dx=vp.r-(r.x+r.w); if(r.x<vp.l) dx=vp.l-r.x;
  if(dx||dy){ const z=(v.z*S.ui)||1; v.x+=dx*z; v.y+=dy*z; applyView(); } }

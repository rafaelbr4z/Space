/* ---- Atalho de quadro (alias) — paridade com o Milanote 3.46 (common/alias, client/element/alias) ----
   Um atalho é um elemento type:'alias' com content.linkTo = id do quadro original. Ele não tem filhos: abrir, soltar
   cartões nele e a contagem valem para o quadro original. Título, cor e ícone definidos no atalho valem só para ele;
   sem eles, o atalho acompanha o original. content.orig guarda título/cor/ícone do dia da criação, para o atalho
   continuar reconhecível se o original for apagado. Nunca caminhe por linkTo em laços de pais/filhos. */
const ALIAS = { LINK:'space://board/' };
const isAlias = e => !!e && e.type==='alias';
const isBoardish = e => !!e && (e.type==='board' || e.type==='alias');
function aliasTarget(e){ const t=isAlias(e) ? S.els[e.content.linkTo] : null; return t && t.type==='board' ? t : null; }
function physId(id){ const e=S.els[id]; return isAlias(e) ? e.content.linkTo : id; }
function aliasLive(e){ const t=aliasTarget(e); return !!t && boardChain(t.id).every(alive); }

/* O que o atalho mostra: o que é dele, senão o do original, senão o guardado na criação. */
function aliasView(e){
  const t=aliasTarget(e), c=e.content, tc=t?t.content:(c.orig||{});
  const own=!!(c.icon||c.emoji||c.cover);   // ícone próprio troca o conjunto inteiro (ícone, emoji, imagem)
  const src=own?c:tc;
  return { linkTo:c.linkTo, live:aliasLive(e), missing:!t, color:e.color||(t?t.color:tc.color)||null,
    content:{ title:c.title||tc.title||'', icon:src.icon||null, emoji:src.emoji||null, cover:src.cover||null } };
}
function aliasMake(board){ return mk('alias',{content:{linkTo:board.id, orig:{title:board.content.title||'', color:board.color||null, icon:board.content.icon||null, emoji:board.content.emoji||null}}}); }

/* Onde o atalho novo nasce: à direita do original, alinhado pelo topo, 40 px de espaço, pulando o que estiver no caminho.
   (No Milanote ele nasce +6/+5 unidades da grade, meio por cima do original; o Braz pediu sem sobreposição.) */
function aliasSpot(board){
  const G=PLACE.GAP; const rc=k=>nodesFor(k.id)[0] ? elRect(k) : {x:k.x, y:k.y, ...placeSize(k)}; const o=rc(board);
  const rects=canvasKids(board.parentId).filter(k=>!isLine(k)).map(rc); let x=snap(o.x+o.w+G); const y=board.y;
  for(let g=0; g<200; g++){ const h=rects.find(r=>x<r.x+r.w+G/2 && x+o.w>r.x-G/2 && y<r.y+r.h+G/2 && y+o.h>r.y-G/2); if(!h) break; x=snap(h.x+h.w+G); }
  return {x, y};
}
/* Create a Shortcut to This Board: nasce ao lado do original e fica selecionado. */
function aliasCreateFor(board){
  if(!board || board.type!=='board') return null;
  commit(); const e=aliasMake(board); e.parentId=board.parentId; e.section=board.section; S.els[e.id]=e;
  if(board.section==='canvas'){ const sp=aliasSpot(board); e.x=sp.x; e.y=sp.y; e.z=maxZ(board.parentId)+1; }
  else { e.index=board.index+0.5; renumber(board.parentId, board.section); }
  S.sel.clear(); S.sel.add(e.id); render(); save(); return e;
}

/* Abrir: quadro de verdade abre direto; atalho abre o original e lembra por onde entrou (para o caminho no topo). */
function aliasOpen(e){
  const t=aliasTarget(e);
  if(!t || !aliasLive(e)){ toast(t ? 'The original board is in the Trash' : 'The original board was deleted'); return false; }
  (S.via||(S.via={}))[t.id]=e.id; openBoard(t.id); return true;
}
function boardEnter(e){ if(isAlias(e)) return aliasOpen(e); if(!e || e.type!=='board') return false; if(S.via) delete S.via[e.id]; openBoard(e.id); return true; }

/* Caminho no topo: sobe pelos pais; num quadro aberto por um atalho, sobe pelo quadro onde o atalho está.
   Se o caminho pelo atalho voltar a um quadro já visitado, vale o caminho físico (regra do Milanote). */
function crumbParentId(b, useVia=true){
  const a=useVia && S.via ? S.els[S.via[b.id]] : null;
  if(isAlias(a) && alive(a) && a.content.linkTo===b.id){ const h=hostBoardId(a); if(h && S.els[h] && boardChain(h).every(alive)) return h; }
  const p=boardOf(b.parentId); return p ? p.id : null;
}
function crumbChain(id){
  const walk=useVia=>{ const out=[], seen=new Set(); let b=S.els[id], loop=false; while(b){ if(seen.has(b.id)){ loop=true; break; } seen.add(b.id); out.unshift(b); b=S.els[crumbParentId(b,useVia)]; } return {out,loop}; };
  const v=walk(true); return v.loop ? walk(false).out : v.out;
}
function crumbUpId(id){ const ch=crumbChain(id); return ch.length>1 ? ch[ch.length-2].id : null; }

/* Find Original Board: abre o quadro onde o original está e deixa ele selecionado no centro. */
function aliasFindOriginal(e){
  const t=aliasTarget(e);
  if(!t || t.id===S.root || !aliasLive(e)){ toast('Unable to find the board containing the original'); return false; }
  goTo(t); return true;
}

/* Duplicate the Board It Links To: cópia de verdade do original (com tudo dentro), com a cara do atalho, ao lado dele. */
function aliasDupBoard(a){
  const t=aliasTarget(a); if(!t || !aliasLive(a)) return null;
  const v=aliasView(a); const c=cloneTree(t, null);   // pai nulo durante a cópia: o atalho pode morar dentro do original
  c.parentId=a.parentId; c.section=a.section; c.color=v.color; Object.assign(c.content,{title:v.content.title, icon:v.content.icon, emoji:v.content.emoji, cover:v.content.cover});
  if(a.section==='canvas'){ c.x=a.x+GRID*2; c.y=a.y+GRID*2; c.z=maxZ(a.parentId)+1; } else { c.index=a.index+0.5; renumber(a.parentId, a.section); }
  return c;
}
function duplicateLinked(){
  const els=selEls(); const al=els.filter(isAlias); if(!al.length) return;
  if(al.some(a=>!aliasLive(a))){ toast('The original board is not available'); return; }
  S.sel=new Set(els.filter(e=>!isAlias(e)).map(e=>e.id));
  if(S.sel.size) duplicate(); else commit();           // um único passo de desfazer
  al.forEach(a=>{ const c=aliasDupBoard(a); if(c) S.sel.add(c.id); });
  render(); save();
}

/* Copy a Link to This Board / colar o link cria um atalho. */
function aliasCopyLink(e){ const link=ALIAS.LINK+physId(e.id); try{ navigator.clipboard.writeText(link).then(()=>toast('Link copied')).catch(()=>toast(link)); }catch{ toast(link); } return link; }
function aliasLinkBoard(txt){ const t=(txt||'').trim(); if(!t.startsWith(ALIAS.LINK)) return undefined; const b=S.els[t.slice(ALIAS.LINK.length)]; return b && b.type==='board' && boardChain(b.id).every(alive) ? b : null; }

/* Soltar cartões sobre um atalho = soltar no original. Não vale se o original (ou um quadro acima dele) está sendo arrastado. */
function aliasDropId(nodeId, movingIds){
  const e=S.els[nodeId]; if(!isAlias(e)) return nodeId;
  if(!aliasLive(e)) return null;
  const chain=boardChain(e.content.linkTo).map(b=>b.id); return movingIds.some(id=>chain.includes(id)) ? null : e.content.linkTo;
}
/* Quando o original muda (nome, cor, ícone, itens), os atalhos dele na tela se redesenham. */
function aliasRefreshFor(boardId){ Object.values(S.els).forEach(a=>{ if(isAlias(a) && a.content.linkTo===boardId && nodesFor(a.id).length) refreshEl(a.id); }); }

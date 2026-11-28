/* ============ Move to Board (paridade Milanote 3.46: contextMenu/items/MoveToBoardMenuPanel + moveElementsToBoardActions) ============
   Milanote:
   - item "Move to Board" no botão direito, na seção de copiar/duplicar, antes de Move to Trash; abre um painel ao lado
     (320 px de largura, até 384 px de altura) com busca "Search board..." já com o cursor e a lista de quadros
   - lista: quadros vistos recentemente; se não houver, os quadros carregados; busca por título; no máximo 20;
     fora da lista: o quadro atual, o Home, quadros na lixeira e o que está sendo movido (um quadro não entra nele mesmo)
   - aparece se pelo menos um selecionado pode mudar de quadro: linhas e cartões travados ficam onde estão
   - mesma regra de soltar em cima de um quadro: vários cartões num quadro vazio mantêm o desenho (canto em 5,5 da grade,
     com as linhas que ligam o grupo); qualquer outro caso vai para o topo do Unsorted do destino, na ordem de origem
   - aviso "Moved to <quadro>" por 5 s; clicar no nome abre o quadro */
const MTB = { SIZE:20, TOAST_MS:5000, ORIGIN:5, CASCADE:2 };
function mtbMovable(e){ return !!e && !e.trashed && !e.locked && !isLine(e); }
function mtbTree(ids){ const out=new Set(); const walk=id=>{ if(out.has(id)) return; out.add(id); Object.values(S.els).forEach(k=>{ if(k.parentId===id) walk(k.id); }); }; ids.forEach(walk); return out; }
// quadros que podem receber a seleção
function mtbBoards(q, ids){ const excluded=mtbTree(ids); q=(q||'').trim().toLowerCase();
  const ok=b=>b.type==='board' && b.id!==S.root && b.id!==S.cur && !excluded.has(b.id) && boardChain(b.id).every(alive);
  const all=Object.values(S.els).filter(ok); const viewed=b=>S.meta.viewed?.[b.id]||0;
  if(q){ const t=b=>(b.content.title||'').toLowerCase(); return all.filter(b=>t(b).includes(q)).sort((a,b)=>(t(a).startsWith(q)?0:1)-(t(b).startsWith(q)?0:1) || viewed(b)-viewed(a)).slice(0,MTB.SIZE); }
  const recent=all.filter(viewed).sort((a,b)=>viewed(b)-viewed(a)); if(recent.length) return recent.slice(0,MTB.SIZE);
  return all.sort((a,b)=>(a.content.title||'').localeCompare(b.content.title||'')).slice(0,MTB.SIZE); }

// coloca os cartões no quadro de destino (sem commit/render: quem chama cuida). Devolve quantos foram.
function mtbPlace(ids, destId){ const dest=S.els[destId]; if(!alive(dest)||dest.type!=='board') return 0;
  ids=ids.filter(id=>!mtbTree([id]).has(destId)); const picked=new Set(ids);   // um quadro não entra nele mesmo nem num filho dele
  // só o cartão de cima quando pai e filho estão selecionados juntos (o filho vai junto com o pai)
  const els=ids.map(id=>S.els[id]).filter(e=>mtbMovable(e) && !(picked.has(e.parentId) && mtbMovable(S.els[e.parentId])));
  if(!els.length) return 0;
  const order=e=>e.section==='canvas'?[0,e.y,e.x]:[1,e.index||0,0]; els.sort((a,b)=>{ const A=order(a),B=order(b); return A[0]-B[0]||A[1]-B[1]||A[2]-B[2]; });
  const moving=new Set(els.map(e=>e.id)); const olds=new Map(els.map(e=>[e.id,[e.parentId,e.section]]));
  const lines=Object.values(S.els).filter(l=>isLine(l)&&!l.trashed&&(moving.has(l.content.a.el)||moving.has(l.content.b.el)));
  const joining=lines.filter(l=>moving.has(l.content.a.el)&&moving.has(l.content.b.el));
  // linha que fica para trás: a ponta solta fica onde estava
  lines.filter(l=>!joining.includes(l)).forEach(l=>['a','b'].forEach(k=>{ if(moving.has(l.content[k].el)){ const p=linePt(l,k); l.content[k]={x:p.x,y:p.y,el:null}; } }));
  const keepLayout = canvasKids(destId).length===0 && els.length>1;
  if(keepLayout){ const cv=els.filter(e=>e.section==='canvas').sort((a,b)=>a.z-b.z), rest=els.filter(e=>e.section!=='canvas');
    const minX=Math.min(...cv.map(e=>e.x)), minY=Math.min(...cv.map(e=>e.y)); const dx=MTB.ORIGIN*GRID-minX, dy=MTB.ORIGIN*GRID-minY; let z=0;
    cv.forEach(e=>{ e.parentId=destId; e.x=snap(e.x+dx); e.y=snap(e.y+dy); e.z=++z; });
    joining.forEach(l=>{ l.parentId=destId; l.z=++z; ['a','b'].forEach(k=>{ l.content[k].x+=dx; l.content[k].y+=dy; }); if(l.content.ctrl){ l.content.ctrl.x+=dx; l.content.ctrl.y+=dy; } });
    rest.forEach((e,i)=>{ e.parentId=destId; e.section='canvas'; e.x=(MTB.ORIGIN+i*MTB.CASCADE)*GRID; e.y=(MTB.ORIGIN+i*MTB.CASCADE)*GRID; e.z=++z; });
  } else {
    joining.forEach(l=>['a','b'].forEach(k=>{ const p=linePt(l,k); l.content[k]={x:p.x,y:p.y,el:null}; }));
    els.forEach((e,i)=>{ e.parentId=destId; e.section='inbox'; e.index=-els.length+i; });
    renumber(destId,'inbox');
  }
  new Set([...olds.values()].map(v=>v.join('|'))).forEach(v=>{ const [p,s]=v.split('|'); if(s!=='canvas') renumber(p,s); });
  els.forEach(e=>{ touch(e.id); S.sel.delete(e.id); });
  return els.length; }

function moveToBoard(ids, destId){ if(!ids.length || !alive(S.els[destId])) return false; commit(); const n=mtbPlace(ids, destId);
  if(!n){ S.undo.pop(); updHdr(); return false; } render(); save(); mtbToast(destId); return true; }

/* ---- aviso "Moved to <quadro>" (5 s, nome clicável, botão de fechar) ---- */
var mtbToastT=0;
function mtbToast(boardId){ $('#mtbtoast')?.remove(); clearTimeout(mtbToastT); const b=S.els[boardId]; if(!b) return; const t=document.createElement('div'); t.id='mtbtoast'; t.setAttribute('role','status');
  t.innerHTML=`<span>Moved to <button class="mtl">${esc(b.content.title||'Untitled board')}</button></span><button class="mtx" title="Close">${ICONS.x}</button>`;
  document.body.appendChild(t); requestAnimationFrame(()=>t.classList.add('show')); const close=()=>{ clearTimeout(mtbToastT); t.classList.remove('show'); setTimeout(()=>t.remove(),250); };
  t.querySelector('.mtl').onclick=()=>{ close(); openBoard(boardId); }; t.querySelector('.mtx').onclick=close; t.addEventListener('pointerdown',ev=>ev.stopPropagation()); mtbToastT=setTimeout(close, MTB.TOAST_MS); }

/* ---- painel no menu de botão direito ---- */
function mtbMenuItem(){ return `<div class="sub mtb"><button data-a="moveto"><span class="lb">Move to Board</span><span class="chev">${ICONS.chevdown}</span></button><div class="flyout mtbp"><div class="mtbs"><span class="si">${ICONS.search||''}</span><input type="text" class="mtbq" placeholder="Search board..." aria-label="Search board..." spellcheck="false" autocomplete="off"></div><div class="mtbl" role="listbox"></div></div></div>`; }
// ícone do quadro na lista (32 px no Milanote): bloco na cor do quadro, igual ao do canvas
function mtbIcon(b){ const c=b.content; const bi=c.icon&&ICONS['bi_'+c.icon]; const light=b.color&&typeof isLightHex==='function'&&isLightHex(b.color); return `<span class="mtbi${b.color?' col':''}${light?' light':''}" style="${b.color?`--bc:${b.color}`:''}">${bi?bi:c.emoji?esc(c.emoji):esc((c.title||'?').trim()[0]||'?')}</span>`; }
function mtbList(panel){ const q=panel.querySelector('.mtbq').value; const ids=[...S.sel]; const list=mtbBoards(q, ids); const box=panel.querySelector('.mtbl');
  box.innerHTML = list.length ? list.map((b,i)=>`<button role="option" data-mtb="${b.id}" class="${i===0&&q?'hi':''}" title="${esc(boardChain(b.id).map(x=>x.content.title||'Untitled').join(' / '))}">${mtbIcon(b)}<span class="lb">${esc(b.content.title||'Untitled board')}</span></button>`).join('') : `<div class="mtbe">No boards found</div>`; }
function mtbOpen(sub, focus){ if(!sub) return; const first=!sub.classList.contains('open'); sub.classList.add('open'); const p=sub.querySelector('.mtbp'); if(first){ mtbList(p);
    // cabe na janela: abre para a esquerda e sobe quando falta espaço
    p.classList.remove('left'); p.style.top=''; const r=p.getBoundingClientRect(); if(r.right>innerWidth-8) p.classList.add('left'); const r2=p.getBoundingClientRect(); if(r2.bottom>innerHeight-8) p.style.top=(parseFloat(getComputedStyle(p).top)||0)-(r2.bottom-innerHeight+8)+'px'; }
  if(focus) p.querySelector('.mtbq').focus({preventScroll:true}); }
function mtbPick(id){ const ids=[...S.sel]; cmenu.style.display='none'; closePop(); moveToBoard(ids, id); }
cmenu.addEventListener('click', ev=>{ const pick=ev.target.closest('[data-mtb]'); if(pick){ ev.stopPropagation(); mtbPick(pick.dataset.mtb); return; }
  if(ev.target.closest('.mtbp')){ ev.stopPropagation(); return; }
  if(ev.target.closest('[data-a="moveto"]')){ ev.stopPropagation(); mtbOpen(ev.target.closest('.sub'), true); } }, true);
cmenu.addEventListener('pointerover', ev=>{ const sub=cmenu.querySelector('.sub.mtb'); if(!sub) return; if(ev.target.closest('.sub.mtb')){ if(!sub.classList.contains('open')) mtbOpen(sub, true); } else if(ev.target.closest('#cmenu > button') && !sub.querySelector('.mtbq').value) sub.classList.remove('open'); });
cmenu.addEventListener('input', ev=>{ if(ev.target.classList.contains('mtbq')) mtbList(ev.target.closest('.mtbp')); });
cmenu.addEventListener('keydown', ev=>{ if(!ev.target.classList?.contains('mtbq')) return; ev.stopPropagation(); const p=ev.target.closest('.mtbp'); const rows=[...p.querySelectorAll('[data-mtb]')]; let i=rows.findIndex(r=>r.classList.contains('hi'));
  if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ ev.preventDefault(); if(!rows.length) return; i = ev.key==='ArrowDown' ? (i+1)%rows.length : (i<=0?rows.length-1:i-1); rows.forEach((r,k)=>r.classList.toggle('hi',k===i)); rows[i].scrollIntoView({block:'nearest'}); }
  else if(ev.key==='Enter'){ ev.preventDefault(); const r=rows[i>=0?i:0]; if(r) mtbPick(r.dataset.mtb); }
  else if(ev.key==='Escape'){ ev.preventDefault(); cmenu.style.display='none'; } });
window.__mtb={ moveToBoard, mtbBoards, mtbPlace };

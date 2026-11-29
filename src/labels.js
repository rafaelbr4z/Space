/* ============ Labels (paridade Milanote 3.46: element/labels, toolbar/…/labelsTool, pillsPanel) ============
   Milanote:
   - uma label tem nome (até 30 letras) e cor; vale para a conta toda; o cartão guarda a lista de labels dele
   - quem pode ter: nota, documento, imagem, link, arquivo, to-do e cor (quadro, coluna, linha e comentário não)
   - ferramenta Label no cartão selecionado: busca "Enter label name...", lista com caixinha de marcar, "Create label 'x'"
     ao digitar um nome novo, seções "This board" / quadros acima / "Recently created" (5); vazio: "Labels let you
     visually categorize your content"; busca sem resultado: "There are no results"
   - cada label da lista tem editar: Rename, Change color, "This label is used on N cards" (abre a busca), Delete com
     "Are you sure you want to delete this label?" No / Yes
   - cor da label nova: nome com palavra de cor usa essa cor; palavra positiva = verde, negativa = vermelho; senão sorteia
   - as labels aparecem como pílulas no pé do cartão; com o cartão selecionado, clicar na pílula seleciona a label e a barra
     mostra Color, Rename e Trash (tira a label daquele cartão); duplo clique renomeia; a busca acha cartões pelo nome da label
   Space: as labels ficam em S.els como type 'labeldef' (entram no desfazer e no backup); o cartão guarda e.labels=[ids].
   Diferença: a cor sorteada sai da paleta do app (o Milanote sorteia qualquer cor). */
const LBL = { MAX:30, RECENT:5, TYPES:new Set(['note','doc','image','link','file','tasks','swatch','map']),
  COLORS:{ WHITE:'#ffffff', GREY:'#bbbec3', CYAN:'#62dbc8', GREEN:'#7cd651', BROWN:'#d58558', YELLOW:'#ffd14d', ORANGE:'#ff8d48', RED:'#ff5757', PINK:'#ff6ed4', PURPLE:'#ad6fff', BLUE:'#4ebafd', DEEP_BLUE:'#5882f8' },
  WORDS:{ CINZA:'GREY', GRAY:'GREY', CIANO:'CYAN', VERDE:'GREEN', MARROM:'BROWN', AMARELO:'YELLOW', LARANJA:'ORANGE', VERMELHO:'RED', ROSA:'PINK', ROXO:'PURPLE', AZUL:'BLUE', BRANCO:'WHITE' },
  POS:/\b(done|ok|okay|approved|good|great|yes|final|ready|success|win|aprovado|feito|pronto|sim|bom|ok)\b/i, NEG:/\b(no|bad|rejected|urgent|blocked|late|fail|failed|error|bug|stop|reprovado|urgente|erro|atrasado|ruim|não|nao|bloqueado)\b/i };
/* Tarefas também recebem labels (Milanote: "task (chips)"). Com o cursor numa tarefa, a ferramenta Label da barra
   e o clique num chip de label abrem este mesmo popup com a tarefa como alvo (lblTaskId), em vez dos cartões selecionados. */
let lblTaskId=null;
function lblTaskOn(){ if(lblTaskId && S.els[lblTaskId] && document.querySelector('.pop.lblpop')) return lblTaskId; return null; }
function lblEls(){ const t=lblTaskOn(); return t ? [S.els[t]] : selEls().filter(e=>LBL.TYPES.has(e.type)); }
function lblRefresh(e){ if(!e) return; if(e.type==='task') dueRowSync(e.id); else refreshEl(e.id); }
function lblAll(){ return Object.values(S.els).filter(e=>e.type==='labeldef').sort((a,b)=>(a.content.name||'').localeCompare(b.content.name||'')); }
function lblOf(e){ return (e.labels||[]).map(id=>S.els[id]).filter(l=>l&&l.type==='labeldef'); }
function lblColorFor(name){ const up=(name||'').toUpperCase(); const hit=Object.keys(LBL.COLORS).find(k=>up.includes(k)) || LBL.WORDS[Object.keys(LBL.WORDS).find(k=>up.includes(k))];
  if(hit) return LBL.COLORS[hit]; if(LBL.POS.test(name)) return LBL.COLORS.GREEN; if(LBL.NEG.test(name)) return LBL.COLORS.RED;
  const pal=Object.values(LBL.COLORS).slice(1); return pal[Math.floor(Math.random()*pal.length)]; }
function lblUsers(id){ return Object.values(S.els).filter(e=>!e.trashed && e.type!=='labeldef' && (e.labels||[]).includes(id)); }
function lblCreate(name){ name=(name||'').replace(/\s+/g,' ').trim().slice(0,LBL.MAX); if(!name) return null; const l=mk('labeldef',{id:'lbl_'+uid(), parentId:null, section:'labeldef', content:{name, color:lblColorFor(name)}}); S.els[l.id]=l; return l; }
function lblToggle(id, els){ const all=els.every(e=>(e.labels||[]).includes(id)); els.forEach(e=>{ const cur=e.labels||[]; if(all) e.labels=cur.filter(x=>x!==id); else if(!cur.includes(id)) e.labels=[...cur,id]; if(e.labels && !e.labels.length) delete e.labels; touch(e.id); }); }
function lblDelete(id){ Object.values(S.els).forEach(e=>{ if(e.labels&&e.labels.includes(id)){ e.labels=e.labels.filter(x=>x!==id); if(!e.labels.length) delete e.labels; } }); delete S.els[id]; if(S.selLabel&&S.selLabel.id===id) S.selLabel=null; }

/* ---- pílulas no pé do cartão ---- */
function lblPills(n, e){ if(!LBL.TYPES.has(e.type)) return; const ls=lblOf(e); if(!ls.length) return; const q=S.filter&&S.filter.board===S.cur&&S.filter.q?S.filter.q:'';
  const box=document.createElement('div'); box.className='lbls';
  box.innerHTML=ls.map(l=>{ const hex=l.content.color||'#ffffff'; const on=S.selLabel&&S.selLabel.id===l.id&&S.selLabel.el===e.id; return `<span class="lbl${isLightHex(hex)?' light':''}${on?' on':''}${q&&(l.content.name||'').toLowerCase().includes(q)?' hit':''}" data-lbl="${l.id}" style="--lc:${esc(hex)}">${esc(l.content.name)}</span>`; }).join('');
  n.appendChild(box); n.classList.add('has-lbls'); }
function lblPaint(){ document.querySelectorAll('.lbl.on').forEach(x=>x.classList.remove('on')); const s=S.selLabel; if(s) nodesFor(s.el).forEach(n=>n.querySelector(`.lbl[data-lbl="${s.id}"]`)?.classList.add('on')); }
function lblValidSel(){ const s=S.selLabel; if(!s) return null; const e=S.els[s.el]; if(!e || !S.els[s.id] || S.sel.size!==1 || !S.sel.has(s.el) || !(e.labels||[]).includes(s.id)){ S.selLabel=null; return null; } return s; }

/* ---- barra: ferramenta Label e ferramentas da label selecionada ---- */
function lblCan(els){ return els.length>0 && els.every(e=>LBL.TYPES.has(e.type)); }
function lblSelTools(t){ const s=lblValidSel(); if(!s) return false; const l=S.els[s.id]; const dot=`<span class="dot" style="background:${esc(l.content.color||'#fff')}"></span>`;
  t.appendChild(toolBtn('lblback','Done','x',{cls:'back',title:'Back to the card (Esc)'})); t.appendChild(sep());
  t.appendChild(toolBtn('lblcolor','Color','',{html:dot})); t.appendChild(toolBtn('lblrename','Rename','rename')); t.appendChild(toolBtn('lblremove','Trash','trash',{title:'Remove this label from the card (⌫)'}));
  const g=document.createElement('div'); g.className='grow'; t.appendChild(g); return true; }
function lblRemoveSel(){ const s=lblValidSel(); if(!s) return; commit(); lblToggle(s.id,[S.els[s.el]]); S.selLabel=null; refreshEl(s.el); paintSel(); save(); }
function lblSwatches(cur){ return `<div class="lbcs">${Object.values(LBL.COLORS).map(v=>`<button class="sw${(cur||'').toLowerCase()===v?' on':''}" data-c="${v}" style="background:${v}" title="${v}"></button>`).join('')}<label class="sw cust" title="Custom color"><input type="color" value="${esc(/^#[0-9a-f]{6}$/i.test(cur||'')?cur:'#4ebafd')}"></label></div>`; }
function lblSetColor(id, hex){ const l=S.els[id]; if(!l||l.content.color===hex) return; commit(); l.content.color=hex; save(); lblRefreshCards(id); }
function lblRefreshCards(id){ lblUsers(id).forEach(lblRefresh); paintSel(); }
function lblRenameInline(elId, id){ const pill=nodesFor(elId)[0]?.querySelector(`.lbl[data-lbl="${id}"]`); const l=S.els[id]; if(!pill||!l) return; const old=l.content.name; pill.contentEditable='true'; pill.spellcheck=false; pill.classList.add('edit'); pill.focus();
  const r=document.createRange(); r.selectNodeContents(pill); const sl=getSelection(); sl.removeAllRanges(); sl.addRange(r); let done=false;
  const finish=save_=>{ if(done) return; done=true; const name=pill.textContent.replace(/\s+/g,' ').trim().slice(0,LBL.MAX); pill.contentEditable='false'; pill.classList.remove('edit');
    if(save_ && name && name!==old){ commit(); l.content.name=name; save(); lblRefreshCards(id); } else { pill.textContent=old; } };
  pill.onkeydown=ev=>{ ev.stopPropagation(); if(ev.key==='Enter'){ ev.preventDefault(); finish(true); pill.blur(); } else if(ev.key==='Escape'){ ev.preventDefault(); finish(false); pill.blur(); }
    else if(ev.key==='Backspace' && !pill.textContent){ ev.preventDefault(); done=true; pill.contentEditable='false'; lblRemoveSel(); }
    else if(pill.textContent.length>=LBL.MAX && ev.key.length===1 && !ev.metaKey && !ev.ctrlKey && getSelection().isCollapsed) ev.preventDefault(); };
  pill.onblur=()=>finish(true); }

/* ---- popup da ferramenta Label ---- */
function lblPopup(anchor){ const p=openPop(anchor, `<div class="lbs"><span class="si">${ICONS.search||''}</span><input type="text" class="lbq" maxlength="${LBL.MAX}" placeholder="Enter label name..." aria-label="Enter label name..." spellcheck="false" autocomplete="off"></div><div class="lbv"></div>`, 'lblpop');
  const inp=p.querySelector('.lbq'); const draw=()=>lblPopList(p); draw(); setTimeout(()=>inp.focus({preventScroll:true}),0);
  inp.addEventListener('input', draw);
  inp.addEventListener('keydown', ev=>{ ev.stopPropagation(); const rows=[...p.querySelectorAll('.lbr')]; let i=rows.findIndex(r=>r.classList.contains('hi'));
    if(ev.key==='ArrowDown'||ev.key==='ArrowUp'){ ev.preventDefault(); if(!rows.length) return; i=ev.key==='ArrowDown'?(i+1)%rows.length:(i<=0?rows.length-1:i-1); rows.forEach((r,k)=>r.classList.toggle('hi',k===i)); rows[i].scrollIntoView({block:'nearest'}); }
    else if(ev.key==='Enter'){ ev.preventDefault(); const r=rows[i>=0?i:0]; if(r) r.click(); }
    else if(ev.key==='Escape'){ ev.preventDefault(); closePop(); } });
  p.addEventListener('click', ev=>{ const els=lblEls();
    const edit=ev.target.closest('[data-edit]'); if(edit){ ev.stopPropagation(); lblPopEdit(p, edit.dataset.edit); return; }
    const row=ev.target.closest('.lbr'); if(!row || !els.length) return;
    if(row.dataset.create!==undefined){ commit(); const l=lblCreate(inp.value); if(!l){ S.undo.pop(); return; } lblToggle(l.id, els); inp.value=''; }
    else { commit(); lblToggle(row.dataset.id, els); }
    els.forEach(lblRefresh); paintSel(); save(); renderTools(); draw(); inp.focus({preventScroll:true}); });
  return p; }
function lblRow(l, els){ const n=els.filter(e=>(e.labels||[]).includes(l.id)).length; const st=n===0?'':n===els.length?' on':' mix'; const hex=l.content.color||'#ffffff';
  return `<div class="lbr" data-id="${l.id}" role="option" aria-selected="${n===els.length&&n>0}"><span class="ck${st}">${ICONS.check}</span><span class="lbl${isLightHex(hex)?' light':''}" style="--lc:${esc(hex)}">${esc(l.content.name)}</span><button class="lbm" data-edit="${l.id}" title="Edit label">${ICONS.ellipsis||ICONS.more||'…'}</button></div>`; }
function lblPopList(p){ const q=p.querySelector('.lbq').value.replace(/\s+/g,' ').trim(); const ql=q.toLowerCase(); const v=p.querySelector('.lbv'); const els=lblEls(); const all=lblAll();
  const sec=(title,ls)=>ls.length?`<div class="lbh">${esc(title)}</div>${ls.map(l=>lblRow(l,els)).join('')}`:'';
  if(ql){ const found=all.filter(l=>(l.content.name||'').toLowerCase().includes(ql)); const exact=all.some(l=>(l.content.name||'').toLowerCase()===ql);
    v.innerHTML=(exact?'':`<div class="lbr new hi" data-create role="option"><span class="pl">${ICONS.plus||'+'}</span><span class="lbn">Create label '${esc(q)}'</span></div>`)+(found.length?found.map(l=>lblRow(l,els)).join(''):`<div class="lbe">There are no results</div>`);
    if(exact) v.querySelector('.lbr')?.classList.add('hi'); return; }
  if(!all.length){ v.innerHTML=`<div class="lbe big">Labels let you visually categorize your content</div>`; return; }
  // seções: este quadro, quadros acima (caminho), depois o resto
  const used=new Map(); Object.values(S.els).forEach(e=>{ if(e.trashed||!e.labels) return; const hb=hostBoardId(e); e.labels.forEach(id=>{ if(!used.has(id)) used.set(id,new Set()); used.get(id).add(hb); }); });
  const shown=new Set(); let html=''; const path=boardChain(S.cur).reverse();
  path.forEach((b,i)=>{ const ls=all.filter(l=>!shown.has(l.id)&&used.get(l.id)?.has(b.id)); ls.forEach(l=>shown.add(l.id)); html+=sec(i===0?'This board':(b.id===S.root?'Home':(b.content.title||'Untitled board')), ls); });
  if(!shown.size){ const rec=[...all].sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,LBL.RECENT); rec.forEach(l=>shown.add(l.id)); html+=sec('Recently created', rec); }
  html+=sec('All labels', all.filter(l=>!shown.has(l.id))); v.innerHTML=html; }
function lblPopEdit(p, id){ const l=S.els[id]; if(!l) return; const v=p.querySelector('.lbv'); p.querySelector('.lbs').style.display='none'; const n=lblUsers(id).length;
  v.innerHTML=`<div class="lbeh"><button class="lbb" title="Back">${ICONS.arrowl||'‹'}</button><b>Edit label</b></div><input type="text" class="lbname" maxlength="${LBL.MAX}" value="${esc(l.content.name)}" aria-label="Rename" spellcheck="false"><div class="lbh">Change color</div>${lblSwatches(l.content.color)}<div class="lbu">${n===0?'This label is used on 0 cards':`This label is used on <button class="lbul">${n} ${n===1?'card':'cards'}</button>`}</div><div class="lbdz"><button class="lbdel">Delete</button></div>`;
  const back=()=>{ p.querySelector('.lbs').style.display=''; lblPopList(p); p.querySelector('.lbq').focus({preventScroll:true}); };
  const nameI=v.querySelector('.lbname'); const saveName=()=>{ const name=nameI.value.replace(/\s+/g,' ').trim().slice(0,LBL.MAX); if(name && name!==l.content.name){ commit(); l.content.name=name; save(); lblRefreshCards(id); } else nameI.value=l.content.name; };
  nameI.addEventListener('keydown', ev=>{ ev.stopPropagation(); if(ev.key==='Enter'){ ev.preventDefault(); saveName(); back(); } else if(ev.key==='Escape'){ ev.preventDefault(); back(); } }); nameI.addEventListener('blur', saveName);
  v.querySelector('.lbb').onclick=ev=>{ ev.stopPropagation(); back(); };
  v.querySelector('.lbcs').addEventListener('click', ev=>{ const b=ev.target.closest('[data-c]'); if(!b) return; ev.stopPropagation(); lblSetColor(id,b.dataset.c); v.querySelectorAll('.lbcs .sw').forEach(x=>x.classList.toggle('on',x===b)); });
  v.querySelector('.lbcs input[type=color]').addEventListener('change', ev=>lblSetColor(id, ev.target.value));
  const ul=v.querySelector('.lbul'); if(ul) ul.onclick=ev=>{ ev.stopPropagation(); const name=l.content.name; closePop(); openSearch(); const sq=$('#sq'); if(sq){ sq.value=name; sq.dispatchEvent(new Event('input',{bubbles:true})); } };
  v.querySelector('.lbdel').onclick=ev=>{ ev.stopPropagation(); v.querySelector('.lbdz').innerHTML=`<p>Are you sure you want to delete this label?</p><div class="row"><button class="no">No</button><button class="yes">Yes</button></div>`;
    v.querySelector('.no').onclick=e2=>{ e2.stopPropagation(); lblPopEdit(p,id); };
    v.querySelector('.yes').onclick=e2=>{ e2.stopPropagation(); const users=lblUsers(id).map(e=>e.id); const tk=users.filter(u=>S.els[u]?.type==='task'); commit(); lblDelete(id); save(); users.forEach(u=>lblRefresh(S.els[u])); tk.forEach(u=>dueRowSync(u)); paintSel(); back(); }; }; }

/* ---- eventos ---- */
$('#tools').addEventListener('click', ev=>{ const t=ev.target.closest('.tool[data-tool]'); if(!t) return; const k=t.dataset.tool; if(!/^(label|lblback|lblcolor|lblrename|lblremove)$/.test(k)) return; ev.stopPropagation();
  if(k==='label'){ if(document.querySelector('.pop.lblpop')){ closePop(); return; } lblPopup(t); return; }
  const s=lblValidSel(); if(!s){ renderTools(); return; }
  if(k==='lblback'){ S.selLabel=null; lblPaint(); renderTools(); }
  else if(k==='lblremove') lblRemoveSel();
  else if(k==='lblrename') lblRenameInline(s.el, s.id);
  else if(k==='lblcolor'){ const p=openPop(t, `<div class="h">Change color</div>${lblSwatches(S.els[s.id].content.color)}`,'lblpop lblcolorpop'); p.addEventListener('click', e2=>{ const b=e2.target.closest('[data-c]'); if(!b) return; lblSetColor(s.id,b.dataset.c); closePop(); renderTools(); }); p.querySelector('input[type=color]').addEventListener('change', e2=>{ lblSetColor(s.id,e2.target.value); renderTools(); }); } }, true);
// clicar numa pílula com o cartão já selecionado seleciona a label (antes do cartão tratar o clique)
document.addEventListener('pointerdown', ev=>{ if(ev.button!==0) return; const pill=ev.target.closest?.('#world .lbl, #inbox-list .lbl, #qn-list .lbl');
  if(pill && pill.classList.contains('tlbl')) return;   // label de tarefa: tratada em due.js
  if(pill){ if(pill.isContentEditable){ ev.stopPropagation(); return; } const id=pill.closest('.el').dataset.id; if(S.sel.size===1 && S.sel.has(id) && !S.editing && !S.present){ ev.stopPropagation(); ev.preventDefault(); S.selLabel={id:pill.dataset.lbl, el:id}; closePop(); lblPaint(); renderTools(); } return; }
  if(S.selLabel && !ev.target.closest('#tools, .pop')){ S.selLabel=null; lblPaint(); renderTools(); } }, true);
document.addEventListener('dblclick', ev=>{ const pill=ev.target.closest?.('#world .lbl, #inbox-list .lbl, #qn-list .lbl'); if(!pill || pill.classList.contains('tlbl')) return; ev.stopPropagation(); ev.preventDefault(); const id=pill.closest('.el').dataset.id; if(S.sel.size===1 && S.sel.has(id) && !S.present){ S.selLabel={id:pill.dataset.lbl, el:id}; lblPaint(); renderTools(); lblRenameInline(id, pill.dataset.lbl); } }, true);
document.addEventListener('keydown', ev=>{ if(!S.selLabel) return; const typing=ev.target.isContentEditable||['INPUT','TEXTAREA'].includes(ev.target.tagName); if(typing) return; if(!lblValidSel()) return;
  if(ev.key==='Backspace'||ev.key==='Delete'){ ev.preventDefault(); ev.stopPropagation(); lblRemoveSel(); }
  else if(ev.key==='Escape'){ ev.preventDefault(); ev.stopPropagation(); S.selLabel=null; lblPaint(); renderTools(); }
  else if(ev.key==='Enter'){ ev.preventDefault(); ev.stopPropagation(); lblRenameInline(S.selLabel.el, S.selLabel.id); } }, true);
window.__lbl={ lblAll, lblCreate, lblToggle, lblDelete, lblColorFor, lblUsers };
window.__rawText=rawText;

/* fechar o popup devolve a barra ao normal quando o alvo era uma tarefa */
closePop=(f=>function(){ const had=lblTaskId; f.apply(this,arguments); if(had){ lblTaskId=null; renderTools(); } })(closePop);

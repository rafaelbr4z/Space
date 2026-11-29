/* ---- Data de entrega nas tarefas — paridade com o Milanote 3.46 (element/chipsPanel/chips/DueDateChip,
   task/pills/assignment/dueDate, assignmentUiUtils) ----
   Na tarefa: content.due (timestamp ou null), content.dueTime (tem hora marcada) e content.showDue.
   Diferente do Milanote (pedido do Braz): toda tarefa com texto e ainda aberta já mostra "Set due date" embaixo,
   sem precisar ir na barra. showDue===false esconde o chip daquela tarefa; true mantém mesmo concluída.
   A ferramenta "Due date" da barra (cursor numa tarefa) liga/desliga o chip. O chip abre o calendário. Sem lembretes (o Milanote avisa por notificação; o Space não tem notificações). */
const DUE = { POP_W:290, HOUR:17 };        // popover com 29 unidades de grade; sem hora marcada vale 17:00
let dueSel=null;                           // chip selecionado com o calendário aberto: {tid, pop, month, dirty}
let dueFocus=null;                         // tarefa com o cursor (para a ferramenta da barra)
function dueShown(t){ const c=t.content; if(c.showDue===true) return true; if(c.showDue===false) return false; return !!(c.text||'').trim() && !c.done; }
/* Enter no título do to-do: cursor na primeira tarefa (cria uma se a lista estiver vazia). */
function tasksFocusFirst(listId){ let k=listKids(listId)[0]; if(!k){ commit(); k=mk('task',{parentId:listId,section:'list',index:0}); S.els[k.id]=k; render(); save(); }
  const tx=document.querySelector(`.task[data-tid="${k.id}"] .tx`); if(!tx) return; tx.focus(); const r=document.createRange(); r.selectNodeContents(tx); r.collapse(false); const s=getSelection(); s.removeAllRanges(); s.addRange(r); }
const dueDay0 = d => { const x=new Date(d); x.setHours(0,0,0,0); return x; };
const dueSameDay = (a,b) => a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();

/* overdue: passou da hora (com hora marcada) ou passou do dia (sem hora). Tarefa concluída nunca fica atrasada. */
function dueClass(t, now=new Date()){
  const c=t.content; if(!c.due) return ''; if(c.done) return 'completed';
  const d=new Date(c.due), passed=d<now, today=dueSameDay(d,now);
  if((passed && c.dueTime) || (passed && !today)) return 'overdue';
  return today ? 'today' : 'future';
}
function dueText(t, now=new Date()){
  const c=t.content; if(!c.due) return 'Set due date';
  const d=new Date(c.due), cls=dueClass(t,now);
  if(cls==='overdue' && dueSameDay(d,now)) return 'Due '+humanTime((now-d)/1000).replace(/^./, m=>m.toLowerCase());   // "Due 2 hours ago"
  const diff=Math.round((dueDay0(d)-dueDay0(now))/864e5);
  const day = diff===0 ? 'today' : diff===1 ? 'tomorrow' : diff===-1 ? 'yesterday'
    : new Intl.DateTimeFormat('en-GB', d.getFullYear()===now.getFullYear() ? {day:'numeric',month:'short'} : {day:'numeric',month:'short',year:'numeric'}).format(d);   // "31 Dec" / "31 Dec 2025"
  const hm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  return 'Due '+day+(c.dueTime ? ` (${hm})` : '');
}
function dueChipHtml(t){ const c=t.content; if(!dueShown(t)) return ''; return `<div class="chips"><button class="due ${dueClass(t)}${c.due?'':' ph'}${dueSel&&dueSel.tid===t.id?' sel':''}" data-due="${t.id}">${c.due?'':`<i>${ICONS.calendar}</i>`}${esc(dueText(t))}</button></div>`; }
/* Atualiza o chip sem redesenhar o cartão (não perde o cursor da tarefa). */
function dueRowSync(tid){ const t=S.els[tid]; document.querySelectorAll(`.task[data-tid="${tid}"] .tb`).forEach(tb=>{ tb.querySelector('.chips')?.remove(); if(t) tb.insertAdjacentHTML('beforeend', dueChipHtml(t)); }); }

function dueCur(){ const id=dueSel ? dueSel.tid : dueFocus; return id && S.els[id] && S.els[id].type==='task' ? id : null; }
/* Barra lateral com o cursor numa tarefa: Done e Due date. Devolve false quando não é o caso. */
function dueTools(t){
  const tid=dueCur(); if(!tid || S.draw || S.editing) return false;
  t.appendChild(toolBtn('dueback','Done','check',{cls:'back',title:'Stop editing (Esc)'})); t.appendChild(sep());
  t.appendChild(toolBtn('duedate','Due date','calendar',{on:dueShown(S.els[tid]), title:'Show or hide the due date'}));
  t.querySelectorAll('.tool').forEach(b=>b.addEventListener('pointerdown', ev=>ev.preventDefault()));   // não tira o cursor da tarefa
  return true;
}
function dueEdit(tid, fn){ const t=S.els[tid]; if(!t) return; if(!dueSel || dueSel.tid!==tid || !dueSel.dirty){ commit(); if(dueSel && dueSel.tid===tid) dueSel.dirty=true; } fn(t.content); touch(tid); save(); dueRowSync(tid); }
function dueToggle(tid){
  const t=S.els[tid]; if(!t) return; const on=!dueShown(t); dueClose();
  commit(); t.content.showDue=on; if(!on){ delete t.content.due; delete t.content.dueTime; }
  touch(tid); save(); dueRowSync(tid); if(on) dueOpen(tid); renderTools();
}
function dueRemove(tid){ const t=S.els[tid]; dueClose(); if(!t || !dueShown(t)) return; commit(); t.content.showDue=false; delete t.content.due; delete t.content.dueTime; touch(tid); save(); dueRowSync(tid); renderTools(); }

function dueClose(){ if(!dueSel) return; const s=dueSel; dueSel=null; s.pop.remove(); document.querySelectorAll('.task .due.sel').forEach(x=>x.classList.remove('sel')); renderTools(); }
function dueOpen(tid){
  const t=S.els[tid]; const chip=document.querySelector(`.task[data-tid="${tid}"] .due`); if(!t || !chip) return;
  closePop(); dueClose(); if(document.activeElement && document.activeElement.closest?.('.task .tx')) document.activeElement.blur();
  const p=document.createElement('div'); p.className='pop duepop'; p.style.width=DUE.POP_W+'px'; document.body.appendChild(p);
  const base=new Date(t.content.due || Date.now()); dueSel={tid, pop:p, month:new Date(base.getFullYear(), base.getMonth(), 1), dirty:false};
  document.querySelectorAll(`.task[data-tid="${tid}"] .due`).forEach(x=>x.classList.add('sel'));
  p.addEventListener('pointerdown', ev=>ev.stopPropagation());
  p.addEventListener('click', duePopClick); p.addEventListener('change', duePopChange);
  duePopDraw();
  const r=chip.getBoundingClientRect(), h=p.offsetHeight;                       // embaixo do chip, centrado nele
  p.style.left=Math.max(8, Math.min(innerWidth-DUE.POP_W-8, r.left+(r.width-DUE.POP_W)/2))+'px';
  p.style.top=(r.bottom+6+h>innerHeight-8 ? Math.max(8, r.top-6-h) : r.bottom+6)+'px';
  renderTools();
}
function duePopDraw(){
  if(!dueSel) return; const t=S.els[dueSel.tid]; if(!t){ dueClose(); return; } const c=t.content, p=dueSel.pop, m=dueSel.month, now=new Date(), today0=dueDay0(now);
  const sel=c.due ? new Date(c.due) : null; const first=new Date(m.getFullYear(), m.getMonth(), 1-m.getDay());   // semana começa no domingo (en-US)
  let cells=''; for(let i=0;i<42;i++){ const d=new Date(first.getFullYear(), first.getMonth(), first.getDate()+i); const past=d<today0;
    cells+=`<button class="dd${d.getMonth()!==m.getMonth()?' out':''}${past?' past':''}${dueSameDay(d,now)?' now':''}${sel&&dueSameDay(d,sel)?' on':''}" data-d="${d.getFullYear()}-${d.getMonth()}-${d.getDate()}"${past?' disabled':''}>${d.getDate()}</button>`; }
  const canPrev=new Date(m.getFullYear(), m.getMonth(), 1)>new Date(now.getFullYear(), now.getMonth(), 1);
  const hm=sel ? String(sel.getHours()).padStart(2,'0')+':'+String(sel.getMinutes()).padStart(2,'0') : String(DUE.HOUR).padStart(2,'0')+':00';
  p.innerHTML=`<div class="dh"><button class="nav" data-m="-1"${canPrev?'':' disabled'} title="Previous month">${ICONS.chevl}</button><span class="ml">${m.toLocaleString('en-US',{month:'long',year:'numeric'})}</span><button class="nav" data-m="1" title="Next month">${ICONS.chevr}</button></div>`
    +`<div class="dw">${['S','M','T','W','T','F','S'].map(x=>`<span>${x}</span>`).join('')}</div><div class="dg">${cells}</div>`
    +`<div class="dt">${c.dueTime ? `<i>${ICONS.clock}</i><input type="time" class="tin" value="${hm}"><button class="clr">Clear</button>` : `<button class="addt"><i>${ICONS.clock}</i>Add due time…</button>`}</div>`;
}
function duePopClick(ev){
  if(!dueSel) return; const tid=dueSel.tid, t=S.els[tid]; if(!t) return dueClose(); const b=ev.target.closest('button'); if(!b || b.disabled) return;
  if(b.dataset.m){ dueSel.month=new Date(dueSel.month.getFullYear(), dueSel.month.getMonth()+(+b.dataset.m), 1); duePopDraw(); return; }
  if(b.dataset.d){ const [y,mo,da]=b.dataset.d.split('-').map(Number); const cur=t.content.due ? new Date(t.content.due) : null; const d=new Date(y,mo,da, cur?cur.getHours():DUE.HOUR, cur?cur.getMinutes():0, 0, 0);
    if(cur && dueSameDay(cur,d)) dueEdit(tid, c=>{ c.due=null; c.dueTime=false; });      // clicar no dia marcado tira a data (o chip fica)
    else dueEdit(tid, c=>{ c.due=d.getTime(); c.showDue=true; });
    duePopDraw(); return; }
  if(b.classList.contains('addt')){ dueEdit(tid, c=>{ if(!c.due){ const d=new Date(); d.setHours(DUE.HOUR,0,0,0); c.due=d.getTime(); } c.dueTime=true; c.showDue=true; }); duePopDraw(); dueSel.pop.querySelector('.tin')?.focus(); return; }
  if(b.classList.contains('clr')){ dueEdit(tid, c=>{ c.dueTime=false; }); duePopDraw(); }
}
function duePopChange(ev){ const i=ev.target.closest('.tin'); if(!i || !dueSel || !i.value) return; const [h,mi]=i.value.split(':').map(Number); dueEdit(dueSel.tid, c=>{ const d=new Date(c.due||Date.now()); d.setHours(h,mi,0,0); c.due=d.getTime(); c.dueTime=true; }); }

/* Clique no chip seleciona e abre o calendário; clicar de novo fecha. O clique não arrasta a tarefa nem o cartão. */
document.addEventListener('pointerdown', ev=>{
  const was=dueSel ? dueSel.tid : null; const chip=ev.target.closest?.('.task .due');
  if(dueSel && !ev.target.closest('.duepop') && !ev.target.closest('#tools [data-tool=duedate], #tools [data-tool=dueback]')) dueClose();
  if(chip){ ev.stopPropagation(); ev.preventDefault(); if(ev.button===0 && was!==chip.dataset.due) dueOpen(chip.dataset.due); }
}, true);
document.addEventListener('click', ev=>{ if(ev.target.closest?.('.task .due')){ ev.stopPropagation(); ev.preventDefault(); } }, true);
document.addEventListener('dblclick', ev=>{ if(ev.target.closest?.('.task .due')){ ev.stopPropagation(); ev.preventDefault(); } }, true);
/* Com o chip selecionado: Esc fecha; Backspace/Delete tira o chip da tarefa. */
document.addEventListener('keydown', ev=>{
  if(!dueSel) return; if(!dueSel.pop.isConnected){ dueClose(); return; }
  if(ev.key==='Escape'){ ev.preventDefault(); ev.stopImmediatePropagation(); dueClose(); return; }
  if((ev.key==='Backspace' || ev.key==='Delete') && !ev.target.closest?.('input')){ ev.preventDefault(); ev.stopImmediatePropagation(); dueRemove(dueSel.tid); }
}, true);
/* Ferramentas da barra. */
$('#tools').addEventListener('click', ev=>{ const b=ev.target.closest('.tool[data-tool]'); if(!b) return; const k=b.dataset.tool; if(k!=='duedate' && k!=='dueback') return; ev.stopImmediatePropagation();
  const tid=dueCur(); if(k==='duedate'){ if(tid) dueToggle(tid); return; }
  dueClose(); const f=document.activeElement; if(f && f.closest?.('.task .tx')) f.blur(); dueFocus=null; renderTools(); }, true);
/* Cursor numa tarefa: a barra mostra a ferramenta Due date. */
document.addEventListener('focusin', ev=>{ const tk=ev.target.closest?.('.task'); if(!tk || !ev.target.closest('.tx')) return; if(dueFocus!==tk.dataset.tid){ dueFocus=tk.dataset.tid; renderTools(); } });
document.addEventListener('focusout', ev=>{ const tk0=ev.target.closest?.('.task .tx') ? ev.target.closest('.task') : null; if(!tk0) return; const id0=tk0.dataset.tid; setTimeout(()=>{ if(S.els[id0] && !dueSel) dueRowSync(id0);   // tarefa ganhou ou perdeu texto: o "Set due date" acompanha
    const f=document.activeElement; const tk=f && f.closest?.('.task .tx') ? f.closest('.task') : null; const id=tk ? tk.dataset.tid : null; if(dueFocus!==id){ dueFocus=id; renderTools(); } },0); });

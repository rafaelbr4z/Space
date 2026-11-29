/* ---- Lembretes das tarefas (Milanote 3.46: dueReminder / dueReminderTimestamp) ----
   A tarefa guarda content.remind ('due' | '10m' | '1h' | '9am' | '9amPrev') e content.reminded (o momento já avisado).
   O app confere a cada 20 s, ao voltar para a janela e ao abrir. Cada lembrete avisa uma vez: um cartão no canto de cima
   (fica até a pessoa fechar) e a notificação do Mac/Windows, que é o aviso principal (pedido do Braz, 29/11).
   Só avisa com o app aberto. O que venceu com ele fechado aparece assim que abrir. */
const REM={ TICK:20000, perm:null,
  OPTS:[['','No reminder'],['due',"When it's due"],['10m','10 minutes before'],['1h','1 hour before'],['9am',"9:00 the day it's due"],['9amPrev','9:00 the day before']] };
function remLabel(v){ return (REM.OPTS.find(o=>o[0]===v)||REM.OPTS[0])[1]; }
function remAt(c){ if(!c.due || !c.remind) return null; const d=new Date(c.due);
  switch(c.remind){ case '10m': return c.due-6e5; case '1h': return c.due-36e5;
    case '9am': d.setHours(9,0,0,0); return d.getTime();
    case '9amPrev': d.setDate(d.getDate()-1); d.setHours(9,0,0,0); return d.getTime();
    default: return c.due; } }
/* depois de mexer na data ou no lembrete: lembrete cujo momento já passou não dispara na hora (fica como avisado) */
function remFix(c, now=Date.now()){ if(!c.due){ delete c.remind; delete c.reminded; return; } if(!c.remind){ delete c.reminded; return; } const at=remAt(c); if(at<=now) c.reminded=at; else delete c.reminded; }
function remAlive(t){ let p=t, g=0; while(p && g++<60){ if(p.trashed) return false; p=p.parentId ? S.els[p.parentId] : null; } return true; }
function remPending(now=Date.now()){ return Object.values(S.els).filter(t=>t.type==='task' && !t.content.done && t.content.due && t.content.remind && remAlive(t)).map(t=>({t, at:remAt(t.content)})).filter(x=>x.at<=now && x.t.content.reminded!==x.at).sort((a,b)=>a.at-b.at); }
function remWhere(t){ const list=S.els[t.parentId]; const b=list ? S.els[hostBoardId(list)] : null; return [list && !list.content.hideTitle && list.content.title, b && (b.id===S.root ? 'Home' : b.content.title)].filter(Boolean).join(' · '); }
function remBox(){ let b=$('#reminders'); if(!b){ b=document.createElement('div'); b.id='reminders'; b.setAttribute('role','status'); b.setAttribute('aria-live','polite'); document.body.appendChild(b);
    b.addEventListener('pointerdown', ev=>ev.stopPropagation());
    b.addEventListener('click', ev=>{ const card=ev.target.closest('.remc'); if(!card) return; const t=S.els[card.dataset.rem];
      if(ev.target.closest('.rshow') && t){ closeModal(); goTo(t); const row=document.querySelector(`.task[data-tid="${t.id}"]`); if(row){ row.classList.add('remhit'); setTimeout(()=>row.classList.remove('remhit'),1800); } card.remove(); }
      else if(ev.target.closest('.rx')) card.remove(); }); }
  return b; }
function remCard(t){ const b=remBox(); b.querySelector(`.remc[data-rem="${t.id}"]`)?.remove(); const where=remWhere(t);
  b.insertAdjacentHTML('afterbegin', `<div class="remc" data-rem="${t.id}"><i class="rbell">${ICONS.bell}</i><div class="rb"><b>${esc(t.content.text||'Untitled task')}</b><span>${esc(dueText(t))}${where?' · '+esc(where):''}</span></div><button class="rshow">Show</button><button class="rx" title="Dismiss" aria-label="Dismiss">${ICONS.x}</button></div>`); }
async function remPermission(){ try{ const T=window.__TAURI__?.notification;
    if(T){ REM.perm=(await T.isPermissionGranted()) ? 'granted' : await T.requestPermission(); }
    else if(typeof Notification==='undefined') REM.perm='unsupported';
    else REM.perm=Notification.permission==='default' ? await Notification.requestPermission() : Notification.permission;
  }catch(e){ REM.perm='denied'; } return REM.perm; }
/* A notificação do sistema (Mac/Windows) é o aviso principal: o título é a própria tarefa, embaixo a data e onde ela mora.
   O cartão dentro do app é o complemento, para quem está com a janela na frente. */
async function remSystem(tasks){ const one=tasks.length===1, t0=tasks[0], w0=one?remWhere(t0):'';
  const title=one ? (t0.content.text||'Untitled task') : tasks.length+' reminders';
  const body=one ? dueText(t0)+(w0?' · '+w0:'') : tasks.slice(0,3).map(t=>t.content.text||'Untitled task').join('\n')+(tasks.length>3?`\nand ${tasks.length-3} more`:'');
  try{ const T=window.__TAURI__?.notification;
    if(T){ if(await T.isPermissionGranted()) await T.sendNotification({title, body}); }
    else if(typeof Notification!=='undefined' && Notification.permission==='granted') new Notification(title,{body});
  }catch(e){ console.warn('reminder',e); } }
function remTick(now=Date.now()){ if(!S || !S.els) return 0; const due=remPending(now); if(!due.length) return 0;
  due.forEach(x=>{ x.t.content.reminded=x.at; }); save();
  due.forEach(x=>{ remCard(x.t); dueRowSync(x.t.id); }); remSystem(due.map(x=>x.t)); return due.length; }
setInterval(()=>remTick(), REM.TICK);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) remTick(); });
setTimeout(()=>remTick(), 1500);
window.__spaceRem={ tick:remTick, at:remAt, fix:remFix, pending:remPending, permission:remPermission, state:REM, md:boardToMd, text:bid=>blocksToText(linearBlocks(bid,1,false)) };

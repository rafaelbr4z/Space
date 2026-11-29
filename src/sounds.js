/* ---- Sons de interface — paridade com o Milanote 3.46 (client/sounds: soundMiddleware, soundService) ----
   Mesmos momentos do Milanote (pegar, soltar, soltar em quadro, conectar linha, apagar, marcar tarefa, tarefa nova,
   abrir popup, passar o mouse na barra), com variações que nunca repetem duas vezes seguidas.
   Os áudios do Milanote são arquivos deles; aqui cada som é sintetizado na hora (WebAudio), curto e baixo.
   Liga/desliga: botão direito no fundo do quadro → Interface Sounds (guardado no navegador). */
const SND = { VOL:0.42, KEY:'space.sounds', VAR:[1, 1.07, 0.93, 1.13] };
let sndCtx=null, sndOut=null, sndUnlocked=false, sndPref=true; const sndLast={}, sndBatch=new Set();
try{ sndPref = localStorage.getItem(SND.KEY)!=='off'; }catch{}
function sndOn(){ return sndPref; }
function sndSetOn(v){ sndPref=!!v; try{ localStorage.setItem(SND.KEY, v?'on':'off'); }catch{} if(v) snd('switchOn'); toast(v?'Interface sounds on':'Interface sounds off'); }

function sndTone(c, out, t0, o){ const os=c.createOscillator(), a=c.createGain(); os.type=o.type||'sine'; os.frequency.setValueAtTime(o.f0, t0); if(o.f1 && o.f1!==o.f0) os.frequency.exponentialRampToValueAtTime(o.f1, t0+o.dur);
  a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(o.g, t0+0.004); a.gain.exponentialRampToValueAtTime(0.0001, t0+o.dur); os.connect(a); a.connect(out); os.start(t0); os.stop(t0+o.dur+0.03); }
function sndNoise(c, out, t0, o){ const n=Math.max(1, Math.floor(c.sampleRate*o.dur)); const buf=c.createBuffer(1, n, c.sampleRate); const d=buf.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
  const s=c.createBufferSource(); s.buffer=buf; const f=c.createBiquadFilter(); f.type=o.type||'lowpass'; f.Q.value=o.q||0.7; f.frequency.setValueAtTime(o.f0, t0); if(o.f1 && o.f1!==o.f0) f.frequency.exponentialRampToValueAtTime(o.f1, t0+o.dur);
  const a=c.createGain(); a.gain.setValueAtTime(o.g, t0); a.gain.exponentialRampToValueAtTime(0.0001, t0+o.dur); s.connect(f); f.connect(a); a.connect(out); s.start(t0); }
/* n = quantas variações; k = fator de afinação da variação sorteada */
const SND_DEFS = {
  pickup:    { n:4, play:(c,o,t,k)=>{ sndNoise(c,o,t,{dur:.03,g:.09,type:'highpass',f0:2600}); sndTone(c,o,t,{f0:380*k,f1:570*k,dur:.06,g:.2}); } },
  drop:      { n:3, play:(c,o,t,k)=>{ sndTone(c,o,t,{f0:215*k,f1:96*k,dur:.09,g:.5}); sndNoise(c,o,t,{dur:.025,g:.12,f0:900}); } },
  boardDrop: { n:1, play:(c,o,t)=>{ sndTone(c,o,t,{f0:300,f1:112,dur:.13,g:.46}); sndTone(c,o,t+.035,{f0:640,f1:520,dur:.05,g:.09}); } },
  connect:   { n:2, play:(c,o,t,k)=>{ sndTone(c,o,t,{f0:520*k,dur:.035,g:.22,type:'triangle'}); sndTone(c,o,t+.045,{f0:780*k,dur:.055,g:.2,type:'triangle'}); } },
  delete:    { n:1, play:(c,o,t)=>{ sndNoise(c,o,t,{dur:.16,g:.2,type:'bandpass',f0:1400,f1:340,q:1.4}); sndTone(c,o,t,{f0:260,f1:108,dur:.16,g:.24}); } },
  tick:      { n:1, play:(c,o,t)=>{ sndTone(c,o,t,{f0:1500,f1:1100,dur:.03,g:.24,type:'triangle'}); sndTone(c,o,t,{f0:2400,dur:.012,g:.09}); } },
  untick:    { n:1, play:(c,o,t)=>{ sndTone(c,o,t,{f0:640,f1:520,dur:.04,g:.19}); } },
  task:      { n:1, play:(c,o,t)=>{ sndTone(c,o,t,{f0:640,f1:520,dur:.04,g:.19}); } },          // no Milanote, tarefa nova e desmarcar usam o mesmo som
  popup:     { n:1, play:(c,o,t)=>{ sndTone(c,o,t,{f0:480,f1:650,dur:.05,g:.15}); } },
  roll:      { n:4, play:(c,o,t,k)=>{ sndTone(c,o,t,{f0:1250*k,dur:.018,g:.07}); } },
  roll2:     { n:2, play:(c,o,t,k)=>{ sndTone(c,o,t,{f0:1250*k,dur:.018,g:.07}); sndTone(c,o,t+.035,{f0:1500*k,dur:.018,g:.07}); } },
  switchOn:  { n:1, play:(c,o,t)=>{ sndTone(c,o,t,{f0:520,dur:.04,g:.2}); sndTone(c,o,t+.05,{f0:780,dur:.05,g:.2}); } },
  switchOff: { n:1, play:(c,o,t)=>{ sndTone(c,o,t,{f0:780,dur:.04,g:.2}); sndTone(c,o,t+.05,{f0:520,dur:.05,g:.2}); } },
};
/* Sorteia uma variação diferente da anterior (mesma regra do pickVariationIndex do Milanote). */
function sndPick(n, prev){ if(n<=1) return 0; if(prev===undefined || prev<0 || prev>=n) return Math.floor(Math.random()*n); const o=Math.floor(Math.random()*(n-1)); return o>=prev ? o+1 : o; }
/* Toca um som. No mesmo instante o mesmo som toca uma vez só (soltar 20 cartões = um som). Antes do primeiro
   clique/tecla do usuário fica mudo (o navegador só libera áudio depois de um gesto). */
function snd(id){
  const def=id && SND_DEFS[id]; if(!def || sndBatch.has(id)) return; sndBatch.add(id); if(sndBatch.size===1) setTimeout(()=>sndBatch.clear(), 0);
  if(!sndPref || !sndUnlocked) return;
  const log=window.__sndLog||(window.__sndLog=[]); log.push(id); if(log.length>300) log.splice(0, 100);   // usado pelos testes
  try{ if(!sndCtx){ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; sndCtx=new AC(); sndOut=sndCtx.createGain(); sndOut.gain.value=SND.VOL; sndOut.connect(sndCtx.destination); }
    if(sndCtx.state==='suspended') sndCtx.resume();
    const v=sndPick(def.n, sndLast[id]); sndLast[id]=v; def.play(sndCtx, sndOut, sndCtx.currentTime+0.002, SND.VAR[v]||1);
  }catch(err){ /* sem áudio neste ambiente: segue mudo */ }
}
function sndTap(fn, pick){ return function(){ const r=fn.apply(this, arguments); snd(typeof pick==='function' ? pick(r) : pick); return r; }; }

['pointerdown','keydown'].forEach(evn=>window.addEventListener(evn, ()=>{ sndUnlocked=true; }, true));

/* Criar no lugar, colar, duplicar = soltar. Lixeira = apagar. Mover para dentro de um quadro = soltar em quadro. */
addEl=sndTap(addEl,'drop'); duplicate=sndTap(duplicate,'drop'); pasteClip=sndTap(pasteClip,'drop'); pasteClipAt=sndTap(pasteClipAt,'drop'); pasteIntoColumn=sndTap(pasteIntoColumn,'drop'); putInboxTop=sndTap(putInboxTop,'drop');
trashEl=sndTap(trashEl,'delete'); mtbPlace=sndTap(mtbPlace, n=>n>0 ? 'boardDrop' : null); showCmenu=sndTap(showCmenu,'popup');

/* Arrastar: som ao começar a mover e, ao soltar, conforme o destino. O pointerup de captura na janela roda antes do
   finishPointer do app, então drag/dropT/lineDrag ainda estão como o app deixou. */
window.addEventListener('pointermove', ()=>{
  if(drag && drag.moved && !drag.snd){ drag.snd=true; snd('pickup'); }
  if(lineDrag && lineDrag.end!=='ctrl' && !lineDrag.snd){ lineDrag.snd=true; snd('pickup'); }
}, true);
window.addEventListener('pointerup', ()=>{
  if(lineDrag && lineDrag.end!=='ctrl' && lineDrag.snd){ const ld=lineDrag; setTimeout(()=>{ const e=S.els[ld.id]; if(!e || !isLine(e)) return; const pt=e.content[ld.end]; snd(pt && pt.el ? 'connect' : 'drop'); }, 0); return; }
  if(!drag || !drag.moved) return; const k=dropT ? dropT.kind : 'none';
  if(drag.kind==='tool'){ if(k!=='none' && k!=='trash') snd('drop'); return; }
  if(drag.kind==='task'){ if(k==='tasklist') snd('drop'); return; }
  if(drag.kind==='line'){ snd('drop'); return; }                         // linha inteira movida
  if(k==='none' || k==='trash' || k==='board') return;                 // lixeira e quadro tocam pelo trashEl / mtbPlace
  snd(k==='attach' ? 'connect' : 'drop');
}, true);

/* Tarefas: marcar/desmarcar, tarefa nova, apagar tarefa. Captura: o estado ainda é o de antes do clique. */
document.addEventListener('click', ev=>{
  const cb=ev.target.closest?.('.task .cb'); if(cb){ const t=S.els[cb.closest('.task').dataset.tid]; if(t) snd(t.content.done ? 'untick' : 'tick'); return; }
  if(ev.target.closest?.('.task .rm')){ snd('delete'); return; }
  if(ev.target.closest?.('.el.tasks .add')) snd('task');
}, true);
document.addEventListener('keydown', ev=>{ const tx=ev.target.closest?.('.task .tx'); if(!tx || ev.isComposing) return; if(ev.key==='Enter') snd('task'); else if(ev.key==='Backspace' && !tx.textContent) snd('delete'); }, true);

/* Popups da barra e calendário: qualquer .pop que aparece no body. */
new MutationObserver(list=>{ for(const m of list) for(const n of m.addedNodes) if(n.nodeType===1 && n.classList.contains('pop')){ snd('popup'); return; } }).observe(document.body, {childList:true});

/* Passar o mouse nas ferramentas de criar (a de cor tem o toque duplo). A barra é redesenhada o tempo todo, então
   lembra a ferramenta para não repetir o som com o mouse parado. */
let sndRollKey=null;
$('#tools').addEventListener('mouseover', ev=>{ const t=ev.target.closest('.tool.draggable'); const k=t ? t.dataset.tool : null; if(k===sndRollKey) return; sndRollKey=k; if(k && !drag) snd(k==='swatch' ? 'roll2' : 'roll'); });
$('#tools').addEventListener('mouseleave', ()=>{ sndRollKey=null; });

/* Liga/desliga pelo menu do fundo do quadro. */
cmenu.addEventListener('click', ev=>{ const b=ev.target.closest('button[data-a=sounds]'); if(!b) return; ev.stopImmediatePropagation(); cmenu.style.display='none'; const on=!sndOn(); if(!on) snd('switchOff'); sndSetOn(on); }, true);

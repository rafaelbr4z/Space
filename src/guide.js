/* ---- First steps: a lista de primeiros passos (pedido do Braz, 30/11) ----
   Segue a ordem do tutorial do Milanote (arrastar um quadro, dar nome, abrir, pôr conteúdo), mas sem travar a tela:
   é um painel pequeno no canto, cada passo se marca sozinho quando a pessoa faz a ação de verdade, e dá para fechar.
   Abre depois das boas-vindas e volta pela janela de atalhos (?). O estado fica em S.meta.firstSteps. */
const FST={ STEPS:[
  {k:'board', t:'Drag out a board', d:'Drag Board from the bar on the left onto the canvas, or just click it.'},
  {k:'name',  t:'Give it a name', d:'Type a name and press Enter.'},
  {k:'open',  t:'Double-click the board to open it', d:'Every board is a canvas of its own.'},
  {k:'add',   t:'Add a note, an image or a link', d:'You are inside the board now; the top bar shows where you are. Double-click the canvas for a note, or drop in an image.'},
  {k:'keys',  t:'See every shortcut', d:'Click ? at the top right, or press /.'},
], ADD:['note','image','link','tasks','column','file','swatch','comment','doc','map'] };
const fstSave0=save;
function fstG(){ const g=S.meta.firstSteps; return g && !g.closed ? g : null; }
function fstStart(){ S.meta.firstSteps={t0:Date.now(), done:{}, board:null}; fstSave0(); fstPaint(); }
function fstClose(){ const g=S.meta.firstSteps; if(g){ g.closed=1; fstSave0(); } fstPaint(); }
function fstCur(g){ return FST.STEPS.find(s=>!g.done[s.k]) || null; }
function fstMark(k){ const g=fstG(); if(!g || g.done[k]) return; g.done[k]=1; fstSave0(); fstPaint(); }
/* olha o estado e marca o que já foi feito; roda depois de cada gravação e de cada troca de quadro */
function fstCheck(){ const g=fstG(); if(!g) return; let ch=false; const mark=k=>{ if(!g.done[k]){ g.done[k]=1; ch=true; } };
  let b=g.board && S.els[g.board]; if(!alive(b)){ b=Object.values(S.els).filter(e=>e.type==='board' && alive(e) && e.created>=g.t0).sort((x,y)=>x.created-y.created)[0]||null; const id=b?b.id:null; if(g.board!==id){ g.board=id; ch=true; } }
  if(b){ mark('board'); if((b.content.title||'').trim()) mark('name'); if(S.cur===b.id) mark('open');
    if(g.done.open && Object.values(S.els).some(e=>e.parentId===b.id && alive(e) && e.created>=g.t0 && FST.ADD.includes(e.type))) mark('add'); }
  if(ch){ fstSave0(); fstPaint(); } }
/* o anel azul que mostra onde é o passo atual */
function fstHint(){ document.querySelectorAll('.fst-hint').forEach(n=>n.classList.remove('fst-hint')); const g=fstG(); const s=g&&fstCur(g); if(!s) return;
  const n = s.k==='board' ? document.querySelector('#tools [data-tool="board"]') : (s.k==='name'||s.k==='open') ? (g.board && S.cur!==g.board ? document.querySelector(`#world .el[data-id="${g.board}"]`) : null) : s.k==='keys' ? $('#help') : null;
  if(n) n.classList.add('fst-hint'); }
function fstPaint(){ let p=$('#fsteps'); const g=fstG(); if(!g){ if(p) p.remove(); fstHint(); return; }
  if(!p){ p=document.createElement('aside'); p.id='fsteps'; p.setAttribute('aria-label','First steps'); $('#app').appendChild(p);
    p.addEventListener('pointerdown', ev=>ev.stopPropagation()); p.addEventListener('click', ev=>{ if(ev.target.closest('.fsx,.fsdone')) fstClose(); }); }
  const cur=fstCur(g), n=FST.STEPS.filter(s=>g.done[s.k]).length;
  p.classList.toggle('alldone', !cur);
  p.innerHTML = cur
    ? `<header><b>First steps</b><span class="fsn">${n} of ${FST.STEPS.length}</span><button class="fsx" title="Hide first steps" aria-label="Hide first steps">${ICONS.x}</button></header>
       <ol>${FST.STEPS.map(s=>`<li class="${g.done[s.k]?'done':s===cur?'cur':''}"><i>${g.done[s.k]?ICONS.check:''}</i><span><b>${s.t}</b>${s===cur?`<em>${s.d}</em>`:''}</span></li>`).join('')}</ol>`
    : `<header><b>That is the basics</b><button class="fsx" title="Hide first steps" aria-label="Hide first steps">${ICONS.x}</button></header>
       <p>Everything else is one click away: shortcuts under ? at the top right, backup under your profile.</p><button class="btn pri fsdone">Done</button>`;
  fstHint(); }
/* ganchos: gravar, trocar de quadro, redesenhar (os nós são trocados) e abrir os atalhos */
save=(f=>function(){ const r=f.apply(this,arguments); fstCheck(); return r; })(save);
openBoard=(f=>function(){ const r=f.apply(this,arguments); fstCheck(); fstHint(); return r; })(openBoard);
render=(f=>function(){ const r=f.apply(this,arguments); if(fstG()) fstHint(); return r; })(render);
renderTools=(f=>function(){ const r=f.apply(this,arguments); if(fstG()) fstHint(); return r; })(renderTools);
showHelp=(f=>function(){ const r=f.apply(this,arguments); fstMark('keys');
  /* o botão fica na linha de cima da janela (a da versão), à vista sem rolar; sem essa linha, vai para o rodapé */
  if(typeof updHelpRow==='function') updHelpRow(); const box=$('#modal-box'), hv=box.querySelector('.hver'), row=hv||box.querySelector('.row');
  if(row && !box.querySelector('#hfst')){ const b=document.createElement('button'); b.className='btn'; b.id='hfst'; b.textContent='Show first steps'; if(hv){ let g=hv.querySelector('.hvb'); if(!g){ g=document.createElement('div'); g.className='hvb'; hv.appendChild(g); const u=hv.querySelector('#hupd'); if(u) g.appendChild(u); } g.prepend(b); } else row.prepend(b); b.onclick=()=>{ closeModal(); fstStart(); }; }
  return r; })(showHelp);
$('#help').onclick=()=>showHelp();
setTimeout(()=>{ if(fstG()){ fstCheck(); fstPaint(); } }, 600);
window.__spaceFst={ start:fstStart, close:fstClose, state:()=>S.meta.firstSteps, check:fstCheck };

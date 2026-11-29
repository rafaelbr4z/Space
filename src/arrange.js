/* ---- Enquadrar (F / D) e barra flutuante de organizar — pedidos do Braz, inspirados no Spaces do Magnific ----
   F: zoom no que está selecionado (sem seleção, no quadro inteiro). D: mostra o quadro inteiro. Os dois animam.
   Com 2+ cartões do canvas selecionados aparece uma barrinha em cima da seleção: Row, Column, Grid, Tidy, Connect. */
const ARR = { GAP:40, PAD:70, MAXZ:1.5, MS:280 };
let arrAnim=0;

/* Área do stage que não está coberta pela barra lateral, pelo cabeçalho e pela gaveta do Unsorted (em px de tela). */
function arrVisible(){ const r=stage.getBoundingClientRect(); const tb=$('#tools')?.getBoundingClientRect(), hd=$('#hdr')?.getBoundingClientRect(); const ib=S.inboxOpen ? $('#inbox')?.getBoundingClientRect() : null;
  return { l:tb?Math.max(r.left,tb.right):r.left, t:hd&&hd.bottom>r.top?hd.bottom:r.top, r:ib&&ib.left>r.left?ib.left:r.right, b:r.bottom }; }
/* Caixa (em coordenadas do quadro) de uma lista de cartões; cartões dentro de coluna usam a posição desenhada. */
function arrBox(list){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; const add=(x,y,w,h)=>{ x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x+w); y1=Math.max(y1,y+h); };
  list.forEach(e=>{ if(isLine(e) || e.section==='canvas'){ const r=elRect(e); add(r.x,r.y,r.w,r.h); return; } const n=document.querySelector(`#world .el[data-id="${e.id}"]`); if(!n) return; const q=n.getBoundingClientRect(); const a=toWorld(q.left,q.top), b=toWorld(q.right,q.bottom); add(a.x,a.y,b.x-a.x,b.y-a.y); });
  return x1<x0 ? null : {x0,y0,x1,y1}; }
function viewAnimTo(to, ms=ARR.MS){ const v=view(), from={x:v.x,y:v.y,z:v.z}; const id=++arrAnim, t0=performance.now(); const ease=t=>1-Math.pow(1-t,3);
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step=now=>{ if(id!==arrAnim) return; const t=still?1:Math.min(1,(now-t0)/ms), k=ease(t); v.x=from.x+(to.x-from.x)*k; v.y=from.y+(to.y-from.y)*k; v.z=from.z+(to.z-from.z)*k; applyView(); if(t<1) requestAnimationFrame(step); else save(); };
  requestAnimationFrame(step); }
function frameBox(b){ if(!b) return; const vis=arrVisible(), r=stage.getBoundingClientRect(); const w=Math.max(1,b.x1-b.x0), h=Math.max(1,b.y1-b.y0);
  const z=clamp(Math.min((vis.r-vis.l-ARR.PAD*2)/w, (vis.b-vis.t-ARR.PAD*2)/h), .1, ARR.MAXZ);
  viewAnimTo({ z:z/S.ui, x:(vis.l+vis.r)/2-r.left-(b.x0+w/2)*z, y:(vis.t+vis.b)/2-r.top-(b.y0+h/2)*z }); }
function frameAll(){ const kids=canvasKids(S.cur); if(!kids.length){ viewAnimTo({x:80,y:60,z:1}); return; } frameBox(arrBox(kids)); }
function frameSel(){ const els=selEls().filter(e=>e.section!=='inbox'); const b=els.length ? arrBox(els) : null; if(b) frameBox(b); else frameAll(); }
window.addEventListener('wheel', ()=>{ arrAnim++; }, {capture:true, passive:true});      // o usuário assumiu o zoom: para a animação
window.addEventListener('pointerdown', ()=>{ arrAnim++; }, true);

/* ---- Organizar ---- */
function arrEls(){ return selEls().filter(e=>e.section==='canvas' && e.parentId===S.cur && !isLine(e) && !e.locked); }
/* Agrupa em linhas como a pessoa lê: quem divide pelo menos um quarto da altura com o primeiro da linha está na mesma linha. */
function arrRows(rs){ const s=rs.slice().sort((a,b)=>(a.r.y-b.r.y)||(a.r.x-b.r.x)); const rows=[]; const over=(a,b)=>(Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))/Math.min(a.h,b.h);
  s.forEach(o=>{ const row=rows[rows.length-1]; if(row && over(row[0].r,o.r)>=0.25) row.push(o); else rows.push([o]); }); rows.forEach(row=>row.sort((a,b)=>a.r.x-b.r.x)); return rows; }
function arrLayout(mode, rs){ const G=ARR.GAP; const up=v=>Math.ceil(v/GRID-1e-9)*GRID;   // na grade, arredondando para cima: o espaço nunca fica menor que 40
  const x0=snap(Math.min(...rs.map(o=>o.r.x))), y0=snap(Math.min(...rs.map(o=>o.r.y))); const out=[];
  if(mode==='row'){ let at=x0; rs.slice().sort((a,b)=>(a.r.x-b.r.x)||(a.r.y-b.r.y)).forEach(o=>{ out.push([o.e,at,y0]); at=up(at+o.r.w+G); }); }
  else if(mode==='column'){ let at=y0; rs.slice().sort((a,b)=>(a.r.y-b.r.y)||(a.r.x-b.r.x)).forEach(o=>{ out.push([o.e,x0,at]); at=up(at+o.r.h+G); }); }
  else if(mode==='grid'){ const flat=arrRows(rs).flat(); const cols=Math.ceil(Math.sqrt(flat.length)); const cw=[], rh=[]; flat.forEach((o,i)=>{ const c=i%cols, r=Math.floor(i/cols); cw[c]=Math.max(cw[c]||0,o.r.w); rh[r]=Math.max(rh[r]||0,o.r.h); });
    flat.forEach((o,i)=>{ const c=i%cols, r=Math.floor(i/cols); const x=cw.slice(0,c).reduce((m,w)=>up(m+w+G),x0), y=rh.slice(0,r).reduce((m,h)=>up(m+h+G),y0); out.push([o.e,x,y]); }); }
  else { let y=y0; arrRows(rs).forEach(row=>{ let x=x0; row.forEach(o=>{ out.push([o.e,x,y]); x=up(x+o.r.w+G); }); y=up(y+Math.max(...row.map(o=>o.r.h))+G); }); }      // tidy: mantém as linhas que já existem, alinha e iguala os espaços
  return out; }
function arrange(mode){ const els=arrEls(); if(els.length<2) return false; const rs=els.map(e=>({e, r:elRect(e)})); const moves=arrLayout(mode, rs);
  const before={}; els.forEach(e=>{ const n=nodesFor(e.id)[0]; if(n) before[e.id]=n.getBoundingClientRect(); });
  commit(); moves.forEach(([e,x,y])=>{ e.x=snap(x); e.y=snap(y); touch(e.id); }); render(); save();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){ const z=(view().z*S.ui)||1; els.forEach(e=>{ const n=nodesFor(e.id)[0], b=before[e.id]; if(!n || !b) return; const a=n.getBoundingClientRect(); const dx=(b.left-a.left)/z, dy=(b.top-a.top)/z; if(!dx && !dy) return;
    n.style.transition='none'; n.style.transform=`translate(${dx}px,${dy}px)`; n.getBoundingClientRect(); n.style.transition='transform .28s cubic-bezier(.22,1,.36,1)'; n.style.transform=''; setTimeout(()=>{ n.style.transition=''; }, 320); }); }
  return true; }

/* ---- Barra flutuante em cima da seleção ---- */
const selBar=document.createElement('div'); selBar.id='selbar'; selBar.hidden=true; document.body.appendChild(selBar);
selBar.innerHTML=[['row','Row','alHS','Side by side, aligned at the top'],['column','Column','alVS','Stacked, aligned at the left'],['grid','Grid','board','In a grid'],['tidy','Tidy','tidy','Keep the layout, fix alignment and spacing']].map(([a,l,i,t])=>`<button data-arr="${a}" title="${t}">${ICONS[i]||''}<span>${l}</span></button>`).join('')+`<i class="sbs"></i><button data-arr="connect" title="Connect with lines (⌘K)">${ICONS.connect||''}<span>Connect</span></button>`;
selBar.addEventListener('pointerdown', ev=>ev.stopPropagation());
selBar.addEventListener('click', ev=>{ const b=ev.target.closest('button[data-arr]'); if(!b) return; const a=b.dataset.arr; if(a==='connect') connectSelected(); else arrange(a); selBarUpdate(); });
function selBarUpdate(){ const els=(S.editing || S.draw || S.present || (drag && drag.moved)) ? [] : arrEls(); if(els.length<2){ selBar.hidden=true; return; }
  selBar.hidden=false; const b=bboxOf(els), r=stage.getBoundingClientRect(), v=view(), z=v.z*S.ui, vis=arrVisible(); const w=selBar.offsetWidth, h=selBar.offsetHeight;
  const cx=r.left+v.x+(b.x0+b.x1)/2*z, top=r.top+v.y+b.y0*z, bottom=r.top+v.y+b.y1*z;
  let y=top-h-14; if(y<vis.t+8) y=Math.min(bottom+14, vis.b-h-8); if(y<vis.t+8) y=vis.t+8;
  selBar.style.left=Math.round(clamp(cx-w/2, vis.l+8, Math.max(vis.l+8, vis.r-w-8)))+'px'; selBar.style.top=Math.round(y)+'px'; }
/* A barra acompanha a seleção, o zoom e o arrasto. */
renderTools=(f=>function(){ const r=f.apply(this,arguments); selBarUpdate(); return r; })(renderTools);
applyView=(f=>function(){ const r=f.apply(this,arguments); selBarUpdate(); return r; })(applyView);
window.addEventListener('pointermove', ()=>{ if(drag && drag.moved && !selBar.hidden) selBar.hidden=true; }, true);
window.addEventListener('resize', selBarUpdate);

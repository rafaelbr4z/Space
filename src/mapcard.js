/* ---- cartão de local: mapa estático (ladrilhos) + nome + endereço, no lugar do embed do Google (pedido do Braz em 29/11) ----
   O lugar é procurado uma vez no Nominatim (OpenStreetMap) e guardado em content.geo; o mapa são imagens, sem iframe.
   Ladrilhos: CARTO Voyager; se não carregar, cai para o OpenStreetMap padrão. Sem rede (ou no preview), fica o cartão sem mapa. */
const MAPC={Z:15, pending:new Set(), failed:new Set(), tiles:['https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png','https://tile.openstreetmap.org/{z}/{x}/{y}.png']};
const MAP_PIN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.800 7 12 7 12z" fill="currentColor"/><circle cx="12" cy="10" r="2.6" fill="#fff"/></svg>';
function mapTileUrl(i,x,y){ return MAPC.tiles[i].replace('{z}',MAPC.Z).replace('{x}',x).replace('{y}',y); }
function mapCoords(q){ const m=String(q||'').trim().match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/); return m&&Math.abs(+m[1])<=85&&Math.abs(+m[2])<=180?{lat:+m[1],lon:+m[2],addr:''}:null; }
function mapGeo(e){ const q=e.content.query||''; const g=e.content.geo; return g&&g.q===q?g:mapCoords(q); }
function mapTiles(lat,lon){ const n=2**MAPC.Z; const x=(lon+180)/360*n; const r=lat*Math.PI/180; const y=(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n; const tx=Math.floor(x), ty=Math.floor(y); let h='';
  for(let j=-1;j<=1;j++) for(let i=-2;i<=2;i++){ const X=((tx+i)%n+n)%n, Y=ty+j; if(Y<0||Y>=n) continue; h+=`<img alt="" draggable="false" data-x="${X}" data-y="${Y}" src="${mapTileUrl(0,X,Y)}" style="left:calc(50% + ${Math.round((i-(x-tx))*256)}px);top:calc(50% + ${Math.round((j-(y-ty))*256)}px)">`; } return h; }
function mapTop(e){ const q=e.content.query||''; if(!q) return `<div class="mph">${ICONS.map}</div>`; const g=mapGeo(e);
  if(g) return `<div class="mview"><div class="mtiles">${mapTiles(g.lat,g.lon)}</div><span class="mpin">${MAP_PIN}</span><span class="matt">© OpenStreetMap</span></div>`;
  return `<div class="mview ${MAPC.failed.has(e.id+'|'+q)?'off':'load'}"><span class="mpin">${MAP_PIN}</span></div>`; }
function mapSub(e){ const g=mapGeo(e); return g&&g.addr?`<div class="ma">${esc(g.addr)}</div>`:''; }
function mapEnsure(e){ const q=e.content.query||''; const key=e.id+'|'+q; if(!q||mapGeo(e)||MAPC.pending.has(key)||MAPC.failed.has(key)) return; MAPC.pending.add(key);
  fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q='+encodeURIComponent(q),{headers:{Accept:'application/json'}}).then(r=>{ if(!r.ok) throw 0; return r.json(); }).then(a=>{ const g=a&&a[0]; if(!g||!isFinite(+g.lat)) throw 0; const el=S.els[e.id]; if(!el||(el.content.query||'')!==q) return; el.content.geo={q,lat:+g.lat,lon:+g.lon,addr:String(g.display_name||'').split(', ').slice(1,4).join(', ')}; save(); })
  .catch(()=>{ MAPC.failed.add(key); }).finally(()=>{ MAPC.pending.delete(key); if(S.els[e.id] && S.editing!==e.id) refreshEl(e.id); }); }
document.addEventListener('error',ev=>{ const t=ev.target; if(t&&t.tagName==='IMG'&&t.parentNode&&t.parentNode.classList&&t.parentNode.classList.contains('mtiles')){ if(!t.dataset.fb){ t.dataset.fb='1'; t.src=mapTileUrl(1,t.dataset.x,t.dataset.y); } else t.style.visibility='hidden'; } },true);
window.__spaceMap={MAPC};

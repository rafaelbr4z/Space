/* ============ prévia de link de qualquer site (paridade Milanote: linkActions.setLinkElementUrl) ============
   Milanote: o servidor deles abre a página e devolve título, descrição, imagem e favicon. A descrição vira a legenda
   (mostrada, menos em vídeo). Link direto de imagem vira cartão de imagem. Enquanto busca, o cartão mostra um spinner.
   Space: o app de desktop faz isso sozinho com o plugin HTTP do Tauri (window.__TAURI__.http.fetch, sem CORS).
   Imagem e favicon são baixados para o IndexedDB: a prévia continua aparecendo offline.
   No preview do claude.ai não há rede para outros sites: o cartão fica só com o domínio (como antes).
   Testes: window.__LPV_FETCH substitui o fetch do Tauri (test/linkpv.mjs). */
var LPV = { busy:new Set(), queue:[], running:0, MAX:3, done:0 };
const LPV_IMG_RE = /^https?:\/\/[^?#]+\.(png|jpe?g|gif|webp|avif)([?#].*)?$/i;
const LPV_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
// muitos sites (X, Instagram, Facebook, Threads) só mandam as tags de prévia para robôs de prévia
const LPV_BOT_UA = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';
const LPV_IMG_MAX_W = 1400;     // prévia de link: 676px no Milanote (LINK_PREVIEW_SIZE) × 2 para tela retina
const LPV_RETRY_MS = 3*24*3600e3; // falhou? tenta de novo depois de 3 dias

function lpvFetcher(){ return window.__TAURI__?.http?.fetch || window.__LPV_FETCH || null; }
function lpvCan(){ return !IS_HOSTED && !!lpvFetcher(); }

// GET com limite de tempo e de tamanho; para de ler quando stopAt(textoAtéAgora) for verdadeiro (ex.: achou </head>)
async function lpvGet(url, o={}){
  const f=lpvFetcher(); if(!f) throw new Error('no fetch');
  const ctl=new AbortController(); const timer=setTimeout(()=>ctl.abort(), o.timeout||12000);
  try{
    const r=await f(url,{ method:'GET', signal:ctl.signal, maxRedirections:8, connectTimeout:8000,
      headers:{ 'User-Agent':o.ua||LPV_UA, 'Accept':o.accept||'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language':'en-US,en;q=0.9,pt-BR;q=0.8', 'Origin':'' } });
    const type=(r.headers.get('content-type')||'').toLowerCase(); const max=o.maxBytes||1.5e6; const parts=[]; let n=0;
    if(r.body && r.body.getReader){ const rd=r.body.getReader(); const dec=o.stopAt?new TextDecoder('latin1'):null; let peek='';
      while(true){ const {done,value}=await rd.read(); if(done) break; parts.push(value); n+=value.byteLength;
        if(dec){ peek+=dec.decode(value,{stream:true}); if(o.stopAt(peek)){ rd.cancel().catch(()=>{}); break; } }
        if(n>=max){ rd.cancel().catch(()=>{}); break; } } }
    else { const b=new Uint8Array(await r.arrayBuffer()); parts.push(b.slice(0,max)); n=Math.min(b.byteLength,max); }
    const bytes=new Uint8Array(n); let off=0; for(const p of parts){ const k=Math.min(p.byteLength,n-off); bytes.set(p.subarray(0,k),off); off+=k; if(off>=n) break; }
    return { ok:r.ok, status:r.status, url:r.url||url, type, bytes };
  } finally { clearTimeout(timer); }
}

function lpvDecode(bytes, type){
  let cs=(type.match(/charset=([\w-]+)/i)||[])[1];
  if(!cs){ const head=new TextDecoder('latin1').decode(bytes.subarray(0,4096)); cs=(head.match(/<meta[^>]+charset=["']?([\w-]+)/i)||[])[1]; }
  try{ return new TextDecoder(cs||'utf-8').decode(bytes); }catch{ return new TextDecoder('utf-8').decode(bytes); }
}
const lpvClean=(s,max)=>{ if(!s) return null; s=String(s).replace(/\s+/g,' ').trim(); if(!s) return null; return s.length>max? s.slice(0,max-1).trimEnd()+'…' : s; };

// lê título, descrição, imagem, favicon e site das tags da página (Open Graph, Twitter, <title>, <link rel=icon>)
/* Site sem imagem de compartilhamento (og:image): usa a primeira imagem de conteúdo da página (pedido do Braz: todo
   link tem que ter prévia). Pula ícones, logos, avatares, pixels de rastreio, SVGs e imagens de menu/rodapé. */
function lpvFirstImage(doc, abs){
  const bad=/sprite|icon|logo|avatar|emoji|pixel|track|spacer|badge|blank|loading|placeholder|1x1|gravatar/i;
  const srcOf=im=>{ const ss=im.getAttribute('srcset')||im.getAttribute('data-srcset'); if(ss){ const c=ss.split(',').map(x=>x.trim().split(/\s+/)).filter(x=>x[0]).map(x=>({u:x[0], w:parseFloat(x[1])||0})).sort((a,b)=>b.w-a.w)[0]; if(c) return c.u; }
    return im.getAttribute('data-src')||im.getAttribute('data-lazy-src')||im.getAttribute('data-original')||im.getAttribute('src')||''; };
  for(const sc of [doc.querySelector('main'), doc.querySelector('article'), doc.body].filter(Boolean)){
    for(const im of sc.querySelectorAll('img')){ const w=+im.getAttribute('width')||0, h=+im.getAttribute('height')||0; if((w && w<100) || (h && h<100)) continue;
      const src=srcOf(im); if(!src || /^data:/i.test(src) || /\.svg(\?|$)/i.test(src)) continue; if(bad.test(src+' '+(im.getAttribute('class')||'')+' '+(im.id||'')+' '+(im.getAttribute('alt')||''))) continue; if(im.closest('nav, footer')) continue;
      const u=abs(src); if(u) return u; } }
  return abs(doc.querySelector('video[poster]')?.getAttribute('poster'));
}
function lpvParse(html, pageUrl){
  const doc=new DOMParser().parseFromString(html,'text/html');
  let base=pageUrl; try{ const b=doc.querySelector('base[href]')?.getAttribute('href'); if(b) base=new URL(b,pageUrl).href; }catch{}
  const abs=u=>{ if(!u) return null; u=u.trim(); if(/^data:/i.test(u)) return u; try{ const x=new URL(u,base); return /^https?:$/.test(x.protocol)?x.href:null; }catch{ return null; } };
  const meta=(...keys)=>{ for(const k of keys){ const el=doc.querySelector(`meta[property="${k}" i],meta[name="${k}" i],meta[itemprop="${k}" i]`); const v=el?.getAttribute('content'); if(v&&v.trim()) return v.trim(); } return null; };
  const title=lpvClean(meta('og:title','twitter:title')||doc.querySelector('title')?.textContent, 300);
  const description=lpvClean(meta('og:description','twitter:description','description'), 600);
  const image=abs(meta('og:image:secure_url','og:image','og:image:url','twitter:image','twitter:image:src','image')||doc.querySelector('link[rel="image_src" i]')?.getAttribute('href')) || lpvFirstImage(doc, abs);
  const site=lpvClean(meta('og:site_name','application-name'), 80);
  const type=(meta('og:type')||'').toLowerCase(); const video=!!(meta('og:video','og:video:url','og:video:secure_url','twitter:player')) || type.startsWith('video');
  // favicon: o maior ícone declarado (apple-touch-icon costuma ter 180px), senão /favicon.ico
  const icons=[...doc.querySelectorAll('link[rel~="icon" i],link[rel="apple-touch-icon" i],link[rel="apple-touch-icon-precomposed" i]')].map(l=>{ const sz=(l.getAttribute('sizes')||'').match(/(\d+)/); const apple=/apple/i.test(l.getAttribute('rel')); return {href:abs(l.getAttribute('href')), s: sz?+sz[1]:(apple?180:/\.svg(\?|$)/i.test(l.getAttribute('href')||'')?120:32)}; }).filter(x=>x.href && x.s<=512).sort((a,b)=>b.s-a.s);
  let favicon=icons[0]?.href||null; if(!favicon){ try{ favicon=new URL('/favicon.ico',base).href; }catch{} }
  const og=!!doc.querySelector('meta[property^="og:" i],meta[name^="twitter:" i]');
  return { title, description, image, favicon, site, video, og };
}

async function lpvOembed(url){ const p=parseUrl(url); let oe=null;
  if(p.provider==='YouTube') oe=`https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
  else if(p.provider==='Vimeo') oe=`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}`;
  if(!oe) return null;
  try{ const r=await lpvGet(oe,{accept:'application/json',timeout:8000}); if(!r.ok) return null; const j=JSON.parse(new TextDecoder().decode(r.bytes));
    return { title:lpvClean(j.title,300), description:null, image:j.thumbnail_url||null, favicon:null, site:p.provider, video:true, author:j.author_name||null }; }catch{ return null; } }

// resposta com tags de prévia e imagem vale mais que só um <title>
const lpvScore=d=>(d.og?4:0)+(d.image?2:0)+(d.title?1:0)+(d.description?1:0);
// baixa a página e devolve os dados da prévia (ou null)
async function lpvResolve(url){
  const ov=await lpvOembed(url); if(ov) return ov;
  const stopAt=t=>/<\/head\s*>/i.test(t);
  let data=null, finalUrl=url;
  for(const ua of [LPV_UA, LPV_BOT_UA]){
    try{ const r=await lpvGet(url,{ua, stopAt, maxBytes:2e6}); finalUrl=r.url||url;
      if(/^image\//.test(r.type)) return { directImage:true };
      if(r.ok && /html|xml|^$/.test(r.type)){ const d=lpvParse(lpvDecode(r.bytes,r.type), finalUrl); if(!data || lpvScore(d)>lpvScore(data)) data=d; if(data.og && data.image) break; }
    }catch(e){ if(e?.name==='AbortError') break; }
  }
  if(data) data.finalUrl=finalUrl;
  return data && (data.title||data.image||data.description) ? data : null;
}

// baixa uma imagem; reduz as grandes para LPV_IMG_MAX_W. Devolve {blob,w,h} ou null
async function lpvImage(url, maxW=LPV_IMG_MAX_W, maxBytes=15e6){
  if(!url) return null;
  try{ let blob;
    if(/^data:/i.test(url)) blob=await (await fetch(url)).blob();
    else { const r=await lpvGet(url,{accept:'image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8',timeout:20000,maxBytes}); if(!r.ok||!r.bytes.byteLength||r.bytes.byteLength>=maxBytes) return null;
      let type=r.type.split(';')[0]; if(!/^image\//.test(type)) type=lpvSniff(r.bytes); if(!type) return null; blob=new Blob([r.bytes],{type}); }
    const d=await readImage(blob); if(!d.w||!d.h) return null;
    if(d.w>maxW && !/svg|gif/.test(blob.type)){ const s=await lpvShrink(blob,maxW,d); if(s) return s; }
    return { blob, w:d.w, h:d.h };
  }catch(e){ return null; }
}
function lpvSniff(b){ const h=[...b.subarray(0,12)]; const str=String.fromCharCode(...h);
  if(h[0]===0xff&&h[1]===0xd8) return 'image/jpeg'; if(str.startsWith('\x89PNG')) return 'image/png'; if(str.startsWith('GIF8')) return 'image/gif';
  if(str.startsWith('RIFF')&&str.slice(8,12)==='WEBP') return 'image/webp'; if(str.slice(4,12)==='ftypavif') return 'image/avif';
  if(/^\s*<(\?xml|svg)/i.test(new TextDecoder().decode(b.subarray(0,200)))) return 'image/svg+xml'; return null; }
function lpvShrink(blob, maxW, d){ return new Promise(res=>{ const u=URL.createObjectURL(blob); const im=new Image(); im.onload=()=>{ const w=maxW, h=Math.round(d.h*maxW/d.w); const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const x=cv.getContext('2d');
  if(!/png|webp|avif/.test(blob.type)){ x.fillStyle='#fff'; x.fillRect(0,0,w,h); } x.imageSmoothingQuality='high'; x.drawImage(im,0,0,w,h); URL.revokeObjectURL(u);
  const keepAlpha=/png|webp|avif/.test(blob.type); cv.toBlob(b=>res(b?{blob:b,w,h}:null), keepAlpha?'image/png':'image/jpeg', 0.88); }; im.onerror=()=>{ URL.revokeObjectURL(u); res(null); }; im.src=u; }); }
async function lpvDataUrl(url){ const im=await lpvImage(url,128,300e3); if(!im) return null; return await new Promise(res=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.onerror=()=>res(null); fr.readAsDataURL(im.blob); }); }

/* ---- fila: até 3 prévias ao mesmo tempo ---- */
function lpvEnqueue(id, force){ if(!lpvCan()) return; const e=S.els[id]; if(e && e.type==='link' && !e.content.url) return; if(LPV.busy.has(id)||LPV.queue.includes(id)) return;
  if(!force && e && e.content.preview?.fetchedAt && !(e.content.preview.failed && Date.now()-e.content.preview.fetchedAt>LPV_RETRY_MS)) return;
  LPV.queue.push(id); LPV.busy.add(id); lpvPaint(id); setTimeout(lpvPump,0); }
function lpvPump(){ while(LPV.running<LPV.MAX && LPV.queue.length){ const id=LPV.queue.shift(); LPV.running++; lpvRun(id).finally(()=>{ LPV.running--; LPV.busy.delete(id); LPV.done++; lpvPaint(id); lpvPump(); }); } }
function lpvPaint(id){ nodesFor(id).forEach(n=>n.classList.toggle('lpv-busy', LPV.busy.has(id))); }

async function lpvRun(id){
  const e0=S.els[id]; if(!e0 || e0.type!=='link' || !e0.content.url){ return; }
  const url=e0.content.url;
  let data=null; try{ data=await lpvResolve(url); }catch{}
  const e=S.els[id]; if(!e || e.type!=='link' || e.content.url!==url) return;   // apagado ou trocado enquanto buscava
  if(data?.directImage){ linkToImage(e,url); return; }
  const c=e.content; const pv=Object.assign(basePreview(url), c.preview?{image:c.preview.image, title:c.preview.title}:{}, { fetchedAt:Date.now(), failed:!data });
  if(data){
    pv.title=data.title||pv.title||null; pv.description=data.description||null; pv.site=data.site||null; pv.author=data.author||null; pv.video=!!data.video;
    if(data.image) pv.image=data.image;
    const [img, fav]=await Promise.all([ data.image?lpvImage(data.image):null, data.favicon?lpvDataUrl(data.favicon):null ]);
    if(img){ const bid='lpv-'+uid(); await putBlob(bid,img.blob); const old=c.pvBlob; c.pvBlob=bid; pv.iw=img.w; pv.ih=img.h; if(old) idb('blobs','readwrite',st=>st.delete(old)).catch(()=>{}); }
    if(fav) pv.favicon=fav;
    // Milanote: a descrição vira legenda, mostrada quando existe e o link não é vídeo; só se a legenda nunca foi mexida
    if(c.caption===undefined || (c.caption==='' && !c.showCaption && !c.capTouched)){ c.caption=pv.description||''; c.showCaption=!!pv.description && !pv.video; }
  }
  c.preview=pv;
  if(!S.els[id]) return; save(); refreshEl(id); if(S.sel.has(id)) paintSel();
}

/* link direto de imagem vira cartão de imagem (Milanote: immediatelyChangeToImageElement) */
function linkToImage(e, url){ e.type='image'; e.content={blobId:null,url,w:0,h:0,caption:''}; delete e.w; render(); save(); lpvLocalizeImage(e.id); }
// imagem colada por URL: o app baixa para o IndexedDB (fica offline e não depende do site)
async function lpvLocalizeImage(id){ if(!lpvCan()) return; const e=S.els[id]; if(!e||e.type!=='image'||!e.content.url||e.content.blobId) return; const url=e.content.url;
  const im=await lpvImage(url, 4096, 40e6); const e2=S.els[id]; if(!im || !e2 || e2.content.url!==url) return;
  const bid=uid(); await putBlob(bid, im.blob); e2.content.blobId=bid; e2.content.srcUrl=url; e2.content.url=null; e2.content.w=im.w; e2.content.h=im.h; save(); refreshEl(id); }

// ao abrir: completa as prévias que faltam (links antigos, colados sem internet, falhas antigas)
function lpvBackfill(){ if(!lpvCan()) return; Object.values(S.els).forEach(e=>{ if(e.trashed) return;
  if(e.type==='link' && e.content.url && /^https?:/i.test(e.content.url)) lpvEnqueue(e.id,false);
  }); mnqStart(); /* imagens por endereço, capas, prévias e arquivos importados: fila de 4 por vez (mnimport.js) */ }

// trocar o endereço apaga a imagem baixada do endereço antigo e busca de novo
function setLink(e, url, title){ if(e.content.url!==url){ e.content.pvBlob=null; } e.content.url=url; e.content.title=title||e.content.title||''; e.content.preview=url?basePreview(url):null; if(url) fetchPreview(e); }
// o núcleo chama fetchPreview(e) em setLink: agora vai para a fila
function fetchPreview(e){ if(e && e.id) lpvEnqueue(e.id, true); }

// legenda editada pelo Braz não é mais sobrescrita pela descrição da página
document.addEventListener('input', ev=>{ const f=ev.target.closest?.('.el.link .cap[data-f="caption"]'); if(!f) return; const e=S.els[f.closest('.el').dataset.id]; if(e) e.content.capTouched=true; }, true);

window.__lpv={ LPV, lpvParse, lpvResolve, lpvEnqueue, lpvBackfill, lpvCan, lpvImage };

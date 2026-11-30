/* ---- Importar do Milanote ----
   Entrada: um arquivo {app:'milanote-dump', root, elements:[…], comments:[…]} tirado da conta do usuário (elementos crus da
   API do Milanote: _id, elementType, location{parentId,section,position}, content). Unidades do Milanote: 1 = 10 px (GRID).
   mnConvert() é pura (não mexe em S). mnImport() põe os elementos em S. As mídias entram por endereço (image.url,
   preview.image, board.coverUrl, file.remote) e a fila MNQ baixa para o computador em segundo plano, 4 por vez.
   Vídeos ficam tocando do endereço original até MNQ.videos ser ligado (precisa do backup em pasta antes). */
const MN_COL={RED:'red',BLUE:'blue',DEEP_BLUE:'deepblue',GREEN:'green',CYAN:'cyan',ORANGE:'orange',PINK:'pink',PURPLE:'purple',YELLOW:'yellow',BROWN:'brown',GREY:'grey',GRAY:'grey'};
const mnColor=v=>{ if(!v||typeof v!=='string') return null; if(v[0]==='#') return v; const k=MN_COL[v.toUpperCase()]; return k?COLORS[k]:null; };
const mnPx=g=>Math.round((+g||0)*GRID);
const mnHref=h=>typeof h==='string' && /^(https?:|mailto:)/i.test(h) ? h : null;

function mnPmInline(nodes){ return (nodes||[]).map(n=>{ if(!n) return ''; if(n.type==='hardBreak') return '<br>'; if(n.type!=='text') return mnPmInline(n.content);
  let h=esc(n.text||''); (n.marks||[]).forEach(m=>{ if(m.type==='bold') h=`<b>${h}</b>`; else if(m.type==='italic') h=`<i>${h}</i>`; else if(m.type==='underline') h=`<u>${h}</u>`; else if(m.type==='strike') h=`<s>${h}</s>`; else if(m.type==='link'){ const u=mnHref(m.attrs?.href); if(u) h=`<a href="${esc(u)}">${h}</a>`; } }); return h; }).join(''); }
function mnPmBlock(n){ if(!n) return ''; const al=n.attrs?.textAlign; const st=(al==='center'||al==='right')?` style="text-align:${al}"`:''; const kids=()=>(n.content||[]).map(mnPmBlock).join('');
  switch(n.type){
    case 'paragraph': return `<p${st}>${mnPmInline(n.content)||'<br>'}</p>`;
    case 'heading': { const l=n.attrs?.level===1?1:2; return `<h${l}${st}>${mnPmInline(n.content)||'<br>'}</h${l}>`; }
    case 'bulletList': return `<ul>${kids()}</ul>`; case 'orderedList': return `<ol>${kids()}</ol>`;
    case 'listItem': return `<li>${(n.content||[]).map(c=>c.type==='paragraph'?mnPmInline(c.content):mnPmBlock(c)).join('')}</li>`;
    case 'blockquote': return `<blockquote>${(n.content||[]).map(c=>c.type==='paragraph'?mnPmInline(c.content):mnPmBlock(c)).join('<br>')}</blockquote>`;
    case 'text': case 'hardBreak': return mnPmInline([n]);
    default: return kids(); } }
function mnDraft(v){ const ents=v.entityMap||{}; const out=[]; let list=null;
  (v.blocks||[]).forEach(b=>{ const t=b.text||'', n=t.length; const st=Array.from({length:n},()=>({b:0,i:0,u:0,a:null}));
    (b.inlineStyleRanges||[]).forEach(r=>{ for(let k=r.offset;k<Math.min(n,r.offset+r.length);k++){ if(r.style==='BOLD') st[k].b=1; else if(r.style==='ITALIC') st[k].i=1; else if(r.style==='UNDERLINE') st[k].u=1; } });
    (b.entityRanges||[]).forEach(r=>{ const en=ents[r.key]; const u=en&&en.type==='LINK'?mnHref(en.data?.url||en.data?.href):null; if(u) for(let k=r.offset;k<Math.min(n,r.offset+r.length);k++) st[k].a=u; });
    let h='',k=0; while(k<n){ let j=k; const s=st[k]; while(j<n&&st[j].b===s.b&&st[j].i===s.i&&st[j].u===s.u&&st[j].a===s.a) j++; let seg=esc(t.slice(k,j)).replace(/\n/g,'<br>'); if(s.b) seg=`<b>${seg}</b>`; if(s.i) seg=`<i>${seg}</i>`; if(s.u) seg=`<u>${seg}</u>`; if(s.a) seg=`<a href="${esc(s.a)}">${seg}</a>`; h+=seg; k=j; }
    const li=b.type==='unordered-list-item'?'ul':b.type==='ordered-list-item'?'ol':null;
    if(li){ if(list!==li){ if(list) out.push(`</${list}>`); out.push(`<${li}>`); list=li; } out.push(`<li>${h}</li>`); return; }
    if(list){ out.push(`</${list}>`); list=null; }
    const tag={'header-one':'h1','header-two':'h2',blockquote:'blockquote'}[b.type]||'p'; out.push(`<${tag}>${h||'<br>'}</${tag}>`); });
  if(list) out.push(`</${list}>`); return out.join(''); }
function mnHtml(v){ if(v==null) return ''; if(typeof v==='string'){ if(v.startsWith('@@mn-draft-js:')){ try{ return mnDraft(JSON.parse(v.slice(14))); }catch{ return ''; } } return v?`<p>${esc(v).replace(/\n/g,'<br>')}</p>`:''; }
  if(v.type==='doc') return (v.content||[]).map(mnPmBlock).join(''); if(Array.isArray(v.blocks)) return mnDraft(v); return ''; }
function mnPlain(v){ return mnHtml(v).replace(/<br>|<\/p>|<\/li>|<\/h\d>|<\/blockquote>/g,'\n').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/\n{3,}/g,'\n\n').trim(); }
const mnEmptyHtml=h=>!h.replace(/<br>|<\/?p[^>]*>/g,'').trim();

function mnConvert(dump, o={}){
  const E=(dump.elements||[]).filter(e=>e&&e._id&&e.elementType), by={}; E.forEach(e=>by[e._id]=e);
  const root=dump.root, home=o.home||'root', dx=o.dx||0, dy=o.dy||0, now=Date.now();
  const nid=id=>'mn'+id, pid=id=>id===root?home:nid(id);
  const stats={boards:0,items:0,images:0,previews:0,covers:0,files:0,fileBytes:0,videos:0,videoBytes:0,skipped:{}}; const skip=t=>{ stats.skipped[t]=(stats.skipped[t]||0)+1; };
  const threads={}; (dump.comments||[]).forEach(c=>{ if(!c||!c.threadId) return; (threads[c.threadId]=threads[c.threadId]||[]).push({at:c.at||c.createdAt||0, text:typeof c.text==='string'?c.text:mnPlain(c.text)}); });   // texto puro ou no formato cru do Milanote
  const kids={}; E.forEach(e=>{ const p=e.location?.parentId; if(p) (kids[p]=kids[p]||[]).push(e); });
  const sc=e=>e.location?.position?.score||0, ix=e=>{ const p=e.location?.position||{}; return p.index!=null?p.index:1e6; };
  const out=[]; const made={};
  // onde o elemento fica: canvas (x,y,z), list (dentro de coluna), inbox (Unsorted do quadro) ou attached (comentário preso)
  const order={}; Object.keys(kids).forEach(p=>{ const par=by[p]; const pt=par?.elementType; const cv=[], ls=[], ib=[];
    kids[p].forEach(e=>{ const s=e.location.section; if(s==='ATTACHED') return; if(pt==='COLUMN') ls.push(e); else if(s==='INBOX') ib.push(e); else cv.push(e); });
    cv.sort((a,b)=>sc(a)-sc(b)).forEach((e,i)=>order[e._id]={section:'canvas',z:i+1});
    [ls,ib].forEach((arr,k)=>arr.sort((a,b)=>(ix(a)-ix(b))||(sc(a)-sc(b))).forEach((e,i)=>order[e._id]={section:k?'inbox':'list',index:i})); });
  const base=(e,type,content,extra={})=>{ const par=by[e.location.parentId]; const pos=e.location.position||{}; const isRoot=e.location.parentId===root;
    const el={id:nid(e._id), type, parentId:pid(e.location.parentId), section:'canvas', x:0, y:0, z:0, index:0, color:null, content, created:e.meta?.createdTime||now, mn:1};
    if(e.location.section==='ATTACHED'){ el.section='attached'; }
    else { const od=order[e._id]||{section:'canvas',z:1}; el.section=od.section; if(od.section==='canvas'){ el.x=mnPx(pos.x)+(isRoot?dx:0); el.y=mnPx(pos.y)+(isRoot?dy:0); el.z=od.z; } else el.index=od.index; }
    if(par && !['BOARD','COLUMN'].includes(par.elementType) && el.section!=='attached') return null;   // filho de algo que não guarda filhos aqui
    const w=+e.content?.width; if(w && el.section==='canvas') el.w=clamp(mnPx(w), MIN_W, MAX_W);
    const col=mnColor(e.content?.color); if(col) el.color=col; if(e.content?.locked) el.locked=true;
    Object.assign(el, extra); out.push(el); made[e._id]=el; stats.items++; return el; };
  const cap=c=>({caption:mnPlain(c.caption), showCaption:!!c.showCaption && !!mnPlain(c.caption)});
  const noteOf=(e,src)=>{ const c=src.content||{}; const bg=c.transparent?.enabled?'transparent':mnColor(c.background?.color); const el=base(e,'note',{html:mnHtml(c.textContent)}); if(el){ if(bg) el.bg=bg; const col=mnColor(c.color); if(col) el.color=col; const w=+c.width; if(w && el.section==='canvas') el.w=clamp(mnPx(w),MIN_W,MAX_W); } return el; };

  E.forEach(e=>{ if(e._id===root) return; const c=e.content||{}; const par=by[e.location?.parentId]; if(!par){ skip('orphan'); return; }
    switch(e.elementType){
      case 'BOARD': { const im=c.image; const el=base(e,'board',{title:c.title||'', cover:null, emoji:null, bg:c.background?.color&&/^#[0-9a-f]{3,8}$/i.test(c.background.color)?c.background.color:null, ...(im&&(im.regular||im.original)?{coverUrl:im.regular||im.original}:{})}); if(el){ delete el.w; stats.boards++; stats.items--; if(el.content.coverUrl) stats.covers++; } break; }
      case 'COLUMN': base(e,'column',{title:c.title||'', collapsed:!!c.collapsed}); break;
      case 'CARD': noteOf(e,e); break;
      case 'CLONE': { const t=by[c.linkTo]; if(t && t.elementType==='CARD') noteOf(e,t); else skip('clone'); break; }
      case 'DOCUMENT': base(e,'doc',{title:c.title||'', html:mnHtml(c.textContent), ...(c.displayMode==='ICON_VIEW'?{icon:true}:{})}); break;
      case 'IMAGE': { const im=c.image||{}; const url=im.original||im.huge||im.large||im.regular||mnHref(c.url); if(!url){ skip('image without file'); break; }
        const el=base(e,'image',{blobId:null, url, w:+im.width||0, h:+im.height||0, ...cap(c), ...(im.transparent?{transparent:true}:{})}); if(el) stats.images++; break; }
      case 'LINK': { const url=mnHref(c.link?.url)||mnHref(c.url); if(!url){ const h=mnHtml(c.textContent||c.caption); if(mnEmptyHtml(h)) skip('empty link'); else base(e,'note',{html:h}); break; }
        const im=c.image||{}; const img=im.large||im.regular||null; const title=c.title||c.link?.title||'';
        const pv=Object.assign(basePreview(url),{image:img, title:c.link?.title||null, description:null, fetchedAt:now, mn:true, ...(img&&im.width?{iw:+im.width,ih:+im.height}:{})}); if(c.provider?.display||c.provider?.name) pv.site=c.provider.display||c.provider.name; if(c.authors) pv.author=String(c.authors).slice(0,80);
        const el=base(e,'link',{url, title, preview:pv, ...cap(c)}); if(el && img) stats.previews++; break; }
      case 'FILE': { const f=c.file; if(!f||!f.filename){ skip('file without data'); break; } const kind=f.type==='AUDIO'||/^audio\//.test(f.mime||'')?'audio':f.type==='VIDEO'||/^video\//.test(f.mime||'')?'video':'file';
        const el=base(e,'file',{blobId:null, remote:mnHref(f.url), name:f.filename, size:+f.size||0, mime:f.mime||'', kind, ...(c.displayMode==='ICON_VIEW'?{icon:true}:{}), ...(c.mediaPlayerLoop?{loop:true}:{}), ...(kind==='video'&&c.image?.regular&&+c.image.width&&+c.image.height?{poster:c.image.regular, pw:+c.image.width, ph:+c.image.height}:{}), ...cap(c)});
        if(el){ if(kind==='video'){ stats.videos++; stats.videoBytes+=el.content.size; } else { stats.files++; stats.fileBytes+=el.content.size; } } break; }
      case 'TASK_LIST': { const el=base(e,'tasks',{title:c.title||'', ...(c.showTitle?{}:{hideTitle:true})}); if(!el) break;
        const flat=[]; const walk=p=>(kids[p]||[]).filter(k=>k.elementType==='TASK').sort((a,b)=>(ix(a)-ix(b))||(sc(a)-sc(b))).forEach(t=>{ flat.push(t); walk(t._id); }); walk(e._id);
        flat.forEach((t,i)=>{ const tc=t.content||{}; const due=tc.dueDate?Date.parse(tc.dueDate)||(+tc.dueDate)||null:null; out.push({id:nid(t._id), type:'task', parentId:el.id, section:'list', x:0,y:0,z:0, index:i, color:null, content:{text:mnPlain(tc.textContent), done:!!tc.isComplete, ...(due?{due, dueTime:!!tc.hasDueDateTime, showDue:true}:{})}, created:t.meta?.createdTime||now, mn:1}); stats.items++; }); break; }
      case 'TASK': break;   // entram junto com a lista
      case 'COLOR_SWATCH': { const v=c.color||{}; const hex=/^#[0-9a-f]{6}$/i.test(v.value||'')?v.value:(v.r!=null?'#'+[v.r,v.g,v.b].map(n=>(+n||0).toString(16).padStart(2,'0')).join(''):'#888888'); const el=base(e,'swatch',{hex, ...cap(c), ...(c.showColorValue===false?{disp:'off'}:{})}); if(el) el.color=null; break; }
      case 'COMMENT_THREAD': { const th=(threads[c.threadId]||[]).slice().sort((a,b)=>(a.at||0)-(b.at||0)); if(!th.length){ skip('empty comment'); break; }
        const el=base(e,'comment',{text:th.map(t=>(t.text||'').trim()).filter(Boolean).join('\n\n'), at:th[0].at||now}); if(el){ el.color=null; if(el.section==='attached') el.content.collapsed=true; } break; }
      case 'ALIAS': { const el=base(e,'alias',{linkTo:nid(c.linkTo), orig:{title:c.originalTitle||'', color:mnColor(c.originalColor), icon:null, emoji:null}}); if(el) delete el.w; break; }
      case 'LINE': { const pos=e.location.position||{}; const isRoot=e.location.parentId===root; const end=k=>{ const p=c[k]||{}; let t=p.elementId?by[p.elementId]:null, hops=0;
          while(t && hops++<8 && !(t.location.parentId===e.location.parentId && t.location.section==='CANVAS')) t=by[t.location.parentId];   // preso a algo dentro de coluna: aponta para a coluna
          if(t && t.location.parentId===e.location.parentId && t.location.section==='CANVAS' && t.elementType!=='LINE'){ const tp=t.location.position||{}; return {x:mnPx(tp.x)+(isRoot?dx:0)+170, y:mnPx(tp.y)+(isRoot?dy:0)+60, el:nid(t._id)}; }
          const off=p.elementId?{x:0,y:0}:p;   // ponta que estava presa a algo que não veio: fica onde a linha está
          return {x:mnPx((+pos.x||0)+(+off.x||0))+(isRoot?dx:0), y:mnPx((+pos.y||0)+(+off.y||0))+(isRoot?dy:0), el:null}; };
        const a=end('start'), b=end('end'); const content={a, b, arrowA:c.startStyle==='ARROW', arrowB:c.endStyle==='ARROW', dashed:c.lineStyle==='DASHED', weight:[1,2,4].includes(+c.lineWeight)?+c.lineWeight:2, label:c.lineLabelEnabled?mnPlain(c.lineLabel):''};
        if(c.control && isFinite(c.control.perpMag) && isFinite(c.control.parallelRatio)){ const vx=b.x-a.x, vy=b.y-a.y, len=Math.hypot(vx,vy)||1; content.ctrl={x:Math.round(a.x+vx*c.control.parallelRatio+(-vy/len)*c.control.perpMag), y:Math.round(a.y+vy*c.control.parallelRatio+(vx/len)*c.control.perpMag)}; }
        const el=base(e,'line',content); if(el){ el.x=0; el.y=0; delete el.w; } break; }
      case 'TABLE': { const rows=(c.tableContent?.data||[]).map(r=>(r||[]).map(cell=>mnPlain(cell?.value))); if(!rows.length){ skip('empty table'); break; } const n=Math.max(...rows.map(r=>r.length)); rows.forEach(r=>{ while(r.length<n) r.push(''); }); base(e,'table',{rows, title:c.title||'', showTitle:!!c.showTitle}); break; }
      case 'ANNOTATION': { const d=c.drawing||{}; const paths=[]; const re=/<path\b([^>]*)>/g; let m; while((m=re.exec(d.svg||''))){ const at=m[1]; const g=k=>{ const r=new RegExp('\\b'+k+'="([^"]*)"').exec(at); return r?r[1]:null; }; const dd=g('d'); if(!dd||!/^[\dMmLlHhVvCcSsQqTtAaZz\s.,eE+-]+$/.test(dd)) continue; const col=g('stroke'); paths.push({d:dd, color:col&&/^#[0-9a-f]{3,8}$/i.test(col)?col:'#1d1d1f', width:+g('stroke-width')||(d.paths?.[paths.length]?.size)||4}); }
        if(!paths.length||!d.width||!d.height){ skip('drawing'); break; } const el=base(e,'drawing',{paths, w:Math.round(d.width), h:Math.round(d.height)}); if(el){ delete el.w; el.color=null; } break; }
      default: skip(String(e.elementType).toLowerCase()); } });
  // some com o que ficou sem pai (filho de algo que não entrou)
  const ids=new Set(out.map(e=>e.id)); let els=out, changed=true; while(changed){ changed=false; els=els.filter(e=>{ if(e.parentId===home||ids.has(e.parentId)) return true; ids.delete(e.id); changed=true; skip('lost parent'); return false; }); }
  els.forEach(e=>{ if(e.type==='line') ['a','b'].forEach(k=>{ if(e.content[k].el && !ids.has(e.content[k].el)) e.content[k].el=null; }); });
  return {els, stats};
}

/* põe no app: o que já foi importado antes (mesmo id) não é duplicado */
function mnImport(dump){ const home=S.root; const cv=dump.elements.filter(e=>e.location?.parentId===dump.root && e.location.section==='CANVAS' && e.elementType!=='LINE');
  const mine=canvasKids(home).filter(e=>!isLine(e) && !e.mn); let dx=0;
  if(mine.length && cv.length){ const right=Math.max(...mine.map(e=>e.x+(e.w||CARD_W))), left=Math.min(...cv.map(e=>mnPx(e.location.position?.x))); dx=snap(right+400-left); }
  const r=mnConvert(dump,{home,dx}); commit(); let added=0; r.els.forEach(e=>{ if(S.els[e.id]) return; S.els[e.id]=e; added++; });
  render(); save(); mnqStart(); return Object.assign({added}, r.stats); }

function openMnImport(dump){ let r; try{ r=mnConvert(dump,{home:S.root}); }catch(err){ console.warn('mnConvert',err); toast('Could not read this Milanote file'); return; }
  const s=r.stats, can=lpvCan()&&MNQ.local, n=v=>v.toLocaleString('en-US'); const pics=s.images+s.previews+s.covers; const sk=Object.values(s.skipped).reduce((a,v)=>a+v,0); const pl=(v,w)=>`${n(v)} ${w}${v===1?'':'s'}`;
  modal(`<h2>Import from Milanote</h2><p>${n(s.boards)} boards and ${n(s.items)} items, laid out on Home the way they are in Milanote.</p>
  <div class="caphave mnsum"><p><b>${pl(pics,'image')}</b> ${can?'saved to this computer in the background.':'shown from Milanote for now.'}</p>${s.files?`<p><b>${pl(s.files,'file')}</b> (${fmtSize(s.fileBytes)}) ${can?'saved too.':'kept on Milanote for now.'}</p>`:''}${s.videos?`<p><b>${pl(s.videos,'video')}</b> (${fmtSize(s.videoBytes)}) still playing from Milanote for now.</p>`:''}${sk?`<p class="mnsk">${pl(sk,'item')} left out: empty, or a kind Goat Space does not have.</p>`:''}</div>
  <div class="capacts"><button class="btn pri" id="mngo">Import</button><button class="btn" id="mnno">Cancel</button></div>`,'capbox capshort');
  $('#mnno').onclick=closeModal; $('#mngo').onclick=()=>{ const res=mnImport(dump); closeModal(); if(S.cur!==S.root) openBoard(S.root); toast(res.added?`${n(res.added)} items imported from Milanote`:'Everything in this file was already imported'); }; }

/* ---- fila de mídia: baixa para o computador o que ainda está só na internet ---- */
/* MNQ.local=false: o que veio do Milanote (e.mn) continua só na internet. Só ligar quando o backup gravar a mídia em arquivos
   separados (filebackup.js): hoje o backup põe toda a mídia dentro de um único JSON e não aguenta gigas. */
const MNQ={max:4, run:0, q:[], busy:new Set(), failed:new Set(), total:0, done:0, fail:0, local:false, videos:false, maxFile:300e6};
function mnqJobs(){ const jobs=[]; Object.values(S.els).forEach(e=>{ if(!e||e.trashed||MNQ.failed.has(e.id)||(e.mn&&!MNQ.local)) return; const c=e.content||{};
  if(e.type==='image' && c.url && !c.blobId && /^https?:/i.test(c.url)) jobs.push({id:e.id,k:'image'});
  else if(e.type==='link' && c.preview?.mn && c.preview.image && !c.pvBlob && !c.imgBlob) jobs.push({id:e.id,k:'preview'});
  else if(e.type==='board' && c.coverUrl && !c.cover) jobs.push({id:e.id,k:'cover'});
  else if(e.type==='file' && c.remote && !c.blobId && (c.kind!=='video'||MNQ.videos) && (c.size||0)<=MNQ.maxFile) jobs.push({id:e.id,k:'file'}); }); return jobs; }
async function mnqRun(j){ const e=S.els[j.id]; if(!e) return true; const c=e.content;
  if(j.k==='image'){ await lpvLocalizeImage(j.id); return !S.els[j.id] || !!S.els[j.id].content.blobId; }
  if(j.k==='preview' || j.k==='cover'){ const url=j.k==='cover'?c.coverUrl:c.preview.image; const im=await lpvImage(url, j.k==='cover'?512:LPV_IMG_MAX_W); if(!im) return false; const e2=S.els[j.id]; if(!e2) return true; const bid=(j.k==='cover'?'':'lpv-')+uid(); await putBlob(bid, im.blob);
    if(j.k==='cover'){ e2.content.cover=bid; e2.content.coverSrc=url; delete e2.content.coverUrl; } else { e2.content.pvBlob=bid; e2.content.preview.iw=im.w; e2.content.preview.ih=im.h; } save(); refreshEl(j.id); return true; }
  if(j.k==='file'){ const want=c.size||0;
    if(MF.ok && (c.kind==='video' || want>8e6)){ const bid=uid(); await mfDownload(bid, c.remote, c.mime, want, (c.name||'').includes('.')?c.name.split('.').pop():''); if(c.kind==='video' && c.poster){ try{ const im=await lpvImage(c.poster, 960); if(im) await mfRawPut('th-'+bid, im.blob); }catch(err){} } const e3=S.els[j.id]; if(!e3) return true; e3.content.blobId=bid; save(); refreshEl(j.id); return true; }   // vídeo ou arquivo grande: direto para a pasta, em pedaços
    const r=await lpvGet(c.remote,{accept:'*/*', timeout:60000+want/20000, maxBytes:(want||50e6)+4096}); if(!r.ok || !r.bytes.byteLength || (want && r.bytes.byteLength<want)) return false; const e2=S.els[j.id]; if(!e2) return true; const bid=uid(); await putBlob(bid, new Blob([r.bytes],{type:c.mime||r.type.split(';')[0]||'application/octet-stream'})); e2.content.blobId=bid; save(); refreshEl(j.id); return true; }
  return true; }
function mnqPaint(){ let p=$('#mnq'); const left=MNQ.q.length+MNQ.run; if(!left){ if(p){ if(MNQ.fail){ p.innerHTML=`<span>Media saved · ${MNQ.fail} could not be downloaded</span>`; setTimeout(()=>{ if(!MNQ.q.length&&!MNQ.run) $('#mnq')?.remove(); },9000); } else p.remove(); } return; }
  if(!p){ p=document.createElement('div'); p.id='mnq'; ($('#app')||document.body).appendChild(p); } p.innerHTML=`<i style="width:${Math.round(100*MNQ.done/Math.max(1,MNQ.total))}%"></i><span>Saving media · ${MNQ.done.toLocaleString('en-US')} of ${MNQ.total.toLocaleString('en-US')}</span>`; }
function mnqPump(){ while(MNQ.run<MNQ.max && MNQ.q.length){ const j=MNQ.q.shift(), key=j.id+':'+j.k; MNQ.run++; mnqRun(j).then(ok=>ok,()=>false).then(ok=>{ MNQ.run--; MNQ.busy.delete(key); MNQ.done++; if(!ok){ MNQ.fail++; MNQ.failed.add(j.id); } mnqPaint(); if(!MNQ.q.length && !MNQ.run){ MNQ.total=0; MNQ.done=0; MNQ.fail=0; } else mnqPump(); }); } mnqPaint(); }
function mnqStart(){ if(!lpvCan()) return 0; let n=0; mnqJobs().forEach(j=>{ const key=j.id+':'+j.k; if(MNQ.busy.has(key)) return; MNQ.busy.add(key); MNQ.q.push(j); MNQ.total++; n++; }); mnqPump(); return n; }
window.__spaceMn={convert:mnConvert, import:mnImport, open:openMnImport, html:mnHtml, plain:mnPlain, q:MNQ, start:mnqStart, jobs:mnqJobs};

/* ---- boas-vindas (primeira vez) e perfil com números (pedido do Braz em 29/11) ---- */
function prof(){ return S.meta.profile||null; }
function profAv(p,cls=''){ return p&&p.photo?`<span class="pav ${cls}" style="background-image:url('${p.photo}')"></span>`:`<span class="pav ${cls}">${esc(((p&&p.name)||'S').trim().charAt(0).toUpperCase()||'S')}</span>`; }
function profPaint(){ const b=$('#hdr .brand'); const p=prof(); if(b) b.querySelector('span').textContent=(p&&p.space)||'Goat Space'; const me=$('#me'); if(me) me.innerHTML=profAv(p,'me'); }
function profAlive(e){ let q=e, g=0; while(q&&g++<500){ if(q.trashed) return false; if(q.id===S.root) return true; q=S.els[q.parentId]; } return false; }
function profStats(){ const all=Object.values(S.els); const live=all.filter(e=>e.type&&e.parentId&&profAlive(e)); const n=f=>live.filter(f).length; const tasks=live.filter(e=>e.type==='task');
  return {boards:n(e=>e.type==='board'), notes:n(e=>e.type==='note'), images:n(e=>e.type==='image'), videos:n(e=>e.type==='link'&&e.content.kind==='video'), links:n(e=>e.type==='link'&&e.content.kind!=='video'&&e.content.kind!=='audio'), files:n(e=>e.type==='file'||e.type==='doc'), todo:tasks.length, done:tasks.filter(t=>t.content.done).length, trash:all.filter(e=>e.trashed).length, since:Math.min(...all.map(e=>e.created||Infinity))}; }
function profPhoto(file){ return new Promise(res=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=c.height=192; const s=Math.min(im.width,im.height); c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,192,192); URL.revokeObjectURL(im.src); res(c.toDataURL('image/jpeg',.86)); }; im.onerror=()=>res(null); im.src=URL.createObjectURL(file); }); }
function openWelcome(edit){ const p=prof()||{}; let photo=p.photo||null, touched=!!p.space;
  modal(`<div class="wel"><label class="welph" title="Add a photo"><span id="welav">${profAv({name:p.name,photo},'big')}</span><em>${photo?'Change photo':'Add a photo'}</em><input type="file" id="welfile" accept="image/*" hidden></label>
  <h2>${edit?'Your profile':'Welcome to Goat Space'}</h2><p>${edit?'Shown at the top left and in your profile.':'Your boards live on this device, with no account. Tell Goat Space who you are; you can change it later.'}</p>
  <label class="welf">Your name<input id="welname" value="${esc(p.name||'')}" placeholder="Rafael" spellcheck="false" autocomplete="off"></label>
  <label class="welf">Name of your Space<input id="welspace" value="${esc(p.space||'')}" placeholder="Rafael's Space" spellcheck="false" autocomplete="off"></label>
  <div class="row">${edit?'<button class="btn" id="welskip">Cancel</button>':'<button class="btn" id="welskip">Skip</button>'}<button class="btn pri" id="welgo">${edit?'Save':'Start'}</button></div></div>`,'welbox');
  const nm=$('#welname'), sp=$('#welspace'); setTimeout(()=>nm.focus(),60);
  nm.oninput=()=>{ if(!touched) sp.value=nm.value.trim()?nm.value.trim()+(/s$/i.test(nm.value.trim())?"' Space":"'s Space"):''; if(!photo) $('#welav').innerHTML=profAv({name:nm.value},'big'); };
  sp.oninput=()=>{ touched=!!sp.value; };
  $('#welfile').onchange=async ev=>{ const f=ev.target.files[0]; if(!f) return; const d=await profPhoto(f); if(d){ photo=d; $('#welav').innerHTML=profAv({photo},'big'); $('.welph em').textContent='Change photo'; } };
  const done=(skip)=>{ if(skip&&edit){ closeModal(); return; } S.meta.profile=skip?{name:'',space:'',photo:null,since:Date.now(),skipped:true}:{name:nm.value.trim(),space:sp.value.trim(),photo,since:p.since||Date.now()}; save(); closeModal(); profPaint(); if(!skip&&!edit) toast(S.meta.profile.name?'Welcome, '+S.meta.profile.name:'Welcome'); if(!edit){ fstStart(); setTimeout(()=>openCaptureSetup(true),250); } };
  $('#welskip').onclick=()=>done(true); $('#welgo').onclick=()=>done(false); [nm,sp].forEach(i=>i.addEventListener('keydown',ev=>{ ev.stopPropagation(); if(ev.key==='Enter'){ ev.preventDefault(); done(false); } })); }
/* Perfil: abre pela bolinha no canto direito da barra de cima (pedido do Braz, 29/11). Tem os números e o backup
   (exportar, importar, versões, apagar tudo), um embaixo do outro. A lixeira fica só na lixeira. */
function openProfile(){ const p=prof()||{}, s=profStats(); const cell=(v,l)=>`<div class="pst"><b>${v}</b><span>${l}</span></div>`; const n=Object.values(S.els).filter(e=>!e.trashed).length;
  const el=openPop($('#me'), `<div class="prh">${profAv(p,'big')}<div><b>${esc(p.name||'You')}</b><small>${esc(p.space||'Goat Space')}</small></div></div>
  <div class="prg">${cell(s.boards,'Boards')}${cell(s.images,'Images')}${cell(s.videos,'Videos')}${cell(s.links,'Links')}${cell(s.notes,'Notes')}${cell(s.files,'Files')}</div>
  <div class="prl"><span>To-dos done</span><b>${s.done} of ${s.todo}</b></div>
  <div class="prb"><button data-pa="edit">Edit profile</button><button data-pa="ext">Browser extension</button></div>
  <div class="prs prm"><h3>Media folder</h3><p class="fbl mfl">${mfLine()}</p>${window.__TAURI__?.fs?`<button data-pa="mfpick">${mfState().dir?'Change the media folder…':'Choose a media folder…'}</button>${mfState().dir?'<button data-pa="mfshow">Show the media folder</button>':''}`:''}</div>
  <div class="prs"><h3>Backup</h3><p>${n} items are stored on this device. Goat Space also keeps automatic versions: one a day and the last two hours.</p>
  <p class="fbl">${fbLine()}</p>
  <button data-pa="export">Export backup</button><button data-pa="import">Import a file</button><button data-pa="versions">Restore a version…</button>${window.__TAURI__?.fs?'<button data-pa="fbdir">Show the backup folder</button>':''}<button data-pa="wipe" class="dz">Reset Goat Space…</button></div>`, 'profpop');
  const r=$('#me').getBoundingClientRect(); el.style.left=Math.max(12, Math.min(innerWidth-el.offsetWidth-12, r.right-el.offsetWidth))+'px'; el.style.top=(r.bottom+10)+'px';
  el.onclick=ev=>{ const b=ev.target.closest('[data-pa]'); if(!b) return; const k=b.dataset.pa; closePop();
    if(k==='edit') openWelcome(true); else if(k==='ext') openCaptureSetup(false); else if(k==='export') exportAll(); else if(k==='import') $('#jsonpick').click(); else if(k==='wipe') legacyExportModal(true); else if(k==='fbdir') fbReveal(); else if(k==='mfpick') mfPick(); else if(k==='mfshow') mfReveal(); else openVersions(); }; }
{ const b=$('#me'); if(b){ b.addEventListener('pointerdown',ev=>ev.stopPropagation()); b.addEventListener('click',ev=>{ ev.stopPropagation(); if(document.querySelector('.pop.profpop')) closePop(); else openProfile(); }); } }
/* a tela de boas-vindas aparece uma vez; em teste automatizado (navigator.webdriver) só quando chamada */
setTimeout(()=>{ profPaint(); if(!prof() && !navigator.webdriver && !S.present) openWelcome(false); }, 900);
window.__spaceProf={welcome:openWelcome, open:openProfile, stats:profStats, paint:profPaint};

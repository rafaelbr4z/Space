/* ---- Backup automático em arquivo (só no app de desktop) ----
   Uma vez por dia, com o app aberto, grava o backup completo (o mesmo arquivo do Export backup) em
   Documentos/Goat Space Backups/goat-space-AAAA-MM-DD.json e mantém os 5 mais recentes.
   Não grava de novo se nada mudou desde o último. As versões automáticas (backup.js) continuam dentro do app:
   elas servem para voltar no tempo; este arquivo serve para o dia em que o computador ou o app derem problema. */
const FB={ DIR:'Goat Space Backups', KEEP:5, FIRST:30000, EVERY:30*60000, busy:false };
function fbState(){ return S.meta.fileBackup||(S.meta.fileBackup={at:0,day:'',hash:'',dir:'',err:''}); }
function fbHash(str){ let h=5381; for(let i=0;i<str.length;i++) h=((h<<5)+h+str.charCodeAt(i))|0; return str.length+':'+(h>>>0).toString(36); }
function fbDay(d=new Date()){ const p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`; }
/* Documentos do sistema; se o sistema não disser onde fica (Linux sem pastas de usuário configuradas), usa <home>/Documents */
async function fbDir(){ const T=window.__TAURI__; if(typeof MF!=='undefined' && MF.ok) return T.path.join(MF.dir, MF.BK);   /* com pasta de mídia, o backup vai junto nela */
  let docs; try{ docs=await T.path.documentDir(); }catch(e){ docs=await T.path.join(await T.path.homeDir(),'Documents'); } return T.path.join(docs, FB.DIR); }
/* devolve 'saved' | 'today' (já fez hoje) | 'unchanged' (nada mudou) | 'skip' (fora do app) | 'error' */
async function fbRun(force){ const T=window.__TAURI__; if(!T?.fs || !T?.path || FB.busy) return 'skip'; const st=fbState(), day=fbDay();
  if(!force && st.day===day) return 'today'; const hash=fbHash(JSON.stringify(S.els)); if(!force && st.hash===hash) return 'unchanged';
  FB.busy=true;
  try{ const dir=await fbDir(); await T.fs.mkdir(dir,{recursive:true});
    const bk=await mfBackupBlobs(S.els); const json=JSON.stringify({app:'space',v:2,auto:true,exportedAt:new Date().toISOString(),els:S.els,view:S.view,blobs:bk.blobs,media:bk.media});
    await T.fs.writeFile(await T.path.join(dir,`goat-space-${day}.json`), new TextEncoder().encode(json));
    const old=(await T.fs.readDir(dir)).map(x=>x.name).filter(n=>/^goat-space-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
    for(const n of old.slice(0,Math.max(0,old.length-FB.KEEP))) await T.fs.remove(await T.path.join(dir,n));
    Object.assign(st,{at:Date.now(),day,hash,dir,err:''}); save(); return 'saved';
  }catch(e){ st.err=String((e&&e.message)||e).slice(0,160); save(); console.warn('file backup',e); return 'error'; }
  finally{ FB.busy=false; } }
/* a linha que o perfil mostra na seção Backup */
function fbLine(){ const st=fbState(), where=(typeof MF!=='undefined' && MF.ok)?'your media folder › backups':'Documents › Goat Space Backups';
  if(!window.__TAURI__?.fs) return `In the desktop app, a backup file is also written once a day to ${where}.`;
  if(st.err) return `The automatic backup file could not be written (${esc(st.err)}). Use Export backup for now.`;
  if(!st.at) return `A backup file is written once a day to ${where}. The first one comes a moment after you open the app.`;
  const d=new Date(st.at), hm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  return `A backup file is written once a day to ${where}. Last one: ${fbDay(d)===fbDay()?'today':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})} at ${hm}.`; }
async function fbReveal(){ try{ const T=window.__TAURI__; const dir=fbState().dir || await fbDir(); await T.fs.mkdir(dir,{recursive:true}); await T.opener.revealItemInDir(dir); }catch(e){ console.warn(e); toast('Could not open the folder'); } }
if(window.__TAURI__?.fs){ setTimeout(()=>fbRun(false), FB.FIRST); setInterval(()=>fbRun(false), FB.EVERY); }
window.__spaceFB={ run:fbRun, state:fbState, line:fbLine, cfg:FB };

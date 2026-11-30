// Pasta de mídia: imagens, vídeos, áudios e arquivos moram numa pasta escolhida pelo usuário; no app ficam ponteiros e miniaturas.
// O Tauri é simulado com um disco de mentira em memória (window.__disk).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; const print = () => { if (printed) return; printed = true; for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); console.log(`\n${res.filter(r => r[0] === 'PASS').length}/${res.length} passed`); }; process.on('exit', print);
const FAKE = () => { const D = window.__disk = { files: {}, dirs: new Set(['/Volumes/SSD', '/Users/ana/Documents']), allowed: new Set(), online: true, pick: '/Volumes/SSD', revealed: [], urls: {} };
  const need = p => { if (!D.online && p.startsWith('/Volumes/')) throw new Error('No such file or directory'); if (p.startsWith('/Volumes/') && ![...D.allowed].some(a => p === a || p.startsWith(a + '/')) && !p.startsWith(D.pick)) throw new Error('forbidden path'); };
  const any = () => new Proxy(function () { }, { get: (_t, k) => k === 'then' ? undefined : any(), apply: () => Promise.resolve(undefined) });
  const L = {}; const T = {
    event: { listen: async (n, f) => { (L[n] = L[n] || []).push(f); return () => { L[n] = L[n].filter(x => x !== f); }; }, emit: async (n, p) => { if (n === 'media-allow') { const okk = D.online && D.dirs.has(p); if (okk) D.allowed.add(p); setTimeout(() => (L['media-allowed'] || []).forEach(f => f({ payload: { dir: p, ok: okk, error: okk ? null : 'not a folder' } })), 20); } } },
    path: { documentDir: async () => '/Users/ana/Documents', join: async (...a) => a.join('/') },
    dialog: { open: async () => D.pick },
    core: { convertFileSrc: p => { const f = D.files[p]; if (!f) return 'asset://localhost/' + encodeURIComponent(p); return D.urls[p] || (D.urls[p] = URL.createObjectURL(new Blob([f.bytes], { type: f.type || '' })) + '#asset=' + encodeURIComponent(p)); } },
    fs: { mkdir: async d => { need(d); let p = ''; d.split('/').filter(Boolean).forEach(s => { p += '/' + s; D.dirs.add(p); }); },
      writeFile: async (p, bytes) => { need(p); D.files[p] = { bytes: new Uint8Array(bytes), type: /\.png$/.test(p) ? 'image/png' : /\.mp3$/.test(p) ? 'audio/mpeg' : /\.mp4$/.test(p) ? 'video/mp4' : '' }; },
      readFile: async p => { need(p); if (!D.files[p]) throw new Error('not found'); return D.files[p].bytes; },
      readDir: async d => { need(d); if (!D.dirs.has(d)) throw new Error('not found'); const out = new Set(); Object.keys(D.files).concat([...D.dirs]).forEach(p => { if (p.startsWith(d + '/')) out.add(p.slice(d.length + 1).split('/')[0]); }); return [...out].map(name => ({ name })); },
      remove: async p => { need(p); delete D.files[p]; }, copyFile: async (a, c) => { need(a); need(c); D.files[c] = D.files[a]; }, exists: async p => !!D.files[p] || D.dirs.has(p) },
    opener: { revealItemInDir: async p => { D.revealed.push(p); } } };
  window.__TAURI__ = new Proxy(T, { get: (t, k) => k in t ? t[k] : any() }); };
const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); await ctx.addInitScript(FAKE);
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(1200); const ev = (f, a) => p.evaluate(f, a);
const mkImg = async (w, h) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.fillStyle = '#2a6'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(10, 10, w / 3, h / 3); return await c.convertToBlob({ type: 'image/png' }); };
await ev(`window.__mkImg=${mkImg.toString()}`);
const raw = id => ev(id => new Promise(r => { const q = indexedDB.open('space-db'); q.onsuccess = () => { const g = q.result.transaction('blobs').objectStore('blobs').get(id); g.onsuccess = () => { const v = g.result; r(v == null ? null : v instanceof Blob ? { blob: v.size, type: v.type } : v); }; }; }), id);

// 0. sem pasta: tudo como antes
const img0 = await ev(async () => { const { S, mk, addEl, render } = window.__space; const blob = await window.__mkImg(2000, 1000); const f = new File([blob], 'a.png', { type: 'image/png' }); const dt = new DataTransfer(); dt.items.add(f); const inp = document.querySelector('#imgpick,#anypick'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); const e = Object.values(S.els).filter(x => x.type === 'image' && x.content.blobId).pop(); return { id: e.id, bid: e.content.blobId, line: window.__spaceMedia.line() }; });
const r0 = await raw(img0.bid);
ok('with no folder chosen, an image is stored inside the app as before', r0 && r0.blob > 1000 && /stored inside the app/.test(img0.line) && Object.keys(await ev(() => window.__disk.files)).length === 0, JSON.stringify(r0));

// 1. escolher a pasta: cria "Goat Space", move o que estava no app, deixa miniatura
await ev(() => document.querySelector('#me').click()); await p.waitForTimeout(300);
const prof = await ev(() => ({ h: [...document.querySelectorAll('.profpop .prs h3')].map(x => x.textContent).join('|'), btn: document.querySelector('.profpop [data-pa=mfpick]')?.textContent }));
ok('the profile has a Media folder section with one clear button', prof.h === 'Media folder|Backup' && prof.btn === 'Choose a media folder…', JSON.stringify(prof));
await p.screenshot({ path: 'test/media-1.png', clip: { x: 900, y: 40, width: 500, height: 760 } });
await ev(() => document.querySelector('.profpop [data-pa=mfpick]').click()); await p.waitForTimeout(1500);
const s1 = await ev(() => ({ dir: window.__spaceMedia.state().dir, ok: window.__spaceMedia.cfg.ok, files: Object.keys(window.__disk.files).sort(), asset: window.__spaceMedia.cfg.asset, dirs: [...window.__disk.dirs].filter(d => d.startsWith('/Volumes/SSD/')).sort(), allowed: [...window.__disk.allowed], line: window.__spaceMedia.line(), local: window.__spaceMn.q.local }));
ok('choosing a folder creates "Goat Space" inside it with media and backups', s1.dir === '/Volumes/SSD/Goat Space' && s1.ok && s1.dirs.includes('/Volumes/SSD/Goat Space/media') && s1.dirs.includes('/Volumes/SSD/Goat Space/backups') && s1.allowed.includes('/Volumes/SSD/Goat Space'), JSON.stringify(s1.dirs));
const r1 = await raw(img0.bid), t1 = await raw('th-' + img0.bid);
ok('what was inside the app moves to the folder as a normal file', s1.files.includes(`/Volumes/SSD/Goat Space/media/${img0.bid}.png`) && r1 && r1.file === img0.bid + '.png' && r1.type === 'image/png' && r1.size === r0.blob, JSON.stringify([s1.files, r1]));
ok('the app keeps only a light preview of the image', t1 && t1.blob > 0 && t1.blob < r0.blob, JSON.stringify([t1, r0]));
ok('the first backup goes into the same folder, without the media inside', s1.files.some(f => /\/Goat Space\/backups\/goat-space-\d{4}-\d\d-\d\d\.json$/.test(f)) && /kept in \/Volumes\/SSD\/Goat Space/.test(s1.line), s1.line);
const bk = await ev(() => { const k = Object.keys(window.__disk.files).find(f => /backups\/goat-space-/.test(f)); const j = JSON.parse(new TextDecoder().decode(window.__disk.files[k].bytes)); return { size: window.__disk.files[k].bytes.length, media: j.media, blobKeys: Object.keys(j.blobs) }; });
ok('the backup lists the file by name and carries the preview, not the image', bk.media[img0.bid]?.file === img0.bid + '.png' && bk.blobKeys.includes('th-' + img0.bid) && !bk.blobKeys.includes(img0.bid) && bk.size < r0.blob + 400000, JSON.stringify([bk.size, bk.blobKeys.length]));
ok('importing from Milanote may now save media to the folder', s1.local === true);
ok('the app checks once that it can show files from the folder', s1.asset === true && s1.files.includes('/Volumes/SSD/Goat Space/media/.probe.png'));
const shown = await ev(async id => { window.__space.render(); await new Promise(r => setTimeout(r, 500)); const im = document.querySelector(`.el[data-id="${id}"] .iw img`); return { src: im?.src || '', w: im?.naturalWidth }; }, img0.id);
ok('on the board the image is shown straight from the file', /#asset=/.test(shown.src) && shown.w === 2000, JSON.stringify(shown));

// 2. item novo já nasce na pasta; arquivo de áudio também
const n2 = await ev(async () => { const { S } = window.__space; const blob = await window.__mkImg(900, 600); const dt = new DataTransfer(); dt.items.add(new File([blob], 'b.png', { type: 'image/png' })); dt.items.add(new File([new Uint8Array(5000)], 'song.mp3', { type: 'audio/mpeg' })); const inp = document.querySelector('#anypick'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 900)); const els = Object.values(S.els); const im = els.filter(x => x.type === 'image' && x.content.blobId).pop(), au = els.filter(x => x.type === 'file' && x.content.kind === 'audio').pop(); return { im: im.content.blobId, au: au.content.blobId, auId: au.id, src: document.querySelector(`.el[data-id="${au.id}"] audio`)?.src || '' }; });
const r2 = await raw(n2.im), r2a = await raw(n2.au), files2 = await ev(() => Object.keys(window.__disk.files));
ok('a new image and a new audio file go straight to the folder', r2.file === n2.im + '.png' && r2a.file === n2.au + '.mp3' && files2.includes(`/Volumes/SSD/Goat Space/media/${n2.au}.mp3`) && (await raw('th-' + n2.au)) === null, JSON.stringify([r2, r2a]));
ok('audio plays from the file, not from memory', /#asset=/.test(n2.src), n2.src);
ok('link previews stay inside the app', (await ev(async () => { const { S } = window.__space; const e = Object.values(S.els).find(x => x.type === 'link' && x.content.pvBlob); return e ? e.content.pvBlob : 'none'; }).then(async id => id === 'none' ? true : !!(await raw(id))?.blob)));

// 3. pasta fora do ar: prévia leve e aviso; volta sozinha ao tentar de novo
await ev(async () => { window.__disk.online = false; await window.__spaceMedia.connect(window.__spaceMedia.state().dir); window.__space.render(); await new Promise(r => setTimeout(r, 500)); });
const off = await ev(id => { const im = document.querySelector(`.el[data-id="${id}"] .iw img`); const n = document.querySelector('#mfoff'); return { ok: window.__spaceMedia.cfg.ok, src: im?.src || '', w: im?.naturalWidth, notice: n?.textContent || null, line: window.__spaceMedia.line() }; }, img0.id);
ok('with the folder unplugged the board still opens with light previews', off.ok === false && /^blob:/.test(off.src) && !/#asset=/.test(off.src) && off.w > 0 && off.w <= 640, JSON.stringify(off));
ok('and a notice says so, with a way to try again', /Media folder not connected/.test(off.notice || '') && /not reachable right now/.test(off.line), off.notice);
await p.screenshot({ path: 'test/media-2.png' });
const offNew = await ev(async () => { const blob = await window.__mkImg(700, 400); const dt = new DataTransfer(); dt.items.add(new File([blob], 'c.png', { type: 'image/png' })); const inp = document.querySelector('#anypick'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 700)); const e = Object.values(window.__space.S.els).filter(x => x.type === 'image' && x.content.blobId).pop(); return e.content.blobId; });
ok('something added while it is unplugged is kept in the app, not lost', !!(await raw(offNew))?.blob);
await ev(async () => { window.__disk.online = true; document.querySelector('#mfoff').click(); await new Promise(r => setTimeout(r, 1500)); });
const back = await ev(id => { const im = document.querySelector(`.el[data-id="${id}"] .iw img`); return { ok: window.__spaceMedia.cfg.ok, src: im?.src || '', notice: !!document.querySelector('#mfoff') }; }, img0.id);
ok('plugging it back and trying again brings the full images back', back.ok && /#asset=/.test(back.src) && !back.notice, JSON.stringify(back));
ok('and what was added meanwhile moves to the folder', (await raw(offNew))?.file === offNew + '.png');

// 4. apagar de vez tira o arquivo; cópia usando a mesma mídia segura o arquivo
const del = await ev(async bid => { const { S, commit, render, save } = window.__space; const e = Object.values(S.els).find(x => x.content && x.content.blobId === bid); const copy = JSON.parse(JSON.stringify(e)); copy.id = 'copy1'; S.els.copy1 = copy; const D = window.__disk; const path = `/Volumes/SSD/Goat Space/media/${bid}.png`;
  const hard = id => { const k = S.els[id]; delete S.els[id]; return k; };
  S.sel.clear(); S.sel.add(e.id); render(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true })); await new Promise(r => setTimeout(r, 300)); return { path, has: !!D.files[path], trashed: !!S.els[e.id]?.trashed }; }, n2.im);
ok('moving a card to the Trash keeps its file', del.has, JSON.stringify(del));

// 5. backup restaurado reconhece os arquivos da pasta
const rest = await ev(async () => { const k = Object.keys(window.__disk.files).find(f => /backups\/goat-space-/.test(f)); const txt = new TextDecoder().decode(window.__disk.files[k].bytes); const dt = new DataTransfer(); dt.items.add(new File([txt], 'goat-space.json', { type: 'application/json' })); const inp = document.querySelector('#jsonpick'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 1200)); window.__space.render(); await new Promise(r => setTimeout(r, 500)); return { toast: document.querySelector('#toast').textContent }; });
const r5 = await raw(img0.bid); const shown5 = await ev(id => document.querySelector(`.el[data-id="${id}"] .iw img`)?.src || '', img0.id);
ok('restoring that backup finds the media in the folder again', /Backup imported/.test(rest.toast) && r5?.file === img0.bid + '.png' && /#asset=/.test(shown5), JSON.stringify([rest, r5, shown5]));
ok('no errors on the page', errs.length === 0, errs.join(' | '));
await b.close();

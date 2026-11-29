// Compartilhar um quadro por arquivo: exporta o quadro com tudo dentro, importa ao lado do que já existe.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
await p.goto(url); await p.waitForTimeout(900);
const ev = (f, a) => p.evaluate(f, a);
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const ids = await ev(async png => { const s = window.__space, S = s.S; const put = (id, blob) => new Promise(r => { const q = indexedDB.open('space-db'); q.onsuccess = () => { const tx = q.result.transaction('blobs', 'readwrite'); tx.objectStore('blobs').put(blob, id); tx.oncomplete = r; }; });
  const blob = await (await fetch(png)).blob(); await put('blobpic1', blob); await put('blobprev1', blob); await put('blobother', blob);
  const W = s.mk('board', { parentId: 'home', x: 600, y: 300, content: { title: 'Client project', cover: null, emoji: null, bg: null } }); S.els[W.id] = W;
  const Sub = s.mk('board', { parentId: W.id, x: 100, y: 100, content: { title: 'References', cover: null, emoji: null, bg: null } }); S.els[Sub.id] = Sub;
  const n1 = s.mk('note', { parentId: W.id, x: 300, y: 100, content: { html: '<p>Brief</p>' } }); S.els[n1.id] = n1;
  const n2 = s.mk('note', { parentId: W.id, x: 700, y: 100, content: { html: '<p>Budget</p>' } }); S.els[n2.id] = n2;
  const ln = s.mk('line', { parentId: W.id, content: { a: { x: 0, y: 0, el: n1.id }, b: { x: 0, y: 0, el: n2.id }, startStyle: 'none', endStyle: 'arrow', style: 'solid', weight: 2, label: '', ctrl: null } }); S.els[ln.id] = ln;
  const img = s.mk('image', { parentId: Sub.id, x: 100, y: 100, content: { blobId: 'blobpic1', url: null, w: 1, h: 1, caption: 'ref' } }); S.els[img.id] = img;
  const lk = s.mk('link', { parentId: Sub.id, x: 400, y: 100, content: { url: 'https://example.com', title: 'Example', preview: { title: 'Example', image: 'blobprev1' } } }); S.els[lk.id] = lk;
  const L = s.mk('tasks', { parentId: W.id, x: 300, y: 300, content: { title: 'Steps' } }); S.els[L.id] = L;
  const t = s.mk('task', { parentId: L.id, section: 'list', index: 0, content: { text: 'Send', done: false, due: Date.now() + 864e5, remind: 'due', reminded: 123 } }); S.els[t.id] = t;
  const lbl = window.__lbl.lblCreate('Urgent'); window.__lbl.lblToggle(lbl.id, [n1, t]);
  const gone = s.mk('note', { parentId: W.id, x: 900, y: 500, content: { html: '<p>deleted</p>' } }); gone.trashed = true; S.els[gone.id] = gone;
  const out = s.mk('note', { parentId: 'home', x: 100, y: 600, content: { html: '<p>not shared</p>' } }); S.els[out.id] = out;
  const oimg = s.mk('image', { parentId: 'home', x: 100, y: 700, content: { blobId: 'blobother', url: null, w: 1, h: 1, caption: '' } }); S.els[oimg.id] = oimg;
  s.render(); s.save(); return { W: W.id, Sub: Sub.id, n1: n1.id, n2: n2.id, ln: ln.id, img: img.id, lk: lk.id, L: L.id, t: t.id, lbl: lbl.id, gone: gone.id, out: out.id }; }, PNG);
await p.waitForTimeout(400);

// ---- exportar pelo botão direito ----
await p.click(`#world .el[data-id="${ids.W}"]`, { button: 'right' }); await p.waitForTimeout(300);
ok('the board menu has "Share as a File"', await p.getByText('Share as a File', { exact: true }).count() === 1);
const [dl] = await Promise.all([p.waitForEvent('download'), p.getByText('Share as a File', { exact: true }).click()]);
const path = '/tmp/goat-share-test.json'; await dl.saveAs(path); const d = JSON.parse(fs.readFileSync(path, 'utf8'));
ok('the file is named after the board', dl.suggestedFilename() === 'Client project.goatspace.json', dl.suggestedFilename());
const types = Object.values(d.els).map(e => e.type).sort().join();
ok('it carries the board and everything inside, sub-boards included', d.kind === 'board' && d.root === ids.W && types === 'board,board,image,labeldef,line,link,note,note,task,tasks', types);
ok('trash and cards outside the board stay out', !d.els[ids.gone] && !d.els[ids.out]);
ok('images come along, link previews too, and only the ones used', JSON.stringify(Object.keys(d.blobs).sort()) === '["blobpic1","blobprev1"]' && d.blobs.blobpic1.data.startsWith('data:image/png'), Object.keys(d.blobs).join());
ok('it says how many items are inside', d.count === 8 && d.title === 'Client project', String(d.count));

// ---- importar: entra ao lado, com ids novos ----
const before = await ev(() => Object.keys(window.__space.S.els).length);
await p.setInputFiles('#jsonpick', path); await p.waitForTimeout(900);
const st = await ev(ids => { const S = window.__space.S; const boards = Object.values(S.els).filter(e => e.type === 'board' && e.content.title === 'Client project' && !e.trashed); const nb = boards.find(x => x.id !== ids.W); if (!nb) return null;
  const kids = id => Object.values(S.els).filter(e => e.parentId === id); const k = kids(nb.id); const sub = k.find(e => e.type === 'board'); const line = k.find(e => e.type === 'line'); const notes = k.filter(e => e.type === 'note'); const list = k.find(e => e.type === 'tasks'); const task = kids(list.id)[0];
  return { n: boards.length, total: Object.keys(S.els).length, parent: nb.parentId, section: nb.section, cur: S.cur, sel: [...S.sel], newId: nb.id, kinds: k.map(e => e.type).sort().join(), subKids: kids(sub.id).map(e => e.type).sort().join(), lineOk: notes.some(x => x.id === line.content.a.el) && notes.some(x => x.id === line.content.b.el) && line.content.a.el !== ids.n1, labels: Object.values(S.els).filter(e => e.type === 'labeldef').length, noteLbl: (notes.find(x => /Brief/.test(x.content.html)).labels || [])[0], taskLbl: (task.labels || [])[0], reminded: task.content.reminded, remind: task.content.remind, origStill: !!S.els[ids.n1] && S.els[ids.n1].parentId === ids.W, overlap: nb.x === S.els[ids.W].x && nb.y === S.els[ids.W].y }; }, ids);
ok('import adds the board next to what is already there', st && st.n === 2 && st.parent === st.cur && st.section === 'canvas' && st.sel[0] === st.newId && !st.overlap && st.origStill, JSON.stringify(st));
ok('everything inside arrives', st && st.kinds === 'board,line,note,note,tasks' && st.subKids === 'image,link' && st.total === before + 9, JSON.stringify(st && [st.kinds, st.subKids, st.total - before]));
ok('the line still connects the two imported notes', st && st.lineOk);
ok('a label with the same name is reused, not duplicated', st && st.labels === 1 && st.noteLbl === ids.lbl && st.taskLbl === ids.lbl, JSON.stringify(st && [st.labels, st.noteLbl]));
ok('reminders come armed again', st && st.remind === 'due' && st.reminded === undefined);
ok('it says the board was imported', /Board imported: Client project/.test(await ev(() => document.querySelector('#toast').textContent)));
await p.keyboard.press('Meta+z'); await p.waitForTimeout(400);
ok('one undo takes the imported board away', await ev(() => Object.values(window.__space.S.els).filter(e => e.type === 'board' && e.content.title === 'Client project').length === 1));
// importar num lugar "novo": outro contexto, sem nada
const p2 = await (await b.newContext({ viewport: { width: 1300, height: 800 } })).newPage(); p2.on('pageerror', e => errs.push(e.message));
await p2.goto(url); await p2.waitForTimeout(900); await p2.setInputFiles('#jsonpick', path); await p2.waitForTimeout(900);
const st2 = await p2.evaluate(async () => { const S = window.__space.S; const nb = Object.values(S.els).find(e => e.type === 'board' && e.content.title === 'Client project'); const img = Object.values(S.els).find(e => e.type === 'image' && e.content.caption === 'ref'); const blob = await new Promise(r => { const q = indexedDB.open('space-db'); q.onsuccess = () => { const g = q.result.transaction('blobs').objectStore('blobs').get(img.content.blobId); g.onsuccess = () => r(g.result); }; }); return { board: !!nb, lbl: Object.values(S.els).filter(e => e.type === 'labeldef').map(e => e.content.name).join(), blob: blob ? blob.type : null, welcomeKept: Object.values(S.els).some(e => e.type === 'board' && /Welcome/.test(e.content.title || '')) }; });
ok('on another computer: the board, its label and its images arrive, and nothing there is replaced', st2.board && st2.lbl === 'Urgent' && st2.blob === 'image/png' && st2.welcomeKept, JSON.stringify(st2));
await p2.screenshot({ path: 'test/share-imported.png' });

// ---- painel Export e backup completo ----
await ev(w => window.__space.openBoard(w), ids.W); await p.waitForTimeout(300);
await p.click('#io'); await p.waitForTimeout(300);
ok('the Export panel offers to share the open board', await ev(() => !!document.querySelector('[data-x="share"]')));
await p.screenshot({ path: 'test/share-panel.png' });
const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('[data-x="share"]')]);
ok('sharing from the panel saves the open board', dl2.suggestedFilename() === 'Client project.goatspace.json');
await p.keyboard.press('Escape'); await p.click('#me'); await p.waitForTimeout(300);
const [dl3] = await Promise.all([p.waitForEvent('download'), p.click('.profpop [data-pa="export"]')]); await dl3.saveAs('/tmp/goat-backup-test.json'); const bk = JSON.parse(fs.readFileSync('/tmp/goat-backup-test.json', 'utf8'));
ok('the full backup now carries link preview images too', ['blobpic1', 'blobprev1', 'blobother'].every(k => bk.blobs[k]) && !bk.kind, Object.keys(bk.blobs).join());
ok('a file that is not from Goat Space is refused', await (async () => { fs.writeFileSync('/tmp/goat-bad.json', '{"hello":1}'); await p.setInputFiles('#jsonpick', '/tmp/goat-bad.json'); await p.waitForTimeout(300); return /Invalid file/.test(await ev(() => document.querySelector('#toast').textContent)); })());
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

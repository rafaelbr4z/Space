// Zoom nítido: acima de 100% o quadro não fica numa camada guardada (no WebKit do app instalado ela é pintada em 100% e esticada, e o texto borra).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(url); await p.waitForTimeout(1000);
const wc = () => p.evaluate(() => ({ z: document.querySelector('#zpct').textContent, wc: getComputedStyle(document.querySelector('#world')).willChange }));
let s = await wc(); ok('at 100% the board keeps its cached layer (dragging stays light)', s.z === '100%' && s.wc === 'transform', JSON.stringify(s));
for (let i = 0; i < 8; i++) { await p.click('#zin'); await p.waitForTimeout(40); }
s = await wc(); ok('at 300% the cached layer is dropped, so the board is drawn sharp at that size', s.z === '300%' && s.wc === 'auto', JSON.stringify(s));
await p.click('#zpct'); await p.waitForTimeout(80); await p.click('#zin'); await p.waitForTimeout(80);
s = await wc(); ok('one step above 100% is already sharp', s.z === '120%' && s.wc === 'auto', JSON.stringify(s));
await p.click('#zpct'); await p.waitForTimeout(80); for (let i = 0; i < 3; i++) { await p.click('#zout'); await p.waitForTimeout(40); }
s = await wc(); ok('zoomed out, the layer is back', parseInt(s.z) < 100 && s.wc === 'transform', JSON.stringify(s));
await p.click('#zpct'); await p.waitForTimeout(80);
s = await wc(); ok('back at 100% the layer is back too', s.z === '100%' && s.wc === 'transform', JSON.stringify(s));
// dentro de um quadro com vídeo, link do YouTube e coluna colorida: nada no quadro pode virar camada de composição
const lay = await p.evaluate(async () => { const { S, mk, render, save, commit } = window.__space; commit();
  const add = (type, content, extra) => { const e = mk(type, { content }); Object.assign(e, { parentId: S.root, section: 'canvas' }, extra); S.els[e.id] = e; return e; };
  const blob = new Blob([new Uint8Array(2000)], { type: 'video/mp4' }); const idb = indexedDB.open('space-db'); await new Promise(r => { idb.onsuccess = () => { const t = idb.result.transaction('blobs', 'readwrite'); t.objectStore('blobs').put(blob, 'vid1'); t.oncomplete = r; }; });
  const v = add('file', { blobId: 'vid1', name: 'take.mp4', size: 2000, mime: 'video/mp4', kind: 'video' }, { x: 3000, y: 3000 });
  const va = add('file', { blobId: 'vid1', name: 'loop.mp4', size: 2000, mime: 'video/mp4', kind: 'video', autoplay: true }, { x: 3000, y: 3600, trashed: true });
  const l = add('link', { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', title: 'Clip', preview: { host: 'youtube.com', provider: 'YouTube', image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfz0AEAAUQAYB6mWxNAAAAAElFTkSuQmCC', title: 'Clip', fetchedAt: Date.now() } }, { x: 3400, y: 3000 });
  const col = add('column', { title: 'Tinted', collapsed: false }, { x: 3800, y: 3000, color: '#4ebafd' });
  const tl = mk('tasks', { content: { title: 'Steps' } }); Object.assign(tl, { parentId: col.id, section: 'list', index: 0 }); S.els[tl.id] = tl; const tk = mk('task', { content: { text: 'Visible task', done: false } }); Object.assign(tk, { parentId: tl.id, section: 'list', index: 0 }); S.els[tk.id] = tk;
  render(); await new Promise(r => setTimeout(r, 400));
  const bad = []; document.querySelectorAll('#world, #world *').forEach(n => { const cs = getComputedStyle(n); const why = []; if (n.tagName === 'VIDEO' || n.tagName === 'IFRAME') why.push(n.tagName); if ((cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== 'none')) why.push('backdrop-filter'); if (/transform|opacity|filter/.test(cs.willChange) && n.id !== 'world') why.push('will-change'); if (/3d|translateZ/.test(n.style.transform || '')) why.push('3d'); if (why.length) bad.push((n.className || n.id || n.tagName) + ': ' + why.join(',')); });
  const vn = document.querySelector(`.el[data-id="${v.id}"]`); const tx = document.querySelector(`.el[data-id="${tl.id}"] .tx`); const tc = getComputedStyle(tx).color.match(/\d+/g).map(Number); const head = getComputedStyle(document.querySelector(`.el[data-id="${col.id}"] .ct`)).color.match(/\d+/g).map(Number);
  return { bad, vp: !!vn.querySelector('.vp .play'), play: !!document.querySelector(`.el[data-id="${l.id}"] .play`), dark: document.documentElement.dataset.theme || matchMedia('(prefers-color-scheme: dark)').matches, taskLum: tc[0] + tc[1] + tc[2], headLum: head[0] + head[1] + head[2], cardBg: getComputedStyle(document.querySelector(`.el[data-id="${tl.id}"]`)).backgroundColor, vid: v.id }; });
ok('a board with a video file, a YouTube link and a column has nothing that forces a layer', lay.bad.length === 0 && lay.vp && lay.play, JSON.stringify([lay.bad, lay.vp, lay.play]));
const tb = lay.cardBg.match(/\d+/g).map(Number); const cardLum = tb[0] + tb[1] + tb[2];
ok('inside a coloured column the to-do text keeps the theme colour (readable), the column title stays dark', Math.abs(lay.taskLum - cardLum) > 250 && lay.headLum < 150, JSON.stringify([lay.taskLum, cardLum, lay.headLum]));
await p.evaluate(async id => { document.querySelector(`.el[data-id="${id}"] .vp .play`).click(); await new Promise(r => setTimeout(r, 300)); }, lay.vid);
const playing = await p.evaluate(id => !!document.querySelector(`.el[data-id="${id}"] video`), lay.vid);
await p.evaluate(async id => { const v = document.querySelector(`.el[data-id="${id}"] video`); v.pause(); await new Promise(r => setTimeout(r, 100)); document.querySelector('#zin').click(); await new Promise(r => setTimeout(r, 300)); }, lay.vid);
const after = await p.evaluate(id => ({ video: !!document.querySelector(`.el[data-id="${id}"] video`), vp: !!document.querySelector(`.el[data-id="${id}"] .vp`), z: document.querySelector('#zpct').textContent }), lay.vid);
ok('play shows the real video; zooming in with it paused turns it back into a picture', playing && !after.video && after.vp && parseInt(after.z) > 100, JSON.stringify([playing, after]));
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close();
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); console.log(`\n${res.filter(r => r[0] === 'PASS').length}/${res.length} passed`);

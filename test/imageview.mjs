// Visualizador de imagem: zoom, arrastar e setas (v0.9.8). Números conferidos no código do Milanote 3.46.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
// quadro com 5 imagens: 2 linhas no canvas, 1 dentro de coluna, 1 no Unsorted; + 1 nota no meio
const ids = await ev(async () => {
  const s = window.__space, S = s.S; const bd = s.mk('board', { x: 600, y: 600, content: { title: 'Imgs', cover: null, emoji: null, bg: null } }); S.els[bd.id] = bd; S.cur = bd.id; S.sel.clear();
  const put = (id, blob) => new Promise((res, rej) => { const rq = indexedDB.open('space-db'); rq.onsuccess = () => { const tx = rq.result.transaction('blobs', 'readwrite'); tx.objectStore('blobs').put(blob, id); tx.oncomplete = res; tx.onerror = rej; }; });
  const mkImg = async (name, color, extra) => { const c = new OffscreenCanvas(1600, 900); const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 1600, 900); x.fillStyle = '#fff'; x.font = 'bold 200px sans-serif'; x.fillText(name, 100, 500); const blob = await c.convertToBlob({ type: 'image/png' }); const bid = 'iv-' + name; await put(bid, blob); const e = s.mk('image', { content: { blobId: bid, url: null, w: 1600, h: 900, caption: name }, ...extra }); S.els[e.id] = e; return e.id; };
  const A = await mkImg('A', '#a33', { x: 60, y: 60 });
  const B = await mkImg('B', '#3a3', { x: 460, y: 80 });      // mesma linha de A (y um pouco diferente)
  const col = s.mk('column', { x: 860, y: 60, content: { title: 'Col', collapsed: false } }); S.els[col.id] = col;
  const C = await mkImg('C', '#33a', { parentId: col.id, section: 'list', index: 0 });
  const note = s.mk('note', { x: 60, y: 400, content: { html: '<p>not an image</p>' } }); S.els[note.id] = note;
  const D = await mkImg('D', '#a3a', { x: 460, y: 420 });     // segunda linha
  const E = await mkImg('E', '#aa3', { section: 'inbox', index: 0 });
  s.render(); return { A, B, C, D, E };
});
await p.waitForTimeout(500);
const open = async id => { const r = await ev(id => { const n = document.querySelector(`#world .el[data-id="${id}"] .iw`); const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id); await p.mouse.dblclick(r.x, r.y); await p.waitForTimeout(450); };
const st = () => ev(() => { const m = document.querySelector('#fview'); if (!m) return null; const im = m.querySelector('.ivp img'); const t = new DOMMatrix(getComputedStyle(im).transform); const r = im.getBoundingClientRect(); const v = m.querySelector('.fvc').getBoundingClientRect(); return { z: +m.dataset.zoom, s: +t.a.toFixed(3), tx: Math.round(t.e), ty: Math.round(t.f), name: m.querySelector('.fvt b').textContent, left: Math.round(r.left - v.left), right: Math.round(v.right - r.right), top: Math.round(r.top - v.top), zoomed: m.classList.contains('zoomed'), navs: m.querySelectorAll('.ivnav').length, vw: Math.round(v.width), vh: Math.round(v.height), cx: v.left + v.width / 2, cy: v.top + v.height / 2 }; });
const settle = async () => { await p.waitForTimeout(60); await p.waitForFunction(() => { const m = document.querySelector('#fview'); return !m || !m.dataset.anim; }, null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(60); };

await open(ids.A);
let s = await st();
ok('double-click opens the image at 100% (fit), centred', s && s.s === 1 && s.tx === 0 && s.ty === 0 && !s.zoomed, JSON.stringify(s));
ok('viewer uses the whole window', s.vw > 1200 && s.vh > 700, s.vw + 'x' + s.vh);
ok('prev/next arrows shown (board has 5 images)', s.navs === 2);
// + : passos da curva focal do Milanote
const steps = []; for (let i = 0; i < 5; i++) { await p.keyboard.press('='); await settle(); steps.push((await st()).s); }
ok('+ steps follow the Milanote focal curve 1.231 → 1.6 → 2.286 → 4 → 4', JSON.stringify(steps) === JSON.stringify([1.231, 1.6, 2.286, 4, 4]), steps.join(' '));
s = await st(); ok('max zoom is 4×, still centred', s.s === 4 && s.tx === 0 && s.ty === 0 && s.zoomed, JSON.stringify([s.s, s.tx, s.ty]));
// arrastar
await p.mouse.move(s.cx, s.cy); await p.mouse.down(); await p.mouse.move(s.cx + 300, s.cy + 100, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(100);
let s2 = await st(); ok('drag pans the zoomed image', s2.tx === 300 && s2.ty === 100, s2.tx + ',' + s2.ty);
await p.mouse.move(s.cx, s.cy); await p.mouse.down(); await p.mouse.move(s.cx + 9000, s.cy, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(100);
s2 = await st(); ok('pan stops at the image edge (no empty gap)', s2.left === 0 && s2.tx > 300, 'left gap ' + s2.left);
// roda sem modificador = mover
await p.mouse.move(s.cx, s.cy); await p.mouse.wheel(200, 0); await p.waitForTimeout(100);
let s3 = await st(); ok('plain wheel pans when zoomed', s3.tx === s2.tx - 200, s3.tx + ' vs ' + s2.tx);
// − e 0
await p.keyboard.press('-'); await settle(); s = await st();
ok('− steps back to 2.286 and keeps the pan inside the edges', s.s === 2.286 && s.left <= 0 && s.right <= 0, JSON.stringify([s.s, s.left, s.right]));
await p.keyboard.press('0'); await settle(); s = await st();
ok('0 resets to 100% and re-centres', s.s === 1 && s.tx === 0 && s.ty === 0 && !s.zoomed, JSON.stringify([s.s, s.tx, s.ty]));
// ⌘+roda: aproximar mira o cursor
const px = s.cx + 200, py = s.cy - 100; await p.mouse.move(px, py);
const before = await ev(([x, y]) => { const im = document.querySelector('#fview .ivp img'); const r = im.getBoundingClientRect(); return [(x - r.left) / r.width, (y - r.top) / r.height]; }, [px, py]);
await p.keyboard.down('Meta'); for (let i = 0; i < 4; i++) await p.mouse.wheel(0, -100); await p.keyboard.up('Meta'); await p.waitForTimeout(150);
const after = await ev(([x, y]) => { const im = document.querySelector('#fview .ivp img'); const r = im.getBoundingClientRect(); return [(x - r.left) / r.width, (y - r.top) / r.height]; }, [px, py]);
s = await st(); ok('⌘+wheel zooms in toward the cursor (point under the cursor stays put)', s.s > 1.5 && Math.abs(before[0] - after[0]) < 0.005 && Math.abs(before[1] - after[1]) < 0.005, s.s + ' ' + before.map(n => n.toFixed(3)) + ' → ' + after.map(n => n.toFixed(3)));
await p.keyboard.down('Meta'); for (let i = 0; i < 12; i++) await p.mouse.wheel(0, 100); await p.keyboard.up('Meta'); await p.waitForTimeout(150);
s = await st(); ok('⌘+wheel out returns to 100%, centred, never below', s.s === 1 && s.tx === 0 && s.ty === 0, JSON.stringify([s.s, s.tx, s.ty]));
await p.mouse.wheel(0, 300); await p.waitForTimeout(80); s = await st(); ok('plain wheel does nothing at 100%', s.s === 1 && s.ty === 0);
// setas: ordem de leitura A B C(coluna) D E(unsorted), dando a volta
const seq = [(await st()).name]; for (let i = 0; i < 5; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(350); seq.push((await st()).name); }
ok('→ walks the board in reading order: A B C(column) D E(Unsorted) and wraps to A', seq.join('') === 'ABCDEA', seq.join(' '));
await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(350); ok('← from the first wraps to the last', (await st()).name === 'E');
await p.keyboard.press('ArrowUp'); await p.waitForTimeout(350); ok('↑ = previous, ↓ = next', (await st()).name === 'D' && (await (async () => { await p.keyboard.press('ArrowDown'); await p.waitForTimeout(350); return (await st()).name; })()) === 'E');
await p.keyboard.press('='); await settle(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(350); s = await st();
ok('next image opens at 100% even if the last one was zoomed', s.name === 'A' && s.s === 1 && !s.zoomed, JSON.stringify([s.name, s.s]));
ok('navigating selects the image on the board', await ev(id => { const S = window.__space.S; return S.sel.size === 1 && S.sel.has(id); }, ids.A));
await p.click('#fview .ivnav.next'); await p.waitForTimeout(350); ok('arrow buttons work', (await st()).name === 'B');
await p.keyboard.press('='); await settle(); await p.screenshot({ path: '/tmp/space-test-iv-zoom.png' });
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
ok('Esc closes the viewer', (await st()) === null);
ok('board arrows nudge again after closing (viewer no longer eats keys)', await (async () => { const x0 = await ev(id => window.__space.S.els[id].x, ids.B); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(100); return (await ev(id => window.__space.S.els[id].x, ids.B)) > x0; })());
// imagem sozinha: sem setas
await ev(() => { const s = window.__space, S = s.S; const bd = s.mk('board', { x: 900, y: 900, content: { title: 'One', cover: null, emoji: null, bg: null } }); S.els[bd.id] = bd; S.cur = bd.id; S.sel.clear(); const e = s.mk('image', { x: 60, y: 60, content: { blobId: 'iv-A', url: null, w: 1600, h: 900, caption: 'solo' } }); S.els[e.id] = e; s.render(); window.__solo = e.id; });
await p.waitForTimeout(300); await open(await ev(() => window.__solo)); s = await st();
ok('single image: no arrows, arrow keys do nothing', s.navs === 0 && (await (async () => { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200); return (await st()).name; })()) === 'solo');
await p.screenshot({ path: '/tmp/space-test-iv-fit.png' }); await p.keyboard.press('Escape');
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close();
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

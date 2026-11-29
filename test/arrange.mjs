// Enquadrar com F / D e a barra flutuante de organizar (pedidos do Braz, inspirados no Spaces do Magnific).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
const ids = await ev(() => { const s = window.__space, S = s.S;
  const put = (type, parent, x, y, content) => { const e = s.mk(type, { parentId: parent, x, y, z: 5, content }); S.els[e.id] = e; return e.id; };
  const W = put('board', 'home', 2600, 2600, { title: 'Work', cover: null, emoji: null, bg: null });
  const N = [[100, 100], [520, 130], [140, 420], [600, 400]].map(([x, y], i) => put('note', W, x, y, { html: '<p>note ' + (i + 1) + '</p>' }));
  const B = put('board', W, 1500, 900, { title: 'Far', cover: null, emoji: null, bg: null });
  S.cur = W; S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); return { W, N, B }; });
await p.waitForTimeout(200);
const pos = () => ev(ns => ns.map(id => { const e = window.__space.S.els[id]; const n = document.querySelector(`#world .el[data-id="${id}"]`); return { x: e.x, y: e.y, w: n.offsetWidth, h: n.offsetHeight }; }), ids.N);
const sel = async list => { await ev(l => { const s = window.__space; s.S.sel = new Set(l); s.render(); }, list); await p.waitForTimeout(120); };
const bar = () => ev(() => { const q = document.querySelector('#selbar'); if (!q || q.hidden) return null; const r = q.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, cx: r.left + r.width / 2, labels: [...q.querySelectorAll('button span')].map(x => x.textContent).join(',') }; });
const box = list => ev(l => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; l.forEach(id => { const r = document.querySelector(`#world .el[data-id="${id}"]`).getBoundingClientRect(); x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }); return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; }, list);
const reset = async () => { await ev(ns => { const s = window.__space; [[100, 100], [520, 130], [140, 420], [600, 400]].forEach(([x, y], i) => { s.S.els[ns[i]].x = x; s.S.els[ns[i]].y = y; }); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); }, ids.N); await p.waitForTimeout(120); };
const view = () => ev(() => { const v = window.__space.view(); return { x: v.x, y: v.y, z: v.z }; });

// 1. quando aparece
ok('no selection: no floating bar', !(await bar()));
await sel([ids.N[0]]); ok('one card selected: no floating bar', !(await bar()));
await sel(ids.N); let br = await bar(), bx = await box(ids.N);
ok('two or more cards selected: the bar appears above the selection, centred', !!br && br.labels === 'Row,Column,Grid,Tidy,Connect' && br.b <= bx.y0 && bx.y0 - br.b <= 20 && Math.abs(br.cx - bx.cx) <= 2, JSON.stringify(br) + ' ' + JSON.stringify(bx));
await p.screenshot({ path: '/tmp/space-test-selbar.png' });
// 2. Row
await p.click('#selbar [data-arr=row]'); await p.waitForTimeout(450); let q = await pos();
const byX = q.slice().sort((a, c) => a.x - c.x);
ok('Row: side by side, same top, 40 px apart, in left-to-right order', q.every(o => o.y === 100) && byX.every((o, i) => i === 0 || o.x - (byX[i - 1].x + byX[i - 1].w) === 40) && byX[0].x === 100 && q[0].x < q[2].x && q[2].x < q[1].x && q[1].x < q[3].x, JSON.stringify(q));
ok('the selection stays and the bar follows it', (await ev(() => window.__space.S.sel.size)) === 4 && !!(await bar()));
await p.keyboard.press('Control+z'); await p.waitForTimeout(250); q = await pos();
ok('one undo puts everything back', q[1].x === 520 && q[1].y === 130 && q[3].y === 400, JSON.stringify(q));
// 3. Column
await sel(ids.N); await p.click('#selbar [data-arr=column]'); await p.waitForTimeout(450); q = await pos();
const byY = q.slice().sort((a, c) => a.y - c.y);
ok('Column: stacked, same left, 40 px apart (snapped to the grid), top-to-bottom order', q.every(o => o.x === 100) && byY.every((o, i) => i === 0 || (g => g >= 40 && g < 50)(o.y - (byY[i - 1].y + byY[i - 1].h))) && q[0].y < q[1].y && q[1].y < q[3].y && q[3].y < q[2].y, JSON.stringify(q));
// 4. Grid
await reset(); await sel(ids.N); await p.click('#selbar [data-arr=grid]'); await p.waitForTimeout(450); q = await pos();
ok('Grid: four cards become 2 × 2 in reading order', q[0].x === 100 && q[0].y === 100 && q[1].x === 480 && q[1].y === 100 && q[2].x === 100 && q[3].x === 480 && q[2].y === q[3].y && q[2].y - (100 + Math.max(q[0].h, q[1].h)) >= 40, JSON.stringify(q));
// 5. Tidy
await reset(); await sel(ids.N); await p.click('#selbar [data-arr=tidy]'); await p.waitForTimeout(450); q = await pos();
ok('Tidy: keeps the two rows, aligns each row and evens the gaps', q[0].y === 100 && q[1].y === 100 && q[0].x === 100 && q[1].x === 480 && q[2].y === q[3].y && q[2].x === 100 && q[3].x === 480 && q[2].y > 100, JSON.stringify(q));
// 6. Connect
const l0 = await ev(() => Object.values(window.__space.S.els).filter(e => e.type === 'line' && !e.trashed).length);
await p.click('#selbar [data-arr=connect]'); await p.waitForTimeout(300);
const l1 = await ev(() => Object.values(window.__space.S.els).filter(e => e.type === 'line' && !e.trashed).length);
ok('Connect draws lines between the selected cards', l1 > l0, l0 + ' → ' + l1);
await p.keyboard.press('Control+z'); await p.waitForTimeout(200);
// 7. some ao arrastar, ao editar e com cartão travado; volta depois
await reset(); await sel(ids.N); bx = await box([ids.N[0]]);
await p.mouse.move(bx.x0 + 40, bx.y0 + 14); await p.mouse.down(); await p.mouse.move(bx.x0 + 80, bx.y0 + 60, { steps: 5 }); const during = await bar(); await p.mouse.up(); await p.waitForTimeout(250);
ok('the bar hides while dragging and comes back after', !during && !!(await bar()));
await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(150);
ok('clicking empty canvas clears the selection and the bar', !(await bar()));
// 8. seleção com o laço
await reset(); await p.mouse.move(150, 110); await p.mouse.down(); await p.mouse.move(400, 300, { steps: 6 }); await p.mouse.move(1150, 640, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(250);
ok('selecting with the marquee shows the bar too', (await ev(() => window.__space.S.sel.size)) >= 2 && !!(await bar()), 'sel=' + await ev(() => window.__space.S.sel.size));
// 9. acompanha o zoom
const b1 = await bar(); await ev(() => { const s = window.__space; const v = s.view(); v.x += 150; v.y += 90; s.applyView(); }); await p.waitForTimeout(100); const b2 = await bar();
ok('the bar follows the board when it is panned', !!b1 && !!b2 && Math.abs((b2.cx - b1.cx) - 150) <= 2 && Math.abs((b2.t - b1.t) - 90) <= 2, JSON.stringify([b1?.cx, b2?.cx, b1?.t, b2?.t]));

// 10. F e D
await reset(); await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await sel([ids.N[3]]); const v0 = await view();
await p.keyboard.press('f'); await p.waitForTimeout(120); const mid = await view(); await p.waitForTimeout(450); const v1 = await view(); bx = await box([ids.N[3]]);
const vis = await ev(() => { const t = document.querySelector('#tools').getBoundingClientRect(), h = document.querySelector('#hdr').getBoundingClientRect(); return { l: t.right, t: h.bottom, r: innerWidth, b: innerHeight }; });
ok('F zooms to the selected card: centred in the free area, zoomed in (max 150%)', Math.abs(bx.cx - (vis.l + vis.r) / 2) <= 3 && Math.abs(bx.cy - (vis.t + vis.b) / 2) <= 3 && Math.abs(v1.z - 1.5) < 1e-6, JSON.stringify({ bx, v1 }));
ok('the zoom is animated (a frame in between)', mid.z > v0.z && mid.z < v1.z, [v0.z, mid.z, v1.z].join(' → '));
await sel(ids.N); await p.keyboard.press('f'); await p.waitForTimeout(500); bx = await box(ids.N);
ok('F with several cards frames all of them with a margin', bx.x0 >= vis.l + 60 && bx.x1 <= vis.r - 60 && bx.y0 >= vis.t + 60 && bx.y1 <= vis.b - 60 && Math.abs(bx.cx - (vis.l + vis.r) / 2) <= 3, JSON.stringify(bx));
await p.keyboard.press('d'); await p.waitForTimeout(500); const all = await box([...ids.N, ids.B]);
ok('D shows the whole board', all.x0 >= vis.l && all.x1 <= vis.r && all.y0 >= vis.t && all.y1 <= vis.b && !(await ev(() => window.__space.S.draw)), JSON.stringify(all));
await p.keyboard.press('Escape'); await p.mouse.click(1250, 880); await p.waitForTimeout(100); await sel([ids.N[0]]); await p.keyboard.press('f'); await p.waitForTimeout(450); await p.keyboard.press('Escape'); await p.mouse.click(1380, 890); await p.waitForTimeout(150);
await p.keyboard.press('f'); await p.waitForTimeout(500); const all2 = await box([...ids.N, ids.B]);
ok('F with nothing selected also shows the whole board', (await ev(() => window.__space.S.sel.size)) === 0 && all2.x0 >= vis.l && all2.x1 <= vis.r && all2.y0 >= vis.t && all2.y1 <= vis.b, JSON.stringify(all2));
// digitando, F e D são letras
bx = await box([ids.N[1]]); await p.mouse.dblclick(bx.cx, bx.cy); await p.waitForTimeout(200); const vz = await view(); await p.keyboard.type(' fd'); await p.waitForTimeout(300); const vz2 = await view(); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
ok('while typing, F and D are just letters', JSON.stringify(vz) === JSON.stringify(vz2) && await ev(id => /fd/.test(window.__space.S.els[id].content.html), ids.N[1]));
await p.keyboard.press('Escape'); await p.mouse.click(1380, 890); await p.keyboard.press('Shift+D'); await p.waitForTimeout(200);
ok('Shift+D still opens draw mode', await ev(() => !!window.__space.S.draw)); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

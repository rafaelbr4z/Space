// Empurrar vizinhos, versão nova (Milanote 3.46, components/collision com "layout intent").
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
await p.goto(url); await p.waitForTimeout(900);
const ev = (f, a) => p.evaluate(f, a);
const board = () => ev(() => { const s = window.__space, S = s.S; const W = s.mk('board', { parentId: 'home', x: 2400, y: 2400, content: { title: 'P' + Math.random(), cover: null, emoji: null, bg: null } }); S.els[W.id] = W; S.cur = W.id; S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); return W.id; });
const note = (W, x, y, html, extra = {}) => ev(([W, x, y, html, extra]) => { const s = window.__space; const n = s.mk('note', { parentId: W, x, y, z: 2, content: { html }, ...extra }); s.S.els[n.id] = n; s.render(); return n.id; }, [W, x, y, html, extra]);
const line = (W, a, b2) => ev(([W, a, b2]) => { const s = window.__space; const l = s.mk('line', { parentId: W, content: { a, b: b2, startStyle: 'none', endStyle: 'none', style: 'solid', weight: 2, label: '', ctrl: null } }); s.S.els[l.id] = l; s.render(); return l.id; }, [W, a, b2]);
const box = ids => ev(ids => ids.map(id => { const e = window.__space.S.els[id]; const n = document.querySelector(`#world .el[data-id="${id}"]`); return { y: e.y, h: n ? n.offsetHeight : 0, top: n ? parseFloat(n.style.top) : null }; }), ids);
const grow = (pairs) => ev(pairs => { const s = window.__space; s.commit(); pairs.forEach(([id, n]) => { s.S.els[id].content.html = Array.from({ length: n }, (_, i) => `<p>line ${i + 1}</p>`).join(''); }); s.render(); s.save(); }, pairs);
const noOverlap = r => r.every((x, i) => i === 0 || x.y >= r[i - 1].y + r[i - 1].h);
const wait = ms => p.waitForTimeout(ms);

// 1. um cartão cresce: o de baixo desce mantendo o espaço; encolhe: volta
let W = await board(); const a = await note(W, 200, 100, '<p>A</p>'), bb = await note(W, 200, 160, '<p>B</p>'), far = await note(W, 700, 160, '<p>far</p>'); await wait(350);
const b0 = await box([a, bb, far]); await grow([[a, 4]]); await wait(400); let r = await box([a, bb, far]);
ok('a growing card pushes the one below and keeps the space between them', r[1].y > b0[1].y && Math.round((r[1].y - (r[0].y + r[0].h) - 4) / 10) === Math.round((b0[1].y - (b0[0].y + b0[0].h) - 4) / 10) && r[1].top === r[1].y, JSON.stringify([b0, r]));
ok('a card that is not underneath stays put', r[2].y === b0[2].y);
await grow([[a, 1]]); await wait(400); r = await box([a, bb]);
ok('shrinking pulls it back to where it was', r[1].y === b0[1].y, JSON.stringify(r));

// 2. duas alturas mudam no mesmo desenho: resolvidas juntas, de cima para baixo
W = await board(); const g1 = await note(W, 200, 100, '<p>1</p>'), g2 = await note(W, 200, 160, '<p>2</p>'), g3 = await note(W, 200, 220, '<p>3</p>'); await wait(350);
await grow([[g1, 4], [g2, 3]]); await wait(450); r = await box([g1, g2, g3]);
ok('two cards growing at once: nothing ends up overlapping', noOverlap(r), JSON.stringify(r));
ok('the third card is pushed by the second from where the second landed', r[2].y - (r[1].y + r[1].h) <= 20 && r[2].y - (r[1].y + r[1].h) >= 10, JSON.stringify(r));
const saved = JSON.stringify(r.map(x => x.y));
// 3. desfazer e refazer não empurram de novo
await p.keyboard.press('Meta+z'); await wait(450); r = await box([g1, g2, g3]);
ok('undo returns every card to its exact place', JSON.stringify(r.map(x => x.y)) === '[100,160,220]', JSON.stringify(r));
await p.keyboard.press('Meta+Shift+z'); await wait(450); r = await box([g1, g2, g3]);
ok('redo returns to exactly what was saved, no second push', JSON.stringify(r.map(x => x.y)) === saved, JSON.stringify(r) + ' vs ' + saved);
await grow([[g1, 6]]); await wait(450); r = await box([g1, g2, g3]);
ok('after undo and redo, pushing still works', noOverlap(r), JSON.stringify(r));

// 4. ⌘↩: o cartão novo cai em cima do de baixo e empurra
W = await board(); const s1 = await note(W, 200, 100, '<p>source</p>'), s2 = await note(W, 200, 160, '<p>below</p>'), s3 = await note(W, 200, 220, '<p>below 2</p>'); await wait(350);
await ev(id => { const s = window.__space; s.S.sel.clear(); s.S.sel.add(id); s.render(); }, s1); await wait(200);
await p.keyboard.press('Meta+Enter'); await wait(600);
const made = await ev(([W, known]) => Object.values(window.__space.S.els).filter(e => e.parentId === W && e.section === 'canvas' && !known.includes(e.id)).map(e => e.id), [W, [s1, s2, s3]]);
r = await box([s1, made[0], s2, s3]);
ok('Cmd+Enter: the new card lands under its source and pushes what was there', made.length === 1 && r[1].y === 160 && noOverlap(r), JSON.stringify(r));
ok('Cmd+Enter: the gap under the new card matches the gap above it', (r[2].y - (r[1].y + r[1].h)) === (r[1].y - (r[0].y + r[0].h)), JSON.stringify(r));
await p.keyboard.type('one'); await p.keyboard.press('Enter'); await p.keyboard.type('two'); await p.keyboard.press('Enter'); await p.keyboard.type('three'); await wait(450);
r = await box([s1, made[0], s2, s3]);
ok('typing in the new card keeps pushing the ones below', noOverlap(r) && r[1].h > 60, JSON.stringify(r));
await p.keyboard.press('Escape'); await wait(200);

// 5. tremor de até 4 px enquanto se edita não empurra
W = await board(); const w1 = await note(W, 200, 100, '<p>edit me</p>'), w2 = await note(W, 200, 160, '<p>under</p>'); await wait(350);
await p.dblclick(`#world .el[data-id="${w1}"] .body`); await wait(300);
const y0 = (await box([w2]))[0].y;
await ev(id => { document.querySelector(`#world .el[data-id="${id}"] .body`).style.paddingBottom = '3px'; }, w1); await wait(350);
ok('a 3 px wobble while editing moves nothing', (await box([w2]))[0].y === y0, JSON.stringify(await box([w1, w2])));
await ev(id => { document.querySelector(`#world .el[data-id="${id}"] .body`).style.paddingBottom = '33px'; }, w1); await wait(350);
ok('a real change while editing pushes', (await box([w2]))[0].y > y0, JSON.stringify(await box([w1, w2])));
await p.keyboard.press('Escape'); await wait(200);

// 6. linhas
W = await board(); const l1 = await note(W, 200, 100, '<p>L</p>'); const side = await note(W, 700, 100, '<p>side</p>');
const free = await line(W, { x: 200, y: 170, el: null }, { x: 500, y: 170, el: null });
const diag = await line(W, { x: 200, y: 190, el: null }, { x: 500, y: 260, el: null });
const tied = await line(W, { x: 0, y: 0, el: l1 }, { x: 0, y: 0, el: side });
await wait(350); await grow([[l1, 5]]); await wait(450);
const ln = await ev(ids => ids.map(id => { const c = window.__space.S.els[id].content; return [c.a.y, c.b.y]; }), [free, diag, tied]); r = await box([l1]);
ok('a loose horizontal line under the card is pushed down with it', ln[0][0] === ln[0][1] && ln[0][0] >= r[0].y + r[0].h, JSON.stringify([ln, r]));
ok('a slanted line and a line tied to cards are left alone', JSON.stringify(ln[1]) === '[190,260]' && JSON.stringify(ln[2]) === '[0,0]', JSON.stringify(ln));
await grow([[l1, 1]]); await wait(450);
ok('when the card shrinks the line comes back', (await ev(id => window.__space.S.els[id].content.a.y, free)) === 170);

// 7. travado não se mexe; quem já estava por baixo não é empurrado
W = await board(); const k1 = await note(W, 200, 100, '<p>K</p>'), k2 = await note(W, 200, 160, '<p>locked</p>', { locked: true }); await wait(350);
await grow([[k1, 5]]); await wait(400);
ok('a locked card is not pushed', (await box([k2]))[0].y === 160);
W = await board(); const o1 = await note(W, 200, 100, '<p>1</p><p>2</p><p>3</p><p>4</p>'), o2 = await note(W, 220, 130, '<p>on top</p>'); await wait(350);
await grow([[o1, 7]]); await wait(400);
ok('a card that was already overlapping is left where it is', (await box([o2]))[0].y === 130);

// 8. coluna que recebe um cartão cresce e empurra o que está embaixo
W = await board(); const col = await ev(W => { const s = window.__space; const c = s.mk('column', { parentId: W, x: 200, y: 100, z: 1, content: { title: 'Col', collapsed: false } }); s.S.els[c.id] = c; s.render(); return c.id; }, W);
await wait(350); const colB = (await box([col]))[0]; const under = await note(W, 200, colB.y + colB.h + 20, '<p>under the column</p>'); await wait(350);
await ev(col => { const s = window.__space; s.commit(); for (let i = 0; i < 3; i++) { const n = s.mk('note', { parentId: col, section: 'list', index: i, content: { html: '<p>inside ' + i + '</p>' } }); s.S.els[n.id] = n; } s.render(); s.save(); }, col); await wait(450);
r = await box([col, under]);
ok('a column that receives cards pushes what is under it', noOverlap(r) && r[1].y > colB.y + colB.h + 20, JSON.stringify(r));
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const x of res) console.log(x[0], x[1], x[2] ? '— ' + x[2] : '');
const pass = res.filter(x => x[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

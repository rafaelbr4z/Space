// Laço de pais (coluna ↔ quadro): não pode travar o app, não pode mais ser criado, e dados antigos são consertados ao abrir.
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
const within = (ms, pr) => Promise.race([pr, new Promise(r => setTimeout(() => r('HANG'), ms))]);
const setup = () => ev(() => { const s = window.__space, S = s.S; const bd = s.mk('board', { x: 600, y: 600, content: { title: 'T', cover: null, emoji: null, bg: null } }); S.els[bd.id] = bd; S.cur = bd.id; S.sel.clear();
  const col = s.mk('column', { x: 100, y: 100, content: { title: 'Col', collapsed: false } }); S.els[col.id] = col; const x = s.mk('board', { parentId: col.id, section: 'list', index: 0, content: { title: 'Inner X', cover: null, emoji: null, bg: null } }); S.els[x.id] = x;
  const n = s.mk('note', { parentId: col.id, section: 'list', index: 1, content: { html: '<p>inside col</p>' } }); S.els[n.id] = n; const card = s.mk('note', { x: 600, y: 100, content: { html: '<p>card</p>' } }); S.els[card.id] = card; s.render(); return { T: bd.id, col: col.id, x: x.id, n: n.id, card: card.id }; });
let ids = await setup(); await p.waitForTimeout(300);
// 1. arrastar a coluna para cima do quadro que está dentro dela não cria mais o laço
const g = await ev(ids => { const c = document.querySelector(`#world > .el[data-id="${ids.col}"]`).getBoundingClientRect(); const x = document.querySelector(`#world .el[data-id="${ids.x}"]`).getBoundingClientRect(); return { hx: c.left + 60, hy: c.top + 14, bx: x.left + x.width / 2, by: x.top + x.height / 2 }; }, ids);
await p.mouse.move(g.hx, g.hy); await p.mouse.down(); await p.mouse.move(g.hx + 5, g.hy + 20, { steps: 4 }); await p.mouse.move(g.bx, g.by, { steps: 8 }); await p.waitForTimeout(200); await p.mouse.up(); await p.waitForTimeout(300);
let r = await ev(ids => { const S = window.__space.S; return { col: S.els[ids.col].parentId, x: S.els[ids.x].parentId }; }, ids);
ok('dragging a column onto a board inside it no longer makes a parent loop', r.col === ids.T && r.x === ids.col, JSON.stringify(r));
ok('column is still on the board', await ev(ids => !!document.querySelector(`#world > .el[data-id="${ids.col}"]`), ids));
// 2. com o laço já nos dados (como a v0.9.7 deixava): nada trava
await ev(ids => { const S = window.__space.S; S.els[ids.col].parentId = ids.x; S.els[ids.col].section = 'canvas'; window.__space.render(); }, ids); await p.waitForTimeout(200);
await p.click(`#world .el[data-id="${ids.card}"]`, { button: 'right', position: { x: 12, y: 12 } }); await p.waitForTimeout(150);
const t0 = Date.now(); await p.hover('#cmenu [data-a="moveto"]'); const a1 = await within(4000, ev(() => document.querySelectorAll('#cmenu .mtbl [data-mtb]').length));
ok('Move to Board opens with a parent loop in the data (no freeze)', a1 !== 'HANG' && a1 > 0, a1 + ' boards, ' + (Date.now() - t0) + 'ms');
await p.keyboard.press('Escape'); await p.mouse.click(700, 800);
const a2 = await within(4000, (async () => { await p.keyboard.press('Meta+f'); await p.waitForTimeout(200); await p.keyboard.type('inner'); await p.waitForTimeout(300); return ev(() => 1); })());
ok('search works with a parent loop in the data (no freeze)', a2 === 1); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
// 3. ao abrir, o laço é consertado e o conteúdo volta para Home › Unsorted
await ev(() => window.__space.save()); await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(1600);
r = await ev(ids => { const S = window.__space.S; const c = S.els[ids.col], x = S.els[ids.x], n = S.els[ids.n]; return { col: [c.parentId, c.section, c.index], x: x.parentId === ids.col, n: n.parentId === ids.col, fixed: S.loopsFixed }; }, ids);
ok('on open the loop is repaired: column goes to Home › Unsorted with its cards', r.col[0] === 'home' && r.col[1] === 'inbox' && r.x && r.n && r.fixed === 1, JSON.stringify(r));
await p.waitForTimeout(300); ok('toast tells where the recovered cards are', /Recovered hidden cards/.test(await ev(() => document.querySelector('#toast').textContent)));
await ev(() => { const s = window.__space; s.openBoard('home'); s.S.inboxOpen = true; s.render(); }); await p.waitForTimeout(300);
ok('recovered column is visible in Home\'s Unsorted', await ev(ids => !!document.querySelector(`#inbox-list .el[data-id="${ids.col}"]`), ids));
await p.screenshot({ path: '/tmp/space-test-loops.png' });
await p.reload(); await p.waitForTimeout(1200); ok('second open: nothing left to repair', (await ev(() => window.__space.S.loopsFixed)) === 0);
// 4. laço de um elemento só (pai = ele mesmo)
r = await ev(() => { const s = window.__space, S = s.S; const z = s.mk('board', { content: { title: 'Self', cover: null, emoji: null, bg: null } }); z.parentId = z.id; S.els[z.id] = z; const n = window.__repair(); return { n, p: S.els[z.id].parentId, s: S.els[z.id].section }; });
ok('self-parent card is repaired too', r.n === 1 && r.p === 'home' && r.s === 'inbox', JSON.stringify(r));
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close();
for (const x of res) console.log(x[0], x[1], x[2] ? '— ' + x[2] : '');
const pass = res.filter(x => x[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

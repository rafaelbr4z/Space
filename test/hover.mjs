// Hover das ferramentas de criar (CSS medido no Milanote 3.46: .Tool.hoverable:hover.animates-icon .icon) e o arrasto
// da ponta de linha, que às vezes era cancelado pelo arrasto nativo do navegador. Sons de interface: removidos (28/11).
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
  const N = put('note', W, 650, 300, { html: '<p>target</p>' });
  const LN = put('line', W, 0, 0, { a: { x: 150, y: 600, el: null }, b: { x: 350, y: 600, el: null }, arrowA: false, arrowB: true, dashed: false, weight: 2, label: '' });
  S.cur = W; S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); return { W, N, LN }; });
await p.waitForTimeout(200);

// 1. hover: o conteúdo desliza 5 px, o ícone sobe 1 px e inclina -2,25°, com sombra
await p.hover('#tools [data-tool=board]'); await p.waitForTimeout(450);
const hv = await ev(() => { const i = document.querySelector('#tools [data-tool=board] i'), sp = document.querySelector('#tools [data-tool=board] span'); const ci = getComputedStyle(i); const m = new DOMMatrix(ci.transform); return { ti: ci.translate, ts: getComputedStyle(sp).translate, rot: Math.round(Math.atan2(m.b, m.a) * 18000 / Math.PI) / 100, up: m.f, shadow: ci.filter, other: getComputedStyle(document.querySelector('#tools [data-tool=note] i')).transform }; });
ok('hovered tool: content slides 5 px, icon lifts 1 px and tilts -2.25°, with a shadow; other tools stay still', hv.ti === '5px' && hv.ts === '5px' && hv.rot === -2.25 && hv.up === -1 && /drop-shadow/.test(hv.shadow) && hv.other === 'none', JSON.stringify(hv));
await p.screenshot({ path: '/tmp/space-test-toolhover.png', clip: { x: 0, y: 50, width: 200, height: 420 } });
await p.mouse.move(900, 800); await p.waitForTimeout(250);
ok('leaving the tool puts the icon back', await ev(() => { const ci = getComputedStyle(document.querySelector('#tools [data-tool=board] i')); return ci.transform === 'none' && (ci.translate === 'none' || ci.translate === '0px'); }));
ok('the top bar has no sound button and no audio code is loaded', await ev(() => !document.querySelector('#sndbtn') && typeof window.__sndLog === 'undefined'));

// 2. ponta de linha: arrasta até o fim, conecta num cartão ou fica onde foi solta
const handle = async end => { await ev(l => { const s = window.__space; s.S.sel = new Set([l]); s.render(); }, ids.LN); await p.waitForTimeout(150); return ev(end => { const h = document.querySelector(`#lines .hd[data-end="${end}"]`); const r = h.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, end); };
const nr = await ev(id => { const r = document.querySelector(`#world .el[data-id="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, ids.N);
let h = await handle('b'); await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move(h.x + 10, h.y - 10, { steps: 3 }); await p.mouse.move(nr.x, nr.y, { steps: 8 }); await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(250);
ok('dragging a line end onto a card connects it', await ev(({ l, n }) => window.__space.S.els[l].content.b.el === n, { l: ids.LN, n: ids.N }));
let moved = 0;
for (let i = 0; i < 4; i++) { h = await handle('a'); const before = await ev(l => { const c = window.__space.S.els[l].content.a; return [c.x, c.y]; }, ids.LN);
  await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move(h.x + 10, h.y + 10, { steps: 3 }); await p.mouse.move(h.x + 40, h.y + 60, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(200);
  const after = await ev(l => { const c = window.__space.S.els[l].content.a; return [c.x, c.y]; }, ids.LN); if (after[1] - before[1] >= 50) moved++; }
ok('a line end follows the mouse all the way, every time (4 drags)', moved === 4, moved + '/4');
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

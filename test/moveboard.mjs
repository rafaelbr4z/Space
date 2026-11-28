// Move to Board (v0.9.8). Regras conferidas no código do Milanote 3.46 (MoveToBoardMenuPanel, moveElementsToBoardActions).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
// Home > Work (quadro atual), Alpha, Beta (com 1 nota), Gamma (vazio), Old (na lixeira), Alpha > Inner
const ids = await ev(() => { const s = window.__space, S = s.S; S.meta.viewed = {};
  const board = (title, parent, x, color) => { const e = s.mk('board', { parentId: parent, x, y: 900, z: 50, color: color || null, content: { title, cover: null, emoji: null, bg: null } }); S.els[e.id] = e; return e.id; };
  const Work = board('Work', 'home', 100), Alpha = board('Alpha', 'home', 300, '#4ebafd'), Beta = board('Beta', 'home', 500), Gamma = board('Gamma', 'home', 700), Old = board('Old', 'home', 900), Inner = board('Inner', Alpha, 100);
  S.els[Old].trashed = true; const bn = s.mk('note', { parentId: Beta, x: 60, y: 60, z: 1, content: { html: '<p>already here</p>' } }); S.els[bn.id] = bn;
  const bi = s.mk('note', { parentId: Beta, section: 'inbox', index: 0, content: { html: '<p>old unsorted</p>' } }); S.els[bi.id] = bi;
  S.cur = Work; S.sel.clear(); const note = (t, x, y, extra = {}) => { const e = s.mk('note', { x, y, z: x, content: { html: `<p>${t}</p>` }, ...extra }); S.els[e.id] = e; return e.id; };
  const n1 = note('one', 100, 100), n2 = note('two', 500, 140), n3 = note('three', 100, 400), locked = note('locked', 500, 400, { locked: true }), stay = note('stay', 900, 100);
  const line = (a, bb) => { const l = s.mk('line', { z: 99, content: { a: { x: 0, y: 0, el: a }, b: { x: 0, y: 0, el: bb }, startStyle: 'none', endStyle: 'arrow', style: 'solid', weight: 2, label: '', ctrl: null } }); S.els[l.id] = l; return l.id; };
  const l12 = line(n1, n2), l1s = line(n1, stay);
  const sub = board('Sub', Work, 900); S.els[sub].y = 400; const subIn = board('SubInner', sub, 100);
  s.render(); return { Work, Alpha, Beta, Gamma, Old, Inner, n1, n2, n3, locked, stay, l12, l1s, sub, subIn, bn: bn.id, bi: bi.id }; });
await p.waitForTimeout(300);
const sel = a => ev(a => { const s = window.__space; s.S.sel = new Set(a); s.render(); }, a);
const rclick = async id => { await p.click(`#world .el[data-id="${id}"]`, { button: 'right', position: { x: 12, y: 12 } }); await p.waitForTimeout(150); };
const items = () => ev(() => [...document.querySelectorAll('#cmenu > button .lb, #cmenu > .sub > button .lb')].map(x => x.textContent));
const list = () => ev(() => [...document.querySelectorAll('#cmenu .mtbl [data-mtb] .lb')].map(x => x.textContent));
const el = id => ev(id => JSON.parse(JSON.stringify(window.__space.S.els[id])), id);
const openPanel = async () => { await p.click('#cmenu [data-a="moveto"]'); await p.waitForTimeout(150); };

// 1. item no menu
await sel([ids.n1]); await rclick(ids.n1); let it = await items();
ok('menu has Move to Board between Duplicate and Move to Trash', it.indexOf('Move to Board') === it.indexOf('Duplicate') + 1 && it.indexOf('Move to Trash') === it.indexOf('Move to Board') + 1, it.join('|'));
await openPanel();
ok('panel opens with the search field focused, placeholder "Search board..."', await ev(() => { const i = document.querySelector('#cmenu .mtbq'); return document.activeElement === i && i.placeholder === 'Search board...' && getComputedStyle(i.closest('.mtbp')).display === 'flex'; }));
ok('panel is 320 px wide and at most 384 px tall, inside the window', await ev(() => { const r = document.querySelector('#cmenu .mtbp').getBoundingClientRect(); return Math.round(r.width) === 320 && r.height <= 384 && r.right <= innerWidth && r.bottom <= innerHeight && r.left >= 0; }));
let l = await list();
ok('no recent boards: lists boards A–Z (max 20), without current board, Home and trashed ones', l.length <= 20 && [...l].sort((x, y) => x.localeCompare(y)).join() === l.join() && ['Alpha', 'Beta', 'Gamma', 'Inner', 'Sub', 'SubInner'].every(t => l.includes(t)) && !l.includes('Work') && !l.includes('Home') && !l.includes('Old'), l.join(','));
await p.screenshot({ path: '/tmp/space-test-mtb-panel.png' });
// busca
await p.keyboard.type('in'); await p.waitForTimeout(100); l = await list();
ok('search filters by title (prefix matches first)', l.join(',') === 'Inner,SubInner', l.join(','));
ok('typing in the search does not trigger board shortcuts', (await el(ids.n1)).trashed !== true && await ev(() => document.querySelector('#cmenu').style.display !== 'none'));
await p.keyboard.press('Backspace'); await p.keyboard.press('Backspace'); await p.keyboard.type('zzz'); await p.waitForTimeout(100);
ok('no match shows "No boards found"', await ev(() => document.querySelector('#cmenu .mtbe')?.textContent === 'No boards found') && !(await el(ids.n1)).trashed);
for (let i = 0; i < 3; i++) await p.keyboard.press('Backspace'); await p.keyboard.type('bet'); await p.waitForTimeout(100);
// 2. um cartão → topo do Unsorted do destino
const undo0 = await ev(() => window.__space.S.undo.length);
await p.keyboard.press('Enter'); await p.waitForTimeout(250);
let e = await el(ids.n1);
ok('Enter moves the card: single card goes to the top of the board\'s Unsorted', e.parentId === ids.Beta && e.section === 'inbox' && e.index === 0 && (await el(ids.bi)).index === 1, JSON.stringify([e.parentId === ids.Beta, e.section, e.index]));
ok('menu closes and the card leaves the current board', await ev(id => document.querySelector('#cmenu').style.display === 'none' && !document.querySelector(`#world .el[data-id="${id}"]`), ids.n1));
ok('toast "Moved to Beta" with the board name as a button', await ev(() => { const t = document.querySelector('#mtbtoast'); return !!t && t.textContent.replace(/\s+/g, ' ').trim() === 'Moved to Beta' && !!t.querySelector('.mtl'); }));
await p.waitForTimeout(350); await p.screenshot({ path: '/tmp/space-test-mtb-toast.png', clip: { x: 400, y: 780, width: 600, height: 120 } });
let la = await el(ids.l12), lb = await el(ids.l1s);
ok('lines that stay behind are detached from the moved card (free end where it was)', la.content.a.el === null && la.content.b.el === ids.n2 && lb.content.a.el === null && lb.parentId === ids.Work && Math.abs(la.content.a.x - 440) <= 2, JSON.stringify(la.content.a));
ok('one undo step', (await ev(() => window.__space.S.undo.length)) === undo0 + 1);
await ev(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true }))); await p.waitForTimeout(200);
e = await el(ids.n1); la = await el(ids.l12);
ok('⌘Z puts the card and its lines back', e.parentId === ids.Work && e.section === 'canvas' && e.x === 100 && la.content.a.el === ids.n1 && (await el(ids.bi)).index === 0);
// 3. toast: clicar abre o quadro; some em 5 s
await sel([ids.n3]); await rclick(ids.n3); await openPanel(); await p.click('#cmenu [data-mtb="' + ids.Beta + '"]'); await p.waitForTimeout(250);
ok('clicking a board in the list moves the card', (await el(ids.n3)).parentId === ids.Beta && (await el(ids.n3)).index === 0);
await p.waitForTimeout(4200); const still = await ev(() => !!document.querySelector('#mtbtoast.show')); await p.waitForTimeout(1300);
ok('toast stays about 5 s then goes away', still && await ev(() => !document.querySelector('#mtbtoast')));
// recentes
await ev(ids => { const S = window.__space.S; S.meta.viewed = { [ids.Gamma]: 300, [ids.Alpha]: 200, [ids.Work]: 999, home: 1000, [ids.Old]: 500 }; }, ids);
await sel([ids.n1]); await rclick(ids.n1); await openPanel(); l = await list();
ok('with history: only recently viewed boards, newest first (no current, Home, trashed)', l.join(',') === 'Gamma,Alpha', l.join(','));
await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
ok('Esc in the search closes the menu without moving', await ev(() => document.querySelector('#cmenu').style.display === 'none') && (await el(ids.n1)).parentId === ids.Work);
// 4. vários cartões → quadro vazio mantém o desenho, com a linha que liga o grupo
await sel([ids.n2, ids.n1, ids.locked, ids.l12]); await rclick(ids.n1); await openPanel(); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
const a1 = await el(ids.n1), a2 = await el(ids.n2), lk = await el(ids.locked); la = await el(ids.l12); lb = await el(ids.l1s);
ok('↓ + Enter picks the first board (Gamma, empty): group keeps its layout from (50,50)', a1.parentId === ids.Gamma && a1.section === 'canvas' && a1.x === 50 && a1.y === 50 && a2.x === 450 && a2.y === 90, JSON.stringify([a1.x, a1.y, a2.x, a2.y]));
ok('the line joining the group moves with it and stays connected', la.parentId === ids.Gamma && la.content.a.el === ids.n1 && la.content.b.el === ids.n2);
ok('locked card stays; line to a card that stayed is left behind, detached', lk.parentId === ids.Work && lk.x === 500 && lb.parentId === ids.Work && lb.content.a.el === null && lb.content.b.el === ids.stay);
ok('stacking order kept (z restarts at 1)', a1.z === 1 && a2.z === 2 && la.z === 3, [a1.z, a2.z, la.z].join(','));
await ev(id => window.__space.openBoard(id), ids.Gamma); await p.waitForTimeout(300);
ok('destination board shows both cards and the line', await ev(ids => !!document.querySelector(`#world .el[data-id="${ids.n1}"]`) && !!document.querySelector(`#world .el[data-id="${ids.n2}"]`) && document.querySelectorAll('#lines path').length > 0, ids));
await p.screenshot({ path: '/tmp/space-test-mtb-dest.png' });
// 5. vários cartões → quadro com conteúdo: Unsorted na ordem de origem
await sel([ids.n2, ids.n1]); await rclick(ids.n1); await openPanel(); await p.keyboard.type('beta'); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
const b1 = await el(ids.n1), b2 = await el(ids.n2), b3 = await el(ids.n3);
ok('group into a board that has content: top of Unsorted, in source order', b1.section === 'inbox' && b1.index === 0 && b2.index === 1 && b3.index === 2 && b1.parentId === ids.Beta, [b1.index, b2.index, b3.index].join(','));
ok('a line between cards sent to Unsorted stays behind as a free line (Unsorted has no lines)', (await el(ids.l12)).content.a.el === null && (await el(ids.l12)).content.b.el === null);
// 6. quadro não entra nele mesmo; só linha / só travado não mostra o item
await ev(id => window.__space.openBoard(id), ids.Work); await p.waitForTimeout(300);
await sel([ids.sub]); await rclick(ids.sub); await openPanel(); await p.keyboard.type('sub'); await p.waitForTimeout(100); l = await list();
ok('a board cannot be moved into itself or its sub-boards', l.length === 0 && await ev(() => !!document.querySelector('#cmenu .mtbe')), l.join(','));
await p.keyboard.press('Escape');
await sel([ids.locked]); await rclick(ids.locked); ok('locked card alone: no Move to Board', !(await items()).includes('Move to Board')); await p.keyboard.press('Escape'); await p.mouse.click(700, 700);
ok('moveToBoard ignores lines alone', await ev(ids => { const s = window.__space; const n = s.S.undo.length; const r = window.__mtb.moveToBoard([ids.l1s], ids.Alpha); return r === false && s.S.undo.length === n && s.S.els[ids.l1s].parentId === ids.Work; }, ids));
// 7. arrastar para cima de um quadro segue a mesma regra
const from = await ev(id => { const r = document.querySelector(`#world .el[data-id="${id}"]`).getBoundingClientRect(); return { x: r.left + 20, y: r.top + 14 }; }, ids.stay);
const to = await ev(id => { const r = document.querySelector(`#world .el[data-id="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 30 }; }, ids.sub);
await sel([]); await p.mouse.move(from.x, from.y); await p.mouse.down(); await p.mouse.move(from.x + 30, from.y + 30, { steps: 4 }); await p.mouse.move(to.x, to.y, { steps: 10 }); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(250);
e = await el(ids.stay);
ok('dragging one card onto a board icon: goes to that board\'s Unsorted (same rule)', e.parentId === ids.sub && e.section === 'inbox' && e.index === 0, JSON.stringify([e.parentId === ids.sub, e.section, e.index]));
// 8. painel perto da borda direita abre para a esquerda
await ev(() => { const s = window.__space; const e = s.mk('note', { x: 100, y: 100, content: { html: '<p>edge</p>' } }); s.addEl(e); s.S.sel = new Set([e.id]); s.render(); window.__edge = e.id; });
await ev(() => { const s = window.__space; const v = s.view(); const e = s.S.els[window.__edge]; e.x = Math.round((innerWidth - 380 - v.x) / v.z / 10) * 10; s.render(); }); await p.waitForTimeout(150);
await p.click(`#world .el[data-id="${await ev(() => window.__edge)}"]`, { button: 'right', position: { x: 300, y: 12 } }); await p.waitForTimeout(150); await openPanel();
ok('near the right edge the panel opens to the left and stays on screen', await ev(() => { const r = document.querySelector('#cmenu .mtbp').getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0 && r.width === 320; }));
await p.keyboard.press('Escape');
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close();
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

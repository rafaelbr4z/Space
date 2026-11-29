// Atalho de quadro (alias). Regras conferidas no código do Milanote 3.46 (common/alias, client/element/alias,
// elementActions.createAliasToElement, elementCoreContextMenuItems, breadcrumbAliasUtil).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
// Home > Work (atual): Refs (azul, 2 notas + quadro Deep), Other, coluna Col, nota solta
const ids = await ev(() => { const s = window.__space, S = s.S;
  const put = (type, parent, x, y, content, extra = {}) => { const e = s.mk(type, { parentId: parent, x, y, z: 5, content, ...extra }); S.els[e.id] = e; return e.id; };
  const board = (title, parent, x, y, color) => put('board', parent, x, y, { title, cover: null, emoji: null, bg: null }, { color: color || null });
  const Work = board('Work', 'home', 2000, 2000);
  const Refs = board('Refs', Work, 200, 200, '#4ebafd'), Other = board('Other', Work, 600, 200);
  const n1 = put('note', Refs, 100, 100, { html: '<p>one</p>' }), n2 = put('note', Refs, 500, 100, { html: '<p>two</p>' }), Deep = board('Deep', Refs, 100, 400);
  const Col = put('column', Work, 800, 200, { title: 'Col', collapsed: false }), Loose = put('note', Work, 200, 500, { html: '<p>loose</p>' });
  S.cur = Work; S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render();
  return { Work, Refs, Other, n1, n2, Deep, Col, Loose }; });
await p.waitForTimeout(200);
const rect = id => ev(id => { const n = document.querySelector(`#world .el[data-id="${id}"]`); if (!n) return null; const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 40, l: r.left, t: r.top, w: r.width, h: r.height }; }, id);
const menu = async id => { const r = await rect(id); await p.keyboard.press('Escape'); await p.mouse.click(r.x, r.y, { button: 'right' }); await p.waitForTimeout(150); return ev(() => [...document.querySelectorAll('#cmenu button .lb')].map(x => x.textContent)); };
const act = async a => { await p.click(`#cmenu button[data-a=${a}]`); await p.waitForTimeout(250); };
const aliases = () => ev(() => Object.values(window.__space.S.els).filter(e => e.type === 'alias' && !e.trashed).map(e => ({ id: e.id, linkTo: e.content.linkTo, title: e.content.title, parentId: e.parentId, section: e.section, x: e.x, y: e.y, color: e.color })));
const el = id => ev(id => { const e = window.__space.S.els[id]; return e ? JSON.parse(JSON.stringify(e)) : null; }, id);
const cur = () => ev(() => window.__space.S.cur);
const crumbs = () => ev(() => [...document.querySelectorAll('#crumbs button')].map(x => x.textContent).join(' / ') + ' > ' + document.querySelector('#title').textContent);
const toastTxt = () => ev(() => document.querySelector('#toast').textContent);

// 1. menu do quadro e criar atalho
let m = await menu(ids.Refs);
ok('board menu: Create a Shortcut + Copy a Link, no Find Original', m.includes('Create a Shortcut to This Board') && m.includes('Copy a Link to This Board') && !m.includes('Find Original Board') && m.includes('Duplicate'), m.join('|'));
await act('mkalias');
let al = await aliases(); const A = al[0]?.id; const refs = await el(ids.Refs);
ok('shortcut is created to the right of the original, same top, 40 px apart, selected', al.length === 1 && al[0].linkTo === ids.Refs && al[0].x === refs.x + 140 && al[0].y === refs.y && al[0].parentId === ids.Work && await ev(a => { const S = window.__space.S; return S.sel.size === 1 && S.sel.has(a); }, A), JSON.stringify(al));
const look = id => ev(id => { const n = document.querySelector(`#world .el[data-id="${id}"]`); return { cls: n.className, title: n.querySelector('.bt').textContent, count: n.querySelector('.bn').textContent, bc: n.style.getPropertyValue('--bc'), badge: !!n.querySelector('.alb svg') }; }, id);
let lk = await look(A);
ok('shortcut looks like the original: title, colour, item count, plus the arrow badge', /\bboard\b/.test(lk.cls) && /\balias\b/.test(lk.cls) && lk.title === 'Refs' && lk.count === '3 items' && lk.bc === '#4ebafd' && lk.badge, JSON.stringify(lk));
const box = id => ev(id => { const n = document.querySelector(`#world .el[data-id="${id}"]`); const r = n.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), rz: !!n.querySelector('.rz') }; }, id);
const bA = await box(A), bR = await box(ids.Refs);
ok('selected shortcut has the same box as a board: same size, no resize handle', bA.w === bR.w && bA.h === bR.h && !bA.rz && !bR.rz, JSON.stringify([bA, bR]));
await ev(a => { const s = window.__space; s.S.els[a].w = 260; s.render(); }, A);
ok('a shortcut that was stretched before the fix goes back to the board size', (await box(A)).w === bR.w, JSON.stringify(await box(A)));
await ev(a => { const s = window.__space; delete s.S.els[a].w; s.render(); }, A);
ok('the original has no badge', await ev(id => !document.querySelector(`#world .el[data-id="${id}"] .alb`), ids.Refs));
await p.screenshot({ path: '/tmp/space-test-alias.png' });

// 2. renomear o original: o atalho acompanha
let r;
await ev(id => { const s = window.__space; s.commit(); s.S.els[id].content.title = 'References'; s.render(); }, ids.Refs);
ok('renaming the original renames the shortcut', (await look(A)).title === 'References');
// 3. renomear o atalho: só ele muda; nome vazio volta a acompanhar
r = await rect(A); await p.keyboard.press('Escape'); await p.mouse.click(r.x, r.y); await p.keyboard.press('Enter');
// Enter num atalho selecionado abre o original (como no quadro); volta e renomeia pelo menu
await p.waitForTimeout(200);
ok('Enter on a selected shortcut opens the original board', await cur() === ids.Refs);
await ev(w => window.__space.openBoard(w), ids.Work); await p.waitForTimeout(150);
m = await menu(A);
ok('shortcut menu: Duplicate This Shortcut, Duplicate the Board It Links To, Find Original, Copy a Link, Rename; no Create a Shortcut',
  m.includes('Duplicate This Shortcut') && m.includes('Duplicate the Board It Links To') && m.includes('Find Original Board') && m.includes('Copy a Link to This Board') && m.includes('Rename') && !m.includes('Create a Shortcut to This Board') && !m.includes('Duplicate'), m.join('|'));
await act('rename'); await p.keyboard.press('Control+a'); await p.keyboard.type('My refs'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
ok('renaming the shortcut changes only the shortcut', (await el(A)).content.title === 'My refs' && (await el(ids.Refs)).content.title === 'References' && (await look(A)).title === 'My refs', JSON.stringify((await el(A)).content));
await ev(a => { const s = window.__space; s.commit(); delete s.S.els[a].content.title; s.render(); }, A);
ok('a shortcut without its own name follows the original again', (await look(A)).title === 'References');

// 4. ferramentas do atalho
r = await rect(A); await p.keyboard.press('Escape'); await p.mouse.click(r.x, r.y); await p.waitForTimeout(150);
const tools = await ev(() => [...document.querySelectorAll('#tools [data-tool]')].map(x => x.dataset.tool));
ok('shortcut tools: Color, Icon, Rename (same as a board)', tools.includes('color') && tools.includes('emoji') && tools.includes('rename'), tools.join(','));

// 5. abrir pelo atalho e o caminho no topo
await ev(({ a, o }) => { const s = window.__space; s.S.els[a].parentId = o; s.S.els[a].x = 100; s.S.els[a].y = 100; s.openBoard(o); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); }, { a: A, o: ids.Other }); await p.waitForTimeout(150);
r = await rect(A); await p.mouse.dblclick(r.x, r.y); await p.waitForTimeout(250);
ok('double-click on a shortcut opens the original board', await cur() === ids.Refs);
ok('the path at the top goes through the board where the shortcut lives', (await crumbs()) === 'Home / Work / Other > References', await crumbs());
await p.keyboard.press('Control+u'); await p.waitForTimeout(200);
ok('⌘U goes back to the board of the shortcut', await cur() === ids.Other, await cur());
await ev(w => { const s = window.__space; s.openBoard(w); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); }, ids.Work); await p.waitForTimeout(150);
r = await rect(ids.Refs); await p.mouse.dblclick(r.x, r.y); await p.waitForTimeout(250);
ok('opening by the original icon shows the real path', await cur() === ids.Refs && (await crumbs()) === 'Home / Work > References', await crumbs());
// atalho dentro do próprio original: o caminho não entra em laço
await ev(({ a, rf }) => { const s = window.__space; s.S.els[a].parentId = rf; s.S.els[a].x = 300; s.S.els[a].y = 400; s.openBoard(rf); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); }, { a: A, rf: ids.Refs }); await p.waitForTimeout(150);
r = await rect(A); await p.mouse.dblclick(r.x, r.y); await p.waitForTimeout(250);
ok('shortcut inside its own board: no loop, real path is used', await cur() === ids.Refs && (await crumbs()) === 'Home / Work > References', await crumbs());

// 6. duplicar a cópia de verdade com o atalho dentro do original (não pode travar)
m = await menu(A); await act('dupboard');
const copy = await ev(rf => { const S = window.__space.S; const c = Object.values(S.els).find(e => e.type === 'board' && e.parentId === rf && e.content.title === 'References'); if (!c) return null; const kids = Object.values(S.els).filter(k => k.parentId === c.id); return { id: c.id, color: c.color, kids: kids.map(k => k.type).sort().join(','), sel: S.sel.has(c.id), copies: Object.values(S.els).filter(e => e.type === 'board' && e.parentId === rf && e.content.title === 'References').length }; }, ids.Refs);
ok('Duplicate the Board It Links To makes a real board with everything inside, next to the shortcut', !!copy && copy.color === '#4ebafd' && copy.kids === 'alias,board,note,note' && copy.sel && copy.copies === 1, JSON.stringify(copy));
ok('the original keeps its own content', (await ev(rf => Object.values(window.__space.S.els).filter(k => k.parentId === rf && !k.trashed).length, ids.Refs)) === 5);
await p.keyboard.press('Control+z'); await p.waitForTimeout(200);
ok('one undo removes the copy', await ev(rf => !Object.values(window.__space.S.els).some(e => e.type === 'board' && e.parentId === rf && e.content.title === 'References' && !e.trashed), ids.Refs));

// 7. soltar um cartão sobre o atalho manda para o original
await ev(({ a, w }) => { const s = window.__space; s.S.els[a].parentId = w; s.S.els[a].x = 400; s.S.els[a].y = 400; s.openBoard(w); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); }, { a: A, w: ids.Work }); await p.waitForTimeout(150);
let from = await rect(ids.Loose), to = await rect(A);
await p.mouse.move(from.l + 30, from.t + 12); await p.mouse.down(); await p.mouse.move(from.l + 60, from.t + 40, { steps: 4 }); await p.mouse.move(to.x, to.y, { steps: 10 }); await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(250);
let loose = await el(ids.Loose);
ok('dropping a card on a shortcut moves it into the original board', loose.parentId === ids.Refs && (await toastTxt()).includes('References'), loose.parentId + ' ' + loose.section + ' ' + await toastTxt());
// arrastar o original para cima do próprio atalho não coloca o quadro dentro dele mesmo
from = await rect(ids.Refs); to = await rect(A);
await p.mouse.move(from.x, from.y); await p.mouse.down(); await p.mouse.move(from.x + 30, from.y + 30, { steps: 4 }); await p.mouse.move(to.x, to.y, { steps: 10 }); await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(250);
const refs2 = await el(ids.Refs);
ok('dragging the original onto its own shortcut does not put the board inside itself', refs2.parentId === ids.Work && refs2.section === 'canvas', refs2.parentId + ' ' + refs2.section);

// 8. ⌘D duplica o atalho
await ev(rf => { const s = window.__space; s.S.els[rf].x = 200; s.S.els[rf].y = 200; s.S.sel.clear(); s.render(); }, ids.Refs); await p.waitForTimeout(120);
r = await rect(A); await p.keyboard.press('Escape'); await p.mouse.click(r.x, r.y); await p.keyboard.press('Control+d'); await p.waitForTimeout(250);
al = await aliases();
ok('⌘D duplicates the shortcut (another shortcut to the same board)', al.length >= 2 && al.every(a => a.linkTo === ids.Refs), JSON.stringify(al.map(a => a.linkTo)));
await ev(a => { const s = window.__space; Object.values(s.S.els).filter(e => e.type === 'alias' && e.id !== a).forEach(e => delete s.S.els[e.id]); s.S.sel.clear(); s.render(); }, A);

// 9. copiar link e colar cria atalho
m = await menu(ids.Other); await act('copyboard');
const paste = txt => ev(txt => { const dt = new DataTransfer(); dt.setData('text/plain', txt); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, txt);
await p.keyboard.press('Escape'); await paste('space://board/' + ids.Other); await p.waitForTimeout(300);
al = await aliases(); const pasted = al.find(a => a.linkTo === ids.Other);
ok('pasting a board link creates a shortcut at the top of Unsorted', !!pasted && pasted.section === 'inbox' && pasted.parentId === ids.Work && (await toastTxt()) === 'Shortcut pasted into Unsorted', JSON.stringify(pasted) + ' ' + await toastTxt());
const before = Object.keys(await ev(() => window.__space.S.els)).length; await paste('space://board/nope'); await p.waitForTimeout(250);
ok('a link to a board that does not exist creates nothing', Object.keys(await ev(() => window.__space.S.els)).length === before && (await toastTxt()) === 'Board not found', await toastTxt());

// 10. achar o original
await ev(({ a, o }) => { const s = window.__space; s.S.els[a].parentId = o; s.S.els[a].x = 100; s.S.els[a].y = 100; s.openBoard(o); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); }, { a: A, o: ids.Other }); await p.waitForTimeout(150);
m = await menu(A); await act('findorig');
ok('Find Original Board opens the board that holds the original and selects it', await cur() === ids.Work && await ev(rf => { const S = window.__space.S; return S.sel.size === 1 && S.sel.has(rf); }, ids.Refs));

// 11. coluna conta atalho como quadro
await ev(({ a, c, w }) => { const s = window.__space; const e = s.S.els[a]; e.parentId = c; e.section = 'list'; e.index = 0; s.openBoard(w); s.render(); }, { a: A, c: ids.Col, w: ids.Work }); await p.waitForTimeout(150);
ok('a shortcut inside a column counts as a board', await ev(c => document.querySelector(`#world .el[data-id="${c}"] .cn`).textContent, ids.Col) === '1 board');
await p.screenshot({ path: '/tmp/space-test-alias-col.png' });
await ev(({ a, w }) => { const s = window.__space; const e = s.S.els[a]; e.parentId = w; e.section = 'canvas'; e.x = 400; e.y = 400; s.render(); }, { a: A, w: ids.Work }); await p.waitForTimeout(150);

// 13. original na lixeira / apagado
await ev(rf => { const s = window.__space; s.commit(); s.S.els[rf].trashed = true; s.S.els[rf].trashedAt = Date.now(); s.render(); }, ids.Refs); await p.waitForTimeout(150);
lk = await look(A);
ok('original in the Trash: shortcut is dimmed and says so', /\bmissing\b/.test(lk.cls) && lk.count === 'original in Trash' && lk.title === 'References', JSON.stringify(lk));
r = await rect(A); await p.mouse.dblclick(r.x, r.y); await p.waitForTimeout(250);
ok('it does not open a board that is in the Trash', await cur() === ids.Work && (await toastTxt()) === 'The original board is in the Trash', await toastTxt());
m = await menu(A); await act('findorig');
ok('Find Original Board warns when the original cannot be reached', await cur() === ids.Work && (await toastTxt()) === 'Unable to find the board containing the original', await toastTxt());
await ev(rf => { const s = window.__space; s.S.els[rf].trashed = false; s.render(); }, ids.Refs); await p.waitForTimeout(120);
ok('restoring the original brings the shortcut back', !/\bmissing\b/.test((await look(A)).cls) && (await look(A)).count === '4 items', (await look(A)).count);
// lixeira do atalho não mexe no original
r = await rect(A); await p.keyboard.press('Escape'); await p.mouse.click(r.x, r.y); await p.keyboard.press('Backspace'); await p.waitForTimeout(250);
ok('trashing the shortcut leaves the original and its content alone', (await el(A)).trashed === true && !(await el(ids.Refs)).trashed && !(await el(ids.n1)).trashed && !(await el(ids.Deep)).trashed);
await ev(a => { const s = window.__space; s.S.els[a].trashed = false; const kill = id => { Object.values(s.S.els).filter(k => k.parentId === id).forEach(k => kill(k.id)); delete s.S.els[id]; }; s.render(); }, A);
await ev(rf => { const s = window.__space; const kill = id => { Object.values(s.S.els).filter(k => k.parentId === id).forEach(k => kill(k.id)); delete s.S.els[id]; }; kill(rf); s.render(); }, ids.Refs); await p.waitForTimeout(150);
lk = await look(A);
ok('original deleted for good: shortcut keeps the name it had and says so', /\bmissing\b/.test(lk.cls) && lk.count === 'original deleted' && lk.title === 'Refs', JSON.stringify(lk));

// 14. com algo no caminho, o atalho pula para o próximo espaço livre
await ev(() => { const s = window.__space; s.S.inboxOpen = false; s.S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); }); await p.waitForTimeout(150);
const blk = await ev(o => { const s = window.__space; const b = s.S.els[o]; const n = s.mk('note', { parentId: b.parentId, x: b.x + 140, y: b.y, z: 9, content: { html: '<p>in the way</p>' } }); s.S.els[n.id] = n; s.render(); return { id: n.id, x: n.x }; }, ids.Other);
m = await menu(ids.Other); await act('mkalias');
const sk = (await aliases()).find(a => a.linkTo === ids.Other && a.section === 'canvas'); const oth = await el(ids.Other);
ok('with a card in the way, the shortcut goes to the next free spot on the same row', !!sk && sk.y === oth.y && sk.x >= blk.x + 340 + 40 && await ev(a => { const s = window.__space; const r = id => document.querySelector(`#world .el[data-id="${id}"]`).getBoundingClientRect(); const me = r(a); return s.canvasKids(s.S.cur).filter(k => k.id !== a && k.type !== 'line').every(k => { const o = r(k.id); return me.right <= o.left || me.left >= o.right || me.bottom <= o.top || me.top >= o.bottom; }); }, sk.id), JSON.stringify(sk));
await ev(({ a, n }) => { const s = window.__space; s.S.sel.clear(); delete s.S.els[a]; delete s.S.els[n]; s.render(); }, { a: sk.id, n: blk.id });
// 15. desfazer a criação
await ev(() => { const s = window.__space; s.S.inboxOpen = false; s.S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render(); }); await p.waitForTimeout(150);
m = await menu(ids.Other); await act('mkalias'); const n1 = (await aliases()).filter(a => a.linkTo === ids.Other && a.section === 'canvas').length;
await p.keyboard.press('Escape'); await p.keyboard.press('Control+z'); await p.waitForTimeout(250);
const n2 = (await aliases()).filter(a => a.linkTo === ids.Other && a.section === 'canvas').length;
ok('undo removes a shortcut that was just created', n1 === 1 && n2 === 0, n1 + ' → ' + n2);
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

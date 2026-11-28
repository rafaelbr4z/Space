// Labels (v0.9.8). Regras conferidas no código do Milanote 3.46 (element/labels, labelsTool, pillsPanel).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
const ids = await ev(() => { const s = window.__space, S = s.S; const mkb = (t, parent) => { const e = s.mk('board', { parentId: parent, x: 900, y: 600, z: 9, content: { title: t, cover: null, emoji: null, bg: null } }); S.els[e.id] = e; return e.id; };
  const P = mkb('Project', 'home'), W = mkb('Work', P); S.cur = W; S.sel.clear();
  const mkc = (type, x, y, content) => { const e = s.mk(type, { x, y, z: x, content }); S.els[e.id] = e; return e.id; };
  const n1 = mkc('note', 120, 100, { html: '<p>first card</p>' }), n2 = mkc('note', 520, 100, { html: '<p>second card</p>' }), link = mkc('link', 920, 100, { url: 'https://example.com', title: 'A link', preview: { host: 'example.com' } }), board = mkc('board', 120, 400, { title: 'Inner', cover: null, emoji: null, bg: null }), col = mkc('column', 300, 400, { title: 'Col', collapsed: false });
  s.render(); return { P, W, n1, n2, link, board, col }; });
await p.waitForTimeout(250);
const sel = a => ev(a => { const s = window.__space; s.S.sel = new Set(a); s.render(); }, a);
const tools = () => ev(() => [...document.querySelectorAll('#tools .tool span')].map(s => s.textContent));
const el = id => ev(id => JSON.parse(JSON.stringify(window.__space.S.els[id])), id);
const defs = () => ev(() => window.__lbl.lblAll().map(l => ({ id: l.id, name: l.content.name, color: l.content.color })));
const pills = id => ev(id => [...document.querySelectorAll(`#world .el[data-id="${id}"] .lbl`)].map(x => x.textContent), id);
const rows = () => ev(() => [...document.querySelectorAll('.lblpop .lbv > *')].map(x => x.classList.contains('lbh') ? '#' + x.textContent : x.classList.contains('lbe') ? '!' + x.textContent : (x.dataset.create !== undefined ? '+' : '') + (x.querySelector('.lbl,.lbn')?.textContent || '') + (x.querySelector('.ck.on') ? ' ✓' : x.querySelector('.ck.mix') ? ' ~' : '')));
const openTool = async () => { await p.click('#tools [data-tool=label]'); await p.waitForTimeout(150); };

// 1. quem tem a ferramenta
await sel([ids.n1]); let t = await tools();
ok('Label tool sits right after Color on a card', t.indexOf('Label') === t.indexOf('Color') + 1, t.join('|'));
await sel([ids.link]); ok('links have Label', (await tools()).includes('Label'));
await sel([ids.board]); const tb = await tools(); await sel([ids.col]); const tc = await tools(); await sel([ids.n1, ids.board]); const tm = await tools();
ok('boards and columns do not (nor a mixed selection with one)', !tb.includes('Label') && !tc.includes('Label') && !tm.includes('Label'));
// 2. popup vazio
await sel([ids.n1]); await openTool();
ok('popup: search focused with "Enter label name...", empty state text', await ev(() => { const i = document.querySelector('.lblpop .lbq'); return document.activeElement === i && i.placeholder === 'Enter label name...' && i.maxLength === 30; }) && (await rows()).join() === '!Labels let you visually categorize your content', (await rows()).join());
// 3. criar
const undo0 = await ev(() => window.__space.S.undo.length);
await p.keyboard.type('Lighting'); await p.waitForTimeout(80);
ok("typing a new name offers Create label 'Lighting'", (await rows())[0] === "+Create label 'Lighting'", (await rows()).join(' / '));
await p.keyboard.press('Enter'); await p.waitForTimeout(150);
let d = await defs(); let e = await el(ids.n1);
ok('Enter creates the label and puts it on the card', d.length === 1 && d[0].name === 'Lighting' && /^#[0-9a-f]{6}$/i.test(d[0].color) && e.labels.length === 1 && e.labels[0] === d[0].id && d[0].id.startsWith('lbl_'), JSON.stringify(d));
ok('pill shows at the bottom of the card', (await pills(ids.n1)).join() === 'Lighting' && await ev(id => { const n = document.querySelector(`#world .el[data-id="${id}"]`); const pl = n.querySelector('.lbls').getBoundingClientRect(), r = n.getBoundingClientRect(), body = n.querySelector('.body').getBoundingClientRect(); return pl.top >= body.bottom - 6 && pl.bottom <= r.bottom; }, ids.n1));
ok('popup stays open, field cleared, label listed under "This board" and checked', (await rows()).join(' / ') === '#This board / Lighting ✓' && await ev(() => document.querySelector('.lblpop .lbq').value === ''), (await rows()).join(' / '));
ok('one undo step for create + assign', (await ev(() => window.__space.S.undo.length)) === undo0 + 1);
// cor automática
const cols = await ev(() => ['RED alert', 'azul claro', 'Approved', 'urgente', 'x'.repeat(40)].map(n => window.__lbl.lblColorFor(n)));
ok('new label colour: colour word in the name, positive = green, negative = red', cols[0] === '#ff5757' && cols[1] === '#4ebafd' && cols[2] === '#7cd651' && cols[3] === '#ff5757' && /^#[0-9a-f]{6}$/.test(cols[4]), cols.join(' '));
// 4. segunda label, marcar/desmarcar, seleção múltipla
await p.keyboard.type('Camera'); await p.keyboard.press('Enter'); await p.waitForTimeout(120);
ok('second label added to the same card', (await pills(ids.n1)).join() === 'Lighting,Camera');
await p.keyboard.press('Escape'); await sel([ids.n1, ids.n2]); await openTool();
ok('two cards selected: labels on only one show as partial', (await rows()).join(' / ') === '#This board / Camera ~ / Lighting ~', (await rows()).join(' / '));
await p.click('.lblpop .lbr[data-id] >> nth=0'); await p.waitForTimeout(120);
ok('clicking a partial label adds it to the cards missing it', (await pills(ids.n2)).join() === 'Camera' && (await rows())[1] === 'Camera ✓');
await p.click('.lblpop .lbr[data-id] >> nth=0'); await p.waitForTimeout(120);
ok('clicking a fully checked label removes it from all selected', (await pills(ids.n1)).join() === 'Lighting' && (await pills(ids.n2)).length === 0 && !(await el(ids.n2)).labels);
// busca dentro do popup
await p.keyboard.type('cam'); await p.waitForTimeout(80); const r1 = await rows(); for (let i = 0; i < 3; i++) await p.keyboard.press('Backspace'); await p.keyboard.type('camera'); await p.waitForTimeout(80); const r2 = await rows(); for (let i = 0; i < 6; i++) await p.keyboard.press('Backspace'); await p.keyboard.type('zzz'); await p.waitForTimeout(80); const r3 = await rows();
ok('search: partial name offers create + matches; exact name hides create; no match says so', r1.join(' / ') === "+Create label 'cam' / Camera" && r2.join(' / ') === 'Camera' && r3.join(' / ') === "+Create label 'zzz' / !There are no results", [r1.join(' / '), r2.join(' / '), r3.join(' / ')].join(' || '));
await p.keyboard.press('Escape'); await p.waitForTimeout(80);
await p.screenshot({ path: '/tmp/space-test-lbl-card.png', clip: { x: 80, y: 100, width: 900, height: 260 } });
// 5. seções: outro quadro
await ev(ids => { const s = window.__space; s.openBoard(ids.P); const e = s.mk('note', { x: 100, y: 100, content: { html: '<p>parent card</p>' } }); s.addEl(e); s.S.sel = new Set([e.id]); s.render(); window.__pc = e.id; }, ids); await p.waitForTimeout(200); await openTool();
ok('on another board with none used: "Recently created" (newest first)', (await rows()).join(' / ') === '#Recently created / Camera / Lighting', (await rows()).join(' / '));
await p.keyboard.type('Client'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await ev(ids => window.__space.openBoard(ids.W), ids); await p.waitForTimeout(200); await sel([ids.n2]); await openTool();
ok('sections: "This board", then the parent board by name, then "All labels"', (await rows()).join(' / ') === '#This board / Lighting / #Project / Client / #All labels / Camera', (await rows()).join(' / '));
await p.screenshot({ path: '/tmp/space-test-lbl-pop.png', clip: { x: 0, y: 40, width: 700, height: 460 } });
// 6. editar: renomear, cor, uso, apagar
await p.hover('.lblpop .lbr[data-id] >> nth=0'); await p.click('.lblpop .lbr[data-id] >> nth=0 >> .lbm'); await p.waitForTimeout(120);
ok('edit view: "Edit label", name field, colours, usage line, Delete', await ev(() => { const v = document.querySelector('.lblpop .lbv'); return v.querySelector('.lbeh b').textContent === 'Edit label' && v.querySelector('.lbname').value === 'Lighting' && v.querySelectorAll('.lbcs .sw').length === 13 && v.querySelector('.lbu').textContent === 'This label is used on 1 card' && v.querySelector('.lbdel').textContent === 'Delete'; }), await ev(() => document.querySelector('.lblpop .lbu')?.textContent));
await p.screenshot({ path: '/tmp/space-test-lbl-edit.png', clip: { x: 0, y: 40, width: 700, height: 460 } });
await p.fill('.lblpop .lbname', 'Light & mood'); await p.click('.lblpop .lbcs .sw[data-c="#ad6fff"]'); await p.waitForTimeout(120);
d = await defs(); const L = d.find(x => x.name === 'Light & mood') || d.find(x => x.name === 'Lighting');
await p.keyboard.press('Tab'); await p.waitForTimeout(100); d = await defs();
ok('rename and colour change apply to the label and its pills', d.some(x => x.name === 'Light & mood' && x.color === '#ad6fff') && (await pills(ids.n1)).join() === 'Light & mood' && await ev(id => getComputedStyle(document.querySelector(`#world .el[data-id="${id}"] .lbl`)).backgroundColor === 'rgb(173, 111, 255)', ids.n1), JSON.stringify(d));
await p.click('.lblpop .lbul'); await p.waitForTimeout(350);
ok('"used on 1 card" opens the search with the label name', await ev(() => document.querySelector('.spanel #sq')?.value === 'Light & mood') && await ev(() => /first card|1/.test(document.querySelector('.spanel').textContent)));
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(150);
// busca do app acha o cartão pelo nome da label
ok('search finds cards by label name', await ev(ids => { const S = window.__space.S; return Object.values(S.els).filter(e => e.type === 'note' && e.parentId === ids.W).map(e => window.__rawText(e)).filter(t => /Light & mood/.test(t)).length === 1; }, ids));
// 7. selecionar a pílula: Color, Rename, Trash
await sel([ids.n1]); const pr = await ev(id => { const r = document.querySelector(`#world .el[data-id="${id}"] .lbl`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, ids.n1);
await p.mouse.click(pr.x, pr.y); await p.waitForTimeout(150); t = await tools();
ok('clicking a pill on the selected card selects the label: Done, Color, Rename, Trash', t.filter(Boolean).join('|') === 'Done|Color|Rename|Trash' && await ev(() => !!document.querySelector('#world .lbl.on')) && await ev(() => !window.__space.S.editing), t.join('|'));
await p.click('#tools [data-tool=lblrename]'); await p.waitForTimeout(100); await p.keyboard.type('Mood'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
ok('Rename edits the name on the pill itself', (await defs()).some(x => x.name === 'Mood') && (await pills(ids.n1)).join() === 'Mood');
await p.mouse.dblclick(pr.x - 4, pr.y); await p.waitForTimeout(120); const editing = await ev(() => document.activeElement?.classList.contains('lbl')); await p.keyboard.type('a'.repeat(40)); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
ok('double-click renames too; name is capped at 30 letters', editing && (await defs()).some(x => x.name === 'a'.repeat(30)), JSON.stringify((await defs()).map(x => x.name.length)));
await p.mouse.click(pr.x, pr.y); await p.waitForTimeout(120); await p.keyboard.press('Backspace'); await p.waitForTimeout(150);
e = await el(ids.n1);
ok('⌫ with a label selected removes the label from that card only (card stays)', !e.trashed && !e.labels && (await defs()).length === 3 && (await tools()).includes('Label'), JSON.stringify(e.labels));
await ev(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true }))); await p.waitForTimeout(150);
ok('⌘Z brings the label back on the card', ((await el(ids.n1)).labels || []).length === 1 && (await pills(ids.n1)).length === 1);
await sel([ids.n1]); await p.mouse.click(pr.x, pr.y); await p.waitForTimeout(100); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
ok('Esc goes back to the card tools, card still selected', (await tools()).includes('Label') && await ev(id => window.__space.S.sel.has(id), ids.n1));
// 8. duplicar leva as labels; apagar a label tira de todos
await sel([ids.n1]); await ev(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', metaKey: true, bubbles: true }))); await p.waitForTimeout(200);
ok('duplicating a card keeps its labels', await ev(ids => { const S = window.__space.S; return Object.values(S.els).filter(e => e.type === 'note' && e.parentId === ids.W && (e.labels || []).length === 1).length === 2; }, ids));
await sel([ids.n1]); await openTool(); await p.hover('.lblpop .lbr[data-id] >> nth=0'); await p.click('.lblpop .lbr[data-id] >> nth=0 >> .lbm'); await p.click('.lblpop .lbdel'); await p.waitForTimeout(100);
ok('Delete asks "Are you sure you want to delete this label?" No / Yes', await ev(() => { const z = document.querySelector('.lblpop .lbdz'); return z.querySelector('p').textContent === 'Are you sure you want to delete this label?' && z.querySelector('.no').textContent === 'No' && z.querySelector('.yes').textContent === 'Yes'; }));
await p.click('.lblpop .no'); await p.waitForTimeout(80); const stillThere = (await defs()).length === 3; await p.click('.lblpop .lbdel'); await p.click('.lblpop .yes'); await p.waitForTimeout(150);
ok('No keeps it; Yes deletes the label and removes it from every card', stillThere && (await defs()).length === 2 && await ev(ids => Object.values(window.__space.S.els).every(e => !(e.labels || []).length || e.parentId !== ids.W), ids) && (await pills(ids.n1)).length === 0);
await p.keyboard.press('Escape');
// 9. sobrevive a recarregar; dado não aparece como cartão
await ev(() => window.__space.save()); await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(1300);
ok('labels survive a reload and never show up as cards or in the trash', (await defs()).length === 2 && await ev(() => !document.querySelector('#world .el.labeldef') && Object.values(window.__space.S.els).filter(e => e.type === 'labeldef').every(e => !e.trashed && e.parentId === null)));
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close();
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

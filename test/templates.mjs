// Galeria de templates por categoria (as do Milanote) + "Save as Template".
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
await p.goto(url); await p.waitForTimeout(700);
await p.evaluate(() => window.__spaceTpl.full(true));   // a galeria grande saiu da vista em 29/11; estes testes guardam o código dela
const ev = (f, a) => p.evaluate(f, a);
const newBoard = (title = '') => ev(t => { const s = window.__space, S = s.S; const e = s.mk('board', { parentId: 'home', x: 3000 + Math.random() * 2000, y: 3000, z: 9, content: { title: t, cover: null, emoji: null, bg: null } }); S.els[e.id] = e; S.cur = e.id; S.sel.clear(); s.render(); return e.id; }, title);
// 1. estrutura da galeria
const meta = await ev(() => { const T = window.__spaceTpl; return { cats: T.cats.map(c => c.name), n: T.names().length, total: T.cats.reduce((a, c) => a + c.items.length, 0), approx: T.cats.filter(c => c.approx).length }; });
ok('37 categories, same as milanote.com/templates', meta.cats.length === 37, String(meta.cats.length));
ok('first categories in Milanote order', meta.cats.slice(0, 6).join('|') === 'Moodboards|Creative Briefs|Storyboards|Brainstorming|Project Plans|Filmmaking');
ok('more than 280 entries, 180+ unique templates', meta.total > 280 && meta.n > 180, meta.total + ' / ' + meta.n);
// 2. todo template monta e aplica sem erro
const all = await ev(() => { const s = window.__space, S = s.S, T = window.__spaceTpl; const bad = []; let min = 1e9, lines = 0; const host = s.mk('board', { parentId: 'home', x: 9000, y: 9000, z: 1, content: { title: 'host' } }); S.els[host.id] = host;
  for (const name of T.names()) { const before = new Set(Object.keys(S.els)); try { T.apply(T.get(name), host.id, { x: 40, y: 40 }); } catch (e) { bad.push(name + ': ' + e.message); continue; }
    const made = Object.values(S.els).filter(e => !before.has(e.id)); const top = made.filter(e => e.parentId === host.id);
    if (top.length < 3) bad.push(name + ': only ' + top.length + ' cards'); if (top.some(e => e.type !== 'line' && (!Number.isFinite(e.x) || !Number.isFinite(e.y)))) bad.push(name + ': bad position');
    if (made.some(e => e.type === 'note' && /undefined|\$S|NaN/.test(e.content.html))) bad.push(name + ': placeholder leak'); if (made.some(e => e.type === 'line' && (e.content.a.el === undefined || e.content.b.el === undefined))) bad.push(name + ': loose line');
    lines += made.filter(e => e.type === 'line').length; min = Math.min(min, made.length); made.forEach(e => delete S.els[e.id]); }
  delete S.els[host.id]; return { bad, min, lines }; });
ok('every template builds and applies', all.bad.length === 0, all.bad.slice(0, 6).join(' | '));
ok('smallest template still has 6+ elements', all.min >= 6, String(all.min));
ok('map / flow / tree templates come with connector lines', all.lines > 30, String(all.lines));
// 3. abrir pela barra de cima
const B1 = await newBoard(''); await p.waitForTimeout(200);
await p.click('#tplp .tpmore'); await p.waitForTimeout(250);
ok('empty board: corner picker > More templates opens the gallery', await ev(() => !!document.querySelector('#modal.open .box.gal')));
ok('left list: My templates, Space, then the 37 categories', await ev(() => { const n = [...document.querySelectorAll('.galn button')].map(x => x.childNodes[0].textContent); return n[0] === 'My templates' && n[1] === 'Goat Space' && n.length === 39; }));
ok('opens on the Space originals', await ev(() => document.querySelectorAll('.galg .galc').length >= 11 && document.querySelector('.galn .on').textContent.startsWith('Goat Space')));
await p.click('.galn button[data-cat="Filmmaking"]'); await p.waitForTimeout(150);
const film = await ev(() => [...document.querySelectorAll('.galg .galc b')].map(x => x.textContent));
ok('Filmmaking lists its 11 templates', film.length === 11 && film.includes('Beat Sheet') && film.includes('Film Call Sheet'), film.join(','));
ok('every card has a drawn thumbnail', await ev(() => [...document.querySelectorAll('.galg .galt svg')].every(s => s.querySelectorAll('rect').length >= 3)));
await p.screenshot({ path: 'test/tpl-gallery.png' });
await p.fill('#galq', 'persona'); await p.waitForTimeout(200);
ok('search filters across all categories', await ev(() => { const n = [...document.querySelectorAll('.galg .galc b')].map(x => x.textContent); return n.length >= 1 && n.every(x => /persona/i.test(x)); }));
ok('search field keeps focus while typing', await ev(() => document.activeElement?.id === 'galq'));
await p.fill('#galq', 'zzzz'); await p.waitForTimeout(150);
ok('empty search says so', await ev(() => /No template/.test(document.querySelector('.gale')?.textContent || '')));
await p.fill('#galq', ''); await p.waitForTimeout(120);
await p.click('.galn button[data-cat="Strategy & Management"]'); await p.waitForTimeout(150);
await p.click('.galc[data-tid="g:Empathy Map"]'); await p.waitForTimeout(500);
const emp = await ev(id => { const s = window.__space, S = s.S; const cols = s.canvasKids(id).filter(e => e.type === 'column'); return { open: document.querySelector('#modal').classList.contains('open'), cols: cols.map(c => c.content.title), title: S.els[id].content.title, rows: new Set(cols.map(c => c.y)).size, nodes: document.querySelectorAll('#world .el[data-type="column"], #world .el.column').length }; }, B1);
ok('picking a template closes the gallery and fills the board', !emp.open && emp.cols.join(',') === 'Says,Thinks,Does,Feels,Pains,Gains', emp.cols.join(','));
ok('empty board takes the template name', emp.title === 'Empathy Map', emp.title);
ok('2-per-row framework wraps into 3 rows', emp.rows === 3, String(emp.rows));
ok('columns do not overlap', await ev(id => { const s = window.__space; const R = s.canvasKids(id).map(e => document.querySelector(`#world .el[data-id="${e.id}"]`).getBoundingClientRect()); for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { const a = R[i], c = R[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) return false; } return true; }, B1));
await p.screenshot({ path: 'test/tpl-empathy.png' });
await p.keyboard.press('Control+z'); await p.waitForTimeout(250);
ok('one undo removes the whole template', await ev(id => window.__space.canvasKids(id).length === 0, B1));
// 4. mapa com linhas presas
const B2 = await newBoard('Maps'); await ev(() => window.__spaceTpl.open()); await p.waitForTimeout(200);
await p.click('.galn button[data-cat="Brainstorming"]'); await p.waitForTimeout(120); await p.click('.galc[data-tid="g:Mind Map"]'); await p.waitForTimeout(500);
const mm = await ev(id => { const s = window.__space; const k = s.canvasKids(id); const L = k.filter(e => e.type === 'line'); const ids = new Set(k.map(e => e.id)); return { notes: k.filter(e => e.type === 'note').length, lines: L.length, tied: L.every(l => ids.has(l.content.a.el) && ids.has(l.content.b.el)), drawn: document.querySelectorAll('#world svg path, #world .line').length, title: s.S.els[id].content.title }; }, B2);
ok('mind map: 7 notes joined by 6 lines', mm.notes === 7 && mm.lines === 6 && mm.tied, JSON.stringify(mm));
ok('lines are drawn on the board', mm.drawn >= 6, String(mm.drawn));
ok('a named board keeps its name', mm.title === 'Maps');
await p.screenshot({ path: 'test/tpl-mindmap.png' });
// 5. o seletor do canto leva à galeria
const B3 = await newBoard(''); await p.waitForTimeout(300);
ok('corner picker has "More templates"', await ev(() => !!document.querySelector('#tplp .tpmore')));
await p.click('#tplp .tpmore'); await p.waitForTimeout(200);
ok('"More templates" opens the gallery', await ev(() => !!document.querySelector('#modal.open .box.gal')));
await p.click('.galn button[data-cat="Productivity"]'); await p.waitForTimeout(120); await p.click('.galc[data-tid="g:Kanban Board"]'); await p.waitForTimeout(500);
ok('template from the gallery lands and the corner picker goes away', await ev(id => window.__space.canvasKids(id).filter(e => e.type === 'column').length === 4 && !document.querySelector('#tplp'), B3));
// 6. Save as Template
const src = await ev(id => { const s = window.__space, S = s.S; const k = s.canvasKids(id); const col = k.find(e => e.type === 'column'); col.content.title = 'Mine'; const n = s.mk('note', { parentId: id, section: 'canvas', x: 2000, y: 400, z: 99, content: { html: '<p>extra</p>' } }); S.els[n.id] = n; s.render(); return { n: Object.values(S.els).filter(e => { let q = e, g = 0; while (q && g++ < 50) { if (q.parentId === id) return true; q = S.els[q.parentId]; } return false; }).length }; }, B3);
await ev(id => { const s = window.__space; s.S.cur = 'home'; s.S.els[id].content.title = 'My Kanban'; s.render(); }, B3); await p.waitForTimeout(200);
await ev(id => { const n = document.querySelector(`#world .el[data-id="${id}"]`); n.scrollIntoView?.(); const s = window.__space; const e = s.S.els[id]; const v = s.view(); v.z = 1; v.x = 300 - e.x; v.y = 300 - e.y; s.applyView(); }, B3); await p.waitForTimeout(150);
const bb = await ev(id => { const r = document.querySelector(`#world .el[data-id="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, B3);
await p.mouse.click(bb.x, bb.y, { button: 'right' }); await p.waitForTimeout(200);
await p.waitForTimeout(300);
const mi = p.getByText('Save as Template', { exact: true });
for (let i = 0; i < 3 && !(await mi.count()); i++) { await mi.waitFor({ timeout: 1500 }).catch(() => {}); if (!(await mi.count())) { const b2 = await ev(id => { const r = document.querySelector(`#world .el[data-id="${id}"]`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, B3); await p.mouse.click(b2.x, b2.y, { button: 'right' }); } }
ok('board menu has "Save as Template"', await mi.count() === 1);
await mi.click(); await p.waitForTimeout(250);
const my = await ev(() => window.__spaceTpl.my().map(t => ({ name: t.name, n: t.els.length })));
ok('board saved to My templates with all its cards', my.length === 1 && my[0].name === 'My Kanban' && my[0].n === src.n, JSON.stringify(my) + ' vs ' + src.n);
const B4 = await newBoard('Copy target'); await ev(() => window.__spaceTpl.open()); await p.waitForTimeout(200);
await p.click('.galn button[data-cat="My templates"]'); await p.waitForTimeout(150);
ok('My templates shows the saved board', await ev(() => document.querySelector('.galg .galc b')?.textContent === 'My Kanban'));
await p.click('.galg .galc'); await p.waitForTimeout(500);
const cp = await ev(([id, from]) => { const s = window.__space, S = s.S; const k = s.canvasKids(id); const all = Object.values(S.els).filter(e => { let q = e, g = 0; while (q && g++ < 50) { if (q.parentId === id) return true; q = S.els[q.parentId]; } return false; }); return { cols: k.filter(e => e.type === 'column').map(c => c.content.title), n: all.length, minx: Math.min(...k.map(e => e.x)), fresh: all.every(e => !Object.values(S.els).some(o => o !== e && o.id === e.id)), srcStill: s.canvasKids(from).length }; }, [B4, B3]);
ok('my template is copied into the new board', cp.cols.includes('Mine') && cp.n === src.n, JSON.stringify(cp));
ok('copy starts at the board origin, original untouched', cp.minx === 40 && cp.srcStill > 0, String(cp.minx));
await p.reload(); await p.waitForTimeout(700);
ok('My templates survive a reload', await ev(() => window.__spaceTpl.my().length === 1));
await ev(() => window.__spaceTpl.open()); await p.waitForTimeout(200); await p.click('.galn button[data-cat="My templates"]'); await p.waitForTimeout(120);
await p.hover('.galg .galc'); await p.click('.galg .gald'); await p.waitForTimeout(200);
ok('a saved template can be deleted from the gallery', await ev(() => window.__spaceTpl.my().length === 0 && /Nothing here yet/.test(document.querySelector('.gale')?.textContent || '')));
await p.click('.galx'); await p.waitForTimeout(150);
ok('close button closes the gallery', await ev(() => !document.querySelector('#modal').classList.contains('open')));
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);

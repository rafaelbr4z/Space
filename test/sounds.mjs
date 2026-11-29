// Sons de interface e hover das ferramentas. Momentos conferidos no código do Milanote 3.46 (client/sounds/soundMiddleware)
// e CSS medido no site (.Tool.hoverable:hover.animates-icon .icon). O teste lê window.__sndLog (o que tocaria).
import { chromium } from '/home/claude/.npm-global/lib/node_modules/playwright/index.mjs';
const url = 'file://' + process.cwd() + '/test/index.html';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
const res = []; const ok = (n, c, info = '') => res.push([c ? 'PASS' : 'FAIL', n, info]);
let printed = false; process.on('exit', () => { if (!printed) for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : ''); });
await p.goto(url); await p.waitForTimeout(700);
const ev = (f, a) => p.evaluate(f, a);
const take = () => ev(() => { const l = (window.__sndLog || []).slice(); window.__sndLog = []; return l.join(','); });
const ids = await ev(() => { const s = window.__space, S = s.S;
  const put = (type, parent, x, y, content, extra = {}) => { const e = s.mk(type, { parentId: parent, x, y, z: 5, content, ...extra }); S.els[e.id] = e; return e.id; };
  const W = put('board', 'home', 2600, 2600, { title: 'Work', cover: null, emoji: null, bg: null });
  const N1 = put('note', W, 150, 100, { html: '<p>one</p>' }), N2 = put('note', W, 150, 250, { html: '<p>two</p>' }), N3 = put('note', W, 150, 400, { html: '<p>three</p>' });
  const B = put('board', W, 650, 100, { title: 'Inside', cover: null, emoji: null, bg: null });
  const L = put('tasks', W, 650, 300, { title: 'List' }); const T = ['a', 'b'].map((text, i) => { const k = s.mk('task', { parentId: L, section: 'list', index: i, content: { text, done: false } }); S.els[k.id] = k; return k.id; });
  const LN = put('line', W, 0, 0, { a: { x: 150, y: 600, el: null }, b: { x: 350, y: 600, el: null }, arrowA: false, arrowB: true, dashed: false, weight: 2, label: '' });
  S.cur = W; S.sel.clear(); const v = s.view(); v.x = 100; v.y = 60; v.z = 1; s.applyView(); s.render();
  // antes de qualquer clique ou tecla: nada toca
  const quiet = s.mk('note', { parentId: W, x: 1000, y: 600, content: { html: '<p>q</p>' } }); s.addEl(quiet);
  return { W, N1, N2, N3, B, L, T, LN, before: (window.__sndLog || []).length }; });
await p.waitForTimeout(200);
ok('nothing plays before the first click or key', ids.before === 0);
const rect = id => ev(id => { const n = document.querySelector(`#world .el[data-id="${id}"]`); const r = n.getBoundingClientRect(); return { l: r.left, t: r.top, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, id);
const dragTo = async (fx, fy, tx, ty) => { await p.mouse.move(fx, fy); await p.mouse.down(); await p.mouse.move(fx + 8, fy + 8, { steps: 3 }); await p.mouse.move(tx, ty, { steps: 8 }); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForTimeout(200); };

// 1. arrastar e soltar no quadro
let r = await rect(ids.N1); await take(); await dragTo(r.l + 40, r.t + 14, r.l + 240, r.t + 30);
let lg = await take();
ok('dragging a card: pickup when it starts moving, drop when released', lg === 'pickup,drop', lg);
// 2. soltar dentro de um quadro
r = await rect(ids.N2); const rb = await rect(ids.B); await dragTo(r.l + 40, r.t + 14, rb.x, rb.t + 40); lg = await take();
ok('dropping into a board icon plays the board drop (not the plain drop)', lg === 'pickup,boardDrop' && await ev(({ n, b2 }) => window.__space.S.els[n].parentId === b2, { n: ids.N2, b2: ids.B }), lg);
// 3. tarefas
await p.click(`.task[data-tid="${ids.T[0]}"] .cb`); await p.waitForTimeout(100); const t1 = await take();
await p.click(`.task[data-tid="${ids.T[0]}"] .cb`); await p.waitForTimeout(100); const t2 = await take();
ok('ticking a task plays tick, unticking plays untick', t1 === 'tick' && t2 === 'untick', t1 + ' / ' + t2);
await p.click(`.task[data-tid="${ids.T[1]}"] .tx`); await p.keyboard.press('End'); await take(); await p.keyboard.press('Enter'); await p.waitForTimeout(200); const t3 = await take();
await p.click(`.el.tasks[data-id="${ids.L}"] .add`); await p.waitForTimeout(200); const t4 = await take();
ok('a new task (Enter or + add task) plays the new-task sound', t3 === 'task' && t4 === 'task', t3 + ' / ' + t4);
await p.keyboard.press('Backspace'); await p.waitForTimeout(200); const t5 = await take();
ok('deleting an empty task with Backspace plays delete', t5 === 'delete', t5);
await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(150); await take();
// 4. lixeira: um som só para vários cartões
await ev(({ a, c }) => { const s = window.__space; s.S.sel = new Set([a, c]); s.render(); }, { a: ids.N1, c: ids.N3 }); await p.keyboard.press('Backspace'); await p.waitForTimeout(250); lg = await take();
ok('moving several cards to the trash plays delete once', lg === 'delete' && await ev(a => window.__space.S.els[a].trashed === true, ids.N1), lg);
await p.keyboard.press('Control+z'); await p.waitForTimeout(250); await take();
// 5. criar no lugar, duplicar, colar
await p.mouse.dblclick(1050, 300); await p.waitForTimeout(250); lg = await take();
ok('double-click creates a note with a drop sound', lg === 'drop', lg);
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); r = await rect(ids.N1); await p.mouse.click(r.l + 40, r.t + 14); await take(); await p.keyboard.press('Control+d'); await p.waitForTimeout(250); lg = await take();
ok('duplicate plays a drop', lg === 'drop', lg);
await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await take();
await ev(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'pasted text'); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }); await p.waitForTimeout(250); lg = await take();
ok('pasting plays a drop', lg.split(',').includes('drop'), lg);
await ev(() => { const s = window.__space; s.S.inboxOpen = false; s.S.sel.clear(); s.render(); }); await p.waitForTimeout(150); await take();
// 6. arrastar uma ferramenta da barra
const tb = await ev(() => { const r2 = document.querySelector('#tools [data-tool=note]').getBoundingClientRect(); return { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 }; });
await p.mouse.move(600, 700); await take(); await dragTo(tb.x, tb.y, 1000, 750); lg = await take();
ok('dragging a tool out of the sidebar: rollover, pickup and a single drop', lg === 'roll,pickup,drop', lg);
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(150); await take();
// 7. passar o mouse na barra
await p.hover('#tools [data-tool=link]'); await p.waitForTimeout(120); const h1 = await take();
await p.mouse.move(...Object.values(await ev(() => { const r2 = document.querySelector('#tools [data-tool=link]').getBoundingClientRect(); return { x: r2.left + 8, y: r2.top + 8 }; }))); await ev(() => window.__space.render()); await p.waitForTimeout(120); const h2 = await take();
await p.hover('#tools [data-tool=swatch]'); await p.waitForTimeout(120); const h3 = await take();
ok('hovering a create tool plays the rollover once; the Color tool plays the double one', h1 === 'roll' && h2 === '' && h3 === 'roll2', [h1, h2, h3].join(' / '));
// hover: o ícone desliza 5 px, sobe e inclina
await p.hover('#tools [data-tool=board]'); await p.waitForTimeout(450);
const hv = await ev(() => { const i = document.querySelector('#tools [data-tool=board] i'), sp = document.querySelector('#tools [data-tool=board] span'); const ci = getComputedStyle(i); const m = new DOMMatrix(ci.transform); return { ti: ci.translate, ts: getComputedStyle(sp).translate, rot: Math.round(Math.atan2(m.b, m.a) * 18000 / Math.PI) / 100, up: m.f, shadow: ci.filter, other: getComputedStyle(document.querySelector('#tools [data-tool=note] i')).transform }; });
ok('hovered tool: content slides 5 px, icon lifts 1 px and tilts -2.25°, with a shadow; other tools stay still', hv.ti === '5px' && hv.ts === '5px' && hv.rot === -2.25 && hv.up === -1 && /drop-shadow/.test(hv.shadow) && hv.other === 'none', JSON.stringify(hv));
await p.screenshot({ path: '/tmp/space-test-toolhover.png', clip: { x: 0, y: 50, width: 200, height: 420 } });
await p.mouse.move(900, 800); await p.waitForTimeout(200); await take();
// 8. popups
r = await rect(ids.N1); await p.mouse.click(r.l + 40, r.t + 14); await p.waitForTimeout(150); await take(); await p.click('#tools [data-tool=color]'); await p.waitForTimeout(200); lg = await take();
ok('opening a sidebar popup plays the popup sound', lg === 'popup', lg);
await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(100); await take();
// 9. ponta de linha conectando num cartão
await ev(l => { const s = window.__space; s.S.sel = new Set([l]); s.render(); }, ids.LN); await p.waitForTimeout(150);
const hd = await ev(() => { const h = document.querySelector('[data-end="b"]'); if (!h) return null; const r2 = h.getBoundingClientRect(); return { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 }; });
if (hd) { r = await rect(ids.L); await take(); await p.mouse.move(hd.x, hd.y); await p.mouse.down(); await p.mouse.move(hd.x + 10, hd.y - 10, { steps: 3 }); await p.mouse.move(r.x, r.y, { steps: 8 }); await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(250); lg = await take();
  const snapped = await ev(l => !!window.__space.S.els[l].content.b.el, ids.LN);
  ok('dragging a line end onto a card: pickup, then connect', snapped && lg === 'pickup,connect', lg + ' snapped=' + snapped);
  await ev(l => { const s = window.__space; s.S.sel = new Set([l]); s.render(); }, ids.LN); await p.waitForTimeout(150);
  const ha = await ev(() => { const h = document.querySelector('[data-end="a"]'); const r2 = h.getBoundingClientRect(); return { x: r2.left + r2.width / 2, y: r2.top + r2.height / 2 }; });
  await take(); await p.mouse.move(ha.x, ha.y); await p.mouse.down(); await p.mouse.move(ha.x + 10, ha.y + 10, { steps: 3 }); await p.mouse.move(ha.x + 60, ha.y + 120, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250); lg = await take();
  const ln = await ev(l => { const c = window.__space.S.els[l].content; return { ax: c.a.x, ay: c.a.y, ael: c.a.el, bel: !!c.b.el }; }, ids.LN);
  ok('a line end released on empty canvas: pickup, then drop', lg === 'pickup,drop' && ln.bel && !ln.ael && (ln.ax !== 150 || ln.ay !== 600), lg + ' ' + JSON.stringify(ln));
} else ok('line end handle found', false, 'no [data-end] handle');
await p.keyboard.press('Escape'); await p.mouse.click(1250, 850); await p.waitForTimeout(100); await take();
// 10. menu do fundo e o liga/desliga
await p.mouse.click(1100, 500, { button: 'right' }); await p.waitForTimeout(200); lg = await take();
const item = await ev(() => { const b2 = document.querySelector('#cmenu button[data-a=sounds]'); return b2 ? { label: b2.querySelector('.lb').textContent, on: b2.querySelector('.ck').classList.contains('on') } : null; });
ok('right-click menu plays popup and has "Interface Sounds" ticked', lg === 'popup' && item?.label === 'Interface Sounds' && item.on, lg + ' ' + JSON.stringify(item));
await p.click('#cmenu button[data-a=sounds]'); await p.waitForTimeout(200); lg = await take();
const offToast = await ev(() => document.querySelector('#toast').textContent);
await p.mouse.dblclick(1050, 520); await p.waitForTimeout(250); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); const silent = await take();
ok('turning sounds off: last sound is the switch, then silence', lg === 'switchOff' && offToast === 'Interface sounds off' && silent === '', lg + ' / ' + offToast + ' / ' + silent);
await p.mouse.click(1100, 700, { button: 'right' }); await p.waitForTimeout(200);
const item2 = await ev(() => document.querySelector('#cmenu button[data-a=sounds] .ck').classList.contains('on'));
await p.click('#cmenu button[data-a=sounds]'); await p.waitForTimeout(200); lg = await take();
ok('turning them on again plays the switch-on', item2 === false && lg === 'switchOn', item2 + ' ' + lg);
await p.reload(); await p.waitForTimeout(700);
await ev(() => { try { localStorage.setItem('space.sounds', 'off'); } catch {} }); await p.reload(); await p.waitForTimeout(700); await p.mouse.click(1250, 850); await p.mouse.dblclick(1050, 520); await p.waitForTimeout(250);
ok('the choice is remembered after reloading', (await take()) === '');
await ev(() => { try { localStorage.removeItem('space.sounds'); } catch {} });
ok('no page errors', errs.length === 0, errs.join(' | '));
await b.close(); printed = true;
for (const r of res) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
const pass = res.filter(r => r[0] === 'PASS').length; console.log(`\n${pass}/${res.length} passed`);
